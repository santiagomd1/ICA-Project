import type {
  CriterionCatalogEntry,
  CriterionDefinition,
  EvaluationMethod,
  MethodologyOverview,
  ProducerType,
  ProductionSystem,
  QuestionOption,
  ScoreBand,
  SurveyQuestion,
} from "../lib/schema";

const sourceDocument =
  "Documentación/Metodologia-EBA-Bovinos-y-Bufalinos-121124_12N.pdf";

function buildWeights(total: number, count: number) {
  const base = Math.floor(total / count);
  const remainder = total % count;

  return Array.from({ length: count }, (_, index) =>
    base + (index < remainder ? 1 : 0),
  );
}

function genericOptions(points: number): QuestionOption[] {
  const partialPoints = points <= 1 ? 0 : Math.ceil(points / 2);

  return [
    {
      id: "alto",
      label: "Cumplimiento alto o evidencia favorable",
      points,
      rationale:
        "La observación cumple o se alinea claramente con lo esperado por la metodología.",
    },
    {
      id: "parcial",
      label: "Cumplimiento parcial o con observaciones",
      points: partialPoints,
      rationale:
        "Hay cumplimiento parcial, pero todavía persisten brechas que limitan el bienestar o la consistencia del manejo.",
    },
    {
      id: "bajo",
      label: "No cumple o evidencia desfavorable",
      points: 0,
      rationale:
        "La condición observada no respalda el criterio y demanda acciones correctivas.",
    },
  ];
}

function explicitOptions(config: {
  maxPoints: number;
  highLabel: string;
  partialLabel: string;
  lowLabel: string;
  highRationale: string;
  partialRationale: string;
  lowRationale: string;
}): QuestionOption[] {
  const partialPoints =
    config.maxPoints <= 1 ? 0 : Math.ceil(config.maxPoints / 2);

  return [
    {
      id: "alto",
      label: config.highLabel,
      points: config.maxPoints,
      rationale: config.highRationale,
    },
    {
      id: "parcial",
      label: config.partialLabel,
      points: partialPoints,
      rationale: config.partialRationale,
    },
    {
      id: "bajo",
      label: config.lowLabel,
      points: 0,
      rationale: config.lowRationale,
    },
  ];
}

function buildIndicatorQuestions(
  criterionId: string,
  indicators: string[],
  summary: string,
  maxScore: number,
): SurveyQuestion[] {
  const weights = buildWeights(maxScore, indicators.length);

  return indicators.map((indicator, index) => ({
    id: `${criterionId}_${index + 1}`,
    prompt: indicator,
    helpText: summary,
    responseType: "single" as const,
    options: genericOptions(weights[index]),
  }));
}

function genericCriterion(config: {
  id: string;
  criterion: string;
  freedom: string;
  indicators: string[];
  description: string;
  summary: string;
  normativeQuestions?: string[];
  method: EvaluationMethod;
  appliesToSystems: ProductionSystem[];
  appliesToProducerTypes: ProducerType[];
  maxScore: number;
  scoreBands: ScoreBand[];
  section: string;
  allowsNotApplicable?: boolean;
  implementationPrecision?: "exacta" | "aproximada";
  implementationNotes?: string[];
}): CriterionDefinition {
  const weights = buildWeights(config.maxScore, config.indicators.length);

  return {
    id: config.id,
    criterion: config.criterion,
    freedom: config.freedom,
    appliesToProducerTypes: config.appliesToProducerTypes,
    appliesToSystems: config.appliesToSystems,
    method: config.method,
    description: config.description,
    normativeQuestions: config.normativeQuestions ?? [config.summary],
    questions: buildIndicatorQuestions(
      config.id,
      config.indicators,
      config.summary,
      config.maxScore,
    ),
    scoreBands: config.scoreBands,
    maxScore: config.maxScore,
    allowsNotApplicable: config.allowsNotApplicable,
    implementationPrecision: config.implementationPrecision ?? "aproximada",
    implementationNotes: config.implementationNotes ?? [
      "Este criterio usa una aproximación por indicadores y bandas porque el PDF remite a un diagrama de decisión que no expone todas las ramas como texto.",
      `Distribución actual de puntaje por indicador: ${weights.join(", ")}.`,
    ],
    evidence: {
      sourceDocument,
      section: config.section,
    },
  };
}

function singleQuestionCriterion(config: {
  id: string;
  criterion: string;
  freedom: string;
  description: string;
  prompt: string;
  helpText: string;
  method: EvaluationMethod;
  appliesToSystems: ProductionSystem[];
  appliesToProducerTypes: ProducerType[];
  scoreBands: ScoreBand[];
  maxScore: number;
  options: QuestionOption[];
  section: string;
  allowsNotApplicable?: boolean;
  implementationPrecision?: "exacta" | "aproximada";
  implementationNotes?: string[];
}): CriterionDefinition {
  return {
    id: config.id,
    criterion: config.criterion,
    freedom: config.freedom,
    appliesToProducerTypes: config.appliesToProducerTypes,
    appliesToSystems: config.appliesToSystems,
    method: config.method,
    description: config.description,
    normativeQuestions: [config.prompt],
    questions: [
      {
        id: `${config.id}_principal`,
        prompt: config.prompt,
        helpText: config.helpText,
        responseType: "single",
        options: config.options,
      },
    ],
    scoreBands: config.scoreBands,
    maxScore: config.maxScore,
    allowsNotApplicable: config.allowsNotApplicable,
    implementationPrecision: config.implementationPrecision ?? "exacta",
    implementationNotes: config.implementationNotes ?? [
      "Este criterio se implementa con una correspondencia directa entre opciones del formulario y bandas o tablas textuales del documento.",
    ],
    evidence: {
      sourceDocument,
      section: config.section,
    },
  };
}

function multiQuestionCriterion(config: {
  id: string;
  criterion: string;
  freedom: string;
  description: string;
  normativeQuestions: string[];
  questions: SurveyQuestion[];
  method: EvaluationMethod;
  appliesToSystems: ProductionSystem[];
  appliesToProducerTypes: ProducerType[];
  scoreBands: ScoreBand[];
  maxScore: number;
  section: string;
  allowsNotApplicable?: boolean;
  implementationPrecision?: "exacta" | "aproximada";
  implementationNotes?: string[];
}): CriterionDefinition {
  return {
    id: config.id,
    criterion: config.criterion,
    freedom: config.freedom,
    appliesToProducerTypes: config.appliesToProducerTypes,
    appliesToSystems: config.appliesToSystems,
    method: config.method,
    description: config.description,
    normativeQuestions: config.normativeQuestions,
    questions: config.questions,
    scoreBands: config.scoreBands,
    maxScore: config.maxScore,
    allowsNotApplicable: config.allowsNotApplicable,
    implementationPrecision: config.implementationPrecision ?? "aproximada",
    implementationNotes: config.implementationNotes,
    evidence: {
      sourceDocument,
      section: config.section,
    },
  };
}

