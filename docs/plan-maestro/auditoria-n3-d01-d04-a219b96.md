# G4/N3 D01–D04 — registro del dictamen sobre a219b96

**Dictamen recibido: NO APROBABLE.** Auditoría previa de GPT-6.1-Sol xhigh, modo normal, finalizada el **2026-10-22 a las 02:18 America/Lima**, Node **v26.8.2**. Este documento registra sus resultados y sus límites; su autor documental no volvió a ejecutar checks, simulación, build ni navegador. La auditoría global sigue abierta en la [matriz G0–G8](auditoria-global-g0-g8.md).

## 1. Procedencia, corte y conservación

- TaskId del auditor: `node:delegated-task:command%3Amcp%3A36d0e3a2-7f9b-4fb0-b68d-702959067df8%3Adelegate-task%3Ashirube-g4-d01-d04-reaudit-a219b96-r1-20261022`.
- HEAD inicial/final del auditor: `a219b96f5195df062bbcd939172a9c4c0f2151bf`; árbol inicial/final `40414a99f8b14a6aa6c28bbee8562238eafe702f`. Declaró conservar los ocho informes no seguidos del checkout raíz, sin perfiles reales ni cambios de producto.
- El inventario documental comenzó en el mismo HEAD/árbol, con `git status --short` vacío en su propio worktree. No copió ni añadió los informes ajenos del raíz.
- Fuente primaria de ejecución del auditor: `/tmp/shirube-audit-n3-t7dbp1up`, encontrada y leída el 2026-10-22. Se contrastaron sus JSON de resultados, muestras y logs; **leer una salida previa no es reproducirla**. Los datos esenciales, comandos y hashes quedan aquí aunque desaparezca `/tmp`.
- Comparaciones: `86b18b8` es el corte anterior al correctivo; `2e5d95b8a489c3aa0c1ed768cc8038d95fb11a90` es el catálogo anterior a N3 usado para compatibilidad. No confundir ambas bases.
- Primera copia auxiliar incompleta: faltó `src/generated/` ignorado. El auditor corrigió la copia incorporando los derivados existentes, sin regenerar. El directorio `audit-logs-incomplete` no acredita fallos del producto y queda excluido del dictamen.

Las referencias de línea siguientes pertenecen a **a219b96**, salvo indicación expresa. Todos los resultados R1–R10 se atribuyen al **auditor previo**; las propuestas siguen sin implementar por esta tarea.

## 2. Hallazgos y alcance de la aprobación

