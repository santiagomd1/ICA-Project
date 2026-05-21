import type {
  AttachmentsByCriterion,
  ContextInput,
  CriterionDefinition,
  FarmDetails,
  GeneratedAiFeedback,
  GlobalEvaluationResult,
  SavedEvaluationSnapshot,
} from "./schema";

function sanitizeFilename(value: string) {
  return value
    .toLowerCase()
    .replace(/[^a-z0-9-_]+/gi, "-")
    .replace(/-+/g, "-")
    .replace(/^-|-$/g, "");
}

function triggerDownload(filename: string, content: string, mimeType: string) {
  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  link.click();
  URL.revokeObjectURL(url);
}

function formatDate(value: string) {
  if (!value) {
    return "Sin registrar";
  }
  try {
    return new Date(value).toLocaleString("es-CO");
  } catch {
    return value;
  }
}

function buildMapsUrl(farm: FarmDetails) {
  const lat = farm.location.latitude.trim();
  const lng = farm.location.longitude.trim();
  if (lat && lng) {
    return `https://www.google.com/maps?q=${encodeURIComponent(`${lat},${lng}`)}`;
  }
  return "";
}

export function exportEvaluationJson(
  snapshot: SavedEvaluationSnapshot,
  globalResult: GlobalEvaluationResult,
  aiFeedback?: GeneratedAiFeedback | null,
) {
  const filename = `${sanitizeFilename(snapshot.name || snapshot.farmDetails.farmName || "evaluacion-ica")}.json`;
  const content = JSON.stringify(
    {
      snapshot,
      globalResult,
      aiFeedback: aiFeedback ?? null,
    },
    null,
    2,
  );

  triggerDownload(filename, content, "application/json");
}

function buildHeader(
  context: ContextInput,
  farm: FarmDetails,
  snapshot: SavedEvaluationSnapshot,
) {
  const mapsUrl = buildMapsUrl(farm);
  return [
    `Nombre de la evaluacion: ${snapshot.name}`,
    `Nombre de la finca: ${farm.farmName || "Sin registrar"}`,
    `Fecha de creacion: ${formatDate(snapshot.createdAt)}`,
    `Fecha y hora de evaluacion: ${formatDate(farm.evaluationDateTime)}`,
    `Evaluador tecnico: ${farm.evaluatorName || "Sin registrar"}`,
    `Quien responde: ${farm.respondentName || "Sin registrar"}`,
    `Tipo de respondiente: ${context.respondentType}`,
    `Productor: ${context.producerType}`,
    `Sistema productivo: ${context.productionSystem}`,
    `Especie: ${context.species}`,
    "",
    "Ubicacion:",
    `- Departamento: ${farm.location.department || "Sin registrar"}`,
    `- Municipio: ${farm.location.municipality || "Sin registrar"}`,
    `- Vereda: ${farm.location.vereda || "Sin registrar"}`,
    `- Latitud: ${farm.location.latitude || "Sin registrar"}`,
    `- Longitud: ${farm.location.longitude || "Sin registrar"}`,
    mapsUrl ? `- Google Maps: ${mapsUrl}` : "- Google Maps: Sin coordenadas registradas",
    "",
    "Datos productivos:",
    `- Area de la finca (hectareas): ${farm.areaHectares}`,
    `- Total de animales: ${farm.totalAnimals}`,
    `- Cria: ${farm.ageGroups.cria}`,
    `- Levante: ${farm.ageGroups.levante}`,
    `- Engorde: ${farm.ageGroups.engorde}`,
  ].join("\n");
}

