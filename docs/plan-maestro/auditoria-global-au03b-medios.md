# AU-03b — G1.2: textos, respuestas abiertas y audio

**Fecha:** 2026-10-22, America/Lima. **Clase M**, auditoría focal independiente, modo NORMAL, sin goal ni agentes nuevos. **Selección comprobada en el catálogo T3:** `codex / gpt-6.1-sol`, `reasoningEffort=max`, `serviceTier=default`. Sustituto R-GATE autorizado por el encargo/TR175; no es otro análisis de Argon.

**Dictamen: G1-D, G1-E y G1-H NO RATIFICADOS íntegramente.** La proyección actual de 70 pasajes/148 tareas concuerda con tablas, enseñanza y payloads; el envío abierto normal conserva Session v1 y queda sin nota ni repaso. La reproducción secuencial y la ocultación de modelo/transcripción funcionan en la fixture de navegador. Fallan, sin embargo, enseñanza previa, validación del outcome de una abierta, garantía de escucha completa, voces planned y selección de lotes de audio; la guardia histórica de abiertas también falla. La síntesis determinista de 20 clips desde VOICEVOX continúa **pendiente**: la prueba histórica recodificó archivos existentes.

Leídos completos [AU-01](auditoria-global-au01-g0.md), [AU-02](auditoria-global-au02-g11.md), [AU-03a](auditoria-global-au03a-g12.md) y [A1 N3](auditoria-n3-d01-d04-a219b96.md), sin correctivos/respuestas nuevos aplicados. G0/G1.1 siguen sin ratificación íntegra; AU-02 H01–H04 y AU-03a H01–H08 permanecen abiertos. **G4 NO APROBABLE; D05–D08 bloqueados.** Esta auditoría histórica no aprueba dependencias, cierra etapas ni inicia AU-03c.

## 1. Corte, procedencia y conservación

| Dato | Registro propio |
|---|---|
| Worktree / rama | `/home/chris/.t3/worktrees/shirube/t3-07230749` / `t3/07230749` |
| HEAD inicial / corte auditado | `f9edb5f4552f58d4be54ac09f0fc25f74a6bf7c1` |
| Árbol inicial / status | `54929c585e29fdd8d4997622ea1c412f35c487be`; `git status --porcelain=v1` vacío, captura `2026-10-22T09:26:44.820520Z` |
| Identidad de producto | `git diff --name-only a219b96..HEAD`: solo siete documentos. `src` = `36cb2f5d0b63576356951fa4f3849eeea78f3eff`; `scripts` = `8d32f9ac82e982b68f312ae0992f9acd4008751a`; `prototipo-ui` = `2d82170034a3c45bd4728212d7e8b5279c2b85f0` |
| Raíz compartido | `/home/chris/Projects/shirube`, mismo HEAD inicial, cero cambios tracked y ocho informes no seguidos. Rutas/SHA-256 en `T/initial.json`; preservados, sin copiar/versionar ni hacer merge/cherry-pick |
| Entorno | Linux `7.2.8-9-omarchy`, x86_64/glibc 2.44; Node `v26.8.2`, npm `11.19.1`, Vite `8.3.4`; Chromium aislado `155.0.8059.12` |
| Temporal | `T=/tmp/shirube-au03b-gyig5bo3`; `T/head` extraído mediante `git archive HEAD` |
| Modelo/modo real | `orchestrator_capabilities({search:"gpt-6.1-sol"})` confirma max/default heredados, `interactionMode=default`, `runtimeMode=full-access`. El taskId público lo conserva el padre; no se inventa desde el thread de respaldo |
| Respaldo de la tarea, según catálogo | `thread:delegated-task:command%3Amcp%3A36d0e3a2-7f9b-4fb0-b68d-702959067df8%3Adelegate-task%3Ashirube-global-au03b-media-sol-f9edb5f-r1-20261022` |
| Propiedad / cierre | Solo este informe, filas contrastadas de la matriz, estado y **una línea** de continuidad. Un único commit documental; HEAD/árbol/status finales se entregan después del commit para evitar autorreferencia |

AU-01 R1 Argon agotó cuota (`Usage Limit Reached`, reset `3 days, 12 hours`) **sin dictamen**. No se reintenta `agy`/Argon ni se les atribuye este trabajo. TR175 es la autorización local anterior citada en la matriz/AU-01: `step_index175`, `2026-10-21T06:22:40Z`, SHA-256 del contenido `a52bee678ad5010a3b3cf6ac684828be4d05d4a5cc68194213eaae28ca8a3e25`. R-GATE original leído por absoluta, sin incorporarlo: `/home/chris/Projects/shirube/docs/plan-maestro/revision-argon-g1.md`, SHA-256 `0b505a9f8e82aac6e8957269586398883ab62822df3c31035b33fc4711c34fe3`.

Lecturas: AGENTS, estado, matriz/brief AU-03b y filas D/E/H, INV-05/08/09 y DEC-D12; plan final/prompts/reglas/guía de modificaciones/protocolo de recursos; D5/D6/D12, ejecuciones G1.2/G2; cabecera y entradas pertinentes de continuidad; fichas de contenido, audio, medios, abiertas y evidencia. Se sigue la fuente hacia consumidores, sin releer todo el historial. Ponytail lite, depuración sistemática y verificación antes del cierre; ninguna fase de implementación.

El worktree carecía de dependencias/derivados/audio ignorados: **preparación del checkout, no regresión**. Se copiaron `node_modules` y los 259 derivados editoriales existentes del raíz al temporal, con lockfile idéntico, sin instalar ni regenerar. Solo `T/head/public/course-audio` enlaza los archivos locales del raíz para lectura. Mutaciones únicamente en clones de memoria o archivos temporales restaurados por bytes. No se alteran tablas, guardias, fichas, umbrales, baselines ni derivados del producto.

