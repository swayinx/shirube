# Shirube — continuidad del proyecto

Empieza por `docs/estado-actual.md`: paso, pendientes con ID, evidencia y mapa de
archivos. Consulta la cabecera y la sección pertinente de
`docs/continuidad-y-orden.md` como historial; no releas todo por cada cambio.
Al cerrar, actualiza el estado vigente y añade al historial un enlace breve;
distingue propuestas, implementación y comprobaciones.
Para alcance global/lotes, lee `docs/construccion-del-curso-completo.md`; para
elegibilidad, frecuencia, JLPT o migración, consulta
`docs/metodo-adaptativo-frecuencia-kanji-y-despliegue.md`. No reconstruir el motor
por bloque.

## Plan maestro y ritmo de trabajo (actualizado 2026-10-20)

- El orden vigente del curso completo lo fija
  `docs/plan-maestro/plan-final-curso-completo.md` (F–N1, etapas G0–G8); prevalece
  sobre la meta anterior de cerrar N5 antes de abrir N4. Antes de actuar, identifica
  la etapa en curso y no abras la siguiente sin cumplir su salida. El plan maestro
  y sus reglas siguen rigiendo higiene, estados y ritmo de ejecución.
- Clasifica cada tarea como S/M/L y aplica la verificación y documentación
  proporcionales de `docs/plan-maestro/reglas-de-ejecucion.md`. Una tarea S no
  lleva ficha, matriz, reporte ni build completo.
- El contenido nuevo se produce desde tablas (léxico/gramática) mediante
  generador y validador de lote, no escribiendo lecciones a mano ni código por
  lote. Si la tabla o el generador aún no existen (Fase 2), construye eso primero.
- Estados de contenido: `generado → validado → revisado → usado`; no declares uno
  superior sin su evidencia.
- Un lote deja una sola línea en el historial. Conteos siempre desde script.
- Decisiones D1–D7 sin resolver: no las improvises; usa las sesiones de
  `docs/plan-maestro/prompts-planificacion.md`.
- Haz commit al cerrar cada tarea; no acumules cambios sin confirmar.

## Trabajo, contexto y skills

- Aplicar `docs/plan-recursos-y-trabajo/README.md` según la tarea: contexto mínimo
  suficiente, conteos mediante scripts y evidencia con fecha/alcance.
- Registrar cada capacidad nueva/modificada en `docs/funcionalidades/README.md`:
  ID, contrato, archivos, evidencia, límites y siguiente acción. Consultar ese
  mapa para ampliar medios, tareas, grafo y repasos; no duplicar el estado general.
- En investigaciones amplias, usar subagentes solo para partes independientes que
  justifiquen su coste, con fuentes acotadas y propiedad de archivos; evitar
  duplicar búsquedas o enviar todo el historial. Respetar el límite del entorno.
- Ponytail: `lite` para decisiones transversales; priorizar reutilización sin
  recortar requisitos, modularidad, accesibilidad ni comprobaciones pertinentes.
  «Menos archivos» y «menor diff» no deciden la arquitectura. No usar `ultra` como
  política del proyecto. Cargar las demás skills solo cuando aplique su disparador.

## Preferencias y alcance

- Responder en español. No usar skills de UI.
- App de japonés para hasta cinco personas; teclado y mouse son vías completas.
- Priorizar respuestas escritas. No usar opción múltiple como evidencia principal.
- No producir todo el contenido multimedia antes de validar el flujo completo.
- Una portada vectorial visualmente distinta por unidad y subunidad didáctica
  real (ampliación expresa del usuario, 2026-10-15); ninguna comparte una imagen
  por defecto con su padre, hermana u otra unidad. No
  reutilizar/recolorear la misma como si fuera nueva. Cada portada debe mostrar
  contenido real de su unidad/subunidad: kana, referentes léxicos o situaciones
  efectivamente enseñadas; no basta con decoración distinta. Registrar la relación
  por IDs y revisar ambigüedades. Definir primero el contenido y después seleccionar
  la imagen: explicar qué representa y dónde se enseña. Si no hay un recurso
  adecuado, declarar la portada pendiente; no asignar una imagen de relleno.
  Ocultar modelos/portadas durante la recuperación.
  Referenciar recursos por ID
  con fuente, licencia y revisión; no equiparar capítulo editorial con unidad.
