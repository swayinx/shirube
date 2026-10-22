# RECORRIDO-01 · Unidades reales y recorrido curricular

**Estado:** catálogo, proyección e interfaz integrados/comprobados para 57 unidades draft y 136 partes; portadas seleccionadas en preview o explícitamente pendientes. Aprobación humana pendiente. No acredita revisión curricular ni dominio. Actualizado el 20/10/2026.

### Identidad y nombres homónimos en controles

Cada control de actividad en `CourseRouteView` toma `data-lesson-id` directamente de `RouteLesson.id` (sin literal por unidad). Si dos actividades comparten título, el control muestra y asocia con `aria-describedby` su `description` curricular, y el detalle seleccionado repite esa descripción antes de la introducción. En `ud.n5.nominal.polarity`, «Afirmar, negar y preguntar» conserva dos actividades distintas: `batch.n5.nominal.polarity` describe el contraste です／じゃありません／ですか; `batch.n5.communication.nominal` describe su recuperación en intercambios breves. La guardia `check:course-route` inspecciona código fuente y contrato: verifica orden, IDs declarados únicos y descripciones diferenciables sin equiparar actividades por título; no renderiza ni comprueba el DOM. Las listas de repaso siguen comprobándose por separado.

Entrada: el `RouteLesson` del read-model, incluyendo `id`, `title` y `description`. Salida: botón seleccionable con ID correlacionable y descripción visible/accesible; el detalle usa el mismo dato de catálogo. No altera sesiones, historial ni datos anteriores. La identidad procede de `src/course/catalog.ts` y sus lotes; para corregir un contenido se edita esa fuente y se proyecta por `src/course/route.ts`, no se agrega un alias en la vista. Los botones nativos mantienen Tab/Enter/Space, mouse, foco existente e IME no intervenido. El DOM con `data-lesson-id` ya se verificó en Chromium. Para atribuir QA de N5 sigue pendiente una ejecución nueva de una lección N5 elegible con sus IDs; no reatribuir cierres históricos.

Este contrato permite correlacionar un control de UI con una lección; no demuestra que una sesión QA previa seleccionara una u otra ni atribuye intentos existentes. En particular, `batch.n5.communication.nominal` no acredita N5.01.2 por los cierres históricos: sigue pendiente atribuir una ejecución N5 nueva, aunque el DOM ahora permita identificar la tarjeta por ID.

**Comprobación de fuente (2026-10-18, America/Lima):** `npm run typecheck:ui`, `npm run check:course-route` y `npm run build:ui` terminaron con código 0. La guardia cubrió las dos actividades de `ud.n5.nominal.polarity` en código fuente; no afirma verificación del DOM. Build UI generado desde el checkout actual (75 planes, 121 lecciones). Vite informó el aviso de chunk de catálogo >500 kB; no hubo error de compilación.

**Comprobación DOM (2026-10-18, 00:32 America/Lima):** Chromium T3 preview, ruta real servida en `127.0.0.1:5174`. En unidad 35, los botones `batch.n5.nominal.polarity` y `batch.n5.communication.nominal` expusieron `data-lesson-id` correcto; los IDs DOM fueron únicos; cada `aria-describedby` resolvió al nodo de su `description`. Al seleccionar `batch.n5.communication.nominal`, el control quedó `aria-pressed=true` y la descripción curricular exacta apareció en el detalle. Evidencia estructurada: [DOM unidad 35](../../output/playwright/comunicacion-inicial-n5/qa-followup-20261018-unit35-dom.json). Esto verifica el DOM observado, no reemplaza una auditoría de tecnología asistiva.

## Contrato del catálogo

`didacticUnits` es la fuente de unidades reales. Cada unidad expone `id`, título, descripción, `coverTone`, `status`, fuentes editoriales, `parts`, lecciones, objetivos, requisitos por modalidad y revisión. Los IDs de unidad actuales se conservan.

