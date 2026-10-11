# Propuesta navegable y decisiones — E2

2026-10-11, America/Lima. **Propuesta sin aprobación visual**. Goal activa.
No se amplía el diseño de todas las pantallas hasta recibir valoración explícita.

## Resultado que se puede valorar

- A, **Cuaderno**: http://127.0.0.1:5173/?propuesta=cuaderno . Dos columnas: orientación
  breve a la izquierda y continuidad a la derecha; accesos separados a repaso,
  temario de referencia y muestras. En pantalla estrecha, una columna.
- B, **Enfoque**: http://127.0.0.1:5173/?propuesta=enfoque . Cabecera centrada y bloque
  actual horizontal; muestras en filas compactas. Conserva la misma navegación,
  datos y estudio. Es una alternativa de composición, no otro producto.
- Laboratorio anterior: http://127.0.0.1:5173/ . Se conserva para comparación funcional.

Inicio y estudio constituyen la propuesta representativa. Curso, muestras, repasos,
registro y datos siguen siendo superficies funcionales del piloto, con adaptación
mínima al contenedor. No se presentan como acabado aprobado. Ambas alternativas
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

El mapa `mapa-y-criterios.md` está listo para la auditoría de contratos de Luna.
El principal sigue siendo el único escritor de código. Se recibió y contrastó esa
segunda auditoría; su resolución está en `contratos-y-auditoria.md`.

Se corrigió el rechazo de intentos por reloj retrocedido: campo opcional aditivo
`clockDoubt: true`, fecha observada conservada, independencia falsa y exclusión de
memoria. Es compatible con snapshots v1 anteriores y con exportación/restauración.
No se introduce una migración general ni se renumeran IDs. Orden local y restauración de logs compatibles quedaron probados sin ordenar por
UUID; ramas divergentes se rechazan. Migraciones generales siguen pendientes.

Pendientes: valoración explícita A/B o cambios, prueba humana IME/lector de pantalla,
revisión lingüística/pronunciación, migraciones/ledger ampliado, detalle editorial de Curso y acabado del historial.
Auditoría de contratos recibida; fallos y restauración comprobados en navegador.
Resultados reproducibles se registran en `verificacion.md`; no aprobar puertas por
este documento. Siguiente: cerrar pruebas locales independientes de la elección visual.
