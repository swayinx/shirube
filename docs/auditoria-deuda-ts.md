# Auditoría de deuda TypeScript (`tsconfig.json` `exclude`)

Fecha: 2026-12-19  
Alcance: todas las entradas de `exclude` en `tsconfig.json` (2 directorios + 27 rutas explícitas + 2 globs que expanden a 10 archivos = **38 archivos `.ts` en `src/learning/` y `src/course/`**).  
Verificación: escaneo AST/regex de imports estáticos, dinámicos, `require`, reexports y `server.ssrLoadModule(...)` sobre `src/`, `scripts/`, `test/`, `tests/`, `worker/`, `prototipo-ui/`, `.github/` y archivos de configuración en raíz.

## Resumen ejecutivo

- **Archivos eliminados: 0.**
- **Entradas retiradas de `tsconfig.json`: 0.**
- **Archivos muertos (0 referencias activas): 0 de 38.**
- **Hallazgo estructural clave:** ningún archivo activo de `src/` fuera de `exclude` importa ninguno de los 38 módulos excluidos. Todos siguen retenidos por `prototipo-ui/`, suites de `tests/`, scripts `ux-*.js`, o tooling `scripts/` vía `vite.ssrLoadModule(...)`.
- **`npm run typecheck` (`tsc --noEmit`):** exit code 0 (sin errores).

## Directorios excluidos

| Entrada | Motivo de retención |
| --- | --- |
| `prototipo-ui` | Prototipo aislado con su propio `prototipo-ui/tsconfig.json` (`extends "../tsconfig.json"`). |
| `archivo` | Archivo histórico separado de la app principal. |

## Entradas retenidas en `src/learning/` (9 archivos)

| Archivo | Consumidores directos activos | Retenido también por (excluidos) |
| --- | --- | --- |
| `src/learning/engine.ts` | `scripts/ux-learning-check.js`, `scripts/ux-learning-route-check.js`, `scripts/ux-narrow-check.js`, `scripts/ux-recovery-check.js`, `scripts/ux-response-compact-check.js`, `tests/learning.test.ts`, `tests/study-direct.test.ts`, `tests/study-presentation.test.ts` | `backup.ts`, `store.ts`, `study-contract.ts`, `study-presentation.ts` |
| `src/learning/backup.ts` | `scripts/ux-learning-check.js`, `tests/learning.test.ts`, `tests/study-direct.test.ts` | — |
| `src/learning/store.ts` | `scripts/ux-browser-check.js`, `scripts/ux-cuaderno-check.js`, `scripts/ux-learning-check.js`, `scripts/ux-learning-route-check.js`, `scripts/ux-load-failure-check.js`, `scripts/ux-narrow-check.js`, `scripts/ux-recovery-check.js`, `scripts/ux-response-compact-check.js`, `scripts/ux-search-keyboard-check.js`, `tests/learning.test.ts` | — |
| `src/learning/study-contract.ts` | `tests/study-direct.test.ts` | `backup.ts`, `engine.ts` |
| `src/learning/study-presentation.ts` | `tests/study-presentation.test.ts` | — |
| `src/learning/profile-db.ts` | `tests/profile-sync-store.test.ts` | `profile-sync-store.ts` |
| `src/learning/profile-sync-store.ts` | `tests/profile-sync-store.test.ts`, `tests/sync-client.test.ts` | `sync-client.ts` |
| `src/learning/sync-client.ts` | `tests/sync-client.test.ts` | — |
| `src/learning/sync-events.ts` | `tests/profile-sync-store.test.ts`, `tests/sync-client.test.ts`, `tests/sync-events.test.ts` | `profile-sync-store.ts`, `sync-client.ts` |

## Entradas retenidas en `src/course/` (29 archivos)

### Rutas explícitas (19 archivos)

