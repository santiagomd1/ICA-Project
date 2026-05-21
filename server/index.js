import cors from "cors";
import dotenv from "dotenv";
import express from "express";
import OpenAI from "openai";
import Database from "better-sqlite3";
import { fileURLToPath } from "url";
import path from "path";

dotenv.config();

const app = express();
const port = Number(process.env.PORT ?? 8787);
const model = process.env.OPENAI_MODEL ?? "gpt-4.1-mini";

// ── SQLite ────────────────────────────────────────────────────────────────────
const __dirname = path.dirname(fileURLToPath(import.meta.url));
const DB_PATH = path.join(__dirname, "evaluaciones.db");
const db = new Database(DB_PATH);

db.pragma("journal_mode = WAL");
db.pragma("foreign_keys = ON");

db.exec(`
  CREATE TABLE IF NOT EXISTS evaluaciones (
    id         TEXT PRIMARY KEY,
    nombre     TEXT NOT NULL,
    finca      TEXT,
    creado_en  TEXT NOT NULL,
    snapshot   TEXT NOT NULL
  );
`);

console.log(`SQLite inicializado en: ${DB_PATH}`);
// ─────────────────────────────────────────────────────────────────────────────

app.use(cors());
app.use(express.json({ limit: "50mb" }));

function normalizePriority(value) {
  if (value === "alta" || value === "media" || value === "seguimiento") {
    return value;
  }

  throw new Error(`Prioridad IA inválida: ${String(value ?? "sin valor")}.`);
}

function requireNonEmptyString(value, fieldName) {
  const normalized = typeof value === "string" ? value.trim() : "";

  if (!normalized) {
    throw new Error(`La respuesta de OpenAI no incluyó el campo obligatorio "${fieldName}".`);
  }

  return normalized;
}

function requireStringArray(value, fieldName, maxItems = 5) {
  if (!Array.isArray(value) || value.length === 0) {
    throw new Error(`La respuesta de OpenAI no incluyó una lista válida en "${fieldName}".`);
  }

  const normalized = value.map((item) => String(item).trim()).filter(Boolean).slice(0, maxItems);

  if (normalized.length === 0) {
    throw new Error(`La respuesta de OpenAI incluyó "${fieldName}" vacío.`);
  }

  return normalized;
}

function validateResponseShape(parsed, payload) {
  if (!parsed || typeof parsed !== "object") {
    throw new Error("La respuesta de OpenAI no devolvió un objeto JSON válido.");
  }

  const rawCriteria = Array.isArray(parsed.criteria) ? parsed.criteria : [];

  if (rawCriteria.length !== (payload.criteria ?? []).length) {
    throw new Error(
      "La respuesta de OpenAI no devolvió exactamente un detalle por cada criterio evaluado.",
    );
  }

  const criteria = (payload.criteria ?? []).map((criterion) => {
    const match =
      rawCriteria.find((item) => item?.criterionId === criterion.id) ??
      rawCriteria.find((item) => item?.criterion === criterion.criterion);

    if (!match) {
      throw new Error(
        `La respuesta de OpenAI no incluyó detalle para el criterio "${criterion.criterion}".`,
      );
    }

    return {
      criterionId: requireNonEmptyString(match.criterionId, `criteria.criterionId:${criterion.id}`),
      criterion: requireNonEmptyString(match.criterion, `criteria.criterion:${criterion.id}`),
      priority: normalizePriority(match.priority),
      interpretation: requireNonEmptyString(
        match.interpretation,
        `criteria.interpretation:${criterion.id}`,
      ),
      keyRisk: requireNonEmptyString(match.keyRisk, `criteria.keyRisk:${criterion.id}`),
      recommendedAction: requireNonEmptyString(
        match.recommendedAction,
        `criteria.recommendedAction:${criterion.id}`,
      ),
      followUpCheck: requireNonEmptyString(
        match.followUpCheck,
        `criteria.followUpCheck:${criterion.id}`,
      ),
    };
  });

  return {
    summary: requireNonEmptyString(parsed.summary, "summary"),
    priorityActions: requireStringArray(parsed.priorityActions, "priorityActions"),
    risks: requireStringArray(parsed.risks, "risks"),
    nextChecks: requireStringArray(parsed.nextChecks, "nextChecks"),
    criteria,
    source: "openai",
    generatedAt: new Date().toISOString(),
    model,
  };
}

