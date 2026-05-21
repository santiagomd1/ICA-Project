# Plataforma ICA

Aplicación web para evaluar criterios de bienestar animal bajo la metodología del ICA, consolidar resultados y generar retroalimentación técnica asistida por IA desde backend.

## Qué incluye

- modelo estructurado de la metodología del ICA;
- catálogo completo de criterios aplicables;
- cálculo determinístico del puntaje y del nivel por criterio y por predio;
- flujo separado en tres etapas: inicio, encuesta y resultados;
- registro de la información de la finca: nombre, departamento, municipio, vereda,
  coordenadas (con acceso directo a Google Maps), área en hectáreas, cantidad
  total de animales, grupos etarios (cría, levante, engorde), evaluador técnico,
  fecha y hora de evaluación, y nombre de quién responde;
- carga de imágenes o documentos como evidencia para cada uno de los criterios;
- resumen consolidado final con tabla de puntajes por criterio y total del predio;
- backend local para generar retroalimentación con OpenAI a partir del consolidado;
- exportación del informe por finca en formato JSON, TXT y HTML imprimible.

## Archivos clave

- `src/data/methodology.ts`: estructura general de la norma y criterio piloto.
- `src/lib/schema.ts`: esquema tipado para encuesta, respuestas, puntajes y retroalimentación.
- `src/lib/scoring.ts`: cálculo de puntaje y nivel.
- `src/lib/feedback.ts`: salida interpretativa determinística base.
- `src/lib/aiFeedback.ts`: cliente frontend para solicitar retroalimentación al backend.
- `server/index.js`: endpoint local para integrar OpenAI.
- `src/App.tsx`: interfaz principal del producto.

## Ejecutar

```bash
npm install
cp .env.example .env
npm run dev
```

En Windows también puedes crear manualmente el archivo `.env` tomando como referencia `.env.example`.

Variables esperadas:

```bash
OPENAI_API_KEY=tu_api_key
OPENAI_MODEL=gpt-4.1-mini
PORT=8787
```

Si `OPENAI_API_KEY` no está configurada, la app mostrará un error explícito al intentar generar la retroalimentación.

## Validación actual

```bash
npm run build
```

La IA no decide el puntaje. Solo recibe como entrada los resultados oficiales para redactar la retroalimentación final.
