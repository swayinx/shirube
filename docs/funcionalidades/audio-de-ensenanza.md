# AUDIO-01 — Audio de enseñanza y comprensión auditiva

- **Finalidad y estado:** habilitar clips fuente como ejemplo auditivo voluntario y audios con un contrato separado para tareas de comprensión. F2-T4 añadió soporte runtime para escucha y F2-T5 implementó el generador. **G0 completada:** `generate:audio -- --check` verifica 1.397 referencias de tabla; 1.402 audios tienen archivo/hash (`1.397` sintetizados y cinco fuentes) y 7 propuestas de modelo siguen `planned`. `metrics.mjs` registra 614/646 lemas F+N5 con audio de enseñanza disponible (95,0 %). La fixture recorre F→N5 sin bloqueos. Todas las síntesis conservan `pronunciation: pending`; por ello 0 recursos son publicables y no hay revisión nativa. Créditos/condiciones siguen en `audio-voice-catalog.json`: `VOICEVOX:四国めたん` (705 clips) y `VOICEVOX:青山龍星` (692). Los binarios `public/course-audio/` están ignorados por Git según D12.
- **G2 (2026-10-20):** `npm run generate:audio -- --check` valida 1.609 refs únicos, sin referencias faltantes; `metrics.mjs` contabiliza al 100 % las referencias de lemas, ejemplos y `texts` como disponibles o `planned` con motivo. El catálogo tiene 1.402 archivos disponibles con hash y 222 medios `planned` con motivo por clip; 0 medios publicables porque la pronunciación sigue pendiente. En los refs curriculares, 215 N5 y 7 F están `planned`: VOICEVOX en `http://127.0.0.1:50021` no respondió. Los alias léxicos reutilizan el audio de su fila canónica según el contrato y no declaran clips propios. `check:media` y `check:audio-determinism` pasan; no se afirma nueva síntesis ni revisión humana.
- **G1.2:** los pasajes y turnos de `texts` tienen IDs estables, referencias por clip y voz escalar en cada turno; `ListeningPracticeAudio` reproduce la secuencia en orden y habilita la respuesta al terminar, con transcripción tras enviar. `check:media` distingue archivo ausente de hash inválido. `check:audio-determinism` decodifica/recodifica 20 clips (10 por voz) con ffmpeg bitexact y conserva SHA-256. La revisión de pronunciación permanece pendiente.
- **Contrato:** `teachingAudioForItem(itemId): CourseMedia[]` devuelve los medios declarados por `itemIds` y con `uses` que incluye `teaching-audio`; conserva los recursos `planned` para distinguir una propuesta pendiente de un ID no asociado. `mediaFor(id)` lanza `RangeError` si no existe. La UI consulta `mediaUsable(id, { purpose: 'teaching-audio', access: 'preview' })` antes de ofrecer reproducción. El archivo local, la licencia, la procedencia y `reviews.asset` con estado `checked` son necesarios para esta vista previa. No se exige que `reviews.pronunciation` esté aprobada para reproducir una grabación fuente como ejemplo; la revisión lingüística permanece pendiente y no puede presentarse como certificación.
- **Separación de propósitos:** `listening-practice-unverified` admite síntesis solo en `preview`, con archivo/hash, licencia/procedencia, atribución completa, `asset: checked` por validación técnica y `didactic: checked` por concordancia transcript/ítem/objetivo con la tabla; muestra «Audio generado (sin revisión nativa)». El generador registra script, fecha y alcance. `pronunciation` permanece `pending`. `listening-model` exige pronunciación y didáctica aprobadas y asset comprobado en `preview`; publicar exige las aprobaciones requeridas. Tener un clip reproducible para enseñanza no abre una pregunta de escucha; `not-required` nunca equivale a `approved`.
- **Proyección runtime G0:** hashes, notas y propuestas de archivo permanecen en `media-catalog.json` y se validan con `check:media`; `media-runtime.json` omite los campos no consumidos por la interfaz. La compuerta usa archivo disponible, procedencia/licencia y estado técnico comprobado, no un hash transportado al cliente.
- **Fuente responsable:** `src/course/media-catalog.json` mantiene ID, ítem, archivo, transcript, uso, fuente/obra, creador, voz declarada, fecha, URL y licencia. `src/course/audio-voice-catalog.json` es la fuente de voces, créditos y términos aplicables. `scripts/generate-audio.mjs` crea recursos desde tablas léxicas/gramaticales y `src/content/audio-references/{fundamentos,n5}.json`; cada fila declara `audioRef`, `itemId`, transcripción y campo canónico `form`/`reading`. Las asociaciones compartidas solo se agregan cuando la transcripción coincide exactamente con el catálogo; se conserva el objetivo del recurso existente. `src/course/media.ts` centraliza tipos/compuertas y `Task.audioRef` se conserva en payload/catálogo compacto. Los WAV fuente están en `prototipo-ui/assets/audio/`; el generador usa `/usr/bin/ffmpeg` y ambos checkers verifican SHA-256 fuera del bundle.

