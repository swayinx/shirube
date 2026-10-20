# F2-T2 — plan de ejecución

**Clase:** L · **Estado:** completada · **Fecha:** 2026-10-19.

## Objetivo y alcance

Definir el contrato versionado `schema: 1` de léxico y gramática y un único
validador de tablas, sin migrar el catálogo existente ni producir contenido del
lote piloto. El validador debe dar errores con archivo/campo y comprobar forma,
IDs duplicados, referencias/prerrequisitos, ciclos, kana previamente enseñado,
fuente/licencia explícitas y estado de revisión. Un self-check corto aceptará
fixtures válidas y rechazará fixtures negativas.

Limpiar `build:ui` para que ejecute solo `validate-content-batches`,
`check:course`, `check:lesson-payloads`, `check:media`, `check:themes`,
`typecheck:ui` y el build de la UI elegida. La batería completa se mantiene en
`npm run build`.

## Archivos y documentación

- Contrato/tipos: `src/content/schema.ts`.
- Escaneo de tablas, diagnósticos y self-check: `scripts/validate-content-batches.mjs`.
- Comandos: `package.json`.
- Actualizar la ficha de contenido/grafo y el índice de funcionalidades; registrar
  evidencia y límites en `docs/continuidad-y-orden.md` y `docs/estado-actual.md`.

## Cierre y límites

Ejecutado `npm run validate-content-batches` (fixtures positiva, schema
inválido, referencia desconocida y ciclo), `npm run build:ui` y `npm run build`;
los tres terminaron con código 0. Entrada inicial: 179.646/204.800 bytes gzip.
No inferir corrección lingüística, licencias, revisión humana o uso real desde la
validación estructural. Mantener vacías las tablas de producción hasta F2-T7; no
cambiar IDs, intentos, payloads ni Session v1.
