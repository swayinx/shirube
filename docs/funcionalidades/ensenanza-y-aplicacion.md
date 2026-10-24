# ENSENANZA-01 · Explicación y aplicación del lote inicial

**Estado:** ficha del contrato compartido; los conteos del lote inicial que siguen
son históricos. La ampliación de yōon y su evidencia se registran en la sección
F.06 al final y en [el lote](../plan-curso-final/lote-yoon-hiragana.md).
No hay aprobaciones lingüísticas o editoriales registradas. Actualizado: 2026-10-18.

### F.03.2 · recuperación curricular K y `こ` (2026-10-18)

**Alcance preciso de la guardia:** valida la ruta de los objetivos K/`こ` hacia
Fila G y comprueba desde perfil vacío los bloqueos estructurales de los diez
gates N5. No impone que G sea prerrequisito de todos los objetivos N5. La frase
anterior «K/`こ`→G→N5» resume la ruta observable, no una dependencia completa
del grafo.

`curriculum.hiragana.k-recovery` añade una unidad y una lección parcial para
`か・き・く・け`, con cuatro objetivos existentes y una tarea guiada más otra
independiente por base (8 tareas; cero objetivos o ítems nuevos). Enseña lectura
visual por teclado; no mide escucha, habla, pronunciación o escritura manual.
`curriculum.hiragana.ko-recovery` conserva el paquete previo de `こ/ko`, sin duplicar
`obj.kana.ko.kana-decoding`. `demo.k-row` permanece como material demo y no es la
fuente de recuperación para Fila G.

La guardia `check:fundamentals` genera [el mapa de catálogo](../../output/verification/f032-k-recovery-20261018/catalog-map.json): los cuatro objetivos K y sus tareas, requisitos de Fila G, dependencia `こ`→`ご`→`にほんご`, y estado de los gates N5.01.1–.5/N5.02.1–.5 desde un perfil vacío. La misma guardia fija IDs/orden existentes, tareas sin respuestas hardcodeadas, Session v1 y el desbloqueo sintético de Fila G solo después de recuperación independiente. Los diez gates N5 se verifican estructuralmente; no se afirma que sus lecciones hayan sido recorridas.

QA Chromium aislado comprobó disponibilidad en preview tras los prerrequisitos directos,
la explicación de cuatro modelos, un campo vacío sin intento, `か` guiada e independiente,
teclas/Enter, persistencia tras recarga y bloqueo de Fila G con `き・く・け・こ` pendientes.
Se completó `demo.vowels` en el perfil de QA para preparar el caso; no es aprendizaje humano.
IME real no comprobado: el entorno solo permitió eventos de teclado sintéticos, no composición.
La evidencia detallada incluye IDs y límites en [qa-f032-k-recovery](../../output/playwright/comunicacion-inicial-n5/qa-f032-k-recovery-20261018-1221-lima.json).

