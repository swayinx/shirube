# R-CONTENIDO N4 — reauditoría r6 de Sol 6.1

Fecha: 2026-10-21 (America/Lima). **SHA auditado: `799143ba13c015a35dd74ca1a5530be0fc88008e`.**

**Resultado: 35/70 filas graves (50 %), 14 moderadas, 4 leves y 17 sin hallazgo demostrado. No se cumple el umbral de G3: ≤3 graves de 70 (≤5 %).**

La copia literal de las 27 filas P-L y de G08/G10/G14/G24 está corregida en los estímulos actuales. G01/G04/G06 mantienen sus estímulos corregidos; G16/G19 ya no presentan los errores lingüísticos señalados en r5. Sin embargo, **38 tareas de 35 filas pierden `evidenceRevision: 2` entre payload y runtime**. Los intentos históricos sin revisión vuelven a entrar como independientes en la proyección de evidencia, y elegibilidad ni siquiera compara revisiones. Por ello, el contrato declarado de compatibilidad no está cumplido. Se cuenta cada fila una vez, aunque tenga varios defectos o tareas afectadas.

El aumento frente a los 33 graves de r5 **no significa un empeoramiento del japonés ni que el cloze siga mostrando el lema**: esta ronda detecta una ruptura de atribución histórica que r5 no comprobó. Hay 32 filas que conservan máximo grave por esa causa, G16 baja a ninguno y G01/G04/G06 suben por el hallazgo de compatibilidad. Esta auditoría de IA no acredita revisión humana, aprendizaje real, pronunciación revisada ni cierre de G3.

## 1. Corte y alcance autorizado

1. `git rev-parse HEAD` inicial devolvió exactamente `799143ba13c015a35dd74ca1a5530be0fc88008e`. Todas las fuentes actuales —instrucciones, tablas, código y derivados— se obtuvieron con `git show 799143ba13c015a35dd74ca1a5530be0fc88008e:<ruta>`. También se usó `git show <SHA>:<directorio>` para descubrir nombres. No se importaron módulos curriculares del árbol de trabajo.
2. Se leyeron desde ese objeto `AGENTS.md`, `docs/estado-actual.md`, `docs/plan-maestro/{prompts-goal-luna,plan-final-curso-completo,reglas-de-ejecucion,decisiones}.md` (R-CONTENIDO, G3, apartado 4 y D6), `docs/funcionalidades/contenido-grafo-y-repasos.md` (contratos, lecturas, aliases y revisión de evidencia), cabecera pertinente de continuidad, guía de modificaciones y protocolo de recursos. **G3 sigue abierto; esta revisión no abre G4.**
3. Clase **M por alcance de auditoría**, sin implementación ni lote nuevo. La orden expresa de crear un solo informe y de no modificar estado/historial ni hacer build, simulación, navegación o commit prevalece sobre las rutinas generales de cierre. No se ejecutaron esas operaciones.
4. Se leyó la copia local de `auditoria-n4-reauditoria-2026-10-21-sol61-71d9434.md` **solo como antecedente r5**, SHA histórico declarado `71d9434e25655f64105764d264b8d9fae2cb0a39`, hash local `fe7a699fbba9b9c4d5fe38a4cf17a8dced1716949af5ac5130691a28fc732b51`. Sus juicios se comparan en las 70 filas; sus ejemplos o hashes antiguos no sustituyen los bytes actuales. No se leyó el contenido de los otros cinco informes locales.
5. La evidencia externa del apartado 7 se limita a referencias lingüísticas primarias. No se consultaron otros cortes del repositorio. Los seis informes sin seguimiento preexistentes se conservaron; las huellas de control figuran al final.

## 2. Reproducibilidad y clasificación

**Misma muestra estable:** Mulberry32, semilla `20261022`, **un solo flujo PRNG**. Archivos `n4-*.json` ordenados por nombre dentro de cada familia; por D01–D12, Fisher–Yates completo de `entries` para escoger 3 y después de `patterns` para escoger 2. Cada selección se vuelve a ordenar por índice original. Finalmente se baraja el conjunto de `passages` concatenado en orden de archivo e índice y se escogen 10, también devueltos en su orden original.

Se reprodujo el algoritmo de `docs/plan-maestro/auditoria-n4-reauditoria-2026-10-21.md` **del SHA auditado**. Sus 70 rótulos, archivos, índices e IDs coinciden uno a uno con la extracción nueva. No se cambió la semilla para mejorar el resultado.

| Universo de las 36 tablas | Población | Selección |
|---|---:|---:|
| Léxico: 12 tablas | 744 | 36 |
| Gramática: 12 tablas | 96 | 24 |
| Textos: 12 tablas | 33 | 10 |
| Total | 873 | 70 |

Los textos seleccionados son **8 lecturas y 2 escuchas**, en D01–D07. Los 96 patrones son los de estas tablas, no el recuento de todo el catálogo que incluye otras fuentes; no se sustituye esa población por la cifra documental de 100 patrones N4.

`archivo#índice` usa índice **base cero** dentro de `entries`, `patterns` o `passages`. Los rótulos L/G/T son posiciones de auditoría, no nuevos IDs curriculares. Cada fila recibe **una sola gravedad máxima entre fuente y tareas derivadas**:

| Gravedad | Criterio |
|---|---|
| grave | Modelo/regla lingüística sustancialmente erróneos, o atribución inválida de recuperación independiente, incluida la incompatibilidad que acredita intentos de una revisión anterior como si cumplieran la nueva. |
| moderado | Consigna o aceptación insuficientemente delimitadas, lectura contextual confundida con lema, explicación relevante incompleta o alcance de recuperación limitado a otra transformación. |
| leve | Representación, legibilidad o precisión menor que no invalida el núcleo. |
| ninguno | No se demuestra un defecto concreto en el alcance leído; no equivale a aprobación docente. |

Una forma base que debe conjugarse **no es automáticamente copia**. Se comprueba la transformación real y el objetivo: 見る→見てから, 乾く→乾いています, あげる→あげました o だ→です no son transcripción literal del resultado. Mostrar kanji al pedir su lectura tampoco es una filtración de la dimensión de producción escrita. Los pasajes disponibles en comprensión lectora no se consideran un fallo de memoria por poder consultarse.

### 2.1. Huellas y manifiestos

- **Manifiesto de identidades:** una línea UTF-8 por fila, en orden L01–L36, G01–G24, T01–T10: `rótulo<TAB>ruta#índice<TAB>id<LF>`, incluido LF final. SHA-256: `50443afde4fd38344f6219513241901c1b373748446cd2923dd02b307a85fe53`. Coincide con el antecedente r5.
- **Manifiesto de las 36 tablas:** rutas completas ordenadas lexicográficamente; por blob, `SHA256(bytes)<dos espacios>ruta<LF>`, incluido LF final. SHA-256 del manifiesto: `7021ba644d3e2e1d5b01617be0da75a9b2692231fdf991610f368ccf8627c36d`. Las 36 huellas individuales están en el apartado 8.
- **70 objetos seleccionados completos**, con el orden y estructura del comando del apartado 9, `JSON.stringify(rows) + "\n"`: `50007f8dc4c5d6f7e7d7eba04db21caf61e4f8cb41db7e0778af7786d57c8e68`.
- **386 proyecciones de tarea**, campos/orden del mismo comando, `JSON.stringify(checked) + "\n"`: `7b5c70332023893a2c4083ce15b8807355875ee7aec1314ce653b18326c44347`. Aquí se incluye expresamente `evidenceRevision`; no se compara esta huella con otra calculada sin ese campo.

## 3. Cadena comprobada y hallazgos compartidos

### 3.1. Qué coincide realmente

1. `src/content/{lexicon,grammar,texts}/n4-*.json` → reglas leídas en `scripts/build-content-batches.mjs` → `src/course/content-batches.generated.json`. Se cotejaron las formas/glosas de las 36 entradas, sus proyecciones contextuales, los 72 drills y las 20 tareas de los pasajes. Los seis ejercicios auditivos de G06/G24 se incluyeron en la inspección de derivados.
2. **386 tareas:** 288 léxicas, 78 asociadas a patrones (72 drills + 6 traducciones auditivas) y 20 de textos, en **58 payloads**. Coinciden ID, ítem, objetivo, modo, tipo, contrato de respuesta, consigna, estímulo, respuestas, revisión de evidencia y campos presentes de medios/rúbrica/modelo. Los 58 hashes de payload coinciden con `lesson-payloads/index.json`.
3. Al decodificar `level-shards/N4.json` según `catalog-runtime.ts` y `level-shards/manifest.json` coinciden **386/386 identidades y contratos básicos** (tipo, modo, objetivo y respuesta). **Esta correspondencia no incluye revisión de evidencia: precisamente ese dato se pierde.** Hay 96 tareas declaradas guiadas y 290 independientes; no son 290 recuperaciones acreditadas.
4. `texts-runtime.generated.json` conserva identidad, tipo y lección de los 10 pasajes y los 8 pares `audioRef/voiceId` de los diálogos. Su contrato contiene metadatos: el cuerpo de lectura se obtiene del payload, donde se verificó como estímulo. No se le atribuye una transcripción que no almacena.
5. Las **14 referencias de audio distintas** implicadas están `planned` en `media-catalog.json`. La UI bloquea la respuesta auditiva hasta reproducción completa; no se escucharon clips. `open-response` registra `submitted-for-review`, con modelo posterior al envío y sin acierto automático.
6. `matchesWrittenForm` acepta `Item.form` y `Item.forms`; `matchesDeclaredAnswer` compara alternativas normalizadas literalmente (NFKC, espacios y minúsculas españolas), sin evaluación semántica ni eliminación general de puntuación. La lectura de la UI confirma que muestra el estímulo del payload antes de responder.

### 3.2. H1 — La revisión 2 no llega a los consumidores reales (grave)

**Observado:** 27 tareas léxicas `form.context` y 11 drills gramaticales de 8 filas tienen `evidenceRevision: 2` en artefacto y payload. Las **38/38 llegan sin ese campo al runtime y siguen sin él después de `taskFromLessonPayload`**.

