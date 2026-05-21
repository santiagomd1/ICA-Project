import { useEffect, useMemo, useState } from "react";
import { CriteriaSidebar } from "./components/CriteriaSidebar";
import { ContextPanel } from "./components/ContextPanel";
import { Questionnaire } from "./components/Questionnaire";
import { ResultsPanel } from "./components/ResultsPanel";
import { ConsolidatedSummaryPanel } from "./components/ConsolidatedSummaryPanel";
import { SavedEvaluationsPanel } from "./components/SavedEvaluationsPanel";
import { getApplicableCriteria, methodologyOverview } from "./data/methodology";
import {
  exportEvaluationHtml,
  exportEvaluationJson,
  exportEvaluationReport,
} from "./lib/export";
import { buildFeedbackPacket, buildGlobalFeedbackPacket } from "./lib/feedback";
import { requestAiFeedback } from "./lib/aiFeedback";
import { evaluateCriterion, evaluatePredio } from "./lib/scoring";
import { deleteEvaluation, listSavedEvaluations, saveEvaluation } from "./lib/storage";
import type {
  AttachmentsByCriterion,
  ContextInput,
  CriterionAttachment,
  DraftContextInput,
  DraftFarmDetails,
  FarmDetails,
  GeneratedAiFeedback,
  SavedEvaluationSnapshot,
  SurveyAnswer,
} from "./lib/schema";

const emptyDraftContext: DraftContextInput = {
  respondentType: "",
  producerType: "",
  productionSystem: "",
  species: "",
};

const defaultContext: ContextInput = {
  respondentType: "productor",
  producerType: "pequeno",
  productionSystem: "lecheria",
  species: "bovino",
};

function getDefaultDateTimeLocal() {
  const now = new Date();
  const tzOffset = now.getTimezoneOffset() * 60000;
  return new Date(now.getTime() - tzOffset).toISOString().slice(0, 16);
}

const emptyDraftFarmDetails: DraftFarmDetails = {
  farmName: "",
  respondentName: "",
  evaluatorName: "",
  evaluationDateTime: getDefaultDateTimeLocal(),
  areaHectares: "",
  totalAnimals: "",
  ageGroups: { cria: "", levante: "", engorde: "" },
  location: {
    department: "",
    municipality: "",
    vereda: "",
    latitude: "",
    longitude: "",
  },
};

function toFarmDetails(draft: DraftFarmDetails): FarmDetails {
  return {
    farmName: draft.farmName.trim(),
    respondentName: draft.respondentName.trim(),
    evaluatorName: draft.evaluatorName.trim(),
    evaluationDateTime: draft.evaluationDateTime,
    areaHectares: typeof draft.areaHectares === "number" ? draft.areaHectares : 0,
    totalAnimals: typeof draft.totalAnimals === "number" ? draft.totalAnimals : 0,
    ageGroups: {
      cria: typeof draft.ageGroups.cria === "number" ? draft.ageGroups.cria : 0,
      levante:
        typeof draft.ageGroups.levante === "number" ? draft.ageGroups.levante : 0,
      engorde:
        typeof draft.ageGroups.engorde === "number" ? draft.ageGroups.engorde : 0,
    },
    location: {
      department: draft.location.department.trim(),
      municipality: draft.location.municipality.trim(),
      vereda: draft.location.vereda.trim(),
      latitude: draft.location.latitude.trim(),
      longitude: draft.location.longitude.trim(),
    },
  };
}

function toDraftFarmDetails(farm: FarmDetails): DraftFarmDetails {
  return {
    farmName: farm.farmName,
    respondentName: farm.respondentName,
    evaluatorName: farm.evaluatorName,
    evaluationDateTime: farm.evaluationDateTime || getDefaultDateTimeLocal(),
    areaHectares: farm.areaHectares,
    totalAnimals: farm.totalAnimals,
    ageGroups: {
      cria: farm.ageGroups.cria,
      levante: farm.ageGroups.levante,
      engorde: farm.ageGroups.engorde,
    },
    location: { ...farm.location },
  };
}

