# REPASO-02: cola de recuperación por objetivo

**Estado:** bancos, proyección y sesión/UI integrados; política provisional, sin programación espaciada.\
**Actualizado:** 2026-10-15.

## Contrato

Los dos repasos existentes de la muestra permanecen intactos. `buildUnitReviews`
genera un banco sintético por unidad y un banco transversal de mezcla, con una
tarea de teclado escrita por objetivo que tenga una dimensión y modalidad
soportadas. Los bancos son contenedores: no introducen objetivos, no tienen
cubierta ni pasos de enseñanza y no se añaden a `learningPathLessonIds`.
`Lesson.reviewForUnitId` enlaza cada banco unitario a su unidad; `Lesson.reviewBank`
distingue el banco transversal. La clasificación no se deduce del título ni del ID.

Cada tarea conserva el objetivo y una dimensión distinta:

| Dimensión | Consigna | Contrato de respuesta |
|---|---|---|
| `kana-decoding` | lectura escrita | japonés en romaji, teclado |
| `written-form-production` | producción de forma | japonés en hiragana, teclado; si hay tarea curricular del mismo objetivo, se conserva su `responseSpec` |
| `lexical-meaning-retrieval` | significado | español libre, teclado |
| `kana-structure-retrieval` | regla, tamaño o moras | respuesta breve por teclado; variantes exactas de la tarea curricular |

`buildUnitReviews(units, lessons, objectives, items): Lesson[]` se define en
[`src/course/review-catalog.ts`](../../src/course/review-catalog.ts). La tarea toma
primero la respuesta declarada por una tarea curricular del mismo objetivo y tipo;
los contratos de respuesta explícitos en `review-policy.json` son respaldo para
las dimensiones listadas. Modalidad no compatible, contenido ausente o entrada
que no sea teclado deja el objetivo fuera del conjunto soportado. Una unidad con
objetivos pero sin ninguna tarea representable produce error en vez de un banco
vacío silencioso.

`reviewOverview(session, { now, access, unitId? })` en
[`src/course/reviews.ts`](../../src/course/reviews.ts) devuelve las listas unitarias
`due`, `available` y `blocked`, y cuando hay tareas elegibles añade `mixedDue` y
`mixedAvailable`: cada una es un grupo filtrable del banco transversal con sus
propios `taskIds` (`review.all.<objectiveId>`). El filtro `unitId` también limita
esas listas mixtas a tareas de la unidad elegida. Devuelve:

- `due`: tarea presentada y elegible con una respuesta `wrong` u `omitted` sin una
  recuperación independiente posterior del mismo objetivo.
- `available`: tarea presentada y elegible, sin fallo pendiente; puede practicarse
  voluntariamente y no recibe fecha de vencimiento.
- `blocked`: objetivo aún no presentado, prerrequisito insatisfecho o compuerta
  editorial cerrada. `missingPrerequisites` conserva el diagnóstico por tarea.

La clasificación es disjunta por objetivo: un objetivo no puede estar a la vez
pendiente y voluntario, aunque se muestre mediante su banco unitario y el mixto.
La proyección no muta la sesión ni los intentos. El filtrado usa
`eligibilityForTask`, no exige que toda una unidad esté lista. `redirected`,
incluidas respuestas antiguas `wrong` que la evaluación
compartida reclasifica por consigna, no genera vencimiento ni recuperación
independiente; permanece disponible voluntariamente cuando pasa requisitos.
Aciertos con pista, guiados o corregidos tampoco resuelven el fallo. Solo un
acierto independiente posterior resuelve la prioridad inmediata.

El orden de `session.attempts` (append-only) decide qué evento ocurrió después.
Los timestamps nunca determinan resolución ni producen una fecha calculada. La
cola expone `dueAt` del fallo real, `lastAttemptAt` y `lastIndependentRecallAt`
como hechos observados; `lastExposureAt` procede de una presentación real. Los
snapshots `lastAttempt` y `pendingFailure` conservan resultado evaluado, ayuda,
corrección e independencia sin incluir respuestas. Si el reloj consultado precede
a `dueAt`, se marca `clockAnomaly` y se conserva el evento.
Sesiones legacy sin fechas pueden habilitar objetivos mediante hechos
`legacy-sin-fecha`, pero no producen `lastExposureAt` inventado.

