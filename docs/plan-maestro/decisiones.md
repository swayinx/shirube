# Decisiones de Shirube (D1–D14)

**Autoridad vigente:** [plan C00–C16](plan-final-curso-completo.md). D14 (2026-10-23) reemplaza secuencia, densidad y cierre de las decisiones anteriores; sus datos fechados siguen siendo históricos. No reabrir D1–D13 por una instrucción antigua que los llame pendientes.

## Leyenda epistémica

- **Hecho comprobado:** medido por comando en el repositorio (`npm run check:course`, `scripts/check-budget.mjs`), confirmado por el usuario en esta sesión o verificado en el documento/licencia primaria citada.
- **Supuesto:** parámetro de diseño o estimación operativa adoptada para dimensionar lotes, peso o tiempos; se corrige si falla su condición de invalidez.
- **Desconocido:** extremo legal, técnico o empírico no verificable con certeza hoy; se acota para que no bloquee ni contamine el repositorio.

---

## D1 — Meta 1 y alcance exacto de «N5 usable de principio a fin»

- **Decisión:**
  Fijar la Meta 1 («N5 usable de principio a fin») como un presupuesto editorial interno de Shirube —nunca como requisito oficial del JLPT— compuesto por:
  1. **Kana y sistema gráfico inicial (`F.01`–`F.07`, `F.12`):** 46 hiragana básicos, 46 katakana básicos, dakuten/handakuten, 33 combinaciones *yōon*, *sokuon* (`っ`/`ッ`), vocales largas, nasal moraica (`ん`/`ン`) y ortografía funcional de las partículas `は`/`へ`/`を`.
  2. **Kanji en contexto (`N5.25` integrado por dominios):** los **84 kanji candidatos de la banda N5** ya auditados en `docs/material/kanji/INVENTARIO.md` (79 de la lista de Jonathan Waller + 5 suplementarios OpenJLPT), evaluados por reconocimiento/lectura dentro de palabras reales y entrada por teclado/IME (sin exigir trazo manual en Meta 1).
  3. **Léxico deduplicado:** **750–800 entradas léxicas únicas** (`lema + lectura + sentido pedagógico`, incluyendo el vocabulario de Fundamentos sin contarlo dos veces).
  4. **Gramática y funciones:** **60–75 patrones gramaticales y funcionales** que cubran las partes pertinentes de `N5.01`–`N5.24`; `N5.25` integra los dominios, `N5.26` aporta lectura corta y `N5.27` comparación/elección. La cobertura editorial se comprueba por separado para todos los capítulos `N5.01`–`N5.27`.
  5. **Lectura corta (`N5.26`):** **24 pasajes graduados** (2 por dominio de la Fase 3, de 3 a 6 oraciones cada uno) compuestos únicamente con kana, kanji y léxico ya presentados.
  6. **Escucha (`F.08`–`F.10` receptivo + `N5` situacional):** **100 % de las entradas léxicas y ejemplos de enseñanza con clip de audio de modelo (`teaching-audio`)**, más **≥ 36 tareas de comprensión auditiva (`listening`)** distribuidas en los 12 dominios con transcripción oculta durante la recuperación.
  7. **Modalidades evaluadas en Meta 1:** `reading`, `listening`, `keyboard` y `written-production` (oración/transformación guiada e independiente por teclado). `handwriting` y `speaking` quedan declaradas como `not-applicable` o `proposed` en las unidades de N5 y no bloquean el cierre del nivel.
