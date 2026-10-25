# Revisión arquitectónica Argon — Plan Final Curso Completo (F → N1)

**Fecha:** 2026-04-21
**Alcance revisado:** `docs/plan-maestro/plan-final-curso-completo.md`, `docs/plan-maestro/decisiones.md` (`D9`–`D13` y su encaje con `D1`–`D8`) y `docs/plan-maestro/prompts-goal-luna.md`, contrastados con `AGENTS.md`, `docs/estado-actual.md`, `docs/plan-maestro/reglas-de-ejecucion.md`, `docs/plan-maestro/fase-2-tareas.md`, `docs/material/licencias-y-carencias.md`, `docs/material/kanji/INVENTARIO.md` y el código citado en `src/` y `scripts/`.

## Resumen ejecutivo

Se identificaron **10 hallazgos**: **5 bloqueantes (`bloquea`)**, **4 de corrección (`corrige`)** y **1 opcional (`opcional`)**.

| # | Categoría | Gravedad | Hallazgo corto |
|---|---|---|---|
| 1 | Riesgo de pérdida/bloqueo de perfil | **bloquea** | `maxSessionBytes = 2 MiB` en `profile-contract.json`, `decodeSession` $O(N \cdot L)$ en `session.ts` omitido de `G1-B`, y el fallback de hidratación parcial de `D10` bloquean o rechazan perfiles al superar ~4.600 intentos. |
| 2 | Dependencia oculta / Audio en `G0` | **bloquea** | `G0` no puede alcanzar `audio ≥ 95 % available` ni desbloquear escucha porque `generate-audio.mjs` deja `reviews.asset` y `reviews.didactic` en `pending` y `src/content/` tiene `0` filas con `audioRef`. |
| 3 | Dependencias ocultas `G0` / `G1-A` / `G1-H` | **bloquea** | `F3-T2` (esquema 8 sin `form`), `bootCourse()` asíncrono y `G1-H` (audio fuera de git y SHA-256 en `ffmpeg`) rompen `check:lesson-payloads`, `overview.ts`/`evidence.ts`, scripts SSR, `check-budget.mjs` y el determinismo de Ogg. |
| 4 | Contratos incompletos en `G1-D`/`G1-E`/`G1-F`/`G1-J` | **bloquea** | `schema.ts` y `build-content-batches.mjs` bloquean niveles `≠ 'N5'` y lotes `≠ 5–7` entradas; `taskFromLessonPayload` descarta `rubricRef` en `open-response`; `G1-F` carece de desempate para `legacy-sin-fecha` y rompe `check:reviews` si muta `available`. |
| 5 | Diagnóstico sin evidencia en `G0` (`D01`) | **bloquea** | En modo `preview`, `draft` nunca bloquea lecciones (`eligibility.ts:73`); el bloqueo real viene del orden de `learningPathLessonIds` en `catalog.ts:346`, de prerrequisitos sin tarea `independent` previa y de tareas de escucha sin audio `usable`. |
| 6 | Licencias y fuentes mal leídas (`D11`, `D12`) | **corrige** | `JMdict_e_NG.gz` en `INVENTARIO.md` no tiene banda JLPT inferida e incluye suplementos excluidos; los diálogos bivoz en `D12` chocan con el esquema escalar `voiceId`/`license` de `media.ts` y la cláusula comercial de `VOICEVOX:青山龍星`. |
| 7 | Criterios no medibles o contradictorios (§3 vs §5) | **corrige** | `metrics.mjs` solo mide `N5`; el piso global de patrones (`≥ 500`) contradice la suma por nivel (`630`); `G6` no fija mínimo de kanji para llegar a `2.000/2.383`; no existe medidor para los `1.444` IDs editoriales ni los `160` IDs `T`. |
| 8 | Tareas mal clasificadas (`S`/`M`/`L`) y tamaño de chat | **corrige** | `G0` incluye `F3-T2` (`L`) pero se etiqueta `(M)`; `prompts-goal-luna.md` mete 10 tareas `L` (`G1-A`..`G1-J`, donde `G1-I` es `M`) en un solo chat y un nivel entero (`12–25` dominios) en un solo chat de `G-NIVEL`. |
| 9 | Proceso que no acelera y contradicciones operativas | **corrige** | `AGENTS.md` y `D6` contradicen `D9`; `G1` pide actualizar 10 fichas separadas cuando son 4 existentes; correr `simulate-learner.mjs` F→N1 + `build:ui` en cada uno de los 73 dominios viola `reglas-de-ejecucion.md`. |
| 10 | Artefactos residuales en `G0`–`G7` (`G8` diferido) | **opcional** | Diferir portadas a `G8` mantiene empaquetados con `eager: true` en `course-art.ts` los 244 SVG con clipart OpenMoji ya rechazados por el usuario en `D8`. |

---

## Detalle de hallazgos

### Hallazgo 1 — Riesgo de bloqueo/pérdida de perfil por techo duro de `maxSessionBytes` (2 MiB), `decodeSession` $O(N \cdot L)$ omitido en `G1-B` e hidratación parcial en `D10`