`parts` hace explícita la partición de contenido: `{ id, editorialId, sourceHref, scope, status, lessonIds }`. `status` describe el desarrollo de esa parte (`implemented`, `partial` o `planned`), no aprobación editorial. `editorialId` conserva el ID original y `sourceHref` enlaza al archivo/anchor existente del temario. Cada alcance acota exactamente qué se trabaja y qué queda fuera. La validación rechaza fuentes/IDs/lecciones incoherentes, IDs repetidos y diferencias entre `editorialIds` y partes.

Desde 2026-10-22, `check:course-route` resuelve cada `editorialId` contra `src/generated/curriculum-index.json` y compara el `sourceHref` con su capítulo propietario. Así acepta F, N5/N4, N3, N2/N1 y temas según la fuente generada; no duplica el mapa de temarios en el verificador. Para ampliar niveles, se editan el índice/catálogo dueños y se regenera; no se añade una excepción por banda al check. No cambia IDs, rutas, Session v1 ni datos guardados.

El primer lote declara siete partes en tres unidades:

| Unidad | Partes y alcance declarado | Portada preview |
|---|---|---|
| `ud.fund.hiragana.vocales` | `F.03.1`: cinco vocales kana → lectura escrita, implementado en `demo.vowels`. `F.02.1` calidad/monoptongos y `F.02.2` articulación quedan planeados. | `cover.reference.reading-side` |
| `ud.fund.mora-y-vocales-seguidas` | `F.02.3`: las palabras candidatas `いえ・あお・あい`, sin enseñar el contraste mora/sílaba. `F.02.4`: combinaciones de vocales en esas formas, sin cubrir el apartado ni yōon. Ambas partes parciales en `demo.vowel-words`. | `cover.reference.coffee` |
| `ud.fund.hiragana.k-y-aplicacion` | `F.03.2`: solo `か行` en `demo.k-row`; declara expresamente que `さ行` queda sin cubrir. `F.02.4`: aplicación parcial a `かお・こえ・いけ` en `demo.k-words`. | `cover.reference.groovy` |

Las unidades mantienen `status: 'draft'`. Las asignaciones de cubierta llevan `{ status: 'selected-preview', unique: true, mediaId, note }`: identifican la selección local y no afirman aprobación, licencia o revisión humana. `validateCatalog()` comprueba que los IDs de cubierta no se repitan entre unidades; `npm run check:media` comprueba el manifiesto de medios y su procedencia/licencia. Esta validación estructural no sustituye la verificación de que las obras sean visualmente distintas.

La fuente [`kana-extension.json`](../../src/course/kana-extension.json) aporta 15 unidades adicionales (10 filas katakana y cinco filas modificadas de hiragana), bajo el mismo contrato de catálogo y recorrido. En el corte del 15/10 había 26 unidades, 30 registros de parte y 75 lecciones (46 curriculares/29 de repaso). Los 19 IDs editoriales con vínculo explícito a partes que contienen lecciones comprenden uno implementado y 18 parciales; F.02.1/.2 son partes planeadas sin lección. La nota editorial del lote menciona F.04.7 y F.05.1, pero no crea esos vínculos: ambos quedan fuera del conteo. F.05.7 es parcial; F.05.8–F.05.10 no están cubiertos. El detalle está en [lote kana](../plan-curso-final/lote-kana-extension.md).

El plan de portada contiene 31 selecciones y 56 destinos pendientes. Una fila `pending` no lleva media ni foco de contenido y produce un marco vacío con alternativa accesible; `npm run check:covers` comprueba esa distinción. No generar un asset de relleno para completar el plan.

## Read-model y estados

`courseRoute(session, { access })` devuelve `{ access, units, reviews }`. `unitRoute(unitId, session, { access })` proyecta una unidad concreta o lanza `RangeError` para un ID desconocido. Ambos son funciones de lectura; no escriben sesión, fechas ni intentos.

Cada unidad separa tres dimensiones:

- `editorialStatus`: estado editorial del registro de unidad (`draft` hoy).
- `access`: modo `preview`/`published`, lecciones elegibles y razones/requisitos de las bloqueadas. Usa `eligibilityForLesson`; la lección actual es atómica porque muestra todas sus tareas. Preview no equivale a publicación.
- `progress`: `not-started`, `in-progress` o `completed`, lecciones terminadas y actividad activa/pausada, según `Session`. `completedLessonIds` es el conteo histórico desde `Session.completed`; abrir de nuevo o pausar un tramo no quita una finalización previa. Si hay actividad activa/pausada, `state` es `in-progress`, incluso si todos los tramos de la unidad ya se completaron antes. Completar lecciones solo describe el recorrido.

Cada lección proyectada incluye su estado editorial derivado de objetivos/revisiones, su elegibilidad, estado de recorrido, objetivos y `evidenceByObjective`. Cada objetivo separa presentaciones observadas, intentos registrados (incluida su salida evaluada sin mutar el evento original) y recuperaciones independientes obtenidas de `learningFacts()`. Las ayudas/errores no aparecen como recuperación independiente; finalizar una parte no fabrica evidencia.

Los repasos salen en `reviews`, fuera de las unidades. No agregan una unidad editorial, parte, progreso curricular ni portada propia. `reviewLessonIds` y `learningPathLessonIds` siguen gobernando esas rutas.

## Fuentes, edición y compatibilidad

- Editar descripciones, `coverTone`, partes, alcances, IDs de origen, hrefs y requisitos solo en `src/course/catalog.ts`. No editar estas declaraciones en componentes.
- Para añadir/quitar una lección, actualizar `DidacticUnit.lessons`, la parte correspondiente, objetivos y el orden editorial según el caso. No colocar una ruta de repaso en una unidad.
- Conservar `catalogVersion: 'shirube-course-demo-v2'` y los IDs existentes; este read-model no cambia sesión ni respuestas.
- Verificar `node src/course/validate-catalog.mjs` y `node scripts/check-course-route.mjs`. El primero informa contrato/catalogo/ruta inicial; el segundo cubre proyección con sesiones vacías, intentos apoyados, checkpoints, repetición/pausa con finalización histórica preservada, partes generadas `partial`/`planned` contrastadas con la fuente, repasos separados y catálogo inválido.
- Para producir la interfaz, consumir `courseRoute` desde el componente de recorrido; no recalcular evidencia ni ordenar capítulos en UI.

**Evidencia de D03 (2026-10-20).** `npm run check:course-route` pasa con 57
unidades y 136 partes. Se corrigió la guardia genérica para comprobar el estado
proyectado de cada parte generada: con lecciones enlazadas corresponde `partial`,
sin ellas `planned`; las unidades nuevas siguen en borrador y las partes se
contrastan con los datos fuente del lote. Así se conservan los seis apartados
editoriales de D03 sin lección como pendientes, sin excepciones por dominio.

## Límites actuales

Las 57 unidades y sus objetivos siguen draft, las revisiones editoriales están pendientes y el acceso configurado en app es preview. Las partes parciales no certifican cobertura de un capítulo; la fuente histórica F.02.1/.2 sigue planeada y F.02.3/.4 contienen alcances acotados. F.03.2 cubre solo la parte K de su muestra. La ficha del [lote kana](../plan-curso-final/lote-kana-extension.md) detalla los límites restantes de F.04/F.05.

No hay porcentaje de dominio, calendario, vencimientos ni selector de memoria en esta proyección. La unicidad de IDs no prueba distinción visual de cubiertas; la [inspección técnica de portadas](../plan-curso-final/revision-portadas-iniciales.md) documenta las obras y sus límites, sin aprobación humana ni revisión japonesa.

## Interfaz y puntos de modificación

