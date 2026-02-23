"use client";

import type { ComponentDefinition, DiagramState } from "@/shared";
import {
  applyEdgeChanges,
  applyNodeChanges,
  type Connection,
  type Edge,
  MarkerType,
  addEdge,
  type Node,
  type OnEdgesChange,
  type OnNodesChange,
  type Viewport
} from "@xyflow/react";
import { create } from "zustand";
import { DEFAULT_NODE_HEIGHT, DEFAULT_NODE_WIDTH, SNAP_GRID_SIZE } from "@/lib/constants";

export interface InfraNodeData {
  label: string;
  componentId: string;
  category: ComponentDefinition["category"];
  [key: string]: unknown;
}

export type InfraNode = Node<InfraNodeData, "infraNode">;
export type InfraEdge = Edge<Record<string, unknown>, "infraEdge">;

export type AutosaveStatus = "idle" | "saving" | "saved" | "error";

interface DiagramStore {
  diagramId: string | null;
  title: string;
  description: string;
  nodes: InfraNode[];
  edges: InfraEdge[];
  viewport: Viewport;
  gridEnabled: boolean;
  gridSize: number;
  selectedNodeId: string | null;
  selectedEdgeId: string | null;
  autosaveStatus: AutosaveStatus;
  lastSavedAt: string | null;
  setTitle: (title: string) => void;
  setDescription: (description: string) => void;
  setAutosaveStatus: (status: AutosaveStatus) => void;
  setLastSavedAt: (isoString: string | null) => void;
  setDiagramId: (diagramId: string | null) => void;
  setViewport: (viewport: Viewport) => void;
  onNodesChange: OnNodesChange<InfraNode>;
  onEdgesChange: OnEdgesChange<InfraEdge>;
  onConnect: (connection: Connection) => void;
  addComponentNode: (component: ComponentDefinition, position: { x: number; y: number }) => void;
  selectNode: (nodeId: string | null) => void;
  selectEdge: (edgeId: string | null) => void;
  updateSelectedNodeLabel: (label: string) => void;
  updateSelectedEdgeLabel: (label: string) => void;
  toggleSelectedEdgeAnimation: () => void;
  removeSelected: () => void;
  toggleGrid: () => void;
  alignSelectedLeft: () => void;
  alignSelectedTop: () => void;
  distributeSelectedHorizontally: () => void;
  reset: () => void;
  load: (payload: { id: string; title: string; description?: string | null; state: DiagramState }) => void;
  toDiagramState: () => DiagramState;
}

const initialViewport: Viewport = { x: 0, y: 0, zoom: 1 };

function createInitialState() {
  return {
    diagramId: null,
    title: "Untitled architecture",
    description: "",
    nodes: [] as InfraNode[],
    edges: [] as InfraEdge[],
    viewport: initialViewport,
    gridEnabled: true,
    gridSize: SNAP_GRID_SIZE,
    selectedNodeId: null,
    selectedEdgeId: null,
    autosaveStatus: "idle" as AutosaveStatus,
    lastSavedAt: null
  };
}

