# Guía de modificaciones de Shirube

> **Vigencia 2026-10-23:** Guía técnica de responsabilidades. La selección de comprobaciones y documentación es proporcional según las reglas C00–C16; no exige ficha nueva ni build para una tarea S documental. [Plan único](../plan-maestro/plan-final-curso-completo.md).

Actualizado: 2026-10-15, America/Lima. Guía de navegación y contratos, no lista
de cambios ya realizados ni certificación de producto. Empezar por
[estado actual](../estado-actual.md) para conocer etapa, pendientes con ID y
evidencia vigente; consultar [funcionalidades](../funcionalidades/README.md)
para ampliar una capacidad sin duplicar su ficha.

## Integración vigente (2026-10-15)

La entrada `src/main.tsx` ya monta la UI elegida. Curso/evaluación viven en
`src/course/`; los perfiles, migración y copias en `src/learning/profile-*`; la
cola asíncrona en `prototipo-ui/use-profile-session.ts`. Consultar
[la ficha de integración](../funcionalidades/integracion-app-real.md),
[contratos de curso](../funcionalidades/contratos-curso.md) y
[perfiles y compatibilidad](../funcionalidades/perfiles-y-compatibilidad.md).
Inicio deriva sus datos en `overview.ts`; requisitos/selector en `eligibility.ts`
y política en `selection-policy.json`. Medios por ID en `media-catalog.json`/`media.ts`.
[Inicio](../funcionalidades/inicio-y-siguiente-paso.md),
[elegibilidad](../funcionalidades/elegibilidad-curricular.md) y
[medios](../funcionalidades/medios-curriculares.md) documentan sus límites y checks.
`src/App.tsx`, `content.ts`, `store.ts` y `backup.ts` conservan el piloto anterior;
no son el motor ni el guardado de la entrada principal. La fachada
`beginner-course.ts` mantiene exports previos, pero no posee el catálogo.

## Regla práctica: una fuente responsable por decisión

Antes de cambiar algo, clasificarlo:

1. **Dato editable o política reutilizada:** guardarlo una vez en un catálogo,
   contrato o manifiesto apropiado y hacer que las vistas lo consuman.
2. **Regla de comportamiento:** ponerla en la función/contrato que posee esa
   responsabilidad; no replicarla en el componente, el informe y el guardado.
3. **Valor de presentación que cambia por tema:** token semántico central y
   selección de tema; la hoja de estilo consume el token.
4. **Constante propia de una regla estable:** conservarla junto a la regla y
   documentar su significado cuando no sea obvio. No convertir cada ID, selector,
   breakpoint o literal de prueba en una opción editable.

«No hardcodear» significa evitar valores, contenido o políticas de presentación
que compitan como fuentes de verdad. No exige externalizar cada bif, píxel,
etiqueta, ID o condición: eso suele dispersar el contrato, dificulta buscar
impactos y crea configuración sin consumidor. Las constantes locales (por
ejemplo, una normalización única) son apropiadas si tienen dueño claro, no se
repiten y no necesitan variar por usuario/tema/curso. Los valores de contenido
estable se editan en el catálogo con ID y procedencia; la lógica ejecutable vive
en las funciones compartidas. Los defaults son política central documentada,
no valores duplicados en varias vistas.

Toda capacidad nueva o modificada se registra en
[`docs/funcionalidades/README.md`](../funcionalidades/README.md): ID, contrato,
archivos y puntos de extensión, evidencia fechada y acotada, límites y siguiente
acción. Mantener el estado general en [`docs/estado-actual.md`](../estado-actual.md)
y añadir al historial un enlace breve en [`docs/continuidad-y-orden.md`](../continuidad-y-orden.md).
No marcar propuesta como implementación ni implementación como comprobada.

## Rutas por responsabilidad

Las funciones indicadas son ubicaciones actuales observadas; las rutas más
detalladas de CSS, tema compartido y ajustes pueden cambiar con el trabajo
vigente. Confirmar el árbol antes de editar.