`npm run build:ui` regeneró la proyección y compiló la salida temporal; `npm run build`
terminó con código 0 y 197,7/200 KiB gzip, sin subir el límite. La medición histórica
F.03.2 `こ` de +697 bytes queda reemplazada. La unidad sigue draft y preview; publicación
no comprobada. Portada propia, revisión lingüística, revisión de fuentes/derechos y medios
siguen pendientes. Esta unidad usa `coverTone: pattern` y mantiene su portada pendiente;
no reutiliza arte. La base `こ` conserva su portada separada pendiente. [QA anterior de こ](../../output/playwright/comunicacion-inicial-n5/qa-f032-ko-recovery-20261018-1145-lima.json) · [entrada histórica](../plan-curso-final/lote-hiragana-completo.md#adición-focal-f032-こ-2026-10-18).

## Integración y evidencia del lote inicial (2026-10-15)

El lote adicional está en `src/course/fundamentals-batch.json` y su adaptador;
`teaching.ts` concatena los planes. `StudyIntroduction` renderiza los pasos desde
datos, con foco/Enter, modelos, contextos y fuentes. El significado se muestra
cuando su objetivo se enseña; un modelo no acredita recuperación.
`advanceTeaching` confirma el paso actual; el último inicia práctica. Cursores
`introStepId`/`viewedTeachingStepIds` y `Presentation.teachingStepIds` se validan y
se conservan por actividad, perfil y backup. `beginLessonPractice` mantiene la
ruta antigua sin cursor para compatibilidad; con cursor impide saltar pasos.
Los seis índices legacy y tareas anteriores permanecen intactos.

Comprobación: [recorrido 143 tareas](../../output/playwright/estudio-ensenanza/curso-completo.json),
[enseñanza/audio y cinco tamaños](../../output/playwright/estudio-ensenanza/estudio.json),
[fallo de audio](../../output/playwright/estudio-ensenanza/audio-fallo-antes.json).
Validadores y tipos pasan; build UI pasa, build principal incumple presupuesto
221.5/200 KiB. No se declara toda la app ni el curso finalizados.

La tabla siguiente describe las cuatro actividades originales; las dieciséis
adicionales y su edición están en [lote básico](../plan-curso-final/lote-hiragana-completo.md).
Audio voluntario fuente en vocales: [AUDIO-01](audio-de-ensenanza.md), sin escucha
ni pronunciación evaluadas. Las portadas relacionadas se rigen por
[PORTADA-02](portadas-relacionadas.md) y se ocultan al responder.

## Contrato y API

`src/course/teaching.ts` contiene la explicación de las cuatro actividades
curriculares iniciales: `demo.vowels`, `demo.vowel-words`, `demo.k-row` y
`demo.k-words`. `teachingForLesson(lessonId)` devuelve un plan o `undefined`; los
dos repasos (`demo.review-vowels`, `demo.review-mixed`) no tienen enseñanza
nueva. El tipo del plan es:

```ts
type TeachingPlan = {
  lessonId: string;
  steps: TeachingStep[];
  sourceRefs: TeachingSourceRef[];
  review: TeachingReview;
};
```

Cada paso estable tiene `id`, tipo (`explanation`, `model`, `application` o
`contrast`), título, párrafos, `itemIds`, `introducedObjectiveIds` y, si hacen
falta, ejemplos contextuales. Los ejemplos referencian un `itemId`; la forma,
lectura y significado se obtienen de `catalog.ts` y no se duplican en este plan.
La cobertura por objetivo tiene que corresponder a un ítem real de la lección.
El renderer puede registrar únicamente los `stepIds` ya mostrados; recorrer el
plan o abrir un repaso no cuenta como presentación.

`validateTeaching()` comprueba planes/lecciones, IDs de pasos y ejemplos,
referencias URL, objetivos declarados y cobertura, fuentes léxicas vinculadas al
ítem y ausencia de planes para repasos. Acepta una lista de `unknown` para poder
validar fixtures externos y reporta datos malformados sin lanzar excepciones.
`teachingPublicationIssues(lessonId)` valida solo ese plan: un borrador inválido
de otra actividad no bloquea la actividad aprobada. El gate bloquea planes
ausentes, mal formados o en borrador. Una futura aprobación válida requiere
`{status:'approved', reviewer, reviewedAt, scope:['teaching','sources']}` con
revisor no vacío, instante ISO real y ambos alcances; `draft` requiere una nota.
El catálogo actual conserva los veinte planes como borradores y no contiene
aprobaciones. El gate devuelve sin objeciones de enseñanza para un repaso: su
elegibilidad depende de los objetivos presentados y revisados, no de una
explicación nueva.

`DidacticUnit.objectiveIds` declara los objetivos propios; `supportObjectiveIds`
es opcional y referencia objetivos ya existentes cuyo apoyo se ofrece en esa
unidad sin duplicar el nodo ni cambiar su unidad dueña (`catalog.ts`).
`overview.ts` resuelve «Revisar esta base» priorizando una lección de la unidad
de apoyo que introduzca el objetivo; si no encuentra una, usa el fallback a
cualquier lección no-review que lo introduzca. `route.ts`, `evidence.ts` y
`learning-report.ts` incluyen los objetivos propios y de apoyo al calcular
evidencia/reportes. La ausencia de `supportObjectiveIds` equivale a lista vacía y
preserva unidades existentes. F.03.2 usa este contrato para enlazar
`curriculum.hiragana.k-recovery` con los objetivos existentes de `か・き・く・け`,
y `curriculum.hiragana.ko-recovery` con `obj.kana.ko.kana-decoding`; los nodos
permanecen bajo su unidad dueña. El enlace es por ID y no autoriza usar la demo
sintética como recuperación curricular.

## Contenido y límites

| Actividad | Secuencia de enseñanza propuesta | Cobertura declarada |
|---|---|---|
| Vocales | Relacionar los cinco signos con sus lecturas; contrastar que el signo determina la respuesta. | Cinco objetivos de lectura visual de kana. No declara escucha, pronunciación ni trazo. |
| Palabras con vocales | Leer la secuencia de kana; producir la forma completa; aprender el significado/contexto por separado; contrastar lectura y sentido. | Lectura kana, producción escrita y significado para いえ・あお・あい. **No** enseña ni mide el contraste mora/sílaba; menciona あい como límite bibliográfico. |
| Fila K (demo sintética) | Patrón consonante+vocal, correspondencias por signo y contraste de vocales. | Cinco objetivos de lectura para か・き・く・け・こ. `demo.k-row` sigue excluida de recuperación curricular/QA N5. |
| F.03.2 K curricular | Muestra か・き・く・け y sus lecturas desde el catálogo; la práctica separa apoyo de recuperación independiente por cada base. | Cuatro objetivos existentes de lectura visual. 8 tareas; no cubre こ, toda la fila K ni el resto de F.03.2. Solo か tiene recorrido de QA Chromium en el perfil temporal. |
| F.03.2 focal | Presentación de こ y recuperación de su lectura ko. | Un objetivo existente, `obj.kana.ko.kana-decoding`, con práctica guiada e independiente por teclado. No cubre la fila K ni el resto de F.03.2. |
| Palabras con K | Leer signos ya presentados; producir formas en hiragana; distinguir el significado del descifrado de kana. | Lectura, producción escrita y significado de かお・こえ・いけ. No exige cerrar la fila K ni declara lectura de kanji. |

Las instrucciones contextuales de los ejemplos son propuestas didácticas; las
traducciones, selección de sentido y naturalidad requieren revisión humana. Los
errores contrastivos explican qué dimensión se confundió, no crean excepciones
en el evaluador. Audio, escucha, habla y escritura manual no se enseñan ni
evalúan aquí. `あお` se mantiene como nombre candidato; `あおい` es un contraste
que requeriría su propia enseñanza. El kanji 愛 se menciona solo para no atribuir
su lectura a una respuesta en kana.

## Fuentes registradas

### Adición focal de こ (2026-10-18)

`curriculum.hiragana.ko-recovery` consume `source.jpf.kana-intro` y
`source.mext.hiragana-chart` declaradas por el lote. Presenta la correspondencia
escrita `こ` → `ko` y solicita recuperarla sin modelo. Es borrador y requiere
revisión lingüística y de fuentes; no afirma pronunciación, escucha, trazo ni
cobertura de la fila K. No tiene portada asignada; no reutilizar `demo.k-row`.

Las URLs y fechas de consulta están en `sourceRefs`; la fecha de edición del
plan no sustituye las fechas de las fuentes.

- The Japan Foundation, *Starter (A1) Course Open at IRODORI Japanese Online
  Course*, agosto de 2023:
  <https://www.jpf.go.jp/e/project/japanese/teach/tsushin/news/202211.html>.
  Respaldan la referencia a cinco vocales, tabla consonante+vocal, ayuda de
  romaji, introducción separada de kana y ejemplos/práctica de teclado. Se toma
  como referencia de enfoque; no se copia una lección ni se afirma aval de JF.
- The Japan Foundation, Sydney, *Teachers’ notes on mora*, 2016:
  <https://classroomresources.sydney.jpf.go.jp/jpfmedia/Teacher%27s%20notes%20on%20mora.pdf>.
  La nota identifica あい como dos haku. Aquí se usa para delimitar lo que la
  lección no cubre, no para declarar una clase de mora implementada.
- Las palabras conservan sus URLs de fuente de `Item.source`, registradas en
  `sourceRefs` al editar los planes. Son referencias candidatas a lectura/sentido
  y no aprobación; las propias entradas advierten variación entre traducciones.
  En particular, 青 admite sentidos más amplios según contexto. Revisar el uso y
  cada traducción española antes de publicar.

## Cómo editar y comprobar

1. Añadir o ajustar explicación, modelos, contrastes y ejemplos en
   `src/course/teaching.ts`. No copiar allí `Item.form`, `reading` o `meaning`.
2. Para introducir un objetivo, incluirlo explícitamente en el paso y asociarlo
   a su ítem real. No declarar lectura porque haya un ejemplo gráfico ni
   significado porque la forma se pueda decodificar.
3. Añadir referencias exactas con autor/título, URL, fecha de publicación si se
   conoce, fecha de consulta y afirmaciones acotadas. Las referencias de ítems
   vienen del catálogo.
4. Ejecutar `node scripts/check-course-teaching.mjs` y `npm run typecheck`. El
   checker incluye un caso donde el gate local permite un plan aprobado aunque
   el validador global detecte otro plan roto, una revisión externa `null` y la
   restauración de todas las fixtures; al terminar, los planes reales siguen
   en borrador.

`Session.version: 1`, IDs de tareas/objetivos, intentos y respuestas no cambian.
Los nuevos cursores de explicación son estado separado de los intentos; las
presentaciones requieren pasos efectivamente mostrados y nunca acreditan
recuperación independiente.

## Límites del lote inicial (registro histórico)

Los veinte planes son borradores y no pueden publicarse. No hay revisión
lingüística humana, validación de audio, clases de mora, escucha, producción oral
ni trazo. El checker valida estructura y cobertura declarada, no verdad
lingüística, naturalidad de contexto, adecuación pedagógica ni licencias. Las
fuentes JapanDict apuntan a entradas derivadas de diccionario; no sustituyen
validación de lexicógrafo. Los repasos conservan la función de recuperación y no
vuelven a presentar explicaciones.


## F.06 · Núcleo yōon hiragana (2026-10-17)

**Finalidad y contrato:** enseñar las 33 combinaciones de F.06.1–.5, la regla y
exclusiones de F.06.6 y tamaño/lectura/moras de F.06.7. El lote editable es
`src/course/yoon-batch.json`; conserva una parte por ID editorial y ancla F-06.
Enseñanza, aplicación y recuperación escrita usan las mismas funciones y
renderers del curso. Las fuentes y decisiones se explican en
[el registro del lote](../plan-curso-final/lote-yoon-hiragana.md).

`Task.kind: short-answer` y `Objective.dimension: kana-structure-retrieval`
representan preguntas conceptuales de lectura con respuesta breve por teclado;
no significado léxico ni escucha. `prompt`, `stimulus` y `acceptedAnswers` son
propiedad de cada tarea del catálogo. `recordAnswer` compara variantes declaradas
tras normalización compartida; no interpreta libremente explicaciones ni usa
similitud para aprobarlas. `expectedAnswer(item, kind, task)` recibe la tarea
para mostrar el modelo conceptual correcto en feedback/ayuda. Cada consigna
conceptual tiene un objetivo propio, de modo que un acierto no acredita las
otras ni las elimina del repaso. La publicación exige alcance de revisión
`structure` además de `source`, objetivo y requisitos.

**Archivos y consumidores:** `yoon-batch.ts: buildYoonBatch` recibe ítems canónicos
para resolver `supportItemIds`, sin duplicar sus datos; `course-batch-adapter.ts`
acepta esos objetos de apoyo sin incorporarlos otra vez al inventario. `catalog.ts`
ensambla ítems, objetivos, unidades, lecciones y repasos; `yoon-teaching.ts` adapta
fuentes de enseñanza. `scripts/generate-teaching-runtime.mjs` genera runtime,
enseñanza e índice; los derivados no se editan a mano. `response-contract.ts` posee los sistemas breves soportados (español libre o
japonés en romaji) y el idioma de las respuestas; `session.ts` evalúa y
valida eventos; `review-catalog.ts` conserva las consignas/respuestas al generar
bancos; `review-policy.json` declara la dimensión; `labels.ts` la describe.
`beginner-practice.tsx`, `beginner-input.ts`, `learning-history.tsx` y
`study-introduction.tsx` consumen estos contratos compartidos.

**Cómo modificar:** editar contenidos, respuestas, fuentes, requisitos y planes
en el JSON dueño; conservar IDs cuando conserve identidad y usar otros cuando
cambie lo que se pregunta. Cada objetivo conceptual debe tener una consigna
inequívoca y variantes revisables. Regenerar con `npm run generate:teaching-runtime`;
ejecutar `check:yoon` y el build de UI. No resolver variantes mediante excepciones
en la vista/evaluador. Revisar publicación y datos previos antes de cambiar
semántica o listas ya persistidas.

**Evidencia y límites:** validación y navegador se registran en el lote, con fecha,
entorno y alcance. Todo sigue draft; la implementación escrita de una parte no
la convierte en revisada/publicada. Lectura y producción léxica desde significado
se distinguen; copiar romaji con conversión no prueba recuerdo ortográfico.
No se evalúan escucha, trazo ni habla; teclado es medio de entrada. Portadas y
audio revisado pendientes, sin aprobación lingüística o de derechos inventada.


La comprobación final de F.06 corrigió la declaración de producción escrita de
su aplicación (F.06.2) y marcó modalidades inaplicables al alcance conceptual.
La respuesta de lecturas contrastivas declara japonés/romaji, conservado en
repaso y en los atributos de idioma de campo/historial; la UI no deduce idioma
desde `Task.kind`. Se admiten también variantes declaradas sin espacios alrededor
de separadores. No cambia la identidad de preguntas ni se reescriben resultados
anteriores: los intentos conservan su evaluación original. Todo permanece draft.


## N5 nominal temprano (2026-10-17)

**Finalidad/contrato:** usar dos roles enseñados para presentarse, negar y
preguntar por escrito. Cuatro lecciones separan recuperación léxica y aplicación;
N5.01.1–.2 son dos vínculos parciales, no gramática general ni producción libre.
Nueve objetivos/nueve ítems, once tareas y dieciocho repasos derivados. Cuatro
planes/seis pasos/ocho ejemplos. [Fuentes, datos y evidencia](../plan-curso-final/lote-n5-nominal.md).

**Entradas/salidas y consumidores:** `n5-nominal-batch.json` posee roles, patrones,
variantes, objetivos, requisitos, ejemplos y consignas; `buildN5NominalBatch`
consume su proyección mediante `adaptCourseBatch`. `n5-nominal-teaching.ts`
consume enseñanza generada. Catálogo/teaching-index/selector/renderer/repasos/
informe comparten esos IDs. Recuperar significado desde forma evalúa léxico;
producir fórmula desde significado evalúa producción escrita controlada.
Teclado es medio, no competencia nueva; escucha/habla/trazo sin evidencia.

**Reglas/fuentes:** JF Irodori L3 y Marugoto Starter; alcances/páginas y límites
registrados en el lote. わたし/は son apoyo explicado, no cobertura adicional por
nota. Variantes negativas en `Item.forms` alimentan evaluación y feedback
comunes. Las consignas exigen tema explícito cuando se espera わたしは; los repasos
conservan esas consignas. Ejemplos españoles/contextos siguen propuestos.

**Cómo modificar:** editar el JSON dueño, conservar IDs e indicar si el alcance
editorial sigue parcial; declarar variantes de forma en `forms`, nunca alias de
lectura para otra construcción. Regenerar enseñanza/runtime e índice, correr
`check:n5-nominal`, checks compartidos/builds y repetir navegación afectada.
Para ampliar producción libre se requiere contrato/rúbrica propia, no listas
ad hoc en el evaluador. No editar derivados manualmente.

**Datos anteriores:** catálogo actual con prefijo de 96 lecciones; este lote preservó los 90
índices anteriores en este lote; sesión v1/catalogVersion intactos, sin inventar
presentaciones/intentos ni migrar registros. Orden de recomendación independiente
del array persistido. Los 17 requisitos concretos permiten entrada N5 sin
completar Fundamentos; roles recuperados abren fórmulas.

**Comprobación/límites:** builds UI/principal y guardias, núcleo: trece respuestas/
ocho rechazos y Chromium: once tareas/cuatro repasos, recarga, conversor ha, variante formal,
Inicio temprano e historial; cero fallos. Ocho casos a 1440/390 px, fixtures sintéticas,
no aprendizaje humano. Sin revisión lingüística/audio/derechos, IME físico ni
producción libre. Seis portadas pendientes. Siguiente ampliar por cola global.


## F.07 · Moras especiales, alcance escrito (2026-10-17)

**Finalidad/contrato:** enseñar y recuperar tamaño de っ/ッ, cierre/prolongación,
grafías de vocal larga,ー, nasal y segmentación sin confundir respuesta escrita
con pronunciación. Siete partes parciales; escucha/habla siguen propuestas.
[Autoría, fuentes, cantidades y evidencia](../plan-curso-final/lote-moras-especiales.md).
Navegación consolidada con límites de reemplazo automatizado; no revisión humana ni publicación.

**Fuente/entradas/salidas/consumidores:** `f07-batch.json` posee ítems, objetivos,
requisitos, respuestas, enseñanza y referencias; `buildF07Batch(canonicalItems)`
resuelve apoyos por ID y adapta mediante `adaptCourseBatch`. Proyecciones runtime/
teaching e índice generados, `f07-teaching.ts`, catálogo, selector, renderer,
bancos e informe comparten datos. `TeachingExample.segments` muestra modelos
antes de recuperar; cada pregunta tiene objetivo/repaso propio. Significados
mostrados contextualizan formas, no acreditan competencia léxica sin tarea.

**Cómo modificar/compatibilidad:** editar JSON dueño y fuentes/variantes por
objetivo; no crear excepciones en evaluador. Regenerar, correr guardia F.07 y
comprobaciones afectadas/builds; navegar cambios de interacción. Mantener prefijo
96 anterior. Las 110 lecciones tras aquel lote son un conteo histórico y no el
total vigente de raíz; recalcular el catálogo antes de citar totales actuales.
Mantener IDs/v1 e intentos append-only. No editar proyecciones ni publicar por
cambiar una bandera.

**Contrato compartido:** respuesta breve admite kana con idioma/sistema explícitos,
y el renderer etiqueta campo/feedback según `responseLanguageTag`. El
decodificador valida `pendingLatin` por sistema de entrada, también en pausas,
en lugar de por `kind=writing`. Buffer romaji propio e IME nativo son distintos.

**Comprobaciones/límites:** builds y núcleo independiente aprobados; prueba
focal de teclado/recarga/historial y camino de requisito あい comprobados;
reemplazo fill permanece sin causa interna demostrada. Los modelos no se
muestran durante recuperación. Japonés/contextos, audio, medios y QA físico
siguen pendientes. Las siete partes conservan alcance parcial; próxima autoría
N5.01.3–.5 según cola global y fuentes ya preparadas.

## Comunicación inicial N5 — continuación QA (2026-10-17)

**Finalidad/contrato:** continuar la verificación de N5.01/N5.02 por la ruta UI
con perfil de QA de continuación. No cambian catálogo, reglas, intentos previos ni
preferencias; los nuevos intentos son comprobación de UI/persistencia y no se
atribuyen a aprendizaje humano o dominio.

**Ruta y resultado observado:** `#curso` → unidad 34 «N5 · Identidad y ocupación»
→ «Presentarte con です» → explicación → práctica: dos primeras respuestas
independientes correctas por teclado, わたしはがくせいです y
わたしはかいしゃいんです. Unidad 35 «N5 · Afirmación, negación y pregunta»
→ «Afirmar, negar y preguntar»: seis de seis tareas de construcción escrita
correctas e independientes. Unidad 43 → «Preguntar quién y qué»: 13 intentos,
11 correctos sin ayuda, una primera glosa incorrecta para どなた y una respuesta
correcta tras mostrar corrección; el cierre informa significado 75%, forma por
teclado 100% y construcción escrita 100% (4/4 objetivos con respuesta en cada
dimensión). Tras recargar `#curso`, «Recorrido realizado» permaneció.

**Efecto curricular y límites:** N5.01.2 y N5.01.4 constan como recorridas en esta
UI. N5.02.5 sigue esperando «Lectura: にほんご». Su control «Revisar esta base» llevó
a «Datos personales y presentación», con 11 requisitos pendientes y sin opción de
explicación; no se obtuvo evidencia nueva para にほんご. La sesión pausada de
N5.01.3 15/15 sintética quedó intacta y excluida. Respuestas con teclado automatizado;
no IME físico, escucha, habla, pronunciación, escritura manual, repaso ni fuentes
para estas rutas. No se ejecutaron checks/builds porque no cambió código.
[Evidencia acumulada y capturas](../../output/playwright/comunicacion-inicial-n5/browser-verification.json).

### Continuación de apoyos con perfil persistente — 2026-10-18, 00:49 America/Lima

Se reabrió el perfil `8f53d3fe-6a8a-47e3-96de-a91a4a23e234` en Chromium; revisión
82/24 intentos confirmados antes de actuar. Fila H `batch.hiragana.h-row` (F.03.4)
estaba disponible y su introducción presenta は・ひ・ふ・へ・ほ. La práctica UI
registró diez respuestas de lectura por teclado: cinco guiadas/con apoyo y cinco
independientes, todas correctas. Después de recargar, los diez attemptId nuevos y
los 24 anteriores persistieron; revisión 114, 34 intentos, y Fila H aparece recorrida.

La selección de N5.02.5 por `lessonId` mostró 19 requisitos antes y 16 después;
siguen pendientes にほんご y otros nueve requisitos, por lo que la lección queda
bloqueada. N5.01.2 pasó de 59 a 55 y sigue bloqueada. Los apoyos no son lecciones
N5; los intentos automatizados son QA, no aprendizaje humano. No se abrieron
repasos ni se midieron pronunciación, escucha, habla o trazo manual. [Matriz y
alcance](../plan-curso-final/bloque-comunicacion-inicial-n5.md#continuidad-qa-de-perfil-persistente-y-apoyo-f03-4--2026-10-18-0049-america-lima) ·
[evidencia JSON](../../output/playwright/comunicacion-inicial-n5/qa-followup-20261018-0049-lima.json).

## Comunicación inicial N5 — correspondencia y recorrido focal (2026-10-18)

**Contrato/fuente:** `src/course/n5-communication-batch.json` alimenta las diez
lecciones editoriales N5.01.1–.5/N5.02.1–.5. Los IDs de partes, lecciones,
objetivos y tareas se mantienen estables; el adaptador y los generadores existentes
producen runtime/teaching sin crear sesiones adicionales. `check:n5-communication`
fija el mapeo editorial, los hashes de listas estables, modos y prerrequisitos,
pasos de enseñanza y que cada objetivo/ítem se enseñe antes de evaluarse. Salida:
[mapa de catálogo](../../output/verification/n5-communication-package-20261018/catalog-map.json).

**Reglas, entradas y salidas:** cada ID editorial enlaza unidad/parte, lección,
objetivos e ítems propios, tareas de escritura por teclado, modalidad y aristas de
prerrequisito. La guardia simula un fixture determinista con requisitos satisfechos
para comprobar oferta de las diez actividades; no cambia perfiles ni acredita
aprendizaje. Las modalidades declaradas por unidad no se infieren de una tarea de
teclado. N5 sigue draft y cada actividad requiere resolver sus gates reales.

**Correcciones y evidencia:** se reparó la puntuación duplicada en párrafos del
batch. Abrir Ayuda ahora registra uso de apoyo aunque se cierre sin mostrar pista;
la respuesta asistida no otorga recuperación independiente. Chromium verificó
N5.01.2 (asistida vs independiente, foco), N5.02.5 (respuesta escrita y borrador
tras reload) y N5.02.3 (`por favor` aceptado como significado correcto). Preparación
sintética y UI están separadas en [reporte QA](../../output/playwright/comunicacion-inicial-n5/qa-package-20261018/report.json).
No se recorrieron las otras siete lecciones; N5.01.3 15/15 sintética sigue excluida.
Teclado automatizado no prueba IME nativo, y QA automatizado no es aprendizaje humano.

**Cómo modificar:** editar solo el batch fuente, conservar IDs, ajustar enseñanza
y tarea cuando cambie la cobertura, regenerar por `build:ui`/`build` y extender
`check-n5-communication-batch.mjs` con invariantes de lote (no excepciones por
palabra ni evaluador global). Actualizar esta ficha, matriz y estado. No editar
proyecciones generadas a mano.

**Datos anteriores, comprobaciones y límites:** la guardia mantiene 10 lecciones,
48 ítems, 80 objetivos, 82 tareas y 19 apoyos; preserva prefijo 110/216/296,
Session v1, K/こ, N2 y N5 previos. `build:ui` y `build` pasaron en esta entrega;
la build raíz quedó en 199,0/200 KiB gzip. Logs: [mapa/check](../../output/verification/n5-communication-package-20261018/catalog-map.json),
[build:ui](../../output/verification/n5-communication-package-20261018/build-ui.log),
[build](../../output/verification/n5-communication-package-20261018/build.log).
La correspondencia lingüística se cotejó con Irodori Starter L2/L3; N5.01/N5.02
son IDs editoriales, no inventario/corte oficial JLPT. Revisión lingüística humana,
portadas únicas, derechos/fuentes, multimedia y publicación siguen pendientes; N5
global permanece abierto.

## Vista compacta de Fila K y entrada directa a Repasos (2026-10-21)

**Contrato y finalidad:** las demostraciones `demo.k-row` y `demo.k-words` se
presentan en un único paso cada una. El primer paso conserva juntos los cinco
signos y sus objetivos; el segundo conserva las tres palabras, lectura,
significado y objetivos de forma/lectura/significado. No se repiten ejemplos ni
tarjetas de contexto en la pantalla inicial; fuentes, modalidades y recorrido
quedan en el desplegable de detalles. La proyección muestra el significado desde
los objetivos del mismo paso.

**Compatibilidad:** los IDs antiguos de introducción se declaran como alias en
el plan de enseñanza. `decodeSession`, la reanudación de checkpoint y la
validación de presentación los interpretan como el paso compacto actual; los
IDs históricos, intentos, presentaciones y Session v1 se preservan. El generador
lleva estos alias al índice runtime y los payloads diferidos.

**Repasos y foco:** la acción primaria del Hub recibe foco al entrar, incluso en
estado vacío. Elegir un grupo inicia directamente su `reviewTaskIds`, sin la
pantalla intermedia de introducción. Al abrir práctica y cambiar de pregunta,
`inicio-cero.tsx` enfoca el campo disponible; el resultado enfoca su acción
primaria. El foco espera si el contenido diferido aún no montó el campo o si
este está deshabilitado.

**Archivos y modificación:** planes en `src/course/teaching.ts`; aliases en el
índice generado por `scripts/generate-teaching-runtime.mjs`; migración en
`src/course/session.ts`; vista en `prototipo-ui/study-introduction.tsx`; inicio
de grupos y foco en `prototipo-ui/inicio-cero.tsx`/`review-hub.tsx`; campo en
`prototipo-ui/beginner-practice.tsx`. Para modificarlo, cambiar la fuente,
regenerar índice/shards/payloads con los generadores existentes y ampliar las
guardias `check-course-teaching.mjs`, `check-teaching-flow.mjs` y
`check-review-session.mjs`.

**Comprobaciones y límites:** las guardias verifican el paso único, objetivos
conservados y migración de cursores/presentaciones legacy. En preview Chromium
aislado a 1280×800, `demo.k-row` mostró cinco formas y la acción principal; su
altura de documento fue 800 px. `demo.k-words` mostró las tres formas, lecturas,
significados y acción en el mismo viewport, también con 800 px de documento.
Repasos vacío enfocó «Continuar recorrido»; con cinco preguntas sintéticas,
«Practicar disponibles» abrió la primera pregunta y enfocó su campo. El estado
de QA no es aprendizaje real. La ficha no afirma comprobación móvil, IME físico
ni revisión lingüística humana.

### Guardia editorial transversal de puntuación (2026-10-18)

`scripts/check-course-teaching.mjs` revisa párrafos de planes reales para evitar
dos puntos consecutivos, omite URLs y elipsis de tres puntos, y demuestra rechazo
con una copia de fixture mutada. En `npm run check:teaching` ambas aserciones
nuevas se ejecutaron antes de que el comando terminara con código 1 en una
aserción preexistente de orden: el checkout contiene planes locales N5 de verbos/
inflexiones que no están en su lista esperada. No se alteró esa edición parcial.
No valida calidad editorial general. La guía
define el escenario de Ayuda: abrir, cerrar sin pista y responder deja el intento
asistido; una tarea nueva sin ayuda queda independiente. Ese escenario ya tiene QA
Chromium focal previo; no se repitió en esta tarea de proceso. No se añadió prueba
de fuente para `openHelp`; véase la [guía de modificaciones](../desarrollo/guia-de-modificaciones.md).

## Recuperación de foco C00 (2026-10-23)

Se recuperan los tres componentes de `dc1dde1`, sin sus documentos históricos.
La práctica posee el foco de entrada/resultado y el reproductor ofrece una
acción accesible; espera disponibilidad de perfil/payload/audio. Replays notifican
el final para devolver foco al campo. No cambia Session v1, IDs ni guardas IME.
`npm run typecheck:ui`: exit 0. La build heredada exit 0 se conserva en el
worktree `t3-57e04a1c/output/verification/enter-flow-r2-20261023/`.
QA funcional independiente y AU03c H02/H03 siguen pendientes; recuperar el
candidato no cierra esos hallazgos.

### AU03c H02/H03 — corrección y QA C00

Recorrido recibe `overview.next` y `continueStudy` del controlador, igual que
Inicio: no busca otra primera lección elegible entre unidades ni reabre una
completada por su orden visual. Los estados resume/learn/review/blocked/complete
siguen la misma transición responsable; repetir una actividad continúa siendo
una acción explícita. `responseInstruction` en `src/course/response-contract.ts`
consume `response-instructions.json`; la vista no incluye modelos resueltos en
sus consignas de formato. Los prompts editoriales explícitos conservan prioridad.

No cambia el evaluador, IDs ni intentos anteriores. Los intentos históricos no
se borran ni reclasifican; la evidencia histórica puede contener intentos del
modelo visible anterior. Para modificar una consigna genérica, editar el JSON;
para una tarea, editar su tabla dueña. Consumidores: práctica y controlador/
Recorrido.

Chromium real, contexto efímero del origen 5199, perfil QA sintético: siete
respuestas por APIs reales completaron vocales; Recorrido abrió
`demo.vowel-words`, la decisión vigente de Inicio, sin sumar intentos. Recuperación
`independent.reading.kana.a`: «Escribe la lectura con letras latinas.» sin modelo;
respuesta enviada por UI: correct, assisted=false, un intento nuevo. Evidencia:
`output/verification/c00-route-model-20261023/results.json` y captura.
El primer ensayo del harness omitía recargar tras preparar el store y leyó el
estado React anterior; corregido el harness, sin cambio adicional de producto.
T3 snapshot falló dos veces por timeout de 15 s; fallback Playwright documentado.
No acredita elegibilidad natural, uso humano ni IME físico. Build integrada y QA
independiente de foco siguen pendientes para cerrar C00.

### C00 cerrada (2026-10-23)

QA independiente aprobada en `output/verification/c00-independent-focus-20261023/`:
K/かお, dos envíos Enter, pausa/reanudar, error/retry y dos preguntas consecutivas
del pasaje D12 con cuatro clips reales, replay y `ended.isTrusted=true`, sin
saltos ni duplicados. SHA-256 finales de los tres componentes coinciden con raíz.
H02/H03 conservan su QA separada. Build UI integrada: exit 0, log
`output/verification/c00-c01-build-ui.log`; se mantienen avisos Vite de tamaño de
chunks e import dinámico ineficaz. Las pruebas son Chromium sintético, no IME
físico, elegibilidad natural ni uso humano. C06 conserva su matriz amplia.

## C02 — rondas D14 sin modificar Session v1 (2026-10-23)

`practice-policy.json` posee el máximo por nivel (12 F–N4, 16 N3–N1) y el
fallback de bancos mixtos. `practice-round.ts` proyecta ventanas sobre el orden
íntegro de tareas; `inicio-cero.tsx` muestra ronda/pregunta y
`beginner-practice.tsx` identifica el paso a la siguiente ronda, también en abiertas.
No corta ni renumera el banco, no modifica `Session.round` ni marca la lección
completa al terminar la primera ventana. Recargar conserva el cursor histórico.

Dos pruebas focales cubren 56 tareas en cinco rondas, límites superiores y bancos
mixtos. Fixture sintética en Chromium T3: índice 11→12, ronda visual 1→2, mismo
`Session.round`, `completed: []` y foco en el campo siguiente. Evidencia:
`output/verification/c02-rounds-20261023/browser.json`; build integrado y límites
en la misma carpeta. No se registró aprendizaje humano en un perfil persistente.
Para cambiar tamaños, editar la política y comprobar límites/continuidad; para
cambiar contenido o evidencia, usar sus contratos dueños, no las vistas.

## C02 — revisiones docentes e historial (2026-10-24)

`versionTeachingPlans` en `scripts/lib/content-teaching-revisions.mjs` asigna IDs deterministas al cambiar un modelo, sus ítems u objetivos. `build-content-batches.mjs` compara el artefacto anterior antes de escribir. Las revisiones guardan su cobertura original; los alias solo representan contenido equivalente. El fallback sin fechas conserva la cobertura más antigua, incluso vacía.

`session.ts` reabre la explicación revisada y conserva tarea, borrador, ronda e historial. Migrar no crea presentaciones. Terminar la explicación añade una presentación completa con fecha real; el decoder valida cada evento contra su revisión sin depender de eventos posteriores. La UI explica la reapertura. El índice compacto transmite cobertura histórica; no se cambian IDs de tareas ni Session v1.

Dos regresiones del helper fallaron antes de la corrección y pasan después; typecheck y guardia docente focal pasan sobre la base actual. Falta regenerar desde `29d8fad` y verificar el decoder real con el índice nuevo tras resolver dos lecciones con tres patrones. Esta integración no cierra C02 ni declara la migración completamente comprobada.

La práctica puede declarar `Lesson.requiredIntroducedObjectiveIds` cuando el modelo se enseña en otra lección. `catalog.ts` exige un proveedor curricular anterior y valida referencias; `eligibility.ts` requiere exposición observada o legacy compatible, sin inferir recuerdo. El campo atraviesa el índice compacto como metadato de lección. `check-external-models.mjs` reprodujo apertura prematura (exit 1) y pasa tras la corrección (exit 0); typecheck pasa. Su aplicación a las dos fuentes y el control integrado quedan pendientes de la pieza de densidad.

El control de ruta ejecutó las nuevas fixtures, pero termina en exit 1 por referencias canónicas cruzadas sin `supportObjectiveIds` en las unidades generadas tras integrar aliases. Se corregirá en la proyección, sin relajar el validador; no se atribuye el fallo a la nueva compuerta. Evidencia: `output/verification/c02-pool-20261023/route-external-model.log`.

**Integración final C02:** derivados regenerados desde el artefacto histórico `29d8fad`; el decoder real y su índice nuevo se verifican sin omitir la prueba. Se conservan 17 pasos históricos revisados/49 objetivos añadidos en la fixture real, replay de presentaciones repetidas y cobertura antigua exacta. Se corrigió además la selección del primer paso pendiente y la eliminación de la marca opcional al entrar a práctica para que JSON ida/vuelta conserve el contrato. Guardias, compatibilidad histórica, typecheck y build UI exit 0; 91 pruebas. Evidencia final: `output/verification/c02-integrated-20261024/` y las dos muestras Chromium enlazadas desde la ficha de contenido/audio.