export function exportEvaluationReport(
  snapshot: SavedEvaluationSnapshot,
  criteria: CriterionDefinition[],
  globalResult: GlobalEvaluationResult,
  aiFeedback?: GeneratedAiFeedback | null,
) {
  const farm = snapshot.farmDetails;
  const totalAttachments = Object.values(snapshot.attachmentsByCriterion ?? {}).reduce(
    (sum, list) => sum + (list?.length ?? 0),
    0,
  );

  const lines = [
    "Reporte de evaluacion ICA por finca",
    "===================================",
    "",
    buildHeader(snapshot.context, farm, snapshot),
    "",
    "Resumen consolidado del predio",
    "------------------------------",
    `Resultado global: ${globalResult.totalPoints}/${globalResult.totalMaxScore} puntos (${globalResult.percentage}%)`,
    `Nivel global: ${globalResult.level}`,
    `Criterios completos: ${globalResult.completedCriteria}/${globalResult.totalCriteria}`,
    `Evidencias adjuntas: ${totalAttachments}`,
    "",
    "Resultados por criterio:",
    ...globalResult.criterionResults.map((result, index) => {
      const criterion = criteria.find((item) => item.id === result.criterionId);
      const attachmentsCount =
        snapshot.attachmentsByCriterion?.[result.criterionId]?.length ?? 0;
      return [
        `${String(index + 1).padStart(2, "0")}. ${result.criterion}`,
        `    Libertad: ${criterion?.freedom ?? "sin dato"}`,
        `    Puntaje: ${result.isNotApplicable ? "N/A" : `${result.totalPoints}/${result.maxScore}`}`,
        `    Nivel: ${result.level}`,
        `    Metodo: ${criterion?.method ?? "sin dato"}`,
        `    Precision: ${criterion?.implementationPrecision ?? "sin dato"}`,
        `    Adjuntos: ${attachmentsCount}`,
        `    No aplica: ${result.isNotApplicable ? "si" : "no"}`,
      ].join("\n");
    }),
    "",
    "Criterios prioritarios:",
    ...globalResult.weakestCriteria.map((item) => `- ${item}`),
    "",
    "Criterios fuertes:",
    ...globalResult.strongestCriteria.map((item) => `- ${item}`),
  ];

  if (totalAttachments > 0) {
    lines.push("", "Evidencias adjuntas por criterio:");
    for (const criterionResult of globalResult.criterionResults) {
      const items = snapshot.attachmentsByCriterion?.[criterionResult.criterionId] ?? [];
      if (items.length === 0) {
        continue;
      }
      lines.push(`- ${criterionResult.criterion}:`);
      for (const attachment of items) {
        lines.push(
          `    * ${attachment.name} (${attachment.mimeType}, ${attachment.size} bytes)`,
        );
      }
    }
  }

  if (aiFeedback) {
    lines.push(
      "",
      "Retroalimentacion IA estructurada:",
      `Resumen: ${aiFeedback.summary}`,
      "Fuente: OpenAI",
      `Generado: ${formatDate(aiFeedback.generatedAt)}`,
      aiFeedback.model ? `Modelo: ${aiFeedback.model}` : "",
      "",
      "Acciones sugeridas por IA:",
      ...aiFeedback.priorityActions.map((item) => `- ${item}`),
      "",
      "Riesgos identificados por IA:",
      ...aiFeedback.risks.map((item) => `- ${item}`),
      "",
      "Siguientes verificaciones sugeridas por IA:",
      ...aiFeedback.nextChecks.map((item) => `- ${item}`),
      "",
      "Detalle IA por criterio:",
      ...aiFeedback.criteria.flatMap((item) => [
        `- ${item.criterion} [${item.priority}]`,
        `  Interpretacion: ${item.interpretation}`,
        `  Riesgo clave: ${item.keyRisk}`,
        `  Accion recomendada: ${item.recommendedAction}`,
        `  Siguiente verificacion: ${item.followUpCheck}`,
      ]),
    );
  }

  const filename = `${sanitizeFilename(snapshot.name || farm.farmName || "evaluacion-ica")}.txt`;
  triggerDownload(
    filename,
    lines.filter((line) => line !== undefined && line !== null).join("\n"),
    "text/plain;charset=utf-8",
  );
}

