# Shirube: estado, secuencia de entrega y cambio de chat

Actualizado: 2026-10-12, America/Lima.

**Refinamiento de respuesta (2026-10-12):** la fase guiada de palabras ahora muestra
solo el ejemplo pertinente; independiente conserva la recuperación de memoria y solo
revela apoyo al consultarlo. El modo usa botones accesibles `あ`/`ア`/`A`, y el campo
breve crece con respuestas pegadas/restauradas y al cambiar el ancho. La prueba
independiente de ACK demorado y texto multilínea pasó 18 comprobaciones; el checker
aislado pasó 51, incluyendo cuatro respuestas guiadas, el cambio a recuerdo
independiente y el registro asistido tras consultar ayuda; el foco de fase es 15 px
y el hover no altera el botón deshabilitado. `npm test` pasó 23/23 y `npm run build`
terminó exit 0. Se importó el respaldo v2 anterior sin cambios en manifiesto,
eventos ni sesión; exportar conserva su `inputContract`. Resultados y capturas en
`output/playwright/response-compact-*`; evidencia y límites en
[`ajustes de estudio`](ux/ajustes-estudio-directo.md). No se probó IME nativo; 640×450
es reflow simulado. Material y revisión visual siguen pendientes; cambio sin commit,
pendiente de revisión de Sol.

**Ruta de aprendizaje basada en la referencia roja confirmada (2026-10-12):**
el usuario confirmó `6f22afb57e8e584ef97eabd6a979c0d1af70bc10` como la versión de
Nihongo que usaba. Se levantó el congelamiento del borrador recuperable de
`f70df84` y se integró un primer corte acotado en Shirube. Inicio muestra la unidad
y tres conteos históricos por objetivos; la ruta enseña en una explicación
persistida las cinco vocales antes de la práctica escrita y conduce a las dos
palabras de prueba. F.03 enlaza explícitamente ambas muestras; el índice editorial
sigue visible en recuerdo independiente y no revela las fichas de solución. Las
referencias técnicas de las palabras tampoco revelan respuestas antes de consultar
ayuda. Se conservaron IDs, intentos, fases y respaldos. El check de tema pasó 17 pares: texto 4.5:1 y controles/bordes/foco 3:1. `npm test` pasa 21/21;
`npm run build` termina exit 0. El checker Chromium aislado registra 60 checks,
con cinco intentos válidos sembrados para omitir los veinte envíos de vocales.
Capturas, JSON, contrato y diferencias en [`comparación Nihongo`](ux/comparacion-nihongo-y-direccion.md)
y `output/playwright/learning-route-*`. La versión local se guarda bajo
`ux-ruta-cuaderno-2026-10-12` para revisión independiente; esto no aprueba el curso
ni los materiales. IME nativo y revisión lingüística humana siguen pendientes.

**Auditoría independiente de la ruta (2026-10-12):** revisión del commit
`e3dfd446e89b9d29b8379a58d19e543e3f307a55`, sin defectos P0–P3 reproducibles en
el alcance inspeccionado; reutilizó las 60 comprobaciones y capturas, sin repetir
tests ni build. Informe íntegro en [informe Luna](ux/informe-luna.md), SHA-256
`751c764804bee41b259f58e047b83f1cfb227a0663d73f0d8794e96964a0db76`; cierre
local en `ux-ruta-cuaderno-auditada-2026-10-12`, sin publicación. El material sigue
siendo borrador. No se comprobaron IME ni zoom nativos, revisión lingüística humana
ni aprobación visual del usuario; la auditoría tampoco evaluó otros módulos,
política de memoria o backups.

**Adición de vocabulario frecuente:** núcleo solicitado de aproximadamente 1000
palabras y expresiones/oraciones útiles, con fuentes y contexto, integrado
progresivamente. Requisito añadido a ux/ajustes-estudio-directo.md; no existe
todavía una lista de 1000 importada/revisada ni integración por frecuencia.

