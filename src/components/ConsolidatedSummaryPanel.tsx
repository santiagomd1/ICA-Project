import type {
  AttachmentsByCriterion,
  CriterionDefinition,
  FarmDetails,
  GlobalEvaluationResult,
} from "../lib/schema";

interface ConsolidatedSummaryPanelProps {
  criteria: CriterionDefinition[];
  globalResult: GlobalEvaluationResult;
  farmDetails: FarmDetails;
  attachmentsByCriterion: AttachmentsByCriterion;
}

function buildMapsUrl(latitude: string, longitude: string) {
  const lat = latitude.trim();
  const lng = longitude.trim();
  if (lat && lng) {
    return `https://www.google.com/maps?q=${encodeURIComponent(`${lat},${lng}`)}`;
  }
  return null;
}

export function ConsolidatedSummaryPanel({
  criteria,
  globalResult,
  farmDetails,
  attachmentsByCriterion,
}: ConsolidatedSummaryPanelProps) {
  const mapsUrl = buildMapsUrl(
    farmDetails.location.latitude,
    farmDetails.location.longitude,
  );
  const totalAttachments = Object.values(attachmentsByCriterion).reduce(
    (sum, list) => sum + (list?.length ?? 0),
    0,
  );

  return (
    <article className="card consolidated-card">
      <div className="section-heading">
        <div>
          <p className="eyebrow">Resumen consolidado</p>
          <h2>Informe final de la finca</h2>
        </div>
        <span className={`pill pill-${globalResult.level.toLowerCase()}`}>
          {globalResult.level}
        </span>
      </div>

      <p className="muted">
        Consolidado total del puntaje obtenido para cada uno de los criterios
        evaluados, junto con la información general del predio.
      </p>

      <h3>Información de la finca</h3>
      <div className="score-grid">
        <div className="metric">
          <span>Finca</span>
          <strong>{farmDetails.farmName || "Sin registrar"}</strong>
        </div>
        <div className="metric">
          <span>Evaluador técnico</span>
          <strong>{farmDetails.evaluatorName || "Sin registrar"}</strong>
        </div>
        <div className="metric">
          <span>Quien responde</span>
          <strong>{farmDetails.respondentName || "Sin registrar"}</strong>
        </div>
        <div className="metric">
          <span>Fecha de evaluación</span>
          <strong>
            {farmDetails.evaluationDateTime
              ? new Date(farmDetails.evaluationDateTime).toLocaleString("es-CO")
              : "Sin registrar"}
          </strong>
        </div>
        <div className="metric">
          <span>Departamento</span>
          <strong>{farmDetails.location.department || "Sin registrar"}</strong>
        </div>
        <div className="metric">
          <span>Municipio</span>
          <strong>{farmDetails.location.municipality || "Sin registrar"}</strong>
        </div>
        <div className="metric">
          <span>Vereda</span>
          <strong>{farmDetails.location.vereda || "Sin registrar"}</strong>
        </div>
        <div className="metric">
          <span>Coordenadas</span>
          <strong>
            {farmDetails.location.latitude && farmDetails.location.longitude
              ? `${farmDetails.location.latitude}, ${farmDetails.location.longitude}`
              : "Sin registrar"}
          </strong>
        </div>
        <div className="metric">
          <span>Área (hectáreas)</span>
          <strong>{farmDetails.areaHectares}</strong>
        </div>
        <div className="metric">
          <span>Total de animales</span>
          <strong>{farmDetails.totalAnimals}</strong>
        </div>
        <div className="metric">
          <span>Cría</span>
          <strong>{farmDetails.ageGroups.cria}</strong>
        </div>
        <div className="metric">
          <span>Levante</span>
          <strong>{farmDetails.ageGroups.levante}</strong>
        </div>
        <div className="metric">
          <span>Engorde</span>
          <strong>{farmDetails.ageGroups.engorde}</strong>
        </div>
        <div className="metric">
          <span>Evidencias adjuntas</span>
          <strong>{totalAttachments}</strong>
        </div>
      </div>

      {mapsUrl ? (
        <div className="button-row">
          <a
            className="button-link"
            href={mapsUrl}
            target="_blank"
            rel="noreferrer"
          >
            Abrir ubicación en Google Maps
          </a>
        </div>
      ) : null}

      <h3>Consolidado de puntajes por criterio</h3>
      <div className="criteria-table-wrapper">
        <table className="criteria-table">
          <thead>
            <tr>
              <th>#</th>
              <th>Criterio</th>
              <th>Libertad</th>
              <th>Puntaje</th>
              <th>Nivel</th>
              <th>Adjuntos</th>
            </tr>
          </thead>
          <tbody>
            {globalResult.criterionResults.map((result, index) => {
              const criterion = criteria.find(
                (item) => item.id === result.criterionId,
              );
              const attachmentsCount =
                attachmentsByCriterion[result.criterionId]?.length ?? 0;
              return (
                <tr key={result.criterionId}>
                  <td>{index + 1}</td>
                  <td>{result.criterion}</td>
                  <td>{criterion?.freedom ?? "—"}</td>
                  <td>
                    {result.isNotApplicable
                      ? "N/A"
                      : `${result.totalPoints}/${result.maxScore}`}
                  </td>
                  <td>
                    <span className={`mini-pill mini-pill-${result.level.toLowerCase()}`}>
                      {result.level}
                    </span>
                  </td>
                  <td>{attachmentsCount}</td>
                </tr>
              );
            })}
            <tr className="criteria-total-row">
              <td colSpan={3}>Consolidado total del predio</td>
              <td>
                <strong>
                  {globalResult.totalPoints}/{globalResult.totalMaxScore}
                </strong>
              </td>
              <td>
                <span className={`pill pill-${globalResult.level.toLowerCase()}`}>
                  {globalResult.level} ({globalResult.percentage}%)
                </span>
              </td>
              <td>{totalAttachments}</td>
            </tr>
          </tbody>
        </table>
      </div>
    </article>
  );
}
