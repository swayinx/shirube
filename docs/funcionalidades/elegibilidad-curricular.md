# ELEGIBILIDAD-01 · Requisitos curriculares y presentación observada

**Estado vigente (G0 parcial, 2026-10-22):** R2 corrige la derivación de ruta para
considerar proveedores alternativos válidos; `check:course-route` y `npm run typecheck`
pasan, incluido el caso que antes producía un falso ciclo. El censo de 53.250 vínculos
y su bloqueo por `audio.modelo.palabra.ao` son evidencia de R1 heredada, no reejecutada
en R2. Esto no ratifica G0. Todas las entradas siguen draft; preview no equivale a
revisión humana, dominio ni publicación.

## Candidato G1-B desde C2 · ronda autorizada 2026-10-23

Autorización expresa de otra ronda acotada, Sol high/perfil actual, máximo dos
candidatos; nueva revisión independiente a cargo del coordinador. Se importaron
solo los 792 archivos `src/`/`scripts/` exactos de `c5c9faa` sobre `44e6970`.
El resto documental conserva main. C2 previo ya tenía 669 JSON y focales exactos
aprobados contra 77; ese antecedente no aprobaba rendimiento ni integración.

Implementación de esta ronda: `session.ts/evaluatedAttempts` construye directamente
sus registros derivados, usando la misma regla `meaningTargetMismatch` que
`evaluateAttempt`, sin copiar el evento completo ni los arrays retornados por el callback de `flatMap`.
`indexLearningFacts` construye explícitamente los cuatro campos del índice de
repasos. `unmetPrerequisiteFactsFor` conserva internamente identidad/relación como
número con signo (introducción `-(id+1)`, recuperación `id`); los consumidores
resuelven los IDs y la introducción local dentro del contexto. Los objetos públicos
se materializan y copian antes de retornar, como en C2. `publicationBlocked` evita
construir diagnósticos para un objetivo no publicado, cuyo bloqueo ya es seguro;
los publicados siguen pasando la revisión completa. Sin cambios de política.

Entradas/salidas, motivos/orden/conteos, A/B/A, modos, audio por tarea y Siguiente
práctico siguen iguales; contexto nuevo en cada llamada, sin caché entre llamadas
ni freeze al caller. No cambia Session v1, migración, snapshots, append/CAS o datos
previos. Solo `session.ts` y `eligibility.ts` difieren productivamente de C2.
Para ampliar, mantener la regla común y comprobar ruta/Inicio/repasos, selector,
mutaciones anidadas y de catálogo/medios/revisión, copias y materialización eager.