- **Hechos comprobados, supuestos y desconocidos:**
  - *Hecho comprobado:* `npm run check:course` registra hoy **357 ítems** (150 kana, ≈ 207 palabras/expresiones), **500 objetivos**, **162 lecciones** (105 curriculares + 57 bancos de repaso), **54 unidades** y **87 partes**; el inventario `docs/material/kanji/INVENTARIO.md` fija exactamente **84 kanji candidatos en N5**; el JLPT oficial no publica listas exhaustivas de palabras ni de kanji ([FAQ JLPT](https://www.jlpt.jp/e/faq/index.html)).
  - *Supuesto:* 750–800 unidades léxicas deduplicadas y 60–75 patrones cubren las situaciones comunicativas de `N5.01`–`N5.27` sin inflar el curso con variantes conjugadas.
  - *Desconocido:* qué porcentaje exacto de esos 750–800 lemas necesitará más de dos oportunidades de recuperación antes de estabilizarse en el uso real de la Fase 4.
- **Alternativas:**
  1. Exigir los 1.604 IDs de `F`–`N1` o las 6 modalidades (incluyendo trazo manual y habla) antes de cerrar N5.
  2. Recortar N5 a ≈ 400 palabras sin lectura corta ni escucha evaluable.
- **Motivo:**
  La alternativa 1 congela el proyecto antes de que una sola persona pueda estudiar un nivel completo; la alternativa 2 incumple los descriptores receptivos de N5 (lectura de pasajes breves y escucha cotidiana lenta) y la meta del plan maestro.
- **Consecuencia:**
  El contenido N5 queda listo para uso privado en `preview` cuando `scripts/metrics.mjs` acredita los umbrales de D1 en estado `validado`. D9 reemplaza el requisito anterior de alcanzar `usado` antes de abrir el siguiente nivel: el uso real avanza en paralelo con G3–G6 y solo se registra con intentos auténticos.
- **Qué la invalidaría:**
  Que al mapear los capítulos `N5.01`–`N5.27` queden subtemas pertinentes sin ningún objetivo asociado, o que tras eliminar flexiones duplicadas el léxico funcional real de N5 baje de 700 entradas.
- **Qué se verifica:**
  Salida de `node scripts/metrics.mjs` y `npm run check:course`: `lemas_unicos_n5 >= 750`, `kanji_unicos_n5 == 84`, `patrones_gramatica_n5 >= 60`, `pasajes_lectura_n5 >= 24`, `tareas_escucha_n5 >= 36`, `cobertura_audio_n5 == 100%` de referencias declaradas con medio disponible o motivo individual, y capítulos `N5.01`–`N5.27` con sus partes pertinentes en estado `implemented`. Los 84 son candidatos internos deduplicados del inventario, no un requisito oficial JLPT.

---

## D2 — Fuentes, licencias y régimen de uso (no comercial)

- **Decisión:**
  1. **Régimen de uso:** Shirube se desarrolla y opera como **aplicación privada y no comercial para hasta cinco personas** (confirmado por el usuario el 2026-10-19). Si en el futuro se plantea distribución pública o uso comercial, se reabre D2 antes de publicar.
  2. **Diccionario base y kanji commiteables en el repo:** usar **JMdict**, **KANJIDIC2** (EDRDG) y el derivado **OpenJLPT v0.3.0** ya presente en `docs/material/kanji/`, todos bajo **[CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/)**, conservando atribución a James William Breen / [EDRDG](https://www.edrdg.org/edrdg/licence.html) y Jonathan Waller / OpenJLPT en `src/course/catalog-sources.json` y en la vista de Ajustes. El catálogo y Ajustes muestran fecha y versión de cada snapshot: OpenJLPT/EDRDG fija JMdict y KANJIDIC2 en `2026-09-29`; el complemento oficial JMdict NG es versión 1.10, creado `2026-10-11`. Al publicar, Ajustes también advierte que no se verificó directamente la licencia primaria de Waller en tanos.co.uk.
  3. **Listas de frecuencia (BCCWJ y CEJC):** usarlas **solo como consulta offline/exploratoria** para priorizar candidatos y asignar etiquetas descriptivas de registro (`consenso-registros`, `sesgo-escrito`, `sesgo-conversacional`) de autoría propia. **Prohibido commitear en el repositorio tablas crudas, rankings numéricos, conteos o frecuencias de BCCWJ o CEJC.**
  4. **Oraciones de ejemplo y pasajes de lectura:** **100 % originales redactados para Shirube** (licencia propia del repositorio / `CC BY-SA 4.0` cuando compartan derivado con JMdict) y validados contra las reglas del lote. **No importar oraciones de Tatoeba** ni copiar textos o audios de Irodori/Marugoto.
- **Hechos comprobados, supuestos y desconocidos (con licencias exactas):**
  - *Hecho comprobado (usuario):* el uso de Shirube es privado y no comercial para ≤ 5 personas.
  - *Hecho comprobado (JMdict / KANJIDIC2):* distribuidos por EDRDG bajo **[Creative Commons Attribution-ShareAlike 4.0 International (CC BY-SA 4.0)](https://creativecommons.org/licenses/by-sa/4.0/)**, según la declaración oficial de [EDRDG Licence Statement](https://www.edrdg.org/edrdg/licence.html).
  - *Hecho comprobado (OpenJLPT):* snapshot `0d1d3410bec90bd4098a7c72de820543cb4f707c` (v0.3.0) distribuido bajo **[CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/)** (`docs/material/kanji/upstream/LICENSE`).
  - *Desconocido (listas originales de Jonathan Waller en tanos.co.uk):* OpenJLPT declara `CC BY` para las listas de Waller en su `NOTICE`, pero la verificación directa en `tanos.co.uk` dio error HTTP 502 / DNS (`docs/material/licencias-y-carencias.md`); por tanto, la versión exacta de la licencia primaria en el sitio original de Waller se registra como **`desconocido`** y ese aviso se mantiene visible en Ajustes antes de publicar.
  - *Hecho comprobado / Desconocido parcial (BCCWJ y CEJC — NINJAL):* la [BCCWJ Word List](https://clrd.ninjal.ac.jp/bccwj/en/freq-list.html) y la [CEJC-WSD Frequency Table 2024.03](https://repository.ninjal.ac.jp/records/2000167) se ofrecen gratuitamente para investigación y educación bajo términos propios de NINJAL que **prohíben redistribuir la tabla CEJC**; la licencia para redistribuir derivados en una aplicación o para uso comercial es **`desconocido`** (requiere autorización expresa de NINJAL).
  - *Hecho comprobado (Tatoeba):* el corpus de texto usa **[CC BY 2.0 FR](https://creativecommons.org/licenses/by/2.0/fr/)** por defecto según los [Términos de uso de Tatoeba §6.2](https://tatoeba.org/en/terms_of_use), pero sin garantía de revisión profesional ni homogeneidad de licencias en el audio.
  - *Desconocido (Irodori / Marugoto — Japan Foundation):* los materiales de [Irodori](https://www.irodori.jpf.go.jp/en/resources.html) se publican bajo términos propios de uso educativo de The Japan Foundation (el endpoint de términos devolvió HTTP 403 en la verificación automatizada); el permiso para reempaquetar sus textos o audios dentro del repositorio de otra aplicación es **`desconocido`**, por lo que solo se citan como referencia pedagógica documental con URL y página.
- **Alternativas:**
  1. Importar oraciones de Tatoeba (`CC BY 2.0 FR`) para ahorrar redacción de ejemplos.
  2. Commitear las tablas de frecuencia de BCCWJ/CEJC en `src/content/`.
- **Motivo:**
  Las oraciones de Tatoeba no respetan la restricción de kana/vocabulario ya presentado en cada lección de Shirube ni garantizan naturalidad revisada, y commitear tablas de CEJC infringe la prohibición de redistribución de NINJAL.
- **Consecuencia:**
  Cada fila de `src/content/lexicon/*.json` y `src/content/grammar/*.json` declara explícitamente `source` y `license` (`CC-BY-SA-4.0` para datos léxicos derivados de JMdict/KANJIDIC2 y `Shirube-Original-1.0` para ejemplos y explicaciones originales). `catalog-sources.json` y Ajustes conservan fecha/versión de los snapshots y, antes de publicar, el aviso sobre la licencia primaria no verificada de Waller. Ningún archivo del repositorio contiene conteos ni rankings de CEJC/BCCWJ.
- **Qué la invalidaría:**
  Que el usuario decida publicar comercialmente la aplicación o redistribuirla a terceros sin conservar `CC BY-SA 4.0` en los catálogos derivados de EDRDG.
- **Qué se verifica:**
  `node scripts/ validate-content-batches.mjs` comprueba que toda fila tenga `source` y `license` en la lista blanca permitida y que ningún campo contenga rankings o extractos de `CEJC`/`BCCWJ`.

---

## D3 — Esquema de la tabla de léxico y de la tabla de gramática

- **Decisión:**
  Adoptar dos contratos JSON tipados y versionados (`schema: 1`) como única fuente de verdad para todo el contenido nuevo:
  - **Tabla de léxico:** `src/content/lexicon/<domainId>.json`, donde cada fila representa exactamente un sentido pedagógico (`id` estable `word.n5.<domain>.<slug>`) con `lemma`, `reading` (hiragana/katakana), `romaji`, `meaningEs`, `acceptedMeaningsEs`, `pos`, `level` (`"N5"`), `editorialIds`, `unitId`, `lessonId`, `kanji` (lista de caracteres enseñados/expuestos), `prerequisiteItemIds`, `registerBand` (`consenso-registros` | `sesgo-escrito` | `sesgo-conversacional` | `funcional-n5`), `examples` originales (japonés segmentado + traducción), `audioRef`, `source`, `license` y `status` (`generado` | `validado` | `revisado` | `usado` + metadatos de revisión). Cada palabra de apoyo usada por un ejemplo o ejercicio se declara en `prerequisiteItemIds` o como otra fila del mismo lote.
  - **Tabla de gramática:** `src/content/grammar/<domainId>.json`, donde cada fila representa un patrón o contraste funcional (`id` estable `pat.n5.<domain>.<slug>`) con `pattern`, `reading`, `functionEs`, `structure`, `level` (`"N5"`), `editorialIds`, `unitId`, `lessonId`, `prerequisiteIds` (ítems o patrones previos), `explanationEs` (1–3 párrafos breves), `contrastNoteEs`, `examples` originales, `drills` (consigna, estímulo, `responseSpec` y `acceptedAnswers` cerradas), `audioRef`, `source`, `license` y `status`.
  El esquema JSON exacto y las tres filas de ejemplo de cada tabla se especifican en [`docs/plan-maestro/fase-2-tareas.md §1`](fase-2-tareas.md#1-esquema-json-exacto-de-las-tablas-de-léxico-y-gramática).
  `reusesCanonicalItemId` solo se permite cuando se reutiliza un `Item` con la misma `form` y `reading` y no se crean objetivos nuevos. Si el lote enseña otra grafía/lectura o añade objetivos, crea un `Item` propio y declara el ítem previo en `prerequisiteItemIds`; así los intentos y la evaluación históricos conservan su contrato.
- **Hechos comprobados, supuestos y desconocidos:**
  - *Hecho comprobado:* los lotes actuales (`n5-numbers-prices-batch.json`, `n5-time-agenda-batch.json`, `n5-counters-batch.json`, `n5-journeys-action-place-batch.json`, `n5-communication-batch.json`) usan estructuras heterogéneas y adaptadores manuales (`n5-small-batches.ts`, `n5-verb-bridge-runtime.ts`, `f12-particles-batch.ts`).
  - *Supuesto:* un único esquema de léxico y un único esquema de gramática cubren el 100 % de las necesidades de N5 sin escribir código TypeScript nuevo por lote.
  - *Desconocido:* si en N3–N1 hará falta un campo adicional de colocaciones o matices de registro; de ser así, será opcional en `schema: 1` para no romper N5.
- **Alternativas:**
  1. Seguir creando un archivo `.json` con formato ad hoc y un adaptador `.ts` por cada lote.
  2. Unificar léxico y gramática en una sola tabla genérica de «ítems».
- **Motivo:**
  La alternativa 1 es la causa raíz de la lentitud diagnosticada en el plan maestro; la alternativa 2 fuerza a meter explicaciones estructurales y transformaciones morfológicas en campos de vocabulario o viceversa.
- **Consecuencia:**
  Los lotes existentes (162 lecciones) se conservan intactos; todo lote nuevo de la Fase 2 y la Fase 3 se escribe exclusivamente en `src/content/lexicon/*.json` y `src/content/grammar/*.json`.
- **Qué la invalidaría:**
  Que un ejercicio necesario en N5 (p. ej., lectura corta o escucha situacional) requiera campos que no puedan derivarse de ambas tablas o de una sección declarativa del mismo archivo de dominio. (Se previene incluyendo `drills` tipados con modalidad `reading`/`listening`/`written-production`).
- **Qué se verifica:**
  Validación de esquema en `scripts/validate-content-batches.mjs` y compilación sin errores en `npm run typecheck`.

---

## D4 — Estrategia de carga por unidad para el presupuesto de peso (200 KiB gzip)

- **Decisión:**
  Mantener el techo estricto de **204.800 bytes gzip (200 KiB)** en la entrada inicial (`scripts/check-budget.mjs`) combinando **compactación del índice síncrono actual** y **partición diferida por unidad (`unit-shard`)**:
  1. **Liberar el margen necesario para el objetivo de F2-T1 (≤180.000 bytes gzip):**
     - Dejar de serializar las tareas de las 55 lecciones de repaso generadas (`review.unit.*` y `review.all-introduced`) y reconstruirlas en memoria en `src/course/catalog-runtime.ts` con `buildUnitReviews()`. Conservar una ranura mínima `[id, reviewForUnitIndex, reviewBank]` en la posición histórica de cada repaso; el orden de los 162 IDs y de sus tareas no cambia.
     - Mantener el orden canónico de objetivos y compactar la cobertura del repaso global por unidades excluidas, en vez de guardar sus 465 referencias de objetivo. Guardar referencias de tarea locales a la lección y derivarlas desde sus listas de ítems/objetivos; las excepciones quedan declaradas y comprobadas.
     - Internar las cadenas repetidas de `reason` en los prerrequisitos y mover notas largas, alcances y descripciones de unidad/lección a `unit-requirements.runtime.json`, importado al solicitarlas. Las listas de objetivos y referencias editoriales de unidad se derivan de la propiedad de objetivos y de sus partes.
     - Internar `publicationIssues` como índices a una tabla compartida y rehidratarlos como `string[]` en `teaching-index.ts`; `check:teaching-index` y `eligibility.ts` conservan sus mensajes.
     - Filtrar recursos `planned` de `media-runtime.json`. El runtime de imágenes conserva los campos usados para procedencia, licencia, asociación y disponibilidad; auditoría completa y relaciones de origen siguen en `media-catalog.json` para los validadores.
  2. **Partición diferida por unidad (`src/course/unit-payloads/<unitId>.json`) más allá de N5 o para detalles de unidad:**
     - El índice inicial (`catalog-index.json`, esquema 6) conserva los campos síncronos de navegación, elegibilidad y tarea, con referencias compactas y tablas compartidas; los mensajes de publicación se siguen rehidratando como `string[]`. F2-T4 añadió `audioRef` solo al final de las tuplas de tarea que lo declaran; las tareas restantes conservan seis posiciones. F2-T7 amplía las exclusiones del repaso global de unidad a objetivo para respetar dimensiones exentas dentro de unidades mixtas.
     - **Compactación de plantillas de prerrequisitos y portadas (`F2-T9`, esquema 6):** las cadenas `reason` generadas por plantilla (`Recuperar X antes de Y.`, `Presentar el significado de X antes de pedir su forma.`, `Presentar el significado escrito de X antes de recuperar su comprensión auditiva.`, `Presentar la estructura de X antes de recuperar su comprensión auditiva.`) no se almacenan como miles de literales únicos en `prerequisiteReasons`, sino como códigos de plantilla negativos (`-1`, `-2`, `-3`, `-4`) reconstruidos exactamente en `src/course/catalog-runtime.ts` a partir del ítem/objetivo fuente y destino; `prerequisiteReasons` conserva solo razones editoriales no estándar. Además, los metadatos extensos de atribución/licencia de `media-runtime.json` para portadas se separan o compactan por tabla compartida y las URLs de `prototipo-ui/course-art.ts` se resuelven sin duplicar manifiestos innecesarios en la entrada JS inicial. Esto devuelve el build con el piloto `D01` y sus portadas a **≤ 180.296 bytes gzip** (cero crecimiento neto frente a `F2-T6`).
     - **Compactación final de Fase 3 para 12 dominios y 285 portadas (`F3-T2`, esquema 8):** tras producir `D01`–`D12` (219 lecciones curriculares + 69 repasos, ~4.700 tareas, 285 portadas), el bundle inicial subió a `301.301 B gzip` por cuatro fuentes medidas: `catalog-index.json` (`108.618 B gzip` en chunk), `media-runtime.json` (`34.063 B gzip`), `teaching-index.generated.json` (`18.276 B gzip` dentro de `session-*.js`) y el mapa eager de `course-art.ts`. Para devolver la entrada a **≤ 204.800 bytes gzip** sin cambiar `Session v1`, los 162 IDs históricos ni contratos públicos, G0 conserva `form`/`reading` síncronos mientras Inicio/evidencia los consuman y aplica solo las compactaciones necesarias:
       1. **`catalog-index.json` (esquema 8):** codificar por plantilla o paquete por ítem las tareas generadas (`content.<itemId>.*`, `drill.<itemId>.*`) y sus `audioRef`s estándar; compactar aristas repetidas de `objectives` y derivar las aristas deterministas de `written-form-production`, `kana-structure-retrieval` y `listening-comprehension` desde el objetivo base del mismo ítem. Mantener los campos síncronos requeridos por navegación, elegibilidad, Inicio y evidencia.
       2. **`media-runtime.json` y `prototipo-ui/course-art.ts` (ahorro ≈ 28–32 KiB gzip):** las portadas semánticas (`cover.reference.thematic.<targetId>`) omiten del runtime los 285 hashes hexadecimales `sha256` de 64 caracteres y las notas largas `semantic.note` (que permanecen íntegros en `src/course/media-catalog.json` para `check:media` y `check:covers`); `media-runtime.json` guarda una tupla compacta por portada (`[planId, alt, itemIds, attrIdx, licIdx, urlIdx]`) y `src/course/media.ts` rehidrata `sha256: 'verified-in-catalog'` y `note` para `mediaUsable` en runtime.
       3. **`teaching-index.generated.json` (ahorro ≈ 11 KiB gzip):** compactar `plans` como tuplas `[lessonIdx, stepsCompact, reviewStatus, publicationIssueIndices]` donde `step.id` usa el sufijo relativo `~<suffix>` respecto a `teach.<lessonId>.` e `introducedObjectiveIds` almacena índices numéricos a la tabla de objetivos.
     - Todo el texto de enseñanza (`TeachingPlan`), `prompt`, `stimulus`, `acceptedAnswers`, `context` y `examples` vive en los payloads diferidos por lección (`src/course/lesson-payloads/*.json`). Las descripciones de Inicio/Recorrido y alcances/notas de unidad se cargan desde `unit-requirements.runtime.json`; los payloads de lección llevan verificación SHA-256.
- **Hechos comprobados, supuestos y desconocidos:**
  - *Línea base histórica, antes de F2-T1 (2026-10-19):* el build pesó **199.920 bytes gzip / 204.800** (margen: **4.880 bytes**); el desglose quedó registrado para esa corrida, no para la actual.
  - *Hecho comprobado (simulación con `zlib.gzipSync` sobre el índice real):* quitar las tareas de repaso y las cadenas repetidas de `reason`/`note` reduce `catalog-index.json` de **52.096 B gzip a 31.853 B gzip (−20.243 B gzip)**. La verificación conserva una ranura por repaso y compara con `deepStrictEqual` los primeros 162 `lesson.id` antes/después, además del orden completo de `catalogLessonIds`.
  - *Hecho comprobado al cerrar F2-T1 (2026-10-19):* `npm run build` terminó con código 0 y midió **179.646 bytes gzip / 204.800**, debajo del objetivo de 180.000 por **354 bytes** y **20.274 bytes** menos que la línea base. `check:lesson-payloads`, `check:media`, `check:course-route` y `typecheck` pasaron. QA visual/navegación real no quedó comprobada: el preview agotó dos veces su espera y CUA no expuso navegador; la guardia de ruta verifica descripciones diferidas y paridad exacta. Vite aún avisa de chunks asíncronos >500 kB y de un import dinámico ineficaz.
  - *Hecho comprobado en F2-T7 y F2-T9 (2026-10-19):* con la codificación por plantilla de `F2-T9` (esquema 6), el índice absorbió el piloto D01 en **180.292 bytes gzip** (`≤ 180.296 B gzip`).
  - *Hecho comprobado tras D01–D12 (2026-10-20):* al escalar a 219 lecciones curriculares, 1.011 ítems, 2.340 objetivos, 4.683 tareas independientes y 244 portadas, el bundle inicial midió **301.301 bytes gzip** (`catalog-index`: `108.618 B`, `index`: `92.465 B`, `media`: `34.063 B`, `css`: `28.728 B`, `session`: `27.062 B`, `react/runtime`: `10.365 B`). La meta G0 es ≤ `204.800 B`; no se exige compactación adicional para llegar a 195.000 B si no hace falta para pasar el techo.
  - *Supuesto:* el navegador carga el payload JSON de la lección o unidad activa en < 50 ms en red local/banda ancha.
- **Alternativas:**
  1. Subir el presupuesto de `scripts/check-budget.mjs` de 200 KiB a 350 KiB.
  2. Reescribir `route.ts`, `eligibility.ts`, `overview.ts` y `session.ts` para que sean asíncronos.
- **Motivo:**
  La alternativa 1 viola la regla de conservar el límite de PERF-01; la alternativa 2 exige reconstruir el motor y los componentes React que consumen `courseOverview` y `courseRoute` de forma síncrona, lo cual está expresamente prohibido por el plan maestro.
- **Consecuencia:**
  El contrato síncrono de `catalog-runtime.ts`, el orden de las 162 lecciones y Session v1 se conservan. El criterio de salida de Fase 2 quedó cumplido en **180.292 bytes gzip** y el cierre de Fase 3 (`F3-T2`) mantiene el techo absoluto de **≤ 204.800 bytes gzip**.
- **Qué la invalidaría:**
  Que incluso con las compactaciones medidas el peso inicial supere `204.800 bytes gzip`; compactar las tuplas restantes necesarias sin eliminar campos consumidos síncronamente por Inicio o evidencia.
- **Qué se verifica:**
  `npm run build` (que ejecuta `node scripts/check-budget.mjs`) mide `<= 204800` bytes gzip al cerrar G0. `npm run check:lesson-payloads`, `npm run check:reviews`, `npm run check:review-session`, checks de esquema 8 y la aserción posicional de los primeros 162 IDs deben pasar.

---

## D5 — Audio: motor TTS gratuito, formato, almacenamiento y estado no revisado

- **Decisión:**
  1. **Motor gratuito elegido:** **VOICEVOX Engine local (offline, gratuito, open-source bajo LGPL v3 / términos de voz)** ejecutado mediante contenedor Docker oficial (`voicevox/voicevox_engine:cpu-latest`) o binario local en `http://127.0.0.1:50021`, invocado por un script determinista `scripts/generate-audio.mjs`.
  2. **Voces fijadas:** dos voces con contraste de timbre para vocabulario y diálogos breves: **`VOICEVOX:四国めたん` (Shikoku Metan, estilo normal, `speakerId: 2`)** y **`VOICEVOX:青山龍星` (Aoyama Ryusei, estilo normal, `speakerId: 13`)**. Mostrar sus créditos en la presentación de la app y en Ajustes. Cada `source.licenseUrl` apunta a las condiciones de la biblioteca de voz aplicables: [Tohoku Zunko Project](https://zunko.jp/con_ongen_kiyaku.html) para 四国めたん y [VirVox Project](https://www.virvoxproject.com/voicevox%E3%81%AE%E5%88%A9%E7%94%A8%E8%A6%8F%E7%B4%84) para 青山龍星. Para la segunda voz se registra además el límite de su autorización relativo a participación empresarial; un cambio del uso privado individual reabre la comprobación antes de distribuir.
  3. **Entrada fonética determinista:** el generador envía a VOICEVOX la lectura en kana (`reading` o transcripción en kana con fraseo acentual) en lugar de kanji crudo cuando haya riesgo de homografía, evitando errores de lectura de kanji del sintetizador.
  4. **Formato y almacenamiento:** los WAV devueltos por VOICEVOX se transcodifican con `/usr/bin/ffmpeg` a `.ogg` con `libopus` (mono, 24 kHz, 32 kbps) bajo `public/course-audio/<level>/<domainId>/<audioRef>.ogg`, servido bajo demanda (`preload="none"`) y excluido de git; manifiesto y hash quedan en `media-catalog.json`.
  5. **Registro e invariante de estado:** cada clip registra `production: { method: "synthesized", engine: "voicevox-engine", engineVersion, voiceId, voiceVersion }`, `sha256` y atribución completa. `source.provider` será `"VOICEVOX"`; `source.workId`, `"voicevox:<voiceId>:<audioRef>"`; `source.speaker`, `"VOICEVOX:四国めたん"` o `"VOICEVOX:青山龍星"`; `source.licenseUrl` será el término de la biblioteca de voz correspondiente. `source.title`, `creator` y `recordedAt` también se completan. `license.id`, `name` y `redistribution` describen las condiciones de la voz aplicables al audio generado, no la LGPL del motor por sí sola. Tras comprobar Ogg/Opus, tamaño, SHA-256, transcripción, asociaciones `itemIds` y objetivo contra la tabla, `scripts/generate-audio.mjs` registra `reviews.asset` y `reviews.didactic` como `checked`, con el script, fecha ISO y alcance exacto de cada comprobación; esto certifica solo esa validación técnica automatizada. **`reviews.pronunciation` permanece `pending` hasta revisión humana competente.** `listening-model` mantiene su compuerta de pronunciación aprobada. Para práctica no publicada se define el propósito distinto `listening-practice-unverified`, utilizable solo en `preview` cuando archivo/procedencia son válidos y asset/didáctica tienen revisión identificada; muestra **«Audio generado (sin revisión nativa)»**. El acceso `published` lo bloquea hasta que la pronunciación esté aprobada.
- **Hechos comprobados, supuestos y desconocidos:**
  - *Hecho comprobado:* el usuario eligió «la mejor opción gratis» y confirmó uso no comercial; `/usr/bin/ffmpeg` está instalado en el entorno; `src/course/media.ts` ya define el tipo `AudioProduction` con `method: 'synthesized'`, `engine`, `voiceId` y `reviews.pronunciation`.
  - *Hecho comprobado (licencias VOICEVOX):* los [términos generales del software](https://voicevox.hiroshiba.jp/term/) exigen el crédito `VOICEVOX:[nombre de la voz]` y remiten a las condiciones de cada biblioteca. Zunko exige crédito visible también en la presentación de una app; VirVox publica condiciones propias para el audio de 青山龍星, incluido un límite de autorización para ciertos usos con participación empresarial. Se conservan las URLs primarias por voz; las reglas para representar gráficamente personajes quedan fuera mientras solo se utilice audio.
  - *Supuesto:* el acento tonal (*pitch accent*) por defecto de VOICEVOX (basado en el diccionario de Open JTalk) es suficientemente inteligible para comprensión receptiva N5 en modo `preview`, aunque puede fallar en homófonos o entonación de frase.
  - *Desconocido:* el porcentaje exacto de frases en que el fraseo prosódico de VOICEVOX requerirá ajuste manual de *accent phrases* en el JSON antes de una futura revisión nativa.
- **Alternativas:**
  1. Grabaciones sueltas de Wikimedia Commons / Lingua Libre: gratuitas (`CC BY 4.0` / `CC0`), pero solo cubren palabras aisladas y nunca cubrirán las oraciones ni pasajes propios de Shirube (se conservan las 5 vocales ya integradas).
  2. `espeak-ng` o `open_jtalk` puro (HTS): voz robótica de baja inteligibilidad.
  3. Web Speech API (`window.speechSynthesis`): depende del sistema operativo del navegador, no deja archivo ni SHA-256 auditable y cambia entre dispositivos.
- **Motivo:**
  VOICEVOX es el estándar gratuito y local de mayor inteligibilidad para japonés, produce archivos deterministas con hash SHA-256 verificable por `check:media` y encaja en el contrato `AudioProduction` ya existente en `src/course/media.ts`.
- **Consecuencia:**
  Se conserva el invariante de `AGENTS.md`: **«Audio generado no equivale a pronunciación revisada»**. Ningún audio TTS tendrá `reviews.pronunciation.status = "approved"` sin auditoría de hablante competente.
- **Qué la invalidaría:**
  Que el entorno donde se corra `scripts/generate-audio.mjs` no pueda levantar el contenedor/binario de VOICEVOX; como respaldo gratuito sin instalación pesada, el script admitirá un proveedor alternativo compatible con el mismo contrato `AudioProduction` o pregeneración offline manteniendo los `.ogg` commiteados en `prototipo-ui/assets/audio/n5/`.
- **Qué se verifica:**
  `npm run check:media`: archivo/hash/atribución/licencia válidos; revisión `checked` con revisor, fecha ISO y alcance; `listening-model` falla sin pronunciación aprobada; `listening-practice-unverified` solo es utilizable en `preview` y nunca en `published` mientras la pronunciación siga pendiente.

---

## D6 — Proceso de revisión humana sin hablante nativo disponible hoy

- **Decisión:**
  Dado que **hoy solo participa el usuario (aprendiz) y no hay hablante nativo ni docente disponible** (confirmado el 2026-10-19):
  1. **Separación estricta entre `validado`, `usado` y `revisado`:** ningún lote, fila de tabla ni audio pasará al estado **`revisado`** por revisión del propio aprendiz ni de un modelo de IA (Opus o Argon). Todo N5 se produce en **`generado` → `validado`** (listo para estudio privado en `preview`) y pasa a **`usado`** cuando el usuario registra intentos reales en la Fase 4. El estado `revisado` queda en **0 %** de forma honesta y explícita hasta que intervenga un hablante nativo o docente externo.
  2. **Mitigación de calidad antes de `validado` (doble red de seguridad no nativa):**
     - **Anclaje lexicográfico determinista:** el validador `scripts/validate-content-batches.mjs` contrasta automáticamente cada `lemma` + `reading` de la tabla de léxico contra el snapshot local de JMdict / OpenJLPT (`docs/material/kanji/`), rechazando lecturas o grafías inexistentes.
     - **Validador automático + registro de roces del usuario:** `scripts/validate-content-batches.mjs` comprueba estructura, fuentes, licencias, prerrequisitos y tareas. Las dudas que aparezcan durante el uso real se registran una vez en `docs/plan-maestro/bitacora-uso.md` en la Fase 4; no se hacen auditorías de IA recurrentes por lote.
  3. **Protocolo ligero cuando haya revisor humano (Fase 5 diferida):** el revisor externo no navegará la app pantalla por pantalla; revisará una vista tabular exportada por lote (`scripts/export-review-sheet.mjs` o directamente el JSON del lote) con un checklist de 4 puntos por fila: (a) correspondencia `lemma`–`reading`–`meaningEs`, (b) naturalidad y partícula de la oración de ejemplo, (c) ausencia de ambigüedad en `acceptedAnswers`, y (d) acento/naturalidad del audio. Al aprobar, se registra `reviewer` (nombre/identificador), `reviewedAt` (fecha ISO) y el estado pasa a `revisado`.
- **Hechos comprobados, supuestos y desconocidos:**
  - *Hecho comprobado (usuario):* no hay hablante nativo ni docente disponible ahora; el uso es privado.
  - *Hecho comprobado (`docs/plan-maestro/README.md §5`, actualizado por D9):* `validado` basta para continuar la producción privada en `preview`; `usado` requiere intentos reales y ya no es prerrequisito para abrir el siguiente nivel F–N1.
  - *Supuesto:* el cruce automático contra JMdict más ejemplos cortos sobre patrones canónicos de N5 reduce los errores graves lo suficiente para que el usuario estudie N5 con provecho en modo `preview`.
  - *Desconocido:* cuándo se incorporará un revisor nativo antes de una eventual Fase 10 (publicación).
- **Alternativas:**
  1. Bloquear toda la Fase 3 y el estudio del usuario hasta contratar a un hablante nativo.
  2. Declarar `revisado` tras pasar una auditoría de IA (Argon/Opus) o tras la lectura del propio usuario.
- **Motivo:**
  La alternativa 1 impide usar la app para aprender aunque el propio plan maestro permite producir y estudiar en estado `validado`; la alternativa 2 viola el invariante de `AGENTS.md` y del plan maestro («`revisado`: registro nominal y fecha de hablante/docente — Revisor humano»).
- **Consecuencia:**
  La Fase 3 y la Fase 4 avanzan sin bloqueo en modo `preview` (`selection-policy.json` ya tiene `"access": "preview"`). El porcentaje `% revisado` en `scripts/metrics.mjs` reportará `0 %` sin maquillarlo; la Fase 10 (publicación) sí exigirá resolver la revisión humana pendiente.
- **Qué la invalidaría:**
  Que durante la Fase 4 el usuario detecte errores frecuentes en los ejemplos generados (> 5 % de filas con ambigüedad o error); en ese caso se detiene la generación de nuevos lotes y se contrata revisión puntual para las plantillas.
- **Qué se verifica:**
  `scripts/validate-content-batches.mjs` falla si cualquier fila declara `status: "revisado"` sin `reviewer` nominal humano y `reviewedAt` válido, o si una palabra de N5 no coincide en grafía/lectura con JMdict salvo excepción documentada.

---

## D7 — Tamaño de lección, tamaño de lote y cantidad de lotes de N5

- **Decisión:**
  1. **Tamaño de lección estándar generada:**
     - **Lección de léxico/kanji:** **5 a 7 ítems nuevos** por lección → **2 pasos de enseñanza** (`TeachingStep`) y **10 a 14 tareas** (1 práctica guiada + ≥ 2 recuperaciones independientes en modalidades distintas por objetivo, cumpliendo el piso de diseño de Shirube).
     - **Lección de gramática/función:** **1 a 2 patrones** más **3 a 4 palabras de apoyo** → **2 pasos de enseñanza** y **8 a 12 tareas** (`short-answer` de estructura/transformación, significado y escucha/lectura en oración).
     - **Lección de integración (lectura corta + escucha del dominio):** **2 pasajes breves + 3 diálogos/clips de escucha** → **10 a 12 tareas** receptivas y de respuesta breve escrita.
  2. **Tamaño de lote (= 1 dominio de Fase 3):**
     - **8 a 12 lecciones por lote** (media: **9,5 lecciones/lote**), que agrupan **45 a 55 palabras nuevas**, **6 a 8 kanji N5 en contexto**, **4 a 6 patrones gramaticales**, **2 pasajes de lectura corta** y **1 banco de repaso de unidad** automático.
  3. **Cantidad total de lotes de N5 en Fase 3:**
     - **12 lotes (dominios `D01` a `D12`, ≈ 114 lecciones nuevas)**, además del **lote piloto de Fase 2 (20 palabras, 3 lecciones)** que se integra como parte inicial de `D01`.
     - Sumados al contenido ya existente en el catálogo (105 lecciones curriculares, 150 kana, ≈ 207 ítems léxicos/funcionales), los 12 lotes completan **≈ 219 lecciones curriculares**, **750–800 lemas únicos**, los **84 kanji N5**, **65+ patrones gramaticales**, **24 lecturas cortas** y **≥ 36 tareas de escucha**.
- **Hechos comprobados, supuestos y desconocidos:**
  - *Hecho comprobado:* el catálogo actual tiene 105 lecciones curriculares con 705 tareas (media actual: **6,7 tareas/lección**) y ya cubre hiragana, katakana básico parcial, *yōon*, moras especiales `F.07`, partículas `F.12`, nominal `N5.01`–`N5.02`, números/precios/tiempo/contadores `N5.05`–`N5.06`, puente verbal e inflexiones `N5.07`–`N5.08` y trayectos `N5.09`–`N5.10.1`. Faltan **≈ 550–600 lemas únicos** para llegar a 750–800 y los capítulos `N5.03`–`N5.04`, `N5.10.2`–`N5.26`.
  - *Supuesto:* 5–7 palabras por lección y 8–12 lecciones por lote mantienen cada lección completables en una sola sentada sin fatiga (sin mostrar minutos ni cronómetro en la UI) y permiten generar/validar un dominio entero en un solo commit de clase M.
  - *Desconocido:* si en la Fase 4 el usuario preferirá lecciones ligeramente más cortas (4–5 ítems) en los dominios con mayor densidad de kanji; como el generador parametriza el corte por `lessonId`, ajustarlo solo requiere cambiar el agrupamiento en la tabla.
- **Alternativas:**
  1. Mantener el ritmo anterior de 2–4 lecciones manuales por lote (requeriría > 40 lotes para terminar N5).
  2. Hacer megalotes de 30 lecciones y 200 palabras (difíciles de depurar cuando falla un prerrequisito y demasiado largos para revisar por muestra).
- **Motivo:**
  12 lotes de ≈ 9–10 lecciones minimizan el número de entregas (una línea en `continuidad-y-orden.md` por dominio) sin perder granularidad temática ni control sobre el grafo de prerrequisitos.
- **Consecuencia:**
  La Fase 3 queda acotada a exactamente 12 iteraciones repetibles (`tabla → generar → validar → muestra de ≈ 5 lecciones → commit → 1 línea en continuidad`).
- **Qué la invalidaría:**
  Que un lote de 10 lecciones tarde más de una sesión de trabajo en validarse o genere colisiones de prerrequisitos entre dominios; en ese caso se divide el dominio afectado en dos subunidades dentro del mismo esquema.
- **Qué se verifica:**
  `scripts/validate-content-batches.mjs` falla si cualquier lección generada queda fuera del rango de ítems/tareas o con menos de 2 tareas independientes por objetivo introducido.

---

## D8 — Portadas tipográficas/caligráficas limpias por unidad y subunidad en navegación (`VIS-01` / `PORTADA-02`, actualizado 2026-10-20)

- **Decisión (actualizada tras feedback visual del usuario el 2026-10-20):**
  El usuario revisó las portadas generadas con iconos vectoriales de OpenMoji/Commons y **rechazó expresamente los dibujos/clipart vectoriales**, solicitando **únicamente composiciones de letras/caracteres japoneses reales tipo placeholder pero visualmente agradables, limpias y bien proporcionadas** (como las láminas de vocales, extendidas a palabras, kanji y patrones). En consecuencia, se reemplaza todo uso de iconos OpenMoji/Commons en las portadas por **tarjetas caligráficas/tipográficas limpias (`640×440`, `prototipo-ui/assets/course-covers/<planId>.svg`)**, compuestas determinísticamente por `scripts/generate-course-covers.py` a partir de trazos **KanjiVG (`CC BY-SA 3.0`)** y especímenes tipográficos de las formas reales enseñadas en cada unidad y lección:
  1. **Fuente vectorial única y sin clipart (`KanjiVG` + composición tipográfica del ítem real):**
     - **KanjiVG (`CC BY-SA 3.0`, © Ulrich Apel):** contornos de trazos (sin números de orden) para hiragana, katakana, diacríticos, dígrafos *yōon*, partículas y kanji de las palabras o estructuras enseñadas.
     - **Prohibido usar iconos clipart (OpenMoji, Wikimedia Commons, Open Doodles) o ilustraciones por IA:** ninguna portada inserta dibujos de objetos, animales o escenas. Cada portada muestra exclusivamente los **signos, palabras o patrones japoneses reales** (`kana.*`, `word.*`, `pat.*`, `pattern.*`) de esa unidad o subunidad.
  2. **Diseño visual agradable («letras tipo placeholder agradables a la vista»):**
     - Todas las portadas usan geometría SVG limpia con `currentColor` y opacidades suaves (sin hardcodear colores hex/rgb, heredando el `coverTone` y el tema claro/oscuro de la UI):
       - **Tarjetas/celdas suaves:** cada signo o palabra se enmarca en una pastilla o tarjeta redondeada (`rx="22"`, relleno sutil `fill="currentColor" fill-opacity="0.045"`, borde fino `stroke="currentColor" stroke-opacity="0.14" stroke-width="1.5"`) con guías caligráficas sutiles en cruz (`stroke-dasharray="4 6" stroke-opacity="0.09"`) en los glifos protagonistas.
       - **Trazos KanjiVG bien proporcionados:** los trazos KanjiVG se renderizan centrados en su tarjeta con grosor armónico y `stroke-linecap="round" stroke-linejoin="round"`.
       - **Fichas de palabras y estructuras (`lexical-scene`, `pattern-scene`, `unit-overview` no-kana):** cuando el ítem es una palabra (`word.*`, p. ej. `バス`, `コーヒー`, `食べる`) o patrón (`pat.*`/`pattern.*`, p. ej. `〜てください`, `X は Y です`), se compone a partir de los trazos KanjiVG de sus caracteres japoneses (hasta 3–4 caracteres por palabra/patrón, o sus kanji/kana nucleares) dentro de tarjetas tipográficas equilibradas, acompañadas de una pastilla inferior limpia con la forma japonesa completa (`item.form`) y/o su lectura en kana (`item.reading`) cuando aporta claridad visual.
       - **Jerarquía visual clara entre Unidad y Lección:**
         - `unit-overview`: composición en mosaico equilibrado (`2×2`, `2×3` o banda superior de glifos + banda inferior de fichas de palabras/estructuras de la unidad) que resume los signos/palabras de la unidad.
         - `kana-detail`: tarjeta central protagonista (`300×300`) con retícula caligráfica para el signo/dígrafo foco y tarjetas laterales para sus signos hermanos si la lección agrupa una subfila.
         - `lexical-scene` / `pattern-scene`: 1 a 3 tarjetas escalonadas o en fila con los trazos KanjiVG de las palabras/patrones de esa lección específica, garantizando que ninguna lección comparta SVG ni composición con su unidad padre ni con otra lección.
  3. **Cobertura 100 % (`285 / 285` portadas seleccionadas):**
     - Al no depender de encontrar un dibujo externo para palabras abstractas, **las 41 unidades y lecciones que estaban en `"status": "pending"` pasan a `"status": "selected"`**, logrando **285/285 (100 %)** de portadas propias en todo el catálogo (`Fundamentos`, `N5`, `D01`–`D12` y `N4`).
  4. **Inspección visual multimodal (`scripts/render-cover-sheet.mjs`):**
     - Tras regenerar las 285 portadas, se renderiza la hoja de contacto PNG (`output/cover-sheets/*.png`, fuera de git) en tema claro y oscuro y a escala de tarjeta (`320×220`) y miniatura (`90×74`), y el agente con visión la examina para confirmar proporción, limpieza visual y ausencia de solapamientos.
- **Hechos comprobados, supuestos y desconocidos:**
  - *Hecho comprobado (feedback del usuario, 2026-10-20):* al usuario no le gustaron los iconos vectoriales de OpenMoji y pidió expresamente «solo quiero letras tipo placeholders pero a la vez un tanto agradables a la vista».
  - *Hecho comprobado:* todos los signos kana, palabras y patrones de las 285 unidades y lecciones tienen caracteres japoneses representables con trazos KanjiVG (`03040`–`030ff` y kanji N5/N4) y fichas tipográficas limpias, lo que permite cubrir `285/285` destinos con licencia uniforme `CC BY-SA 3.0` (KanjiVG).
- **Alternativas:**
  1. Mantener iconos de OpenMoji/Commons.
  2. Poner texto plano sin tarjetas ni trazos KanjiVG.
- **Motivo:**
  La alternativa 1 contradice la preferencia expresa del usuario; la alternativa 2 se ve vacía y pierde la riqueza caligráfica de KanjiVG. Combinar tarjetas redondeadas con retícula sutil y trazos KanjiVG de los caracteres reales da exactamente el aspecto de «letras tipo placeholder agradables a la vista» que pidió el usuario, igualando la estética de la tarjeta de vocales en todo el curso.
- **Consecuencia:**
  Se actualizan `scripts/generate-course-covers.py`, `scripts/check-semantic-covers.mjs`, `prototipo-ui/assets/sources/provenance.json` y `src/course/cover-plan.json` en `F3-T1` para eliminar OpenMoji/Commons de las portadas y generar las **285/285 portadas caligráficas/tipográficas**.
- **Qué la invalidaría:**
  Que algún carácter japonés usado en los ítems elegidos de `cover-plan.json` no tenga su archivo KanjiVG registrado en `provenance.json`; en ese caso `generate-course-covers.py` incorpora el SVG KanjiVG correspondiente de la colección oficial con su SHA-256.
- **Qué se verifica:**
  `python3 scripts/generate-course-covers.py --check`, `npm run check:covers`, `npm run check:media` (`285 asignadas y 0 pendientes`) e inspección visual de `output/cover-sheets/`.

---

## D9 — Alcance global F–N1 y orden de trabajo (`G0`–`G8`, decisión del usuario 2026-10-20)

- **Decisión:**
  Por petición expresa del usuario el 2026-10-20 («quiero que termines de planificar completamente toda la app, no solo F o N5, todo, los 6 niveles, que estén para usar ya, si es que hay imágenes, svg de portadas después»), se amplía el alcance activo para producir **los 6 niveles (`Fundamentos`, `N5`, `N4`, `N3`, `N2` y `N1`) completos y usables en modo `preview`** siguiendo la secuencia de etapas `G0` → `G1` → `G2` → `G3 (N4)` → `G4 (N3)` → `G5 (N2)` → `G6 (N1)` → `G7 (Integración final)` → `G8 (Portadas tipográficas finales)` definida en [`plan-final-curso-completo.md`](plan-final-curso-completo.md):
  1. **Desbloqueo inmediato (`G0`):** devolver `npm run build` a verde (`≤ 204.800 B gzip`), sintetizar el audio VOICEVOX de `F + N5` y verificar con un simulador de aprendiz (`scripts/simulate-learner.mjs`) que `F + N5` se recorre sin bloqueos.
  2. **Capacidades de escala (`G1`) antes de producir `N4`–`N1`:** construir una sola vez la partición de datos por nivel (`D10`), índices `Map` $O(1)$ en memoria, soporte de perfiles de 20.000 intentos en IndexedDB, tabla `src/content/texts/*.json` para pasajes y diálogos, autoevaluación con modelo/rúbrica para `open-response`, cola diaria de repaso y vista de recorrido plegable por niveles.
  3. **Portadas diferidas a `G8`:** la generación y selección del 100 % de las láminas tipográficas/caligráficas (`D8`) se mueve al cierre (`G8`) para no bloquear la producción ni el uso inmediato de `F`–`N1`.
- **Hechos comprobados, supuestos y desconocidos:**
  - *Hecho comprobado (usuario, 2026-10-20):* el usuario prioriza tener todo el contenido (`F` + `N5`–`N1`, lecturas, escucha, producción, repasos y UI conectada) listo para usar ya, dejando las portadas SVG para el final (`G8`).
  - *Hecho comprobado:* el temario local ya está completo para los 6 tramos (`temario-01-fundamentos.md` a `temario-05-campos-tematicos.md`: 1.444 IDs `F`–`N1` + 160 IDs `T`).
- **Alternativas:**
  1. Detener toda planificación y ejecución en N5 durante varias semanas antes de diseñar la escala N4–N1.
  2. Producir N4–N1 directamente sobre el índice monolítico actual sin hacer `G1`.
- **Motivo:**
  La alternativa 1 contradice la orden explícita del usuario; la alternativa 2 rompería el presupuesto de 200 KiB gzip y degradaría el rendimiento del navegador al llegar a ~10.000 lemas y ~50.000 tareas.
- **Consecuencia:**
  `plan-final-curso-completo.md` y `prompts-goal-luna.md` rigen la ejecución por etapas `G0`–`G8`.
- **Qué la invalidaría:**
  Que una etapa de contenido N4–N1 se intente abrir antes de pasar la puerta técnica de `G1`.
- **Qué se verifica:**
  Cumplimiento secuencial de las salidas `G0` a `G8` en `node scripts/metrics.mjs`, `node scripts/simulate-learner.mjs` y `npm run build`.

---

## D10 — Carga por nivel (`level-shards`) para el curso completo (`F`–`N1`)

- **Decisión:**
  Para escalar hasta ~10.000 lemas, ~1.400 lecciones y ~50.000 tareas sin superar los `204.800 bytes gzip` del bundle inicial de código/CSS (`scripts/check-budget.mjs`) ni reescribir las funciones síncronas del motor (`route.ts`, `eligibility.ts`, `overview.ts`, `reviews.ts`, `session.ts`):
  1. **Mantener el Esquema 8 (`F3-T2`) en `G0`** para que `F + N5` baje inmediatamente de `301.301 B` a `≤ 204.800 B gzip`.
  2. **Partir en `G1.1` los datos generados en shards por nivel (`F`, `N5`, `N4`, `N3`, `N2`, `N1`):**
     - Partir catálogo, enseñanza, medios y `unit-requirements.runtime` en shards por nivel (cada shard `≤ 150 KiB gzip`; suma de arranque F–N1 `≤ 1,2 MiB gzip`).
     - Hidratar todos los shards necesarios antes de `bootstrap()` y `decodeSession()`, también en Node; no decodificar perfiles con niveles ausentes ni cargar los niveles superiores en segundo plano. Preservar el orden posicional completo de `lessons[]` requerido por Session v1.
     - Construir mapas `Map` $O(1)$ (`itemById`, `objectiveById`, `lessonById`, `lessonIndexById`, `taskByLessonAndId`, `unitById`, `attemptsByObjective`) y mantener intactas las exportaciones síncronas del motor.
- **Hechos comprobados, supuestos y desconocidos:**
  - *Hecho comprobado:* el esquema 7 actual ocupa `108.618 B gzip` solo para `F + N5`; multiplicar por 12 el volumen de datos para llegar a N1 en un único JSON estático importado por Vite superaría los 600 KiB gzip en el bundle JS.
  - *Supuesto:* hidratar shards JSON precomprimidos antes de `createRoot` tarda `< 120 ms` en local y conserva el 100 % de las APIs síncronas del motor.
- **Alternativas:**
  1. Convertir todo el motor (`courseRoute`, `courseOverview`, `eligibilityForLesson`, `reviewOverview`) a funciones `async`.
  2. Subir el límite de `check-budget.mjs` a 1,5 MB.
- **Motivo:**
  La alternativa 1 obliga a reescribir el motor y toda la UI; la alternativa 2 oculta regresiones de tamaño en el bundle JS/CSS inicial.
- **Consecuencia:**
  El bundle JS/CSS de entrada se mantiene `≤ 204.800 B gzip` incluso con `F`–`N1` completos, y las operaciones de ruta/repaso corren en `≤ 150 ms` verificados por `scripts/check-perf.mjs`.
- **Qué la invalidaría:**
  Que `check-perf.mjs` supere los `150 ms` con 10.000 ítems y 20.000 intentos; optimizar los mapas/perfiles sin permitir decodificar una sesión contra un catálogo parcial.
- **Qué se verifica:**
  `npm run build` (`≤ 204.800 B gzip`), `node scripts/check-perf.mjs` (`≤ 150 ms`) y restauración intacta de perfiles previos a `G1`.

---

## D11 — Fuente léxica y gramatical para `N4`–`N1`

- **Decisión:**
  1. **Pool léxico determinista (`scripts/build-lexicon-pool.mjs` en `G1-I`):** generar el inventario de candidatos para `N4`, `N3`, `N2` y `N1` combinando:
     - Los **5.513 registros con kanji de OpenJLPT v0.3.0** (`docs/material/kanji/upstream/vocab/relationships.json`: N5 497, N4 481, N3 1.350, N2 1.224, N1 1.961) y las **1.611 relaciones adicionales de JMdict NG** (`docs/material/kanji/jmdict-candidatos.json`).
     - Extracción directa desde el archivo local **`docs/material/kanji/upstream/jmdict-ng/JMdict_e_NG.gz`** (EDRDG, `CC BY-SA 4.0`) para palabras en kana, adverbios, préstamos en katakana y verbos/adjetivos. Asignar banda candidata como el nivel máximo de sus kanji en `inventario.json`; priorizar etiquetas `ichi1`, `news1` y bandas `nf01`–`nf48`, excluir `name`/`arch`/`obs`, y deduplicar por `(lemma, reading)` contra niveles previos. Resolver las entradas excluidas `段`/`腹`/`矢` mediante `階段`/`空腹`/`矢印`.
  2. **Fuente gramatical y discursiva:** los capítulos de `temario-02-n5-n4.md` (`N4.01`–`N4.40`), `temario-03-n3.md` (`N3.01`–`N3.45`), `temario-04-n2-n1.md` (`N2.01`–`N2.54`, `N1.01`–`N1.52`) y `temario-05-campos-tematicos.md` (`T`).
  3. **Glosas y ejemplos:** glosas en español y oraciones/pasajes 100 % originales redactados para Shirube (`Shirube-Original-1.0`), sin copiar glosas en inglés ni frases de corpus.
- **Hechos comprobados, supuestos y desconocidos:**
  - *Hecho comprobado:* `docs/material/kanji/upstream/vocab/relationships.json` y `JMdict_e_NG.gz` (11 MB) ya están en el repositorio bajo `CC BY-SA 4.0`.
  - *Hecho comprobado:* los 5 kanji N1 sin palabra común en JMdict (`崚`, `彪`, `晟`, `舜`, `赳`, documentados en `licencias-y-carencias.md`) y otros caracteres exclusivamente antroponímicos/raros pueden diferirse con motivo sin inventar vocabulario artificial.
- **Alternativas:**
  1. Inventar listas de vocabulario de memoria desde el modelo sin anclaje en JMdict.
  2. Descargar listas de sitios web sin licencia verificada.
- **Motivo:**
  Anclar todo el pool en `OpenJLPT` + `JMdict_e_NG.gz` garantiza grafías, lecturas y categorías gramaticales reales con licencia `CC BY-SA 4.0` ya auditada.
- **Consecuencia:**
  Ninguna palabra entra en `src/content/lexicon/*.json` de `N4`–`N1` si no resuelve contra el pool local de JMdict (salvo excepción explícitamente justificada).
- **Qué la invalidaría:**
  Que un dominio temático de `temario-05` requiera un compuesto transparente no listado como entrada independiente; en ese caso se documenta su descomposición por lemas JMdict.
- **Qué se verifica:**
  `node scripts/build-lexicon-pool.mjs --check` y `node scripts/validate-content-batches.mjs`.

---

## D12 — Audio a escala y almacenamiento fuera de git (`G1-H`)

- **Decisión:**
  1. **Generación por lotes reanudable con múltiples voces de VOICEVOX:** procesar por nivel/dominio (`--level N4 --domain d01`), saltando clips cuyo archivo local exista y coincida con el `sha256` registrado. Cada turno de diálogo de `src/content/texts/*.json` lleva su propio `audioRef` y `voiceId` escalar; el reproductor los emite en secuencia y el manifiesto mantiene correspondencia 1:1 de voz/crédito por clip.
  2. **Archivos binarios de audio fuera de git; manifiesto con SHA-256 dentro de git:** guardar `.ogg` en `public/course-audio/<level>/<domainId>/<audioRef>.ogg` e ignorarlo en `.gitignore` (conservar las 5 grabaciones WAV de Wikimedia Commons ya commiteadas); `media-catalog.json` versiona `id`, `transcript`, `production` (motor, versión, `voiceId`, lectura en kana), créditos/licencia y SHA-256 exacto. FFmpeg usa `-bitexact -fflags +bitexact` para salida reproducible.
- **Hechos comprobados, supuestos y desconocidos:**
  - *Hecho comprobado:* `/usr/bin/docker` y `/usr/bin/ffmpeg` están instalados localmente; meter 300 MB de binarios `.ogg` en git degradaría el repositorio.
  - *Supuesto:* con la misma versión de contenedor `voicevox/voicevox_engine` y parámetros de síntesis, el audio se regenera localmente y `check:media` verifica su presencia y su `sha256`.
- **Alternativas:**
  1. Commitear decenas de miles de archivos `.ogg` en el historial de git.
  2. No generar audio para `N4`–`N1`.
- **Motivo:**
  Separar el binario generado (local/persistente en disco) del manifiesto versionado en git permite tener 100 % de audio usable localmente sin inflar el repositorio.
- **Consecuencia:**
  `npm run check:media` valida todos los metadatos y hashes de los audios generados en disco y distingue claramente entre «archivo local pendiente de sintetizar» y «error de integridad/hash».
- **Qué la invalidaría:**
  Que el usuario despliegue la app en un servidor estático remoto en Fase 10; en ese momento la carpeta de audio generada se sube al bucket/CDN de estáticos junto con el build de Vite.
- **Qué se verifica:**
  `node scripts/generate-audio.mjs --check` y `npm run check:media`.

---

## D13 — Tamaño de lección y de lote por nivel (`N4`–`N1`)

- **Decisión:**
  Adaptar la densidad por lección y lote al crecimiento de vocabulario de cada nivel para que el número de lotes sea manejable sin hacer lecciones interminables:
  - **N4 (`G3`):** **12 dominios** × ~62 lemas (~750 lemas nuevos, 169 kanji, 90–110 patrones, 30 pasajes, 60 tareas de escucha) → **5–7 lemas por lección de léxico** (~130 lecciones).
  - **N3 (`G4`):** **18 dominios** × ~125 lemas (~2.250 lemas nuevos, 387 kanji, 110–130 patrones, 45 pasajes, 90 tareas de escucha, ≥ 1 tarea `open-response` por dominio) → **8–10 lemas por lección de léxico** (~300 lecciones).
  - **N2 (`G5`):** **18 dominios** × ~125 lemas (~2.250 lemas nuevos, 398 kanji, 130–150 patrones, 54 pasajes, 108 tareas de escucha, ≥ 2 tareas `open-response` por dominio) → **8–10 lemas por lección de léxico** (~300 lecciones).
  - **N1 (`G6`):** **25 dominios** × ~160 lemas (~4.000 lemas nuevos, hasta 1.345 kanji útiles en palabras, 130–150 patrones, 75 pasajes, 150 tareas de escucha, ≥ 2 tareas `open-response` por dominio) → **8–10 lemas por lección de léxico** (~450 lecciones).
- **Hechos comprobados, supuestos y desconocidos:**
  - *Hecho comprobado:* mantener 5 palabras por lección en N1 exigiría 800 lecciones solo en N1; subir a 8–10 lemas por lección en N3–N1 mantiene el total del curso en ~1.400 lecciones y ~73 lotes nuevos (`12 + 18 + 18 + 25`).
  - *Supuesto:* un estudiante que ya superó N5 y N4 decodifica kana y kanji básicos con fluidez suficiente para abordar 8–10 lemas por lección en N3–N1.
- **Alternativas:**
  1. Mantener 5 palabras por lección en todos los niveles (> 2.200 lecciones totales).
  2. Meter 25–30 palabras por lección (> 60 tareas por lección).
- **Motivo:**
  8–10 lemas por lección en N3–N1 equilibra sesiones de estudio razonables (16–20 tareas) con una estructura de 18–25 dominios por nivel.
- **Consecuencia:**
  `scripts/validate-content-batches.mjs` parametriza el máximo de ítems y tareas por lección según el campo `level` (`N5`/`N4`: 4–8 ítems y 8–18 tareas; `N3`–`N1`: 6–10 ítems y 12–24 tareas).
- **Qué la invalidaría:**
  Que en la práctica de N3 las lecciones de 10 lemas resulten largas; en ese caso el generador parte cada lista de 10 lemas en dos sublecciones `a`/`b` de 5 lemas sin tocar las tablas.
- **Qué se verifica:**
  `node scripts/validate-content-batches.mjs` y `node scripts/metrics.mjs` por nivel.




## D14 — Cierre finito, acceso privado y sincronización (2026-10-23)

**Petición expresa:** rehacer el plan para terminar la aplicación, retirar documentos contradictorios, crear un chat Sol 6.1 con un goal y delegación a Luna. **Confirmación expresa del usuario:** acceso privado para hasta cinco personas desde PC/tableta/móvil, progreso sincronizado y recuperación ante cortes de red. Esto amplía el cierre; no acredita implementación.

**Decisiones técnicas adoptadas dentro de ese encargo:**

1. Sustituir G0–G8 y las colas/prompts anteriores por C00–C16 con A01–A15. Fuente de estados: `ejecucion-cierre.json`; fuente del contrato: el plan. Reutilizar evidencia vigente. No exigir Argon ni otra ratificación general tras cada tarea. Sol coordina, Luna produce/revisa piezas acotadas, máximo dos hijos por límite del entorno.
2. Resolver “usable”: curso completo con criterios de enseñanza, datos, medios y conexión conformes, entregado en URL privada. Revisión humana/pronunciación nativa/uso real conservan su etiqueta pendiente cuando no existen, según D6/D9; no bloquean por sí solos el uso privado ni se inventan. Se mantienen prácticas guiadas de habla/trazo cuando correspondan, sin calificación automática prometida.
3. Resolver D7/D13: banco de tareas y ronda visible son conceptos distintos. Rondas de hasta 12 tareas F–N4 y 16 N3–N1; objetivo léxico 5–7 (margen 4–8) y 8–10 (margen 6–10), respectivamente; 1–2 patrones nuevos por lección. ≥2 oportunidades independientes por objetivo en su modalidad. Conservación de cursores/IDs; no recortar evidencia para cumplir un máximo antiguo de tareas. Se sustituyen los rangos incompatibles de cantidad de tareas de D7/D13.
4. Resolver denominadores: cobertura semántica de los 1.604 IDs, ≥9.000 lemas únicos globales, ≥520 patrones nuevos N4–N1/≥630 totales, ≥2.000 kanji enseñados, lecturas/escuchas del plan. ≥98 % de modelos exigibles de enseñanza con audio y 100 % de escucha obligatoria; el 98 % global sustituye el 100 % de modelos N5 de D1, conservando motivo por cualquier falta. No contar solo referencias ya generadas ni sumar entradas repetidas por nivel. Cero omisiones de escucha obligatoria en la aceptación final.
5. Adoptar Workers Static Assets + API + D1; Access con lista de correos/código de un solo uso, en Zero Trust Free. **Ampliación expresa 2026-10-23: gasto cero.** La elección inicial de R2 para audio se sustituye por Static Assets autenticados: R2 tiene excesos facturables y la alerta de US$0,01 no los limita. No reactivarlo ni contratar servicios facturables por uso sin nueva orden del usuario; mantener Workers/D1 Free y el rechazo al agotar cuota. [Comprobaciones y límites](../funcionalidades/acceso-y-sincronizacion.md#restricción-de-gasto-cero--2026-10-23). Validar JWT en API; no confiar en `ctx.access` detrás de Static Assets. Sincronización por eventos inmutables/idempotentes, outbox durable, conflictos explícitos y deltas; no sobrescribir intentos con última escritura. C04/C05 concretan contrato y pruebas antes de anunciarlo.
6. Reutilizar los candidatos de Enter y cinco audios; no importar con ellos planes viejos. No repetir pruebas inmutables ni reconstruir el motor. C01 corrige infraestructura de checks, C02 familias de errores, C03 selección/memoria/escala; producción y conexión avanzan por dependencias propias.

**Qué sustituye:** orden de D9, tamaños de tareas contradictorios de D7/D13, cierre solo local y órdenes antiguas de auditorías/prompts. Conserva fuentes/licencias D2/D11, compatibilidad/carga D3/D4/D10, audio D5/D12 y portadas D8 salvo los cambios explícitos anteriores. La elección concreta de infraestructura y límites de ronda es decisión técnica de este plan, no una cita atribuida al usuario.

**Qué cierra la decisión:** plan y cola coherentes, documentos operativos antiguos retirados, encargo autosuficiente y lanzamiento verificado del coordinador. **Qué cierra el producto:** A01–A15 con evidencia sobre la versión desplegada; este cambio documental no los declara cumplidos.
