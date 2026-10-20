# Referencias visuales por modalidad para Shirube

**Consulta:** 14 de octubre de 2026. **Estado:** investigación y propuesta de
prototipo; no implementada ni probada localmente. Este corte amplía, no sustituye,
el dictamen global de UI en [`continuidad-y-orden.md`](../continuidad-y-orden.md).
La evaluación está limitada a patrones visibles, compatibilidad documentada y
testimonios localizables; no es una auditoría práctica con cuentas en cada servicio.

## Selección para empezar el prototipo

Probar una sola vista de actividad en la que «Continuar» ya abra la tarea que el
motor haya elegido. Para su zona central, usar una explicación breve y ejemplo a
un lado del ejercicio en pantallas anchas; debajo, una respuesta japonesa en un
campo nativo de texto que acepte composición IME y teclado normal. En una lectura,
el texto y las consultas contextuales conservan la posición de lectura. Audio,
grabación de voz y trazo manual aparecen solo cuando la actividad actual los
requiere y se guardan como evidencias distintas. El historial muestra intentos y
fechas reales separados por habilidad/modalidad, sin «precisión global» como
sustituto de esas evidencias.

**Ganadores parciales para construir esa muestra:** Renshuu/Bunpro inspiran el
campo de respuesta en contexto, pero el input de Shirube debe ser un `<textarea>`/
`<input>` web genuino con IME, no el convertidor romaji interno de Bunpro. Satori
Reader inspira el lector contextual; Readest, la adaptación de un lector y sus
opciones de presentación. Speechling inspira los controles aislados de escuchar,
grabar, reproducir y volver a grabar; no su currículo. Ringotan inspira el lienzo
táctil como opción de escritura manual. NativShark inspira que una acción inicie
la cola autoelegida; no su autoevaluación. Ninguno es ganador de UI completa ni
demuestra la combinación en PC, tableta y móvil.

La pantalla inicial de prototipo puede probar un caso de explicación + producción
escrita y dejar las demás familias como vistas demostrativas accesibles en un
arnés de revisión, separadas del flujo normal. No hace falta pedir permisos de
micrófono, grabar ni guardar eventos para inspeccionar esas vistas. Un audio sin
recurso autorizado se muestra como estado vacío/no disponible, y el trazo es una
ilustración de interacción, nunca resultado evaluado. No preproducir medios ni
hacer pasar una grabación por evaluada hasta que existan recursos, licencias y
revisión. La política de elegibilidad/prioridad sigue las
decisiones de Shirube documentadas en
[`metodo-adaptativo-frecuencia-kanji-y-despliegue.md`](../metodo-adaptativo-frecuencia-kanji-y-despliegue.md).

## Ajuste a la base de localhost indicada