| ID | Resultado del auditor previo | Consecuencia / contrato |
|---|---|---|
| R1 | **Verificados los dos arreglos declarados.** En copia de `86b18b8`, ruta y simulación originales dieron código 1: faltaba snapshot previo N3 y la guardia de ruta usaba la regla antigua (`check-course-route.mjs:125` en esa base). En HEAD ambos dan 0; `previousRoute` se calcula antes de N3 y el capítulo se resuelve con el índice curricular dueño. | Es aprobación puntual de esos arreglos; no prueba compatibilidad global ni semántica. |
| R2 | **Bloqueante: regresión posicional y bancos de repaso.** Frente a `2e5d95b…`, se desplazan 144 posiciones históricas N4. `batch.n4.d01.l01`: 288 → 352. Session v1 legacy con `lessonIndex: 288` abre `batch.n3.d01.l01`; con cursor docente válido anterior lanza `TypeError: Invalid teaching cursor`. `review.all-introduced` cambia la tarea en índice 1988 de N4 a N3. | Viola G1-A, D10, DAT-01 y §0; bloquea continuar G4/D05. Presencia de los IDs viejos y orden relativo no equivalen a preservación posicional. |
| R3 | Checks de perfiles, eventos, presentaciones, 20.000 intentos y compatibilidad legacy estructural pasan. | **Compatibilidad general FALLIDA por R2.** Una fixture actual no sustituye una sesión serializada del catálogo anterior completo. |
| R4 | Cuotas fuente 125/22/7/3 por dominio. 500 filas léxicas → 451 pares únicos; 88 asignaciones de kanji → 84 únicos; 439 kanji aparecen en formas; 28 IDs de patrón → 27 cadenas. 118 pares ya existían: neto global +333, 1.345 → 1.678. D01 duplica 決意 y 事情 (`lexicon/n3-d01-identidad-relaciones.json:247` y `:255`); ninguna de las 500 filas usa `reusesCanonicalItemId`. | Requiere disposición por sentido/objetivo y recuento deduplicado; **no demuestra incumplimiento del presupuesto de N3 completo** en este corte parcial. |
| R5 | **Medio: incoherencia editorial.** 54 partes N3 proyectadas `implemented`; el manifiesto tiene 53 `planned` sin unidad y una `partial`. `curriculum-disposition.json:5363` (`N3.01.2`) y `:5499` (`N3.04.1`) ilustran el desacuerdo. `check-global-course.mjs:103` solo protege la coherencia de implementación N5. | Afecta G1-J. Determinar fuente dueña y guardia genérica; no promover capítulos completos para ocultar cobertura parcial. |
| R6 | Por dominio: cinco tareas auditivas (dos traducciones de patrón + tres preguntas del diálogo), seis refs; total 24 medios `planned`, con archivo/licencia de activo nulos y motivo por clip. 16 tareas abiertas sin scoring; revisión humana 0 %. | Contabilización de referencias no significa audio disponible/producido/aprobado. Comprobar procedencia y licencia del activo antes de disponibilidad. |
| R7 | Simulación código 0: snapshot F/N5/N4 previo a N3, 351 lecciones, Session v1 validada; final F→N3 411 lecciones, 15.044 cerradas, 112 abiertas sin calificación, 86 omisiones con motivo, cero bloqueos sin motivo. | Verifica ruta sintética del catálogo actual. **No prueba compatibilidad con el catálogo anterior ni que las respuestas sean semánticamente correctas.** |
| R8 | Muestra aleatoria semilla `20261022`: 13 filas léxicas + dos gramaticales por dominio y diez textos. Universo 500/28/12; dos graves entre 70 filas = 2,86 %. Además, un grave fuera de muestra en causativa guiada. | El umbral ≤5 % no absuelve defectos concretos ni R2. No es revisión humana ni cierre R-CONTENIDO de N3 completo. |
| R9 | **Falla rendimiento**: `check:perf`, código 1 en HEAD y `86b18b8`; límite 150 ms, medianas 169,9 y 173,9 ms. El correctivo no modifica benchmark ni runtime medido. | Preexistente al correctivo; **no se probó preexistente a N3**. Build integral no repetido porque regenera; no aprobado. No subir el umbral para cerrar. |
| R10 | 244 portadas asignadas / 249 pendientes; destinos fixture retirados. 528 filas léxicas/gramaticales `generado`, doce textos `validado`, revisión humana `draft`/0 %. `build:ui` código 0. Navegación no ejecutada en esta reauditoría parcial. | Portadas para G8. Generación, validación técnica y revisión son estados distintos; no usar la prosa anterior para elevarlos. |

### R2: reproducción preservada y causa identificada por el auditor

```text
Base pre-N3: lessons.length = 432
lessonIndex = 288 → batch.n4.d01.l01
cursor docente anterior → batch.n4.d01.l01

HEAD: lessons.length = 496
lessonIndex = 288 → batch.n3.d01.l01
cursor docente anterior → TypeError: Invalid teaching cursor
positionsChanged = 144
review.all-introduced firstMismatch = 1988
old: review.all.obj.word.n4.d01.anzen.lexical-meaning-retrieval
new: review.all.obj.word.n3.d01.shinseki.lexical-meaning-retrieval
missingOldTaskIds = 0 (su presencia no conserva sus posiciones)
```

