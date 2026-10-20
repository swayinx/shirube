# Recorrido de prueba desde cero

Fecha: 14 de octubre de 2026, America/Lima. Encargo: mostrar lo que aparecería al
empezar la web sin conocimientos previos, con vocales, fila K, combinaciones y
repasos. Es una extensión de la composición de UI, no una entrega de contenido
revisado ni una integración del motor curricular de producción.

## Implementación

La entrada principal de <http://127.0.0.1:5174/> comienza con «Tu japonés empieza
aquí», un único botón principal «Empezar» y un historial vacío. Ya no presupone
que el alumno sabe las vocales. La galería anterior continúa disponible en
<http://127.0.0.1:5174/galeria.html>.

| Tramo | Contenido | Preguntas |
|---|---|---:|
| `demo.vowels` | あ・い・う・え・お → a, i, u, e, o. Dos prácticas con apoyo y cinco lecturas en otro orden. | 7 |
| `demo.vowel-words` | いえ (casa), あお (azul, nombre del color), あい (amor). Se enseñan forma, lectura y significado antes de pedir producción. | 4 |
| `demo.review-vowels` | Repaso de tres vocales y dos palabras. Respuestas ocultas antes del intento. | 5 |
| `demo.k-row` | か・き・く・け・こ → ka, ki, ku, ke, ko. Dos prácticas guiadas y cinco lecturas. | 7 |
| `demo.k-words` | かお (cara), こえ (voz), いけ (estanque). Combinan las formas presentadas. | 4 |
| `demo.review-mixed` | Tres signos, cuatro producciones de palabra y lectura de あい, mezclados. Puede repetirse al terminar. | 8 |

Total: **35 preguntas**, de ellas **13 en repasos de sesión**. Son seis tramos de
prueba dentro de F.03 y sus aplicaciones; no seis capítulos publicados ni dominio
del hiragana completo. F.03.2 incluye también さ行 en el índice: esta muestra cubre
únicamente su parte de か行.

Una misma presentación y controlador sirven para todas las preguntas, según
contenido/tipo/modo; no se crea un motor por fila. La secuencia es fija para
evaluar la experiencia visual. No se ofrece como un selector adaptativo validado.

## Interacciones

- Lectura por transcripción latina; producción de palabras en hiragana con campo
  nativo IME y teclado de apoyo opcional. El teclado de apoyo cuenta como ayuda.
- Comprobar, corrección, volver a intentar, «No lo recuerdo», pista y cierre.
  El intento previo incorrecto se conserva. Volver a responder tras ver la
  corrección no se cuenta como recuperación independiente.
- Cerrar una pista no elimina el hecho de haberla usado.
- Pausar y retomar conserva pregunta, borrador, feedback y apoyos; recargar
  restaura el punto sin registrar intentos nuevos.
- Historial de intentos reales de la prueba con fecha real, modalidad, resultado,
  apoyos y ronda. No hay filas ficticias ni porcentajes de dominio.
- Repasos de esta sesión, sin inventar que transcurrieron días ni vencimientos.
- Ajustes, tema, tamaño japonés y reinicio de la prueba. El reinicio confirma
  antes de borrar únicamente el progreso de esta muestra.

Los datos usan `localStorage`, clave `shirube.ui.beginner.v1`, esquema 1. Se valida
la estructura al restaurar y se informa si el guardado no se puede recuperar o
escribir. No se conecta IndexedDB, cuentas, servicios ni almacenamiento del motor
de la aplicación. Esto no es un sistema de migración/sincronización de producción.

## Contenido y procedencia

Las formas se basan en `temario-01-fundamentos.md`, F.03.1 y la parte か行 de
F.03.2. Las dos primeras palabras ya aparecían en la muestra interna
`src/learning/study-presentation.ts` y `src/learning/content.ts`. Se conservan sus
distinciones: あお como nombre del color y respuesta en hiragana, sin pedir kanji.