| Qué se quiere cambiar | Fuente dueña / funciones | Reglas y evidencia que mantener |
|---|---|---|
| Preguntas, unidades, orden y respuestas de la UI elegida | `src/course/catalog.ts`: `items`, `lessons`, `objectives`, `task`, `itemFor`; `src/course/session.ts`: estado/transiciones `Session`; presentación en `prototipo-ui/inicio-cero.tsx` | IDs estables; variantes explícitas; no reciclar ID si cambia el significado de una tarea; preguntas de esta ruta no se cambian en `src/learning/content.ts`. La muestra sigue siendo secuencia fija, no currículo completo. |
| Aceptar respuestas, distinguir lectura/significado/forma y cercanía | `src/course/session.ts`: `normalise`, `expectedAnswer`, `matchesMeaning`, `evaluateAttempt`, `recordAnswer`; visualización en `beginner-input.ts`: `feedbackForAttempt` | No convertir pista, corrección o reintento en recuperación independiente; un significado válido al pedir lectura es `redirected`, no error de lectura; cercanía formal sigue siendo error. Añadir ejemplos representativos y describir qué deja sin evaluar. |
| Variantes lingüísticas | Campos `Item.meaning` / `Item.meanings`, objetivo de `Task`, funciones `matchesMeaning` y evaluación | Registrar procedencia y estado editorial por recurso. Una lista de respuestas no sustituye rúbrica para respuesta abierta; revisión humana de japonés sigue siendo necesaria. |
| Ayuda, pista y teclado auxiliar | `prototipo-ui/beginner-practice.tsx`: `openHelp`, `insertKana`, estados `hint`/`pad`; `Session.helpUsed` y `correctionUsed` | Abrir/usar la ayuda se guarda como apoyo incluso si se cierra. La corrección no altera el intento previo; el reintento es intento asistido. Evitar que una ayuda cambie retrospectivamente el resultado. |
| Conversión romaji/IME y edición del campo | `prototipo-ui/beginner-input.ts`: `inputModeForTask`, `convertBeginnerEdit`, `finalizeBeginnerAnswer`; conversor compartido `src/learning/input-conversion.ts`; binding y guardas de composición en `beginner-practice.tsx` | Preservar selección/cursor y buffer pendiente; respetar eventos de composición/Enter del IME; no interceptar teclas mientras compone. Mantener teclado y mouse como rutas completas. IME/dispositivos físicos siguen pendientes de comprobación real. |
| Inicio, ejemplos, cantidades y siguiente actividad | `src/course/overview.ts`: `courseOverview`, `resumeDescription`, `prerequisiteDetails`; `eligibility.ts`: `nextLearningStep`; `selection-policy.json`; `prototipo-ui/home.tsx` | No copiar contenido/contadores al componente. Derivar del catálogo y sesión; recomendaciones no generan eventos. Detalles de alternativas no sustituyen la pregunta activa. `npm run check:home`; ficha INICIO-01. |
| Tu recorrido, unidades, subtemas y referencias | `catalog.ts`: `didacticUnits.parts/cover`; `route.ts`: `courseRoute`/`unitRoute`; `prototipo-ui/unit-cards.tsx`, `course-route.tsx`, `editorial-map.tsx` | Unidades reales aparte de repasos y capítulos editoriales. Conservar alcances parciales/planeados; `sourceHref` apunta al origen, referencia en UI abre el capítulo generado dentro de la app. `npm run check:course-route`; RECORRIDO-01. |
| Porcentaje de unidad real por habilidad/objetivo | `src/course/evidence.ts`: `evidenceForUnit`; `prototipo-ui/unit-evidence.tsx` | Separar modalidad/dimensión, primeras respuestas por orden append-only y tarea/ronda, cobertura/denominador, ayuda/redirección aparte. Repasos por objetivo, no por título. `npm run check:unit-evidence`; EVIDENCIA-02. Consumidor anterior por tramo pendiente de unificación. |
| Historial, sesión, pausa y reanudación | `src/course/session.ts`: `freshSession`, `nextTask`, `beginLessonPractice`; `prototipo-ui/inicio-cero.tsx`: `continueStudy`, `openActivity`, `startPractice`; `use-profile-session.ts` | La clave `shirube.ui.beginner.v1` es legacy y se preserva. Cola/revisión por perfil, intentos y presentaciones append-only. Sesión antigua sin presentaciones sigue sin fechas inventadas. `nextLesson` permanece por compatibilidad; el controlador usa elegibilidad. Orígenes/puertos separados, sin sincronización. |
| Cambiar y retomar una actividad sin perder el borrador | `session.ts`: `ActivityCheckpoint`, `openLesson`, `activeAttempt`, `decodeSession`; `inicio-cero.tsx`: `openActivity`; `beginner-input.ts`: `feedbackFor` | Un checkpoint por lección incompleta; cursor/buffer/ayuda/corrección/resultado/ronda, historial compartido. El último evento global no necesariamente es el resultado activo. `check:activities` y `check:profiles`; SESION-02. |
| Métricas/evidencia por objetivo en la UI elegida | `prototipo-ui/learning-evidence.ts`: `evidenceForLesson`, `emptyStats`, `finish`; `prototipo-ui/beginner-evidence.tsx` | Porcentajes descriptivos de intentos independientes observados; contabilizar cobertura y ausencia de datos; ayudas, redirecciones y reintentos se informan aparte. No inferir dominio, probabilidad futura ni modalidad no evaluada. El comportamiento mezcla tareas de todas las unidades que comparten item/skill; revisar si cambia el contrato. |
| Flujo y motor local anterior | `src/App.tsx`, `src/views/Learning.tsx`, `StudyIntroduction.tsx`, `ResponseInput.tsx`; `src/learning/engine.ts`: `assess`, `makeAttempt`, `memoryFrom`, `dueReviews`, `feedbackFor` | Es otra app y ruta. `POLICY = shirube-pilot-intervals-v1` es un identificador de política real, no estilo. Los intervalos provisionales no son FSRS ni selector del curso global; cambios requieren migración/replay/versionado y la evidencia pertinente en `docs/ux/`. |
| Contrato de tarea/entrada de la app anterior | `src/learning/study-contract.ts`: `responseSpecs`, `responseSpec`, `inputModeFor`, `introducedStudyRoutes`; conversión en `src/learning/input-conversion.ts` | Contrato explícito por pregunta. No deducir idioma por el texto visible o ID. Cuando se añade pregunta, agregar su especificación y navegación/versión si corresponde; no crear una regla independiente en el componente. |
| Porcentajes y estados de la app anterior | `src/learning/study-presentation.ts`: `progressForUnit`, `guidedExampleFor`; `src/views/learning-display.tsx`: etiquetas, `describeObjective`, `AttemptConditions` | Presentación no es política de motor. Conservar fecha real, condición de apoyo y distinción de objetivos. Verificar que un cambio de presentación no reescriba eventos. |
| Temario, unidades e IDs curriculares | `temario-oficial-japones.md`, cinco `temario-*.md`; generación y auditoría `scripts/curriculum.mjs`, `scripts/material-cobertura.mjs`; carga `src/views/Curriculum.tsx` | Mantener referencias e IDs; distinguir capítulo editorial de bloque didáctico, lección lista y dominio. No editar `src/generated/` como fuente. Cobertura se cuenta por IDs deduplicados; las etiquetas JLPT editoriales no son requisitos oficiales automáticamente. |
| Prerrequisitos y elegibilidad | `src/course/catalog.ts`: `Objective.prerequisites`, `introducedObjectiveIds`, `learningPathLessonIds`, `objectivePublicationIssues`; `eligibility.ts`: `learningFacts`, `eligibilityForTask`, `eligibilityForLesson`, `nextLearningStep` | Declarar objetivo/modalidad/criterio/motivo; validar referencias/ciclos con `check:course` y `check:eligibility`. Lección curricular atómica; bancos de repaso filtrados por tarea y `reviewTaskIds`. Acceso por recuperación observada provisional; no dominio/memoria. Publicación exige revisión por alcance. Grafo de todo el curso pendiente. |
| Presentación frente a recuperación | `src/course/session.ts`: `Presentation`, `beginLessonPractice`, `decodeSession`; catálogo `introducedObjectiveIds`; `eligibility.ts`: `learningFacts` | Evento real solo al empezar desde introducción curricular; repaso no lo crea. Legacy puede aportar exposición sin fecha, nunca acierto. Cambiar lo enseñado requiere revisar declaración, explicación y validadores. |
| Medios, uso y derechos | `src/course/media-catalog.json`, `media.ts`: `mediaFor`, `mediaUsable`; `Lesson.coverMediaId`; `prototipo-ui/course-art.ts`; fuentes originales `assets/procedencia.json` | `npm run check:media`: ID/ruta/archivo/hash/MIME/licencia/procedencia/revisión. Separar vista previa y publicación, cubierta/didáctico/escucha. `art` alias legacy; `src/learning/media.json` del piloto. Audio generado no equivale a pronunciación revisada. No aprobar borradores por existir. |
| Mi aprendizaje, filtros e historial | `learning-report.ts`: `learningScope`, `learningReport`; `evidence.ts`: cálculo común; `learning-history.tsx`, `evidence-summary.tsx` | IDs explícitos, append-only, porcentaje/denominador/cobertura, todos los intentos conservados. Filtros y páginas no recortan evidencia ni generan aprendizaje. [APRENDIZAJE-01](../funcionalidades/mi-aprendizaje.md). |
| Temario y ubicación actual | `location.ts`: `courseLocation`; `course-syllabus.tsx`, `editorial-map.tsx`; `inicio-cero.tsx`: nav/pages/foco | Reutilizar índice y cuerpo canónicos; consultar no es aprender; no confundir catalogado/parcial/revisado/disponible. [TEMARIO-01](../funcionalidades/recorrido-por-unidades.md). |
| Cola de Repasos y selección por unidad | `review-policy.json`, `review-catalog.ts`: `buildUnitReviews`; `reviews.ts`: `reviewOverview`; `session.ts`: `activeLesson`, `reviewTaskIds`; `review-hub.tsx` | Una tarea por objetivo/modalidad compatible; solo lo presentado y elegible; fallo/omisión pendiente hasta acierto independiente posterior; ayuda/corrección no lo resuelve. Sin intervalo inventado. [REPASO-02](../funcionalidades/repasos-por-objetivo.md). |
| Tamaño inicial / carga diferida | `generate-teaching-runtime.mjs`, `teaching-index.ts`, `fundamentals-teaching.ts`, `generate-tabler-css.mjs`; componentes lazy de enseñanza, historial, ajustes y repasos | Editar fuentes, regenerar derivados; comprobar gates completos y clases dinámicas; mantener el límite de 200 KiB definido por `scripts/check-budget.mjs` y atribución de plantilla. [PERF-01](../funcionalidades/carga-del-curso.md). |
| Tema, roles visuales y contraste | Tema de `src/themes/*.json`, `src/theme.ts`: `themes`, `resolveTheme`, `applyTheme`; contrato `src/theme-contract.json` y puente `prototipo-ui/theme-bridge.css`; hojas `src/style.css`, `src/proposal.css`, `prototipo-ui/style.css`, `prototipo-ui/inicio-cero.css`; validador `scripts/check-themes.mjs` | Mantener colores ajustables en el esquema central. CSS consume roles (texto/superficie/borde/acción/estado/foco), no colores hex por pantalla. Probar claro/oscuro y combinaciones semánticas con texto/icono; color no es el único indicador. Conservar los comandos y límites de verificación reales. |
| Preferencias de lectura/tema | `prototipo-ui/ui-settings.json`; `ui-preferences.ts`: `readUiTheme`, `applyUiTheme`; `app-settings.tsx` y galería `main.tsx` | Defaults, valores válidos y persistencia en una sola fuente; tema y tamaño se guardan por navegador, separados del perfil/backup de aprendizaje y de sincronización. `readUiFontSize`/`saveUiFontSize` validan rango/paso; avisar si falla escritura. No endurecer el tema claro/oscuro en componentes. |
| Guardado/backup en la app anterior | `src/learning/store.ts`: `open`, `readRaw`, `load`, `save`; `src/learning/backup.ts`: `exportBackup`, `importBackup`, migración | Mantener revisión/conflicto, validar snapshot importado y migraciones conocidas. Esta persistencia no está conectada a la sesión de la UI elegida; consultar DAT-01 antes de unirlas. |