**Ajuste de claridad posterior (2026-10-12, estable localmente):** tras la prueba del usuario,
Inicio presenta una sola actividad y acción; el Laboratorio está dentro de Preferencias.
Estudio identifica con claridad consigna y formato, conserva respuestas/ayuda/estados,
y elimina el feedback «Bien» duplicado. `npm test` 19/19, build exit 0 y 32
comprobaciones aisladas en el preview; detalles/capturas en
[`ajustes de estudio`](ux/ajustes-estudio-directo.md) y
`output/playwright/study-clarity-*`. Viewport 1280/320 sin desborde horizontal; el
host resuelve Noto Sans CJK JP y la familia calculada coincide en contenido japonés,
marca y navegación. Se preservan motor y contenido. Sol revisó el diff y las capturas
y aceptó la integración técnica para auditoría independiente; esto no representa una
aprobación visual. Versión estable local: commit y etiqueta
`ux-estudio-claro-2026-10-12` (sin publicación). Valoración visual, IME/zoom nativos y
revisión lingüística humana siguen pendientes. La auditoría independiente acotada no
halló defectos P0–P3 reproducibles en Inicio, estudio, cancelación del laboratorio o
Escape; reutilizó las evidencias existentes y no repitió suites. Su informe está en
[`informe Luna`](ux/informe-luna.md), SHA-256
`95cd42eb6c20ff1c84a4f14abddf9c231f5ca8487a6e2cf5403db57de8e53a4f`. Esto no es una
aprobación del usuario ni cubre IME/zoom nativos, glifo renderizado, revisión
lingüística o valoración con usuarios. El contenido continúa como borrador.

**Nueva valoración del usuario — estudio directo:** requisitos en
[ux/ajustes-estudio-directo.md](ux/ajustes-estudio-directo.md). Retirar franja y
jerga del feedback; hiragana automático para respuestas japonesas con selector
katakana/latino, latino automático para español/transcripción; Inicio con acción
principal y continuación coherente tras vocales. Implementado en el árbol de
trabajo y comprobado: 19 pruebas, build exit 0, recorrido funcional previo de 48
checks, 18 edge checks y medidas/capturas finales a 1280×900 y 320×844. El borde
demorado confirma que un ACK viejo de `n` no reactiva el buffer tras Hira→Latinas→Hira:
`a` deja `nあ`, y Enter registra un intento sin duplicarlo. En escritorio
consigna, respuesta y Comprobar caben; en móvil se conserva scroll vertical y no
hay desborde horizontal. El estado «borrador, revisión pendiente» permanece visible
una sola vez en el encabezado del bloque. La medida final compacta registra 12 px
para guardado, 11 px para el eyebrow, consigna de 15 px, campo/Comprobar hasta
y=535/y=590 en escritorio y y=660/y=714 en 320 px, sin desborde. Detalle, artefactos
y límites en [ajustes de estudio](ux/ajustes-estudio-directo.md). La versión estable
es `b057d58ca8cf185948f5edb5d319fe3583853787`, tag local
`ux-estudio-directo-2026-10-12`, sin publicación. La revisión independiente de Luna
no halló defectos P0–P3 en ese alcance; informe SHA-256 actual
`b06c986773285bee0c140c116439d669db98690a879b81d951bbbd04b5a6d455`. IME y zoom
nativos, revisión humana del japonés y valoración visual final siguen pendientes.

