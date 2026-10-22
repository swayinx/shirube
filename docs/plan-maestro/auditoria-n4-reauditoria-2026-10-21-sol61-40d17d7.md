# R-CONTENIDO N4 — reauditoría r8, GPT-6.1-Sol

Fecha: 2026-10-21 (America/Lima). **Único corte auditado: `40d17d7ca5f4e3eaa532c8740dacf89033ede461`.** Clase L por alcance transversal; entrega exclusivamente documental y de solo lectura respecto del corte. Este informe es una auditoría de IA, no una aprobación lingüística humana.

## 1. Dictamen y denominadores

**0/70 filas graves (0 %), 49 moderadas, 7 leves y 14 sin hallazgo.** La corrección de atribución histórica de r7 queda confirmada por inspección de código y cotejo de datos del SHA. No se ejecutaron sus fixtures ni la aplicación.

| Familia | Población fuente | Muestra | Graves | Moderadas | Leves | Sin hallazgo |
| --- | --- | --- | --- | --- | --- | --- |
| Léxico | 744 entries | 36 | 0 | 36 | 0 | 0 |
| Gramática | 96 patterns | 24 | 0 | 11 | 3 | 10 |
| Pasajes | 33 passages (24 de lectura, 9 de escucha) | 10 (8 de lectura, 2 de escucha) | 0 | 2 | 4 | 4 |
| Total | 873 filas de tres familias diferentes | 70 | 0 | 49 | 7 | 14 |

Se satisface **el criterio muestral de graves**: hasta 3/70 = 4,29 %; 4/70 = 5,71 % lo excedería. Esto no cierra G3 por sí solo, no acredita las demás salidas del plan y no inicia G4/N3. La densidad de observaciones moderadas tampoco queda absorbida por el porcentaje de graves: hay trabajo editorial concreto pendiente, especialmente en la proyección contextual común.

Las 744 entradas, 96 patrones y 33 pasajes del corte tienen `status: validado` y `review.status: draft`. Los objetivos derivados siguen `draft`. No se cambia ningún estado a `revisado` o `usado`. Las 70 identidades se clasifican una sola vez, por la mayor gravedad encontrada en su contenido o recorrido; tareas adicionales e incidencias compartidas no aumentan el denominador.

### Criterio de gravedad empleado

El brief enumera dimensiones de revisión, pero no proporciona una rúbrica formal de severidades. Se explicita aquí la aplicada, sin copiar clasificaciones de rondas anteriores:

- **Grave:** lectura/sentido/regla fundamental falsos, respuesta canónica incorrecta, respuesta resuelta atribuida a recuperación del mismo objetivo sin operación pertinente, pérdida de identidad o atribución de un estímulo anterior como evidencia vigente, o un bloqueo esencial demostrado en el recorrido.
- **Moderado:** la forma/respuesta canónica es defendible, pero la consigna, delimitación semántica, variantes, explicación o alcance de la tarea no discrimina suficientemente lo que pretende medir. Se conserva utilidad acotada; requiere corrección antes de interpretar la tarea como evidencia más amplia.
- **Leve:** redacción, referencia, matiz de registro o cohesión mejorables sin falsear el contenido central ni su evaluación principal.
- **Sin hallazgo:** no se encontró un defecto concreto en la fila y recorrido inspeccionados; no significa revisión humana aprobada ni ausencia probada de cualquier defecto.

Los clozes sin clave semántica se califican como **moderados**, no se convierten automáticamente en graves porque exista otra palabra gramaticalmente insertable: la respuesta objetivo sigue siendo lingüísticamente correcta y la secuencia enseña previamente su significado. El defecto es que la pregunta contextual no identifica por sí misma ese concepto. Una palabra de significado diferente no se debe añadir a las respuestas aceptadas para «arreglar» esa carencia. El mismo criterio se aplica a variantes no declaradas: se comprueba primero si respetan significado, construcción, registro y sistema de respuesta exigidos.

## 2. Autorización, fuentes del encargo y método

`docs/plan-maestro/auditoria-n4.md` **no existe en el árbol de este SHA**. Se consultó al padre; este resolvió la cuestión autorizando el brief versionado en `docs/plan-maestro/prompts-goal-luna.md`, sección **R-CONTENIDO** (líneas 57–59), `plan-final-curso-completo.md` §4 y su punto 4 (denominado §4.4 en el encargo), y `decisiones.md` D6. No se leyó el archivo local ausente del corte ni ningún informe anterior como evidencia actual.

Rige la ampliación explícita del encargo: 36 entradas + 24 patrones + 10 textos, semilla 20261022. Del brief se aplicaron lectura, sentido, registro, partículas, naturalidad, respuestas aceptadas, orden pedagógico y duplicados. D6 impide que esta auditoría de IA cambie la revisión humana.

Todos los contenidos, módulos, derivados e instrucciones del proyecto utilizados se extrajeron mediante `git show SHA:ruta`; las rutas se enumeraron con `git ls-tree -r --name-only SHA`. Los auxiliares solo analizaron JSON/XML, calcularon hashes y compararon valores en memoria. No se importó ni ejecutó código de la aplicación. La inspección del código se cita con sus líneas en ese corte.

**Selección:** archivos `n4-*.json` ordenados lexicográficamente por familia; para D01–D12, en ese orden, barajar entries y tomar 3, después barajar patterns y tomar 2, restaurando el orden de índice original dentro de cada selección. Al terminar los doce dominios, concatenar passages por archivo/índice, continuar el mismo Mulberry32 y tomar 10, restaurando el orden global original. Fisher–Yates descendente completo, sin reemplazo, sin reiniciar PRNG por dominio o familia. **848 llamadas PRNG**: 732 en léxico + 84 en gramática + 32 en textos.

Índices de este informe: **base cero**, tanto en fuentes como en arreglos derivados. Los IDs L/G/T son etiquetas de auditoría; no son IDs nuevos de contenido.

Manifiesto de selección: UTF-8, una línea por fila en orden L01–L36, G01–G24, T01–T10, columnas `sampleId\tpath\tarrayKey\tindex\tid\n`.
SHA-256: **`1535578044db54e71cfdbb531d3f37327f6fb4096f15caa81048a1a24eae0dd6`**. El algoritmo independiente incluido en §9 volvió a producir ese hash y terminó con código 0.

### Integridad contrastada, más allá de los conteos

1. Se identificaron las 70 filas por **ruta + índice + ID**; no hay IDs repetidos en la muestra. Se contrastaron los campos de lema, lectura y significados léxicos; todos los drills gramaticales; cuerpos, preguntas, respuestas, modelos y rúbricas de los textos; y las proyecciones respectivas.
2. Se comparó el contenido de tareas en `content-batches.generated.json` con su payload por ID, incluyendo `itemId/objectiveId/kind/mode/responseSpec/prompt/stimulus/acceptedAnswers/audioRef/textRef/evidenceRevision` y campos de respuesta abierta. Se compararon también los objetivos fuente derivados con los del payload. Las filas de gramática pueden proyectar además tareas de audio y textos asociados: no se redujo la comparación a sus tres drills.
3. Se decodificaron los índices compactos a partir de JSON y de las reglas leídas en el código, sin ejecutar el runtime. Se contrastaron orden de tareas, IDs, item/objetivo, kind, mode, contrato de entrada, audio/text refs y revisión con los payloads. La reducción deliberada de prosa en el catálogo eager no se confundió con pérdida de datos.
4. Se reconstruyeron por **índice global y valor completo de fila** los seis shards, contrastando items, objetivos, lecciones y unidades con `catalog-index.json`; también listas de IDs del manifiesto, planes de enseñanza por índice de lección, 1.943 registros de medios y requisitos/notas de 78 unidades y 432 lecciones. Sin huecos, duplicación de índices o discrepancias en esos cotejos. Los planes se compararon por índice, no suponiendo que su orden físico original fuera idéntico al de los shards.
5. Los **432 payloads** enumerados existen en el árbol, su identidad/schema corresponde al índice y sus hashes de bytes coinciden con `lesson-payloads/index.json`; el inventario coincide con los archivos de payload del SHA. El orden `catalogLessonIds` coincide con las posiciones del catálogo compacto, incluidas las ranuras de repaso.
6. Hay **1.095 tareas curriculares versionadas** en el derivado fuente: mismo conjunto y valores en catálogo compacto y payload. Para la muestra hay **38 tareas versionadas que afectan 35 filas**, enumeradas en §6. Cero discrepancias de revisión en el cotejo. Esta es comprobación de datos y lectura del mecanismo de hidratación, no ejecución de `taskFromLessonPayload`.
7. Al seguir todas las tareas por item/identidad se obtienen **394 referencias curriculares, 392 tareas distintas**, y **264 tareas de repaso distintas**. Las dos referencias duplicadas corresponden a T05, seguido también a través de G06. Las tareas relacionadas de otros pasajes bajo un patrón se cotejaron como derivados; no se añadieron como nuevas filas lingüísticas a la muestra de 70.

## 3. Recorrido de las identidades y consumidores

### Fuente → proyección → payload → runtime → respuesta

- **Léxico:** `scripts/build-content-batches.mjs:166` conserva el item propio o alias explícito; :173–181 proyecta lema/lectura/significados; :269–309 crea objetivos separados para significado, forma, lectura de kanji y escucha cuando procede. :429–445 crea las tareas. Cada entrada muestreada tiene ocho tareas; ninguna es alias o `practiceDepth: compact`.
- **Gramática:** :193–208 crea el item del patrón; :316–340 distingue construcción escrita y escucha; :466–479 copia drills y su revisión, o crea las tareas de audio correspondientes. Dar un molde no equivale por sí mismo a dar resuelta una conjugación: se evalúa la operación real en cada G. Tampoco se interpreta una transformación como selección libre de forma, registro o léxico.
- **Pasajes:** :482–499 vincula texto, patrón, lección, objetivo y preguntas; las lecturas van a `inferential-comprehension` con respuesta abierta y los diálogos a `listening-comprehension`. `generate-text-runtime.mjs:92–96` excluye intencionalmente cuerpo, tareas, fuente/licencia y transcripción editorial del índice ligero; conserva refs. El cuerpo/modelos van en el payload. Los turnos ligeros contienen solo `audioRef/voiceId`: se comprobó esa proyección, no igualdad bruta con el turno fuente.
- **Compactación:** `generate-lesson-payloads.mjs:248–275` conserva la revisión en la cuarta posición de la celda, añadiendo un null de audio cuando hace falta. El catálogo es schema **9**. `catalog-runtime.ts:118–149` restaura ID, audio, revisión y textRef; :175–180 restaura kind/mode/responseSpec. `course-shards.ts:39–85` recompone las posiciones y rechaza índices inválidos/duplicados.
- **Hidratación/UI:** `lesson-payload-contract.ts:33–49` comprueba hash/identidad del payload; :54–66 busca la tarea por identidad curricular, admite el mapeo transversal de repaso y **rechaza revisión normalizada diferente**. `beginner-practice.tsx:34–40,64–75` carga esa tarea, toma su item y entrega **ambos** a `recordAnswer`. No se asumió que la existencia de la revisión en un JSON bastase.
- **Evaluación/persistencia:** `session.ts:132–163` usa forma/lectura/significados del item o respuestas declaradas de la tarea; NFKC, trim y normalización de espacios/mayúsculas no constituyen una rúbrica semántica. En respuestas japonesas cerradas no se aceptan automáticamente sinónimos, partículas, finales, puntuación o kanji no declarados. Restringir a hiragana es un contrato explícito, no un error por sí solo. `recordAnswer` persiste la revisión de la tarea hidratada, respuesta y fecha real; las respuestas abiertas producen `submitted-for-review`, nunca un acierto automático.

### Repasos, evidencia, elegibilidad e historial

- `review-catalog.ts:26–46` elige la primera tarea curricular compatible **por objetivo/kind** y conserva su estímulo/respuestas como tarea de repaso; no combina objetivos de lectura, significado y producción. Para las L seleccionadas son significado guiado, forma desde glosa y lectura aislada; para G es el drill guiado. Por ello **los clozes contextuales observados no se copian a estos bancos**. Se comprobó la presencia de los tres objetivos de cada L y el objetivo escrito de cada G en repaso por unidad y global. Los contratos canónicos de los payloads de repaso se cotejaron por esa identidad.
- La revisión de una tarea **no es una versión global del objetivo**. Los bancos observados usan otras tareas y estímulos que siguen en revisión 1; no corresponde atribuirles automáticamente revisión 2 de otra tarea contextual. La ausencia de revisión en esas tareas no demuestra una regresión. Si en el futuro cambia su propio estímulo deberá versionarse su propia identidad/atribución.
- `review-policy.json` exime escucha, respuesta inferencial y producción de registro de bancos automáticos. Las T seleccionadas no tienen repaso automático de ese mismo objetivo; eso es un límite explícito de cobertura, no un banco de escucha ficticio.
- `session.ts:9–11` centraliza **ausencia = 1** y la comparación. `eligibility.ts:48–55` exige revisión de la tarea original vigente para aceptar recuperación independiente; :80–89 usa esos hechos en requisitos y exige presentación para repasar; :118–127 bloquea escucha sin medios utilizables.
- `evidence.ts:50–81` separa la primera respuesta por lección/tarea/revisión/ronda, mantiene el estímulo anterior como apoyo y lo excluye del denominador independiente. `reviews.ts:120–150` descarta el intento original obsoleto **antes** de agrupar por objetivo y resolver fallos o proyectar último intento.
- `learning-report.ts:34–45` separa las revisiones aun en la misma ronda y exige revisión vigente para `includedInRate`; `learning-history.tsx:64–69` marca «Estímulo anterior; fuera del porcentaje». Sus conteos totales de historial conservan los eventos antiguos y su resultado histórico: no son el porcentaje vigente.
- `overview.ts:42–47` filtra por revisión los aciertos independientes del contador; sus objetivos recuperados ya vienen de `learningFacts`. `route.ts:60–75,111–118` mantiene intentos históricos, pero los hechos de recuperación vienen de esa misma elegibilidad.
- `inicio-cero.tsx:140–142,176` todavía muestra un conteo histórico de aciertos sin ayuda de lección/ronda sin filtro de revisión. El texto dice «respuestas que registraste en este tramo» y lo acompaña de evidencia actual separada. No se usa para resolver fallos, porcentaje o elegibilidad; no se lo reclasifica como el bloqueo r7. Recomendación de claridad: explicitar «históricos de esta ronda» si se teme confundir ambos alcances.

### Conservación de datos y estados

`Session` sigue en versión 1 (`session.ts:16`), la revisión es opcional y `decodeSession` valida enteros ≥1 cuando el campo existe (:244–257). Devuelve la sesión, sin reescribir sus intentos (:307–309). Las proyecciones no mutan respuestas o fechas; appendAttempt añade un evento (:22–25). No se ejecutó migración alguna ni se compararon perfiles reales, backups o SHAs previos. Esto verifica el contrato del corte, no una restauración real de perfil.

### Orden pedagógico, duplicados y fuentes

Se contrastó cada objetivo seguido con sus prerequisitos y primera introducción en los planes: **no apareció una referencia de prerequisito a una introducción posterior** en esta muestra. El generador distingue requisito `introduced` de la misma lección y `independent-recall` previo (:233–252); las formas escritas requieren presentar el significado (:279–286). Esta coherencia de grafo no prueba que todo vocabulario o toda sintaxis incidental del ejemplo ya se domine.

No hay IDs duplicados en las tres poblaciones fuente. Hay **743 pares lema/lectura en 744 filas**: 病室 aparece como `word.n4.d01.byoushitsu` y `word.n4.d07.26`, fuera de las 70 filas. Es una observación de población, no un error adicional del denominador. Hay nueve aliases explícitos a N5 fuera de la muestra; descontarlos da 735 items propios y 734 lemas/pares distintos propios. No se confunde ese cómputo con 744 lemas nuevos netos.

En las filas muestreadas se identificaron coincidencias exactas con items N5 para L21 用事, L22 一週間, L23 近く y L25 集まる. Conservan IDs/objetivos N4, incluido reconocimiento escrito de kanji, y no se presentan aquí como vocabulario nuevo neto. La muestra léxica no repite un mismo par en otra fila N4.

Las procedencias de léxico, licencia CC-BY-SA-4.0 y autoría original de ejemplos están en las tablas. Gramática/textos declaran referencia editorial y `Shirube-Original-1.0`. La referencia al temario es trazabilidad curricular, **no autoridad externa de corrección lingüística**. Las bandas N4 y la frecuencia de selección no se convierten en requisitos oficiales JLPT.

## 4. Revisión lingüística y editorial de las 70 filas

### Cómo leer las fichas

Cada ubicación `familia/n4-…json · array[índice]` se resuelve bajo `src/content/`; el manifiesto de §8 da su hash de bytes. Las tareas y posiciones derivadas se enumeran en §7.

