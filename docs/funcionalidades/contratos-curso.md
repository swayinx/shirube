> Último corte comprobado 2026-10-17: 216 ítems/296 objetivos/1093 tareas/110 lecciones/42 unidades. N5 grande está en autoría, no incluido. [Lote F.07](../plan-curso-final/lote-moras-especiales.md) y [estado único](../estado-actual.md). Las cifras anteriores del cuerpo conservan contexto histórico.


# Contrato compartido de catálogo y sesión del curso

**Fecha:** 15 de octubre de 2026. **Estado:** catálogo compartido y contrato verificable implementados; objetivos/unidades/contenidos siguen en borrador. Typecheck, validación de catálogo y comprobaciones puntuales de decodificación completados. No acredita revisión lingüística, dominio ni recorrido de UI.

## Fuentes y responsabilidades

- `src/course/catalog.ts` conserva la fuente inicial y agrega los lotes JSON mediante `fundamentals-batch.ts`, `kana-extension.ts` y `course-batch-adapter.ts`. Los catálogos dueños contienen ítems, objetivos, tareas, lecciones, unidades y requisitos; los adaptadores componen el catálogo compartido sin mover aprendizaje a la UI. `catalogVersion` se conserva. Ninguno guarda estado ni contiene acceso a navegador.
- `src/course/session.ts` posee los tipos `Attempt`/`Session`, la sesión inicial, evaluación, navegación y `decodeSession`. Recibe valores de sesión como datos; no lee ni escribe `localStorage` o IndexedDB.
- `prototipo-ui/beginner-course.ts` conserva la fachada histórica para consumidores existentes. Reexporta el catálogo y núcleo compartido, además de `storageKey` y `loadSession()`. Este último solo lee el guardado legacy `shirube.ui.beginner.v1`; no lo escribe ni migra.

La UI conserva todos sus exports previos: `Item`, `Task`, `Lesson`, `Attempt`, `Session`, `items`, `lessons`, `vowels`, `kRow`, `vowelWords`, `kWords`, `itemFor`, `freshSession`, `storageKey`, `loadSession`, `normalise`, `expectedAnswer`, `matchesMeaning`, `evaluateAttempt`, `recordAnswer`, `nextTask`, `nextLesson` e `independent`. `catalogVersion` es nuevo. Los IDs de ítems, tareas y lecciones no cambian; `Session.version` continúa en `1`.

## Catálogo, unidades y revisión

`items`, `vowels`, `kRow`, `vowelWords`, `kWords`, `objectives` y `lessons` son la única fuente de estos arrays. Editar aquí los contenidos y tareas existentes sin clonarlos en vistas/controladores; conservar IDs al corregir la fuente o redacción, y reservar un ID nuevo si cambia la identidad de la tarea. Los ítems léxicos declaran `componentIds` explícitos; sus requisitos no se derivan del título ni de coincidencias heurísticas del texto.

Los ítems registran `source` y un contrato `review` draft/approved. Draft conserva nota pendiente; approved exige revisor, `reviewedAt` ISO UTC válido y alcances específicos. Las palabras son candidatas con fuentes enlazadas; las filas de kana refieren al subtema editorial. El estado actual no afirma que una persona haya revisado las fuentes o el japonés: ningún objetivo ni ítem está aprobado. No añadir audio, ilustración didáctica, licencia ni dictamen que no exista.

`objectives` contiene actualmente 213 IDs estables por ítem y dimensión de habilidad. Vocales/fila K y los lotes de kana tienen objetivos de decodificación; las palabras candidatas declaran por separado decodificación, producción escrita y recuperación de significado cuando cada contrato aplica. Una ausencia de tarea enlazada deja un objetivo en el mapa como borrador, no acredita aprendizaje. `Task.objectiveId` vincula cada tarea con una sola dimensión; `objectiveForTask(task)` la resuelve y falla explícitamente si falta. Completar una lección o ruta de repaso no marca automáticamente objetivos como logrados.

Cada `Task` lleva `responseSpec` con idioma, sistema de escritura/respuesta y medio de entrada. Actualmente, lectura de kana responde en japonés romanizado (`ja/romaji`, teclado), las tareas léxicas de forma generadas desde tablas declaran hiragana o katakana según la escritura de su lectura aceptada, y recuperación de significado en español (`es/free-text`, teclado). La tarea de forma conserva la grafía canónica y permite su alternativa de lectura en kana; así el convertidor produce una respuesta aceptada aunque el lema use kanji o mezcle kanji con katakana. Las demás tareas de forma declaran explícitamente su sistema en su catálogo. `inputModeForResponse(spec)` convierte sistemas explícitos compatibles con teclado a `latin`, `hiragana` o `katakana`; otros medios/sistemas fallan como familia todavía no soportada. `validateTaskContract()` comprueba sistema, idioma, dimensión y objetivo. La UI y `decodeSession()` consumen el mapeo explícito; el buffer `pendingLatin` se comprueba usando el sistema declarado. El medio `keyboard` no equivale a objetivo de competencia de teclado: es el dispositivo usado para responder; una futura evaluación de esa modalidad debe declarar su propio objetivo. Escritura manual y habla también tienen lugar separado.