**Estado vigente (R7, 2026-10-23):** de58 aprobado exclusivamente en alcance
G1-B e integrado por el coordinador en main junto con 2b. Goal de esta ronda
completado; contrato externo, fuentes y algoritmos siguen idénticos a de58.
R7: revisión de código y 43 comparaciones completas/focales exit 0; 669 registros
R6 reconstruidos (496 lección/150 tarea/15 proyecciones/8 arrays) auditados con
comando exit 0 y reutilizados, sin reejecución R7. El exit 1 del export JSON R6
se conserva con su procedencia. Build R7 único exit 0, perf 143,9/150 ms,
budget 69.126/204.800 gzip. Navegación temporal Inicio/Recorrido/legacy 288:1 安全,
borrador/ayuda tras recarga, 0 intentos; T3 dos fallos registrados → Playwright.
Materialización eager, mutabilidad, modos/introducción/audio/A-B-A/copias pasan
en alcance comprobado. Sin revisión humana, uso real, estabilidad ni ratificación
de G0–G3/G4; D05–D08/producción bloqueados. No se repite producto en este cierre.
[PERF-01: evidencia persistente, procedencia, límites y siguiente dependencia](carga-del-curso.md#cierre-r7--g1-b-verificado-e-integrado-2026-10-23).

## Contrato

`eligibilityForLesson(lessonId, session, { access })` devuelve:

```ts
{
  eligible: boolean,
  missingPrerequisites: { objectiveId: string; modality: Modality; reason: string }[],
  newObjectiveIds: string[],
  reasons: string[]
}
```

`missingPrerequisites.objectiveId` identifica el objetivo base que falta. Una lección solo es elegible si **todas** las tareas que su vista actual renderiza pasan sus requisitos y el acceso permite su estado editorial. Esto evita mostrar una secuencia agrupada como disponible si dentro contiene preguntas cuyas bases aún faltan.

`eligibilityForTask(task, session, { access })` aplica el mismo contrato a una sola tarea. Durante el recorrido de una lección, `eligibilityForLesson()` le pasa los objetivos declarados por esa lección como presentaciones locales: permiten satisfacer una arista `introduced` después de la explicación, sin registrar aún un evento persistido. `newObjectiveIds` continúa comparándose solo contra presentaciones observadas en la sesión. La recuperación `independent-recall` nunca se satisface con estas presentaciones locales.

Los dos modos de acceso tienen límites distintos:

- `preview` permite desarrollar contenido draft, conserva sus prerequisitos y explica que el contenido sigue sin revisión editorial.
- `published` exige que cada objetivo esté publicado y tenga una revisión `approved` válida del objetivo y sus requisitos, más una revisión `approved` del contenido de su ítem y fuente pertinente. Una bandera `status: 'published'` por sí sola no abre acceso. Actualmente los 28 objetivos y los 16 ítems siguen draft; no hay revisiones aprobadas ni lecciones publicables.

Una revisión aprobada declara `reviewer`, `reviewedAt` ISO UTC parseable y `scope`. Para publicar un objetivo, su alcance debe incluir `objective` y `prerequisites`; el ítem asociado debe cubrir `reading`, `form` o `meaning` según la dimensión y siempre `source`. Draft solo conserva una nota de pendiente. El validador rechaza registros inválidos y cualquier objetivo publicado sin ambos registros aprobados. Esta compuerta evita que un cambio de bandera simule revisión humana; no crea ni atribuye revisiones.

`nextLearningStep(session, { access })` es una sugerencia sin mutar sesión ni guardar fechas. Devuelve `{ lessonId, reason, kind }`, con `kind` en `resume | learn | review | complete | blocked`:

- La fase `practice` conserva la pregunta activa. En `preview` puede reanudar incluso una sesión legacy incompleta, con aviso de que no acredita sus bases. En `published`, si la actividad no pasa requisitos y revisión, devuelve `blocked` con el mismo `lessonId`; no modifica la sesión. Los motivos de Home son legibles y no exponen IDs curriculares internos.
- Una sesión iniciada en fase `intro` retoma la introducción seleccionada en `preview`, incluso si esa lección se había completado antes. En `published`, una introducción no elegible también queda bloqueada.
- Desde una sesión vacía busca el primer candidato elegible en `learningPathLessonIds`, orden editorial explícito del catálogo. La aplicación de palabras va antes del repaso de vocales; los repasos siguen siendo rutas de sesión, no unidades didácticas.
- Al completar una actividad examina los candidatos pendientes por su propio grafo, sin usar `lessonIndex` para desbloquear. Una aplicación de vocales puede habilitarse sin marcar `demo.vowels` como completada; las palabras K necesitan solo los componentes declarados para `かお・こえ・いけ` (`か`, `こ`, `け`, `お`, `え`, `い`), no `き` ni `く` ni el cierre editorial de toda la fila.
- `complete` significa que se recorrió la secuencia editorial configurada. No significa dominio, recuerdo suficiente ni certificación.

`learningFacts(session)` separa dos proyecciones observadas:

```ts
{
  introduced: { objectiveId; lessonId; source: 'lesson-introduction'|'legacy-sin-fecha'; at?; presentationId? }[],
  independentRecall: { objectiveId; modality; lessonId; attemptId; at }[]
}
```

Una presentación registra solo que se inició la práctica de una lección curricular después de su introducción. El catálogo declara `Lesson.introducedObjectiveIds`: son los objetivos que la explicación/Forms realmente muestra, aunque no todos tengan una tarea evaluada en esa lección. Por eso la introducción léxica presenta también lectura y forma de palabras como `word.ai`, mientras sus tareas actuales evalúan producción escrita y significado. Las lecciones de repaso declaran una lista vacía. Esta declaración no acredita un acierto ni recuperación. Una recuperación independiente procede de un intento observado `correct`, no asistido, no guiado, no corregido y que no haya sido reclasificado como `redirected`; incluye su intento y fecha originales. Lectura y recuperación de significado permanecen como objetivos distintos; una lectura no acredita escucha, teclado, trazo ni habla.

## Reglas y fuente de requisitos

`Objective.prerequisites` es un conjunto explícito de aristas. Cada arista declara objetivo, modalidad, criterio `introduced | independent-recall` y motivo; no se deduce del título, índice, capítulo o tarea cercana. Las aristas presentes en el primer lote usan `independent-recall` para las bases kana de la fila K y las palabras. Una sola recuperación independiente observada sirve como **compuerta provisional** para dejar practicar una aplicación; no estima suficiencia, retención, probabilidad ni dominio. Es una decisión de acceso revisable, no un umbral psicométrico.

Los objetivos de vocales carecen de prerrequisitos y el objetivo nuevo nunca se exige a sí mismo. La fila K depende de su vocal correspondiente. Los objetivos de palabra dependen de cada kana que componen su forma, para escritura y significado también; el significado conserva su dimensión léxica propia. Los motivos describen las bases en términos de cada objetivo. No hay prerequisito de escucha porque la muestra no evalúa audio. El [método adaptativo, sección 2](../metodo-adaptativo-frecuencia-kanji-y-despliegue.md#2-selección-de-la-siguiente-actividad) exige separar requisitos por modalidad, mantener selector curricular aparte del programador de memoria y evitar pesos o umbrales sin validar.

El orden sugerido está declarado en `src/course/catalog.ts` como `learningPathLessonIds`. No es calendario, frecuencia, ni una ruta de dominio. No se usan vencimientos, horas ni intervalos; `src/learning/engine.ts` y sus repasos no participan.

### Orden derivado por proveedor curricular (2026-10-22)

`prerequisiteOrderedPath()` conserva el rango candidato como desempate. En cada paso
elige la primera lección candidata cuyos requisitos tengan, cada uno, al menos un
proveedor válido ya ordenado; así admite alternativas sin fijar una arista a un
proveedor que forme un ciclo evitable. Para `introduced`, el proveedor es una lección
curricular no repasada que declara el objetivo en
`introducedObjectiveIds`; para `independent-recall`, debe contener una tarea `independent`
cerrada del mismo objetivo/modalidad. Se excluyen repaso, guía y `open-response` —que
se registra como `submitted-for-review`, nunca como acierto—. La guardia global comprueba
el orden de pasos cuando la introducción ocurre en la misma lección. Los requisitos sin
proveedor válido y los ciclos reales —cuando ninguna lección pendiente puede empezar con
los proveedores ya disponibles— conservan sus errores explícitos; no se acepta la existencia
aislada del objetivo. Las pistas/correcciones siguen excluidas de la recuperación
observada por `learningFacts()`; la ruta declara una oportunidad independiente, no un
intento real.

La entrada es la lista candidata junto con lecciones y objetivos; la salida son IDs de
lección reordenados. `prerequisiteOrderIssues()` aplica el mismo criterio en
`check-course-route` y `check-global-course`. Para cambiarlo, edita el algoritmo y sus
negativos en esos dueños y regenera `lesson-payloads/catalog-index.json` y
`level-shards/manifest.json`; no edites esos derivados a mano. El runtime consume esa
ruta en elegibilidad, estudio e Inicio. Solo cambia el orden pedagógico: `lessons[]`, sus
IDs/tareas/bancos y los índices persistidos de Session v1 permanecen iguales.

## Presentaciones y compatibilidad

`Session.version` permanece en `1`. `presentations` es opcional para que una sesión guardada antes de este cambio conserve exactamente su forma. `freshSession()` crea `presentations: []`. `beginLessonPractice(session)` actúa solo desde `intro`: cambia a `practice`, marca `started` y añade un evento con ID/fecha reales, `lessonId`, los IDs de `introducedObjectiveIds` y `source: 'lesson-introduction'`. El validador comprueba referencias, pertenencia de ítem y unidad, duplicados y que los repasos no declaren introducciones; el decodificador solo acepta objetivos declarados por esa lección. No agrega evento desde listado, elegibilidad, recomendación ni repaso. Los repasos no crean presentaciones introductorias.

`decodeSession()` admite sesiones antiguas sin `presentations` y no les inserta el campo, reescribe intentos ni fabrica fechas. Cuando el campo existe, valida tipo, ID único, fecha parseable, fuente, lección curricular y referencias declaradas por esa introducción. `learningFacts()` puede derivar introducción legacy sin fecha de lecciones en `completed` o de la lección activa en fase `practice`; usa la declaración del catálogo y etiqueta la procedencia como `legacy-sin-fecha`. Cuando hay evento explícito para una lección, no lo mezcla con una proyección legacy parcial. Esa señal solo cuenta como presentación, nunca como recuperación independiente. El recorrido de muestra presenta todas las dimensiones que pregunta `demo.review-mixed`, incluida la lectura de `word.ai`, sin afirmar que cada dimensión haya sido recuperada. No se cambia `catalogVersion`: IDs, respuestas, tareas y compatibilidad de sesión siguen iguales, y el almacén de perfiles exige igualdad exacta de esa versión.

## Archivos, edición y consumidores

- `src/course/catalog.ts`: edita objetivos y aristas, estados draft/publicados, revisiones editoriales, `Lesson.introducedObjectiveIds` y la ruta `prerequisiteOrderedPath()`. No marcar como publicado hasta contar con registros aprobados y alcances apropiados; no inventar revisor ni fecha. Para cambiar lo presentado, editar explícitamente esta lista a partir de lo que muestra la explicación; no inferirla de las tareas completadas. Cada arista requiere motivo; ejecutar la validación al cambiar referencias o modalidad. `Lesson.coverMediaId` apunta por ID a `cover.reference.<art>` mientras `art` se conserva como alias legacy; no se declara fuente, licencia ni revisión. La portada real de la unidad permanece pendiente.
- `src/course/session.ts`: dueño de `Presentation`, `beginLessonPractice`, la sesión inicial y el decodificador. No escribir a localStorage/IDB desde aquí. Cambiar la forma de un evento requiere revisar compatibilidad antes de hacer requerido el campo o incrementar versión.
- `src/course/eligibility.ts`: dueño de hechos derivados, elegibilidad por tarea/lección y siguiente sugerencia; consume `learningPathLessonIds` sin reordenarlo. `src/course/selection-policy.json` declara los tonos de unidad preferidos y si requieren recuperación independiente; las unidades y sus tonos proceden de `DidacticUnit`. Para cambiarlo, editar la política y sus fixtures en las dos guardias focales. No cambia sesiones ni su versión. La elegibilidad por `independent-recall` sigue exigiendo un intento correcto observado, sin ayuda/corrección/redirección. No implementar intervalos de memoria o dominio en este archivo.
- `src/course/validate-catalog.mjs`: informa validación del grafo y orden editorial. `scripts/check-course-route.mjs` cubre proveedores/precedencia publicados, alternativas que evitan un falso ciclo y negativos de repaso, guía, abierta, proveedor ausente y ciclo; `scripts/check-global-course.mjs` repite el censo sobre el runtime generado y exige proveedores anteriores por ruta o, para una introducción en la misma lección, por paso.
- `docs/funcionalidades/contratos-curso.md` sigue siendo la fuente de catálogo y objetivos; esta ficha registra únicamente elegibilidad y presentación. Actualizar el índice funcional al integrar.

## Comprobación y límites

- `node_modules/.bin/tsc --ignoreConfig --noEmit --target ES2022 --lib ES2022,DOM --module ESNext --moduleResolution bundler --strict --skipLibCheck --esModuleInterop --types vite/client,node src/course/catalog.ts src/course/session.ts src/course/eligibility.ts prototipo-ui/beginner-course.ts prototipo-ui/beginner-input.ts` — typecheck enfocado.
- `node src/course/validate-catalog.mjs` — verificación de IDs/referencias, criterios/modalidades, ciclos, aristas y camino editorial.
- `node scripts/check-course-eligibility.mjs` — sesiones frescas/legacy, presentación real y duplicada, cobertura de introducción para cada tarea del repaso final (`word.ai` lectura incluida), fallback a Fundamentos, bandera publicada con revisión draft bloqueada, reanudación publicada bloqueada sin mutación y motivos sin IDs, ayudas, redirección de significado, prerequisitos y aplicación antes de completar una lección/fila.
- `node scripts/check-n5-nominal-batch.mjs` — elegibilidad nominal tras 17 kana recuperados independientemente, `next` prioriza una actividad nominal sin completados ficticios, selección estable entre aplicaciones y bloqueo cuando falta una base o solo consta evidencia asistida.
- `scripts/check-course-route.mjs` comprueba que la ruta derivada coincide con el runtime, que nominal queda después de ga/vocales y que cada vínculo tiene proveedor curricular anterior por ruta (o anterior por paso si `introduced` ocurre dentro de la lección). El censo global del corte documentó 0/53.250 violaciones; la guardia completa queda limitada en este worktree por el audio disponible ausente indicado arriba.
- Evidencia R1 heredada (2026-10-22, no reejecutada en R2): `npm run typecheck` y `npm run check:course-route` terminaron con código 0. `npm run check:global-course` informó 53.250 vínculos (47.088 `independent-recall`, 2.830 introducciones por pasos), 0 violaciones/pares afectados y después falló porque falta el archivo local `audio.modelo.palabra.ao`. Chromium aislado en `/#estudio` mostró 413 actividades (vocales 0, ga 33, nominal 51), sin errores de página. No se ejecutó `npm run build`: repetiría las suites 20k/pool/audio/muestras expresamente excluidas por ese encargo; no se declara build completo.
- Evidencia R2 focal (2026-10-22): el fixture `ruta-a`, con proveedor B dependiente de la introducción de A y proveedor B libre, deriva `proveedor-b-libre → ruta-a → proveedor-b-dependiente`; mantiene todos los vínculos y deja rechazados el ciclo real, la ausencia de proveedor y los proveedores inválidos. `npm run check:course-route` y `npm run typecheck` terminaron con código 0; la ruta generada coincide con la derivada. No se ejecutaron el censo global, Chromium ni build; las reservas de R1 siguen pendientes.
- No se añadió un motor de memoria, un modelo de dominio, umbral estadístico, selección parcial de tareas para la UI, ni ninguna revisión editorial. El consumidor actual presenta todas las tareas de una lección agrupada; por eso la elegibilidad a nivel de lección sigue siendo atómica, aunque la API por tarea ya permita desarrollar una cola parcial después.
- `scripts/simulate-learner.mjs` / `npm run simulate:learner` usa respuestas sintéticas marcadas como fixture, recorre la siguiente lección elegible y falla si la ruta queda sin opciones. En el corte G0 el bloqueo visible es `batch.n5.d01.l01`: faltan archivos de audio para tareas auditivas.
- Con `--level`, el simulador agota primero `previousRoute`, decodifica ese estado como Session v1 y solo entonces abre el nivel solicitado. La selección temporal del fixture no reordena `lessons[]` ni `learningPathLessonIds`; `npm run simulate:learner -- --level N3` comprueba el snapshot previo F→N4 y el recorrido F→N3. El fixture no equivale a uso real ni revisión humana.
- Antes de publicar, una persona debe revisar contenido y requisitos. Para activar cola parcial, la vista tendrá que filtrar por `eligibilityForTask` y explicar qué objetivos quedan pendientes; no basta con mostrar una lección que pase parcialmente.


## F.06 y recuperación conceptual (2026-10-17)

El catálogo incorpora 48 objetivos del lote y 261 en total, con requisitos por modalidad y publicación bloqueada mientras siga draft. Cada consigna conceptual tiene objetivo propio; ser competente con el teclado no se infiere de usarlo. Las modalidades inaplicables están declaradas; lectura y producción léxica solo figuran presentes donde existen tareas. La familia breve conserva idioma/sistema explícitos también en repaso.
[Contrato, fuente editable y evidencia](../plan-curso-final/lote-yoon-hiragana.md).


## Prioridad entre lecciones elegibles (2026-10-22)

La política declara `preferredNextStepUnitTones: ["application"]` y exige que la
actividad preferida declare al menos una arista `independent-recall`. Tras conservar
las ramas de reanudación y los gates de acceso/elegibilidad, `nextLearningStep()`
elige la primera actividad elegible cuya unidad didáctica tenga ese `coverTone` y
cuya actividad dependa de recuperación independiente observada;
la clasificación proviene de `DidacticUnit`, sin mapa curricular duplicado. El
orden de `learningPathLessonIds` desempata aplicaciones elegibles. Si ninguna está
lista, se conserva la primera lección elegible del recorrido (incluido Fundamentos).
La ruta estática, los proveedores y los índices de sesión no cambian.

Las guardias comprueban orden de proveedores, los 17 kana con recuperación
independiente y `completed` vacío, selección de la aplicación nominal, desempate
estable entre aplicaciones, fallback a Fundamentos, ausencia individual/asistida,
roles de identidad, reanudación y snapshot intacto. Las reglas de acceso publicado
y revisión siguen en vigor. Esto no acredita dominio, escucha, revisión humana ni
publicación.