- **Gravedad:** `bloquea`
- **Evidencia:**
  - `docs/plan-maestro/plan-final-curso-completo.md:40-41` (`G1-B` y `G1-C`) y `docs/plan-maestro/decisiones.md:315,332-333` (`D10`).
  - `src/learning/profile-contract.json:23-24`: fija `"maxSessionBytes": 2097152` (2 MiB) y `"maxBackupBytes": 16777216` (16 MiB).
  - `src/learning/profile-store.ts:84` (`decodeState`) y `src/learning/profile-backup.ts:32` (`checkedState`): lanzan `TypeError('La sesión del perfil supera el tamaño máximo permitido.')` / `RangeError` en cuanto `byteLength(JSON.stringify(state.session)) > profileContract.limits.maxSessionBytes`.
  - `src/course/session.ts:7-14`: cada `Attempt` serializado en JSON ocupa ~420–460 B y cada `ObjectivePresentation` ~130 B. Con `20.000` intentos y `~1.400` presentaciones (`G1-C`), `state.session` pesa **~8,5–9,5 MB** (y completar las `~50.000` tareas de F–N1 de `plan-final-curso-completo.md:23` con repasos genera > 60.000 intentos, **~25–30 MB**). Al superar ~4.600 intentos (mitad de N4), `decodeState` bloquea toda lectura, guardado y exportación del perfil del usuario.
  - `src/course/session.ts:119-123,132,165,182-186,212`: `G1-B` enumera índices `Map` para `catalog-runtime, route, overview, eligibility, reviews, evidence`, pero **omite `src/course/session.ts`**. En `decodeSession`, cada intento invoca `isTask` (`lessons.some(l => l.id === lessonId && l.tasks.some(t => t.id === taskId))`) y `objectives.some(...)`: $20.000 \times 1.400 = 2,8 \times 10^7$ iteraciones por llamada, ejecutadas dos veces por cada `saveProfileState` (`src/learning/profile-store.ts:212,223`). Además, `preservesAttempts` (`src/learning/profile-store.ts:68-70`) ejecuta `sameValue` recursivo con `Object.keys().sort()` sobre los 20.000 intentos en cada guardado.
  - `docs/plan-maestro/decisiones.md:332-333` (`D10`): propone como fallback que *«`bootCourse()` hidrate inicialmente solo `F` + el nivel activo del perfil y cargue los niveles superiores en segundo plano»*. Pero `decodeSession` (`src/course/session.ts:129,135,165,182,212`) valida `s.lessonIndex < lessons.length`, `completed` posicionales y pertenencia de cada `lessonId`, `taskId` y `objectiveId` contra `lessons[]` y `objectives[]`: si un perfil tiene actividad o presentaciones en un nivel aún no hidratado, `decodeSession` devuelve `undefined` y `decodeState` lanza `TypeError('La sesión guardada no cumple el contrato de Session v1.')` (`src/learning/profile-store.ts:85`).
- **Cambio exacto propuesto:**
  1. En `plan-final-curso-completo.md:41` (`G1-C`), especificar la actualización de `src/learning/profile-contract.json:23-24` elevando `maxSessionBytes` a `33554432` (32 MiB) y `maxBackupBytes` a `67108864` (64 MiB, serializando `exportProfileBackup` sin indentación de 2 espacios o ajustando el límite), y optimizar `preservesAttempts`/`preservesPresentations` en `src/learning/profile-store.ts:68-74` para comparar en $O(1)$ amortizado el prefijo inmutable antes de escribir el nuevo intento.
  2. En `plan-final-curso-completo.md:40` (`G1-B`) y `decisiones.md:323` (`D10`), incluir explícitamente `src/course/session.ts` dentro de los módulos indexados en $O(1)$ (`lessonById`, `lessonIndexById`, `taskByLessonAndId`, `objectiveById`).
  3. En `decisiones.md:332-333` (`D10`) y `plan-final-curso-completo.md:39` (`G1-A`), eliminar el fallback de hidratar `lessons[]`/`objectives[]` parcialmente antes de abrir perfiles: todos los shards de índice de nivel deben resolverse antes de ejecutar `bootstrap()` / `decodeSession()`, preservando en cada nivel el prefijo posicional `0..N` de `lessons` para `Session v1`.

---

### Hallazgo 2 — `G0` no puede lograr «audio F+N5 ≥ 95 % available» ni desbloquear escucha con el contrato actual de `generate-audio.mjs` y `src/content/`

