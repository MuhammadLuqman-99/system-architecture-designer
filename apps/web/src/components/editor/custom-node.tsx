"use client";

import { Handle, Position, type Node, type NodeProps } from "@xyflow/react";
import type { InfraNodeData } from "@/features/diagrams/diagram-store";

type InfraNodeType = Node<InfraNodeData, "infraNode">;

export function CustomNode({ data, selected }: NodeProps<InfraNodeType>) {
  return (
    <div className={`rf-node px-3 py-2 min-w-[180px] ${selected ? "selected" : ""}`}>
      <Handle
        type="target"
        position={Position.Left}
        style={{ background: "#8AA9C5", border: "2px solid #172332", width: 10, height: 10 }}
      />
      <div className="flex items-center justify-between gap-2">
        <p className="text-[10px] uppercase tracking-[0.14em] text-app-300">{data.category}</p>
        <span className="text-[10px] text-app-400 border border-app-700 rounded px-1.5 py-0.5">node</span>
      </div>
      <p className="text-sm text-app-100 font-semibold leading-tight mt-1">{data.label}</p>
      <p className="text-[11px] text-app-400 mt-1 font-mono truncate">{data.componentId}</p>
      <Handle
        type="source"
        position={Position.Right}
        style={{ background: "#8AA9C5", border: "2px solid #172332", width: 10, height: 10 }}
      />
    </div>
  );
}