## Datos, evidencia y criterio

La política versionada está en
[`src/course/review-policy.json`](../../src/course/review-policy.json). Una
respuesta incorrecta u omisión queda priorizada inmediatamente: es una regla de
producto explícita, sencilla y reversible, no una estimación de memoria. No se
asigna intervalo posterior, confianza, probabilidad de retención, dominio ni
puntuación por velocidad. La API recibe `now` solo para diagnosticar relojes
inconsistentes; no agenda fechas.

La recuperación activa puede mejorar retención frente a volver a estudiar, pero
la investigación no calibra esta cola para japonés ni establece su intervalo:
Roediger y Karpicke compararon pruebas de recuperación con reestudio de prosa
([artículo de 2006](https://pubmed.ncbi.nlm.nih.gov/16507066/)). FSRS, por su parte,
usa estabilidad, dificultad, probabilidad de recuerdo y parámetros ajustados; esta
implementación no afirma ser FSRS ni reproducir su estimación
([descripción del algoritmo](https://github.com/open-spaced-repetition/fsrs4anki/wiki/The-Algorithm/bc401d9ed5093c66358738f4b8834f8d24ab211b)).
Una discusión de usuarios sobre el momento de volver a ver tarjetas marcadas
“Again” ilustra que la política de repetición y los pasos de aprendizaje pueden
confundir cuando no están visibles ([foro de Anki](https://forums.ankiweb.net/t/again-reviews-not-showing-up/47139)); es un reporte anecdótico, no evidencia de rendimiento general.

## Cómo ampliar

1. Añadir o cambiar una dimensión en `review-policy.json` solo después de declarar
   su modalidad, tipo de consigna y sistema de respuesta; no inferirlo desde una
   etiqueta o regex.
2. Conservar la respuesta de una tarea curricular del mismo objetivo cuando
   exista. El respaldo del JSON debe seguir siendo explícito y compatible con la
   modalidad real; un medio nuevo requiere su propia evidencia/renderer antes de
   entrar en esta cola escrita.
3. Mantener los bancos fuera del orden curricular y sin introducciones. La
   presentación ocurre en la lección que enseña; completar un banco no presenta
   ni acredita otros objetivos.
4. Si se cambia la resolución por intentos, preservar el orden append-only y las
   condiciones `independent()`/`evaluateAttempt()` del núcleo; nunca reescribir el
   historial guardado ni usar fechas como sustituto del orden.

## Comprobación inicial y límites (2026-10-15)

`node scripts/check-course-reviews.mjs` carga el catálogo completo y verifica los
94 objetivos, 11 bancos unitarios, un banco transversal y sus 188 tareas;
comprueba lista vacía al empezar, parcialidad
por prerrequisito, fallos/omisiones, apoyo, respuesta redirigida, resolución con
reloj regresivo, legado sin fecha y ausencia de mutaciones. Es una comprobación
focalizada, no una suite ni validación de calidad lingüística.

## Sesión, interfaz y respaldo

`Session.reviewTaskIds?` y `ActivityCheckpoint.reviewTaskIds?` guardan una copia
ordenada de la selección; es opcional para conservar sesiones legacy.
`openLesson(...,{reviewTaskIds})` solo admite subconjuntos únicos y no vacíos de
un repaso. `activeLesson()` proyecta sus tareas e ítems; `activeAttempt()`, respuesta,
avance y decodificación usan ese cursor, sin renumerar tareas del banco.
Cerrar un subconjunto no marca como completo el banco entero. Reanudar una cola
activa/pausada conserva su orden, borrador, ayuda, corrección y resultado aun si
la proyección disponible cambió. Elegibilidad publicada se evalúa sobre la cola
activa; el banco completo conserva su compuerta cuando se abre entero.

`prototipo-ui/review-hub.tsx` ofrece mezcla o filtro nativo de unidad, pendientes
observados, práctica voluntaria y reanudación. `inicio-cero.tsx` valida cada tarea
antes de abrirla y usa el renderer de práctica existente; Enter, conversión por
consigna y guardas IME son compartidos. No crea presentaciones ni muestra portadas
en recuperación. El cierre vuelve a Repasos. `selection-policy.maxPreviewItems`
limita ejemplos del resumen de Inicio; no recorta la cola de preguntas.

Para modificar: editar `review-policy.json` y el builder si cambia el contrato;
`reviews.ts` si cambia prioridad; `session.ts` si cambia persistencia/cursor;
`review-hub.tsx`/CSS si cambia presentación. No editar bancos derivados a mano ni
mantener una segunda lista de objetivos en la UI. `npm run check:reviews`,
`check:review-session` y `check:profiles` comprueban clasificación, cola,
pausas/reintentos/legado y respaldo SHA-256 del subconjunto.

El intervalo espaciado y la estimación calibrada de memoria quedan pendientes.
La regla de un fallo para priorizar es provisional y no prueba que la persona
haya olvidado o dominado algo. Contenido y publicación mantienen sus revisiones
editoriales; `preview` no las aprueba.

## Atribución de intentos ante cambios de estímulo (2026-10-21)

Repasos resuelve el intento original por `lessonId/taskId` y lo usa solo si su
`evidenceRevision` coincide con la tarea vigente. Los eventos históricos siguen
en Session v1, pero una respuesta correcta a un estímulo anterior no resuelve
un fallo del actual ni aparece como último intento independiente en la cola.
Una revisión ausente sigue representando la revisión 1.

La comparación compartida `evidenceRevisionMatches` vive en `session.ts`. El
reporte de Mi aprendizaje deduplica primeras respuestas por tarea, revisión y
ronda; solo la revisión vigente puede entrar al porcentaje. El detalle conserva
los intentos antiguos y los marca «Estímulo anterior; fuera del porcentaje».
Inicio aplica la misma comparación al contador de aciertos independientes.

`check:reviews` cubre un fallo de revisión 2 seguido de un acierto legacy sin
revisión, que permanece pendiente, y confirma que un acierto revisión 2 sí lo
resuelve. `check:learning-report` distingue ambas revisiones en una ronda y el
reintento vigente; `check:home` comprueba el contador. No se reescriben
respuestas, fechas, IDs ni perfiles existentes.

## Evidencia de integración (2026-10-15)

[Chromium en producción](../../output/playwright/repasos-objetivos/repasos.json):

- Perfil nuevo: abrir Repasos no añade intentos ni presentaciones.
- Fixture parcial de dos objetivos: cola de dos; fallo y reintento corregido
  conservan un pendiente; acierto independiente posterior lo resuelve. Cuatro
  intentos, presentación intacta, sin completar el banco por ese subconjunto.
  Recarga y reanudación conservan cola/resultado exactamente.
- Fixture curricular de 143 intentos/20 presentaciones: 94 preguntas mixtas
  contestadas por teclado; 16 producciones convierten romaji a hiragana.
  Resultado: 237 intentos/20 presentaciones, once filtros de unidad con sus
  cantidades exactas, recarga idéntica y exportación/restauración real por UI
  conservando cola/evidencia. Todo se ejecutó en contextos aislados; no son
  registros de una persona aprendiendo.
- Resumen vacío/94, introducción parcial, pregunta y resultado de fallo caben
  sin desplazamiento en 1366×900, 1024×768, 768×1024, 390×844 y 320×740.
  Las 94 preguntas y sus aciertos caben a 320×740; sin portadas en recuperación
  ni errores de página. No se afirma compatibilidad visual en cualquier altura,
  teclado virtual, zoom, IME físico, Firefox/Safari o dispositivos reales.

La comprobación detectó desbordes de 3 y 13 px al incluir el aviso de migración
junto a consignas largas; se redujo espaciado móvil sin esconder controles o
mensajes. También se corrigió el fixture: la cola mixta sigue los `taskIds`
proyectados por unidad, no el orden bruto del banco. Ese fallo del guion no era
un cambio de criterio de aceptación de respuestas.


## Extensión conceptual F.06 (2026-10-17)

El builder conserva `prompt`, `stimulus` y `acceptedAnswers` de la tarea curricular
para `short-answer`. Cada pregunta conceptual tiene un objetivo propio; el repaso
unitario y transversal no intercambia el recuento de moras con tamaño o lectura.
Las tareas siguen filtrándose por presentación/requisitos y revisión, y ayuda o
corrección no resuelve un fallo pendiente. No se añaden intervalos ni pruebas
implícitas de escucha, trazo o habla. [Contrato/fuentes y evidencia del lote](../plan-curso-final/lote-yoon-hiragana.md).


## Consignas de escritura nominal (2026-10-17)

`buildReviewCatalog` conserva `prompt` y `stimulus` declarados de toda familia,
incluida escritura; antes solo se proyectaban para respuesta breve. La consigna
de tema explícito/polaridad se conserva tanto en banco unitario como mixto.
Variantes escritas usan `Item.forms` y evaluación/feedback comunes. La fuente
editable es la tarea curricular del JSON dueño, no una copia de pregunta en UI.
35 bancos unitarios+uno mixto, 540 tareas derivadas;13 legacy aparte.
Check nominal/repasos/builds y cuatro respuestas de repaso Chromium comprobaron
la corrección. [Evidencia/límites](../plan-curso-final/lote-n5-nominal.md).
No cambia datos persistidos ni programa memoria espaciada.

## C03 — contrato de memoria en implementación (2026-10-24)

Se fija `ts-fsrs` 5.4.2 (MIT) y el modelo FSRS-6 por separado. `memory-policy.json` conserva los 21 parámetros predeterminados de esa versión, pasos y retención objetivo; se desactiva fuzz para replay determinista. Son parámetros de programación, no confianza inferida del usuario. Acierto independiente observado → Good; fallo/omisión independientes → Again. Hard/Easy no se infieren de velocidad, respuesta o confianza. [Fuente primaria fijada](https://github.com/open-spaced-repetition/ts-fsrs/tree/v5.4.2/packages/fsrs).

El adaptador puro proyecta por objetivo/modalidad/dimensión a partir de eventos reales válidos y vigentes, deduplicados por ID, ordenados por fecha/ID sin cambiar el historial. La primera tarjeta nace en el primer intento observado, nunca en una exposición legacy sin fecha. Estado adicional versionado y reconstruible: Session v1 sigue siendo la fuente de intentos; no se sustituyen eventos por snapshots. Elegibilidad y vencimientos consumen esta proyección; las comprobaciones de perfiles/backup y rendimiento se detallan en el cierre C03 más abajo.

La inspección C03 identifica un chunk de enseñanza de 1.402,14 kB gzip al importar el catálogo fuente desde UI y una importación estática/dinámica duplicada del índice de payloads. Se corregirán cargas focales preservando el catálogo compacto completo, IDs y cursores; no se elevarán los límites A13.

**Integración C03 en curso.** `eligibility.ts` recoge señales de la primera oportunidad válida por lección/tarea/revisión/ronda, como la evidencia por unidad; los reintentos tras feedback no crean otra recuperación de memoria. Fechas parciales legacy permanecen en el historial y no fabrican una tarjeta con hora inventada. `memory-scheduler.ts` proyecta FSRS por objetivo/modalidad/dimensión, con versiones y fechas ISO. `reviews.ts` distingue la prioridad del fallo observado (`dueSource=observed-failure`) del vencimiento calculado (`scheduler`). Un fallo resuelto no borra un vencimiento real. Los futuros quedan como práctica voluntaria y no rellenan anticipadamente la cola diaria. La UI muestra la fecha siguiente y refresca al vencer o recuperar foco; no presenta estabilidad/dificultad del modelo como dominio o confianza humana.

Los índices estructurales de bancos/orden se construyen una vez por versión cargada; los hechos, requisitos y revisión editorial se reevalúan en cada consulta, conservando las guardias de mutación entre llamadas. El primer benchmark con memoria fue 161,0/150 ms (fallido, sin modificar muestra/umbral); se corrige trabajo repetido y se volverá a medir aislado. Evidencia en `output/verification/c03-20261024/`. C03 sigue abierta por selección/escala y comprobación integrada.

**Orden y mezcla C03.** La primera oportunidad de cada tarea/revisión/ronda se elige por fecha e ID estable, antes de filtrar ayudas, para que una llegada tardía no cambie la proyección de memoria. El historial original y la prioridad observada legacy mantienen su orden; C05 aplicará los recibos canónicos de servidor a la proyección de eventos sincronizados.

Se anexaron 35 objetivos con banco unitario que faltaban en la mezcla. `catalog.ts` copia sus plantillas unitarias al final; el índice compacto transmite `globalReviewObjectiveOrder` y las particiones lo conservan. No se insertan preguntas entre cursores antiguos. La carga de un repaso mixto se resuelve por la unidad del objetivo seleccionado (`loadStrategy=unit-by-objective`), no descarga el banco completo. El registro JSON global se conserva para validación/compatibilidad.

El benchmark contractual, sin cambiar fixture ni límite, pasó tras retirar índices estructurales repetidos: 143,4/150 ms. Catálogo real completo más 20k intentos sintéticos: mediana 131,3 ms en esta máquina (i5-7300HQ, Node 26.8.2). No es una prueba de hardware móvil ni de alumnado. Enseñanza carga siempre un payload individual verificado; el catálogo fuente queda fuera del código de UI. La entrada elegida usa `src/main.tsx` y su bootstrap diferido, con manifest/budget sobre `dist/ui`, no sobre el artefacto anterior de `dist`. Sigue pendiente el build final de C03 y la capacidad de dividir niveles grandes sin superar 153.600 B por parte.

**Partes acotadas C03.** `partition-level-shards.mjs` conserva el nivel entero si
cabe; en otro caso empaqueta filas, planes, medios y notas completos en partes
numeradas deterministas. Un registro imposible o un arranque fuera de presupuesto
falla sin truncar ni aumentar límites. `manifest.shardFilesByLevel` declara los
archivos; `course-shards.ts` los hidrata completos antes de publicar índices,
con fallback legacy de seis archivos y guardias de identidad/duplicación.
El glob excluye el manifiesto. Las pruebas fuerzan particionado, unión íntegra y
errores de partes/índices/presupuestos. Tras integrar D12: 359.700 B gzip total,
137.005 B la parte mayor; el build y la navegación C03 siguen pendientes.

## C03 — cierre de implementación (2026-10-24)

Selección A05, memoria A06, compatibilidad A07 y escala A13 quedan integradas
y comprobadas en su contrato local. `ts-fsrs` 5.4.2 / FSRS-6, política versionada,
eventos vigentes independientes y fechas reales reconstruyen la cola sin añadir
confianza ni modificar Session v1. La restauración de 20.000 intentos detectó una
marca opcional `undefined`: `openLesson`/`nextLesson` ahora la eliminan cuando no
aplica. Pasan backup, migración de 17 pasos y 49 objetivos, y 109 pruebas.

La salida compilada conserva cada parte del curso mediante `courseShardOutput`
en `vite.config.ts`, compartido con la entrada elegida. `check-budget.mjs` exige
las partes emitidas y mide CSS/JS del bootstrap completo, además de la entrada:
69.237 B iniciales, 136.859 B la mayor parte, 520.633 B de arranque; límites
204.800 B, 153.600 B y 1,2 MiB. Un negativo de manifiesto rechaza una parte ausente.
La guardia de frontera sigue también el bootstrap dinámico, ignora exports de
tipos y rechaza importaciones fuente incluso por efecto lateral. No se elevó
el aviso genérico de 500 kB del bundler; los límites efectivos anteriores pasan.

Benchmark contractual sin alterar fixture/umbral: 129,9/150 ms; catálogo completo
con 20k intentos: 120,8 ms de mediana en esta máquina. Sustituye las mediciones
preliminares para este corte. Navegación Chromium T3: Inicio sin payload didáctico,
explicación con un payload verificado (1.728 B gzip), chunk docente 3.024 B gzip,
práctica enfocada y sin portadas. Se usaron clicks DOM vía evaluate: snapshot
falló dos veces con `Preview automation snapshot timed out after 15000ms` y click
nativo agotó 15 s; no se afirma prueba de teclado físico ni de otros navegadores.

`check-mixed-review-payloads.mjs` prueba las 5.570 preguntas de mezcla mediante
80 payloads unitarios verificados y rechaza descargar el banco completo.
Evidencia: `output/verification/c03-20261024/README.md`. C05 debe añadir transporte,
outbox y proyección canónica de recibos sincronizados; C06/C14 comprueban UI
integrada/plataformas. A13 se repetirá sobre el contenido final en C14.
