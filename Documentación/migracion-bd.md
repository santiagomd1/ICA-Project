# Migración de base de datos — Plataforma ICA

Este documento contiene todo lo necesario para migrar las evaluaciones guardadas
desde la base de datos **SQLite** local hacia **PostgreSQL** o **MySQL/MariaDB**.

---

## Estructura actual en SQLite

La tabla que usa el sistema es una sola, con el snapshot completo de cada evaluación
serializado como JSON:

```sql
CREATE TABLE evaluaciones (
  id         TEXT        PRIMARY KEY,
  nombre     TEXT        NOT NULL,
  finca      TEXT,
  creado_en  TEXT        NOT NULL,
  snapshot   TEXT        NOT NULL   -- JSON con el snapshot completo
);
```

El campo `snapshot` contiene un objeto `SavedEvaluationSnapshot` con la siguiente
forma (resumida):

```json
{
  "id": "uuid",
  "name": "Finca El Roble – visita 1",
  "createdAt": "2026-05-20T15:30:00.000Z",
  "context": {
    "respondentType": "tecnico",
    "producerType": "pequeno",
    "productionSystem": "lecheria",
    "species": "bovino"
  },
  "farmDetails": {
    "farmName": "Finca El Roble",
    "respondentName": "Carlos Pérez",
    "evaluatorName": "María González",
    "evaluationDateTime": "2026-05-20T08:00",
    "areaHectares": 45.5,
    "totalAnimals": 120,
    "ageGroups": { "cria": 30, "levante": 50, "engorde": 40 },
    "location": {
      "department": "Antioquia",
      "municipality": "Rionegro",
      "vereda": "La Mosquita",
      "latitude": "6.155123",
      "longitude": "-75.388010"
    }
  },
  "answersByCriterion": { "criterio_1": [...], ... },
  "notApplicableCriterionIds": ["criterio_5"],
  "attachmentsByCriterion": { "criterio_1": [...] },
  "selectedCriterionId": "criterio_3"
}
```

---

## Opción A — Migración directa (misma estructura, cambio de motor)

Mantiene el campo `snapshot` como JSON/TEXT. Es la opción más sencilla y no requiere
cambios en el código del backend más allá de cambiar la conexión a la base de datos.

### Esquema para PostgreSQL

```sql
CREATE TABLE evaluaciones (
  id         TEXT                     PRIMARY KEY,
  nombre     TEXT                     NOT NULL,
  finca      TEXT,
  creado_en  TIMESTAMPTZ              NOT NULL,
  snapshot   JSONB                    NOT NULL
);

-- Índices recomendados
CREATE INDEX idx_evaluaciones_creado_en ON evaluaciones (creado_en DESC);
CREATE INDEX idx_evaluaciones_finca     ON evaluaciones (finca);

-- Índice GIN para búsquedas dentro del JSON (opcional, PostgreSQL >=9.4)
CREATE INDEX idx_evaluaciones_snapshot  ON evaluaciones USING GIN (snapshot);
```

> En PostgreSQL se usa `JSONB` en lugar de `TEXT` para poder hacer consultas
> dentro del JSON (filtrar por departamento, especie, etc.).

### Esquema para MySQL / MariaDB

```sql
CREATE TABLE evaluaciones (
  id         VARCHAR(36)  NOT NULL,
  nombre     VARCHAR(255) NOT NULL,
  finca      VARCHAR(255),
  creado_en  DATETIME     NOT NULL,
  snapshot   JSON         NOT NULL,
  PRIMARY KEY (id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE INDEX idx_evaluaciones_creado_en ON evaluaciones (creado_en);
CREATE INDEX idx_evaluaciones_finca     ON evaluaciones (finca);
```

---

## Opción B — Migración normalizada (tablas relacionales)

Si se requiere mayor capacidad de consulta o reporting, se puede descomponer el
snapshot en tablas relacionadas:

```sql
-- ── PostgreSQL (adaptar tipos para MySQL si es necesario) ─────────────────────

CREATE TABLE evaluaciones (
  id                    TEXT        PRIMARY KEY,
  nombre                TEXT        NOT NULL,
  creado_en             TIMESTAMPTZ NOT NULL,
  -- Contexto
  tipo_respondiente     TEXT,
  tipo_productor        TEXT,
  sistema_productivo    TEXT,
  especie               TEXT,
  -- Datos de la finca
  nombre_finca          TEXT,
  nombre_respondente    TEXT,
  nombre_evaluador      TEXT,
  fecha_evaluacion      TIMESTAMPTZ,
  area_hectareas        NUMERIC(10, 2),
  total_animales        INTEGER,
  cria                  INTEGER     DEFAULT 0,
  levante               INTEGER     DEFAULT 0,
  engorde               INTEGER     DEFAULT 0,
  -- Ubicación
  departamento          TEXT,
  municipio             TEXT,
  vereda                TEXT,
  latitud               TEXT,
  longitud              TEXT
);

CREATE TABLE respuestas (
  id              SERIAL      PRIMARY KEY,
  evaluacion_id   TEXT        NOT NULL REFERENCES evaluaciones(id) ON DELETE CASCADE,
  criterio_id     TEXT        NOT NULL,
  pregunta_id     TEXT        NOT NULL,
  opcion_id       TEXT        NOT NULL,
  UNIQUE (evaluacion_id, criterio_id, pregunta_id)
);

CREATE TABLE criterios_no_aplicables (
  evaluacion_id   TEXT  NOT NULL REFERENCES evaluaciones(id) ON DELETE CASCADE,
  criterio_id     TEXT  NOT NULL,
  PRIMARY KEY (evaluacion_id, criterio_id)
);

CREATE TABLE adjuntos (
  id              TEXT        PRIMARY KEY,
  evaluacion_id   TEXT        NOT NULL REFERENCES evaluaciones(id) ON DELETE CASCADE,
  criterio_id     TEXT        NOT NULL,
  nombre_archivo  TEXT        NOT NULL,
  tipo_mime       TEXT,
  tamano_bytes    INTEGER,
  data_url        TEXT,
  subido_en       TIMESTAMPTZ
);
```

---

## Script de migración en Node.js

Guarda este archivo como `migrar.mjs` en la raíz del proyecto y ejecútalo con
`node migrar.mjs` después de instalar el driver del destino.

### Para migrar a PostgreSQL

**Instalar driver:**
```bash
npm install pg
```

**Archivo `migrar.mjs`:**

```js
import Database  from "better-sqlite3";
import pg        from "pg";
import path      from "path";
import { fileURLToPath } from "url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));

// ── Origen: SQLite ────────────────────────────────────────────────────────────
const sqlite = new Database(path.join(__dirname, "server", "evaluaciones.db"));

// ── Destino: PostgreSQL ───────────────────────────────────────────────────────
const pool = new pg.Pool({
  host:     "localhost",
  port:     5432,
  database: "ica_db",
  user:     "postgres",
  password: "tu_password",
});

async function migrar() {
  const client = await pool.connect();

  try {
    await client.query("BEGIN");

    // Crear la tabla si no existe
    await client.query(`
      CREATE TABLE IF NOT EXISTS evaluaciones (
        id         TEXT        PRIMARY KEY,
        nombre     TEXT        NOT NULL,
        finca      TEXT,
        creado_en  TIMESTAMPTZ NOT NULL,
        snapshot   JSONB       NOT NULL
      );
    `);

    const rows = sqlite.prepare("SELECT * FROM evaluaciones").all();
    console.log(`Registros encontrados en SQLite: ${rows.length}`);

    let insertados = 0;
    let omitidos   = 0;

    for (const row of rows) {
      const result = await client.query(
        `INSERT INTO evaluaciones (id, nombre, finca, creado_en, snapshot)
         VALUES ($1, $2, $3, $4, $5)
         ON CONFLICT (id) DO NOTHING`,
        [
          row.id,
          row.nombre,
          row.finca,
          row.creado_en,
          row.snapshot,   // PostgreSQL acepta el JSON como string con JSONB
        ],
      );

      if (result.rowCount > 0) {
        insertados++;
      } else {
        omitidos++;
        console.log(`  Omitido (ya existe): ${row.id} — ${row.nombre}`);
      }
    }

    await client.query("COMMIT");
    console.log(`\nMigración completada:`);
    console.log(`  Insertados: ${insertados}`);
    console.log(`  Omitidos:   ${omitidos}`);

  } catch (error) {
    await client.query("ROLLBACK");
    console.error("Error durante la migración, se hizo rollback:", error);
    process.exit(1);
  } finally {
    client.release();
    await pool.end();
    sqlite.close();
  }
}

migrar();
```

