# AU-02 — G1.1: datos, perfiles, cola y rendimiento

**Fecha:** 2026-10-22, America/Lima. **Clase M:** auditoría focal independiente, modo NORMAL, sin goal, delegación ni cambios de producto. **Selección real:** `codex / gpt-6.1-sol`, `reasoningEffort=max`, `serviceTier=default`; catálogo T3 consultado en esta ronda. No es la selección xhigh de AU-01/R-PLAN ni un análisis nuevo de Argon.

**Dictamen: G1.1 NO RATIFICADA íntegramente en el corte actual.** Se verifican focalmente hidratación completa, APIs síncronas, mapas, tamaños de shards, límites/roundtrip de almacenamiento y contrato de cola diaria. Fallan compatibilidad posicional y rendimiento; dos negativos adicionales revelan atribución de evidencia a un objetivo ajeno y reescritura de un prefijo confirmado por el atajo de linaje. Las guardias verdes no cubren esos casos. La entrada del build actual y el perfil histórico exacto de 376 B quedan pendientes de corroboración. No se corrige nada ni se habilita producción.

Se incorpora [AU-01 completo](auditoria-global-au01-g0.md), recibido en **`1f2d7f47840a1f8f3ff67dd7f0b8c1d5be6044f6`**: G0 **no íntegramente ratificado**, H01–H04 abiertos con su alcance. Se conserva [A1 N3 completo](auditoria-n3-d01-d04-a219b96.md): R1 solo dos arreglos puntuales; R2/R5/R8/R9 siguen abiertos. **G4 NO APROBABLE, D05–D08 bloqueados.** Continuar la auditoría histórica G1.2 no aprueba G0, G1, G4 ni sus dependencias.

## 1. Procedencia, entorno y conservación

| Dato | Registro de esta ronda |
|---|---|
| Worktree propio / rama | `/home/chris/.t3/worktrees/shirube/t3-1ca6ce94` / `t3/audit-au02-g11-contracts` |
| HEAD inicial y corte auditado | `1f2d7f47840a1f8f3ff67dd7f0b8c1d5be6044f6` |
| Árbol inicial | `6ac7612253972a498745087d60ae94dfb5492723` |
| Estado inicial | `git status --short --untracked-files=all`: vacío |
| Base de compatibilidad obligatoria | **`2e5d95b8a489c3aa0c1ed768cc8038d95fb11a90`**, 432 posiciones pre-N3; no se sustituye por las 162/288 de G0 |
| Cortes históricos auxiliares | G1.1: `ec23df3c6fad98626f6bfed2dad684ade380bfe5`; pre-G1: `d46f997e41f30e064d2518338a13b3e65030591c` |
| Producto en el corte | Igual a `a219b96`: `git diff --name-only a219b96..HEAD` solo enumera cinco documentos; árboles `src`=`36cb2f5d0b63576356951fa4f3849eeea78f3eff`, `scripts`=`8d32f9ac82e982b68f312ae0992f9acd4008751a`, `prototipo-ui`=`2d82170034a3c45bd4728212d7e8b5279c2b85f0` |
| Entorno | Linux `7.2.8-9-omarchy`, x86_64; Node `v26.8.2`, npm `11.19.1`, Vite `8.3.4`; zona America/Lima |
| Identidad T3 | El catálogo expone el thread de respaldo `thread:delegated-task:command%3Amcp%3A36d0e3a2-7f9b-4fb0-b68d-702959067df8%3Adelegate-task%3Ashirube-global-au02-g11-sol-1f2d7f4-r1-20261022`. El taskId público no se expone a este hijo: lo conserva el padre; no se inventa a partir del thread |
| Cierre Git | Un único commit con este informe, matriz, estado y una línea de continuidad. HEAD/árbol finales se obtienen después del commit y se entregan al padre, fuera del documento para evitar autorreferencia. La comprobación final exige estado limpio, mismos tres árboles de producto y ocho informes ajenos intactos |

El raíz `/home/chris/Projects/shirube` comenzó también en `1f2d7f4`, sin cambios tracked y con **ocho informes no seguidos**. Sus rutas y SHA-256 quedaron en `/tmp/shirube-au02-icy_hrn9/initial.json`; no se copiaron, versionaron ni modificaron. No se hace merge/cherry-pick al raíz.

**Cuota y sustitución:** AU-01 R1 Argon devolvió únicamente `Usage Limit Reached` / `reset in 3 days, 12 hours`; no produjo dictamen. No se reintenta Argon, `agy` ni otra selección. La sustitución R-GATE con Sol 6.1 **max** está autorizada por el encargo y TR175 (conversación Antigravity `8e2e6b8d-df3b-4d16-822f-fc1ca7cda45c`, `step_index175`, SHA-256 del contenido `a52bee678ad5010a3b3cf6ac684828be4d05d4a5cc68194213eaae28ca8a3e25`, conservado en la matriz/AU-01). No se presenta una consulta nueva de Antigravity.

Fuentes leídas: AGENTS, estado; cabecera y entradas G1.1/G1.2/G2 pertinentes de continuidad; matriz/encargo AU-02; plan final, prompts de planificación y ejecución, reglas; guía de modificaciones y protocolo de recursos; D10; fichas PERF-01, DAT-01, Repasos y evidencia, y su índice. AU-01/A1 completos. Antecedente externo R-GATE leído por ruta absoluta, sin copiarlo: `/home/chris/Projects/shirube/docs/plan-maestro/revision-argon-g1.md`, SHA-256 **`0b505a9f8e82aac6e8957269586398883ab62822df3c31035b33fc4711c34fe3`**. Se aplican Ponytail lite, depuración sistemática y verificación antes del cierre; solo investigación de causas y propuestas, sin implementación.

