# Shirube — continuidad del proyecto

Empieza por `CONTINUAR.md`: relevo autosuficiente sin chats, con entregas,
pendientes, contratos, evidencia y mapa de archivos. `docs/estado-actual.md`
conserva la orientación breve. Consulta la cabecera y la sección pertinente de
`docs/continuidad-y-orden.md` como historial; no releas todo por cada cambio.
Al cerrar, actualiza el estado vigente y añade al historial un enlace breve;
distingue propuestas, implementación y comprobaciones.
Para alcance global/lotes, lee `docs/construccion-del-curso-completo.md`; para
elegibilidad, frecuencia, JLPT o migración, consulta
`docs/metodo-adaptativo-frecuencia-kanji-y-despliegue.md`. No reconstruir el motor
por bloque.

## Relevo automático obligatorio para cualquier modelo (2026-10-24)

- El coordinador registra al cerrar cada pieza o dejarla interrumpida el estado,
  avance concreto, bloqueo, siguiente acción (`nextAction`), commits y evidencia
  en `docs/plan-maestro/ejecucion-cierre.json`. Los hijos entregan esos datos al
  coordinador sin editar su cola. No dejar avances únicamente en el chat.
- `CONTINUAR.md` se regenera al commit desde cola/plan/reglas/AGENTS preparados
  en Git mediante `.githooks/pre-commit`. No editar su bloque AUTO ni crear otra
  cola o plan de relevo. El hook no ejecuta tests, builds ni métricas del curso.
- En un clon nuevo, `node scripts/update-continuation.mjs --install` instala
  el hook; `npm run setup:worktree` también lo hace. No sustituir hooks ajenos.
  Si la herramienta omite hooks, ejecutar el generador y confirmar el derivado.
  `--check` comprueba vigencia sin escribir; sin flags refresca antes del commit.
- Al cerrar un nivel, actualizar la medición fechada del inventario en la parte
  manual de `CONTINUAR.md` con el script existente. El porcentaje de entregas
  es automático; no presentarlo como porcentaje de contenido o esfuerzo.
- Un relevo real conserva un único coordinador y el trabajo de hijos activos.
  Leer este MD no autoriza iniciar otro escritor simultáneo ni reabrir C00–C16.

## Plan único y ritmo de trabajo (2026-10-23)

- La autoridad operativa es `docs/plan-maestro/plan-final-curso-completo.md`,
  entregas C00–C16 y criterios A01–A15. Su cola única es
  `docs/plan-maestro/ejecucion-cierre.json`. Sustituye el orden G0–G8 y los
  prompts/colas anteriores. Consultar solo la entrega y dependencias pertinentes.
- D14 en `docs/plan-maestro/decisiones.md` resuelve alcance privado/sync,
  densidad, denominadores y cierre. D1–D13 no están pendientes de volver a
  planificar; conservan lo no sustituido. Las auditorías conservan evidencia,
  pero no reactivan órdenes históricas ni aprobaciones ceremoniales.
- Clasificar tarea S/M/L con `docs/plan-maestro/reglas-de-ejecucion.md`.
  S documental: diff/enlaces, sin build. Reutilizar evidencia cuyas entradas
  siguen intactas. No encadenar controles ya incluidos en un build.
- Contenido nuevo desde tablas y generador/validador común existentes; no
  escribir código por lote ni reconstruir el motor por bloque. Corregir causas
  compartidas antes de producir en masa. Conteos siempre por script.
- Estados: `generado → validado → revisado → usado`; nunca promocionar sin
  evidencia. Un lote/tramo deja una línea en el historial.
- Un coordinador Sol 6.1 y como máximo dos hijos Luna, sin nietos, con propiedad
  exacta de archivos. Usar worktrees enlazados por T3 para escritores paralelos;
  commit de entradas antes de delegar. El coordinador integra y posee derivados
  globales/lockfile/docs centrales, salvo cesión explícita. Hijo recibe prompt
  autosuficiente. Una nueva revisión es una nueva tarea, no reabrir childThreadId.
- Hacer commit al cerrar cada pieza; preservar cambios/informes ajenos.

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
- Gasto cero (petición expresa 2026-10-23): usar Workers/D1 y Zero Trust Free;
  no activar servicios con excesos facturables, aunque tengan cuota gratuita.
  R2 se retiró y su renovación quedó cancelada. Una alerta de US$0,01 no es
  un tope duro. No reactivar R2 ni subir de plan sin nueva orden expresa que
  modifique esta restricción; conservar privacidad y detenerse al agotar cuotas.
- App privada de japonés para hasta cinco personas, accesible desde PC, tableta
  y móvil, con progreso sincronizado y recuperación ante cortes de red.
  Teclado, mouse y tacto son vías completas según dispositivo.
- Priorizar respuestas escritas. No usar opción múltiple como evidencia principal.
- Diseño TDAH y carga cognitiva mínima en estudio: mantener un único foco cognitivo por pantalla (máximo 3 jerarquías tipográficas visibles), sin volcar múltiples variantes, leyendas de colores ni tablas comparativas simultáneas. Presentar conectores y piezas nuevas de uno en uno: primero símbolo aislado en grande (qué es y cómo suena) y después sus ejemplos exclusivos. Mostrar lecturas fonéticas y romaji limpias sin barras `/.../` ni marcas crudas.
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
- No crear una goal ni otro chat sin petición explícita del usuario. Para el
  encargo de cierre del 2026-10-23, el usuario sí pidió un nuevo coordinador Sol
  6.1, un único goal y tareas hijas Luna. Esa autorización no crea goals por tramo
  ni se extiende a proyectos futuros.
- No confundir capítulo del índice con bloque didáctico, lección lista o dominio.
- Ofrecer usos reales en cuanto sus requisitos por modalidad estén disponibles;
  no esperar a cerrar capítulos. Priorizar utilidad y frecuencia documentadas.
- No mostrar minutos estimados ni cuenta regresiva. La velocidad solo puede subir una calificación (Good → Easy), nunca bajarla ni mostrarse. Decisión de Christian, 2026-11-07.
- Voz fija definitiva del curso (decisión expresa de Christian, 2026-11-13 — no cambiar): **VOICEVOX `九州そら` (Kyushu Sora · Normal, `speaker_id=16`) — Perfil Estudio Cálida**: `speed_scale=1.05`, `pitch_scale=0.0`, `intonation_scale=0.95` (mora única) / `1.08` (palabras/oraciones), `pre_phoneme_length=0.10`, `post_phoneme_length=0.14`, moras únicas con `consonant_length>=0.048s` y `vowel_length>=0.175s`, `kana-ha`/`kana-he` forzados a `'h'`, filtro `highpass=75Hz + EQ +1.2dB@280Hz + EQ -1.5dB@6.8kHz + soxr 48kHz`, fade 6ms/20ms y normalizado a `-3.0 dBFS` en `public/audio/` (`scripts/rebuild-audio-from-scratch.py`).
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
