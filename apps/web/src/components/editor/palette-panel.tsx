"use client";

import { useMemo, useState, type DragEvent } from "react";
import {
  CATEGORY_LABELS,
  COMPONENT_CATALOG,
  type ComponentCategory,
  type ComponentDefinition
} from "@/shared";

interface PalettePanelProps {
  onDragStart: (component: ComponentDefinition, event: DragEvent<HTMLButtonElement>) => void;
}

export function PalettePanel({ onDragStart }: PalettePanelProps) {
  const [query, setQuery] = useState("");

  const grouped = useMemo(() => {
    const normalizedQuery = query.trim().toLowerCase();
    return (Object.keys(CATEGORY_LABELS) as ComponentCategory[]).map((category) => {
      const items = COMPONENT_CATALOG.filter((item) => item.category === category).filter((item) => {
        if (!normalizedQuery) return true;
        return (
          item.label.toLowerCase().includes(normalizedQuery) ||
          item.description.toLowerCase().includes(normalizedQuery)
        );
      });
      return {
        category,
        label: CATEGORY_LABELS[category],
        items,
        total: COMPONENT_CATALOG.filter((item) => item.category === category).length
      };
    });
  }, [query]);

  return (
    <aside className="panel w-full lg:w-[300px] h-full overflow-y-auto lg:border-r border-b lg:border-b-0 border-app-700/70">
      <div className="p-3 border-b border-app-700/70 sticky top-0 z-10 backdrop-blur bg-app-900/85">
        <p className="text-[11px] uppercase tracking-[0.16em] text-app-300">Component Palette</p>
        <p className="text-xs text-app-400 mt-1">Drag any item to the canvas</p>
        <input
          className="input mt-2"
          placeholder="Search by name or description..."
          value={query}
          onChange={(event) => setQuery(event.target.value)}
        />
      </div>
      <div className="p-3 space-y-4">
        {grouped.map((section) => (
          <section key={section.category} className="panel-muted rounded-xl p-2.5">
            <div className="mb-2.5 flex items-center justify-between gap-2">
              <h3 className="text-xs uppercase tracking-[0.13em] text-app-300">{section.label}</h3>
              <span className="text-[10px] px-2 py-0.5 rounded-full border border-app-700 text-app-400">
                {section.items.length}/{section.total}
              </span>
            </div>
            <div className="space-y-2">
              {section.items.map((item) => (
                <button
                  key={item.id}
                  className="panel-muted w-full rounded-lg p-2.5 text-left transition-colors"
                  draggable
                  onDragStart={(event) => onDragStart(item, event)}
                >
                  <div className="flex items-start justify-between gap-2">
                    <p className="text-sm text-app-100 font-medium">{item.label}</p>
                    <span className="text-[10px] uppercase tracking-[0.08em] text-app-400 border border-app-700 rounded px-1.5 py-0.5">
                      {item.id}
                    </span>
                  </div>
                  <p className="text-xs text-app-300 mt-1.5 leading-relaxed">{item.description}</p>
                </button>
              ))}
              {section.items.length === 0 ? (
                <p className="text-xs text-app-400 border border-dashed border-app-700 rounded-lg px-2 py-2">
                  No matching components in this group.
                </p>
              ) : null}
            </div>
          </section>
        ))}
      </div>
    </aside>
  );
}
