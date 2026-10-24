# INICIO-01 — Inicio y siguiente actividad

Actualizado: 2026-10-15. Implementado y comprobado para el catálogo integrado
del primer lote; no cierra el curso completo ni la revisión editorial.

## Finalidad y contrato

Inicio muestra la actividad disponible o interrumpida, explica por qué aparece,
ofrece consultar otras actividades elegibles y resume hechos del perfil activo.
No genera intentos, presentaciones, dominio ni fechas al renderizar o recomendar.
Los ejemplos, nombres y cantidades proceden del catálogo compartido.

`courseOverview(session, access)` devuelve actividad activa/destino, siguiente
paso, requisitos pendientes, alternativas y contadores. `nextLearningStep`
distingue `resume`, `learn`, `review`, `blocked` y `complete`. El último significa
haber recorrido las actividades disponibles, sin acreditar dominio. La compuerta
por lección exige todos los requisitos de sus tareas: la UI todavía no ejecuta
colas parciales. [Contrato de elegibilidad](elegibilidad-curricular.md).

Los contadores distinguen objetivos practicados, objetivos con al menos un
acierto independiente e intentos de repaso. Se calculan sobre registros reales
del perfil; no son porcentajes de retención ni predicciones. Una redirección de
significado no se transforma en fallo o acierto de lectura. Las presentaciones
declaran exposición, sin equivaler a recuperación.

## Fuentes, funciones y consumidores

| Fuente responsable | Funciones y responsabilidad |
|---|---|
| `src/course/catalog.ts` | Ítems, objetivos, unidades, tramos, introducciones declaradas y `learningPathLessonIds`. |
| `src/course/selection-policy.json` | `id`, acceso `preview/published` y límite de sugerencias. La política vigente permite vista previa local de borradores. |
| `src/course/eligibility.ts` | `learningFacts`, `eligibilityForTask`, `eligibilityForLesson`, `nextLearningStep`: evidencia, requisitos y selección, sin intervalos de memoria. |
| `src/course/overview.ts` | `courseOverview` proyecta datos; `resumeDescription` describe pausa real; `prerequisiteDetails` resuelve formas/modalidades y enlaces a sus bases sin mostrar IDs internos. |
| `prototipo-ui/home.tsx` | `Home` presenta esta proyección; las alternativas consultan el detalle sin iniciar otra pregunta. |
| `prototipo-ui/layout.tsx` | `Card` y `Title`, composición compartida conservada. |
| `prototipo-ui/inicio-cero.tsx` | `continueStudy`, `practiceSelected`, `startPractice` y ramas de estudio: navegación, reanudación y compuertas. El foco de Inicio se establece al cargar/cambiar el perfil. |
| `src/course/session.ts` | `beginLessonPractice`: transición desde introducción y evento real de presentación cuando corresponde. |
| `src/learning/profile-store.ts` | Revisión de guardado y protección append-only de intentos y presentaciones. |
| `prototipo-ui/course-art.ts` | `courseArt` resuelve IDs del manifiesto a SVG empaquetado por Vite, solo para cubierta decorativa de vista previa. |

Cadena: sesión del perfil → selector/proyección → Inicio → detalle o estudio →
transición de sesión → cola de guardado. Consultar una alternativa no reemplaza
la pregunta en curso. Iniciar/retomar otra actividad usa `openLesson`, que guarda
el cursor interrumpido por lección y restaura el destino. [SESION-02](pausa-por-actividad.md).

## Reglas y recursos

Se aplican las decisiones del [método adaptativo](../metodo-adaptativo-frecuencia-kanji-y-despliegue.md):
requisitos por modalidad y aplicación temprana cuando las bases estén disponibles.
Una recuperación observada como acceso es provisional; no es un umbral validado
de memoria. No se usa la cola de intervalos del piloto anterior.

La vista previa local muestra el estado de material en revisión. En acceso
`published`, contenido sin revisiones válidas queda bloqueado incluso al reanudar
una práctica o entrar directamente a `#estudio`; conservar el borrador no autoriza
mostrar la actividad. No se realizó despliegue público.

Los medios usan `Lesson.coverMediaId`; `art` queda como alias legacy. El manifiesto
tiene seis SVG existentes con procedencia/licencia/hash, cero recursos publicables
y 16 modelos de audio planeados sin archivos. No se generaron imágenes ni audio.
Los SVG son referencias decorativas; la asignación preview de una portada distinta
por unidad ya está integrada en Tu recorrido, sin aprobación humana.
[Contrato de medios](medios-curriculares.md).

## Cómo modificar

1. Cambiar contenido/orden/requisitos en `catalog.ts`; mantener IDs y referencias.
   Editar `introducedObjectiveIds` según lo enseñado en la explicación, sin
   deducir presentación de un acierto. Validar catálogo y elegibilidad.
2. Cambiar la selección en `eligibility.ts`; la política configurable pertenece a
   `selection-policy.json`. Proyectar datos compartidos en `overview.ts` y
   presentarlos en `home.tsx`, sin otra lista de cantidades o preguntas.
3. Cambiar imágenes en el manifiesto de medios y resolverlas por ID. Registrar
   archivo, hash, fuente, licencia y revisiones reales; no aprobar por existencia.
