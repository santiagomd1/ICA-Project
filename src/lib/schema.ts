export type ProducerType = "pequeno" | "mediano_grande";
export type ProductionSystem = "lecheria" | "carne" | "doble_proposito";
export type Species = "bovino" | "bufalino";
export type RespondentType =
  | "productor"
  | "administrador"
  | "medico_veterinario"
  | "tecnico"
  | "otro";
export type EvaluationMethod =
  | "documental"
  | "visual_sin_muestreo"
  | "visual_con_muestreo"
  | "entrevista_e_inspeccion"
  | "mixto";

export type WelfareLevel = "Bajo" | "Medio" | "Alto" | "Excelente";

export interface ScoreBand {
  level: WelfareLevel;
  min: number;
  max: number;
}

export interface CriterionCatalogEntry {
  id: string;
  freedom: string;
  criterion: string;
  indicators: string[];
  appliesTo: ProductionSystem[];
  appliesToProducerTypes: ProducerType[];
  measureType: "animal" | "recurso" | "gestion" | "mixto";
}

export interface MethodologyOverview {
  sourceDocument: string;
  objective: string;
  producerTypes: Record<ProducerType, string>;
  productionSystems: Record<ProductionSystem, string>;
  methods: Array<{
    id: EvaluationMethod;
    name: string;
    description: string;
  }>;
  generalStructure: Array<{
    key: string;
    label: string;
    description: string;
  }>;
  finalScoringByProducer: Record<
    ProducerType,
    {
      maxScore: number;
      thresholds: ScoreBand[];
    }
  >;
  criteriaCatalog: CriterionCatalogEntry[];
}

export interface QuestionOption {
  id: string;
  label: string;
  points: number;
  rationale: string;
}

export interface SurveyQuestion {
  id: string;
  prompt: string;
  helpText: string;
  responseType: "single";
  options: QuestionOption[];
}

export interface CriterionDefinition {
  id: string;
  criterion: string;
  freedom: string;
  appliesToProducerTypes: ProducerType[];
  appliesToSystems: ProductionSystem[];
  method: EvaluationMethod;
  description: string;
  normativeQuestions: string[];
  questions: SurveyQuestion[];
  scoreBands: ScoreBand[];
  maxScore: number;
  allowsNotApplicable?: boolean;
  implementationPrecision?: "exacta" | "aproximada";
  implementationNotes?: string[];
  evidence: {
    sourceDocument: string;
    section: string;
  };
}

export interface ContextInput {
  respondentType: RespondentType;
  producerType: ProducerType;
  productionSystem: ProductionSystem;
  species: Species;
}

export interface DraftContextInput {
  respondentType: RespondentType | "";
  producerType: ProducerType | "";
  productionSystem: ProductionSystem | "";
  species: Species | "";
}

export interface FarmLocation {
  department: string;
  municipality: string;
  vereda: string;
  latitude: string;
  longitude: string;
}

export interface AgeGroupCounts {
  cria: number;
  levante: number;
  engorde: number;
}

export interface FarmDetails {
  farmName: string;
  respondentName: string;
  evaluatorName: string;
  evaluationDateTime: string;
  areaHectares: number;
  totalAnimals: number;
  ageGroups: AgeGroupCounts;
  location: FarmLocation;
}

export type DraftAgeGroupCounts = {
  cria: number | "";
  levante: number | "";
  engorde: number | "";
};

export interface DraftFarmDetails {
  farmName: string;
  respondentName: string;
  evaluatorName: string;
  evaluationDateTime: string;
  areaHectares: number | "";
  totalAnimals: number | "";
  ageGroups: DraftAgeGroupCounts;
  location: FarmLocation;
}

export interface CriterionAttachment {
  id: string;
  criterionId: string;
  name: string;
  mimeType: string;
  size: number;
  dataUrl: string;
  uploadedAt: string;
}

export type AttachmentsByCriterion = Record<string, CriterionAttachment[]>;

export interface SurveyAnswer {
  questionId: string;
  optionId: string;
}

export type AnswersByCriterion = Record<string, SurveyAnswer[]>;

export interface EvaluationResult {
  criterionId: string;
  criterion: string;
  totalPoints: number;
  maxScore: number;
  level: WelfareLevel;
  answeredQuestions: number;
  totalQuestions: number;
  isNotApplicable: boolean;
  findings: Array<{
    questionId: string;
    prompt: string;
    selectedLabel: string;
    points: number;
    rationale: string;
  }>;
  strengths: string[];
  priorities: string[];
}

export interface FeedbackPacket {
  summary: string;
  priorityActions: string[];
  aiPrompt: string;
}

export type AiCriterionPriority = "alta" | "media" | "seguimiento";

export interface GeneratedAiCriterionFeedback {
  criterionId: string;
  criterion: string;
  priority: AiCriterionPriority;
  interpretation: string;
  keyRisk: string;
  recommendedAction: string;
  followUpCheck: string;
}

export interface GeneratedAiFeedback {
  summary: string;
  priorityActions: string[];
  risks: string[];
  nextChecks: string[];
  criteria: GeneratedAiCriterionFeedback[];
  source: "openai";
  generatedAt: string;
  model?: string;
}

export interface GlobalEvaluationResult {
  totalPoints: number;
  totalMaxScore: number;
  percentage: number;
  level: WelfareLevel;
  completedCriteria: number;
  totalCriteria: number;
  pendingCriteria: string[];
  strongestCriteria: string[];
  weakestCriteria: string[];
  criterionResults: EvaluationResult[];
}

export interface SavedEvaluationSnapshot {
  id: string;
  name: string;
  createdAt: string;
  context: ContextInput;
  farmDetails: FarmDetails;
  answersByCriterion: AnswersByCriterion;
  notApplicableCriterionIds: string[];
  attachmentsByCriterion: AttachmentsByCriterion;
  selectedCriterionId?: string;
}