- **Gravedad:** `bloquea`
- **Evidencia:**
  - `docs/plan-maestro/plan-final-curso-completo.md:30-33` (`G0` puntos 2 y 3) y `docs/plan-maestro/prompts-goal-luna.md:24-27`.
  - `src/course/media.ts:103-108`: `mediaUsable(media, 'teaching-audio', 'preview')` exige `reviews.asset.status` en `'checked' | 'approved'`, y `listeningPracticeUsable(ref, 'preview')` (`media.ts:103-104,132`) exige que **tanto `reviews.asset` como `reviews.didactic` estén en `'checked' | 'approved'`**. A su vez, `scripts/check-course-media.mjs:45-49` exige que cualquier estado distinto de `'pending'` tenga `reviewer`, `reviewedAt` ISO y `scope` no vacíos.
  - `scripts/generate-audio.mjs:184-188`: al generar cada clip escribe `reviews: { asset: { status: 'pending', ... }, pronunciation: { status: 'pending', ... }, didactic: { status: 'pending', ... } }`. Por consiguiente, tras correr `generate-audio.mjs`, **el 100 % de los clips generados devuelven `usable: false` en `preview`**, y `eligibilityForTask` (`src/course/eligibility.ts:91-97`) sigue bloqueando todas las tareas de `listening-comprehension` en el simulador de `G0`.
  - `scripts/generate-audio.mjs:33-53,238` y `docs/estado-actual.md:9`: actualmente hay **0 filas con `audioRef`** en `src/content/lexicon/*.json` y `src/content/grammar/*.json`, por lo que ejecutar `node scripts/generate-audio.mjs` sin poblar antes `audioRef` en las tablas `D01`–`D12` termina en `Sin filas con audioRef en src/content`. Además, `scripts/metrics.mjs:103-107` mide `Lemas con audio de enseñanza disponible` sobre los `646` `lexicalItems` de F+N5 (~584 en `D01`–`D12` y ~62 en lotes previos fuera de `src/content/`), por lo que para alcanzar `≥ 95 %` (`≥ 614/646` lemas) hay que poblar `audioRef` en prácticamente todos los lemas de `D01`–`D12` y cubrir al menos 30 lemas de los lotes base de F/N5 (o medir el ≥ 95 % explícitamente sobre los lemas de `D01`–`D12` + base con `audioRef`).
- **Cambio exacto propuesto:**
  1. En `plan-final-curso-completo.md:30` (`G0` punto 2) y `prompts-goal-luna.md:24`, especificar que antes de invocar VOICEVOX se deben poblar determinísticamente los `audioRef` de las entradas y ejemplos en `src/content/lexicon/d01..d12*.json` y `src/content/grammar/d01..d12*.json` (más los lemas base necesarios para superar el 95 % de los 646 lemas de F+N5) y regenerar los lotes con `build-content-batches.mjs --write`.
  2. Especificar en `G0` punto 2 y `D12` (`decisiones.md:382`) que `scripts/generate-audio.mjs:184-188`, tras verificar que el `.ogg` existe, tiene tamaño > 0, `sha256` válido y `transcript`/`itemId` concordantes con la tabla, debe emitir `reviews.asset = { status: 'checked', reviewer: 'scripts/generate-audio.mjs', reviewedAt, scope: 'Archivo Ogg/Opus, duración y SHA-256 verificados.' }` y `reviews.didactic = { status: 'checked', reviewer: 'scripts/validate-content-batches.mjs', reviewedAt, scope: 'Correspondencia transcript/itemId/objetivo verificada contra tabla.' }`, manteniendo `reviews.pronunciation = { status: 'pending' }` (respetando el invariante de `AGENTS.md:29`).

---

### Hallazgo 3 — Dependencias ocultas e incompatibilidades entre `G0` (`F3-T2`), `G1-A` (`level-shards`), `G1-H` (audio fuera de git) y los validadores vigentes

- **Gravedad:** `bloquea`
- **Evidencia:**
  1. **`G0` (`F3-T2`, esquema 8 sin `form`/`reading`) vs `check-lesson-payloads.mjs`, `metrics.mjs` y la UI:**
     - `docs/plan-maestro/plan-final-curso-completo.md:29` y `docs/plan-maestro/decisiones.md:107` (`D4`) ordenan omitir `form` y `reading` en los ítems de `D01`–`D12` en `catalog-index.json` y subir `schema` a `8`.
     - `scripts/check-lesson-payloads.mjs:33,78-79` falla si `runtimeIndex.schema !== 7` y exige que `['id', 'form', 'reading']` coincidan exactamente entre `catalogRuntime.items` y `fullCatalog.items` para todo ítem (los lotes previos solo pasaban porque `scripts/generate-lesson-payloads.mjs:17` los sobreescribía con el catálogo completo).
     - `scripts/metrics.mjs:42` lanza error si `catalog.schema !== 7`.
     - `src/course/overview.ts:18` (`prerequisiteDetails`) y `src/course/evidence.ts:81` leen `itemFor(objective.itemId).form` síncronamente desde `catalog-runtime.ts` sin hidratar payloads de lección; vaciar `form` deja etiquetas vacías `""` en Inicio y Mi aprendizaje.
  2. **`G1-A` (`bootCourse()` asíncrono) vs scripts de validación en Node (`vite.ssrLoadModule`):**
     - `src/course/catalog-runtime.ts:1,22` hoy inicializa `lessons`, `items`, `objectives` y `didacticUnits` en el top-level del módulo. Si `G1-A` (`plan-final-curso-completo.md:39`, `decisiones.md:315`) difiere esa carga a `await bootCourse()` invocado desde `src/main.tsx`, todos los scripts de Node (`scripts/check-course-*.mjs`, `check-lesson-payloads.mjs`, `check-profile-storage.mjs`, `simulate-learner.mjs`) que importan `/src/course/catalog-runtime.ts` o `/src/course/session.ts` verán arreglos vacíos salvo que `catalog-runtime.ts` use top-level `await` o hidrate síncronamente los shards cuando corre en Node.
  3. **`G1-A` / `G1-H` vs `media-runtime.json` y `unit-requirements.runtime.json` en `check-budget.mjs`:**
     - `src/course/media.ts:1` importa estáticamente `src/generated/media-runtime.json`, donde `scripts/generate-teaching-runtime.mjs:75` vuelca enteros todos los registros `media.kind === 'audio' && media.status === 'available'`. Con los 15.000–25.000 clips de `D12` (`decisiones.md:379`), `media-runtime.json` pesará **~3–5 MB gzip**, rompiendo el techo de `204.800 B gzip` de `scripts/check-budget.mjs:6` aunque `catalog-index` se parta en `level-shards`.
  4. **`G1-H` (determinismo SHA-256 de `ffmpeg` y ruta de assets en Vite):**
     - `plan-final-curso-completo.md:46` (`G1-H`) exige: *«Regenerar 20 clips da el mismo SHA-256»*. Pero `scripts/generate-audio.mjs:139` ejecuta `ffmpeg ... -c:a libopus -b:a 48k -vbr on -f ogg pipe:1` **sin `-bitexact` ni `-fflags +bitexact`**. El muxer Ogg de `ffmpeg` genera un `bitstream serial number` aleatorio en cada ejecución, por lo que regenerar el mismo WAV produce un SHA-256 distinto cada vez.
     - Además, `decisiones.md:382` mantiene `prototipo-ui/assets/audio/generated/` como ruta fuera de git, pero Vite en producción no copia archivos sueltos no importados de `prototipo-ui/assets/...` salvo que vivan bajo `public/` (o `prototipo-ui/public/`).
