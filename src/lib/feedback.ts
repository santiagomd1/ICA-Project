import type {
  ContextInput,
  CriterionDefinition,
  EvaluationResult,
  FeedbackPacket,
  GlobalEvaluationResult,
} from "./schema";

const levelMessages = {
  Excelente:
    "El criterio evaluado se encuentra en un nivel excelente y puede usarse como referencia para estandarizar buenas prácticas.",
  Alto:
    "El criterio muestra un desempeño alto, aunque aún existen ajustes puntuales para reducir variabilidad operativa.",
  Medio:
    "El criterio presenta cumplimiento intermedio y requiere mejoras priorizadas para evitar que el bienestar se deteriore.",
  Bajo:
    "El criterio se encuentra en un nivel bajo y demanda acciones correctivas urgentes, porque el bienestar puede estar comprometido.",
} as const;

export function buildFeedbackPacket(
  criterion: CriterionDefinition,
  context: ContextInput,
  result: EvaluationResult,
): FeedbackPacket {
  if (result.isNotApplicable) {
    return {
      summary:
        `El criterio ${criterion.criterion} fue marcado como no aplicable para este predio, ` +
        "por lo que no descuenta puntaje en la evaluación global.",
      priorityActions: [
        "Verificar que la exclusión del criterio esté justificada y documentada durante la visita.",
      ],
      aiPrompt: [
        "Actúa como asistente técnico de bienestar animal.",
        `Explica por qué el criterio "${criterion.criterion}" fue marcado como no aplicable.`,
        `Contexto: especie=${context.species}, productor=${context.producerType}, sistema=${context.productionSystem}.`,
        "Aclara que el criterio no penaliza el puntaje final y sugiere qué evidencia conviene dejar registrada.",
      ].join("\n"),
    };
  }

  const summary =
    `${levelMessages[result.level]} ` +
    `Se obtuvieron ${result.totalPoints} de ${result.maxScore} puntos en ${criterion.criterion}, ` +
    `aplicable a ${context.species} en sistema ${context.productionSystem.replace("_", " ")}.`;

  const priorityActions =
    result.priorities.length > 0
      ? result.priorities.slice(0, 4).map((item, index) => {
          const prefix = index === 0 ? "Prioridad alta" : "Prioridad";
          return `${prefix}: corregir ${item.toLowerCase()}.`;
        })
      : [
          "Mantener la rutina de verificación del recurso hídrico y documentar la práctica actual como estándar interno.",
        ];

  const aiPrompt = [
    "Actúa como asistente técnico de bienestar animal.",
    `Resume el resultado del criterio "${criterion.criterion}" sin cambiar el puntaje oficial.`,
    `Contexto: especie=${context.species}, productor=${context.producerType}, sistema=${context.productionSystem}.`,
    `Resultado oficial: ${result.totalPoints}/${result.maxScore} puntos, nivel ${result.level}.`,
    "Hallazgos por pregunta:",
    ...result.findings.map(
      (item) =>
        `- ${item.prompt}: ${item.selectedLabel}. Justificación: ${item.rationale}`,
    ),
    "Entrega tres apartados: 1) interpretación del resultado, 2) acciones prioritarias, 3) riesgos si no se corrige.",
  ].join("\n");

  return {
    summary,
    priorityActions,
    aiPrompt,
  };
}

export function buildGlobalFeedbackPacket(
  context: ContextInput,
  globalResult: GlobalEvaluationResult,
): FeedbackPacket {
  const summary =
    `El predio acumula ${globalResult.totalPoints} de ${globalResult.totalMaxScore} puntos ` +
    `(${globalResult.percentage}%), con un nivel global ${globalResult.level}. ` +
    `Se han completado ${globalResult.completedCriteria} de ${globalResult.totalCriteria} criterios aplicables ` +
    `para ${context.species} en sistema ${context.productionSystem.replace("_", " ")}.`;

  const priorityActions =
    globalResult.weakestCriteria.length > 0
      ? globalResult.weakestCriteria.map(
          (criterion, index) =>
            `${index === 0 ? "Prioridad alta" : "Prioridad"}: intervenir el criterio ${criterion}.`,
        )
      : ["Completar la evaluación de todos los criterios para priorizar acciones."];

  const aiPrompt = [
    "Actúa como asistente técnico de bienestar animal.",
    "Redacta una retroalimentación global del predio sin alterar el puntaje oficial.",
    `Contexto: especie=${context.species}, productor=${context.producerType}, sistema=${context.productionSystem}.`,
    `Resultado global: ${globalResult.totalPoints}/${globalResult.totalMaxScore} puntos, ${globalResult.percentage}%, nivel ${globalResult.level}.`,
    `Criterios con mejor desempeño: ${globalResult.strongestCriteria.join(", ") || "sin datos"}.`,
    `Criterios con mayor prioridad: ${globalResult.weakestCriteria.join(", ") || "sin datos"}.`,
    `Criterios pendientes: ${globalResult.pendingCriteria.join(", ") || "ninguno"}.`,
    "Entrega cuatro apartados: 1) lectura global, 2) riesgos principales, 3) acciones priorizadas, 4) siguientes verificaciones sugeridas.",
  ].join("\n");

  return {
    summary,
    priorityActions,
    aiPrompt,
  };
}
