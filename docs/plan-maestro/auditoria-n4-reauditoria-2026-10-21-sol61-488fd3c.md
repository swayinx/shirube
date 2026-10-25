# R-CONTENIDO N4 — reauditoría r7 de GPT-6.1-Sol

Fecha: 2026-10-21, America/Lima. **Corte inmutable: `488fd3c8be6f4496cfc9634b48a7e0104cce9080`.**

**Resultado: 35/70 filas graves (50 %), 14 moderadas, 4 leves y 17 sin hallazgo demostrado. No cumple el límite de G3: ≤3/70 graves (≤5 %). No se declara G3 cerrado ni contenido revisado.**

Los arreglos de r6 están presentes: esquema compacto 9, revisión conservada en runtime, rechazo de hidratación discordante y filtro de revisión en elegibilidad. También sigue correcto el japonés reparado en r5/r6 y el cloze ya oculta el lema. El bloqueo actual está en **otros consumidores del historial**: `reviews.ts` vuelve a clasificar intentos antiguos como recuperación independiente y `learning-report.ts` los marca como incluidos en el porcentaje. Sus condiciones omiten la revisión vigente. Las 38 tareas versionadas de 35 filas alcanzan esos consumidores por identidad; se cuenta cada fila una sola vez.

El resultado numérico coincide con r6, pero **no se hereda su causa ni se afirma que siga perdiéndose la revisión**. R6-H1/H2 quedan resueltos en sus rutas concretas; R7-H4/H5 demuestran una atribución residual distinta. No se demuestra un nuevo error lingüístico grave en esta selección. La auditoría es de IA, sin aprendizaje real, revisión humana ni audio escuchado.

## 1. Autorización, fuentes y límites de ejecución

1. Clase **M por alcance de auditoría**, sin implementación. Etapa vigente: G3 N4; no se abre G4. La orden específica de crear solo este informe prevalece sobre las rutinas generales de estado, historial, build y commit.
2. Fuentes curriculares, código, derivados e instrucciones: exclusivamente bytes de `git show 488fd3c8be6f4496cfc9634b48a7e0104cce9080:<ruta>`. Los directorios se enumeraron con la misma forma de `git show`. No se importaron módulos del working tree ni se juzgó su contenido. Se consultaron estado, R-CONTENIDO, plan final, D6, reglas de ejecución, guía de modificaciones, ficha de contenido y secciones pertinentes del protocolo/historial **del corte**; no se modifican esos documentos.
3. **Excepción expresa posterior del usuario:** leer únicamente el informe r6 local, `docs/plan-maestro/auditoria-n4-reauditoria-2026-10-21-sol61-799143b.md`, como antecedente y para recuperar el algoritmo/manifiesto. La primera consulta falló porque ese informe no está versionado en este SHA: `fatal: path 'docs/plan-maestro/auditoria-n4-reauditoria-2026-10-21-sol61-799143b.md' exists on disk, but not in '488fd3c8be6f4496cfc9634b48a7e0104cce9080'`. No se utilizó otro informe local como fuente. R6 declara el SHA `799143ba13c015a35dd74ca1a5530be0fc88008e`; no se consultaron blobs de ese corte ni de r3/r4/r5.
4. SHA-256 de la excepción r6: `36f463699b0fa73b922a3d7fe46f044886573c231d6248442e6241de30220f4d`. Se comparan sus afirmaciones con los bytes actuales; no sustituyen la comprobación actual. Los antecedentes r3=7/70, r4=36/70 y r5=33/70 son datos del encargo, no nuevas mediciones.
5. Se ejecutaron únicamente extracción, análisis de datos, hashes, comparaciones estáticas y verificación del documento con bibliotecas estándar. **No se ejecutaron funciones de la aplicación**, checks del proyecto, build, generadores de contenido, simulador, navegación, reproducción de audio ni commit. Las consecuencias de R7-H4/H5 se derivan del control de flujo leído; los casos lógicos siguientes no son pruebas dinámicas ni intentos registrados.
6. Se aplicaron Ponytail `lite`, depuración sistemática para seguir el defecto entre consumidores y verificación antes del cierre. No se crearon subagentes, chats, goals ni archivos auxiliares. Todos los informes anteriores se conservan.

## 2. Muestra exacta y denominadores

Mulberry32, semilla **20261022**, **un único flujo PRNG**: archivos `n4-*.json` ordenados por nombre; para cada D01–D12 se baraja completamente `entries` con Fisher–Yates, se eligen tres y se reordenan por índice original; después se hace lo mismo con dos `patterns`. Al final se concatenan todos los `passages` en orden de archivo e índice, se barajan con el flujo ya consumido y se eligen diez, devueltos en orden original. No se reinicia la semilla entre familias o dominios.

| Familia | Tablas | Universo | Muestra | Tareas curriculares asociadas |
|---|---:|---:|---:|---:|
| Léxico | 12 | 744 | 36 | 288 |
| Gramática | 12 | 96 | 24 | 78: 72 drills y 6 escuchas |
| Pasajes | 12 | 33 | 10: 8 lecturas y 2 escuchas | 20 |
| **Total** | **36** | **873** | **70** | **386** |

Los 96 patrones son la población de estas tablas; no se reemplaza por los 100 patrones que otros recuentos atribuyen al catálogo completo. Índices base cero dentro de `entries`, `patterns` y `passages`. L/G/T son rótulos del informe, no IDs nuevos. Las 70 combinaciones archivo/índice/ID coinciden exactamente con r6 y con el antecedente versionado `auditoria-n4-reauditoria-2026-10-21.md`.

Las 386 tareas están en **58 payloads curriculares**, con 96 modos `guided` y 290 `independent`. Se siguieron además **70 proyecciones de repaso de los 35 objetivos afectados**, en **12 payloads**: once bancos de unidad y el transversal. Son tareas asociadas a las mismas filas, no nuevas filas ni otro denominador. Los 38 cambios de estímulo se concentran en 35 objetivos/filas; tres patrones tienen dos tareas versionadas.

| Manifiesto | SHA-256 |
|---|---|
| Identidades de las 70 filas | `50443afde4fd38344f6219513241901c1b373748446cd2923dd02b307a85fe53` |
| Bytes de las 36 tablas | `7021ba644d3e2e1d5b01617be0da75a9b2692231fdf991610f368ccf8627c36d` |
| 70 objetos completos, JSON.stringify(rows) + LF | `50007f8dc4c5d6f7e7d7eba04db21caf61e4f8cb41db7e0778af7786d57c8e68` |
| 386 tareas, proyección canónica + LF | `7b5c70332023893a2c4083ce15b8807355875ee7aec1314ce653b18326c44347` |
| 38 tareas versionadas, manifiesto TSV | `4af9b28de9747ee2eb08e4da85e22ede01b41716325d5dae431cd27af4b5c6c0` |
| 58 payloads curriculares | `021e74fb251f8b030c207a4c451deca83fcb509b6b63538f8eb87039d99700ae` |
| 12 payloads de repaso | `12c9abef0e33b42680716b30a12782333f28b34daa8d7ba2893ead330cdc69aa` |
| Derivados/código/fixtures del §8.5 | `7304670c276ff818f7aa67596fe2e991cbc65a21e72cf836ed77d8ab636a06c7` |

El manifiesto de identidades es `rótulo<TAB>ruta#índice<TAB>id<LF>` en orden L01–L36, G01–G24, T01–T10, con LF final. Las tablas y payloads usan líneas `SHA256(bytes)<dos espacios>ruta<LF>` ordenadas por ruta. Los objetos seleccionados y las proyecciones de tareas mantienen el orden/estructura exactos del script del §9. Sus hashes coinciden con r6: **no cambiaron las 36 tablas, los 70 objetos seleccionados ni las 386 tareas curriculares**, aunque sí cambió su representación compacta y los consumidores reparados. La coincidencia no equivale a corrección lingüística.

## 3. Clasificación y distribución

| Gravedad máxima por fila | Criterio |
|---|---|
| grave | Error lingüístico sustancial o atribución inválida de recuperación independiente, incluida la reclasificación como vigente de historial incompatible con el estímulo actual. |
| moderado | Consigna, aceptación, contexto o explicación insuficientes; lectura flexionada confundida con lectura de lema; recuperación limitada a otra transformación. |
| leve | Representación o precisión menor que no invalida el núcleo. |
| ninguno | No se demuestra un defecto concreto en el alcance inspeccionado; no es aprobación docente. |

| Grupo | Filas | Grave | Moderado | Leve | Ninguno | Graves |
|---|---:|---:|---:|---:|---:|---:|
| Léxico | 36 | 27 | 9 | 0 | 0 | 75,00 % |
| Gramática | 24 | 8 | 4 | 2 | 10 | 33,33 % |
| Pasajes | 10 | 0 | 1 | 2 | 7 | 0,00 % |
| **Total** | 70 | 35 | 14 | 4 | 17 | 50,00 % |

**35 / 70 × 100 = 50 %.** El límite ≤5 % permite como máximo tres graves en esta muestra: cuatro serían 5,71 %. El resultado **no cumple**. No son 35 causas técnicas independientes ni una estimación de prevalencia en todo N4.

Una base que debe conjugarse no equivale automáticamente a copiar una respuesta: 見る→見てから, 乾く→乾いています, あげる→あげました y だ→です exigen transformación, aunque esta última pueda medir menos de lo que promete el objetivo. Mostrar kanji al pedir lectura es apropiado; disponer del pasaje al contestar comprensión lectora tampoco invalida por sí solo la tarea.

## 4. Cadena de evidencia y respuesta a los arreglos

### 4.1. Correspondencia por identidad, no solo por conteos

| Eslabón del SHA autorizado | Comprobación y alcance |
|---|---|
| Tablas → `build-content-batches.mjs` → `content-batches.generated.json` | Se leyeron las reglas comunes de léxico, drills y pasajes. Los 36 ítems conservan lema, lectura alternativa y glosas; los 72 drills y las 20 tareas de textos conservan sus campos fuente. Las seis escuchas de G06/G24 conservan su asociación por ID. |
| Artefacto → 58 payloads | 386/386 proyecciones coinciden en ID, ítem, objetivo, tipo, modo, consigna, estímulo, contrato de respuesta, respuestas aceptadas y campos presentes de audio/texto/rúbrica/modelo/revisión. Los 58 hashes concuerdan con `lesson-payloads/index.json`. |
| Compactación → shards → runtime | Esquema **9** tanto en `catalog-index.json` como en `level-shards/manifest.json`. La cuarta posición de la tupla de tarea conserva la revisión; los `null` de audio se interpretan como ausencia. Las 386 identidades, contratos y revisiones coinciden al decodificar los datos según el código leído. Las filas de lección de los seis shards coinciden con el índice compacto. |
| Runtime → hidratación | `taskFromLessonPayload`, líneas 54–66, compara IDs/ítem/objetivo/tipo, referencias presentes y revisión normalizada; rechaza 1↔2. Las 386 parejas satisfacen las condiciones de identidad/revisión. **No se invocó la función**: se acredita compatibilidad estática y se inspecciona su rama de rechazo. |
| UI → intento | `beginner-practice.tsx:39` hidrata la tarea y `:75` la pasa a `recordAnswer`; `session.ts:160` persiste su revisión cuando está presente. La lectura del componente confirma que el estímulo se presenta antes de responder y que ayuda/corrección se registran. No se navegó la app. |
| Intento → evidencia | `evidence.ts:55–69` usa ausencia=1, incluye revisión en la clave de primera respuesta y deriva `helped++` ante revisión distinta **antes** de evaluar independencia. La tarea runtime actual tiene 2. R6-H1 está resuelto en esta proyección. |
| Intento → elegibilidad | `eligibility.ts:48–55` compara revisión, tipo, modo e ítem antes de emitir el hecho. Un intento histórico sin revisión frente a tarea 2 no llega a `independentRecall`. R6-H2 está resuelto. |
| Intento → Repasos / detalle del aprendizaje | Persisten rutas que llaman al predicado de independencia basado únicamente en los flags originales, sin comprobar la revisión. R7-H4/H5, descritos debajo. La reparación de los dos consumidores anteriores no las corrige automáticamente. |

El cotejo estructural adicional confirma **1.095/1.095 tareas versionadas** del artefacto compartido, todas revisión 2, en **210 payloads**, con paridad de ID/ítem/objetivo/tipo/modo/respuesta/audio/revisión frente a los seis shards y hashes válidos frente al índice. **Esto no es ejecutar `check:lesson-payloads` ni probar atribución semántica.** Se inspeccionaron sus fixtures y las de evidencia/elegibilidad: existen los casos separados de intento antiguo, vigente, persistencia y rechazo de discordancia que describe la respuesta del encargo. Sus resultados históricos de build/typecheck no se afirman como ejecuciones de esta ronda.

`texts-runtime.generated.json` conserva tipo/lección de los diez pasajes y los ocho pares `audioRef/voiceId` de sus diálogos. Es un índice de metadatos: el cuerpo se coteja en el estímulo del payload, sin atribuirle una transcripción que no almacena. Las **14 referencias de audio distintas están `planned`**. El componente bloquea la respuesta auditiva hasta reproducción completa; no se acredita que haya ocurrido. Las respuestas abiertas se registran como `submitted-for-review`; modelo y rúbrica aparecen después de enviar y no generan acierto automático.

### 4.2. R7-H4 — Repasos vuelve a atribuir independencia al historial incompatible (grave)

**Raíz:** `src/course/reviews.ts:119–135` encuentra la tarea original por `lessonId/taskId` y comprueba el ítem, pero no la revisión. Define:

```ts
independentSuccess: outcome === 'correct' && independent(attempt)
```

`session.ts:147–150` solo reclasifica determinados errores de lectura; los 38 casos afectados son `writing` o `short-answer`, de modo que un acierto antiguo sigue siendo `correct`. `independent`, en `session.ts:179`, solo considera modo guiado, ayuda y corrección; no recibe la tarea ni comprueba revisión. Por tanto, que la revisión 2 llegue correctamente al runtime no cambia el resultado de esta rama.

**Efecto concreto:** `reviews.ts:147–150` utiliza esos éxitos para resolver fallos; `:171–174` puede afirmar «Hay recuperación independiente observada» y `:187–193` devuelve `lastAttempt.independent: true`. La fecha `lastIndependentRecallAt`, en cambio, procede de `learningFacts`, que sí filtra revisiones: el mismo resultado puede declarar éxito independiente sin una fecha de recuperación vigente. La elegibilidad del objetivo y la independencia de su historial son comprobaciones diferentes; pasar por `eligibilityForTask` no filtra el segundo cálculo.

Se verificó por identidad que los **35 objetivos de las 38 tareas** tienen tanto `review.<objectiveId>` como `review.all.<objectiveId>` en payloads indexados, con ítem y objetivo correctos. El historial observado procede de las tareas curriculares originales, no de las nuevas tareas de repaso. **No se afirma que toda tarea de repaso deba heredar revisión 2:** puede provenir de otro estímulo. El fallo consiste en considerar vigente un intento de la tarea original cuya revisión ya no coincide.