- **Cambio exacto propuesto:**
  1. En `G0` (`F3-T2`, `plan-final-curso-completo.md:29` y `D4` `decisiones.md:107`), conservar `item.form` en `catalog-index.json` (necesario para `overview.ts:18` y `evidence.ts:81`), obteniendo el ahorro al compactar tuplas de objetivos/tareas/prerrequisitos y `media-runtime.json` / `teaching-index.generated.json`, y actualizar `scripts/check-lesson-payloads.mjs:33,78` y `scripts/metrics.mjs:42` al esquema `8`.
  2. En `G1-A` (`plan-final-curso-completo.md:39` y `D10` `decisiones.md:315`), incluir también `media-runtime` y `unit-requirements.runtime` en la partición por nivel (`src/generated/level-shards/<level>-media.json` o carga bajo demanda por nivel) para no desbordar los `200 KB gzip` con 25.000 registros de audio, y especificar que en entorno Node (`import.meta.env?.SSR` / `process.versions.node`) o mediante top-level `await` `catalog-runtime.ts` hidrata todos los shards automáticamente para no romper `npm test`.
  3. En `G1-H` (`plan-final-curso-completo.md:46` y `D12` `decisiones.md:382`), añadir `-bitexact -fflags +bitexact` a los argumentos de `ffmpeg` en `scripts/generate-audio.mjs:139` y fijar la ruta de salida de los `.ogg` generados en el directorio `public/course-audio/<level>/<domainId>/<audioRef>.ogg` (servido estáticamente por Vite en dev y build, e ignorado en `.gitignore`).

---

### Hallazgo 4 — Contratos incompletos en `G1-D` (tabla `texts`), `G1-E` (`open-response`), `G1-F` (cola diaria) y `G1-J` (validador multi-nivel)

- **Gravedad:** `bloquea`
- **Evidencia:**
  1. **`G1-D` y `G1-J` vs restricciones hardcodeadas de N5 en `src/content/schema.ts` y `scripts/build-content-batches.mjs`:**
     - `src/content/schema.ts:39,77,205,281` rechaza cualquier tabla con `level !== 'N5'` (`'Fase 2 admite solo N5'`).
     - `scripts/build-content-batches.mjs:290` lanza error si una lección léxica no tiene entre `5` y `7` entradas (`entryRows.length < 5 || entryRows.length > 7`), lo que bloquea tanto los lotes de `8–10` lemas de `N3`–`N1` (`D13`, `decisiones.md:402-405`) como las lecciones de integración de `texts` (`G1-D`, `plan-final-curso-completo.md:42`).
     - `G1-D` no define qué `ObjectiveDimension` ni qué estructura de objetivos/tareas proyectan los pasajes y diálogos de `src/content/texts/*.json` para cumplir `validateTaskContract` (`src/course/catalog-runtime.ts:154-166`) y el mínimo de `≥ 2` tareas independientes por objetivo (`build-content-batches.mjs:115,127`).
  2. **`G1-E` (`open-response` con respuesta modelo y rúbrica sin revisor) vs `lesson-payload-contract.ts`:**
     - `src/course/lesson-payload-contract.ts:53-57` (`taskFromLessonPayload`) reconstruye la tarea hidratada copiando únicamente `{ ...requested, prompt: task.prompt, stimulus: task.stimulus, acceptedAnswers: task.acceptedAnswers }` y **descarta `rubricRef`** (y cualquier campo de respuesta modelo o criterios de autocomprobación) salvo que se infiera en `catalog-runtime.ts:62`. Si `G1-E` (`plan-final-curso-completo.md:43`) añade respuesta modelo y rúbrica visible al payload diferido sin ampliar `TaskPayload` y `taskFromLessonPayload`, la UI nunca recibirá la rúbrica ni el modelo al abrir la lección.
  3. **`G1-F` (cola diaria de repaso) vs `scripts/check-course-reviews.mjs` y `legacy-sin-fecha`:**
     - `src/course/reviews.ts:106` construye `available` agrupado por `unitId + lessonId` y las sesiones migradas tienen exposiciones `legacy-sin-fecha` (`src/course/eligibility.ts:28`) sin `lastExposureAt`. Si `G1-F` (`plan-final-curso-completo.md:44`) recorta `available` o `mixedAvailable` al tope diario (25 ítems) en vez de exponer un campo separado, romperá las aserciones de `scripts/check-course-reviews.mjs:39-145`.
