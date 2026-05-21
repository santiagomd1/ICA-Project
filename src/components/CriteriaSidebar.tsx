import type { CriterionDefinition, GlobalEvaluationResult } from "../lib/schema";

interface CriteriaSidebarProps {
  criteria: CriterionDefinition[];
  selectedCriterionId: string;
  onSelect: (criterionId: string) => void;
  globalResult: GlobalEvaluationResult;
  revealScores?: boolean;
}

export function CriteriaSidebar({
  criteria,
  selectedCriterionId,
  onSelect,
  globalResult,
  revealScores = false,
}: CriteriaSidebarProps) {
  const resultsById = new Map(
    globalResult.criterionResults.map((result) => [result.criterionId, result]),
  );

  return (
    <aside className="card sidebar">
      <div className="section-heading">
        <div>
          <p className="eyebrow">Criterios</p>
          <h2>{criteria.length} aplicables</h2>
        </div>
        <span className={`pill pill-${globalResult.level.toLowerCase()}`}>
          {revealScores ? globalResult.level : "Encuesta activa"}
        </span>
      </div>

      <p className="muted">
        Avance: {globalResult.completedCriteria}/{globalResult.totalCriteria} criterios
      </p>

      <div className="criteria-list">
        {criteria.map((criterion) => {
          const result = resultsById.get(criterion.id);
          const isSelected = criterion.id === selectedCriterionId;

          return (
            <button
              key={criterion.id}
              type="button"
              className={`criteria-item ${isSelected ? "criteria-item-active" : ""}`}
              onClick={() => onSelect(criterion.id)}
            >
              <span className="criteria-title-row">
                <span className="criteria-title">{criterion.criterion}</span>
                {result?.isNotApplicable ? (
                  <span className="mini-pill mini-pill-neutral">N/A</span>
                ) : null}
              </span>
              <small>
                {result?.isNotApplicable
                  ? "No aplicable"
                  : revealScores
                    ? `${result?.totalPoints ?? 0}/${criterion.maxScore} puntos`
                    : result && result.answeredQuestions === result.totalQuestions
                      ? "Completado"
                      : `${result?.answeredQuestions ?? 0}/${criterion.questions.length} respondidas`}
              </small>
            </button>
          );
        })}
      </div>
    </aside>
  );
}