**Integración final del alcance técnico local (2026-10-12):** Luna encontró el P2
responsive en su revisión de `0556063`; el informe de entonces tenía SHA-256
`68171cc51c9ce1492ea559f6935085ce5a8b5317636ac79fd653c2694ce04b4e`. La corrección
quedó integrada en `138c481`. El hallazgo era desborde horizontal en Repasos y Mi
aprendizaje a 320 px con barra vertical clásica. Luna midió
`scrollWidth=312`, `clientWidth=305` (7 px); nuestra RED separada midió
306/305 (1 px). El parche organiza navegación en 2×2 hasta 360 px, con blancos de
44 px. GREEN valida dev/preview con barra clásica visible, cuatro destinos,
teclado/Escape y siete eventos intactos. Build exit 0, 96.7 KiB gzip / 200 KiB.
La revisión independiente de `138c481` no encontró defectos P0–P3 en 320/390 px, Tab/Enter
o Escape. Su perfil aislado conservó ocho intentos sintéticos; es distinto de la
fixture del ejecutor con siete eventos. SHA-256 del informe al cierre de `138c481`:
`ada98f7e2d2efcdfb8a1b74cf43eadd8ea9f168756d312b0321469a8b3ce07ae`. Ver
`ux/verificacion-repasos-aprendizaje.md`. Versión recuperable:
`ux-cuaderno-responsive-2026-10-12`; sin publicación. Cierre técnico verificado;
`get_goal` confirmó `complete` con el mismo objetivo, tras la integración. La valoración
final y los límites humanos/editoriales siguen pendientes; las muestras son borrador.
**Entrega posterior — P2, Repasos y Mi aprendizaje (2026-10-11):** leído el informe
Luna de `671eb44`, conservado sin cambios. P2 reproducido en BODY y corregido con
foco al buscador; recorrido completo por teclado conserva búsqueda y respuesta.
Repasos distingue pendientes/próximos, repaso en curso y retorno al bloque incluso
sin enviar. Mi aprendizaje agrupa objetivos/modalidades, apoyo, dictamen pendiente,
fechas y detalles técnicos secundarios. Mismo motor, política v1, guardado y medios.
Ver [resultados y pendientes](ux/verificacion-repasos-aprendizaje.md): 13 tests,
build exit 0 (96.7 KiB / 200), siete comprobaciones de teclado, 37 de nuevas vistas
y nueve del build local. Contextos aislados; ningún dato de prueba es progreso real.
Punto recuperable anterior: etiqueta local `ux-cuaderno-repasos-2026-10-11`.

`get_goal` confirmó `complete` con el mismo objetivo después del cierre técnico.
La revisión `138c481` cerró la auditoría del responsive sin hallazgos P0–P3 dentro
de su alcance. No extender esta conclusión a los límites humanos/editoriales indicados abajo.
No repetir A/B ni investigación. IME real, lector/zoom nativos y revisión lingüística
siguen pendientes. Todo el material de muestra permanece borrador.

**UX local — dirección Cuaderno elegida expresamente (2026-10-11):** el usuario
prefiere Cuaderno y pide opciones sin ocupar otra pantalla y Curso por niveles y
unidades. Esa respuesta resuelve la dependencia visual A/B anterior; no equivale
a aprobar todos los refinamientos ni el material. No volver a pedir elegir A/B.

Cuaderno es ahora la entrada principal en `http://127.0.0.1:5173/`; sigue funcionando
`/?propuesta=cuaderno`. Enfoque queda como comparación por URL y el laboratorio
anterior en `/?laboratorio=1`, recuperable también en Git. Preferencias y datos se
abre en un dialog lateral sobre la pantalla actual, con tema y recuperación
secundaria desplegable. Curso muestra seis niveles, T aparte, unidades del nivel
elegido y detalle de una unidad. Búsqueda local al nivel, retorno con foco y errores
recuperables. Se reutilizan los 258 capítulos/1604 IDs; «unidad del temario» sigue
siendo capítulo editorial, no bloque didáctico listo. No se repitió investigación.

El motor, IndexedDB, IDs, catálogos, respaldos y audios conservan sus contratos.
La restauración mantiene confirmación y respaldo previo; errores de guardado y
texto copiable son accesibles también dentro del panel. No hay dependencias nuevas,
remoto ni producción multimedia. Punto estable anterior: `62766d0`; historial local
sin publicación (baseline `144e6ad`, propuesta previa a correcciones `b09862b`).

Pruebas de este cambio: 13 tests y build exit 0; inicial 93.3 KiB gzip / 200 KiB.
Navegador Chromium aislado: 68 comprobaciones de grupos/IDs, búsqueda, detalle,
panel/foco/Escape, guardado, recarga, descarga, cancelación y doble restauración,
importación inválida, cuota y pantallas 390/320 px. Datos de prueba, no del usuario.
Resultados actuales y pendientes en [`ux/verificacion-cuaderno.md`](ux/verificacion-cuaderno.md).
La comprobación de módulo/guardado demorado en dev y producción se documenta allí.

Estado anterior de la goal global: quedaba el acabado de Repasos/Mi aprendizaje.
Ese tramo se implementó en la entrega posterior descrita arriba; quedan su revisión
auxiliar y valoración en uso. IME real, lector de pantalla y revisión
competente de japonés/audio siguen pendientes. Todas las muestras y ambos WAV
siguen borradores; no hay curso completo disponible ni dominio acreditado.

