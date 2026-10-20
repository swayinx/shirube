# N5-FLEXIÓN-01 · catálogo integrado en preview

## Finalidad y contrato

Paquete draft integrado para N5.08.1–.5: producción escrita de ～ます por grupo,
irregulares する／くる, ～ない y ～た／～だ en inventario explícito. Incluye además
reconocimiento escrito separado. Está integrado en preview, sin afirmar revisión
aprobada, aprendizaje o publicación. N5.08.6 queda excluido.

## Fuente de datos y reglas

- `src/course/n5-inflections-batch.json`: IDs, repertorio cerrado, formas meta,
  lecciones, objetivos, tareas/modos, notas de enseñanza, modalidades, fuentes,
  citas y dependencias.
- `scripts/check-n5-inflections-batch.mjs`: guardia local de estructura,
  conjugaciones previstas, cobertura de kana, referencias deterministas de
  respuesta y saldos editoriales. No es un evaluador runtime ni una revisión humana.
- Reglas de ～ます y grupos: Irodori Elementary 1, L1-18, con citas breves y
  límite de alcance en [el registro del lote](../plan-curso-final/lote-n5-flexion-inicial.md).
- ～ない y ～た/～だ contrastados en Irodori Elementary 1: 初級1 L13–18
  (PDF p. 284) y L8–17 (PDF p. 177), respectivamente. La fuente muestra la
  excepción いく→いった. El cotejo respalda reglas/modelos, no la completitud
  editorial ni cada lectura/significado del inventario. Para ～ます, la tabla
  Verb groups está en PDF p. 59 (pie L1-18). Copia consultada: SHA-256
  `7ab9a18ee37abcc0466d6f6c1b63278d19e72ef464d815992a8ef244132759f2`; el
  script no verifica hash ni coteja citas automáticamente.

## Entradas, salidas y consumidores

Entradas propuestas: forma diccionario kana/lexema identificado, forma objetivo
y modalidad explícita. `Item.meaning` es la glosa primaria evaluable según el
contrato real `catalog.ts`/`session.ts`; `Item.meanings` contiene variantes
explícitas opcionales para revisión, sin glosas compuestas por punto y coma. En
つくる, «hacer» queda como primaria y «fabricar» como variante heredada, pendiente
de revisión; no se inventan sinónimos. Reconocimiento usa `kind: meaning`,
dimensión `lexical-meaning-retrieval` y modalidad `reading`, con
`meaningFrom: inventory.meaning` y `acceptedMeaningsFrom: inventory.meanings`.
Producción usa `kind: writing`, dimensión `written-form-production` y modalidad
`written-production`, y espera la forma meta de `inventory.forms`. Los IDs
previos siguen en producción; cada lección añade un objetivo de significado.
Una respuesta española nunca acredita producción escrita japonesa. El adaptador
desglosa cada answer map en ítems/tareas por forma/lexema, con `reading` romaji y
un solo `Task.itemId`; no convierte el mapa en variantes gráficas de un mismo
ítem. Las cinco lecciones cargan payload completo de forma diferida. Repetir el significado
para formas distintas no evalúa la identificación de la morfología conjugada.

## Cómo modificarlo

Editar inventario, enseñanza, variantes y objetivos en el JSON; no añadir
excepciones al evaluador. Cada variante debe ser no vacía, distinta de la
primaria y contar con fuente/revisión. Añadir referencias primarias y marcar su
fecha/licencia/revisión. Regenerar runtime/teaching con los generadores; no editar
proyecciones manualmente. Las guardias validan glosas, vínculos y modalidad,
dimensión y `Task.kind`; revisar en catálogo los enlaces de kana y prerrequisitos.

## Efecto en datos existentes

IDs previos de producción y tareas preservados; la integración es aditiva y no
reescribe sesiones, intentos o perfiles. Session v1 y prefijo histórico 110/216/296
se conservan.

## Comprobaciones, límites y siguiente acción

