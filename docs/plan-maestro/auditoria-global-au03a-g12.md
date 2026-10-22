# AU-03a — G1.2: validación, pool y métricas

**Fecha:** 2026-10-22, America/Lima. **Clase M**, auditoría focal independiente, modo NORMAL, sin goal ni agentes. **Selección comprobada:** `codex / gpt-6.1-sol`, `reasoningEffort=max`, `serviceTier=default`, catálogo T3 vivo; sustitución de R-GATE autorizada por el encargo/TR175. No es una revisión nueva de Argon.

**Dictamen: G1-J y G1-I NO RATIFICADOS íntegramente.** Se reproducen la cobertura de IDs, los conteos de la proyección actual y el pipeline común. Fallan la coherencia editorial multinivel y varios contratos de rechazo: etiquetas XML del pool, asociación de sentido/forma/lectura, JSON malformado, resolución léxica, alias, densidad y enseñanza previa. Un `--check` verde acredita paridad con la salida actual, no estos casos excluidos ni un baseline histórico externo. Las métricas de audio cuentan referencias declaradas; `n/a (0/0)` no acredita cobertura de los lemas sin referencia.

Se conservan completos los antecedentes [AU-01](auditoria-global-au01-g0.md), [AU-02](auditoria-global-au02-g11.md) y [A1 R1–R10](auditoria-n3-d01-d04-a219b96.md), sin correctivos ni respuestas nuevas aplicadas. **G0/G1.1 no íntegramente ratificados; identidad, linaje, compatibilidad y perf de AU-02 siguen fallidos. G4 NO APROBABLE y D05–D08 bloqueados.** Continuar este diagnóstico histórico no aprueba dependencias ni habilita producción. Siguiente encargo: AU-03b, **sin iniciarlo**.

## 1. Corte congelado, entorno y método

| Dato | Registro propio |
|---|---|
| Worktree / rama | `/home/chris/.t3/worktrees/shirube/t3-572be526` / `t3/auditoria-au03a-g1-g2` |
| HEAD inicial y producto auditado | `51554b1a4a31adc77d9fd9a5da7d09fc4a9ae147` |
| Árbol inicial / estado | `8a4334ba6f090ea8747f6ab334a5cbd218c88f4f`; `git status --porcelain=v1 -uall` vacío, congelado `2026-10-22T08:48:30Z` |
| Identidad de producto | `git diff --stat a219b96..HEAD`: solo seis documentos. `src`=`36cb2f5d0b63576356951fa4f3849eeea78f3eff`; `scripts`=`8d32f9ac82e982b68f312ae0992f9acd4008751a`; `prototipo-ui`=`2d82170034a3c45bd4728212d7e8b5279c2b85f0` |
| Raíz compartido | `/home/chris/Projects/shirube`: mismo HEAD inicial, cero cambios tracked y ocho informes no seguidos; rutas y SHA-256 en `T/initial.json`. No se copian/versionan, ni se hace merge/cherry-pick al raíz |
| Entorno | Linux `7.2.8-9-omarchy`, x86_64; Node `v26.8.2`, npm `11.19.1`, Vite `8.3.4` |
| Temporal | `T=/tmp/shirube-au03a-r4avjo5c`; `T/head` extraído con `git archive HEAD`, sin checkout del raíz |
| Selección T3 | `orchestrator_capabilities({search:"gpt-6.1-sol"})`: codex, Sol 6.1, max/default, `interactionMode=default`, `runtimeMode=full-access`. Thread de respaldo: `thread:delegated-task:command%3Amcp%3A36d0e3a2-7f9b-4fb0-b68d-702959067df8%3Adelegate-task%3Ashirube-global-au03a-g12-sol-51554b1-r1-20261022`; taskId público a cargo del padre |
| Cierre | Un único commit de cuatro documentos. HEAD/árbol/status finales se capturan tras el commit y se entregan al padre; no se escribe el SHA autorreferente dentro del informe |

Lecturas: AGENTS, estado, cabecera y entradas G1.2/G2 de continuidad; filas J1/J2/I, INV-03/06/10, D11/D13, EDIT/Q-01 y encargo AU-03a de la matriz; plan final, prompts, reglas, guía y protocolo de recursos; ejecuciones G1.2/G2, D11/D13 y fichas de contenido/contratos/audio pertinentes. AU-01, AU-02 y A1 se leyeron completos. Se siguieron schema, scripts, tablas, índices, payloads y consumidores; los temarios se consultaron por ID, sin releer todo el historial. Ponytail lite, depuración sistemática y verificación antes del cierre; ninguna implementación.

R-GATE original leído **por absoluta**, `/home/chris/Projects/shirube/docs/plan-maestro/revision-argon-g1.md`, SHA-256 `0b505a9f8e82aac6e8957269586398883ab62822df3c31035b33fc4711c34fe3`; permanece ajeno/no seguido. El intento Argon AU-01 R1 solo devolvió `Usage Limit Reached`, reset `3 days, 12 hours`; no produjo análisis, no se reintenta ni se usa `agy`. TR175 conserva su atribución local anterior; no se simula otra consulta ni se sustituye max por xhigh.

El worktree carece de `node_modules/`, `src/generated/` y audio ignorado: **preparación del checkout, no carencia probada del producto**. Se copiaron dependencias y los 259 derivados editoriales ya existentes del raíz a `T/head`, sin instalación/regeneración; lockfile idéntico y hashes registrados. Los 1.604 IDs de esos derivados se cotejaron directamente con los cinco volúmenes versionados y sus 258 capítulos. Solo para lecturas de disponibilidad, `T/head/public/course-audio` enlaza el directorio existente del raíz; no se escribe en él. No se certifica una generación histórica de los derivados ignorados ni se vuelven a verificar los 1.402 hashes físicos de AU-01.

**V** identifica una ejecución propia; **H12/H2** son declaraciones históricas en `193ba65`/`b990ee5`; **AU-01/AU-02/A1**, evidencia previa atribuida. Se inspeccionaron las ramas de escritura antes de ejecutar checks. `build-content-batches --check --self-check` escribe dos fixtures: se ejecutó exclusivamente en la copia temporal y se confirmó restauración byte a byte de artefacto y cover-plan (`dd88c6e2…` / `af8fa332…`). Los demás `--check` utilizados no escriben sus salidas. Ningún comando de producción se ejecuta en el worktree o raíz.

## 2. Reglas: dueño → consumidor → negativo → niveles