**Orden de producto corregido tras investigación web:** leer
[proceso-web-investigado-y-orden-shirube.md](proceso-web-investigado-y-orden-shirube.md).
Producto/recorridos y diseño se investigan/prototipan al inicio; contratos de
aprendizaje/datos avanzan en paralelo; después se integra un recorrido real local,
se valida y se amplía. Backend remoto puede esperar al uso compartido. No interpretar
los tres encargos anteriores como «dejar UI para el final». La dirección visual vigente es Cuaderno; los refinamientos se documentan arriba.

**Ampliación del plan de desarrollo (2026-10-11):** el documento anterior ahora
incluye Reddit (ExperiencedDevs/webdev), Software Engineering Stack Exchange,
foros de Anki/Learning Equality, GitHub y prácticas de Basecamp/Fowler, contrastadas
con documentación primaria. Contiene inventario trazable y etapas E0–E8 con
dependencias, entregables y aceptación; distingue opiniones de decisiones propias.
Entrega documental: sin cambios de app ni nuevas pruebas funcionales. Siguiente:
E1 mapa de experiencia y E2 comparación/propuesta visual; E3 contratos mínimos
puede avanzar en paralelo. Diseño aceptado y revisión humana siguen pendientes.

**Organización recomendada (consulta posterior):** añadida al plan una propuesta
de goals por hitos y reparto Sol/Luna/Astra con límites y fuentes oficiales.
Siguiente encargo sugerido: experiencia y propuesta visual E1/E2 con auditoría E3.
Es una recomendación; no se creó goal, chat ni subagente en esa consulta.

**Precisión de modelos y paralelismo (2026-10-11):** cero usos previstos de Astra;
Sol 6.1 principal y Luna auxiliar. Plan detallado al final del documento de proceso:
tres paquetes Sol y tres encargos Luna hasta el piloto, no conteo de llamadas.
Recomendados un escritor y un auditor; worktrees solo si hay escritores paralelos.
Se confirmó nuevamente ausencia de Git. No se crearon chats, ramas ni goals.

**Continuidad de P1 y separación de encargos:** se implementó un piloto local con
cinco familias, IndexedDB, respaldo y repasos provisionales. La UI fue rechazada
por el usuario y queda pendiente de investigación/rediseño. Estado real, pruebas,
carencias y tres prompts de goal en [p1/estado-y-encargos.md](p1/estado-y-encargos.md).
Verificación al preparar el handoff: build exit 0 y 11 pruebas pasan. No hay
backend remoto, curso completo disponible ni revisión humana de las muestras.
Esta actualización sustituye las afirmaciones antiguas sobre ausencia de pantallas
para el piloto; no convierte en implementado todo el diseño global.

**Especificación de material entregada y auditada:** goal creada por petición explícita el
2026-10-11 a partir de `docs/prompt-goal-material-completo.md`. Resultados y auditoría
en [`material/README.md`](material/README.md); estado y siguiente paso en
[`material/estado.md`](material/estado.md). Alcance: especificación/catálogos/muestras
F–N1 y T, sin autoría masiva ni implementación de app. Validadores: exit 0,
258 capítulos, 1604 IDs, 18 casos, 10 diálogos y 2383 kanji candidatos; carencias
y revisión humana pendientes documentadas. No reiniciar extracción ni
investigación en continuaciones. La especificación distingue planificado, borrador,
revisado y disponible; ninguna muestra nueva está aprobada por humanos.

**Decisiones vigentes de aprendizaje y despliegue:** leer
`docs/metodo-adaptativo-frecuencia-kanji-y-despliegue.md`. Aplicar conocimientos
desde que sus requisitos lo permitan; priorizar frecuencia/uso con fuentes;
auditar kanji por banda sin listas oficiales ficticias; no mostrar minutos
estimados ni puntuar velocidad; desarrollar local y migrar explícitamente a nube.

**Aclaración de alcance posterior:** consultar
`docs/construccion-del-curso-completo.md`. El primer bloque es un caso inicial,
no el objetivo final. La planificación global se organiza por capacidades y lotes
de contenido, con una muestra representativa antes de ampliar. El encargo de goal
global de ese documento amplía el encargo limitado propuesto más abajo.

## Estado comprobado

Existe el temario editorial completo como documentos de referencia, no como
curso interactivo terminado. El índice tiene 258 capítulos y 1604 subapartados.
Estos números no son cantidades de sesiones ni una estimación de horas.

