# DAT-01 — Perfiles y compatibilidad de guardados

**Estado vigente (R7, 2026-10-23):** paquete 2b y G1-B integrados por el
coordinador en main `de58c8545b9e6bf912a68e2f12bbb553fcdb2d8f`; este cierre no
modifica persistencia ni fuentes. R7 aprobó el alcance comprobado de Session v1/
legacy/snapshots/append/CAS con guardias integradas `check:activities`,
`check:review-session` y `check:profiles` en build único exit 0: 432 posiciones,
81 bancos, 20.922 tareas y cursores 288/1988, 20.000 intentos, prefijo inmutable,
fallback externo, CAS, backup/aislamiento. Navegación con perfil temporal,
legacy 288:1 安全, borrador/ayuda tras recarga y 0 intentos; sin perfiles reales.
No ratifica G1.1/G0–G3 completos, G4 ni producción; sin migración ni formato nuevo.
[Procedencia R6/R7, evidencia y límites](carga-del-curso.md#cierre-r7--g1-b-verificado-e-integrado-2026-10-23).

**Corte histórico G1-C (2026-10-20):** Session v1 conserva sus intentos sin truncado;
el contrato amplía el máximo a **32 MiB por sesión** y **64 MiB por backup**.
`check:profiles` guarda y vuelve a leer 20.000 intentos en IndexedDB y exporta/
restaura el backup con igualdad estructural. En el perfil persistente anterior a
G1, estado serializado de 376 B y cero intentos, la recarga tras G1 conserva el
SHA-256 `400da374e1b8abec359e3125b523f4b227e3083a79354395a933c81410282495`.
El resultado y los límites pendientes constan en
[`ejecucion-g1.md`](../plan-maestro/ejecucion-g1.md).

**Compatibilidad G1.2 (2026-10-20):** las tablas de texto añaden `textRef` y
metadatos de autoevaluación a `Task`; no se incrementan `Session.version`,
`ProfileState` ni se migra el guardado anterior. `acceptedAnswers` mantiene su
uso y sus valores en las tareas evaluables. Las tareas `open-response` nuevas lo
omiten y registran `submitted-for-review`, excluido de recuperación independiente.
La cola de repaso global puede resolver su ID sintético `review.all.*` contra la
tarea local del payload solo si coinciden ítem, objetivo, tipo y referencias;
el ID solicitado que se guarda en Session v1 permanece igual. La ruta por nivel
es presentación de catálogo y no añade preferencias al perfil. `check:reviews`,
`check:review-session` y `check:profiles` pasan sin reescribir sesiones previas.

**Corrección Argon aplicada antes de G2:** `attemptListExtends()` solo confirma
linaje cuando las dos listas comparten una raíz registrada; las listas externas
o ramas no descendientes devuelven `undefined` y `profile-store.ts` comprueba el
prefijo por contenido. Esto evita tratar ramas distintas como pérdida o extensión
válida. `npm run check:profiles` y `npm run check:review-session` pasan con 20.000
intentos y Session v1 intacta.

## Paquete 2a R2 — orden persistido Session v1 (L, 2026-10-22)

- **Finalidad y contrato:** implementación candidata para conservar posiciones
  históricas sin migrar `ProfileState`/`Session v1`, renombrar IDs ni alterar
  tareas, eventos o la ruta pedagógica. La fixture externa de
  `2e5d95b8a489c3aa0c1ed768cc8038d95fb11a90` fija 432 lecciones, 81 bancos y
  20.922 tareas históricas por ID/hash. `lessonIndex 288` sigue en N4 y el cursor
  global 1988 apunta a 安全. Los IDs nuevos se agregan al final del orden dueño.
- **Fuentes, consumidores y modificación:** `catalog-order.json` es dueño del
  orden serializado; `catalog-order.ts` valida prefijos append-only;
  `catalog.ts` y `review-catalog.ts` lo consumen. `build-content-batches.mjs`
  anexa IDs. La enseñanza se deriva por ID desde sus planes fuente mediante
  `generate-teaching-runtime.mjs`; `teaching-source-server.mjs` separa la
  generación offline de payloads/shards viejos. Orden: lotes → enseñanza →
  payloads → shards. Para un lote futuro, generar desde tablas, validar y correr
  `npm run check:catalog-order-bootstrap`; no editar derivados a mano.
- **Datos previos y evidencia:** no hay migración ni reescritura de sesiones.
  Fixture focal en copia aislada permuta dos IDs posteriores al baseline, invalida
  derivados y regenera desde fuentes: los 432 IDs permanecen, las tareas de todos
  los planes resuelven y payloads/shards/reanudación pasan. Pasan también
  `check:review-session`, `check:lesson-payloads`, `check:course-route`,
  `check:teaching-index`, `check:teaching`, `check:reviews`, `typecheck` y
  `typecheck:ui`. Chromium efímero reanudó la sesión legacy N4 con borrador/ayuda
  intactos y el cursor 1988 en 安全, no 親戚.
- **Límite:** `npm run build` se detuvo dos veces en `check:n5-nominal`: el guard
  espera `batch.n5.nominal.lexicon` y recibe `demo.vowels`, incluso después de
  separar el orden persistido de la ruta. Los 413 IDs de ruta y su hash coinciden
  con `41713aa`; la relación entre esa evidencia y la aserción del guard queda sin
  resolver. No se alteró el guard ni se relaja el fallo; se detiene aquí, sin un
  tercer intento ciego. Reauditoría independiente pendiente; esto no ratifica
  G0–G3 ni habilita producción.

- **Finalidad y estado:** Implementación local inicial. Perfiles aislados para la
  app del curso, con migración conservadora de la sesión de la UI. Sin autenticación
  remota ni sincronización.
- **Contrato:** bootstrap() crea el primer perfil una sola vez, devuelve perfiles,
  perfil activo, estado y avisos; createProfile(name) no cambia la selección;
  selectProfile(id) cambia la selección activa; readProfileState(id) solo lee;
  saveProfileState(next, expectedRevision) valida y confirma en una transacción
  con revisión compare-and-swap y solo permite añadir intentos después del prefijo
  ya confirmado. También conserva el prefijo de presentaciones didácticas ya
  confirmadas; `presentations` ausente en sesiones legacy se compara como lista
  vacía sin añadir el campo ni sintetizar fechas. renameProfile(id, name) conserva su ID/estado.
  Límite de cinco perfiles, nombres de 1–60 caracteres, sesión de hasta 32 MiB y
  backup de hasta 64 MiB, definidos en el contrato JSON. Antes de superar el
  límite de sesión con el curso completo, el historial debe pasar a eventos
  indexados.
- **Fuente responsable:** src/learning/profile-contract.json define base/store,
  formatos, límites, clave legacy y versión. src/learning/profile-store.ts
  posee perfil activo, revisión y captura de fuentes. IDs UUID y nunca nombres
  como claves de aislamiento. Cada perfil guarda un ProfileState v1 con
  catalogVersion y Session validada por src/course/session.ts.
- **Funciones y consumidores:** src/learning/profile-backup.ts codifica,
  exporta/restaura. encodeProfileBackup(profile, state, options) respalda un
  snapshot en memoria aun si el guardado falló; conserva su revisión real y marca
  si el contenido es borrador o commit confirmado, con la revisión persistida.
  El marcador de commit se contrasta con IndexedDB antes de exportar.
  exportProfileBackup(id) lee estado guardado. restoreProfileBackup(text) valida
  todo antes de escribir y restaura como perfil nuevo; nunca reemplaza en silencio
  un perfil existente. El checksum SHA-256 hace idempotente volver a importar el
  mismo archivo. La UI decide cuándo vaciar su cola antes de cambiar de perfil.
- **Rescate bruto:** exportRawRecovery() crea un archivo separado, marcado como
  no validado y no importable. Captura la clave legacy y los stores/pares
  clave-valor de la base nueva y del piloto, con una transacción readonly coherente
  por base y estado/errores por fuente. No modifica ni borra datos. En la pantalla
  de fallo, descargar el paquete y conservarlo aparte; no restaurarlo como si
  fuera un backup normal. Si un origen falla, el reporte indica cuál y por qué;
  la recuperación futura requiere inspección y migración supervisada.
- **Migración y persistencia:** Primera inicialización captura el texto exacto de
  localStorage[shirube.ui.beginner.v1], lo valida con decodeSession() y
  conserva la clave original. Intentos, IDs, respuestas y fechas se copian sin
  reescritura. Si falla la validación, inicia una sesión vacía, guarda el texto
  intacto como fuente pendiente y nunca sobrescribe el valor legacy. Cada fuente
  archivada deja estado explícito: importada, inválida pendiente, pendiente de
  correspondencia, ausente o no disponible con causa. La lectura ocurre solo al
  crear el perfil inicial; recargas con perfiles existentes no vuelven a leer ni
  anuncian una captura que no hicieron. El registro
  IndexedDB shirube-local-p1/state/pilot se detecta y se anexa como fuente
  pendiente de correspondencia; no se mezcla con la sesión ni sus intentos.
  Ambas fuentes se incluyen en el backup cuando la base nueva está disponible.
- **Sondeo no destructivo de IndexedDB:** el lector abre sin especificar versión y
  cancela `onupgradeneeded`; registra `oldVersion === 0` como ausencia observada
  al inicio de ese sondeo. El producto no llama `deleteDatabase` en ningún flujo.
  Si otra pestaña crea la base después de la observación, el archivo no declara
  ausencia global: la fuente queda descrita como ausente en ese instante y el
  siguiente rescate puede capturarla. Si el sondeo de una base existente se
  bloquea o falla, se informa error y no se intenta limpiarla. IndexedDB define
  `oldVersion` como la versión previa y revertir una transacción de upgrade
  abortada; eso protege el intento inicial del lector, pero no es una garantía
  de secuenciación entre observaciones independientes ni justifica borrar una
  base que aparezca luego ([especificación IndexedDB 3.0, eventos y upgrade](https://www.w3.org/TR/IndexedDB/)). Un motor que conserve un placeholder de
  versión 0 tras el sondeo se trata como fuente conservada, no como permiso para
  eliminarla.
- **Cómo modificar:** Cambiar formatos/límites en profile-contract.json, luego
  sus validadores y el esquema IndexedDB en profile-store.ts; cambiar envelope,
  checksum o restauración en profile-backup.ts. Cualquier versión incompatible
  requiere una migración explícita que conserve los datos de origen. No alterar la
  clave ni borrar los stores legacy durante esa migración.
- **Comprobaciones:** `npm run check:profiles` usa Vite SSR + fake-indexeddb
  aislado; prueba guardar/leer 20.000 intentos, exportar/restaurar con igualdad
  estructural, tamaño bajo ambos límites y no reescritura del prefijo confirmado.
  npm run typecheck y npm run typecheck:ui — correctos.
  scripts/check-profile-storage.mjs:
  node scripts/check-profile-storage.mjs. El resultado cubre migración válida
  exacta, clave legacy intacta, piloto archivado separado, perfiles aislados,
  conflicto compare-and-swap, backup/restore idempotente, checksum alterado sin
  escrituras, etiqueta de borrador corroborada frente al commit en IndexedDB,
  límite de cinco y legacy inválido intacto; la segunda escritura que
  amplía intentos pasa, mientras truncar/modificar eventos confirmados se rechaza
  y deja el estado guardado igual. También se quitó
  indexedDB.databases y se comprobó que investigar no deja una base piloto vacía.
  Un fixture intercepta la creación del piloto desde otra conexión tras el abort
  del sondeo: el archivo registra únicamente la observación puntual, el piloto
  recién creado mantiene sus datos y el contador confirma cero llamadas
  productivas a `deleteDatabase` (las limpiezas del smoke afectan solo sus bases
  fake-indexeddb en Node). El smoke usa `beginLessonPractice()` para crear dos
  presentaciones válidas, confirma que se pueden anexar y preservar, y rechaza
  truncado o reescritura. Los backups mantienen presentaciones y también
  conservan la ausencia del campo al importar/guardar una sesión legacy.
  El rescate raw incluye literalmente un estado corrupto, lo marca no-importable
  y no deja una base ausente. La integración posterior comprobó un conflicto entre dos pestañas en Chromium,
  migración válida/inválida, cinco perfiles, copias y rescate bruto: véase
  [evidencia integrada](integracion-app-real.md). Bloqueo físico de IndexedDB,
  otros motores y cuotas/evicción siguen pendientes.
- **Límites y siguiente acción:** Almacenamiento limitado al navegador/dispositivo;
  no proporciona identidad, recuperación remota ni sincronización. El piloto se
  respalda como JSON serializado si existe, sin importar su esquema ni probar su
  correspondencia con la app nueva. UI integrada y recorridos citados comprobados. Próximo: historial indexado
  para crecimiento, gestión explícita de reemplazo al límite de cinco y
  correspondencia semántica del piloto; mantener copias antes de migrar.


## Consumidor Mi aprendizaje y apariencia (2026-10-15)

El informe unificado se comprobó con dos perfiles aislados, cambio de persona,
recarga e historial paginado; los filtros no cambian la sesión ni el guardado.
La apariencia (tema/tamaño) es del dispositivo y se conserva entre perfiles; no
es evidencia ni parte del backup de aprendizaje. [Resultado del informe](mi-aprendizaje.md)
y [preferencias](temas-y-presentacion.md). La gestión de restauración al alcanzar
cinco perfiles y el paso a eventos indexados antes de superar 32 MiB de sesión
siguen pendientes; este cambio no los da por resueltos ni modifica el esquema de
perfiles.


## C06 — cierre local de UI y entrada (2026-10-24)

C06 cierra A11/A12 en los motores de escritorio disponibles; C14 conserva la
aceptación del artefacto final y C15 la operación remota. No cambia código ni datos.
La matriz de seis vistas × cinco tamaños × tres motores pasó90 casos y15 casos
adicionales de Estudio hidratado. La QA focal pasó103 checks de teclado, mouse,
tacto emulado, IME sintético, foco, edición y perfiles, sin errores runtime.
El informe original mantiene sus cinco NA; los seguimientos siguientes aportan
la evidencia faltante sin reescribir ese corte.

- Chromium: zoom nativo200% en seis vistas, sobre perfil aislado; reflow320CSSpx
  comprobado en los tres motores. Evidencia de Luna en
  `/home/chris/.t3/worktrees/shirube/t3-be7e06b2/output/verification/c06-zoom-acceptance-20261024/`.
- Firefox156: preferencia nativa `browser.content.full-zoom=2` en la base SQLite
  de un perfil QA propio; seis vistas sin desbordes ni controles fuera del ancho.
  Viewport683CSSpx, DPR2, escala visual1 y sin CSS zoom. El nombre de preferencia
  se cotejó con `browser-fullZoom.js` del `omni.ja` instalado y el esquema con
  [ContentPrefService2 de Mozilla](https://github.com/mozilla-firefox/firefox/blob/main/toolkit/components/contentprefs/ContentPrefService2.sys.mjs).
- WebKit26.6/WPE: API pública `webkit_web_view_set_zoom_level(view,2)` aplicada
  por una biblioteca temporal al cargar la vista del navegador de pruebas.
  Seis vistas pasan, viewport512CSSpx sobre ventana1024, DPR2 y escala visual1;
  no se usa CSS zoom ni pinch. [Implementación pública de WebKit](https://github.com/WebKit/WebKit/blob/main/Source/WebKit/UIProcess/API/glib/WebKitWebView.cpp).
- Firefox y WebKit: copia de texto QA y pegado por teclado en el campo real,
  con `paste.isTrusted=true` e `inputType=insertFromPaste` confiable, valor `a`.
  No se concedieron permisos de lectura del portapapeles ni se leyeron contenidos
  previos del usuario. Firefox usa su
  [portapapeles headless en memoria](https://github.com/mozilla-firefox/firefox/blob/main/widget/headless/HeadlessClipboard.cpp).

Las pruebas finales están en `output/verification/c06-native-probe-20261024/`:
`firefox-six-r2.json`, `webkit-six.json`, `firefox-paste-keyboard.json`,
`webkit-paste-keyboard.json` y `artifact.json`. Se usó la copia congelada del build
`1656d17`; los scripts, perfiles y capturas quedan en esa misma carpeta. La matriz
anterior usa el artefacto e7c200d; entre ambos, los estilos y las seis vistas no
cambiaron de estructura, y las nuevas respuestas auditivas tienen QA focal C07.

El primer arnés de Firefox esperó un título equivocado. También se diagnosticó
que su protocolo entrega coordenadas a mitad de las pedidas con el zoom nativo:
el hit-test DOM encuentra el botón, pero el evento crudo alcanza otro elemento.
`firefox-coordinate-check.json` mide la relación2 y confirma el clic confiable
sobre el botón al usar la escala medida. El teclado y el pegado funcionan con
sus coordenadas normales; no se cambió producto para corregir el arnés.

No se certifican IME físico, teclado virtual ni dispositivos iOS/Android reales;
el tacto es emulado. Estos límites se permiten expresamente en A12 y no se
promueven a pruebas físicas. Tampoco se atribuye WebKit/WPE a un Safari instalado.
No hay P0/P1/P2 de producto reproducible en este alcance. Cambios posteriores de
layout, entrada o perfiles invalidarán la evidencia afectada, sin repetir por
sistema toda la matriz. La disponibilidad multimedia pertenece a C07–C13.
