import type { SavedEvaluationSnapshot } from "./schema";

interface EvaluacionRow {
  id: string;
  nombre: string;
  finca: string | null;
  creado_en: string;
}

async function apiFetch<T>(
  path: string,
  options?: RequestInit,
): Promise<T> {
  const response = await fetch(path, options);

  if (!response.ok) {
    const data = await response.json().catch(() => null) as { error?: string } | null;
    throw new Error(data?.error ?? `Error ${response.status} en ${path}`);
  }

  return response.json() as Promise<T>;
}

export async function listSavedEvaluations(): Promise<SavedEvaluationSnapshot[]> {
  try {
    const rows = await apiFetch<EvaluacionRow[]>("/api/evaluaciones");

    const snapshots = await Promise.all(
      rows.map((row) =>
        apiFetch<SavedEvaluationSnapshot>(`/api/evaluaciones/${row.id}`),
      ),
    );

    return snapshots.map((snapshot) => ({
      ...snapshot,
      attachmentsByCriterion: snapshot.attachmentsByCriterion ?? {},
    }));
  } catch (error) {
    console.error("No fue posible listar las evaluaciones desde SQLite:", error);
    return [];
  }
}

export async function saveEvaluation(snapshot: SavedEvaluationSnapshot): Promise<void> {
  await apiFetch<{ ok: boolean }>("/api/evaluaciones", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(snapshot),
  });
}

export async function deleteEvaluation(id: string): Promise<void> {
  await apiFetch<{ ok: boolean }>(`/api/evaluaciones/${id}`, {
    method: "DELETE",
  });
}
