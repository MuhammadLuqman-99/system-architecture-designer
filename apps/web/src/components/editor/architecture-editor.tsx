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
import { PanelLeftOpen, PanelRightOpen, X } from "lucide-react";
import type { ComponentDefinition, DiagramState } from "@/shared";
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
const LOCAL_DRAFT_STORAGE_KEY = "arch-local-draft-v1";

interface LocalDraftPayload {
  title: string;
  description: string;
  state: DiagramState;
  savedAt: string;
}

function ArchitectureEditorInner() {
  const localOnly = process.env.NEXT_PUBLIC_LOCAL_ONLY !== "false";
  const canvasRef = useRef<HTMLDivElement>(null);
  const [flow, setFlow] = useState<ReactFlowInstance<InfraNode, InfraEdge> | null>(null);
  const [accessToken, setAccessToken] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [isReady, setIsReady] = useState(false);
  const [diagrams, setDiagrams] = useState<DiagramSummary[]>([]);
  const [showPaletteMobile, setShowPaletteMobile] = useState(false);
  const [showInspectorMobile, setShowInspectorMobile] = useState(false);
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
    removeSelected,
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
  const hasSelection = useMemo(
    () => Boolean(selectedNodeId || selectedEdgeId || nodes.some((node) => node.selected) || edges.some((edge) => edge.selected)),
    [edges, nodes, selectedEdgeId, selectedNodeId]
  );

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

  const loadLocalDraft = useCallback(() => {
    if (typeof window === "undefined") return false;

    const raw = window.localStorage.getItem(LOCAL_DRAFT_STORAGE_KEY);
    if (!raw) return false;

    try {
      const parsed = JSON.parse(raw) as Partial<LocalDraftPayload>;
      if (!parsed.state) return false;

      load({
        id: "local-draft",
        title: parsed.title ?? "Untitled architecture",
        description: parsed.description ?? "",
        state: parsed.state
      });
      setDiagramId(null);
      setLastSavedAt(parsed.savedAt ?? null);
      setAutosaveStatus("saved");
      return true;
    } catch {
      return false;
    }
  }, [load, setAutosaveStatus, setDiagramId, setLastSavedAt]);

  const saveLocalDraft = useCallback((state: DiagramState) => {
    if (typeof window === "undefined") return;

    const savedAt = new Date().toISOString();
    const payload: LocalDraftPayload = {
      title,
      description,
      state,
      savedAt
    };
    window.localStorage.setItem(LOCAL_DRAFT_STORAGE_KEY, JSON.stringify(payload));
    setAutosaveStatus("saved");
    setLastSavedAt(savedAt);
  }, [description, setAutosaveStatus, setLastSavedAt, title]);

  useEffect(() => {
    let mounted = true;

    async function init() {
      try {
        if (localOnly) {
          setAccessToken(null);
          loadLocalDraft();
          setIsReady(true);
          return;
        }

        const token = await getAccessToken();
        if (!mounted) return;
        setAccessToken(token);
        if (!token) {
          loadLocalDraft();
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
        const loaded = loadLocalDraft();
        if (!loaded) {
          setErrorMessage(error instanceof Error ? error.message : "Failed to initialize editor");
        }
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
  }, [load, loadLocalDraft, localOnly, refreshDiagramList]);

  const persistDraft = useCallback(async () => {
    if (saveInFlightRef.current) return;

    saveInFlightRef.current = true;
    setAutosaveStatus("saving");
    try {
      const state = toDiagramState();
      if (!accessToken) {
        saveLocalDraft(state);
        return;
      }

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
    saveLocalDraft,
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

  const onDeleteSelected = useCallback(() => {
    removeSelected();
  }, [removeSelected]);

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
    if (!accessToken && typeof window !== "undefined") {
      window.localStorage.removeItem(LOCAL_DRAFT_STORAGE_KEY);
    }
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

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key !== "Delete" && event.key !== "Backspace") return;

      const active = document.activeElement;
      if (
        active instanceof HTMLInputElement ||
        active instanceof HTMLTextAreaElement ||
        active instanceof HTMLSelectElement ||
        active?.hasAttribute("contenteditable")
      ) {
        return;
      }

      if (!hasSelection) return;
      event.preventDefault();
      removeSelected();
    };

    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [hasSelection, removeSelected]);

  const modeLabel = localOnly || !accessToken ? "Local draft mode" : "Cloud sync mode";

  return (
    <>
      <section className="h-[calc(100vh-3rem)] w-full flex flex-col lg:flex-row gap-2 p-2">
        <div className="lg:hidden panel rounded-xl px-3 py-2 flex items-center justify-between">
          <div>
            <p className="text-[11px] uppercase tracking-[0.14em] text-app-400">Workspace</p>
            <p className="text-xs text-app-200">{modeLabel}</p>
          </div>
          <div className="flex items-center gap-2">
            <button
              className="btn"
              onClick={() => {
                setShowPaletteMobile((prev) => !prev);
                setShowInspectorMobile(false);
              }}
            >
              <PanelLeftOpen size={14} /> Palette
            </button>
            <button
              className="btn"
              onClick={() => {
                setShowInspectorMobile((prev) => !prev);
                setShowPaletteMobile(false);
              }}
            >
              <PanelRightOpen size={14} /> Inspector
            </button>
          </div>
        </div>

        <div className="hidden lg:block w-[300px] min-w-[300px]">
          <PalettePanel onDragStart={handleDragStart} />
        </div>

        <div className="flex-1 min-w-0 flex flex-col panel rounded-xl overflow-hidden">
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
            disableVersion={!accessToken}
            onDeleteSelected={onDeleteSelected}
            disableDelete={!hasSelection}
          />

          <div className="border-b border-app-700/70 px-3 py-2.5 flex flex-wrap items-center gap-2">
            <div className="text-[11px] uppercase tracking-[0.14em] text-app-400 px-2 py-1 border border-app-700 rounded-full">
              {modeLabel}
            </div>
            <select
              className="input max-w-[240px]"
              value={diagramId ?? ""}
              onChange={(event) => void onLoadDiagram(event.target.value)}
              disabled={!accessToken}
            >
              <option value="">{accessToken ? "Unsaved diagram" : "Local draft"}</option>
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
              className="input flex-1 min-w-[220px]"
              value={description}
              onChange={(event) => setDescription(event.target.value)}
              placeholder="Description"
            />
            {errorMessage ? (
              <p className="w-full text-xs text-rose-200 bg-rose-500/10 border border-rose-400/25 rounded-lg px-2.5 py-2">
                {errorMessage}
              </p>
            ) : null}
          </div>

          <div
            ref={canvasRef}
            className="flex-1 min-h-[320px]"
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
              minZoom={0.2}
              maxZoom={1.9}
              snapToGrid={gridEnabled}
              snapGrid={[gridSize, gridSize]}
              defaultViewport={viewport}
              proOptions={{ hideAttribution: true }}
            >
              <Background
                variant={BackgroundVariant.Dots}
                color="#314357"
                bgColor="#091019"
                size={1}
                gap={SNAP_GRID_SIZE}
              />
              <Controls showInteractive={false} />
            </ReactFlow>
          </div>
        </div>

        <div className="hidden lg:block w-[320px] min-w-[320px]">
          <Inspector
            selectedNode={selectedNode}
            selectedEdge={selectedEdge}
            onNodeLabelChange={updateSelectedNodeLabel}
            onEdgeLabelChange={updateSelectedEdgeLabel}
            onToggleEdgeAnimation={toggleSelectedEdgeAnimation}
            onDeleteSelected={onDeleteSelected}
          />
        </div>
      </section>

      {showPaletteMobile ? (
        <div
          className="lg:hidden fixed inset-0 z-50 bg-black/55 backdrop-blur-sm"
          onClick={() => setShowPaletteMobile(false)}
        >
          <div
            className="absolute inset-y-0 left-0 w-[min(92vw,340px)] p-2"
            onClick={(event) => event.stopPropagation()}
          >
            <div className="h-full relative">
              <button
                className="btn absolute right-3 top-3 z-10"
                onClick={() => setShowPaletteMobile(false)}
                aria-label="Close palette"
              >
                <X size={14} />
              </button>
              <PalettePanel onDragStart={handleDragStart} />
            </div>
          </div>
        </div>
      ) : null}

      {showInspectorMobile ? (
        <div
          className="lg:hidden fixed inset-0 z-50 bg-black/55 backdrop-blur-sm"
          onClick={() => setShowInspectorMobile(false)}
        >
          <div
            className="absolute inset-y-0 right-0 w-[min(92vw,360px)] p-2"
            onClick={(event) => event.stopPropagation()}
          >
            <div className="h-full relative">
              <button
                className="btn absolute right-3 top-3 z-10"
                onClick={() => setShowInspectorMobile(false)}
                aria-label="Close inspector"
              >
                <X size={14} />
              </button>
              <Inspector
                selectedNode={selectedNode}
                selectedEdge={selectedEdge}
                onNodeLabelChange={updateSelectedNodeLabel}
                onEdgeLabelChange={updateSelectedEdgeLabel}
                onToggleEdgeAnimation={toggleSelectedEdgeAnimation}
                onDeleteSelected={onDeleteSelected}
              />
            </div>
          </div>
        </div>
      ) : null}
    </>
  );
}

export function ArchitectureEditor() {
  return (
    <ReactFlowProvider>
      <ArchitectureEditorInner />
    </ReactFlowProvider>
  );
}