Causa citada: [`build-content-batches.mjs:31`](../../scripts/build-content-batches.mjs#L31) ordena archivos alfabéticamente, colocando `n3` antes de `n4`; recorrido `:163`, ensamblado [`catalog.ts:288`](../../src/course/catalog.ts#L288) y decoder [`session.ts:210`](../../src/course/session.ts#L210). Las guardias no comparan el catálogo histórico completo; [`check-n5-communication-batch.mjs:25`](../../scripts/check-n5-communication-batch.mjs#L25) excluye objetivos `contentBatches`.

**Propuesta del auditor, sin implementar:** restaurar el prefijo posicional **completo de 432 posiciones** y los bancos de tareas previos; añadir después lo nuevo. No migrar las sesiones ni cambiar el baseline para legitimar desplazamientos. Una futura corrección debe comparar también ítems, objetivos, tareas, presentaciones y cursores previos; conservar el orden relativo solo no basta.

### R8: filas graves, fuera de muestra y límites del porcentaje

| Muestra | Identidad / fuente a219b96 | Problema y resultado observado por el auditor | Propuesta |
|---|---|---|---|
| Dentro | `pat.n3.d04.passive-adverse` / `independent.1`; [`grammar/n3-d04-alimentacion-compras.json:184`](../../src/content/grammar/n3-d04-alimentacion-compras.json#L184), :192; [`batch.n3.d04.l09.json:1049`](../../src/course/lesson-payloads/batch.n3.d04.l09.json#L1049) | Pide «recibiste un producto equivocado y tuviste que reclamar»; acepta `ちがうしょうひんをおくられてこまりました`, que expresa dificultad, sin reclamar. Evaluador: esa respuesta → `correct`; `ちがうしょうひんをおくられたので、くじょうをいわなければなりませんでした` → `wrong`. | Alinear intención y respuesta en la tabla; revisar la familia. |
| Dentro | `text.n3.d01.profile-note`; [`texts/n3-d01-identidad-relaciones.json:10`](../../src/content/texts/n3-d01-identidad-relaciones.json#L10), :13 | El texto expresa intención `かんがえるつもりです`; el modelo usa cambio `かんがえるようになりました`. | Modelo y rúbrica deben conservar la intención. |
| Fuera | Causativa guiada, [`grammar/n3-d04-alimentacion-compras.json:390`](../../src/content/grammar/n3-d04-alimentacion-compras.json#L390); [`batch.n3.d04.l06.json:869`](../../src/course/lesson-payloads/batch.n3.d04.l06.json#L869) | «Hizo esperar»: acepta `まちました` y rechaza `またせました`. | Corregir tabla y regenerar; revisar construcciones causativas similares. |

Método preservado en `audit-sample.json`: Python `random.Random(20261022)`, dominios y filas ordenados por ID, selección sin reemplazo de 13 entradas léxicas y dos patrones por dominio; después diez de doce textos ordenados por ID. El denominador son las 70 **filas**, no tareas, y el caso fuera de muestra no se añade al porcentaje. No se conservó aquí una nueva clasificación exhaustiva de las otras filas. El JSON original y su hash identifican la selección mientras esté accesible; repetir el muestreo requiere el mismo corte y algoritmo.

### R9: muestras conservadas

| Corte | Totales de cinco muestras (ms) | Mediana / salida |
|---|---|---|
| a219b96 | 200,4 · 172,4 · 169,9 · 166,2 · 164,7 | 169,9; código 1 |
| 86b18b8 | 180,4 · 158,0 · 195,0 · 173,9 · 171,6 | 173,9; código 1 |

El fallo está en [`check-perf.mjs:99`](../../scripts/check-perf.mjs#L99). La duración no es dominio ni criterio de velocidad del alumno.

## 3. Registro de comandos del auditor previo

Todos los comandos de la tabla dieron código 0, **en su copia del SHA**, no en esta tarea documental. Inventario transcrito de `audit-logs/results.json` mediante Python; no se dedujo una ejecución por existir un script.

| Comando | Código | Salida original relativa al temporal |
|---|---:|---|
| `node scripts/validate-content-batches.mjs --domain n3-d01-identidad-relaciones` | 0 | `audit-logs/00.log` |
| `node scripts/validate-content-batches.mjs --domain n3-d02-vivienda-comunidad` | 0 | `audit-logs/01.log` |
| `node scripts/validate-content-batches.mjs --domain n3-d03-movilidad-salud` | 0 | `audit-logs/02.log` |
| `node scripts/validate-content-batches.mjs --domain n3-d04-alimentacion-compras` | 0 | `audit-logs/03.log` |
| `npm run check:content-batches` | 0 | `audit-logs/04.log` |
| `npm run check:lesson-payloads` | 0 | `audit-logs/05.log` |
| `npm run check:texts` | 0 | `audit-logs/06.log` |
| `npm run check:global-course` | 0 | `audit-logs/07.log` |
| `npm run check:course-route` | 0 | `audit-logs/08.log` |
| `npm run check:profiles` | 0 | `audit-logs/09.log` |
| `npm run check:review-session` | 0 | `audit-logs/10.log` |
| `npm run check:course` | 0 | `audit-logs/11.log` |
| `npm run check:eligibility` | 0 | `audit-logs/12.log` |
| `npm run check:activities` | 0 | `audit-logs/13.log` |
| `npm run check:media` | 0 | `audit-logs/14.log` |
| `npm run check:covers` | 0 | `audit-logs/15.log` |
| `npm run check:n5-communication` | 0 | `audit-logs/16.log` |
| `npm run check:yoon` | 0 | `audit-logs/17.log` |
| `node scripts/generate-teaching-runtime.mjs --check` | 0 | `audit-logs/18.log` |
| `node scripts/metrics.mjs` | 0 | `audit-logs/19.log` |
| `node scripts/simulate-learner.mjs --level N3` | 0 | `audit-logs/20.log` |

Adicional: `npm run build:ui`, código 0 (`audit-build-ui-result.json`, 81,93 s). `npm run check:perf` dio código 1 en las dos bases indicadas. `npm run build` **no ejecutado** por el auditor en esta reauditoría; tampoco navegación, audio sintetizado nuevo, revisión humana ni perfiles reales. `check:yoon` queda confirmado por `package.json` (`node scripts/check-yoon-batch.mjs`) y por el registro `audit-logs/17.log`; se resuelve así la incertidumbre de la transcripción recibida.

Reproducciones auxiliares del auditor: `audit-session-repro.mjs`, `audit-append-check.mjs` y `audit-grade-sample.mjs`; sus JSON conservan los contraejemplos de R2/R8. No son guardias nuevas integradas al repositorio y no se ejecutaron en esta entrega.

## 4. Huellas de las fuentes leídas

SHA-256 calculados en esta tarea **solo para identificar artefactos previos**, sin ejecutar la aplicación:

| Artefacto en el temporal del auditor | SHA-256 |
|---|---|
| `audit-baseline.json` | `316d013b15226d6dbbe37b5c8ee261449ec4876f5aa71763471f41075f39c5b0` |
| `audit-logs/results.json` | `4344451138b554d27bd5a9c2ca7829a8d13c017403d1576c35d9d08113f3ad6b` |
| `audit-session-repro-result.json` | `bdfecac27c6a0692f9792630635a42fa67e107b8205483d6907b866ed9343c45` |
| `audit-append-check-result.json` | `a46e76168193d12ab8dbd5fafe2463a31a4850b49c51e2ff2c391615d5b55f55` |
| `audit-grade-sample-result.json` | `a07ff9ddc65d8c2a90c3921a3e3b45c9f54ec6761d7d2e07d345afb88b6f965e` |
| `audit-sample.json` | `aebdec7527f508fd8c606bd4990e0b617a11ab0d6072dc155bcc55ab837fad2a` |
| `audit-perf-results.json` | `0cb62968eda2e195a31c2b0671ee41cfc3c72c04f5345bab08504cc66f20e1fb` |
| `audit-logs/19.log` | `3916f1ef20ef9cf4dbd6f99b358c096587d4418a2178bbcc71eac3889113d04f` |
| `audit-logs/20.log` | `3e4035c011a0e0558e5227925c4498c579b29886d6ca52be3a99ba9cee0b2bf5` |
| `audit-build-ui-result.json` | `5b3ede8fb52c0121be777671187b29d787ffa2223c81416a2a35caaa77646d69` |

El estado basal registra ocho informes no seguidos con sus huellas, entre ellos las revisiones Argon de plan/G1. No se añadieron al commit. Esta entrega guarda los resultados esenciales en texto versionado; los hashes no reemplazan los artefactos faltantes ni prueban corrección pedagógica.

## 5. Disposición y siguiente encargo

**G4 no aprobado; D05–D08 bloqueado; G4 completo sin cerrar.** El primer corte no tiene que alcanzar las cuotas finales de N3 ni ejecutar la muestra/build de cierre del nivel para ser parcial; sí debe cumplir los invariantes vigentes. Los fallos R2/R8 y la incoherencia R5 siguen accionables aunque la muestra grave sea ≤5 %. R9 queda abierto como fallo de rendimiento, con causalidad anterior a N3 sin determinar.

Orden propuesto: auditar evidencia histórica G0 → G1.1 → G1.2 → G2 → G3; después reauditar G4 D01–D04 sobre un SHA congelado si el coordinador autoriza y encarga correcciones. Separar compatibilidad/guardias, disposición/deduplicación y semántica. Las correcciones sugeridas **no están autorizadas por este encargo documental**. Nuevos tramos N3 y niveles futuros esperan sus dependencias. [Encargos completos y roles](auditoria-global-g0-g8.md#encargos-ordenados-para-el-coordinador).
