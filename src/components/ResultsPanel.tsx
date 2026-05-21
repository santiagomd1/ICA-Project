import { methodologyOverview } from "../data/methodology";
import type {
  ContextInput,
  CriterionDefinition,
  EvaluationResult,
  FeedbackPacket,
  GeneratedAiFeedback,
  GlobalEvaluationResult,
} from "../lib/schema";

interface ResultsPanelProps {
  context: ContextInput;
  criterion: CriterionDefinition;
  result: EvaluationResult;
  feedback: FeedbackPacket;
  globalResult: GlobalEvaluationResult;
  globalFeedback: FeedbackPacket;
  aiFeedback: GeneratedAiFeedback | null;
  isGeneratingAiFeedback: boolean;
  aiFeedbackError: string | null;
}

function producerMaxScore(producerType: ContextInput["producerType"]) {
  return methodologyOverview.finalScoringByProducer[producerType].maxScore;
}

export function ResultsPanel({
  context,
  criterion,
  result,
  feedback,
  globalResult,
  globalFeedback,
  aiFeedback,
  isGeneratingAiFeedback,
  aiFeedbackError,
}: ResultsPanelProps) {
  const aiCriteria = aiFeedback?.criteria ?? [];
  const hasStructuredAiCriteria = aiCriteria.length > 0;

  return (
    <article className="card">
      <div className="section-heading">
        <div>
          <p className="eyebrow">Resultado</p>
          <h2>
            {result.level}: {result.totalPoints}/{result.maxScore}
          </h2>
        </div>
        <span className={`pill pill-${result.level.toLowerCase()}`}>
          {result.level}
        </span>
      </div>

      <p className="muted">{feedback.summary}</p>

      <div className="score-grid">
        <div className="metric">
          <span>Preguntas respondidas</span>
          <strong>
            {result.answeredQuestions}/{result.totalQuestions}
          </strong>
        </div>
        <div className="metric">
          <span>Puntaje máximo del predio</span>
          <strong>{producerMaxScore(context.producerType)}</strong>
        </div>
        <div className="metric">
          <span>Puntaje global actual</span>
          <strong>
            {globalResult.totalPoints}/{producerMaxScore(context.producerType)}
          </strong>
        </div>
        <div className="metric">
          <span>Implementación</span>
          <strong>
            {criterion.implementationPrecision === "exacta"
              ? "Exacta"
              : "Aproximada"}
          </strong>
        </div>
        <div className="metric">
          <span>Resultado global</span>
          <strong>
            {globalResult.level} ({globalResult.percentage}%)
          </strong>
        </div>
      </div>

      <h3>Acciones priorizadas</h3>
      <ul className="bullet-list">
        {feedback.priorityActions.map((item) => (
          <li key={item}>{item}</li>
        ))}
      </ul>

      <h3>Fortalezas detectadas</h3>
      <ul className="bullet-list">
        {(result.strengths.length > 0 ? result.strengths : ["Aún no hay fortalezas claras registradas."]).map(
          (item) => (
            <li key={item}>{item}</li>
          ),
        )}
      </ul>

      <h3>Resumen global del predio</h3>
      <p className="muted">{globalFeedback.summary}</p>
      <ul className="bullet-list">
        {globalFeedback.priorityActions.map((item) => (
          <li key={item}>{item}</li>
        ))}
      </ul>

      <div className="metric-stack">
        <div className="metric">
          <span>Fortalezas globales</span>
          <strong>{globalResult.strongestCriteria.join(", ") || "Sin datos"}</strong>
        </div>
        <div className="metric">
          <span>Criterios pendientes</span>
          <strong>{globalResult.pendingCriteria.join(", ") || "Ninguno"}</strong>
        </div>
        <div className="metric">
          <span>Notas normativas</span>
          <strong>{criterion.implementationNotes?.[0] ?? "Sin nota adicional"}</strong>
        </div>
        <div className="metric">
          <span>Sección normativa</span>
          <strong>{criterion.evidence.section}</strong>
        </div>
      </div>

      <h3>Retroalimentación IA</h3>
      {isGeneratingAiFeedback ? (
        <p className="muted">Generando interpretación técnica con OpenAI...</p>
      ) : aiFeedbackError ? (
        <div className="callout warning-callout">
          <strong>No se pudo generar la retroalimentación IA.</strong>
          <p>{aiFeedbackError}</p>
        </div>
      ) : aiFeedback ? (
        <>
          <p className="muted">{aiFeedback.summary}</p>
          <div className="score-grid">
            <div className="metric">
              <span>Fuente</span>
              <strong>OpenAI</strong>
            </div>
            <div className="metric">
              <span>Generado</span>
              <strong>{new Date(aiFeedback.generatedAt).toLocaleString("es-CO")}</strong>
            </div>
            <div className="metric">
              <span>Modelo</span>
              <strong>{aiFeedback.model ?? "No reportado"}</strong>
            </div>
          </div>

          <h3>Acciones sugeridas por IA</h3>
          <ul className="bullet-list">
            {aiFeedback.priorityActions.map((item) => (
              <li key={item}>{item}</li>
            ))}
          </ul>

          <h3>Riesgos principales</h3>
          <ul className="bullet-list">
            {aiFeedback.risks.map((item) => (
              <li key={item}>{item}</li>
            ))}
          </ul>

          <h3>Siguientes verificaciones</h3>
          <ul className="bullet-list">
            {aiFeedback.nextChecks.map((item) => (
              <li key={item}>{item}</li>
            ))}
          </ul>

          {hasStructuredAiCriteria ? (
            <>
              <h3>Prioridades IA por criterio</h3>
              <div className="criteria-list">
                {aiCriteria.map((item) => (
                  <div key={item.criterionId} className="criteria-item">
                    <span className="criteria-title-row">
                      <span className="criteria-title">{item.criterion}</span>
                      <span className="mini-pill mini-pill-neutral">{item.priority}</span>
                    </span>
                    <small>{item.recommendedAction}</small>
                  </div>
                ))}
              </div>
            </>
          ) : null}
        </>
      ) : (
        <p className="muted">Finaliza la evaluación para solicitar la interpretación asistida.</p>
      )}
    </article>
  );
}