`S6` = fixtures sintéticas F/N5/N4/N3/N2/N1; `S7` añade T para disposición. Cambiar el campo de nivel de una fixture comprueba las ramas del contrato, **no currículo completo de N2/N1**. Las fixtures originales del validador son N5; las tres negativas de disposición originales parten de F. Esta ronda amplía el contraste fuera del repo, sin añadir guardias.

| Regla / resultado | Dueño y consumidor efectivo | Fixture propia / cobertura y límite |
|---|---|---|
| **verificado focal:** schema y enumeración multinivel | `schema.ts:271,365,447` → `validateContentBatchSet` → CLI/generador/build:ui | Schema 2 y nivel de entrada X rechazados S6; positivos S6. No prueba correspondencia lingüística de una banda |
| **verificado focal:** identidad/referencias locales | `schema.ts:550–629` → proyección de ítems, patrones y textos | Referencia desconocida, alias ausente e itemId de texto ajeno rechazados S6; el dueño del texto debe ser su patrón/lección |
| **verificado focal:** orden local y ciclos de tablas | `schema.ts:638–706` → aristas del generador → elegibilidad | Prerrequisito léxico en la misma lección y patrón autocíclico rechazados S6. Entre dominios sigue usando inserción alfabética; no es un baseline de Session |
| **verificado focal:** kana y estructura declarados | `resolveKanaPrerequisites`, `schema.ts:647` → generador/objetivos | Retirar soporte kana rechazado S6; fixture positiva del generador cubre yōon, sokuon y marca larga. No tokeniza japonés libre |
| **verificado focal:** fuentes/licencias/estados requeridos | `schema.ts:194,330,432,470` → planes/payloads/metadatos | Fecha imposible, licencia vacía y `revisado` con draft rechazados S6. No autentica autor, derechos, persona revisora ni uso |
| **verificado focal:** ejercicios gramaticales independientes mínimos | `schema.ts:398–423` → tareas de patrón | Retirar una de dos independientes rechazado S6. Dos registros no prueban independencia semántica |
| **fallido:** léxico resuelto contra pool | D11; CLI/schema/generador no consultan el pool | `lemma=龘龘龘`, lectura kana válida y ejemplo concordante aceptados y proyectados S6, sin excepción justificada; H05 |
| **fallido como garantía de objetivos:** alias | `schema.ts:665`, `build-content-batches.mjs:170` → canónico/repaso | Forma/lectura ajena rechazada S6; alias con sentido nuevo y reconocimiento no presente en canónico aceptado, N4 sintético. No demuestra error en los nueve aliases N4 actuales; H05 |
| **fallido parcialmente:** densidad por nivel | D13 → `build-content-batches.mjs:510–511` → lecciones/enseñanza | Máximos 8/10 aceptados y 9/11 rechazados S6; cuatro filas rechazadas; cinco aceptadas también N3/N2/N1. Tres patrones aceptados S6; H06 |
| **verificado focal:** disposición schema/IDs/refs/ciclos | `validateDisposition`, `check-global-course.mjs:13–43` → métricas/editorial | Originales duplicado/referencia/ciclo pasan; nuevos orden/estado/nivel/unidad ausente o desconocida/motivo/referencia/ciclo rechazados S7 |
| **fallido:** disposición ligada a la parte pertinente | `check-global-course.mjs:100–117`, generador de partes `:353–385` → catálogo/ruta | Existencia de unidad ajena aceptada por `validateDisposition` S7; **checker completo** acepta N3.01.2→unidad de vocales. N5 posee comprobación adicional; F/N4/N3/T carecen de esa equivalencia genérica; H01 |
| **verificado focal:** DAG de objetivos/modalidades | `check-global-course.mjs:119–135` → enseñanza/elegibilidad | Objetivo ausente, modalidad incorrecta y ciclo rechazados S6; 6.282 objetivos actuales pasan |
| **fallido parcialmente:** enseñanza anterior | `check-global-course.mjs:137–166` → índice docente/ruta | Orden `introduced` invertido, plan ausente y objetivo docente desconocido rechazados S6; proveedor sin introducción o recuperación independiente posterior aceptados S6; H07 |
| **verificado focal:** paridad tabla→artefacto→payload→shard | Generadores comunes/checkers → `catalog-runtime`, enseñanza, sesión, ruta/evidencia | `--check`, integración y 4.699 revisiones preservadas en 496 payloads. Comparan proyecciones del **mismo catálogo actual**, no 432 posiciones externas pre-N3 |
| **fallido:** parseo y selección CLI | `validate-content-batches.mjs:98–107,165–179` → validación por dominio | Texto N3 existente sustituido por `{` aceptado; dominio inexistente acepta 0/0/0. JSON léxico roto puede generar otros errores; no se afirma que todo archivo malformado pase; H04 |
| **verificado focal / fallido compuesto:** pool | `build-lexicon-pool.mjs` → candidatos/autoría; no consumidor automático en validador | Snapshot/hash/salida reproducidos; prioridad ichi1/news1/nf01/nf48 verdadera, nf49/ichi2/spec1 falsa. Etiquetas excluidas y compatibilidad por sentido fallan, H02/H03 |
| **pendiente compuesto:** audio/textos/abiertas | Tablas/`metrics.mjs` y global → informes/puertas | Conteos y requisitos estructurales contrastados; 0/0, ausencia de refs y voz/activo no equivalen a cobertura. Modelo/rúbrica, scoring, reproducción y UI se transfieren a AU-03b/c |
| **pendiente futuro:** diferidos de kanji | `kanji-deferrals.json` → global/metrics | Archivo vacío actual; global exige motivo, carácter de longitud uno y nivel. No hay fixture productiva de diferimiento ni prueba de selección útil N1; no se fuerza vocabulario para llenar el inventario |

Los auxiliares ejecutan **código dueño sin corregirlo**: imports Vite SSR de schema; extracción textual exacta de `buildProjection/sourceSnapshot/fixtureFiles`, `validateDisposition` y la sección de DAG/orden del checker. Se registran hashes de esas secciones. Las pruebas se hacen sobre clones en memoria; los dos negativos CLI/global completos alteran archivos solo bajo `T/head`, restaurados en `finally`. Los auxiliares dan **0 al caracterizar una aceptación indebida**; eso no es una aprobación del contrato.

## 3. Métricas actuales y denominadores

V-METRICS y V-GLOBAL coinciden en las cifras compartidas. Son conteos de objetos alcanzables en los payloads actuales; la etiqueta impresa «enseñados» **no demuestra estudio real ni que el contenido sea lingüísticamente correcto**.

