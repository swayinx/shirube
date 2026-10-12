# Ajustes solicitados: estudiar con pocas decisiones

2026-10-12, America/Lima. Petición directa del usuario tras probar Cuaderno.
Estado: implementado y guardado en `b057d58`; revisión de Sol y auditoría técnica
independiente completadas dentro del alcance. Verificaciones y límites abajo;
material borrador y valoración visual pendiente. No reabrir investigación general
ni producir medios masivamente.

## Contrato de implementación aprobado por Sol

**Aprobado el 2026-10-12;** guía de trabajo para la implementación de este encargo.

- Un sidecar `src/learning/study-contract.ts` asignará `ResponseSpec` por cada
  `questionId`; no se deducirá el idioma desde consignas ni heurísticas. El tipo
  especifica `language: 'ja'|'es'|'romaji'` y `defaultMode: 'hiragana'|'latin'`.
  Producción japonesa de `p1.lexico` usa hiragana; lecturas/pedidos japoneses
  también, con japonés pegado preservado. Significado, escucha y aviso en español,
  y transcripción de vocal, usan latín. El selector Hiragana/Katakana/Latinas aparece
  discretamente solo para respuestas japonesas.
- `inputMode?: 'hiragana'|'katakana'|'latin'` y el buffer romaji pendiente
  `pendingLatin?: {start,text}` se añaden a `Session` sin subir `schemaVersion:1`;
  la ausencia del modo toma el default de la pregunta. Validar enum, rango y
  coincidencia UTF-16 exacta del buffer; solo vale para respuesta japonesa en
  hiragana/katakana. Mantener modo/texto/buffer al pausar, recargar y restaurar;
  restablecerlos al cambiar pregunta, fase o iniciar sesión. Cambiar modo no reescribe
  el valor actual: una `n` latina previa permanece literal.
  No cambiar respuestas aceptadas, `Attempt`, evaluador ni política de memoria.
- Conversión de romaji usa WanaKana 5.3.1 (MIT, licencia en
  `public/licenses/wanakana-MIT.txt`) detrás de un adaptador pequeño. Convierte solo
  texto latino recién editado junto al cursor; romaji puro pegado se convierte, y
  japonés o pegados mixtos se conservan literalmente. Preserva selección/cursor y
  composición IME; no convierte kanji en lectura.
- El modo IME puede dejar una `n` final latina pendiente (p. ej. `nihon`); el
  segmento pendiente se conserva junto a la sesión y al comprobar se finaliza antes
  de guardar respuesta e intento. Enter de composición nunca envía. Sin temporizador
  ni cambios a `assess`/`normalize`. Si una edición independiente deja otro fragmento
  pendiente, como el esquema conserva un solo buffer, se finaliza el anterior con
  WanaKana y se mantiene el nuevo; borrar parte del mismo fragmento ajusta su rango.
  Verificar `nn`, apóstrofo, sokuon (`gakkou`) y yōon (`kya`).
- La secuencia se expresa como ruta introducida, no prerrequisito dominado:
  terminada la unidad de vocales, se presenta `p1.kana-palabras` dentro de la familia
  existente `Léxico en contexto`; el piloto sigue con cinco familias y seis muestras.
  Esta unidad nueva, borrador con revisión nula y procedencia/licencia, enseña casa
  `いえ` (reutiliza lex.F.01/caso.F.01) y color `あお` (fuente: método adaptativo)
  antes de cuatro preguntas alternadas de producción escrita; no añade gramática,
  trazos, kanji ni audio. Su avance de ruta nace de `session.phase==='complete'`,
  no de contar intentos o inferir dominio; no crea mastery ni unlock general. Al terminar vocales, «Seguir estudiando»
  abre la explicación; ninguna transición envía respuestas ni avanza por temporizador.
- `content.ts` conserva sin cambios los cuerpos/hashes de las cinco unidades
  originales; cuenta unidades desde el arreglo, no desde un número fijo. Export v2
  usa manifiesto actual de seis unidades, medios y hashes versionados de contratos y
  ruta. Import v1 verifica primero el
  hash original y el manifiesto exacto conocido de cinco unidades/medios; aplica una
  migración aditiva identificada y defaults del modo. Import/export v2 mantienen
  validación estricta. Hash/manifiesto desconocidos, corrupción o tampering se
  rechazan; IDs de intentos, `contentRevision:1`, outcomes, evaluador y política no
  cambian. Se conserva idempotencia y compatibilidad de sesiones antiguas.