## Primera pasada de autoría e integración

**Antes de escribir:** localizar fuentes y contratos canónicos por entidad; armar
la cadena IDs → objetivo → enseñanza previa → tarea/respuesta/modalidad →
prerrequisito. Anotar fuentes y límites lingüísticos/editoriales, y asignar un
único propietario por archivo. Derivar literalmente de esta guía el escenario de
aceptación: abrir Ayuda, cerrarla sin usar pista y responder debe quedar asistido;
una tarea nueva sin ayuda debe quedar independiente.

**Antes de integrar:** revisión editorial de puntuación duplicada; revisar el
diff propio incluyendo whitespace; ejecutar el check focal y recorrer en Chromium
un caso representativo y el caso límite nuevo. Registrar por separado draft,
integrado, QA real, fixture, revisión y publicación. Informar salida y fallos;
agrupar correcciones relacionadas en una sola ronda.

**Localización:** probar primero búsqueda exacta por ID, fuentes declaradas,
`rg` y scripts existentes; citar ruta, línea/ID y estado. Si falta evidencia,
abstenerse. RAG solo se piloteará si una baseline de diez consultas gold reales
falla en al menos dos; el piloto debe lograr ≥9/10 citas top-3 correctas, 2/2
abstenciones y cero errores de estado, además de reducir retrabajo. RAG nunca es
autoridad curricular.