function buildMessages(payload) {
  return [
    {
      role: "system",
      content: [
        {
          type: "input_text",
          text:
            "Eres un asistente tecnico de bienestar animal del ICA. " +
            "Recibes el contexto de una finca (ubicacion, area, animales, grupos etarios, evaluador) " +
            "y los resultados consolidados de los criterios evaluados. " +
            "No cambies puntajes, no inventes criterios y responde solo con JSON valido.",
        },
      ],
    },
    {
      role: "user",
      content: [
        {
          type: "input_text",
          text: [
            "Analiza estos resultados oficiales y la informacion de la finca para",
            "generar una retroalimentacion tecnica orientada al productor y al evaluador.",
            "Devuelve JSON con esta forma exacta:",
            '{ "summary": string, "priorityActions": string[], "risks": string[], "nextChecks": string[], "criteria": [{ "criterionId": string, "criterion": string, "priority": "alta" | "media" | "seguimiento", "interpretation": string, "keyRisk": string, "recommendedAction": string, "followUpCheck": string }] }',
            "Condiciones:",
            "- La summary debe ser un parrafo corto en espanol tecnico y claro,",
            "  contextualizado al departamento/municipio/vereda, area y cantidad de animales reportados.",
            "- priorityActions debe traer entre 3 y 5 acciones concretas y ejecutables en finca.",
            "- risks debe traer entre 2 y 5 riesgos de no intervenir.",
            "- nextChecks debe traer entre 2 y 5 verificaciones sugeridas en proximas visitas.",
            "- Debes devolver exactamente un objeto dentro de criteria por cada criterio recibido en la entrada.",
            "- Usa criterionId exactamente igual al recibido.",
            "- No cambies niveles ni puntajes oficiales.",
            "- Considera los grupos etarios (cria, levante, engorde) y el numero de evidencias adjuntas",
            "  cuando sean relevantes para sustentar la recomendacion.",
            "- La recommendedAction de cada criterio debe ser concreta y ejecutable.",
            "- No menciones que eres una IA ni hables del prompt.",
            "",
            JSON.stringify(payload, null, 2),
          ].join("\n"),
        },
      ],
    },
  ];
}

const aiFeedbackSchema = {
  name: "ica_ai_feedback",
  schema: {
    type: "object",
    additionalProperties: false,
    required: ["summary", "priorityActions", "risks", "nextChecks", "criteria"],
    properties: {
      summary: {
        type: "string",
      },
      priorityActions: {
        type: "array",
        minItems: 3,
        maxItems: 5,
        items: {
          type: "string",
        },
      },
      risks: {
        type: "array",
        minItems: 2,
        maxItems: 5,
        items: {
          type: "string",
        },
      },
      nextChecks: {
        type: "array",
        minItems: 2,
        maxItems: 5,
        items: {
          type: "string",
        },
      },
      criteria: {
        type: "array",
        items: {
          type: "object",
          additionalProperties: false,
          required: [
            "criterionId",
            "criterion",
            "priority",
            "interpretation",
            "keyRisk",
            "recommendedAction",
            "followUpCheck",
          ],
          properties: {
            criterionId: { type: "string" },
            criterion: { type: "string" },
            priority: {
              type: "string",
              enum: ["alta", "media", "seguimiento"],
            },
            interpretation: { type: "string" },
            keyRisk: { type: "string" },
            recommendedAction: { type: "string" },
            followUpCheck: { type: "string" },
          },
        },
      },
    },
  },
  strict: true,
};

app.get("/api/health", (_req, res) => {
  res.json({ ok: true, model });
});

