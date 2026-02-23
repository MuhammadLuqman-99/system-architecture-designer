"use client";

import { useMemo, useState, type DragEvent } from "react";
import { CATEGORY_LABELS, COMPONENT_CATALOG, type ComponentCategory, type ComponentDefinition } from "@arch/shared";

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
        items
      };
    });
  }, [query]);

  return (
    <aside className="panel w-[300px] h-full overflow-y-auto">
      <div className="p-3 border-b border-app-700">
        <p className="text-xs uppercase tracking-[0.15em] text-app-400">Components</p>
        <input
          className="input mt-2"
          placeholder="Search components..."
          value={query}
          onChange={(event) => setQuery(event.target.value)}
        />
      </div>
      <div className="p-3 space-y-4">
        {grouped.map((section) => (
          <section key={section.category}>
            <h3 className="text-xs uppercase tracking-[0.12em] text-app-400 mb-2">{section.label}</h3>
            <div className="space-y-2">
              {section.items.map((item) => (
                <button
                  key={item.id}
                  className="panel-muted w-full rounded-md p-2 text-left hover:bg-app-800 transition-colors"
                  draggable
                  onDragStart={(event) => onDragStart(item, event)}
                >
                  <p className="text-sm text-app-100">{item.label}</p>
                  <p className="text-xs text-app-400 mt-1">{item.description}</p>
                </button>
              ))}
              {section.items.length === 0 ? <p className="text-xs text-app-400">No matches</p> : null}
            </div>
          </section>
        ))}
      </div>
    </aside>
  );
}