Existen documentos de investigación sobre bloques, prerrequisitos, evidencia,
memoria, repaso y multimedia. Existe una base técnica parcial con React,
TypeScript, Vite, dependencias instaladas, tres archivos de temas y scripts para
generar el catálogo, comprobar colores y controlar el tamaño inicial del build.

En P1 ya existen `src/main.tsx`, pantallas de laboratorio, persistencia local y
repasos provisionales comprobados. La UI está rechazada y requiere rediseño; no
hay algoritmo de memoria calibrado ni catálogo de audio revisado. Consultar el
handoff de P1 antes de continuar: la verificación funcional no demuestra dominio
ni preparación de todas las lecciones.

## Qué significa primer bloque

La primera entrega propuesta contiene un bloque didáctico pequeño y coherente:
**F.03.1, las vocales en hiragana あ・い・う・え・お**. No es todo Fundamentos,
ni todo F.03, ni N5, ni una sesión obligatoriamente terminada en un solo día.

Antes de practicarlo, ofrecer una orientación breve apoyada en F.01 (función de
las escrituras) y F.02.1–F.02.2 (vocales y pronunciación). No exigir dominar toda
la fonética avanzada para empezar. Separar los objetivos observables: reconocer
y leer estos signos; introducirlos por teclado; escuchar y distinguir sus sonidos
solo cuando haya recursos adecuados. Teclear kana no prueba escritura manual ni
pronunciación. La breve orientación no sustituye el desarrollo posterior de esos
capítulos.

El bloque se desarrolla completo desde explicación hasta recuperación y repaso.
No se declara aprendido por acertar una ronda o corregir después de una pista.

## Orden recomendado de implementación

Esta secuencia es una recomendación de ingeniería para este proyecto. Las fuentes
respaldan probar supuestos de riesgo temprano y evaluar accesibilidad durante el
desarrollo; no prescriben un temario japonés ni este orden exacto.

1. **Contrato de contenido y evidencia.** Definir IDs de capítulo, bloque,
   habilidad, ejercicio y recurso; requisitos por habilidad; registro de intento
   con fecha UTC, resultado, modalidad, ayuda, corrección y versión del evaluador.
   Definir estados de contenido: referencia, borrador, revisado y disponible.
   Validar IDs únicos, referencias existentes y ausencia de ciclos en requisitos
   obligatorios. Distinguir requisitos de relaciones de apoyo. No construir un
   lenguaje de configuración general ni diseñar ahora todos los tipos futuros.
2. **Base utilizable y guardado.** Navegación, catálogo del temario, temas por
   archivo, teclado/IME, foco, estados de carga y error. Persistencia local real
   con esquema versionado, restauración y exportación. Interfaz honesta ante fallo
   de escritura. Probar recarga y guardado antes de acumular progreso del usuario.
3. **Bloque de vocales completo.** Orientación, explicación, ejemplos, respuestas
   escritas, “No lo sé”, ayuda y corrección. Preparar los audios y apoyos gráficos
   necesarios, con licencia y revisión identificables. Recursos pendientes deben
   verse como pendientes; el bloque no se anuncia completo en escucha sin ellos.
4. **Evidencia y repaso operativo.** Recuperación sin ayuda separada de práctica
   asistida; guardar intentos y estado por habilidad. Seleccionar y documentar el
   algoritmo de programación, su versión y sus parámetros. Probar fechas con
   reloj controlado, cambios de día, errores, repaso dentro de sesión y posterior.
   No presentar una probabilidad estimada como certeza. Restaurar la sesión sin
   duplicar intentos ni perder el último guardado confirmado.
5. **Probar el segundo tipo de problema antes de producir en masa.** Añadir una
   oración sencilla con variantes válidas y un ejercicio de escucha real. No
   presentarlos como disponibles para principiantes sin sus requisitos. Probar
   normalización, respuestas alternativas y feedback; respuestas ambiguas deben
   quedar sin evaluación concluyente. Una prueba de kana no valida el evaluador
   de gramática, habla o escritura manual. Diseñar cada modalidad cuando se añada.