- **Cambio exacto propuesto:**
  1. En `G1-D` y `G1-J` (`plan-final-curso-completo.md:42,48`), especificar que `src/content/schema.ts` y `scripts/build-content-batches.mjs` se parametrizan por nivel según `D13` (`level: 'F' | 'N5' | 'N4' | 'N3' | 'N2' | 'N1'`, rango léxico `5–7` en `F`/`N5`/`N4` y `8–10` en `N3`–`N1`), y que cada pasaje/diálogo de `src/content/texts/<nivel>-<dominio>.json` genera objetivos con dimensión `inferential-comprehension` (lectura) o `listening-comprehension` (diálogo con `audioRef`) con `≥ 2` tareas `independent` por pasaje.
  2. En `G1-E` (`plan-final-curso-completo.md:43`), especificar que `Task` y `TaskPayload` en `src/course/lesson-payload-contract.ts:5-11,53-57` incluyen `rubricRef?: string`, `modelAnswer?: string` y `selfCheckCriteria?: readonly string[]` en el payload diferido, manteniendo `acceptedAnswers: undefined` y `outcome: 'submitted-for-review'` en `Session v1`.
  3. En `G1-F` (`plan-final-curso-completo.md:44`), especificar que `reviewOverview` añade una propiedad `dailyQueue: ReviewGroup` (tope configurable en `src/course/review-policy.json`, por defecto `25`) sin truncar `due`, `available`, `mixedDue` ni `mixedAvailable`, y usa el orden curricular de `learningPathLessonIds` como desempate determinista cuando `lastExposureAt` sea `undefined` (`legacy-sin-fecha`).

---

### Hallazgo 5 — Causa real del bloqueo de `D01` y de la ruta `F → N5` no diagnosticada en `G0`

- **Gravedad:** `bloquea`
- **Evidencia:**
  - `docs/plan-maestro/plan-final-curso-completo.md:31,33` y `docs/plan-maestro/prompts-goal-luna.md:26`: afirman que *«"D01 bloqueada por prerequisitos/draft" debe desaparecer o explicarse con un requisito real alcanzable»*.
  - `src/course/eligibility.ts:73`: en modo `access: 'preview'`, `const publicationAllowed = options.access === 'preview' || publicationBlockedIds.length === 0`. Es decir, **el estado editorial `draft` jamás bloquea una lección en `preview`**.
  - `src/course/catalog.ts:346-354`: `learningPathLessonIds` coloca `...n5NominalBatch.learningPathLessonIds` **en la posición 0 de la ruta curricular, antes de `'demo.vowels'` y de todo Fundamentos**. Como `n5NominalBatch` exige prerrequisitos de kana y soporte que se enseñan en Fundamentos, `nextLearningStep(freshSession(), { access: 'preview' })` (`src/course/route.ts:69-81`) evalúa primero `n5NominalBatch` (bloqueada), salta a `demo.vowels`, y al llegar a `D01` (`d01-lesson-01`..`11`) se encuentra con:
    1. Tareas de `listening-comprehension` cuyos `audioRef` están ausentes o con `reviews.asset`/`didactic` en `pending` (`src/course/eligibility.ts:91-97`).
    2. Prerrequisitos de soporte (`kana-structure-retrieval` / kanjis de `f12Batch` o `n5NominalBatch`) cuyas lecciones fuente están desordenadas en `learningPathLessonIds` o cuyas tareas son solo `guided` cuando el prerrequisito exige `relation: 'independent-recall'` (`src/course/eligibility.ts:43-50`).
- **Cambio exacto propuesto:**
  - En `plan-final-curso-completo.md:31` (`G0` punto 3) y `prompts-goal-luna.md:26`, reemplazar la referencia a `"bloqueada por draft"` por las tres causas reales que debe verificar y corregir `G0`:
    1. Reordenar `learningPathLessonIds` en `src/course/catalog.ts:346-354` en orden topológico real (`demo.vowels` → hiragana → katakana → `f07`/`f12` → lotes base `N5` → `D01`–`D12` → `n4Batch`), **sin modificar el orden posicional del arreglo `lessons[]`** (cuyos primeros 162 índices están congelados por `Session v1`).
    2. Verificar en `scripts/simulate-learner.mjs` que todo objetivo referenciado en `objective.prerequisites` con `relation: 'independent-recall'` tenga al menos una tarea con `mode: 'independent'` en una lección ubicada **antes** en `learningPathLessonIds`.
    3. Conectar los `audioRef` verificados del Hallazgo 2 para que `listeningPracticeUsable(task.audioRef, 'preview')` sea `usable: true` en todas las lecciones con escucha de `F+N5`.

---