---

### Para migrar a MySQL / MariaDB

**Instalar driver:**
```bash
npm install mysql2
```

**Archivo `migrar.mjs`:**

```js
import Database  from "better-sqlite3";
import mysql     from "mysql2/promise";
import path      from "path";
import { fileURLToPath } from "url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));

// ── Origen: SQLite ────────────────────────────────────────────────────────────
const sqlite = new Database(path.join(__dirname, "server", "evaluaciones.db"));

// ── Destino: MySQL ────────────────────────────────────────────────────────────
const pool = await mysql.createPool({
  host:     "localhost",
  port:     3306,
  database: "ica_db",
  user:     "root",
  password: "tu_password",
});

async function migrar() {
  const conn = await pool.getConnection();

  try {
    await conn.beginTransaction();

    await conn.query(`
      CREATE TABLE IF NOT EXISTS evaluaciones (
        id         VARCHAR(36)  NOT NULL,
        nombre     VARCHAR(255) NOT NULL,
        finca      VARCHAR(255),
        creado_en  DATETIME     NOT NULL,
        snapshot   JSON         NOT NULL,
        PRIMARY KEY (id)
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
    `);

    const rows = sqlite.prepare("SELECT * FROM evaluaciones").all();
    console.log(`Registros encontrados en SQLite: ${rows.length}`);

    let insertados = 0;
    let omitidos   = 0;

    for (const row of rows) {
      const [result] = await conn.query(
        `INSERT IGNORE INTO evaluaciones (id, nombre, finca, creado_en, snapshot)
         VALUES (?, ?, ?, ?, ?)`,
        [
          row.id,
          row.nombre,
          row.finca,
          new Date(row.creado_en),
          row.snapshot,
        ],
      );

      if (result.affectedRows > 0) {
        insertados++;
      } else {
        omitidos++;
        console.log(`  Omitido (ya existe): ${row.id} — ${row.nombre}`);
      }
    }

    await conn.commit();
    console.log(`\nMigración completada:`);
    console.log(`  Insertados: ${insertados}`);
    console.log(`  Omitidos:   ${omitidos}`);

  } catch (error) {
    await conn.rollback();
    console.error("Error durante la migración, se hizo rollback:", error);
    process.exit(1);
  } finally {
    conn.release();
    await pool.end();
    sqlite.close();
  }
}

migrar();
```

---

## Consultas útiles después de migrar

Estas consultas funcionan en PostgreSQL. Para MySQL reemplaza `->>`  por `->>` 
(MySQL 5.7+) y `JSONB` por `JSON`.

```sql
-- Todas las evaluaciones ordenadas por fecha
SELECT id, nombre, finca, creado_en
FROM evaluaciones
ORDER BY creado_en DESC;

-- Evaluaciones por departamento (usando el JSON)
SELECT id, nombre, finca,
       snapshot->>'farmDetails'->>'location'->>'department' AS departamento
FROM evaluaciones
WHERE snapshot->'farmDetails'->'location'->>'department' = 'Antioquia';

-- Evaluaciones con más de 100 animales
SELECT id, nombre, finca,
       (snapshot->'farmDetails'->>'totalAnimals')::int AS total_animales
FROM evaluaciones
WHERE (snapshot->'farmDetails'->>'totalAnimals')::int > 100;

-- Contar evaluaciones por sistema productivo
SELECT snapshot->'context'->>'productionSystem' AS sistema,
       COUNT(*) AS cantidad
FROM evaluaciones
GROUP BY sistema;
```

---

## Pasos resumen

```
1. Crear la base de datos destino (ica_db) y el usuario correspondiente.
2. Copiar el script migrar.mjs a la raíz del proyecto.
3. Ajustar host, puerto, usuario y contraseña en el script.
4. npm install pg        (para PostgreSQL)
   npm install mysql2    (para MySQL)
5. node migrar.mjs
6. Verificar con: SELECT COUNT(*) FROM evaluaciones;
7. Actualizar server/index.js para usar el nuevo driver en lugar de better-sqlite3.
```