### Preparación aislada y límites

El worktree carecía de `node_modules/` y `src/generated/` ignorados: preparación de checkout, **no defecto probado del producto**. Se extrajeron con `git archive` HEAD, pre-N3, G1.1 y pre-G1 bajo `/tmp/shirube-au02-icy_hrn9/{head,preN3,g1,preG1}`. Se copiaron dependencias y `src/generated/` ya existentes del raíz, sin instalación, descargas ni regeneración. Los cuatro lockfiles son idénticos. Los derivados editoriales ignorados se identifican como copia actual; no se afirma haber reproducido su generación histórica.

Todas las sesiones/perfiles son fixtures explícitos en memoria o `fake-indexeddb` de procesos Node separados. No se abren perfiles reales, IndexedDB del navegador, puertos de UI ni preferencias persistentes. Los scripts propios y logs quedan en ese temporal; sus algoritmos, valores y contraejemplos esenciales se conservan aquí, sin depender solo de `/tmp` ni de los registros previos de A1.

**H** = declaración histórica leída; **V** = ejecución/lectura propia; **AU-01/A1** = evidencia anterior atribuida. Un código 0 verifica únicamente lo que representa su fixture.

## 2. Requisitos: resultado, dueño y consumidor

| ID | Historia y recorrido de datos | Resultado AU-02 |
|---|---|---|
| AG-G1-A1 | [D10](decisiones.md#d10--carga-por-nivel-level-shards-para-el-curso-completo-fn1); [`course-shards.ts`](../../src/course/course-shards.ts#L1) → `catalog-runtime`, `teaching-index`, medios/requisitos → `session` y `profile-store.bootstrap`. `main.tsx` difiere el módulo completo de app; sus imports estáticos hidratan los seis shards antes de ejecutar bootstrap/decoder. | **verificado focal**: paridad completa con cuatro proyecciones dueñas en HEAD y pre-N3; seis negativos impiden importar el perfil ante entradas incompletas. Las funciones de ruta/Inicio/elegibilidad/repasos/sesión siguen síncronas. N2/N1 tienen shards presentes de 140 B, **no contenido curricular completo**. La partición correcta no absuelve A3. |
| AG-G1-A2 | [`generate-level-shards.mjs:118`](../../scripts/generate-level-shards.mjs#L118), [`check-budget.mjs`](../../scripts/check-budget.mjs#L1); compresión separada de entrada estática, shards y arranque de datos. | **pendiente compuesto**: tamaños de shards/arranque verificados (tabla §3); entrada HEAD no corroborable con artefacto atribuible y sin nuevo build autorizado. H1 69.144 B permanece histórico. No se suma el app dinámico al concepto de entrada estática ni se cuenta como medición actual. |
| AG-G1-A3 / AG-INV-02 | Tablas → orden alfabético del generador → `contentBatch.lessons/objectives` → catálogo y bancos → posición guardada Session v1. | **fallido**: V-COMP compara **432/432** posiciones y **81/81** bancos. 144 posiciones desplazadas; global con 2.363 posiciones antiguas alteradas. Sesión 288 y repaso 1988 cambian tarea/ítem; cursor docente rechazado. Además H04 viola append-only. |
| AG-G1-B | Mapas de `catalog-runtime`, `route`, `overview`, `eligibility`, `reviews`, `evidence`, `session`; [`check-perf.mjs`](../../scripts/check-perf.mjs#L1). | **fallido**: mapas localizados/consumidos, pero V-PERF HEAD **168,5 >150 ms**, código 1. Pre-N3 **149,2 ms**, código 0, margen estrecho y una corrida por corte. H1/H12 usaban benchmark caliente y estadístico incorrecto, corregidos después en `b990ee5`; sus cifras no equivalen al benchmark actual. |
| AG-G1-C | [`profile-contract.json`](../../src/learning/profile-contract.json#L17), `profile-store`/backup → IndexedDB y UI `use-profile-session`. | **fallido compuesto**: cinco perfiles, límites, 20k, CAS, presentaciones, backups y legado estructural pasan focalmente; **H04 permite reescribir un intento confirmado**. Fixture nueva ejecutada con código pre-G1 conserva ProfileState/Session íntegros al leerlos hoy. El perfil histórico exacto 376 B no está disponible como fixture aislada; queda H, no se busca en datos reales. H01/H03 impiden afirmar compatibilidad/integridad general. |
| AG-G1-F | [`review-policy.json`](../../src/course/review-policy.json#L4) → [`reviews.ts:234`](../../src/course/reviews.ts#L234) → colas/selección y sesión. | **verificado focal del contrato API**: tope 25 configurable, cambio a 7 sin modificar las otras cuatro listas; 35 due/35 mixedDue y listas voluntarias >25 no se truncan en guardia de 26.311 eventos. Legacy: 2.016 available/2.016 mixedAvailable, 25 daily, orden curricular y sin fechas inventadas. No absuelve la persistencia del banco completo H01. |
| AG-INV-09 | `session.independent/evaluateAttempt` → `learningFacts`, `reviews`, `evidence`, Inicio/ruta. | **fallido** por H03: intento de lectura de あ atribuido a producción escrita de いえ; pasa decoder/guardado/backup y aporta 1/1, 100 % a modalidad ajena. Es previo a G1. Ayuda/corrección, redirección, primeras respuestas, revisión del estímulo y reloj regresivo pasan sus negativos existentes. El barrido de todas las modalidades/consumidores sigue pendiente para AU-03. |
| AG-DEC-D10 | Hidratación/API/mapas/presupuestos/compatibilidad como contrato compuesto. | **fallido** por A3/B y garantías de datos; hidratación verificada y presupuesto parcialmente verificado no elevan el compuesto. `<120 ms` de hidratación es supuesto de D10, no nueva puerta impuesta ni medición hecha aquí. |
| AG-G1-11 | Salida G1.1 + perfil anterior y fichas; H1 en [ejecución G1](ejecucion-g1.md). | **fallido en garantía actual; cierre histórico no ratificado íntegramente**. Las fichas existen; no se editan porque esta auditoría no cambia capacidades. Build y QA antiguos no se repiten ni se presentan como nuevos. |
| Producción, revisión humana/uso, correcciones y cierre global | Fuera del encargo de AU-02. | **no aplicable como entregable de esta ronda**; las obligaciones futuras siguen **bloqueadas por sus dependencias**, no excluidas de G0–G8. Siguiente: AU-03a, auditoría histórica G1.2. |

Los índices públicos `itemById`, `objectiveById`, `lessonById`, `lessonIndexById`, `taskByLessonAndId`, `unitById` se construyen en `catalog-runtime.ts:105,174,216–219`. `route.ts:56–80` agrupa hechos/intentos por objetivo y snapshot; `overview.ts:13–18` posee dueño introductor; `eligibility.ts:25–64` indexa presentados/recuperados; `reviews.ts:58–135` agrupa bancos y observaciones; `evidence.ts:50–60` deduplica primeras respuestas y estadísticas; `session.ts:204–208` usa mapas para validar tareas. La existencia de Maps no prueba coste constante del recorrido completo ni validez del dato al que apuntan.

## 3. Peso e hidratación: medición propia frente a historia

V-SIZE ejecuta `gzipSync` de Node sobre los **bytes de los JSON versionados**, sin invocar generadores. Incluye manifiesto y seis shards en arranque; cada techo de shard excluye el manifiesto, como su guardia dueña. Límites intactos: entrada **204.800 B**, shard **153.600 B**, arranque **1,2 × 1.048.576 B**.

| Corte | F | N5 | N4 | N3 | N2 | N1 | Manifiesto | Suma arranque B gzip |
|---|---:|---:|---:|---:|---:|---:|---:|---:|
| G1.1 / ec23df3 | 38.062 | 149.043 | 1.553 | 162 | 162 | 161 | 32.264 | **221.407** |
| Pre-N3 / 2e5d95b | 32.049 | 134.088 | 74.220 | 140 | 140 | 140 | 51.774 | **292.551** |
| HEAD / 1f2d7f4 | 32.051 | 134.072 | 74.208 | 38.431 | 140 | 140 | 59.413 | **338.455** |

Se reproduce la cifra histórica H1 de shards/arranque, **no su build**. HEAD cumple ambos techos de datos. La paridad V-SNAP coteja todas las filas por posición contra `lesson-payloads/catalog-index.json`, todos los planes de enseñanza por índice de lección, todos los medios y todos los requisitos/notas. En enseñanza se compara por índice, porque el hidratador ordena los planes y omite `schema` del contenedor; comparar literalmente ese envoltorio/orden de autoría fue un error inicial del auxiliar, corregido **solo en `/tmp`**, sin atribuirlo al producto. Los intentos iniciales del auxiliar dieron 1 y quedan excluidos del dictamen técnico; V-SNAP final da 0/0.

V-NEG altera únicamente la entrada JSON suministrada por un plugin Vite en memoria: nivel incorrecto, lección ausente, índice duplicado, plan docente ausente, medio ausente y requisito de unidad ausente. Los **seis** bloquean el import de `profile-store.ts`, antes de poder invocar bootstrap. No se modifica ningún shard en disco.

Hay un `dist/.vite/manifest.json` ignorado en el raíz, mtime **2026-10-22T00:30:49.663Z**: su grafo estático suma **69.126 B** y el cierre estático del módulo dinámico `inicio-cero.tsx` suma **441.362 B**. **No existe vínculo de procedencia observado a HEAD/insumos del build**; no se usa mtime para inventarlo. Son lecturas de un artefacto local sin atribución actual, no un nuevo aprobado de presupuesto. Entrada, módulo dinámico y JSON de arranque tienen ámbitos/solapamientos distintos: no se suman como si fueran cargas independientes. Sin nuevo build ni artefacto identificado, la entrada HEAD permanece pendiente.

## 4. Hallazgos y propuestas, sin correctivos

### AU02-H01 — Bloqueante: posición antigua conserva bytes y cambia significado

**Contrato:** AG-G1-A3, AG-INV-02, D10 y DAT-01. **Causa trazada:** [`build-content-batches.mjs:31`](../../scripts/build-content-batches.mjs#L31) ordena archivos alfabéticamente; el Map de dominios conserva esa inserción y el bucle de `:163` produce `n3` antes de `n4`. [`catalog.ts:288`](../../src/course/catalog.ts#L288) y el ensamblado posterior consumen ese arreglo, mientras [`review-catalog.ts:79`](../../src/course/review-catalog.ts#L79) deriva el banco global desde el orden de objetivos. El decoder [`session.ts:210`](../../src/course/session.ts#L210) interpreta el `lessonIndex` persistido contra el arreglo actual. La ruta pedagógica `learningPathLessonIds` es una estructura distinta; ordenarla por niveles no restaura estas posiciones.

**V-COMP, base exacta 2e5d95b → HEAD:**

- 432 posiciones comparadas; **144 distintas**, desde 288 hasta 431; todos los IDs anteriores existen. `batch.n4.d01.l01` va de **288 a 352**; el último ID antiguo, `review.unit.ud.n4.d12.deferencia-integracion`, de 431 a 495.
- **81 bancos previos comparados**: 80 preservan íntegro su prefijo; `review.all-introduced` pasa de 4.351 a 5.529 tareas, con **2.363 posiciones previas diferentes**, primera en **1988**. Cero tareas antiguas ausentes.
- Por ID estable, cero cambios en los 1.947 ítems anteriores, 5.092 objetivos, identidades de tareas anteriores y planes docentes. Un cotejo adicional de registros **completos** por ID en los 432 payloads confirma cero cambios en 20.922 tareas (incluidas consignas/respuestas), 5.893 apariciones de ítems y 13.852 apariciones de objetivos; esas apariciones se cuentan por payload, no como ítems/objetivos únicos. Los arreglos de ítems/objetivos tienen respectivamente 924/2.391 posiciones desplazadas; aquí no se demuestra otro cursor persistido por esos índices. No se convierten esos conteos en pérdidas de IDs.

```text
Session v1 legacy: lessonIndex=288, taskIndex=0, phase=practice,
answer="borrador legado", helpUsed=true, sin presentations/cursor docente.
Antes: batch.n4.d01.l01 / content.word.n4.d01.anzen.meaning.guided / 安全・あんぜん
Ahora: batch.n3.d01.l01 / content.word.n3.d01.shinseki.meaning.guided / 親戚・しんせき
decodeSession: acepta; JSON anterior === JSON posterior; conserva borrador/ayuda.
Con introStepId="teach.batch.n4.d01.l01.lexicon.1": TypeError: Invalid teaching cursor.

Repaso legacy sin reviewTaskIds, taskIndex=1988:
Antes: review.all.obj.word.n4.d01.anzen.lexical-meaning-retrieval / 安全
Ahora: review.all.obj.word.n3.d01.shinseki.lexical-meaning-retrieval / 親戚
decodeSession: acepta con los mismos bytes y el borrador aplicado a otra pregunta.
```

**Corrección PROPUESTA:** restaurar el **prefijo completo de 432 posiciones** y todos los prefijos de bancos previos; anexar lo nuevo con una fuente responsable de orden histórico, separada de la ruta pedagógica. Proteger tareas/ítems/estado/cursores con fixtures serializados desde la base exacta. **No** reemplazar baseline, excluir objetivos nuevos para hacer verde una guardia ni introducir una migración que legitime el desplazamiento. Es la propuesta A1 aún sin aplicar, corroborada de nuevo con alcance completo.

### AU02-H02 — Alta: Maps presentes, presupuesto de operaciones incumplido

**Fuente:** [`check-perf.mjs:84–99`](../../scripts/check-perf.mjs#L84). Se inspeccionó antes de ejecutarlo; se corrió **una vez por corte**, secuencialmente y sin otras pruebas propias concurrentes. Cada corrida usa sus cinco muestras internas; no se repite para buscar un verde. Fixture real: 10.000 ítems, 1.400 lecciones, 20.000 intentos, snapshot nuevo por muestra, mediana en índice 2. No controla toda la carga del sistema ni representa hardware universal.

| Corte / procedencia | Ruta | Inicio | Repaso | Total mediano / código |
|---|---:|---:|---:|---|
| HEAD, V-PERF | 128,8 | 4,9 | 34,9 | **168,5 ms / 1** |
| Pre-N3 exacto, V-PERF | 105,8 | 11,5 | 32,0 | **149,2 ms / 0** |
| a219b96, A1 anterior | — | — | — | 169,9 ms / 1, no reejecutado en aquel worktree |
| 86b18b8, A1 anterior | — | — | — | 173,9 ms / 1, no reejecutado aquí |

Totales HEAD de esta ronda: **229,0; 173,6; 163,6; 168,5; 161,8 ms**. La guardia no imprime sus cinco muestras cuando pasa; para pre-N3 se conserva el resumen que sí emitió, sin inventar muestras.

**Causa y alcance:** benchmark y módulos medidos `catalog-runtime/route/overview/eligibility/reviews/session/evidence` son byte a byte iguales entre pre-N3 y HEAD. Cambian los datos/grafo; al rellenar a 1.400 lecciones la carga pasa de **21.890 a 27.252 tareas** (catálogo sin relleno: 20.922→26.348). `route.ts:125–175` proyecta todas las lecciones y bancos; `eligibility.ts:153–187` evalúa tareas y prerrequisitos. Ruta concentra el mayor tiempo de la mediana. **Inferencia acotada:** mayor trabajo de datos con el mismo código es consistente con la diferencia; no se identifica una función exclusiva ni causalidad estadística definitiva sin perfil CPU/experimento controlado. Esta corrida pre-N3 pasa por solo 0,8 ms: no demuestra estabilidad de aquel corte ni un build aprobado. A1 sigue probando fallo anterior al correctivo; ahora hay comparación focal pre-N3, no una afirmación de que el fallo fuera anterior a N3.

**Corrección PROPUESTA:** localizar el coste de proyección/eligibilidad de bancos y reutilizar trabajo por snapshot/objetivo conservando todas las tareas y sus reglas. Verificar el mismo benchmark frío tras una corrección autorizada y conservar 150 ms. La inicialización de módulos y una distribución real de intentos de todo el curso no están incluidas en ese presupuesto; no extrapolar el verde de una fixture a ellas.

### AU02-H03 — Alta: objetivo ajeno aceptado y evidencia en modalidad equivocada

**Fuentes:** [`session.ts:248–257`](../../src/course/session.ts#L248) comprueba lesson/task/item/kind/mode, pero del `objectiveId` explícito solo exige string; [`eligibility.ts:52–54`](../../src/course/eligibility.ts#L52), [`evidence.ts:53–64`](../../src/course/evidence.ts#L53) y `reviews.ts:131` prefieren ese campo cuando existe. `profile-store.decodeState` y backup delegan en el mismo decoder.

**Negativo mínimo V-ATTR:** crear con `recordAnswer` un acierto independiente `independent.reading.kana.a`, ítem `kana.a`, respuesta `a`; cambiar **solo** `attempt.objectiveId` de `obj.kana.a.kana-decoding` a `obj.word.ie.written-form-production` (ítem `word.ie`, modalidad `written-production`). Se acepta, guarda y exporta/restaura sin pérdida de bytes. `learningFacts` afirma recuperación escrita de いえ y `evidenceForObjectives` muestra **1 correcto / 1 total = 100 %** para ese objetivo, sin haber hecho su tarea. El assert de rechazo da **1**. El mismo caso pasa por decoder/backup en **pre-G1 d46f997**: defecto anterior a G1, **no regresión nueva atribuida a N3**.

No se afirma que la UI produzca ordinariamente ese evento ni que haya datos reales afectados: se demuestra que la frontera de validación acepta una relación incoherente y los consumidores la creen. Las guardias de ayuda, reloj y revisión de estímulo no cubren este contrato de identidad.

**Corrección PROPUESTA:** validar la correspondencia del objetivo explícito con la tarea resuelta antes de aceptar un evento; conservar la compatibilidad de eventos antiguos sin ese campo, sin reescribirlos ni asignarles otra habilidad. Hacer que los consumidores compartan esa identidad comprobada y añadir el negativo lectura→escritura. Sin nuevo formato de Session ni migración para legitimar incoherencias.

### AU02-H04 — Alta / bloquea integridad append-only: linaje de referencias mutables

**Fuentes:** [`session.ts:19–36`](../../src/course/session.ts#L19), [`profile-store.ts:75–78`](../../src/learning/profile-store.ts#L75) y [`profile-store.ts:356–365`](../../src/learning/profile-store.ts#L356). `latestSavedAttempts` retiene las referencias entregadas al llamante; `appendAttempt` comparte los objetos del prefijo y el atajo `attemptListExtends` solo verifica identidad/ascendencia/longitud. Eso no prueba que el contenido confirmado siga intacto.

**V-LINEAGE-NEG:** guardar primer intento con `answer="a"` (revisión 1); mutar **esa referencia pública devuelta** a `answer="prefijo confirmado alterado"`; anexar el segundo intento usando `nextTask`/`recordAnswer`; guardar con la revisión correcta. En HEAD, linaje **true**, escritura aceptada, revisión **2** y primer intento persistido con el texto alterado. En pre-G1 el mismo flujo se rechaza con «no puede borrar, reordenar ni modificar…», revisión **1**, respuesta `a` intacta. El control negativo da **0 pre-G1 / 1 HEAD**.

`git show b990ee5 -- src/course/session.ts src/learning/profile-store.ts` sitúa la incorporación del atajo/caché en la remediación previa a G2, después del cierre declarado G1.1. Los casos de ramas hermanas y arrays externos cambiados sí devuelven `undefined` y se rechazan por comparación de contenido; **eso no cubre una raíz registrada cuyo contenido se mutó**. No se afirma una mutación observada en React ni un incidente real; la garantía pública append-only no resiste este caso.

**Corrección PROPUESTA:** proteger la evidencia del prefijo confirmado de referencias mutables (inmutabilidad efectiva o huella verificada contra una raíz conservada) y permitir el atajo solo mientras esa garantía sea cierta. Mantener rechazo de ramas externas/hermanas, CAS y presentaciones, con el negativo anterior y sin degradar la comparación amortizada a una confianza en longitud. No implementado aquí.

### AU02-H05 — Media: verdes con cobertura histórica/negativa incompleta

| Guardia / evidencia | Hueco comprobado y efecto |
|---|---|
| `check-n5-communication-batch.mjs:25–38` | Excluye todos los objetivos `contentBatches` al reconstruir el prefijo y congela solo 110 lecciones; no compara las 432 posiciones pre-N3 ni el prefijo global N4. No detecta H01. |
| Payloads/shards y source vs runtime | Ambos derivan del mismo catálogo ya reordenado; la paridad interna comprobada por V-SNAP no es baseline externo. AU-01 preservó 162/288 de otra base; no contradice H01. |
| `check-course-reviews.mjs:34`, `check-review-session.mjs:10–23` | Primeros dos IDs review conservados, selección actual por taskId y roundtrip actual no prueban cursor legacy sin `reviewTaskIds` en posición 1988. |
| `check-profile-storage.mjs:30–43,148–182` | Legacy se fabrica con `freshSession` actual; 20k/CAS/append externos/presentaciones no prueban H03 ni la mutación de raíz registrada H04. V-PROFILE, V-ATTR y V-LINEAGE cubren esas brechas fuera del repositorio; no se integran guardias nuevas. |
| `check-perf` de ec23df3/193ba65 | Reutiliza el mismo snapshot tras calentamiento y toma `[1]` de cinco. H1 146,2/H12 41,8 son históricos bajo ese método. C2 corrige método en b990ee5; no ratificar retrospectivamente la salida fría con sus cifras. |

**Corrección PROPUESTA:** encargar guardias con baseline pre-N3 completo y negativos de identidad/linaje, manteniendo las comparaciones actuales como pruebas internas distintas. No cambiar el baseline ni retirar objetivos para acomodar un verde. Este informe identifica fallos de cobertura; no supone correcciones aplicadas.

## 5. Perfiles y cola: positivos, negativos y consumidores

V-PROFILES ejecuta la guardia existente con fake-indexeddb: aislamiento, cinco perfiles activos, archivado/reactivación, CAS, checksum alterado sin escritura, rescate bruto separado no importable, ausencia/piloto concurrente conservados, cero `deleteDatabase` productivos, presentaciones append-only, checkpoints/buffer/ayudas, backup idempotente, legado sin añadir `presentations` y **20.000 eventos adicionales al prefijo** restaurados por igualdad estructural. V-RSESSION conserva 20.000 eventos exactos sin reescritura y comprueba colas parciales/pausa/feedback. Son positivos reales de esta ronda; no un aprobado de H01/H03/H04.

V-PROFILE-EXTRA crea una fixture **nueva con el código pre-G1**: ProfileState 1 de **1.507 B**, Session v1 de **1.332 B**, dos intentos, una presentación y un checkpoint. Se inyecta únicamente en fake-indexeddb del proceso HEAD: bootstrap devuelve el estado completo idéntico byte a byte (SHA-256 `70595d69323245f620f3307a8b680ea7f7a2ade1354292cc3f9c1aea267b689e`); backup antiguo restaura la misma sesión. No es el perfil real histórico de 376 B/hash `400da374…`, cuya reproducción queda pendiente. Ningún cambio de `ProfileState.schemaVersion` ni `Session.version` es necesario para este caso válido.

El mismo auxiliar confirma: descendiente normal admitido; rama hermana registrada y array externo con prefijo modificado rechazados sin alterar el estado confirmado; **33.554.432 B** de sesión guardados/leídos, **+1 B** rechazado y revisión intacta. Exportación compacta de esa sesión: **33.555.041 B**, sin truncar; importación de **67.108.865 B** rechazada antes de escribir. No se afirma que dos fuentes legacy arbitrariamente grandes puedan caber junto con toda sesión de 32 MiB: el límite total sigue siendo 64 MiB y el exportador debe rechazar el exceso, nunca truncarlo. Evicción/cuota física del navegador no se reproduce en fake-indexeddb.

V-REV ejecuta 26.311 eventos sintéticos: 20.000 envíos sin calificación, 6.276 recuperaciones base y 35 fallos. Las cuatro colas completas se conservan; el tope solo afecta `dailyQueue`. El negativo de revisión de estímulo, apoyo/corrección, omisión, redirección, reloj regresivo, prerrequisito no presentado y published/draft demuestra reglas distintas de un simple recuento. V-QUEUE añade cambio de límite a 7 y rechazo de 0/−1/1,5/NaN, y coteja el desempate legacy contra el rango completo de `learningPathLessonIds`, sin inventar fechas/exposiciones/eventos/intervalos. Solo cambia el objeto de política importado en memoria del proceso temporal.

**Consumidores:** `review-hub.tsx:13–14` abre `mixedDue/mixedAvailable` o listas de unidad; `inicio-cero.tsx` entrega sus `taskIds` a `openLesson` y el perfil guarda la selección. Una cola parcial por IDs resiste la inserción, pero el cursor completo legacy por índice no, H01. `rg -n dailyQueue src prototipo-ui` muestra el dato definido en el read-model y **sin consumidor de vista actual**. El criterio G1-F verificado es añadir la cola a la API; no se afirma que la UI ya ofrezca un recorrido diario limitado. No se impone en esta auditoría un contrato UI nuevo ni se recortan las listas completas que consume.

## 6. R-GATE original: disposición acotada, sin aprobación por prosa

| Antecedente | Aplicación localizada / prueba pertinente G1.1 | Disposición |
|---|---|---|
| B4, prefijos y exportación | b990ee5 añade linaje/caché y JSON compacto; lectura del diff + V-PROFILES/V-PROFILE-EXTRA verifican descendientes, ramas externas y límites. La comparación completa de commit al exportar sigue recorriendo el snapshot (`isProfileStateCommitted`), sin benchmark de exportación en esta ronda. | **parcialmente comprobado; no cerrado** por H04. No todo guardado es O(1): decoder/serialización/IndexedDB y fallback recorren datos. El exportador compacto está verificado, sin prometer que fuentes ilimitadas quepan. |
| C2, benchmark frío/mediana y lookup de introducción | b990ee5 cambia a `iterSession` nuevo y mediana `[2]`; `overview.ts` usa Map introductor; V-PERF ejecuta ese método. | **corrección del método verificada; prestación actual fallida**, H02. No subir límite ni reciclar H1/H12. |
| O1, import estático/derivación de nivel | Import estático de seis shards sigue dentro del módulo de app diferido; V-SNAP/V-NEG prueban integridad. `route.ts` aún deriva nivel desde partes. | **opcional pendiente**, no defecto automático de hidratación ni aprobación del peso de entrada. Parte UI para AU-03c. |
| B1/B2 y C3 | Multinivel/densidad/validador por dominio, pool y métricas/disposición. A1 R5 sigue vigente. | **pendiente AU-03a**; no se ejecutan pool/generadores/validadores para aprobarlos aquí. |
| B3 y C1 | Simulador/open-response y sincronía entre enseñanza/payload de textos; AU-01 H04 conserva discrepancia de reutilización del snapshot. V-SNAP solo prueba paridad de las proyecciones completas, no modelo/rúbrica ni orden léxico de cada texto. | **pendiente AU-03a/b**; no aprobado por H2 «aplicados». |
| C4/C5 | Turnos y contenido ya enseñado. AU-01 H01–H03 y seis escuchas N5 omitidas siguen con su atribución temporal. | **pendiente AU-03b y AU-04**; no nueva muestra lingüística/audio en AU-02. |
| C6 / O2 | Accesibilidad/idioma/reproductor y cabeceras históricas de ejecución. | **pendiente AU-03b/c**. Leer `ejecucion-g1.md` como corte histórico, no como estado general; no se reescribe el documento fuera de propiedad. |

## 7. Registro de ejecuciones propias y reproducibilidad

Todas las ejecuciones técnicas son del **2026-10-22** (reproducciones Node 03:19–03:30 Lima y cotejos documentales/de payload posteriores), con el entorno de §1. `T=/tmp/shirube-au02-icy_hrn9` es abreviatura documental, no variable de sistema. Los auxiliares se inspeccionaron/escribieron antes de ejecutarse; no ejecutan generadores ni builds. Cada fila refiere al comando Node y su **código propio**, aunque el wrapper Python registrara después el resultado con código 0.

| ID | Cwd / comando | Código | Resultado esencial |
|---|---|---:|---|
| V-PERF | `T/head`: `node scripts/check-perf.mjs`; `T/preN3`: mismo comando | **1 / 0** | 168,5 /149,2 ms; una corrida por corte, cinco muestras internas |
| V-PROFILES | `T/head`: `node scripts/check-profile-storage.mjs` | 0 | Cinco perfiles, 20k/backup, CAS, legado, presentaciones, raw; límites H03/H04 |
| V-REV | `T/head`: `node scripts/check-course-reviews.mjs` | 0 | 6.282 objetivos; 82 bancos unitarios + uno global; 11.128 tareas generadas; caso 26.311 eventos |
| V-RSESSION | `T/head`: `node scripts/check-review-session.mjs` | 0 | Selección parcial y 20.000 eventos exactos, sin pérdida |
| V-EVID | `T/head`: `node scripts/check-unit-evidence.mjs` | 0 | Ayuda/corrección/redirección, primera respuesta, revisión, reloj, objetivos distintos y no mutación; no cubre H03 |
| V-SNAP | `T/preN3` y `T/head`: `node T/audit-snapshot.mjs <preN3\|head> T/<corte>-snapshot.json` | 0 / 0 | Catálogo fuente/runtime y cuatro proyecciones completas coinciden; 432/496 lecciones |
| V-COMP | `T/head`: `node T/audit-compare.mjs --strict` | **1** | 144 posiciones y 2.363 tareas del prefijo global desplazadas; snapshots interpretados |
| V-PAY-FULL | Python stdlib mediante `python3 - <<'PY'`: leer los 432 pares de payloads por lessonId, indexar cada campo tasks/items/objectives por ID y comparar sus objetos completos | 0 | 20.922 tareas/5.893 apariciones de ítems/13.852 de objetivos; cero diferencias por ID |
| V-SIZE | `node T/audit-budget.mjs` | 0 | gzip de bytes versionados G1/pre-N3/HEAD y lectura de dist sin atribución |
| V-NEG | `T/head`: `node T/audit-shard-negative.mjs` | 0 | Seis entradas dañadas rechazadas antes de bootstrap |
| V-PROFILE-EXTRA | `T/preG1`: `node T/audit-profile-extra.mjs produce`; `T/head`: mismo auxiliar `verify` | 0 / 0 | Estado antiguo sintético idéntico, ramas externas, 32 MiB exactos y exceso; backup compacto |
| V-QUEUE | `T/head`: `node T/audit-review-extra.mjs --strict` | **1** | Todos los asserts de cola pasan; falla al exigir rechazo de objetivo ajeno, H03. No se etiqueta el comando completo como verde |
| V-ATTR | `T/preG1`: `node T/audit-evidence-negative.mjs preG1`; `T/head`: mismo auxiliar `head --strict` | 0 / **1** | Observación antigua del defecto / assert actual de rechazo falla; persistencia y backup corroborados |
| V-LINEAGE-NEG | `T/preG1` / `T/head`: `node T/audit-lineage-negative.mjs <corte>` | 0 / **1** | Prefijo mutado rechazado antes de G1 y aceptado actualmente |
| V-HIST | `git show ec23df3:…`, `git show b990ee5 -- …`, `git diff 2e5d95b..HEAD -- …` | 0 | Método histórico C2/B4 y cambio de linaje/backup; código medido idéntico pre-N3/HEAD |

Algoritmos de los auxiliares: `audit-snapshot` importa mediante Vite SSR, coteja cada fila/registro dueño, recoge todas las identidades y lee cada payload por ID; `audit-compare` recorre las 432 posiciones y los 81 bancos completos, compara objetos por ID y decodifica los estados antiguos con el engine HEAD. `audit-review-extra` construye legacy sin fechas, ordena candidatos por rango curricular/índice de banco y compara las cuatro listas completas antes/después del cambio de límite. Los negativos de atribución/linaje hacen exactamente los cambios de campo descritos en H03/H04 y comprueban el estado guardado, no solo la salida de una función. Son fixtures temporales, **no guardias nuevas del producto**.

### Huellas de esta ronda

| Artefacto en T | SHA-256 |
|---|---|
| `preN3-snapshot.json` | `4563a7218dc757ee062f8f06f91b8a64639a9edf1b8f65a1ee32569e10b03a46` |
| `head-snapshot.json` | `27c855a5ef8a9faf1d1cd5a9ccb35cdb87e4aa1ff6d2773cc7775a136c413f5c` |
| `compatibility.json` | `f7c9ae5e75181f42b25e8cb19c9a6a17260a1650da1162333b0d848e1aecc0fd` |
| `payload-full-compatibility.json` | `e0ba8295fe6e878fcd02e4ad693fc8d2d5f7201d50926bd30cb292def1eb8287` |
| `budget.json` | `0e25426c50a68405a9ad69cd53a58547e297cc4c0e446bd1173f478b34b9959e` |
| `profile-extra.json` | `aa1b5d5c4971396db2a7ed38c2316c88b707407b3590ef82533415a0c37401f0` |
| `shard-negatives.json` | `67461803d82c4d60bdd956f76591e9cd0d592229a624691e60ed3e49c547e880` |
| `lineage-negative-head.json` | `a7689a74759ece2abd7f9e8b0e81399298ea5ca1d1e1ae3ce6806678861c4da7` |
| `evidence-negative-head.json` | `20276a93d5a9683fbcef864301edd18ace5c0e8b130c2483d58b5b7a58ab13ae` |
| `logs/perf-head.log` / `logs/perf-preN3.log` | `ffe2942294690ee9e16783d3c70016288ae4da44fc71efb60d7cea06d60ee792` / `780d0b5143e55529c391a86bc665e7e2ea12eebe44a7871e61206795001bb46c` |

Las huellas identifican las ejecuciones; no sustituyen los resultados/algoritmos anteriores ni convierten fixtures en aprendizaje. Los códigos 1 iniciales del auxiliar de paridad por orden/envoltorio, y una inspección auxiliar que buscó erróneamente `payload.lesson` (el contrato usa `payload.tasks`), son fallos de preparación corregidos solo en `/tmp`; no del producto, no dos intentos de un correctivo ni activación de RESCATE.

## 8. Límites, bloqueos y siguiente acción

**No ejecutado:** build general, build:ui, generadores (incluidos sus modos check), descargas, Docker/VOICEVOX, nueva síntesis/recodificación, publicación, navegación nueva, configuración persistente, dispositivos/IME físicos, otros navegadores o perfiles reales. El contrato focal se ejercita en módulos/fixtures; la entrega documental no cambia UI. Build/QA de cierre G0/G1 siguen históricos; la entrada actual necesita artefacto atribuible o medición posterior autorizada. No se repiten muestras lingüísticas/audio de AU-01/A1 ni simulaciones F→N3. No se cambia umbral, política, baseline, guardia ni dato de contenido.

La revisión humana continúa **0 % / pendiente**, sin declarar `revisado` o `usado`; esta auditoría no vuelve a medir un porcentaje curricular ni acredita pronunciación/validez lingüística. H03/H04 no demuestran incidencia en alumnos reales. Quedan fuera la garantía física de IndexedDB/cuotas/evicción, la fixture histórica exacta de 376 B y el barrido exhaustivo de modalidades/evidencia/UI.

**Transferencia:** AU-03a debe auditar contratos G1.2, B1/B2/C3 y R5; AU-03b recibirá B3/C1/C4/C5/C6, H03 y AU-01 H01–H04 sin darlos por resueltos. H01/H02/H04 requieren encargos separados de corrección y reauditoría del coordinador. AU-03 no es permiso de producción: **no cierre G0/G1/G4/global; G4 NO APROBABLE, D05–D08 bloqueados**. Estado y continuidad remiten aquí, sin repetir esta matriz.

**Cierre documental comprobado (2026-10-22):** cotejo Python stdlib de **46 enlaces locales/anchors** nuevos o de líneas modificadas, cero destinos/anclas ausentes; **90 IDs únicos** conservados, solo 24 filas contrastadas actualizadas y ninguna fila restante recalificada; criterios/dueños/dependencias de requisitos sin cambios. Whitelist de **cuatro archivos**, **una línea** nueva de continuidad, estado menor de 100 líneas, mismos tres árboles de producto y hashes exactos de los **ocho informes ajenos**. `git diff --check`: **0**. El registro es `T/docs-verification.json`; se repite el cotejo al preparar el commit. HEAD/árbol y estado finales se entregan al padre tras el commit; esto no convierte los fallos técnicos en aprobaciones.