export const methodologyOverview: MethodologyOverview = {
  sourceDocument,
  objective:
    "Evaluar el bienestar animal en sistemas bovinos y bufalinos con indicadores basados en el animal, los recursos y la gestión, clasificando el predio en bienestar bajo, medio, alto o excelente.",
  producerTypes: {
    pequeno: "Pequeño productor: hasta 50 animales por predio.",
    mediano_grande:
      "Mediano/grande productor: 51 o más animales por predio.",
  },
  productionSystems: {
    lecheria: "Lechería",
    carne: "Carne",
    doble_proposito: "Doble propósito",
  },
  methods: [
    {
      id: "documental",
      name: "Evaluación documental",
      description:
        "Revisión de procedimientos, registros y otros documentos, complementada cuando hace falta con entrevista.",
    },
    {
      id: "visual_sin_muestreo",
      name: "Inspección visual sin muestreo",
      description:
        "Observación directa de animales, instalaciones y entorno durante el recorrido completo del predio.",
    },
    {
      id: "visual_con_muestreo",
      name: "Inspección visual con muestreo",
      description:
        "Observación sobre una muestra representativa de animales, recursos o instalaciones acorde con el tamaño del predio.",
    },
    {
      id: "entrevista_e_inspeccion",
      name: "Entrevista e inspección visual",
      description:
        "Combinación de entrevista con el personal y verificación visual en campo de animales, recursos e instalaciones.",
    },
    {
      id: "mixto",
      name: "Método mixto",
      description:
        "Integra revisión documental, entrevista e inspección visual según el criterio específico.",
    },
  ],
  generalStructure: [
    {
      key: "descripcion",
      label: "Descripción del criterio",
      description:
        "Define con claridad qué debe revisar el evaluador y cómo debe interpretarlo.",
    },
    {
      key: "preguntas",
      label: "Pregunta para evaluar el criterio",
      description:
        "Debe ser precisa, concreta, objetiva y fácil de entender; puede incluir varias preguntas conectadas.",
    },
    {
      key: "metodo",
      label: "Método de evaluación",
      description:
        "Indica si el criterio se resuelve con inspección documental, visual o una combinación de ambas.",
    },
    {
      key: "escala",
      label: "Escala de calificación",
      description:
        "Define el peor y mejor caso, además de los valores intermedios que traducen el puntaje a nivel de bienestar.",
    },
  ],
  finalScoringByProducer: {
    pequeno: {
      maxScore: 192,
      thresholds: [
        { level: "Bajo", min: 0, max: 49.99 },
        { level: "Medio", min: 50, max: 74.99 },
        { level: "Alto", min: 75, max: 89.99 },
        { level: "Excelente", min: 90, max: 100 },
      ],
    },
    mediano_grande: {
      maxScore: 200,
      thresholds: [
        { level: "Bajo", min: 0, max: 49.99 },
        { level: "Medio", min: 50, max: 74.99 },
        { level: "Alto", min: 75, max: 89.99 },
        { level: "Excelente", min: 90, max: 100 },
      ],
    },
  },
  criteriaCatalog: [
    {
      id: "suministro_agua",
      freedom: "Libre de hambre, sed y desnutrición",
      criterion: "Suministro de agua",
      indicators: [
        "Disponibilidad de agua",
        "Método de oferta",
        "Acceso al agua",
        "Cantidad de agua",
        "Sombrío o cobertura arbórea",
        "Calidad del agua",
      ],
      appliesTo: ["lecheria", "carne", "doble_proposito"],
      appliesToProducerTypes: ["pequeno", "mediano_grande"],
      measureType: "recurso",
    },
    {
      id: "suministro_alimento",
      freedom: "Libre de hambre, sed y desnutrición",
      criterion: "Suministro de alimento",
      indicators: [
        "Disponibilidad del alimento",
        "Acceso al alimento",
        "Cantidad de alimento",
        "Limpieza de comederos",
      ],
      appliesTo: ["lecheria", "carne", "doble_proposito"],
      appliesToProducerTypes: ["pequeno", "mediano_grande"],
      measureType: "recurso",
    },
    {
      id: "condicion_corporal",
      freedom: "Libre de hambre, sed y desnutrición",
      criterion: "Evaluación de condición corporal",
      indicators: ["Condición corporal"],
      appliesTo: ["lecheria", "carne", "doble_proposito"],
      appliesToProducerTypes: ["pequeno", "mediano_grande"],
      measureType: "animal",
    },
    {
      id: "topizado_descorne",
      freedom: "Libre de dolor, lesión y enfermedad",
      criterion: "Topizado y/o descorne",
      indicators: [
        "Método utilizado",
        "Edad de los animales",
        "Experticia del personal",
        "Uso de anestesia y/o analgesia",
      ],
      appliesTo: ["lecheria", "carne", "doble_proposito"],
      appliesToProducerTypes: ["pequeno", "mediano_grande"],
      measureType: "gestion",
    },
    {
      id: "castracion",
      freedom: "Libre de dolor, lesión y enfermedad",
      criterion: "Castración",
      indicators: [
        "Método utilizado",
        "Edad de los animales",
        "Experticia de quien realiza la labor",
        "Uso de anestesia y analgesia",
      ],
      appliesTo: ["carne", "doble_proposito"],
      appliesToProducerTypes: ["pequeno", "mediano_grande"],
      measureType: "gestion",
    },
    {
      id: "identificacion_animales",
      freedom: "Libre de dolor, lesión y enfermedad",
      criterion: "Identificación de animales",
      indicators: [
        "Método de identificación",
        "Edad de los animales",
        "Experticia del personal",
        "Manejo del dolor y cuidados posteriores",
      ],
      appliesTo: ["lecheria", "carne", "doble_proposito"],
      appliesToProducerTypes: ["pequeno", "mediano_grande"],
      measureType: "gestion",
    },
    {
      id: "corte_pezones",
      freedom: "Libre de dolor, lesión y enfermedad",
      criterion: "Corte de pezones supernumerarios",
      indicators: [
        "Edad de los animales",
        "Uso de anestesia y/o analgesia",
        "Persona que realiza el corte",
      ],
      appliesTo: ["lecheria", "carne", "doble_proposito"],
      appliesToProducerTypes: ["pequeno", "mediano_grande"],
      measureType: "gestion",
    },
    {
      id: "lesiones_inflamaciones",
      freedom: "Libre de dolor, lesión y enfermedad",
      criterion: "Presencia de lesiones e inflamaciones",
      indicators: ["Inflamaciones en la piel", "Lesiones, incluidas heridas"],
      appliesTo: ["lecheria", "carne", "doble_proposito"],
      appliesToProducerTypes: ["pequeno", "mediano_grande"],
      measureType: "animal",
    },
    {
      id: "ectoparasitos",
      freedom: "Libre de dolor, lesión y enfermedad",
      criterion: "Presencia de ectoparásitos",
      indicators: [
        "Presencia de moscas",
        "Presencia de nuches",
        "Presencia de garrapatas",
        "Presencia de miasis",
      ],
      appliesTo: ["lecheria", "carne", "doble_proposito"],
      appliesToProducerTypes: ["pequeno", "mediano_grande"],
      measureType: "animal",
    },
    {
      id: "cojeras",
      freedom: "Libre de dolor, lesión y enfermedad",
      criterion: "Movilidad (cojeras)",
      indicators: ["Presentación de cojeras"],
      appliesTo: ["lecheria", "carne", "doble_proposito"],
      appliesToProducerTypes: ["pequeno", "mediano_grande"],
      measureType: "animal",
    },
    {
      id: "mastitis_clinica",
      freedom: "Libre de dolor, lesión y enfermedad",
      criterion: "Mastitis clínica",
      indicators: ["Prevalencia de mastitis clínica"],
      appliesTo: ["lecheria", "doble_proposito"],
      appliesToProducerTypes: ["pequeno", "mediano_grande"],
      measureType: "animal",
    },
    {
      id: "mortalidad",
      freedom: "Libre de dolor, lesión y enfermedad",
      criterion: "Mortalidad",
      indicators: ["Porcentaje de mortalidad"],
      appliesTo: ["lecheria", "carne", "doble_proposito"],
      appliesToProducerTypes: ["pequeno", "mediano_grande"],
      measureType: "animal",
    },
    {
      id: "animales_descarte",
      freedom: "Libre de dolor, lesión y enfermedad",
      criterion: "Animales de descarte",
      indicators: ["Manejo de animales descartados", "Sacrificio en predio"],
      appliesTo: ["lecheria", "carne", "doble_proposito"],
      appliesToProducerTypes: ["pequeno", "mediano_grande"],
      measureType: "gestion",
    },
    {
      id: "cuidados_complementarios",
      freedom: "Libre de dolor, lesión y enfermedad",
      criterion: "Cuidados complementarios",
      indicators: [
        "Presencia de animales que requieren cuidados complementarios",
      ],
      appliesTo: ["lecheria", "carne", "doble_proposito"],
      appliesToProducerTypes: ["pequeno", "mediano_grande"],
      measureType: "animal",
    },
    {
      id: "diarreas",
      freedom: "Libre de dolor, lesión y enfermedad",
      criterion: "Presencia de diarreas",
      indicators: ["Diarrea en terneros y bucerros lactantes"],
      appliesTo: ["lecheria", "carne", "doble_proposito"],
      appliesToProducerTypes: ["pequeno", "mediano_grande"],
      measureType: "animal",
    },
    {
      id: "procedimientos_registros",
      freedom: "Libre de dolor, lesión y enfermedad",
      criterion: "Existencia de procedimientos y registros documentales",
      indicators: [
        "Plan sanitario firmado por MV o MVZ e implementado",
        "Registro de tratamiento veterinario",
        "Plan de contingencia y emergencias",
      ],
      appliesTo: ["lecheria", "carne", "doble_proposito"],
      appliesToProducerTypes: ["mediano_grande"],
      measureType: "gestion",
    },
    {
      id: "uso_medicamentos",
      freedom: "Libre de dolor, lesión y enfermedad",
      criterion: "Uso de medicamentos veterinarios",
      indicators: [
        "Uso de sustancias prohibidas o promotores",
        "Almacenamiento, estado y conservación",
        "Prescripción por MV o MVZ",
      ],
      appliesTo: ["lecheria", "carne", "doble_proposito"],
      appliesToProducerTypes: ["mediano_grande"],
      measureType: "gestion",
    },
    {
      id: "confort_fisico",
      freedom: "Libre de molestias físicas y térmicas",
      criterion: "Confort físico",
      indicators: [
        "Estado de encharcamiento",
        "Estado de limpieza",
        "Áreas de descanso limpias y secas",
        "Estado general de instalaciones y cercas",
        "Elementos que promueven autoacicalamiento",
      ],
      appliesTo: ["lecheria", "carne", "doble_proposito"],
      appliesToProducerTypes: ["pequeno", "mediano_grande"],
      measureType: "recurso",
    },
    {
      id: "confort_termico",
      freedom: "Libre de molestias físicas y térmicas",
      criterion: "Confort térmico",
      indicators: ["Protección contra inclemencia climática"],
      appliesTo: ["lecheria", "carne", "doble_proposito"],
      appliesToProducerTypes: ["pequeno", "mediano_grande"],
      measureType: "recurso",
    },
    {
      id: "espacio_estabulados",
      freedom: "Libre de molestias físicas y térmicas",
      criterion: "Espacio disponible en animales estabulados",
      indicators: ["Espacio disponible para los animales"],
      appliesTo: ["lecheria", "carne", "doble_proposito"],
      appliesToProducerTypes: ["pequeno", "mediano_grande"],
      measureType: "recurso",
    },
    {
      id: "libertad_movimiento",
      freedom:
        "Libre de impedimentos de manifestar comportamiento natural y libre de temor y angustia",
      criterion: "Libertad de movimiento y expresión comportamental",
      indicators: ["Suministro de leche a las crías", "Animales amarrados"],
      appliesTo: ["lecheria", "carne", "doble_proposito"],
      appliesToProducerTypes: ["pequeno", "mediano_grande"],
      measureType: "mixto",
    },
    {
      id: "interacciones_comportamentales",
      freedom:
        "Libre de impedimentos de manifestar comportamiento natural y libre de temor y angustia",
      criterion: "Interacciones comportamentales",
      indicators: [
        "Actitud del trabajador hacia los animales",
        "Reacción de los animales frente al trabajador",
        "Interacción trabajador-animales",
        "Presencia de estereotipias",
      ],
      appliesTo: ["lecheria", "carne", "doble_proposito"],
      appliesToProducerTypes: ["pequeno", "mediano_grande"],
      measureType: "animal",
    },
    {
      id: "conocimiento_bienestar",
      freedom:
        "Libre de impedimentos de manifestar comportamiento natural y libre de temor y angustia",
      criterion: "Conocimiento y capacitación en bienestar animal",
      indicators: ["Capacitación del personal sobre bienestar animal"],
      appliesTo: ["lecheria", "carne", "doble_proposito"],
      appliesToProducerTypes: ["pequeno", "mediano_grande"],
      measureType: "gestion",
    },
  ],
};

const waterSupplyCriterion: CriterionDefinition = multiQuestionCriterion({
  id: "suministro_agua",
  criterion: "Suministro de agua",
  freedom: "Libre de hambre, sed y desnutrición",
  description:
    "Verifica disponibilidad continua de agua de bebida, forma de suministro, acceso de los animales, consumo a voluntad, limpieza, calidad y protección del recurso hídrico.",
  normativeQuestions: [
    "¿Hay disponibilidad de agua de bebida en todos los potreros donde están los animales evaluados?",
    "¿En la mayoría del sistema, el agua se ofrece por medio de bebederos o fuentes naturales?",
    "¿Los animales tienen acceso al agua de bebida?",
    "¿Los animales beben agua a voluntad?",
    "¿Los bebederos, si aplica, están limpios?",
    "¿El agua es de buena calidad al inspeccionarla macroscópicamente?",
    "¿El agua de bebida está protegida (bebederos con sombra y reservorios con cobertura arbórea)?",
  ],
  questions: [
    {
      id: "disponibilidad_agua",
      prompt: "Disponibilidad de agua de bebida",
      helpText:
        "Valore si hay agua disponible en todos los espacios donde están los animales evaluados.",
      responseType: "single",
      options: explicitOptions({
        maxPoints: 2,
        highLabel: "Sí, hay agua disponible en todos los potreros o corrales evaluados",
        partialLabel: "Hay agua solo en parte del sistema o con interrupciones",
        lowLabel: "No hay agua suficiente disponible",
        highRationale:
          "La disponibilidad continua es la base del criterio de suministro de agua.",
        partialRationale:
          "La presencia parcial del recurso exige correcciones de cobertura o continuidad.",
        lowRationale:
          "La falta de agua compromete directamente el bienestar nutricional.",
      }),
    },
    {
      id: "metodo_oferta",
      prompt: "Método de oferta del agua",
      helpText:
        "Considere si el agua se ofrece por bebederos funcionales o por fuentes naturales utilizables y seguras.",
      responseType: "single",
      options: explicitOptions({
        maxPoints: 2,
        highLabel: "Predominan bebederos funcionales o fuentes naturales adecuadas",
        partialLabel: "El método existe, pero con limitaciones operativas o heterogeneidad marcada",
        lowLabel: "El método de oferta no garantiza un suministro confiable",
        highRationale:
          "Un método adecuado facilita consumo continuo y reduce restricciones del recurso.",
        partialRationale:
          "La oferta existe, pero no es homogénea ni plenamente confiable.",
        lowRationale:
          "Un método deficiente limita la disponibilidad práctica del agua.",
      }),
    },
    {
      id: "acceso_agua",
      prompt: "Acceso real de los animales al agua",
      helpText:
        "Valore presencia de barreras físicas, competencia o restricciones para llegar al recurso.",
      responseType: "single",
      options: explicitOptions({
        maxPoints: 2,
        highLabel: "Todos los animales observados tienen acceso libre al agua",
        partialLabel: "El acceso es parcial o presenta barreras en algunos casos",
        lowLabel: "Existen barreras claras que impiden el acceso al agua",
        highRationale:
          "El acceso libre es condición necesaria para que el suministro sea efectivo.",
        partialRationale:
          "Las restricciones parciales aún dejan animales con menor oportunidad de beber.",
        lowRationale:
          "Sin acceso real, la disponibilidad del recurso pierde valor práctico.",
      }),
    },
    {
      id: "consumo_voluntad",
      prompt: "Consumo de agua a voluntad",
      helpText:
        "Considere si siempre hay suficiente agua para que incluso el último animal pueda beber.",
      responseType: "single",
      options: explicitOptions({
        maxPoints: 2,
        highLabel: "Sí, los animales pueden beber a voluntad",
        partialLabel: "El consumo a voluntad es limitado en algunos momentos",
        lowLabel: "No, el sistema no permite beber a voluntad",
        highRationale:
          "El consumo a voluntad es parte del estándar esperado por la metodología.",
        partialRationale:
          "Las limitaciones intermitentes reducen consistencia y bienestar.",
        lowRationale:
          "La restricción sostenida compromete directamente el criterio.",
      }),
    },
    {
      id: "limpieza_bebederos",
      prompt: "Limpieza de bebederos o punto de suministro",
      helpText:
        "Valore presencia visible de algas, materia fecal, aceites u otros contaminantes macroscópicos.",
      responseType: "single",
      options: explicitOptions({
        maxPoints: 2,
        highLabel: "Los bebederos o puntos de suministro se observan limpios",
        partialLabel: "Se observan algunas deficiencias de limpieza",
        lowLabel: "Se observan sucios o contaminados",
        highRationale:
          "La limpieza visible respalda una mejor calidad del agua ofrecida.",
        partialRationale:
          "La higiene es aceptable, pero todavía mejorable.",
        lowRationale:
          "La suciedad compromete el uso seguro del recurso.",
      }),
    },
    {
      id: "calidad_agua",
      prompt: "Calidad macroscópica del agua",
      helpText:
        "Revise apariencia general, limpieza visible y ausencia de material contaminante a simple vista.",
      responseType: "single",
      options: explicitOptions({
        maxPoints: 2,
        highLabel: "El agua se observa limpia y de buena calidad",
        partialLabel: "El agua presenta dudas o señales menores de deterioro",
        lowLabel: "El agua se observa contaminada o de mala calidad",
        highRationale:
          "La buena calidad observable favorece consumo y seguridad sanitaria.",
        partialRationale:
          "La calidad intermedia exige revisión y mejora preventiva.",
        lowRationale:
          "La mala calidad afecta consumo y eleva riesgos sanitarios.",
      }),
    },
    {
      id: "proteccion_agua",
      prompt: "Protección del agua de bebida",
      helpText:
        "Valore sombra en bebederos y cobertura arbórea en reservorios, especialmente en trópico bajo.",
      responseType: "single",
      options: explicitOptions({
        maxPoints: 2,
        highLabel: "El agua está protegida con sombra o cobertura adecuada",
        partialLabel: "La protección existe solo en parte del sistema",
        lowLabel: "No hay protección suficiente del recurso hídrico",
        highRationale:
          "La protección ayuda a conservar calidad y funcionalidad del agua.",
        partialRationale:
          "La cobertura parcial deja puntos vulnerables en el suministro.",
        lowRationale:
          "La ausencia de protección deteriora estabilidad y calidad del recurso.",
      }),
    },
  ],
  method: "entrevista_e_inspeccion",
  appliesToSystems: ["lecheria", "carne", "doble_proposito"],
  appliesToProducerTypes: ["pequeno", "mediano_grande"],
  maxScore: 14,
  scoreBands: [
    { level: "Bajo", min: 0, max: 8 },
    { level: "Medio", min: 9, max: 11 },
    { level: "Alto", min: 12, max: 13 },
    { level: "Excelente", min: 14, max: 14 },
  ],
  implementationPrecision: "aproximada",
  implementationNotes: [
    "El PDF expone preguntas, método y bandas exactas del criterio, pero el árbol de decisión detallado aparece como figura y no todas las ramas pueden extraerse como texto.",
    "La app conserva los 7 indicadores oficiales y la escala 0-8 / 9-11 / 12-13 / 14, pero ahora cada rama quedó expresada con una decisión más explícita por pregunta.",
  ],
  section:
    "Secciones 6.2.1.1 y 7.2.1.1: criterio Suministro de agua para productores medianos/grandes y pequeños.",
});

