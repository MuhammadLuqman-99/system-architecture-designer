"use client";

import { Handle, Position, type Node, type NodeProps } from "@xyflow/react";
import type { InfraNodeData } from "@/features/diagrams/diagram-store";

type InfraNodeType = Node<InfraNodeData, "infraNode">;

export function CustomNode({ data, selected }: NodeProps<InfraNodeType>) {
  return (
    <div className={`rf-node px-3 py-2 min-w-[180px] ${selected ? "selected" : ""}`}>
      <Handle type="target" position={Position.Left} style={{ background: "#8A96A5", border: "none" }} />
      <p className="text-[10px] uppercase tracking-[0.12em] text-app-400">{data.category}</p>
      <p className="text-sm text-app-100 font-medium leading-tight mt-1">{data.label}</p>
      <Handle type="source" position={Position.Right} style={{ background: "#8A96A5", border: "none" }} />
    </div>
  );
}
