"use client";

import {
  Download,
  Grid3X3,
  Save,
  ZoomIn,
  ZoomOut,
  GitCommitVertical,
  MoveHorizontal,
  MoveVertical,
  ScanSearch,
  Trash2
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
  disableVersion?: boolean;
  onDeleteSelected: () => void;
  disableDelete?: boolean;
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
  onExportPng,
  disableVersion = false,
  onDeleteSelected,
  disableDelete = false
}: ToolbarProps) {
  const statusLabel =
    autosaveStatus === "saving"
      ? "Autosaving changes..."
      : autosaveStatus === "saved"
        ? `Saved${lastSavedAt ? ` at ${new Date(lastSavedAt).toLocaleTimeString()}` : ""}`
        : autosaveStatus === "error"
          ? "Autosave failed"
          : "Idle";

  const statusClass =
    autosaveStatus === "saving"
      ? "text-amber-200 border-amber-400/35 bg-amber-500/10"
      : autosaveStatus === "saved"
        ? "text-emerald-200 border-emerald-400/35 bg-emerald-500/10"
        : autosaveStatus === "error"
          ? "text-rose-200 border-rose-400/35 bg-rose-500/10"
          : "text-app-300 border-app-700 bg-app-900/60";

  return (
    <header className="border-b border-app-700/80 px-3 py-2">
      <div className="flex flex-col gap-2 xl:flex-row xl:items-center xl:justify-between">
        <div className="flex flex-wrap items-center gap-2">
          <div className="panel-muted rounded-lg p-1 flex items-center gap-1">
            <button className="btn" onClick={onZoomOut} aria-label="Zoom out">
              <ZoomOut size={14} />
            </button>
            <button className="btn" onClick={onZoomIn} aria-label="Zoom in">
              <ZoomIn size={14} />
            </button>
            <button className="btn" onClick={onFitView} aria-label="Fit view">
              <ScanSearch size={14} /> Fit
            </button>
            <button className={`btn ${gridEnabled ? "btn-accent" : ""}`} onClick={onToggleGrid} aria-label="Toggle grid">
              <Grid3X3 size={14} /> Grid
            </button>
          </div>

          <div className="panel-muted rounded-lg p-1 flex items-center gap-1">
            <button className="btn" onClick={onAlignLeft} aria-label="Align left">
              <MoveHorizontal size={14} />
            </button>
            <button className="btn" onClick={onAlignTop} aria-label="Align top">
              <MoveVertical size={14} />
            </button>
            <button className="btn" onClick={onDistributeHorizontal}>
              Distribute
            </button>
          </div>

          <div className="panel-muted rounded-lg p-1 flex items-center gap-1">
            <button className="btn btn-accent" onClick={onSave}>
              <Save size={14} /> Save
            </button>
            <button className="btn" onClick={onSaveVersion} disabled={disableVersion} title={disableVersion ? "Versioning requires cloud mode" : undefined}>
              <GitCommitVertical size={14} /> Version
            </button>
            <button className="btn" onClick={onExportJson}>
              <Download size={14} /> JSON
            </button>
            <button className="btn" onClick={onExportPng}>
              <Download size={14} /> PNG
            </button>
            <button className="btn" onClick={onDeleteSelected} disabled={disableDelete} title="Delete selected node/edge">
              <Trash2 size={14} /> Delete
            </button>
          </div>
        </div>

        <div className={`rounded-full border px-3 py-1 text-xs font-medium self-start xl:self-auto ${statusClass}`}>
          {statusLabel}
        </div>
      </div>
    </header>
  );
}