- Inicio ofrece una acción principal según estado real: «Estudiar», «Continuar»,
  «Seguir estudiando» tras vocales o volver a practicar al completar otra actividad.
  Feedback breve y próximo a respuesta/continuación deriva de outcome/evento real;
  `pending` no se marca incorrecto y no se muestran mensajes heredados verbosos.
  Detalles técnicos y accesos secundarios no compiten con la acción principal.

Propiedad de implementación: `App.tsx`, `Start.tsx`, entrada de respuesta, CSS,
`study-contract.ts`, adaptador de conversión, `content.ts`, `engine.ts`, `backup.ts`,
dependencia y lockfile, pruebas focalizadas y scripts/evidencia `study-direct-*`.
Contrato intacto: `store.ts`, temas, medios, manifiestos existentes, `Attempt`,
intentos históricos e informe Luna. La validación cubrirá conversión/IME, ruta,
feedback, pausa/recarga, backup v1↔v2, rechazo de daños, responsive y navegación real;
IME nativo o zoom nativo se declararán sin comprobar si el navegador de prueba no los
puede ejercer fielmente.

## 1. Feedback sobrio y comprensible

Retirar del feedback la franja lateral decorativa señalada por el usuario.
Mantener texto claro, contraste y foco sin depender del color para el resultado.
Sustituir «La respuesta no coincide con el objetivo acotado», «Modelo de este
borrador» y términos de evaluación por mensajes breves útiles: por ejemplo
«La respuesta esperada es: agua» y, cuando corresponda, «Esta vez usaste una pista».
No llamar incorrecta a una variante que el evaluador no sabe valorar: sigue pendiente.
Las condiciones de evidencia permanecen registradas; detalle técnico secundario.
No volver a mostrar párrafos repetitivos sobre independencia en cada intento.

## 2. Escritura automática según respuesta esperada

Cuando la respuesta esperada sea japonesa: hiragana automático por defecto y
selector discreto Hiragana / Katakana / Letras latinas, sin decisión inicial
obligatoria. Teclear romaji puede producir kana: mizu → みず; en Katakana → ミズ.
Debe coexistir con IME nativo y escritura/pegado de japonés ya compuesto sin
conversiones dobles, pérdida de cursor o envío durante composición.

Cuando se pida significado/traducción en español o transcripción latina de una
vocal: modo latino automático; agua permanece agua, y a permanece a. Este modo
se decide por metadatos explícitos de pregunta/respuesta, no adivinando su consigna.
Cambiar de pregunta adopta su modo adecuado; conservar modo/texto pertinentes al
pausar y reanudar. No traducir texto ni convertir automáticamente kanji a lecturas.

El modo de entrada facilita escritura, no redefine respuestas aceptables:
convertir romaji a kana no prueba trazo manual ni pronunciación; respuesta latina
no acredita una lectura independiente en kana cuando el objetivo la exige.
Si se incorpora conversor, comprobar documentación/licencia y usar una solución
estable que respete IME; no implementar una tabla parcial improvisada.

## 3. Inicio y siguiente actividad

Una acción principal «Estudiar» o «Continuar», seleccionada a partir del estado
real. Curso, datos y muestras siguen como accesos secundarios. No obligar a elegir
cada día entre cinco demostraciones ni decidir modalidad/familia para comenzar.
Preferencia expresada para reducir decisiones y carga visual; sin prometer un
tratamiento o beneficio clínico.

El piloto actual presenta familias independientes; aún no es un curso secuenciado.
Implementar un recorrido inicial mínimo coherente con requisitos enseñados y
material existente, no el selector curricular global completo. Tras vocales,
ofrecer el siguiente paso pertinente con una acción clara, enseñando las bases
que falten. No saltar automáticamente a 水/pedidos/N3 solo por el orden del array.
Puede prepararse un borrador mínimo de aplicación de kana conocidos con significado
enseñado, trazabilidad y revisión pendiente, reutilizando la especificación.

Tras feedback, «Continuar» conserva control del alumno; no avanzar por temporizador
ni antes de leer una corrección. Al terminar bloque, mostrar próximo paso elegible
mediante «Seguir estudiando». Si no existe, explicar el límite real y ofrecer una
salida concreta; no pantalla muerta ni lección disponible ficticia.
Conservar pausa/retorno y no exigir completar un capítulo antes de aplicar sus bases.

## 4. Menos scroll durante estudio