**C1 — objetivo contextual sin identificar:** el proyector presenta la oración completa para `meaning.context` y `reading.context`, pero la UI de pregunta no destaca ni nombra el segmento objetivo. La identidad del item existe internamente; la pregunta no muestra necesariamente cuál de las palabras se solicita. `beginner-practice.tsx:145–153` muestra consigna/estímulo y no aplica los segments de enseñanza como marca del objetivo. Corregir centralmente el contrato de proyección/representación, sin una excepción por palabra: señalar el segmento para lectura/significado.

**C2 — cloze sin clave semántica:** 27 filas tienen `form.context` con hueco y revisión 2. La consigna pide diccionario, pero no incluye la glosa. Mostrar en español el concepto dueño o la traducción contextual pertinente, manteniendo oculta la respuesta japonesa. Las alternativas de significado diferente que siguen son pruebas de subespecificación de la consigna, **no propuestas de respuestas sinónimas**. `form.gloss` sí muestra `meaningEs`; ese dato no se incorpora automáticamente al cloze ni al encabezado de la pregunta.

**H3 — lectura flexionada:** nueve filas conservan la consigna «lectura de la palabra» con una forma flexionada en el contexto y respuesta única de lema. Cambiarla a lectura de diccionario o declarar la lectura contextual en su contrato dueño. No agregar lecturas por excepciones en el evaluador. La tarea de forma `form.context` sí pide expresamente diccionario; volver de una forma flexionada al lema es una operación lingüística y no se iguala a copiar una respuesta literal ya resuelta.

**Revisión humana:** todas las filas requieren aprobación humana antes de declararse `revisado`; la última columna solo distingue prioridad dentro de esa obligación. «Normal» no significa exenta.

### 4.1 Léxico — 36 filas

JMdict respalda las 36 correspondencias literales de lema/lectura; ver §5. La columna de contrato reproduce las glosas aceptadas en la fuente. Las oraciones se citan para poder examinar sentido, registro, partículas y lectura contextual.

**L01 — 規則／きそく — Moderado.** `lexicon/n4-d01-normas-peticiones.json · entries[3]` · `word.n4.d01.kisoku` · `batch.n4.d01.l01`.

Contrato: «norma», «regla», «reglamento». Ejemplo: 「この規則を、みんなで守っています。」 (Todos cumplimos esta norma.).

C1/C2. «この＿＿を、みんなで守っています。» no identifica «norma/regla/reglamento»; «約束» también encaja pero significa promesa, no una variante de 規則. Dar la clave española «norma/regla» y señalar 規則 al pedir significado/lectura. Revisión humana: normal.

**L02 — 火事／かじ — Moderado.** `lexicon/n4-d01-normas-peticiones.json · entries[8]` · `word.n4.d01.kaji` · `batch.n4.d01.l02`.

Contrato: «incendio», «fuego». Ejemplo: 「火事のときは、あわてずに外へ出てください。」 (Si hay un incendio, sal afuera sin perder la calma.).

C1/C2. «＿＿のときは、あわてずに外へ出てください。» permite situaciones diferentes de un incendio; 地震 no es sinónimo de 火事. Añadir «incendio» como concepto; conservar «fuego» solo con el sentido de incendio. Revisión humana: normal.

**L03 — 直す／なおす — Moderado.** `lexicon/n4-d01-normas-peticiones.json · entries[46]` · `word.n4.d01.naosu` · `batch.n4.d01.l07`.

Contrato: «reparar», «arreglar», «corregir». Ejemplo: 「父といっしょに、古い時計を直しました。」 (Reparé el reloj viejo junto con mi padre.).

H3/C1. El contexto contiene 直しました, cuya lectura superficial es なおしました; reading.context acepta solo なおす. Especificar lectura del lema o evaluar la forma contextual. form.context sí pide diccionario: pasar de 直しました a 直す es una transformación real, no copia literal. Revisión humana: normal.

**L04 — 大学院／だいがくいん — Moderado.** `lexicon/n4-d02-experiencia-planes.json · entries[24]` · `word.n4.d02.daigakuin` · `batch.n4.d02.l04`.

Contrato: «posgrado», «postgrado», «escuela de posgrado». Ejemplo: 「来年、大学院で日本語を研究する予定です。」 (El próximo año planeo investigar japonés en un posgrado.).

C1/C2. «来年、＿＿で日本語を研究する予定です。» no determina una escuela de posgrado; 大学 también encaja y es otro concepto. Dar «escuela de posgrado». «Posgrado» es una glosa admisible, pero conviene distinguir institución y estudios. Revisión humana: normal.

**L05 — 上映／じょうえい — Moderado.** `lexicon/n4-d02-experiencia-planes.json · entries[33]` · `word.n4.d02.jouei` · `batch.n4.d02.l05`.

Contrato: «proyección», «proyectar», «exhibición». Ejemplo: 「今夜、駅前の映画館で新しい映画が上映されます。」 (Esta noche proyectan una película nueva en el cine frente a la estación.).

C1/C2. «今夜、駅前の映画館で新しい映画が＿＿されます。» favorece 上映, pero no distingue de 公開 en ciertos contextos. La glosa «proyección» debe acompañar la tarea. 上映 + されます es morfología coherente; no se pide escribir 上映する dentro del hueco. Revisión humana: normal.

**L06 — 変わる／かわる — Moderado.** `lexicon/n4-d02-experiencia-planes.json · entries[40]` · `word.n4.d02.kawaru` · `batch.n4.d02.l06`.

Contrato: «cambiar», «cambiarse», «variar». Ejemplo: 「季節が変わると、町の景色も変わります。」 (Cuando cambian las estaciones, también cambia el paisaje del pueblo.).

C1/C2. En «季節が＿＿と、町の景色も変わります。» la segunda cláusula ya proporciona 変わります. Recuperar 変わる implica volver a diccionario; el ejercicio aporta la raíz y no demuestra evocación léxica desde significado. Identificar «cambiar» y declarar el alcance de transformación. Revisión humana: normal.

**L07 — 持ち物／もちもの — Moderado.** `lexicon/n4-d03-capacidad-favores-razones.json · entries[8]` · `word.n4.d03.mochimono` · `batch.n4.d03.l02`.

Contrato: «pertenencias», «efectos personales», «cosas personales», «objetos personales». Ejemplo: 「会場に入る前に、持ち物を確認してください。」 (Por favor, revisa tus pertenencias antes de entrar al recinto.).

C1/C2. «会場に入る前に、＿＿を確認してください。» también admite una entrada o documento, que no son variantes de «pertenencias». Dar esa clave española; 持ち物 y もちもの están bien anclados en JMdict. Revisión humana: normal.

**L08 — 説明／せつめい — Moderado.** `lexicon/n4-d03-capacidad-favores-razones.json · entries[11]` · `word.n4.d03.setsumei` · `batch.n4.d03.l02`.

Contrato: «explicación», «explicar», «aclaración». Ejemplo: 「先生が、新しい予定を説明しました。」 (La profesora explicó el nuevo plan.).

C1/C2. «先生が、新しい予定を＿＿しました。» no fija «explicar»: otras acciones sobre un plan son posibles. Añadir la clave «explicación/explicar». El uso de 説明 con しました es correcto; no exigir せつめいする como respuesta al lema nominal. Revisión humana: normal.

**L09 — 物語る／ものがたる — Moderado.** `lexicon/n4-d03-capacidad-favores-razones.json · entries[42]` · `word.n4.d03.monogataru` · `batch.n4.d03.l07`.

Contrato: «relatar», «contar», «narrar», «revelar», «reflejar». Ejemplo: 「その表情が、うれしい気持ちを物語っています。」 (Su expresión cuenta lo feliz que se siente.).

H3/C1. 物語っています se lee ものがたっています, frente al único ものがたる de reading.context. Aclarar diccionario/contexto. El uso figurado de la expresión facial está respaldado por el segundo sentido de JMdict; «relatar» solo sería una clave contextual insuficiente, pero la fuente también acepta «revelar/reflejar». Revisión humana: prioritaria.

**L10 — 主人公／しゅじんこう — Moderado.** `lexicon/n4-d04-conexion-relato-comparacion.json · entries[28]` · `word.n4.d04.shujinkou` · `batch.n4.d04.l05`.

Contrato: «protagonista». Ejemplo: 「主人公が町を歩きます。」 (El protagonista camina por la ciudad.).

C1/C2. «＿＿が町を歩きます。» no comunica «protagonista»; 友達 encaja pero no tiene ese significado. No agregar 友達 como respuesta a 主人公: mostrar la clave española «protagonista», sin mostrar 主人公 antes de recuperar su forma. Revisión humana: normal.

**L11 — 調べる／しらべる — Moderado.** `lexicon/n4-d04-conexion-relato-comparacion.json · entries[38]` · `word.n4.d04.shiraberu` · `batch.n4.d04.l06`.

Contrato: «investigar», «consultar». Ejemplo: 「図書館で町の歴史を調べます。」 (Investigo la historia de la ciudad en la biblioteca.).

H3/C1. 調べます se lee しらべます, pero se exige しらべる sin pedir forma de diccionario en reading.context. Pedirla explícitamente o declarar la lectura flexionada. Investigar la historia en la biblioteca es un uso natural de 調べる. Revisión humana: normal.

**L12 — 小鳥／ことり — Moderado.** `lexicon/n4-d04-conexion-relato-comparacion.json · entries[61]` · `word.n4.d04.kotori` · `batch.n4.d04.l09`.

Contrato: «pajarito», «pájaro pequeño». Ejemplo: 「公園で小鳥を見ました。」 (Vi un pajarito en el parque.).

C1/C2. «公園で＿＿を見ました。» no distingue pajarito de cualquier otra cosa vista en un parque. Dar «pajarito/pájaro pequeño»; no aceptar 鳥 automáticamente como equivalente exacto, pues pierde el matiz de tamaño. Revisión humana: normal.

**L13 — 会員／かいいん — Moderado.** `lexicon/n4-d05-condicion-consejo.json · entries[7]` · `word.n4.d05.kaiin` · `batch.n4.d05.l02`.

Contrato: «miembro», «socio». Ejemplo: 「会員は、明日集まるそうです。」 (Dicen que los miembros se reunirán mañana.).

C1/C2. «＿＿は、明日集まるそうです。» no identifica miembros/socios frente a otros grupos. Añadir esa clave; no ampliar indiscriminadamente a 学生 u otros sujetos. 会員 tiene sentido y lectura correctos. Revisión humana: normal.

**L14 — 会長／かいちょう — Moderado.** `lexicon/n4-d05-condicion-consejo.json · entries[9]` · `word.n4.d05.kaichou` · `batch.n4.d05.l02`.

Contrato: «presidente», «presidenta», «presidente de una asociación», «director de una asociación». Ejemplo: 「会長は、予定を説明しました。」 (El presidente explicó el plan.).

C1/C2. «＿＿は、予定を説明しました。» no determina presidente de una asociación. Dar ese rol en español; 社長 no es un sinónimo general de 会長. Revisar la variante femenina «directora de una asociación» si se mantiene «director». Revisión humana: normal.

**L15 — 立場／たちば — Moderado.** `lexicon/n4-d05-condicion-consejo.json · entries[38]` · `word.n4.d05.tachiba` · `batch.n4.d05.l06`.

Contrato: «posición», «punto de vista». Ejemplo: 「相手の立場で考えることも大切です。」 (También es importante pensar desde la posición de la otra persona.).

C1/C2. «相手の＿＿で考えることも大切です。» favorece «posición/punto de vista», pero debe identificar el concepto. Pedir a una persona experta el matiz de 立場で frente a 立場に立って; no declarar incorrecta la construcción actual solo por preferencia idiomática. Revisión humana: prioritaria.

**L16 — 中止／ちゅうし — Moderado.** `lexicon/n4-d06-voces-instrucciones.json · entries[1]` · `word.n4.d06.chuushi` · `batch.n4.d06.l02`.

Contrato: «suspensión», «cancelación», «cancelar», «suspender». Ejemplo: 「強い雨のため、今日の試合は中止になりました。」 (Debido a la fuerte lluvia, el partido de hoy fue cancelado.).

C1/C2. «強い雨のため、今日の試合は＿＿になりました。» puede describir cancelación o aplazamiento; 延期 no equivale a 中止. Dar «cancelación/suspensión» con el matiz deseado. 中止になりました es correcto. Revisión humana: normal.

**L17 — 使用者／しようしゃ — Moderado.** `lexicon/n4-d06-voces-instrucciones.json · entries[48]` · `word.n4.d06.shiyousha` · `batch.n4.d06.l08`.

Contrato: «usuario», «persona que utiliza algo». Ejemplo: 「使用者は、番号を入力してください。」 (Los usuarios deben introducir un número.).

C1/C2. «＿＿は、番号を入力してください。» no identifica al usuario frente a solicitante/visitante. Añadir «persona que utiliza el servicio». El sentido «usuario» existe en JMdict; no importar el sentido alternativo «empleador» a esta oración. Revisión humana: normal.

**L18 — 子会社／こがいしゃ — Moderado.** `lexicon/n4-d06-voces-instrucciones.json · entries[54]` · `word.n4.d06.kogaisha` · `batch.n4.d06.l04`.

Contrato: «empresa subsidiaria», «subsidiaria», «filial», «empresa filial». Ejemplo: 「会社には、海外に子会社があります。」 (La empresa tiene una filial en el extranjero.).

C1/C2. «会社には、海外に＿＿があります。» permite filial, sucursal u oficina; 支店 no equivale jurídicamente a 子会社. La clave debe decir «empresa filial/subsidiaria». La lectura こがいしゃ y el segmento がい en palabra son coherentes. Revisión humana: normal.

**L19 — 申す／もうす — Moderado.** `lexicon/n4-d07-servicios-trato.json · entries[0]` · `word.n4.d07.01` · `batch.n4.d07.l01`.

Contrato: «decir», «llamarse», «decir (forma humilde)», «presentarse como». Ejemplo: 「受付で「山田」と申します。」 (En recepción, me presento como Yamada.).

H3/C1. 申します se lee もうします; reading.context exige もうす. Especificar lectura del lema. La presentación «山田と申します» es plausible; «forma humilde» requiere precisar el trato al interlocutor, sin confundir 申す con elevar al sujeto. Revisión humana: prioritaria.

**L20 — 住む／すむ — Moderado.** `lexicon/n4-d07-servicios-trato.json · entries[13]` · `word.n4.d07.14` · `batch.n4.d07.l02`.

Contrato: «vivir», «residir». Ejemplo: 「駅の近くに住んでいます。」 (Vivo cerca de la estación.).

H3/C1. 住んでいます se lee すんでいます, no el lema すむ exigido sin aclaración. Separar lectura superficial y normalización al diccionario. La partícula に en 駅の近くに住んでいます es correcta. Revisión humana: normal.

**L21 — 用事／ようじ — Moderado.** `lexicon/n4-d07-servicios-trato.json · entries[56]` · `word.n4.d07.57` · `batch.n4.d07.l09`.

Contrato: «asunto», «recado». Ejemplo: 「用事が終わったら、駅で友達に会います。」 (Cuando termine el recado, me reuniré con un amigo en la estación.).

C1/C2. «＿＿が終わったら、駅で友達に会います。» admite trabajo, clase o recado. Dar «asunto pendiente/recado»; no convertir 仕事 en variante de 用事. La coincidencia N5 se mantiene como identidad N4 con reconocimiento de kanji propio, no como nuevo lema neto. Revisión humana: normal.

**L22 — 一週間／いっしゅうかん — Moderado.** `lexicon/n4-d08-integracion-entorno.json · entries[37]` · `word.n4.d08.38` · `batch.n4.d08.l06`.

Contrato: «una semana». Ejemplo: 「一週間、田舎にいました。」 (Estuve una semana en el campo.).

C1/C2. «＿＿、田舎にいました。» no fija una semana frente a otras duraciones. Dar «una semana». La lectura いっしゅうかん y la partición contextual 一=いっ・週=しゅう・間=かん son coherentes; no generalizarlas a lecturas aisladas. Revisión humana: normal.

**L23 — 近く／ちかく — Moderado.** `lexicon/n4-d08-integracion-entorno.json · entries[38]` · `word.n4.d08.39` · `batch.n4.d08.l06`.

Contrato: «cerca», «proximidad». Ejemplo: 「駅の近くに本屋があるので、帰りに寄ります。」 (Como hay una librería cerca de la estación, pasaré por ahí al volver.).

C1/C2. «駅の＿＿に本屋があるので、帰りに寄ります。» admite cerca, delante o al lado. Dar «cerca/proximidad» y conservar las diferencias de sentido; no añadir 前 o 隣 como sinónimos de 近く. Revisión humana: normal.

