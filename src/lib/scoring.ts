import type {
  CriterionDefinition,
  EvaluationResult,
  GlobalEvaluationResult,
  ScoreBand,
  SurveyAnswer,
  WelfareLevel,
} from "./schema";

function resolveLevel(
  score: number,
  bands: ScoreBand[],
): WelfareLevel {
  const match = bands.find((band) => score >= band.min && score <= band.max);
  return match?.level ?? "Bajo";
}

export function evaluateCriterion(
  criterion: CriterionDefinition,
  answers: SurveyAnswer[],
  isNotApplicable = false,
): EvaluationResult {
  if (isNotApplicable) {
    return {
      criterionId: criterion.id,
      criterion: criterion.criterion,
      totalPoints: criterion.maxScore,
      maxScore: criterion.maxScore,
      level: "Excelente",
      answeredQuestions: 0,
      totalQuestions: criterion.questions.length,
      isNotApplicable: true,
      findings: [],
      strengths: ["El criterio fue marcado como no aplicable y no penaliza el puntaje del predio."],
      priorities: [],
    };
  }

  const findings = criterion.questions.map((question) => {
    const answer = answers.find((item) => item.questionId === question.id);
    const option = question.options.find((item) => item.id === answer?.optionId);

    return {
      questionId: question.id,
      prompt: question.prompt,
      selectedLabel: option?.label ?? "Sin responder",
      points: option?.points ?? 0,
      rationale:
        option?.rationale ??
        "La pregunta no ha sido respondida, por lo que no puede respaldar cumplimiento del criterio.",
    };
  });

  const totalPoints = findings.reduce((sum, item) => sum + item.points, 0);
  const level = resolveLevel(totalPoints, criterion.scoreBands);
  const strengths = findings
    .filter((item) => item.points === 2)
    .map((item) => `${item.prompt}: ${item.selectedLabel}`);
  const priorities = findings
    .filter((item) => item.points <= 1)
    .sort((a, b) => a.points - b.points)
    .map((item) => `${item.prompt}: ${item.selectedLabel}`);

  return {
    criterionId: criterion.id,
    criterion: criterion.criterion,
    totalPoints,
    maxScore: criterion.maxScore,
    level,
    answeredQuestions: answers.length,
    totalQuestions: criterion.questions.length,
    isNotApplicable: false,
    findings,
    strengths,
    priorities,
  };
}

export function evaluatePredio(
  criteria: CriterionDefinition[],
  answersByCriterion: Record<string, SurveyAnswer[]>,
  notApplicableCriterionIds: string[],
  globalBands: ScoreBand[],
  totalMaxScore: number,
): GlobalEvaluationResult {
  const criterionResults = criteria.map((criterion) =>
    evaluateCriterion(
      criterion,
      answersByCriterion[criterion.id] ?? [],
      notApplicableCriterionIds.includes(criterion.id),
    ),
  );

  const totalPoints = criterionResults.reduce(
    (sum, criterionResult) => sum + criterionResult.totalPoints,
    0,
  );
  const percentage =
    totalMaxScore === 0 ? 0 : Number(((totalPoints / totalMaxScore) * 100).toFixed(2));
  const pendingCriteria = criterionResults
    .filter(
      (criterionResult) =>
        !criterionResult.isNotApplicable &&
        criterionResult.answeredQuestions < criterionResult.totalQuestions,
    )
    .map((criterionResult) => criterionResult.criterion);
  const strongestCriteria = [...criterionResults]
    .sort(
      (a, b) =>
        b.totalPoints / Math.max(b.maxScore, 1) - a.totalPoints / Math.max(a.maxScore, 1),
    )
    .slice(0, 3)
    .map((criterionResult) => criterionResult.criterion);
  const weakestCriteria = [...criterionResults]
    .sort(
      (a, b) =>
        a.totalPoints / Math.max(a.maxScore, 1) - b.totalPoints / Math.max(b.maxScore, 1),
    )
    .slice(0, 3)
    .map((criterionResult) => criterionResult.criterion);

  return {
    totalPoints,
    totalMaxScore,
    percentage,
    level: resolveLevel(percentage, globalBands),
    completedCriteria: criterionResults.length - pendingCriteria.length,
    totalCriteria: criterionResults.length,
    pendingCriteria,
    strongestCriteria,
    weakestCriteria,
    criterionResults,
  };
}
