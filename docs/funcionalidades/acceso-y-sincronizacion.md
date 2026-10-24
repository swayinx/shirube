# ACCESO-01 / SYNC-01 / OFFLINE-01 — acceso privado y datos remotos

Estado 2026-10-23: **C04 de implementación cerrada localmente: AUTH/API/D1 y activos autenticados preparados y comprobados; infraestructura Free protegida; C15 de despliegue de producto pendiente**. R2 sigue excluido por gasto cero. C05 posee sincronización del cliente/offline;
C04 no acredita por sí solo convergencia ni uso desde dos dispositivos.

## Finalidad y fuentes

Hasta cinco identidades autorizadas, inicialmente capazape@unsa.edu.pe y
krisrk10@gmail.com. Worker con Static Assets, D1 para eventos inmutables y medios
estáticos autenticados. Zero Trust Free activado, equipo `wispy-disk-3d8d`.
La sesión Wrangler puede consultar Access pero crear OTP devolvió
`auth.forbidden` (1010). D1 tiene un recurso propio vacío; Access y OTP se
verificaron desde el panel tras login del usuario con GitHub. La referencia
anterior a «ningún plan de pago contratado» era imprecisa: R2 se activó con
facturación por uso, aunque la cuota base fuese US$0. Se retiró su bucket vacío,
se eliminó su binding y se canceló la renovación; véase la restricción de gasto.