| Punto del flujo, siempre del SHA auditado | Evidencia |
|---|---|
| `scripts/build-content-batches.mjs:424` y `:437` | Se sustituye el lema exacto por ＿＿; se pide diccionario y se emite revisión 2 si cambió el estímulo. En `:467` también se propaga la revisión de los drills. |
| `scripts/generate-lesson-payloads.mjs:128` | El payload conserva `lesson.tasks` completo: las revisiones están allí. |
| `scripts/generate-lesson-payloads.mjs:248` y `:271` | Al construir `taskRuns` solo se seleccionan ID, ítem, objetivo, tipo, modo, respuesta y audio; no se codifica la revisión. Las plantillas tienen tres posiciones. |
| `src/course/catalog-runtime.ts:133`–`:145` | El decodificador reconstruye tarea desde ID/plantilla/audio/texto; no restaura `evidenceRevision`. `course-shards.ts` fusiona las filas sin incorporarlo por otra vía. |
| `src/course/lesson-payload-contract.ts:54`–`:65` | La hidratación copia prompt, estímulo, respuestas, rúbrica y medios sobre `requested`; **no copia la revisión del payload**. |
| `prototipo-ui/beginner-practice.tsx:39` y `:75`; `src/course/session.ts:160` | La UI envía esa tarea hidratada a `recordAnswer`, que solo añade revisión al intento si la tarea la tiene. Los intentos nuevos de esta ruta también quedan sin marca. |
| `src/course/evidence.ts:55`–`:69` | Ausencia significa revisión 1 tanto en intento como tarea. Como el runtime perdió el 2, el historial 1 coincide y se acredita como independiente si era correcto y sin ayuda. |

**Microprueba ejecutada:** se extrajeron funciones puras desde `git show`, se quitaron los tipos en memoria con `node:module.stripTypeScriptTypes` y se suministraron mapas mínimos reconstruidos del shard. No se cargó la app, no se recorrieron lecciones y no se escribieron sesiones. Los intentos son fixtures identificadas, con fecha fija sintética; no representan personas ni aprendizaje.

- Para cada una de las 38 tareas, un intento sintético correcto, independiente y **sin revisión** da `correct=1, total=1, helped=0`. Según el contrato fuente vigente debería quedar como apoyo.
- En el caso L01, un intento idéntico marcado explícitamente como revisión 2 produce `correct=0, total=0, helped=1`, porque se compara contra el runtime degradado a 1. Esto muestra la inversión de atribución.
- El fragmento real de `taskFromLessonPayload` se ejecutó sobre las 38 tareas: conserva ausencia de revisión pese a que el payload contiene 2.

**Límite:** se demuestra el comportamiento del contrato con fixtures en memoria; no se afirma que existan esos intentos en ningún perfil real.

### 3.3. H2 — Elegibilidad omite la comparación de revisiones (grave, mismas filas)

`src/course/eligibility.ts:48`–`:54` añade a `independentRecall` todo intento correcto sin ayuda tras comprobar identidad. **No compara `attempt.evidenceRevision` con la tarea vigente.** `evaluatedAttempts`/`independent` en `session.ts` tampoco lo hacen: evalúan resultado y asistencia.

La función `learningFacts` extraída del SHA admite la fixture histórica de L01 como una recuperación independiente. En una segunda prueba se cambia **solo el mapa en memoria** para que la tarea runtime tenga revisión 2: sigue admitiéndola. Esta variante aísla H2; no es un arreglo implementado ni una simulación del curso. Por eso corregir únicamente la serialización de H1 sería insuficiente para el contrato de prerrequisitos.

**Propuesta mínima para H1/H2 — no implementada:** preservar la revisión como metadato síncrono al compactar/decodificar tareas, copiarla o comprobarla explícitamente al hidratar payloads, y aplicar el mismo criterio de revisión vigente en proyecciones de evidencia y hechos de elegibilidad. Regenerar los derivados desde sus dueños; conservar IDs, eventos, respuestas y Session v1. Añadir una comprobación por identidad `fuente → payload → runtime → intento → evidencia/elegibilidad`, incluida una prueba con resultados distintos por revisión para evitar un falso positivo por agregados simétricos.

La fixture de `scripts/check-unit-evidence.mjs:41`–`:51` toma una tarea revisión 2 del catálogo de autoría y verifica solo un total correcto y un ayudado para dos intentos correctos (revisiones 1 y 2). La inversión descrita puede producir **los mismos agregados**. `check-lesson-payloads.mjs:64` y `:109` compara una selección de campos que omite revisión. Esto explica una brecha concreta de cobertura; **no se ejecutaron esos checks ni se afirma su resultado actual**.

### 3.4. H3 — Lectura contextual aceptada solo en forma de lema (moderado)

En L03/L09/L11/L19/L20/L25/L26/L27/L31, `form.context` ya aclara «forma de diccionario»: el moderado r5 de esa consigna queda corregido. Sin embargo, `reading.context` conserva «Escribe en hiragana la lectura de la palabra», muestra una forma flexionada y solo acepta `entry.reading` del lema. Por ejemplo, L03 presenta `直しました`, rechaza `なおしました` y admite únicamente `なおす`.

Se comprobaron las nueve exclusiones con el comparador real extraído de `session.ts` y la lectura contextual que consta en el ejemplo fuente. Es un defecto de delimitación de la tarea, **no evidencia de que la lectura del lema sea errónea**, y no se eleva a copia grave.

**Propuesta mínima:** en la proyección compartida de lectura contextual, identificar el lema usando `entry.lemma` y pedir expresamente su lectura de diccionario. Mostrar ese kanji es coherente con evaluar lectura. No añadir excepciones por palabra ni aceptar lecturas inventadas.

### 3.5. Otros efectos comprobados y límites del cloze

| Afirmación del corte actual | Resultado observado |
|---|---|
| P-L oculta lema y sube revisión sin cambiar ID | **27/27 clozes correctos respecto al lema literal**, IDs intactos, revisión 2 en artefacto/payload. H1/H2 impiden considerar resuelta la compatibilidad. Las otras 9 formas contextuales no contienen el lema completo: volver de su flexión a diccionario requiere transformación. |
| D01–D03, 180/180 anotadas | **180/180 entradas con Han** tienen todos sus caracteres anotados como `recognition` y con lectura no vacía; 0 omisiones estructurales. L01–L09 llevan anotaciones por carácter y objetivos/tareas de lectura presentes. Este conteo no certifica automáticamente la segmentación lingüística de las 180. |
| D07–D09, 49 aliases restituidos | Los **49 IDs enumerados en la ficha** son ahora ítems propios con requisito N5 declarado y objetivo N4 de lectura de kanji en artefacto/shard: D07=21, D08=22, D09=6. **Solo L22 pertenece a esa lista dentro de la muestra**; sus payloads y tareas se cotejaron. No se infiere un diff histórico de 49 filas a partir de r5. |
| Entrada derivada de lectura aceptada | `formSystemForReading` usa `entry.reading`; L30 `消しゴム` proyecta `hiragana` y acepta `けしごむ` en `Item.forms`. El comparador real lo acepta. Se verificó coherencia estática con la conversión común, sin excepción por palabra; no se hizo una prueba de IME ni de escritura física. |
| D10–D12 / G08/G10/G14/G16/G19/G24 corregidos | Correcciones concretas consignadas en las filas. G16/G19 corrigen lengua; G08/G10/G14/G24 eliminan respuesta visible. G20/G22 conservan los moderados de explicación y H1/H2 siguen afectando G19/G24. |

**Nuevo límite de consigna del cloze:** la eliminación literal no aporta una clave semántica inequívoca. L10 muestra `＿＿が町を歩きます` y solo admite `主人公／しゅじんこう`; `子ども` también completa una oración natural y se rechaza. L33 muestra `妹に、＿＿をあげました` y solo admite `人形／にんぎょう`, aunque un libro también encaja. Se clasifica como ambigüedad moderada secundaria, absorbida por el máximo grave H1/H2 de esas filas; no se cuenta como nuevo error lingüístico ni como otra fila grave.

**Propuesta:** acompañar el hueco con la glosa objetivo que ya posee la tabla, o delimitar qué palabra se debe recuperar sin mostrar su forma japonesa. Si cambia la información previa de una tarea, versionar la atribución de acuerdo con el contrato; no parchear únicamente los ejemplos para esconder el problema.

## 4. Distribución y respuesta a r5

| Grupo | Filas | Grave | Moderado | Leve | Ninguno |
|---|---:|---:|---:|---:|---:|
| Léxico | 36 | 27 | 9 | 0 | 0 |
| Gramática | 24 | 8 | 4 | 2 | 10 |
| Pasajes | 10 | 0 | 1 | 2 | 7 |
| **Total** | **70** | **35** | **14** | **4** | **17** |

`35 / 70 × 100 = 50 %`. El criterio de ≤5 % equivale aquí a **como máximo 3 filas graves**; **no se cumple**. El número es una proporción de filas de esta muestra, no una estimación poblacional ni 35 causas independientes.

Respuesta al inventario r5, con detalle individual en las tablas siguientes:

1. **27 P-L:** los 27 estímulos actuales ya no contienen el lema aceptado. Las 27 filas siguen graves por H1/H2; no se da por persistente la copia literal antigua.
2. **G08/G10/G14/G24:** la respuesta japonesa completa ya no aparece resuelta. Cada fila sigue grave por pérdida de revisión y uso del historial; se señalan además sus residuos de aceptación cuando existen.
3. **G16/G19:** los dos errores lingüísticos están corregidos. G16 baja de grave a ninguno. G19 queda grave únicamente por H1/H2, con dos tareas revisión 2 afectadas.
4. **G01/G04/G06:** la corrección de exposición visible de r5 se mantiene. Su máximo actual es grave por el hallazgo de compatibilidad; no se afirma regresión de sus estímulos. G04/G06 conservan también los moderados descritos en r5.
5. **Otros cambios:** G09 y G12 corrigen respectivamente consigna de recomendación y explicación del imperativo. H3 detecta nueve tareas de lectura con expectativa de lema no explicitada. T03, T01/T09 y los restantes residuos figuran fila por fila. No se demuestra otra regresión lingüística grave en esta selección.

## 5. Las 36 entradas léxicas: fuente, derivación y comparación individual

En cada fila, `form.context` significa `content.<ID de entrada>.form.context` y `reading.context` significa `content.<ID de entrada>.reading.context`. El artefacto y payload conservan el objetivo `obj.<ID>.written-form-production` o `obj.<ID>.kana-structure-retrieval`, respectivamente. Las formas aceptadas de producción son el lema y su lectura; no se aceptan automáticamente flexiones o sinónimos japoneses.