Priorizar objetivo/consigna, estímulo, respuesta y acción en el área visible.
Reducir cabecera, avisos repetidos y separaciones excesivas. Referencias, metadatos,
explicaciones ampliadas y opciones van a detalles/paneles secundarios accesibles.
Mantener visibles avisos esenciales y ayudas claras sin desplegar todo por defecto.
Al responder, ubicar feedback y siguiente acción cerca del campo, con foco previsible.
No usar overflow:hidden, tamaños diminutos o alturas rígidas que recorten texto.
Pantalla estrecha, zoom y respuestas largas pueden necesitar scroll: minimizarlo
sin impedir acceso, agrandar texto ni navegación por teclado.

## Ejecución y aceptación

Sol orquesta; subagentes Luna implementan tareas acotadas y pruebas; el chat Luna
existente revisa una versión estable independientemente. No crear otro sistema
de aprendizaje ni agentes adicionales sin necesidad. Acordar primero metadatos de
modo de entrada y siguiente paso. Asignar archivos sin escritores concurrentes.

Comprobar al menos:
- mizu produce みず; modo Katakana produce ミズ; IME nativo no se convierte dos veces.
- significado español y vocal latina permanecen latinos aunque antes hubiera kana.
- cambio de modo, selección/cursor, borrado, pegado, composición y pausa/recarga.
- una acción principal desde Inicio y siguiente paso tras vocales sin salto avanzado.
- feedback breve, sin franja y sin falsa corrección/dominio; pending sigue pending.
- estudio/feedback/continuación accesibles con teclado, viewport representativo,
  pantalla estrecha, zoom y contenido largo, sin recortes.
- preservación de intentos, ayudas, backups y política existente; versionar y probar
  compatibilidad si cambian esquema o contenido. No relajar hashes sin migración.

Verificar cambios relevantes con build/tests y navegador; usar perfiles aislados.
Documentar diferencias entre prueba sintética e IME real. Mostrar la entrega al
usuario; no declarar aprobado diseño, japonés ni pronunciación por pasar tests.

## Adición del usuario: vocabulario frecuente y expresiones

El usuario solicita considerar aproximadamente 1000 palabras de uso frecuente en
Japón y expresiones/oraciones útiles, integradas en el reconocimiento y el recorrido.
Estado comprobado: se especificó priorizar frecuencia, pero no existe un ranking
propio de 1000 palabras importado, revisado e integrado. CEJC/BCCWJ siguen como
fuentes propuestas; no se importaron ni se calcularon sus frecuencias. Las relaciones
léxicas del inventario kanji no equivalen a ese núcleo de vocabulario enseñado.

Añadir como requisito de contenido/selección: preparar un núcleo inicial de alrededor
de 1000 entradas léxicas deduplicadas, con lectura/sentido, procedencia, versión,
registro y contexto; definir qué se cuenta y distinguir frecuencia conversacional
ante frecuencia escrita. Comprobar derechos antes de incorporar datos. No fingir
un ranking único universal ni atribuir frecuencia medida a una selección manual.
Complementar con expresiones y oraciones naturales revisadas: un ranking de palabras
no acredita que esas frases estén entre las más frecuentes.

Introducir progresivamente según requisitos de cada modalidad, enseñar significado,
usar contexto y recuperar en repasos; no esperar a terminar todo kana ni exigir
memorizar las 1000 antes de aplicar japonés. No añadir elección obligatoria del
alumno entre listas. Seleccionar y revisar por lotes, sin generar ahora mil audios.
Esta adición no amplía silenciosamente la tarea UX a producir todo el núcleo:
registrar su dependencia y planificar el trabajo de contenido correspondiente.

## Implementación y verificación (2026-10-12)

La versión estable local está guardada en `b057d58ca8cf185948f5edb5d319fe3583853787`
y etiquetada `ux-estudio-directo-2026-10-12`; no se publica. Las pruebas focalizadas
de aprendizaje y estudio pasan (19/19); `npm run build` termina con exit 0 y
105.4 KiB gzip de presupuesto inicial frente a 200 KiB. El recorrido funcional
aislado de 48 comprobaciones (teclado/conversión, ruta, backup/restauración y
responsive) permanece como evidencia previa al último ajuste de compacidad; tras
ese ajuste se recompiló y se repitieron las medidas visuales afectadas, no todo el
recorrido. El checker edge pasa 18 comprobaciones pequeñas; amplía el caso de backup
v2 a buffers Hira/Kata y cubre ACK obsoleto bajo modos en cola y contenido largo.
Véanse `output/playwright/study-direct-edge-tests.txt`,
`study-direct-edge.json`, `study-direct-build.txt`, `study-direct-browser.txt` y
`study-direct-layout.txt`.

