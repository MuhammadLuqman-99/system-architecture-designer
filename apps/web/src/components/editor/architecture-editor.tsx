"use client";

import { useCallback, useEffect, useMemo, useRef, useState, type DragEvent } from "react";
import {
  Background,
  BackgroundVariant,
  Controls,
  type OnSelectionChangeParams,
  type OnMove,
  ReactFlow,
  ReactFlowProvider,
  type ReactFlowInstance
} from "@xyflow/react";
import "@xyflow/react/dist/style.css";
import type { ComponentDefinition } from "@arch/shared";
import { type InfraEdge, type InfraNode, useDiagramStore } from "@/features/diagrams/diagram-store";
import { AUTOSAVE_DEBOUNCE_MS, SNAP_GRID_SIZE } from "@/lib/constants";
import { getAccessToken } from "@/lib/supabase/auth";
import {
  createDiagram,
  createVersion,
  type DiagramSummary,
  exportDiagramJson,
  getDiagram,
  listDiagrams,
  updateDiagram
} from "@/features/diagrams/diagram-api";
import { downloadJson, downloadPng } from "@/features/diagrams/export-utils";
import { PalettePanel } from "./palette-panel";
import { Toolbar } from "./toolbar";
import { Inspector } from "./inspector";
import { CustomNode } from "./custom-node";
import { CustomEdge } from "./custom-edge";

const DRAG_TYPE = "application/x-arch-component";