### Hallazgo 6 — Licencias y fuentes en `D11` y `D12` con brechas frente a `docs/material/licencias-y-carencias.md`, `INVENTARIO.md` y `src/course/media.ts`

- **Gravedad:** `corrige`
- **Evidencia:**
  1. **`D11` (`docs/plan-maestro/decisiones.md:341-351`) y `G1-I` (`plan-final-curso-completo.md:47`) vs `docs/material/kanji/INVENTARIO.md:20-23` y `docs/material/licencias-y-carencias.md:27-35`:**
     - `D11` asume que `inventario.json` + `JMdict_e_NG.gz` cubren limpiamente 2.378 de 2.383 kanji. Sin embargo, `INVENTARIO.md:20-23` advierte que las **1.611 relaciones extraídas de `JMdict_e_NG.gz` no tienen banda JLPT asignada** (*«No se infiere banda JLPT para esas palabras»*), que **3 enlaces de OpenJLPT (`段:一段と`, `腹:中腹`, `矢:矢鱈に`) y 4 registros sin `jmdict_id` fueron excluidos** por carecer de lectura verificada en JMdict, y que parte de las palabras suplementarias de OpenJLPT son nombres propios o compuestos raros (`licencias-y-carencias.md:31`).
  2. **`D12` (`docs/plan-maestro/decisiones.md:376-377`) vs `D5` (`decisiones.md:130`), `src/course/audio-voice-catalog.json:28-36` y `src/course/media.ts:10,27`:**
     - `D12` adopta dos voces (`VOICEVOX:四国めたん` y `VOICEVOX:青山龍星`) para todos los diálogos de `N4`–`N1`. Pero `src/course/media.ts:10,27` define `voiceId: string` y `license: string` como campos **escalares** por cada `CourseMedia`, y `scripts/generate-audio.mjs:218-231` valida que `media.production.voiceId` coincida con una única voz de `audio-voice-catalog.json` y su `licenseId` exacta (`VOICEVOX-SHIKOKU-METAN-TERMS` ≠ `VOICEVOX-AOYAMA-RYUSEI-TERMS`). Si un diálogo bivoz se guarda como un único `audioRef`, rompe `generate-audio.mjs --check`. Además, `D5` (`decisiones.md:130`) exige documentar que `VOICEVOX:青山龍星` (VirVox Project) requiere revalidación de licencia antes de cualquier publicación comercial/empresarial.
- **Cambio exacto propuesto:**
  1. En `D11` (`decisiones.md:349-358`) y `G1-I` (`plan-final-curso-completo.md:47`), especificar que `scripts/build-lexicon-pool.mjs`: (a) asigna el nivel candidato de las palabras de `JMdict_e_NG.gz` como `max(nivel de sus kanji en inventario.json)` priorizando entradas con etiquetas `ichi1`/`news1`/`nf01..nf48`, (b) filtra etiquetas `name`/`arch`/`obs`, y (c) resuelve explícitamente los 3 enlaces excluidos (`段`, `腹`, `矢`) con lemas comunes de JMdict (`階段`, `空腹`, `矢印`).
  2. En `D12` (`decisiones.md:376-385`) y `G1-D` (`plan-final-curso-completo.md:42`), especificar que en los diálogos de `texts` cada réplica/turno tiene su propio `audioRef` y `voiceId` escalar (reproducidos en secuencia por el reproductor de diálogo), manteniendo trazabilidad 1:1 de `voiceId` y `license` en `media-catalog.json`.

---

### Hallazgo 7 — Criterios no medibles o contradictorios entre la tabla de metas (§3) y los criterios de salida global (§5)

- **Gravedad:** `corrige`
- **Evidencia:**
  1. **`scripts/metrics.mjs:46-114` solo mide `N5`:** `metrics.mjs` filtra únicamente `u.id.startsWith('n5.') || u.id.startsWith('unit-d')` (`metrics.mjs:46`) e imprime conteos de `N5` y total general. No desglosa `F`, `N4`, `N3`, `N2` ni `N1`, ni cuenta pasajes de lectura/diálogos (`texts`), ni tareas `open-response`, ni tareas de escucha por nivel, por lo que los criterios de cierre de `G2`–`G7` (`plan-final-curso-completo.md:57-65,86-94`) no pueden verificarse hoy con `node scripts/metrics.mjs`.
  2. **Contradicción en el piso de patrones gramaticales (`plan-final-curso-completo.md:21,59-63,87`):** `F+N5` ya tiene `170` patrones (`153` en N5, línea 21). Sumando los pisos de `N4` (`90`), `N3` (`110`), `N2` (`130`) y `N1` (`130`) de la tabla §3 (líneas 60–63), el mínimo acumulado es **`630` patrones** (o `520` contando solo 60 de F+N5), pero §5 (línea 87) fija `Patrones ≥ 500`, por debajo de la suma de sus propias etapas.
  3. **Mínimo de kanji en `G6` (N1) indefinido (`plan-final-curso-completo.md:63,64,86`):** la tabla §3 fija para `F`–`N2` `84 + 169 + 387 + 398 = 1.038` kanji y para `G6` (N1) dice `hasta 1.345*` (un techo, no un piso), mientras que §5 (línea 86) exige `kanji en palabras ≥ 2.000 del inventario de 2.383`. Para cumplir `≥ 2.000` globales, `G6` necesita obligatoriamente un piso de **`≥ 962` kanji en N1** y un archivo declarativo donde `metrics.mjs` verifique que `kanji_enseñados + kanji_diferidos_con_motivo === 2.383`.
  4. **Disposición de `1.444` IDs editoriales `F–N1` y `160` IDs `T` sin soporte en validador (`plan-final-curso-completo.md:69,87`):** `src/course/catalog.ts:401-405` solo admite `status: 'implemented' | 'partial' | 'planned'` en `didacticUnits`, y no existe ningún registro estructurado ni comprobación en `metrics.mjs` para los 160 IDs transversales `T` ni para las disposiciones `cubierto / combinado / contextual / diferido con motivo`.
