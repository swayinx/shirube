# ACCESO-01 / SYNC-01 / OFFLINE-01 — acceso privado y datos remotos

Estado 2026-10-23: **contrato de implementación C04 fijado; producto remoto aún
no implementado ni desplegado**. C05 posee sincronización del cliente/offline;
C04 no acredita por sí solo convergencia ni uso desde dos dispositivos.

## Finalidad y fuentes

Hasta cinco identidades autorizadas, inicialmente capazape@unsa.edu.pe y
krisrk10@gmail.com. Worker con Static Assets, D1 para eventos inmutables y R2
privado para audio. Zero Trust Free activado, equipo `wispy-disk-3d8d`.
La sesión Wrangler puede consultar Access pero crear OTP devuelve
`auth.forbidden` (1010); ese requisito y la habilitación R2 se solicitaron al
usuario. Ningún plan de pago contratado.

- [Validar JWT Access](https://developers.cloudflare.com/cloudflare-one/access-controls/applications/http-apps/authorization-cookie/validating-json/): firma/JWKS, emisor y audiencia de la aplicación. Usar `jose` con versión fijada, no un decodificador de JWT propio.
- [Workers con activos](https://developers.cloudflare.com/workers/static-assets/routing/worker-script/): el router de activos no propaga `ctx.access`. Todas las rutas ejecutan el Worker antes de servir activos.
- [D1 batch](https://developers.cloudflare.com/d1/worker-api/d1-database/#batch): operaciones por lote transaccionales; un conflicto revierte el lote.
- [R2](https://developers.cloudflare.com/r2/pricing/): incluido gratuito con límites propios; no activar acceso público al bucket.

## Responsabilidades exactas

| Fuente | Responsabilidad / consumidores |
|---|---|
| `worker/auth.ts` | JWT verificado, lista permitida y propietario estable; lo consume cada operación del Worker. |
| `worker/access-policy.json` | Máximo de identidades y configuración de autorización, sin tokens ni claves. |
| `worker/protocol.ts`, `worker/protocol.json` | Versión y límites de transporte, sobre de evento y JSON canónico. |
| `worker/events.ts`, `worker/migrations/0001_events.sql` | Persistencia append-only por propietario, deduplicación/conflictos y deltas paginados. |
| `worker/index.ts` | Enrutado autenticado, respuestas, activos y medios; ningún propietario se toma de un parámetro del cliente. |
| `worker/media-index.generated.json` | Proyección mínima de medios disponibles y su ruta/MIME; derivada del catálogo de medios. |
| `wrangler.jsonc`, `worker/tsconfig.json` | Bindings, compatibilidad, `run_worker_first`, previews deshabilitados y comprobación del Worker. |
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

R2 permanece privado. Las rutas actuales `/course-audio/...` se conservan como
fachada autenticada para no cambiar IDs ni respuestas del curso; el Worker
resuelve únicamente claves conocidas por el índice de medios. No se entrega
una URL pública del bucket ni se permite enumerar claves arbitrarias.
Los WAV/activos del bundle pasan por la misma autorización previa.

## Cliente/offline (C05, pendiente)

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

Evidencia actual de cuenta: inventario/activación temprana; pendiente código,
pruebas y despliegue. Los recursos `nihongo-app` y `nihongo-db` anteriores se
retiraron por petición del usuario después de respaldo privado y restauración
SQLite comprobada; no se reaprovechan como datos de Shirube.