El lote queda en cinco lecciones, diez objetivos, once lexemas y diez tareas.
IDs de producción/tareas preexistentes se conservan; se añaden cinco objetivos
de recuperación de significado. Saldos editoriales N5.08.3/.5 permanecen abiertos.
La corrección no altera los 110 registros históricos ni el contrato de sesión v1.

La guardia focal valida 5 lecciones/10 objetivos/11 lexemas/10 tareas, relaciones bidireccionales, modalidad/dimensión/skill/respuesta/`kind`,
glosas y variantes, ejemplos derivables, conjugaciones (incluida いく), igualdad
exacta del inventario de kana evaluado, mapas de respuesta y saldos .3/.5; cinco mutaciones focales comprueban rechazo de cardinalidad, skill, respuesta y vínculo/estado de revisión de variantes. Las
citas se normalizan al citar ubicaciones; el PDF descargado en `/tmp` es efímero:
URL y SHA-256 registrados permiten reproducir/identificar el insumo sin copiar
material licenciado al repositorio. La guardia no coteja citas automáticamente;
el hash se cotejó manualmente contra la copia descargada, y no acredita cada cita.
Integrado mediante `src/course/n5-inflections-runtime.ts`, `catalog.ts`,
`n5-content.runtime.json`, teaching-index y payloads generados. `teaching.ts`
ya no materializa los planes N5 en la entrada común; N5.07 usa
`n5-verb-teaching.ts`, y N5.08 se construye con su runtime al generar índices y
payloads. Los stubs de catálogo conservan identidad/revisión y el payload aporta
el ítem completo al estudiar. La UI de
Chromium preview presentó modelos y práctica con teclado; conversión romaji→kana
comprobada. `check:n5-inflections`, `check:n5-runtime`, `check:course`,
`check:teaching`, `check:lesson-payloads`, `check:eligibility`, `check:covers`,
`check:reviews` y las guardias de ruta/evidencia pasan. Las comprobaciones globales
de build se anotarán en el registro del lote. Los requisitos de kana se vinculan a
F.05.1 (dakuten) y F.07 (っ・ん) cuando aplican, sin darse por adquiridos.
Prerrequisitos del navegador eran una fixture sintética etiquetada; no hay QA de
IME físico, revisión lingüística humana ni aprendizaje real. Saldos editoriales
N5.08.3/.5, portadas, medios y publicación permanecen pendientes.

### Presupuesto y QA bajo demanda (2026-10-18)

Root cause: el helper síncrono `teaching.ts` mezclaba planes completos N5 con el
índice ya eager de la sesión. Se extrajo la enseñanza N5 al borde de generación/
payload, manteniendo índices y gates síncronos. Esa primera separación no redujo
el grafo inicial porque `StudyIntroduction` ya era carga async. La inspección de
`dist/.vite/manifest.json` mostró 28,6 KiB gzip de CSS inicial y el catálogo N5
aportaba 10.404 bytes gzip; el segundo ajuste dejó solo stubs de identidad y
redujo `n5-content.runtime.json` a 8.533 bytes gzip. El build pasó de 209,1 a
207,4/200 KiB: faltan recortar al menos 7,4 KiB sin mover gate, IDs ni
prerrequisitos; el umbral no cambió.

Checks focales teaching/index, N5 bridge/inflections, payload, content-boundary,
eligibility, route/covers/reviews/report y typecheck pasan; `build:ui` termina
correctamente. Chromium Incognito confirmó cero solicitudes `lesson-payloads`
en Inicio; al invocar loaders pidió índice y solo el JSON elegido para N5.07.1
(4 ítems, 4 tareas, 2 pasos) y N5.08.1 (6 ítems, 12 tareas, un paso y forma
`はたらきます`). El detalle del
paquete permaneció bloqueado por el gate por tarea aunque la fixture de 18
prerrequisitos habilitó el chequeo de lección; por eso no se declara repetida la
práctica completa en esta corrida. El reporte previo conserva modelos, Ayuda y
conversión de teclado; anotó seis timeouts de locators. Fixtures y conversiones
son QA sintético: sin IME físico, práctica humana, revisión aprobada o publicación.
