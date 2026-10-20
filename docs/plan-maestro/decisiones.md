# Decisiones de la Fase 1 (D1–D7)

**Fecha:** 2026-10-19 · **Estado:** decisiones aprobadas para la Fase 2 y la Fase 3 · **Autoridad:** cierra la Fase 1 de [`docs/plan-maestro/README.md`](README.md) bajo las reglas de [`reglas-de-ejecucion.md`](reglas-de-ejecucion.md).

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
  El curso N5 se cierra cuando `scripts/metrics.mjs` acredita los umbrales de D1 en estado `validado` y al menos un dominio alcanza `usado`. No se abre N4 (salvo conservar la unidad histórica `ud.n4.short-forms.verbs` ya integrada) hasta cumplir esta salida.
- **Qué la invalidaría:**
  Que al mapear los capítulos `N5.01`–`N5.27` queden subtemas pertinentes sin ningún objetivo asociado, o que tras eliminar flexiones duplicadas el léxico funcional real de N5 baje de 700 entradas.
- **Qué se verifica:**
  Salida de `node scripts/metrics.mjs` y `npm run check:course`: `lemas_unicos_n5 >= 750`, `kanji_unicos_n5 == 84`, `patrones_gramatica_n5 >= 60`, `pasajes_lectura_n5 >= 24`, `tareas_escucha_n5 >= 36`, `cobertura_audio_n5 == 100%` y los capítulos `N5.01`–`N5.27` con sus partes pertinentes en estado `implemented`. Los 84 son candidatos internos deduplicados del inventario, no un requisito oficial JLPT.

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
     - Todo el texto de enseñanza (`TeachingPlan`), `prompt`, `stimulus`, `acceptedAnswers`, `context` y `examples` vive en los payloads diferidos por lección (`src/course/lesson-payloads/*.json`). Las descripciones de Inicio/Recorrido y alcances/notas de unidad se cargan desde `unit-requirements.runtime.json`; los payloads de lección llevan verificación SHA-256.
- **Hechos comprobados, supuestos y desconocidos:**
  - *Línea base histórica, antes de F2-T1 (2026-10-19):* el build pesó **199.920 bytes gzip / 204.800** (margen: **4.880 bytes**); el desglose quedó registrado para esa corrida, no para la actual.
  - *Hecho comprobado (simulación con `zlib.gzipSync` sobre el índice real):* quitar las tareas de repaso y las cadenas repetidas de `reason`/`note` reduce `catalog-index.json` de **52.096 B gzip a 31.853 B gzip (−20.243 B gzip)**. La verificación conserva una ranura por repaso y compara con `deepStrictEqual` los primeros 162 `lesson.id` antes/después, además del orden completo de `catalogLessonIds`.
  - *Hecho comprobado al cerrar F2-T1 (2026-10-19):* `npm run build` terminó con código 0 y midió **179.646 bytes gzip / 204.800**, debajo del objetivo de 180.000 por **354 bytes** y **20.274 bytes** menos que la línea base. `check:lesson-payloads`, `check:media`, `check:course-route` y `typecheck` pasaron. QA visual/navegación real no quedó comprobada: el preview agotó dos veces su espera y CUA no expuso navegador; la guardia de ruta verifica descripciones diferidas y paridad exacta. Vite aún avisa de chunks asíncronos >500 kB y de un import dinámico ineficaz.
  - *Hecho comprobado en F2-T7 (2026-10-19):* al integrar el piloto D01 (20 palabras, 2 patrones, 3 lecciones + repaso), el build subió a **185.685 bytes gzip** (`+5.389 B` frente a `F2-T6` en `180.296 B`) porque `prerequisiteReasons` serializó cientos de cadenas generadas por par de ítems (`+818 B gzip` solo en razones) y las tareas/objetivos repitieron prefijos largos. Con la codificación por plantilla de `F2-T9` (esquema 6), el índice absorbe el piloto D01 sin superar el corte de `F2-T6` (`≤ 180.296 B gzip`).
  - *Supuesto de escala N5:* con razones por plantilla e índice esquema 6, cada dominio nuevo (10 lecciones, 55 ítems, 110 objetivos, 120 tareas) añade ≈ 1,4–1,8 KiB gzip al índice compacto, permitiendo integrar los 12 dominios y ~300 portadas dentro del techo de `204.800 B gzip`.
  - *Supuesto:* el navegador carga el payload JSON de la lección o unidad activa en < 50 ms en red local/banda ancha.