| Archivo / función | Responsabilidad y consumidores |
|---|---|
| `prototipo-ui/unit-cards.tsx` / `UnitCards` | Tarjetas de unidades reales en Inicio y Tu recorrido. Datos de `courseRoute`, cubierta por ID y estado de recorrido separado de borrador editorial. No muestra cubiertas sin revisión en acceso publicado. |
| `prototipo-ui/course-route.tsx` / `CourseRouteView` | Selección de unidad/actividad, vínculo `data-lesson-id`, descripción visible/accesible, requisitos con acceso a bases, subtemas/alcance y evidencia por unidad. Repasos en lista separada. Seleccionar detalle no escribe sesión; iniciar/retomar usa callback del controlador. |
| `prototipo-ui/editorial-map.tsx` / `EditorialMap` | Índice editorial completo, bandas derivadas del índice, búsqueda y capítulos cargados por demanda. Una referencia seleccionada abre su capítulo canónico; una nueva selección explícita vuelve a abrirlo aunque se hubiera navegado a otro. Consultar no crea evidencia. |
| `prototipo-ui/inicio-cero.tsx` | `showLesson` selecciona detalle; `openActivity` comprueba acceso y llama `openLesson`. Carga la vista de recorrido por demanda. |
| `prototipo-ui/inicio-cero.css` | `.real-units`, `.route-*`, `.editorial-*`: cuadrícula, detalle, referencias y reflow. Roles semánticos del tema, sin colores propios. |
| `src/generated/curriculum-index.json`, `chapters/*.json` | Derivados del temario por `scripts/curriculum.mjs`; no editarlos a mano. 258 capítulos y 1604 subtemas de referencia, no lecciones revisadas. |

Para cambiar contenido, editar catálogo/temario dueños. Para cambiar portada,
editar la referencia y manifiesto con procedencia, licencia/hash y revisión
documentada. Para cambiar cómo se abre/reanuda, mantener el contrato de
[SESION-02](pausa-por-actividad.md). Para porcentajes, modificar el agregador de
[evidencia por unidad](evidencia-por-unidad.md); no calcular otro porcentaje en la
tarjeta. Una modalidad sin datos muestra su ausencia, no un cero de dominio.

Las referencias editoriales se consultan dentro de la app; no dependen de que una
ruta `.md` del repositorio esté servida en producción. El texto de fuentes se
conserva en los derivados y el mapeo explícito de partes. React Markdown se carga
con el mapa editorial, sin incorporar el curso entero al JavaScript inicial.

## Comprobaciones de integración

Artefactos del 2026-10-15:
[`output/playwright/recorrido-unidades/`](../../output/playwright/recorrido-unidades/).
`resumen.json` registra resultados, hashes al cierre y límites. Scripts de
navegación `browser-*.js` y logs conservan el procedimiento sobre contextos aislados;
no se cambiaron los perfiles de la persona usuaria.

- `npm run build` y `npm run build:ui`: salida 0; incluyen catálogo, elegibilidad,
  medios, Inicio, actividades, recorrido, evidencia por unidad, perfiles y temas.
  Bundle inicial principal: 195,4 KiB gzip CSS/JS sobre límite 200; medios y módulos
  diferidos fuera de ese presupuesto. El mapa editorial diferido añade su propio
  coste al abrirse, no es descarga gratis.
- Chromium/producción: seis tamaños desde 320×740 hasta 1920×1080, tres portadas
  cargadas/distintas y sin desborde horizontal (`recorrido.json`). Inspección visual
  de las capturas PC/móvil, dos columnas móviles; solo hay tres unidades reales,
  no se inventaron otras tres para completar seis tarjetas.
- Teclado: Tab avanza entre tarjetas, Enter abre la segunda unidad y el foco llega
  al encabezado del detalle (`teclado.json`). Mouse y enlaces a requisitos se
  recorren en los otros casos; esto no sustituye IME o lector de pantalla reales.
