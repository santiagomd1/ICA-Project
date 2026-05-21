import type {
  ContextInput,
  CriterionDefinition,
  FarmDetails,
  GeneratedAiFeedback,
  GlobalEvaluationResult,
} from "./schema";

interface FeedbackRequestPayload {
  context: ContextInput;
  farmDetails: FarmDetails;
  globalResult: GlobalEvaluationResult;
  criteria: Array<{
    id: string;
    criterion: string;
    level: string;
    totalPoints: number;
    maxScore: number;
    answeredQuestions: number;
    totalQuestions: number;
    isNotApplicable: boolean;
    strengths: string[];
    priorities: string[];
    section: string;
    implementationPrecision: string;
    attachmentsCount: number;
  }>;
  attachmentsSummary: {
    totalAttachments: number;
    byCriterion: Record<string, number>;
  };
}

function buildPayload(
  context: ContextInput,
  farmDetails: FarmDetails,
  criteria: CriterionDefinition[],
  globalResult: GlobalEvaluationResult,
  attachmentCounts: Record<string, number>,
): FeedbackRequestPayload {
  const criteriaById = new Map(criteria.map((criterion) => [criterion.id, criterion]));
  const totalAttachments = Object.values(attachmentCounts).reduce(
    (sum, count) => sum + count,
    0,
  );

  return {
    context,
    farmDetails,
    globalResult,
    criteria: globalResult.criterionResults.map((result) => ({
      id: result.criterionId,
      criterion: result.criterion,
      level: result.level,
      totalPoints: result.totalPoints,
      maxScore: result.maxScore,
      answeredQuestions: result.answeredQuestions,
      totalQuestions: result.totalQuestions,
      isNotApplicable: result.isNotApplicable,
      strengths: result.strengths,
      priorities: result.priorities,
      section: criteriaById.get(result.criterionId)?.evidence.section ?? "No registrada",
      implementationPrecision:
        criteriaById.get(result.criterionId)?.implementationPrecision ?? "sin dato",
      attachmentsCount: attachmentCounts[result.criterionId] ?? 0,
    })),
    attachmentsSummary: {
      totalAttachments,
      byCriterion: attachmentCounts,
    },
  };
}

export async function requestAiFeedback(
  context: ContextInput,
  farmDetails: FarmDetails,
  criteria: CriterionDefinition[],
  globalResult: GlobalEvaluationResult,
  attachmentCounts: Record<string, number>,
): Promise<GeneratedAiFeedback> {
  const response = await fetch("/api/ai-feedback", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify(
      buildPayload(context, farmDetails, criteria, globalResult, attachmentCounts),
    ),
  });

  if (!response.ok) {
    const data = (await response.json().catch(() => null)) as { error?: string } | null;
    throw new Error(data?.error ?? "No fue posible obtener retroalimentación desde el backend.");
  }

  return (await response.json()) as GeneratedAiFeedback;
}