- No crear una goal ni otro chat sin petición explícita del usuario.
- No confundir capítulo del índice con bloque didáctico, lección lista o dominio.
- Ofrecer usos reales en cuanto sus requisitos por modalidad estén disponibles;
  no esperar a cerrar capítulos. Priorizar utilidad y frecuencia documentadas.
- No mostrar minutos estimados, cuenta regresiva ni calificar por velocidad.
- No presentar cantidades/listas editoriales de kanji como requisitos oficiales
  JLPT; contar cobertura real deduplicada y registrar fuentes.

## Fuentes del proyecto

- Índice editorial: `temario-oficial-japones.md`; desarrollo: `temario-01-*.md`
  hasta `temario-05-*.md`. Conservar identificadores y enlaces.
- Aprendizaje: `aprendizaje-por-bloques-y-dominio.md`,
  `evidencia-memoria-y-repasos.md`, `investigacion-prerrequisitos-evidencia.md`,
  `flujo-estudio-multimedia-y-evaluacion.md`.
- Base técnica iniciada: `package.json`, `scripts/`, `src/themes/`.
  Consultar el estado documentado antes de afirmar que la app funciona.

## Invariantes

- Separar lectura, escucha, entrada por teclado, escritura manual y habla.
- Pistas y correcciones no cuentan como recuperación independiente.
- Registrar intentos y fechas reales; no inventar confianza, dominio o repasos.
- Cada recurso necesita ID estable, procedencia, licencia y estado de revisión.
- Audio generado no equivale a pronunciación revisada.
- Colores semánticos centralizados y temas descubiertos desde archivos.
- Atajos compatibles con IME japonés; foco visible y controles accesibles.
- Verificar los cambios con comandos relevantes y navegación real antes de
  declararlos completos. Documentar errores y limitaciones pendientes.

## Fuente única, sin hardcoding y documentación obligatoria

- No incrustar colores, contenido curricular, respuestas, medios, umbrales de
  aprendizaje o preferencias dentro de vistas/controladores ni duplicarlos.
  Cada dato editable pertenece a su catálogo, contrato o configuración dueña;
  las funciones y vistas lo consumen. No añadir excepciones por palabra, pregunta
  o unidad en un evaluador para resolver un caso particular.
- Paletas solo en `src/themes/*.json`; esquema/default base en
  `src/theme-contract.json`. Cargar/aplicar mediante `src/theme.ts`; adaptar
  Tabler mediante `prototipo-ui/theme-bridge.css`. Portadas declaran `coverTone`,
  nunca un color. Opciones de tema descubiertas desde archivos, sin listas de
  claro/oscuro en componentes. Preferencias de esta UI en `ui-settings.json`.
- Antes de modificar, consultar [guía de modificaciones](docs/desarrollo/guia-de-modificaciones.md)
  y la ficha de funcionalidad. Para cada cambio registrar finalidad, contrato,
  reglas/fuentes, entradas/salidas, archivos/funciones/consumidores, pasos para
  modificarlo, efecto en datos anteriores, comprobaciones y límites. Actualizar
  la ficha existente; no copiar toda la documentación por chat.
- Constantes de protocolo, IDs estables, algoritmos y geometría CSS deben tener
  una fuente responsable. No crear preferencias o capas por cada literal.
  Cualquier deuda fija de muestras debe figurar explícitamente en la
  [auditoría](docs/desarrollo/auditoria-hardcoding.md); no integrarla como motor
  o contenido real de la app final.
- Ejecutar `npm run check:themes` al tocar estilos/temas y `npm run build:ui`
  para compilar la UI elegida con la guardia incluida. El control cubre autoría
  de `src/` y `prototipo-ui/`; vendor, derivados y arte original conservan sus
  exclusiones documentadas. No afirmar «todo sin hardcoding» por pasar un regex.
