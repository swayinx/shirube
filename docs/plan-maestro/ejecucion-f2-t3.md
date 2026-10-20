# F2-T3 — plan de ejecución

**Clase:** L · **Estado:** completada · **Fecha:** 2026-10-19.

## Objetivo y límites

Proyectar tablas validadas de léxico/gramática a un artefacto JSON directamente
consumido por `catalog.ts`, `teaching.ts` y `generate-lesson-payloads.mjs`. No
crear adaptadores TypeScript por lote ni escribir contenido productivo antes de
F2-T7. Mantener el prefijo de 162 lecciones y el orden de sus repasos.

El generador emite Items, Objectives con aristas tipadas, lecciones y sus tareas,
planes de enseñanza con referencias y fechas de acceso declaradas por la tabla,
unidades con partes editoriales y bancos de repaso. Añade destinos propios con
portada `pending` para cada unidad/lección; no asocia arte.

## Archivos y contratos

- Generador y fixtures: `scripts/build-content-batches.mjs`.
- Artefacto consumido: `src/course/content-batches.generated.json`.
- Consumidores e integración: `src/course/catalog.ts`, `src/course/teaching.ts`,
  `scripts/generate-lesson-payloads.mjs`, `package.json`.
- Fuentes: `src/content/schema.ts` y `docs/plan-maestro/fase-2-tareas.md`; añadir
  `accessedAt` a las fuentes para no fabricar fechas en `TeachingSourceRef`.
- Portadas pendientes: `src/course/cover-plan.json`.

## Cierre

Fixture sintética positiva demuestra que añadir un dominio genera la proyección,
prerrequisitos/tareas y destinos de portada sin editar archivos `.ts` por lote.
`npm run check:content-batches` pasó con cinco entradas y un patrón, incluidos
yōon, sokuon, marca larga y kanji de reconocimiento; validó catálogo, tareas,
teaching plans, repasos unitario/global y destinos de portada. `npm run build`
terminó con código 0 y las guardias comprobaron curso, payloads, medios, teaching,
repasos, typecheck y UI; presupuesto inicial: 179.644/204.800 bytes gzip. El
artefacto productivo permanece vacío, no se añadieron tablas ni portadas reales.
La build mantiene avisos conocidos por chunks >500 kB e import dinámico
ineficaz del índice de payloads. No inferir revisión lingüística, permiso, uso ni
cobertura editorial completa desde la generación.
