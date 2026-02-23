"use client";

import type { InfraEdge, InfraNode } from "@/features/diagrams/diagram-store";

interface InspectorProps {
  selectedNode: InfraNode | null;
  selectedEdge: InfraEdge | null;
  onNodeLabelChange: (label: string) => void;
  onEdgeLabelChange: (label: string) => void;
  onToggleEdgeAnimation: () => void;
}

export function Inspector({
  selectedNode,
  selectedEdge,
  onNodeLabelChange,
  onEdgeLabelChange,
  onToggleEdgeAnimation
}: InspectorProps) {
  return (
    <aside className="panel w-[320px] h-full p-3 overflow-y-auto">
      <p className="text-xs uppercase tracking-[0.15em] text-app-400 mb-3">Inspector</p>
      {selectedNode ? (
        <section className="space-y-3">
          <p className="text-sm text-app-100 font-medium">Node</p>
          <div>
            <p className="label">Component</p>
            <p className="text-sm text-app-300">{selectedNode.data.componentId}</p>
          </div>
          <div>
            <p className="label">Label</p>
            <input
              className="input"
              value={selectedNode.data.label}
              onChange={(event) => onNodeLabelChange(event.target.value)}
            />
          </div>
          <div>
            <p className="label">Category</p>
            <p className="text-sm text-app-300">{selectedNode.data.category}</p>
          </div>
        </section>
      ) : null}

      {selectedEdge ? (
        <section className="space-y-3">
          <p className="text-sm text-app-100 font-medium">Edge</p>
          <div>
            <p className="label">Label</p>
            <input
              className="input"
              value={String(selectedEdge.label ?? "")}
              onChange={(event) => onEdgeLabelChange(event.target.value)}
            />
          </div>
          <div className="flex items-center justify-between">
            <p className="label mb-0">Animated flow</p>
            <button className="btn" onClick={onToggleEdgeAnimation}>
              {selectedEdge.animated ? "Disable" : "Enable"}
            </button>
          </div>
        </section>
      ) : null}

      {!selectedNode && !selectedEdge ? (
        <p className="text-sm text-app-400">Select a node or edge to edit properties.</p>
      ) : null}
    </aside>
  );
}