| Nivel | Curriculares / repasos | Unidades | Pares lema/lectura | Kanji en formas | Patrones por ID | Lecturas / escuchas `texts` | Abiertas | Audio disponible / planned |
|---|---:|---:|---:|---:|---:|---:|---:|---:|
| F | 75 / 49 | 46 | 34 | 0 | 13 | 0 / 0 | 4 | 9 / 7 |
| N5 | 142 / 19 | 19 | 718 | 495 | 153 | 24 / 1 | 44 | 1.393 / 215 |
| N4 | 134 / 13 | 13 | 734 | 514 | 100 | 24 / 9 | 48 | 0 / 75 |
| N3 parcial | 60 / 4 | 4 | 451 | 439 | 28 | 8 / 4 | 16 | 0 / 24 |
| N2 | 0 / 0 | 0 | 0 | 0 | 0 | 0 / 0 | 0 | 0 / 0 |
| N1 | 0 / 0 | 0 | 0 | 0 | 0 | 0 / 0 | 0 | 0 / 0 |
| **Total deduplicado** | **411 / 85** | **82** | **1.678** | **858** | **294** | **56 / 14** | **112** | **1.402 / 321** |

Las tareas con `mode=independent` suman **12.006** (F 633/N5 4.307/N4 4.674/N3 2.392); esa etiqueta incluye abiertas sin calificación y no certifica recuperación. Por objetivo `listening-comprehension` hay **112/1.279/60/20/0/0** tareas independientes F→N1. Las que tienen `audioRef` directo son 112/1.276/39/8/0/0; las otras 3 N5/21 N4/12 N3 usan `textRef`. El contador impreso de escucha N5 omite esas tres de texts, H08. No se infiere disponibilidad de ninguna por tener referencia.

Kanji diferidos: **0 en cada nivel y total**. Los caracteres nuevos de las formas siguiendo F→N5→N4→N3 son 0/495/219/144: unión 858, no suma de los conteos de nivel. Es cobertura gráfica contextual, **no** reconocimiento independiente, escritura manual ni una lista oficial JLPT. N2/N1 vacíos siguen bloqueados por dependencias, no excluidos de la misión.

La atribución de nivel tiene dueños distintos: unidades/lecciones/abiertas usan índices de shard; léxico y gramática priorizan nivel de tabla por ID; texts usa su campo level. `ud.n5.d01.katakana-usos`, índice 54, pertenece al shard **F** por sus primeras referencias F, aunque la tabla y sus dos lecturas declaren N5; explica las cuatro abiertas F con cero passages etiquetados F. No son cuatro textos nuevos de Fundamentos. Es un límite de comparación entre columnas, pendiente de una clasificación unificada si el dueño la requiere, sin cambiar ahora datos ni el orden histórico.

Los pares se normalizan NFC y trim y se deduplican por `(form,reading)`, **sin sentido**. F+N5 tiene 750 únicos: 34+718−2; N4 añade 595 al global con 139 pares previos y N3 añade 333 con 118 previos. La suma de filas por nivel, 1.937, no es el total 1.678. No se obliga a convertir en alias una coincidencia que añade sentido/objetivo/kanji propio.

| Fuentes de tablas | Filas léxicas | Pares distintos en tablas | Aliases | Pares canónicos en payload del nivel | Patrones de tablas ID / cadena |
|---|---:|---:|---:|---:|---:|
| N5 | 700 | 689 | 11 | Se agregan a la base hasta 718 | 70 / 70 |
| N4 | 744 | 743 | 9 | 734; +595 netos globales | 96 / 96; con base N4, 100 IDs |
| N3 D01–D04 | 500 | 451 | 0 | 451; +333 netos globales | 28 / 27 |

N4: las 743 parejas de tablas incluyen 148 previas; nueve aliases dejan 139 coincidencias con objetivos propios entre las 734 del nivel. No se invalidan esos objetivos ni se reaudita su semántica; AU-05 recibe su disposición. N3: 49 repeticiones respecto a las 500 filas y 118 parejas previas, sin `reusesCanonicalItemId`; `決意` (`ketsui`/`ketsui-trayectoria`) y `事情` (`jijou`/`jijou-relaciones`) siguen duplicados dentro de D01, líneas 169/247 y 208/255. A1 R4 continúa pendiente por sentido/objetivo, **no por no alcanzar la cuota final N3 en este corte parcial**.

Los **294 patrones por ID** corresponden a **284 cadenas NFC distintas** globales; por nivel son 13/149/100/27/0/0 cadenas frente a 13/153/100/28/0/0 IDs. Igual cadena no prueba igual función; no se borran IDs para ajustar un número. Textos, tareas abiertas y recursos se cuentan por identidad, sin confundirlos con lemas o capítulos. El reparto N3 es cuatro abiertas por cada dominio producido; N2/N1 no tienen dominios productivos que puedan satisfacer su mínimo futuro.

Hay 1.944 filas léxicas, 20 aliases y 194 patrones de tablas; los **2.118 ítems generados** llegan al payload sin filas canónicas ausentes. V-BATCH proyecta 5.782 objetivos/306 lecciones desde tablas; el catálogo completo incorpora la base hasta 6.282 objetivos/496 lecciones. Las fuentes registran **1.680 filas/pasajes `validado/draft` y 528 `generado/draft`**. La métrica por sujetos deduplicados conserva **0/1.972 revisados por persona**; son denominadores distintos. Ninguna auditoría IA los eleva a `revisado`/`usado`.

### Disposición por ID, sin promoción editorial

| Banda | IDs | planned / partial / implemented / deferred en manifiesto | Partes proyectadas implemented (apariciones) | IDs planned con parte implemented |
|---|---:|---:|---:|---:|
| F | 138 | 97 / 33 / 8 / 0 | 23 | 0 |
| N5 | 156 | 0 / 0 / 156 / 0 | 206 | 0 |
| N4 | 244 | 2 / 242 / 0 / 0 | 240 | 0 |
| N3 | 270 | 269 / 1 / 0 / 0 | 54 | **53** |
| N2 | 324 | 324 / 0 / 0 / 0 | 0 | 0 |
| N1 | 312 | 312 / 0 / 0 / 0 | 0 | 0 |
| T | 160 | 157 / 3 / 0 / 0 | 29 | **26** |

