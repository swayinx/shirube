# UI-02 / SESION-01 — Entrada real y sesión compartida

Fecha: 2026-10-15. Implementación del primer hito de la goal global. La dirección
visual permanece aprobada; contenido y medios conservan su revisión pendiente.

## Contrato y recorrido

- `src/main.tsx` monta la UI elegida. `prototipo-ui/start.tsx` monta el mismo
  componente para compatibilidad con la entrada anterior. No hay dos copias del
  curso ni evaluadores distintos para esas entradas.
- La entrada de la app no incluye una franja promocional/de estado encima del
  encabezado. El margen superior de la barra lateral y la altura mínima del
  contenido consumen `--demo-height`, a cero en `.beginner-demo`; al quitar la
  franja se elimina el nodo y sus estilos, no se oculta con una regla visual.
- `src/course/catalog.ts` posee ítems, lecciones, objetivos, requisitos y respuestas.
  `src/course/session.ts` posee evaluación y transiciones. La fachada
  `prototipo-ui/beginner-course.ts` conserva imports anteriores. Véase
  [contratos del curso](contratos-curso.md).
- `useProfileSession()` abre el perfil, presenta su sesión y serializa el guardado
  mediante `saveProfileState()`. Cada escritura conserva la revisión confirmada;
  las ediciones que llegan durante una escritura se agrupan en el último snapshot.
  Los nuevos snapshots conservan todos los intentos del anterior.
- `setSession()` aplica un cambio al estado vigente, conserva el borrador y solicita
  guardado. Al fallar bloquea cambios adicionales, conserva el borrador en memoria
  y ofrece descargarlo. No lo reemplaza con el último estado persistido.
- `flush()` espera la cola antes de cambiar/restaurar/crear un perfil. Durante la
  transición los controles de sesión se deshabilitan. `bootSequence` impide que
  una apertura antigua adopte estado tras iniciar otra o desmontar el componente.
- `rescueOriginals()` descarga `exportRawRecovery()` cuando la apertura falla:
  incluye stores nuevos y fuentes legacy sin validarlos, migrarlos ni borrarlos.
  No es un respaldo de restauración automática.
- `exportBackup()` espera escrituras y exporta el snapshot vigente. Un estado
  confirmado se corrobora contra IndexedDB; si no puede corroborarse, se exporta
  como borrador explícito. `beforeunload` pide al navegador protección cuando hay
  escritura/borrador pendiente. No garantiza cerrar una pestaña sin pérdida.
- `ProfileSettings` permite crear/seleccionar/renombrar perfiles y descargar o
  restaurar copias. Usa el límite de `profile-contract.json` y controles nativos.
  [Formato y migración](perfiles-y-compatibilidad.md).
- Volver al primer tramo conserva historial y fechas y comienza otra ronda. Otra
  persona empieza desde cero mediante su propio perfil; no se borran intentos.

## Entrada y recursos

`inputModeForResponse()` traduce el contrato de respuesta a modo latino/hiragana/
katakana; entrada y validación de buffers consumen la misma función. El sistema
ya no se deduce de encontrar katakana en el estímulo. Otros medios/sistemas
necesitan una familia y contrato compatibles, no un fallback silencioso.

La composición IME no envía una respuesta. Tras `compositionend` se protege el
ciclo de confirmación y se libera el guard en el siguiente frame/keyup. Una
activación explícita de botón funciona después de terminar la composición.
Ningún botón envía mientras `composing` sigue activo. Mantener comprobación con
IME físico: eventos sintéticos no prueban todas las plataformas.

`courseArt()` descubre los SVG originales con `import.meta.glob` y permite a Vite
empaquetarlos con URL/hash. No duplica archivos públicos ni cambia su licencia.
Las seis imágenes actuales siguen siendo arte de referencia; no se declara
resuelta por ello la selección final de portadas por unidad real.

## Cómo modificar

1. Curso/objetivos/respuestas: catálogo compartido, conservando IDs y versión;
   ejecutar `npm run check:course`. El chequeo de referencias/ciclos no revisa
   japonés ni prueba elegibilidad adaptativa.
2. Evaluación/transición: `src/course/session.ts`; no cambiar eventos previos para
   corregir su interpretación. Mantener casos de redirección, ayudas y reintentos.
3. Guardado/compatibilidad: archivos `src/learning/profile-*`; cambiar el esquema
   con migración explícita. El hook no es dueño del formato de respaldo.
4. Coordinación de UI: `use-profile-session.ts`; operaciones CRUD y mensajes de
   formulario en `profile-settings.tsx`; montaje/navegación en `inicio-cero.tsx`.
   La estructura del encabezado y el alto base se ajustan en `style.css` y
   `inicio-cero.css`; no añadir una franja superior a la app.
5. Apariencia: temas centrales y CSS existente. Recursos: procedencia y catálogo,
   no literal de una URL en el controlador. No usar skills de UI.

## Compatibilidad y límites

- IndexedDB/localStorage pertenecen al **origen**. `127.0.0.1:5173`,
  `127.0.0.1:5174` y `localhost` tienen datos separados. Abrir la entrada anterior
  en su origen permite migrar allí el guardado UI y descargar una copia para
  restaurarla en el origen elegido. No se anuncian datos transferidos entre puertos.
- El piloto anterior se conserva como fuente pendiente, sin mezclar evaluadores
  ni acreditar sus eventos al currículo nuevo. Su correspondencia sigue pendiente.