El stack que comunica la dirección del proyecto para el prototipo es React 19.3,
Vite 8.3, TypeScript y Tabler 1.6.1 mediante CSS aislado. Lo tomo como base
recibida del equipo: no inferí detalles de otras áreas privadas del repositorio ni
validé aquí `package.json` o versiones instaladas. Tabler Icons declara licencia
MIT en su [repositorio oficial](https://github.com/tabler/tabler-icons); el
dashboard Tabler también declara [MIT](https://github.com/tabler/tabler). Revisar
el archivo de licencia del paquete exacto antes de distribuir.

| Tecnología base | Reutilizar en la muestra | Evitar/incompatibilidad a vigilar |
|---|---|---|
| React + TypeScript + Vite (versiones indicadas por el proyecto) | Componentes para explicación, consigna, entrada, consulta contextual y estados demo separados; un tipo explícito por vista evita presentar práctica de voz/trazo como actividad escrita. No se necesita una librería nueva para esto. | No asumir compatibilidad de plugins ni instalar runtime de app nativa; mantener CSS local a los componentes y verificar dependencias/versiones exactas cuando se implemente. |
| Tabler 1.6.1 CSS | Tomar grid/utilidades o controles ya presentes solo si la base efectivamente los trae; conservar sus avisos MIT y limitar alcance con clases de página/contendor. Sus iconos pueden rotular audio, historial, consulta y ajustes con texto accesible asociado. | Tabler es un kit de dashboard basado en Bootstrap. No dejar su reset/tipografía/utilidades invadir globalmente contenido japonés, `<ruby>`, canvas ni widgets de navegador. No copiar un tablero de tarjetas/estadísticas como marco permanente de estudio. Corroborar si el proyecto usa `@tabler/core` u otro artefacto: el nombre/versionado del mensaje no define por sí solo el paquete. |
| HTML de plataforma, CSS propio | `<textarea>`/`<input>` para IME; `<ruby>/<rt>` para furigana; `<audio controls>` para demo de reproducción; canvas/SVG y Pointer Events para boceto de trazo. CSS Grid/Flex y media queries cubren breakpoints sin dependencias. | No registrar audio, solicitar micrófono ni declarar reconocimiento de voz/trazo en esta inspección visual. Un control nativo sin archivo accesible no debe fingir que reproduce: etiquetarlo como demostración/estado vacío. Sincronizar estilos con foco de teclado, zoom y teclado virtual. |
| Fuentes/datos de contenido | Usar texto mínimo de demostración autorizado y con procedencia; consulta de muestra claramente simulada. Los IDs/versiones de recursos quedan fuera de esta maqueta hasta que haya recursos aprobados. | No tomar audio, ilustraciones, ejemplos completos, diccionario o código de Readest/Satori/Bunpro/Speechling/Ringotan. No conectar nube, telemetría, login o almacenamiento de progreso a la maqueta. |

La selección de apartados es un arnés de revisión visual de prototipo, no un menú
para el alumno: permite al equipo inspeccionar estados de escucha, habla y escritura
manual sin sugerir que ya están habilitados/evaluados en el producto. Las vistas
demo deben distinguirse por título/estado y accesibilidad; los controles sin recurso
quedan inactivos con explicación breve. La pantalla normal sigue siendo una sola
actividad elegida automáticamente.

**Readest no se integra ni se importa.** Su AGPL-3.0-or-later se aplica al código
de su proyecto, no convierte en copyleft una disposición visual rediseñada desde
cero. De sus fuentes abiertas solo extraer principios observables: reflow del texto,
ajuste de lectura y accesibilidad de controles; no copiar componentes, hojas,
fragmentos ni archivos. Para las demás referencias, reutilizar patrones descritos
en este informe y construir markup/CSS propio. Esto reduce incompatibilidades entre
el motor lector de Readest y la aplicación web local, y evita introducir runtimes
Tauri/Next o servicios de sincronización fuera del stack anunciado.

## Comparación por apartado

| Apartado | Ganador parcial y visual directo | Alternativa útil | Evidencia independiente y límites | Qué sí llevar a un localhost |
|---|---|---|---|---|
| **a. Estudio guiado + producción escrita con teclado/IME** | **Bunpro**, por separar detalle/ejemplos y situar hueco de respuesta en oración. [Captura de respuesta en repaso](https://files.tofugu.com/japanese-learning-resources-database/bunpro/bunpro-3.jpg) · [variantes recientes de la revisión](https://community.bunpro.jp/uploads/default/original/3X/f/5/f5c813532c466ac741c53325589b734495bb19e8.png) | **NativShark**, por recorrido «Study Now» hacia lección/diálogo. [Desglose de oración en escritorio](https://items.nativshark.com/large_lesson_sentence_with_note_bf445e4e1f.png) · [lección móvil](https://cdn.prod.website-files.com/621e260bffb37f01a64b0c19/65542affe44d7af2bf1a97d3_NativShark_example_Sentence_mobile-p-1080.jpeg) | Bunpro tiene respuestas por teclado y campo en contexto; una discusión de agosto de 2026 confirma que su método simula la conversión romaji→kana, desaconseja el teclado japonés nativo y da fricción a quien quiere responder con kanji. [hilo de usuarios](https://www.reddit.com/r/LearnJapanese/comments/1vujkoq/bunpro_and_kanji/). La documentación oficial más reciente (23 jun 2026) describe ajustes y revisión, no prueba IME nativo: [UI de revisión](https://api.bunpro.jp/support/getting-started/review-ui-explained). NativShark elimina la decisión repaso/nuevo con Study Now, pero la respuesta frecuente es revelar tarjeta y autoevaluarse; su ayuda registra un conflicto de atajo de teclado con teclado conectado a tableta. [guía y límite](https://help.nativshark.com/ask/nativshark-keyboard-shortcut-list). | Recuperar la secuencia explico → ejemplo contextual → campo libre → feedback específico. Usar eventos nativos `compositionstart/update/end`, no atajos que intercepten espacio/Enter mientras se compone kana/kanji. Conservar texto introducido y feedback; una pista abierta queda marcada como ayuda, no como recuperación independiente. El motor muestra una tarea, no un menú previo. |
| **b. Lectura contextual, furigana y panel de consulta** | **Satori Reader**. [Captura de lectura con diálogo y controles](https://files.tofugu.com/articles/reviews/2017-11-14-satori-reader/check-in-counter-dialogue.jpg) · [captura de nota/explicación](https://files.tofugu.com/articles/reviews/2017-11-14-satori-reader/satori-reader-meaning.jpg) | **Readest** para las reglas de lectura adaptable, ajustes y anotación; **Shiritai** como alternativa reciente de interacción diccionario/furigana sobre texto. [Readest, página japonesa vertical](https://cdn.readest.com/images/Readest_wikipedia_vertical.png) · [captura de Readest iPad](https://www.slashgear.com/img/gallery/12-useful-ipad-apps-you-might-not-know-exist/readest-1772198621.jpg) · [demo de Shiritai](https://chromewebstore.google.com/detail/shiritai-%E2%80%94-furigana-reade/faoplcgkankhbphnagbaihfcafkobaed) | Satori permite elegir kanji/kana/furigana, abrir definición contextual y escuchar oración o episodio; así lo documenta [su página de funciones](https://www.satorireader.com/features), revisada en 2026. La conversación de Reddit de noviembre de 2025 elogia notas y audio y lo considera buen puente de lectura; una persona comenta que el formato de Satori dispara su dislexia y prefiere HelloStory. [experiencias y objeción de legibilidad](https://www.reddit.com/r/LearnJapanese/comments/1p0st7g/is_satori_reader_the_best_premium_graded_readers/). La vista visual citada más abajo tiene años; no demuestra el layout actual en tres tamaños. Readest mantiene un bug abierto/cerrado sobre modo desplazamiento con imágenes en japonés vertical (Windows 11, versión 0.9.101, 22 mar 2026): [issue #3583](https://github.com/readest/readest/issues/3583). | Renderizar furigana semántica con `<ruby><rt>` revisado por contenido; botón por palabra abre tarjeta contextual sin desplazar ni perder selección. En desktop, panel lateral; en móvil, panel inferior/modal accesible con retorno de foco al texto. Alternar visualización no cambia la evidencia de lectura ni registra la lectura que el texto ya revela. Probar fuente CJK y textos con ruby en cada navegador. |
| **c. Escucha** | **Satori Reader**, cuando el audio pertenece al texto que se lee: reproducción por oración o capítulo. [muestra visual anterior](https://files.tofugu.com/articles/reviews/2017-11-14-satori-reader/check-in-counter-dialogue.jpg) | **Speechling**, para controles mínimos de escuchar y repetir. [guía oficial con capturas desktop/móvil](https://speechling.com/help/quickstart?overwriteDefault=true) · [ejercicio de dictado](https://speechling.com/help/dictation?overwriteDefault=true) | Usuarios de Satori en Reddit (nov 2025) elogian voz humana y posibilidad de escuchar la oración; [hilo](https://www.reddit.com/r/LearnJapanese/comments/1p0st7g/is_satori_reader_the_best_premium_graded_readers/). Speechling documenta controles y distingue desktop/móvil, aunque no declara ni enseña una misma experiencia de tableta. Opiniones de App Store describen que en escritorio se reproducen seguidas grabación propia y nativa mientras que en app móvil hay que tocar manualmente el audio de referencia; otras reseñas llaman la UI poco intuitiva. [reseñas visibles](https://apps.apple.com/us/app/speechling-learn-any-language/id1239983313?platform=iphone&see-all=reviews). Son impresiones de usuarios, no pruebas controladas; soporte de micrófono depende de permisos y navegador. | Controles nítidos separados: reproducir muestra, repetir segmento, velocidad de reproducción si el recurso lo permite y transcripción opcional. Nunca reproducir automáticamente el audio personal en público. El texto/transcripción puede ser pista: no contar comprensión auditiva independiente después de revelarlo. Llevar el control de reproducción al teclado y anunciar estado a lector de pantalla. |
| **d. Habla / grabación independiente** | **Speechling**, por grabar, reproducir y volver a grabar por unidad corta; [capturas desktop/móvil de devolución](https://speechling.com/help/checking-feedback?overwriteDefault=true) | **Satori Reader**, para grabación de voz solo como recurso ligado a escucha/lectura, no como evaluación; no hallé un segundo candidato que mejore claramente la pantalla de grabación independiente. | Speechling permite comparar grabación personal con audio de referencia y ofrece feedback humano en su flujo de coaching según su guía; [quickstart oficial](https://speechling.com/help/quickstart?overwriteDefault=true). Reseñas actuales de App Store mencionan feedback útil, pero una crítica reporta UI confusa y que en móvil la reproducción de la voz nativa no se dispara después de grabar; [ficha de reseñas](https://apps.apple.com/us/app/speechling-learn-any-language/id1239983313?platform=iphone&see-all=reviews). En testimonios de Reddit, el usuario aprecia el feedback asíncrono del tutor, mientras otro encuentra el modo abierto poco claro; [comentario sobre el servicio](https://www.reddit.com/r/languagelearning/comments/1fj8t8h/) y [duda de cómo estudiar](https://www.reddit.com/r/languagelearning/comments/o36z7f/). No extrapolar la calidad/tiempo de sus tutores a Shirube. | Permiso explícito al llegar a actividad hablada; estados «listo / grabando / guardado / error», reproducir propio, repetir y borrar. Guardar archivo/fecha/consentimiento como evento separado; transcripción automática, si se incorpora, es evidencia auxiliar y debe etiquetar incertidumbre. Sin tutor/evaluador adecuado, poner «práctica sin evaluación» y no inferir dominio de pronunciación. |
| **e. Kanji y trazo manual** | **Ringotan**, para lienzo de trazo y progresión paso a paso en teléfono/tableta. [captura Android de trazo](https://play-lh.googleusercontent.com/gp6ZtJVcsLp3qFpkEjIFjuDQ5Torl_vfcjMMNiJko2XyXOKJuzO-MYGjIg0xi5uqIlufvVhLEXx_xxS1QzbMRQ%3Dw526-h296) · [segunda captura](https://play-lh.googleusercontent.com/_bAy06OobtSJs-8KwwYncxECzge2qoS58nWHkD_omRefVUY9MGz11-WkbK-FModFgifIl1OzT3r2HfC029Ue2w%3Dw526-h296) | **Skritter**, por área de dibujo flexible y controles configurables; [captura canvas y botones](https://d33v4339jhl8k0.cloudfront.net/docs/assets/558b2b5be4b027e1978eab89/images/5e8cff0f2c7d3a7e9aea8e74/file-xH4IfmbN5n.png) | Un hilo de usuarios de oct 2025 recomienda Ringotan para escribir kanji pero dice que no le sirve tanto para significado; una persona que lo usa en academia lo aprecia para orden de trazos. [discusión](https://www.reddit.com/r/LearnJapanese/comments/1nv8e7x/which_app_to_practice_kanji/). Usuarios de agosto de 2025 reportan que el reconocimiento puede sentirse estricto, aunque existe ajuste de tolerancia; otros dicen que lo usan para forma/proporción y no caligrafía. [comparación con Skritter y límites del evaluador](https://www.reddit.com/r/LearnJapanese/comments/1moplbv/is_skritter_way_better_than_ringotan/). Tiendas muestran Ringotan en iPhone/iPad y Android/tableta; la ficha Android figura actualizada 24 ago 2026, pero sin experiencia oficial de PC ni comparativa de la misma actividad. [ficha Google Play](https://play.google.com/store/apps/details?hl=en_CA&id=com.Ringotan). | Ofrecer trazo como modalidad distinta y opcional de la lectura/reconocimiento. En PC soportar mouse, pero indicar que un puntero no reemplaza stylus/papel. El alumno puede pedir guía, limpiar y volver a escribir; separar reproducción guiada de intento en blanco. No convertir puntuación geométrica en «sabe kanji» sin validador revisado. |
| **f. Repaso e historial por modalidad** | **Bunpro Stats/Insights**, por exponer historia de intentos/fechas y gráficos configurables. [ejemplo de actividad/historial comunitario](https://community.bunpro.jp/t/dashboard-2-0-released/68890) | **Satori Reader** para historial de lectura, marcadores y series retomadas. [panel/historial y funciones](https://www.satorireader.com/features) | Bunpro documenta total de respuestas correctas/incorrectas, revisiones por día, añadidos, materias y series; advierte que su página de estadísticas sigue en desarrollo (última actualización 18 feb 2025). [documentación oficial de estadísticas](https://bunpro.jp/support/using-bunpro/Personalized-Stat-Page). Un usuario detectó discrepancia entre historial web y app móvil; [reporte](https://community.bunpro.jp/t/study-streak-keeps-resetting/58009). Un feedback reciente de 2026 critica el nuevo panel de Insights por usar periodos temporales acoplados y desplazamiento; [discusión](https://community.bunpro.jp/t/the-new-insights-section-on-the-dashboard/202782?page=2). Satori tiene un heatmap de actividad según su sitio; no proporciona la evidencia desglosada de Shirube. | Adoptar lectura visual de tendencias, no sus rachas/estreak ni porcentajes de acierto como dominio. Mostrar cada fila con modalidad/objetivo, tipo de prueba, resultado, ayudas reveladas y timestamp verdadero; filtros accesibles y resumen por habilidad, no clasificación. Distinguir lectura con furigana, lectura sin apoyo, comprensión auditiva, texto producido, voz y trazo. Mantener una exportación local estructurada/versionada. |
| **g. Ajustes, accesibilidad y datos** | **Readest**, por ajustes de fuente, tamaño, interlineado, ancho/tema y fuente CJK; [guía de personalización](https://www.readest.com/docs/customization) | **Bunpro**, por ajustes rápidos de estilo y opción de asistencia para daltonismo en el control de repaso; [documentación de controles](https://api.bunpro.jp/support/getting-started/review-ui-explained) | Readest documenta navegación por teclado y compatibilidad con lectores de pantalla, además de seis familias de sistema (web, Windows/macOS/Linux, Android/iOS). [README y licencia](https://github.com/readest/readest/blob/main/README.md); exporta anotaciones a Markdown/texto/JSON y puede importar ciertas copias, según [guía](https://www.readest.com/docs/reading). Es **AGPL-3.0-or-later**: no copiar ni integrar código en Shirube sin revisar obligaciones de distribución/servicio y dependencias; las ideas de layout no son código. No adoptar su sincronización en nube para el piloto. Para criterios mínimos comprobables: W3C [WCAG 2.2](https://www.w3.org/WAI/WCAG22/Understanding/), reflow, teclado, foco visible/no oculto, tamaño de objetivo y contraste. | Ajustes útiles: tamaño/familia CJK, interlineado/ancho, furigana (mostrar/ocultar/según conocimiento sin afectar evidencia), contraste/tema, controles de audio y exportar/restaurar datos. Persistencia local explícita; export JSON versionado, import con vista previa, copia local y advertencia de perfiles separados. Evitar pedir identificación o sincronizar antes de que sea requisito. Especificación WCAG informa implementación y pruebas; no acredita que Readest/Bunpro cumplan todo el estándar. |

## Compatibilidad que puede afirmarse

| Producto | PC/escritorio | Tableta | Móvil | Confianza de la comparación |
|---|---|---|---|---|
| Satori Reader | Web/escritorio, además de app | iPad apoyado por experiencia de usuario (agosto 2025); no hay captura actual equivalente a escritorio | App iOS/Android y web móvil | Alta para existencia de plataformas; baja para consistencia de layout. La web de Human Japanese se describe casi igual a su app en una experiencia, no prueba cada tamaño. |
| Readest | Windows/macOS/Linux + Web | iPad/iPadOS y tablet Android | iOS/Android | Alta según README actual. Es e-reader; funciones de lectura y reflujo no equivalen a viewport de ejercicio de idioma. No toda característica está igual en todas las builds. |
| Bunpro | Web de escritorio | Web y app móvil pueden usarse; crítica previa de teclado/espacio en iPad | iOS/Android | Alta para soporte declarado, media/baja para mismo ejercicio y comodidad IME. Su entrada no es un benchmark de IME nativo. |
| NativShark | Web desktop | Navegador; incidencia documentada con atajo de teclado conectado | Navegador móvil, no apps nativas según corte previo | Hay capturas de escritorio/móvil; sin comparación de misma tarea en tablet retrato/paisaje. |
| Speechling | Web de escritorio y ayuda con capturas específicas | No encontré garantía/captura de tableta | App iOS/Android | Alta en web/móvil, insuficiente para tablet y correspondencia idéntica. Los testimonios recientes reportan discrepancias de controles. |
| Ringotan | Sin evidencia oficial de PC | iPad/Android tablet según tiendas | iPhone/iPad y Android | Alta en plataformas de tienda; ninguna prueba del mismo ejercicio en PC. |

La palabra «responsive» en ficha de marketing no basta: el siguiente prototipo debe
probar **la misma actividad** en 1440, 1024, 768 y 390 CSS px, además de tableta
vertical/apaisada real, teclado IME y cambio de teclado en pantalla. Las capturas
recogidas arriba respaldan patrones parciales, no esa validación.

## Distribución sugerida por viewport

Estas medidas son reglas iniciales para el prototipo, no resultados de test ni
breakpoints de un producto analizado.

| Viewport | Distribución de una explicación + respuesta escrita | Control de contexto y uso de espacio |
|---|---|---|
| **1440 px** | Navegación lateral estrecha; cuerpo en dos columnas funcionales: explicación/ejemplo (~40%) y tarea/respuesta (~60%). Campo de respuesta ancho; zona común alineada verticalmente. | El panel contextual de vocabulario abre en una tercera columna overlay solo al consultar; no ensanchar párrafos japoneses de lectura a todo el monitor. Mostrar historial como superficie aparte de la tarea, no tablero permanente. |
| **1024 px** | Navegación compacta o rail; dos columnas cercanas a 50/50 si texto y actividad caben. Evitar tarjetas duplicadas con el mismo texto. | Panel de consulta superpuesto en lateral; conservar la pregunta/campo visible. Si el software keyboard aparece, permitir scroll hacia campo enfocado y no ocultarlo tras botones fijos. |
| **768 px** | En tablet vertical, apilar explicación/ejemplo y respuesta; en horizontal mantener columnas solo si el cuerpo de texto queda legible. | Controles de lectura debajo de oración; consulta como panel inferior con cierre accesible. Botones aptos para toque y teclado; no asumir hover. |
| **390 px** | Una columna; cabecera breve, consigna, ejemplo y textarea con altura utilizable. El teclado virtual debe desplazar el contenido y el botón de responder no tapar composición. | Furigana y controles no rompen palabras; consulta en hoja inferior no modal bloqueante si puede evitarse. Audio y micrófono en fila de acciones separadas; historial fuera del flujo de respuesta. |

No se recomienda un layout seleccionable por el alumno antes de empezar. El sistema
reordena la misma tarea; la persona conserva continuar/pausar y puede abrir apoyos
concretos. En la lectura, aprovechar ancho mostrando contexto cuando el panel sirva
de verdad; en el ejercicio escrito, explicar sin hacer estrecho el campo japonés.

## Licencia, reutilización y límites

- **Readest:** es AGPL-3.0-or-later según su [repositorio](https://github.com/readest/readest/blob/main/README.md). Observar una captura o reproducir una pauta general de reflow no requiere copiar su código. Integrar componentes/código, o modificar/servir una versión, exige revisar el alcance de AGPL, atribuciones y licencias de dependencias con asesoría adecuada antes de hacerlo. Para el prototipo Shirube, no hace falta usar su motor.
- **Satori Reader, Bunpro, NativShark, Speechling y Ringotan:** usar capturas y sitios como referencia de análisis interno; no copiar recursos, texto, audio, ilustraciones ni código. Cada audio, tipografía, corpus, diccionario, captura distribuida y contenido de curso necesita licencia/procedencia propia conforme a los invariantes de Shirube.
- Estas fuentes respaldan patrones de interfaz y opiniones concretas, no efectividad comparada ni «la mejor UI del mercado». Algunos testimonios son de 2025/2026, pero siguen siendo autoseleccionados; los reviews de tienda mezclan versiones, plataformas y países. Captura visual nunca demuestra rendimiento.
- El hallazgo de Reddit sobre Bunpro (ago 2026) es particularmente útil: el campo se parece a producción escrita pero su conversión interna evita IME nativo. Shirube debe probar composición real, incluyendo kanji, kana, conversión/cancelación y foco; un campo que solo simula romaji no satisface el requisito.
- Para voz y escritura manual, el teclado/mouse es el camino completo del producto, pero no una evidencia equivalente de habla o trazo. Permitir práctica de micrófono/táctil cuando el hardware está disponible; registrar ausencias como «no disponible», no error del alumno.

## Fuentes primarias de proyecto consultadas

- [AGENTS.md](../../AGENTS.md): prioridades de teclado/IME, modalidades separadas, recursos con licencia y evidencia real.
- [Continuidad y orden](../continuidad-y-orden.md): recomendación global documentada como dirección, no UI implementada; referencias de NativShark, Bunpro, Satori, Readest, Ringotan y criterios de espacio.
- [Construcción del curso completo](../construccion-del-curso-completo.md): la muestra debe validar explicación → práctica → comprobación → evidencia → repaso con familias distintas; reutilizar motor y mantener estados de contenido.
- [Método adaptativo, frecuencia, kanji y despliegue](../metodo-adaptativo-frecuencia-kanji-y-despliegue.md): selector automático por elegibilidad/modalidad, utilidad documentada, sin duración/velocidad, kanji por contexto y local-first exportable.

**Próximo paso concreto:** construir una única muestra HTML de explicación contextual
con texto japonés, entrada IME nativa y consulta emergente; capturarla a 1440/1024/
768/390 antes de agregar medios o dashboards. Esa muestra prueba directamente las
decisiones de espacio y entrada que todavía no cubren las referencias existentes.