## Colores y presentación sin fuentes duplicadas

- Usar el nombre del rol, no el nombre de un color literal: `accent`, `success`,
  `warning`, `danger`, `muted`, `surface`, `border`, `focus` y equivalentes del
  contrato. Elegir `info` para `recognized` cuando el resultado sea válido pero no evalúe
  el objetivo solicitado (como `redirected`); no colorearlo como fallo o éxito
  de lectura.
- Los seis roles de portada (`foundation`, `vocabulary`, `review`, `pattern`,
  `application`, `mixed`) describen categoría visual; cada tema les asigna su
  color. El dato curricular debe guardar el rol estable, no un hex.
- Una hoja de estilos puede conservar geometría (espaciado, ancho, radio,
  breakpoint) como parte de su layout. Centralizarlo cuando sea una preferencia
  real, token compartido o valor con variantes coordinadas; no hacer opciones de
  usuario de cada declaración CSS.
- No pintar contenido SVG o imagen licenciada como si fuera token CSS. Excluir
  medios de una búsqueda de colores literales solo con alcance deliberado y
  licencia/procedencia registrada; no usar esa excepción para estilos de UI.
- El auditor de colores debe inspeccionar tanto `src/` como la UI final y sus
  estilos mantenidos, ignorar dependencias vendorizadas y medios conforme a sus
  reglas, verificar esquema/contrato y detectar CSS/componente con color directo.
  Una pasada limpia acredita el árbol cubierto por el script, no todo recurso,
  comportamiento de navegador, contraste visual compuesto ni accesibilidad del
  producto.