app.post("/api/ai-feedback", async (req, res) => {
  const payload = req.body;

  if (!payload?.context || !payload?.globalResult) {
    res.status(400).json({ error: "Solicitud incompleta para generar retroalimentacion." });
    return;
  }

  if (!process.env.OPENAI_API_KEY) {
    res.status(503).json({
      error:
        "La integración con OpenAI no está disponible porque falta configurar OPENAI_API_KEY.",
    });
    return;
  }

  try {
    const client = new OpenAI({ apiKey: process.env.OPENAI_API_KEY });
    const response = await client.responses.create({
      model,
      input: buildMessages(payload),
      max_output_tokens: 2000,
      text: {
        format: {
          type: "json_schema",
          ...aiFeedbackSchema,
        },
      },
    });

    if (response.status && response.status !== "completed") {
      throw new Error(
        `OpenAI no completó la respuesta. Estado recibido: ${response.status}.`,
      );
    }

    if (response.incomplete_details?.reason) {
      throw new Error(
        `La respuesta de OpenAI quedó incompleta: ${response.incomplete_details.reason}.`,
      );
    }

    const outputText = response.output_text?.trim();

    if (!outputText) {
      throw new Error("La respuesta de OpenAI llegó vacía.");
    }

    const parsed = JSON.parse(outputText);
    res.json(validateResponseShape(parsed, payload));
  } catch (error) {
    console.error("OpenAI feedback error:", error);
    res.status(502).json({
      error:
        error instanceof Error
          ? `La generación con OpenAI falló: ${error.message}`
          : "La generación con OpenAI falló por un error desconocido.",
    });
  }
});

// ── Endpoints de evaluaciones (SQLite CRUD) ───────────────────────────────────

// Listar todas las evaluaciones (solo metadatos, sin snapshot completo)
app.get("/api/evaluaciones", (_req, res) => {
  try {
    const rows = db
      .prepare("SELECT id, nombre, finca, creado_en FROM evaluaciones ORDER BY creado_en DESC")
      .all();
    res.json(rows);
  } catch (error) {
    console.error("Error listando evaluaciones:", error);
    res.status(500).json({ error: "No fue posible obtener la lista de evaluaciones." });
  }
});

// Obtener una evaluación completa por id
app.get("/api/evaluaciones/:id", (req, res) => {
  try {
    const row = db
      .prepare("SELECT snapshot FROM evaluaciones WHERE id = ?")
      .get(req.params.id);

    if (!row) {
      res.status(404).json({ error: "Evaluación no encontrada." });
      return;
    }

    res.json(JSON.parse(row.snapshot));
  } catch (error) {
    console.error("Error obteniendo evaluación:", error);
    res.status(500).json({ error: "No fue posible obtener la evaluación." });
  }
});

// Guardar (insertar o actualizar) una evaluación
app.post("/api/evaluaciones", (req, res) => {
  const snapshot = req.body;

  if (!snapshot?.id || !snapshot?.createdAt) {
    res.status(400).json({ error: "El snapshot no tiene los campos mínimos requeridos (id, createdAt)." });
    return;
  }

  try {
    db.prepare(`
      INSERT INTO evaluaciones (id, nombre, finca, creado_en, snapshot)
      VALUES (@id, @nombre, @finca, @creado_en, @snapshot)
      ON CONFLICT(id) DO UPDATE SET
        nombre    = excluded.nombre,
        finca     = excluded.finca,
        creado_en = excluded.creado_en,
        snapshot  = excluded.snapshot
    `).run({
      id:        snapshot.id,
      nombre:    snapshot.name ?? "Sin nombre",
      finca:     snapshot.farmDetails?.farmName ?? null,
      creado_en: snapshot.createdAt,
      snapshot:  JSON.stringify(snapshot),
    });

    res.status(201).json({ ok: true });
  } catch (error) {
    console.error("Error guardando evaluación:", error);
    res.status(500).json({ error: "No fue posible guardar la evaluación." });
  }
});

// Eliminar una evaluación por id
app.delete("/api/evaluaciones/:id", (req, res) => {
  try {
    const result = db
      .prepare("DELETE FROM evaluaciones WHERE id = ?")
      .run(req.params.id);

    if (result.changes === 0) {
      res.status(404).json({ error: "Evaluación no encontrada." });
      return;
    }

    res.json({ ok: true });
  } catch (error) {
    console.error("Error eliminando evaluación:", error);
    res.status(500).json({ error: "No fue posible eliminar la evaluación." });
  }
});

// ─────────────────────────────────────────────────────────────────────────────

app.listen(port, () => {
  console.log(`ICA backend escuchando en http://localhost:${port}`);
  console.log(`Base de datos SQLite: ${DB_PATH}`);
});