`prototipo-ui/review-hub.tsx` consume `reviewOverview` y presenta los recuentos de pendientes/disponibles. No se afirma que renderice directamente el texto `reason`; la atribución errónea sí existe en el contrato devuelto y participa en la resolución de fallos. No se inspeccionó ningún perfil real.

### 4.3. R7-H5 — El detalle de Mi aprendizaje contradice su evidencia agregada (grave, mismas filas)

`src/course/learning-report.ts:34–44` resuelve igualmente la identidad, pero:

1. La clave de primera respuesta usa `lessonId/taskId/round`, **sin revisión**.
2. `support` se deriva únicamente de flags originales; un intento obsoleto sin ayuda explícita queda `none`.
3. `includedInRate` llama a `independent(evaluated)` y no compara la revisión con la tarea vigente.

La vista **sí muestra la consecuencia**: `prototipo-ui/learning-history.tsx:64–68` renderiza «Primera respuesta incluida en el porcentaje» para ese registro. Si después llega un intento de revisión 2 en la misma ronda, el detalle puede marcarlo como reintento y excluirlo, aunque `evidence.ts` correctamente lo cuente por separado de la revisión 1.

**Distinción necesaria:** `learningReport.rows` llama a `evidenceForObjectives` y su porcentaje agregado sí se beneficia del arreglo. No se afirma que ese porcentaje superior siga contando el intento obsoleto. El defecto está en `records.includedInRate`, la deduplicación entre revisiones y el soporte derivado del registro, con una etiqueta visible que contradice el agregado. No es suficiente comprobar únicamente el agregado correcto.

### 4.4. Contraejemplo lógico acotado; no ejecutado

Referencia concreta: L01, `batch.n4.d01.l01` / `content.word.n4.d01.kisoku.form.context`, objetivo `obj.word.n4.d01.kisoku.written-form-production`. Fuente, payload y runtime tienen revisión 2.

Considérese un intento histórico válido por identidad, con `kind: writing`, `mode: independent`, `answer: きそく`, `outcome: correct`, `assisted: false`, `correction: false`, ronda y fecha válidas y **sin `evidenceRevision`**. Su ausencia equivale a revisión 1. Es un caso permitido por la compatibilidad Session v1, no la afirmación de que exista en un perfil.

| Consumidor y condición leída | Consecuencia deducida |
|---|---|
| `evidence.ts`: 1 ≠ 2 | `correct=0`, `total=0`, `helped=1` para ese único intento. Correcto. |
| `eligibility.ts`: 1 ≠ 2 | No se emite hecho de recuperación para ese intento. Correcto. |
| `reviews.ts`: acierto y flags sin ayuda | `independentSuccess=true`; puede resolver un fallo previo del objetivo y se proyecta `lastAttempt.independent=true`, incluso aunque no haya recuperación vigente en `learningFacts`. Incorrecto. |
| `learning-report.ts`: primero en ronda y flags sin ayuda | `support=none`, `includedInRate=true`; la vista lo rotula incluido. Incorrecto. |
| Mismo caso seguido por revisión 2 en la misma ronda | Evidencia distingue revisiones; el detalle usa la misma clave para ambas y marca el nuevo como reintento. Incorrecto. |

El mismo razonamiento aplica a las 38 tareas porque comparten consumidores, modo y tipos relevantes; sus IDs, objetivos, revisión actual y bancos de repaso se verifican individualmente en el manifiesto del §8. **No se ejecutó una simulación, un motor de sesiones ni una microprueba de funciones extraídas.** La demostración es de control de flujo sobre archivos versionados; falta una prueba dinámica del producto cuando se autorice.

Observación adicional, sin ampliar el numerador: `overview.ts:41–48` también calcula `independentCorrectAttempts` con el predicado antiguo, aunque `independentCorrectObjectives` usa hechos filtrados. Debe explicitarse y contrastarse si ese contador pretende describir historial original o recuperación vigente; no se emplea como causa independiente de gravedad en esta auditoría.

**Corrección propuesta, no implementada:** reutilizar una comprobación de revisión vigente **por identidad de tarea original**, coherente con evidencia/elegibilidad, en Repasos y en los metadatos derivados del registro. No reescribir eventos, respuestas, fechas ni IDs; no asignar revisión 2 a todos los ejercicios de un objetivo. Alinear la clave de primeras respuestas y los rótulos con el criterio real de inclusión. Añadir casos separados para intento sin revisión, vigente, ambos en la misma ronda y resolución de fallos por intentos obsoletos. `check-course-reviews.mjs` y `check-learning-report.mjs` no contienen `evidenceRevision`; su cobertura leída no cubre este contraste. No se ejecutaron.

### 4.5. Objeciones lingüísticas y pedagógicas reevaluadas

| Objeto | Resultado en este corte |
|---|---|
| P-L / copia del lema | **27/27 clozes** eliminan el lema literal, mantienen ID y tienen revisión 2 en los cuatro niveles de datos inspeccionados. Las otras nueve formas contextuales presentan flexión y exigen recuperar diccionario. No se vuelve a contar la copia antigua. |
| R6-H3 | **Nueve moderados persistentes:** L03/L09/L11/L19/L20/L25/L26/L27/L31. `reading.context` muestra flexión, pide «la lectura de la palabra» y acepta solo el lema; no dice «diccionario». Las exclusiones se cotejaron contra las alternativas normalizadas y la lectura fuente. No es una lectura de diccionario equivocada. |
| Clozes sin clave semántica | Persiste claramente L10: `＿＿が町を歩きます`, solo 主人公/しゅじんこう, aunque 子ども encaja; y L33: `妹に、＿＿をあげました`, solo 人形/にんぎょう, aunque 本 encaja. El problema de consigna también puede demostrarse con las alternativas de la tabla léxica para los otros clozes. Son **moderados secundarios**, absorbidos por R7-H4/H5; no nuevos graves lingüísticos. No se propone aceptar cualquier palabra que encaje: hay que identificar el concepto solicitado sin mostrar su respuesta japonesa. |
| Variantes cerradas | Persisten las restricciones concretas de G04/G06/G08/G10/G13/G14/G24 y el sentido contextual excluido de L24. `matchesDeclaredAnswer` solo normaliza NFKC, espacios y minúsculas; no valida equivalencia semántica ni elimina puntuación de forma general. |
| G16/G19 | Se conservan las correcciones lingüísticas ya presentes en r6. G16 no vuelve a grave. G19 sigue grave únicamente por los consumidores del historial, no por はず／かもしれない. |
| G20/G22 y G04/G06 | Persisten los límites de explicación/consigna detallados por fila; se distinguen de las revisiones que sí llegaron correctamente al runtime. |
| D01–D03 | **180/180 entradas con Han** anotan todos los caracteres con `recognition` y lectura no vacía; 0 omisiones estructurales. Las nueve seleccionadas tienen objetivos/tareas de lectura. No certifica automáticamente toda segmentación de las 180. |
| D07–D09 | Los **49 IDs** del manifiesto de restitución de r6 existen como ítems propios, tienen requisito N5 y objetivo/tarea N4 de lectura; L22 es el único de esos 49 en la muestra. La reutilización conocida no se penaliza como duplicado automáticamente: su objetivo de lectura de kanji es explícito. |
| Audio T03 | Moderado persistente: かくにん y 確かめ no son una transcripción literal equivalente en forma, aunque mantengan el sentido. Se cotejaron declaraciones de fuente y medio; no se escuchó audio ni se validó el comportamiento práctico de un guion de emergencia. |

## 5. Las 36 filas léxicas

En todas las filas se inspeccionaron lectura, sentido, registro, partículas, naturalidad, aceptación, requisitos y duplicación declarada. `form.context` = `content.<ID>.form.context`; `reading.context` = `content.<ID>.reading.context`. Producción escrita compara `Item.form` y `Item.forms`, no cualquier sinónimo japonés. Los contraejemplos del cloze señalan insuficiencia de la clave, no una obligación de aceptar todas esas palabras.

Cada fila incluye lema/lectura e ID lexicográfico de JMdict consultado en el snapshot del SHA; ninguna alcanza revisión humana. En las 27 graves, fuente/payload/runtime mantienen correctamente revisión 2 y el problema máximo es R7-H4/H5.