Los prerrequisitos se declaran por objetivo e incluyen ID, modalidad, tipo y motivo. Las correspondencias K requieren la vocal correspondiente; los objetivos léxicos declaran las kana componentes. Recuperar significado conserva la dimensión `lexical-meaning-retrieval`, diferenciada de decodificar su lectura romanizada, aunque ambas usen modalidad de lectura de entrada visual. El grafo sigue en draft; `src/course/eligibility.ts` lo usa para una compuerta provisional de acceso, no para estimar dominio ni seleccionar repasos por memoria. Véase el contrato detallado de [elegibilidad y presentación observada](elegibilidad-curricular.md).

Las tres primeras unidades de `didacticUnits` corresponden a [unidades y portadas](../plan-curso-final/unidades-y-portadas.md); los lotes JSON posteriores aportan otras unidades bajo el mismo tipo y validador:

| Unidad propuesta | Lección(es) actuales | Estado del mapa |
|---|---|---|
| `ud.fund.hiragana.vocales` | `demo.vowels` | `F.03.1`, apoyos `F.02.1` y `F.02.2`; draft |
| `ud.fund.mora-y-vocales-seguidas` | `demo.vowel-words` | `F.02.3` y apoyos pertinentes de `F.02.4`; draft |
| `ud.fund.hiragana.k-y-aplicacion` | `demo.k-row`, `demo.k-words` | Solo parte K de `F.03.2`; draft |

Cada requisito declara por separado lectura, escucha, teclado, escritura manual, producción escrita y habla. `present-demo` describe presencia en la demostración, no revisión o dominio; `proposed` todavía no existe como evaluación en estas lecciones; `not-applicable` conserva una razón de alcance. Las cubiertas se declaran en `cover-plan.json`: cada destino está seleccionado o explícitamente pendiente, con unicidad requerida; un pendiente no lleva asset. `reviewLessonIds` identifica repasos transversales fuera de `didacticUnits`; no cuentan como unidad, lección curricular nueva ni portada.

En particular, `demo.vowel-words` hoy evalúa producción de forma y recuperación de significado; no tiene tareas de lectura kana→romaji ni escucha. Su introducción/Forms sí declara lectura, forma y significado de las tres palabras mediante `Lesson.introducedObjectiveIds`; esa presentación no acredita recuperación. La tarea de lectura de あい está en `demo.review-mixed`, ruta de repaso, y requiere que el objetivo ya haya sido presentado.

`validateCatalog()` informa IDs duplicados, colisiones históricas de taskId con identidad compuesta por lección, referencias faltantes, consistencia objetivo/respuesta, introducciones declaradas, revisiones editoriales, ciclos y requisitos únicos de las seis modalidades. Un objetivo `published` requiere revisión aprobada de `objective` + `prerequisites` y revisión del ítem que abarque el contenido pertinente (`reading`/`form`/`meaning`) + `source`; cambiar solo la bandera no publica contenido. El comando `node src/course/validate-catalog.mjs` ejecuta la misma validación y sale con error ante una inconsistencia. La fotografía de 16 ítems/41 tareas/28 objetivos/6 lecciones/3 unidades que seguía en este párrafo era del prototipo previo a los lotes y es histórica; el estado integrado actual se registra en [lote kana](../plan-curso-final/lote-kana-extension.md). Se conserva la colisión histórica del ID `review.writing.word.ao` en dos repasos distintos; la identidad persistida de un intento incluye también `lessonId`, y el validador confirma esa clave compuesta.

No ampliar lecciones en este contrato. La ficha de [unidades/portadas](../plan-curso-final/unidades-y-portadas.md) mantiene la partición editorial; este archivo enlaza esa propuesta con los IDs existentes de la demo.

## Sesión y decodificación

`freshSession()` entrega el contrato v1. `recordAnswer`, `nextTask`, `nextLesson`, `normalise`, `expectedAnswer`, `matchesMeaning`, `evaluateAttempt` e `independent` conservan el comportamiento conocido. En particular, «amor» al pedir lectura de あい se registra como `redirected` y no como fallo de lectura; la reclasificación de eventos antiguos es derivada y no modifica el intento original.