export const useDiagramStore = create<DiagramStore>((set, get) => ({
  ...createInitialState(),
  setTitle: (title) => set({ title }),
  setDescription: (description) => set({ description }),
  setAutosaveStatus: (autosaveStatus) => set({ autosaveStatus }),
  setLastSavedAt: (lastSavedAt) => set({ lastSavedAt }),
  setDiagramId: (diagramId) => set({ diagramId }),
  setViewport: (viewport) => set({ viewport }),
  onNodesChange: (changes) => {
    const selectedNode = changes.find(
      (change): change is typeof change & { id: string } =>
        change.type === "select" && change.selected && "id" in change
    );
    if (selectedNode) {
      set({ selectedNodeId: selectedNode.id, selectedEdgeId: null });
    }
    set((state) => ({ nodes: applyNodeChanges(changes, state.nodes) as InfraNode[] }));
  },
  onEdgesChange: (changes) => {
    const selectedEdge = changes.find(
      (change): change is typeof change & { id: string } =>
        change.type === "select" && change.selected && "id" in change
    );
    if (selectedEdge) {
      set({ selectedEdgeId: selectedEdge.id, selectedNodeId: null });
    }
    set((state) => ({ edges: applyEdgeChanges(changes, state.edges) as InfraEdge[] }));
  },
  onConnect: (connection) => {
    set((state) => ({
      edges: addEdge(
        {
          ...connection,
          id: crypto.randomUUID(),
          label: "",
          type: "infraEdge",
          animated: true,
          markerEnd: {
            type: MarkerType.ArrowClosed,
            color: "#91A3B0"
          },
          style: {
            stroke: "#91A3B0",
            strokeWidth: 2
          }
        },
        state.edges
      ) as InfraEdge[]
    }));
  },
  addComponentNode: (component, position) => {
    const node: InfraNode = {
      id: crypto.randomUUID(),
      type: "infraNode",
      position,
      width: component.width ?? DEFAULT_NODE_WIDTH,
      height: component.height ?? DEFAULT_NODE_HEIGHT,
      data: {
        label: component.label,
        componentId: component.id,
        category: component.category
      }
    };
    set((state) => ({
      nodes: [...state.nodes, node],
      selectedNodeId: node.id,
      selectedEdgeId: null
    }));
  },
  selectNode: (nodeId) => set({ selectedNodeId: nodeId, selectedEdgeId: null }),
  selectEdge: (edgeId) => set({ selectedEdgeId: edgeId, selectedNodeId: null }),
  updateSelectedNodeLabel: (label) => {
    set((state) => {
      if (!state.selectedNodeId) return state;
      return {
        nodes: state.nodes.map((node) =>
          node.id === state.selectedNodeId ? { ...node, data: { ...node.data, label } } : node
        )
      };
    });
  },
  updateSelectedEdgeLabel: (label) => {
    set((state) => {
      if (!state.selectedEdgeId) return state;
      return {
        edges: state.edges.map((edge) => (edge.id === state.selectedEdgeId ? { ...edge, label } : edge))
      };
    });
  },
  toggleSelectedEdgeAnimation: () => {
    set((state) => {
      if (!state.selectedEdgeId) return state;
      return {
        edges: state.edges.map((edge) =>
          edge.id === state.selectedEdgeId ? { ...edge, animated: !edge.animated } : edge
        )
      };
    });
  },
  removeSelected: () => {
    set((state) => {
      const selectedNodeIds = new Set(
        state.nodes.filter((node) => node.selected).map((node) => node.id)
      );
      if (state.selectedNodeId) {
        selectedNodeIds.add(state.selectedNodeId);
      }

      const selectedEdgeIds = new Set(
        state.edges.filter((edge) => edge.selected).map((edge) => edge.id)
      );
      if (state.selectedEdgeId) {
        selectedEdgeIds.add(state.selectedEdgeId);
      }

      if (selectedNodeIds.size === 0 && selectedEdgeIds.size === 0) {
        return state;
      }

      const nextNodes = state.nodes.filter((node) => !selectedNodeIds.has(node.id));
      const nextEdges = state.edges.filter((edge) => {
        if (selectedEdgeIds.has(edge.id)) return false;
        if (selectedNodeIds.has(edge.source) || selectedNodeIds.has(edge.target)) return false;
        return true;
      });

      return {
        nodes: nextNodes,
        edges: nextEdges,
        selectedNodeId: null,
        selectedEdgeId: null
      };
    });
  },
  toggleGrid: () => {
    set((state) => ({ gridEnabled: !state.gridEnabled }));
  },
  alignSelectedLeft: () => {
    set((state) => {
      const selectedNodes = state.nodes.filter((node) => node.selected);
      if (selectedNodes.length < 2) return state;
      const targetX = Math.min(...selectedNodes.map((node) => node.position.x));
      return {
        nodes: state.nodes.map((node) =>
          node.selected ? { ...node, position: { ...node.position, x: targetX } } : node
        )
      };
    });
  },
  alignSelectedTop: () => {
    set((state) => {
      const selectedNodes = state.nodes.filter((node) => node.selected);
      if (selectedNodes.length < 2) return state;
      const targetY = Math.min(...selectedNodes.map((node) => node.position.y));
      return {
        nodes: state.nodes.map((node) =>
          node.selected ? { ...node, position: { ...node.position, y: targetY } } : node
        )
      };
    });
  },
  distributeSelectedHorizontally: () => {
    set((state) => {
      const selectedNodes = state.nodes.filter((node) => node.selected);
      if (selectedNodes.length < 3) return state;

      const sorted = [...selectedNodes].sort((a, b) => a.position.x - b.position.x);
      const first = sorted[0];
      const last = sorted[sorted.length - 1];
      if (!first || !last) return state;
      const gap = (last.position.x - first.position.x) / (sorted.length - 1);
      const nextPositions = new Map<string, number>();
      sorted.forEach((node, index) => {
        nextPositions.set(node.id, first.position.x + gap * index);
      });

      return {
        nodes: state.nodes.map((node) =>
          nextPositions.has(node.id)
            ? { ...node, position: { ...node.position, x: nextPositions.get(node.id) ?? node.position.x } }
            : node
        )
      };
    });
  },
  reset: () => set(createInitialState()),
  load: ({ id, title, description, state }) => {
    const nodes: InfraNode[] = state.nodes.map((node) => ({
      id: node.id,
      type: "infraNode",
      position: node.position,
      width: node.size.w,
      height: node.size.h,
      data: {
        label: node.label,
        componentId: node.type,
        category: node.category
      }
    }));

    const edges: InfraEdge[] = state.edges.map((edge) => ({
      id: edge.id,
      source: edge.source,
      target: edge.target,
      type: "infraEdge",
      label: edge.label,
      animated: edge.animated,
      markerEnd: {
        type: MarkerType.ArrowClosed,
        color: edge.style.stroke
      },
      style: {
        stroke: edge.style.stroke,
        strokeWidth: edge.style.strokeWidth
      }
    }));

    set({
      diagramId: id,
      title,
      description: description ?? "",
      nodes,
      edges,
      viewport: state.viewport,
      gridEnabled: state.grid.enabled,
      gridSize: state.grid.size,
      selectedNodeId: null,
      selectedEdgeId: null
    });
  },
  toDiagramState: () => {
    const state = get();
    return {
      nodes: state.nodes.map((node) => ({
        id: node.id,
        type: node.data.componentId,
        category: node.data.category,
        label: node.data.label,
        position: node.position,
        size: {
          w: node.width ?? DEFAULT_NODE_WIDTH,
          h: node.height ?? DEFAULT_NODE_HEIGHT
        },
        data: {}
      })),
      edges: state.edges.map((edge) => ({
        id: edge.id,
        source: edge.source,
        target: edge.target,
        markerEnd: "arrow" as const,
        label: String(edge.label ?? ""),
        animated: Boolean(edge.animated),
        style: {
          strokeWidth: Number(edge.style?.strokeWidth ?? 2),
          stroke: String(edge.style?.stroke ?? "#91A3B0")
        }
      })),
      viewport: state.viewport,
      grid: {
        enabled: state.gridEnabled,
        size: state.gridSize
      },
      meta: {
        schemaVersion: 1 as const
      }
    };
  }
}));