| Fila | Archivo#índice · ID | Lema／lectura · fuente primaria | r6 | Máxima r7 | Hallazgo actual | Corrección propuesta, no implementada |
|---|---|---|---|---|---|---|
| L01 | `src/content/lexicon/n4-d01-normas-peticiones.json#3`<br>`word.n4.d01.kisoku` | 規則／きそく<br>JMdict 1223021 | grave | grave | Cloze «この＿＿を、みんなで守っています。»; revisión 2 preservada, pero R7-H4/H5 admiten el historial 1. Moderado secundario: «約束» también encaja sin ser una respuesta aceptada; falta una clave del concepto. | R7-H4/H5; añadir glosa o clave semántica desde el dato dueño, sin mostrar el lema japonés. |
| L02 | `src/content/lexicon/n4-d01-normas-peticiones.json#8`<br>`word.n4.d01.kaji` | 火事／かじ<br>JMdict 1193950 | grave | grave | Cloze «＿＿のときは、あわてずに外へ出てください。»; revisión 2 preservada, pero R7-H4/H5 admiten el historial 1. Moderado secundario: «地震» también encaja sin ser una respuesta aceptada; falta una clave del concepto. | R7-H4/H5; añadir glosa o clave semántica desde el dato dueño, sin mostrar el lema japonés. |
| L03 | `src/content/lexicon/n4-d01-normas-peticiones.json#46`<br>`word.n4.d01.naosu` | 直す／なおす<br>JMdict 1599390 | moderado | moderado | reading.context muestra «父といっしょに、古い時計を直しました。», pide lectura sin decir diccionario y solo acepta なおす; excluye なおしました. form.context sí pide diccionario. segments aísla 直 sin la flexión completa; mejora menor de presentación. | En el proyector compartido, identificar el lema y pedir expresamente su lectura de diccionario, o evaluar explícitamente la flexión que muestra. |
| L04 | `src/content/lexicon/n4-d02-experiencia-planes.json#24`<br>`word.n4.d02.daigakuin` | 大学院／だいがくいん<br>JMdict 1413250 | grave | grave | Cloze «来年、＿＿で日本語を研究する予定です。»; revisión 2 preservada, pero R7-H4/H5 admiten el historial 1. Moderado secundario: «大学» también encaja sin ser una respuesta aceptada; falta una clave del concepto. | R7-H4/H5; añadir glosa o clave semántica desde el dato dueño, sin mostrar el lema japonés. |
| L05 | `src/content/lexicon/n4-d02-experiencia-planes.json#33`<br>`word.n4.d02.jouei` | 上映／じょうえい<br>JMdict 1352650 | grave | grave | Cloze «今夜、駅前の映画館で新しい映画が＿＿されます。»; revisión 2 preservada, pero R7-H4/H5 admiten el historial 1. Moderado secundario: «公開» también encaja sin ser una respuesta aceptada; falta una clave del concepto. | R7-H4/H5; añadir glosa o clave semántica desde el dato dueño, sin mostrar el lema japonés. |
| L06 | `src/content/lexicon/n4-d02-experiencia-planes.json#40`<br>`word.n4.d02.kawaru` | 変わる／かわる<br>JMdict 1510790 | grave | grave | Cloze «季節が＿＿と、町の景色も変わります。»; revisión 2 preservada, pero R7-H4/H5 admiten el historial 1. Moderado secundario: «終わる» también encaja sin ser una respuesta aceptada; falta una clave del concepto. | R7-H4/H5; añadir glosa o clave semántica desde el dato dueño, sin mostrar el lema japonés. |
| L07 | `src/content/lexicon/n4-d03-capacidad-favores-razones.json#8`<br>`word.n4.d03.mochimono` | 持ち物／もちもの<br>JMdict 1605240 | grave | grave | Cloze «会場に入る前に、＿＿を確認してください。»; revisión 2 preservada, pero R7-H4/H5 admiten el historial 1. Moderado secundario: «切符» también encaja sin ser una respuesta aceptada; falta una clave del concepto. | R7-H4/H5; añadir glosa o clave semántica desde el dato dueño, sin mostrar el lema japonés. |
| L08 | `src/content/lexicon/n4-d03-capacidad-favores-razones.json#11`<br>`word.n4.d03.setsumei` | 説明／せつめい<br>JMdict 1386460 | grave | grave | Cloze «先生が、新しい予定を＿＿しました。»; revisión 2 preservada, pero R7-H4/H5 admiten el historial 1. Moderado secundario: «発表» también encaja sin ser una respuesta aceptada; falta una clave del concepto. | R7-H4/H5; añadir glosa o clave semántica desde el dato dueño, sin mostrar el lema japonés. |
| L09 | `src/content/lexicon/n4-d03-capacidad-favores-razones.json#42`<br>`word.n4.d03.monogataru` | 物語る／ものがたる<br>JMdict 1502490 | moderado | moderado | reading.context muestra «その表情が、うれしい気持ちを物語っています。», pide lectura sin decir diccionario y solo acepta ものがたる; excluye ものがたっています. form.context sí pide diccionario. | En el proyector compartido, identificar el lema y pedir expresamente su lectura de diccionario, o evaluar explícitamente la flexión que muestra. |
| L10 | `src/content/lexicon/n4-d04-conexion-relato-comparacion.json#28`<br>`word.n4.d04.shujinkou` | 主人公／しゅじんこう<br>JMdict 1325680 | grave | grave | Cloze «＿＿が町を歩きます。»; revisión 2 preservada, pero R7-H4/H5 admiten el historial 1. Moderado secundario: «子ども» también encaja sin ser una respuesta aceptada; falta una clave del concepto. | R7-H4/H5; añadir glosa o clave semántica desde el dato dueño, sin mostrar el lema japonés. |
| L11 | `src/content/lexicon/n4-d04-conexion-relato-comparacion.json#38`<br>`word.n4.d04.shiraberu` | 調べる／しらべる<br>JMdict 1429060 | moderado | moderado | reading.context muestra «図書館で町の歴史を調べます。», pide lectura sin decir diccionario y solo acepta しらべる; excluye しらべます. form.context sí pide diccionario. | En el proyector compartido, identificar el lema y pedir expresamente su lectura de diccionario, o evaluar explícitamente la flexión que muestra. |
| L12 | `src/content/lexicon/n4-d04-conexion-relato-comparacion.json#61`<br>`word.n4.d04.kotori` | 小鳥／ことり<br>JMdict 1348530 | grave | grave | Cloze «公園で＿＿を見ました。»; revisión 2 preservada, pero R7-H4/H5 admiten el historial 1. Moderado secundario: «花» también encaja sin ser una respuesta aceptada; falta una clave del concepto. | R7-H4/H5; añadir glosa o clave semántica desde el dato dueño, sin mostrar el lema japonés. |
| L13 | `src/content/lexicon/n4-d05-condicion-consejo.json#7`<br>`word.n4.d05.kaiin` | 会員／かいいん<br>JMdict 1198230 | grave | grave | Cloze «＿＿は、明日集まるそうです。»; revisión 2 preservada, pero R7-H4/H5 admiten el historial 1. Moderado secundario: «学生» también encaja sin ser una respuesta aceptada; falta una clave del concepto. | R7-H4/H5; añadir glosa o clave semántica desde el dato dueño, sin mostrar el lema japonés. |
| L14 | `src/content/lexicon/n4-d05-condicion-consejo.json#9`<br>`word.n4.d05.kaichou` | 会長／かいちょう<br>JMdict 1198770 | grave | grave | Cloze «＿＿は、予定を説明しました。»; revisión 2 preservada, pero R7-H4/H5 admiten el historial 1. Moderado secundario: «先生» también encaja sin ser una respuesta aceptada; falta una clave del concepto. | R7-H4/H5; añadir glosa o clave semántica desde el dato dueño, sin mostrar el lema japonés. |
| L15 | `src/content/lexicon/n4-d05-condicion-consejo.json#38`<br>`word.n4.d05.tachiba` | 立場／たちば<br>JMdict 1551710 | grave | grave | Cloze «相手の＿＿で考えることも大切です。»; revisión 2 preservada, pero R7-H4/H5 admiten el historial 1. Moderado secundario: «視点» también encaja sin ser una respuesta aceptada; falta una clave del concepto. | R7-H4/H5; añadir glosa o clave semántica desde el dato dueño, sin mostrar el lema japonés. |
| L16 | `src/content/lexicon/n4-d06-voces-instrucciones.json#1`<br>`word.n4.d06.chuushi` | 中止／ちゅうし<br>JMdict 1424410 | grave | grave | Cloze «強い雨のため、今日の試合は＿＿になりました。»; revisión 2 preservada, pero R7-H4/H5 admiten el historial 1. Moderado secundario: «延期» también encaja sin ser una respuesta aceptada; falta una clave del concepto. | R7-H4/H5; añadir glosa o clave semántica desde el dato dueño, sin mostrar el lema japonés. |
| L17 | `src/content/lexicon/n4-d06-voces-instrucciones.json#48`<br>`word.n4.d06.shiyousha` | 使用者／しようしゃ<br>JMdict 1306270 | grave | grave | Cloze «＿＿は、番号を入力してください。»; revisión 2 preservada, pero R7-H4/H5 admiten el historial 1. Moderado secundario: «利用者» también encaja sin ser una respuesta aceptada; falta una clave del concepto. | R7-H4/H5; añadir glosa o clave semántica desde el dato dueño, sin mostrar el lema japonés. |
| L18 | `src/content/lexicon/n4-d06-voces-instrucciones.json#54`<br>`word.n4.d06.kogaisha` | 子会社／こがいしゃ<br>JMdict 1307820 | grave | grave | Cloze «会社には、海外に＿＿があります。»; revisión 2 preservada, pero R7-H4/H5 admiten el historial 1. Moderado secundario: «工場» también encaja sin ser una respuesta aceptada; falta una clave del concepto. | R7-H4/H5; añadir glosa o clave semántica desde el dato dueño, sin mostrar el lema japonés. |
| L19 | `src/content/lexicon/n4-d07-servicios-trato.json#0`<br>`word.n4.d07.01` | 申す／もうす<br>JMdict 1363090 | moderado | moderado | reading.context muestra «受付で「山田」と申します。», pide lectura sin decir diccionario y solo acepta もうす; excluye もうします. form.context sí pide diccionario. «Decir/llamarse» ya están aceptados; registro humilde pendiente de docente. | En el proyector compartido, identificar el lema y pedir expresamente su lectura de diccionario, o evaluar explícitamente la flexión que muestra. |
| L20 | `src/content/lexicon/n4-d07-servicios-trato.json#13`<br>`word.n4.d07.14` | 住む／すむ<br>JMdict 1334040 | moderado | moderado | reading.context muestra «駅の近くに住んでいます。», pide lectura sin decir diccionario y solo acepta すむ; excluye すんでいます. form.context sí pide diccionario. | En el proyector compartido, identificar el lema y pedir expresamente su lectura de diccionario, o evaluar explícitamente la flexión que muestra. |
| L21 | `src/content/lexicon/n4-d07-servicios-trato.json#56`<br>`word.n4.d07.57` | 用事／ようじ<br>JMdict 1546300 | grave | grave | Cloze «＿＿が終わったら、駅で友達に会います。»; revisión 2 preservada, pero R7-H4/H5 admiten el historial 1. Moderado secundario: «仕事» también encaja sin ser una respuesta aceptada; falta una clave del concepto. | R7-H4/H5; añadir glosa o clave semántica desde el dato dueño, sin mostrar el lema japonés. |
| L22 | `src/content/lexicon/n4-d08-integracion-entorno.json#37`<br>`word.n4.d08.38` | 一週間／いっしゅうかん<br>JMdict 1163270 | grave | grave | Cloze «＿＿、田舎にいました。»; revisión 2 preservada, pero R7-H4/H5 admiten el historial 1. Moderado secundario: «三日間» también encaja sin ser una respuesta aceptada; falta una clave del concepto. Ítem propio/objetivo de lectura restaurado y requisito N5 presentes. | R7-H4/H5; añadir glosa o clave semántica desde el dato dueño, sin mostrar el lema japonés. |
| L23 | `src/content/lexicon/n4-d08-integracion-entorno.json#38`<br>`word.n4.d08.39` | 近く／ちかく<br>JMdict 1242160 | grave | grave | Cloze «駅の＿＿に本屋があるので、帰りに寄ります。»; revisión 2 preservada, pero R7-H4/H5 admiten el historial 1. Moderado secundario: «前» también encaja sin ser una respuesta aceptada; falta una clave del concepto. | R7-H4/H5; añadir glosa o clave semántica desde el dato dueño, sin mostrar el lema japonés. |
| L24 | `src/content/lexicon/n4-d08-integracion-entorno.json#40`<br>`word.n4.d08.41` | 乗り物／のりもの<br>JMdict 1600530 | grave | grave | Cloze «この公園には、子どもが楽しめる＿＿があります。»; revisión 2 preservada, pero R7-H4/H5 admiten el historial 1. Moderado secundario: «遊具» también encaja sin ser una respuesta aceptada; falta una clave del concepto. meaning.context excluye «atracciones», sentido que sí usa ex.es y respalda JMdict. | R7-H4/H5; añadir glosa o clave semántica desde el dato dueño, sin mostrar el lema japonés. Admitir atracción/atracciones en el sentido contextual. |
| L25 | `src/content/lexicon/n4-d09-cambio-nominalizacion-preguntas.json#39`<br>`word.n4.d09.40` | 集まる／あつまる<br>JMdict 1333550 | moderado | moderado | reading.context muestra «友達は駅の前に集まりました。», pide lectura sin decir diccionario y solo acepta あつまる; excluye あつまりました. form.context sí pide diccionario. | En el proyector compartido, identificar el lema y pedir expresamente su lectura de diccionario, o evaluar explícitamente la flexión que muestra. |
| L26 | `src/content/lexicon/n4-d09-cambio-nominalizacion-preguntas.json#55`<br>`word.n4.d09.56` | 心強い／こころづよい<br>JMdict 1360640 | moderado | moderado | reading.context muestra «友達が一緒に来てくれて心強かったです。», pide lectura sin decir diccionario y solo acepta こころづよい; excluye こころづよかったです. form.context sí pide diccionario. Revisar también la glosa adjetival frente a «dar seguridad». | En el proyector compartido, identificar el lema y pedir expresamente su lectura de diccionario, o evaluar explícitamente la flexión que muestra. Precisar la glosa adjetival del sentido enseñado. |
| L27 | `src/content/lexicon/n4-d09-cambio-nominalizacion-preguntas.json#60`<br>`word.n4.d09.61` | 泣く／なく<br>JMdict 1229840 | moderado | moderado | reading.context muestra «映画を見て、妹が泣きました。», pide lectura sin decir diccionario y solo acepta なく; excluye なきました. form.context sí pide diccionario. | En el proyector compartido, identificar el lema y pedir expresamente su lectura de diccionario, o evaluar explícitamente la flexión que muestra. |
| L28 | `src/content/lexicon/n4-d10-proposito-evidencia-tiempo-conectores.json#8`<br>`word.n4.d10.09` | 非常に／ひじょうに<br>JMdict 1484930 | grave | grave | Cloze «今日は＿＿寒いです。»; revisión 2 preservada, pero R7-H4/H5 admiten el historial 1. Moderado secundario: «とても» también encaja sin ser una respuesta aceptada; falta una clave del concepto. | R7-H4/H5; añadir glosa o clave semántica desde el dato dueño, sin mostrar el lema japonés. |
| L29 | `src/content/lexicon/n4-d10-proposito-evidencia-tiempo-conectores.json#32`<br>`word.n4.d10.33` | 地理／ちり<br>JMdict 1421540 | grave | grave | Cloze «＿＿の授業で、川の長さを調べました。»; revisión 2 preservada, pero R7-H4/H5 admiten el historial 1. Moderado secundario: «理科» también encaja sin ser una respuesta aceptada; falta una clave del concepto. | R7-H4/H5; añadir glosa o clave semántica desde el dato dueño, sin mostrar el lema japonés. |
| L30 | `src/content/lexicon/n4-d10-proposito-evidencia-tiempo-conectores.json#40`<br>`word.n4.d10.41` | 消しゴム／けしごむ<br>JMdict 1350080 | grave | grave | Cloze «＿＿を使って、間違いを消しました。»; revisión 2 preservada, pero R7-H4/H5 admiten el historial 1. Moderado secundario: «修正液» también encaja sin ser una respuesta aceptada; falta una clave del concepto. La alternativa けしごむ y el contrato hiragana están conservados; no persiste el bloqueo de grafía mixta. | R7-H4/H5; añadir glosa o clave semántica desde el dato dueño, sin mostrar el lema japonés. |
| L31 | `src/content/lexicon/n4-d11-habito-deseo-continuidad.json#26`<br>`word.n4.d11.27` | 見える／みえる<br>JMdict 1259140 | moderado | moderado | reading.context muestra «窓から、海が見えます。», pide lectura sin decir diccionario y solo acepta みえる; excluye みえます. form.context sí pide diccionario. | En el proyector compartido, identificar el lema y pedir expresamente su lectura de diccionario, o evaluar explícitamente la flexión que muestra. |
| L32 | `src/content/lexicon/n4-d11-habito-deseo-continuidad.json#29`<br>`word.n4.d11.30` | 郊外／こうがい<br>JMdict 1282490 | grave | grave | Cloze «＿＿の公園で、自転車に乗りました。»; revisión 2 preservada, pero R7-H4/H5 admiten el historial 1. Moderado secundario: «近所» también encaja sin ser una respuesta aceptada; falta una clave del concepto. | R7-H4/H5; añadir glosa o clave semántica desde el dato dueño, sin mostrar el lema japonés. |
| L33 | `src/content/lexicon/n4-d11-habito-deseo-continuidad.json#42`<br>`word.n4.d11.43` | 人形／にんぎょう<br>JMdict 1367120 | grave | grave | Cloze «妹に、＿＿をあげました。»; revisión 2 preservada, pero R7-H4/H5 admiten el historial 1. Moderado secundario: «本» también encaja sin ser una respuesta aceptada; falta una clave del concepto. | R7-H4/H5; añadir glosa o clave semántica desde el dato dueño, sin mostrar el lema japonés. |
| L34 | `src/content/lexicon/n4-d12-deferencia-integracion.json#20`<br>`word.n4.d12.21` | 講義／こうぎ<br>JMdict 1282260 | grave | grave | Cloze «大学で、先生の＿＿を聞きました。»; revisión 2 preservada, pero R7-H4/H5 admiten el historial 1. Moderado secundario: «話» también encaja sin ser una respuesta aceptada; falta una clave del concepto. | R7-H4/H5; añadir glosa o clave semántica desde el dato dueño, sin mostrar el lema japonés. |
| L35 | `src/content/lexicon/n4-d12-deferencia-integracion.json#24`<br>`word.n4.d12.25` | 高等学校／こうとうがっこう<br>JMdict 1283860 | grave | grave | Cloze «この＿＿には、講堂があります。»; revisión 2 preservada, pero R7-H4/H5 admiten el historial 1. Moderado secundario: «大学» también encaja sin ser una respuesta aceptada; falta una clave del concepto. | R7-H4/H5; añadir glosa o clave semántica desde el dato dueño, sin mostrar el lema japonés. |
| L36 | `src/content/lexicon/n4-d12-deferencia-integracion.json#40`<br>`word.n4.d12.41` | 売り場／うりば<br>JMdict 1588550 | grave | grave | Cloze «＿＿で、新しいかばんを見ました。»; revisión 2 preservada, pero R7-H4/H5 admiten el historial 1. Moderado secundario: «店» también encaja sin ser una respuesta aceptada; falta una clave del concepto. | R7-H4/H5; añadir glosa o clave semántica desde el dato dueño, sin mostrar el lema japonés. |

## 6. Los 24 patrones y los 10 pasajes

### 6.1. Gramática

La comparación r6→r7 no hereda automáticamente la gravedad: las ocho filas con tareas revisión 2 vuelven a grave por la demostración R7-H4/H5 y sus identidades actuales. Las demás se juzgan sobre reglas, ejemplos y tareas del corte. Los drills escritos y las escuchas de G06/G24 tienen objetivos/modalidades distintos.