`decodeSession(value: unknown): Session` valida el esquema v1 y devuelve el mismo valor validado sin normalizar, fabricar ni reescribir intentos. Lanza `TypeError` cuando el dato no cumple el contrato: índices y fase válidos, flags y respuesta tipados, referencias conocidas, IDs de eventos no vacíos y únicos, eventos con tarea/modalidad/resultado válidos, campos diagnósticos conocidos, fecha parseable, y buffer `pendingLatin` coherente con la respuesta, la escritura activa y el conversor. Si hay feedback, debe corresponder a la última tentativa de la tarea activa en fase de práctica. No rechaza varios intentos reales de la misma tarea si sus IDs son distintos.

La fachada `loadSession()` conserva la UX antigua de lectura: ausencia de dato crea sesión vacía sin aviso; JSON o contrato inválido devuelve sesión vacía y el aviso existente. Al integrar otro almacenamiento, llamar a `decodeSession` en la frontera de lectura y dejar la política/errores de persistencia en ese adaptador.

## Cómo modificarlo y compatibilidad

1. Para cambiar respuestas, fuente o tareas, editar el objeto correspondiente en `src/course/catalog.ts`; mantener el `source` y el estado de revisión real. Nunca inventar un revisor/fecha aprobada. Actualizar `catalogVersion` cuando cambie el catálogo con impacto contractual.
2. Para cambiar semántica o navegación, editar la función dueña en `src/course/session.ts`; no añadir excepciones en la vista. Añadir o quitar fields persistidos requiere revisar `decodeSession` y acordar migración antes de cambiar la versión.
3. Para cambiar objetivos/requisitos, editar `objectives`, los `componentIds`, `Lesson.introducedObjectiveIds` y los `requirements` de `didacticUnits`; declarar lo presentado desde la introducción/Forms, nunca por completar una tarea. Ejecutar el validador de catálogo y la comprobación `node scripts/check-course-eligibility.mjs`. Mantener dimensiones y modalidades diferentes y no acreditar objetivos al completar una lección.
4. Para cambiar unidad, mantener IDs del plan y mapeo de lecciones; no convertir las rutas de repaso en unidades ni afirmar una modalidad como presente sin el ejercicio correspondiente.
5. Mantener la fachada hasta retirar sus consumidores y los guardados legacy mediante migración explícita. No guardar desde `loadSession()`.

Las sesiones v1 anteriores conservan forma, IDs y versión, por lo que pueden decodificarse si pasan la validación. Los eventos duplicados por ID se rechazan: no se deduplican silenciosamente ni se descarta evidencia. Un guardado inválido sigue la recuperación ya existente a sesión vacía; esta extracción no crea copia de respaldo ni nueva escritura.

## Comprobación y límites

- Typecheck específico de los contratos/fachada/consumidor de entrada — completado el 2026-10-15: `node_modules/.bin/tsc --ignoreConfig --noEmit --target ES2022 --lib ES2022,DOM --module ESNext --moduleResolution bundler --strict --skipLibCheck --esModuleInterop --types vite/client,node src/course/catalog.ts src/course/session.ts prototipo-ui/beginner-course.ts prototipo-ui/beginner-input.ts`.
- La edición concurrente produjo un bloqueo temporal de tipos durante la extracción. Tras integrar, `npm run build` y `npm run build:ui` pasaron e incluyen los typechecks respectivos; véase [evidencia integrada](integracion-app-real.md).
- `node src/course/validate-catalog.mjs` — completado: referencias/objetivos/requisitos válidos, 0 ciclos y colisión histórica de ID reportada y preservada.
- Verificación puntual con Vite SSR — sesión fresca, feedback coherente y `pendingLatin` válido pasan round-trip; evento duplicado por ID, feedback incoherente e `itemFor('unknown.item')` se rechazan.
- La extracción no añadió suites; la integración posterior incorpora `npm run check:profiles` y navegación real, documentadas en la ficha integrada.
- La corrección lingüística de candidatos, verificación del mapeo con una persona experta, selección/licencias de portadas, audio revisado, escritura manual, habla, IME físico siguen pendientes. La sesión inicial ya migra al almacén por perfil; correspondencia del piloto P1 y migraciones de futuros catálogos siguen pendientes.


## Extensión aditiva F.06 (2026-10-17)