- Referencia F.03.2 abre F.03; búsqueda N1.01 y regreso a la misma referencia
  funcionan. Antes se reproducía que reabrir una referencia ya seleccionada
  permanecía en otro capítulo; corregido con una solicitud explícita de selección
  (`repro-referencia.json` y `recorrido.json`). Explorar no crea eventos.
- Cambio palabras → K → palabras → K conserva texto `いk`, buffer, ayudas,
  corrección, ronda y feedback; nueve intentos/tres presentaciones incluyendo los
  de la fixture, recarga exacta (`checkpoints.json`). La navegación descubrió
  feedback de otra actividad: `feedbackFor` ahora consume `activeAttempt`, compartido
  con el decodificador (`checkpoint-feedback-repro.json`).
- Las 41 preguntas del catálogo se recorrieron otra vez con Enter; 42 intentos
  incluyendo «amor» reconocido al pedir lectura y su reintento asistido, cuatro
  presentaciones, seis tramos, tres tarjetas de unidad y recarga exacta (`curso.json`).
- Los checks de perfiles guardan/exportan/restauran checkpoints y condiciones;
  evidencia por unidad conserva primer evento append-only incluso si el reloj
  retrocede. Casos sobre fixtures, sin inferir aprendizaje real.
- Acceso publicado se comprueba con política interceptada en contexto aislado
  (`publicacion.json`): cubiertas sin aprobación ocultas, borradores sin inicio
  y acceso directo a Estudio bloqueado. La app local sigue preview; sin despliegue.

Límites: Chromium sintético no certifica IME, dispositivos físicos, Safari/Firefox,
lector de pantalla, zoom de todos los estados ni aprobación editorial. El mapa
completo conserva catálogo y carencias; no está desarrollado como curso completo.
Siguiente apartado: Estudio, enseñanza/ejemplos/aplicación y medios del primer lote
sobre este mismo motor, antes de ampliar el resto por lotes.


## TEMARIO-01 — Acceso directo y ubicación actual (2026-10-15)

Se añade `#temario` a navegación principal, con foco tras cargar el componente
por demanda. `course-syllabus.tsx` reutiliza `editorial-map.tsx` y el índice
`src/generated/curriculum-index.json`; no duplica el temario. Consulta todas las
bandas encontradas en el índice (Fundamentos, N5–N1 y transversales), búsqueda y
cuerpo canónico de cada capítulo por demanda. No crea eventos de aprendizaje.

`src/course/location.ts: courseLocation(session)` obtiene actividad/tarea activa,
objetivo, unidad de origen y banda desde sus IDs editoriales. Un banco mixto usa
el objetivo de la pregunta actual; no se asigna siempre a la primera unidad. La
ubicación se muestra como enlace a Temario en cabecera y navegación lateral y en
la propia página. Consultar otro nivel no cambia la ubicación de estudio.

El mapa distingue capítulos solo catalogados y referencias con unidades
vinculadas, sin inferir cobertura del capítulo por tener un enlace. Al abrir una referencia, las unidades relacionadas muestran su estado
real de revisión, partes implementadas/parciales y acceso calculado. Los conteos
por banda separan actividades revisadas y disponibles en vista previa/publicadas;
ninguno declara el nivel completo. Los capítulos/subtemas son inventario editorial,
no lecciones revisadas. Fuente de estados: `CourseRoute`, `DidacticUnit.parts`,
revisiones y gates existentes; no una nueva política en la vista.

Para modificar navegación: `inicio-cero.tsx` (`pages`, `nav`, foco), ubicación:
`location.ts`, mapa/estados: `editorial-map.tsx`, etiquetas: `labels.ts`. Conservar
IDs y `sourceHref` de partes; el índice/cuerpos se regeneran desde documentos
fuente con `generate:curriculum`. `check:learning-report` comprueba ubicación de
perfil nuevo y de un banco mixto parcial. Navegación/lectura real de bandas se
comprueba en Chromium; no basta el conteo del índice para validar contenido.