| Fila | Archivo + índice base cero + ID | r5 | r6: máxima gravedad | Evidencia actual y respuesta a r5 | Propuesta mínima, sin implementar |
|---|---|---|---|---|---|
| L01 | `src/content/lexicon/n4-d01-normas-peticiones.json#3`<br>`word.n4.d01.kisoku` | grave | grave | P-L literal de r5 corregido: «この＿＿を、みんなで守っています。». form.context conserva su ID y lleva revisión 2 en payload, pero llega sin revisión al runtime; H1 mantiene la atribución histórica inválida. | Aplicar la corrección compartida H1/H2, sin reescribir intentos ni cambiar IDs. |
| L02 | `src/content/lexicon/n4-d01-normas-peticiones.json#8`<br>`word.n4.d01.kaji` | grave | grave | P-L literal de r5 corregido: «＿＿のときは、あわてずに外へ出てください。». form.context conserva su ID y lleva revisión 2 en payload, pero llega sin revisión al runtime; H1 mantiene la atribución histórica inválida. | Aplicar la corrección compartida H1/H2, sin reescribir intentos ni cambiar IDs. |
| L03 | `src/content/lexicon/n4-d01-normas-peticiones.json#46`<br>`word.n4.d01.naosu` | moderado | moderado | La consigna form.context de r5 está corregida: pide diccionario. Hallazgo adicional H3: reading.context muestra 直しました, solo admite なおす y rechaza su lectura contextual なおしました. Aislar la forma verbal completa en segments sigue siendo un ajuste menor pendiente. | H3: identificar el lema y pedir expresamente su lectura de diccionario en la proyección compartida. |
| L04 | `src/content/lexicon/n4-d02-experiencia-planes.json#24`<br>`word.n4.d02.daigakuin` | grave | grave | P-L literal de r5 corregido: «来年、＿＿で日本語を研究する予定です。». form.context conserva su ID y lleva revisión 2 en payload, pero llega sin revisión al runtime; H1 mantiene la atribución histórica inválida. | Aplicar la corrección compartida H1/H2, sin reescribir intentos ni cambiar IDs. |
| L05 | `src/content/lexicon/n4-d02-experiencia-planes.json#33`<br>`word.n4.d02.jouei` | grave | grave | P-L literal de r5 corregido: «今夜、駅前の映画館で新しい映画が＿＿されます。». form.context conserva su ID y lleva revisión 2 en payload, pero llega sin revisión al runtime; H1 mantiene la atribución histórica inválida. | Aplicar la corrección compartida H1/H2, sin reescribir intentos ni cambiar IDs. |
| L06 | `src/content/lexicon/n4-d02-experiencia-planes.json#40`<br>`word.n4.d02.kawaru` | grave | grave | P-L literal de r5 corregido: «季節が＿＿と、町の景色も変わります。». form.context conserva su ID y lleva revisión 2 en payload, pero llega sin revisión al runtime; H1 mantiene la atribución histórica inválida. La segunda forma 変わります aún exige volver a diccionario: no es copia literal. | Aplicar la corrección compartida H1/H2, sin reescribir intentos ni cambiar IDs. |
| L07 | `src/content/lexicon/n4-d03-capacidad-favores-razones.json#8`<br>`word.n4.d03.mochimono` | grave | grave | P-L literal de r5 corregido: «会場に入る前に、＿＿を確認してください。». form.context conserva su ID y lleva revisión 2 en payload, pero llega sin revisión al runtime; H1 mantiene la atribución histórica inválida. | Aplicar la corrección compartida H1/H2, sin reescribir intentos ni cambiar IDs. |
| L08 | `src/content/lexicon/n4-d03-capacidad-favores-razones.json#11`<br>`word.n4.d03.setsumei` | grave | grave | P-L literal de r5 corregido: «先生が、新しい予定を＿＿しました。». form.context conserva su ID y lleva revisión 2 en payload, pero llega sin revisión al runtime; H1 mantiene la atribución histórica inválida. | Aplicar la corrección compartida H1/H2, sin reescribir intentos ni cambiar IDs. |
| L09 | `src/content/lexicon/n4-d03-capacidad-favores-razones.json#42`<br>`word.n4.d03.monogataru` | moderado | moderado | La consigna form.context de r5 está corregida: pide diccionario. Hallazgo adicional H3: reading.context muestra 物語っています, solo admite ものがたる y rechaza su lectura contextual ものがたっています. El sentido figurado ya incluye revelar/reflejar entre las glosas. | H3: identificar el lema y pedir expresamente su lectura de diccionario en la proyección compartida. |
| L10 | `src/content/lexicon/n4-d04-conexion-relato-comparacion.json#28`<br>`word.n4.d04.shujinkou` | grave | grave | P-L literal de r5 corregido: «＿＿が町を歩きます。». form.context conserva su ID y lleva revisión 2 en payload, pero llega sin revisión al runtime; H1 mantiene la atribución histórica inválida. | Aplicar la corrección compartida H1/H2, sin reescribir intentos ni cambiar IDs. |
| L11 | `src/content/lexicon/n4-d04-conexion-relato-comparacion.json#38`<br>`word.n4.d04.shiraberu` | moderado | moderado | La consigna form.context de r5 está corregida: pide diccionario. Hallazgo adicional H3: reading.context muestra 調べます, solo admite しらべる y rechaza su lectura contextual しらべます. La consigna de producción escrita ya exige diccionario. | H3: identificar el lema y pedir expresamente su lectura de diccionario en la proyección compartida. |
| L12 | `src/content/lexicon/n4-d04-conexion-relato-comparacion.json#61`<br>`word.n4.d04.kotori` | grave | grave | P-L literal de r5 corregido: «公園で＿＿を見ました。». form.context conserva su ID y lleva revisión 2 en payload, pero llega sin revisión al runtime; H1 mantiene la atribución histórica inválida. | Aplicar la corrección compartida H1/H2, sin reescribir intentos ni cambiar IDs. |
| L13 | `src/content/lexicon/n4-d05-condicion-consejo.json#7`<br>`word.n4.d05.kaiin` | grave | grave | P-L literal de r5 corregido: «＿＿は、明日集まるそうです。». form.context conserva su ID y lleva revisión 2 en payload, pero llega sin revisión al runtime; H1 mantiene la atribución histórica inválida. | Aplicar la corrección compartida H1/H2, sin reescribir intentos ni cambiar IDs. |
| L14 | `src/content/lexicon/n4-d05-condicion-consejo.json#9`<br>`word.n4.d05.kaichou` | grave | grave | P-L literal de r5 corregido: «＿＿は、予定を説明しました。». form.context conserva su ID y lleva revisión 2 en payload, pero llega sin revisión al runtime; H1 mantiene la atribución histórica inválida. | Aplicar la corrección compartida H1/H2, sin reescribir intentos ni cambiar IDs. |
| L15 | `src/content/lexicon/n4-d05-condicion-consejo.json#38`<br>`word.n4.d05.tachiba` | grave | grave | P-L literal de r5 corregido: «相手の＿＿で考えることも大切です。». form.context conserva su ID y lleva revisión 2 en payload, pero llega sin revisión al runtime; H1 mantiene la atribución histórica inválida. | Aplicar la corrección compartida H1/H2, sin reescribir intentos ni cambiar IDs. |
| L16 | `src/content/lexicon/n4-d06-voces-instrucciones.json#1`<br>`word.n4.d06.chuushi` | grave | grave | P-L literal de r5 corregido: «強い雨のため、今日の試合は＿＿になりました。». form.context conserva su ID y lleva revisión 2 en payload, pero llega sin revisión al runtime; H1 mantiene la atribución histórica inválida. | Aplicar la corrección compartida H1/H2, sin reescribir intentos ni cambiar IDs. |
| L17 | `src/content/lexicon/n4-d06-voces-instrucciones.json#48`<br>`word.n4.d06.shiyousha` | grave | grave | P-L literal de r5 corregido: «＿＿は、番号を入力してください。». form.context conserva su ID y lleva revisión 2 en payload, pero llega sin revisión al runtime; H1 mantiene la atribución histórica inválida. | Aplicar la corrección compartida H1/H2, sin reescribir intentos ni cambiar IDs. |
| L18 | `src/content/lexicon/n4-d06-voces-instrucciones.json#54`<br>`word.n4.d06.kogaisha` | grave | grave | P-L literal de r5 corregido: «会社には、海外に＿＿があります。». form.context conserva su ID y lleva revisión 2 en payload, pero llega sin revisión al runtime; H1 mantiene la atribución histórica inválida. | Aplicar la corrección compartida H1/H2, sin reescribir intentos ni cambiar IDs. |
| L19 | `src/content/lexicon/n4-d07-servicios-trato.json#0`<br>`word.n4.d07.01` | moderado | moderado | La consigna form.context de r5 está corregida: pide diccionario. Hallazgo adicional H3: reading.context muestra 申します, solo admite もうす y rechaza su lectura contextual もうします. Decir/llamarse siguen aceptados; la cortesía fina requiere revisión humana. | H3: identificar el lema y pedir expresamente su lectura de diccionario en la proyección compartida. |
| L20 | `src/content/lexicon/n4-d07-servicios-trato.json#13`<br>`word.n4.d07.14` | moderado | moderado | La consigna form.context de r5 está corregida: pide diccionario. Hallazgo adicional H3: reading.context muestra 住んでいます, solo admite すむ y rechaza su lectura contextual すんでいます. No hay copia del lema completo en form.context. | H3: identificar el lema y pedir expresamente su lectura de diccionario en la proyección compartida. |
| L21 | `src/content/lexicon/n4-d07-servicios-trato.json#56`<br>`word.n4.d07.57` | grave | grave | P-L literal de r5 corregido: «＿＿が終わったら、駅で友達に会います。». form.context conserva su ID y lleva revisión 2 en payload, pero llega sin revisión al runtime; H1 mantiene la atribución histórica inválida. | Aplicar la corrección compartida H1/H2, sin reescribir intentos ni cambiar IDs. |
| L22 | `src/content/lexicon/n4-d08-integracion-entorno.json#37`<br>`word.n4.d08.38` | grave | grave | P-L literal de r5 corregido: «＿＿、田舎にいました。». form.context conserva su ID y lleva revisión 2 en payload, pero llega sin revisión al runtime; H1 mantiene la atribución histórica inválida. El ítem propio, el objetivo kana-structure-retrieval y sus tareas están restaurados. | Aplicar la corrección compartida H1/H2, sin reescribir intentos ni cambiar IDs. |
| L23 | `src/content/lexicon/n4-d08-integracion-entorno.json#38`<br>`word.n4.d08.39` | grave | grave | P-L literal de r5 corregido: «駅の＿＿に本屋があるので、帰りに寄ります。». form.context conserva su ID y lleva revisión 2 en payload, pero llega sin revisión al runtime; H1 mantiene la atribución histórica inválida. | Aplicar la corrección compartida H1/H2, sin reescribir intentos ni cambiar IDs. |
| L24 | `src/content/lexicon/n4-d08-integracion-entorno.json#40`<br>`word.n4.d08.41` | grave | grave | P-L literal de r5 corregido: «この公園には、子どもが楽しめる＿＿があります。». form.context conserva su ID y lleva revisión 2 en payload, pero llega sin revisión al runtime; H1 mantiene la atribución histórica inválida. Además, el ejemplo dice «atracciones» y meaning.context excluye esa glosa. | Aplicar la corrección compartida H1/H2, sin reescribir intentos ni cambiar IDs. Añadir atracción/atracciones al sentido ejemplificado. |
| L25 | `src/content/lexicon/n4-d09-cambio-nominalizacion-preguntas.json#39`<br>`word.n4.d09.40` | moderado | moderado | La consigna form.context de r5 está corregida: pide diccionario. Hallazgo adicional H3: reading.context muestra 集まりました, solo admite あつまる y rechaza su lectura contextual あつまりました. La coincidencia N5 conserva un ítem N4 con objetivo de lectura de kanji. | H3: identificar el lema y pedir expresamente su lectura de diccionario en la proyección compartida. |
| L26 | `src/content/lexicon/n4-d09-cambio-nominalizacion-preguntas.json#55`<br>`word.n4.d09.56` | moderado | moderado | La consigna form.context de r5 está corregida: pide diccionario. Hallazgo adicional H3: reading.context muestra 心強かったです, solo admite こころづよい y rechaza su lectura contextual こころづよかったです. Revisar también la glosa adjetival frente a «dar seguridad». | H3: identificar el lema y pedir expresamente su lectura de diccionario en la proyección compartida. |
| L27 | `src/content/lexicon/n4-d09-cambio-nominalizacion-preguntas.json#60`<br>`word.n4.d09.61` | moderado | moderado | La consigna form.context de r5 está corregida: pide diccionario. Hallazgo adicional H3: reading.context muestra 泣きました, solo admite なく y rechaza su lectura contextual なきました. La nota ya distingue 泣く de 鳴く. | H3: identificar el lema y pedir expresamente su lectura de diccionario en la proyección compartida. |
| L28 | `src/content/lexicon/n4-d10-proposito-evidencia-tiempo-conectores.json#8`<br>`word.n4.d10.09` | grave | grave | P-L literal de r5 corregido: «今日は＿＿寒いです。». form.context conserva su ID y lleva revisión 2 en payload, pero llega sin revisión al runtime; H1 mantiene la atribución histórica inválida. | Aplicar la corrección compartida H1/H2, sin reescribir intentos ni cambiar IDs. |
| L29 | `src/content/lexicon/n4-d10-proposito-evidencia-tiempo-conectores.json#32`<br>`word.n4.d10.33` | grave | grave | P-L literal de r5 corregido: «＿＿の授業で、川の長さを調べました。». form.context conserva su ID y lleva revisión 2 en payload, pero llega sin revisión al runtime; H1 mantiene la atribución histórica inválida. | Aplicar la corrección compartida H1/H2, sin reescribir intentos ni cambiar IDs. |
| L30 | `src/content/lexicon/n4-d10-proposito-evidencia-tiempo-conectores.json#40`<br>`word.n4.d10.41` | grave | grave | P-L literal de r5 corregido: «＿＿を使って、間違いを消しました。». form.context conserva su ID y lleva revisión 2 en payload, pero llega sin revisión al runtime; H1 mantiene la atribución histórica inválida. Entrada hiragana y alternativa けしごむ coherentes; no persiste el bloqueo de grafía mixta. | Aplicar la corrección compartida H1/H2, sin reescribir intentos ni cambiar IDs. |
| L31 | `src/content/lexicon/n4-d11-habito-deseo-continuidad.json#26`<br>`word.n4.d11.27` | moderado | moderado | La consigna form.context de r5 está corregida: pide diccionario. Hallazgo adicional H3: reading.context muestra 見えます, solo admite みえる y rechaza su lectura contextual みえます. No se detecta un error de lectura en みえる como lema. | H3: identificar el lema y pedir expresamente su lectura de diccionario en la proyección compartida. |
| L32 | `src/content/lexicon/n4-d11-habito-deseo-continuidad.json#29`<br>`word.n4.d11.30` | grave | grave | P-L literal de r5 corregido: «＿＿の公園で、自転車に乗りました。». form.context conserva su ID y lleva revisión 2 en payload, pero llega sin revisión al runtime; H1 mantiene la atribución histórica inválida. | Aplicar la corrección compartida H1/H2, sin reescribir intentos ni cambiar IDs. |
| L33 | `src/content/lexicon/n4-d11-habito-deseo-continuidad.json#42`<br>`word.n4.d11.43` | grave | grave | P-L literal de r5 corregido: «妹に、＿＿をあげました。». form.context conserva su ID y lleva revisión 2 en payload, pero llega sin revisión al runtime; H1 mantiene la atribución histórica inválida. | Aplicar la corrección compartida H1/H2, sin reescribir intentos ni cambiar IDs. |
| L34 | `src/content/lexicon/n4-d12-deferencia-integracion.json#20`<br>`word.n4.d12.21` | grave | grave | P-L literal de r5 corregido: «大学で、先生の＿＿を聞きました。». form.context conserva su ID y lleva revisión 2 en payload, pero llega sin revisión al runtime; H1 mantiene la atribución histórica inválida. | Aplicar la corrección compartida H1/H2, sin reescribir intentos ni cambiar IDs. |
| L35 | `src/content/lexicon/n4-d12-deferencia-integracion.json#24`<br>`word.n4.d12.25` | grave | grave | P-L literal de r5 corregido: «この＿＿には、講堂があります。». form.context conserva su ID y lleva revisión 2 en payload, pero llega sin revisión al runtime; H1 mantiene la atribución histórica inválida. Bachillerato/preparatoria figuran entre las glosas admitidas. | Aplicar la corrección compartida H1/H2, sin reescribir intentos ni cambiar IDs. |
| L36 | `src/content/lexicon/n4-d12-deferencia-integracion.json#40`<br>`word.n4.d12.41` | grave | grave | P-L literal de r5 corregido: «＿＿で、新しいかばんを見ました。». form.context conserva su ID y lleva revisión 2 en payload, pero llega sin revisión al runtime; H1 mantiene la atribución histórica inválida. | Aplicar la corrección compartida H1/H2, sin reescribir intentos ni cambiar IDs. |