**L24 — 乗り物／のりもの — Moderado.** `lexicon/n4-d08-integracion-entorno.json · entries[40]` · `word.n4.d08.41` · `batch.n4.d08.l06`.

Contrato: «medio de transporte», «vehículo», «transporte». Ejemplo: 「この公園には、子どもが楽しめる乗り物があります。」 (En este parque hay atracciones que los niños pueden disfrutar.).

C1/C2 + sentido contextual. JMdict #1600530 tiene el sentido de atracción de feria/parque. El ejemplo se traduce «atracciones», pero meaning.context solo acepta medio de transporte/vehículo/transporte. Añadir ese sentido contextual en la fuente, con alcance explícito, o cambiar el ejemplo al sentido enseñado; no afirmar que 乗り物 sea incorrecto aquí. Revisión humana: prioritaria.

**L25 — 集まる／あつまる — Moderado.** `lexicon/n4-d09-cambio-nominalizacion-preguntas.json · entries[39]` · `word.n4.d09.40` · `batch.n4.d09.l06`.

Contrato: «reunirse», «juntarse». Ejemplo: 「友達は駅の前に集まりました。」 (Mis amigos se reunieron frente a la estación.).

H3/C1. 集まりました se lee あつまりました; reading.context acepta solo あつまる. Aclarar qué se lee. 駅の前に集まる es coherente. La coincidencia N5 no crea evidencia nueva por sí sola; la identidad y el objetivo de lectura N4 permanecen separados. Revisión humana: normal.

**L26 — 心強い／こころづよい — Moderado.** `lexicon/n4-d09-cambio-nominalizacion-preguntas.json · entries[55]` · `word.n4.d09.56` · `batch.n4.d09.l08`.

Contrato: «reconfortante», «dar seguridad». Ejemplo: 「友達が一緒に来てくれて心強かったです。」 (Me sentí respaldado porque mi amigo vino conmigo.).

H3/C1. 心強かったです corresponde a こころづよかったです, mientras el contrato pide de hecho こころづよい. Aclarar lectura de diccionario. El ejemplo expresa sentirse respaldado/reconfortado, sentido compatible con JMdict; la glosa verbal «dar seguridad» necesita encaje contextual. Revisión humana: normal.

**L27 — 泣く／なく — Moderado.** `lexicon/n4-d09-cambio-nominalizacion-preguntas.json · entries[60]` · `word.n4.d09.61` · `batch.n4.d09.l09`.

Contrato: «llorar». Ejemplo: 「映画を見て、妹が泣きました。」 (Mi hermana menor lloró al ver la película.).

H3/C1. 泣きました se lee なきました; la única lectura aceptada es なく. Pedir diccionario o aceptar la lectura contextual como tal. No hay error en 泣く ni en la causa expresada por 映画を見て. Revisión humana: normal.

**L28 — 非常に／ひじょうに — Moderado.** `lexicon/n4-d10-proposito-evidencia-tiempo-conectores.json · entries[8]` · `word.n4.d10.09` · `batch.n4.d10.l02`.

Contrato: «muy», «sumamente». Ejemplo: 「今日は非常に寒いです。」 (Hoy hace mucho frío.).

C1/C2. «今日は＿＿寒いです。» admite diversos grados/intensificadores; とても y すごく son cercanos, aunque difieren en registro. Dar «sumamente/muy» y delimitar el registro que se quiere practicar, o admitir las variantes justificadas por la tarea. 非常に sí figura como entrada propia en JMdict. Revisión humana: normal.

**L29 — 地理／ちり — Moderado.** `lexicon/n4-d10-proposito-evidencia-tiempo-conectores.json · entries[32]` · `word.n4.d10.33` · `batch.n4.d10.l05`.

Contrato: «geografía». Ejemplo: 「地理の授業で、川の長さを調べました。」 (En geografía investigamos la longitud de un río.).

C1/C2. «＿＿の授業で、川の長さを調べました。» favorece geografía, pero no excluye matemáticas u otras clases. Dar «geografía»; no aceptar esas materias como sinónimos. 地理／ちり es correcto. Revisión humana: normal.

**L30 — 消しゴム／けしごむ — Moderado.** `lexicon/n4-d10-proposito-evidencia-tiempo-conectores.json · entries[40]` · `word.n4.d10.41` · `batch.n4.d10.l06`.

Contrato: «borrador», «goma de borrar», «goma». Ejemplo: 「消しゴムを使って、間違いを消しました。」 (Usé el borrador para quitar el error.).

C1/C2. «＿＿を使って、間違いを消しました。» no identifica por sí solo un borrador: existen otros medios de corregir. Añadir «goma de borrar». JMdict admite expresamente けしごむ; no diagnosticar una lectura inválida por mezclar katakana en la grafía 消しゴム. Revisión humana: normal.

**L31 — 見える／みえる — Moderado.** `lexicon/n4-d11-habito-deseo-continuidad.json · entries[26]` · `word.n4.d11.27` · `batch.n4.d11.l04`.

Contrato: «verse», «ser visible». Ejemplo: 「窓から、海が見えます。」 (Desde la ventana se ve el mar.).

H3/C1. 見えます se lee みえます; reading.context acepta みえる. Aclarar diccionario/contexto. 見える expresa visibilidad; no sustituir automáticamente por el potencial 見られる, que no es la misma perspectiva. Revisión humana: normal.

**L32 — 郊外／こうがい — Moderado.** `lexicon/n4-d11-habito-deseo-continuidad.json · entries[29]` · `word.n4.d11.30` · `batch.n4.d11.l05`.

Contrato: «suburbios», «afueras». Ejemplo: 「郊外の公園で、自転車に乗りました。」 (Monté en bicicleta en un parque de las afueras.).

C1/C2. «＿＿の公園で、自転車に乗りました。» no sitúa el parque en las afueras frente a la ciudad u otro lugar. Dar «afueras/suburbios». La glosa y el ejemplo de 郊外 son coherentes. Revisión humana: normal.

**L33 — 人形／にんぎょう — Moderado.** `lexicon/n4-d11-habito-deseo-continuidad.json · entries[42]` · `word.n4.d11.43` · `batch.n4.d11.l07`.

Contrato: «muñeco», «muñeca». Ejemplo: 「妹に、人形をあげました。」 (Le regalé una muñeca a mi hermana menor.).

C1/C2. «妹に、＿＿をあげました。» permite cualquier regalo. 本 no es una variante de «muñeca» aunque encaje en la oración. Mostrar la clave española «muñeco/muñeca» y conservar 人形 oculto hasta la respuesta. Revisión humana: normal.

**L34 — 講義／こうぎ — Moderado.** `lexicon/n4-d12-deferencia-integracion.json · entries[20]` · `word.n4.d12.21` · `batch.n4.d12.l03`.

Contrato: «clase magistral», «conferencia». Ejemplo: 「大学で、先生の講義を聞きました。」 (Escuché la conferencia del profesor en la universidad.).

C1/C2. «大学で、先生の＿＿を聞きました。» permite clase magistral, explicación o relato. Dar «clase magistral/conferencia»; no ampliar a 説明 como si fuera siempre el mismo concepto. El sentido de 講義 está anclado en JMdict. Revisión humana: normal.

**L35 — 高等学校／こうとうがっこう — Moderado.** `lexicon/n4-d12-deferencia-integracion.json · entries[24]` · `word.n4.d12.25` · `batch.n4.d12.l04`.

Contrato: «escuela secundaria superior», «secundaria superior», «bachillerato», «preparatoria». Ejemplo: 「この高等学校には、講堂があります。」 (Esta escuela secundaria superior tiene un auditorio.).

C1/C2. «この＿＿には、講堂があります。» no distingue secundaria superior de universidad u otra institución. Dar «escuela secundaria superior». La lectura こうとうがっこう es correcta; がっ corresponde a 学 dentro de esta palabra. Revisión humana: normal.

**L36 — 売り場／うりば — Moderado.** `lexicon/n4-d12-deferencia-integracion.json · entries[40]` · `word.n4.d12.41` · `batch.n4.d12.l06`.

Contrato: «sección de ventas», «mostrador». Ejemplo: 「売り場で、新しいかばんを見ました。」 (Vi un bolso nuevo en la sección de ventas.).

C1/C2. «＿＿で、新しいかばんを見ました。» no identifica una sección de ventas frente a una tienda u otro lugar. Dar «sección de ventas/mostrador» y ajustar el matiz de mostrador si se quiere una zona, no un mueble. 売り場 y うりば son correctos. Revisión humana: normal.

### 4.2 Gramática — 24 filas

Se inspeccionaron explicación, contraste, ejemplos, los tres drills y sus proyecciones. Los estímulos y respuestas de los dos drills independientes se reproducen a continuación; la nota también contempla el guided usado por los repasos. «Transformación acotada» significa aplicación escrita de una forma solicitada, no producción libre, habla o elección autónoma de registro.

**G01 — V diccionario／Vない — Sin hallazgo.** `grammar/n4-d01-normas-peticiones.json · patterns[1]` · `pat.n4.d01.plain-verb-forms` · `batch.n4.d01.l02`.

| Drill | Consigna | Estímulo | Respuestas declaradas | Revisión |
| --- | --- | --- | --- | --- |
| .independent.1 | Escribe en japonés: hoy no como carne. | 今日は肉を食べる（否定） | 「きょうはにくをたべない」 | 1 (ausente) |
| .independent.2 | Usa la forma diccionario del verbo y responde en japonés. | Como carne. | 「にくをたべる」 | 2 |

La corrección de independent.2 es efectiva: estímulo español «Como carne.» y respuesta にくをたべる, revisión 2. independent.1 exige 食べる→食べない: la negación cambia la forma objetivo. No es una transliteración de la respuesta ya resuelta. Mantener estos alcances; no inferir conjugación general por dos ejemplos. Revisión humana: normal.

**G02 — Vている — Sin hallazgo.** `grammar/n4-d01-normas-peticiones.json · patterns[7]` · `pat.n4.d01.teiru-state` · `batch.n4.d01.l08`.

| Drill | Consigna | Estímulo | Respuestas declaradas | Revisión |
| --- | --- | --- | --- | --- |
| .independent.1 | Completa en hiragana: 水道が直る / ている | 水道が直る / ている | 「すいどうがなおっています」 | 1 (ausente) |
| .independent.2 | Completa en hiragana: 床が乾く / ている | 床が乾く / ている | 「ゆかがかわいています」 | 1 (ausente) |

直る→直っている y 乾く→乾いている exigen construir て y el estado resultante. Los enunciados no contienen la forma resuelta. El contraste resultativo/en curso es pertinente. Conservar la cautela de que ている depende del verbo. Revisión humana: normal.

**G03 — Vたい／Vたがる — Sin hallazgo.** `grammar/n4-d02-experiencia-planes.json · patterns[3]` · `pat.n4.d02.want-to` · `batch.n4.d02.l04`.

| Drill | Consigna | Estímulo | Respuestas declaradas | Revisión |
| --- | --- | --- | --- | --- |
| .independent.1 | Escribe en hiragana: quiero participar en el próximo torneo. | 次の大会に出る / たい | 「つぎのたいかいにでたいです」 | 1 (ausente) |
| .independent.2 | Escribe en hiragana: mi amigo parece querer ver una obra nueva. | 友だちは新しい作品を見る / たがる | 「ともだちはあたらしいさくひんをみたがっています」 | 1 (ausente) |

出る→出たい y 見る→見たがっている prueban transformaciones diferentes y la perspectiva de deseo. No equivalen a producción libre desde significado, pero sí a aplicación acotada del patrón. La explicación dice «suele», por lo que no se diagnostica una prohibición absoluta de たい para terceros. Revisión humana: normal.

**G04 — Vことにする — Moderado.** `grammar/n4-d02-experiencia-planes.json · patterns[6]` · `pat.n4.d02.decide-yourself` · `batch.n4.d02.l07`.

| Drill | Consigna | Estímulo | Respuestas declaradas | Revisión |
| --- | --- | --- | --- | --- |
| .independent.1 | Escribe en japonés con ～ことにする, en pasado cortés. | Decidiste leer este libro. | 「このほんをよむことにしました」 | 2 |
| .independent.2 | Escribe en japonés con ～ことにする, en pasado cortés. | Decidiste continuar estudiando. | 「がくしゅうをつづけることにしました」 | 2 |

La fuga de respuesta está corregida: los dos estímulos son españoles y declaran pasado cortés con ～ことにする (revisión 2). Persiste cierre léxico: «Decidiste continuar estudiando» también permite べんきょうをつづけることにしました, mientras solo se acepta がくしゅうをつづけることにしました. Precisar léxico o declarar variantes; no aceptar ことになりました, que cambia quién decide. Revisión humana: normal.

**G05 — あげる／くれる — Sin hallazgo.** `grammar/n4-d03-capacidad-favores-razones.json · patterns[2]` · `pat.n4.d03.giving-receiving` · `batch.n4.d03.l03`.

| Drill | Consigna | Estímulo | Respuestas declaradas | Revisión |
| --- | --- | --- | --- | --- |
| .independent.1 | Escribe en japonés: le regalé una herramienta a mi amigo. | 私は友だちに道具をあげる（過去）。 | 「わたしはともだちにどうぐをあげました」 | 1 (ausente) |
| .independent.2 | Escribe en japonés: mi amigo me regaló una herramienta. | 友だちが私に道具をくれる（過去）。 | 「ともだちがわたしにどうぐをくれました」 | 1 (ausente) |

あげる／くれる y las partículas de donante/receptor son coherentes; las tareas exigen pasado. Como el verbo de perspectiva ya viene dado, miden conjugación/ensamblado con esa perspectiva, no elección autónoma de quién da. Conservar esa limitación al interpretar evidencia. Revisión humana: prioritaria.

**G06 — ～ので — Moderado.** `grammar/n4-d03-capacidad-favores-razones.json · patterns[8]` · `pat.n4.d03.node-reason` · `batch.n4.d03.l10`.

| Drill | Consigna | Estímulo | Respuestas declaradas | Revisión |
| --- | --- | --- | --- | --- |
| .independent.1 | Escribe en japonés usando ～ので, de forma cortés. | Como no tengo tiempo, volveré antes. | 「じかんがないので、さきにかえります」 / 「じかんがないのでさきにかえります」 | 2 |
| .independent.2 | Escribe en japonés usando ～ので, de forma cortés. | Como hoy estoy preocupado, pediré consejo. | 「きょうはふあんなので、そうだんします」 / 「きょうはふあんなのでそうだんします」 | 2 |

Los estímulos españoles corregidos ya no muestran la frase japonesa; las dos tareas llevan revisión 2. «Preocupado» puede formularse con しんぱい y «pedir consejo» con otras expresiones compatibles; solo se acepta ふあんなのでそうだんします. El guided añade きょういん sin pedir un destinatario. Precisar «inquieto / consultar» y destinatario, o ampliar respuestas justificadas. No aceptar から cuando se exige ので. Revisión humana: normal.

**G07 — い-adj-くて／な-adj・N-で — Sin hallazgo.** `grammar/n4-d04-conexion-relato-comparacion.json · patterns[0]` · `pat.n4.d04.adjective-link` · `batch.n4.d04.l01`.

| Drill | Consigna | Estímulo | Respuestas declaradas | Revisión |
| --- | --- | --- | --- | --- |
| .independent.1 | Escribe que la estación es tranquila y limpia. | 静か + きれい | 「えきはしずかできれいです」 | 1 (ausente) |
| .independent.2 | Une las descripciones sin cambiar su sentido. | このみせは大きいです。便利です。 | 「このみせはおおきくてべんりです」 | 1 (ausente) |

静か + きれい exige escoger で; 大きい exige 大きくて. Hay transformación pertinente del tipo de adjetivo y no está resuelta toda la respuesta. Los ejemplos son naturales; el contraste con secuencia temporal evita una equivalencia excesiva. Revisión humana: normal.

**G08 — ～けれど／～けど／～が — Moderado.** `grammar/n4-d04-conexion-relato-comparacion.json · patterns[1]` · `pat.n4.d04.kedo-contrast` · `batch.n4.d04.l02`.

| Drill | Consigna | Estímulo | Respuestas declaradas | Revisión |
| --- | --- | --- | --- | --- |
| .independent.1 | Escribe en japonés una consulta cortés que empiece con una disculpa, usando ～が. | Disculpe, ¿en qué dirección está la estación? | 「すみませんがえきはどちらですか」 | 2 |
| .independent.2 | Expresa que la habitación es pequeña, pero está limpia. | 小さいです。きれいです。 | 「へやはちいさいけれどきれいです」 | 1 (ausente) |

independent.1 ya pide consulta con ～が desde español (revisión 2). En independent.2 la propia regla permite forma cortés + けれど, pero solo se admite へやはちいさいけれどきれいです; へやはちいさいですけれどきれいです queda fuera. Precisar llano/cortés y variante del conector, o aceptar las declaradas por la explicación. No exigir todas las formas de けど si la consigna las restringe. Revisión humana: normal.