| Fila | Archivo#índice · ID | Patrón | r6 | Máxima r7 | Hallazgo actual | Corrección propuesta, no implementada |
|---|---|---|---|---|---|---|
| G01 | `src/content/grammar/n4-d01-normas-peticiones.json#1`<br>`pat.n4.d01.plain-verb-forms` | V diccionario／Vない | grave | grave | El estímulo de independent.2 es «Como carne.» y exige diccionario; にくをたべる se recupera. Su revisión 2 llega correctamente. R7-H4/H5 aún reclasifican el historial 1 como independiente. | Aplicar la corrección de consumidores R7-H4/H5; conservar el estímulo actual. |
| G02 | `src/content/grammar/n4-d01-normas-peticiones.json#7`<br>`pat.n4.d01.teiru-state` | Vている | ninguno | ninguno | 直る→直っています y 乾く→乾いています exigen flexión real. Ejemplos, lecturas y contraste acción/estado concuerdan; no se demuestra copia del resultado. | Sin corrección obligatoria en el alcance leído. |
| G03 | `src/content/grammar/n4-d02-experiencia-planes.json#3`<br>`pat.n4.d02.want-to` | Vたい／Vたがる | ninguno | ninguno | 出る→出たい y 見る→見たがっています requieren formación del deseo propio/observado. La regla distingue las perspectivas; no se observa error sustancial. | Sin corrección obligatoria; confirmar matices pragmáticos con docente. |
| G04 | `src/content/grammar/n4-d02-experiencia-planes.json#6`<br>`pat.n4.d02.decide-yourself` | Vことにする | grave | grave | Las dos traducciones españolas piden pasado cortés y ambas revisiones 2 se conservan. R7-H4/H5 siguen afectando los dos IDs. Residuo moderado: «continuar estudiando» excluye べんきょうをつづけることにしました. | R7-H4/H5; añadir la variante べんきょう… o delimitar el léxico requerido. |
| G05 | `src/content/grammar/n4-d03-capacidad-favores-razones.json#2`<br>`pat.n4.d03.giving-receiving` | あげる／くれる | leve | leve | Los benefactivos actuales son gramaticales y los independientes exigen pasado, sin mostrarlo resuelto. Leve: ともだちがわたしにほんをくれました dificulta separar 私に／本 por escritura continua. | Escribir 友だちが私に本をくれました y el segundo ejemplo con kanji disponibles; conservar reading. |
| G06 | `src/content/grammar/n4-d03-capacidad-favores-razones.json#8`<br>`pat.n4.d03.node-reason` | ～ので | grave | grave | Los independientes españoles con ので／なので y sus revisiones 2 están correctos; persiste R7-H4/H5. Moderado adicional: guided impone きょういんに sin indicar destinatario; las dos escuchas aceptan solo la traducción literal de examples[].es. | R7-H4/H5; indicar «al docente» y declarar variantes de traducción en la fuente dueña. |
| G07 | `src/content/grammar/n4-d04-conexion-relato-comparacion.json#0`<br>`pat.n4.d04.adjective-link` | い-adj-くて／な-adj・N-で | ninguno | ninguno | 広い→広くて y 静か→静かで ejercitan el enlace apropiado. Las respuestas y los ejemplos no contradicen la regla. | Sin corrección obligatoria. |
| G08 | `src/content/grammar/n4-d04-conexion-relato-comparacion.json#1`<br>`pat.n4.d04.kedo-contrast` | ～けれど／～けど／～が | grave | grave | independent.1 pide disculpa/consulta con が desde español, sin respuesta japonesa visible; revisión 2 preservada. Persiste R7-H4/H5. Moderado: independent.2 no elige entre けれど／けど／が, pero solo admite けれど. | R7-H4/H5; pedir expresamente けれど o enumerar variantes equivalentes con su registro. |
| G09 | `src/content/grammar/n4-d05-condicion-consejo.json#4`<br>`pat.n4.d05.opinion` | forma llana + と思います／と思っています | ninguno | ninguno | La consigna ya exige razón y recomendación con ほうがいいと思います. 相談する→相談したほうがいい requiere transformación. No se demuestra el moderado anterior. | Sin corrección obligatoria del caso de r5/r6. |
| G10 | `src/content/grammar/n4-d05-condicion-consejo.json#5`<br>`pat.n4.d05.reported-speech` | cláusula citada + と言う／と言っていました | grave | grave | independent.2 muestra «No salgas de casa.» y pide cita cortés/reporte; revisión 2 preservada, con R7-H4/H5 residual. Moderado: independent.1 solo admite doble は y excluye かいちょうはあつまるじかんがはちじだといいました. | R7-H4/H5; admitir la variante con が o delimitar el foco de la oración. |
| G11 | `src/content/grammar/n4-d06-voces-instrucciones.json#2`<br>`pat.n4.d06.causative` | Vさせる／Vせる (causativa) | leve | leve | Causativas 読ませた／書かせた／走らせた válidas y modelos coherentes. Leve: segments de ambos ejemplos no reconstruye ja y sustituye partes en kanji por hiragana; no invalida la causativa. | Alinear segments con ja y conservar reading aparte. No se certifica entrada física de れぽーと. |
| G12 | `src/content/grammar/n4-d06-voces-instrucciones.json#5`<br>`pat.n4.d06.imperative-prohibition` | imperativo／～な／～なさい | ninguno | ninguno | structure ya explica godan u→e, ichidan e irregulares y なさい. みぎへ／にまがれ y しずかにしなさい concuerdan con las consignas y el registro explicado. | Sin corrección obligatoria. |
| G13 | `src/content/grammar/n4-d07-servicios-trato.json#3`<br>`pat.n4.d07.honorific-benefactive` | Vてくださる／Vていただく: favor en una relación de trato | moderado | moderado | La petición con ていただく solo admite よやくのじかんをかくにんしていただけませんか. La variante よやくのじかんをかくにんしていただけますか satisface «Pide cortésmente» y se rechaza. | Aceptar la variante afirmativa cortés o exigir explícitamente pregunta negativa; revisar relación social con docente. |
| G14 | `src/content/grammar/n4-d07-servicios-trato.json#4`<br>`pat.n4.d07.honorific-constructions` | お／ご～になる・する: reconocimiento de construcciones frecuentes | grave | grave | independent.2 ya muestra solo español y conserva revisión 2; persiste R7-H4/H5. Moderado: exige «más tarde» pero acepta únicamente ごれんらくします, rechazando のちほどこちらからごれんらくします, admitida en independent.1. | R7-H4/H5; aceptar también la oración completa o pedir solo la expresión humilde. |
| G15 | `src/content/grammar/n4-d08-integracion-entorno.json#0`<br>`pat.n4.d08.te-kara-route` | Vてから: acciones antes de seguir una ruta | ninguno | ninguno | 見る→見てから y 買う→買ってから recuperan la forma て y la secuencia. Reutilización N5/D04 declarada y aplicación a rutas distinta; no se demuestra duplicación ciega de una unidad. | Sin corrección obligatoria. |
| G16 | `src/content/grammar/n4-d08-integracion-entorno.json#3`<br>`pat.n4.d08.te-shimau` | Vてしまう: resultado inesperado o acción completada | ninguno | ninguno | 急行で、降りる駅を乗り過ごしてしまいました y su guided expresan correctamente pasarse de la estación; ya no confunden el medio con に乗る. Los independientes exigen ～てしまう. JMdict 1354800 respalda el sentido. | Sin corrección obligatoria de r5; naturalidad final pendiente de revisión humana. |
| G17 | `src/content/grammar/n4-d09-cambio-nominalizacion-preguntas.json#0`<br>`pat.n4.d09.state-change` | ～くなる／～になる | ninguno | ninguno | 春になって、暖かくなりました corresponde a la traducción. 多くなりました／暖かくなりました son respuestas válidas y exigen cambio de forma. | Sin corrección obligatoria. |
| G18 | `src/content/grammar/n4-d09-cambio-nominalizacion-preguntas.json#4`<br>`pat.n4.d09.nominalization` | Nominalización con の／こと; ～のは／～のが | moderado | moderado | Los independientes ya proporcionan のが好きだ／のは大事だ. Queda convertir だ→です sin que se pida registro cortés; esto limita el alcance de recuperación del nominalizador, sin ser copia literal completa. | Dar el sentido en español, pedir のが／のは y especificar forma cortés. |
| G19 | `src/content/grammar/n4-d10-proposito-evidencia-tiempo-conectores.json#2`<br>`pat.n4.d10.probability-expectation` | ～かもしれない／～はずだ: posibilidad y expectativa | grave | grave | La regla distingue Nのはず／な-adjなはず y elimina だ／な antes de かもしれない; ambos independientes ofrecen solo español y conservan revisión 2. Los fallos lingüísticos r5 siguen corregidos; el grave actual es R7-H4/H5. | Corregir los consumidores de historial R7-H4/H5; conservar la regla y los estímulos actuales. |
| G20 | `src/content/grammar/n4-d10-proposito-evidencia-tiempo-conectores.json#3`<br>`pat.n4.d10.relative-time` | ～とき／～間・～間に／～うちに | moderado | moderado | structure generaliza «forma llana + とき» sin Nのとき／な-adjなとき, pese a enseñar 子どものとき; también resume demasiado los enlaces de 間／うちに. Los cuatro ejemplos y respuestas son coherentes. | Explicitar los enlaces de nombres y adjetivos y las formas verbales apropiadas sin cambiar los modelos correctos. |
| G21 | `src/content/grammar/n4-d11-habito-deseo-continuidad.json#1`<br>`pat.n4.d11.desire-action` | ～たい／～たがる／～てほしい: deseo de actuar y petición | ninguno | ninguno | 習いたい／行きたがっています／見てほしい distinguen sujeto del deseo y de la acción. Los independientes requieren construir base o forma て; no se muestra el resultado completo. | Sin corrección obligatoria. |
| G22 | `src/content/grammar/n4-d11-habito-deseo-continuidad.json#3`<br>`pat.n4.d11.continuity` | ～続ける／～続く frente a ～ている | moderado | moderado | La respuesta 増え続けました es correcta. explanationEs[0] limita 続ける a que «un agente conserva una acción», pero independent.2 describe el aumento continuado de población, sin agente necesario. | Explicar Vます sin ます + 続ける como continuidad de acción o proceso, no solo mantenimiento voluntario; conservar la respuesta. |
| G23 | `src/content/grammar/n4-d12-deferencia-integracion.json#2`<br>`pat.n4.d12.permission-received` | ～させてくれる／～させてもらう: permiso recibido como favor | ninguno | ninguno | 調べさせてくださいました eleva al profesor y 見学させてもらいました／撮らせてくれました distinguen perspectivas del permiso. Los independientes aún requieren causativa y flexión. | Sin corrección obligatoria; validar cortesía y sujetos con docente. |
| G24 | `src/content/grammar/n4-d12-deferencia-integracion.json#6`<br>`pat.n4.d12.polite-listening` | Escucha integrada: peticiones, permiso y atención | grave | grave | independent.2 ya da solo español y conserva revisión 2; R7-H4/H5 persisten. Sus cuatro escuchas son otras tareas de listening-comprehension, con audio planned y única traducción literal examples[].es, puntuación incluida. | R7-H4/H5; declarar variantes semánticas de traducción en la tabla/contrato dueño. No equiparar drills escritos con escucha. |

### 6.2. Pasajes

Se cotejaron cuerpo/turnos, preguntas, respuestas o modelos, criterios, medios declarados y payloads. Los ocho pasajes de lectura permiten consultar el texto y mantienen respuesta abierta sin calificación automática. Los dos diálogos tienen ocho turnos con audio pendiente.

| Fila | Archivo#índice · ID | Tipo | r6 | Máxima r7 | Hallazgo actual | Corrección propuesta, no implementada |
|---|---|---|---|---|---|---|
| T01 | `src/content/texts/n4-d01-normas-peticiones.json#0`<br>`text.n4.d01.house-notice` | reading | leve | leve | El aviso pide silencio nocturno, pero task.1 pregunta «cómo debe ser el horario nocturno». Los modelos y criterios sí corresponden a la conducta; imprecisión leve de consigna. | Preguntar «¿qué se debe hacer por la noche?». |
| T02 | `src/content/texts/n4-d01-normas-peticiones.json#1`<br>`text.n4.d01.appliance-repair` | reading | ninguno | ninguno | El cuerpo revisa 家電の故障 y el agua; prohíbe usar スイッチ hasta la reparación. Las dos preguntas, modelos y criterios abiertos están respaldados. | Sin corrección obligatoria. |
| T03 | `src/content/texts/n4-d01-normas-peticiones.json#4`<br>`text.n4.d01.emergency-dialogue` | listening | moderado | moderado | El guion sí apoya salir al exterior y revisar 火元 después del temblor; se acepta «el fuego». turns[2/3].audioText y la declaración de medios dicen かくにん, mientras transcript usa 確かめ. Son paráfrasis, no transcripción literal. Cuatro clips planned; no se escucharon. | Alinear audioText/transcript/medio en sus fuentes responsables; verificar después el audio real y su pronunciación. |
| T04 | `src/content/texts/n4-d02-experiencia-planes.json#4`<br>`text.n4.d02.plan-change` | listening | ninguno | ninguno | 上映は来週になりました respalda el cambio de actividad y fecha; acepta «próxima semana» y «semana que viene». Cuatro referencias planned. No se demuestra contradicción textual. | Sin corrección lingüística obligatoria; audio efectivo fuera del alcance verificable. |
| T05 | `src/content/texts/n4-d03-capacidad-favores-razones.json#0`<br>`text.n4.d03.skill-consultation` | reading | ninguno | ninguno | 研究室 y 一人でできない作業 respaldan lugar, necesidad de explicación y causa. Modelos y criterios respetan esos datos; からです mantiene el motivo del cuerpo con ので. | Sin corrección obligatoria. |
| T06 | `src/content/texts/n4-d04-conexion-relato-comparacion.json#1`<br>`text.n4.d04.program-opinion` | reading | ninguno | ninguno | 町の文化／作者が話した習慣 y 例があるので respaldan temas y razón de comprensión. No se exige inferencia contradictoria. 作者／番組 requiere naturalidad editorial fina. | Sin corrección obligatoria demostrada; revisión humana de cohesión/naturalidad. |
| T07 | `src/content/texts/n4-d05-condicion-consejo.json#1`<br>`text.n4.d05.health-advice` | reading | ninguno | ninguno | La condición 熱が下がらなかったら y el consejo 医者に相談したほうがいい concuerdan con las preguntas y modelos. La respuesta permanece abierta y sin acierto automático. | Sin corrección lingüística obligatoria; no se evalúa aquí idoneidad sanitaria. |
| T08 | `src/content/texts/n4-d05-condicion-consejo.json#2`<br>`text.n4.d05.press-report` | reading | ninguno | ninguno | Las preguntas distinguen declaración del gobernador, opinión ciudadana y pronóstico. Los modelos no presentan obras futuras como terminadas. | Sin corrección obligatoria. |
| T09 | `src/content/texts/n4-d06-voces-instrucciones.json#1`<br>`text.n4.d06.work-assignment` | reading | leve | leve | task.1 pide identificar al jefe como quien envió al empleado, pero modelAnswer omite 部長に. El jefe figura en cuerpo/pregunta; el núcleo se entiende, aunque el modelo no demuestra el criterio. 出張へ行かされました se remite a revisión de colocación. | Incluir 部長に en el modelo o admitir explícitamente atribución implícita; revisar 出張に行かされました／出張させられました con docente. |
| T10 | `src/content/texts/n4-d07-servicios-trato.json#0`<br>`text.n4.d07.service-registration` | reading | ninguno | ninguno | Primera persona, dirección y documentos coherentes; ご説明くださいました respalda el criterio respetuoso. No persiste el referente huérfano Kimura; modelo y criterios aparecen tras enviar. | Sin corrección obligatoria en el alcance leído. |

## 7. Referencias primarias y revisión humana pendiente