La cobertura es **1.444 F–N1 + 160 T**, 1.604 IDs únicos, con totales 1.161 planned/279 partial/164 implemented/0 deferred. Las 206 partes N5 corresponden a 156 IDs por solapamiento entre unidades, no a 206 subtemas distintos. F tiene 2 partes planned/39 partial/23 implemented; N4 tiene 2 planned/2 partial/240 implemented. Sus dos partes planned sin enlace (`N4.03.6`, `N4.07.6`) concuerdan con su estado, **no se suman a R5**. Las selecciones N4 `partial-in-demo` tampoco se convierten en capítulos cubiertos por tener partes implementadas.

## 4. Hallazgos y correcciones PROPUESTAS, sin aplicar

### AU03a-H01 — Alta: equivalencia editorial solo protegida para N5

**Fuentes:** [checker global:100](../../scripts/check-global-course.mjs#L100), [generador:353](../../scripts/build-content-batches.mjs#L353), [manifiesto N3.01.2:5363](../../src/content/curriculum-disposition.json#L5363) y [T.01.5:12635](../../src/content/curriculum-disposition.json#L12635). **Contraejemplo actual:** R5 permanece en 53/54 N3, más 26/29 T planned sin unidad aunque tengan parte implementada. `N3.01.2` apunta en la proyección a `ud.n3.d01.identidad-relaciones`/`batch.n3.d01.l02`; el manifiesto dice planned/`[]`. T.01.5 proyecta `batch.n3.d01.l14` y sigue planned/`[]`.

**Negativo completo:** en copia, modificar únicamente la fila N3.01.2 a `implemented-in-demo`, `unitIds:["ud.fund.hiragana.vocales"]`; `node scripts/check-global-course.mjs` da **0**. La unidad existe, pero carece de esa parte. No basta con exigir lista no vacía. **Causa compartida:** `validateDisposition` comprueba existencia de unidad y el cruce parte↔fila posterior solo recorre N5; el generador calcula `implemented` con ≥2 tareas agregadas de una selección, sin certificar todos los objetivos del apartado. La guardia N5 tampoco prueba por sí sola correspondencia de cada objetivo con el subtema.

**PROPUESTA:** reconciliar estados/enlaces de las selecciones en la fuente dueña y contrastar parte, objetivo y tarea en todas las bandas/T, preservando `scope` y parciales. No promover automáticamente capítulos ni sustituir planned por implemented para obtener verde. La elección pedagógica exacta y la disposición de duplicados corresponden al responsable de contenido/AU-04/05/07.

### AU03a-H02 — Alta: etiquetas XML excluidas comparadas sin normalizar

**Fuentes:** [parser/filtros:23](../../scripts/build-lexicon-pool.mjs#L23), [conjuntos/usableSense:41](../../scripts/build-lexicon-pool.mjs#L41), [candidato 看護婦:22054](../../src/content/lexicon-pool.generated.json#L22054). El XML fijado guarda `<misc>&obs;</misc>` y `<ke_inf>&rK;</ke_inf>`. `tags()` devuelve esos textos; los Sets contienen `obs`/`rK`. La salida versionada se reproduce, pero conserva lo que el filtro declara excluir.

**Negativo aislado:** con el código exacto, `usableSense` acepta `&obs;` y `&arch;`; las mismas fixtures con `obs`/`arch` sin envoltura se rechazan. `allowedForms` conserva 古語 con `&rK;`, pero retira esa grafía con `rK`. Además, tanto `&name;` como `name` en misc se aceptan: el Set actual omite name y solo busca nombres en pos. No se encontraron candidatos actuales exclusivamente nominales en el cotejo focal; ese caso es sintético.

| Banda | Candidatos con name/arch/obs en el primer sentido no nominal seleccionado | Grafía/lectura con alguna marca excluida de forma |
|---|---:|---:|
| N4 | 1 | 197 |
| N3 | 4 | 692 |
| N2 | 1 | 548 |
| N1 | 71 | 2.045 |
| Total | **77** | **3.482** |

Las categorías pueden solaparse; no se suman como errores únicos ni como porcentaje de japonés incorrecto. Ejemplos verificables en la fuente local: `看護婦/かんごふ`, JMdict 1213870, primer sentido `&obs;`, N4; `精神病院/せいしんびょういん`, 1751220, `&obs;`, N3. No se hace aquí una decisión lingüística sobre si conviene enseñar una acepción histórica: se demuestra incumplimiento del filtro declarado.

**Causa:** tokens XML crudos frente a etiquetas canónicas; el cambio B2 de `b990ee5` amplió filtros sin una fixture con las entidades reales. **PROPUESTA:** normalizar entidades en el dueño del parseo y aplicar exclusiones por sentido/variante con contraejemplos del snapshot fijado, conservando fuente, prioridades y motivo de cualquier excepción. Recontar candidatos tras el correctivo; no cambiar ahora el pool ni declararlo aprobado por su determinismo.

### AU03a-H03 — Alta: sentido, forma y lectura no se validan como la misma combinación

**Fuente:** [allowedForms:54](../../scripts/build-lexicon-pool.mjs#L54). **Negativo:** entrada sintética con grafías 甲/乙, lectura こう y un único sentido restringido a 甲; `allowedForms` devuelve también **乙/こう**. Busca algún sentido aplicable a cualquier grafía y luego emite todas las grafías compatibles con `re_restr`. `usableSense` decide sobre otro sentido a nivel de entrada; no liga esa decisión a la pareja emitida. Los tags de prioridad y el máximo nivel de kanji también se agregan de todas las variantes de la entrada.

El cotejo local encuentra **68 candidatos** sin un sentido compatible con su grafía/lectura después de excluir name/arch/obs (N4 3/N3 9/N2 1/N1 55). Es un diagnóstico estructural con esas tres exclusiones, no un muestreo de traducciones, ni 68 casos adicionales a H02: hay solapamiento. No atribuye una glosa española equivocada al curso. La política exacta ante primer sentido excluido y sentido común posterior sigue necesitando decisión explícita; cambiar esa política sin registrar el criterio no es normalizar XML.

**PROPUESTA:** resolver elegibilidad por tupla forma/lectura/sentido, respetando `stagk/stagr/re_restr` y los tags de esa variante; conservar identificador de la decisión sin copiar glosas al pool. Revisar la asignación por máximo kanji de la **forma emitida**, separada de bandas comunitarias y heurísticas para kana. La extensión a todas las acepciones y la calidad de sentidos españoles se reservan a las auditorías de nivel.

### AU03a-H04 — Alta: JSON roto desaparece del conjunto que puede generar diagnósticos

**Fuentes:** [lectura CLI:98](../../scripts/validate-content-batches.mjs#L98), [filtrado:165](../../scripts/validate-content-batches.mjs#L165). **Negativo completo:** sustituir solo `src/content/texts/n3-d01-identidad-relaciones.json` por `{` en la copia; ejecutar `node scripts/validate-content-batches.mjs --domain n3-d01-identidad-relaciones`. Devuelve **0**, «1 léxicas, 1 gramaticales, 0 de textos». El archivo original se restauró por bytes.

**Causa compartida:** el error se guarda en `parseIssues`, pero `selectedFiles` se forma únicamente con JSON parseados; el filtro descarta precisamente el archivo roto. El schema no exige que todo dominio tenga tabla texts. Un dominio inexistente devuelve asimismo **0** y «0/0/0»; es aceptación vacía, no validación del dominio pedido. Este último comportamiento coincide con permitir directorios vacíos antes del primer lote, pero deja ambiguo el éxito de un `--domain` mal escrito.

**PROPUESTA:** conservar diagnósticos de parseo al seleccionar por ruta/alcance y distinguir selección explícita inexistente de catálogo aún vacío. Añadir el negativo de archivo existente roto y explicitar el comportamiento vacío. **Límite:** el generador posterior lee JSON directamente y puede fallar; no se afirma que el build completo acepte ese daño. El contrato standalone exigido por tramo sí da un falso verde.

### AU03a-H05 — Alta: el pipeline no ejecuta la resolución léxica de D11; alias solo por forma/lectura

**Fuentes:** [validador:512](../../src/content/schema.ts#L512), [alias:665](../../src/content/schema.ts#L665), [proyección:170](../../scripts/build-content-batches.mjs#L170). Ni schema, CLI ni generador cargan `lexicon-pool.generated.json`. La fuente declarada puede decir «cotejado» sin una comprobación que resuelva la pareja.

**Negativo S6:** en la fixture positiva cambiar el lema a `龘龘龘` y su ejemplo, manteniendo lectura kana, fuente y licencia válidas. Schema devuelve cero issues y `buildProjection` emite ese ítem aunque la pareja no exista en el pool ni haya excepción documentada. La coincidencia con el diccionario que exige D11 no se deduce de tener URL/fecha.

**Negativo de alias N4:** canónico sintético 家/いえ con objetivo de significado; fila alias con la misma forma/lectura, sentido nuevo declarado y reconocimiento de 家. Schema acepta; el generador omite sus nuevos objetivos. **Causa:** la igualdad formal es el único criterio automático de alias y el generador descarta la fila. No prueba error en los nueve aliases actuales ni obliga a fusionar los 118 pares N3 previos. Los 139 solapamientos N4 con objetivos propios deben conservarse.

**PROPUESTA:** hacer verificable la resolución/exceptuación en el dueño común y disponer reutilización por sentido y objetivo/modalidad, con reconocimiento preservado o reutilizado explícitamente. No añadir excepciones por palabra al evaluador ni inventar una revisión semántica automática. La originalidad de glosas/ejemplos y su adecuación siguen pendientes de revisión de nivel.

### AU03a-H06 — Media: guardia de densidad incompleta y divergente de D13

**Fuentes:** [D13](decisiones.md#d13--tamaño-de-lección-y-de-lote-por-nivel-n4n1), [generador:508](../../scripts/build-content-batches.mjs#L508). Metas editoriales: N4 5–7 lemas, N3+ 8–10, gramática 1–2, integración 2 pasajes + 3 audios. D13 permite una guardia más amplia de N5/N4 4–8 ítems/8–18 tareas y N3+ 6–10/12–24; no se confunden esas dos escalas.

La implementación acepta **5–8 o 5–10 filas**, sin contar lemas únicos, patrones máximos ni tareas máximas. Cinco filas N3/N2/N1 pasan, incluso por debajo del margen de seis; tres patrones pasan S6. El otro borde tampoco coincide: cuatro filas se rechazan aunque D13 las tolera en N5/N4. No se aplica silenciosamente el «5–8/5–10» sugerido por R-GATE por encima de la decisión vigente.

En datos actuales las lecciones léxicas N4 cumplen la meta de filas (96×7 y 12×6); N3 cumple 42×8, 16×9 y 2×10. Eso no acredita lemas distintos por lección ni longitud máxima de tareas. Las 108 lecciones léxicas proyectadas de tablas N4 tienen 32–59 tareas; las 60 N3, 40–73; todos superan el máximo de tareas declarado por D13. Ejemplo `batch.n4.d01.l01`: ocho ítems de payload (incluye soporte), **56 tareas**, con siete filas léxicas. No se usa velocidad/minutos del alumno para reinterpretarlo.

**PROPUESTA:** reconciliar qué cuenta cada límite y cuál es una lección de integración, y aplicar en el dueño común los márgenes aprobados por tipo/nivel, con evidencia de objetivos y oportunidades independientes. No recortar tareas, umbrales ni dividir IDs para fabricar un verde. No existe comprobación común suficiente de 2 pasajes+3 audios ni mínimos de abiertas por dominio N3/N2/N1; su reparto actual se contó, su contenido se reserva a AU-03b y niveles.

### AU03a-H07 — Alta: el verde de orden permite prerrequisito sin introducción y omite independent-recall

**Fuente:** [checker:137](../../scripts/check-global-course.mjs#L137). **Negativos S6:** A es un objetivo existente, prerrequisito `introduced` de B; si ninguna etapa introduce A, falta su posición y la condición `if (prerequisitePosition && currentPosition)` lo omite. Si el requisito es `independent-recall`, un proveedor posterior pasa porque se hace `continue` para esa relación. Sí se rechazan referencia desconocida, ciclo, modalidad errónea, orden introduced invertido, plan ausente y objetivo docente desconocido.

**Causa compartida:** existencia de objetivo y orden de sus introducciones presentes se tratan como garantía de enseñanza/recuperación anterior; no son equivalentes. La impresión «411 planes con orden revisado» describe ese subconjunto. Se conserva AU-01 H01 de 90 vínculos/40 pares: **no se repite su simulación ni se da por corregido**.

**PROPUESTA:** contrastar existencia y precedencia del proveedor requerido por relación/modalidad, sin cambiar `lessons[]` histórico; conservar por separado simulación de elegibilidad, orden docente y baseline Session. Los casos de textos/kana/kanji previamente enseñados más allá de referencias declaradas se transfieren a AU-03b/AU-04/05.

### AU03a-H08 — Media / pendiente: candidatos y refs no son cobertura nueva o disponible

**Fuentes:** [pool:46](../../scripts/build-lexicon-pool.mjs#L46), [métricas:99](../../scripts/metrics.mjs#L99), [métricas audio:236](../../scripts/metrics.mjs#L236). El pool es único internamente por pareja en N4–N1, pero no deduplica contra F+N5: **537** candidatos actuales ya están en sus 750 pares (N4 276/N3 130/N2 58/N1 73). Son candidatos, no 39.079 lemas nuevos enseñados. La exclusión del catálogo previo que menciona D11 no se implementa en ese artefacto; tampoco se debe borrar un objetivo nuevo legítimo por una coincidencia formal.

Léxico N4/N3: **0 filas con audioRef** tanto en lema como en ejemplos, frente a 744/500 filas de fuente y 734/451 pares canónicos del nivel. Sus métricas léxicas muestran honestamente `n/a (0/0)`, pero la contabilización de refs no mide la cobertura exigible sobre todos los lemas. Los ejemplos N4 0/39/39 y N3 0/8/8 y los texts N4 0/36/36 y N3 0/16/16 son **100 % contabilizados como planned**, no disponibles. Los 614/1.678 lemas con teaching-audio disponible (36,6 %) sí tienen un denominador global distinto.

Además, `metrics.mjs:258` exige `task.audioRef` para contar escucha y publica solo N5: imprime 1.276, frente a **1.279** por objetivo/modalidad al incluir las tres `text.task.n5.d12.directions-dialogue.{south-exit,different-sides,which-exit}` con `textRef`. Las cifras actuales N4 60 y N3 20 tampoco equivalen a sus 39/8 referencias directas. El umbral N5 ≥36 no cambia de resultado; sí queda incompleto el contador con su etiqueta actual. El cotejo es estructural, no una nueva prueba de reproducción.

**PROPUESTA:** conservar métricas de candidatos, pares por sentido/objetivo y activos disponibles separadas; contrastar requisitos esperados frente a refs ausentes, y documentar desvíos netos por nivel. No convertir 0/0 en 100 %, ni exigir al parcial N3 cuotas finales, ni equiparar available a licencia/pronunciación revisada. La decisión usable/fallback AU-01 H03 sigue pendiente; esta auditoría no la rebaja.

## 5. Pool: procedencia, prioridades y límites de licencia

V-POOL recompone sin escritura exactamente **N4 5.187/N3 11.373/N2 7.272/N1 15.247**, total **39.079 parejas únicas**. Fuentes efectivamente consumidas: OpenJLPT relationships, `jmdict-candidatos.json/byCharacter` y NG directo. La salida atribuye 3.633 candidatos a OpenJLPT, 1.588 a enlaces kanji, 32.579 a frecuencia/kanji y 1.279 a kana/frecuencia. El origen es la ruta elegida al deduplicar, no una valoración de calidad.

| Fuente local | Integridad y atribución contrastadas |
|---|---|
| OpenJLPT v0.3.0, commit `0d1d3410bec90bd4098a7c72de820543cb4f707c` | relationships SHA-256 `b202cf9fcd565a3cfe11000889ccfabdd8a2b1b863f3e58e4f8fe1724a729655`, manifiesto/NOTICE/LICENSE locales; etiqueta `CC BY-SA 4.0` |
| JMdict NG, creado 2026-10-11, versión 1.10 | gzip SHA-256 `52dc0f9bbac4d55dd2b06cb4d4479d453e265e1cd22becd5231079381cbf2b94`; manifiesto con procedencia EDRDG, atribución y licencia/URL |
| Enlaces JMdict para kanji | Hash almacenado `750ccec9708738b90ddc614134be647e408ab9287bac73df1b22876d56ce8f4a` es del JSON reserializado, coincide; **no** hash literal del archivo formateado (`a3044f8c…`). No es fallo de integridad. Su campo license es explicación de derivación, no identificador legal nuevo |

Prioridad verificada en código/fixture: `ichi1`, `news1`, `nf01`…`nf48`; orden prioritario antes de comparación japonesa de palabra/lectura. Determinismo corroborado **en este entorno y snapshots fijados**; no se prueba estabilidad entre versiones de ICU/Node. Bandas OpenJLPT son comunitarias; bandas directas se infieren del máximo kanji de entrada y, para kana, nf/ichi/news. Son heurísticas de candidatos, no frecuencias CEJC/BCCWJ ni clasificación oficial del JLPT. La prioridad agregada de una entrada puede no corresponder a cada variante, H03.

Overrides: 段→階段/かいだん (1203090, fuente N5), 腹→空腹/くうふく (1246000, N1), 矢→矢印/やじるし (1537770, N2). El script verifica enlace JMdict y los declara como **reemplazos de ejemplo contextual**, no elimina universalmente las otras palabras del pool ni prueba enseñanza. No se fuerzan kanji raros/antropónimos para llenar una cuota; el registro de diferidos vacío es estado actual, no cierre de N1.

Se comprobaron los siete campos de candidato (`word,reading,band,jmdictId,priorityTags,priority,source`), sin glosas/sentidos copiados. No hay rutas versionadas con nombre CEJC/BCCWJ; el barrido de menciones del árbol y fuentes identifica políticas/referencias de investigación y un texto de exclusión en `material-kanji.py`, no datos/rankings de esos corpus en producto. El barrido de copy «lista oficial JLPT»/equivalente encontró negaciones, políticas y declaraciones de banda editorial, sin afirmación positiva en ese alcance. Es inspección del snapshot y procedencia declarada, no certificación de todo texto posible ni asesoría legal.

**Límite legal:** se contrastan los manifiestos/NOTICE/licencias locales fijados; no se revalidan hoy términos externos, reutilización futura de activos, comercialización ni cadenas de derechos completas. No se necesitó browsing ni se descargaron datos. La veracidad lingüística de las glosas españolas/originalidad de todos los ejemplos no se deduce de esos metadatos.

## 6. R-GATE: hallazgo → respuesta/commit → check → hueco restante

| Hallazgo original | Respuesta localizada | Comprobación propia | Disposición al corte |
|---|---|---|---|
| **B1**, solo N5/rango/CLI/texts | `193ba65` deja los huecos que describe EXT; `b990ee5` amplía `ContentLevel`, validación texts y flags, y máximo 8/10. Cambios posteriores de proyección en `799143b`, `488fd3c`, `2e5d95b` | V-TABLES/V-BATCH y S6 aceptan niveles/máximos; paridad actual pasa | **fallido compuesto**: H04/H05/H06/H07; mínimo/gramática/tareas/selección vacía/semántica no quedan cubiertos. No se ratifica retrospectivamente H12 |
| **B2**, pool insuficiente/solo OpenJLPT/filtros por entrada | `b990ee5` añade enlaces/directo NG y criterios por sentido/forma; V-POOL compara la salida vigente byte a byte | 39.079 candidatos y hashes/prioridad/overrides verificados | **fallido compuesto**, H02/H03/H08. Alcanzar cantidad candidata no prueba filtrado ni lemas nuevos; no hay fixture negativa equivalente en el checker del pool |
| **C3**, discrepancias de métricas/audio/disposición | `b990ee5` amplía `metrics.mjs` y global; corrige atribución por nivel, lectura de payloads y unidades/razones | V-METRICS/V-GLOBAL coinciden en 1.678/294; F conserva 9 audios disponibles; 1.604 IDs válidos | **parcialmente verificado; no cerrado**: H01, H08, dos agregadores internos y pendientes semánticos. Reproducibilidad no acredita cobertura enseñada; current vs current no es baseline externo |
| B3/C1/C4/C5/C6 y O1/O2 | H2 dice aplicados; AU-01/AU-02 conservan sus límites | En AU-03a solo estructura de tablas, conteos y paridad; no examen completo de esos contratos | **pendiente AU-03b/c**: simulador/abiertas, enseñanza de textos, voces/transcript, contenido previo, reproducción/accesibilidad/UI y límites históricos |
| B4/C2 e identidad/linaje/compatibilidad | AU-02 contrasta respuesta `b990ee5`, método frío y negativos | **No se repiten** perf, 20k, bancos, perfiles ni benchmarks | **fallido**, según AU-02 H01–H04; no absuelto por estas comprobaciones |

La respuesta H2 «aplicados B1–B4/C1–C6» es una declaración histórica contrastada por cambios concretos, no evidencia de todos los rechazos necesarios. Ninguna propuesta de este informe está aplicada.

## 7. Ejecuciones propias, códigos y huellas

Comandos ejecutados el **2026-10-22**; la batería focal se inició 08:51:33–08:52:39 UTC (03:51–03:52 Lima), con negativos posteriores en la misma ronda. `T` es abreviatura documental; cada cwd/argumento consta en `checks.json`/`cli-negatives.json`. Los wrappers registran el **código del proceso hijo**, sin ocultar un 1 bajo un wrapper verde.

| ID | Cwd / comando exacto | Código | Resultado y alcance |
|---|---|---:|---|
| V-TABLES | `T/head`: `node scripts/validate-content-batches.mjs` | 0 | 28 tablas léxicas/28 gramaticales/28 texts; fixtures originales N5 y schema actuales |
| V-POOL | `T/head`: `node scripts/build-lexicon-pool.mjs --check` | 0 | Salida exacta 39.079 candidatos; no prueba H02/H03 |
| V-BATCH | `T/head`: `node scripts/build-content-batches.mjs --check --self-check` | 0 | 2.118 ítems/5.782 objetivos/306 lecciones; fixture de integración/restauración; sin escritura productiva |
| V-PAYGEN | `T/head`: `node scripts/generate-lesson-payloads.mjs --check` | 0 | 496 IDs/payloads, 498 archivos actuales, índices fuentes/requisitos coherentes |
| V-PAYLOAD | `T/head`: `node scripts/check-lesson-payloads.mjs` | 0 | Integridad y 4.699 revisiones a través de fuente/runtime/payload/hidratación; baseline histórico no probado |
| V-SHARDS | `T/head`: `node scripts/generate-level-shards.mjs --check` | 0 | Proyecciones actuales exactas; seis shards presentes. Sin repetir auditoría completa de hidratación AU-02 |
| V-METRICS | `T/head`: `node scripts/metrics.mjs` | 0 | Tabla §3, 0 % humano, sin `dist` atribuible: entrada no medida |
| V-GLOBAL | `T/head`: `node scripts/check-global-course.mjs` | 0 | 1.444+160, 6.282 objetivos, 411 planes; tres negativas originales. H01/H07 explican el alcance del verde |
| V-STATIC | worktree: `python T/audit-static.py` | 0 | Conteos tablas/disposición/IDs y densidad; lectura de proyección y temarios, sin generarlos |
| V-SUPP | worktree: `python T/audit-supplement.py` | 0 | Pares netos, aliases, hashes/fuentes, barrido corpus y linaje de IDs actuales |
| V-CONTRACT | worktree: `node T/audit-contracts.mjs` | 0 | 109 casos: 84 rechazos esperados y 25 aceptaciones caracterizadas (incluye controles positivos), S6 y alias N4; no aprobación de todas ellas |
| V-NEG-GLOBAL | worktree: `node T/audit-global-negatives.mjs` | 0 | 111 casos: 92 rechazos y 19 aceptaciones de las secciones dueñas, S6/S7; no 19 ejecuciones del checker completo |
| V-POOL-NEG | worktree: `node T/audit-pool.mjs` | 0 | Parseo/filtros exactos, prioridad, variantes y cotejo de §4; caracteres/etiquetas en memoria |
| N-CLI-TEXT-PARSE | `T/head`: `node scripts/validate-content-batches.mjs --domain n3-d01-identidad-relaciones`, JSON texts temporalmente `{` | **0 indebido** | 1/1/0 y sin error de parseo; restaurado |
| N-GLOBAL-ALIEN-UNIT | `T/head`: `node scripts/check-global-course.mjs`, fila N3.01.2 enlazada temporalmente a vocales | **0 indebido** | Checker completo acepta unidad ajena; restaurado |
| N-CLI-UNKNOWN-DOMAIN | `T/head`: `node scripts/validate-content-batches.mjs --domain au03a-no-existe` | 0 | Selección vacía aceptada; no valida el dominio solicitado |
| V-HIST | worktree: `git diff 193ba65..b990ee5 -- scripts/build-lexicon-pool.mjs scripts/metrics.mjs scripts/check-global-course.mjs \| head -200`; `git blame -L 506,515 scripts/build-content-batches.mjs` | 0 | Respuesta/causa de B1/B2/C3, sin ejecutar ni reconstruir un build histórico |

Los conteos suplementarios de cadenas de patrón/tareas por lección y el barrido de frases JLPT se hicieron con Python stdlib, leyendo los mismos payloads y archivos tracked, sin código de producto nuevo. Para kanji se conserva el contrato Unicode Han de los scripts dueños; los conteos por caracteres de fuente/asignación editorial no se convierten en reconocimiento. Un primer auxiliar suplementario incluyó doce formas F sin lectura y dio 46 en lugar de 34; se corrigió **solo el auxiliar** para excluir parejas incompletas como exige la métrica dueña. No es un cambio ni fallo de producto. Los hashes siguientes corresponden a las salidas finales.

| Artefacto temporal | SHA-256 |
|---|---|
| `checks.json` | `c587c5feec1c6a87d0f4c80f59c492dd04e19dabdd965853f2569033d179afde` |
| `static-counts.json` | `6b68ebd46b15d737debc7563ff33c34f496e4ab391005d7b2911b8c94470bacf` |
| `supplement.json` | `2aaf76d8c42ebe4b9b785bac4da303965df43f773e5f5cc219b77928b424c65e` |
| `pool-audit.json` | `e3c27cfc6fe3e7e95485771fb790e0cc6755f1030c7d9fd4d178286cc4df5c4f` |
| `contract-negatives.json` | `821355d259904c7daea5cc1fa2653b41f333973a821df99b4209c00be0b61f3b` |
| `global-negatives.json` | `e1ee45568b27461ab5776c7ed66d903b169932d3f7136c15d29150a7414c3201` |
| `cli-negatives.json` | `3ef9e959be8000f6d240f5a4755b8c4ef82018de5d032bbd167cfe3a7d9a14fd` |

La extracción de generador tiene SHA-256 `c190697277740905a9526152eeae0006fee0bd6e7aec685eb66d12b8c56019e2`; parser de pool `2428344361c27c9ed07719e82cc2ebb53686ee4556955727eabc1eff9b6eea3f`; reglas de pool `8de8db835e2346dea3e7a83ca871df6a113de8b7683cc3faa78acb9e21d2cc59`. No se corrigen esas secciones al importarlas. Algoritmos y contraejemplos quedan descritos arriba: las huellas identifican ejecuciones, no sustituyen evidencia ni dependen exclusivamente de que sobreviva `/tmp`.

## 8. Disposición por ID y transferencia

| ID contrastado | Clasificación y alcance AU-03a |
|---|---|
| AG-G1-J1 | **fallido**, H01/H04/H07. Cobertura de IDs y rechazos de referencias/ciclos verificados focalmente; equivalencia editorial y proveedores anteriores no satisfechos |
| AG-G1-J2 | **pendiente compuesto**: conteos reproducidos por nivel/total; límites de sentido/objetivo, audio sin ref, diferidos futuros y cobertura lingüística no se elevan por paridad |
| AG-G1-I / AG-DEC-D11 | **fallido compuesto**, H02/H03/H05/H08; snapshots, determinismo local, prioridades y overrides verificados; fuentes/licencias declaradas contrastadas con sus límites |
| AG-INV-03 | **pendiente compuesto**: linaje actual tabla→derivados/payload/shards verificado; autoría global, semántica de aliases y compatibilidad histórica no ratificadas |
| AG-INV-06 | **pendiente global; verificado focal** el barrido de procedencia/copy del snapshot sin datos/rankings CEJC/BCCWJ ni afirmación positiva de lista oficial en ese alcance. No certificación universal/legal ni UI completa |
| AG-INV-10 | **pendiente compuesto**: metadatos requeridos y fuentes responsables localizados; densidad contradictoria y alias sin disposición suficiente; temas/atajos/foco pertenecen a AU-03c |
| AG-DEC-D13 / AG-D13-01 | **fallido en aplicación de las reglas**, H06; densidad de filas N4/N3 actual conforme a metas no absuelve mínimos/máximos/tareas y tipos no comprobados |
| AG-EDIT-01 | **fallido** en coherencia N3/T, H01; 1.604 disposiciones y parciales F/N4 preservados, sin promoción editorial |
| AG-Q-01 | **fallido como garantía común**, H02/H03/H05/H07; fuentes/campos/ciclos no prueban pareja JMdict, aceptación, originalidad ni enseñanza semántica. R8 A1 conserva sus tres contraejemplos sin remuestreo |
| AG-G1-12 | **fallido compuesto**; B1/B2/C3 parcialmente atendidos, AU-02 sigue fallido y AU-03b/c pendientes. H12/H2 se conservan históricos; no cierre G1.2 |
| Nuevos correctivos, contenido, medios, producción, revisión humana/uso | **no aplicable a esta entrega** por exclusión expresa; las obligaciones de producto y niveles futuros siguen **bloqueadas por sus dependencias**, nunca fuera del plan |

**Omitidos expresamente:** builds general/UI, typecheck general, generadores sin check, nueva síntesis/recodificación, Docker/VOICEVOX, descargas/browsing, perfiles reales, configuración persistente, nuevos benchmarks/20k, simulaciones F→N3 y QA de navegador. No hubo cambio de UI/código y esta auditoría documental no reproduce la QA histórica. Tampoco se hace revisión lingüística completa ni muestreo nuevo de niveles. No se alteran guardias, baselines, políticas, umbrales, tablas, fichas ni medios.

**Transferencias concretas:** AU-03b recibe B3/C1/C4/C5 y parte de C6: contrato de texts/abiertas/audio, enseñanza efectiva, modelo/rúbrica, exclusiones de scoring/repaso, turnos/voces, créditos y puertas de disponibilidad; AU-01 H01–H04 y AU-02 H03/H04 siguen abiertos. AU-03c recibe UI/teclado/accesibilidad y resto de C6/O1/O2. AU-04/05/07 deben disponer sentido/objetivo, cobertura/aliases y errores semánticos de A1 en sus niveles, sin convertir selección en capítulo cubierto. Los correctivos H01–H08 requieren encargo separado del coordinador y posterior reauditoría.

**Cierre documental comprobado (2026-10-22):** cuatro archivos autorizados, **90 IDs** conservados y **12 filas contrastadas** modificadas solo en evidencia/clasificación/siguiente acción; contratos, dueños y dependencias intactos. **50 enlaces/anchors** nuevos o de líneas modificadas válidos; una línea nueva de continuidad; estado de 76 líneas; `git diff --check` **0**. Los **1.916 archivos tracked iniciales fuera de la whitelist**, los **1.919 de la copia temporal restaurada**, los **ocho informes ajenos** y los **259 derivados editoriales del raíz** conservan SHA-256. Registro `T/docs-verification.json`; se repite al preparar el commit. HEAD/árbol/status finales se entregan con el commit. **No se cierra ninguna etapa ni se inicia AU-03b.**