**V** = comprobación propia de esta ronda; **H12/H2** = declaración histórica de G1.2/G2; **AU/A1** = antecedente atribuido. Un auxiliar con código 0 puede caracterizar una aceptación indebida: se indica expresamente. Los códigos de los procesos hijos se conservan aunque el wrapper de registro termine en 0.

## 2. Contratos contrastados: dueño → consumidor → resultado

| ID / requisito | Fuente y recorrido | Resultado AU-03b / fixture y límite |
|---|---|---|
| G1-D: lectura/diálogo y ≥2 tareas | `src/content/texts/*.json` → `schema.ts:447` / `build-content-batches.mjs:484` → payload, `texts-runtime`, `catalog-runtime.ts:149` → práctica/evaluador/evidencia | **verificado estructural:** 56 lecturas/14 escuchas, 148 IDs de tarea, todos independent; lectura inferential-comprehension/reading y escucha listening-comprehension/listening. Las 112 abiertas no son 112 recuperaciones calificadas. La independencia semántica de preguntas no se deduce de dos IDs |
| G1-D/E: correspondencia de contenido | Tabla → tareas completas/payloads de 52 lecciones → `taskFromLessonPayload`/enseñanza síncrona | **verificado focal:** los 148 prompts/modelos/rúbricas/criterios/respuestas/textRef/estímulos concuerdan; los objetivos de las 112 tareas abiertas están declarados en la introducción de su lección y en el índice docente. Negativos de taskId/itemId/objectiveId/textRef/revisión ajenos rechazados por hidratación |
| G1-D: lectura larga | Proyector común → estímulo de Task → `BeginnerPractice` | **verificado como capacidad sintética:** 10.277 caracteres preservados en proyección en memoria; 8.200 caracteres renderizados íntegros, modelo oculto y cero envíos. No es contenido N1 producido, revisión semántica ni prueba de todos los tamaños/dispositivos |
| G1-D: contenido previo | `generate-text-runtime.mjs:17–31,50–55` → check:texts; requisitos declarados de patrón → enseñanza/elegibilidad | **fallido**, H01: un banco de repaso global cuenta como enseñanza anterior y no se comprueban kana/léxico/patrones del pasaje. Hay cinco pares pasaje/carácter con introducción léxica declarada posterior en el cotejo focal; no son cinco errores lingüísticos certificados |
| G1-D/H: turnos/voz/crédito | Tabla → `discoverReferences/selectedVoice` → manifiesto/voz → `textAudioRefsFor` → reproductor | **verificado en datos actuales:** 56 turnos/56 refs, 28 por voz 2/13, sin prefijos A/B hablados; todos planned con motivo y sin producción afirmada. **fallido como rechazo común**, H05: voz inexistente o dos voces para un único clip planned pasan checks |
| G1-E: envío y persistencia normales | Payload → `recordAnswer:154` → Session v1 → fake-IDB/backup → evidencia/learningFacts/learningReport/repasos | **verificado focal:** submitted-for-review, sin evaluationVersion, total 0/percent null, cero recuperación y cero tareas para esos objetivos en las seis listas de repaso examinadas. 44 objetivos abiertos distintos sin banco automático. Legacy v1 sintético sin objectiveId/presentations conserva bytes por decoder/guardado/backup |
| G1-E: negativos de evento/contrato | `validateTaskContract` fuente/runtime; `decodeSession:245` → persistencia y consumidores | Campos vacíos, acceptedAnswers incluso `[]`, idioma incompatible y claves de tarea/ítem/kind/mode/tipo de objetivo inválidos se rechazan. **fallido**, H02: outcome correct/wrong en abierta aceptado; omitted entra al porcentaje. **fallido**, H03: la guardia core histórica no alcanza sus asserts de exclusión |
| G1-D/E/H: interacción y ocultación | `beginner-practice.tsx:43,109–141,148,184` / `ListeningPracticeAudio` → registro en memoria | **verificado focal UI:** planned/error bloquean; secuencia y nueva pregunta reinician; transcript tras enviar y modelo/3 criterios tras envío abierto; sin imágenes de portada. **fallido escucha completa**, H04, al adelantar ambas pistas |
| G1-H/D12: referencias, hash, reanudación | Tablas/audio-references → `generate-audio.mjs` → archivo/manifest → `checkState`/media | **verificado focal:** 1.708 refs, 1.402 archivos/hash y 321 planned; voz determinista coincide en 1.397 síntesis existentes. Rama de pendientes distingue hash coincidente, archivo ausente, hash distinto y planned. **fallido selector level/domain**, H06; atomicidad por clip localizada, sin inyección de caídas |
| G1-H: 20 clips bitexact | `check-audio-determinism.mjs:16–44`, H12/H2 | **pendiente síntesis determinista**. Fuente e historia comprueban dos recodificaciones por clip, 10 por voz, no dos síntesis ni igualdad de la recodificación con el Ogg original. No se vuelve a recodificar por rutina |
| INV-05: revisión y publicación | Catálogos fijados → `mediaUsable`/`listeningPracticeUsable` → UI/check:media | **verificado focal**, sin elevar el compuesto global: 1.723 audios con pronunciation pending; 0 medios publicables; label TTS observado. Preview admite checked técnico, published/listening-model rechazan sin aprobaciones. Licencias/voz contrastadas con el catálogo local, sin dictamen legal global ni revisión humana |
| INV-08/09 | Plan §0/§6, AU-01 H03; sesión/evidencia/modalidades | **pendiente decisión usable/fallback**, sin rebajar audio disponible a contabilizado. **INV-09 fallido**: AU-02 H03 sigue abierto y H02/H04 añaden huecos; los positivos actuales no absuelven identidad ni linaje |