function upsertAnswer(
  current: SurveyAnswer[],
  next: SurveyAnswer,
): SurveyAnswer[] {
  const remaining = current.filter((item) => item.questionId !== next.questionId);
  return [...remaining, next];
}

function respondentLabel(context: ContextInput) {
  return {
    productor: "Productor o responsable del predio",
    administrador: "Administrador o encargado",
    medico_veterinario: "Médico veterinario",
    tecnico: "Técnico o profesional de campo",
    otro: "Otro perfil",
  }[context.respondentType];
}

function isContextComplete(context: DraftContextInput): context is ContextInput {
  return Boolean(
    context.respondentType &&
      context.producerType &&
      context.productionSystem &&
      context.species,
  );
}

function isFarmComplete(farm: DraftFarmDetails): boolean {
  return Boolean(
    farm.farmName.trim() &&
      farm.respondentName.trim() &&
      farm.evaluatorName.trim() &&
      farm.evaluationDateTime &&
      typeof farm.areaHectares === "number" &&
      farm.areaHectares > 0 &&
      typeof farm.totalAnimals === "number" &&
      farm.totalAnimals > 0 &&
      farm.location.department.trim() &&
      farm.location.municipality.trim() &&
      farm.location.vereda.trim(),
  );
}

function countCompletedIntroFields(
  evaluationName: string,
  context: DraftContextInput,
  farm: DraftFarmDetails,
) {
  return [
    evaluationName.trim(),
    context.respondentType,
    context.producerType,
    context.productionSystem,
    context.species,
    farm.farmName.trim(),
    farm.respondentName.trim(),
    farm.evaluatorName.trim(),
    farm.evaluationDateTime,
    typeof farm.areaHectares === "number" && farm.areaHectares > 0 ? "ok" : "",
    typeof farm.totalAnimals === "number" && farm.totalAnimals > 0 ? "ok" : "",
    farm.location.department.trim(),
    farm.location.municipality.trim(),
    farm.location.vereda.trim(),
  ].filter(Boolean).length;
}

const INTRO_TOTAL_FIELDS = 14;

const MAX_ATTACHMENT_BYTES = 5 * 1024 * 1024; // 5 MB por archivo

function readFileAsDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(reader.error ?? new Error("Error leyendo archivo"));
    reader.onload = () => resolve(String(reader.result ?? ""));
    reader.readAsDataURL(file);
  });
}