## TEMARIO-02 — Selector visual de seis bandas (2026-10-15)

Actualización 2026-10-16: se reemplazó la galería anterior por seis obras de
Irasutoya/Takashi Mifune elegidas por el usuario; las condiciones comerciales se
registraron y ya no hay una imagen local-exclusiva de Fundamentos.

El selector presenta Fundamentos y N5–N1 en seis tarjetas ilustradas; conserva la
cuadrícula 4/3/2, el botón de regreso contextual y el detalle de cada banda en
`EditorialMap`. Explorar una banda no cambia la ubicación ni crea evidencia.

`src/course/syllabus-art-catalog.json` es la fuente editable para cada recurso:
ID, banda, referencia editorial, foco, descripción, ruta, URL original, página,
autor, licencia, transformaciones, revisión, SHA-256 y tamaño. Las seis obras son
de Takashi Mifune, desde [Irasutoya](https://www.irasutoya.com/): estudiar
hiragana (F), escuela de japonés (N5), leer señalización (N4), lectura de un libro
(N3), grupo internacional de estudio (N2) y presentación con gráficos (N1). Cada
obra enlaza a su publicación original y a las [condiciones oficiales](https://www.irasutoya.com/p/terms.html);
la página de [FAQ](https://www.irasutoya.com/p/faq.html) detalla software y apps.
El uso es gratuito dentro de sus términos, mantiene copyright de Mifune y no es
CC0: en uso comercial admite hasta 20 ilustraciones por producto/proyecto y no
permite redistribuirlas como paquete. Revisar esos términos antes de ampliar el
conjunto o cambiar el modelo comercial.

Los PNG originales se convirtieron a WebP con calidad 88, máximo 640 px por lado,
transparencia conservada y sin recorte ni cambio de color. Las seis imágenes viven
en `public/media/temario/` para que tanto `http://127.0.0.1:5173` como la vista
`http://127.0.0.1:5174` sirvan la misma ruta; el componente consume directamente
`assetPath`, sin una excepción local de desarrollo. `LICENSE.txt` resume las
condiciones y el catálogo conserva el origen y huella de cada imagen.

Para reemplazar una portada, editar el manifiesto, guardar el derivado optimizado
en `public/media/temario/` y actualizar hash, tamaño, página, fuente, autoría,
licencia y estado de revisión. No asignar significado de dominio o de requisito
JLPT a una ilustración decorativa. El 2026-10-16 el usuario indicó que estas escenas no le cuadran; la selección está
implementada como vista previa, pero no aprobada. La siguiente acción es revisar el
concepto de las seis tarjetas con los descriptores oficiales JLPT y los niveles JF
Standard, sin presentar imágenes genéricas como requisitos. No se modifican
contenido, sesiones, respuestas ni perfiles.

Comprobaciones de esta actualización: páginas y condiciones oficiales contrastadas;
seis imágenes inspeccionadas visualmente; huellas y tamaños calculados;
`npm run check:themes`, `npm run build:ui` y `npm run build` pasaron. Chromium en
`http://127.0.0.1:5173/#temario` muestra la cuadrícula; los seis recursos responden
200 como `image/webp`. El build principal midió 169,1/200 KiB iniciales; las seis
imágenes pesan 209 404 bytes en total (4,4 MB los PNG de origen).


## Extensión F.06 (2026-10-17)

Siete unidades/ocho lecciones nuevas y siete partes editoriales únicas, con
contenido escrito implementado y revisión draft; total 33 unidades/37 partes,
90 lecciones (54 curriculares/36 repasos). Hay 26 IDs editoriales vinculados,
ocho implementados en su alcance escrito y 18 parciales. Se conservan el prefijo
de 75 lecciones, callbacks, selector, requisitos, evidencia y renderers. Los 15
nuevos destinos visuales están pendientes, sin asset. [Fuentes, contratos y
comprobaciones](../plan-curso-final/lote-yoon-hiragana.md).