## Referencias N4 G3 D01–D03 (2026-10-20)

Las tablas gramaticales enlazan 12 ejemplos auditivos (dos ejemplos por cada uno
de los dos patrones finales en cada dominio); los seis diálogos de `texts`
aportan 24 referencias de turno. `generate:audio` registró los 36 medios como
`planned`, cada uno con motivo, porque VOICEVOX en `127.0.0.1:50021` no responde.
`check:media` pasa; no hay clips N4 disponibles ni publicables, y
`pronunciation` sigue `pending`. Las fuentes son
`src/content/grammar/n4-d01-*` a `n4-d03-*` y `src/content/texts/n4-d01-*` a
`n4-d03-*`; no requiere cambio del runtime. Siguiente acción: reanudar síntesis,
verificar archivo/hash/créditos por referencia y mantener pendiente la revisión de
pronunciación humana.

## Referencias N4 G3 D04–D06 (2026-10-20)

Cada dominio declara dos ejemplos con `audioRef` y un diálogo de cuatro turnos:
18 recursos nuevos, todos `planned` con motivo porque VOICEVOX local no responde.
Se distribuyen en `src/content/grammar/n4-d04-*` a `n4-d06-*` y
`src/content/texts/n4-d04-*` a `n4-d06-*`; `generate:audio` y `check:media`
mantienen el contrato existente. D01–D06 suman 54 clips N4 pendientes; no hay
clips N4 disponibles/publicables ni revisión de pronunciación. La simulación
puede omitir las tareas solo con el motivo individual registrado. Siguiente:
D07–D09, manteniendo el presupuesto total de 60 objetivos de escucha.

## Lote presente y atribución

Los cinco ficheros vienen de grabaciones de pronunciación japonesa del proyecto Lingua Libre en Wikimedia Commons. La ficha individual declara kana transcrito, fecha, hablante/registrador y licencia. Los cuatro clips de Fukujinzuke usan CC BY 4.0; el clip de い de フィリピン人 tiene CC0. No se cambió ni recodificó el audio. Los hash se calcularon sobre el archivo incorporado; en あ・う・え・お coinciden con el SHA-256 estructurado en Commons.