Con una pregunta breve de palabras, a 1280×900 la consigna, respuesta y acción
Comprobar caben sin scroll: el campo y Comprobar terminan en y=535 y y=590; `scrollY`
es 0. A 320×844 el campo y Comprobar terminan en y=660 y y=714; se
permite scroll vertical, sin desborde horizontal (305/305 px). La medida final
confirma estado de guardado a 12 px, eyebrow editorial a 11 px y consigna a 15 px
en ambas vistas (`study-direct-compact-final.json`). El eyebrow conserva
una sola indicación visible «borrador, revisión pendiente» junto a familia y
modalidad. La captura de escritorio muestra referencias tras el flujo principal;
en móvil quedan bajo el primer viewport. Capturas: `study-direct-study-1280.png`
y `study-direct-study-320.png`.

El edge check instala en un perfil aislado un shim que retrasa 100 ms la entrega
de `transaction.oncomplete` readwrite a la app; no altera `store.ts` ni retrasa la
transacción nativa. Teclear `n` en Hiragana y cambiar a Latinas y volver a Hiragana
deja el ACK de respuesta antiguo antes de los ACK de modo. Escribir `a` en esa ventana
produce `nあ`, no `な`; Enter espera la cola y registra un único intento con el modo
Hiragana y sin reactivar el buffer obsoleto. Una comprobación posterior confirma que
las selecciones rápidas mantienen el modo visible para la entrada `mizu`. El intento
`nあ` queda «incorrecto» respecto de la consigna de fixture («casa»); la prueba
acredita el orden de ACK y la conservación del texto, no evaluación correcta.

Otra sesión conserva tras recarga una respuesta de 18 líneas/197 unidades UTF-16.
En 320 px, cursor al final, ayuda y Comprobar siguen accesibles; en 640×450
(simulación de reflow equivalente a 200 %, no zoom nativo), se envía y feedback y
Continuar quedan alcanzables sin recorte ni desborde horizontal. El backup v2
restaura con igualdad exacta sesiones válidas con buffer `n` en Hiragana y
Katakana. La prueba extensa es texto japonés controlado en textarea, no IME nativo.

La revisión independiente de Luna sobre `b057d58ca8cf185948f5edb5d319fe3583853787`
no encontró defectos reproducibles P0–P3 dentro del alcance. El informe actualizado
está en [`informe-luna.md`](informe-luna.md), SHA-256
`b06c986773285bee0c140c116439d669db98690a879b81d951bbbd04b5a6d455`; la revisora
no repitió las suites de 48/18 comprobaciones, los tests ni el build.

IME nativo, zoom nativo, revisión lingüística humana del japonés y valoración visual
final siguen pendientes. La composición probada fue sintética y la medida estrecha
usa viewport con barra vertical clásica. No declarar aprobación lingüística, dominio,
ni disponibilidad del curso. La nueva unidad y el resto del material siguen en
borrador con revisión pendiente.

## Ajuste de claridad en Inicio y estudio (2026-10-12)

Tras la nueva prueba del usuario, Inicio quedó en una sola tarjeta con el título
real de la actividad, una explicación breve y una acción principal. «Empezar por las
vocales» aparece al retomar otra muestra y usa la confirmación existente; cancelar
conserva unidad, texto e intentos. Las muestras se abren desde Preferencias y datos →
Laboratorio de pruebas, identificado como laboratorio y no como secuencia curricular.

En estudio se ve actividad, fase, consigna y formato de respuesta junto al campo. Las
vocales siguen pidiendo letras latinas; las respuestas japonesas usan hiragana por
defecto y el selector explica que modo latino conserva el texto existente. La segunda
presentación (`kana.1.*`) tiene una consigna neutral, sin cambiar contenido, IDs ni hashes.
El feedback correcto muestra «Correcto» una vez; apoyo adicional aparece solo cuando
el intento lo registra. Navegación, pausa, ayuda y estados de guardado/error siguen
accesibles.

Validación focalizada: `npm test` pasó 19/19; `npm run build` exit 0; el checker
aislado sobre el preview 5174 pasó 32/32. Comprobó Inicio fresco y una sesión avanzada,
cancelación desde Inicio y Laboratorio, respuesta latina, hiragana `ie → いえ`, modos
Katakana/latino tras recarga, retorno al default en la siguiente pregunta, foco del
feedback, pausa/recarga y ausencia de desbordamiento a 1280 y 320 px. Las familias
calculadas de estímulo, apoyo, consigna, campo, encabezado japonés, glifo de marca y
navegación son iguales: `Noto Sans CJK JP`, `Yu Gothic`, `Hiragino Kaku Gothic ProN`,
`sans-serif`. `fc-match` resuelve `Noto Sans CJK JP` a `NotoSansCJK-Regular.ttc` en este
host; esto acredita disponibilidad local, no cada glifo pintado por Chromium.