| Archivo | Imports directos (`prototipo-ui/` / `tests/`) | `ssrLoadModule` (`scripts/` / `tests/`) | Retenido también por (excluidos) |
| --- | --- | --- | --- |
| `src/course/catalog-runtime.ts` | `prototipo-ui/{beginner-practice,course-route,editorial-map,home,learning-history,review-hub,study-introduction,teaching-audio,unit-evidence}.tsx`, `tests/{contextual-meaning,listening-response-format,profile-sync-store,sync-client,sync-events}.test.ts` | `tests/lesson-media-reasons.test.ts` + 23 scripts (`check-content-teaching-revisions.mjs`, `check-course-eligibility.mjs`, `check-course-reviews.mjs`, `check-course-route.mjs`, `check-external-models.mjs`, `check-global-course.mjs`, `check-home-overview.mjs`, `check-learning-report.mjs`, `check-lesson-payloads.mjs`, `check-mixed-review-payloads.mjs`, `check-n2-open-response-core.mjs`, `check-n5-meaning-decisions-d07d09.mjs`, `check-n5-meaning-decisions-d10d12.mjs`, `check-n5-meanings-d01d06.mjs`, `check-n5-meanings-d07d12.mjs`, `check-n5-small-catalog-integration.mjs`, `check-profile-storage.mjs`, `check-response-instructions.mjs`, `check-review-session.mjs`, `check-study-introduction.mjs`, `check-unit-evidence.mjs`, `measure-real-course-perf.mjs`, `simulate-learner.mjs`) | `teaching-index.ts`, `sync-events.ts` |
| `src/course/review-catalog.ts` | `tests/review-evidence-revision.test.ts` | `scripts/build-content-batches.mjs`, `scripts/check-course-reviews.mjs`, `scripts/check-n2-open-response-core.mjs`, `scripts/generate-lesson-payloads.mjs` | `catalog-runtime.ts` |
| `src/course/teaching.ts` | `prototipo-ui/study-introduction.tsx` | `scripts/build-content-batches.mjs`, `scripts/check-course-teaching.mjs`, `scripts/check-n5-inflections-batch.mjs`, `scripts/check-teaching-flow.mjs`, `scripts/check-teaching-index.mjs`, `scripts/check-yoon-batch.mjs`, `scripts/generate-lesson-payloads.mjs`, `scripts/generate-teaching-runtime.mjs` | 13 módulos de lotes/enseñanza en `src/course/` |
| `src/course/teaching-index.ts` | — | `scripts/check-content-teaching-revisions.mjs`, `scripts/check-global-course.mjs`, `scripts/check-lesson-payloads.mjs`, `scripts/check-teaching-index.mjs`, `scripts/simulate-learner.mjs` | `teaching.ts` |
| `src/course/supplemental-batches.ts` | — | — | `src/course/teaching.ts` (`L1`, `L176`: `teachingPlans.push(...supplementalTeachingPlans)`) — consumo transitivo real vía `prototipo-ui/study-introduction.tsx` y 8 scripts |
| `src/course/lesson-payload-contract.ts` | `prototipo-ui/beginner-practice.tsx`, `prototipo-ui/study-introduction.tsx` | `scripts/check-course-reviews.mjs`, `scripts/check-course-teaching.mjs`, `scripts/check-lesson-payloads.mjs`, `scripts/check-mixed-review-payloads.mjs`, `scripts/check-n5-inflections-batch.mjs`, `scripts/check-study-introduction.mjs`, `scripts/check-teaching-flow.mjs`, `scripts/simulate-learner.mjs` | — |
| `src/course/fundamentals-batch.ts` | — | `scripts/check-course-route.mjs`, `scripts/check-course-teaching.mjs`, `scripts/check-fundamentals-batch.mjs`, `scripts/check-yoon-batch.mjs` | — |
| `src/course/fundamentals-teaching.ts` | — | `scripts/check-course-teaching.mjs` | `teaching.ts` |
| `src/course/kana-extension.ts` | — | `scripts/check-course-route.mjs`, `scripts/check-course-teaching.mjs`, `scripts/check-yoon-batch.mjs` | — |
| `src/course/kana-extension-teaching.ts` | — | `scripts/check-course-teaching.mjs` | `teaching.ts` |
| `src/course/yoon-batch.ts` | — | `scripts/check-course-route.mjs`, `scripts/check-course-teaching.mjs`, `scripts/check-fundamentals-batch.mjs`, `scripts/check-yoon-batch.mjs` | — |
| `src/course/yoon-teaching.ts` | — | `scripts/check-course-teaching.mjs` | `teaching.ts` |
| `src/course/f07-batch.ts` | — | `scripts/check-course-route.mjs`, `scripts/check-course-teaching.mjs`, `scripts/check-f07-batch.mjs` | — |
| `src/course/f07-teaching.ts` | — | `scripts/check-course-teaching.mjs`, `scripts/check-f07-batch.mjs` | `teaching.ts` |
| `src/course/f12-particles-teaching.ts` | — | `scripts/check-course-teaching.mjs`, `scripts/generate-lesson-payloads.mjs`, `scripts/generate-teaching-runtime.mjs` | — |
| `src/course/labels.ts` | `prototipo-ui/{course-syllabus,editorial-map,evidence-summary,learning-history,unit-evidence}.tsx` | `scripts/check-n2-open-response-core.mjs` | — |
| `src/course/practice-round.ts` | `prototipo-ui/beginner-practice.tsx`, `tests/practice-round.test.ts` | — | — |
| `src/course/response-contract.ts` | `prototipo-ui/beginner-practice.tsx`, `prototipo-ui/learning-history.tsx`, `tests/listening-response-format.test.ts` | `scripts/check-f07-batch.mjs`, `scripts/check-response-instructions.mjs` | `catalog-runtime.ts`, `review-catalog.ts` |
| `src/course/selection-priority.ts` | `tests/selection-priority.test.ts` | — | — |

