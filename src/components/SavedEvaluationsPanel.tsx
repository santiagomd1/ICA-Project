import type { SavedEvaluationSnapshot } from "../lib/schema";

interface SavedEvaluationsPanelProps {
  evaluationName: string;
  onEvaluationNameChange: (value: string) => void;
  onSave: () => void;
  onExportJson: () => void;
  onExportReport: () => void;
  onExportHtml?: () => void;
  savedEvaluations: SavedEvaluationSnapshot[];
  onLoad: (snapshot: SavedEvaluationSnapshot) => void;
  onDelete: (id: string) => void;
  allowExport?: boolean;
}

export function SavedEvaluationsPanel({
  evaluationName,
  onEvaluationNameChange,
  onSave,
  onExportJson,
  onExportReport,
  onExportHtml,
  savedEvaluations,
  onLoad,
  onDelete,
  allowExport = true,
}: SavedEvaluationsPanelProps) {
  return (
    <article className="card">
      <div className="section-heading">
        <div>
          <p className="eyebrow">Persistencia</p>
          <h2>Guardar y exportar</h2>
        </div>
      </div>

      <div className="form-grid">
        <label>
          Nombre de la evaluación
          <input
            type="text"
            value={evaluationName}
            onChange={(event) => onEvaluationNameChange(event.target.value)}
            placeholder="Ej. Finca El Roble - visita 1"
          />
        </label>
      </div>

      <div className="button-row">
        <button type="button" onClick={onSave}>
          Guardar localmente
        </button>
        {allowExport ? (
          <>
            <button type="button" onClick={onExportJson}>
              Exportar JSON
            </button>
            <button type="button" onClick={onExportReport}>
              Exportar reporte (TXT)
            </button>
            {onExportHtml ? (
              <button
                type="button"
                className="primary-action"
                onClick={onExportHtml}
              >
                Exportar informe por finca (HTML)
              </button>
            ) : null}
          </>
        ) : null}
      </div>

      <h3>Evaluaciones guardadas</h3>
      <div className="saved-list">
        {savedEvaluations.length === 0 ? (
          <p className="muted">Aún no hay evaluaciones guardadas en este navegador.</p>
        ) : (
          savedEvaluations.map((snapshot) => (
            <div key={snapshot.id} className="saved-item">
              <div>
                <strong>{snapshot.name}</strong>
                <small>{new Date(snapshot.createdAt).toLocaleString("es-CO")}</small>
              </div>
              <div className="button-row button-row-compact">
                <button type="button" onClick={() => onLoad(snapshot)}>
                  Cargar
                </button>
                <button type="button" onClick={() => onDelete(snapshot.id)}>
                  Eliminar
                </button>
              </div>
            </div>
          ))
        )}
      </div>
    </article>
  );
}
