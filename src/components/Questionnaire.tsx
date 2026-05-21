import { useRef, type ChangeEvent } from "react";
import type {
  CriterionAttachment,
  CriterionDefinition,
  SurveyAnswer,
} from "../lib/schema";

interface QuestionnaireProps {
  criterion: CriterionDefinition;
  answers: SurveyAnswer[];
  onAnswerChange: (questionId: string, optionId: string) => void;
  isNotApplicable: boolean;
  onToggleNotApplicable: (nextValue: boolean) => void;
  attachments: CriterionAttachment[];
  onAddAttachments: (files: File[]) => void;
  onRemoveAttachment: (attachmentId: string) => void;
  revealScoringDetails?: boolean;
  hasPreviousCriterion?: boolean;
  hasNextCriterion?: boolean;
  onPreviousCriterion?: () => void;
  onNextCriterion?: () => void;
  showFinalizeAction?: boolean;
  onFinalize?: () => void;
  canFinalize?: boolean;
}

const ACCEPTED_FILE_TYPES = "image/*,application/pdf,.pdf,.doc,.docx";

function formatFileSize(bytes: number) {
  if (bytes < 1024) {
    return `${bytes} B`;
  }
  if (bytes < 1024 * 1024) {
    return `${(bytes / 1024).toFixed(1)} KB`;
  }
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

function isImage(mimeType: string) {
  return mimeType.startsWith("image/");
}

export function Questionnaire({
  criterion,
  answers,
  onAnswerChange,
  isNotApplicable,
  onToggleNotApplicable,
  attachments,
  onAddAttachments,
  onRemoveAttachment,
  revealScoringDetails = false,
  hasPreviousCriterion = false,
  hasNextCriterion = false,
  onPreviousCriterion,
  onNextCriterion,
  showFinalizeAction = false,
  onFinalize,
  canFinalize = false,
}: QuestionnaireProps) {
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const methodLabel = {
    documental: "Evaluación documental",
    visual_sin_muestreo: "Inspección visual sin muestreo",
    visual_con_muestreo: "Inspección visual con muestreo",
    entrevista_e_inspeccion: "Entrevista e inspección visual",
    mixto: "Método mixto",
  }[criterion.method];

  const handleFilesSelected = (event: ChangeEvent<HTMLInputElement>) => {
    if (!event.target.files) {
      return;
    }
    const files = Array.from(event.target.files);
    if (files.length > 0) {
      onAddAttachments(files);
    }
    event.target.value = "";
  };

  return (
    <article className="card">
      <div className="section-heading">
        <div>
          <p className="eyebrow">Criterio</p>
          <h2>{criterion.criterion}</h2>
        </div>
        {revealScoringDetails ? (
          <span className="pill">{criterion.maxScore} puntos máximos</span>
        ) : null}
      </div>

      <p className="muted">{criterion.description}</p>

      <div className="callout">
        <strong>Método de evaluación:</strong> {methodLabel}.
      </div>

      {revealScoringDetails ? (
        <>
          <div className="callout">
            <strong>Precisión de implementación:</strong>{" "}
            {criterion.implementationPrecision === "exacta"
              ? "Regla exacta tomada de tabla o umbral textual del documento."
              : "Aproximación estructurada por indicadores y bandas del documento."}
          </div>

          <div className="callout">
            <strong>Preguntas normativas base:</strong>
            <ul className="bullet-list compact-list">
              {criterion.normativeQuestions.map((question) => (
                <li key={question}>{question}</li>
              ))}
            </ul>
          </div>

          {criterion.implementationNotes?.length ? (
            <div className="callout warning-callout">
              <strong>Notas de implementación:</strong>
              <ul className="bullet-list compact-list">
                {criterion.implementationNotes.map((note) => (
                  <li key={note}>{note}</li>
                ))}
              </ul>
            </div>
          ) : null}
        </>
      ) : null}

      {criterion.allowsNotApplicable ? (
        <label className="na-toggle">
          <input
            type="checkbox"
            checked={isNotApplicable}
            onChange={(event) => onToggleNotApplicable(event.target.checked)}
          />
          <span>Marcar este criterio como no aplicable en el predio</span>
        </label>
      ) : null}

      <div className="question-list">
        {criterion.questions.map((question, index) => {
          const selected = answers.find((item) => item.questionId === question.id);

          return (
            <fieldset key={question.id} className="question-card">
              <legend>
                {index + 1}. {question.prompt}
              </legend>
              <p className="muted">{question.helpText}</p>

              <div className="option-list">
                {question.options.map((option) => (
                  <label key={option.id} className="option-row">
                    <input
                      type="radio"
                      name={question.id}
                      value={option.id}
                      checked={selected?.optionId === option.id}
                      disabled={isNotApplicable}
                      onChange={() => onAnswerChange(question.id, option.id)}
                    />
                    <span>
                      <strong>{option.label}</strong>
                      {revealScoringDetails ? <small>{option.points} puntos</small> : null}
                    </span>
                  </label>
                ))}
              </div>
            </fieldset>
          );
        })}
      </div>

      <section className="attachments-block">
        <div className="section-heading">
          <div>
            <p className="eyebrow">Evidencia</p>
            <h3>Imágenes y documentos del criterio</h3>
          </div>
          <span className="pill mini-pill-neutral">
            {attachments.length} adjunto(s)
          </span>
        </div>
        <p className="muted">
          Puedes adjuntar fotografías, registros o documentos PDF/Word que
          respalden las respuestas de este criterio.
        </p>

        <input
          ref={fileInputRef}
          type="file"
          accept={ACCEPTED_FILE_TYPES}
          multiple
          onChange={handleFilesSelected}
          style={{ display: "none" }}
        />

        <div className="button-row button-row-compact">
          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
          >
            Adjuntar imágenes o documentos
          </button>
        </div>

        {attachments.length === 0 ? (
          <p className="muted">Aún no hay evidencias adjuntas para este criterio.</p>
        ) : (
          <ul className="attachment-list">
            {attachments.map((attachment) => (
              <li key={attachment.id} className="attachment-item">
                {isImage(attachment.mimeType) ? (
                  <img
                    src={attachment.dataUrl}
                    alt={attachment.name}
                    className="attachment-thumb"
                  />
                ) : (
                  <div className="attachment-thumb attachment-thumb-doc">
                    DOC
                  </div>
                )}
                <div className="attachment-meta">
                  <a
                    href={attachment.dataUrl}
                    download={attachment.name}
                    target="_blank"
                    rel="noreferrer"
                  >
                    {attachment.name}
                  </a>
                  <small>
                    {formatFileSize(attachment.size)} ·{" "}
                    {new Date(attachment.uploadedAt).toLocaleString("es-CO")}
                  </small>
                </div>
                <button
                  type="button"
                  onClick={() => onRemoveAttachment(attachment.id)}
                >
                  Quitar
                </button>
              </li>
            ))}
          </ul>
        )}
      </section>

      <div className="questionnaire-footer">
        <div className="questionnaire-nav">
          <button
            type="button"
            onClick={onPreviousCriterion}
            disabled={!hasPreviousCriterion}
          >
            Anterior
          </button>
          <button
            type="button"
            onClick={onNextCriterion}
            disabled={!hasNextCriterion}
          >
            Siguiente
          </button>
        </div>
        {showFinalizeAction ? (
          <div className="questionnaire-actions">
            <button
              type="button"
              className="primary-action"
              onClick={onFinalize}
              disabled={!canFinalize}
            >
              Finalizar evaluación
            </button>
            {!canFinalize ? (
              <p className="muted questionnaire-hint">
                Completa todas las preguntas aplicables antes de finalizar.
              </p>
            ) : null}
          </div>
        ) : null}
      </div>
    </article>
  );
}