Conteos de V-CONTRACTS, por **level de la tabla texts**, distintos de la atribución de unidades/shards descrita en AU-03a:

| Banda | Lecturas | Escuchas | Tareas abiertas / cerradas de texts | Turnos |
|---|---:|---:|---:|---:|
| N5 | 24 | 1 | 48 / 3 | 4 |
| N4 | 24 | 9 | 48 / 21 | 36 |
| N3 parcial | 8 | 4 | 16 / 12 | 16 |
| **Total** | **56** | **14** | **112 / 36** | **56** |

La paridad no valida el sentido: A1 R8 conserva el modelo de `text.n3.d01.profile-note` que cambia intención `つもり` por cambio `ようになりました`, el desajuste de `passive-adverse` y la causativa fuera de muestra. Sus dos graves entre 70 filas no absuelven esos casos ni el resto de bloqueos. Se conservan como antecedentes sin reejecutar la muestra ni elevar revisión humana.

No hay tablas texts F/N2/N1 productivas en este corte; N2/N1 siguen bloqueados por dependencias, no excluidos de F–N1. No se vuelve a medir el pool, rendimiento ni cobertura curricular global. Los 24 medios planned N3/16 abiertas de A1 y los 75 refs N4 de AU-03a mantienen su alcance: ningún diálogo curricular actual de texts tiene audio disponible.

## 3. Hallazgos: causas y correcciones PROPUESTAS, sin aplicar

### AU03b-H01 — Alta: el repaso global convierte vocabulario futuro en «enseñado antes»