const allCriteriaDefinitions: CriterionDefinition[] = [
  waterSupplyCriterion,
  multiQuestionCriterion({
    id: "suministro_alimento",
    criterion: "Suministro de alimento",
    freedom: "Libre de hambre, sed y desnutrición",
    description:
      "Evalúa si el alimento está disponible, es accesible, suficiente para el sistema productivo y se ofrece en condiciones higiénicas.",
    normativeQuestions: [
      "¿Hay alimento disponible para los animales?",
      "¿Los animales tienen acceso al alimento?",
      "¿La cantidad de alimento y suplemento suministrado es adecuada para el tipo de producción ganadera existente?",
      "¿Utiliza comederos y cuál es su estado de limpieza?",
    ],
    questions: [
      {
        id: "alimento_disponibilidad",
        prompt: "Disponibilidad del alimento",
        helpText:
          "Valore si hay pastura, forraje o suplemento suficiente en los espacios evaluados.",
        responseType: "single",
        options: explicitOptions({
          maxPoints: 3,
          highLabel: "Sí, el alimento está claramente disponible en el sistema evaluado",
          partialLabel: "Hay alimento, pero con limitaciones parciales o intermitencias",
          lowLabel: "No hay alimento suficiente o la disponibilidad es deficiente",
          highRationale:
            "La disponibilidad constante es condición básica del criterio.",
          partialRationale:
            "Existen recursos, pero no con uniformidad o suficiencia plena.",
          lowRationale:
            "La falta de disponibilidad afecta directamente la libertad nutricional.",
        }),
      },
      {
        id: "alimento_acceso",
        prompt: "Acceso real de los animales al alimento",
        helpText:
          "Considere barreras físicas, competencia o restricciones que limiten el acceso efectivo.",
        responseType: "single",
        options: explicitOptions({
          maxPoints: 3,
          highLabel: "Los animales tienen acceso adecuado al alimento",
          partialLabel: "El acceso es aceptable, pero con restricciones puntuales",
          lowLabel: "El acceso es insuficiente o claramente limitado",
          highRationale:
            "El acceso efectivo es indispensable para que la oferta de alimento sea útil.",
          partialRationale:
            "Existen limitaciones que aún no comprometen todo el sistema, pero sí requieren ajuste.",
          lowRationale:
            "Las barreras de acceso reducen directamente el cumplimiento del criterio.",
        }),
      },
      {
        id: "alimento_cantidad",
        prompt: "Cantidad de alimento y suplemento suministrado",
        helpText:
          "Valore si la cantidad ofrecida es adecuada para la categoría animal y el sistema productivo.",
        responseType: "single",
        options: explicitOptions({
          maxPoints: 2,
          highLabel: "La cantidad es adecuada para el tipo de producción y la categoría animal",
          partialLabel: "La cantidad es intermedia o mejorable",
          lowLabel: "La cantidad es insuficiente o inadecuada",
          highRationale:
            "La cantidad adecuada sostiene mejor condición y desempeño productivo.",
          partialRationale:
            "La oferta existe, pero aún no es plenamente consistente con la demanda nutricional.",
          lowRationale:
            "Una cantidad deficiente compromete el bienestar y el estado corporal.",
        }),
      },
      {
        id: "alimento_comederos",
        prompt: "Estado de limpieza de comederos",
        helpText:
          "Considere si los comederos están limpios, funcionales y protegidos de contaminación visible.",
        responseType: "single",
        options: explicitOptions({
          maxPoints: 2,
          highLabel: "Los comederos se observan limpios y funcionales",
          partialLabel: "Los comederos presentan deficiencias menores de higiene",
          lowLabel: "Los comederos se observan sucios o en mal estado",
          highRationale:
            "La limpieza del punto de oferta reduce contaminación y rechazo del alimento.",
          partialRationale:
            "La higiene es aceptable, aunque no óptima.",
          lowRationale:
            "La falta de limpieza deteriora calidad e inocuidad del alimento ofrecido.",
        }),
      },
    ],
    method: "visual_sin_muestreo",
    appliesToSystems: ["lecheria", "carne", "doble_proposito"],
    appliesToProducerTypes: ["pequeno", "mediano_grande"],
    maxScore: 10,
    scoreBands: [
      { level: "Bajo", min: 0, max: 4 },
      { level: "Medio", min: 5, max: 7 },
      { level: "Alto", min: 8, max: 9 },
      { level: "Excelente", min: 10, max: 10 },
    ],
    section: "Secciones 6.2.1.2 y 7.2.1.2.",
    implementationNotes: [
      "El PDF muestra preguntas y bandas exactas del criterio, pero el árbol completo está en figura; la app lo traduce a cuatro ramas explícitas manteniendo el máximo de 10 puntos.",
    ],
  }),
  singleQuestionCriterion({
    id: "condicion_corporal",
    criterion: "Evaluación de condición corporal",
    freedom: "Libre de hambre, sed y desnutrición",
    description:
      "Determina el porcentaje de animales con condición corporal adecuada según el sistema productivo y el grupo etario.",
    prompt:
      "Porcentaje de animales con condición corporal adecuada en la muestra evaluada",
    helpText:
      "Aplica la escala del documento según lechería, carne o doble propósito y clasifica el porcentaje de animales con condición corporal adecuada.",
    method: "visual_con_muestreo",
    appliesToSystems: ["lecheria", "carne", "doble_proposito"],
    appliesToProducerTypes: ["pequeno", "mediano_grande"],
    maxScore: 16,
    scoreBands: [
      { level: "Bajo", min: 0, max: 0 },
      { level: "Medio", min: 8, max: 8 },
      { level: "Alto", min: 12, max: 12 },
      { level: "Excelente", min: 16, max: 16 },
    ],
    options: [
      {
        id: "excelente",
        label: "90% o más de los animales tiene condición corporal adecuada",
        points: 16,
        rationale:
          "El criterio alcanza el valor excelente cuando la gran mayoría de la muestra presenta condición corporal adecuada.",
      },
      {
        id: "alto",
        label: "Entre 80% y 89% de los animales tiene condición corporal adecuada",
        points: 12,
        rationale:
          "El criterio se ubica en alto bienestar cuando la proporción adecuada es consistente, aunque no óptima.",
      },
      {
        id: "medio",
        label: "Entre 70% y 79% de los animales tiene condición corporal adecuada",
        points: 8,
        rationale:
          "El porcentaje intermedio sugiere brechas nutricionales o de manejo que deben corregirse.",
      },
      {
        id: "bajo",
        label: "Menos del 70% de los animales tiene condición corporal adecuada",
        points: 0,
        rationale:
          "Una proporción baja indica afectación importante del criterio nutricional.",
      },
    ],
    section: "Secciones 6.2.1.3 y 7.2.1.3; Tablas 4 y 11.",
  }),
  multiQuestionCriterion({
    id: "topizado_descorne",
    criterion: "Topizado y/o descorne",
    freedom: "Libre de dolor, lesión y enfermedad",
    description:
      "Revisa si el topizado o descorne, cuando se realiza, se ejecuta con técnica, edad, analgesia y personal idóneo.",
    normativeQuestions: [
      "¿Se topiza o descorna? ¿En qué edad? ¿Quién lo realiza y con qué experticia? ¿Se emplea anestesia y analgesia?",
    ],
    questions: [
      {
        id: "topizado_metodo",
        prompt: "Método utilizado para topizado o descorne",
        helpText:
          "Evalúe si el procedimiento se realiza con una técnica compatible con bienestar animal y control del dolor.",
        responseType: "single",
        options: explicitOptions({
          maxPoints: 2,
          highLabel: "Se utiliza un método técnicamente adecuado y controlado",
          partialLabel: "El método se usa, pero con dudas operativas o menor estandarización",
          lowLabel: "El método es claramente inadecuado o traumático",
          highRationale:
            "El método favorece una ejecución más controlada y coherente con la norma.",
          partialRationale:
            "Existen aspectos por corregir para reducir riesgo de dolor y variabilidad.",
          lowRationale:
            "Un método inadecuado incrementa el impacto negativo sobre los animales.",
        }),
      },
      {
        id: "topizado_edad",
        prompt: "Edad de los animales al momento del procedimiento",
        helpText:
          "Valore si el procedimiento se hace en una edad temprana y manejable, como recomienda el criterio.",
        responseType: "single",
        options: explicitOptions({
          maxPoints: 2,
          highLabel: "Se realiza en una edad temprana y apropiada",
          partialLabel: "La edad es aceptable, pero no consistentemente óptima",
          lowLabel: "Se realiza tardíamente o en edad poco apropiada",
          highRationale:
            "La edad adecuada reduce complejidad y riesgo de dolor o lesiones.",
          partialRationale:
            "La práctica no es homogénea y puede mejorar su consistencia.",
          lowRationale:
            "Una edad inadecuada aumenta el impacto del procedimiento.",
        }),
      },
      {
        id: "topizado_experticia",
        prompt: "Experticia del personal que realiza el procedimiento",
        helpText:
          "Considere entrenamiento, experiencia y capacidad técnica de quien realiza la labor.",
        responseType: "single",
        options: explicitOptions({
          maxPoints: 2,
          highLabel: "Lo realiza personal competente y con experiencia",
          partialLabel: "El personal tiene experiencia parcial o supervisión limitada",
          lowLabel: "Lo realiza personal sin competencia suficiente",
          highRationale:
            "La experticia reduce errores y mejora la ejecución del procedimiento.",
          partialRationale:
            "La capacidad del personal es intermedia y puede fortalecerse.",
          lowRationale:
            "La falta de experticia eleva el riesgo de dolor y complicaciones.",
        }),
      },
      {
        id: "topizado_analgesia",
        prompt: "Uso de anestesia y/o analgesia",
        helpText:
          "Valore si se usa manejo del dolor durante y después del procedimiento cuando corresponde.",
        responseType: "single",
        options: explicitOptions({
          maxPoints: 2,
          highLabel: "Sí, se usa anestesia y/o analgesia de forma adecuada",
          partialLabel: "Se usa solo en parte de los casos o de forma limitada",
          lowLabel: "No se usa manejo del dolor",
          highRationale:
            "El control del dolor es una parte central del criterio.",
          partialRationale:
            "El manejo del dolor existe, pero todavía no es consistente.",
          lowRationale:
            "La ausencia de analgesia compromete directamente el bienestar.",
        }),
      },
    ],
    method: "mixto",
    appliesToSystems: ["lecheria", "carne", "doble_proposito"],
    appliesToProducerTypes: ["pequeno", "mediano_grande"],
    maxScore: 8,
    scoreBands: [
      { level: "Bajo", min: 0, max: 3 },
      { level: "Medio", min: 4, max: 4 },
      { level: "Alto", min: 5, max: 6 },
      { level: "Excelente", min: 8, max: 8 },
    ],
    section: "Secciones 6.2.2.1 y 7.2.2.1.",
    allowsNotApplicable: true,
    implementationNotes: [
      "Las ramas internas del diagrama no están transcritas literalmente en el PDF extraíble, pero aquí se cerró el criterio con preguntas explícitas sobre método, edad, experticia y analgesia.",
    ],
  }),
  multiQuestionCriterion({
    id: "castracion",
    criterion: "Castración",
    freedom: "Libre de dolor, lesión y enfermedad",
    description:
      "Evalúa si la castración, cuando existe, se hace con método apropiado, a la edad indicada y con manejo adecuado del dolor.",
    normativeQuestions: [
      "¿Se castra? ¿Con qué método y a qué edad? ¿Quién realiza la labor? ¿Se usa anestesia y analgesia?",
    ],
    questions: [
      {
        id: "castracion_metodo",
        prompt: "Método utilizado para la castración",
        helpText:
          "Valore si el método reduce el impacto del procedimiento y se ejecuta de forma controlada.",
        responseType: "single",
        options: explicitOptions({
          maxPoints: 2,
          highLabel: "Se emplea un método técnicamente adecuado",
          partialLabel: "El método es aceptable, pero presenta dudas operativas",
          lowLabel: "El método es inadecuado o altamente lesivo",
          highRationale: "El método correcto mejora el control del procedimiento.",
          partialRationale:
            "Hay margen para mejorar seguridad y consistencia en la práctica.",
          lowRationale:
            "Un método deficiente afecta el bienestar y aumenta complicaciones.",
        }),
      },
      {
        id: "castracion_edad",
        prompt: "Edad de los animales al momento de la castración",
        helpText:
          "Valore si el procedimiento se realiza en edad apropiada según el criterio del ICA.",
        responseType: "single",
        options: explicitOptions({
          maxPoints: 2,
          highLabel: "Se realiza en edad adecuada",
          partialLabel: "La edad es aceptable, aunque no óptima en todos los casos",
          lowLabel: "Se realiza en edad poco apropiada",
          highRationale:
            "La edad adecuada reduce complejidad y carga sobre el animal.",
          partialRationale:
            "Hay cierta consistencia, pero aún no es homogénea.",
          lowRationale:
            "Una edad inadecuada agrava dolor, estrés y recuperación.",
        }),
      },
      {
        id: "castracion_experticia",
        prompt: "Experticia de quien realiza la labor",
        helpText:
          "Considere experiencia, entrenamiento y capacidad técnica del responsable.",
        responseType: "single",
        options: explicitOptions({
          maxPoints: 2,
          highLabel: "La realiza personal competente y entrenado",
          partialLabel: "La realiza personal con experiencia parcial",
          lowLabel: "La realiza personal sin entrenamiento suficiente",
          highRationale:
            "La experticia es clave para evitar errores y sufrimiento innecesario.",
          partialRationale:
            "La competencia existe, pero aún necesita fortalecerse.",
          lowRationale:
            "La falta de entrenamiento compromete el resultado del procedimiento.",
        }),
      },
      {
        id: "castracion_analgesia",
        prompt: "Uso de anestesia y analgesia",
        helpText:
          "Evalúe si se maneja el dolor durante y después del procedimiento.",
        responseType: "single",
        options: explicitOptions({
          maxPoints: 2,
          highLabel: "Sí, existe manejo adecuado del dolor",
          partialLabel: "El manejo del dolor es parcial o inconsistente",
          lowLabel: "No se usa manejo del dolor",
          highRationale:
            "El control del dolor es un componente central del criterio.",
          partialRationale:
            "La práctica existe, pero no cubre todos los casos.",
          lowRationale:
            "La ausencia de analgesia afecta directamente el bienestar.",
        }),
      },
    ],
    method: "mixto",
    appliesToSystems: ["carne", "doble_proposito"],
    appliesToProducerTypes: ["pequeno", "mediano_grande"],
    maxScore: 8,
    scoreBands: [
      { level: "Bajo", min: 0, max: 3 },
      { level: "Medio", min: 4, max: 5 },
      { level: "Alto", min: 6, max: 6 },
      { level: "Excelente", min: 8, max: 8 },
    ],
    section: "Secciones 6.2.2.2 y 7.2.2.2.",
    allowsNotApplicable: true,
    implementationNotes: [
      "La app cierra el criterio con ramas explícitas sobre método, edad, experticia y manejo del dolor, conservando la escala oficial del ICA.",
    ],
  }),
  multiQuestionCriterion({
    id: "identificacion_animales",
    criterion: "Identificación de animales",
    freedom: "Libre de dolor, lesión y enfermedad",
    description:
      "Valora si la identificación se realiza con métodos apropiados y con manejo adecuado del dolor y de los cuidados posteriores.",
    normativeQuestions: [
      "¿Cómo se identifican los animales? ¿A qué edad? ¿Quién lo hace? ¿Se manejan el dolor y la cicatrización de forma adecuada?",
    ],
    questions: [
      {
        id: "identificacion_metodo",
        prompt: "Método de identificación utilizado",
        helpText:
          "Considere si el método es menos invasivo, apropiado para el sistema y compatible con bienestar animal.",
        responseType: "single",
        options: explicitOptions({
          maxPoints: 2,
          highLabel: "Se usa un método apropiado y bien controlado",
          partialLabel: "El método es aceptable, pero con observaciones",
          lowLabel: "El método es invasivo o mal manejado",
          highRationale:
            "El método adecuado reduce afectación y facilita trazabilidad.",
          partialRationale:
            "La práctica es funcional, pero todavía puede estandarizarse mejor.",
          lowRationale:
            "Un método inadecuado compromete el bienestar del animal.",
        }),
      },
      {
        id: "identificacion_edad",
        prompt: "Edad de los animales al ser identificados",
        helpText:
          "Valore si la identificación se realiza en una etapa apropiada para minimizar impacto.",
        responseType: "single",
        options: explicitOptions({
          maxPoints: 2,
          highLabel: "Se identifica en edad adecuada",
          partialLabel: "La edad es aceptable, pero no siempre óptima",
          lowLabel: "Se identifica en edad poco adecuada",
          highRationale:
            "La edad adecuada disminuye estrés y complicaciones.",
          partialRationale:
            "Existen mejoras posibles para homogeneizar el manejo.",
          lowRationale:
            "La edad inadecuada aumenta el impacto del procedimiento.",
        }),
      },
      {
        id: "identificacion_experticia",
        prompt: "Experticia del personal que identifica",
        helpText:
          "Considere entrenamiento y capacidad de quien realiza la identificación.",
        responseType: "single",
        options: explicitOptions({
          maxPoints: 2,
          highLabel: "El procedimiento lo realiza personal competente",
          partialLabel: "Lo realiza personal con experiencia parcial",
          lowLabel: "Lo realiza personal sin competencia suficiente",
          highRationale:
            "La competencia técnica reduce errores y daños evitables.",
          partialRationale:
            "La experiencia es intermedia y puede fortalecerse.",
          lowRationale:
            "La falta de experticia compromete el resultado y el bienestar.",
        }),
      },
      {
        id: "identificacion_cuidados",
        prompt: "Manejo del dolor y cuidados posteriores",
        helpText:
          "Valore analgesia, observación posterior y cicatrización cuando el método lo requiere.",
        responseType: "single",
        options: explicitOptions({
          maxPoints: 1,
          highLabel: "Existe manejo del dolor y cuidados posteriores adecuados",
          partialLabel: "Hay cuidados parciales o poco consistentes",
          lowLabel: "No hay manejo del dolor ni cuidados posteriores suficientes",
          highRationale:
            "El seguimiento posterior mejora el cumplimiento del criterio.",
          partialRationale:
            "La práctica existe, pero no es consistente en todos los casos.",
          lowRationale:
            "La ausencia de cuidados incrementa el riesgo de afectación.",
        }),
      },
    ],
    method: "mixto",
    appliesToSystems: ["lecheria", "carne", "doble_proposito"],
    appliesToProducerTypes: ["pequeno", "mediano_grande"],
    maxScore: 7,
    scoreBands: [
      { level: "Bajo", min: 0, max: 3 },
      { level: "Medio", min: 4, max: 4 },
      { level: "Alto", min: 5, max: 5 },
      { level: "Excelente", min: 7, max: 7 },
    ],
    section: "Secciones 6.2.2.3 y 7.2.2.3.",
    implementationNotes: [
      "El criterio se cerró con cuatro ramas explícitas y mantiene el total máximo de 7 puntos reportado en la metodología.",
    ],
  }),
  multiQuestionCriterion({
    id: "corte_pezones",
    criterion: "Corte de pezones supernumerarios",
    freedom: "Libre de dolor, lesión y enfermedad",
    description:
      "Revisa si el corte de pezones supernumerarios se realiza con personal idóneo y manejo adecuado del dolor.",
    normativeQuestions: [
      "¿Se realiza el corte? ¿A qué edad? ¿Se usa anestesia y analgesia? ¿Lo hace personal calificado?",
    ],
    questions: [
      {
        id: "pezones_edad",
        prompt: "Edad de los animales al momento del corte",
        helpText:
          "Valore si el procedimiento se realiza en una etapa apropiada para disminuir afectación.",
        responseType: "single",
        options: explicitOptions({
          maxPoints: 3,
          highLabel: "Se realiza en edad temprana y apropiada",
          partialLabel: "La edad es aceptable, pero no siempre óptima",
          lowLabel: "Se realiza en una edad poco apropiada",
          highRationale:
            "La edad correcta mejora la respuesta y reduce complicaciones.",
          partialRationale:
            "La práctica puede afinarse para ser más consistente.",
          lowRationale:
            "Una edad inadecuada incrementa el impacto del procedimiento.",
        }),
      },
      {
        id: "pezones_analgesia",
        prompt: "Uso de anestesia y/o analgesia",
        helpText:
          "Considere si existe manejo del dolor durante o después del corte.",
        responseType: "single",
        options: explicitOptions({
          maxPoints: 2,
          highLabel: "Sí, se utiliza manejo del dolor de forma adecuada",
          partialLabel: "Se usa solo en parte de los casos o de manera limitada",
          lowLabel: "No se utiliza manejo del dolor",
          highRationale:
            "El control del dolor es un componente relevante del criterio.",
          partialRationale:
            "La práctica existe, pero aún no es consistente.",
          lowRationale:
            "La ausencia de analgesia compromete el bienestar.",
        }),
      },
      {
        id: "pezones_persona",
        prompt: "Persona que realiza el corte",
        helpText:
          "Valore formación, experiencia o acompañamiento técnico de quien realiza la labor.",
        responseType: "single",
        options: explicitOptions({
          maxPoints: 2,
          highLabel: "Lo realiza personal competente o con soporte técnico adecuado",
          partialLabel: "Lo realiza personal con experiencia parcial",
          lowLabel: "Lo realiza personal sin competencia suficiente",
          highRationale:
            "La experticia mejora el control y reduce errores.",
          partialRationale:
            "Existe cierta experiencia, pero aún puede fortalecerse.",
          lowRationale:
            "La falta de competencia afecta la calidad del procedimiento.",
        }),
      },
    ],
    method: "mixto",
    appliesToSystems: ["lecheria", "carne", "doble_proposito"],
    appliesToProducerTypes: ["pequeno", "mediano_grande"],
    maxScore: 7,
    scoreBands: [
      { level: "Bajo", min: 0, max: 2 },
      { level: "Medio", min: 3, max: 4 },
      { level: "Alto", min: 5, max: 5 },
      { level: "Excelente", min: 7, max: 7 },
    ],
    section: "Secciones 6.2.2.4 y 7.2.2.4.",
    allowsNotApplicable: true,
    implementationNotes: [
      "La lógica se cerró con ramas explícitas por edad, analgesia y persona que realiza el corte, manteniendo la escala oficial 0-2 / 3-4 / 5 / 7.",
    ],
  }),
  multiQuestionCriterion({
    id: "lesiones_inflamaciones",
    criterion: "Presencia de lesiones e inflamaciones",
    freedom: "Libre de dolor, lesión y enfermedad",
    description:
      "Examina el porcentaje y la severidad de animales con lesiones visibles o inflamaciones de piel.",
    normativeQuestions: [
      "¿Se observan inflamaciones en la piel?",
      "¿Se observan lesiones o heridas?",
      "¿Cuál es la proporción de animales afectados en la muestra?",
    ],
    questions: [
      {
        id: "lesiones_inflamaciones_piel",
        prompt: "Inflamaciones en la piel",
        helpText:
          "Valore frecuencia y severidad observable de inflamaciones cutáneas en la muestra.",
        responseType: "single",
        options: explicitOptions({
          maxPoints: 5,
          highLabel: "No se observan inflamaciones relevantes o son excepcionales",
          partialLabel: "Se observan algunas inflamaciones, pero de forma limitada",
          lowLabel: "Se observan inflamaciones frecuentes o claras en la muestra",
          highRationale:
            "La baja presencia de inflamaciones favorece el mejor escenario del criterio.",
          partialRationale:
            "La presencia intermedia requiere corrección y seguimiento.",
          lowRationale:
            "Las inflamaciones frecuentes indican compromiso del bienestar y del manejo sanitario.",
        }),
      },
      {
        id: "lesiones_heridas",
        prompt: "Lesiones, incluidas heridas",
        helpText:
          "Considere heridas, raspaduras o lesiones visibles que afecten confort o salud.",
        responseType: "single",
        options: explicitOptions({
          maxPoints: 5,
          highLabel: "No se observan lesiones relevantes o son excepcionales",
          partialLabel: "Se observan lesiones limitadas o de impacto intermedio",
          lowLabel: "Se observan lesiones frecuentes o claramente problemáticas",
          highRationale:
            "La ausencia de lesiones respalda el mejor nivel del criterio.",
          partialRationale:
            "Hay afectación parcial que exige acciones preventivas o correctivas.",
          lowRationale:
            "La frecuencia alta de lesiones compromete de forma importante la evaluación.",
        }),
      },
    ],
    method: "visual_con_muestreo",
    appliesToSystems: ["lecheria", "carne", "doble_proposito"],
    appliesToProducerTypes: ["pequeno", "mediano_grande"],
    maxScore: 10,
    scoreBands: [
      { level: "Bajo", min: 0, max: 4 },
      { level: "Medio", min: 5, max: 7 },
      { level: "Alto", min: 8, max: 8 },
      { level: "Excelente", min: 10, max: 10 },
    ],
    section: "Secciones 6.2.2.5 y 7.2.2.5.",
    implementationNotes: [
      "El criterio se digitalizó en dos ramas explícitas, manteniendo el total de 10 puntos y las bandas del ICA para lesiones e inflamaciones.",
    ],
  }),
  multiQuestionCriterion({
    id: "ectoparasitos",
    criterion: "Presencia de ectoparásitos",
    freedom: "Libre de dolor, lesión y enfermedad",
    description:
      "Valora infestaciones por ectoparásitos visibles y su frecuencia dentro de la muestra evaluada.",
    normativeQuestions: [
      "¿Hay presencia de moscas?",
      "¿Hay presencia de nuches?",
      "¿Hay presencia de garrapatas?",
      "¿Hay presencia de miasis?",
      "¿Qué proporción de la muestra presenta infestación?",
    ],
    questions: [
      {
        id: "ecto_moscas",
        prompt: "Presencia de moscas",
        helpText:
          "Valore si la presencia de moscas es baja, intermedia o claramente problemática en la muestra.",
        responseType: "single",
        options: explicitOptions({
          maxPoints: 3,
          highLabel: "No se observa carga relevante de moscas",
          partialLabel: "La presencia de moscas es moderada o localizada",
          lowLabel: "La presencia de moscas es alta o generalizada",
          highRationale:
            "La baja presencia de moscas favorece mejor confort y sanidad.",
          partialRationale:
            "La carga intermedia aún exige acciones de control.",
          lowRationale:
            "La alta presencia de moscas deteriora el criterio de salud.",
        }),
      },
      {
        id: "ecto_nuches",
        prompt: "Presencia de nuches",
        helpText:
          "Considere si se observan pocos, algunos o muchos animales afectados por nuches.",
        responseType: "single",
        options: explicitOptions({
          maxPoints: 3,
          highLabel: "No se observan nuches relevantes",
          partialLabel: "Se observan nuches en una proporción limitada",
          lowLabel: "Se observan nuches frecuentes o extendidos",
          highRationale:
            "La ausencia o baja carga respalda mejor bienestar.",
          partialRationale:
            "La afectación parcial todavía requiere control sanitario.",
          lowRationale:
            "La presencia extendida compromete el criterio.",
        }),
      },
      {
        id: "ecto_garrapatas",
        prompt: "Presencia de garrapatas",
        helpText:
          "Valore si la infestación por garrapatas es baja, intermedia o alta.",
        responseType: "single",
        options: explicitOptions({
          maxPoints: 2,
          highLabel: "La infestación por garrapatas es mínima o ausente",
          partialLabel: "La infestación es intermedia o localizada",
          lowLabel: "La infestación por garrapatas es alta",
          highRationale:
            "La baja infestación reduce carga parasitaria y afectación clínica.",
          partialRationale:
            "Existe presencia relevante, aunque no generalizada.",
          lowRationale:
            "La alta infestación compromete salud y confort.",
        }),
      },
      {
        id: "ecto_miasis",
        prompt: "Presencia de miasis",
        helpText:
          "Considere la presencia de miasis o gusaneras visibles en la muestra evaluada.",
        responseType: "single",
        options: explicitOptions({
          maxPoints: 2,
          highLabel: "No se observan casos de miasis",
          partialLabel: "Se observan algunos casos aislados",
          lowLabel: "Se observan casos frecuentes o claros de miasis",
          highRationale:
            "La ausencia de miasis favorece el mejor escenario del criterio.",
          partialRationale:
            "La presencia limitada requiere intervención puntual.",
          lowRationale:
            "La miasis frecuente indica compromiso sanitario significativo.",
        }),
      },
    ],
    method: "visual_con_muestreo",
    appliesToSystems: ["lecheria", "carne", "doble_proposito"],
    appliesToProducerTypes: ["pequeno", "mediano_grande"],
    maxScore: 10,
    scoreBands: [
      { level: "Bajo", min: 0, max: 4 },
      { level: "Medio", min: 5, max: 6 },
      { level: "Alto", min: 7, max: 9 },
      { level: "Excelente", min: 10, max: 10 },
    ],
    section: "Secciones 6.2.2.6 y 7.2.2.6.",
    implementationNotes: [
      "El criterio se cerró con cuatro ramas explícitas por tipo de ectoparásito, preservando el total de 10 puntos y las bandas oficiales del ICA.",
    ],
  }),
  singleQuestionCriterion({
    id: "cojeras",
    criterion: "Movilidad (cojeras)",
    freedom: "Libre de dolor, lesión y enfermedad",
    description:
      "Analiza la presencia de cojeras leves o severas durante el desplazamiento de los animales en la muestra.",
    prompt:
      "Nivel observado de cojeras y alteraciones de la movilidad en los animales evaluados",
    helpText:
      "Observe el desplazamiento en terreno duro y clasifique la proporción y severidad de cojeras según el criterio del documento.",
    method: "visual_con_muestreo",
    appliesToSystems: ["lecheria", "carne", "doble_proposito"],
    appliesToProducerTypes: ["pequeno", "mediano_grande"],
    maxScore: 10,
    scoreBands: [
      { level: "Bajo", min: 0, max: 3 },
      { level: "Medio", min: 4, max: 5 },
      { level: "Alto", min: 7, max: 7 },
      { level: "Excelente", min: 10, max: 10 },
    ],
    options: [
      {
        id: "excelente",
        label: "No se observan cojeras relevantes o los casos son excepcionales",
        points: 10,
        rationale: "La movilidad se mantiene dentro de un rango compatible con excelente bienestar.",
      },
      {
        id: "alto",
        label: "Se observan pocos casos leves y el manejo es adecuado",
        points: 7,
        rationale: "La presencia baja de cojeras ubica el criterio en nivel alto.",
      },
      {
        id: "medio",
        label: "Hay una proporción intermedia de cojeras visibles",
        points: 4,
        rationale: "La presencia intermedia de cojeras exige intervención para evitar deterioro del criterio.",
      },
      {
        id: "bajo",
        label: "Se observa alta frecuencia de cojeras o casos severos",
        points: 0,
        rationale: "La alta presencia de cojeras compromete de forma importante el bienestar.",
      },
    ],
    section: "Secciones 6.2.2.7 y 7.2.2.7.",
  }),
  singleQuestionCriterion({
    id: "mastitis_clinica",
    criterion: "Mastitis clínica",
    freedom: "Libre de dolor, lesión y enfermedad",
    description:
      "Evalúa la prevalencia de mastitis clínica en vacas o búfalas en ordeño.",
    prompt: "Prevalencia observada de mastitis clínica en animales en ordeño",
    helpText:
      "Considere solo signos clínicos visibles en leche o ubre. El criterio aplica a lechería y doble propósito.",
    method: "visual_con_muestreo",
    appliesToSystems: ["lecheria", "doble_proposito"],
    appliesToProducerTypes: ["pequeno", "mediano_grande"],
    maxScore: 6,
    scoreBands: [
      { level: "Bajo", min: 0, max: 0 },
      { level: "Medio", min: 2, max: 2 },
      { level: "Alto", min: 4, max: 4 },
      { level: "Excelente", min: 6, max: 6 },
    ],
    options: [
      {
        id: "excelente",
        label: "La prevalencia clínica es 1% o menor",
        points: 6,
        rationale: "La prevalencia muy baja corresponde al mejor escenario para este criterio.",
      },
      {
        id: "alto",
        label: "La prevalencia clínica está entre 1.1% y 2%",
        points: 4,
        rationale: "El nivel alto refleja control razonable, aunque no óptimo.",
      },
      {
        id: "medio",
        label: "La prevalencia clínica está entre 2.1% y 3%",
        points: 2,
        rationale: "La prevalencia intermedia exige fortalecer el manejo sanitario.",
      },
      {
        id: "bajo",
        label: "La prevalencia clínica es mayor al 3%",
        points: 0,
        rationale: "La prevalencia alta compromete el criterio de salud y bienestar.",
      },
    ],
    section: "Secciones 6.2.2.8 y 7.2.2.8; Tablas 5 y 12.",
  }),
  singleQuestionCriterion({
    id: "mortalidad",
    criterion: "Mortalidad",
    freedom: "Libre de dolor, lesión y enfermedad",
    description:
      "Valora el porcentaje de mortalidad del predio durante los últimos doce meses.",
    prompt: "Porcentaje de mortalidad reportado para los últimos 12 meses",
    helpText:
      "Use los registros disponibles o la información validada con el responsable del predio para ubicar el rango correspondiente.",
    method: "documental",
    appliesToSystems: ["lecheria", "carne", "doble_proposito"],
    appliesToProducerTypes: ["pequeno", "mediano_grande"],
    maxScore: 8,
    scoreBands: [
      { level: "Bajo", min: 0, max: 0 },
      { level: "Medio", min: 4, max: 4 },
      { level: "Alto", min: 6, max: 6 },
      { level: "Excelente", min: 8, max: 8 },
    ],
    options: [
      {
        id: "excelente",
        label: "La mortalidad es 2% o menor",
        points: 8,
        rationale: "El porcentaje bajo corresponde al mejor escenario contemplado en la metodología.",
      },
      {
        id: "alto",
        label: "La mortalidad está entre 2.1% y 3%",
        points: 6,
        rationale: "La mortalidad baja, aunque no óptima, ubica el criterio en nivel alto.",
      },
      {
        id: "medio",
        label: "La mortalidad está entre 3.1% y 5%",
        points: 4,
        rationale: "El nivel medio requiere analizar causas y fortalecer medidas preventivas.",
      },
      {
        id: "bajo",
        label: "La mortalidad es mayor al 5% o no se pudo sustentar adecuadamente",
        points: 0,
        rationale: "El porcentaje alto o la falta de sustento comprometen el criterio.",
      },
    ],
    section: "Secciones 6.2.2.9 y 7.2.2.9; Tablas 6 y 13.",
  }),
  multiQuestionCriterion({
    id: "animales_descarte",
    criterion: "Animales de descarte",
    freedom: "Libre de dolor, lesión y enfermedad",
    description:
      "Revisa el tratamiento de animales no aptos para transporte y el método de sacrificio cuando se realiza en el predio.",
    normativeQuestions: [
      "¿Cómo se manejan los animales descartados?",
      "¿Existe sacrificio en predio con insensibilización adecuada y personal competente?",
    ],
    questions: [
      {
        id: "descarte_manejo",
        prompt: "Manejo de animales descartados o no aptos para transporte",
        helpText:
          "Valore si el predio evita el transporte inadecuado y toma decisiones oportunas para estos animales.",
        responseType: "single",
        options: explicitOptions({
          maxPoints: 3,
          highLabel: "El manejo es oportuno, humanitario y compatible con la condición del animal",
          partialLabel: "El manejo existe, pero presenta vacíos o demoras puntuales",
          lowLabel: "El manejo es inadecuado o expone al animal a sufrimiento innecesario",
          highRationale:
            "El manejo correcto reduce el riesgo de prolongar dolor o sufrimiento.",
          partialRationale:
            "La práctica existe, pero todavía puede mejorar en oportunidad y consistencia.",
          lowRationale:
            "El manejo deficiente compromete directamente el criterio.",
        }),
      },
      {
        id: "descarte_sacrificio",
        prompt: "Sacrificio en predio e insensibilización",
        helpText:
          "Considere si el sacrificio, cuando se realiza, incluye insensibilización y personal competente.",
        responseType: "single",
        options: explicitOptions({
          maxPoints: 3,
          highLabel: "Existe procedimiento adecuado con insensibilización y personal competente",
          partialLabel: "El procedimiento existe, pero con controles incompletos",
          lowLabel: "No hay procedimiento adecuado o el sacrificio se realiza de forma deficiente",
          highRationale:
            "La presencia de un procedimiento controlado es coherente con el bienestar animal.",
          partialRationale:
            "Hay base operativa, pero aún faltan controles relevantes.",
          lowRationale:
            "La ausencia de un procedimiento adecuado afecta de forma severa el criterio.",
        }),
      },
    ],
    method: "documental",
    appliesToSystems: ["lecheria", "carne", "doble_proposito"],
    appliesToProducerTypes: ["pequeno", "mediano_grande"],
    maxScore: 6,
    scoreBands: [
      { level: "Bajo", min: 0, max: 2 },
      { level: "Medio", min: 3, max: 3 },
      { level: "Alto", min: 4, max: 5 },
      { level: "Excelente", min: 6, max: 6 },
    ],
    section: "Secciones 6.2.2.10 y 7.2.2.10.",
    allowsNotApplicable: true,
    implementationNotes: [
      "Se cerró el criterio con dos ramas explícitas: manejo de animales descartados y sacrificio en predio, manteniendo la escala oficial de 6 puntos.",
    ],
  }),
  singleQuestionCriterion({
    id: "cuidados_complementarios",
    criterion: "Cuidados complementarios",
    freedom: "Libre de dolor, lesión y enfermedad",
    description:
      "Determina el porcentaje de animales enfermos o heridos que requieren atención y no están recibiendo el cuidado apropiado.",
    prompt:
      "Porcentaje de animales enfermos o heridos que requieren atención y no están siendo tratados adecuadamente",
    helpText:
      "Ubique el resultado según la tabla del documento para este criterio.",
    method: "visual_con_muestreo",
    appliesToSystems: ["lecheria", "carne", "doble_proposito"],
    appliesToProducerTypes: ["pequeno", "mediano_grande"],
    maxScore: 6,
    scoreBands: [
      { level: "Bajo", min: 0, max: 0 },
      { level: "Medio", min: 2, max: 2 },
      { level: "Alto", min: 4, max: 4 },
      { level: "Excelente", min: 6, max: 6 },
    ],
    options: [
      {
        id: "excelente",
        label: "El porcentaje es 1% o menor",
        points: 6,
        rationale: "El nivel excelente corresponde a una proporción mínima de animales sin atención requerida.",
      },
      {
        id: "alto",
        label: "El porcentaje está entre 1.1% y 2%",
        points: 4,
        rationale: "El criterio es alto, pero aún hay oportunidades de mejora.",
      },
      {
        id: "medio",
        label: "El porcentaje está entre 2.1% y 5%",
        points: 2,
        rationale: "La proporción intermedia requiere intervención priorizada.",
      },
      {
        id: "bajo",
        label: "El porcentaje es mayor al 5%",
        points: 0,
        rationale: "Una proporción alta indica compromiso importante del bienestar.",
      },
    ],
    section: "Secciones 6.2.2.11 y 7.2.2.11; Tablas 7 y 14.",
  }),
  singleQuestionCriterion({
    id: "diarreas",
    criterion: "Presencia de diarreas",
    freedom: "Libre de dolor, lesión y enfermedad",
    description:
      "Valora el porcentaje de terneros o bucerros lactantes con signos visibles de diarrea.",
    prompt: "Porcentaje de crías lactantes con diarrea en la muestra evaluada",
    helpText:
      "Aplica cuando el predio tiene crías lactantes. Si no existen, el criterio puede marcarse como no aplicable.",
    method: "visual_con_muestreo",
    appliesToSystems: ["lecheria", "carne", "doble_proposito"],
    appliesToProducerTypes: ["pequeno", "mediano_grande"],
    maxScore: 6,
    scoreBands: [
      { level: "Bajo", min: 0, max: 0 },
      { level: "Medio", min: 2, max: 2 },
      { level: "Alto", min: 4, max: 4 },
      { level: "Excelente", min: 6, max: 6 },
    ],
    options: [
      {
        id: "excelente",
        label: "La prevalencia es menor al 2%",
        points: 6,
        rationale: "La baja prevalencia corresponde al mejor escenario del criterio.",
      },
      {
        id: "alto",
        label: "La prevalencia está entre 2% y 10%",
        points: 4,
        rationale: "El nivel alto refleja control, pero aún hay riesgo sanitario presente.",
      },
      {
        id: "medio",
        label: "La prevalencia está entre 10.1% y 15%",
        points: 2,
        rationale: "La prevalencia intermedia exige mejorar manejo y prevención.",
      },
      {
        id: "bajo",
        label: "La prevalencia es mayor al 15%",
        points: 0,
        rationale: "La frecuencia alta compromete el bienestar de las crías.",
      },
    ],
    section: "Secciones 6.2.2.12 y 7.2.2.12; Tablas 8 y 15.",
    allowsNotApplicable: true,
  }),
  multiQuestionCriterion({
    id: "procedimientos_registros",
    criterion: "Existencia de procedimientos y registros documentales",
    freedom: "Libre de dolor, lesión y enfermedad",
    description:
      "Valora la existencia e implementación de documentos sanitarios y registros clave para la gestión del predio.",
    normativeQuestions: [
      "¿Existe plan sanitario firmado por MV o MVZ e implementado?",
      "¿Existe registro de tratamiento veterinario?",
      "¿Existe un plan de contingencia y emergencias?",
    ],
    questions: [
      {
        id: "docs_plan_sanitario",
        prompt: "Plan sanitario firmado por MV o MVZ e implementado",
        helpText:
          "Valore si el documento existe, está respaldado técnicamente y se evidencia su implementación.",
        responseType: "single",
        options: explicitOptions({
          maxPoints: 2,
          highLabel: "Existe, está firmado y se implementa de forma verificable",
          partialLabel: "Existe, pero está incompleto o su implementación es parcial",
          lowLabel: "No existe o no se evidencia implementación",
          highRationale:
            "El plan sanitario formal respalda la gestión sanitaria del predio.",
          partialRationale:
            "El documento existe, pero aún no cumple completamente su función operativa.",
          lowRationale:
            "La ausencia o inoperancia del plan reduce el soporte documental del criterio.",
        }),
      },
      {
        id: "docs_tratamientos",
        prompt: "Registro de tratamiento veterinario",
        helpText:
          "Considere si los tratamientos quedan documentados y pueden consultarse de manera trazable.",
        responseType: "single",
        options: explicitOptions({
          maxPoints: 1,
          highLabel: "Sí, existe registro trazable de tratamientos",
          partialLabel: "Existe algún registro, pero incompleto o irregular",
          lowLabel: "No existe registro suficiente de tratamientos",
          highRationale:
            "La trazabilidad documental mejora control y seguimiento sanitario.",
          partialRationale:
            "Hay base documental, aunque aún no es consistente.",
          lowRationale:
            "La ausencia de registro debilita el control sanitario.",
        }),
      },
      {
        id: "docs_contingencia",
        prompt: "Plan de contingencia y emergencias",
        helpText:
          "Valore si el predio cuenta con lineamientos documentados para responder ante eventos críticos.",
        responseType: "single",
        options: explicitOptions({
          maxPoints: 1,
          highLabel: "Sí, existe plan de contingencia y emergencias",
          partialLabel: "Existe de forma parcial o poco estructurada",
          lowLabel: "No existe plan de contingencia suficiente",
          highRationale:
            "El plan fortalece la capacidad de respuesta del sistema.",
          partialRationale:
            "Hay un avance documental, pero aún no es robusto.",
          lowRationale:
            "La falta de contingencia documentada aumenta vulnerabilidad operativa.",
        }),
      },
    ],
    method: "documental",
    appliesToSystems: ["lecheria", "carne", "doble_proposito"],
    appliesToProducerTypes: ["mediano_grande"],
    maxScore: 4,
    scoreBands: [
      { level: "Bajo", min: 0, max: 1 },
      { level: "Medio", min: 2, max: 2 },
      { level: "Alto", min: 3, max: 3 },
      { level: "Excelente", min: 4, max: 4 },
    ],
    section: "Sección 6.2.2.13.",
    implementationNotes: [
      "El criterio documental se cerró con tres ramas explícitas y mantiene la ponderación oficial de 4 puntos para productores medianos y grandes.",
    ],
  }),
  multiQuestionCriterion({
    id: "uso_medicamentos",
    criterion: "Uso de medicamentos veterinarios",
    freedom: "Libre de dolor, lesión y enfermedad",
    description:
      "Verifica buenas prácticas en uso, almacenamiento y prescripción de medicamentos veterinarios.",
    normativeQuestions: [
      "¿Se usan sustancias prohibidas o promotores de crecimiento?",
      "¿El almacenamiento, estado y conservación de medicamentos es adecuado?",
      "¿Existe prescripción por MV o MVZ?",
    ],
    questions: [
      {
        id: "meds_prohibidos",
        prompt: "Uso de sustancias prohibidas o promotores de crecimiento",
        helpText:
          "Valore si existe ausencia de prácticas prohibidas y coherencia con la regulación sanitaria.",
        responseType: "single",
        options: explicitOptions({
          maxPoints: 2,
          highLabel: "No se evidencia uso de sustancias prohibidas ni promotores indebidos",
          partialLabel: "Hay dudas o controles insuficientes sobre este punto",
          lowLabel: "Se evidencia uso indebido o claramente no conforme",
          highRationale:
            "La ausencia de sustancias prohibidas respalda el mejor escenario del criterio.",
          partialRationale:
            "Existen vacíos de control que deben cerrarse.",
          lowRationale:
            "El uso indebido compromete seriamente el criterio sanitario.",
        }),
      },
      {
        id: "meds_almacenamiento",
        prompt: "Almacenamiento, estado y conservación de medicamentos",
        helpText:
          "Considere orden, temperatura, vencimientos y condiciones visibles del lugar de almacenamiento.",
        responseType: "single",
        options: explicitOptions({
          maxPoints: 1,
          highLabel: "El almacenamiento y conservación son adecuados",
          partialLabel: "Las condiciones son parcialmente adecuadas o con vacíos menores",
          lowLabel: "El almacenamiento es deficiente o riesgoso",
          highRationale:
            "La conservación correcta protege eficacia y seguridad del medicamento.",
          partialRationale:
            "Existen condiciones aceptables, pero con brechas por corregir.",
          lowRationale:
            "Las malas condiciones deterioran control sanitario y bioseguridad.",
        }),
      },
      {
        id: "meds_prescripcion",
        prompt: "Prescripción por MV o MVZ",
        helpText:
          "Valore si el uso de medicamentos cuenta con soporte técnico veterinario cuando corresponde.",
        responseType: "single",
        options: explicitOptions({
          maxPoints: 1,
          highLabel: "Sí, el uso está respaldado por prescripción profesional",
          partialLabel: "Existe respaldo parcial o inconsistente",
          lowLabel: "No existe respaldo profesional suficiente",
          highRationale:
            "La prescripción profesional fortalece el uso racional del medicamento.",
          partialRationale:
            "Hay soporte parcial, pero aún no uniforme.",
          lowRationale:
            "La falta de prescripción reduce control y trazabilidad.",
        }),
      },
    ],
    method: "mixto",
    appliesToSystems: ["lecheria", "carne", "doble_proposito"],
    appliesToProducerTypes: ["mediano_grande"],
    maxScore: 4,
    scoreBands: [
      { level: "Bajo", min: 0, max: 1 },
      { level: "Medio", min: 2, max: 2 },
      { level: "Alto", min: 3, max: 3 },
      { level: "Excelente", min: 4, max: 4 },
    ],
    section: "Sección 6.2.2.14.",
    implementationNotes: [
      "El criterio se cerró con tres ramas explícitas sobre uso prohibido, almacenamiento y prescripción, manteniendo el máximo oficial de 4 puntos.",
    ],
  }),
  multiQuestionCriterion({
    id: "confort_fisico",
    criterion: "Confort físico",
    freedom: "Libre de molestias físicas y térmicas",
    description:
      "Evalúa la condición física del entorno: limpieza, drenaje, descanso, seguridad de instalaciones y recursos de autoacicalamiento.",
    normativeQuestions: [
      "¿Los espacios están limpios y sin encharcamiento?",
      "¿Hay áreas de descanso adecuadas?",
      "¿Las instalaciones son seguras y existen elementos de autoacicalamiento?",
    ],
    questions: [
      {
        id: "confort_encharcamiento",
        prompt: "Estado de encharcamiento de potreros o corrales",
        helpText:
          "Valore si el terreno permite permanencia y desplazamiento sin lodo excesivo o anegamiento persistente.",
        responseType: "single",
        options: explicitOptions({
          maxPoints: 3,
          highLabel: "No se observan encharcamientos relevantes",
          partialLabel: "Hay sectores con humedad o lodo, pero no dominan el sistema",
          lowLabel: "El encharcamiento es frecuente o severo",
          highRationale:
            "El terreno adecuado reduce riesgo de incomodidad, lesiones y suciedad.",
          partialRationale:
            "Existen focos de mejora, aunque el sistema no está completamente comprometido.",
          lowRationale:
            "El exceso de humedad afecta confort y sanidad del entorno.",
        }),
      },
      {
        id: "confort_limpieza",
        prompt: "Estado general de limpieza de potreros o corrales",
        helpText:
          "Considere acumulación de estiércol, basura, residuos o elementos que deterioren el ambiente.",
        responseType: "single",
        options: explicitOptions({
          maxPoints: 3,
          highLabel: "Los espacios se observan limpios y ordenados",
          partialLabel: "La limpieza es aceptable, pero con focos puntuales por corregir",
          lowLabel: "La limpieza es deficiente o claramente inadecuada",
          highRationale:
            "La limpieza adecuada mejora confort y reduce riesgos sanitarios.",
          partialRationale:
            "Hay condiciones razonables, aunque con brechas visibles.",
          lowRationale:
            "La suciedad sostenida compromete el bienestar y la bioseguridad.",
        }),
      },
      {
        id: "confort_descanso",
        prompt: "Áreas de descanso limpias y secas",
        helpText:
          "Valore si los animales cuentan con zonas donde puedan recostarse en condiciones adecuadas.",
        responseType: "single",
        options: explicitOptions({
          maxPoints: 2,
          highLabel: "Sí, las áreas de descanso son limpias, secas y suficientes",
          partialLabel: "Las áreas existen, pero requieren mejora en limpieza o disponibilidad",
          lowLabel: "No hay áreas de descanso adecuadas",
          highRationale:
            "El descanso adecuado es un componente central del confort físico.",
          partialRationale:
            "Hay una base funcional, pero todavía limitada.",
          lowRationale:
            "La ausencia de descanso adecuado afecta directamente el criterio.",
        }),
      },
      {
        id: "confort_instalaciones",
        prompt: "Estado general de instalaciones y cercas",
        helpText:
          "Considere seguridad, mantenimiento y presencia de puntos de riesgo o lesión.",
        responseType: "single",
        options: explicitOptions({
          maxPoints: 2,
          highLabel: "Las instalaciones y cercas están en buen estado y son seguras",
          partialLabel: "Hay detalles de mantenimiento pendientes, pero controlables",
          lowLabel: "Se observan riesgos claros por estado deficiente de instalaciones o cercas",
          highRationale:
            "La infraestructura segura reduce lesiones y facilita el manejo.",
          partialRationale:
            "Existen ajustes por hacer, aunque el sistema sigue siendo funcional.",
          lowRationale:
            "El deterioro representa un riesgo directo para animales y operarios.",
        }),
      },
      {
        id: "confort_autoacicalamiento",
        prompt: "Elementos que promueven autoacicalamiento",
        helpText:
          "Valore presencia de árboles, postes, cepillos u otros recursos que permitan rascarse y autoacicalarse.",
        responseType: "single",
        options: explicitOptions({
          maxPoints: 2,
          highLabel: "Existen elementos suficientes que favorecen autoacicalamiento",
          partialLabel: "Hay algunos elementos, pero no en todo el sistema",
          lowLabel: "No existen elementos que favorezcan autoacicalamiento",
          highRationale:
            "Estos recursos apoyan confort y comportamiento natural.",
          partialRationale:
            "La disponibilidad es parcial y aún puede ampliarse.",
          lowRationale:
            "La ausencia de estos recursos limita el criterio.",
        }),
      },
    ],
    method: "visual_sin_muestreo",
    appliesToSystems: ["lecheria", "carne", "doble_proposito"],
    appliesToProducerTypes: ["pequeno", "mediano_grande"],
    maxScore: 12,
    scoreBands: [
      { level: "Bajo", min: 0, max: 5 },
      { level: "Medio", min: 6, max: 8 },
      { level: "Alto", min: 9, max: 11 },
      { level: "Excelente", min: 12, max: 12 },
    ],
    section: "Secciones 6.2.3.1 y 7.2.3.1.",
    implementationNotes: [
      "La app traduce el criterio a cinco preguntas explícitas con el mismo máximo de 12 puntos y bandas oficiales del ICA.",
    ],
  }),
  singleQuestionCriterion({
    id: "confort_termico",
    criterion: "Confort térmico",
    freedom: "Libre de molestias físicas y térmicas",
    description:
      "Revisa si el predio ofrece protección adecuada frente a calor, lluvia, viento y otras inclemencias climáticas.",
    prompt: "Nivel de protección del predio frente a inclemencias climáticas",
    helpText:
      "Considere sombra, coberturas, silvopastoreo y protección específica para las categorías sensibles.",
    method: "visual_sin_muestreo",
    appliesToSystems: ["lecheria", "carne", "doble_proposito"],
    appliesToProducerTypes: ["pequeno", "mediano_grande"],
    maxScore: 10,
    scoreBands: [
      { level: "Bajo", min: 0, max: 4 },
      { level: "Medio", min: 5, max: 6 },
      { level: "Alto", min: 7, max: 9 },
      { level: "Excelente", min: 10, max: 10 },
    ],
    options: [
      {
        id: "excelente",
        label: "Existe protección amplia y consistente frente a las inclemencias climáticas",
        points: 10,
        rationale: "El entorno protege de manera suficiente y estable a los animales.",
      },
      {
        id: "alto",
        label: "La protección es buena, aunque con oportunidades puntuales de mejora",
        points: 8,
        rationale: "El criterio es alto, pero todavía puede fortalecerse la cobertura o el acceso.",
      },
      {
        id: "medio",
        label: "La protección es parcial y deja grupos o zonas expuestas",
        points: 5,
        rationale: "La cobertura parcial limita el confort térmico del sistema.",
      },
      {
        id: "bajo",
        label: "La protección es insuficiente o claramente deficiente",
        points: 0,
        rationale: "La deficiencia compromete el confort y el bienestar animal.",
      },
    ],
    section: "Secciones 6.2.3.2 y 7.2.3.2.",
  }),
  singleQuestionCriterion({
    id: "espacio_estabulados_pequeno",
    criterion: "Espacio disponible en animales estabulados",
    freedom: "Libre de molestias físicas y térmicas",
    description:
      "Valora si el espacio físico en corrales o establos es suficiente para los animales cuando el sistema usa estabulación.",
    prompt: "Nivel de suficiencia del espacio en animales estabulados",
    helpText:
      "Mida el espacio o la relación de puestos según el sistema. Si el predio no usa estabulación, marque el criterio como no aplicable.",
    method: "visual_con_muestreo",
    appliesToSystems: ["lecheria", "carne", "doble_proposito"],
    appliesToProducerTypes: ["pequeno"],
    maxScore: 12,
    scoreBands: [
      { level: "Bajo", min: 0, max: 5 },
      { level: "Medio", min: 6, max: 7 },
      { level: "Alto", min: 8, max: 11 },
      { level: "Excelente", min: 12, max: 12 },
    ],
    options: [
      {
        id: "excelente",
        label: "El espacio es claramente suficiente para la categoría y el sistema",
        points: 12,
        rationale: "La estabulación ofrece el espacio requerido por la metodología.",
      },
      {
        id: "alto",
        label: "El espacio es bueno, con ajustes menores pendientes",
        points: 10,
        rationale: "La capacidad es alta, aunque no completamente óptima.",
      },
      {
        id: "medio",
        label: "El espacio es limitado y genera restricciones parciales",
        points: 6,
        rationale: "La limitación parcial ubica el criterio en nivel medio.",
      },
      {
        id: "bajo",
        label: "El espacio es insuficiente para la cantidad o categoría de animales",
        points: 0,
        rationale: "La insuficiencia de espacio afecta el confort físico y el comportamiento.",
      },
    ],
    section: "Sección 7.2.3.3.",
    allowsNotApplicable: true,
  }),
  singleQuestionCriterion({
    id: "espacio_estabulados_mediano_grande",
    criterion: "Espacio disponible en animales estabulados",
    freedom: "Libre de molestias físicas y térmicas",
    description:
      "Valora si el espacio físico en corrales o establos es suficiente para los animales cuando el sistema usa estabulación.",
    prompt: "Nivel de suficiencia del espacio en animales estabulados",
    helpText:
      "Mida el espacio o la relación de puestos según el sistema. Si el predio no usa estabulación, marque el criterio como no aplicable.",
    method: "visual_con_muestreo",
    appliesToSystems: ["lecheria", "carne", "doble_proposito"],
    appliesToProducerTypes: ["mediano_grande"],
    maxScore: 8,
    scoreBands: [
      { level: "Bajo", min: 0, max: 0 },
      { level: "Medio", min: 3, max: 3 },
      { level: "Alto", min: 6, max: 6 },
      { level: "Excelente", min: 8, max: 8 },
    ],
    options: [
      {
        id: "excelente",
        label: "El espacio es claramente suficiente para la categoría y el sistema",
        points: 8,
        rationale: "La estabulación ofrece el espacio requerido por la metodología.",
      },
      {
        id: "alto",
        label: "El espacio es bueno, con ajustes menores pendientes",
        points: 6,
        rationale: "La capacidad es alta, aunque no completamente óptima.",
      },
      {
        id: "medio",
        label: "El espacio es limitado y genera restricciones parciales",
        points: 3,
        rationale: "La limitación parcial ubica el criterio en nivel medio.",
      },
      {
        id: "bajo",
        label: "El espacio es insuficiente para la cantidad o categoría de animales",
        points: 0,
        rationale: "La insuficiencia de espacio afecta el confort físico y el comportamiento.",
      },
    ],
    section: "Sección 6.2.3.3 y Tabla 3.",
    allowsNotApplicable: true,
  }),
  multiQuestionCriterion({
    id: "libertad_movimiento",
    criterion: "Libertad de movimiento y expresión comportamental",
    freedom:
      "Libre de impedimentos de manifestar comportamiento natural y libre de temor y angustia",
    description:
      "Valora si las crías reciben leche de forma compatible con su bienestar y si existen restricciones físicas como amarre o estaca.",
    normativeQuestions: [
      "¿Las crías reciben leche en forma y cantidad apropiadas?",
      "¿Existen animales amarrados con restricción del movimiento?",
    ],
    questions: [
      {
        id: "movimiento_leche",
        prompt: "Suministro de leche a las crías",
        helpText:
          "Valore forma de suministro, suficiencia y compatibilidad con bienestar de terneros o bucerros.",
        responseType: "single",
        options: explicitOptions({
          maxPoints: 5,
          highLabel: "El suministro de leche es adecuado en forma y cantidad",
          partialLabel: "El suministro existe, pero presenta limitaciones o variabilidad",
          lowLabel: "El suministro de leche es insuficiente o inadecuado",
          highRationale:
            "La oferta apropiada favorece desarrollo y bienestar de las crías.",
          partialRationale:
            "Hay base de manejo, pero aún no es consistente u óptima.",
          lowRationale:
            "La oferta inadecuada compromete bienestar y comportamiento natural.",
        }),
      },
      {
        id: "movimiento_amarrados",
        prompt: "Restricción por amarre o estaca",
        helpText:
          "Valore si existen animales amarrados y qué tan limitada está su movilidad.",
        responseType: "single",
        options: explicitOptions({
          maxPoints: 5,
          highLabel: "No se observan restricciones relevantes por amarre",
          partialLabel: "Existen restricciones parciales o temporales",
          lowLabel: "Se observan restricciones claras y persistentes del movimiento",
          highRationale:
            "La ausencia de restricción favorece movimiento y expresión conductual.",
          partialRationale:
            "La restricción existe, pero no domina todo el sistema.",
          lowRationale:
            "La restricción sostenida afecta directamente el criterio.",
        }),
      },
    ],
    method: "visual_sin_muestreo",
    appliesToSystems: ["lecheria", "carne", "doble_proposito"],
    appliesToProducerTypes: ["pequeno", "mediano_grande"],
    maxScore: 10,
    scoreBands: [
      { level: "Bajo", min: 0, max: 3 },
      { level: "Medio", min: 4, max: 7 },
      { level: "Alto", min: 8, max: 9 },
      { level: "Excelente", min: 10, max: 10 },
    ],
    section: "Secciones 6.2.4.1 y 7.2.4.1.",
    implementationNotes: [
      "El criterio se cerró con dos ramas explícitas: suministro de leche a crías y restricción por amarre, manteniendo la escala oficial de 10 puntos.",
    ],
  }),
  multiQuestionCriterion({
    id: "interacciones_comportamentales",
    criterion: "Interacciones comportamentales",
    freedom:
      "Libre de impedimentos de manifestar comportamiento natural y libre de temor y angustia",
    description:
      "Examina la relación humano-animal, la respuesta conductual de los animales y la presencia de estereotipias.",
    normativeQuestions: [
      "¿Cómo es la actitud del trabajador hacia los animales?",
      "¿Cómo reaccionan los animales frente al trabajador?",
      "¿La interacción trabajador-animal es adecuada?",
      "¿Hay estereotipias?",
    ],
    questions: [
      {
        id: "interaccion_actitud",
        prompt: "Actitud del trabajador hacia los animales",
        helpText:
          "Observe tono, manejo, uso de fuerza y nivel general de respeto durante la interacción.",
        responseType: "single",
        options: explicitOptions({
          maxPoints: 3,
          highLabel: "La actitud es calmada, respetuosa y consistente",
          partialLabel: "La actitud es aceptable, pero con episodios de presión innecesaria",
          lowLabel: "La actitud es brusca, agresiva o claramente inadecuada",
          highRationale:
            "Una actitud adecuada favorece bienestar y manejo seguro.",
          partialRationale:
            "El trato es variable y requiere estandarización.",
          lowRationale:
            "El trato agresivo compromete el criterio de temor y angustia.",
        }),
      },
      {
        id: "interaccion_reaccion",
        prompt: "Reacción de los animales frente al trabajador",
        helpText:
          "Valore signos de miedo, huida excesiva, calma o habituación durante el acercamiento.",
        responseType: "single",
        options: explicitOptions({
          maxPoints: 3,
          highLabel: "Los animales muestran reacción tranquila o controlable",
          partialLabel: "La reacción es intermedia o variable entre grupos",
          lowLabel: "Los animales muestran miedo marcado o agitación excesiva",
          highRationale:
            "Una reacción tranquila sugiere mejor relación humano-animal.",
          partialRationale:
            "La respuesta es aceptable, pero no homogénea.",
          lowRationale:
            "El miedo excesivo evidencia compromiso del criterio.",
        }),
      },
      {
        id: "interaccion_relacion",
        prompt: "Interacción trabajador-animales",
        helpText:
          "Integre el patrón general de manejo observado durante el desplazamiento o la revisión de animales.",
        responseType: "single",
        options: explicitOptions({
          maxPoints: 3,
          highLabel: "La interacción general es adecuada y de bajo estrés",
          partialLabel: "La interacción es funcional, pero con tensiones puntuales",
          lowLabel: "La interacción es inadecuada y genera alto estrés",
          highRationale:
            "Una interacción adecuada apoya el bienestar y la operatividad.",
          partialRationale:
            "Existe una base de manejo, aunque con áreas claras de mejora.",
          lowRationale:
            "La interacción negativa incrementa temor y riesgo de manejo.",
        }),
      },
      {
        id: "interaccion_estereotipias",
        prompt: "Presencia de estereotipias",
        helpText:
          "Valore si se observan conductas repetitivas anormales o signos de frustración comportamental.",
        responseType: "single",
        options: explicitOptions({
          maxPoints: 3,
          highLabel: "No se observan estereotipias relevantes",
          partialLabel: "Se observan algunos casos o señales aisladas",
          lowLabel: "Se observan estereotipias frecuentes o claras",
          highRationale:
            "La ausencia de estereotipias respalda mejor bienestar comportamental.",
          partialRationale:
            "La presencia es limitada, pero requiere seguimiento.",
          lowRationale:
            "Las estereotipias indican compromiso del comportamiento natural.",
        }),
      },
    ],
    method: "visual_con_muestreo",
    appliesToSystems: ["lecheria", "carne", "doble_proposito"],
    appliesToProducerTypes: ["pequeno", "mediano_grande"],
    maxScore: 12,
    scoreBands: [
      { level: "Bajo", min: 0, max: 6 },
      { level: "Medio", min: 7, max: 9 },
      { level: "Alto", min: 10, max: 11 },
      { level: "Excelente", min: 12, max: 12 },
    ],
    section: "Secciones 6.2.4.2 y 7.2.4.2.",
    implementationNotes: [
      "El criterio se cerró con cuatro ramas explícitas sobre trato humano, reacción animal, interacción general y estereotipias, conservando la escala oficial de 12 puntos.",
    ],
  }),
  singleQuestionCriterion({
    id: "conocimiento_bienestar",
    criterion: "Conocimiento y capacitación en bienestar animal",
    freedom:
      "Libre de impedimentos de manifestar comportamiento natural y libre de temor y angustia",
    description:
      "Evalúa si el personal cuenta con conocimientos, experiencia y soportes de capacitación en bienestar animal.",
    prompt: "Nivel de conocimiento y capacitación del personal en bienestar animal",
    helpText:
      "Considere cantidad de personas involucradas, conocimientos prácticos y soportes documentales de capacitación.",
    method: "mixto",
    appliesToSystems: ["lecheria", "carne", "doble_proposito"],
    appliesToProducerTypes: ["pequeno", "mediano_grande"],
    maxScore: 8,
    scoreBands: [
      { level: "Bajo", min: 0, max: 4 },
      { level: "Medio", min: 5, max: 6 },
      { level: "Alto", min: 7, max: 7 },
      { level: "Excelente", min: 8, max: 8 },
    ],
    options: [
      {
        id: "excelente",
        label: "El personal muestra dominio claro y cuenta con evidencia de capacitación suficiente",
        points: 8,
        rationale: "La competencia del personal respalda un desempeño excelente del criterio.",
      },
      {
        id: "alto",
        label: "El personal tiene buen conocimiento, aunque con espacio para fortalecimiento",
        points: 7,
        rationale: "El manejo es alto, pero aún puede consolidarse.",
      },
      {
        id: "medio",
        label: "El conocimiento existe, pero es parcial o poco homogéneo",
        points: 5,
        rationale: "El criterio es medio cuando la capacitación aún no es consistente en el equipo.",
      },
      {
        id: "bajo",
        label: "El conocimiento o la capacitación son insuficientes",
        points: 0,
        rationale: "La falta de capacitación compromete la calidad del manejo animal.",
      },
    ],
    section: "Secciones 6.2.4.3 y 7.2.4.3.",
  }),
];

export { waterSupplyCriterion };

export const allCriteria = allCriteriaDefinitions;

export function getApplicableCriteria(
  producerType: ProducerType,
  productionSystem: ProductionSystem,
) {
  return allCriteriaDefinitions.filter(
    (criterion) =>
      criterion.appliesToProducerTypes.includes(producerType) &&
      criterion.appliesToSystems.includes(productionSystem),
  );
}