El lote `yoon-batch.json` y `buildYoonBatch` amplían el catálogo; reutilizan objetos
canónicos de apoyo por ID sin duplicar contenido. El contrato conceptual
`short-answer` / `kana-structure-retrieval` declara consigna, estímulo y variantes
en `Task`; su evaluación y publicación están documentadas en
[ENSENANZA-01, F.06](ensenanza-y-aplicacion.md#f06--núcleo-yōon-hiragana-2026-10-17).
La sesión mantiene versión 1 y la ampliación conserva el prefijo de lecciones y
las identidades de eventos anteriores; el nuevo tipo de tarea solo aparece en
contenido nuevo. No hay reescritura ni fabricación de intentos anteriores. Los
conteos actuales y las comprobaciones están en [lote yōon](../plan-curso-final/lote-yoon-hiragana.md).


## Variantes escritas y editorial multibanda (2026-10-17)

`Item.forms?: string[]` declara variantes escritas de la misma respuesta
controlada. `matchesWrittenForm` y `matchedWrittenAlternative` en `session.ts`
son responsables de la comparación/identificación; `feedbackForAttempt` explica
la variante aceptada. No modifica lectura/significado ni reescribe intentos.
El validador exige lista de textos únicos no vacíos. Los datos viven en el lote
N5; las vistas no tienen excepciones por frase. Ampliación de variantes requiere
fuente/contexto y revisión real, no tolerancia general por similitud.

`curriculum.mjs` deriva `source`, `subtopics` y `subtopicCount` en el índice;
`validateCatalog` comprueba cada ID/enlace canónico F/N5–N1/T. Cambiar subtema
sin enlace coherente falla. `review-catalog` preserva prompt/stimulus de cualquier
familia. Consumidores: catálogo/selector/renderer/repasos y decodificador común.

Editar fuente editorial o JSON curricular dueño, regenerar y ejecutar checks
nominal/yōon/builds. Compatibilidad: prefijo90 previo preservado, nuevas lecciones
anexadas; v1 sin migración. [Comprobaciones, fuentes y límites](../plan-curso-final/lote-n5-nominal.md).


## Respuesta breve kana y buffer por sistema (2026-10-17)

`shortAnswerResponseSupported` admite japonés hiragana/katakana, además de
romaji y español libre. Datos editables en el lote; renderer y feedback usan
`responseLanguageTag`, sin decidir operación/idioma por clase de tarea.
`decodeSession` valida `pendingLatin` por `inputModeForResponse`, también en
checkpoints, de modo que una respuesta breve kana puede conservar romaji
incompleto. No cambia v1 ni modifica intentos anteriores.

Modificar contrato común/JSON dueño, regenerar derivados y ejecutar pruebas
afectadas/builds/navegación pertinente. Fuente/archivos, entradas/salidas,
evidencia y límites del reemplazo automatizado se registran en
[F.07](../plan-curso-final/lote-moras-especiales.md). Escucha/habla/IME físico
no quedan aprobados por este cambio.


## Orden persistido y ruta pedagógica: resolución de auditoría (2026-10-17)

`Session.lessonIndex` y `taskIndex` son posicionales. La reconstrucción explícita
en `scripts/check-yoon-batch.mjs` (prefijo75) y
`output/playwright/f07/verify-kernel.mjs` (prefijo96) sitúa reviews legacy/global
antes de kana-extension. El catálogo y baseline110 de comunicación conservan
ese orden; no procede reordenarlos por una expectativa pedagógica.
`learningPathLessonIds` gobierna recomendaciones y no es el índice persistido.

La lista «Actividades del recorrido» en `study-introduction.tsx` proyecta esa ruta
pedagógica y no enumera el arreglo posicional `lessons`; `check:teaching-flow`
renderiza la vista y compara sus títulos/orden con `learningPathLessonIds`.
`check:n5-communication` contrasta el hash histórico de tareas de las primeras
110 lecciones, excluyendo únicamente las tareas de repaso de objetivos nuevos de
comunicación, y comprueba que esas nuevas tareas queden al final de sus bancos.
El digest coincide; no se encontró cambio ni corrimiento de IDs de tareas
anteriores. Las adiciones de repaso son extensión del banco, no sustitución de
una pregunta histórica.

La auditoría del coordinador descartó el hallazgo de orden. Las guardias y los
builds vigentes validan prefijos posicionales de 75/96/110 lecciones y los IDs
históricos de tareas tras excluir las adiciones de repaso de comunicación. El
QA de perfil nuevo demuestra reanudación/recarga de actividad, pero no es una
sesión v1 real recuperada de un dispositivo previo. No sustituir el baseline
para hacer pasar diferencias sin explicar su efecto. Portadas/publicación y el
recorrido completo de aplicación N5.02 con su repaso siguen pendientes; ver el
informe de comunicación inicial N5 para evidencia actualizada.