**Fuente:** [generate-text-runtime.mjs:18](../../scripts/generate-text-runtime.mjs#L18), [:25](../../scripts/generate-text-runtime.mjs#L25) y [:53](../../scripts/generate-text-runtime.mjs#L53). La guardia añadida por **b990ee5** recorre `payloadIndex.catalogLessonIds`, incluye reviews y registra caracteres de **todos los items del payload**, sin exigir su introducción docente ni usar la ruta didáctica. No es el mismo contrato que enseñanza previa.

**Contraejemplo actual:** el primer payload con 揺 y 私 es **`review.all-introduced`, índice 33**, con `word.n4.d09.13/揺れる` y `word.n4.d05.shiritsu/私立`. Por eso check:texts acepta [earthquake-preparation:130](../../src/content/texts/n4-d01-normas-peticiones.json#L130) y emergency-dialogue con 揺. En los planes léxicos declarados, sus lecciones están en rangos 290/291, mientras 揺れる se introduce en `batch.n4.d09.l02`, rango 370. Análogamente aparecen tres pasajes con 私 en rangos 301/312 frente a 私立 en 333. Rangos = índices de `learningPathLessonIds` actual, no evaluación semántica de todo contexto docente: los cinco casos requieren disposición, no se certifica que jamás se explicaran en una frase.

**Negativos aislados:** añadir `揺。` a `text.n5.d01.reading.01` da **check:texts 0** y se proyecta al estímulo sin rechazo. 龘, ausente de todo el catálogo, sí da **1**. El proyector exacto, en memoria, acepta además `𛀁。` (kana arcaico ausente de las tablas), `しんせき。` (primera introducción léxica declarada en N3, rango 221, frente al pasaje N5 en 108) e `いかんにかかわらず。`, sin nueva declaración de requisito. Es prueba de falta de guardia, no autoría curricular de esas frases.

**Causa compartida:** presencia en payload/repaso ≠ presentación; filtro solo Han ≠ kana, léxico y patrones disponibles. AU-01 H01 y AU-03a H07 quedan vigentes, sin repetir sus pruebas de orden generales.

**PROPUESTA:** contrastar los requisitos del pasaje/modelos con sus proveedores docentes por modalidad y ruta, excluyendo el repaso como introducción; reutilizar las declaraciones y resolutores comunes de kana/kanji. Explicitar lo que no se puede comprobar automáticamente de léxico/patrones y revisarlo, en lugar de certificar enseñanza previa desde un inventario. Añadir el negativo review.all→揺, sin excepciones por palabra ni reordenar `lessons[]` histórico.

### AU03b-H02 — Alta: una abierta puede aportar nota y recuperación tras decoder/guardado

**Fuentes:** [session.ts:245](../../src/course/session.ts#L245) valida enums y claves, pero no compatibilidad kind/outcome; [evidence.ts:71](../../src/course/evidence.ts#L71), [eligibility.ts:49](../../src/course/eligibility.ts#L49), [learning-report.ts:45](../../src/course/learning-report.ts#L45) excluyen por outcome, sin excluir el contrato abierto cuando llega otra etiqueta. ProfileState y backup delegan al decoder.

**Contraejemplo mínimo:** envío real sintético de `text.task.n5.d12.station-route.inference`, con **sus propios** lesson/task/item/objective/kind/mode válidos y `answer="これは監査用の送信です。"`. El envío normal es submitted-for-review, sin nota. Cambiar únicamente `attempt.outcome` a `correct` y el feedback activo a la misma etiqueta se acepta, guarda en fake-IDB y exporta/restaura: **1/1, 100 %** para inferential-comprehension/reading y un hecho independentRecall. `wrong` también se acepta y aporta 0/1. El assert explícito de rechazo (`node audit-open-reject.mjs`) termina en **1**, «Missing expected exception». No se cambia el objectiveId: es una brecha distinta de **AU-02 H03**, que permanece fallida.

Además, la API legítima `recordAnswer({...s,answer:''}, true, ..., openTask)` conserva omitted, pero evidencia lo cuenta como **0/1, 0 %** en una tarea sin calificación. La UI abierta examinada no ofrece botón de omisión; no se afirma que genere normalmente un acierto automático, que esos eventos existan en perfiles reales ni que la nota equivalga a revisión humana.

**PROPUESTA:** validar las combinaciones posibles de kind/outcome en la frontera común y excluir las tareas abiertas de nota/recuperación con independencia de la etiqueta recibida. Conservar omisiones/envíos/ayudas como registros honestos, sin volverlos resultados evaluados. Mantener compatibilidad de eventos v1 válidos y la objeción AU-02 H03; no migrar ni reasignar objetivos para legitimar el caso.

### AU03b-H03 — Media: la guardia histórica de abiertas muta otro catálogo

**Fuente:** [check-n2-open-response-core.mjs:19](../../scripts/check-n2-open-response-core.mjs#L19) muta Task/Objective de `catalog.ts`; [session.ts:2](../../src/course/session.ts#L2) consume `catalog-runtime.ts`. Hoy los objetos no son idénticos. La ejecución directa del checker acaba en **1, línea 39**, actual `wrong`, esperado `submitted-for-review`, antes de comprobar persistencia/evidencia/repasos.

V-CONTRACTS con la tarea/payload reales sí obtiene submitted-for-review. Por tanto, **no se atribuye al producto el fallo de ese envío normal** ni se reutiliza el verde histórico de 2026-10-18 como resultado actual. La guardia no aparece en los comandos de build/package actuales. Existe también divergencia focal de validadores: un criterio en blanco/numérico se acepta en `catalog.validateTaskContract`, se rechaza en runtime y en schema de tabla; un único criterio no vacío es permitido por Task, mientras texts exige exactamente tres. Los datos actuales sí tienen sus tres criterios, por paridad.

**PROPUESTA:** ejercer la misma frontera y objetos que usa el consumidor, con tarea/payload válidos, positivos y negativos de H02. Compartir las reglas de contrato aplicables entre fuente/runtime sin confundir el contrato general de Task con los tres criterios de texts. Corregir la fixture/guardia bajo otro encargo; esta auditoría no la parchea.

### AU03b-H04 — Alta: ended no demuestra reproducción completa

**Fuente:** [listening-practice-audio.tsx:34](../../prototipo-ui/listening-practice-audio.tsx#L34) avanza por ended y llama onEnded al llegar al último turno; [beginner-practice.tsx:47](../../prototipo-ui/beginner-practice.tsx#L47) usa ese callback para habilitar respuesta. El parche **b990ee5** corrige el corte prematuro del C6 original; no comprueba qué fragmentos se reprodujeron.

**Contraejemplo de navegador, con eventos reales, sin despachar ended artificialmente:** fixture de dos voces con los clips locales existentes `audio.modelo.palabra.ao` (2/四国めたん, あお) y `audio.modelo.palabra.koe` (13/青山龍星, こえ). Adelantar `currentTime` al final de cada pista produce ended y habilita el input tras reproducir **0,042484 de 0,571833 s** y **0,030000 de 0,689167 s**, según `HTMLMediaElement.played`. No se escuchó el pasaje completo. Los tiempos solo describen segmentos de la prueba; no son calificación por velocidad ni umbral nuevo del alumno.

Los controles positivos sí verifican orden 2→13, input bloqueado al terminar solo el primer clip, nueva pregunta con los mismos tracks empezando en 0, error de pista bloqueante y transcript solo después de enviar. Los clips de la fixture **no representan el diálogo D12** y no acreditan su pronunciación ni disponibilidad.

**PROPUESTA:** hacer que la compuerta común de reproducción compruebe la finalización efectiva de todos los segmentos exigidos, también ante seeking/replay/error/cambio de tarea; conservar teclado y mouse, sin cronómetro ni nota por tiempo. Añadir el negativo de adelantar al final y conservar la secuencia corregida por C6. No se implementa aquí.

### AU03b-H05 — Media: las voces planned no se resuelven ni son unívocas en los checks

**Fuentes:** [schema.ts:499](../../src/content/schema.ts#L499) exige string; [generate-text-runtime.mjs:79](../../scripts/generate-text-runtime.mjs#L79) comprueba voz/crédito solo si available; [generate-audio.mjs:203](../../scripts/generate-audio.mjs#L203) rechaza voz inexistente/múltiple en selectedVoice, pero [checkState:320](../../scripts/generate-audio.mjs#L320) no lo invoca para las referencias planned.

**Dos negativos completos, restaurados:** en `text.n5.d12.directions-dialogue`, (a) primer turno con `voiceId:"999"`; (b) segundo turno con el mismo audioRef/audioText/transcript del primero, pero voz 2 frente a 13. Se actualiza solo la proyección estrecha ref/voz de la fixture para no confundir metadatos inválidos con runtime obsoleto. **check:texts y generate-audio --check dan 0 en ambos casos**. El schema también acepta la voz 999; las claves ausentes/voz array sí se rechazan. No se sintetiza nada.

El caso (b) conserva dos voces en el pasaje, pero un único clip tiene dos voces declaradas: rompe 1:1. El caso (a) no tiene términos/crédito resolubles. No es defecto por dejar licencia/producción vacías en planned: ese estado vacío es correcto. Los 56 turnos actuales sí usan voces 2/13 válidas y todos sus medios planned conservan motivo, sin archivo/hash/producción falsos.

**PROPUESTA:** resolver y exigir voz única contra el catálogo dueño en la comprobación de referencias, antes de sintetizar y también en planned; mantener separadas intención de voz y producción efectuada. Los términos del activo solo se afirman cuando corresponde. No rellenar licencias o producción para obtener un verde.

### AU03b-H06 — Media: D12 documenta lotes level/domain que la CLI no admite

**Contrato:** [D12](decisiones.md#d12--audio-a-escala-y-almacenamiento-fuera-de-git-g1-h) pide procesar por nivel/dominio (`--level N4 --domain d01`). **Fuente:** [generate-audio.mjs:379](../../scripts/generate-audio.mjs#L379) solo admite `--check`; la generación recorre el inventario completo y selecciona pendientes por hash/estado.

**Contraejemplo de solo lectura:** `node scripts/generate-audio.mjs --check --level N4 --domain n4-d01-normas-peticiones` da **1**, `Uso: npm run generate:audio [-- --check]`, antes de leer tablas/contactar motor. La reanudación global por hash sí existe; no equivale a selección de lote por nivel/dominio. El rechazo de argumentos procede del generador original `3dd85ee`, sin soporte posterior para este contrato de escala.

**PROPUESTA:** implementar la selección en el dueño de referencias/lote preservando los demás recursos y los hashes coincidentes, con negativos para ámbitos inválidos y comprobación del alcance. No producir audio ni modificar D12 para declarar cumplido un selector ausente desde esta entrega.

## 4. Audio: activos, revisiones, derechos y alcance de los checks

V-AUDIO/medios examinan los archivos existentes del raíz, no la disponibilidad de un checkout nuevo: **1.402 audios presentes/hash exacto = 1.397 Ogg TTS + cinco WAV fuente; 321 audios planned**. Son 1.723 audios de 1.998 medios totales; check:media informa 1.677 archivos presentes y **0 publicables**. El plan/umbral G0 614/646 sigue siendo el alcance histórico corroborado por AU-01, no un nuevo porcentaje de audio F–N1 calculado aquí.

La compactación de [generate-teaching-runtime.mjs:133](../../scripts/generate-teaching-runtime.mjs#L133) solo usa tuplas cuando los metadatos coinciden con su contrato; `media.ts` las rehidrata desde las tablas dueñas. V-MEDIA-PARITY coteja los **1.723 audios** canónicos/runtime: estado, archivo/MIME, transcript, itemIds, idioma/sistema, producción/versiones, licencia, créditos y estados de revisión, sin diferencias. Las 1.397 síntesis disponibles permiten escucha preview y rechazan published; los 321 planned rechazan ambos. Los cinco WAV fuente conservan un propósito distinto y no quedan habilitados como escucha evaluable por tener archivo. El hash físico se comprueba en el catálogo/CLI; no se transporta ni recalcula como garantía en el cliente.

Las síntesis existentes tienen engineVersion `0.25.2`, 705 clips de voz 2 y 692 de 13; estilos/UUID quedan en voiceVersion. La selección por SHA-256 del audioRef coincide en **1.397/1.397**; los turnos con voz explícita la declaran en tabla. Archivos en `public/course-audio/<level>/<domainId>/`, cero versionados allí y ruta ignorada; los cinco WAV de fuente siguen versionados. `synthesize` escribe/renombra el Ogg y `saveCatalog` escribe/renombra el manifiesto **por clip**; no hay transacción atómica conjunta archivo+catálogo ni prueba de caída durante ambos renames en esta ronda.

| Negativo aislado | Resultado del dueño y distinción |
|---|---|
| Archivo absent / hash erróneo | checkState y validateCourseMedia rechazan por mensajes diferentes; ambos quedan fuera de present |
| Referencia ausente / transcript ausente | checkState identifica falta del medio vs desacuerdo transcript; media runtime distingue `undefined` de ID desconocido y bloquea. `mediaFor` desconocido lanza RangeError |
| Voz/crédito/licencia de un TTS disponible alterados | checkState rechaza contra audio-voice-catalog; el checker genérico de medios no resuelve por sí solo todos los términos de una voz. Licencia/transcript vacíos también bloquean preview |
| Planned con producción pero sin file/hash/MIME | checkState rechaza producción afirmada; validateCourseMedia genérico lo acepta. La combinación de guardias es más fuerte que cada una, sin inventar un archivo |
| Asset/didactic pending o not-required | La práctica no verificada queda bloqueada; checked técnico identificado permite preview, nunca aprueba pronunciación |
| Listening-model sin aprobación / published | Bloqueados. Los 1.723 audios mantienen pronunciation pending; ninguna comprobación genera una aprobación |
| task.textRef inexistente | La hidratación rechaza discordancia respecto al payload; el validador genérico de referencias de medios no resuelve textRef por sí solo. Elegibilidad bloquea al no encontrar pistas |

V-RESUME extrae **sin modificar** la rama de selección de pendientes de main: hash exacto → `[]`; archivo ausente/hash distinto/planned → referencia pendiente. No se llama synthesize, ffmpeg, Docker, VOICEVOX ni red. La reanudación física frente a fallos de disco y el determinismo del motor quedan pendientes.

D5/AUDIO-01 y `audio-voice-catalog.json` fijan crédito `VOICEVOX:四国めたん`/`VOICEVOX:青山龍星`, creador y términos por biblioteca, distintos de la licencia del motor. Se cotejan esos campos locales en los 1.397 TTS y las URLs/términos declarados de ambos. La restricción de participación empresarial de 青山龍星 se conserva; no se infiere autorización de distribución futura. Los cinco WAV mantienen su procedencia/licencia local documentada (cuatro CC BY 4.0 y uno CC0). **Sin browsing, descargas ni revalidación legal externa**: el encargo comprueba manifiestos fijados, no una cadena universal de derechos ni calidad lingüística.

`check:audio-determinism` histórico verifica SHA del Ogg fuente, lo decodifica a WAV y compara dos nuevas codificaciones ffmpeg `-bitexact -fflags +bitexact` de ese mismo WAV. No contacta el motor ni afirma que los nuevos Ogg igualen el hash del Ogg fuente. H12/H2 conservan esa prueba **histórica**; no se la vuelve a ejecutar ni se la convierte en 20 nuevas síntesis.

## 5. Navegador: interacción propia y límites

Primero T3 `preview_status`: unavailable, sin tab. `preview_open` creó una pestaña **Incognito** y la navegación a la fixture funcionó; **dos** `preview_snapshot` en el mismo paso devolvieron literalmente **`Preview automation snapshot timed out after 15000ms.`**. Se siguió el fallback autorizado a Playwright/Chromium instalado localmente, con browser/context nuevos y sin perfil persistente; no se descargó un navegador ni se cargaron skills de UI. Pestaña T3 y servidor propio cerrados después de verificar.

Único servidor necesario: `127.0.0.1:5193`, desde `T/head/serve-audit.mjs`, sin ejecutar npm dev/generadores/builds. La fixture importa **los componentes originales** y tareas/payload D12; replica el dispatch síncrono de `use-profile-session.ts:117–124`, omitiendo bootstrap/cola/guardado. Sesiones solo en memoria. Para comprobar secuencia, sustituye únicamente los turnos de la fixture por las dos grabaciones disponibles あお/こえ con sus créditos verdaderos; no marca disponibles los cuatro clips D12 ni altera el manifiesto.

| Recorrido | Evidencia propia |
|---|---|
| D12 planned | Sin audio ofrecido, input/botones bloqueados, sin transcript/modelo/portada |
| Dos voces, botón de pasaje | Ambos ended reales en orden; primer ended conserva bloqueo, último habilita. Crédito/label TTS presentes |
| Control nativo / nueva pregunta | `HTMLMediaElement.play()` recorre el mismo manejador real; la tarea siguiente con los mismos tracks comienza de nuevo y bloquea hasta acabar. No se afirma una prueba física de todas las teclas del control nativo |
| Envío escucha / abierta | Transcript aparece tras enviar escucha; abierta muestra su respuesta, modelo y tres criterios solo tras enviar. Session v1/submitted-for-review, sin evaluationVersion; dos flujos separados |
| Seeking / fallo | Seeking salta la mayor parte y habilita indebidamente, H04. Abort de la segunda pista conserva bloqueo y muestra error |
| Recarga / almacenamiento | Cero intentos tras recarga, localStorage vacío y cero bases IndexedDB. No se llama al store real de aprendizaje. Las fechas de los eventos sintéticos son las de su ejecución, no datos de alumnos |

La corrida final tiene **0 errores de página**; el request abortado es el negativo esperado. No se reproduce la QA general de niveles, accesibilidad, foco/IME físico, Safari/Firefox, lectores o dispositivos; corresponde a AU-03c. Tampoco se reproduce el flujo integral de perfil/cola de producción. La ausencia de modelos/portadas se verifica en práctica de la fixture y se localiza en el consumidor; no certifica todas las pantallas de la app.

Errores de preparación excluidos: primera comparación de roundtrip incluía propiedades JS undefined que JSON omite; primer auxiliar de audio omitió enlazar reference.objective como hace main; un auxiliar de repaso trató mixedDue/mixedAvailable como arrays y son grupos opcionales; la primera fixture con dispatch React diferido provocó currentTarget null, mientras el consumidor real ejecuta el updater síncronamente. Se corrigieron **solo auxiliares temporales**, no producto. Sus primeros códigos 1 se conservan en logs; no son arreglos aplicados ni un bloqueo de producción atribuido a esos intentos.

## 6. R-GATE original: aplicación → commit → prueba → hueco

| Hallazgo original | Respuesta localizada | Comprobación de esta ronda | Disposición |
|---|---|---|---|
| B3, simulador rechaza abiertas/ignora nivel | **b990ee5** añade --level acumulado, verifica modelo/rúbrica/3 criterios y usa recordAnswer → submitted-for-review, sin implementar el scoring/recordOpenResponse sugerido en EXT. A1 corrigió después snapshot previo N3 | Diff + V-CONTRACTS/V-STORAGE/V-OPEN-REVIEW comprueban el contrato abierto real. Simulaciones AU-01/A1 se conservan atribuidas, no se repiten | **aplicación focal verificada**, no R-GATE cerrado: H02/H03, snapshot no reutilizable AU-01 H04 y omisiones por planned siguen abiertos |
| C1, enseñanza síncrona vs payload | **b990ee5** añade comparación de introducedObjectiveIds en checker de payloads; proyección del objetivo inferencial desde el generador común | En las 52 lecciones con texts, índice/payload coinciden; D12 declara el objetivo inferencial antes del envío | **verificado para esa desincronización actual**; compartir proyección no prueba enseñanza léxica anterior, H01, ni compatibilidad histórica AU-02 |
| C4, dos hablantes en una pista/A y B pronunciados | **b990ee5** separa D12 en cuatro turnos 13/2/13/2, corrige ejemplos 3/4/5 y usa refs nuevas | Tabla/gramática actual sin los prefijos; 56 turnos de texts válidos en datos. Fixture recorre dos voces reales existentes | **corrección de datos verificada**; cuatro clips D12 planned, sin reproducción curricular ni revisión humana. H05 deja brecha de rechazo 1:1 |
| C5, contenido no enseñado | **b990ee5** incorpora barrido Han de payloads y añade campos de fuente/estado | V-TEXTS 0, pero N-FUTURE-HAN 0 indebido, V-TEACH proyecta kana/lexema/patrón sin declaración; review.all cuenta como intro | **fallido**, H01. No se ratifica por existir una aserción CJK |
| C6, idioma de abierta y secuencia | **b990ee5** coloca lang=ja en stimulus y deja prompt español; avanza al siguiente turno sin playing.current. El padre usa key de tarea/ronda | Langs localizados y DOM de la abierta; botón/API de audio, nueva tarea y error ejercitados | **verificado focal del arreglo original**; escucha completa fallida por seeking H04. Jerarquía de ruta, foco/teclado y resto de accesibilidad → AU-03c |
| B1/B2/C3, B4/C2 y O1/O2 | Respuestas y pendientes trazados por AU-02/AU-03a | No se repiten pool/perf/perfiles completos/muestra lingüística | Se conservan dictámenes previos; ninguna guardia verde de esta ronda los corrige |

## 7. Registro de ejecuciones y huellas

Ejecuciones propias el **2026-10-22**, 09:30–10:02 UTC aproximadamente (04:30–05:02 Lima), entorno y SHA de §1. `T/head` es cwd salvo indicar otro. Los auxiliares están en el temporal, **no son guardias nuevas integradas**. Se describen sus algoritmos/contraejemplos para que las huellas no sean la única evidencia.

| ID | Comando exacto | Código propio | Resultado / límite |
|---|---|---:|---|
| V-TEXTS | `node scripts/generate-text-runtime.mjs --check` | 0 | 70 pasajes/148 tareas/56 turnos; rama check inspeccionada, sin escritura |
| V-AUDIO | `node scripts/generate-audio.mjs --check` | 0 | 1.708 refs, 321 planned, 1.402 disponibles/hash, dos voces; sin motor |
| V-MEDIA | `node scripts/check-course-media.mjs` | 0 | 1.998 medios/1.677 archivos/0 publicables; fixtures negativas originales |
| V-MEDIA-PARITY | `node audit-media-parity.mjs` | 0 | 1.723 audios canon/runtime coinciden en los campos de contrato comparados; gates en ambas voces y planned, sin rehash/síntesis |
| N-CORE | `node scripts/check-n2-open-response-core.mjs` | **1** | Assert línea 39, wrong frente a submitted-for-review; H03 |
| V-CONTRACTS | `node audit-contracts.mjs` | 0 final | 148 tareas contrastadas; 15 mutantes de tabla, 10 de contrato fuente/runtime, cinco negativos de hidratación y nueve de eventos, con aceptaciones indebidas identificadas; roundtrip/ayudas/modos |
| V-TEXT-NEG | `python audit-text-negatives.py` → cada comando registrado en text-negatives.json | 0 del registrador | Dos casos de voz: checks **0/0 indebidos**; referencia inexistente y audioText discordante: **1/1**; transcript ausente: **1**; 龘: **1**; kana/lexema/modelo ajeno: **0**. Ningún JSON roto ni diagnóstico de parseo AU-03a repetido |
| N-FUTURE-HAN | `python audit-future-han.py` → `node scripts/generate-text-runtime.mjs --check` | **0 indebido** del checker | Añadir 揺 al primer texto D01 se acepta; archivo restaurado |
| V-TEACH | `node audit-teaching.mjs`; `node audit-teaching.mjs --extra`; `node audit-teaching.mjs --long` | 0/0/0 | buildProjection extraído sin cambios, solo en memoria: tres requisitos ausentes, Han futuro y longitud; cotejo de declaraciones, sin generación productiva |
| V-AUDIO-NEG / V-RESUME | `node audit-audio.mjs` | 0 final | Clones: 10 casos de manifiesto, nueve de gate y cuatro de pendientes; código 0 caracteriza resultados descritos en §4. Selección determinista de 1.397 refs |
| V-STORAGE | `node audit-storage.mjs valid`; `node audit-storage.mjs correct`; `node audit-storage.mjs legacy` | 0/0/0 | Procesos fake-indexeddb independientes. El segundo **confirma la aceptación indebida**, no aprobación; el tercero usa forma legacy sintética, no el perfil histórico real de 376 B |
| N-OPEN-REJECT | `node audit-open-reject.mjs` | **1** | Assert de rechazo del outcome correct en una abierta no lanza; H02 |
| V-OPEN-REVIEW | `node audit-review-contract.mjs` | 0 final | Seis listas sin ese objetivo; 44 objetivos abiertos sin tareas de repaso; envíos sin nota/apoyo/recuperación |
| N-AUDIO-SCOPE | `node scripts/generate-audio.mjs --check --level N4 --domain n4-d01-normas-peticiones` | **1** | Selector no soportado; H06, sin llamada al motor |
| V-UI | `node audit-browser.mjs`; `node audit-browser-long.mjs` | 0/0 finales | Interacción real aislada y caracterización del bypass; no es aprobado del criterio de escucha completa |

Los auxiliares de contrato importan módulos mediante Vite SSR, clonan tablas, validan antes/después y cotejan registros por identidad; los negativos de payload mantienen las demás claves válidas. El de enseñanza ejecuta únicamente funciones puras extraídas del script dueño y compara el estímulo emitido, sin runIntegrationSelfCheck ni main. El de audio importa una copia temporal del código original con exports de observación, sin llamar main/synthesize, y reproduce la misma asociación reference.objective previa al check. `audit-text-negatives.py` restaura las dos fuentes temporales en finally; el negativo Han restaura también n5-d01 por bytes.

| Artefacto en T | SHA-256 |
|---|---|
| `contracts.json` | `d3169f93d762d0eececb003cc2a4eb1f671f5746318dbf7ef238392896a81aa1` |
| `text-negatives.json` | `99e5e4acad00e911b4650d45b814e73314efc8e7bd3dd79366cd960baac2afad` |
| `future-han.json` | `60858c086f4c94c12bf108b3285d1d7f889c96756b724ebfd2359113196b24a1` |
| `teaching.json` / `teaching-extra.json` | `1289e22e83e4de55af22e3fa9c53eef8f78bd0a924e7cb47728123a9c31aa749` / `e24e4ec210e0b130e56ddd54aea2bc833dbe8b2b98334c158aeca6af7281003b` |
| `audio.json` | `8856d70b1358c2afd0bcbc1a4fe091f9a3164c9fed0602171eeb3a269e9217bd` |
| `media-parity.json` | `1eefe6ff3bc4f364fc898c8c9acaa7f0b2507e74d598c100d278db83e6c813ab` |
| `browser.json` | `18ffa00f31765b514a9a914b8ba2767af1c5fbcde26e29be8b3bfa1ba67da191` |
| `storage-valid.json` / `storage-correct.json` | `fad1bec3923a5edaec48a8c51618d34b726d34a0629c093880b633e465eb2365` / `4216af26adc0cd52034661a5a59597fae90a5f940f4034f8cfb68c0d4de0ca28` |
| `review-contract.json` | `96ebc29bccb071e53764ac26a0f4b87f565033f980b6f22e5972bea9a7435ad2` |

Insumos fijados: media-catalog SHA-256 `c45469e3cdf703f6517c30e167765179509405f2b24720390e729e946a0d8a3d`; audio-voice-catalog `0930351a55e29d2b4c319348a98bdfb91a33d8605c73cac118f1c555563d39da`; texts-runtime `3a93b825581b32f4c3d5135ed857960e3e18aeffbf3a2f09fa140166a18ec865`. Los demás inputs/auxiliares están identificados en `T/input-hashes.json`/`evidence-hashes.json`. Identidad de bytes no certifica pronunciación, semántica ni derechos.

## 8. Disposición por ID y siguiente acción

| ID de la matriz | Estado / alcance de esta ronda |
|---|---|
| AG-G1-D | **fallido compuesto**: proyección/dimensiones/mínimos/secuencia/ocultación verificados focalmente; H01/H04/H05 impiden ratificación íntegra |
| AG-G1-E | **fallido compuesto**: envío/persistencia/modelo posterior/exclusiones normales verificados; H02/H03, sin absolver AU-02 H03 |
| AG-G1-H | **fallido compuesto** por selección de lote/guardias de voz; referencias/hash/reanudación y estados técnicos verificados focalmente. **Pendiente** síntesis determinista de 20 clips y pronunciación |
| AG-INV-05 | **pendiente global**, con gates/label/estados técnicos actuales verificados focalmente. Cero revisión humana nueva; ninguna pronunciación/publicación aprobada |
| AG-INV-08 | **pendiente de decisión del dueño del plan**: usable/fallback de AU-01 H03 intacto; planned contabilizado no pasa a disponible |
| AG-INV-09 | **fallido**: conserva AU-02 H03; H02/H04 añaden contraejemplos, sin nueva auditoría de perfiles/perf ni modalidad manual/habla inferida |
| AG-DEC-D12 | **fallido compuesto**: selector level/domain ausente y voz planned sin comprobación unívoca; almacenamiento/hash/estado técnico localizados. Determinismo del motor pendiente |
| Contenido/medios nuevos, correctivos, aprobación humana/uso/publicación | **no aplicable a esta entrega**, por exclusión expresa; sus obligaciones de producto y niveles futuros siguen **bloqueados por dependencias**, nunca fuera del plan |

No ejecutados: builds general/UI, typecheck general, generadores productivos, nueva síntesis/recodificación, Docker/VOICEVOX, descargas/browsing, perfiles reales/configuración persistente, pool/perf/20k o matriz de compatibilidad AU-02, parseo CLI AU-03a, simulaciones completas F→N3, muestra lingüística total ni QA general AU-03c. H12/H2 y las cifras anteriores mantienen su fecha/alcance histórico. **0 % de revisión humana; IA no revisado/usado**, sin confianza/dominio/repasos inventados.

**Transferencia, sin iniciarla:** siguiente AU-03c, con C6 restante/recorrido/teclado/accesibilidad y H04 como objeción focal ya documentada. Al coordinador: H01–H06 requieren encargos separados de corrección y reauditoría; AU-04/05 dispondrán los casos docentes/semánticos de sus niveles, sin repetir aquí esa misión. No se resuelve usable por cuenta propia. **G0/G1 no íntegramente ratificados; G4 NO APROBABLE; D05–D08 prohibidos.**

**Cierre documental comprobado (2026-10-22):** whitelist de cuatro documentos, **90 IDs** conservados y **siete filas asignadas** actualizadas; las otras 83 filas y todos los contratos/dueños/dependencias permanecen intactos. **53 enlaces/anchors** nuevos o de líneas modificadas válidos; una línea nueva de continuidad; estado de 76 líneas; `git diff --check` **0**. Conservan SHA-256 los **1.917 tracked iniciales fuera de la whitelist**, los **1.920 tracked de la copia temporal restaurada**, los **ocho informes ajenos**, los **259 derivados editoriales** y los **1.397 Ogg ignorados** del raíz. `T/docs-verification.json` registra el cotejo, repetido al preparar el commit. HEAD/árbol/status finales se capturan tras el único commit documental y se devuelven al padre; no se hace merge al raíz.