| ID | Ítem / transcripción | Atribución de fuente | Licencia | Archivo |
|---|---|---|---|---|
| `audio.modelo.kana.a` | `kana.a` / あ | [Fukujinzuke, Wikimedia Commons](https://commons.wikimedia.org/wiki/File:LL-Q5287_(jpn)-Fukujinzuke-%E3%81%82.wav), grabado 2026-10-05 | [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/), sin cambios | `vowel-a.wav` |
| `audio.modelo.kana.i` | `kana.i` / い | [フィリピン人, Wikimedia Commons](https://commons.wikimedia.org/wiki/File:LL-Q5287_(jpn)-%E3%83%95%E3%82%A3%E3%83%AA%E3%83%94%E3%83%B3%E4%BA%BA-%E3%81%84.wav), grabado 2025-11-27 | [CC0 1.0](https://creativecommons.org/publicdomain/zero/1.0/) | `vowel-i.wav` |
| `audio.modelo.kana.u` | `kana.u` / う | [Fukujinzuke, Wikimedia Commons](https://commons.wikimedia.org/wiki/File:LL-Q5287_(jpn)-Fukujinzuke-%E3%81%86.wav), grabado 2026-10-05 | [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/), sin cambios | `vowel-u.wav` |
| `audio.modelo.kana.e` | `kana.e` / え | [Fukujinzuke, Wikimedia Commons](https://commons.wikimedia.org/wiki/File:LL-Q5287_(jpn)-Fukujinzuke-%E3%81%88.wav), grabado 2026-10-05 | [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/), sin cambios | `vowel-e.wav` |
| `audio.modelo.kana.o` | `kana.o` / お | [Fukujinzuke, Wikimedia Commons](https://commons.wikimedia.org/wiki/File:LL-Q5287_(jpn)-Fukujinzuke-%E3%81%8A.wav), grabado 2026-10-05 | [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/), sin cambios | `vowel-o.wav` |

Para cumplir atribución CC BY al distribuir estos cuatro clips, conservar crédito al hablante/registrador, enlace a la ficha y a la licencia, e indicar que no se hicieron cambios. No sugerir que esas personas avalan la app. CC0 no requiere atribución, aunque conservar el origen facilita la auditoría. La ficha Commons atribuye hablante y registrador; no se infiere nacionalidad, condición de hablante nativo ni calidad lingüística.

## Consumo previsto

Un consumidor busca el medio asociado al `item.id`, filtra por la vista previa usable y solo entonces muestra controles nativos a petición de la persona. Debe conservar acceso por teclado/mouse, no iniciar audio automáticamente y ofrecer texto de estado/fallback si el clip está planeado o no es usable. El `transcript` es metadato y no se debe revelar mientras una futura actividad mida recuperación de escucha.

```ts
const candidates = teachingAudioForItem(item.id);
const example = candidates.find(candidate =>
  mediaUsable(candidate.id, { purpose: 'teaching-audio', access: 'preview' }).usable
);
// Si existe, mapear example.file a URL de Vite y usar <audio controls preload="none">.
// Conservar una atribución visible/accesible para CC BY; no registrar un intento de escucha.
```

La API incluye candidatos planeados en `candidates`; si no hay candidato, una lista vacía significa que el manifiesto no declara medio para ese ítem. Un candidato `planned` sí declara la intención, pero no tiene archivo y `mediaUsable` lo rechaza. Un candidato disponible con revisión lingüística pendiente sirve como ejemplo optativo, no como patrón de pronunciación aprobado ni como evaluación.

## Tarea de comprensión auditiva (F2-T4)

Una tarea `short-answer` declara `audioRef`, usa `responseSpec` de teclado/texto libre en español y apunta a un objetivo `modality: 'listening'`, `dimension: 'listening-comprehension'`. El generador requiere dos `audioRef` distintos por objetivo para producir dos oportunidades independientes y no duplica la misma grabación. El checker verifica que cada medio sea audio, declare `listening-practice-unverified` o `listening-model` y tenga asociación al `itemId` de la tarea.

`listeningPracticeUsable(audioRef, access)` es la compuerta común de UI y elegibilidad. Si el audio no está presente, tiene uso/revisiones incompatibles o no pertenece al ítem, la tarea queda bloqueada. El reproductor usa controles HTML nativos con `preload="none"`, sin autoplay y con atribución visible. La respuesta se habilita cuando termina el clip; no se expone `transcript`, `stimulus` ni la forma del ítem durante la pregunta. Tras enviar la respuesta, la devolución muestra la transcripción. Las tareas auditivas siguen exentas de repaso hasta una plantilla compatible.

## Generación VOICEVOX (F2-T5)

`npm run generate:audio` descubre `audioRef` en `src/content/lexicon/*.json` y
`src/content/grammar/*.json`. Usa `reading` en kana, rechaza transcripciones
distintas para un mismo ID y asigna una de las dos voces mediante SHA-256 del
`audioRef` (estable entre ejecuciones). El endpoint por defecto es
`http://127.0.0.1:50021`; se puede cambiar con `VOICEVOX_URL`. La síntesis sigue
`/audio_query` → `/synthesis`; `/speakers` proporciona identidad/estilo y
`/version` la versión del motor. `/usr/bin/ffmpeg` produce Ogg/Opus mono a 24 kHz,
32 kbps en `public/course-audio/<level>/<domainId>/<audioRef>.ogg`.

El generador registra archivo, MIME, hash, `AudioProduction`, voz, términos de la
biblioteca, fuente y fecha real de generación. No reemplaza medios ya disponibles.
Tras crear el archivo verifica Ogg/Opus, tamaño, MIME, SHA-256 y concordancia de
transcript/ítem/objetivo con las tablas; establece `asset` y `didactic` en
`checked`, con script/fecha/alcance. Conserva `pronunciation: pending`; ninguna
comprobación automatizada aprueba pronunciación ni publicación. Si VOICEVOX no
responde, registra recursos `planned`, sin archivo/hash/MIME ni producción
afirmada. No descarga ni levanta un modelo automáticamente.
`npm run generate:audio -- --check` valida referencias,
lecturas, asociaciones, archivos/hashes y concordancia de metadatos con el
catálogo de voz. `npm run check:media` valida además el contrato del curso.

En la entrada runtime, las grabaciones VOICEVOX con esos metadatos exactos se
rehidratan desde una tupla que conserva referencia, transcripción, ítems, voz,
versión de motor/voz, fecha y archivo. Créditos y licencia se resuelven desde el
catálogo de voces; la fuente autoritativa conserva el hash y la auditoría completa.
La tupla no eleva `pronunciation: pending`, ni altera las revisiones `asset` y
`didactic` comprobadas por el generador.

Los créditos `VOICEVOX:四国めたん` y `VOICEVOX:青山龍星` están visibles en Inicio y
Ajustes, enlazados a los términos de cada biblioteca; el enlace adicional abre
los términos generales del software.

## Cómo modificar y comprobar

1. Enlazar un ID estable con `audioRef` en las tablas léxicas/gramaticales; para ítems sin tabla de lote usar `src/content/audio-references/fundamentos.json` o `n5.json` y apuntar a la forma/lectura canónica. Cada objetivo auditivo requiere dos referencias distintas. Ejecutar `npm run generate:audio` antes de `npm run generate:content-batches` y después regenerar payloads. Si no hay VOICEVOX, el generador registra `planned` para que la referencia no quede huérfana.
2. Mantener `planned` hasta que existan archivo y datos verificables. La síntesis cambia a `available` y registra las revisiones técnicas `asset`/`didactic: checked`; nunca cambia `pronunciation: pending` ni crea aprobaciones. Para grabaciones externas, declarar MIME, SHA-256 real, ficha de origen, identidad de obra, hablante/autor, fecha y URL/licencia comprobadas.
3. No generar, editar, mezclar o recodificar una grabación sin registrar el proceso y revisar su licencia. Si la fuente no tiene transcripción exacta, no asociar por homofonía.
4. Ejecutar `npm run generate:audio -- --check`, `node scripts/check-course-media.mjs`, `npm run check:eligibility` y `npm run typecheck:ui`; comprobar el `audioRef` exacto en payload y UI. El checker verifica archivo, hash, extensión/MIME, procedencia, atribución, estado/revisiones y referencias `itemIds`/tarea.

## Evidencia y límites

Verificación local el 2026-10-15: los WAV descargados desde las fichas de Commons tienen tamaños de 65,836; 60,204; 69,676; 71,212 y 67,116 bytes, en orden a/i/u/e/o. Los hash locales son los guardados en el manifiesto; el checker vuelve a calcularlos. La API de Commons declara cada transcript japonés exacto; no se escucharon ni revisaron lingüísticamente los clips. No hay aprobación humana, evaluación de pronunciación, juicio de acento, garantía de naturalidad o dictamen legal externo. El manifiesto mantiene `pronunciation` y `didactic` pendientes, así que el material no es publicable ni elegible para evaluación de escucha.

**Evidencia F2-T4 (2026-10-19):** `check:content-batches`, `check:course`,
`check:media`, `check:reviews`, `check:eligibility`, `check:lesson-payloads`,
`typecheck:ui` y `npm run build` pasaron. El build midió 179.553/204.800 bytes
gzip. QA de navegador con fixture temporal y `audio.modelo.kana.a` verificó
reproducción completa por teclado, respuesta con teclado/mouse y transcripción
oculta hasta enviar; el fixture fue retirado y no cambia la revisión del clip
real. No hay pronunciación aprobada ni publicación. La generación de TTS queda
implementada en F2-T5; ver [plan y evidencia](../plan-maestro/ejecucion-f2-t5.md).

**Evidencia F2-T5 (2026-10-19):** VOICEVOX no respondió en el endpoint local;
las tablas tienen cero filas con `audioRef`, por lo que no se generó audio
curricular. La rama offline registró una referencia temporal como `planned` y
pasó `--check`/`check:media`; fixture y fila fueron retirados. Una segunda
prueba temporal con API de fixture comprobó consulta, WAV→Ogg/Opus,
SHA-256, metadatos/licencia y revisiones pendientes; `--check` y `check:media`
pasaron. No fue VOICEVOX real ni una evaluación de pronunciación. En navegador,
los créditos y enlaces aparecieron en Inicio y Ajustes. El servicio ausente deja
[ARGON-OPT-10](../estado-actual.md#pendientes-con-id) pendiente.

**Evidencia G0 (2026-10-20):** `npm run generate:audio -- --check` pasa con
1.388 referencias de tablas, 1.399 medios `planned` y 5 audios fuente disponibles.
El `docker run -d --name voicevox -p 127.0.0.1:50021:50021
voicevox/voicevox_engine:cpu-latest` solicitado falla con `permission denied` al
acceder a `/var/run/docker.sock`; `GET /version` devuelve conexión rechazada.
No se generó audio. La escucha permanece bloqueada en N5 D01; el audio, el hash y
las revisiones técnicas no se inventan. Pronunciación nativa y publicación siguen
pendientes.

## Recuperación C00 (2026-10-23)

Integrados selectivamente generador/selector y los cinco recursos de N5 D12 de
`5d6e3a6`, sin restaurar documentación antigua. OGG copiados desde el worktree
heredado y cotejados con los cinco SHA-256 de
`output/verification/c00-recovery-20261023/five-ogg.sha256`.
`node scripts/check-audio-selection.mjs`: exit 0; selección exacta, deduplicación,
voz y ausencia de cambios fuera del alcance. El selector añade `--id <audioRef>`
repetible al generador existente; sin IDs mantiene su alcance global.
La revisión funcional heredada de seis tareas/15 reproducciones se conserva;
no se repite síntesis ni se aprueba pronunciación. QA integrada C00 pendiente.

## C02 — reproducción efectiva de todos los segmentos (2026-10-23)

`ListeningPracticeAudio` solo avanza de turno cuando `audioPlayedCompletely`
(`src/course/audio-playback.ts`) comprueba que `HTMLMediaElement.played` cubre
el clip completo. Un `ended` tras seeking deja la pregunta bloqueada y ofrece
reproducir de nuevo. Cobertura continua de replays también vale; duración
indeterminada, fragmentos omitidos y errores no habilitan respuesta. Cada tarea
remonta su reproductor por ID y no hereda cobertura de otra pregunta.

La precisión técnica de los bordes vive en el helper, no en preferencias ni
umbrales de aprendizaje. No mide atención, comprensión ni velocidad; conserva
la pregunta escrita como evidencia. Los controles nativos siguen disponibles.

Regresión focal: dos pruebas del helper y typecheck UI exit 0. Navegador T3,
Chromium/Electron 152: con el componente anterior, reproducir solo el último
fragmento de cada clip habilita la respuesta; con el actual queda bloqueada
tras el primer turno. Replay natural posterior reproduce ambos rangos completos
y habilita. Son clips sintéticos de prueba ao/koe y no un diálogo curricular ni
revisión de pronunciación. Evidencia y límites del build integrado:
`output/verification/c02-playback-20261023/`.

## C02 — ámbito de síntesis y voces planned (2026-10-23)

`generate-audio.mjs` admite intersección de `--level`, `--domain` y `--id`, valida
ámbitos/selección vacía antes de red o escrituras y asigna voz desde el plan
completo. `--check` no modifica catálogos ni archivos. El checker HTTP sintético
comprueba filtro, deduplicación, voces y preservación del lote ajeno; no se
sintetizó audio real por esta implementación. Ayuda: `node scripts/generate-audio.mjs --help`.

El contrato de textos valida también voces planned contra el catálogo, con una
sola voz intencional por audioRef entre tablas. No exige producción/licencia
falsas para planned. Al reparar el diálogo N4 D01, se actualizaron dos intenciones
planned sin archivo/hash/producción; ningún medio disponible ni archivo cambió.
Fuente y evidencia: `text-runtime-contract.mjs`, `check-audio-selection.mjs`,
`output/verification/c02-pool-20261023/audio-selector.log` y
`output/verification/c02-rounds-20261023/text-source-repairs.json`.

## C02 — modelos esperados y referencias ausentes (2026-10-24)

`scripts/lib/audio-model-inventory.mjs` enumera modelos por ID desde tablas léxicas, ejemplos japoneses y turnos/cuerpos de textos, además de modelos heredados realmente declarados en pasos docentes. Los alias comparten modelo canónico; sus ejemplos contextuales siguen separados. Los candidatos de diccionario no son enseñanza. Las referencias descriptivas de patrones se inventarían aparte. Lecturas `kind=reading` conservan una exención explícita del audio del cuerpo conforme a su contrato; no se convierten en escucha evaluada.

`metrics.mjs` añade fundamentos, lemas, ejemplos y textos por nivel: esperado, archivo disponible, planned, referencia ausente y activo ausente. Para los modelos heredados usa la relación explícita `itemIds` del catálogo de audio, transcripción exacta y uso de enseñanza; no busca coincidencias aproximadas. Los slots sin `audioRef` permanecen en el denominador. `planned` no es disponible. Archivos existentes no prueban pronunciación ni semántica; el checker de medios conserva hash/licencia/procedencia como control separado.

`node scripts/metrics.mjs --audio-inventory-output <ruta>` emite el inventario detallado para completar C07–C13. Por defecto no escribe. Para ampliar, editar las tablas/modelos dueños y recursos, regenerar y volver a emitir; no reducir el denominador a referencias ya registradas. Las sesiones no cambian. Cuatro pruebas focales cubren ausencia de ref/archivo, planned, turnos, candidatos y alias a un modelo heredado. Evidencia integrada en `output/verification/c02-integrated-20261024/{audio-inventory.json,audio-inventory-test.log,metrics.log}`; los huecos se conservan y no acreditan A03 completo.

Se corrigió una divergencia de ruta observada durante C02: el componente de enseñanza solo resolvía los originales empaquetados y ocultaba los OGG disponibles de `public/course-audio/`. `prototipo-ui/course-audio-url.ts` resuelve ambas rutas y lo consumen enseñanza y escucha. La nota distingue voz sintética y grabación, conservando créditos/licencia. Test focal exit 0; Chromium reprodujo de principio a fin el modelo estático de `word.ao`, con duración y rango `played` registrados en `output/verification/c02-model-audio-browser-20261024/browser.json`. No se sintetizó ni cambió ningún archivo; Access remoto se verifica en C15.

## C07 — referencias fonéticas y método de producción (2026-10-24)

`src/content/audio-references/{f08,f09}.json` declaran guiones/atribución y método;
`media-catalog.json` posee archivos, hashes, voz, licencia y revisiones reales.
`associatedItemIds` une muestra y objetivo de contraste sin falsear la forma
canónica. `productionMethod: human-recording` más `recordingRequirement` evita
síntesis y conserva el motivo; el resto usa VOICEVOX local 0.26.0, CPU y APIs
mutables deshabilitadas. Se generaron solo 35 F08 y 12 F09 nuevos; todos pasan
archivo/hash y voces declaradas. Las parejas F09 usan voces distintas. Otros 25
F09 permanecen planned; TTS no acredita sus rasgos. Pronunciación sigue pending.
[Contrato, modificación, evidencia y límites](contenido-grafo-y-repasos.md#c07--f08f09-declarativos-y-estímulos-fonéticos-2026-10-24).


## C07 — controles declarados de F10 (2026-10-24)

La tabla de referencias puede declarar `ttsControl.moraPitchContour` (L/H por
mora) y `terminalRise`. El generador valida el número contra `/audio_query`,
conserva duraciones y segmentos sordos, aplica los controles antes de sintetizar
y guarda la especificación en `production`. Una discrepancia detiene esa síntesis;
`--check` rechaza controles distintos de los registrados, incluso con archivo
existente. Los clips que exigen `human-recording` siguen planned y no contactan
el motor. Especificar un contraste no acredita que el archivo ni la pronunciación
hayan sido revisados.

Fuentes/consumidores: `audio-references/f10.json`, `generate-audio.mjs`, catálogo
de medios y reproductor existente. La prueba de selección usa una consulta
controlada para comprobar contorno, interrogación, rechazo de longitudes,
regeneración y exclusión de grabaciones humanas. Evidencia focal:
`output/verification/c07-f10-tts-controls-test.log`. La síntesis real y el cierre
se registran en la cola; no se promociona revisión humana automáticamente.