## 6. Los 24 patrones: comparación individual

| Fila | Archivo + índice base cero + ID | r5 | r6: máxima gravedad | Evidencia actual y respuesta a r5 | Propuesta mínima, sin implementar |
|---|---|---|---|---|---|
| G01 | `src/content/grammar/n4-d01-normas-peticiones.json#1`<br>`pat.n4.d01.plain-verb-forms` | ninguno | grave | Se mantiene corregida la copia de r5: independent.2 muestra solo «Como carne.»; producir にくをたべる requiere recuperar el verbo. Lleva revisión 2, perdida en runtime (H1); H2 permite acreditar el historial antiguo. Es un hallazgo nuevo de compatibilidad, no una reaparición de la respuesta en pantalla. | H1/H2; conservar el estímulo español y el ID. |
| G02 | `src/content/grammar/n4-d01-normas-peticiones.json#7`<br>`pat.n4.d01.teiru-state` | ninguno | ninguno | Sin cambio de juicio respecto a r5. 直る→直っています y 乾く→乾いています requieren flexión; la base y ている no entregan el resultado. Se conserva el contraste acción/estado. | Sin corrección obligatoria en el alcance leído. |
| G03 | `src/content/grammar/n4-d02-experiencia-planes.json#3`<br>`pat.n4.d02.want-to` | ninguno | ninguno | Sin cambio frente a r5. 出る→出たい y 見る→見たがっています exigen construir el deseo propio/observado; ejemplos, significado y respuestas concuerdan. | Sin corrección obligatoria; revisar naturalidad fina con docente. |
| G04 | `src/content/grammar/n4-d02-experiencia-planes.json#6`<br>`pat.n4.d02.decide-yourself` | moderado | grave | Sigue corregida la copia: independent.1/.2 usan español y piden pasado cortés. Ambas revisiones 2 se pierden (H1/H2). Persiste además el moderado de r5: «continuar estudiando» acepta がくしゅうをつづけることにしました y excluye べんきょうをつづけることにしました. | H1/H2. Añadir la variante べんきょう… o delimitar el léxico, manteniendo pasado cortés. |
| G05 | `src/content/grammar/n4-d03-capacidad-favores-razones.json#2`<br>`pat.n4.d03.giving-receiving` | leve | leve | Persiste el leve de r5: ともだちがわたしにほんをくれました es gramatical, pero la escritura continua dificulta separar 私に／本. Los independientes dan あげる／くれる en base y exigen pasado; no son copia automática. | Escribir los ejemplos con kanji disponibles: 友だちが私に本をくれました／私は友だちに道具をあげました; conservar reading. |
| G06 | `src/content/grammar/n4-d03-capacidad-favores-razones.json#8`<br>`pat.n4.d03.node-reason` | moderado | grave | Los dos independientes mantienen proposiciones españolas y exigen ので／なので: copia corregida. Sus dos revisiones 2 desaparecen en runtime (H1/H2). Persiste el moderado de r5: guided no indica destinatario, pero impone きょういんに; las dos escuchas derivadas aceptan una traducción literal, con puntuación. | H1/H2; indicar «preguntas al docente» en guided y declarar variantes de traducción mediante el contrato compartido. |
| G07 | `src/content/grammar/n4-d04-conexion-relato-comparacion.json#0`<br>`pat.n4.d04.adjective-link` | ninguno | ninguno | Sin cambio frente a r5. 広い→広くて y 静か→静かで ejercitan el enlace; no se encontró contradicción entre regla, ejemplos y drills. | Sin corrección obligatoria en la muestra. |
| G08 | `src/content/grammar/n4-d04-conexion-relato-comparacion.json#1`<br>`pat.n4.d04.kedo-contrast` | grave | grave | El defecto de copia r5 está corregido: independent.1 ofrece «Disculpe, ¿en qué dirección está la estación?» y exige ～が; no muestra la consulta japonesa. Revisión 2 en tabla/payload, ausente en runtime (H1/H2). independent.2 permite elegir contraste, pero solo declara けれど. | H1/H2. Para independent.2 indicar けれど o declarar las variantes admitidas; no mostrar la frase resuelta. |
| G09 | `src/content/grammar/n4-d05-condicion-consejo.json#4`<br>`pat.n4.d05.opinion` | moderado | ninguno | Moderado de r5 corregido: independent.2 pide ahora una razón y la recomendación «sería mejor consultar», usando ほうがいいと思います. 相談する→相談したほうがいい sigue exigiendo transformación. | Sin corrección obligatoria del caso r5. |
| G10 | `src/content/grammar/n4-d05-condicion-consejo.json#5`<br>`pat.n4.d05.reported-speech` | grave | grave | Copia r5 corregida: independent.2 muestra «No salgas de casa.»; la consigna solicita cita cortés y reporte, sin dar la oración japonesa. Revisión 2 perdida (H1/H2). Persiste la restricción de independent.1 al doble は; la variante あつまるじかんが… no figura. | H1/H2; añadir la variante de independent.1 con が o restringir expresamente el foco. |
| G11 | `src/content/grammar/n4-d06-voces-instrucciones.json#2`<br>`pat.n4.d06.causative` | leve | leve | Persiste el leve de r5: ja tiene 本を読ませました／母は子どもを早く帰らせました, pero segments contiene esas partes en hiragana y no reconstruye ja. Las causativas 読ませた／書かせた／走らせた son válidas; la entrada れぽーと exige respetar su ー. | Alinear segments.join('') con ja y conservar reading aparte. La ruta física de entrada no se certifica aquí. |
| G12 | `src/content/grammar/n4-d06-voces-instrucciones.json#5`<br>`pat.n4.d06.imperative-prohibition` | leve | ninguno | Leve r5 corregido: structure explica ahora grupo 1, fila u→e con 曲がる→曲がれ, además de grupo 2, irregulares y ～なさい. Respuestas みぎへ／にまがれ y しずかにしなさい coherentes. | Sin corrección obligatoria del caso r5. |
| G13 | `src/content/grammar/n4-d07-servicios-trato.json#3`<br>`pat.n4.d07.honorific-benefactive` | moderado | moderado | Persiste r5: independent.1 pide petición cortés con ていただく y （依頼）, pero solo acepta していただけませんか; よやくのじかんをかくにんしていただけますか también satisface esa consigna y se rechaza. | Añadir la variante afirmativa cortés o pedir expresamente pregunta negativa. Revisión humana de perspectiva/registro pendiente. |
| G14 | `src/content/grammar/n4-d07-servicios-trato.json#4`<br>`pat.n4.d07.honorific-constructions` | grave | grave | Copia r5 corregida: independent.2 muestra «Nos comunicaremos con usted más tarde.» y pide forma humilde, sin ご連絡します visible. Su revisión 2 se pierde (H1/H2). Residuo moderado: solo acepta ごれんらくします; la frase completa のちほどこちらからごれんらくします, válida y admitida en independent.1, falla aquí. | H1/H2. Aceptar también la oración completa o pedir únicamente la expresión humilde. |
| G15 | `src/content/grammar/n4-d08-integracion-entorno.json#0`<br>`pat.n4.d08.te-kara-route` | ninguno | ninguno | Sin cambio frente a r5. Los independientes exigen 見る→見てから y 買う→買ってから; la secuencia posterior es coherente. Reutilización de N5/D04 declarada, con aplicación a rutas. | Sin corrección obligatoria; katakana convencional en reading es una mejora editorial posible. |
| G16 | `src/content/grammar/n4-d08-integracion-entorno.json#3`<br>`pat.n4.d08.te-shimau` | grave | ninguno | Grave lingüístico r5 corregido: examples[0] dice 急行で、降りる駅を乗り過ごしてしまいました y guided exige きゅうこうでおりるえきをのりすごしてしまいました. Ya no confunde el medio con に乗る. Los independientes forman ～てしまう; no exponen la flexión final. | Sin corrección obligatoria del defecto r5; confirmar naturalidad final con docente. Referencia primaria F1. |
| G17 | `src/content/grammar/n4-d09-cambio-nominalizacion-preguntas.json#0`<br>`pat.n4.d09.state-change` | ninguno | ninguno | Se mantiene corregido respecto a antecedentes: 春になって、暖かくなりました coincide con la traducción; los independientes producen 多くなりました／暖かくなりました. | Sin corrección obligatoria en el alcance leído. |
| G18 | `src/content/grammar/n4-d09-cambio-nominalizacion-preguntas.json#4`<br>`pat.n4.d09.nominalization` | moderado | moderado | Persiste r5: independent.1/.2 dan 友達と話す／のが好きだ y 毎日運動する／のは大事だ. El nominalizador está colocado; resta だ→です, cuyo registro no se pide. Hay transformación real: no se clasifica como copia literal grave. | Dar los sentidos en español y pedir のが／のは y forma cortés; conservar la recuperación del enlace. |
| G19 | `src/content/grammar/n4-d10-proposito-evidencia-tiempo-conectores.json#2`<br>`pat.n4.d10.probability-expectation` | grave | grave | Los dos defectos fuente r5 están corregidos: structure distingue Nのはず de な-adjなはず y elimina だ／な antes de かもしれない; independent.1/.2 ofrecen solo español. Sus dos revisiones 2 se pierden (H1/H2), por lo que el máximo sigue grave por compatibilidad, no por la regla japonesa. F2/F3. | H1/H2. Conservar la regla corregida y los estímulos sin respuesta japonesa. |
| G20 | `src/content/grammar/n4-d10-proposito-evidencia-tiempo-conectores.json#3`<br>`pat.n4.d10.relative-time` | moderado | moderado | Persiste r5: structure dice «forma llana + とき» sin explicitar Nのとき ni な-adjなとき, pese a 子どものとき en ejemplo e independent.1. Los cuatro ejemplos y el pasado ～うちに家へ帰りました están alineados. | Precisar los enlaces de sustantivos/adjetivos ante とき y los pertinentes ante 間／うちに, sin cambiar los modelos correctos. |
| G21 | `src/content/grammar/n4-d11-habito-deseo-continuidad.json#1`<br>`pat.n4.d11.desire-action` | ninguno | ninguno | Sin cambio frente a r5. 習いたい／行きたがっています／見てほしい distinguen quién desea o realiza la acción; los independientes requieren construir base y forma て. | Sin corrección obligatoria en la muestra. |
| G22 | `src/content/grammar/n4-d11-habito-deseo-continuidad.json#3`<br>`pat.n4.d11.continuity` | moderado | moderado | Persiste r5: la respuesta 増え続けました ya es correcta, pero explanationEs[0] limita 続ける a «un agente conserva una acción» mientras independent.2 describe aumento de población sin agente necesario. | Explicar Vます sin ます + 続ける como continuidad de acción o proceso; conservar la respuesta. |
| G23 | `src/content/grammar/n4-d12-deferencia-integracion.json#2`<br>`pat.n4.d12.permission-received` | ninguno | ninguno | Sin cambio frente a r5. 調べさせてくださいました respeta al profesor; 見学させてもらいました y 撮らせてくれました distinguen permiso recibido/concedido. La base aún debe conjugarse. | Sin corrección obligatoria; perspectiva y cortesía fina requieren docente. |
| G24 | `src/content/grammar/n4-d12-deferencia-integracion.json#6`<br>`pat.n4.d12.polite-listening` | grave | grave | Copia r5 corregida: independent.2 solo muestra «El personal le acompañará hasta el recinto.» y pide fórmula humilde; no da ご案内いたします. Su revisión 2 se pierde (H1/H2). Las cuatro escuchas son tareas aparte y admiten solo examples[].es literal; están planned. | H1/H2. Declarar variantes semánticas de traducción por el contrato compartido; no tratar los drills escritos como escucha. |