## Al registrar o verificar un cambio

1. Especificar qué contrato/ID cambia, quién consume el dato y si afecta registros
   previos, curso, modalidad o tema.
2. Cambiar la fuente dueña y sus consumidores inmediatos; buscar referencias
   duplicadas con `rg` antes de dejar otro default/estilo/política en paralelo.
3. Actualizar la ficha de funcionalidad correspondiente y marcar por separado
   propuesta, implementación, comandos ejecutados y navegación/revisión humana.
4. Ejecutar solo las comprobaciones pertinentes del cambio, registrar comando,
   fecha, entorno, resultado y límites. Seguir QA-01 para IME físico, Safari/
   Firefox, tecnologías de asistencia y dispositivos: Chromium sintético no los
   certifica.

## Fuentes de criterio

- [W3C WCAG 2.2: uso del color](https://www.w3.org/WAI/WCAG22/Understanding/use-of-color.html),
  consultado el 2026-10-15: el color no debe ser el único medio visual para
  comunicar información, acción, respuesta o distinción.
- [Discusión comunitaria sobre tokens de sistema](https://www.reddit.com/r/DesignSystems/comments/1vj9ynj/looking_for_standardized_industrywide_token/),
  agosto de 2026: conversación de diseñadores; útil para observar tensiones entre
  tokens semánticos y universales, no estándar normativo.
- [ChurchCRM: componentes Tabler](https://github.com/ChurchCRM/CRM/wiki/Tabler-UI-Components):
  referencia comunitaria de uso de Tabler, no contrato de Shirube ni norma de
  accesibilidad.

Estas fuentes apoyan los criterios de presentación; el código, los contratos y
las comprobaciones locales determinan el comportamiento de Shirube.

## Implementación visual vigente

[TEMAS-01](../funcionalidades/temas-y-presentacion.md) documenta archivos y funciones exactos, contrato de tokens, cómo cambiar una paleta/portada/estado, persistencia, guardia y evidencia. Cada capacidad nueva usa la [plantilla de mantenimiento](../funcionalidades/PLANTILLA.md) y se enlaza desde el catálogo. No se necesita cargar toda esta guía para una corrección: localizar la fila/función y abrir su ficha.

## Portadas relacionadas (PORTADA-02)

Editar `src/course/cover-plan.json` por IDs de unidad/lección e ítems existentes; incorporar originales/versiones/licencias en `prototipo-ui/assets/sources/provenance.json`. Ejecutar `npm run generate:covers` y `npm run check:covers`. No editar a mano SVG/metadata generados ni reutilizar decoración aleatoria. La relación, variantes de composición, anotaciones y límites se documentan en [PORTADA-02](../funcionalidades/portadas-relacionadas.md). `courseArt`/`courseArtAlt` y `mediaUsable` resuelven archivo/alternativa/propósito; las imágenes no permanecen en práctica/repaso. Registro de procedencia no equivale a aprobación humana.