- **Alternativas:**
  1. Subir el presupuesto de `scripts/check-budget.mjs` de 200 KiB a 350 KiB.
  2. Reescribir `route.ts`, `eligibility.ts`, `overview.ts` y `session.ts` para que sean asíncronos.
- **Motivo:**
  La alternativa 1 viola la regla de conservar el límite de PERF-01; la alternativa 2 exige reconstruir el motor y los componentes React que consumen `courseOverview` y `courseRoute` de forma síncrona, lo cual está expresamente prohibido por el plan maestro.
- **Consecuencia:**
  El contrato síncrono de `catalog-runtime.ts`, el orden de las 162 lecciones y Session v1 se conservan. El criterio de salida de Fase 2 queda fijado en **≤ 180.296 bytes gzip** (cero crecimiento neto respecto a `F2-T6` tras integrar el piloto D01 y sus portadas, y ≥ 19,6 KiB por debajo de la línea base histórica de `199.920 B`), mientras que el techo absoluto durante toda la Fase 3 es **≤ 204.800 bytes gzip**.
- **Qué la invalidaría:**
  Que al avanzar la Fase 3 el peso inicial se acerque a 204.800 bytes gzip; en ese caso, los campos `form`/`reading`/`meaning`/`meanings` de los ítems de unidades en estado `blocked` o sus tuplas de tarea se omiten del índice síncrono y se hidratan desde el payload al desbloquear la unidad.
- **Qué se verifica:**
  `npm run build` (que ejecuta `node scripts/check-budget.mjs`) mide `<= 180296` bytes gzip al cerrar Fase 2 (`F2-T8`/`F2-T9`) y conserva el techo `<= 204800` bytes gzip tras cada lote de Fase 3. `npm run check:lesson-payloads`, `npm run check:reviews`, `npm run check:review-session` y la aserción posicional de los primeros 162 IDs deben pasar.

---

## D5 — Audio: motor TTS gratuito, formato, almacenamiento y estado no revisado