## 6.1. Los 10 pasajes: comparación individual

| Fila | Archivo + índice base cero + ID | r5 | r6: máxima gravedad | Evidencia actual y respuesta a r5 | Propuesta mínima, sin implementar |
|---|---|---|---|---|---|
| T01 | `src/content/texts/n4-d01-normas-peticiones.json#0`<br>`text.n4.d01.house-notice` | leve | leve | Persiste r5: task.1 pregunta «cómo debe ser el horario nocturno», pero el aviso dice 夜は静かにしてください, una conducta. Modelos y criterios coinciden con esa instrucción. | Preguntar «¿qué se debe hacer por la noche?». |
| T02 | `src/content/texts/n4-d01-normas-peticiones.json#1`<br>`text.n4.d01.appliance-repair` | ninguno | ninguno | Sin cambio frente a r5. Se revisan 家電の故障 y el agua; la prohibición de usar スイッチ rige hasta la reparación. Preguntas/modelos abiertos respaldados por el texto. | Sin corrección obligatoria. |
| T03 | `src/content/texts/n4-d01-normas-peticiones.json#4`<br>`text.n4.d01.emergency-dialogue` | moderado | moderado | Persiste r5: destino y revisión tras el temblor tienen apoyo textual; se acepta «el fuego». turns[2/3].audioText y medios declaran かくにん, pero transcript usa 確かめ. Son paráfrasis, no transcripción literal. Los cuatro clips están planned. | Alinear transcripción y audio declarado en la fuente responsable; resolver el soporte de 確認 o regenerar ambas declaraciones coherentemente. No se escuchó audio. |
| T04 | `src/content/texts/n4-d02-experiencia-planes.json#4`<br>`text.n4.d02.plan-change` | ninguno | ninguno | Sin cambio frente a r5. 上映は来週になりました respalda actividad y fecha; se aceptan «próxima semana» y «semana que viene». Se conservan cuatro refs, todos planned. | Sin corrección obligatoria del contenido declarado; audio efectivo no evaluado. |
| T05 | `src/content/texts/n4-d03-capacidad-favores-razones.json#0`<br>`text.n4.d03.skill-consultation` | ninguno | ninguno | Sin cambio frente a r5. 研究室 y la necesidad de explicación por una tarea que no puede hacer a solas respaldan preguntas, modelos y criterios; el modelo causal con からです conserva el sentido. | Sin corrección obligatoria. |
| T06 | `src/content/texts/n4-d04-conexion-relato-comparacion.json#1`<br>`text.n4.d04.program-opinion` | ninguno | ninguno | Sin cambio frente a r5. 町の文化／作者が話した習慣 y 例があるので respaldan ambas preguntas y modelos. No se exige una inferencia contradictoria. | Sin corrección obligatoria; naturalidad fina de 作者／番組 pendiente de docente. |
| T07 | `src/content/texts/n4-d05-condicion-consejo.json#1`<br>`text.n4.d05.health-advice` | ninguno | ninguno | Sin cambio frente a r5. Condición 熱が下がらなかったら y consejo 医者に相談したほうがいい coinciden con preguntas/modelos abiertos. Se evalúa comprensión del texto. | Sin corrección lingüística obligatoria; idoneidad sanitaria fuera del encargo. |
| T08 | `src/content/texts/n4-d05-condicion-consejo.json#2`<br>`text.n4.d05.press-report` | ninguno | ninguno | Sin cambio frente a r5. Las preguntas/modelos distinguen informe del gobernador, opinión ciudadana y pronóstico. No presentan obras futuras como terminadas. | Sin corrección obligatoria. |
| T09 | `src/content/texts/n4-d06-voces-instrucciones.json#1`<br>`text.n4.d06.work-assignment` | leve | leve | Persiste r5: task.1 exige en criterios identificar al jefe que envió al empleado; modelAnswer solo dice しゅっちょうへ行かされました. El jefe está en la pregunta, pero el modelo no muestra cómo expresar ese criterio. | Añadir 部長に al modelo o permitir expresamente que la atribución quede implícita. |
| T10 | `src/content/texts/n4-d07-servicios-trato.json#0`<br>`text.n4.d07.service-registration` | ninguno | ninguno | Se mantiene corregido como en r5: narrador en primera persona, 住所 y documentos claros; ご説明くださいました respalda el criterio de cortesía. No hay Kimura huérfano. Los modelos aparecen tras el envío. | Sin corrección obligatoria en la muestra. |