4. Cambiar composición en `home.tsx`/`layout.tsx` y estilos en `inicio-cero.css`.
   Consumir colores semánticos. Comprobar ancho estrecho y ejemplos largos.
5. Ejecutar `check:course`, `check:eligibility`, `check:media`, `check:home`,
   `check:profiles` y los builds afectados; comprobar navegación real, reanudación
   y bases pendientes. Registrar el alcance; no sustituir revisión lingüística.

## Persistencia y compatibilidad

`Session.version` continúa en 1. `presentations` es opcional para sesiones antiguas;
su ausencia no se convierte en fechas o eventos inventados. La proyección legacy
se etiqueta sin fecha. Las nuevas introducciones crean ID/fecha reales al empezar
la práctica; los repasos no crean presentaciones. Guardado y backup conservan el
prefijo de intentos/presentaciones. La clave legacy original permanece intacta.
[Perfiles, copias y límites](perfiles-y-compatibilidad.md).

## Comprobaciones

Evidencia del 2026-10-15 en
[`output/playwright/inicio-datos-y-requisitos/`](../../output/playwright/inicio-datos-y-requisitos/).
`resumen.json` registra hashes al cierre, alcance y resultados de las ejecuciones.
Los casos de navegador usan contextos aislados y respuestas sintéticas tomadas
del catálogo; no alteran los perfiles del usuario ni revisan japonés.

- Build principal y `build:ui`, tipos, catálogo, elegibilidad, medios, Inicio,
  perfiles y temas; salidas completas en `build.log` y `build-ui.log`. Presupuesto
  principal: 192,1 KiB gzip de CSS/JS frente a 200; no incluye medios.
- Chromium/producción: Inicio sin desborde horizontal en 1366×900, 1024×768,
  768×1024, 390×844 y 320×740 (`inicio.json`); Enter desde el foco inicial abre
  introducción/práctica. Inicio puede desplazarse verticalmente.
- Las 41 preguntas del lote: 42 intentos incluyendo el reintento de «amor» al
  pedir lectura, cuatro presentaciones y 28 objetivos presentados. Significado
  reconocido sin fallo de lectura; recarga conserva la sesión (`recorrido.json`).
- Resultado reconocido sin desplazamiento a 320×740. No se extiende esa afirmación
  a toda pantalla, zoom, teclado virtual o dispositivo físico.
- Se reprodujo un detalle sin botón para repetir una base terminada
  (`repro-base.json`); se corrigió la condición que ocultaba «Volver a practicar».
  El caso posterior accede a la base, preserva siete intentos previos y agrega una
  presentación real (`bases.json`).
- Acceso publicado con política interceptada solo en un contexto de comprobación:
  Inicio y `#estudio` rechazan borradores y conservan la respuesta activa
  (`publicacion.json`). La configuración del repositorio sigue en vista previa.
- Sesión antigua con buffer `いk`: pausa/recarga preservan exactamente sesión y
  buffer sin insertar `presentations`, fechas ni cambiar el original legacy
  (`legado.json`).

## Límites y siguiente acción

Inicio ya utiliza `UnitCards` y las tres unidades reales, con portadas distintas;
los repasos no aumentan ese conteo. La entrega posterior de
[Tu recorrido](recorrido-por-unidades.md) reemplaza el listado de seis tramos y
añade consulta de subtemas/requisitos. Otras secciones aún
conservan copy del lote inicial; no se declara eliminada toda deuda de contenido.

Pendientes: currículo completo, selección parcial por tarea, programación de
memoria, revisiones de contenido/medios, IME físico,
otros navegadores y dispositivos. Un build correcto no cierra esos trabajos.

## C03 — utilidad y frecuencia (2026-10-24)

La selección deja de usar `coverTone` como prioridad pedagógica. `selection-priority.ts` consume tareas/objetivos: ofrece aplicación escrita o receptiva disponible tras recuperar sus bases; luego desempata por nivel editorial, proporción de formas comunes documentadas, mediana NF disponible y orden estable de ruta. Un nivel es desempate, no una puerta artificial. `selection-policy.json` posee dimensiones y textos de explicación.

`lesson-frequency.mjs` indexa una vez el pool congelado por forma/lectura/JMdict y el generador proyecta `Lesson.selectionFrequency`. No se copia el pool al cliente ni se infiere frecuencia desde la lista JLPT. Se deduplican parejas y se excluye apoyo del conjunto principal. Un dato ausente es desconocido; no es «raro». Cambiar prioridad requiere editar política o fuente responsable y regenerar, sin excepciones por palabra. Consultar/recomendar no añade intentos.

Seis pruebas focales pasan. Al integrar se corrigieron dos expectativas erróneas del candidato: la mediana de NF12/NF20 es 16; 橋 y 箸 son grafías distintas, no candidatos ambiguos de una misma pareja. Se conservaron esos datos y se añadió un caso realmente ambiguo con dos IDs para la misma forma/lectura. No se alteraron muestras curriculares para buscar verde. Evidencia: `output/verification/c03-20261024/{selection-tests.log,frequency-metadata-test.log}`. C03 y aceptación global continúan abiertas.