- **Decisión:**
  1. **Motor gratuito elegido:** **VOICEVOX Engine local (offline, gratuito, open-source bajo LGPL v3 / términos de voz)** ejecutado mediante contenedor Docker oficial (`voicevox/voicevox_engine:cpu-latest`) o binario local en `http://127.0.0.1:50021`, invocado por un script determinista `scripts/generate-audio.mjs`.
  2. **Voces fijadas:** dos voces con contraste de timbre para vocabulario y diálogos breves: **`VOICEVOX:四国めたん` (Shikoku Metan, estilo normal, `speakerId: 2`)** y **`VOICEVOX:青山龍星` (Aoyama Ryusei, estilo normal, `speakerId: 13`)**. Mostrar sus créditos en la presentación de la app y en Ajustes. Cada `source.licenseUrl` apunta a las condiciones de la biblioteca de voz aplicables: [Tohoku Zunko Project](https://zunko.jp/con_ongen_kiyaku.html) para 四国めたん y [VirVox Project](https://www.virvoxproject.com/voicevox%E3%81%AE%E5%88%A9%E7%94%A8%E8%A6%8F%E7%B4%84) para 青山龍星. Para la segunda voz se registra además el límite de su autorización relativo a participación empresarial; un cambio del uso privado individual reabre la comprobación antes de distribuir.
  3. **Entrada fonética determinista:** el generador envía a VOICEVOX la lectura en kana (`reading` o transcripción en kana con fraseo acentual) en lugar de kanji crudo cuando haya riesgo de homografía, evitando errores de lectura de kanji del sintetizador.
  4. **Formato y almacenamiento:** los WAV devueltos por VOICEVOX se transcodifican con `/usr/bin/ffmpeg` (ya instalado en el sistema) a **Opus en contenedor WebM/Ogg o MP3 mono a 24 kHz / 48 kbps** (o `.ogg` con `libopus` a 32 kbps, ≈ 8–15 KiB por palabra y ≈ 25–40 KiB por oración) bajo `prototipo-ui/assets/audio/n5/<domainId>/<mediaId>.ogg`, servidos bajo demanda (`preload="none"`) al pulsar el control de audio, sin inflar el bundle JS/CSS inicial.
  5. **Registro e invariante de estado:** cada clip registra `production: { method: "synthesized", engine: "voicevox-engine", engineVersion, voiceId, voiceVersion }`, `sha256` y atribución completa. `source.provider` será `"VOICEVOX"`; `source.workId`, `"voicevox:<voiceId>:<audioRef>"`; `source.speaker`, `"VOICEVOX:四国めたん"` o `"VOICEVOX:青山龍星"`; `source.licenseUrl` será el término de la biblioteca de voz correspondiente. `source.title`, `creator` y `recordedAt` también se completan. `license.id`, `name` y `redistribution` describen las condiciones de la voz aplicables al audio generado, no la LGPL del motor por sí sola. Los estados `checked` de `reviews.asset` y `reviews.didactic` incluyen `reviewer`, `reviewedAt` ISO y `scope` conforme a `check:media`; el generador no inventa revisiones. **`reviews.pronunciation` permanece `pending` hasta revisión humana competente.** `listening-model` mantiene su compuerta de pronunciación aprobada. Para práctica no publicada se define el propósito distinto `listening-practice-unverified`, utilizable solo en `preview` cuando archivo/procedencia son válidos y asset/didáctica tienen revisión identificada; muestra **«Audio generado (sin revisión nativa)»**. El acceso `published` lo bloquea hasta que la pronunciación esté aprobada.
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
  - *Hecho comprobado (`docs/plan-maestro/README.md §5`):* «Un lote está **hecho para producción** en `validado`; **hecho para publicar** en `revisado`. No se avanza el curso por ver `usado` en todo, pero sí hay que tener al menos un dominio en `usado` antes de abrir el nivel siguiente.»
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
  `scripts/validate-content-batches.mjs` comprueba que cada lección generada tenga entre 4 y 8 ítems introducidos, entre 8 y 16 tareas y al menos 2 tareas independientes por objetivo introducido.

---

## D8 — Portadas e iconos vectoriales progresivos por unidad y subunidad en navegación (`VIS-01` / `PORTADA-02`)

- **Decisión:**
  Garantizar que cada unidad didáctica (`DidacticUnit`) y cada subunidad/lección curricular no-repaso tenga **una portada SVG propia, simple y visualmente distinta (`640×440`, `prototipo-ui/assets/course-covers/<planId>.svg`)**, compuesta determinísticamente por `scripts/generate-course-covers.py` a partir de fuentes vectoriales libres fijadas con SHA-256 en `prototipo-ui/assets/sources/provenance.json`, progresando acorde a lo que enseña el curso:
  1. **Fuentes vectoriales autorizadas (sin generación de imágenes por IA ni relleno decorativo):**
     - **KanjiVG (`CC BY-SA 3.0`, © Ulrich Apel):** contornos de trazos (sin números de orden) para hiragana, katakana, diacríticos, dígrafos *yōon* (compuestos combinando el signo base y el signo pequeño `ゃ`/`ゅ`/`ょ` o `ャ`/`ュ`/`ョ`), partículas y los 84 kanji de N5.
     - **OpenMoji 17.0.0 (`CC BY-SA 4.0`, HfG Schwäbisch Gmünd):** iconos vectoriales simples y expresivos (animales, alimentos, bebidas, medios de transporte, edificios/lugares, objetos cotidianos, personas/familia, relojes/calendario, flechas/posiciones) para referentes léxicos y situaciones.
     - **Wikimedia Commons (`CC BY-SA 3.0` / `4.0` / `CC0`):** únicamente cuando un referente concreto enseñado no tenga icono en OpenMoji (como el caso histórico de `りす` / ardilla).
     - **Prohibido:** Open Doodles, ilustraciones genéricas no vinculadas a `itemIds` reales de la unidad/lección, o reutilizar/recolorear el mismo SVG entre unidad padre, lecciones hermanas u otras unidades.
  2. **Taxonomía visual progresiva (extensión de `cover-plan.json`, `check-semantic-covers.mjs` y `generate-course-covers.py`):**
     - **Etapa A — Filas de Kana, Dakuten/Handakuten, Katakana y Yōon (`F.01`–`F.06`):**
       - *Unidad (`kind: "unit-overview"`):* cuadrícula limpia de los signos de la fila o serie (p. ej. vocales `あ・い・う・え・お`, dakuten `が・ぎ・ぐ・げ・ご`, katakana `ア・イ・ウ・エ・オ`, *yōon* `きゃ・きゅ・きょ…`).
       - *Lección de signo/subfila (`kind: "kana-detail"`):* el signo o dígrafo foco en tamaño protagonista (`320×320`) o la subfila de 3–5 signos cuando la lección introduce una serie completa (permitiendo `kanaItemIds` de 1 a 5 signos de la lección además de `focusItemId`).
       - *Lección de aplicación (`kind: "lexical-scene"`):* 1 a 3 iconos simples de OpenMoji/Commons de las palabras reales de esa lección (animales, objetos, naturaleza).
     - **Etapa B — Moras especiales (`F.07`), partículas (`F.12`) y gramática funcional (`N5`):**
       - *Lección/unidad de estructura o partícula (`kind: "pattern-scene"` o `"unit-overview"` con `patternItemIds`/`kanaItemIds` + `wordItemIds`):* muestra en la banda superior el signo/partícula o contraste clave en KanjiVG (`っ`, `ー`, `は`, `を`, `に`, `で`, `へ`, `の`, `から`, `まで`) y en la banda inferior 1–2 iconos OpenMoji de los referentes usados en los ejemplos reales de esa lección, con etiqueta breve opcional (`labels`) cuando desambigüe función deíctica o relacional.
     - **Etapa C — Unidades y lecciones de vocabulario, kanji y situaciones (`D01`–`D12` y lotes N5 existentes):**
       - *Unidad (`kind: "unit-overview"`):* se amplía el contrato de `unit-overview` para que, cuando una unidad sea de vocabulario, kanji o gramática (sin fila nueva de kana propio), combine **1 a 3 glifos KanjiVG representativos** de la unidad en la banda superior (kanji candidatos enseñados en la unidad o signos katakana/partículas clave) con **2 a 3 iconos OpenMoji** de palabras reales de la unidad en la banda inferior. Así la portada de unidad resume visualmente el bloque y nunca coincide con las portadas de sus lecciones hijas.
       - *Lección de léxico/kanji/integración (`kind: "lexical-scene"`):* muestra **1 a 3 iconos OpenMoji** de palabras concretas introducidas en esa lección, acompañados opcionalmente por **1 glifo KanjiVG** del kanji o palabra foco de la lección (`kanaItemIds` / `kanjiItemIds`), permitiendo lecciones mixtas que enseñan palabras junto con su kanji o patrón.
  3. **Inspección visual multimodal por lote (`scripts/render-cover-sheet.mjs`):**
     - Cada vez que se generan o actualizan portadas SVG, un script ligero renderiza una hoja de contacto PNG (`output/cover-sheets/<batchId>.png`, fuera de git) mostrando cada tarjeta a escala real (`320×220` y miniatura `90×74`) en tema claro y oscuro.
     - El agente con visión (Luna xhigh) **debe abrir y ver la imagen PNG** antes de dar por buena la tarea para confirmar legibilidad, ausencia de solapamientos, contraste de trazos KanjiVG y coherencia semántica icono ↔ palabra.
- **Hechos comprobados, supuestos y desconocidos:**
  - *Hecho comprobado:* hoy solo **31 de 195 destinos** en `src/course/cover-plan.json` tienen `"status": "selected"` (las primeras 11 unidades de hiragana y 20 lecciones); los **164 destinos restantes** están en `"status": "pending"`.
  - *Hecho comprobado:* `scripts/check-semantic-covers.mjs` actualmente rechaza cualquier `unit-overview` con `wordItemIds` y cualquier `lexical-scene` en lecciones que también incluyan `kana.*` o `pattern.*`/`pat.*`, lo que bloqueaba asignar portadas a `F.07`, `F.12`, lotes N5 y `D01`–`D12`.
  - *Hecho comprobado:* `prototipo-ui/beginner-practice.tsx` ya oculta las portadas durante la recuperación independiente.
- **Alternativas:**
  1. Dejar las ~280 unidades y lecciones de Fundamentos medios y N5 en `"status": "pending"` (sin imagen en navegación).
  2. Generar ilustraciones con IA o usar iconos genéricos repetidos por unidad.
- **Motivo:**
  La alternativa 1 deja la navegación visualmente vacía tras las primeras 11 unidades; la alternativa 2 viola explícitamente los invariantes de `AGENTS.md` (una portada vectorial distinta por unidad y subunidad, vinculada por ID a contenido real y con fuente/licencia verificables).
- **Consecuencia:**
  Se amplían `check-semantic-covers.mjs` y `generate-course-covers.py` en `F2-T9`, se completan las portadas pendientes de Fundamentos/N5 base y cada lote `D01`–`D12` incluye en su tabla o plan de portadas sus iconos OpenMoji + glifos KanjiVG verificados visualmente.
- **Qué la invalidaría:**
  Que una lección abstracta carezca de referente icónico claro en OpenMoji y de glifo representativo en KanjiVG; en ese caso específico, la regla de `AGENTS.md` manda declararla `"status": "pending"` con nota justificada en lugar de poner relleno.
- **Qué se verifica:**
  `python3 scripts/generate-course-covers.py --check`, `npm run check:covers`, `npm run check:media` e inspección visual de `output/cover-sheets/<batchId>.png`.