### Glob `src/course/n5-*.ts` (8 archivos)

| Archivo | `ssrLoadModule` (`scripts/`) | Retenido también por (excluidos) |
| --- | --- | --- |
| `src/course/n5-communication-batch.ts` | `scripts/check-course-route.mjs`, `scripts/check-course-teaching.mjs`, `scripts/check-fundamentals-batch.mjs`, `scripts/check-n5-communication-batch.mjs` | — |
| `src/course/n5-communication-teaching.ts` | `scripts/check-course-teaching.mjs`, `scripts/check-n5-communication-batch.mjs` | `teaching.ts` |
| `src/course/n5-inflections-runtime.ts` | `scripts/check-course-teaching.mjs`, `scripts/generate-lesson-payloads.mjs`, `scripts/generate-n5-runtime.mjs`, `scripts/generate-teaching-runtime.mjs` | — |
| `src/course/n5-nominal-batch.ts` | `scripts/check-course-route.mjs`, `scripts/check-course-teaching.mjs`, `scripts/check-f07-batch.mjs`, `scripts/check-n5-nominal-batch.mjs` | — |
| `src/course/n5-nominal-teaching.ts` | `scripts/check-course-teaching.mjs` | `teaching.ts` |
| `src/course/n5-small-batches.ts` | `scripts/check-course-route.mjs`, `scripts/generate-lesson-payloads.mjs`, `scripts/generate-n5-small-catalog-metadata.mjs`, `scripts/generate-teaching-runtime.mjs` | — |
| `src/course/n5-verb-bridge-runtime.ts` | `scripts/generate-lesson-payloads.mjs`, `scripts/generate-n5-runtime.mjs` | — |
| `src/course/n5-verb-teaching.ts` | `scripts/check-course-teaching.mjs`, `scripts/generate-lesson-payloads.mjs`, `scripts/generate-teaching-runtime.mjs` | — |

### Glob `src/course/n4-*.ts` (2 archivos)

| Archivo | `ssrLoadModule` (`scripts/`) |
| --- | --- |
| `src/course/n4-short-forms-batch.ts` | `scripts/check-course-teaching.mjs`, `scripts/generate-lesson-payloads.mjs` |
| `src/course/n4-short-forms-teaching.ts` | `scripts/check-course-teaching.mjs`, `scripts/generate-lesson-payloads.mjs`, `scripts/generate-teaching-runtime.mjs` |

## Nota de limpieza futura

No se eliminó ningún archivo porque todos siguen en uso real por `prototipo-ui/`, `tests/` o `scripts/`. Para reducir de verdad el `exclude` de `tsconfig.json` sin romper checks heredados, el siguiente paso seguro sería:

1. Separar un `tsconfig.tooling.json` (o revisar en lotes) si se desea tipar `scripts/` y `tests/` heredados por separado del bundle de producción `src/`.
2. Decidir explícitamente si `prototipo-ui` y sus tests (`tests/learning.test.ts`, `tests/study-direct.test.ts`, `tests/study-presentation.test.ts`, `scripts/ux-*.js`) se mantienen activos o se archivan en un encargo dedicado antes de retirar `src/learning/{engine,backup,store,study-contract,study-presentation}.ts`.
