# Revisión Argon — Puerta G1 (`G1.1` + `G1.2`)

- **Rango auditado**: `git diff d46f997..HEAD` (`ec23df3` = `G1.1`, `193ba65` = `G1.2`).
- **Documentos auditados**: [`docs/plan-maestro/ejecucion-g1.md`](file:///home/chris/Projects/shirube/docs/plan-maestro/ejecucion-g1.md), [`docs/plan-maestro/ejecucion-g1-2.md`](file:///home/chris/Projects/shirube/docs/plan-maestro/ejecucion-g1-2.md), [`docs/plan-maestro/plan-final-curso-completo.md`](file:///home/chris/Projects/shirube/docs/plan-maestro/plan-final-curso-completo.md), [`docs/plan-maestro/decisiones.md`](file:///home/chris/Projects/shirube/docs/plan-maestro/decisiones.md) (`D9`–`D13`) y [`AGENTS.md`](file:///home/chris/Projects/shirube/AGENTS.md).
- **Veredicto sobre la puerta `G1`**: **NO PASA A `G2` SIN CORRECCIÓN** (`4` hallazgos `bloquea`, `6` hallazgos `corrige`, `2` hallazgos `opcional`).

---

## Resumen ejecutivo por prioridad

| Prioridad | Estado | Hallazgos asociados |
| --- | --- | --- |
| **1. Orden/IDs y contratos de escalado (`G1-A`, `G1-D`, `G1-E`, `G1-J`, `D13`)** | **Bloqueado** | `B1`, `B3`, `C1`, `O1` |
| **2. Métricas reproducibles y candidato léxico (`G1-B`, `G1-I`, `G1-J`, `D11`)** | **Bloqueado** | `B2`, `C2`, `C3` |
| **3. Integridad de perfiles (`G1-C`, `AGENTS.md`)** | **Bloqueado** | `B4` |
| **4. Currículo no enseñado y honestidad didáctica (`G1-D`, `G1-H`, `G1-J`, `AGENTS.md`)** | **Requiere corrección** | `C4`, `C5`, `O2` |
| **5. Accesibilidad (`G1-E`, `G1-G`, `D12`, `AGENTS.md`)** | **Requiere corrección** | `C6` |

---

## Hallazgos `bloquea`

### B1. `src/content/schema.ts` y `scripts/build-content-batches.mjs` siguen bloqueando cualquier lote fuera de `N5` y el rango de `8–10` lemas por lección de `N3–N1` (`G1-D`, `G1-J`, `D13`)

- **Gravedad**: `bloquea`
- **Evidencia**:
  - [`src/content/schema.ts`](file:///home/chris/Projects/shirube/src/content/schema.ts#L19-L68): los tipos [`LexiconEntry.level`](file:///home/chris/Projects/shirube/src/content/schema.ts#L19), [`LexiconContentBatch.level`](file:///home/chris/Projects/shirube/src/content/schema.ts#L37), [`GrammarPatternEntry.level`](file:///home/chris/Projects/shirube/src/content/schema.ts#L54) y [`GrammarContentBatch.level`](file:///home/chris/Projects/shirube/src/content/schema.ts#L67) siguen tipados literalmente como `'N5'`.
  - [`src/content/schema.ts`](file:///home/chris/Projects/shirube/src/content/schema.ts#L205-L297): [`checkLexiconEntry`](file:///home/chris/Projects/shirube/src/content/schema.ts#L205), [`checkLexiconBatch`](file:///home/chris/Projects/shirube/src/content/schema.ts#L239), [`checkGrammarEntry`](file:///home/chris/Projects/shirube/src/content/schema.ts#L281) y [`checkGrammarBatch`](file:///home/chris/Projects/shirube/src/content/schema.ts#L297) rechazan cualquier valor distinto de `'N5'` con `'Fase 2 admite solo N5'` / `'debe ser N5'`.
  - [`scripts/build-content-batches.mjs`](file:///home/chris/Projects/shirube/scripts/build-content-batches.mjs#L290): exige `entryRows.length < 5 || entryRows.length > 7` para todas las lecciones léxicas, rechazando las lecciones de `8–10` lemas definidas para `N3`, `N2` y `N1` en `D13` ([`docs/plan-maestro/decisiones.md`](file:///home/chris/Projects/shirube/docs/plan-maestro/decisiones.md#L402-L405)).
  - [`scripts/validate-content-batches.mjs`](file:///home/chris/Projects/shirube/scripts/validate-content-batches.mjs#L15-L22): no admite el flag `--domain {DOMINIO}` exigido por la plantilla `G-NIVEL` ([`docs/plan-maestro/prompts-goal-luna.md`](file:///home/chris/Projects/shirube/docs/plan-maestro/prompts-goal-luna.md#L48)) ni valida [`src/content/texts/`](file:///home/chris/Projects/shirube/src/content/texts/n5-d12.json).
- **Cambio exacto**:
  1. En [`src/content/schema.ts`](file:///home/chris/Projects/shirube/src/content/schema.ts#L19-L68) y sus validadores ([`L205-L297`](file:///home/chris/Projects/shirube/src/content/schema.ts#L205-L297)), ampliar `level` a `'F' | 'N5' | 'N4' | 'N3' | 'N2' | 'N1'` y añadir `validateTextBatch` para `src/content/texts/*.json` (`schema: 1`, `id`, `level`, `domain`, `batchId`, `itemId`, `genre`, `source`, `review`, `body`/`turns`, `questions` con `rubricRef`, `modelAnswer` y `selfCheckCriteria: [string, string, string]` cuando `kind === 'open-response'`).
  2. En [`scripts/build-content-batches.mjs`](file:///home/chris/Projects/shirube/scripts/build-content-batches.mjs#L290), parametrizar el rango de lemas por lección según el nivel del lote (`5–8` para `F`/`N5`/`N4`; `5–10` para `N3`/`N2`/`N1` conforme a `D13`).
  3. En [`scripts/validate-content-batches.mjs`](file:///home/chris/Projects/shirube/scripts/validate-content-batches.mjs#L15-L26), validar también `src/content/texts/*.json` y soportar `--domain <id>` y `--level <nivel>` para filtrar lotes durante `G2`–`G6`.

---

### B2. `scripts/build-lexicon-pool.mjs` ignora `JMdict_e_NG.gz` directo y `jmdict-candidatos.json`, generando solo `5.011` candidatos para `N4–N1` (`481` en `N4` frente a los `750` requeridos) (`G1-I`, `D11`)

- **Gravedad**: `bloquea`
- **Evidencia**:
  - [`docs/plan-maestro/plan-final-curso-completo.md`](file:///home/chris/Projects/shirube/docs/plan-maestro/plan-final-curso-completo.md#L47) (`G1-I`) y [`docs/plan-maestro/decisiones.md`](file:///home/chris/Projects/shirube/docs/plan-maestro/decisiones.md#L341-L351) (`D11`) exigen combinar los `5.513` registros de OpenJLPT, las `1.611` relaciones adicionales de `docs/material/kanji/jmdict-candidatos.json` y la extracción directa desde `docs/material/diccionario/JMdict_e_NG.gz` (vocabulario en kana, préstamos en katakana, adverbios, conectores y verbos/adjetivos frecuentes con prioridad `ichi1`, `news1`, `nf01..nf48`) hasta cubrir los ~`10.000` lemas del curso (`750` nuevos en `N4`, `2.250` en `N3`, `2.250` en `N2`, `4.000` en `N1`).
  - En [`scripts/build-lexicon-pool.mjs`](file:///home/chris/Projects/shirube/scripts/build-lexicon-pool.mjs#L11-L45), el script solo itera sobre `vocab/relationships.json` de OpenJLPT ([`L33`](file:///home/chris/Projects/shirube/scripts/build-lexicon-pool.mjs#L33): `for (const rel of relationships)`), no lee `docs/material/kanji/jmdict-candidatos.json`, y no extrae entradas sin kanji ni entradas adicionales de `JMdict_e_NG.gz`.
  - Como reporta [`docs/plan-maestro/ejecucion-g1-2.md`](file:///home/chris/Projects/shirube/docs/plan-maestro/ejecucion-g1-2.md#L27), el pool resultante solo tiene `N4: 481, N3: 1350, N2: 1223, N1: 1957` (`5.011` candidatos totales), lo que ni siquiera alcanza el mínimo de `750` lemas nuevos de `N4` (`G3`) ni los `9.250` lemas nuevos de `N4–N1`.
  - Además, en [`scripts/build-lexicon-pool.mjs`](file:///home/chris/Projects/shirube/scripts/build-lexicon-pool.mjs#L24-L40), `tags(block, 'misc')` extrae `<misc>` a nivel de `<entry>` completo en lugar de por `<sense>` y omite `<ke_inf>`/`<re_inf>` (`ateji`, `rK`, `oK`, `ok`): si una palabra común polisémica tiene una acepción secundaria marcada con `&arch;` o `&obs;`, la línea [`L39`](file:///home/chris/Projects/shirube/scripts/build-lexicon-pool.mjs#L39) descarta el lema entero.
- **Cambio exacto**:
  1. En [`scripts/build-lexicon-pool.mjs`](file:///home/chris/Projects/shirube/scripts/build-lexicon-pool.mjs#L11-L55), incorporar `docs/material/kanji/jmdict-candidatos.json` y recorrer las entradas de `JMdict_e_NG.gz` con etiquetas de prioridad (`ichi1`, `news1`, `spec1`, `nf01..nf48`), asignando banda candidata como `max(nivel de sus kanji en inventario.json)` y, para lemas en kana/katakana sin kanji, por banda de frecuencia (`nf`/`ichi1`/`news1`) y pos (`adv`, `conj`, `vs`, `v1`, `v5*`, `adj-*`).
  2. Evaluar las etiquetas de exclusión (`arch`, `obs`, `obsc`, `vulg`, `derog`, `sl`, `m-sl`, `rare`) por `<sense>` (conservando la entrada si su primer sentido común no está excluido) y filtrar formas con `<ke_inf>`/`<re_inf>` en `{ateji, rK, oK, ok, ik, iK}`.

---

### B3. `scripts/simulate-learner.mjs` (`npm run verify:route`) falla ante tareas `open-response` e ignora `--level` (`G1-E`, `G1-J`)

- **Gravedad**: `bloquea`
- **Evidencia**:
  - [`scripts/simulate-learner.mjs`](file:///home/chris/Projects/shirube/scripts/simulate-learner.mjs#L59) contiene `assert.notEqual(fullTask.kind, 'open-response', `${lesson.id}/${task.id} requires human grading and cannot be simulated as correct.`)`.
  - Al haberse añadido en `G1.2` las dos primeras tareas `open-response` en [`src/course/lesson-payloads/batch.n5.d12.l10.json`](file:///home/chris/Projects/shirube/src/course/lesson-payloads/batch.n5.d12.l10.json#L112-L154) (`text.task.n5.d12.station-route.inference` y `.evidence`), la simulación sintética de ruta se aborta al llegar a `batch.n5.d12.l10`. No fue detectado en [`docs/plan-maestro/ejecucion-g1-2.md`](file:///home/chris/Projects/shirube/docs/plan-maestro/ejecucion-g1-2.md#L39-L45) porque `npm run verify:route` no se ejecutó tras `G1.2`.
  - Además, [`scripts/simulate-learner.mjs`](file:///home/chris/Projects/shirube/scripts/simulate-learner.mjs#L21-L24) sigue fijado a `/^(?:F|N5)\./u.test(lesson.reference)` y rechaza `N4`, pese a que [`docs/plan-maestro/prompts-goal-luna.md`](file:///home/chris/Projects/shirube/docs/plan-maestro/prompts-goal-luna.md#L64) y [`docs/plan-maestro/plan-final-curso-completo.md`](file:///home/chris/Projects/shirube/docs/plan-maestro/plan-final-curso-completo.md#L83) requieren `node scripts/simulate-learner.mjs --level {NIVEL}` en cada lote `G2`–`G6`.
- **Cambio exacto**:
  1. En [`scripts/simulate-learner.mjs`](file:///home/chris/Projects/shirube/scripts/simulate-learner.mjs#L58-L65), cuando `fullTask.kind === 'open-response'`, verificar que existan `fullTask.modelAnswer?.trim()`, `fullTask.rubricRef?.trim()` y `fullTask.selfCheckCriteria?.length === 3`, y registrar la autoevaluación guiada mediante `state = sessionApi.recordOpenResponse({ ...state, answer: fullTask.modelAnswer }, 'met', item, fullTask)`.
  2. En [`scripts/simulate-learner.mjs`](file:///home/chris/Projects/shirube/scripts/simulate-learner.mjs#L20-L25), leer `--level <F|N5|N4|N3|N2|N1>` desde `process.argv` y filtrar la ruta acumulada hasta el nivel indicado (por defecto todos los niveles con lecciones publicadas en `learningPathLessonIds`).

---

### B4. Integridad y rendimiento de perfiles: `preservesAttempts` sigue haciendo comparación profunda $O(N)$ con ordenación de claves en cada guardado y `encodeProfileBackup` exporta JSON indentado (`G1-C`, `AGENTS.md`)

- **Gravedad**: `bloquea`
- **Evidencia**:
  - [`docs/plan-maestro/plan-final-curso-completo.md`](file:///home/chris/Projects/shirube/docs/plan-maestro/plan-final-curso-completo.md#L41) (`G1-C`) especifica: *"preservar prefijos append-only con comparación amortizada; límites suficientes para 32 MiB por sesión y 64 MiB por backup sin truncar exportaciones"*.
  - En [`src/learning/profile-store.ts`](file:///home/chris/Projects/shirube/src/learning/profile-store.ts#L58-L66), [`preservesAttempts`](file:///home/chris/Projects/shirube/src/learning/profile-store.ts#L64-L66) no se modificó en `G1.1`: en cada llamada a [`saveProfileState`](file:///home/chris/Projects/shirube/src/learning/profile-store.ts#L165), ejecuta `previous.attempts.every((attempt, index) => sameValue(attempt, next.attempts[index]))`, recorriendo y ordenando recursivamente las claves de los `20.000+` intentos ya persistidos.
  - Acto seguido, al exportar un respaldo, [`encodeProfileBackup`](file:///home/chris/Projects/shirube/src/learning/profile-backup.ts#L58) llama a [`isProfileStateCommitted`](file:///home/chris/Projects/shirube/src/learning/profile-store.ts#L206), que vuelve a leer el perfil de IndexedDB y ejecuta [`sameValue(committed.state, state)`](file:///home/chris/Projects/shirube/src/learning/profile-store.ts#L211) sobre toda la sesión por segunda vez.
  - Además, [`encodeProfileBackup`](file:///home/chris/Projects/shirube/src/learning/profile-backup.ts#L64) serializa con `JSON.stringify(backup, null, 2)`, inflando el tamaño de exportación entre un `35 %` y un `45 %` por espacios y saltos de línea, lo que puede hacer que perfiles legítimos cercanos al tope de `32 MiB` (más `sources` de migración) superen `maxBackupBytes` (`64 MiB`).
- **Cambio exacto**:
  1. En [`src/learning/profile-store.ts`](file:///home/chris/Projects/shirube/src/learning/profile-store.ts#L64-L66), usar comparación amortizada para [`preservesAttempts`](file:///home/chris/Projects/shirube/src/learning/profile-store.ts#L64): mantener un `WeakMap<readonly unknown[], { length: number; rollingHash: string }>` o comparar por referencia `previous.attempts[i] === next.attempts[i]` antes de caer en `sameValue`, verificando en $O(1)$ amortizado cuando el prefijo coincide o comprobando el hash acumulado del prefijo.
  2. En [`src/learning/profile-backup.ts`](file:///home/chris/Projects/shirube/src/learning/profile-backup.ts#L64), serializar con `JSON.stringify(backup)` (compacto) cuando el estimado supere `8 MiB` o siempre de forma canónica sin indentación innecesaria, garantizando que una sesión de `32 MiB` nunca desborde `maxBackupBytes` (`64 MiB`).

---

## Hallazgos `corrige`

### C1. Desincronización entre `teaching-index.runtime.json` y el payload diferido en `scripts/generate-text-runtime.mjs` (`G1-D`, `G1-E`)

- **Gravedad**: `corrige`
- **Evidencia**:
  - [`scripts/generate-text-runtime.mjs`](file:///home/chris/Projects/shirube/scripts/generate-text-runtime.mjs#L98-L127) inyecta el objetivo `obj.pat.n5.d12.integrated-reading-listening.inferential-comprehension` en `payload.objectives`, en `payload.teachingPlan.steps[0].introducedObjectiveIds` ([`L109-L111`](file:///home/chris/Projects/shirube/scripts/generate-text-runtime.mjs#L109-L111)) y en `src/course/lesson-payloads/catalog-index.json` ([`L115-L127`](file:///home/chris/Projects/shirube/scripts/generate-text-runtime.mjs#L115-L127)), pero **no actualiza** `src/course/teaching-index.runtime.json`.
  - Cuando [`scripts/generate-level-shards.mjs`](file:///home/chris/Projects/shirube/scripts/generate-level-shards.mjs#L21) empaqueta los shards desde `src/course/teaching-index.runtime.json`, el plan síncrono devuelto por [`teachingIndexForLesson('batch.n5.d12.l10')`](file:///home/chris/Projects/shirube/src/course/teaching-index.ts#L50) no incluye `obj.pat.n5.d12.integrated-reading-listening.inferential-comprehension` en `steps[0].introducedObjectiveIds`.
  - En consecuencia, [`advanceTeaching`](file:///home/chris/Projects/shirube/src/course/session.ts#L288-L300) nunca registra ese objetivo en `session.introducedObjectives` al completar la introducción de la lección.
- **Cambio exacto**:
  - En [`scripts/generate-text-runtime.mjs`](file:///home/chris/Projects/shirube/scripts/generate-text-runtime.mjs#L115-L130), actualizar también `src/course/teaching-index.runtime.json` añadiendo el nuevo índice de objetivo a `steps[0][1]` (`introducedObjectiveIndices`) del plan correspondiente a `lessonRowIndex`, y añadir una aserción en [`scripts/check-lesson-payloads.mjs`](file:///home/chris/Projects/shirube/scripts/check-lesson-payloads.mjs#L74-L82) que verifique `isDeepStrictEqual(teachingIndexForLesson(lessonId)?.steps.map(s => s.introducedObjectiveIds), payload.teachingPlan?.steps.map(s => s.introducedObjectiveIds))`.

---

### C2. `scripts/check-perf.mjs` mide aciertos en caliente de `WeakMap` sobre la misma referencia `session` y toma el índice `[1]` en vez de la mediana `[2]` (`G1-B`)

- **Gravedad**: `corrige`
- **Evidencia**:
  - [`src/course/session.ts`](file:///home/chris/Projects/shirube/src/course/session.ts#L15) (`evaluatedAttemptsCache`), [`src/course/eligibility.ts`](file:///home/chris/Projects/shirube/src/course/eligibility.ts#L17-L26) (`lessonEligibilityCache`, `factsCache`) y [`src/course/route.ts`](file:///home/chris/Projects/shirube/src/course/route.ts#L46) (`routeContextCache`) cachean sus resultados en `WeakMap<Session, ...>` indexados por la identidad del objeto `session`.
  - En [`scripts/check-perf.mjs`](file:///home/chris/Projects/shirube/scripts/check-perf.mjs#L69-L77), el calentamiento y las 5 iteraciones del benchmark reutilizan exactamente la **misma instancia `session`**: tras el warmup, `courseRoute(session, ...)` y `courseOverview(session, ...)` leen directamente los `WeakMap` precalculados en vez de medir el coste real tras un nuevo intento (`{ ...session, attempts: [...session.attempts] }`).
  - En [`scripts/check-perf.mjs`](file:///home/chris/Projects/shirube/scripts/check-perf.mjs#L81), `const median = [...samples].sort((a, b) => a.total - b.total)[1]` selecciona el 2.º valor más bajo (`[1]`) de 5 muestras en lugar de la mediana (`[2]`).
  - Además, en [`src/course/overview.ts`](file:///home/chris/Projects/shirube/src/course/overview.ts#L24), `lessons.find(candidate => !candidate.review && candidate.introducedObjectiveIds.includes(objective.id))` sigue haciendo una búsqueda lineal sobre todas las lecciones por cada objetivo ($O(O \cdot L)$) cuando la caché está fría.
- **Cambio exacto**:
  1. En [`scripts/check-perf.mjs`](file:///home/chris/Projects/shirube/scripts/check-perf.mjs#L71-L81), clonar `const iterSession = { ...session, attempts: [...session.attempts] }` al inicio de cada iteración para medir el cómputo real por transición de estado, y usar el índice `[2]` (`Math.floor(samples.length / 2)`) para la mediana de 5 muestras.
  2. En [`src/course/overview.ts`](file:///home/chris/Projects/shirube/src/course/overview.ts#L21-L26), preconstruir un `Map<string, CourseLesson>` (`introducingLessonByObjectiveId`) a nivel de módulo (o indexado por la referencia del arreglo `lessons`) para resolver `introducingLesson` en $O(1)$.

---

### C3. Discrepancias en métricas reproducibles entre `scripts/metrics.mjs` y `scripts/check-global-course.mjs` (`G1-J`)

- **Gravedad**: `corrige`
- **Evidencia**:
  - [`docs/plan-maestro/plan-final-curso-completo.md`](file:///home/chris/Projects/shirube/docs/plan-maestro/plan-final-curso-completo.md#L48) (`G1-J`) y [`docs/plan-maestro/prompts-goal-luna.md`](file:///home/chris/Projects/shirube/docs/plan-maestro/prompts-goal-luna.md#L66) exigen que `scripts/metrics.mjs` reporte por nivel y globalmente: unidades, lecciones, kanji, lemas, patrones, textos, cobertura de audio, elementos de los 7 archivos de `docs/temario/` por disposición y `kanji-deferrals.json`.
  - En su lugar, [`scripts/metrics.mjs`](file:///home/chris/Projects/shirube/scripts/metrics.mjs#L1-L246) se dejó sin cambios y se añadió un segundo script [`scripts/check-global-course.mjs`](file:///home/chris/Projects/shirube/scripts/check-global-course.mjs#L115-L163) cuyas cifras contradicen a `metrics.mjs`:
    1. **Patrones (`70` vs `170`)**: [`scripts/check-global-course.mjs`](file:///home/chris/Projects/shirube/scripts/check-global-course.mjs#L142) cuenta únicamente las filas de `src/content/grammar/*.json` (`70`), ignorando los `100` patrones base de `F` y `N5` que [`scripts/metrics.mjs`](file:///home/chris/Projects/shirube/scripts/metrics.mjs#L217) sí contabiliza (`170`).
    2. **Audio mal atribuido y sin porcentaje de cobertura**: [`scripts/check-global-course.mjs`](file:///home/chris/Projects/shirube/scripts/check-global-course.mjs#L145) hace `media.file?.match(/course-audio\/(f|n[1-5])\//iu)?.[1]?.toUpperCase() ?? 'N5'`, lo que atribuye los 5 audios reales de vocales de `F` (`prototipo-ui/assets/audio/vowel-*.wav`) a `N5`, cuenta recursos `status: 'planned'` sin archivo real si existieran en el catálogo y no calcula el `%` de cobertura de audio sobre lemas, ejemplos y textos requerido por [`plan-final-curso-completo.md`](file:///home/chris/Projects/shirube/docs/plan-maestro/plan-final-curso-completo.md#L89).
    3. **Lemas (`645` vs `646`)**: [`scripts/check-global-course.mjs`](file:///home/chris/Projects/shirube/scripts/check-global-course.mjs#L125-L134) filtra `item.id.startsWith('word.') && item.form && item.reading` sobre `catalog-runtime.ts` (excluyendo ítems con contenido diferido en `catalog-runtime.ts` donde `form`/`reading` o `meaning` viven en el payload) en vez de leer los payloads generados como hace [`scripts/metrics.mjs`](file:///home/chris/Projects/shirube/scripts/metrics.mjs#L131-L155).
    4. **Disposición curricular sin validación cruzada**: [`scripts/check-global-course.mjs`](file:///home/chris/Projects/shirube/scripts/check-global-course.mjs#L21-L77) acepta `implemented-in-demo` o `partial-in-demo` sin verificar que `row.unitIds` no esté vacío ni que las unidades referenciadas existan en `catalog.didacticUnits`, y usa nombres de estado en inglés (`planned`, `partial-in-demo`, `implemented-in-demo`, `deferred`) distintos de las 4 disposiciones del plan (`cubierto`, `combinado`, `contextual`, `diferido con motivo`) sin documentar su equivalencia.
- **Cambio exacto**:
  1. Integrar el desglose por nivel (`F`, `N5`, `N4`, `N3`, `N2`, `N1`, `Total`) directamente en [`scripts/metrics.mjs`](file:///home/chris/Projects/shirube/scripts/metrics.mjs) (o compartir una única función de agregación sobre payloads reales entre `metrics.mjs` y `check-global-course.mjs`) para que `lemas` (`646`), `patrones` (`170`), `textos` (`2`), `open-response` (`2`), `% audio disponible` por tipo (`lemas`, `ejemplos`, `textos`) y `kanji-deferrals.json` provengan de una sola fuente de verdad.
  2. En [`scripts/check-global-course.mjs`](file:///home/chris/Projects/shirube/scripts/check-global-course.mjs#L144-L147), clasificar el nivel de cada recurso de audio por su `id` (`/^audio\.(f|n[1-5])\./iu` o `audio.vowel.*` → `'F'`) y contar solo recursos con `status === 'available'` y archivo existente.
  3. En [`scripts/check-global-course.mjs`](file:///home/chris/Projects/shirube/scripts/check-global-course.mjs#L67-L77), exigir que toda fila con disposición implementada/parcial tenga `unitIds.length > 0` con IDs presentes en `catalog.didacticUnits`, y que toda fila `deferred` tenga `note` no vacía con el motivo.

---

### C4. En `src/content/texts/n5-d12.json`, los turnos de diálogo contienen ambos interlocutores (`A` y `B`) en un mismo turno y delegan a VOICEVOX la lectura literal de las etiquetas `"えー"` y `"びー"` (`G1-D`, `D10`)

- **Gravedad**: `corrige`
- **Evidencia**:
  - [`docs/plan-maestro/plan-final-curso-completo.md`](file:///home/chris/Projects/shirube/docs/plan-maestro/plan-final-curso-completo.md#L42) (`G1-D`) establece: *"En diálogos, cada turno lleva `speaker`, `voiceId` escalar y `audioRef`; el reproductor reproduce los turnos en secuencia"*.
  - En [`src/content/texts/n5-d12.json`](file:///home/chris/Projects/shirube/src/content/texts/n5-d12.json#L41-L55), `text.n5.d12.directions-dialogue` define 2 turnos donde cada turno agrupa una pregunta de `A` y su respuesta de `B` en una sola pista de audio reutilizada de `G0`:
    - `turn[0]` ([`L42-L47`](file:///home/chris/Projects/shirube/src/content/texts/n5-d12.json#L42-L47)): `speaker: "Persona viajera"`, `voiceId: "13"`, `audioText: "えーきたぐちとみなみぐちはどちらがちかいですか。びーみなみぐちのほうがちかいです。"`, `transcript: "A：北口と南口は、どちらが近いですか。B：南口のほうが近いです。"`.
    - `turn[1]` ([`L48-L54`](file:///home/chris/Projects/shirube/src/content/texts/n5-d12.json#L48-L54)): `speaker: "Personal de estación"`, `voiceId: "11"`, `audioText: "えーみぎとひだりはおなじですか。びーいいえちがいます。"`, `transcript: "A：右と左は同じですか。B：いいえ、違います。"`.
  - Esto provoca dos defectos didácticos: (1) una sola voz lee tanto a `A` como a `B` dentro de cada pista, y (2) el audio pronuncia literalmente `"えー"` (`A`) y `"びー"` (`B`) al inicio de cada oración.
  - La misma contaminación `"えー..."` / `"びー..."` existe en [`src/content/grammar/d12-comparacion-lectura-integrada.json`](file:///home/chris/Projects/shirube/src/content/grammar/d12-comparacion-lectura-integrada.json) para los ejemplos `.3`, `.4` y `.5`.
- **Cambio exacto**:
  - En [`src/content/texts/n5-d12.json`](file:///home/chris/Projects/shirube/src/content/texts/n5-d12.json#L41-L55), separar cada intervención en su propio turno individual (`turn.1` pregunta de `"Persona viajera"` con `voiceId: "13"`, `turn.2` respuesta de `"Personal de estación"` con `voiceId: "11"`, `turn.3` segunda pregunta con `voiceId: "13"`, `turn.4` segunda respuesta con `voiceId: "11"`), eliminar los prefijos `"えー"` / `"びー"` de `audioText` y `"A："` / `"B："` de `transcript` (ya que la UI muestra `turn.speaker`), y regenerar los archivos `.ogg` y `.sha256` con [`scripts/generate-audio.mjs`](file:///home/chris/Projects/shirube/scripts/generate-audio.mjs).

---

### C5. `scripts/generate-text-runtime.mjs` no valida que el vocabulario y los kanji del pasaje hayan sido enseñados antes de la lección (`AGENTS.md`, `G1-D`)

- **Gravedad**: `corrige`
- **Evidencia**:
  - [`AGENTS.md`](file:///home/chris/Projects/shirube/AGENTS.md) exige: *"Todo ejercicio debe poder resolverse con lo ya enseñado en la ruta; no evaluar vocabulario, kanji, kana o gramática no presentados"*.
  - [`scripts/generate-text-runtime.mjs`](file:///home/chris/Projects/shirube/scripts/generate-text-runtime.mjs#L43-L114) inyecta los pasajes y preguntas de `src/content/texts/*.json` directamente en el payload de la lección sin comprobar que los kanji y palabras empleados en `body`, `turns[].transcript` y `modelAnswer` pertenezcan a ítems presentados en la propia lección o en lecciones previas de la ruta.
  - Por ejemplo, en [`src/content/texts/n5-d12.json`](file:///home/chris/Projects/shirube/src/content/texts/n5-d12.json#L10-L31), el pasaje `text.n5.d12.station-route` usa `案内所` (`word.n5.d12.annaijo`), `地図` (`word.n5.d07.chizu`), `交番` (`word.n5.d12.kouban`), `右側` (`word.n5.d12.migigawa`) y la forma `入って` (`はいって`), pero no existe ningún validador automático que verifique que todos los kanji presentes en `body`/`modelAnswer` estén cubiertos por `kanji.*` o `word.*` enseñados hasta `batch.n5.d12.l10`.
- **Cambio exacto**:
  - En [`scripts/generate-text-runtime.mjs`](file:///home/chris/Projects/shirube/scripts/generate-text-runtime.mjs) (o en [`scripts/validate-content-batches.mjs`](file:///home/chris/Projects/shirube/scripts/validate-content-batches.mjs)), extraer todos los caracteres CJK (`/\p{Script=Han}/gu`) de `body`, `turns[].transcript`, `modelAnswer` y `acceptedAnswers` y verificar que cada uno aparezca en los `kanji.*` o en las formas de `word.*` introducidos hasta esa lección en `learningPathLessonIds` (fallando con error explícito si aparece un kanji no enseñado).

---

### C6. Defectos de accesibilidad e internacionalización (`lang="ja"` invertido en `open-response`, secuencia de audio en diálogos y jerarquía `<h2>` duplicada en ruta) (`G1-E`, `G1-G`, `AGENTS.md`)

- **Gravedad**: `corrige`
- **Evidencia**:
  1. **Atributo `lang="ja"` invertido en tareas `open-response` ([`prototipo-ui/beginner-practice.tsx`](file:///home/chris/Projects/shirube/prototipo-ui/beginner-practice.tsx#L99-L100))**:
     - En [`prototipo-ui/beginner-practice.tsx`](file:///home/chris/Projects/shirube/prototipo-ui/beginner-practice.tsx#L99-L100), el bloque `open-response` renderiza:
       ```tsx
       {task.stimulus ? <p>{task.stimulus}</p> : null}
       <h2 lang="ja">{task.prompt}</h2>
       ```
     - Sin embargo, en [`src/course/lesson-payloads/batch.n5.d12.l10.json`](file:///home/chris/Projects/shirube/src/course/lesson-payloads/batch.n5.d12.l10.json#L121-L122), `task.stimulus` es el pasaje en **japonés** (`"駅前の案内所で地図をもらいます..."`) mientras que `task.prompt` está en **español** (`"Desde la entrada indicada, ¿qué recorrido lleva al puesto policial?..."`). Un lector de pantalla leerá el pasaje japonés con fonética española y la pregunta en español con fonética japonesa.
  2. **Reproducción secuencial de diálogos se corta en el turno 0 si el usuario usa el control nativo `<audio>` ([`prototipo-ui/listening-practice-audio.tsx`](file:///home/chris/Projects/shirube/prototipo-ui/listening-practice-audio.tsx#L33-L42))**:
     - En [`prototipo-ui/listening-practice-audio.tsx`](file:///home/chris/Projects/shirube/prototipo-ui/listening-practice-audio.tsx#L34-L41), `advance()` ejecuta `if (playing.current && next < tracks.length) { setTrackIndex(next); } else { playing.current = false; onEnded(); }`. Si `onEnded` se dispara cuando `playing.current` es `false` o si el usuario interactúa con la barra nativa en el turno `0`, entra en el `else` y marca como escuchado todo el diálogo sin haber reproducido los turnos restantes (`1..N-1`). Además, al cambiar de tarea con el mismo `audioRef` (`text.n5.d12.directions-dialogue.south-exit` → `.different-sides`), `trackIds` (`tracks.map(t => t.id).join('|')`) no cambia, por lo que el `useEffect` ([`L18-L21`](file:///home/chris/Projects/shirube/prototipo-ui/listening-practice-audio.tsx#L18-L21)) no reinicia `trackIndex` a `0` si hubiera quedado en otro índice.
  3. **Jerarquía de encabezados y foco en el acordeón por nivel ([`prototipo-ui/unit-cards.tsx`](file:///home/chris/Projects/shirube/prototipo-ui/unit-cards.tsx#L14-L24))**:
     - En [`prototipo-ui/unit-cards.tsx`](file:///home/chris/Projects/shirube/prototipo-ui/unit-cards.tsx#L14), el encabezado de cada nivel es un `<h2>`, y dentro de la sección de ese nivel cada tarjeta de unidad ([`L23`](file:///home/chris/Projects/shirube/prototipo-ui/unit-cards.tsx#L23)) vuelve a usar `<h2>{unit.title}</h2>` en lugar de `<h3>`. Además, el icono decorativo `<ChevronDown size={18}/>` ([`L14`](file:///home/chris/Projects/shirube/prototipo-ui/unit-cards.tsx#L14)) carece de `aria-hidden="true"`.
- **Cambio exacto**:
  1. En [`prototipo-ui/beginner-practice.tsx`](file:///home/chris/Projects/shirube/prototipo-ui/beginner-practice.tsx#L99-L100), cambiar a `{task.stimulus ? <p lang="ja">{task.stimulus}</p> : null}` y `<h2>{task.prompt}</h2>`.
  2. En [`prototipo-ui/listening-practice-audio.tsx`](file:///home/chris/Projects/shirube/prototipo-ui/listening-practice-audio.tsx#L33-L42), avanzar siempre a `next` mientras `next < tracks.length` cuando termine la pista actual (`onEnded` del elemento `<audio>`) y llamar al callback `onEnded()` de la práctica únicamente cuando `trackIndex === tracks.length - 1`.
  3. En [`prototipo-ui/unit-cards.tsx`](file:///home/chris/Projects/shirube/prototipo-ui/unit-cards.tsx#L14-L24), añadir `aria-hidden="true"` a `<ChevronDown size={18}/>` y cambiar el título de cada tarjeta de unidad de `<h2>` a `<h3>`.

---

## Hallazgos `opcional`

### O1. Carga estática de los 6 shards en `src/course/course-shards.ts` y duplicación de la derivación de `unit.level` (`G1-A`, `G1-G`)

- **Gravedad**: `opcional`
- **Evidencia**:
  - [`src/course/course-shards.ts`](file:///home/chris/Projects/shirube/src/course/course-shards.ts#L1-L7) importa estáticamente `F.json`..`N1.json`, lo que hace que Vite los empaquete dentro de un único chunk JS (`BeginnerApp`). Hoy `N4–N1` están casi vacíos (`221 KiB` gzip en total), pero cuando `G3`–`G6` alcancen ~`1,2 MiB` gzip, un único literal JS monolítico penalizará el parseo inicial frente a cargar los JSON bajo demanda antes de `bootstrap()`.
  - [`src/course/route.ts`](file:///home/chris/Projects/shirube/src/course/route.ts#L130) deriva `unit.level` con `unit.parts.map(part => part.editorialId.match(/^(F|N[1-5])\./u)?.[1]).find(Boolean) ?? 'F'`, mientras que [`scripts/generate-level-shards.mjs`](file:///home/chris/Projects/shirube/scripts/generate-level-shards.mjs#L29) usa `firstLevel(...) ?? idLevel(unitIds[index]) ?? 'F'`.
- **Cambio exacto**:
  - Incluir `level` directamente en la proyección de cada unidad en [`src/course/catalog-runtime.ts`](file:///home/chris/Projects/shirube/src/course/catalog-runtime.ts#L117-L128) (o exponer un único helper canónico) y considerar la carga vía `fetch`/import dinámico de `level-shards/*.json` cuando `N4–N1` crezcan en `G3`–`G6`.

---

### O2. Contradicción documental entre `docs/plan-maestro/ejecucion-g1.md` y `docs/estado-actual.md`

- **Gravedad**: `opcional`
- **Evidencia**:
  - [`docs/plan-maestro/ejecucion-g1.md`](file:///home/chris/Projects/shirube/docs/plan-maestro/ejecucion-g1.md#L3-L16) afirma en la línea 3: `Estado: G1.1 cerrada; G1.2 pendiente y sin iniciar`, mientras que [`docs/estado-actual.md`](file:///home/chris/Projects/shirube/docs/estado-actual.md#L3) y [`docs/plan-maestro/ejecucion-g1-2.md`](file:///home/chris/Projects/shirube/docs/plan-maestro/ejecucion-g1-2.md#L3) declaran `G1.2 completada`.
- **Cambio exacto**:
  - Actualizar el encabezado de [`docs/plan-maestro/ejecucion-g1.md`](file:///home/chris/Projects/shirube/docs/plan-maestro/ejecucion-g1.md#L3-L16) para enlazar a [`docs/plan-maestro/ejecucion-g1-2.md`](file:///home/chris/Projects/shirube/docs/plan-maestro/ejecucion-g1-2.md) y reflejar que `G1.1` y `G1.2` ya fueron ejecutadas.