## 7. Referencias lingüísticas y límites de evaluación

Referencias primarias consultadas el 2026-10-21 para contrastar las remediaciones puntuales; no aportan bytes curriculares ni sustituyen los datos del SHA:

| Ref. | Fuente primaria y afirmación comprobada | Límite |
|---|---|---|
| F1 | [小学館, デジタル大辞泉: 乗り過ごす, texto editorial alojado en Kotobank](https://kotobank.jp/word/乗過ごす-597564): describe pasar más allá del lugar donde se debía bajar. Respalda el sentido corregido de G16, que nombra la estación de bajada y el medio con で. | La definición no certifica por sí sola toda la naturalidad del ejemplo ni establece que un único marco de partículas sea posible. No se declara revisión docente. |
| F2 | [Japan Foundation, BMA00042: はずです／はずがありません](https://www.kyozai.jpf.go.jp/kyozai/material/BMA00042/ja/render.do): distingue el enlace nominal con の del adjetivo な con な. G19 ahora coincide con esa distinción. | Resuelve el enlace de la regla, no la suficiencia de todos los contextos, variantes o prerrequisitos de G19. |
| F3 | [Japan Foundation, BTS00097: かもしれません](https://www.kyozai.jpf.go.jp/kyozai/material/BTS00097/ja/render.do): ante la construcción, N y adjetivo な no conservan la cópula だ afirmativa presente. Coincide con la corrección explícita de G19. | No constituye una auditoría de todos los tiempos/negaciones; esta fila no se interpreta como requisito oficial del JLPT. |

Prioridades para revisión humana posterior: relaciones y cortesía de L19/G13/G14/G23/G24; matices de L24/L26; nominalización y enlaces temporales de G18/G20; continuidad de G22; naturalidad y pragmática de T03/T06/T09. El error mecánico de atribución H1/H2 debe resolverse aunque un docente apruebe el japonés.

Límites de esta ronda:

1. **Solo la selección indicada y sus derivados identificados**, más los conteos estructurales acotados de 180 entradas y 49 IDs. No acredita todo N4, cobertura JLPT, orden pedagógico completo, todos los bancos de repaso ni aprendizaje de un usuario. Es una muestra fija y estratificada para comparación; no se calcula un intervalo poblacional.
2. **Fuente validado / revisión draft en las 70 filas.** Esta auditoría de IA no cambia esos estados. No hay aprobación nativa, certificación de originalidad, validación de licencias externas ni pronunciación revisada.
3. **Audio declarado:** 14/14 refs planned. Se cotejaron preguntas, guiones, transcripción declarada y referencias; no hubo reproducción ni evaluación auditiva. En T03 no se evaluó la seguridad práctica del guion de emergencia. En T07 no se evaluó consejo sanitario.
4. **Ejecución limitada:** extracción, hashes, comparaciones y micropruebas puras en memoria con Node `v26.8.2`. No se corrieron build, generadores productivos, simulador, navegación de la app, checks integrales ni commit. Las comprobaciones históricas que afirman estado/ficha son antecedentes documentales; no se reutilizan como pruebas actuales.
5. **Compatibilidad:** se probó un defecto reproducible del contrato con fixtures, no se inspeccionaron perfiles personales ni se inventaron intentos reales. No se hicieron escrituras de sesiones, migraciones o cambios de IDs. Preservación de bytes y validez de la atribución son propiedades diferentes.
6. **Hallazgos nuevos frente a r5, no necesariamente introducidos después de r5:** H1/H2, H3 y ambigüedad del cloze. No se atribuye a un commit anterior la introducción de un fallo sin examinar su diff; la fuente auditada es exclusivamente este SHA.

## 8. Manifiesto de las 36 tablas y hashes de derivados

Bytes exactos de `git show <SHA>:<ruta>`; cada línea siguiente incluye dos espacios entre hash y ruta. Orden canónico explicado en el apartado 2.1. El comando del apartado 9 vuelve a calcularlos.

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

| Derivado del SHA auditado | SHA-256 del blob |
|---|---|
| `src/course/content-batches.generated.json` | `0688f42af6b10728b2714060513abbbc6d7dcdf72cabbfb887756606e95685fd` |
| `src/course/lesson-payloads/index.json` | `d5c6090dc1a1bd2f43c772191e3b0a6ac3e721c974755ab35ed1ebc751995ce6` |
| `src/course/lesson-payloads/catalog-index.json` | `2bcaad98cebba19c276ab458040570e4bfdc2fd9aa85c8d84040cfe4645cad57` |
| `src/course/texts-runtime.generated.json` | `434ab452434adc5ec2c12fe188670152f57389c9acb5ff2ffe9668de70cf3cb3` |
| `src/course/level-shards/N4.json` | `d5fff74418a83ae55959b93d3d4c6e834e851a23960cc2d85b5e870815e0a90b` |
| `src/course/level-shards/manifest.json` | `7e73e5bf22f7b94870ffca732d1f4d7212bb310b8650da86b503bdc7b3aa2a57` |

## 9. Comando reproducible de solo lectura

Ejecutar desde el repositorio con Node que disponga de `node:module.stripTypeScriptTypes` (ejecutado aquí con v26.8.2). No usa módulos del árbol de trabajo ni escribe archivos. La eliminación de tipos y evaluación se limita a funciones puras extraídas del objeto Git, con mapas mínimos y fixtures en memoria; no es un build ni un simulador del curso. Las modificaciones de `patchedMap` son solo un contrafactual en memoria para aislar H2.

La selección y las identidades se derivan del SHA; las gravedades son juicios explícitos de esta auditoría. El script las cuenta, no juzga japonés automáticamente. Su resultado esperado es 35 graves, 14 moderados, 4 leves y 17 ninguno, 386 tareas cotejadas, 38 revisiones perdidas, 35 filas afectadas y umbral incumplido.

```bash
node --no-warnings <<'NODE'
const {execFileSync}=require('node:child_process');
const {createHash}=require('node:crypto'),assert=require('node:assert/strict');
const SHA='799143ba13c015a35dd74ca1a5530be0fc88008e',cache=new Map();
const show=p=>{if(!cache.has(p))cache.set(p,execFileSync('git',['show',SHA+':'+p],{encoding:'utf8',maxBuffer:100*1024*1024}));return cache.get(p)};
const json=p=>JSON.parse(show(p)),hash=s=>createHash('sha256').update(s).digest('hex');
const files=dir=>show('src/content/'+dir).split('\n').filter(s=>/^n4-.*\.json$/.test(s)).sort();
function mulberry32(a){return()=>{let t=a+=0x6D2B79F5;t=Math.imul(t^(t>>>15),t|1);t^=t+Math.imul(t^(t>>>7),t|61);return((t^(t>>>14))>>>0)/4294967296}}
function pickN(a,n,r){const c=a.map((item,idx)=>({item,idx}));for(let i=c.length-1;i>0;i--){const j=Math.floor(r()*(i+1));[c[i],c[j]]=[c[j],c[i]]}return c.slice(0,n).sort((a,b)=>a.idx-b.idx)}
const rng=mulberry32(20261022),lexFiles=files('lexicon'),gramFiles=files('grammar'),textFiles=files('texts'),L=[],G=[],T=[];
for(let d=0;d<12;d++)for(const [kind,fs,key,out,n]of[['lexicon',lexFiles,'entries',L,3],['grammar',gramFiles,'patterns',G,2]]){const file='src/content/'+kind+'/'+fs[d];for(const x of pickN(json(file)[key],n,rng))out.push({label:(kind==='lexicon'?'L':'G')+String(out.length+1).padStart(2,'0'),file,index:x.idx,row:x.item})}
const allTexts=textFiles.flatMap(f=>json('src/content/texts/'+f).passages.map((row,index)=>({file:'src/content/texts/'+f,index,row})));
for(const x of pickN(allTexts,10,rng))T.push({label:'T'+String(T.length+1).padStart(2,'0'),...x.item});
const rows=[...L,...G,...T],manifest=rows.map(x=>[x.label,x.file+'#'+x.index,x.row.id].join('\t')).join('\n')+'\n';
const tableFiles=['lexicon','grammar','texts'].flatMap(d=>files(d).map(f=>'src/content/'+d+'/'+f)).sort();
const tableManifest=tableFiles.map(p=>hash(show(p))+'  '+p+'\n').join('');

assert.equal(tableFiles.length,36);
assert.deepEqual([L.length,G.length,T.length],[36,24,10]);
assert.equal(new Set(rows.map(x=>x.file+'#'+x.index)).size,70);
assert.equal(hash(manifest),'50443afde4fd38344f6219513241901c1b373748446cd2923dd02b307a85fe53');
const oldReport=show('docs/plan-maestro/auditoria-n4-reauditoria-2026-10-21.md');
const idsInOld=[...oldReport.matchAll(/\| ([LGT]\d\d) \| \x60([^\x60]+\.json)#(\d+)\x60<br>\x60([^\x60]+)\x60/g)];
assert.equal(idsInOld.length,70);
for(const m of idsInOld){const x=rows.find(x=>x.label===m[1]);assert(x);assert.equal(x.file.split('/').at(-1),m[2]);assert.equal(x.index,Number(m[3]));assert.equal(x.row.id,m[4])}
const a=json('src/course/content-batches.generated.json'),allTasks=a.lessons.flatMap(l=>l.tasks.map(task=>({lessonId:l.id,task})));
const taskMap=new Map(allTasks.map(x=>[x.task.id,x])),itemMap=new Map(a.items.map(x=>[x.id,x]));
const index=json('src/course/lesson-payloads/index.json'),lessons=new Set(),checked=[],byGroup={L:0,G:0,T:0},modes={};
const fields=['id','itemId','kind','mode','objectiveId','responseSpec','prompt','stimulus','acceptedAnswers','audioRef','textRef','rubricRef','modelAnswer','selfCheckCriteria','evidenceRevision'];
const pick=t=>Object.fromEntries(fields.filter(k=>t[k]!==undefined).map(k=>[k,t[k]]));
for(const x of rows){
 const subset=allTasks.filter(({task:t})=>x.label[0]==='L'?t.itemId===x.row.id:x.label[0]==='G'?t.itemId===x.row.id&&!t.textRef:t.textRef===x.row.id);
 assert(subset.length>0,x.label);
 if(x.label[0]==='G')for(const d of x.row.drills){const t=taskMap.get(d.id)?.task;assert(t,d.id);for(const k of ['mode','prompt','stimulus','responseSpec','acceptedAnswers','evidenceRevision'])assert.deepEqual(t[k],d[k],d.id+':'+k)}
 if(x.label[0]==='T')for(const d of x.row.tasks){const t=taskMap.get(d.id)?.task;assert(t,d.id);for(const k of ['mode','kind','prompt','acceptedAnswers','modelAnswer','selfCheckCriteria','rubricRef'])assert.deepEqual(t[k],d[k],d.id+':'+k)}
 for(const {lessonId,task}of subset){const p='src/course/lesson-payloads/'+lessonId+'.json',raw=show(p),payload=JSON.parse(raw);
  assert.equal(hash(raw),index.payloads[lessonId].sha256,p);
  assert.deepEqual(pick(payload.tasks.find(t=>t.id===task.id)),pick(task),task.id);
  lessons.add(lessonId);checked.push(pick(task));byGroup[x.label[0]]++;modes[task.mode]=(modes[task.mode]??0)+1;
 }
}
const clozed=[],plain=[];
for(const x of L){const t=taskMap.get('content.'+x.row.id+'.form.context').task,i=itemMap.get(x.row.id),h=x.row.examples[0].ja.includes(x.row.lemma);
 assert.equal(t.prompt,'Escribe en japonés la forma de diccionario que corresponde al contexto.');
 assert.equal(t.stimulus,h?x.row.examples[0].ja.split(x.row.lemma).join('＿＿'):x.row.examples[0].ja);
 assert.equal(t.evidenceRevision,h?2:undefined);assert.equal(t.mode,'independent');
 assert.equal(t.objectiveId,'obj.'+x.row.id+'.written-form-production');
 assert.equal(i.form,x.row.lemma);assert.deepEqual(i.forms,[x.row.reading]);assert.deepEqual(i.meanings,x.row.acceptedMeaningsEs);
 (h?clozed:plain).push(x.label);
}
assert.equal(clozed.length,27);
const sh=json('src/course/level-shards/N4.json'),cat=json('src/course/level-shards/manifest.json').catalog;
const orows=new Map(sh.catalog.objectives.map(x=>[x.index,x.row]));
const plans=new Map(sh.teaching.plans.map(p=>[p[0],[...new Set(p[1].flatMap(s=>s[1]))]]));
const runtimeMap=new Map(),runtimeObjectiveMap=new Map();
for(const [oi,r]of orows)runtimeObjectiveMap.set(cat.objectiveIds[oi],{id:cat.objectiveIds[oi],itemId:cat.itemIds[r[1]],unitId:cat.unitIds[r[2]],modality:cat.modalities[r[3]],dimension:cat.dimensions[r[4]]});
for(const e of sh.catalog.lessons){if(e.row.length===3)continue;const targets=[...plans.get(e.index),...(e.row[14]??[])],lid=e.row[0],map=new Map();
 for(const [local,runs]of e.row[6])for(const [encoded,ti,audioRef]of runs){
  const oi=targets[local],r=orows.get(oi);assert(r);const itemId=cat.itemIds[r[1]], [ki,mi,ri]=cat.taskTemplates[ti],stem=cat.taskModes[mi]+'.'+cat.taskKinds[ki]+'.'+itemId;
  const id=encoded===''?stem:encoded.startsWith('~c!')?'content.'+itemId+'.listening.example.ex.'+itemId+'.'+encoded.slice(3):encoded.startsWith('~d!')?'drill.'+itemId+'.listening.example.ex.'+itemId+'.'+encoded.slice(3):encoded.startsWith('~c')?'content.'+itemId+'.'+encoded.slice(2):encoded.startsWith('~d')?'drill.'+itemId+'.'+encoded.slice(2):encoded.startsWith('~')?stem+encoded.slice(1):encoded;
  map.set(id,{id,itemId,objectiveId:cat.objectiveIds[oi],kind:cat.taskKinds[ki],mode:cat.taskModes[mi],responseSpec:cat.responseSpecs[ri],...(audioRef?{audioRef}:{}),payloadLoading:'deferred'});
 }runtimeMap.set(lid,map)
}
let shardMatches=0;
for(const t of checked){const {lessonId}=taskMap.get(t.id),rt=runtimeMap.get(lessonId)?.get(t.id);assert(rt,t.id);
 for(const k of ['id','itemId','kind','mode','responseSpec','objectiveId'])assert.deepEqual(rt[k],t[k],t.id+':'+k);shardMatches++}
assert.equal(shardMatches,386);

const revised=checked.filter(t=>t.evidenceRevision===2);
const runtimeRevisionMissing=revised.filter(t=>runtimeMap.get(taskMap.get(t.id).lessonId).get(t.id).evidenceRevision===undefined);
const {stripTypeScriptTypes}=require('node:module');
const compile=(src,params,tail)=>new Function(...params,stripTypeScriptTypes(src)+'\n'+tail);
const hydrationSource=show('src/course/lesson-payload-contract.ts').slice(show('src/course/lesson-payload-contract.ts').indexOf('export function taskFromLessonPayload')).replace(/^export /,'');
const hydrate=compile(hydrationSource,[],'return taskFromLessonPayload;')();
const hydratedRevised=revised.map(t=>{const {lessonId}=taskMap.get(t.id);return hydrate(json('src/course/lesson-payloads/'+lessonId+'.json'),runtimeMap.get(lessonId).get(t.id))});
assert(hydratedRevised.every(t=>t.evidenceRevision===undefined));
const independentSource=show('src/course/session.ts').match(/export const independent = [^\n]+/)[0].replace('export ','');
const independentFn=compile(independentSource,[],'return independent;')();
const evidenceSource=show('src/course/evidence.ts').replace(/^import .*;\n/gm,'').replace(/^export /gm,'');
const evalSource=show('src/course/session.ts').slice(show('src/course/session.ts').indexOf('export function evaluateAttempt'),show('src/course/session.ts').indexOf('export function recordAnswer')).replace(/^export /gm,'');
const evalFn=compile(evalSource,['itemFor','matchesMeaning'],'return evaluateAttempt;')(id=>itemMap.get(id),()=>{throw new Error('reading unexpected in this probe')});
const project=compile(evidenceSource,['itemFor','objectiveById','taskByLessonAndId','unitById','evaluateAttempt','independent'],'return evidenceForObjectives;')(
 id=>itemMap.get(id),runtimeObjectiveMap,runtimeMap,new Map(),evalFn,independentFn);
const evidenceProbes=[];
for(const t of revised){const {lessonId}=taskMap.get(t.id);
 const attempt={id:'audit-synthetic-'+t.id,at:'2026-10-21T00:00:00.000Z',lessonId,taskId:t.id,itemId:t.itemId,objectiveId:t.objectiveId,kind:t.kind,mode:t.mode,answer:t.kind==='writing'?itemMap.get(t.itemId).form:t.acceptedAnswers[0],outcome:'correct',assisted:false,correction:false,round:1};
 const observed=project([t.objectiveId],{attempts:[attempt]})[0];
 assert.equal(observed.correct,1);assert.equal(observed.total,1);assert.equal(observed.helped,0);
 evidenceProbes.push({id:t.id,correct:observed.correct,total:observed.total,helped:observed.helped});
}
const labelFor=t=>rows.find(x=>x.label[0]==='L'?x.row.id===t.itemId:x.label[0]==='G'?x.row.drills.some(d=>d.id===t.id):false)?.label;
const historicalRows=[...new Set(revised.map(labelFor))];

const evaluatedSrc=show('src/course/session.ts').slice(show('src/course/session.ts').indexOf('const evaluatedAttemptsCache'),show('src/course/session.ts').indexOf('export const freshSession')).replace(/^export /gm,'');
const evaluatedFn=compile(evaluatedSrc,['evaluateAttempt'],'return evaluatedAttempts;')(evalFn);
const eligibilitySrc=show('src/course/eligibility.ts').slice(show('src/course/eligibility.ts').indexOf('const unique'),show('src/course/eligibility.ts').indexOf('function eligibilityForObjectives')).replace(/^export /gm,'');
const runtimeLessons=[...runtimeMap].map(([id,tasks])=>({id,tasks:[...tasks.values()],introducedObjectiveIds:[]}));
const buildFacts=map=>compile(eligibilitySrc,['lessons','lessonById','evaluatedAttempts','independent','taskByLessonAndId','objectiveById'],'return learningFacts;')(runtimeLessons,new Map(runtimeLessons.map(l=>[l.id,l])),evaluatedFn,independentFn,map,runtimeObjectiveMap);
const t0=revised[0],lid0=taskMap.get(t0.id).lessonId,oldAttempt={id:'audit-synthetic-eligibility',at:'2026-10-21T00:00:00.000Z',lessonId:lid0,taskId:t0.id,itemId:t0.itemId,kind:t0.kind,mode:t0.mode,answer:itemMap.get(t0.itemId).form,outcome:'correct',assisted:false,correction:false,round:1};
const synthetic={attempts:[oldAttempt],presentations:[],completed:[],phase:'intro',lessonIndex:0};
const eligibleFacts=buildFacts(runtimeMap)(synthetic);
assert.equal(eligibleFacts.independentRecall.length,1);
const patchedMap=new Map([...runtimeMap].map(([id,ts])=>[id,new Map(ts)]));
patchedMap.get(lid0).set(t0.id,{...patchedMap.get(lid0).get(t0.id),evidenceRevision:2});
const factsAfterMetadataOnly=buildFacts(patchedMap)({...synthetic,attempts:[{...oldAttempt}]});
assert.equal(factsAfterMetadataOnly.independentRecall.length,1);
const withRev2=project([t0.objectiveId],{attempts:[{...oldAttempt,evidenceRevision:2}]})[0];
assert.deepEqual([withRev2.correct,withRev2.total,withRev2.helped],[0,0,1]);

const d123=lexFiles.slice(0,3).flatMap(f=>json('src/content/lexicon/'+f).entries).filter(e=>/\p{Script=Han}/u.test(e.lemma));
const missingAnnotations=d123.filter(e=>[...e.lemma].filter(c=>/\p{Script=Han}/u.test(c)).some(c=>!e.kanji.some(k=>k.char===c&&k.role==='recognition'&&k.readingInWord)));
assert.equal(d123.length,180);assert.equal(missingAnnotations.length,0);
const restoredGroups={7:[5,8,10,11,12,17,20,21,22,24,25,27,35,38,46,49,52,58,59,60,61],8:[3,5,7,8,9,13,14,17,21,25,27,28,29,30,34,37,38,42,43,44,47,58],9:[2,22,26,29,34,52]};
const restored=[];
for(const [d,nums]of Object.entries(restoredGroups))for(const n of nums){const id='word.n4.d'+d.padStart(2,'0')+'.'+String(n).padStart(2,'0'),e=json('src/content/lexicon/'+lexFiles[Number(d)-1]).entries.find(e=>e.id===id);
 assert(e);assert.equal(e.reusesCanonicalItemId,undefined);assert(e.prerequisiteItemIds.some(id=>id.startsWith('word.n5.')));
 assert(itemMap.has(id));assert(sh.catalog.items.some(r=>cat.itemIds[r.index]===id));assert(taskMap.has('content.'+id+'.reading.context'));assert(a.objectives.some(o=>o.id==='obj.'+id+'.kana-structure-retrieval'));assert(runtimeObjectiveMap.has('obj.'+id+'.kana-structure-retrieval'));restored.push(id)}
assert.equal(restored.length,49);
const readingSystem=id=>taskMap.get('content.'+id+'.form.gloss').task.responseSpec.system;
assert.equal(readingSystem('word.n4.d10.41'),'hiragana');assert.deepEqual(itemMap.get('word.n4.d10.41').forms,['けしごむ']);
const refs=[...new Set(checked.map(t=>t.audioRef).filter(Boolean).concat(T.flatMap(x=>(x.row.turns??[]).map(t=>t.audioRef))))],med=json('src/course/media-catalog.json').resources,states={};
for(const ref of refs){const m=med.find(m=>m.id===ref);assert(m);states[m.status]=(states[m.status]??0)+1}
const tr=json('src/course/texts-runtime.generated.json');
for(const x of T){const rt=tr.passages.find(p=>p.id===x.row.id);assert(rt);for(const k of ['kind','lessonId'])assert.deepEqual(rt[k],x.row[k]);if(x.row.turns)assert.deepEqual(rt.turns.map(t=>({audioRef:t.audioRef,voiceId:t.voiceId})),x.row.turns.map(t=>({audioRef:t.audioRef,voiceId:t.voiceId})))}
const blobs=Object.fromEntries(['src/course/content-batches.generated.json','src/course/lesson-payloads/index.json','src/course/lesson-payloads/catalog-index.json','src/course/texts-runtime.generated.json','src/course/level-shards/N4.json','src/course/level-shards/manifest.json'].map(p=>[p,hash(show(p))]));
const result={population:{lexicon:lexFiles.reduce((n,f)=>n+json('src/content/lexicon/'+f).entries.length,0),grammar:gramFiles.reduce((n,f)=>n+json('src/content/grammar/'+f).patterns.length,0),texts:allTexts.length},sample:{lexicon:L.length,grammar:G.length,texts:T.length},manifestSha256:hash(manifest),tableManifestSha256:hash(tableManifest),sampleRowsSha256:hash(JSON.stringify(rows)+'\n'),tasksSha256:hash(JSON.stringify(checked)+'\n'),tasks:checked.length,byGroup,modes,payloadLessons:lessons.size,shardMatches,clozed,nonClozed:plain,revisedTasks:revised.length,revisedTaskIds:revised.map(t=>t.id),runtimeRevisionMissing:runtimeRevisionMissing.length,hydratedRevisionMissing:hydratedRevised.filter(t=>t.evidenceRevision===undefined).length,historicalRows,evidenceProbe:{legacy:evidenceProbes[0],markedRev2:{correct:withRev2.correct,total:withRev2.total,helped:withRev2.helped},eligibilityLegacy:eligibleFacts.independentRecall.length,eligibilityWithMetadata2:factsAfterMetadataOnly.independentRecall.length},annotationRows:d123.length,missingAnnotations:missingAnnotations.map(e=>e.id),restored:restored.length,restoredSelected:L.filter(x=>restored.includes(x.row.id)).map(x=>x.label),audioRefs:refs.length,audioStates:states,textRuntime:10,blobHashes:blobs};
console.log(JSON.stringify(result,null,2));

const matchSrc=show('src/course/session.ts').slice(show('src/course/session.ts').indexOf('export const normalise'),show('src/course/session.ts').indexOf('/** Revisión derivada')).replace(/^export /gm,'');
const matchers=compile(matchSrc,[],'return {matchesWrittenForm,matchesDeclaredAnswer};')();
assert(matchers.matchesWrittenForm(itemMap.get('word.n4.d10.41'),'けしごむ'));
const inflectedReadings={L03:'なおしました',L09:'ものがたっています',L11:'しらべます',L19:'もうします',L20:'すんでいます',L25:'あつまりました',L26:'こころづよかったです',L27:'なきました',L31:'みえます'};
for(const [label,answer]of Object.entries(inflectedReadings)){const x=L.find(x=>x.label===label),t=taskMap.get('content.'+x.row.id+'.reading.context').task;assert(x.row.examples[0].reading.includes(answer));assert.equal(matchers.matchesDeclaredAnswer(t,answer),false,label)}
const severe=new Set(historicalRows),moderate=new Set([...plain,'G13','G18','G20','G22','T03']),light=new Set(['G05','G11','T01','T09']);
assert.equal(new Set([...severe,...moderate,...light]).size,severe.size+moderate.size+light.size);
const severity=x=>severe.has(x.label)?'grave':moderate.has(x.label)?'moderado':light.has(x.label)?'leve':'ninguno';
const severityCounts={};
for(const group of ['L','G','T','all'])severityCounts[group]=rows.filter(x=>group==='all'||x.label[0]===group).reduce((a,x)=>{a[severity(x)]++;return a},{grave:0,moderado:0,leve:0,ninguno:0});
assert.deepEqual(severityCounts.all,{grave:35,moderado:14,leve:4,ninguno:17});
assert(rows.every(x=>x.row.status==='validado'&&x.row.review.status==='draft'));
console.log('severityCounts',JSON.stringify(severityCounts));
console.log('gravePercent',100*severe.size/rows.length);
console.log('tableManifest\n'+tableManifest);
console.log('manifest\n'+manifest);

assert.equal(revised.length,38);assert.equal(historicalRows.length,35);assert(historicalRows.every(Boolean));assert.equal(runtimeRevisionMissing.length,38);
assert.equal(hash(tableManifest),'7021ba644d3e2e1d5b01617be0da75a9b2692231fdf991610f368ccf8627c36d');
assert.equal(hash(JSON.stringify(rows)+'\n'),'50007f8dc4c5d6f7e7d7eba04db21caf61e4f8cb41db7e0778af7786d57c8e68');
assert.equal(hash(JSON.stringify(checked)+'\n'),'7b5c70332023893a2c4083ce15b8807355875ee7aec1314ce653b18326c44347');
assert.equal(severe.size<=3,false);
console.log('OK: SHA-only, muestra y contratos; G3 no cumple umbral.');

NODE
```

## 10. Cierre y alcance de los archivos

Único archivo nuevo de esta ronda: `docs/plan-maestro/auditoria-n4-reauditoria-2026-10-21-sol61-799143b.md`. No se editaron fuentes, tablas, derivados, estado, continuidad ni otros informes; no hubo commit.

HEAD inicial y al cierre de la verificación: `799143ba13c015a35dd74ca1a5530be0fc88008e`. Las fuentes de la auditoría permanecieron fijadas al SHA en todo momento.

El comando del apartado 9 terminó con salida 0; la verificación del documento confirmó 70 rótulos/identidades únicos, coincidencia con el manifiesto, la distribución 35/14/4/17 y los 36 hashes tabulares. `git status --short` conserva los seis archivos iniciales sin seguimiento y añade solo este informe. Sus huellas de control son:

| Informe preexistente sin seguimiento | SHA-256 preservado |
|---|---|
| `docs/plan-maestro/auditoria-n4-reauditoria-2026-10-21-sol61-126c3a6.md` | `98c7ba196f418610e5936cce21d6dd9bf326ca35ab6155c50dbd7d033b03cf10` |
| `docs/plan-maestro/auditoria-n4-reauditoria-2026-10-21-sol61-71d9434.md` | `fe7a699fbba9b9c4d5fe38a4cf17a8dced1716949af5ac5130691a28fc732b51` |
| `docs/plan-maestro/auditoria-n4-reauditoria-2026-10-21-sol61.md` | `589def266b13e78bba7d3e52ab8596cb596dff3f4333829956cb2a8dcd5d5b51` |
| `docs/plan-maestro/auditoria-n4.md` | `6021b8fde4cfd440caead5d1d20bcb7238ca2c6b710b318e9795923c5118de68` |
| `docs/plan-maestro/revision-argon-g1.md` | `0b505a9f8e82aac6e8957269586398883ab62822df3c31035b33fc4711c34fe3` |
| `docs/plan-maestro/revision-argon-plan-final.md` | `8c1c43ac3d92ae180e4e62601bf2cc5a35fb357fd3d47dd25102974b88b5ad83` |

**Siguiente acción propuesta, no ejecutada:** corregir H1/H2 en el flujo compartido y comprobar revisión por identidad hasta evidencia y elegibilidad; resolver consignas/aceptación en sus fuentes responsables, regenerar y reauditar un nuevo SHA inmutable con la misma muestra. Esta ronda no aporta evidencia para cerrar G3 ni abrir producción N3.