- [Validar JWT Access](https://developers.cloudflare.com/cloudflare-one/access-controls/applications/http-apps/authorization-cookie/validating-json/): firma/JWKS, emisor y audiencia de la aplicación. Usar `jose` con versión fijada, no un decodificador de JWT propio.
- [Workers con activos](https://developers.cloudflare.com/workers/static-assets/routing/worker-script/): el router de activos no propaga `ctx.access`. Todas las rutas ejecutan el Worker antes de servir activos.
- [D1 batch](https://developers.cloudflare.com/d1/worker-api/d1-database/#batch): operaciones por lote transaccionales; un conflicto revierte el lote.
- [Static Assets](https://developers.cloudflare.com/workers/static-assets/billing-and-limitations/): almacenamiento sin coste adicional; las peticiones autenticadas con `run_worker_first` consumen cuota Workers Free y se rechazan al agotarla.

## Responsabilidades exactas

| Fuente | Responsabilidad / consumidores |
|---|---|
| `worker/auth.ts` | JWT verificado, lista permitida y propietario estable; lo consume cada operación del Worker. |
| `worker/access-policy.json` | Máximo de identidades y configuración de autorización, sin tokens ni claves. |
| `worker/preparation.ts` | Entrada temporal de infraestructura: toda petición devuelve 503 vacío y `no-store`. conservada como entrada de reversión; Wrangler local apunta a index.ts, mientras el remoto mantiene el 503. |
| `worker/protocol.ts`, `worker/protocol.json` | Versión y límites de transporte, sobre de evento y JSON canónico. |
| `worker/events.ts`, `worker/migrations/0001_events.sql` | Persistencia append-only por propietario, deduplicación/conflictos y deltas paginados. |
| `worker/index.ts` | Enrutado autenticado, respuestas, activos y medios; ningún propietario se toma de un parámetro del cliente. |
| `worker/media-index.generated.json` | Proyección mínima de medios disponibles y su ruta/MIME; derivada del catálogo de medios. |
| `wrangler.jsonc`, `worker/tsconfig.json` | Wrangler posee DB, ACCESS_ISSUER/ACCESS_AUD y previews deshabilitados; AUDIO/R2 se retiró. tsconfig, ASSETS y `run_worker_first: true` ya integrados; despliegue remoto de producto pendiente. |
| `tests/worker-*.test.ts` | Contratos de identidad, autorización, SQL, rutas y transporte; datos exclusivamente sintéticos. |

Sol posee lockfile, configuración, derivados, API/SQL y documentación centrales.
Una delegación puede ceder únicamente `worker/auth.ts` y su prueba.

## Identidad y autorización (C04)

La configuración declara emisor HTTPS de Access y AUD obtenido de la aplicación
Shirube; no se aceptan valores del request. La firma se verifica con JWKS del
emisor configurado y algoritmo permitido, más `exp`, `iss`, `aud`, `sub` y email.
La cabecera de email por sí sola no autentica. No se usa `ctx.access` con Static
Assets ni una identidad simulada en una URL remota.

La lista se comprueba en cada petición, incluidas rutas de activos/audio; más de
cinco entradas es configuración inválida y falla cerrada. Revocar un correo
impide nuevas operaciones aunque su JWT no haya caducado. El propietario se
calcula de emisor + sujeto verificados, separado del email visible. Dos correos
son dos identidades; nunca se mezclan automáticamente sus datos.

Previews deshabilitados; tampoco una ruta alternativa puede saltar la validación
del Worker. Respuestas personales y medios no se almacenan en cachés públicas.
Los errores no devuelven tokens, credenciales ni datos de otra cuenta.

## Eventos y API persistente (C04; consumo cliente en C05)

- `GET /api/v1/me`: identidad propia y versión de protocolo.
- `POST /api/v1/events`: sobre versionado y lote acotado de eventos. Los IDs de
  intentos/presentaciones existentes no se renumeran; fecha observada procede
  del registro original. El servidor agrega fecha/orden de recepción separados.
- `GET /api/v1/events?after=<cursor>`: deltas propios con paginación estable;
  nunca devuelve por defecto el historial entero ni admite owner del cliente.

Cada evento tiene ID estable, tipo y payload inmutable. Igual ID/tipo/payload
canónico es un reintento, aunque llegue desde otro dispositivo. Igual ID con
contenido distinto es conflicto 409 explícito; no última escritura gana. El
lote se inserta de forma transaccional, sin éxitos parciales por conflicto.
El cursor de recepción se asigna al insertar, no con el reloj del cliente.

Los límites de lote/cuerpo/página/payload viven en `worker/protocol.json`; no
sustituyen los límites Session 32 MiB/backup 64 MiB, porque el historial viaja
en deltas. La API no inventa calificaciones ni modifica el payload histórico.
El contrato compartido de eventos de aprendizaje se integra con C05 antes de
que una sincronización del cliente se declare implementada.

## Medios y activos (C04)

Las rutas actuales `/course-audio/...` se conservan como fachada autenticada
sobre Workers Static Assets, sin cambiar IDs ni respuestas del curso. El Worker
valida identidad/lista y resuelve solo los archivos conocidos por el índice de
medios antes de delegar al binding de activos. Audio, WAV y demás activos pasan
por la misma autorización previa con `run_worker_first`; no hay rutas públicas
alternativas. Al agotar la cuota Free se rechaza la petición. C04/C15 deberán
comprobar volumen, número/tamaño de archivos y la integración real; este cambio
de contrato no implementa todavía ese servicio de medios. R2 queda excluido.

## Cliente/offline (contrato inicial; C05 cerrada localmente más abajo)

Outbox durable antes de confirmar guardado, reintentos idempotentes y
reconstrucción determinista desde eventos. Importar perfil local es una elección
explícita con backup, sin mezclar personas ni borrar el historial. Borrador y
cursor de actividad pertenecen a cada dispositivo. Cachés por identidad y
versión/lección; cambio de cuenta/logout purga datos que no le pertenecen.
Estado distingue local, pendiente, sincronizado y error. La lección no descargada
explica su límite; abrir offline no fabrica credenciales ni dominio.

## Cambios, comprobaciones y límites

Para cambiar correos, editar la fuente de la lista y sincronizar su política de
Access; comprobar revocación y sexta identidad. Cambiar JWT/propietario exige
prueba de identidad estable y migración si cambia el propietario de datos ya
guardados. Cambiar eventos/protocolo exige versión y reconstrucción compatible,
no reescritura de intentos previos. Cambiar audio exige regenerar índice y subir
bytes cotejados con el catálogo, sin elevar pronunciación pendiente.

C04 comprobará tokens ausentes/inválidos/expirados/audiencia/emisor/firma,
permitido/revocado/sexto, propietario ajeno, rutas alternativas, transacción,
idempotencia/conflicto y paginación. Pruebas locales no sustituyen C15: login,
guardado y sync desde dos contextos reales sobre URL privada.

Evidencia actual de cuenta: preparación descrita abajo; pendientes código,
pruebas y despliegue del producto. Los recursos `nihongo-app` y `nihongo-db` anteriores se
retiraron por petición del usuario después de respaldo privado y restauración
SQLite comprobada; no se reaprovechan como datos de Shirube.

## C04 — AUTH y API local (2026-10-23)

**Implementación:** candidato AUTH recuperado selectivamente, firma RS256/JWKS,
issuer/AUD/exp/nbf, allowlist y propietario SHA-256 de issuer+sub. API autentica
antes de toda ruta; no acepta propietario por query ni sobre. Respuestas y activos
usan `private, no-store`. El índice de audio deriva solo rutas disponibles de
`media-catalog.json`, sin modificar sus IDs ni licencias.

`protocol.json` posee versión y límites (cuerpo, payload, lote, página, ID y
profundidad JSON). `protocol.ts` valida el sobre y limita también cuerpos sin
Content-Length. Eventos `{id,type,occurredAt,payload}` mantienen fecha original;
D1 añade secuencia y fecha de recepción. El JSON canónico ordena claves sin
cambiar arrays. La clave `(owner_id,event_id)` y trigger SQL detectan conflicto
incluso entre peticiones concurrentes; `batch()` revierte todo el lote. La API
no interpreta el payload como calificación. C05 validará/reconstruirá los eventos
curriculares y conservará cursor/borrador local por dispositivo.

**Comprobación local:** `npm run check:worker` verifica índice, firma/autorización,
transporte y SQL real en Miniflare/workerd incluido en Wrangler. El runtime
instalado requiere `convertV4MiniflareOptions`; la primera ejecución usó la API
antigua y fue rechazada antes de ejecutar pruebas. Corregida la preparación, las
pruebas pasan. Evidencia: `output/verification/c04-api-local-20261023/`.

**Activos integrados localmente:** Vite escribe en `dist/ui` por checkout,
Wrangler apunta a `worker/index.ts` y binding ASSETS con `run_worker_first: true`.
`npm run build:ui` y `wrangler deploy --dry-run` exit 0; inventario por script
con hashes en `output/verification/c04-api-local-20261023/assets.json`. El dry-run
no migra D1 remoto ni publica producto. No hay R2 ni binding facturable adicional.

**Modificar:** política de identidad en `access-policy.json`; límites/tipos en
`protocol.json`; persistencia con migración nueva, sin reescribir intentos. Regenerar
el índice con `npm run generate:worker-media-index` al cambiar medios. Antes de
publicar, migrar D1 y comprobar
la URL privada; las pruebas locales no acreditan el despliegue ni sync/offline.
No hay datos remotos anteriores que migrar en esta pieza y el Worker 503 publicado
permanece intacto. **C04 cerrada en su alcance de implementación/preparación**:
26 pruebas locales y typecheck, revisión independiente estática sin P0/P1 confirmado,
y dry-run actualizado. Los hashes de código/pruebas siguen iguales a la evidencia;
no se repitieron controles inmutables. La revisión hija no pudo ejecutar Vitest
por dependencias ausentes (exit127), por lo que no se le atribuyen las 26 pruebas.
C15 aún debe migrar D1 remoto y verificar login/guardar/sync en dos contextos;
A08/A14 no se declaran íntegramente conformes con esta pieza.

## Preparación de cuenta — 2026-10-23 (America/Lima)

**Evidencia histórica de preparación:** la creación de R2 y el binding AUDIO
que se describen abajo fueron sustituidos por la restricción de gasto cero al
final de esta ficha. No recrearlos al reproducir operaciones históricas.

Tramo **M de infraestructura**, separado del cierre general pausado. El usuario
activó este encargo con «preparar cloudfare». No se integró AUTH candidato ni C02.

**Implementado y comprobado:** Wrangler 4.152.0 renovó su OAuth mediante
`npx --no-install wrangler whoami` y confirmó la cuenta responsable. Se crearon
`shirube-db` y `shirube-audio` desde inventarios vacíos, sin datos anteriores.
Los bindings y variables no secretas pertenecen a
[`wrangler.jsonc`](../../wrangler.jsonc).
GET por ID confirma D1 sin tablas; GET de R2 confirma clase Standard,
`domains/managed.enabled=false` y `domains/custom.domains=[]`. Se verificó de
nuevo el subdominio Workers `swayinx`. Respuestas API no secretas y fechas UTC:
[`output/verification/cloudflare-preparation-20261023.json`](../../output/verification/cloudflare-preparation-20261023.json).

**Access comprobado:** el usuario completó el login del panel con GitHub. La
sesión del panel muestra el IdP OTP `5e749fa8-b02c-4723-99f2-5c97ce251b58` y
la organización `wispy-disk-3d8d.cloudflareaccess.com`; JWKS público responde 200
con dos claves RS256. La lectura OAuth limitada devolvía listas vacías y no
representa la configuración real. App `961eb4ae-4b21-4630-82b2-ddfa5d3083f0`,
política `ae556b54-06e0-4fdc-8bac-335fb39c533f`: exactamente una regla Allow con
los dos emails de `worker/access-policy.json`, sin bypass ni Service Auth.
La app cubre el hostname completo, admite solo OTP, sesión de 24 h y no permite
bypass de OPTIONS. AUD/issuer reales constan en Wrangler. Respuesta releída:
[`cloudflare-access-preparation-20261023.json`](../../output/verification/cloudflare-access-preparation-20261023.json).

**Hosting comprobado:** se desplegó exclusivamente
[`worker/preparation.ts`](../../worker/preparation.ts), respuesta 503 vacía para
toda ruta, sin activos ni lecturas/escrituras de datos. Versión remota
`69787ddc-8fc2-4dce-a572-8b7b7908cb46`; GET settings confirma DB/AUDIO y variables,
GET subdomain confirma producción habilitada/previews deshabilitados
([lectura remota](../../output/verification/cloudflare-worker-preparation-20261023.json)).
`wrangler deploy --dry-run` y `wrangler deploy` salieron 0. Prueba local sobre
GET raíz/activos/audio, POST y OPTIONS: cinco respuestas 503 vacías, `no-store`.
Sin sesión, GET raíz/API/audio/activos y POST con assertion sintética inválida
redirigen a Access (302); el preflight CORS completo se rechaza (403).
La primera comprobación esperaba erróneamente 302 para OPTIONS sin cabeceras:
recibió 400. Se corrigió la expectativa tras contrastar CORS; no se cambió la
protección. Las comprobaciones posteriores salieron 0.
Typecheck focal: `npx --no-install tsc --ignoreConfig --noEmit --target ES2022
--module ESNext --lib ES2022,WebWorker --skipLibCheck worker/preparation.ts`,
exit 0. La primera invocación sin `--ignoreConfig` fue rechazada con TS5112;
se corrigió el comando, sin alterar la configuración TypeScript del producto.

**Prueba humana:** el usuario confirmó introducir correctamente el PIN y aportó
captura del HTTP 503 de Shirube. Esto acredita llegada al Worker tras Access,
no login/sync del producto. La consulta puntual de logs aún devolvió `[]`; no
se atribuye un evento ni correo que no aparezca en evidencia. Captura y lectura:
[`cloudflare-login-preparation-20261023.json`](../../output/verification/cloudflare-login-preparation-20261023.json).
El snapshot del preview de prueba agotó 15 s; no sustituye la evidencia humana,
las lecturas del panel ni los controles HTTP. No se inspeccionaron códigos,
contraseñas ni cookies de la sesión del usuario.

**Reproducir o modificar:** con la sesión Wrangler vigente, consultar primero
`wrangler d1 list` y `wrangler r2 bucket list`; si falta un recurso, crearlo con
`wrangler d1 create shirube-db` o `wrangler r2 bucket create shirube-audio`.
Consultar después los endpoints GET de D1 por ID, R2 por nombre y
`r2/buckets/{bucket}/domains/{managed,custom}` de la cuenta. Los nombres/ID de los
bindings se modifican en Wrangler. Para Access, usar la sesión autorizada del
panel, editar exclusivamente la aplicación/política indicadas y releerlas:
hostname completo, OTP único y Allow derivado de la lista responsable (máximo
cinco). No crear otro equipo, no activar protección global de todos los Workers.
Para reconstruir desde cero, crear self-hosted con ese hostname y una política
Allow de emails exactos, seleccionar el OTP existente y copiar los nuevos
AUD/issuer a Wrangler. Desplegar con `npx --no-install wrangler deploy`;
para inspección local, `npx --no-install wrangler dev --local --port 8791`.
Comprobar la redirección sin sesión y acceso humano tras PIN, conservando solo
estado/origen/ruta y AUD en evidencias, nunca parámetros temporales del login.
La credencial se lee privadamente desde la configuración de Wrangler; nunca
se guarda en evidencias o Git. No hacen falta claves S3: el binding R2 ya está
asignado al bucket propio. Esta preparación no altera perfiles ni progreso.

**Pendiente para el coordinador original, cuando el usuario reanude:** revisar
AUTH candidato e implementar Worker/API/migraciones, autorización de todas las
rutas y activos con `run_worker_first`; sustituir `main` por la entrada final y
conservar bindings/issuer/AUD y previews deshabilitados. El bootstrap nunca se
usará como producto ni como prueba de aislamiento de datos. C05/C15 comprobarán
sync, restauración y acceso desde dos contextos sobre el artefacto final.
C04/C15 no se cierran con esta preparación; no se ejecutó build curricular/UI.

**Repositorio y operación (ampliación del usuario):** código subido a
[swayinx/shirube](https://github.com/swayinx/shirube), privado, con acceso Git por
SSH ya disponible. `git push origin main` publica código; no despliega Cloudflare.
README, LICENSE y THIRD_PARTY_NOTICES poseen las instrucciones de clonación y
los avisos del repositorio. Los medios ignorados se restauran mediante el setup
existente; no se modificó su distribución ni el contrato de almacenamiento.
[Historial del envío y evidencia](../plan-maestro/relevo-preparacion-cloudflare.md#github-preparado-y-código-subido--2026-10-23-americalima).

Fuentes de operaciones:
[D1 Create](https://developers.cloudflare.com/api/resources/d1/subresources/database/methods/create/),
[R2 Create](https://developers.cloudflare.com/api/resources/r2/subresources/buckets/methods/create/),
[dominios R2](https://developers.cloudflare.com/api/resources/r2/),
[Access para Workers](https://developers.cloudflare.com/workers/configuration/cloudflare-access/) y
[CORS de Access](https://developers.cloudflare.com/cloudflare-one/access-controls/applications/http-apps/authorization-cookie/cors/).

## Restricción de gasto cero — 2026-10-23

**Petición expresa:** «no quiero pagar nada» y límite de un céntimo tras haber
introducido tarjeta. La prioridad es gasto cero, no una cuota gratuita con
excesos facturables. No se reanuda el cierre curricular/general.

**Cuenta comprobada:** el panel de suscripciones muestra Workers Free activo;
API de suscripciones confirma `teams_free`, precio base US$0. R2 figuraba como
`r2_paid`, precio base US$0, con cobros por uso por encima de su franquicia.
Ese último servicio no cumplía una garantía de gasto cero. La alerta existente
«Billing Budget Alert» tiene umbral US$0,01, pero solo notifica: no detiene
consumo ni cargos. No se creó un tope duro ni se presenta la alerta como tal.
El panel Billable Usage muestra US$0,00 observado y proyectado; es una lectura
fechada de estimaciones, no una factura final ni garantía de cargos anteriores.

**Cambios ejecutados:** se retiró `r2_buckets` de Wrangler y se desplegó el
Worker temporal (exit 0), versión `bdc6252b-2613-413e-8293-bc52605a8d74`.
GET settings confirma únicamente DB y las dos variables de Access, sin AUDIO
ni otro binding facturable por uso. El único bucket R2 era `shirube-audio`:
UI 0 B y GET de objetos `[]`; se eliminó sin datos (DELETE exit HTTP 200) y
GET posterior de buckets devuelve `[]`. Se canceló la renovación de R2 desde
su fila de suscripción: API confirma `cancel_at_period_end=true`, con fin de
periodo **2026-11-23 00:00 UTC**. La cancelación no corta el servicio antes de
esa fecha; quitar el bucket y su binding impide consumo R2 de Shirube durante
ese intervalo. No se cambió el método de pago ni Zero Trust Free.

**Contrato vigente:** Workers/D1 Free y Zero Trust Free; medios como Static
Assets autenticados, sin R2. Inventario por script del audio local: 1.402
archivos, 5,72 MiB totales, máximo 0,03 MiB por archivo. Esto encaja en los
límites actuales por tamaño/número para esos audios; C14/C15 comprobarán el
artefacto completo y su número de activos antes de publicar. La cuota de
Workers/D1 Free se agota con errores/rechazo de operaciones; no se autoriza
subir de plan para evitar esos límites. No reactivar R2 ni otra modalidad
facturable por uso sin una nueva orden que cambie la restricción económica.

**Reproducir y límites:** releer suscripciones y configuración, comprobar
`cancel_at_period_end`, inventario R2 vacío, ausencia de AUDIO/R2 en Worker y
plan Workers Free en el panel. No ejecutar la receta histórica de recreación
R2 de la sección anterior. La implementación de medios estáticos, JWT, sync y
QA del producto sigue pendiente de C04/C05/C15. No se tocó contenido/motor ni
se integraron candidatos. Verificación de esta pieza: despliegue, lecturas API,
redirecciones sin sesión y diff/enlaces; no requiere build curricular/UI.

Evidencia no secreta:
[`cloudflare-zero-spend-account-20261023.json`](../../output/verification/cloudflare-zero-spend-account-20261023.json),
[`cloudflare-zero-spend-20261023.json`](../../output/verification/cloudflare-zero-spend-20261023.json).
Fuentes:
[alertas sin corte de consumo](https://developers.cloudflare.com/billing/manage/budget-alerts/),
[cuota y excesos R2](https://developers.cloudflare.com/r2/pricing/),
[cancelación al final del periodo](https://developers.cloudflare.com/billing/manage/cancel-subscription/),
[D1 Free al superar cuota](https://developers.cloudflare.com/d1/platform/pricing/),
[Static Assets y límites de Free](https://developers.cloudflare.com/workers/static-assets/billing-and-limitations/).

## C05 — contrato de implementación en curso (2026-10-24)

IndexedDB añade stores de vinculación, eventos y outbox mediante upgrade a versión
2, conservando los stores y Session v1 existentes. Un perfil se vincula
explícitamente a una identidad comprobada por `/api/v1/me`; importar historial
requiere copia previa y no ocurre al consultar Inicio. El save vinculado confirma
sesión y deltas pendientes en una transacción. Transporte posterior: lotes y
páginas limitados por el protocolo existente, reintentos inmutables, errores
explícitos de ID/catálogo/login, sin sobrescritura por última escritura.

Los eventos antiguos conservan registro y precisión originales. Cuando falta una
fecha completa, el sobre marca `legacy-record` y conserva literalmente la fecha
original; dos importaciones producen el mismo evento. FSRS excluye esas fechas
imprecisas. Los cierres legacy sin fecha llevan observación explícita del cierre
conocido, que no se presenta como fecha original de aprendizaje. La
proyección de recibos canónicos vive aparte del array histórico de intentos,
conservando cursor/borrador local. Este es el contrato inicial; las secciones posteriores registran implementación,
comprobaciones y cierre local de C05.

**Primitivas C05 comprobadas, sin transporte/UI todavía.** `profile-db.ts` posee el
upgrade y helpers IDB compartidos; `profile-sync-store.ts` vincula/importa y
confirma eventos, outbox y cursor con CAS/transacciones. `saveProfileState` de un
perfil vinculado escribe deltas y sesión en la misma transacción, abortando
ambos ante conflicto o fallo de estado. El protocolo admite fechas incompletas
solo con `legacy-record` y fecha original coincidente en el registro; el mismo
backup no genera timestamps de envío diferentes. Session v1 incorpora opcionales
`activityId`, `activeAttemptId`, `syncAttemptOrder` y `Attempt.opportunityId`:
episodios nuevos de dos dispositivos no colisionan por compartir ronda; feedback
local queda enlazado a su intento exacto. El array histórico mantiene su prefijo;
solo los wrappers de evaluación siguen el orden canónico de recibos.

Once pruebas de codec/store cubren replay, orden, conflicto, rollback de cuota
simulada, upgrade v1→v2 y backup explícito; typecheck y `check:profiles` completo
(20k, checkpoints, backup, CAS y rescate) pasan. El helper de corrupción del check
abre la versión existente de DB, no intenta bajarla a v1. Evidencia:
`output/verification/c05-20261024/`. Pendientes: cliente HTTP, hook/UI de estados,
caché por versión/identidad y navegación/red en ese corte, resueltos más abajo.

**Cliente HTTP C05 en integración.** `sync-client.ts` verifica `/me`, compara la
vinculación y envía la precondición de propietario `protocol.ownerHeader` en cada
transferencia; el Worker la compara con su identidad verificada. El header nunca
elige propietario ni sustituye JWT. Evita que un cambio de cuenta entre dos
peticiones transfiera datos con la identidad nueva. Pull inicial recupera un POST
cuya respuesta se perdió; ack exacto y pull final confirman recibos. Cada lote
respeta número de eventos y tamaño UTF-8 real; cada página confirma cursor junto
con historia. Las solicitudes usan credenciales de mismo origen, no-store y
rechazo de redirecciones/HTML de login. Un conflicto/login/error detiene el envío
sin borrar pendientes. Hay un run por perfil/pestaña; otras pestañas conservan CAS.

Pruebas locales de cliente/store/Worker: 28 pasan, incluidos dos IDB independientes
que convergen, antes/después de POST, ack incompleto y cambio de cuenta a mitad
de ejecución (`client-tests.log`). Sigue pendiente integración del hook/UI y
service worker, navegación real de red y C15 remoto.

Fuente vigente de sesión Access consultada 2026-10-24: [session management](https://developers.cloudflare.com/cloudflare-one/access-controls/access-settings/session-management/).
El cliente añade `X-Requested-With: XMLHttpRequest` para obtener 401 de sesión
caducada en subpeticiones; `/cdn-cgi/access/logout` es el endpoint oficial del
dominio de aplicación. Salir revoca la sesión de Access entre aplicaciones,
no equivale a borrar perfiles ni pendientes locales. La UI debe bloquear el
perfil anterior y limpiar su caché antes de navegar al cierre de Access.

## C05 — UI, identidad y caché integradas (2026-10-24)

`use-profile-session.ts` enlaza el transporte al perfil abierto y a la cola local;
`SyncPanel` ofrece sincronización manual, vinculación/importación con copia previa,
identidad comprobada y estados local/pendiente/sync/offline/error/acceso requerido.
La apertura y el cambio de perfil comprueban `/me` antes de mostrar aprendizaje.
La UI solo lista perfiles de la identidad vigente o perfiles locales sin vínculo;
las activaciones por archivo/restauración/importación también quedan protegidas.
El error 401/403 y un mismatch conocido persisten `requiresOnlineAuth`, conservando
perfil y outbox. Una nueva apertura offline no revoca ese bloqueo; la identidad
correcta comprobada online lo limpia. Las ejecuciones viejas no adoptan otro perfil.
Al salir con eventos pendientes se descarga una copia antes del logout; los datos
locales permanecen y la caché privada se elimina.

`public/sw.js` verifica por red la identidad, instala un shell completo con hashes
y nombre propietario/versión y guarda recursos usados en su caché runtime.
Las APIs permanecen fuera de Cache API. Actualizar instala antes de cambiar versión;
un fallo conserva el shell anterior completo. Logout, 401/403 o cambio de cuenta
invalidan operaciones pendientes y purgan cachés. Audio Range se resuelve desde
el archivo completo; cuota/archivo ausente nunca se anuncian como descarga lista.
El generador `generate-offline-manifest.mjs` incorpora HTML de entrada más imports
estáticos y bootstrap; ambos builds lo ejecutan después de Vite. No descarga todo
el universo multimedia. Nueva instalación o recurso no visitado pueden requerir red.

Dos defectos de integración se reprodujeron y corrigieron: Vite declara el JS de
entrada como `file`, por lo que se debe añadir también la clave HTML; comprobaciones
`/me` paralelas de la misma cuenta impedían cachear varios chunks. Se reutiliza solo
el propietario actual de la misma generación, conservando el rechazo a respuestas
antiguas tras logout/cambio. Ambas pruebas fallan antes y pasan después. Una vista
lazy ausente usa `ContentLoadBoundary` por página para conservar gestor de perfil y
cola de guardado, con aviso, vuelta a Inicio y reintento; la entrada tiene otro
boundary para fallos de arranque.

Comprobaciones: 28 pruebas focales store/codec/cliente/SW; typecheck UI; build
integrado y recompilación focal del corte UI (69.619 B gzip iniciales, mayor parte
140.243 B, arranque 533.623 B). Navegación compilada en dos perfiles Chromium
independientes con Worker/D1 locales: tres intentos y una presentación convergen
exactos, outbox vacío, cursores locales 2/0; recarga offline, borrador, intento
pendiente, vista no descargada, reconexión, cambio de cuenta, bloqueo offline tras
mismatch y logout con caché vacía. Verificador de cuenta sintético, sin credenciales
reales; no acredita Access/D1 remoto, teclado físico ni otros navegadores.
Evidencia: `output/verification/c05-browser-20261024/{browser-results,identity-results}.json`
y `output/verification/c05-20261024/{offline-html-*,offline-parallel-*,recovery-*}`.
La revisión final de reintentos y guardas UI cerró C05 localmente (sección siguiente);
C15 conserva migración/remoto/dos contextos autenticados reales.

La guarda de mismatch también se aplica a «Volver a comprobar acceso», no solo a
la apertura. Si el perfil activo no corresponde a la identidad recién comprobada,
queda marcado para comprobación online antes de permitir otra apertura offline.
El cierre descarga copia cuando hay outbox confirmado localmente, además del
rescate de borrador si el guardado local falla; no descarta eventos silenciosamente.

## C05 — reintentos acotados e identidad (2026-10-24)

Pieza L de conexión. `src/learning/sync-policy.json` posee timeout por solicitud
(12.000 ms) y dos esperas (250/750 ms). `requestJson` en `sync-client.ts` aplica
la misma política a identidad y deltas: reintenta fallo de transporte o HTTP 5xx;
401/403, conflicto, rechazo de tamaño, JSON inválido y versión incompatible
terminan sin reintento. Un timeout es `SyncNetworkError`; cancelación es
`AbortError`, también durante backoff o antes de consultar identidad. Consumidores:
`verifiedSyncIdentity`, `synchronizeProfile` y el hook de perfiles existente.
Entrada: fetcher/señal/perfil; salida: identidad/estado o error reconocible.
No cambia Session v1, eventos, IDs ni cursor; no confirma outbox por un fallo.
Para cambiar la política editar el JSON y comprobar límites/esperas; para cambiar
clasificación editar el helper común, nunca una rama por endpoint/usuario.

Los tres timeouts heredados procedían de simular `setImmediate`, que necesita
fake-indexeddb para sus transacciones. Las pruebas simulan solo setTimeout y
clearTimeout, esperan la primera petición real y conectan el rechazo antes de
avanzar el reloj. Esto permitió detectar la versión incompatible reintentada.
La nueva regresión de `/me` falla sin su límite (exit 1) y pasa con el helper común.
32 pruebas cliente/store/eventos/cache y `tsc --noEmit` pasan; evidencia
`output/verification/c05-20261024/retry-{reproduce-handoff,timers-isolated,classification,identity-red,final-tests,typecheck}.log`.
La navegación de C05 UI/identidad/cache anterior conserva sus entradas. Revisión focal Luna max terminada con 0 hallazgos reproducibles y 8/8 pruebas
cliente (ejecutadas en raíz; el worktree no tenía Vitest, exit 127). Informe:
`/home/chris/.t3/worktrees/shirube/t3-eb352d87/output/verification/c05-retry-review-20261024/README.md`.
C05 cerrada localmente; C15 conserva aceptación remota real y C06 motores.