| IDs léxicos estables | Contraste de forma/lectura/sentido |
|---|---|
| `word.ie` | [家 → いえ, casa](https://www.japandict.com/家); muestra interna `lex.F.01/caso.F.01`. |
| `word.ao` | [青 → あお, azul](https://www.japandict.com/青); decisión ya documentada del proyecto. |
| `word.ai` | [愛 → あい, amor](https://www.japandict.com/愛), consultado el 14-10-2026. |
| `word.kao` | [顔 → かお, cara](https://www.japandict.com/顔), consultado el 14-10-2026. |
| `word.koe` | [声 → こえ, voz](https://www.japandict.com/声), consultado el 14-10-2026. |
| `word.ike` | [池 → いけ, estanque](https://www.japandict.com/池), consultado el 14-10-2026. |

IDs de signos: `kana.a/i/u/e/o/ka/ki/ku/ke/ko`. Cada pregunta conserva un ID que
combina modo, tipo e ID del elemento; cada intento tiene UUID y timestamp UTC
real, presentado con America/Lima. Los textos de enseñanza, contextos y feedback
son redacción original para esta muestra; no se importaron frases ni un corpus de
diccionario. Estado del conjunto y de sus elementos: **borrador, revisión humana
pendiente**. Licencia editorial: **borrador interno del proyecto; publicación
pendiente**, igual que las muestras existentes. No se copiaron imágenes ni audio
del diccionario.

Se mantienen la plantilla Tabler Core 1.6.1 MIT y los seis SVG existentes CC0 de
Open Doodles, con su manifiesto de procedencia anterior. No se generó multimedia
nueva. Esta muestra no evalúa escucha, habla, pronunciación, trazo ni lectura de
kanji; tampoco atribuye frecuencia medida o requisitos oficiales JLPT.

## Comprobaciones

Comprobaciones finalizadas con Chromium 152.0.7977.82:

- Typecheck del prototipo y build Vite de las dos entradas: exit 0.
- 30 combinaciones: seis vistas en 1440×1000, 1024×768, 768×1024, 390×844 y
  320×740. Sin desborde horizontal ni imágenes rotas; recorrido a 390px con
  seis tarjetas en dos columnas.
- Flujo completo de 35 preguntas con 36 intentos (incluye un reintento tras
  corrección), 13 intentos de repaso y un repaso adicional. Se comprobaron ayuda
  cerrada, teclado de apoyo, respuesta incorrecta, omisión, pausa, recarga,
  consulta de historial por modalidad, tema y acceso a la galería conservada.
- Reinicio comprobado mediante el diálogo nativo: vuelve a Inicio con `started=false`,
  tramo 0 e intentos 0. [Salida del reinicio](../../output/playwright/inicio-cero/reinicio.txt).
- Resultado final del recorrido: **0 fallos y 0 errores de página, consola o HTTP**.
- Las fechas de los intentos se comprobaron contra el intervalo real de la
  ejecución. Navegar explicaciones no registra intentos ni duplica eventos.
- La aserción inicial del menú móvil consultaba el DOM antes de acabar el cambio
  de vista. La comprobación final espera el estado oculto y verifica navegación
  completa, sin introducir pausas temporizadas ni cambiar el producto para
  satisfacer ese falso positivo.

Evidencias: [resultado estructurado](../../output/playwright/inicio-cero/verificacion.json),
[salida completa](../../output/playwright/inicio-cero/verificacion.txt),
[build](../../output/playwright/inicio-cero/build.txt),
[inicio PC](../../output/playwright/inicio-cero/inicio-1440.png),
[vocales móvil](../../output/playwright/inicio-cero/tramo-1-390.png),
[fila K PC](../../output/playwright/inicio-cero/tramo-4-1440.png),
[palabras con K móvil](../../output/playwright/inicio-cero/tramo-5-390.png),
[historial con intentos](../../output/playwright/inicio-cero/historial-con-intentos-390.png).

Pendientes: revisión humana del material, Safari/Firefox, teclado japonés del
sistema y dispositivos físicos/teclados virtuales. Los eventos IME sintéticos no
certifican el comportamiento de un teclado real. Tampoco se comprueba un
programador de memoria, adaptación curricular ni sincronización, que no forman
parte de esta maqueta.
