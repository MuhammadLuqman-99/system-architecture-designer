import type { DiagramState } from "@arch/shared";
import { apiFetch } from "@/lib/api-client";

export interface DiagramSummary {
  id: string;
  title: string;
  description: string | null;
  updated_at: string;
  created_at: string;
}

export interface DiagramDetail extends DiagramSummary {
  current_state: DiagramState;
}

export async function listDiagrams(accessToken: string) {
  return apiFetch<{ items: DiagramSummary[]; nextCursor: string | null }>("/api/v1/diagrams", {
    method: "GET",
    accessToken
  });
}

export async function createDiagram(
  accessToken: string,
  payload: {
    title: string;
    description?: string;
    state: DiagramState;
  }
) {
  return apiFetch<DiagramSummary>("/api/v1/diagrams", {
    method: "POST",
    body: JSON.stringify(payload),
    accessToken
  });
}

export async function getDiagram(accessToken: string, id: string) {
  return apiFetch<DiagramDetail>(`/api/v1/diagrams/${id}`, {
    method: "GET",
    accessToken
  });
}

export async function updateDiagram(
  accessToken: string,
  id: string,
  payload: {
    title?: string;
    description?: string | null;
    state?: DiagramState;
  }
) {
  return apiFetch<DiagramDetail>(`/api/v1/diagrams/${id}`, {
    method: "PUT",
    body: JSON.stringify(payload),
    accessToken
  });
}

export async function createVersion(accessToken: string, id: string, state?: DiagramState) {
  return apiFetch<{ id: string; diagram_id: string; version_number: number; created_at: string }>(
    `/api/v1/diagrams/${id}/versions`,
    {
      method: "POST",
      body: JSON.stringify(state ? { state } : {}),
      accessToken
    }
  );
}

export async function exportDiagramJson(accessToken: string, id: string) {
  return apiFetch<{
    id: string;
    title: string;
    updatedAt: string;
    state: DiagramState;
  }>(`/api/v1/diagrams/${id}/export/json`, {
    method: "GET",
    accessToken
  });
}