**Fuente primaria efectivamente consultada sin acceso externo:** [EDRDG, JMdict NG](https://www.edrdg.org/jmdict/j_jmdict.html), snapshot versionado `docs/material/kanji/upstream/jmdict-ng/JMdict_e_NG.gz`, metadatos en `manifest.json`; creación 2026-10-11, versión 1.10, CC BY-SA 4.0. Los 11.021.144 bytes comprimidos tienen SHA-256 **`52dc0f9bbac4d55dd2b06cb4d4479d453e265e1cd22becd5231079381cbf2b94`**, coincidente con su manifiesto. Se descomprimió en memoria y se comprobaron grafías/lecturas y restricciones de lectura de **36/36 entradas**, cuyos números de entrada se registran en la tabla. No se utilizó el pool derivado como sustituto del diccionario primario.

El snapshot respalda, entre otros, el sentido figurado de 物語る (1502490), el registro de 申す (1363090), el sentido contextual de atracción en 乗り物 (1600530) y el matiz de seguridad de 心強い (1360640). Para G16 se consultó 乗り過ごす (1354800); para posibilidad/expectativa, かも知れない (1002970) y 筈 (1476430); para continuidad, 続ける (1405800). Se distinguen lecturas de palabras de segmentación por carácter y de naturalidad de una oración: el diccionario no certifica automáticamente esas dos últimas propiedades, los enlaces sintácticos completos ni la revisión docente. No se presentan sus etiquetas como requisitos oficiales JLPT.

**Bibliografía primaria pertinente conservada desde r6, sin nueva consulta externa en r7:** [Japan Foundation, BMA00042: はずです／はずがありません](https://www.kyozai.jpf.go.jp/kyozai/material/BMA00042/ja/render.do) y [BTS00097: かもしれません](https://www.kyozai.jpf.go.jp/kyozai/material/BTS00097/ja/render.do), para contrastar los enlaces nominales/adjetivales de G19; [小学館, デジタル大辞泉: 乗過ごす, alojado en Kotobank](https://kotobank.jp/word/乗過ごす-597564), para el sentido de G16. Se registran como referencias del antecedente, no como páginas abiertas ni evidencia nueva de esta ronda. Los juicios sobre el corte proceden de sus archivos y del análisis lingüístico explícito; no se hereda una aprobación de esos enlaces.

**Las 70 filas siguen `status: validado`, `review.status: draft`.** Para pasar a `revisado` se necesita revisión humana identificada conforme a D6. Prioridad dentro de la muestra:

1. Trato, perspectiva y keigo: L19; G05/G13/G14/G23/G24; T10.
2. Matices y colocaciones: L17/L24/L26; G11/G16; T03/T06/T09, incluyendo guion real y pronunciación cuando haya audio.
3. Enlaces y alcance didáctico: G18/G19/G20/G22; delimitación de lema/lectura de las nueve R6-H3; claves semánticas de los clozes, especialmente L10/L33.

No basta una revisión nativa del japonés para resolver R7-H4/H5, que son defectos del tratamiento de evidencia. Tampoco esta inspección acredita aprendizaje, dominio, uso real, originalidad de todos los ejemplos, licencias externas verificadas de nuevo, IME físico, pronunciación o publicación. La revisión del orden pedagógico se limita a las aristas/proyecciones de la selección y restituciones señaladas; no sustituye recorrer todo el grafo ni una auditoría completa de repasos.

## 8. Manifiestos completos de entradas y evidencia

### 8.1. Las 36 tablas fuente

```text
0468f0f548f272d4dedaa7d9e12ba0adb4701352e45c6585898b98ba20f703bf  src/content/grammar/n4-d01-normas-peticiones.json
6d85fbdacac374688b00ff85895955f31ca2e0faf311727041c61ec378bed2e1  src/content/grammar/n4-d02-experiencia-planes.json
b1f77bb3a0ef4936b9ece57355dd7be2d1803b7fe4412ce0519adba60adaf29b  src/content/grammar/n4-d03-capacidad-favores-razones.json
f256c3517959f78f93fefc72f54af3d071d00a7bde7e24729335df06a8bb464f  src/content/grammar/n4-d04-conexion-relato-comparacion.json
89050432e5e5f0b271de25b3baef6480c398f4a7404b999a6cfba03081ada9d9  src/content/grammar/n4-d05-condicion-consejo.json
2ae38805bc793ca9edf0004e44953028834d3a73d9155e510d8bc81ed57d06f9  src/content/grammar/n4-d06-voces-instrucciones.json
1ef96c5608cbcbecd5c8bc06a5ffd7a3a08cda7985fee458018e720f271706d4  src/content/grammar/n4-d07-servicios-trato.json
d2b19995f7b36a1d97b22bbfb1f019d03a880794b1016deea6783570f2084b20  src/content/grammar/n4-d08-integracion-entorno.json
b0c3790de9dbd2ad9844664bd7fd58ad485c7ffb72f7fa5a6e51908b5620ffe6  src/content/grammar/n4-d09-cambio-nominalizacion-preguntas.json
f60149adbe3f211c76bc276c0e92c889eb9e351d76b14f9f13d4568f815d63d0  src/content/grammar/n4-d10-proposito-evidencia-tiempo-conectores.json
6326d4b6b2d43f91a3e0d97e26a74edfa123786cac28d49aff913bef24247964  src/content/grammar/n4-d11-habito-deseo-continuidad.json
a89609223b07195a3dab91c76fd20cf9f72d2d994de59020f3199c44b1979502  src/content/grammar/n4-d12-deferencia-integracion.json
ee0d2f51d6dcd77767cfc356a0168bf8c752edeade8a0e5d68cbb90439c5fb50  src/content/lexicon/n4-d01-normas-peticiones.json
e305fd6310681cda9f0b1a69af59b3177a2af3d5dcb3b9c59988c875eb64c4f3  src/content/lexicon/n4-d02-experiencia-planes.json
aced852b24383e8c5f66a882028e748844aec691b68f632d13d92060ff47951f  src/content/lexicon/n4-d03-capacidad-favores-razones.json
fd41c3dd2c8f0a0221c3a4b9d41009e59027ffca9dbb12a67f0f149a7db043af  src/content/lexicon/n4-d04-conexion-relato-comparacion.json
1a2dcdb3e97df4dbfe4503b07bc49d26a404768be596fc597460d3dd5235b4c1  src/content/lexicon/n4-d05-condicion-consejo.json
753561ff927995e682e231dcd0ac7596e4fc43f0887fcfe6c1da505cedbe08d4  src/content/lexicon/n4-d06-voces-instrucciones.json
296a4b5c486561f7ab968c4f762b47765efdf55e14cdbbfaecabef1d467fbbc6  src/content/lexicon/n4-d07-servicios-trato.json
29e4a43430cdfb24025211ed309a074c3ec317849130aaf1ae38f7ee172a7579  src/content/lexicon/n4-d08-integracion-entorno.json
868af068e1c2bc6b502677846cf146b70ea6be40b94c123a58fbc924f866a854  src/content/lexicon/n4-d09-cambio-nominalizacion-preguntas.json
505557cec8f391a52c048d8af0b0b9087d41b2c1e84d048235815d594fcd129f  src/content/lexicon/n4-d10-proposito-evidencia-tiempo-conectores.json
08a39e35e6bfe4d0d55578fd0b3d8c6241643afdda978a25d2da9826c6e79df1  src/content/lexicon/n4-d11-habito-deseo-continuidad.json
f8ae778677cdc877e709ef16573f30e4828acea3195c253d67fc4acf26d17edf  src/content/lexicon/n4-d12-deferencia-integracion.json
1fdbe898f3acd64e1ed7777544c48dba4e06db1a56967ba2d757d4bff4883d9c  src/content/texts/n4-d01-normas-peticiones.json
5fa849aed2d8189a48de740dadac2bc196a5d54dfdebda7c0fd76df800cb6a5a  src/content/texts/n4-d02-experiencia-planes.json
a28186716da17c34674c3d8b96af565a92079cb64f78b171c2de384727f560ce  src/content/texts/n4-d03-capacidad-favores-razones.json
59af6d6e8f837642c78e6c3fae0275693482218b2a2f690df1b67cd588a951c1  src/content/texts/n4-d04-conexion-relato-comparacion.json
da51cf509d87a01c5b1a09fe8c84fd94d1cba61d921f35002616368c9f51f1a7  src/content/texts/n4-d05-condicion-consejo.json
80606d124eeb9154baef61d387f9f2b80bb74aac36f2a23ca6c4d1cad41f840b  src/content/texts/n4-d06-voces-instrucciones.json
3104fab57d81d20cd6f8d66d0fd0669d7bdbcdd91a0860edce1970830ed5ef26  src/content/texts/n4-d07-servicios-trato.json
3fada617f37ac8ffc07eed8ae7065d605f6cbe6cd70570940060b7626a6fb5bd  src/content/texts/n4-d08-integracion-entorno.json
49a5332abcd5ea617b19b5f9ece6384ff8bc15cc69bb5cc93600fd410244fca2  src/content/texts/n4-d09-cambio-nominalizacion-preguntas.json
14d9ce36e246c270861262a889f6f052bed00362c2b8596c47d7fd0ea5685202  src/content/texts/n4-d10-proposito-evidencia-tiempo-conectores.json
d78b977e5929cb93d7a2974f82c5840bcacb6ddd215d25207c66aedee4fabe8a  src/content/texts/n4-d11-habito-deseo-continuidad.json
52500ab3b475ba5eabb7fca0ffd966234931737b63e66bca0e7b26b9aee605dc  src/content/texts/n4-d12-deferencia-integracion.json
```

### 8.2. Las 38 tareas versionadas y sus 35 filas/objetivos

Formato: `fila<TAB>lessonId<TAB>taskId<TAB>objectiveId<TAB>revisión<LF>`. Todas las revisiones coinciden en fuente/artefacto/payload/compacto. La lista identifica el alcance exacto de R7-H4/H5; **tener revisión 2 no es por sí solo un error**.

```text
L01	batch.n4.d01.l01	content.word.n4.d01.kisoku.form.context	obj.word.n4.d01.kisoku.written-form-production	2
L02	batch.n4.d01.l02	content.word.n4.d01.kaji.form.context	obj.word.n4.d01.kaji.written-form-production	2
L04	batch.n4.d02.l04	content.word.n4.d02.daigakuin.form.context	obj.word.n4.d02.daigakuin.written-form-production	2
L05	batch.n4.d02.l05	content.word.n4.d02.jouei.form.context	obj.word.n4.d02.jouei.written-form-production	2
L06	batch.n4.d02.l06	content.word.n4.d02.kawaru.form.context	obj.word.n4.d02.kawaru.written-form-production	2
L07	batch.n4.d03.l02	content.word.n4.d03.mochimono.form.context	obj.word.n4.d03.mochimono.written-form-production	2
L08	batch.n4.d03.l02	content.word.n4.d03.setsumei.form.context	obj.word.n4.d03.setsumei.written-form-production	2
L10	batch.n4.d04.l05	content.word.n4.d04.shujinkou.form.context	obj.word.n4.d04.shujinkou.written-form-production	2
L12	batch.n4.d04.l09	content.word.n4.d04.kotori.form.context	obj.word.n4.d04.kotori.written-form-production	2
L13	batch.n4.d05.l02	content.word.n4.d05.kaiin.form.context	obj.word.n4.d05.kaiin.written-form-production	2
L14	batch.n4.d05.l02	content.word.n4.d05.kaichou.form.context	obj.word.n4.d05.kaichou.written-form-production	2
L15	batch.n4.d05.l06	content.word.n4.d05.tachiba.form.context	obj.word.n4.d05.tachiba.written-form-production	2
L16	batch.n4.d06.l02	content.word.n4.d06.chuushi.form.context	obj.word.n4.d06.chuushi.written-form-production	2
L17	batch.n4.d06.l08	content.word.n4.d06.shiyousha.form.context	obj.word.n4.d06.shiyousha.written-form-production	2
L18	batch.n4.d06.l04	content.word.n4.d06.kogaisha.form.context	obj.word.n4.d06.kogaisha.written-form-production	2
L21	batch.n4.d07.l09	content.word.n4.d07.57.form.context	obj.word.n4.d07.57.written-form-production	2
L22	batch.n4.d08.l06	content.word.n4.d08.38.form.context	obj.word.n4.d08.38.written-form-production	2
L23	batch.n4.d08.l06	content.word.n4.d08.39.form.context	obj.word.n4.d08.39.written-form-production	2
L24	batch.n4.d08.l06	content.word.n4.d08.41.form.context	obj.word.n4.d08.41.written-form-production	2
L28	batch.n4.d10.l02	content.word.n4.d10.09.form.context	obj.word.n4.d10.09.written-form-production	2
L29	batch.n4.d10.l05	content.word.n4.d10.33.form.context	obj.word.n4.d10.33.written-form-production	2
L30	batch.n4.d10.l06	content.word.n4.d10.41.form.context	obj.word.n4.d10.41.written-form-production	2
L32	batch.n4.d11.l05	content.word.n4.d11.30.form.context	obj.word.n4.d11.30.written-form-production	2
L33	batch.n4.d11.l07	content.word.n4.d11.43.form.context	obj.word.n4.d11.43.written-form-production	2
L34	batch.n4.d12.l03	content.word.n4.d12.21.form.context	obj.word.n4.d12.21.written-form-production	2
L35	batch.n4.d12.l04	content.word.n4.d12.25.form.context	obj.word.n4.d12.25.written-form-production	2
L36	batch.n4.d12.l06	content.word.n4.d12.41.form.context	obj.word.n4.d12.41.written-form-production	2
G01	batch.n4.d01.l02	drill.pat.n4.d01.plain-verb-forms.independent.2	obj.pat.n4.d01.plain-verb-forms.written-structure-retrieval	2
G04	batch.n4.d02.l07	drill.pat.n4.d02.decide-yourself.independent.1	obj.pat.n4.d02.decide-yourself.written-structure-retrieval	2
G04	batch.n4.d02.l07	drill.pat.n4.d02.decide-yourself.independent.2	obj.pat.n4.d02.decide-yourself.written-structure-retrieval	2
G06	batch.n4.d03.l10	drill.pat.n4.d03.node-reason.independent.1	obj.pat.n4.d03.node-reason.written-structure-retrieval	2
G06	batch.n4.d03.l10	drill.pat.n4.d03.node-reason.independent.2	obj.pat.n4.d03.node-reason.written-structure-retrieval	2
G08	batch.n4.d04.l02	drill.pat.n4.d04.kedo-contrast.independent.1	obj.pat.n4.d04.kedo-contrast.written-structure-retrieval	2
G10	batch.n4.d05.l08	drill.pat.n4.d05.reported-speech.independent.2	obj.pat.n4.d05.reported-speech.written-structure-retrieval	2
G14	batch.n4.d07.l07	drill.pat.n4.d07.honorific-constructions.independent.2	obj.pat.n4.d07.honorific-constructions.written-structure-retrieval	2
G19	batch.n4.d10.l02	drill.pat.n4.d10.probability-expectation.independent.1	obj.pat.n4.d10.probability-expectation.written-structure-retrieval	2
G19	batch.n4.d10.l02	drill.pat.n4.d10.probability-expectation.independent.2	obj.pat.n4.d10.probability-expectation.written-structure-retrieval	2
G24	batch.n4.d12.l11	drill.pat.n4.d12.polite-listening.independent.2	obj.pat.n4.d12.polite-listening.written-structure-retrieval	2
```

Para cada objetivo listado se cotejaron ambos IDs de repaso: `review.<objectiveId>` en `review.unit.<unitId>` y `review.all.<objectiveId>` en `review.all-introduced`. Los `unitId` proceden del objetivo actual; no se deducen de una cadena editorial. El script emite también las 38 correspondencias concretas a banco de unidad; la duplicidad de tres objetivos explica 70 proyecciones únicas y no 76.

### 8.3. Payloads curriculares: 58 hashes contrastados con el índice

```text
71b96842ecfea9ac3dbae95a15e89e68d9bc60e2acf81cf5d0b97929d056fe5f  src/course/lesson-payloads/batch.n4.d01.l01.json
07feec3f29c02a2a70fd99fd45215121f74c7264e724f36b90fc7778079500a8  src/course/lesson-payloads/batch.n4.d01.l02.json
eb213098db1822f5de53312fc99716c7c3564f28386bfeceeb3edf32b5a1913d  src/course/lesson-payloads/batch.n4.d01.l07.json
6560ddecfef46b986c9e8112334b4f3eb124ddaef9264881bc2499a770da5ce7  src/course/lesson-payloads/batch.n4.d01.l08.json
aeed214346e0c03ad36e7f376b3af9cdaab42d3021ae0de6c88c7a4b5b423392  src/course/lesson-payloads/batch.n4.d01.l10.json
1321f57f56716cd507ce0719080a719500d0a0a1d3472eefe7777c6eb73061b8  src/course/lesson-payloads/batch.n4.d01.l11.json
592ce9b658234019ced4013e2a66caafc45dfb972a7909871d72566240059cc5  src/course/lesson-payloads/batch.n4.d02.l04.json
af2aa2b22fc59efe593fa0331cef5cad127512c43e5c871e7c84b9c40deb916c  src/course/lesson-payloads/batch.n4.d02.l05.json
85008d035d29a936481a5accf43a16eeca352aa134f04e54a8693cccd94fd414  src/course/lesson-payloads/batch.n4.d02.l06.json
8824cfab5875ea76ae93c3c939bdcb2114db066267a550f78c8300ac1a793a14  src/course/lesson-payloads/batch.n4.d02.l07.json
18e8f0228e411da3f3050c4e81112be621162d25debe53e93fc9c7cb509bd57d  src/course/lesson-payloads/batch.n4.d02.l11.json
57f658554eb7815faae58a4eec286ad721636575cbf7ba690faef43ddc04079a  src/course/lesson-payloads/batch.n4.d03.l02.json
c8be64c7e9d6742d93253579ae6cec8243ecb54409be6a5f293d8b6f3c33c32e  src/course/lesson-payloads/batch.n4.d03.l03.json
597e7d59f05ec7216d4e5f27120a6782c450b7d2b455d9ff0cfa5b3f5beaa466  src/course/lesson-payloads/batch.n4.d03.l07.json
178960062e5e2e6b2fc8d281fc5516e87ae7cd334dd76e99e4a8b2bbc4483671  src/course/lesson-payloads/batch.n4.d03.l10.json
1598c209c6ca256222614b7aa279f9da5af24c9c548411816882c903d1fd85ff  src/course/lesson-payloads/batch.n4.d04.l01.json
a8419b9f878145f0e907a23a7408e0635aee5266b19233cadb45876d46727b72  src/course/lesson-payloads/batch.n4.d04.l02.json
bc55aef8e5568bfa8d87b6b4d332db4e141044bd4710379f5b0868b5e61efdb9  src/course/lesson-payloads/batch.n4.d04.l05.json
983823b77f3e6b6210acecdbd6e6130a2fa489f5183722176299450a77115c0b  src/course/lesson-payloads/batch.n4.d04.l06.json
6c38af8aa6e4018169ae7c71e6769a355ac0dfd2754a49bd8cb9d3f970bf0945  src/course/lesson-payloads/batch.n4.d04.l09.json
01664dffecacceeb6881939ae6535ba0d158539ac89d43f7b47178c0be24fdfd  src/course/lesson-payloads/batch.n4.d04.l10.json
523abbdfb18ed043f375e7d1f7aace4b862ae10dbc747e84afa880a06fc1f7ac  src/course/lesson-payloads/batch.n4.d05.l02.json
1d1c3b2f08818c347377b504f2152f00f47d4f3d152f029be85fa099faacfc0e  src/course/lesson-payloads/batch.n4.d05.l06.json
8ffd1647dcc2d4424c082de683a79a33085e6934c0ea14a1eea65f77b7e518c1  src/course/lesson-payloads/batch.n4.d05.l07.json
06bfdfc237cd898046d84197108f65db0c2f483f72a8079c283c08b12fcff034  src/course/lesson-payloads/batch.n4.d05.l08.json
7f0dceba073f31d649782e96d81dd2a2c596c4b59105b4f051c9435db9d2f467  src/course/lesson-payloads/batch.n4.d05.l10.json
192c245c866253e1dc2682d6ed6807d829620f7ffb7fdbd25f1a6da352aa64c2  src/course/lesson-payloads/batch.n4.d06.l02.json
4b4ba7707741a23a144ce1788faa6896d04468cfaedbb9a5781517a57b53636b  src/course/lesson-payloads/batch.n4.d06.l03.json
e5ce26c01ecbffd020d1a251cc10beaddf1d97cbfce640179668911d22a89216  src/course/lesson-payloads/batch.n4.d06.l04.json
817df7d9f98d22770ce91c5b92cfe5bbb9065b24ee4b7c251988f02a5b4f7ac5  src/course/lesson-payloads/batch.n4.d06.l06.json
c282bb8f3a665bbfe620742a27f47462377b1cd40d77f9437cc6ba90db09c61a  src/course/lesson-payloads/batch.n4.d06.l08.json
f897fb964516a38b23bd117231bc7a2019df3e6467b72149d85731bd7c8d82a6  src/course/lesson-payloads/batch.n4.d06.l10.json
757a087086735b976d2d795e44b07833443d484d39e94d7783c4a05966b7577d  src/course/lesson-payloads/batch.n4.d07.l01.json
a20ba2fcaaf755e1bf533808844d71bc527d515343697c60b50c9aee5f3b218e  src/course/lesson-payloads/batch.n4.d07.l02.json
cb762819c091b436a135f8bedd99a97754e5cc9f4981c7dae91c445d8786a210  src/course/lesson-payloads/batch.n4.d07.l06.json
18db93373324e852dde9d7641271403f958eddc99dd8945d613fb71dad0ae4f8  src/course/lesson-payloads/batch.n4.d07.l07.json
ffe5892127574dc6adea40b84bc029f7cf362c2fa9c28e39624d81f190145519  src/course/lesson-payloads/batch.n4.d07.l09.json
4937a75836ffbcf58f66e33cb82d9f3d1348a8121cad7f7d0be92036f9cf83e3  src/course/lesson-payloads/batch.n4.d07.l10.json
acd2d37e4af0a3138eac465d5873e1055f022a8c65ff93310036059ca612e0dc  src/course/lesson-payloads/batch.n4.d08.l02.json
9fa99f301718232d8b3931e69440f674074fd3731d49393a8641cee7edf92dbd  src/course/lesson-payloads/batch.n4.d08.l06.json
4defa626eabc1f119ad90fa8f7863bdfdda20de53036cbb97f830e4232b5dcab  src/course/lesson-payloads/batch.n4.d08.l08.json
314ca2e5412a734cd3c3b90767b478ac6a2d0af01c59fdf8e0d246d599ce97a8  src/course/lesson-payloads/batch.n4.d09.l01.json
b170a907bc1221873227a9059db13f878810c862ff4d0028066f7f849c9e3256  src/course/lesson-payloads/batch.n4.d09.l06.json
a7f620fb7e9ac11b724a1d390e9131f52e7ef7a8a5fcf4cec5d294b67716ff3d  src/course/lesson-payloads/batch.n4.d09.l08.json
2069741ec484cfd7d33451257e5fd85d60fac2d44ae73215b2cd70431a00ae2b  src/course/lesson-payloads/batch.n4.d09.l09.json
0af3e28871e55535ebae1bbec710c2b81ce0d4cc23c33332c3427355f5df19a6  src/course/lesson-payloads/batch.n4.d09.l10.json
7dc7d42854ca6fca4ec5500e4e2bda084ee246a01b854d1c4ebc4ee8ef124ba5  src/course/lesson-payloads/batch.n4.d10.l02.json
ec38da993b8b145da3d8c8439c1b640b1fdedcd1a720118b98707a6a35ccc5ef  src/course/lesson-payloads/batch.n4.d10.l03.json
2f7bf788bd4a409b37ba706dc8d98b9233b4e0d0d80740699b94c47ad9c996a3  src/course/lesson-payloads/batch.n4.d10.l05.json
08e030e0554ac06b8b9fbaf0434ad0a09bd8f8ab65fbfa9e91093110682f4cf6  src/course/lesson-payloads/batch.n4.d10.l06.json
202862f1df50a9f691842d216c5430d13e47132de84343584c869e56b23d4fa6  src/course/lesson-payloads/batch.n4.d11.l02.json
ef343d561156406f3abbe4a1c332e0ff394d1a790b764b3112a8bdc5ab13860b  src/course/lesson-payloads/batch.n4.d11.l04.json
1b6bc4519f47bfecd005ec7f6a67ac8a2edcbefa928d1e30b803350a1755c388  src/course/lesson-payloads/batch.n4.d11.l05.json
7c445081e183b454033a5778e678d1ac0a6070a908f8c08301ce3f21e5ea1f80  src/course/lesson-payloads/batch.n4.d11.l07.json
c9dc8ed86d27135749bf963713c985328057cfde8406d2aa690575d25d38aeca  src/course/lesson-payloads/batch.n4.d12.l03.json
6acbc30bd9e62588d2c82de95b79f391f50836a9f24e6cc67d1f89caae0662d1  src/course/lesson-payloads/batch.n4.d12.l04.json
ec18b5846813caed5f31ebbb622de077d5daf21babb3a82ba0acd142fbc756d3  src/course/lesson-payloads/batch.n4.d12.l06.json
09ddfc7a687cc4a18e9a625851acb925f0dfa3824d9b85eeb24a6a0659426a19  src/course/lesson-payloads/batch.n4.d12.l11.json
```

### 8.4. Payloads de repaso seguidos para R7-H4: 12

```text
4374f02e98ca39fae02ad7cdb5c2fd34563d7a347360f2eb7c49e5c0ca3624c4  src/course/lesson-payloads/review.all-introduced.json
9fc8d115db645c81b2bf517a6a0bf1b0bf9f96a2fdd43f28af87a4b707a3f02e  src/course/lesson-payloads/review.unit.ud.n4.d01.normas-peticiones.json
4ce49aea17e9824a324ea8ec5c304f6ae5f217178479fb4d9f6ee2336ee01a56  src/course/lesson-payloads/review.unit.ud.n4.d02.experiencia-planes.json
0aba32bb001020adae446f95df6ec4390dc2a0cb9abd6eed2c2c129adc30a433  src/course/lesson-payloads/review.unit.ud.n4.d03.capacidad-favores-razones.json
dcdcaa97ac46d66f67750585251fb0f4858cb9f6142beb395cd1a9b82c64e3b5  src/course/lesson-payloads/review.unit.ud.n4.d04.conexion-relato-comparacion.json
c4fab3572bd4929edd98e06ced1853c0cbaa7c5d3afd38d30de1c9d65bf9895f  src/course/lesson-payloads/review.unit.ud.n4.d05.condicion-consejo.json
e050b4768db5c2bad32b84684cdf8596649083f78f4f9fb38785fbbed2293224  src/course/lesson-payloads/review.unit.ud.n4.d06.voces-instrucciones.json
2c05de65d765ccd9623bb32ae32093ce7ebbb1a1b5e66d03613477dac3c8ceb2  src/course/lesson-payloads/review.unit.ud.n4.d07.servicios-trato.json
1cf5842ab4ca57a18a7b484919f3f644133b6d8e1dc17fe658948fb0385d0bf0  src/course/lesson-payloads/review.unit.ud.n4.d08-integracion-entorno.json
d692909b6e6a237a5155dbfcad005cedcd586940f4bc5ef90355bff07ad554ce  src/course/lesson-payloads/review.unit.ud.n4.d10-proposito-evidencia-tiempo-conectores.json
ae0a2c2e179055bf437eb5aac276692cbfb6111aa8449e871ec72cf2b82d7867  src/course/lesson-payloads/review.unit.ud.n4.d11.habito-deseo-continuidad.json
d83f2ba353332f60816ce08820153f210475239a1f8d1928e0fba6fc20d84188  src/course/lesson-payloads/review.unit.ud.n4.d12.deferencia-integracion.json
```

### 8.5. Derivados, código y fixtures leídos

```text
0688f42af6b10728b2714060513abbbc6d7dcdf72cabbfb887756606e95685fd  src/course/content-batches.generated.json
d5c6090dc1a1bd2f43c772191e3b0a6ac3e721c974755ab35ed1ebc751995ce6  src/course/lesson-payloads/index.json
7c19bb8b0fc1f07409446079e3c72bbb32acdf4dabc9c8d6820e81d2df67370d  src/course/lesson-payloads/catalog-index.json
434ab452434adc5ec2c12fe188670152f57389c9acb5ff2ffe9668de70cf3cb3  src/course/texts-runtime.generated.json
c14a5e90c82d76db9f1258c65c1e1cad25136408f6db6b03f8adea14f05154d5  src/course/level-shards/N4.json
80f466de2a25f572f1478bb083cb8e3b9a7245d83071d7297c58b1c14bb5e549  src/course/level-shards/manifest.json
c7ec2c0980294915de69c4536f047d29ad4eb1f1048aff6e2659639de700684e  src/course/media-catalog.json
2cfae96c7c44de7c47bc0c8ec4a7dde4d48776615ff9714ab65fad6b50f4b6c1  src/course/catalog-runtime.ts
a9376794b70698bea6619ed616a1185c271d00fac7d812f37d28dd98c2ecdf65  src/course/course-shards.ts
3123040069c87aee5aa6befb2d53b7b8f233d1f226e281b03815ec2bf6a70b19  src/course/lesson-payload-contract.ts
0bd2504728bdf78c3b3a77afeaa8b8f1c9a3fdd50f6bf8484d510c715a4da44a  src/course/session.ts
931490c81bb092202f1a40bd9471f7ed49f2c674daee6de65d80b3fdb19b838c  src/course/evidence.ts
f5989b1d2d3f1ff3e65785639467d6bb620cadccb0fcf314b9d11b2dada7334f  src/course/eligibility.ts
9944c4e802cc98edc290f62d7c02945003a16290b618e172c7fc738feb5b3063  src/course/reviews.ts
a69c0dafd1ff09399f8be815102e66dc51381a224c7c68d5eb5127c2aa9eda7c  src/course/learning-report.ts
07b9cf7a9dcbc03a6e544f95c9de7798d51b20aad9669cfc9c9b33c88eda165b  src/course/overview.ts
9bd7206dd347d06acff797294e2c2dda6d79db350f9903fab771ec3a93ad6b48  src/course/review-catalog.ts
56b61cfa886655c2b583345d8bac0e16341a74ecd3d21bc83cf27eed60e34c38  src/course/review-policy.json
fdb002ae914f5f74a00d5d004d7bad99792e94610540f1e19f0d0144878cf640  scripts/build-content-batches.mjs
2d1e9066ddb166353caf403359e36be54653ba12445430db64204a335e9bac7d  scripts/generate-lesson-payloads.mjs
1e0a9f9a42687184799fff514fdeae164babded9911d33fa69b6e1a20df096f5  scripts/check-lesson-payloads.mjs
077d046d8cd915575803c1a968316b3f98c0b3e432a1c5c447c034c4c89abb3c  scripts/check-unit-evidence.mjs
25246e74bfdc512c19b8ea7ed5fd1f461ae47a5bd6e9b033b08cefb9ab645471  scripts/check-course-eligibility.mjs
90bcd1f55fe63a92311e822f141fa414a05ea94da49bc2b8f090f298ff1eded1  scripts/check-course-reviews.mjs
07153c65744adc8d43f3ff05119a55d78d0a70829ea5f6b732caad5547a7fe53  scripts/check-learning-report.mjs
8bea7342ff0fe74a4b5699e5434a89f1f88bd2a53d3db6b59f3adddf7f7da9f0  prototipo-ui/beginner-practice.tsx
13478bb7ef807c1d8d46961cc54d081a1065827c5d534e4cca414fbad375f83e  prototipo-ui/learning-history.tsx
132a198d070c7d88a4894f6947a3fc1db742834c06c457c0a170827f61bc98bb  prototipo-ui/review-hub.tsx
5ddc4fecbfee79d095ad3d58a7f5a9b68309de0e6e3338de597388b12c98cf12  docs/material/kanji/upstream/jmdict-ng/manifest.json
```

## 9. Reproducción de selección, identidades y cotejo estático

Ejecutado con Node `v26.8.2` y Python estándar desde la raíz del repositorio. El programa solo lee objetos Git y la excepción r6 autorizada; no importa módulos del proyecto, transpila funciones, escribe sesiones ni ejecuta checks/generadores. Las gravedades son los juicios razonados de §§3–7: los asserts de conteo no los convierten en una prueba lingüística ni reemplazan el análisis de consumidores.

Primero se ejecutó un cotejo global con el decodificador restringido a N4; se detuvo al buscar `content.word.n5.d01.basu.form.context`. Fue un error de alcance del extractor de auditoría, no una tarea ausente del producto. Se corrigió el extractor para leer los seis shards, sin tocar fuentes. El programa final de abajo terminó con código 0. El intento fallido no se presenta como evidencia de un fallo curricular.

```bash
node <<'NODE'
const {execFileSync}=require('node:child_process'),{createHash}=require('node:crypto'),assert=require('node:assert/strict');
const S='488fd3c8be6f4496cfc9634b48a7e0104cce9080',cache=new Map();
const show=p=>{if(!cache.has(p))cache.set(p,execFileSync('git',['show',S+':'+p],{encoding:'utf8',maxBuffer:100*1024*1024}));return cache.get(p)};
const json=p=>JSON.parse(show(p)),hash=s=>createHash('sha256').update(s).digest('hex');
const files=d=>show('src/content/'+d).split('\n').filter(s=>/^n4-.*\.json$/.test(s)).sort();
function mulberry32(a){return()=>{let t=a+=0x6D2B79F5;t=Math.imul(t^(t>>>15),t|1);t^=t+Math.imul(t^(t>>>7),t|61);return((t^(t>>>14))>>>0)/4294967296}}
function pickN(a,n,r){const c=a.map((item,idx)=>({item,idx}));for(let i=c.length-1;i>0;i--){const j=Math.floor(r()*(i+1));[c[i],c[j]]=[c[j],c[i]]}return c.slice(0,n).sort((a,b)=>a.idx-b.idx)}
const rng=mulberry32(20261022),lexFiles=files('lexicon'),gramFiles=files('grammar'),textFiles=files('texts'),L=[],G=[],T=[];
for(let d=0;d<12;d++)for(const [kind,fs,key,out,n]of[['lexicon',lexFiles,'entries',L,3],['grammar',gramFiles,'patterns',G,2]]){const file='src/content/'+kind+'/'+fs[d];for(const x of pickN(json(file)[key],n,rng))out.push({label:(kind==='lexicon'?'L':'G')+String(out.length+1).padStart(2,'0'),file,index:x.idx,row:x.item})}
const allTexts=textFiles.flatMap(f=>json('src/content/texts/'+f).passages.map((row,index)=>({file:'src/content/texts/'+f,index,row})));
for(const x of pickN(allTexts,10,rng))T.push({label:'T'+String(T.length+1).padStart(2,'0'),...x.item});
const rows=[...L,...G,...T],manifest=rows.map(x=>[x.label,x.file+'#'+x.index,x.row.id].join('\t')).join('\n')+'\n';
assert.equal(hash(manifest),'50443afde4fd38344f6219513241901c1b373748446cd2923dd02b307a85fe53');
const r6=require('node:fs').readFileSync('docs/plan-maestro/auditoria-n4-reauditoria-2026-10-21-sol61-799143b.md','utf8');
const idsInR6=[...r6.matchAll(/\| ([LGT]\d\d) \| \x60([^\x60]+\.json)#(\d+)\x60<br>\x60([^\x60]+)\x60/g)];
assert.equal(idsInR6.length,70);
for(const m of idsInR6){const x=rows.find(x=>x.label===m[1]);assert(x);assert.equal(x.file,m[2]);assert.equal(x.index,Number(m[3]));assert.equal(x.row.id,m[4])}
const a=json('src/course/content-batches.generated.json'),allTasks=a.lessons.flatMap(l=>l.tasks.map(task=>({lessonId:l.id,task})));
const taskMap=new Map(allTasks.map(x=>[x.task.id,x])),itemMap=new Map(a.items.map(x=>[x.id,x])),objectiveMap=new Map(a.objectives.map(x=>[x.id,x]));
const subset=x=>allTasks.filter(({task:t})=>x.label[0]==='L'?t.itemId===x.row.id:x.label[0]==='G'?t.itemId===x.row.id&&!t.textRef:t.textRef===x.row.id);
const checked=rows.flatMap(x=>subset(x).map(({lessonId,task})=>({label:x.label,lessonId,task})));
const fields=['id','itemId','kind','mode','objectiveId','responseSpec','prompt','stimulus','acceptedAnswers','audioRef','textRef','rubricRef','modelAnswer','selfCheckCriteria','evidenceRevision'];
const pick=t=>Object.fromEntries(fields.filter(k=>t[k]!==undefined).map(k=>[k,t[k]]));
const tableFiles=['lexicon','grammar','texts'].flatMap(d=>files(d).map(f=>'src/content/'+d+'/'+f)).sort();
const tableManifest=tableFiles.map(p=>hash(show(p))+'  '+p+'\n').join('');
const sh=json('src/course/level-shards/N4.json'),cat=json('src/course/level-shards/manifest.json').catalog;
const orows=new Map(sh.catalog.objectives.map(x=>[x.index,x.row]));
const plans=new Map(sh.teaching.plans.map(p=>[p[0],[...new Set(p[1].flatMap(s=>s[1]))]]));
const runtimeMap=new Map(),runtimeObjectiveMap=new Map();
for(const [oi,r]of orows)runtimeObjectiveMap.set(cat.objectiveIds[oi],{id:cat.objectiveIds[oi],itemId:cat.itemIds[r[1]],unitId:cat.unitIds[r[2]],modality:cat.modalities[r[3]],dimension:cat.dimensions[r[4]]});
for(const e of sh.catalog.lessons){if(e.row.length===3)continue;const targets=[...plans.get(e.index),...(e.row[14]??[])],lid=e.row[0],map=new Map();
 for(const [local,runs]of e.row[6])for(const [encoded,ti,audioRef,evidenceRevision]of runs){
  const oi=targets[local],r=orows.get(oi);assert(r);const itemId=cat.itemIds[r[1]], [ki,mi,ri]=cat.taskTemplates[ti],stem=cat.taskModes[mi]+'.'+cat.taskKinds[ki]+'.'+itemId;
  const id=encoded===''?stem:encoded.startsWith('~c!')?'content.'+itemId+'.listening.example.ex.'+itemId+'.'+encoded.slice(3):encoded.startsWith('~d!')?'drill.'+itemId+'.listening.example.ex.'+itemId+'.'+encoded.slice(3):encoded.startsWith('~c')?'content.'+itemId+'.'+encoded.slice(2):encoded.startsWith('~d')?'drill.'+itemId+'.'+encoded.slice(2):encoded.startsWith('~')?stem+encoded.slice(1):encoded;
  map.set(id,{id,itemId,objectiveId:cat.objectiveIds[oi],kind:cat.taskKinds[ki],mode:cat.taskModes[mi],responseSpec:cat.responseSpecs[ri],...(audioRef!=null?{audioRef}:{}),...(evidenceRevision!=null?{evidenceRevision}:{}),payloadLoading:'deferred'});
 }runtimeMap.set(lid,map)
}
const oldReport=show('docs/plan-maestro/auditoria-n4-reauditoria-2026-10-21.md');
const oldIds=[...oldReport.matchAll(/\| ([LGT]\d\d) \| \x60([^\x60]+\.json)#(\d+)\x60<br>\x60([^\x60]+)\x60/g)];
assert.equal(oldIds.length,70);
for(const m of oldIds){const x=rows.find(x=>x.label===m[1]);assert.equal(x.file.split('/').at(-1),m[2]);assert.equal(x.index,Number(m[3]));assert.equal(x.row.id,m[4])}

const levels=json('src/course/level-shards/manifest.json').levels,allShards=levels.map(level=>json('src/course/level-shards/'+level+'.json'));
const fullOr=new Map(allShards.flatMap(s=>s.catalog.objectives).map(e=>[e.index,e.row]));
const fullPlans=new Map(allShards.flatMap(s=>s.teaching.plans).map(p=>[p[0],[...new Set(p[1].flatMap(s=>s[1]))]]));
const fullRuntimeMap=new Map();
for(const e of allShards.flatMap(s=>s.catalog.lessons)){if(e.row.length===3)continue;const targets=[...(fullPlans.get(e.index)??[]),...(e.row[14]??[])],lid=e.row[0],map=new Map();
 for(const [local,runs]of e.row[6])for(const [encoded,ti,audioRef,evidenceRevision]of runs){
  const oi=targets[local],r=fullOr.get(oi);assert(r,lid);const itemId=cat.itemIds[r[1]], [ki,mi,ri]=cat.taskTemplates[ti],stem=cat.taskModes[mi]+'.'+cat.taskKinds[ki]+'.'+itemId;
  const id=encoded===''?stem:encoded.startsWith('~c!')?'content.'+itemId+'.listening.example.ex.'+itemId+'.'+encoded.slice(3):encoded.startsWith('~d!')?'drill.'+itemId+'.listening.example.ex.'+itemId+'.'+encoded.slice(3):encoded.startsWith('~c')?'content.'+itemId+'.'+encoded.slice(2):encoded.startsWith('~d')?'drill.'+itemId+'.'+encoded.slice(2):encoded.startsWith('~')?stem+encoded.slice(1):encoded;
  map.set(id,{id,itemId,objectiveId:cat.objectiveIds[oi],kind:cat.taskKinds[ki],mode:cat.taskModes[mi],responseSpec:cat.responseSpecs[ri],...(audioRef!=null?{audioRef}:{}),...(evidenceRevision!=null?{evidenceRevision}:{}),payloadLoading:'deferred'});
 }fullRuntimeMap.set(lid,map)
}

const pindex=json('src/course/lesson-payloads/index.json'),payloadLessons=new Set(),counts={L:0,G:0,T:0},modes={};
for(const x of rows){
 assert.equal(x.row.status,'validado');assert.equal(x.row.review.status,'draft');
 if(x.label[0]==='G')for(const d of x.row.drills){const t=taskMap.get(d.id)?.task;assert(t);for(const k of ['mode','prompt','stimulus','responseSpec','acceptedAnswers','evidenceRevision'])assert.deepEqual(t[k],d[k],d.id+':'+k)}
 if(x.label[0]==='T')for(const d of x.row.tasks){const t=taskMap.get(d.id)?.task;assert(t);for(const k of ['mode','kind','prompt','acceptedAnswers','modelAnswer','selfCheckCriteria','rubricRef'])assert.deepEqual(t[k],d[k],d.id+':'+k);if(x.row.kind==='reading')assert.equal(t.stimulus,x.row.body)}
 for(const {lessonId,task:t}of subset(x)){const p='src/course/lesson-payloads/'+lessonId+'.json',payload=json(p),pt=payload.tasks.find(c=>c.id===t.id),rt=runtimeMap.get(lessonId)?.get(t.id);
  assert.equal(hash(show(p)),pindex.payloads[lessonId].sha256);assert.deepEqual(pick(pt),pick(t));
  for(const k of ['id','itemId','objectiveId','kind','mode','responseSpec','audioRef','evidenceRevision'])assert.deepEqual(rt[k],t[k],t.id+':'+k);
  if(t.textRef)assert.equal(pt.textRef,t.textRef);
  payloadLessons.add(lessonId);counts[x.label[0]]++;modes[t.mode]=(modes[t.mode]??0)+1;
 }
}
const clozed=[],plain=[];
for(const x of L){const t=taskMap.get('content.'+x.row.id+'.form.context').task,i=itemMap.get(x.row.id),h=x.row.examples[0].ja.includes(x.row.lemma);
 assert.equal(t.prompt,'Escribe en japonés la forma de diccionario que corresponde al contexto.');
 assert.equal(t.stimulus,h?x.row.examples[0].ja.split(x.row.lemma).join('＿＿'):x.row.examples[0].ja);
 assert.equal(t.evidenceRevision,h?2:undefined);assert.equal(t.mode,'independent');
 assert.equal(i.form,x.row.lemma);assert.deepEqual(i.forms,[x.row.reading]);assert.deepEqual(i.meanings,x.row.acceptedMeaningsEs);
 (h?clozed:plain).push(x.label);
}
const revised=checked.filter(x=>x.task.evidenceRevision===2),severe=new Set(revised.map(x=>x.label));
assert.equal(revised.length,38);assert.equal(severe.size,35);assert.equal(clozed.length,27);
const reviewFiles=new Set(),reviewLinks=[],reviewTaskKeys=new Set();
for(const {label,lessonId,task:t}of revised){const o=objectiveMap.get(t.objectiveId);assert(o);
 for(const [lid,id]of [['review.unit.'+o.unitId,'review.'+t.objectiveId],['review.all-introduced','review.all.'+t.objectiveId]]){
  const p='src/course/lesson-payloads/'+lid+'.json',payload=json(p),rt=payload.tasks.find(c=>c.id===id);
  assert(rt,t.id+':review');assert.equal(rt.itemId,t.itemId);assert.equal(rt.objectiveId,t.objectiveId);assert.equal(rt.mode,'review');
  assert.equal(hash(show(p)),pindex.payloads[lid].sha256);
  reviewFiles.add(lid);reviewTaskKeys.add(lid+'\t'+id);
  if(id.startsWith('review.obj.'))reviewLinks.push({label,sourceLessonId:lessonId,sourceTaskId:t.id,objectiveId:o.id,reviewLessonId:lid,reviewTaskId:id});
 }
}
const allVersioned=allTasks.filter(x=>x.task.evidenceRevision!==undefined),versionedLessons=new Set(),compact=json('src/course/lesson-payloads/catalog-index.json');
assert.equal(compact.schema,9);assert.equal(cat.schema,9);
for(const {lessonId,task:t}of allVersioned){const p='src/course/lesson-payloads/'+lessonId+'.json',pt=json(p).tasks.find(c=>c.id===t.id),rt=fullRuntimeMap.get(lessonId)?.get(t.id);
 assert(pt);assert(rt);for(const k of ['id','itemId','objectiveId','kind','mode','responseSpec','audioRef','evidenceRevision']){assert.deepEqual(t[k],pt[k],t.id+':allPayload:'+k);assert.deepEqual(t[k],rt[k],t.id+':allRuntime:'+k)}
 assert.equal(hash(show(p)),pindex.payloads[lessonId].sha256);versionedLessons.add(lessonId);
}
for(const s of allShards)for(const e of s.catalog.lessons)assert.deepEqual(e.row,compact.lessons[e.index],s.level+':compactLesson');
assert.equal(allVersioned.length,1095);
const d123=lexFiles.slice(0,3).flatMap(f=>json('src/content/lexicon/'+f).entries).filter(e=>/\p{Script=Han}/u.test(e.lemma));
const missingAnnotations=d123.filter(e=>[...e.lemma].filter(c=>/\p{Script=Han}/u.test(c)).some(c=>!e.kanji.some(k=>k.char===c&&k.role==='recognition'&&k.readingInWord)));
assert.equal(d123.length,180);assert.equal(missingAnnotations.length,0);
const restoredGroups={7:[5,8,10,11,12,17,20,21,22,24,25,27,35,38,46,49,52,58,59,60,61],8:[3,5,7,8,9,13,14,17,21,25,27,28,29,30,34,37,38,42,43,44,47,58],9:[2,22,26,29,34,52]},restored=[];
for(const [d,ns]of Object.entries(restoredGroups))for(const n of ns){const id='word.n4.d'+d.padStart(2,'0')+'.'+String(n).padStart(2,'0'),e=json('src/content/lexicon/'+lexFiles[Number(d)-1]).entries.find(e=>e.id===id);
 assert(e);assert.equal(e.reusesCanonicalItemId,undefined);assert(e.prerequisiteItemIds.some(id=>id.startsWith('word.n5.')));assert(itemMap.has(id));assert(runtimeObjectiveMap.has('obj.'+id+'.kana-structure-retrieval'));assert(taskMap.has('content.'+id+'.reading.context'));restored.push(id);
}
assert.equal(restored.length,49);
const tr=json('src/course/texts-runtime.generated.json');
for(const x of T){const rt=tr.passages.find(p=>p.id===x.row.id);assert(rt);for(const k of ['kind','lessonId'])assert.deepEqual(rt[k],x.row[k]);if(x.row.turns)assert.deepEqual(rt.turns.map(t=>({audioRef:t.audioRef,voiceId:t.voiceId})),x.row.turns.map(t=>({audioRef:t.audioRef,voiceId:t.voiceId})))}
const refs=[...new Set(checked.map(x=>x.task.audioRef).filter(Boolean).concat(T.flatMap(x=>(x.row.turns??[]).map(t=>t.audioRef))))],media=json('src/course/media-catalog.json').resources;
const audio=refs.map(id=>{const r=media.find(x=>x.id===id);assert(r);return{id,status:r.status}});assert.equal(refs.length,14);assert(audio.every(x=>x.status==='planned'));
const inflectedReadings={L03:'なおしました',L09:'ものがたっています',L11:'しらべます',L19:'もうします',L20:'すんでいます',L25:'あつまりました',L26:'こころづよかったです',L27:'なきました',L31:'みえます'};
const normalise=s=>s.normalize('NFKC').trim().toLocaleLowerCase('es').replace(/\s+/gu,' ');
for(const [label,answer]of Object.entries(inflectedReadings)){const x=L.find(x=>x.label===label),t=taskMap.get('content.'+x.row.id+'.reading.context').task;assert(x.row.examples[0].reading.includes(answer));assert(!t.acceptedAnswers.some(a=>normalise(a)===normalise(answer)));assert(!t.prompt.includes('diccionario'))}
const moderate=new Set([...plain,'G13','G18','G20','G22','T03']),light=new Set(['G05','G11','T01','T09']);
const severity=x=>severe.has(x.label)?'grave':moderate.has(x.label)?'moderado':light.has(x.label)?'leve':'ninguno';
const severityCounts={};
for(const group of ['L','G','T','all'])severityCounts[group]=rows.filter(x=>group==='all'||x.label[0]===group).reduce((acc,x)=>{acc[severity(x)]++;return acc},{grave:0,moderado:0,leve:0,ninguno:0});
assert.deepEqual(severityCounts.all,{grave:35,moderado:14,leve:4,ninguno:17});
const payloadManifest=[...payloadLessons].sort().map(id=>hash(show('src/course/lesson-payloads/'+id+'.json'))+'  src/course/lesson-payloads/'+id+'.json\n').join('');
const reviewManifest=[...reviewFiles].sort().map(id=>hash(show('src/course/lesson-payloads/'+id+'.json'))+'  src/course/lesson-payloads/'+id+'.json\n').join('');
const revisionManifest=revised.map(({label,lessonId,task:t})=>[label,lessonId,t.id,t.objectiveId,t.evidenceRevision].join('\t')+'\n').join('');
const codePaths=['src/course/content-batches.generated.json','src/course/lesson-payloads/index.json','src/course/lesson-payloads/catalog-index.json','src/course/texts-runtime.generated.json','src/course/level-shards/N4.json','src/course/level-shards/manifest.json','src/course/media-catalog.json','src/course/catalog-runtime.ts','src/course/course-shards.ts','src/course/lesson-payload-contract.ts','src/course/session.ts','src/course/evidence.ts','src/course/eligibility.ts','src/course/reviews.ts','src/course/learning-report.ts','src/course/overview.ts','src/course/review-catalog.ts','src/course/review-policy.json','scripts/build-content-batches.mjs','scripts/generate-lesson-payloads.mjs','scripts/check-lesson-payloads.mjs','scripts/check-unit-evidence.mjs','scripts/check-course-eligibility.mjs','scripts/check-course-reviews.mjs','scripts/check-learning-report.mjs','prototipo-ui/beginner-practice.tsx','prototipo-ui/learning-history.tsx','prototipo-ui/review-hub.tsx','docs/material/kanji/upstream/jmdict-ng/manifest.json'];
const codeManifest=codePaths.map(p=>hash(show(p))+'  '+p+'\n').join('');
const auditSummary={sha:S,r6Sha256:hash(r6),population:{L:lexFiles.reduce((n,f)=>n+json('src/content/lexicon/'+f).entries.length,0),G:gramFiles.reduce((n,f)=>n+json('src/content/grammar/'+f).patterns.length,0),T:allTexts.length},sample:{L:L.length,G:G.length,T:T.length},manifestSha256:hash(manifest),tableManifestSha256:hash(tableManifest),sampleRowsSha256:hash(JSON.stringify(rows)+'\n'),tasksSha256:hash(JSON.stringify(checked.map(x=>pick(x.task)))+'\n'),revisionManifestSha256:hash(revisionManifest),payloadManifestSha256:hash(payloadManifest),reviewManifestSha256:hash(reviewManifest),codeManifestSha256:hash(codeManifest),selectedTasks:checked.length,byGroup:counts,modes,payloadLessons:payloadLessons.size,revisedTasks:revised.length,affectedRows:[...severe],affectedObjectives:new Set(revised.map(x=>x.task.objectiveId)).size,reviewProjections:reviewTaskKeys.size,reviewPayloads:reviewFiles.size,allVersioned:allVersioned.length,versionedLessons:versionedLessons.size,clozed,nonClozed:plain,annotationRows:d123.length,annotationMissing:missingAnnotations.length,restored:restored.length,restoredSelected:L.filter(x=>restored.includes(x.row.id)).map(x=>x.label),audio,sourceRowsValidado:70,sourceRowsDraft:70,counts:severityCounts,severePercent:severe.size/rows.length*100};

assert.equal(hash(r6),'36f463699b0fa73b922a3d7fe46f044886573c231d6248442e6241de30220f4d');
assert.equal(auditSummary.tableManifestSha256,'7021ba644d3e2e1d5b01617be0da75a9b2692231fdf991610f368ccf8627c36d');
assert.equal(auditSummary.sampleRowsSha256,'50007f8dc4c5d6f7e7d7eba04db21caf61e4f8cb41db7e0778af7786d57c8e68');
assert.equal(auditSummary.tasksSha256,'7b5c70332023893a2c4083ce15b8807355875ee7aec1314ce653b18326c44347');
const reviewSrc=show('src/course/reviews.ts'),reportSrc=show('src/course/learning-report.ts');
const reviewFold=reviewSrc.slice(reviewSrc.indexOf('const observedByObjective'),reviewSrc.indexOf('const buckets:'));
const recordFold=reportSrc.slice(reportSrc.indexOf('const records='),reportSrc.indexOf('const rows='));
assert(reviewFold.includes("independentSuccess: outcome === 'correct' && independent(attempt)"));
assert(!reviewFold.includes('evidenceRevision'));
assert(recordFold.includes("includedInRate:firstForTaskRound&&independent(evaluated)"));
assert(!recordFold.includes('evidenceRevision'));
assert.equal(new Set(L.map(x=>x.row.lemma+'\t'+x.row.reading)).size,36);
const primaryLexicon=JSON.parse(execFileSync('python3',['-c',"import sys,json,subprocess,hashlib,gzip,io,xml.etree.ElementTree as ET\nS='488fd3c8be6f4496cfc9634b48a7e0104cce9080'\nwanted=json.load(sys.stdin);found={}\np='docs/material/kanji/upstream/jmdict-ng/JMdict_e_NG.gz'\nb=subprocess.check_output(['git','show',S+':'+p])\nassert hashlib.sha256(b).hexdigest()=='52dc0f9bbac4d55dd2b06cb4d4479d453e265e1cd22becd5231079381cbf2b94'\nfor _,e in ET.iterparse(gzip.GzipFile(fileobj=io.BytesIO(b)),events=('end',)):\n if e.tag!='entry':continue\n forms=[k.text for k in e.findall('k_ele/keb')]\n for w in wanted:\n  if w['lemma'] not in forms:continue\n  allowed=[r.findtext('reb') for r in e.findall('r_ele') if not r.findall('re_restr') or w['lemma'] in [n.text for n in r.findall('re_restr')]]\n  if w['reading'] in allowed:found[w['label']]={'id':e.findtext('ent_seq'),'lemma':w['lemma'],'reading':w['reading']}\n e.clear()\nassert len(found)==36\nprint(json.dumps(found,ensure_ascii=False,separators=(',',':')))\n"],{input:JSON.stringify(L.map(x=>({label:x.label,lemma:x.row.lemma,reading:x.row.reading}))),encoding:'utf8',maxBuffer:3*1024*1024}));
assert.equal(Object.keys(primaryLexicon).length,36);

console.log(JSON.stringify({...auditSummary,primaryReadingsChecked:Object.keys(primaryLexicon).length},null,2));
for(const [name,value]of Object.entries({identidades:manifest,tablas:tableManifest,revisiones:revisionManifest,payloads:payloadManifest,repasos:reviewManifest,codigo:codeManifest}))console.log(name+'\n'+value);
console.log('reviewLinks',JSON.stringify(reviewLinks,null,2));
console.log('OK: cotejo estático del SHA, muestra fija y manifiestos; no ejecución del motor.');

NODE
```

## 10. Comparación con r6 y veredicto

| Objeción o cambio | r6 | r7 sobre `488fd3c` |
|---|---|---|
| Revisión perdida al compactar/decodificar/hidratar | Grave, 38 tareas/35 filas | **Resuelto en esa ruta.** Esquema 9 y 38/38 revisiones preservadas; 1.095/1.095 cotejadas estructuralmente en el artefacto compartido. |
| Elegibilidad aceptaba revisión anterior | Grave, mismas filas | **Resuelto.** Hay comparación explícita con la tarea vigente antes de emitir el hecho. |
| Evidencia objetiva acreditaba revisión anterior | Grave al recibir runtime degradado | **Resuelto en `evidenceForObjectives`.** Comparación vigente y clave con revisión; el runtime ya aporta 2. |
| Otros consumidores del historial | No auditados con este contraste en r6 | **R7-H4/H5 pendientes y graves:** Repasos y detalle del aprendizaje aún atribuyen independencia/inclusión a intentos obsoletos. 35 filas, no otra muestra. |
| P-L y G08/G10/G14/G24 con respuesta visible | Corregidos en r6 | Se mantienen corregidos; no se afirma copia actual. |
| G16/G19 lingüísticos | Corregidos en r6 | Se mantienen; G16 sin hallazgo obligatorio y G19 grave solo por R7-H4/H5. |
| R6-H3, clozes, variantes, T03, G20/G22, T01/T09 | Moderados/leves o secundarios | Persisten en los términos concretos de las tablas, comprobados sobre el corte. |
| Filas y denominador | 35/70 graves, 14 moderadas, 4 leves, 17 sin hallazgo | Mismos máximos numéricos; la causa grave se localiza ahora en consumidores adicionales. |

**G3 no cumple el umbral de esta auditoría: 35/70 = 50 % > 5 %.** No se declara su cierre por IA ni se autoriza producción N3. La siguiente acción propuesta es corregir la atribución de revisión en Repasos y en el detalle del registro, verificar específicamente intentos viejos/nuevos y reauditar otro SHA inmutable con esta misma muestra. Las consignas y aceptaciones residuales deben corregirse en sus fuentes responsables, conservando historial e IDs.

Verificación de cierre del documento: 70 rótulos e IDs únicos (36/24/10), manifiesto de selección idéntico a r6, máximos 35/14/4/17, hashes de 36 tablas, 38 tareas versionadas, 58 payloads curriculares, 12 payloads de repaso y 29 blobs técnicos concordantes. El comando del §9, extraído del propio informe y ejecutado como análisis estático, terminó con código 0 y confirmó las 36 lecturas primarias. `git diff --name-only` no muestra cambios en archivos seguidos; `git status` conserva los siete documentos sin seguimiento iniciales y añade únicamente este informe. No se ejecutó una batería de pruebas del producto.

Único archivo creado: `docs/plan-maestro/auditoria-n4-reauditoria-2026-10-21-sol61-488fd3c.md`. No se modifica ni se incluye una actualización del estado general o del historial; no se hace commit. Los informes anteriores permanecen intactos.