function escapeHtml(value: string) {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

export function exportEvaluationHtml(
  snapshot: SavedEvaluationSnapshot,
  criteria: CriterionDefinition[],
  globalResult: GlobalEvaluationResult,
  aiFeedback?: GeneratedAiFeedback | null,
) {
  const farm = snapshot.farmDetails;
  const mapsUrl = buildMapsUrl(farm);
  const totalAttachments = Object.values(snapshot.attachmentsByCriterion ?? {}).reduce(
    (sum, list) => sum + (list?.length ?? 0),
    0,
  );

  const criteriaRows = globalResult.criterionResults
    .map((result, index) => {
      const criterion = criteria.find((item) => item.id === result.criterionId);
      const attachments = snapshot.attachmentsByCriterion?.[result.criterionId] ?? [];
      return `
        <tr>
          <td>${index + 1}</td>
          <td>${escapeHtml(result.criterion)}</td>
          <td>${escapeHtml(criterion?.freedom ?? "-")}</td>
          <td>${result.isNotApplicable ? "N/A" : `${result.totalPoints}/${result.maxScore}`}</td>
          <td>${escapeHtml(result.level)}</td>
          <td>${attachments.length}</td>
        </tr>`;
    })
    .join("");

  const aiSection = aiFeedback
    ? `
      <h2>Retroalimentación IA</h2>
      <p>${escapeHtml(aiFeedback.summary)}</p>
      <h3>Acciones priorizadas</h3>
      <ul>${aiFeedback.priorityActions
        .map((item) => `<li>${escapeHtml(item)}</li>`)
        .join("")}</ul>
      <h3>Riesgos</h3>
      <ul>${aiFeedback.risks
        .map((item) => `<li>${escapeHtml(item)}</li>`)
        .join("")}</ul>
      <h3>Siguientes verificaciones</h3>
      <ul>${aiFeedback.nextChecks
        .map((item) => `<li>${escapeHtml(item)}</li>`)
        .join("")}</ul>
      <h3>Detalle por criterio (IA)</h3>
      <ul>
        ${aiFeedback.criteria
          .map(
            (item) => `
          <li>
            <strong>${escapeHtml(item.criterion)}</strong> [${escapeHtml(item.priority)}]<br/>
            <em>Interpretación:</em> ${escapeHtml(item.interpretation)}<br/>
            <em>Riesgo clave:</em> ${escapeHtml(item.keyRisk)}<br/>
            <em>Acción recomendada:</em> ${escapeHtml(item.recommendedAction)}<br/>
            <em>Verificación:</em> ${escapeHtml(item.followUpCheck)}
          </li>`,
          )
          .join("")}
      </ul>
    `
    : "";

  const html = `<!DOCTYPE html>
<html lang="es">
  <head>
    <meta charset="utf-8" />
    <title>Informe ICA - ${escapeHtml(farm.farmName || snapshot.name)}</title>
    <style>
      body { font-family: Inter, system-ui, sans-serif; color: #0f172a; padding: 24px; }
      h1, h2, h3 { color: #1d4ed8; }
      table { width: 100%; border-collapse: collapse; margin: 16px 0; }
      th, td { border: 1px solid #cbd5e1; padding: 8px; text-align: left; vertical-align: top; }
      th { background: #eff6ff; }
      .total-row td { background: #f8fbff; font-weight: 700; }
      .meta { display: grid; grid-template-columns: repeat(auto-fit, minmax(220px, 1fr)); gap: 12px; }
      .meta div { padding: 10px; border-radius: 8px; border: 1px solid #d9e3f0; background: #f8fbff; }
      .meta span { display: block; color: #64748b; font-size: 0.85rem; }
      .meta strong { display: block; margin-top: 4px; }
      a { color: #1d4ed8; }
    </style>
  </head>
  <body>
    <h1>Informe de evaluación ICA - ${escapeHtml(farm.farmName || snapshot.name)}</h1>
    <p><strong>Evaluación:</strong> ${escapeHtml(snapshot.name)}</p>
    <p><strong>Generado:</strong> ${escapeHtml(new Date().toLocaleString("es-CO"))}</p>

    <h2>Información de la finca</h2>
    <div class="meta">
      <div><span>Finca</span><strong>${escapeHtml(farm.farmName || "Sin registrar")}</strong></div>
      <div><span>Evaluador</span><strong>${escapeHtml(farm.evaluatorName || "Sin registrar")}</strong></div>
      <div><span>Quien responde</span><strong>${escapeHtml(farm.respondentName || "Sin registrar")}</strong></div>
      <div><span>Fecha de evaluación</span><strong>${escapeHtml(formatDate(farm.evaluationDateTime))}</strong></div>
      <div><span>Departamento</span><strong>${escapeHtml(farm.location.department || "Sin registrar")}</strong></div>
      <div><span>Municipio</span><strong>${escapeHtml(farm.location.municipality || "Sin registrar")}</strong></div>
      <div><span>Vereda</span><strong>${escapeHtml(farm.location.vereda || "Sin registrar")}</strong></div>
      <div><span>Coordenadas</span><strong>${escapeHtml(
        farm.location.latitude && farm.location.longitude
          ? `${farm.location.latitude}, ${farm.location.longitude}`
          : "Sin registrar",
      )}</strong></div>
      <div><span>Área (hectáreas)</span><strong>${farm.areaHectares}</strong></div>
      <div><span>Total animales</span><strong>${farm.totalAnimals}</strong></div>
      <div><span>Cría</span><strong>${farm.ageGroups.cria}</strong></div>
      <div><span>Levante</span><strong>${farm.ageGroups.levante}</strong></div>
      <div><span>Engorde</span><strong>${farm.ageGroups.engorde}</strong></div>
      <div><span>Sistema productivo</span><strong>${escapeHtml(snapshot.context.productionSystem)}</strong></div>
      <div><span>Tipo productor</span><strong>${escapeHtml(snapshot.context.producerType)}</strong></div>
      <div><span>Especie</span><strong>${escapeHtml(snapshot.context.species)}</strong></div>
    </div>
    ${
      mapsUrl
        ? `<p><a href="${mapsUrl}" target="_blank" rel="noreferrer">Ver ubicación en Google Maps</a></p>`
        : ""
    }

    <h2>Resumen consolidado por criterio</h2>
    <table>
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
        ${criteriaRows}
        <tr class="total-row">
          <td colspan="3">Consolidado total del predio</td>
          <td>${globalResult.totalPoints}/${globalResult.totalMaxScore}</td>
          <td>${escapeHtml(globalResult.level)} (${globalResult.percentage}%)</td>
          <td>${totalAttachments}</td>
        </tr>
      </tbody>
    </table>

    ${aiSection}
  </body>
</html>`;

  const filename = `${sanitizeFilename(snapshot.name || farm.farmName || "evaluacion-ica")}.html`;
  triggerDownload(filename, html, "text/html;charset=utf-8");
}
