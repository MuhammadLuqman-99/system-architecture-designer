"use client";

import type { InfraEdge, InfraNode } from "@/features/diagrams/diagram-store";

interface InspectorProps {
  selectedNode: InfraNode | null;
  selectedEdge: InfraEdge | null;
  onNodeLabelChange: (label: string) => void;
  onEdgeLabelChange: (label: string) => void;
  onToggleEdgeAnimation: () => void;
  onDeleteSelected: () => void;
}

export function Inspector({
  selectedNode,
  selectedEdge,
  onNodeLabelChange,
  onEdgeLabelChange,
  onToggleEdgeAnimation,
  onDeleteSelected
}: InspectorProps) {
  const nodeWidth = Math.round(selectedNode?.width ?? 0);
  const nodeHeight = Math.round(selectedNode?.height ?? 0);
  const nodeX = Math.round(selectedNode?.position.x ?? 0);
  const nodeY = Math.round(selectedNode?.position.y ?? 0);

  return (
    <aside className="panel w-full lg:w-[320px] h-full p-3 overflow-y-auto lg:border-l border-t lg:border-t-0 border-app-700/70">
      <div className="mb-3">
        <p className="text-[11px] uppercase tracking-[0.16em] text-app-300">Inspector</p>
        <p className="text-xs text-app-400 mt-1">Edit selected node or connection</p>
      </div>

      {selectedNode ? (
        <section className="space-y-3 panel-muted rounded-xl p-3">
          <p className="text-sm text-app-100 font-semibold">Node Properties</p>
          <div>
            <p className="label">Component</p>
            <p className="text-sm text-app-200">{selectedNode.data.componentId}</p>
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
            <p className="text-sm text-app-200">{selectedNode.data.category}</p>
          </div>
          <div className="grid grid-cols-2 gap-2">
            <div className="panel rounded-lg p-2">
              <p className="label mb-1">Position</p>
              <p className="text-xs text-app-200 font-mono">
                x:{nodeX} y:{nodeY}
              </p>
            </div>
            <div className="panel rounded-lg p-2">
              <p className="label mb-1">Size</p>
              <p className="text-xs text-app-200 font-mono">
                w:{nodeWidth} h:{nodeHeight}
              </p>
            </div>
          </div>
          <button className="btn w-full border-rose-400/35 bg-rose-500/10 text-rose-200 hover:bg-rose-500/20" onClick={onDeleteSelected}>
            Delete Node
          </button>
        </section>
      ) : null}

      {selectedEdge ? (
        <section className="space-y-3 panel-muted rounded-xl p-3 mt-3">
          <p className="text-sm text-app-100 font-semibold">Connection Properties</p>
          <div>
            <p className="label">Path</p>
            <p className="text-xs text-app-200 font-mono">
              {selectedEdge.source} -&gt; {selectedEdge.target}
            </p>
          </div>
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
            <button className={`btn ${selectedEdge.animated ? "btn-accent" : ""}`} onClick={onToggleEdgeAnimation}>
              {selectedEdge.animated ? "Disable" : "Enable"}
            </button>
          </div>
          <button className="btn w-full border-rose-400/35 bg-rose-500/10 text-rose-200 hover:bg-rose-500/20" onClick={onDeleteSelected}>
            Delete Connection
          </button>
        </section>
      ) : null}

      {!selectedNode && !selectedEdge ? (
        <div className="panel-muted rounded-xl p-4">
          <p className="text-sm text-app-200 font-medium">Nothing selected</p>
          <p className="text-sm text-app-400 mt-1.5">
            Select a node or edge on the canvas to edit labels, animation, and metadata.
          </p>
        </div>
      ) : null}
    </aside>
  );
}