- **Cambio exacto propuesto:**
  1. En `G1-J` (`plan-final-curso-completo.md:48`), incluir la actualización de `scripts/metrics.mjs` para que imprima una tabla por nivel (`F`, `N5`, `N4`, `N3`, `N2`, `N1`, `Total`) con: lecciones, unidades, lemas únicos, kanji únicos en palabras, kanji diferidos (leídos de `src/content/kanji-deferrals.json`), patrones gramaticales, pasajes/diálogos (`texts`), % de audio disponible, tareas `open-response` y cobertura de IDs `F–N1` (`1.444`) y `T` (`160`) leída de un manifiesto `src/content/curriculum-disposition.json`.
  2. En `plan-final-curso-completo.md:63` (`G6`), cambiar `hasta 1.345*` por `≥ 962 (de 1.345*; resto en src/content/kanji-deferrals.json)`, y en `plan-final-curso-completo.md:87` elevar el piso global de patrones de `≥ 500` a `≥ 520 nuevos en tablas (≥ 630 totales incluyendo base F+N5)`.

---

### Hallazgo 8 — Tareas mal clasificadas (`S`/`M`/`L`) y sobrecarga de contexto en los prompts de `G1` y `G-NIVEL`

- **Gravedad:** `corrige`
- **Evidencia:**
  1. **`G0` clasificada como `(M)` (`docs/plan-maestro/plan-final-curso-completo.md:27`):** `G0` incluye `F3-T2` (cambio del contrato de `catalog-index.json`, `media-runtime.json` y `teaching-index.generated.json` a esquema `8` más actualización de `PERF-01`). En `docs/plan-maestro/fase-2-tareas.md:612`, `F3-T2` sola ya está clasificada como **`L`**, y en `docs/plan-maestro/reglas-de-ejecucion.md:13` todo cambio de esquema/contrato transversal con ficha de funcionalidad y `npm run build` es clase **`L`**.
  2. **10 tareas `L` (`G1-A`..`G1-J`) en un único chat (`plan-final-curso-completo.md:35-49`, `prompts-goal-luna.md:30-35`):** `prompts-goal-luna.md:32` ordena ejecutar `G1-A` a `G1-J` en un solo chat diciendo *«Todas son clase L»*. Agrupar 10 rediseños de arquitectura (carga por shards, indexación $O(1)$, IndexedDB/backups, esquema `texts`, evaluador/UI `open-response`, cola de repasos, UI multi-nivel, pipeline de audio, pool JMdict y validador multi-nivel) en una sola sesión garantiza agotamiento de contexto, contradiciendo `plan-final-curso-completo.md:99`. Además, `G1-I` (`scripts/build-lexicon-pool.mjs`, script offline que lee archivos locales y emite un JSON de candidatos sin tocar contratos de runtime) es clase **`M`**, no `L` (`reglas-de-ejecucion.md:12`).
  3. **Un nivel entero (`12–25` dominios = `130–450` lecciones) en un solo chat de `G-NIVEL` (`plan-final-curso-completo.md:107-115`, `prompts-goal-luna.md:44-51`):** redactar, validar, sintetizar audio y correr el simulador de hasta 25 dominios (`4.000` lemas en N1) excede por mucho la ventana de contexto de un único chat.
- **Cambio exacto propuesto:**
  1. En `plan-final-curso-completo.md:27`, cambiar el encabezado de `G0` de `(M)` a `(L)`.
  2. En `plan-final-curso-completo.md:35-51` y `prompts-goal-luna.md:30-35`, partir `G1` en dos chats secuenciales:
     - **`G1.1` (Motor de escala y perfil):** `G1-A` (`L`), `G1-B` (`L`), `G1-C` (`L`), `G1-F` (`L`).
     - **`G1.2` (Contratos de contenido, medios y UI):** `G1-J` (`L`), `G1-D` (`L`), `G1-E` (`L`), `G1-H` (`L`), `G1-I` (reclasificada como **`M`**), `G1-G` (`L`).
  3. En `plan-final-curso-completo.md:107-115` y `prompts-goal-luna.md:44-51` (`G-NIVEL`), especificar que cada chat de `G-NIVEL` produce `alcance-{nivel}.md` (en el primer chat del nivel) y **un tramo de 3–4 dominios**, cerrando el chat con commit limpio antes de abrir el siguiente tramo de 3–4 dominios del mismo nivel.

---

### Hallazgo 9 — Pasos que añaden proceso sin acelerar y contradicciones con `AGENTS.md` y `D6`