**G09 — forma llana + と思います／と思っています — Sin hallazgo.** `grammar/n4-d05-condicion-consejo.json · patterns[4]` · `pat.n4.d05.opinion` · `batch.n4.d05.l07`.

| Drill | Consigna | Estímulo | Respuestas declaradas | Revisión |
| --- | --- | --- | --- | --- |
| .independent.1 | Explica que piensas que es mejor salir temprano. | はやく出る / ほうがいい | 「はやくでたほうがいいとおもいます」 | 1 (ausente) |
| .independent.2 | Da una razón para opinar que sería mejor consultar a un médico; usa ほうがいいと思います. | ねつがあるから / いしゃにそうだんする | 「ねつがあるからいしゃにそうだんしたほうがいいとおもいます」 | 1 (ausente) |

La segunda consigna ahora solicita expresamente razón + ほうがいいと思います, lo que coincide con la respuesta. La primera transforma 出る en 出たほうがいい. Se aplica recomendación/opinión con material dado; no acredita opinión libre ni certeza del contenido. Revisión humana: normal.

**G10 — cláusula citada + と言う／と言っていました — Moderado.** `grammar/n4-d05-condicion-consejo.json · patterns[5]` · `pat.n4.d05.reported-speech` · `batch.n4.d05.l08`.

| Drill | Consigna | Estímulo | Respuestas declaradas | Revisión |
| --- | --- | --- | --- | --- |
| .independent.1 | Cuenta lo que la presidenta dijo sobre el horario. | かいちょう / あつまるじかん / はちじ | 「かいちょうはあつまるじかんははちじだといいました」 | 1 (ausente) |
| .independent.2 | Reporta en japonés una instrucción previa de no salir; usa la cita cortés ～ないでください y ～と言っていました. | No salgas de casa. | 「そとへでないでくださいといっていました」 | 2 |

independent.2 ya no muestra la cita japonesa y exige ～ないでください＋と言っていました (revisión 2). El cierre conserva solo そとへでないでくださいといっていました, aunque «No salgas de casa» admite いえをでないでくださいといっていました. Precisar «al exterior» o declarar variante. independent.1 permite otras colocaciones válidas de は/が para el horario; acotar el molde. No sustituir automáticamente 言っていました por 言いました cuando se exige la primera. Revisión humana: normal.

**G11 — Vさせる／Vせる (causativa) — Sin hallazgo.** `grammar/n4-d06-voces-instrucciones.json · patterns[2]` · `pat.n4.d06.causative` · `batch.n4.d06.l03`.

| Drill | Consigna | Estímulo | Respuestas declaradas | Revisión |
| --- | --- | --- | --- | --- |
| .independent.1 | Di que el gerente hizo que el empleado escribiera el informe. | てんちょう / しゃいん / れぽーとを書く | 「てんちょうはしゃいんにれぽーとをかかせました」 | 1 (ausente) |
| .independent.2 | Expresa que la directora hizo correr a los atletas. | かんとく / そうしゃ / はしる | 「かんとくはそうしゃをはしらせました」 | 1 (ausente) |

読む→読ませる・書く→書かせる・走る→走らせる y la distribución に/を son pertinentes. La explicación distingue permiso y coerción y no las identifica siempre. La tarea produce causativa con agentes dados; no demuestra selección pragmática libre. Revisión humana: normal.

**G12 — imperativo／～な／～なさい — Leve.** `grammar/n4-d06-voces-instrucciones.json · patterns[5]` · `pat.n4.d06.imperative-prohibition` · `batch.n4.d06.l06`.

| Drill | Consigna | Estímulo | Respuestas declaradas | Revisión |
| --- | --- | --- | --- | --- |
| .independent.1 | Da una orden directa para girar a la derecha. | 右へ曲がる / imperativo | 「みぎへまがれ」 / 「みぎにまがれ」 | 1 (ausente) |
| .independent.2 | Da una instrucción a una persona subordinada usando ～なさい. | しずかにする / なさい | 「しずかにしなさい」 | 1 (ausente) |

Las formas de prohibición, imperativo y なさい son correctas; se acepta 右へ/右に. «Persona subordinada» es una categoría social demasiado amplia para recomendar なさい sin contexto. Acotar a, por ejemplo, instrucción de docente a alumno o de adulto a menor y verificar trato; no trasladarlo sin más a trabajo entre adultos. Revisión humana: prioritaria.

**G13 — Vてくださる／Vていただく: favor en una relación de trato — Moderado.** `grammar/n4-d07-servicios-trato.json · patterns[3]` · `pat.n4.d07.honorific-benefactive` · `batch.n4.d07.l06`.

| Drill | Consigna | Estímulo | Respuestas declaradas | Revisión |
| --- | --- | --- | --- | --- |
| .independent.1 | Pide cortésmente que confirmen la hora de la cita usando ていただく. | 予約の時間を確認する → ていただく（依頼） | 「よやくのじかんをかくにんしていただけませんか」 | 1 (ausente) |
| .independent.2 | Expresa que recibiste ayuda para llegar a la estación usando ていただく. | 係の方に駅まで案内してもらう → ていただく（過去） | 「かかりのかたにえきまであんないしていただきました」 | 1 (ausente) |

La petición «usando ていただく» no exige forma interrogativa negativa, pero solo acepta ～していただけませんか; ～していただけますか también realiza una petición deferente. Declarar la restricción o ambas variantes. Separar humildad del receptor de elevar al benefactor: no enseñar que ていただく eleva al beneficiario. Las transformaciones no revelan ya toda la petición resuelta. Revisión humana: prioritaria.

**G14 — お／ご～になる・する: reconocimiento de construcciones frecuentes — Moderado.** `grammar/n4-d07-servicios-trato.json · patterns[4]` · `pat.n4.d07.honorific-constructions` · `batch.n4.d07.l07`.

| Drill | Consigna | Estímulo | Respuestas declaradas | Revisión |
| --- | --- | --- | --- | --- |
| .independent.1 | Expresa con ご～する que nos comunicaremos con usted más tarde. | 後ほどこちらから連絡します → ご～する | 「のちほどこちらからごれんらくします」 / 「ごれんらくします」 | 1 (ausente) |
| .independent.2 | Expresa en japonés de forma humilde que nos comunicaremos con usted más tarde. | Nos comunicaremos con usted más tarde. | 「ごれんらくします」 | 2 |

independent.2 (revisión 2) acepta solo ごれんらくします y rechaza のちほどこちらからごれんらくします, frase completa del propio ejemplo. Además, pide «más tarde» pero la respuesta corta no lo expresa. Añadir respuestas completas y la variante いたします si no se restringe する, o pedir únicamente el predicado. El alcance dueño dice reconocimiento, mientras el drill español exige producir la fórmula: alinear ese alcance. Revisión humana: prioritaria.

**G15 — Vてから: acciones antes de seguir una ruta — Sin hallazgo.** `grammar/n4-d08-integracion-entorno.json · patterns[0]` · `pat.n4.d08.te-kara-route` · `batch.n4.d08.l02`.

| Drill | Consigna | Estímulo | Respuestas declaradas | Revisión |
| --- | --- | --- | --- | --- |
| .independent.1 | Forma la oración con Vてから: revisa el pronóstico y después pregunta al empleado. | 天気予報を見る → てから / 駅員に聞く | 「てんきよほうをみてからえきいんにききます」 | 1 (ausente) |
| .independent.2 | Forma la oración con Vてから: compra el boleto y luego toma el tren expreso. | 切符を買う → てから / 急行に乗る | 「きっぷをかってからきゅうこうにのります」 | 1 (ausente) |

見る→見てから y 買う→買ってから exigen forma て y orden entre acciones. El molde está solicitado, pero las oraciones completas no están resueltas. Mide aplicación de secuencia, no selección independiente entre から causal y temporal. Revisión humana: normal.

**G16 — Vてしまう: resultado inesperado o acción completada — Sin hallazgo.** `grammar/n4-d08-integracion-entorno.json · patterns[3]` · `pat.n4.d08.te-shimau` · `batch.n4.d08.l08`.

| Drill | Consigna | Estímulo | Respuestas declaradas | Revisión |
| --- | --- | --- | --- | --- |
| .independent.1 | Expresa que la lluvia se intensificó y el partido terminó cancelado. | 雨が強くなる / 試合が中止になる → てしまう（過去） | 「あめがつよくなってしあいがちゅうしになってしまいました」 | 1 (ausente) |
| .independent.2 | Expresa que perdiste el boleto y te lamentas por ello. | 切符をなくす → てしまう（過去） | 「きっぷをなくしてしまいました」 | 1 (ausente) |

なくす→なくしてしまいました y los enlaces de la cancelación requieren transformar la forma verbal. La explicación admite terminación sin pesar y resultado no deseado; no impone que しまう siempre sea error. Mantener revisión pragmática humana. Revisión humana: normal.

**G17 — ～くなる／～になる — Leve.** `grammar/n4-d09-cambio-nominalizacion-preguntas.json · patterns[0]` · `pat.n4.d09.state-change` · `batch.n4.d09.l01`.

| Drill | Consigna | Estímulo | Respuestas declaradas | Revisión |
| --- | --- | --- | --- | --- |
| .independent.1 | Forma el cambio con ～くなる en pasado. | 店 / 多い / く なる（過去） | 「みせがおおくなりました」 | 1 (ausente) |
| .independent.2 | Di que el tiempo se puso templado usando ～くなる en pasado. | 天気 / 暖かい / くなる（過去） | 「てんきがあたたかくなりました」 / 「あたたかくなりました」 | 1 (ausente) |

La formación 多い→多くなりました y 元気→元気になりました es correcta. «天気が暖かくなりました» merece contraste idiomático con «暖かくなりました／気温が上がりました» según el sentido; la primera alternativa sin sujeto ya está admitida. No es una lectura o conjugación falsa confirmada. Revisión humana: prioritaria.

**G18 — Nominalización con の／こと; ～のは／～のが — Moderado.** `grammar/n4-d09-cambio-nominalizacion-preguntas.json · patterns[4]` · `pat.n4.d09.nominalization` · `batch.n4.d09.l10`.

| Drill | Consigna | Estímulo | Respuestas declaradas | Revisión |
| --- | --- | --- | --- | --- |
| .independent.1 | Forma una oración con のが. | 友達と話す / のが好きだ | 「ともだちとはなすのがすきです」 | 1 (ausente) |
| .independent.2 | Forma una oración con のは. | 毎日運動する / のは大事だ | 「まいにちうんどうするのはだいじです」 | 1 (ausente) |

El estímulo ya entrega のが好きだ／のは大事だ; convertirlo en です y unir fragmentos no prueba elegir nominalizador ni diferenciar の/こと. Además, la consigna no exige cortés pero rechaza los finales だ que el propio estímulo contiene. Solicitar cortés si ese es el ejercicio; para nominalización, retirar la unión resuelta o plantear una selección contextual escrita. No declarar intercambiables の y こと. Revisión humana: normal.

**G19 — ～かもしれない／～はずだ: posibilidad y expectativa — Moderado.** `grammar/n4-d10-proposito-evidencia-tiempo-conectores.json · patterns[2]` · `pat.n4.d10.probability-expectation` · `batch.n4.d10.l02`.

| Drill | Consigna | Estímulo | Respuestas declaradas | Revisión |
| --- | --- | --- | --- | --- |
| .independent.1 | Expresa en japonés una expectativa fundada sobre la llegada de Tanaka. | Tanaka ya debería haber llegado a casa. | 「たなかさんはもういえについたはずです」 | 2 |
| .independent.2 | Expresa en japonés que quizá mañana estará ocupado. | Mañana quizá esté ocupado. | 「あしたはいそがしいかもしれません」 | 2 |

Los dos estímulos españoles versionados eliminan la respuesta japonesa a la vista. El primero pide expectativa fundada (はず), el segundo posibilidad; el contrato solo admite finales corteses, aunque no se exige ese estilo. Pedirlo o declarar las formas llanas correspondientes y alternativas léxicas acotadas. No aceptar かもしれない como equivalente de la expectativa de はず sin atender al objetivo. Revisión humana: normal.

**G20 — ～とき／～間・～間に／～うちに — Moderado.** `grammar/n4-d10-proposito-evidencia-tiempo-conectores.json · patterns[3]` · `pat.n4.d10.relative-time` · `batch.n4.d10.l03`.

| Drill | Consigna | Estímulo | Respuestas declaradas | Revisión |
| --- | --- | --- | --- | --- |
| .independent.1 | Di cuándo jugabas a menudo en este parque; usa とき. | 子どものとき / この公園でよく遊ぶ（過去） | 「こどものときこのこうえんでよくあそびました」 | 1 (ausente) |
| .independent.2 | Di que volviste a casa antes de que oscureciera; usa うちに. | 暗くならない / うちに / 家へ帰る（過去・丁寧） | 「くらくならないうちにいえへかえりました」 | 1 (ausente) |

Persiste el límite de unión: «forma llana + とき／間／うちに» no explica の con nombres ni な con adjetivos な; 子どものとき muestra que no basta añadir とき a cualquier forma llana. Añadir un cuadro por clase de predicado. Las tareas dan ya la expresión temporal y exigen sobre todo pasado; no prueban decidir 間 frente a 間に. Mantener esta diferencia y añadir una tarea de uso si se quiere medirla. Revisión humana: prioritaria.

**G21 — ～たい／～たがる／～てほしい: deseo de actuar y petición — Sin hallazgo.** `grammar/n4-d11-habito-deseo-continuidad.json · patterns[1]` · `pat.n4.d11.desire-action` · `batch.n4.d11.l02`.

| Drill | Consigna | Estímulo | Respuestas declaradas | Revisión |
| --- | --- | --- | --- | --- |
| .independent.1 | Expresa con ～たがっています lo que parece querer hacer el hijo. | 息子 / 動物園へ行く / たがっています | 「むすこはどうぶつえんへいきたがっています」 | 1 (ausente) |
| .independent.2 | Formula con ～てほしい lo que pide a su amistad. | 友だちに日記を見る / てほしいです | 「ともだちににっきをみてほしいです」 | 1 (ausente) |

習う→習いたい・行く→行きたがっている・見る→見てほしい cambian forma y sujeto del deseo de forma coherente. Se distinguen deseo propio, observado y acción deseada de otro. Son construcciones solicitadas con léxico dado, no una prueba de habla o deseo real. Revisión humana: normal.

**G22 — ～続ける／～続く frente a ～ている — Moderado.** `grammar/n4-d11-habito-deseo-continuidad.json · patterns[3]` · `pat.n4.d11.continuity` · `batch.n4.d11.l04`.

| Drill | Consigna | Estímulo | Respuestas declaradas | Revisión |
| --- | --- | --- | --- | --- |
| .independent.1 | Di que la lluvia continuó hasta la noche usando 続く. | 雨は夜まで続く（過去） | 「あめはよるまでつづきました」 | 1 (ausente) |
| .independent.2 | Di que la población de esta ciudad siguió aumentando durante diez años usando ～続ける. | この町の人口は十年間増え続ける（過去） | 「このまちのじんこうはじゅうねんかんふえつづけました」 | 1 (ausente) |

La explicación limita 続ける a un agente que mantiene una acción, pero la tarea sobre 人口は…増え続ける tiene sujeto no agente y es válida. Corregir a «continuidad de una acción/proceso», sin exigir voluntad. El drill de lluvia transforma el verbo independiente 続く; el de población aplica el compuesto. El contraste con ている aún necesita contexto, no solo intención. Revisión humana: prioritaria.

**G23 — ～させてくれる／～させてもらう: permiso recibido como favor — Leve.** `grammar/n4-d12-deferencia-integracion.json · patterns[2]` · `pat.n4.d12.permission-received` · `batch.n4.d12.l03`.

| Drill | Consigna | Estímulo | Respuestas declaradas | Revisión |
| --- | --- | --- | --- | --- |
| .independent.1 | Escribe que te permitieron visitar el recinto usando ～させてもらいました. | 私は会場を見学する / させてもらう（過去） | 「わたしはかいじょうをけんがくさせてもらいました」 | 1 (ausente) |
| .independent.2 | Escribe que el personal te permitió tomar una foto usando ～させてくれました. | 係の人がここで写真を撮る / させてくれる（過去・丁寧） | 「かかりのひとがここでしゃしんをとらせてくれました」 | 1 (ausente) |

La respuesta sobre permiso es coherente con la consigna. En independent.2 el fragmento «係の人がここで写真を撮る» presenta al personal como quien toma la foto antes de causativizar; conviene separar «係の人 / 私がここで写真を撮る» para enseñar explícitamente quién concede y quién actúa. La consigna española actual ya aclara el permiso; no se afirma inversión en la respuesta. Revisión humana: prioritaria.

