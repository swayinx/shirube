# Propuesta navegable y decisiones — E2

2026-10-11, America/Lima. **Dirección Cuaderno elegida expresamente por el usuario.**
Pidió mejorar opciones y separar Curso por niveles y unidades. La elección no
aprueba automáticamente los refinamientos nuevos ni la revisión del contenido.

## Repasos y Mi aprendizaje integrados

Se conserva Cuaderno. Repasos usa filas de objetivos con modalidad y fecha,
separando pendientes/próximos y un recuadro de repaso activo. La acción principal
inicia o continúa un solo repaso. El retorno al bloque se ofrece también antes de
enviar, explicando el descarte del texto del repaso y conservando el bloque previo.
Inicio distingue «Tu repaso en curso» de «Tu bloque actual».

Mi aprendizaje presenta una tarjeta por objetivo con la última respuesta, fecha,
resultado y condiciones. Dos selectores nativos permiten ver pendientes/apoyos y
modalidades. El historial por objetivo y los IDs/versiones quedan desplegables;
el estado vacío no inventa progreso. La advertencia de respuestas sin dictamen
es visible, sin ofrecer un botón de revisión humana inexistente. No se infieren
fechas de ayuda individuales a partir del booleano del evento.

Tipografía, roles semánticos y espaciado siguen Cuaderno. Encabezados serif,
contenido japonés con la fuente existente, ancho 900 px; filas apiladas a pantalla
estrecha, tarjetas con texto ajustable y foco visible. Los detalles técnicos no
son necesarios para decidir qué repasar o leer una respuesta. Capturas y pruebas
actuales: `verificacion-repasos-aprendizaje.md`; etiqueta estable
`ux-cuaderno-repasos-2026-10-11`. La revisión auxiliar 0556063 encontró un P2
responsive a 320 px; se corrigió y comprobó en dev y build. Falta revisión acotada
independiente de esa corrección y auditoría final de alcance; no es aprobación por
silencio.

## Revisión tras la elección de Cuaderno

- Entrada principal: `http://127.0.0.1:5173/`. Se conserva el enlace A por compatibilidad.
  B queda como comparación por URL; laboratorio anterior: `/?laboratorio=1`.
- Opciones: panel lateral modal nativo sobre la pantalla actual, sin navegación
  ni pestaña nueva. Cerrar/Escape devuelve el foco al botón; el fondo queda inerte.
  Apariencia directa; respaldo/recuperación en desplegable secundario. Confirmación
  de importación en otro dialog, retorno al selector y copia previa conservados.
  El aviso y texto recuperable aparecen dentro del panel si falla el guardado.
- Curso: seis niveles F–N1 y T separado. Al elegir un nivel se muestran solo sus
  unidades editoriales; al elegir una, solo sus apartados. No se crea otro esquema
  curricular ni se convierte el capítulo en una lección lista. IDs/orden/cantidades
  provienen del índice existente; búsqueda por ID/título dentro del nivel y retorno
  con búsqueda/foco conservados. Una consulta no registra intentos.
- Detalle: Markdown y tablas mediante las dependencias ya instaladas, en carga
  secundaria. Se conserva el contenido original, incluidos japonés e IDs. Las referencias internas
  están en un desplegable secundario con rutas legibles, sin fingir URLs web del curso. Una unidad
  que falla permite elegir otra o recargar tras el guardado; la recarga entra en Inicio
  y se indica volver a Curso. No se promete una nueva descarga del mismo import fallido
  sin recarga: Chromium conserva ese fallo de módulo durante la página.
- Tipografía/espaciado/componentes/colores siguen la composición Cuaderno. Tarjetas
  de niveles en tres columnas; dos en 390 px y una en 320 px; panel con margen visible
  en pantalla estrecha y desplazamiento propio. No se produjeron imágenes ni audios.

Evidencia nueva: `verificacion-cuaderno.md` y capturas `cuaderno-*` bajo
`output/playwright/`. Las secciones A/B siguientes conservan el contraste inicial;
su condición antigua de «pendiente de elegir» queda sustituida por esta decisión.

## Resultado que se puede valorar

- A, **Cuaderno**: http://127.0.0.1:5173/?propuesta=cuaderno . Dos columnas: orientación
  breve a la izquierda y continuidad a la derecha; accesos separados a repaso,
  temario de referencia y muestras. En pantalla estrecha, una columna.
- B, **Enfoque**: http://127.0.0.1:5173/?propuesta=enfoque . Cabecera centrada y bloque
  actual horizontal; muestras en filas compactas. Conserva la misma navegación,
  datos y estudio. Es una alternativa de composición, no otro producto.
- Laboratorio anterior: http://127.0.0.1:5173/?laboratorio=1 . Se conserva para comparación funcional.

En la primera propuesta, Inicio/estudio eran las superficies visuales representativas
y las restantes conservaban adaptación mínima. Las entregas posteriores descritas
arriba refinan Curso, opciones, Repasos y Mi aprendizaje. No se presentan como
acabado aprobado por silencio. Ambas alternativas
comparten motor y origen de IndexedDB: cambiar de propuesta no crea otra persona.

Capturas en `output/playwright/ux-cuaderno-desktop.png`, `ux-enfoque-desktop.png`,
`ux-cuaderno-mobile.png` y `ux-estudio-feedback.png`. Las capturas de estudio
contienen **intentos de prueba del navegador aislado**, no aprendizaje del usuario.
La app permite abrir las cinco familias, escribir japonés, escuchar los dos WAV,
consultar apoyo y recibir feedback. Nada de ello aprueba lingüísticamente las muestras.

## Calidad y uso del informe de Luna