function ArchitectureEditorInner() {
  const canvasRef = useRef<HTMLDivElement>(null);
  const [flow, setFlow] = useState<ReactFlowInstance<InfraNode, InfraEdge> | null>(null);
  const [accessToken, setAccessToken] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [isReady, setIsReady] = useState(false);
  const [diagrams, setDiagrams] = useState<DiagramSummary[]>([]);
  const skipAutosaveRef = useRef(true);
  const saveInFlightRef = useRef(false);

  const {
    diagramId,
    title,
    description,
    nodes,
    edges,
    viewport,
    gridEnabled,
    gridSize,
    selectedNodeId,
    selectedEdgeId,
    autosaveStatus,
    lastSavedAt,
    setTitle,
    setDescription,
    setDiagramId,
    setViewport,
    onNodesChange,
    onEdgesChange,
    onConnect,
    addComponentNode,
    selectEdge,
    selectNode,
    updateSelectedEdgeLabel,
    updateSelectedNodeLabel,
    toggleSelectedEdgeAnimation,
    toggleGrid,
    alignSelectedLeft,
    alignSelectedTop,
    distributeSelectedHorizontally,
    setAutosaveStatus,
    setLastSavedAt,
    reset,
    toDiagramState,
    load
  } = useDiagramStore();

  const selectedNode = useMemo(() => nodes.find((node) => node.id === selectedNodeId) ?? null, [nodes, selectedNodeId]);
  const selectedEdge = useMemo(() => edges.find((edge) => edge.id === selectedEdgeId) ?? null, [edges, selectedEdgeId]);

  const nodeTypes = useMemo(
    () => ({
      infraNode: CustomNode
    }),
    []
  );
  const edgeTypes = useMemo(
    () => ({
      infraEdge: CustomEdge
    }),
    []
  );

  const refreshDiagramList = useCallback(async (token: string) => {
    const list = await listDiagrams(token);
    setDiagrams(list.items);
    return list.items;
  }, []);

  useEffect(() => {
    let mounted = true;

    async function init() {
      try {
        const token = await getAccessToken();
        if (!mounted) return;
        setAccessToken(token);
        if (!token) {
          setIsReady(true);
          return;
        }

        const listItems = await refreshDiagramList(token);
        if (listItems.length > 0) {
          const first = listItems[0];
          if (!first) return;
          const detail = await getDiagram(token, first.id);
          load({
            id: detail.id,
            title: detail.title,
            description: detail.description,
            state: detail.current_state
          });
        }
      } catch (error) {
        if (!mounted) return;
        setErrorMessage(error instanceof Error ? error.message : "Failed to initialize editor");
      } finally {
        if (mounted) {
          setIsReady(true);
          skipAutosaveRef.current = true;
        }
      }
    }

    void init();
    return () => {
      mounted = false;
    };
  }, [load, refreshDiagramList]);

  const persistDraft = useCallback(async () => {
    if (!accessToken || saveInFlightRef.current) return;

    saveInFlightRef.current = true;
    setAutosaveStatus("saving");
    try {
      const state = toDiagramState();
      if (!diagramId) {
        const created = await createDiagram(accessToken, {
          title,
          description,
          state
        });
        setDiagramId(created.id);
        await refreshDiagramList(accessToken);
      } else {
        await updateDiagram(accessToken, diagramId, {
          title,
          description,
          state
        });
      }
      setAutosaveStatus("saved");
      setLastSavedAt(new Date().toISOString());
    } catch (error) {
      setAutosaveStatus("error");
      setErrorMessage(error instanceof Error ? error.message : "Failed to save diagram");
    } finally {
      saveInFlightRef.current = false;
    }
  }, [
    accessToken,
    description,
    diagramId,
    refreshDiagramList,
    setAutosaveStatus,
    setDiagramId,
    setLastSavedAt,
    title,
    toDiagramState
  ]);

  useEffect(() => {
    if (!isReady || !accessToken) return;
    if (skipAutosaveRef.current) {
      skipAutosaveRef.current = false;
      return;
    }

    const timeout = window.setTimeout(() => {
      void persistDraft();
    }, AUTOSAVE_DEBOUNCE_MS);

    return () => {
      window.clearTimeout(timeout);
    };
  }, [accessToken, edges, isReady, nodes, persistDraft, title, description, viewport, gridEnabled, gridSize]);

  const onSelectionChange = useCallback((params: OnSelectionChangeParams) => {
    const firstNode = params.nodes[0];
    if (firstNode) {
      selectNode(firstNode.id);
      return;
    }
    const firstEdge = params.edges[0];
    if (firstEdge) {
      selectEdge(firstEdge.id);
      return;
    }
    selectNode(null);
    selectEdge(null);
  }, [selectEdge, selectNode]);

  const onMoveEnd = useCallback<OnMove>(
    (_, nextViewport) => {
      setViewport(nextViewport);
    },
    [setViewport]
  );

  const handleDragStart = (component: ComponentDefinition, event: DragEvent<HTMLButtonElement>) => {
    event.dataTransfer.setData(DRAG_TYPE, JSON.stringify(component));
    event.dataTransfer.effectAllowed = "move";
  };

  const handleDrop = (event: DragEvent<HTMLDivElement>) => {
    event.preventDefault();
    const rawData = event.dataTransfer.getData(DRAG_TYPE);
    if (!rawData) return;

    try {
      const component = JSON.parse(rawData) as ComponentDefinition;
      const position = flow
        ? flow.screenToFlowPosition({
            x: event.clientX,
            y: event.clientY
          })
        : { x: event.clientX, y: event.clientY };
      addComponentNode(component, position);
    } catch {
      // ignore malformed drag payload
    }
  };

  const onSaveClick = async () => {
    await persistDraft();
  };

  const onSaveVersionClick = async () => {
    try {
      await persistDraft();
      if (!accessToken || !useDiagramStore.getState().diagramId) return;
      const currentDiagramId = useDiagramStore.getState().diagramId;
      if (!currentDiagramId) return;
      await createVersion(accessToken, currentDiagramId, toDiagramState());
      setLastSavedAt(new Date().toISOString());
    } catch (error) {
      setErrorMessage(error instanceof Error ? error.message : "Failed to create version");
    }
  };

  const onLoadDiagram = async (nextDiagramId: string) => {
    if (!accessToken || !nextDiagramId) return;
    try {
      const detail = await getDiagram(accessToken, nextDiagramId);
      load({
        id: detail.id,
        title: detail.title,
        description: detail.description,
        state: detail.current_state
      });
      setLastSavedAt(detail.updated_at);
      skipAutosaveRef.current = true;
    } catch (error) {
      setErrorMessage(error instanceof Error ? error.message : "Failed to load diagram");
    }
  };

  const onCreateNewDiagram = () => {
    reset();
    skipAutosaveRef.current = true;
  };

  const onExportJsonClick = async () => {
    try {
      if (accessToken && diagramId) {
        const payload = await exportDiagramJson(accessToken, diagramId);
        downloadJson(`${payload.title.replace(/\s+/g, "-").toLowerCase() || "diagram"}.json`, payload);
        return;
      }
      downloadJson("diagram.json", {
        title,
        state: toDiagramState()
      });
    } catch (error) {
      setErrorMessage(error instanceof Error ? error.message : "Failed to export JSON");
    }
  };

  const onExportPngClick = async () => {
    try {
      if (!canvasRef.current) return;
      await downloadPng(canvasRef.current, `${title.replace(/\s+/g, "-").toLowerCase() || "diagram"}.png`);
    } catch (error) {
      setErrorMessage(error instanceof Error ? error.message : "Failed to export PNG");
    }
  };

  return (
    <section className="h-[calc(100vh-3rem)] w-full flex">
      <PalettePanel onDragStart={handleDragStart} />

      <div className="flex-1 min-w-0 flex flex-col">
        <Toolbar
          gridEnabled={gridEnabled}
          autosaveStatus={autosaveStatus}
          lastSavedAt={lastSavedAt}
          onZoomIn={() => flow?.zoomIn()}
          onZoomOut={() => flow?.zoomOut()}
          onFitView={() => flow?.fitView()}
          onToggleGrid={toggleGrid}
          onAlignLeft={alignSelectedLeft}
          onAlignTop={alignSelectedTop}
          onDistributeHorizontal={distributeSelectedHorizontally}
          onSave={() => void onSaveClick()}
          onSaveVersion={() => void onSaveVersionClick()}
          onExportJson={() => void onExportJsonClick()}
          onExportPng={() => void onExportPngClick()}
        />

        <div className="h-14 border-b border-app-700 px-3 flex items-center gap-3">
          <select
            className="input max-w-[260px]"
            value={diagramId ?? ""}
            onChange={(event) => void onLoadDiagram(event.target.value)}
          >
            <option value="">Unsaved diagram</option>
            {diagrams.map((diagram) => (
              <option key={diagram.id} value={diagram.id}>
                {diagram.title}
              </option>
            ))}
          </select>
          <button className="btn" onClick={onCreateNewDiagram}>
            New
          </button>
          <input
            className="input max-w-sm"
            value={title}
            onChange={(event) => setTitle(event.target.value)}
            placeholder="Diagram title"
          />
          <input
            className="input flex-1"
            value={description}
            onChange={(event) => setDescription(event.target.value)}
            placeholder="Description"
          />
          {errorMessage ? <p className="text-xs text-red-300">{errorMessage}</p> : null}
        </div>

        <div
          ref={canvasRef}
          className="flex-1"
          onDrop={handleDrop}
          onDragOver={(event) => event.preventDefault()}
        >
          <ReactFlow<InfraNode, InfraEdge>
            nodes={nodes}
            edges={edges}
            onInit={(instance) => setFlow(instance)}
            onNodesChange={onNodesChange}
            onEdgesChange={onEdgesChange}
            onConnect={onConnect}
            onSelectionChange={onSelectionChange}
            onMoveEnd={onMoveEnd}
            nodeTypes={nodeTypes}
            edgeTypes={edgeTypes}
            fitView
            panOnScroll
            selectionOnDrag
            snapToGrid={gridEnabled}
            snapGrid={[gridSize, gridSize]}
            defaultViewport={viewport}
            proOptions={{ hideAttribution: true }}
          >
            <Background
              variant={BackgroundVariant.Dots}
              color="#28323E"
              bgColor="#0A0D10"
              size={1}
              gap={SNAP_GRID_SIZE}
            />
            <Controls showInteractive={false} />
          </ReactFlow>
        </div>
      </div>

      <Inspector
        selectedNode={selectedNode}
        selectedEdge={selectedEdge}
        onNodeLabelChange={updateSelectedNodeLabel}
        onEdgeLabelChange={updateSelectedEdgeLabel}
        onToggleEdgeAnimation={toggleSelectedEdgeAnimation}
      />
    </section>
  );
}

export function ArchitectureEditor() {
  return (
    <ReactFlowProvider>
      <ArchitectureEditorInner />
    </ReactFlowProvider>
  );
}