export default function App() {
  const [draftContext, setDraftContext] = useState<DraftContextInput>(emptyDraftContext);
  const [context, setContext] = useState<ContextInput>(defaultContext);
  const [draftFarmDetails, setDraftFarmDetails] = useState<DraftFarmDetails>(
    emptyDraftFarmDetails,
  );
  const [farmDetails, setFarmDetails] = useState<FarmDetails>(
    toFarmDetails(emptyDraftFarmDetails),
  );
  const [answersByCriterion, setAnswersByCriterion] = useState<
    Record<string, SurveyAnswer[]>
  >({});
  const [notApplicableCriterionIds, setNotApplicableCriterionIds] = useState<string[]>([]);
  const [attachmentsByCriterion, setAttachmentsByCriterion] =
    useState<AttachmentsByCriterion>({});
  const [evaluationName, setEvaluationName] = useState("");
  const [savedEvaluations, setSavedEvaluations] = useState<SavedEvaluationSnapshot[]>([]);
  const [phase, setPhase] = useState<"intro" | "survey" | "validating" | "results">("intro");
  const [aiFeedback, setAiFeedback] = useState<GeneratedAiFeedback | null>(null);
  const [isGeneratingAiFeedback, setIsGeneratingAiFeedback] = useState(false);
  const [aiFeedbackError, setAiFeedbackError] = useState<string | null>(null);
  const activeContext =
    phase === "intro" && isContextComplete(draftContext) ? draftContext : context;
  const applicableCriteria = useMemo(
    () => getApplicableCriteria(activeContext.producerType, activeContext.productionSystem),
    [activeContext],
  );
  const [selectedCriterionId, setSelectedCriterionId] = useState<string>("");
  const hasRequiredIntroData =
    evaluationName.trim().length > 0 &&
    isContextComplete(draftContext) &&
    isFarmComplete(draftFarmDetails);
  const introCompletedFields = useMemo(
    () => countCompletedIntroFields(evaluationName, draftContext, draftFarmDetails),
    [draftContext, draftFarmDetails, evaluationName],
  );
  const introApplicableCriteriaCount = useMemo(
    () =>
      isContextComplete(draftContext)
        ? getApplicableCriteria(draftContext.producerType, draftContext.productionSystem).length
        : 0,
    [draftContext],
  );

  const refreshEvaluations = () => {
    listSavedEvaluations()
      .then(setSavedEvaluations)
      .catch((error) => console.error("Error cargando evaluaciones:", error));
  };

  useEffect(() => {
    refreshEvaluations();
  }, []);

  useEffect(() => {
    if (applicableCriteria.length === 0) {
      setSelectedCriterionId("");
      return;
    }

    if (!applicableCriteria.some((criterion) => criterion.id === selectedCriterionId)) {
      setSelectedCriterionId(applicableCriteria[0].id);
    }
  }, [applicableCriteria, selectedCriterionId]);

  const currentCriterion =
    applicableCriteria.find((criterion) => criterion.id === selectedCriterionId) ??
    applicableCriteria[0];
  const currentCriterionIndex = currentCriterion
    ? applicableCriteria.findIndex((criterion) => criterion.id === currentCriterion.id)
    : -1;
  const currentAnswers = currentCriterion
    ? answersByCriterion[currentCriterion.id] ?? []
    : [];
  const currentAttachments = currentCriterion
    ? attachmentsByCriterion[currentCriterion.id] ?? []
    : [];
  const isCurrentNotApplicable = currentCriterion
    ? notApplicableCriterionIds.includes(currentCriterion.id)
    : false;

  const result = useMemo(
    () =>
      currentCriterion
        ? evaluateCriterion(currentCriterion, currentAnswers, isCurrentNotApplicable)
        : null,
    [currentAnswers, currentCriterion, isCurrentNotApplicable],
  );
  const globalResult = useMemo(
    () =>
      evaluatePredio(
        applicableCriteria,
        answersByCriterion,
        notApplicableCriterionIds,
        methodologyOverview.finalScoringByProducer[activeContext.producerType].thresholds,
        methodologyOverview.finalScoringByProducer[activeContext.producerType].maxScore,
      ),
    [
      activeContext.producerType,
      answersByCriterion,
      applicableCriteria,
      notApplicableCriterionIds,
    ],
  );
  const feedback = useMemo(
    () =>
      currentCriterion && result
        ? buildFeedbackPacket(currentCriterion, activeContext, result)
        : null,
    [activeContext, currentCriterion, result],
  );
  const globalFeedback = useMemo(
    () => buildGlobalFeedbackPacket(activeContext, globalResult),
    [activeContext, globalResult],
  );

  const completedCriteriaCount = useMemo(
    () =>
      globalResult.criterionResults.filter(
        (criterionResult) =>
          criterionResult.isNotApplicable ||
          criterionResult.answeredQuestions === criterionResult.totalQuestions,
      ).length,
    [globalResult],
  );
  const canFinalizeEvaluation =
    applicableCriteria.length > 0 && globalResult.pendingCriteria.length === 0;

  const attachmentCounts = useMemo(() => {
    const result: Record<string, number> = {};
    for (const [key, list] of Object.entries(attachmentsByCriterion)) {
      result[key] = list?.length ?? 0;
    }
    return result;
  }, [attachmentsByCriterion]);

  const currentSnapshot = useMemo<SavedEvaluationSnapshot>(
    () => ({
      id: crypto.randomUUID(),
      name: evaluationName.trim() || farmDetails.farmName || "Evaluación ICA",
      createdAt: new Date().toISOString(),
      context: activeContext,
      farmDetails,
      answersByCriterion,
      notApplicableCriterionIds,
      attachmentsByCriterion,
      selectedCriterionId,
    }),
    [
      activeContext,
      answersByCriterion,
      attachmentsByCriterion,
      evaluationName,
      farmDetails,
      notApplicableCriterionIds,
      selectedCriterionId,
    ],
  );

  if (phase !== "validating" && (!currentCriterion || !result || !feedback)) {
    return null;
  }

  const resetAiFeedback = () => {
    setAiFeedback(null);
    setAiFeedbackError(null);
  };

  const generateAiFeedback = async () => {
    setIsGeneratingAiFeedback(true);
    setAiFeedbackError(null);

    try {
      const generated = await requestAiFeedback(
        activeContext,
        farmDetails,
        applicableCriteria,
        globalResult,
        attachmentCounts,
      );
      setAiFeedback(generated);
    } catch (error) {
      setAiFeedback(null);
      setAiFeedbackError(
        error instanceof Error
          ? error.message
          : "Ocurrió un error desconocido al solicitar la retroalimentación.",
      );
    } finally {
      setIsGeneratingAiFeedback(false);
    }
  };

  const handleStartSurvey = () => {
    if (!hasRequiredIntroData) {
      return;
    }

    setContext(draftContext);
    setFarmDetails(toFarmDetails(draftFarmDetails));
    setPhase("survey");
    resetAiFeedback();
  };

  const handleFinalize = async () => {
    if (!canFinalizeEvaluation) {
      return;
    }

    setPhase("validating");
    resetAiFeedback();
    await generateAiFeedback();
    setPhase("results");
  };

  const selectPreviousCriterion = () => {
    if (currentCriterionIndex > 0) {
      setSelectedCriterionId(applicableCriteria[currentCriterionIndex - 1].id);
    }
  };

  const selectNextCriterion = () => {
    if (currentCriterionIndex >= 0 && currentCriterionIndex < applicableCriteria.length - 1) {
      setSelectedCriterionId(applicableCriteria[currentCriterionIndex + 1].id);
    }
  };

  const handleAddAttachments = async (files: File[]) => {
    if (!currentCriterion) {
      return;
    }

    const accepted: CriterionAttachment[] = [];
    const rejectedNames: string[] = [];

    for (const file of files) {
      if (file.size > MAX_ATTACHMENT_BYTES) {
        rejectedNames.push(file.name);
        continue;
      }
      try {
        const dataUrl = await readFileAsDataUrl(file);
        accepted.push({
          id: crypto.randomUUID(),
          criterionId: currentCriterion.id,
          name: file.name,
          mimeType: file.type || "application/octet-stream",
          size: file.size,
          dataUrl,
          uploadedAt: new Date().toISOString(),
        });
      } catch {
        rejectedNames.push(file.name);
      }
    }

    if (accepted.length > 0) {
      setAttachmentsByCriterion((current) => ({
        ...current,
        [currentCriterion.id]: [...(current[currentCriterion.id] ?? []), ...accepted],
      }));
      resetAiFeedback();
    }

    if (rejectedNames.length > 0) {
      alert(
        `Algunos archivos no se pudieron adjuntar (tamaño máximo 5 MB): ${rejectedNames.join(
          ", ",
        )}`,
      );
    }
  };

  const handleRemoveAttachment = (attachmentId: string) => {
    if (!currentCriterion) {
      return;
    }
    setAttachmentsByCriterion((current) => ({
      ...current,
      [currentCriterion.id]: (current[currentCriterion.id] ?? []).filter(
        (item) => item.id !== attachmentId,
      ),
    }));
    resetAiFeedback();
  };

  return (
    <main className="app-shell">
      <section className="hero">
        <p className="eyebrow">ICA Bienestar Animal</p>
        <h1>Plataforma de evaluación de bienestar animal</h1>
        <p className="hero-copy">
          Solución digital para la valoración de criterios de bienestar animal,
          consolidación de resultados por finca y generación de retroalimentación técnica.
        </p>
      </section>

      {phase === "intro" ? (
        <>
          <section className="grid two-columns">
            <ContextPanel
              context={draftContext}
              evaluationName={evaluationName}
              farmDetails={draftFarmDetails}
              completedFields={introCompletedFields}
              totalFields={INTRO_TOTAL_FIELDS}
              onEvaluationNameChange={setEvaluationName}
              onChange={(nextContext) => {
                setDraftContext(nextContext);
                resetAiFeedback();
              }}
              onFarmDetailsChange={(nextFarm) => {
                setDraftFarmDetails(nextFarm);
                resetAiFeedback();
              }}
            />

            <article className="card">
              <h2>Antes de iniciar</h2>
              <p className="muted">
                Registra la información general requerida para habilitar la evaluación
                de la finca.
              </p>

              <div className="meta-grid">
                <div className="metric">
                  <span>Información requerida</span>
                  <strong>
                    {introCompletedFields}/{INTRO_TOTAL_FIELDS}
                  </strong>
                </div>
                <div className="metric">
                  <span>Criterios aplicables</span>
                  <strong>{introApplicableCriteriaCount}</strong>
                </div>
              </div>

              {!hasRequiredIntroData ? (
                <div className="callout warning-callout">
                  <strong>Faltan datos obligatorios.</strong>
                  <p>
                    Debes completar identificación, respondiente, características
                    productivas, ubicación y datos de la finca antes de iniciar la
                    encuesta.
                  </p>
                </div>
              ) : null}

              <div className="button-row">
                <button
                  type="button"
                  onClick={handleStartSurvey}
                  disabled={!hasRequiredIntroData || introApplicableCriteriaCount === 0}
                >
                  Iniciar encuesta
                </button>
              </div>
            </article>
          </section>
        </>
      ) : null}

      {phase === "survey" ? (
        <>
          <section className="grid two-columns">
            <article className="card">
              <h2>Evaluación en curso</h2>
              <p className="muted">
                Registra la información correspondiente a cada criterio aplicable y
                adjunta evidencias cuando lo consideres necesario.
              </p>
              <div className="score-grid">
                <div className="metric">
                  <span>Evaluación</span>
                  <strong>{evaluationName}</strong>
                </div>
                <div className="metric">
                  <span>Finca</span>
                  <strong>{farmDetails.farmName || "Sin registrar"}</strong>
                </div>
                <div className="metric">
                  <span>Avance</span>
                  <strong>
                    {completedCriteriaCount}/{applicableCriteria.length} criterios
                  </strong>
                </div>
                <div className="metric">
                  <span>Respondiente</span>
                  <strong>{respondentLabel(context)}</strong>
                </div>
                <div className="metric">
                  <span>Evaluador</span>
                  <strong>{farmDetails.evaluatorName || "Sin registrar"}</strong>
                </div>
              </div>
              <div className="button-row">
                <button
                  type="button"
                  onClick={() => {
                    saveEvaluation(currentSnapshot)
                      .then(refreshEvaluations)
                      .catch((error) => console.error("Error guardando:", error));
                  }}
                >
                  Guardar localmente
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setDraftContext(context);
                    setDraftFarmDetails(toDraftFarmDetails(farmDetails));
                    setPhase("intro");
                  }}
                >
                  Volver a configuración
                </button>
                <button
                  type="button"
                  onClick={() => void handleFinalize()}
                  disabled={!canFinalizeEvaluation}
                >
                  Finalizar evaluación
                </button>
              </div>
              {!canFinalizeEvaluation ? (
                <div className="callout warning-callout">
                  <strong>Evaluación incompleta.</strong>
                  <p>
                    Debes responder todos los criterios aplicables o marcarlos como no aplicables
                    antes de finalizar.
                  </p>
                </div>
              ) : null}
            </article>

            <article className="card">
              <h2>Resumen de evaluación</h2>
              <ul className="bullet-list">
                <li>La evaluación conserva el contexto y datos de la finca seleccionada.</li>
                <li>
                  En cada criterio puedes adjuntar imágenes o documentos como evidencia.
                </li>
                <li>
                  Los criterios no aplicables pueden registrarse dentro de cada criterio cuando
                  corresponda.
                </li>
                <li>Los resultados consolidados estarán disponibles al cierre de la evaluación.</li>
              </ul>
            </article>
          </section>

          <section className="grid survey-layout">
            <CriteriaSidebar
              criteria={applicableCriteria}
              selectedCriterionId={currentCriterion.id}
              onSelect={setSelectedCriterionId}
              globalResult={globalResult}
              revealScores={false}
            />

            <Questionnaire
              criterion={currentCriterion}
              answers={currentAnswers}
              isNotApplicable={isCurrentNotApplicable}
              attachments={currentAttachments}
              onAddAttachments={(files) => void handleAddAttachments(files)}
              onRemoveAttachment={handleRemoveAttachment}
              revealScoringDetails={false}
              hasPreviousCriterion={currentCriterionIndex > 0}
              hasNextCriterion={currentCriterionIndex < applicableCriteria.length - 1}
              onPreviousCriterion={selectPreviousCriterion}
              onNextCriterion={selectNextCriterion}
              showFinalizeAction={currentCriterionIndex === applicableCriteria.length - 1}
              onFinalize={() => void handleFinalize()}
              canFinalize={canFinalizeEvaluation}
              onToggleNotApplicable={(nextValue) => {
                resetAiFeedback();
                setNotApplicableCriterionIds((current) =>
                  nextValue
                    ? [...new Set([...current, currentCriterion.id])]
                    : current.filter((item) => item !== currentCriterion.id),
                );
              }}
              onAnswerChange={(questionId, optionId) => {
                resetAiFeedback();
                setAnswersByCriterion((current) => ({
                  ...current,
                  [currentCriterion.id]: upsertAnswer(current[currentCriterion.id] ?? [], {
                    questionId,
                    optionId,
                  }),
                }));
              }}
            />
          </section>
        </>
      ) : null}

      {phase === "validating" ? (
        <section className="validation-screen">
          <article className="card validation-card">
            <div className="validation-spinner" aria-hidden="true" />
            <p className="eyebrow">Procesando evaluación</p>
            <h2>Estamos realizando la validación</h2>
            <p className="muted">
              Se están consolidando los resultados y generando la retroalimentación técnica
              para esta evaluación.
            </p>
          </article>
        </section>
      ) : null}

      {phase === "results" ? (
        <>
          <section className="grid two-columns">
            <SavedEvaluationsPanel
              evaluationName={evaluationName}
              onEvaluationNameChange={setEvaluationName}
              onSave={() => {
                saveEvaluation(currentSnapshot)
                  .then(refreshEvaluations)
                  .catch((error) => console.error("Error guardando:", error));
              }}
              onExportJson={() => exportEvaluationJson(currentSnapshot, globalResult, aiFeedback)}
              onExportReport={() =>
                exportEvaluationReport(
                  currentSnapshot,
                  applicableCriteria,
                  globalResult,
                  aiFeedback,
                )
              }
              onExportHtml={() =>
                exportEvaluationHtml(
                  currentSnapshot,
                  applicableCriteria,
                  globalResult,
                  aiFeedback,
                )
              }
              savedEvaluations={savedEvaluations}
              onLoad={(snapshot) => {
                setEvaluationName(snapshot.name);
                setDraftContext(snapshot.context);
                setContext({ ...defaultContext, ...snapshot.context });
                setFarmDetails(snapshot.farmDetails);
                setDraftFarmDetails(toDraftFarmDetails(snapshot.farmDetails));
                setAnswersByCriterion(snapshot.answersByCriterion);
                setNotApplicableCriterionIds(snapshot.notApplicableCriterionIds);
                setAttachmentsByCriterion(snapshot.attachmentsByCriterion ?? {});
                setSelectedCriterionId(snapshot.selectedCriterionId ?? "");
                setPhase("survey");
                resetAiFeedback();
              }}
              onDelete={(id) => {
                deleteEvaluation(id)
                  .then(refreshEvaluations)
                  .catch((error) => console.error("Error eliminando:", error));
              }}
            />

            <article className="card">
              <h2>Cierre de evaluación</h2>
              <p className="muted">
                Consulta los resultados consolidados y la retroalimentación técnica generada para esta evaluación.
              </p>

              <div className="button-row">
                <button type="button" onClick={() => setPhase("survey")}>
                  Volver a la encuesta
                </button>
                <button type="button" onClick={() => void generateAiFeedback()}>
                  Regenerar retroalimentación IA
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setAnswersByCriterion({});
                    setNotApplicableCriterionIds([]);
                    setAttachmentsByCriterion({});
                    setSelectedCriterionId(applicableCriteria[0]?.id ?? "");
                    setEvaluationName("");
                    setDraftContext(emptyDraftContext);
                    setDraftFarmDetails({
                      ...emptyDraftFarmDetails,
                      evaluationDateTime: getDefaultDateTimeLocal(),
                    });
                    setFarmDetails(toFarmDetails(emptyDraftFarmDetails));
                    setPhase("intro");
                    resetAiFeedback();
                  }}
                >
                  Nueva evaluación
                </button>
              </div>
            </article>
          </section>

          <section className="grid">
            <ConsolidatedSummaryPanel
              criteria={applicableCriteria}
              globalResult={globalResult}
              farmDetails={farmDetails}
              attachmentsByCriterion={attachmentsByCriterion}
            />
          </section>

          <section className="grid main-layout">
            <CriteriaSidebar
              criteria={applicableCriteria}
              selectedCriterionId={currentCriterion.id}
              onSelect={setSelectedCriterionId}
              globalResult={globalResult}
              revealScores
            />

            <Questionnaire
              criterion={currentCriterion}
              answers={currentAnswers}
              isNotApplicable={isCurrentNotApplicable}
              attachments={currentAttachments}
              onAddAttachments={(files) => void handleAddAttachments(files)}
              onRemoveAttachment={handleRemoveAttachment}
              revealScoringDetails
              hasPreviousCriterion={currentCriterionIndex > 0}
              hasNextCriterion={currentCriterionIndex < applicableCriteria.length - 1}
              onPreviousCriterion={selectPreviousCriterion}
              onNextCriterion={selectNextCriterion}
              showFinalizeAction={false}
              canFinalize={canFinalizeEvaluation}
              onToggleNotApplicable={(nextValue) => {
                resetAiFeedback();
                setNotApplicableCriterionIds((current) =>
                  nextValue
                    ? [...new Set([...current, currentCriterion.id])]
                    : current.filter((item) => item !== currentCriterion.id),
                );
              }}
              onAnswerChange={(questionId, optionId) => {
                resetAiFeedback();
                setAnswersByCriterion((current) => ({
                  ...current,
                  [currentCriterion.id]: upsertAnswer(current[currentCriterion.id] ?? [], {
                    questionId,
                    optionId,
                  }),
                }));
              }}
            />

            <ResultsPanel
              context={context}
              criterion={currentCriterion}
              result={result!}
              feedback={feedback!}
              globalResult={globalResult}
              globalFeedback={globalFeedback}
              aiFeedback={aiFeedback}
              isGeneratingAiFeedback={isGeneratingAiFeedback}
              aiFeedbackError={aiFeedbackError}
            />
          </section>
        </>
      ) : null}
    </main>
  );
}