**G24 — Escucha integrada: peticiones, permiso y atención — Moderado.** `grammar/n4-d12-deferencia-integracion.json · patterns[6]` · `pat.n4.d12.polite-listening` · `batch.n4.d12.l11`.

| Drill | Consigna | Estímulo | Respuestas declaradas | Revisión |
| --- | --- | --- | --- | --- |
| .independent.1 | Pide permiso para tomar una foto aquí usando ～させていただけますか. | ここで写真を撮る / させていただけますか | 「ここでしゃしんをとらせていただけますか」 | 1 (ausente) |
| .independent.2 | Escribe en japonés una fórmula humilde de atención al público. | El personal le acompañará hasta el recinto. | 「かかりのものがかいじょうまでごあんないいたします」 | 2 |

Hay dos objetivos distintos: cuatro audios para comprensión y tres drills de construcción escrita; los últimos no acreditan escucha. independent.2 versionado exige fórmula humilde desde español pero acepta solo ご案内いたします con sujeto y destino completos; acotar いたします o declarar ご案内します／ご案内申し上げます y formulaciones pertinentes. Los audios solo admiten una traducción española literal por oración: preparar variantes/rúbrica antes de habilitarlos; están planned. Revisión humana: prioritaria.

### 4.3 Textos — 10 filas

Las lecturas son respuestas abiertas con rúbrica y modelo visibles tras envío; el envío queda sin calificación automática. Los diálogos mantienen entrada escrita en español tras audio. Leer aquí sus campos no acredita reproducción ni comprensión auditiva.

**T01 — aviso de convivencia (reading) — Leve.** `texts/n4-d01-normas-peticiones.json · passages[0]` · posición global 0 · `text.n4.d01.house-notice` · `batch.n4.d01.l10`.

Texto: 「お知らせです。ごみは決められた日に出してください。夜は静かにしてください。危険なものを置かないでください。」

| Tarea | Pregunta | Modelo / respuestas aceptadas |
| --- | --- | --- |
| text.task.n4.d01.house-notice.1 | Responde en japonés: ¿qué se debe hacer con los residuos y cómo debe ser el horario nocturno? | ごみは決められた日に出します。夜は静かにします。 |
| text.task.n4.d01.house-notice.2 | Responde en japonés: ¿qué objetos no deben dejarse? | 危険なものを置かないでください。 |

El aviso y las respuestas modelo conservan las tres instrucciones. «Cómo debe ser el horario nocturno» sugiere un horario concreto que no aparece; cambiar a «cómo se debe actuar por la noche». Son preguntas de información explícita y síntesis, no prueba independiente de inferencia nueva. Revisión humana: normal.

**T02 — mensaje doméstico (reading) — Moderado.** `texts/n4-d01-normas-peticiones.json · passages[1]` · posición global 1 · `text.n4.d01.appliance-repair` · `batch.n4.d01.l10`.

Texto: 「今日、会議室で家電の故障を調べます。水道の水が出るか見ます。直るまで、このスイッチは使わないでください。」

| Tarea | Pregunta | Modelo / respuestas aceptadas |
| --- | --- | --- |
| text.task.n4.d01.appliance-repair.1 | Responde en japonés: ¿qué dos servicios o equipos se revisarán? | 家電の故障を調べ、水道の水が出るか見ます。 |
| text.task.n4.d01.appliance-repair.2 | Responde en japonés: ¿qué instrucción rige hasta la reparación? | 直るまで、このスイッチは使わないでください。 |

La conexión entre «electrodomésticos de la sala de reuniones», agua y «este interruptor» queda subespecificada. El modelo no inventa datos, pero se debe nombrar qué aparato se averió y a qué se refiere 直る. Precisar «equipo y suministro» en la pregunta; revisión de cohesión y naturalidad por persona experta. Revisión humana: prioritaria.

**T03 — conversación de emergencia (listening) — Moderado.** `texts/n4-d01-normas-peticiones.json · passages[4]` · posición global 4 · `text.n4.d01.emergency-dialogue` · `batch.n4.d01.l11`.

Transcripción editorial fuente: 「地震です。どうしますか。」 「外へ逃げましょう。」 「火元は確かめましたか。」 「いいえ。まず外へ出ます。揺れが止まったら火元を確かめます。」

| Tarea | Pregunta | Modelo / respuestas aceptadas |
| --- | --- | --- |
| text.task.n4.d01.emergency-dialogue.1 | ¿A dónde propone salir primero la vecina? | «al exterior» / «afuera» / «fuera» / «salir al exterior» / «salir afuera» |
| text.task.n4.d01.emergency-dialogue.2 | ¿Qué revisará la vecina cuando deje de temblar? | «el origen del fuego» / «el fuego» / «la fuente del fuego» |

La pregunta 1 ya pide el destino y acepta exterior/afuera; la segunda pregunta es pertinente. Persiste divergencia de campos: audioText de turnos 3–4 usa かくにん, pero transcript usa 確かめ (たしかめ). Son sentidos próximos, no la misma transcripción. El runtime/UI consumen el transcript del medio (kana かくにん), no ese campo editorial; alinear la fuente antes de audio real. No certificar fidelidad sonora ni pronunciación de clips planned. Revisión humana: prioritaria.

**T04 — conversación sobre agenda (listening) — Sin hallazgo.** `texts/n4-d02-experiencia-planes.json · passages[4]` · posición global 9 · `text.n4.d02.plan-change` · `batch.n4.d02.l11`.

Transcripción editorial fuente: 「明日、作品を見る予定でした。」 「上映は来週になりました。」 「では、試験の準備をしましょう。」 「そうですね。学習を続けます。」

| Tarea | Pregunta | Modelo / respuestas aceptadas |
| --- | --- | --- |
| text.task.n4.d02.plan-change.1 | ¿Qué actividad se cambió de fecha? | «la proyección de la obra» / «la proyección» / «proyección» / «ver la obra» |
| text.task.n4.d02.plan-change.2 | ¿Para cuándo quedó? | «para la próxima semana» / «la próxima semana» / «próxima semana» / «la semana que viene» / «para la semana que viene» |

El cambio de la proyección a la semana siguiente y las dos respuestas aceptadas se corresponden con los turnos. No se pregunta por un ensayo u otra actividad; «ver la obra» es una formulación admisible de la proyección. El orden temporal se entiende; reproducción pendiente. Revisión humana: normal.

**T05 — consulta de aprendizaje (reading) — Sin hallazgo.** `texts/n4-d03-capacidad-favores-razones.json · passages[0]` · posición global 10 · `text.n4.d03.skill-consultation` · `batch.n4.d03.l10`.

Texto: 「私は研究室で技術を習っています。一人でできない作業があるので、教員に説明してもらいます。」

| Tarea | Pregunta | Modelo / respuestas aceptadas |
| --- | --- | --- |
| text.task.n4.d03.skill-consultation.1 | Responde en japonés: ¿dónde aprende la técnica y qué necesita? | 研究室で技術を習っています。一人でできない作業があるので、教員に説明してもらいます。 |
| text.task.n4.d03.skill-consultation.2 | Responde en japonés: ¿por qué pide una explicación? | 一人でできない作業があるからです。 |

Lugar, necesidad y razón están en el pasaje. El modelo no atribuye dominio y la rúbrica pide la dificultad real de trabajar sin ayuda. Su alcance es comprensión literal/causal con respuesta escrita pendiente de revisión, no acierto automático ni destreza técnica. Revisión humana: normal.

**T06 — reseña breve de un programa (reading) — Leve.** `texts/n4-d04-conexion-relato-comparacion.json · passages[1]` · posición global 16 · `text.n4.d04.program-opinion` · `batch.n4.d04.l10`.

Texto: 「この番組は、町の文化を紹介します。それに、作者が話した習慣もせつめいします。せつめいは少し複雑ですが、例があるので、よく分かります。」

| Tarea | Pregunta | Modelo / respuestas aceptadas |
| --- | --- | --- |
| text.task.n4.d04.program-opinion.1 | Responde en japonés: ¿qué dos temas presenta el programa? | 町の文化と、作者が話した習慣です。 |
| text.task.n4.d04.program-opinion.2 | Responde en japonés: ¿por qué se entiende bien el contenido aunque la explicación sea compleja? | 例があるからです。 |

Cultura y costumbres, y el papel de los ejemplos, se recuperan sin inventar datos. «作者が話した習慣» no identifica de qué obra es autor; aclarar el referente si se busca una reseña autosuficiente. No hay base para declarar incorrectas las partículas o el contraste con が. Revisión humana: prioritaria.

**T07 — consejo de salud breve (reading) — Sin hallazgo.** `texts/n4-d05-condicion-consejo.json · passages[1]` · posición global 20 · `text.n4.d05.health-advice` · `batch.n4.d05.l10`.

Texto: 「熱があるときは、無理に運動しないほうがいいです。少し寝て、水を飲んでください。熱が下がらなかったら、医者に相談したほうがいいです。」

| Tarea | Pregunta | Modelo / respuestas aceptadas |
| --- | --- | --- |
| text.task.n4.d05.health-advice.1 | Responde en japonés: ¿qué aconseja el texto hacer cuando hay fiebre? | 無理に運動しないで、寝て水を飲みます。 |
| text.task.n4.d05.health-advice.2 | Responde en japonés: ¿qué hacer si la fiebre no baja? | 医者に相談したほうがいいです。 |

Las recomendaciones, la condición de fiebre persistente y el modelo concuerdan. La rúbrica evita prometer una cura. Se audita el japonés y la comprensión de ese texto, sin validar consejo médico ni eficacia clínica. Revisión humana: normal.

**T08 — reporte breve de una conferencia (reading) — Sin hallazgo.** `texts/n4-d05-condicion-consejo.json · passages[2]` · posición global 21 · `text.n4.d05.press-report` · `batch.n4.d05.l10`.

Texto: 「昨日、知事は会見で、工事は来週終わると言いました。市民は、雨が強くなったら、公園を使わないほうがいいと思っています。天気予報によると、雨はたぶん強くなるでしょう。」

| Tarea | Pregunta | Modelo / respuestas aceptadas |
| --- | --- | --- |
| text.task.n4.d05.press-report.1 | Responde en japonés: ¿qué informó el gobernador sobre las obras? | 工事は来週終わると言いました。 |
| text.task.n4.d05.press-report.2 | Responde en japonés: ¿qué recomienda la opinión de los ciudadanos si la lluvia se intensifica? | 公園を使わないほうがいいと思っています。 |

Se distinguen declaración del gobernador, opinión ciudadana y pronóstico. Modelos y rúbricas conservan fuente y condición; no convierten el futuro de las obras en hecho concluido. La brevedad estilística no es por sí sola un error de cita. Revisión humana: normal.

**T09 — reporte breve de una asignación de trabajo (reading) — Leve.** `texts/n4-d06-voces-instrucciones.json · passages[1]` · posición global 24 · `text.n4.d06.work-assignment` · `batch.n4.d06.l10`.

Texto: 「社員は、部長にしゅっちょうへ行かされました。会社は、そのあと社員に、つぎの仕事をじゅんびさせました。本人は、せつめいを聞いて、ひつようなしょるいを出しました。」

| Tarea | Pregunta | Modelo / respuestas aceptadas |
| --- | --- | --- |
| text.task.n4.d06.work-assignment.1 | Responde en japonés: ¿qué tuvo que hacer el empleado por orden del jefe? | しゅっちょうへ行かされました。 |
| text.task.n4.d06.work-assignment.2 | Responde en japonés: ¿qué hizo después la empresa? | 社員に、つぎの仕事をじゅんびさせました。 |

行かされました y 準備させました distinguen orden recibida y causación posterior. El criterio «Menciona que preparó» puede sugerir que la empresa ejecutó o completó el trabajo: cambiar a «hizo que el empleado preparara…», conservando la cautela de no darlo por terminado. La elipsis del jefe en el modelo 1 es recuperable y no es por sí sola un error. Revisión humana: prioritaria.

**T10 — gestión municipal en un mostrador (reading) — Leve.** `texts/n4-d07-servicios-trato.json · passages[0]` · posición global 27 · `text.n4.d07.service-registration` · `batch.n4.d07.l10`.

Texto: 「市役所の受付で、係の人は「こちらの用紙に住所を書いてください」と案内しました。私は住所を書いて、必要な用紙を出しました。係の方が手続きについてご説明くださいました。最後に、予約の時間を聞いてから帰りました。」

| Tarea | Pregunta | Modelo / respuestas aceptadas |
| --- | --- | --- |
| text.task.n4.d07.service-registration.1 | Responde en japonés: ¿qué dato escribió la persona y qué entregó para completar la gestión? | 住所を書いて、必要な用紙を出しました。 |
| text.task.n4.d07.service-registration.2 | Responde en japonés: ¿qué hizo la persona encargada después de recibir los documentos? | 係の方が手続きについてご説明くださいました。 |

Dirección, formulario y explicación del trámite se mantienen; ご説明くださいました atribuye deferencia a la persona encargada. El criterio dice «documentos» donde el cuerpo habla de 用紙: precisar «formulario(s) necesario(s)». No exigir una reserva hospitalaria que el pasaje no menciona. Revisión humana: prioritaria.

## 5. Referencias primarias y límites lingüísticos

### JMdict NG versionado

Fuente primaria: EDRDG, snapshot JMdict NG Japanese-English v1.10, creado/recuperado 2026-10-11 según `docs/material/kanji/upstream/jmdict-ng/manifest.json`. Archivo: `docs/material/kanji/upstream/jmdict-ng/JMdict_e_NG.gz`.

- Gzip: **11021144 bytes**, SHA-256 `52dc0f9bbac4d55dd2b06cb4d4479d453e265e1cd22becd5231079381cbf2b94`.
- XML descomprimido: **64904369 bytes**, SHA-256 `5ab4c6a8f69f033232c80125211034ea51be822c33dadbe09ada5ec55823be12`.
- Coinciden tamaño y hash gzip con el manifiesto versionado. Se localizaron por `ent_seq` las 36 entradas enlazadas desde las filas, y se contrastaron grafías, lecturas y sentidos pertinentes. No se usó un diccionario secundario para sustituir este corte.
- Las 36 composiciones de `readingInWord` más okurigana coinciden con la lectura de palabra al normalizar katakana/hiragana para esa comprobación interna; esto **no** valida una lectura aislada universal por carácter ni una segmentación fonológica independiente.

| Fila | JMdict ent_seq | Evidencia pertinente |
| --- | --- | --- |
| L01 | 1223021 | Grafía 規則 y lectura きそく presentes; sentido compatible. |
| L02 | 1193950 | Grafía 火事 y lectura かじ presentes; sentido compatible. |
| L03 | 1599390 | Grafía 直す y lectura なおす presentes; sentido compatible. |
| L04 | 1413250 | Grafía 大学院 y lectura だいがくいん presentes; sentido compatible. |
| L05 | 1352650 | Grafía 上映 y lectura じょうえい presentes; sentido compatible. |
| L06 | 1510790 | Grafía 変わる y lectura かわる presentes; sentido compatible. |
| L07 | 1605240 | Grafía 持ち物 y lectura もちもの presentes; sentido compatible. |
| L08 | 1386460 | Grafía 説明 y lectura せつめい presentes; sentido compatible. |
| L09 | 1502490 | Dos sentidos: narrar y mostrar/indicar; el ejemplo usa el segundo. |
| L10 | 1325680 | Grafía 主人公 y lectura しゅじんこう presentes; sentido compatible. |
| L11 | 1429060 | Grafía 調べる y lectura しらべる presentes; sentido compatible. |
| L12 | 1348530 | Grafía 小鳥 y lectura ことり presentes; sentido compatible. |
| L13 | 1198230 | Grafía 会員 y lectura かいいん presentes; sentido compatible. |
| L14 | 1198770 | Grafía 会長 y lectura かいちょう presentes; sentido compatible. |
| L15 | 1551710 | Grafía 立場 y lectura たちば presentes; sentido compatible. |
| L16 | 1424410 | Grafía 中止 y lectura ちゅうし presentes; sentido compatible. |
| L17 | 1306270 | Grafía 使用者 y lectura しようしゃ presentes; sentido compatible. |
| L18 | 1307820 | Grafía 子会社 y lectura こがいしゃ presentes; sentido compatible. |
| L19 | 1363090 | 申す: decir/llamarse; la adecuación de trato necesita revisión contextual. |
| L20 | 1334040 | Grafía 住む y lectura すむ presentes; sentido compatible. |
| L21 | 1546300 | Grafía 用事 y lectura ようじ presentes; sentido compatible. |
| L22 | 1163270 | Grafía 一週間 y lectura いっしゅうかん presentes; sentido compatible. |
| L23 | 1242160 | Grafía 近く y lectura ちかく presentes; sentido compatible. |
| L24 | 1600530 | Distingue medio de transporte y atracción de feria/parque; el segundo falta entre las glosas aceptadas. |
| L25 | 1333550 | Grafía 集まる y lectura あつまる presentes; sentido compatible. |
| L26 | 1360640 | Grafía 心強い y lectura こころづよい presentes; sentido compatible. |
| L27 | 1229840 | Grafía 泣く y lectura なく presentes; sentido compatible. |
| L28 | 1484930 | 非常に es entrada adverbial propia; no se confunde con una lectura de 非常. |
| L29 | 1421540 | Grafía 地理 y lectura ちり presentes; sentido compatible. |
| L30 | 1350080 | Incluye 消しゴム y las lecturas けしゴム, けしごむ y ケシゴム. |
| L31 | 1259140 | Grafía 見える y lectura みえる presentes; sentido compatible. |
| L32 | 1282490 | Grafía 郊外 y lectura こうがい presentes; sentido compatible. |
| L33 | 1367120 | Grafía 人形 y lectura にんぎょう presentes; sentido compatible. |
| L34 | 1282260 | Grafía 講義 y lectura こうぎ presentes; sentido compatible. |
| L35 | 1283860 | Grafía 高等学校 y lectura こうとうがっこう presentes; sentido compatible. |
| L36 | 1588550 | Grafía 売り場 y lectura うりば presentes; sentido compatible. |