Resultados y rectángulos: `output/playwright/study-clarity-results.json`; build:
`output/playwright/study-clarity-build.txt`. Capturas:
`study-clarity-home-final.png`, `study-clarity-explanation-final.png`,
`study-clarity-vowels-final.png`, `study-clarity-feedback-final.png` y
`study-clarity-round-one-final.png`. No se ejerció IME nativo ni zoom nativo; 320 px es
una medida de viewport. Sol revisó el diff y las capturas y aceptó la integración
técnica para auditoría independiente, sin aprobar la presentación visual. Versión
estable local: commit y etiqueta `ux-estudio-claro-2026-10-12`, sin publicación. El
contenido sigue en borrador y la valoración visual del usuario queda pendiente.

Auditoría independiente de claridad: no encontró defectos P0–P3 reproducibles en
Inicio, estudio, cancelación del Laboratorio de pruebas ni Escape. Reutilizó las
evidencias existentes, sin repetir suites ni build. El alcance no incluyó IME/zoom
nativos, glifo renderizado, revisión lingüística ni evaluación con usuarios. Informe:
[`informe Luna`](informe-luna.md), SHA-256
`95cd42eb6c20ff1c84a4f14abddf9c231f5ca8487a6e2cf5403db57de8e53a4f`. La auditoría
no constituye aprobación visual; valoración del usuario y revisión editorial siguen
pendientes, y el material conserva su estado de borrador.

## Respuesta guiada, modos y campo adaptable (2026-10-12)

Estado: **implementado localmente; pendiente de revisión de Sol, sin commit**. La
captura del reporte original mostraba una actividad guiada ya registrada por el motor
como asistida; no era un defecto de clasificación. El problema de presentación era
que el apoyo revelaba ambas palabras antes de responder. En `p1.kana-palabras`, la
fase guiada ahora dice «Copia con ejemplo» y muestra solo la ficha correspondiente a
la pregunta. La fase independiente dice «Escribe de memoria»; no renderiza fichas ni
respuestas en referencias o contexto del temario. «Consultar ayuda» conserva la ruta
asistida existente.

El selector se reemplazó por botones compactos `あ`, `ア` y `A`, con nombre de grupo,
etiquetas accesibles, `aria-pressed` y foco por teclado. La conversión y persistencia
de modo existentes se mantienen. La respuesta breve inicia a 46 px; las preguntas
que requieren texto largo declaran `rows: 3` en `ResponseSpec`. El textarea crece con
contenido pegado o restaurado y vuelve a calcular su alto al cambiar el viewport,
sin recortar texto ni introducir scroll interno.

Verificación: checker aislado de respuesta 51/51, incluidos cuatro envíos guiados,
la transición a independiente, ausencia de respuestas en esa fase y clasificación
asistida tras consultar ayuda; caso de ACK readwrite demorado y multilínea 18/18;
`npm test` 23/23; `npm run build` exit 0. La altura larga vive en un mapa visual
separado de `ResponseSpec`: importar `learning-route-before-switch.json` conserva
manifiesto, sesión y eventos, y el export conserva `inputContract`. La fase computa a 15 px y hover no cambia
el aspecto de Comprobar deshabilitado. En el caso demorado,
Hiragana→Latinas→Hiragana conserva `n` literal frente al ACK anterior; al enviar se
guarda exactamente un intento con `nあ`. La respuesta larga de 197 unidades y 18
líneas sobrevivió a recarga en 320 px y siguió alcanzable en 640×450, sin overflow
horizontal; 640×450 es una simulación de reflow equivalente, no zoom nativo. JSON y
medidas están en `output/playwright/response-compact/check.json` y
`mode-edge.json`; capturas: `guided-example-320.png`, `guided-example-1280.png`,
`guided-feedback-1280.png`, `independent-after-guided-1280.png`,
`long-pasted-1280.png`, `long-restored-320.png` y `long-restored-640x450.png`.

La entrada IME comprobada en esta etapa es sintética; no se probó IME nativo. El
resultado incorrecto `nあ` del test de carrera verifica persistencia y no se presenta
como respuesta correcta. El contenido sigue en borrador y la composición espera
revisión de Sol.