- El curso integrado sigue siendo el primer lote, con 41 tareas. La UI todavía
  muestra seis tramos; el cierre de Tu recorrido debe consumir las tres unidades
  didácticas y rutas de repaso diferenciadas. No es el catálogo completo publicado.
- La selección curricular, calendario de memoria, contenido/audio revisados,
  sincronización y producción del resto del curso siguen pendientes.
- Guardado por snapshot limitado a 2 MiB por sesión: antes de superarlo, migrar
  intentos a registros indexados preservando versiones y copias. No aumentar el
  límite para ocultar este requisito del curso completo.

## Comprobaciones

Evidencia: `output/playwright/integracion-real/`, 2026-10-15, Chromium del equipo
en perfiles aislados de comprobación. Resumen con hashes en `resumen.json`.

- `npm run build` / `npm run build:ui`: compilación, tipos, grafo y control de
  perfiles; guardia de temas. CSS/JS iniciales de la entrada principal bajo 200 KiB
  gzip; el presupuesto excluye ilustraciones/medios.
- `npm run check:course`: 16 ítems/41 tareas/28 objetivos/6 tramos/3 unidades draft,
  referencias sin huérfanos ni ciclos. El ID histórico de tarea repetido entre
  dos repasos se conserva dentro de su identidad compuesta lección/tarea.
- Auditoría de sondeo: se retiró una limpieza automática tras cancelar un upgrade.
  El código productivo no llama `deleteDatabase`; se comprobó una creación desde
  otra conexión tras abortar y sus datos permanecen. La ausencia es observación
  puntual; [IndexedDB 3.0](https://www.w3.org/TR/IndexedDB/) distingue snapshots y
  cambios concurrentes. Un posible placeholder vacío se conserva.
- `npm run check:profiles`: proceso Node con fake-indexeddb en memoria, sin acceder
  al navegador del usuario. Migración, inmutabilidad, conflicto, límites,
  checksum, idempotencia y rescate de corrupción; script reproducible.
- Navegación real: Enter, pausa/recarga con estado idéntico, romaji→hiragana,
  ayuda registrada, error/reintento tras corrección, cinco perfiles separados,
  descarga/restauración de copia y segunda importación sin duplicados.
- Dos pestañas reales: una escritura concurrente impide sobrescribir el perfil;
  el commit permanece idéntico y el borrador pendiente se descarga con marcador
  `draft` y revisión confirmada separada.
- Guardado legacy válido e inválido: original y archivo preservados exactamente;
  datos inválidos no se adoptan. Guardado nuevo corrupto: apertura falla visible,
  botón de rescate conserva el valor corrupto original sin validarlo.
- Resultado con apoyo: sin scroll horizontal/vertical a 1366×900, 1024×768,
  390×844 y 320×740; no cubre ayuda extensa, zoom ni teclado virtual real.
- Build servido en 5175: inicio/enseñanza/respuesta/recarga, siete instancias de
  imagen cargadas desde originales empaquetados y cero errores de página.
- Composición sintética: Enter de confirmación no envía; clic después de
  `compositionend` sin keyup sí comprueba. Antes del arreglo el mismo clic no
  mostraba resultado. Esto no acredita IME físico, Safari ni Firefox.

Se observaron errores de HMR durante ediciones simultáneas (módulo servido antiguo
y cambio de firma de hook); se contrastó disco/respuesta y se recargó sobre fuentes
estables. No se usó esa sesión intermedia como prueba de producción. Revisar
recarga completa al cambiar contratos o estructura de hooks.

Compilación, comprobación estructural, navegación, revisión lingüística y
aprobación visual son afirmaciones diferentes.

## C06 — matriz inicial de motores y formatos (2026-10-24)

Comprobación M sobre el artefacto compilado de `94ea5e4`, con Worker/D1 locales
y verificador de cuenta sintético. Las seis vistas (Inicio, Recorrido, Estudio,
Repasos, Mi aprendizaje y Ajustes) se navegaron con controles reales a
320×800, 390×844, 768×1024, 1024×768 y 1440×900 en Chromium 156, Firefox 156
y WebKit 26.6 de Playwright: 90 casos, cero errores de carga y cero desborde
horizontal del documento. Estudio se repitió hidratado en los quince tamaños
por motor/viewport para no medir un placeholder. Son motores de escritorio y
emulación, no iOS/Android físicos ni un dictamen completo de accesibilidad.

Evidencia: `output/playwright/c06-matrix-20261024/{chromium,firefox,webkit}.json`,
`{chromium,firefox,webkit}-study.json`; scripts reproducibles `matrix.js` y
`study-layout.js` en esa carpeta. Preview T3 agotó dos snapshots (15 s), por lo
que se usó Playwright CLI. WebKit usa un wrapper y bibliotecas Ubuntu extraídas
solo en la carpeta de evidencia, con URLs/hashes en `webkit-deps.json`, sin
instalación del sistema ni sudo. El UA de WebKit se presenta como Safari/Mac;
el ejecutable real es WebKit Linux de Playwright.

C06 sigue en curso: entrada/IME sintético, tacto, zoom/reflow, foco y gestión de
perfiles/archivos. Reutilizar las guardas de identidad/red C05 cuyas entradas no
cambiaron; esta matriz no equivale a su aceptación remota C15. No cambió producto
ni se repitió un build para este registro documental.