- **Gravedad:** `corrige`
- **Evidencia:**
  1. **Contradicción entre `AGENTS.md:13-15`, `D6` (`decisiones.md:173`) y `D9` (`decisiones.md:293-305`):**
     - `prompts-goal-luna.md:9` obliga a Luna a leer primero `AGENTS.md`. Pero `AGENTS.md:13-15` dice que el orden vigente es `docs/plan-maestro/README.md` y que la meta activa es *«N5 usable de principio a fin»*, y `D6` (`decisiones.md:173`) afirma: *«sí hay que tener al menos un dominio en `usado` antes de abrir el nivel siguiente»*. Ambas frases contradicen directamente `D9` (*producir el curso completo `F` → `N1` sin esperar a que el usuario estudie un nivel entero antes de abrir el siguiente*).
  2. **Referencia rota a «Sesión C» en `plan-final-curso-completo.md:54`:**
     - `plan-final-curso-completo.md:54` llama al paso 4 del protocolo por nivel *«auditoría Argon de muestra (Sesión C)»*, nombre heredado de `prompts-planificacion.md`, mientras que en la tabla de ejecución (`plan-final-curso-completo.md:114`) y en `prompts-goal-luna.md:60` el prompt se llama **`R-CONTENIDO`**.
  3. **Inflación documental en `G1` (`plan-final-curso-completo.md:49`, `prompts-goal-luna.md:32`):**
     - Pedir *«actualizar la ficha de funcionalidad de cada capacidad»* para 10 filas (`G1-A`..`G1-J`) lleva a crear fichas duplicadas cuando en `docs/funcionalidades/README.md` esas capacidades corresponden a **4 fichas existentes**: `carga-del-curso.md` (`G1-A`, `G1-B`, `G1-G`), `perfiles-y-compatibilidad.md` (`G1-C`), `contenido-grafo-y-repasos.md` (`G1-D`, `G1-E`, `G1-F`, `G1-I`, `G1-J`) y `audio-de-ensenanza.md` (`G1-H`).
  4. **Repetición de `simulate-learner.mjs` F→N1 y `build:ui` en cada uno de los 73 dominios (`plan-final-curso-completo.md:54`, `prompts-goal-luna.md:48`):**
     - Ejecutar el recorrido completo desde `F` hasta el nivel actual (~50.000 tareas) más `npm run build:ui` al final de cada uno de los 73 dominios repite trabajo sobre niveles ya cerrados y contradice `docs/plan-maestro/reglas-de-ejecucion.md:28` (*«No repetir una comprobación que pasó y cuyo código no cambió»*).
- **Cambio exacto propuesto:**
  1. En `G0` (`plan-final-curso-completo.md:27-33`), añadir la actualización de `AGENTS.md:13-15` (apuntando a `docs/plan-maestro/plan-final-curso-completo.md` como hoja de ruta vigente F → N1) y de `docs/plan-maestro/decisiones.md:173` (`D6`, aclarando que `D9` sustituye el requisito de tener un dominio en `usado` antes de abrir el nivel siguiente).
  2. En `plan-final-curso-completo.md:54`, cambiar `(Sesión C)` por `(prompt R-CONTENIDO en prompts-goal-luna.md)`.
  3. En `plan-final-curso-completo.md:49` y `prompts-goal-luna.md:32`, listar explícitamente las 4 fichas existentes a actualizar (`carga-del-curso.md`, `perfiles-y-compatibilidad.md`, `contenido-grafo-y-repasos.md`, `audio-de-ensenanza.md`) en lugar de una ficha por cada fila `G1-A`..`G1-J`.
  4. En `plan-final-curso-completo.md:54` y `prompts-goal-luna.md:48`, especificar que por cada dominio (o tramo de 3–4 dominios) se corre `validate-content-batches.mjs --domain {D}` y `simulate-learner.mjs --level {NIVEL}` (usando un snapshot de sesión con los niveles previos ya completados), reservando la corrida completa `F → {NIVEL}` y `npm run build:ui` para el cierre del nivel (paso 3).

---

### Hallazgo 10 — Diferir portadas a `G8` mantiene empaquetados con `eager: true` los 244 SVG con clipart de OpenMoji rechazados en `D8`

- **Gravedad:** `opcional`
- **Evidencia:**
  - `docs/plan-maestro/plan-final-curso-completo.md:22,67` (`G8`) y `docs/plan-maestro/decisiones.md:211-214,300` (`D8` y `D9`).
  - `prototipo-ui/course-art.ts:4`: carga estáticamente con `import.meta.glob('./assets/course-covers/*.svg', { eager: true, import: 'default' })` los 244 archivos SVG actuales de `prototipo-ui/assets/course-covers/`, que contienen los iconos OpenMoji/clipart rechazados por el usuario en `D8`, mientras `src/course/cover-plan.json` los mantiene en `"status": "selected"`.
- **Cambio exacto propuesto:**
  - En `G0` (o en `G1-G`), hacer que `prototipo-ui/course-art.ts` (o `src/course/cover-plan.json`) desactive la carga `eager: true` de los SVG actuales con clipart OpenMoji y muestre por defecto la tarjeta tipográfica limpia de la UI hasta que `G8` regenere las portadas tipográficas con KanjiVG.