JMdict prueba correspondencias lexicográficas; **no certifica** naturalidad de una oración original, orden pedagógico, registro concreto, reglas del evaluador, pronunciación, frecuencia real de uso en esta app ni pertenencia oficial al JLPT. Las traducciones españolas y ejemplos son autoría del proyecto, no traducciones aprobadas por EDRDG. Los juicios de naturalidad/matiz de §4 son del auditor y quedan pendientes de persona experta.

### Otras referencias primarias consultadas el 2026-10-21

1. **Japan Foundation, Marugoto, índice de Intermedio 1, tema 4:** presenta conjuntamente peticiones con Vていただけますか／いただけませんか y fórmulas humildes de atención. Respalda que una petición deferente no queda determinada exclusivamente por la negativa si la consigna no la exige (G13), y el contraste de fórmulas de servicio (G14/G24). La equivalencia exacta de cada oración del proyecto sigue siendo juicio contextual del auditor. [PDF de Japan Foundation](https://marugoto.jpf.go.jp/assets/docs/about/intermediate1_contents.pdf).
2. **Agencia de Asuntos Culturales de Japón, «敬語の基本»:** separa respeto al agente, humildad hacia la persona destinataria y trato al interlocutor; apoya la cautela de G13/G14 y L19, sin aprobar automáticamente todos los ejemplos del proyecto. [Explicación oficial](https://www.bunka.go.jp/seisaku/kokugo_nihongo/kokugo_shisaku/keigo/chapter2/detail.html).
3. **NINJAL, anuario 2012, Center for JSL Research and Information:** su texto institucional emplea 増え続ける con número de aprendices, ejemplo primario de uso no volitivo pertinente a G22. Es evidencia de uso, no una rúbrica exhaustiva de aspecto. [PDF de NINJAL](https://repository.ninjal.ac.jp/record/1556/files/yoran2012.pdf).

Estas referencias externas solo sustentan juicios lingüísticos; no se usaron como evidencia del código o contenido que contiene el SHA. No se guardaron descargas ni otros artefactos.

## 6. Estado de antecedentes, respuestas y objeciones

Las cifras históricas siguientes proceden **del encargo**: r3 7/70 en 5236b81; r4 36/70 en 126c3a6; r5 33/70 en 71d9434; r6 35/70 en 799143b; r7 35/70 en 488fd3c. No se leyeron esos SHAs ni sus informes locales. No se certifica un diff histórico ni se deduce la situación presente de esos resultados.

| Afirmación / objeción | Estado en 40d17d7 | Evidencia y alcance |
| --- | --- | --- |
| r6: pérdida de evidenceRevision en 38 tareas / 35 filas | Resuelta en los datos del corte | 38/38 tareas muestreadas y 1.095/1.095 tareas versionadas del conjunto coinciden por identidad y revisión en fuente derivada, compacto y payload; schema 9 e hidratación comparativa inspeccionados. |
| r6: elegibilidad aceptaba estímulo anterior | Resuelta por inspección estática | eligibility.ts:48–55 compara con tarea original; learningFacts alimenta requisitos y Inicio. |
| r7: Repasos resolvía fallos/proyectaba último intento con datos obsoletos | Resuelta por inspección estática | reviews.ts:120–150 filtra antes de agrupar. Fixture versionado check-course-reviews.mjs:160–184 contempla fallo actual + acierto antiguo y resolución con acierto actual; no se ejecutó. |
| r7: Mi aprendizaje atribuía respuestas anteriores / mezclaba primeras respuestas | Resuelta por inspección estática | learning-report.ts:39–45 separa revisión/ronda y filtra tasa; UI marca estímulo anterior; check-learning-report.mjs:34–40 declara viejo/vigente/reintento en misma ronda; no se ejecutó. |
| r7: Inicio contaba aciertos sin comparar revisión | Resuelta por inspección estática | overview.ts:47 filtra; check-home-overview.mjs:47–56 contiene los casos antiguo/vigente; no se ejecutó. |
| G01/G04/G06: respuestas japonesas resueltas a la vista | Resueltas las fugas señaladas | Se inspeccionaron estímulos españoles y revisiones exactas; no se extrapola ausencia de otros límites. G04/G06 conservan observaciones moderadas de respuestas/consigna. |
| Nueve R6-H3: L03/L09/L11/L19/L20/L25/L26/L27/L31 | Persisten: nueve moderados | Misma consigna de lectura sin diccionario y aceptación única del lema; las lecturas flexionadas y corrección concreta constan en §4.1. |
| L10/L33 y otros clozes sin clave semántica | Persisten: C2 en 27 filas | Se verificaron glosas fuente, estímulo real y ausencia de la clave en la UI. Alternativas de otro concepto no se aprueban como sinónimos; recomendación: identificar concepto en español. |
| Restricciones G04/G06/G08/G10/G13/G14/G24 | Persisten con alcance individual | Las notas y respuestas exactas de §4.2 distinguen lo que la consigna exige de variantes semánticamente válidas. No se exige aceptar una construcción distinta de la solicitada. |
| L24: sentido contextual | Persiste: moderado | La tabla enseña transporte, el ejemplo y JMdict permiten atracción; la glosa contextual válida no está en la lista del evaluador. |
| G20: consigna/explicación | Persiste: moderado | Unión por clase de predicado incompleta y ejercicios que dan la frase temporal; no acreditan decidir 間/間に. |
| G22: consigna/explicación | Persiste: moderado | Restricción a agente no necesaria y contradicha por el compuesto 増え続ける del propio drill. |
| Audio N4 planned | Confirmado; no se acredita reproducción | 75/75 recursos con prefijo audio.n4. están planned y tienen motivo. Hay 0 available en ese conjunto; modelo y publicación siguen sujetos a revisiones y archivo utilizable. |

### Trazado explícito de las 38 tareas y 35 filas

| Filas afectadas | Tarea(s) con revisión 2 | Cantidad |
| --- | --- | --- |
| L01/L02/L04/L05/L06/L07/L08/L10/L12/L13/L14/L15/L16/L17/L18/L21/L22/L23/L24/L28/L29/L30/L32/L33/L34/L35/L36 | content.<itemId>.form.context | 27 |
| G01 | drill.pat.n4.d01.plain-verb-forms.independent.2 | 1 |
| G04 | drill.pat.n4.d02.decide-yourself.independent.1 y .2 | 2 |
| G06 | drill.pat.n4.d03.node-reason.independent.1 y .2 | 2 |
| G08 | drill.pat.n4.d04.kedo-contrast.independent.1 | 1 |
| G10 | drill.pat.n4.d05.reported-speech.independent.2 | 1 |
| G14 | drill.pat.n4.d07.honorific-constructions.independent.2 | 1 |
| G19 | drill.pat.n4.d10.probability-expectation.independent.1 y .2 | 2 |
| G24 | drill.pat.n4.d12.polite-listening.independent.2 | 1 |
| Total | 27 filas L + 8 filas G; sin versionadas en las T muestreadas | 38 tareas / 35 filas |

### Casos de flujo r7 comprobados por lectura de las ramas

- Intento sin revisión frente a tarea revisión 2: se normaliza a 1; no satisface elegibilidad ni porcentaje, ni resuelve un fallo vigente en Repasos. Mi aprendizaje lo conserva como estímulo anterior.
- Intento revisión 2 frente a tarea revisión 2: puede participar, siempre que cumpla independencia y resultado/primer intento que exige cada consumidor.
- Viejo y vigente en la misma ronda: son claves distintas en evidencia e informe; el primero no ocupa la primera respuesta de la nueva revisión.
- Fallo actual seguido de acierto antiguo: Repasos ignora el acierto antes de buscar la última recuperación y conserva el fallo pendiente; con acierto actual posterior sí puede resolverlo.
- Los conteos de eventos/fechas históricas se conservan. No se sustituye un intento anterior por una reconstrucción nueva.

Esto es **inferencia estática de flujo con datos íntegros**, apoyada por fixtures presentes, no ejecución de esos escenarios ni observación de un perfil real.

## 7. Registro de identidades derivadas y posiciones

Para cada fila se contrastaron estas posiciones de `content-batches.generated.json.lessons[id].tasks` y las mismas identidades/orden en el payload. El payload dueño es siempre `src/course/lesson-payloads/<lessonId>.json`; su hash individual está en el índice inmutable cuyo hash se registra en §8.

Para L, las ocho tareas, en orden, son:
`content.<itemId>.meaning.guided`, `.meaning.isolated`, `.meaning.context`, `.form.gloss`, `.form.context`, `.reading.guided`, `.reading.isolated`, `.reading.context`.
Sus objetivos son `obj.<itemId>.lexical-meaning-retrieval`, `.written-form-production` y `.kana-structure-retrieval`.

Para G, los tres drills fuente son `drill.<patternId>.guided`, `.independent.1` y `.independent.2`, con objetivo `obj.<patternId>.written-structure-retrieval`. Las posiciones adicionales de G06, G18 y G24 incluyen los audios/textos asociados por ese mismo item, cada uno con su objetivo separado.

Para T, las tareas son `text.task.<sufijo de textId>.1` y `.2`, con `textRef=textId`. El objetivo inferencial/auditivo procede del patternId dueño del pasaje, no de su etiqueta L/G/T de esta auditoría.

Repaso de cada objetivo compatible: tarea `review.<objectiveId>` en la lección de repaso de su unidad y `review.all.<objectiveId>` en `review.all-introduced`. Los objetivos auditivos/inferenciales no se sustituyen por uno escrito a efectos de contar evidencia.

| Fila | ID fuente | Lección / payload dueño | Índices de tareas seguidas | Tareas de repaso | Objetivos seguidos |
| --- | --- | --- | --- | --- | --- |
| L01 | word.n4.d01.kisoku | batch.n4.d01.l01 | 24,25,26,27,28,29,30,31 | 6 | obj.word.n4.d01.kisoku.lexical-meaning-retrieval; obj.word.n4.d01.kisoku.written-form-production; obj.word.n4.d01.kisoku.kana-structure-retrieval |
| L02 | word.n4.d01.kaji | batch.n4.d01.l02 | 8,9,10,11,12,13,14,15 | 6 | obj.word.n4.d01.kaji.lexical-meaning-retrieval; obj.word.n4.d01.kaji.written-form-production; obj.word.n4.d01.kaji.kana-structure-retrieval |
| L03 | word.n4.d01.naosu | batch.n4.d01.l07 | 32,33,34,35,36,37,38,39 | 6 | obj.word.n4.d01.naosu.lexical-meaning-retrieval; obj.word.n4.d01.naosu.written-form-production; obj.word.n4.d01.naosu.kana-structure-retrieval |
| L04 | word.n4.d02.daigakuin | batch.n4.d02.l04 | 24,25,26,27,28,29,30,31 | 6 | obj.word.n4.d02.daigakuin.lexical-meaning-retrieval; obj.word.n4.d02.daigakuin.written-form-production; obj.word.n4.d02.daigakuin.kana-structure-retrieval |
| L05 | word.n4.d02.jouei | batch.n4.d02.l05 | 37,38,39,40,41,42,43,44 | 6 | obj.word.n4.d02.jouei.lexical-meaning-retrieval; obj.word.n4.d02.jouei.written-form-production; obj.word.n4.d02.jouei.kana-structure-retrieval |
| L06 | word.n4.d02.kawaru | batch.n4.d02.l06 | 40,41,42,43,44,45,46,47 | 6 | obj.word.n4.d02.kawaru.lexical-meaning-retrieval; obj.word.n4.d02.kawaru.written-form-production; obj.word.n4.d02.kawaru.kana-structure-retrieval |
| L07 | word.n4.d03.mochimono | batch.n4.d03.l02 | 8,9,10,11,12,13,14,15 | 6 | obj.word.n4.d03.mochimono.lexical-meaning-retrieval; obj.word.n4.d03.mochimono.written-form-production; obj.word.n4.d03.mochimono.kana-structure-retrieval |
| L08 | word.n4.d03.setsumei | batch.n4.d03.l02 | 32,33,34,35,36,37,38,39 | 6 | obj.word.n4.d03.setsumei.lexical-meaning-retrieval; obj.word.n4.d03.setsumei.written-form-production; obj.word.n4.d03.setsumei.kana-structure-retrieval |
| L09 | word.n4.d03.monogataru | batch.n4.d03.l07 | 0,1,2,3,4,5,6,7 | 6 | obj.word.n4.d03.monogataru.lexical-meaning-retrieval; obj.word.n4.d03.monogataru.written-form-production; obj.word.n4.d03.monogataru.kana-structure-retrieval |
| L10 | word.n4.d04.shujinkou | batch.n4.d04.l05 | 0,1,2,3,4,5,6,7 | 6 | obj.word.n4.d04.shujinkou.lexical-meaning-retrieval; obj.word.n4.d04.shujinkou.written-form-production; obj.word.n4.d04.shujinkou.kana-structure-retrieval |
| L11 | word.n4.d04.shiraberu | batch.n4.d04.l06 | 24,25,26,27,28,29,30,31 | 6 | obj.word.n4.d04.shiraberu.lexical-meaning-retrieval; obj.word.n4.d04.shiraberu.written-form-production; obj.word.n4.d04.shiraberu.kana-structure-retrieval |
| L12 | word.n4.d04.kotori | batch.n4.d04.l09 | 40,41,42,43,44,45,46,47 | 6 | obj.word.n4.d04.kotori.lexical-meaning-retrieval; obj.word.n4.d04.kotori.written-form-production; obj.word.n4.d04.kotori.kana-structure-retrieval |
| L13 | word.n4.d05.kaiin | batch.n4.d05.l02 | 0,1,2,3,4,5,6,7 | 6 | obj.word.n4.d05.kaiin.lexical-meaning-retrieval; obj.word.n4.d05.kaiin.written-form-production; obj.word.n4.d05.kaiin.kana-structure-retrieval |
| L14 | word.n4.d05.kaichou | batch.n4.d05.l02 | 16,17,18,19,20,21,22,23 | 6 | obj.word.n4.d05.kaichou.lexical-meaning-retrieval; obj.word.n4.d05.kaichou.written-form-production; obj.word.n4.d05.kaichou.kana-structure-retrieval |
| L15 | word.n4.d05.tachiba | batch.n4.d05.l06 | 24,25,26,27,28,29,30,31 | 6 | obj.word.n4.d05.tachiba.lexical-meaning-retrieval; obj.word.n4.d05.tachiba.written-form-production; obj.word.n4.d05.tachiba.kana-structure-retrieval |
| L16 | word.n4.d06.chuushi | batch.n4.d06.l02 | 0,1,2,3,4,5,6,7 | 6 | obj.word.n4.d06.chuushi.lexical-meaning-retrieval; obj.word.n4.d06.chuushi.written-form-production; obj.word.n4.d06.chuushi.kana-structure-retrieval |
| L17 | word.n4.d06.shiyousha | batch.n4.d06.l08 | 40,41,42,43,44,45,46,47 | 6 | obj.word.n4.d06.shiyousha.lexical-meaning-retrieval; obj.word.n4.d06.shiyousha.written-form-production; obj.word.n4.d06.shiyousha.kana-structure-retrieval |
| L18 | word.n4.d06.kogaisha | batch.n4.d06.l04 | 16,17,18,19,20,21,22,23 | 6 | obj.word.n4.d06.kogaisha.lexical-meaning-retrieval; obj.word.n4.d06.kogaisha.written-form-production; obj.word.n4.d06.kogaisha.kana-structure-retrieval |
| L19 | word.n4.d07.01 | batch.n4.d07.l01 | 0,1,2,3,4,5,6,7 | 6 | obj.word.n4.d07.01.lexical-meaning-retrieval; obj.word.n4.d07.01.written-form-production; obj.word.n4.d07.01.kana-structure-retrieval |
| L20 | word.n4.d07.14 | batch.n4.d07.l02 | 48,49,50,51,52,53,54,55 | 6 | obj.word.n4.d07.14.lexical-meaning-retrieval; obj.word.n4.d07.14.written-form-production; obj.word.n4.d07.14.kana-structure-retrieval |
| L21 | word.n4.d07.57 | batch.n4.d07.l09 | 0,1,2,3,4,5,6,7 | 6 | obj.word.n4.d07.57.lexical-meaning-retrieval; obj.word.n4.d07.57.written-form-production; obj.word.n4.d07.57.kana-structure-retrieval |
| L22 | word.n4.d08.38 | batch.n4.d08.l06 | 13,14,15,16,17,18,19,20 | 6 | obj.word.n4.d08.38.lexical-meaning-retrieval; obj.word.n4.d08.38.written-form-production; obj.word.n4.d08.38.kana-structure-retrieval |
| L23 | word.n4.d08.39 | batch.n4.d08.l06 | 21,22,23,24,25,26,27,28 | 6 | obj.word.n4.d08.39.lexical-meaning-retrieval; obj.word.n4.d08.39.written-form-production; obj.word.n4.d08.39.kana-structure-retrieval |
| L24 | word.n4.d08.41 | batch.n4.d08.l06 | 34,35,36,37,38,39,40,41 | 6 | obj.word.n4.d08.41.lexical-meaning-retrieval; obj.word.n4.d08.41.written-form-production; obj.word.n4.d08.41.kana-structure-retrieval |
| L25 | word.n4.d09.40 | batch.n4.d09.l06 | 32,33,34,35,36,37,38,39 | 6 | obj.word.n4.d09.40.lexical-meaning-retrieval; obj.word.n4.d09.40.written-form-production; obj.word.n4.d09.40.kana-structure-retrieval |
| L26 | word.n4.d09.56 | batch.n4.d09.l08 | 48,49,50,51,52,53,54,55 | 6 | obj.word.n4.d09.56.lexical-meaning-retrieval; obj.word.n4.d09.56.written-form-production; obj.word.n4.d09.56.kana-structure-retrieval |
| L27 | word.n4.d09.61 | batch.n4.d09.l09 | 32,33,34,35,36,37,38,39 | 6 | obj.word.n4.d09.61.lexical-meaning-retrieval; obj.word.n4.d09.61.written-form-production; obj.word.n4.d09.61.kana-structure-retrieval |
| L28 | word.n4.d10.09 | batch.n4.d10.l02 | 8,9,10,11,12,13,14,15 | 6 | obj.word.n4.d10.09.lexical-meaning-retrieval; obj.word.n4.d10.09.written-form-production; obj.word.n4.d10.09.kana-structure-retrieval |
| L29 | word.n4.d10.33 | batch.n4.d10.l05 | 32,33,34,35,36,37,38,39 | 6 | obj.word.n4.d10.33.lexical-meaning-retrieval; obj.word.n4.d10.33.written-form-production; obj.word.n4.d10.33.kana-structure-retrieval |
| L30 | word.n4.d10.41 | batch.n4.d10.l06 | 40,41,42,43,44,45,46,47 | 6 | obj.word.n4.d10.41.lexical-meaning-retrieval; obj.word.n4.d10.41.written-form-production; obj.word.n4.d10.41.kana-structure-retrieval |
| L31 | word.n4.d11.27 | batch.n4.d11.l04 | 40,41,42,43,44,45,46,47 | 6 | obj.word.n4.d11.27.lexical-meaning-retrieval; obj.word.n4.d11.27.written-form-production; obj.word.n4.d11.27.kana-structure-retrieval |
| L32 | word.n4.d11.30 | batch.n4.d11.l05 | 8,9,10,11,12,13,14,15 | 6 | obj.word.n4.d11.30.lexical-meaning-retrieval; obj.word.n4.d11.30.written-form-production; obj.word.n4.d11.30.kana-structure-retrieval |
| L33 | word.n4.d11.43 | batch.n4.d11.l07 | 0,1,2,3,4,5,6,7 | 6 | obj.word.n4.d11.43.lexical-meaning-retrieval; obj.word.n4.d11.43.written-form-production; obj.word.n4.d11.43.kana-structure-retrieval |
| L34 | word.n4.d12.21 | batch.n4.d12.l03 | 48,49,50,51,52,53,54,55 | 6 | obj.word.n4.d12.21.lexical-meaning-retrieval; obj.word.n4.d12.21.written-form-production; obj.word.n4.d12.21.kana-structure-retrieval |
| L35 | word.n4.d12.25 | batch.n4.d12.l04 | 8,9,10,11,12,13,14,15 | 6 | obj.word.n4.d12.25.lexical-meaning-retrieval; obj.word.n4.d12.25.written-form-production; obj.word.n4.d12.25.kana-structure-retrieval |
| L36 | word.n4.d12.41 | batch.n4.d12.l06 | 40,41,42,43,44,45,46,47 | 6 | obj.word.n4.d12.41.lexical-meaning-retrieval; obj.word.n4.d12.41.written-form-production; obj.word.n4.d12.41.kana-structure-retrieval |
| G01 | pat.n4.d01.plain-verb-forms | batch.n4.d01.l02 | 56,57,58 | 2 | obj.pat.n4.d01.plain-verb-forms.written-structure-retrieval |
| G02 | pat.n4.d01.teiru-state | batch.n4.d01.l08 | 56,57,58 | 2 | obj.pat.n4.d01.teiru-state.written-structure-retrieval |
| G03 | pat.n4.d02.want-to | batch.n4.d02.l04 | 56,57,58 | 2 | obj.pat.n4.d02.want-to.written-structure-retrieval |
| G04 | pat.n4.d02.decide-yourself | batch.n4.d02.l07 | 56,57,58 | 2 | obj.pat.n4.d02.decide-yourself.written-structure-retrieval |
| G05 | pat.n4.d03.giving-receiving | batch.n4.d03.l03 | 56,57,58 | 2 | obj.pat.n4.d03.giving-receiving.written-structure-retrieval |
| G06 | pat.n4.d03.node-reason | batch.n4.d03.l10 | 0,1,2,3,4,5,6,7,8,9,10 | 2 | obj.pat.n4.d03.node-reason.written-structure-retrieval; obj.pat.n4.d03.node-reason.listening-comprehension; obj.pat.n4.d03.node-reason.inferential-comprehension |
| G07 | pat.n4.d04.adjective-link | batch.n4.d04.l01 | 53,54,55 | 2 | obj.pat.n4.d04.adjective-link.written-structure-retrieval |
| G08 | pat.n4.d04.kedo-contrast | batch.n4.d04.l02 | 56,57,58 | 2 | obj.pat.n4.d04.kedo-contrast.written-structure-retrieval |
| G09 | pat.n4.d05.opinion | batch.n4.d05.l07 | 56,57,58 | 2 | obj.pat.n4.d05.opinion.written-structure-retrieval |
| G10 | pat.n4.d05.reported-speech | batch.n4.d05.l08 | 56,57,58 | 2 | obj.pat.n4.d05.reported-speech.written-structure-retrieval |
| G11 | pat.n4.d06.causative | batch.n4.d06.l03 | 56,57,58 | 2 | obj.pat.n4.d06.causative.written-structure-retrieval |
| G12 | pat.n4.d06.imperative-prohibition | batch.n4.d06.l06 | 56,57,58 | 2 | obj.pat.n4.d06.imperative-prohibition.written-structure-retrieval |
| G13 | pat.n4.d07.honorific-benefactive | batch.n4.d07.l06 | 56,57,58 | 2 | obj.pat.n4.d07.honorific-benefactive.written-structure-retrieval |
| G14 | pat.n4.d07.honorific-constructions | batch.n4.d07.l07 | 32,33,34 | 2 | obj.pat.n4.d07.honorific-constructions.written-structure-retrieval |
| G15 | pat.n4.d08.te-kara-route | batch.n4.d08.l02 | 56,57,58 | 2 | obj.pat.n4.d08.te-kara-route.written-structure-retrieval |
| G16 | pat.n4.d08.te-shimau | batch.n4.d08.l08 | 56,57,58 | 2 | obj.pat.n4.d08.te-shimau.written-structure-retrieval |
| G17 | pat.n4.d09.state-change | batch.n4.d09.l01 | 44,45,46 | 2 | obj.pat.n4.d09.state-change.written-structure-retrieval |
| G18 | pat.n4.d09.nominalization | batch.n4.d09.l10 | 0,1,2,3,4 | 2 | obj.pat.n4.d09.nominalization.written-structure-retrieval; obj.pat.n4.d09.nominalization.inferential-comprehension |
| G19 | pat.n4.d10.probability-expectation | batch.n4.d10.l02 | 56,57,58 | 2 | obj.pat.n4.d10.probability-expectation.written-structure-retrieval |
| G20 | pat.n4.d10.relative-time | batch.n4.d10.l03 | 56,57,58 | 2 | obj.pat.n4.d10.relative-time.written-structure-retrieval |
| G21 | pat.n4.d11.desire-action | batch.n4.d11.l02 | 56,57,58 | 2 | obj.pat.n4.d11.desire-action.written-structure-retrieval |
| G22 | pat.n4.d11.continuity | batch.n4.d11.l04 | 56,57,58 | 2 | obj.pat.n4.d11.continuity.written-structure-retrieval |
| G23 | pat.n4.d12.permission-received | batch.n4.d12.l03 | 56,57,58 | 2 | obj.pat.n4.d12.permission-received.written-structure-retrieval |
| G24 | pat.n4.d12.polite-listening | batch.n4.d12.l11 | 0,1,2,3,4,5,6 | 2 | obj.pat.n4.d12.polite-listening.written-structure-retrieval; obj.pat.n4.d12.polite-listening.listening-comprehension |
| T01 | text.n4.d01.house-notice | batch.n4.d01.l10 | 5,6 | 0 | obj.pat.n4.d01.obligation.inferential-comprehension |
| T02 | text.n4.d01.appliance-repair | batch.n4.d01.l10 | 7,8 | 0 | obj.pat.n4.d01.obligation.inferential-comprehension |
| T03 | text.n4.d01.emergency-dialogue | batch.n4.d01.l11 | 5,6 | 0 | obj.pat.n4.d01.no-obligation.listening-comprehension |
| T04 | text.n4.d02.plan-change | batch.n4.d02.l11 | 5,6 | 0 | obj.pat.n4.d02.volitional-intend.listening-comprehension |
| T05 | text.n4.d03.skill-consultation | batch.n4.d03.l10 | 5,6 | 0 | obj.pat.n4.d03.node-reason.inferential-comprehension |
| T06 | text.n4.d04.program-opinion | batch.n4.d04.l10 | 5,6 | 0 | obj.pat.n4.d04.relative-reading.inferential-comprehension |
| T07 | text.n4.d05.health-advice | batch.n4.d05.l10 | 5,6 | 0 | obj.pat.n4.d05.integrated-reading.inferential-comprehension |
| T08 | text.n4.d05.press-report | batch.n4.d05.l10 | 7,8 | 0 | obj.pat.n4.d05.integrated-reading.inferential-comprehension |
| T09 | text.n4.d06.work-assignment | batch.n4.d06.l10 | 5,6 | 0 | obj.pat.n4.d06.integrated-reading.inferential-comprehension |
| T10 | text.n4.d07.service-registration | batch.n4.d07.l10 | 3,4 | 0 | obj.pat.n4.d07.integrated-reading-service.inferential-comprehension |

## 8. Manifiestos y hashes

### 8.1 Tablas fuente completas

Todos los hashes son SHA-256 de **bytes exactos de git show**, no del JSON reserializado. El prefijo de las rutas de esta tabla es `src/content/`.

| Ruta relativa | Filas | Bytes | SHA-256 |
| --- | --- | --- | --- |
| grammar/n4-d01-normas-peticiones.json | 10 | 47775 | 0468f0f548f272d4dedaa7d9e12ba0adb4701352e45c6585898b98ba20f703bf |
| grammar/n4-d02-experiencia-planes.json | 10 | 50692 | 6d85fbdacac374688b00ff85895955f31ca2e0faf311727041c61ec378bed2e1 |
| grammar/n4-d03-capacidad-favores-razones.json | 10 | 49673 | b1f77bb3a0ef4936b9ece57355dd7be2d1803b7fe4412ce0519adba60adaf29b |
| grammar/n4-d04-conexion-relato-comparacion.json | 8 | 32953 | f256c3517959f78f93fefc72f54af3d071d00a7bde7e24729335df06a8bb464f |
| grammar/n4-d05-condicion-consejo.json | 8 | 34241 | 89050432e5e5f0b271de25b3baef6480c398f4a7404b999a6cfba03081ada9d9 |
| grammar/n4-d06-voces-instrucciones.json | 8 | 33837 | 2ae38805bc793ca9edf0004e44953028834d3a73d9155e510d8bc81ed57d06f9 |
| grammar/n4-d07-servicios-trato.json | 7 | 31028 | 1ef96c5608cbcbecd5c8bc06a5ffd7a3a08cda7985fee458018e720f271706d4 |
| grammar/n4-d08-integracion-entorno.json | 7 | 30725 | d2b19995f7b36a1d97b22bbfb1f019d03a880794b1016deea6783570f2084b20 |
| grammar/n4-d09-cambio-nominalizacion-preguntas.json | 7 | 30576 | b0c3790de9dbd2ad9844664bd7fd58ad485c7ffb72f7fa5a6e51908b5620ffe6 |
| grammar/n4-d10-proposito-evidencia-tiempo-conectores.json | 7 | 34238 | f60149adbe3f211c76bc276c0e92c889eb9e351d76b14f9f13d4568f815d63d0 |
| grammar/n4-d11-habito-deseo-continuidad.json | 7 | 31783 | 6326d4b6b2d43f91a3e0d97e26a74edfa123786cac28d49aff913bef24247964 |
| grammar/n4-d12-deferencia-integracion.json | 7 | 34093 | a89609223b07195a3dab91c76fd20cf9f72d2d994de59020f3199c44b1979502 |
| lexicon/n4-d01-normas-peticiones.json | 62 | 126961 | ee0d2f51d6dcd77767cfc356a0168bf8c752edeade8a0e5d68cbb90439c5fb50 |
| lexicon/n4-d02-experiencia-planes.json | 62 | 127202 | e305fd6310681cda9f0b1a69af59b3177a2af3d5dcb3b9c59988c875eb64c4f3 |
| lexicon/n4-d03-capacidad-favores-razones.json | 62 | 128484 | aced852b24383e8c5f66a882028e748844aec691b68f632d13d92060ff47951f |
| lexicon/n4-d04-conexion-relato-comparacion.json | 62 | 116253 | fd41c3dd2c8f0a0221c3a4b9d41009e59027ffca9dbb12a67f0f149a7db043af |
| lexicon/n4-d05-condicion-consejo.json | 62 | 127230 | 1a2dcdb3e97df4dbfe4503b07bc49d26a404768be596fc597460d3dd5235b4c1 |
| lexicon/n4-d06-voces-instrucciones.json | 62 | 130865 | 753561ff927995e682e231dcd0ac7596e4fc43f0887fcfe6c1da505cedbe08d4 |
| lexicon/n4-d07-servicios-trato.json | 62 | 124632 | 296a4b5c486561f7ab968c4f762b47765efdf55e14cdbbfaecabef1d467fbbc6 |
| lexicon/n4-d08-integracion-entorno.json | 62 | 123096 | 29e4a43430cdfb24025211ed309a074c3ec317849130aaf1ae38f7ee172a7579 |
| lexicon/n4-d09-cambio-nominalizacion-preguntas.json | 62 | 113416 | 868af068e1c2bc6b502677846cf146b70ea6be40b94c123a58fbc924f866a854 |
| lexicon/n4-d10-proposito-evidencia-tiempo-conectores.json | 62 | 119035 | 505557cec8f391a52c048d8af0b0b9087d41b2c1e84d048235815d594fcd129f |
| lexicon/n4-d11-habito-deseo-continuidad.json | 62 | 116241 | 08a39e35e6bfe4d0d55578fd0b3d8c6241643afdda978a25d2da9826c6e79df1 |
| lexicon/n4-d12-deferencia-integracion.json | 62 | 119918 | f8ae778677cdc877e709ef16573f30e4828acea3195c253d67fc4acf26d17edf |
| texts/n4-d01-normas-peticiones.json | 5 | 11836 | 1fdbe898f3acd64e1ed7777544c48dba4e06db1a56967ba2d757d4bff4883d9c |
| texts/n4-d02-experiencia-planes.json | 5 | 11285 | 5fa849aed2d8189a48de740dadac2bc196a5d54dfdebda7c0fd76df800cb6a5a |
| texts/n4-d03-capacidad-favores-razones.json | 5 | 11391 | a28186716da17c34674c3d8b96af565a92079cb64f78b171c2de384727f560ce |
| texts/n4-d04-conexion-relato-comparacion.json | 4 | 7124 | 59af6d6e8f837642c78e6c3fae0275693482218b2a2f690df1b67cd588a951c1 |
| texts/n4-d05-condicion-consejo.json | 4 | 7522 | da51cf509d87a01c5b1a09fe8c84fd94d1cba61d921f35002616368c9f51f1a7 |
| texts/n4-d06-voces-instrucciones.json | 4 | 7319 | 80606d124eeb9154baef61d387f9f2b80bb74aac36f2a23ca6c4d1cad41f840b |
| texts/n4-d07-servicios-trato.json | 1 | 2499 | 3104fab57d81d20cd6f8d66d0fd0669d7bdbcdd91a0860edce1970830ed5ef26 |
| texts/n4-d08-integracion-entorno.json | 1 | 2514 | 3fada617f37ac8ffc07eed8ae7065d605f6cbe6cd70570940060b7626a6fb5bd |
| texts/n4-d09-cambio-nominalizacion-preguntas.json | 1 | 2855 | 49a5332abcd5ea617b19b5f9ece6384ff8bc15cc69bb5cc93600fd410244fca2 |
| texts/n4-d10-proposito-evidencia-tiempo-conectores.json | 1 | 2550 | 14d9ce36e246c270861262a889f6f052bed00362c2b8596c47d7fd0ea5685202 |
| texts/n4-d11-habito-deseo-continuidad.json | 1 | 2571 | d78b977e5929cb93d7a2974f82c5840bcacb6ddd215d25207c66aedee4fabe8a |
| texts/n4-d12-deferencia-integracion.json | 1 | 2529 | 52500ab3b475ba5eabb7fca0ffd966234931737b63e66bca0e7b26b9aee605dc |

### 8.2 Código, contratos, índices y shards identificados

Los hashes fijan los archivos usados para el trazado y los inventarios. La inspección de código se concentra en las funciones/líneas citadas; el hash de un archivo no equivale a aprobar todas sus funciones ni a ejecutar su script.

| Ruta | Bytes | SHA-256 |
| --- | --- | --- |
| AGENTS.md | 7683 | 31ee2d614280cc3fcf47dfdb76498626edb8351181f37bd570878d51fd6a0654 |
| docs/plan-maestro/prompts-goal-luna.md | 10029 | fd79e4640ca6eda91f7e1ecbae020fe78c8ce642760eb8220902106991b79cb1 |
| docs/plan-maestro/plan-final-curso-completo.md | 16641 | cd5ea254f671df7192b0b3f450dbb21666055d7d118fb812aebea2a5248966b7 |
| docs/plan-maestro/decisiones.md | 58482 | 93fd89b95b201326cde2a24004a1377abde29cfc9a908c4b75812c6e80956485 |
| scripts/build-content-batches.mjs | 52651 | fdb002ae914f5f74a00d5d004d7bad99792e94610540f1e19f0d0144878cf640 |
| scripts/generate-lesson-payloads.mjs | 28022 | 2d1e9066ddb166353caf403359e36be54653ba12445430db64204a335e9bac7d |
| scripts/generate-text-runtime.mjs | 7983 | dd861d7ba93b9cdec07a69bafbd36884167273364fbcf2e8259a06a7f8291858 |
| scripts/generate-level-shards.mjs | 7851 | 56d7c353c28aaf0cb396611ed0d0e26182f97d724b84440d0523b6a7bae7126a |
| src/course/catalog.ts | 64354 | d1e2de498fd6dcc091daad29070f6800f6d963318a238b08c658e7f01c7b5909 |
| src/course/catalog-runtime.ts | 22895 | 2cfae96c7c44de7c47bc0c8ec4a7dde4d48776615ff9714ab65fad6b50f4b6c1 |
| src/course/course-shards.ts | 4113 | a9376794b70698bea6619ed616a1185c271d00fac7d812f37d28dd98c2ecdf65 |
| src/course/lesson-payload-contract.ts | 3719 | 3123040069c87aee5aa6befb2d53b7b8f233d1f226e281b03815ec2bf6a70b19 |
| src/course/review-catalog.ts | 5137 | 9bd7206dd347d06acff797294e2c2dda6d79db350f9903fab771ec3a93ad6b48 |
| src/course/review-policy.json | 2243 | 56b61cfa886655c2b583345d8bac0e16341a74ecd3d21bc83cf27eed60e34c38 |
| src/course/session.ts | 25376 | 05f917608c672b8506a94dfd00eb7e523a1c6f477c7ee1376f8867f41478c4ac |
| src/course/evidence.ts | 6056 | 87e0156d4ce296c6563a30d0a90106dc166c783b48a74a3d5a75ccd3e32763c4 |
| src/course/eligibility.ts | 16965 | c69045fd8d3d449758a7355c705f8c6dcc57a231844e67579880972581fa37c7 |
| src/course/reviews.ts | 12911 | 2f23bed442005a40e0de174fbaba5ede055e698d54f45278bdf94a3b311179c6 |
| src/course/learning-report.ts | 5592 | ac757545223bfa93843e706784682a30fdf431e2ff9cb38e5aee9bf184948eb4 |
| src/course/overview.ts | 5332 | 12d2e080b11c5c8c7ae54935e8ff9f95439be58245f5b02cf057f318b9378b4f |
| src/course/route.ts | 9595 | a71e7f8b7485b4a2aed9e7be49d7ff5ff112b5513e958301aeb8ccc8f98caab0 |
| src/course/texts.ts | 1073 | 026ea66cd211043f981daba57c8ad14f7a8b0cc27ca981e7a339c1d7c9a6ad4f |
| src/course/media.ts | 15288 | 3bb896286aeaa672badd87ef82a237ca076da72fd35cb858dbd54c8b16db24ef |
| prototipo-ui/beginner-practice.tsx | 20854 | 8bea7342ff0fe74a4b5699e5434a89f1f88bd2a53d3db6b59f3adddf7f7da9f0 |
| prototipo-ui/learning-history.tsx | 10000 | 1d2cf39012fba8ed883ce7ec0ff0b17c7b9ca3327bde8faf78b9054dece51558 |
| prototipo-ui/inicio-cero.tsx | 19714 | ca0f3ab9bc3369d5bb7c618f4fef64b3c80650126667a8e3adad9850199e0527 |
| scripts/check-course-reviews.mjs | 23926 | c5ae6946e16ea0d5d06b7b73b8965b6492a20d75cdb272874c63f47ed8fcfb1c |
| scripts/check-learning-report.mjs | 7924 | 382b2bcae458d315e9a4f7eb1ce20632aa82c7faeaec00eb36dc5dae33f93bd4 |
| scripts/check-home-overview.mjs | 5768 | f550fc15d70bd4cd49417d77511df8d05e85af4ca3bf58c7f41525353b0fbc79 |
| scripts/check-lesson-payloads.mjs | 17948 | 1e0a9f9a42687184799fff514fdeae164babded9911d33fa69b6e1a20df096f5 |
| src/course/content-batches.generated.json | 17558803 | 0688f42af6b10728b2714060513abbbc6d7dcdf72cabbfb887756606e95685fd |
| src/course/lesson-payloads/catalog-index.json | 3366126 | 7c19bb8b0fc1f07409446079e3c72bbb32acdf4dabc9c8d6820e81d2df67370d |
| src/course/lesson-payloads/index.json | 104723 | d5c6090dc1a1bd2f43c772191e3b0a6ac3e721c974755ab35ed1ebc751995ce6 |
| src/course/texts-runtime.generated.json | 45682 | 434ab452434adc5ec2c12fe188670152f57389c9acb5ff2ffe9668de70cf3cb3 |
| src/course/teaching-index.generated.json | 177447 | a6f9e8be0834129be1220008ba977eefec6add7b0a15a03b069dd017c27f0799 |
| src/course/level-shards/manifest.json | 519211 | 80f466de2a25f572f1478bb083cb8e3b9a7245d83071d7297c58b1c14bb5e549 |
| src/course/level-shards/F.json | 259276 | 8f37c3a0cac8f5435ffaed1f500bc03ac8e478f6cc74b277caa8c816b3151ee6 |
| src/course/level-shards/N5.json | 1062214 | 76125ccf56c44c357f65126fee572a48e739ae4e3cb24c44ea4a379cc715ab80 |
| src/course/level-shards/N4.json | 653066 | c14a5e90c82d76db9f1258c65c1e1cad25136408f6db6b03f8adea14f05154d5 |
| src/course/level-shards/N3.json | 176 | de808e6d6cd4c856c23c6e3046667e6d872b703a1a9033e119299ca209f00be6 |
| src/course/level-shards/N2.json | 176 | 29b7af8099c5fc10d78b4000a8145e4129aba2a806a2bdfba80e134d04b06039 |
| src/course/level-shards/N1.json | 176 | fe767f320ba651a5820245b39fa8f5809d3de09843946fc983132bd6c3b4a95d |
| src/course/media-catalog.json | 5214351 | c7ec2c0980294915de69c4536f047d29ad4eb1f1048aff6e2659639de700684e |
| src/course/media-runtime.json | 807669 | 0fba3edb8a7ce84d21fb4c086d41dfa802a9618d041a02d6b1a854c628a18ac0 |
| src/course/unit-requirements.runtime.json | 266361 | a86e83e447e570b1b0d00f4e96716596e585b26334d64df23d052f876d8cba12 |

### 8.3 Payloads y cobertura de las comparaciones

Índice individual de los 432 archivos: `src/course/lesson-payloads/index.json`, hash indicado arriba. **432/432 hashes de archivo coincidentes, sin archivo faltante o adicional** respecto del inventario del SHA.

Manifiesto auxiliar reproducible: ordenar lexicográficamente los lessonId del índice, producir `lessonId\tSHA256(bytes del payload)\n` y concatenar. SHA-256 del manifiesto de 432 líneas: **`6ce5a12035f7cb51f0dc74a7ef79230c7588b1d51b025d358216050edb57556d`**.

Esquemas y denominadores de los índices cotejados: catálogo 9; manifiesto de shards 1; payload 1; índice de textos `shirube.texts.v1`. El manifiesto de shards fija 1.947 items, 5.092 objetivos, 432 lecciones, 78 unidades, 351 planes y 1.943 recursos de medios. Son poblaciones globales del catálogo del corte, no la muestra lingüística ni lemas N4 nuevos.

Procedimiento de comparación reproducible: extraer cada JSON con `git show`; para cada entrada del índice de payload calcular el hash de bytes y comprobar lessonId/schema/inventario; fusionar cada familia de shards por `index` y comparar filas completas con el catálogo compacto; resolver `null` de objetivo como `obj.<itemId>.<dimension>`; usar los índices de objetivos de cada plan de enseñanza y los índices overflow de la lección para resolver cada task run; expandir `~c/~d/~c!/~d!` conforme a `catalog-runtime.ts:118–126`; restaurar los tres índices de template y la cuarta celda de revisión; comparar por ID y campo con el payload. Para las 1.095 versionadas se contrastó además el objeto de tarea completo del derivado fuente. No basta igualar los totales 1.095, 38 o 70.

Las proyecciones intencionales se respetaron: planes comparados por posición global; turnos ligeros por audioRef/voiceId; prosa diferida en payload. Esas diferencias no se reportaron falsamente como fallos.

## 9. Regeneración reproducible de la selección

El siguiente programa de Node solo usa módulos estándar y lecturas Git. No importa la app, no ejecuta generadores/checks y no escribe archivos. Ejecutarlo desde el repositorio con `node` por entrada estándar. Produce las 70 filas y hashes fuente y aserta el manifiesto de esta ronda.

```javascript
const {execFileSync} = require('node:child_process');
const {createHash} = require('node:crypto');
const assert = require('node:assert/strict');
const S = '40d17d7ca5f4e3eaa532c8740dacf89033ede461';
const read = p => execFileSync('git', ['show', S + ':' + p], {maxBuffer: 128*1024*1024});
const paths = execFileSync('git', ['ls-tree', '-r', '--name-only', S], {encoding:'utf8'}).trim().split('\n');
const files = family => paths.filter(p => p.startsWith('src/content/' + family + '/n4-') && p.endsWith('.json')).sort();
const families = Object.fromEntries(['lexicon','grammar','texts'].map(f => [f, files(f)]));
for (const f of Object.values(families)) assert.equal(f.length, 12);
const tables = new Map(Object.values(families).flat().map(p => [p, JSON.parse(read(p))]));
let state = 20261022 >>> 0, draws = 0;
function random() {
  draws++;
  let t = state = (state + 0x6D2B79F5) >>> 0;
  t = Math.imul(t ^ (t >>> 15), t | 1);
  t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
}
function pick(a, n) {
  const b = a.map((value,index) => ({value,index}));
  for (let i=b.length-1; i>0; i--) {
    const j = Math.floor(random() * (i+1));
    [b[i],b[j]] = [b[j],b[i]];
  }
  return b.slice(0,n).sort((a,b) => a.index-b.index);
}
const L=[], G=[];
for (let d=1; d<=12; d++) {
  const prefix = 'n4-d' + String(d).padStart(2,'0') + '-';
  for (const [family,key,n,dest] of [['lexicon','entries',3,L],['grammar','patterns',2,G]]) {
    const found = families[family].filter(p => p.split('/').at(-1).startsWith(prefix));
    assert.equal(found.length,1);
    const p = found[0];
    dest.push(...pick(tables.get(p)[key],n).map(x => ({path:p,key,index:x.index,id:x.value.id})));
  }
}
const all = families.texts.flatMap(p => tables.get(p).passages.map((v,index) => ({path:p,key:'passages',index,id:v.id})));
const T = pick(all,10).map(x => ({...x.value,globalIndex:x.index}));
for (const [prefix,rows] of [['L',L],['G',G],['T',T]])
  rows.forEach((r,i) => r.sampleId=prefix+String(i+1).padStart(2,'0'));
const totals = ['lexicon','grammar','texts'].map((f,i) => families[f].reduce((n,p) => n+tables.get(p)[['entries','patterns','passages'][i]].length,0));
assert.deepEqual(totals,[744,96,33]); assert.equal(draws,848);
const rows=[...L,...G,...T];
assert.equal(rows.length,70); assert.equal(new Set(rows.map(r=>r.id)).size,70);
const manifest=rows.map(r=>[r.sampleId,r.path,r.key,r.index,r.id].join('\t')+'\n').join('');
const hash=b=>createHash('sha256').update(b).digest('hex');
assert.equal(hash(manifest),'1535578044db54e71cfdbb531d3f37327f6fb4096f15caa81048a1a24eae0dd6');
process.stdout.write(manifest);
console.log({totals,draws,sha256:hash(manifest)});
for (const p of Object.values(families).flat().sort()) console.log(p,hash(read(p)));
```

## 10. Límites y siguiente trabajo editorial

**Hechos del corte:** identidades, índices, campos, respuestas declaradas, estados, hashes y ramas de código descritos. **Inferencias:** efectos de las ramas sobre intentos hipotéticos válidos y alcance de cada transformación. **Juicios lingüísticos/editoriales:** severidades, naturalidad, variantes y redacciones propuestas. No se sustituyen unos por otros.

No se ejecutaron checks del proyecto, build, generadores, simulador, aplicación, navegador ni audio. Los fixtures r7 se leyeron, no se certifica que pasen. No se ensayó IME, teclado real, reproducción completa, hidratación en navegador, restauración de perfil, eficacia de aprendizaje, uso ni revisión humana. La auditoría no acredita pronunciación revisada, ni publicación. Los ocho textos de lectura muestreados permiten sobre todo recuperar y relacionar información explícita; no se infiere capacidad general de lectura inferencial por su etiqueta de objetivo.

No quedan preguntas esenciales sin resolver para esta selección: la ausencia de auditoria-n4.md quedó resuelta mediante la instrucción expresa del padre y el brief alternativo versionado. Las variantes propuestas siguen siendo recomendaciones editoriales que requieren incorporación y verificación por sus dueños; ninguna se ha aplicado.

Siguiente acción concreta para el padre: valorar la salida muestral de G3 junto con las restantes salidas de etapa, y planificar en el proyector/contratos dueños la identificación semántica de C1/C2 y las nueve lecturas H3; después ajustar las restricciones G y el sentido contextual L24. Una corrección de estímulo o de qué cuenta como evidencia exige revisar su versión y consumidores, conservando los intentos anteriores. No abrir una fase nueva como consecuencia automática de este informe.

**Único artefacto creado por esta auditoría:** este archivo. Sin cambios de código/tablas/estado/continuidad y sin commit.
