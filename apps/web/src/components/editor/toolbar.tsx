"use client";

import {
  Download,
  Grid3X3,
  Save,
  ZoomIn,
  ZoomOut,
  GitCommitVertical,
  MoveHorizontal,
  MoveVertical
} from "lucide-react";
import type { AutosaveStatus } from "@/features/diagrams/diagram-store";

interface ToolbarProps {
  gridEnabled: boolean;
  autosaveStatus: AutosaveStatus;
  lastSavedAt: string | null;
  onZoomIn: () => void;
  onZoomOut: () => void;
  onFitView: () => void;
  onToggleGrid: () => void;
  onAlignLeft: () => void;
  onAlignTop: () => void;
  onDistributeHorizontal: () => void;
  onSave: () => void;
  onSaveVersion: () => void;
  onExportJson: () => void;
  onExportPng: () => void;
}

export function Toolbar({
  gridEnabled,
  autosaveStatus,
  lastSavedAt,
  onZoomIn,
  onZoomOut,
  onFitView,
  onToggleGrid,
  onAlignLeft,
  onAlignTop,
  onDistributeHorizontal,
  onSave,
  onSaveVersion,
  onExportJson,
  onExportPng
}: ToolbarProps) {
  return (
    <header className="h-12 border-b border-app-700 px-3 flex items-center justify-between">
      <div className="flex items-center gap-2">
        <button className="btn" onClick={onZoomOut} aria-label="Zoom out">
          <ZoomOut size={14} />
        </button>
        <button className="btn" onClick={onZoomIn} aria-label="Zoom in">
          <ZoomIn size={14} />
        </button>
        <button className="btn" onClick={onFitView}>
          Fit
        </button>
        <button className={`btn ${gridEnabled ? "btn-accent" : ""}`} onClick={onToggleGrid}>
          <Grid3X3 size={14} />
        </button>
      </div>

      <div className="flex items-center gap-2">
        <button className="btn" onClick={onAlignLeft}>
          <MoveHorizontal size={14} />
        </button>
        <button className="btn" onClick={onAlignTop}>
          <MoveVertical size={14} />
        </button>
        <button className="btn" onClick={onDistributeHorizontal}>
          Distribute
        </button>
      </div>

      <div className="flex items-center gap-2">
        <button className="btn" onClick={onSave}>
          <Save size={14} /> Save
        </button>
        <button className="btn" onClick={onSaveVersion}>
          <GitCommitVertical size={14} /> Version
        </button>
        <button className="btn" onClick={onExportJson}>
          <Download size={14} /> JSON
        </button>
        <button className="btn" onClick={onExportPng}>
          <Download size={14} /> PNG
        </button>
      </div>

      <div className="text-xs text-app-400 min-w-[180px] text-right">
        {autosaveStatus === "saving" ? "Autosaving..." : null}
        {autosaveStatus === "saved" ? `Saved${lastSavedAt ? ` at ${new Date(lastSavedAt).toLocaleTimeString()}` : ""}` : null}
        {autosaveStatus === "error" ? "Autosave failed" : null}
        {autosaveStatus === "idle" ? "Idle" : null}
      </div>
    </header>
  );
}