Se leyó `informe-luna.md`. Aporta cuatro referencias con URL, pantalla, fecha,
observación, interpretación y límites separados. Es suficiente para una primera
comparación acotada; no demuestra eficacia ni que un diseño sea «el mejor».
Renshuu es principalmente marketing público; WaniKani es una guía con capturas;
las sesiones privadas, la evaluación abierta, errores y accesibilidad no se
verificaron. Las capturas de Luna están en su chat, no en este repositorio: ese
límite reduce su reproducibilidad, pero no justifica repetir toda la búsqueda.

Contraste directo del principal, 2026-10-11:

| Referencia decisiva | Qué se comprobó | Qué trasladamos / límite |
|---|---|---|
| [Bunpro: と, quotation](https://bunpro.jp/grammar_points/%E3%81%A8?deck_id=1) | Página y navegador real: estructura, detalle, ejemplos y recursos separados; japonés con lectura de apoyo. Captura `ux-referencia-bunpro.png`. | Separar referencia y tarea; colocar contexto antes de practicar. No se copian su estética, densidad, marketing ni suscripción. Repaso privado no probado. |
| [WaniKani: first reviews](https://knowledge.wanikani.com/getting-started/first-reviews/) | Guía oficial abierta en web y navegador: respuesta escrita, Enter/Submit, feedback; Extra Study separado del progreso. Captura `ux-referencia-wanikani.png`. | Tarea con respuesta explícita; condición de práctica visible y separada de evidencia. No valida nuestro algoritmo ni evalúa japonés abierto. |

Anki y Renshuu se utilizan como hallazgos secundarios del informe, sin simular
comprobación independiente. No se volvió a investigar el curso ni extraer catálogos.

## Decisiones de presentación e interacción

1. **Jerarquía y composición:** cuatro destinos principales, estudio contextual,
   datos en acceso secundario. Inicio prioriza continuar; Curso consulta referencias.
   El bloque muestra fase real, familia/modalidad y título. Las cantidades de repaso
   provienen de eventos; bandas editoriales no son barras de progreso.
2. **Tipografía:** interfaz latina con fuentes de sistema; títulos de orientación
   serif y texto japonés con Noto Sans CJK JP/Yu Gothic/Hiragino como fallback.
   Sin descargar fuentes ni añadir licencias pendientes al producto. En este equipo `fc-match` resolvió Noto Sans CJK JP, Liberation Serif para Georgia
   y Liberation Sans para Inter. El navegador
   decide la fuente instalada; no se promete idéntico render en otro equipo.
   Japonés de estímulos con `lang=ja`; arte de portada decorativo sin valor probatorio.
3. **Densidad y espacio:** ancho general 1160 px, estudio 800 px; consigna, estímulo,
   apoyo y respuesta separados. En 390 px se apilan regiones y acciones; sin scroll
   horizontal observado en Inicio. Estudio largo conserva desplazamiento vertical.
4. **Componentes y temas:** marca, navegación, continuidad, acceso a repaso, muestras,
   estímulo, entrada, ayuda, feedback y avisos reutilizan roles de `src/themes/*.json`.
   Correcto, incorrecto, pendiente y desconocimiento tienen texto explícito; color
   acompaña. Los temas siguen centralizados y descubiertos por archivos.
5. **Entrada y foco:** botón explícito para comprobar; Enter con guardas de composición,
   Mayús+Enter para nueva línea. Foco a respuesta al avanzar y a Continuar tras feedback.
   Navegación principal por botones nativos; enlace de salto al contenido. La prueba
   sintética de composición no sustituye una prueba humana con IME real.
6. **Contenido y honestidad:** muestras siempre borrador, audio sintético sin revisión;
   referencias F–N1 consultables. No se añade dominio, ritmo, frecuencia medida,
   rachas ni minutos. Pedir y comprender un pedido son tareas distintas por modalidad.
7. **Persistencia:** mismo motor/store/backup; la propuesta no reconstruye motores por
   bloque. La fase, respuesta, ayudas y feedback se guardan de verdad. El retorno desde
   un repaso conserva el bloque anterior. Cambiar de muestra sí reinicia su cursor,
   advertido previamente, conservando intentos.

## Contratos y siguientes comprobaciones

El mapa `mapa-y-criterios.md` sirvió para la auditoría de contratos de Luna. La
revisión 0556063 está recibida; su P2 responsive se corrigió y verificó en dev y
build. Falta revisión independiente acotada de la corrección. Sol conserva las
decisiones e integración, con ejecutora y revisor auxiliar separados.
La segunda auditoría de contratos está resuelta en `contratos-y-auditoria.md`.

Se corrigió el rechazo de intentos por reloj retrocedido: campo opcional aditivo
`clockDoubt: true`, fecha observada conservada, independencia falsa y exclusión de
memoria. Es compatible con snapshots v1 anteriores y con exportación/restauración.
No se introduce una migración general ni se renumeran IDs. Orden local y restauración de logs compatibles quedaron probados sin ordenar por
UUID; ramas divergentes se rechazan. Migraciones generales siguen pendientes.

El P2 responsive encontrado por Luna en la revisión 0556063 está corregido y
verificado en dev/build; resultados en `verificacion-repasos-aprendizaje.md`.
La dirección Cuaderno fue elegida expresamente; los refinamientos no tienen aún
aprobación final. Pendientes: revisión independiente acotada del cierre, auditoría
final de alcance y valoración en uso. IME real, lector/zoom nativos, revisión
lingüística/audio y migraciones/ledger ampliado siguen fuera de esta comprobación.
No aprobar puertas por este documento ni repetir la comparación general.
