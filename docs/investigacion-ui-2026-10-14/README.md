# Composición de UI investigada y prueba local

Fecha: 2026-10-14. Investigación coordinada con dos subagentes **gpt-6-luna,
reasoning high**, por petición del usuario. Cada uno investigó fuentes y revisó
tecnología/licencias; después revisaron en solo lectura la implementación o sus
capturas. La integración y las comprobaciones en navegador las hizo el agente
principal. No se activó otra goal ni se creó otro chat.

**Actualización:** la entrada principal muestra ahora el [recorrido desde cero](recorrido-desde-cero.md). La composición general anterior se conserva en `galeria.html`.

## Selección concreta por apartado

Esta es la recomendación para la prueba, con evidencia y límites. No significa que
una app sea óptima universalmente ni que se haya identificado la captura perdida.

| Apartado | Qué se tomó y por qué | Prueba local |
|---|---|---|
| Inicio / siguiente actividad | **Mango** para continuación y contexto; **NativShark** para una sola acción principal hacia la actividad. Mango tiene elogios de diseño de usuarios, aunque no demuestra su misma pantalla en tres dispositivos. | [Inicio](http://127.0.0.1:5174/galeria.html#inicio): un Continuar dominante, ubicación contextual y acceso secundario al temario. El siguiente ejercicio está fijado para la maqueta; no es un selector adaptativo implementado. |
| Temario / capítulos ilustrados | **Brilliant** como referencia de jerarquía de temas y familia visual coherente; arte existente **Open Doodles** de Pablo Stanley, CC0. No se copian sus iconos de curso. Las dos columnas por tres filas vienen del requisito del usuario. | [Temario](http://127.0.0.1:5174/galeria.html#temario): seis tarjetas, búsqueda y detalle de capítulo. En móvil hay dos columnas, con desplazamiento vertical. Los IDs conservan su vínculo editorial, sin afirmar que sean lecciones publicadas. |
| Explicación | **NativShark/Bunpro** para enseñanza breve y contexto junto a la tarea. | [Explicación](http://127.0.0.1:5174/galeria.html#explicacion): forma, lectura y significado; pasa a la práctica desde una acción. |
| Respuesta y corrección | **Bunpro** para respuesta contextual y corrección visible, con un campo nativo compatible con composición IME en lugar de su conversión de romaji. | [Respuesta](http://127.0.0.1:5174/galeria.html#respuesta): textarea nativo, pista y feedback. Solo compara con `いえ` y lo declara; no valida lenguaje libre ni guarda evidencia. |
| Lectura contextual | **Satori Reader** para consulta en contexto; **Readest** para reflujo y ajustes. | [Lectura](http://127.0.0.1:5174/galeria.html#lectura): furigana semántica, palabras consultables y panel junto al texto en ancho grande; apilado en teléfono. |
| Escucha | **Satori Reader/Speechling** para audio y transcripción separados. | [Escucha](http://127.0.0.1:5174/galeria.html#escucha): audio local real de borrador, respuesta escrita y transcripción opcional. Sin evaluación de comprensión. |
| Habla | **Speechling** para referencia, voz propia y estados de grabación distintos. | [Habla](http://127.0.0.1:5174/galeria.html#habla): simulación explícita de estados; no abre micrófono ni graba. |
| Trazo manual | **Ringotan** para lienzo y guía; no copiar reconocimiento ni recursos. | [Trazo](http://127.0.0.1:5174/galeria.html#trazo): SVG interactivo con puntero, limpiar, mostrar/ocultar guía y botón de ejemplo operable con teclado. El ejemplo de teclado no equivale a escribir a mano. |
| Repasos | **Bunpro/Satori** para recuperación con contexto, adaptada a una continuación sin administración de mazos. | [Repasos](http://127.0.0.1:5174/galeria.html#repasos): ejemplos de actividad y explicación de prioridad. No hay vencimientos ni cola real. |
| Mi aprendizaje | **Bunpro Stats** para mostrar intentos legibles; se excluyen rachas y porcentajes como dominio. | [Historial](http://127.0.0.1:5174/galeria.html#historial): filas ficticias identificadas, filtro por modalidad y apoyos separados. |
| Ajustes y datos | **Readest** para opciones de lectura; controles de **Tabler** y HTML nativo. | [Ajustes](http://127.0.0.1:5174/galeria.html#ajustes): tema claro/oscuro, tamaño japonés, furigana y exportación de configuración de prueba. |
| Estructura responsive | **Tabler Core 1.6.1**, una plantilla real, con adaptación de sus layouts y componentes. | Una entrada HTML independiente aprovecha ancho con actividad y contexto, sin cargar el CSS de la app. |

Fuentes, alternativas, capturas directas y críticas por función:
[Inicio/curso](inicio-curso.md) y [Estudio/modalidades](estudio-modalidades.md).
La propia [vista Referencias](http://127.0.0.1:5174/galeria.html#referencias) enlaza originales,
documentación y opiniones. Las referencias comerciales se observan como patrones;
no se importan sus productos, materiales ni código.

## Evidencia y críticas de la base elegida

- Tabler tiene recomendaciones de uso real: un desarrollador de UNetLab escribió
  en agosto de 2025 que lo eligió por sus layouts listos y facilidad de uso,
  mencionando algunos fallos: [testimonio del autor](https://www.reddit.com/r/unetlab/comments/1mwgq0h/).
  Otro usuario de Django dijo en julio de 2024 que llevaba dos años usándolo:
  [experiencia](https://www.reddit.com/r/django/comments/1ed2ifj/).
- Una discusión de Webdev de 2024 valora su aspecto moderno, pero también recoge
  un problema de dropdowns y dudas de mantenimiento de aquella versión:
  [opiniones y críticas](https://www.reddit.com/r/webdev/comments/1b5ffbk/).
  Esto no verifica la versión 1.6.1; las
  [releases actuales del repositorio](https://github.com/tabler/tabler/releases)
  y las pruebas de esta composición son evidencias separadas.
- Hacker News contiene experiencias favorables de integración y críticas a la
  densidad de markup. Es una conversación de 2022, por lo que no se usa como
  prueba de actualidad: [discusión](https://news.ycombinator.com/item?id=32278397).
- Open Doodles declara CC0 y explica su autoría manual y vectorización:
  [autor y licencia](https://www.opendoodles.com/about). La licencia permite
  reutilización; la adecuación visual de las ilustraciones queda a juicio del
  usuario al recorrer la muestra.

## Tecnología y compatibilidad

| Pieza | Decisión aplicada | Límite o incompatibilidad resuelta |
|---|---|---|
| React 19.3.0 / ReactDOM 19.3.0 | Usar las dependencias ya instaladas. | Un solo runtime, sin adaptadores React abandonados de Tabler ni mezcla con otros frameworks. |
| Vite 8.3.4 / TypeScript | Entrada `prototipo-ui/index.html` y config independiente. | Typecheck y build propios. No se modifican rutas, estilos o almacenamiento de la app actual. |
| Tabler Core 1.6.1, MIT | CSS del paquete fijado y layouts/componentes documentados, con adaptación local. Licencia retenida. | Bootstrap tiene reglas globales: se aísla en otro documento. Se corrigió el ancho/top de navbar que inicialmente superponía el contenido. No se carga JS de Bootstrap. |
| Lucide React | Reutilizar el paquete instalado para los iconos. | No se añade otra familia de iconos ni sus runtimes. |
| HTML/SVG y APIs de navegador | Textarea, ruby, audio, SVG y Pointer Events; Blob para exportar configuración. | Composición IME nativa; sin motor de voz/trazo ni permiso de micrófono. |
| Readest | Referencia observable de lectura/ajustes. | Su código AGPL y motor EPUB no se integran. Tampoco Tauri/Next ni sincronización externa. |
| Ilustraciones | Seis SVG existentes, locales, de Open Doodles. | CC0; archivo de procedencia con URL, ID y SHA-256. No se usa el set comercial Tabler Illustrations. |
| Audio de muestra | Archivo ya existente `public/media/p1-a.wav`; procedencia en `src/learning/media.json`. | Síntesis HTS Voice Mei, CC BY 3.0; atribución visible en Referencias. Es borrador sin revisión humana de pronunciación. |

Tabler documenta Chrome/Edge 123+, Firefox 128+, Safari/iOS 17.5+ y Samsung
Internet 27+: [compatibilidad oficial](https://docs.tabler.io/ui/getting-started/browser-support).
No se afirma compatibilidad con navegadores anteriores ni con todos los
dispositivos físicos por haber redimensionado Chromium.

## Implementación y comprobaciones

El prototipo es una composición de UI con contenido mínimo de ejemplo. No conecta
el motor de aprendizaje, no pide escoger modalidad al continuar, no persiste
progreso y no publica nada. El selector superior pertenece al arnés de prueba,
para inspeccionar cada pantalla; no es el flujo propuesto para el alumno.

Comprobaciones ejecutadas el 14 de octubre de 2026:

- Typecheck del prototipo y build Vite: **exit 0**. CSS 666,36 kB (85,09 kB gzip),
  JS 270,75 kB (84,30 kB gzip). Se conserva el CSS completo de Tabler para esta
  evaluación; no es una afirmación de optimización final de producción.
- Chromium **152.0.7977.82**: **60 combinaciones** de 12 pantallas y cinco tamaños:
  1440×1000, 1024×768, 768×1024, 390×844 y 320×740.
- Recorrido final: **0 fallos registrados, 0 errores nuevos de página/HTTP**,
  sin desborde horizontal ni imágenes rotas. Temario a 390px conserva seis
  tarjetas en dos columnas.
- Se recorrieron navegación móvil, búsqueda/detalle de temario, salto al contenido,
  respuesta/corrección/pista, consulta contextual, carga de audio, transcripción,
  estados de voz, lienzo por puntero y botón de ejemplo con teclado, filtros,
  tema oscuro y descarga de configuración. No se escribieron claves de
  localStorage/sessionStorage.
- El recorrido inicial detectó un error de SVG: se leía `event.currentTarget`
  desde un actualizador de estado diferido. Se calculan las coordenadas dentro
  del evento antes del actualizador; el segundo recorrido por puntero pasó.
- Revisión visual adicional de un subagente sobre capturas locales: corrigió un
  botón que desbordaba en el panel lateral de Temario a 768/1024px.

Evidencia: [resultado estructurado](../../output/playwright/ui-combinada/verificacion.json),
[salida completa](../../output/playwright/ui-combinada/verificacion.txt),
[build](../../output/playwright/ui-combinada/build.txt),
[Inicio PC](../../output/playwright/ui-combinada/inicio-1440.png),
[Temario móvil](../../output/playwright/ui-combinada/temario-390.png),
[Respuesta en tableta](../../output/playwright/ui-combinada/respuesta-768.png),
[Lectura PC](../../output/playwright/ui-combinada/lectura-1440.png).

**Pendiente:** prueba en Safari/Firefox, dispositivos táctiles reales, teclado
japonés del sistema y teclado virtual real. La secuencia sintética de eventos
de composición solo comprueba que Enter no dispara envío en esta maqueta; no
certifica un IME físico/virtual. La calidad visual y los ajustes finales se deciden
después de que el usuario recorra la prueba.