6. **Ampliación e infraestructura.** Extender bloques en orden de requisitos y
   producir recursos por lotes revisables. Cuando se necesiten usuarios reales,
   acceso remoto o sincronización entre dispositivos, integrar backend,
   autenticación y almacenamiento y probar aislamiento por usuario y migración.
   El modo local puede validarse antes de Cloudflare; no anunciarlo como sistema
   listo para cinco usuarios sincronizados sin esas funciones.

Accesibilidad, pruebas y revisión de contenido atraviesan todas las etapas. No
se posponen hasta la última. La evidencia local guardada no equivale a backup
remoto ni a sincronización.

## Criterios de aceptación de la primera entrega

- Ver el temario como referencia y distinguir las lecciones disponibles.
- Completar la orientación y la práctica de las cinco vocales mediante teclado
  y mouse; el IME no dispara comprobaciones al confirmar una composición.
- No admitir respuestas vacías ni contar ayuda/corrección como éxito independiente.
- Guardar intentos con fechas reales y restaurar la actividad tras recargar.
- Mostrar resultados calculados desde esos intentos, sin progreso simulado.
- Ejecutar repasos y comprobar el calendario con casos de prueba reproducibles.
- Identificar procedencia, licencia y revisión de los recursos de la entrega.
- Verificar contraste, foco, teclado, errores, compilación y pruebas relevantes.
- Si falta audio revisado u otra parte exigida, reportar entrega parcial y pendiente
  concreto; no llamar completa a la modalidad que falta.

## Continuar en otro chat

No es obligatorio cambiar. Para cambiar, abrir un chat dentro del mismo proyecto
`/home/chris/Projects/shirube`. El nuevo chat no debe depender de recibir todo el
historial. `AGENTS.md` apunta a este documento y a las fuentes que debe leer.

Recomendación para el trabajo principal: **GPT-6.1 Sol, High**. Es una elección
para equilibrar implementación, investigación y comprobación; no una garantía de
resultado. Medium puede bastar para cambios acotados posteriores. No se necesita
Max/Ultra por defecto. La disponibilidad depende de la cuenta y del cliente.

Instrucción sugerida para el siguiente chat, si el usuario decide iniciar goal:

> Trabaja en /home/chris/Projects/shirube. Lee AGENTS.md y
> docs/continuidad-y-orden.md. Crea una goal para completar la base funcional y el
> primer bloque descritos allí, incluyendo evidencia, persistencia, repaso real y
> recursos revisados. Parte del estado existente, comprueba qué funciona y sigue
> las etapas 1–4. Mantén todo el temario navegable como referencia y distingue
> lecciones disponibles. No produzcas recursos de todo el curso. Documenta estado,
> pruebas y pendientes para otro chat. No declares completa una modalidad sin
> verificarla. La validación representativa de la etapa 5 será el siguiente hito
> antes de ampliar el curso.

Este documento guarda la propuesta. No crea una goal activa ni otro chat.

## Fuentes consultadas el 2026-10-11

- [OpenAI: modelos, selección y esfuerzo](https://learn.chatgpt.com/docs/models).
  GPT-6.1 Sol se recomienda para trabajo complejo prolongado; High/Extra High para
  tareas difíciles con múltiples pasos y fuentes. La elección High es nuestra.
- [OpenAI: instrucciones con AGENTS.md](https://learn.chatgpt.com/docs/agent-configuration/agents-md).
  Instrucciones del proyecto para orientar sesiones futuras; no memoria completa
  del chat ni sustituto de un registro de estado.
- [GOV.UK: fase alpha](https://www.gov.uk/service-manual/agile-delivery/how-the-alpha-phase-works).
  Probar pronto los supuestos de mayor riesgo y acotar prototipos. No trasladamos
  sus plazos de proyectos públicos a Shirube.
- [W3C: planificar accesibilidad](https://www.w3.org/WAI/planning-and-managing/plan/).
  Evaluar desde las decisiones iniciales y continuar durante el desarrollo.

## Registro de ejecución (2026-10-19)

- F2-T1 (L) completada: esquema 3, descripciones diferidas y 162 IDs/repasos preservados; build completo: 179.646/204.800 bytes gzip. QA visual pendiente por falta de navegador. F2-T2 no iniciada. [Tarea](plan-maestro/fase-2-tareas.md#5-orden-de-ejecución-y-criterios-de-salida) · [estado](estado-actual.md) · [ficha](funcionalidades/carga-del-curso.md).
