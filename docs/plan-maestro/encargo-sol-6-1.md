# Relevo vigente: Sol 6.1 desde C05/C07 tras límite de uso

**2026-10-24, America/Lima.** El usuario pidió leer el último chat y crear otro que continúe después de alcanzar su límite. Este encargo sustituye los arranques antiguos por C00/C01 o C02/C04. El plan C00–C16/A01–A15 conserva su alcance; se transfiere el avance y el trabajo sin commit, sin volver a planificar.

## Primera secuencia y autorización

Eres el único coordinador Sol 6.1 `high/default`, proyecto T3 `f3bce872-a9c8-4dbf-80d9-2e3d0b0026bb`, checkout raíz `/home/chris/Projects/shirube`. El usuario autoriza continuar el cierre completo, sus tareas Luna, GitHub y despliegue privado con **gasto cero**. El anterior `mcp:6bac7807-f705-4e5f-b2a7-b532529035ca` terminó su turno por límite; no hay hijos/coordinadores anteriores activos al preparar este relevo.

1. Usa `get_goal` en este hilo nuevo. Si no existe, crea un goal, sin inventar presupuesto: «Terminar y desplegar Shirube privada F–N1 para hasta cinco personas en PC/tableta/móvil, con sincronización, recuperación de red y gasto cero, conservando C00–C04 cerradas en su alcance, completando C05–C16 y verificando A01–A15; cerrar C16 y detener esta versión». Comprueba con `get_goal` su estado real y comunica identificador nativo y estado. No declarar `active` solo por haber lanzado el chat.
2. El goal anterior `01a16bfa-6d7b-77a0-a671-f6dd314be3a3` quedó `usageLimited`, no completado. Conservar su historial. Un nuevo hilo no elimina cuotas de cuenta: si el proveedor vuelve a limitar uso, informar el estado exacto, preservar trabajo y no encadenar reintentos, crear cuentas/hilos adicionales ni falsear el cierre para eludirlo.
3. Leer estado/cola y las secciones pertinentes del plan/reglas; no releer chats completos, auditorías generales ni todo el temario. Registrar nuevo threadId T3, identificador/estado nativo y relevo en la cola; preservar entregas, delegaciones, evidencia y coordinadores anteriores. Commit solo de esos documentos antes de delegar, **sin incluir los siete archivos de producto pendientes ni los ocho informes ajenos**.
4. Retomar C05 reintentos y C07 candidatos ya recuperados, descritos abajo. El checkout raíz contiene los cambios: no hacer reset, checkout/restore masivo ni cherry-pick que los pise. No volver a recuperar AUTH, abiertas, foco/audio o preparación Cloudflare ya integrados.
5. Resolver primero los tres tests de reintentos de C05; completar la generación/verificación focal de C07. Continuar después C05/C07 y las demás entregas por sus dependencias hasta C16. Usar como máximo dos hijos Luna independientes, sin nietos, y conservar al coordinador como único integrador.

## Punto de partida y evidencia preservada

Base al preparar el relevo: `2a01238` (registro de límite) sobre `f73e0c525e3763be3143453a255325d6a1d1272e` (integración UI/offline de C05). El mensaje de lanzamiento añade el SHA documental de este relevo.

**C00–C04 están `done` en la cola, en su alcance local.** C02 cerró contratos/familias, rondas D14, alias, revisiones, densidad y compatibilidad (91 pruebas y build UI en su corte). C03 incorporó selección y repaso real con `ts-fsrs` 5.4.2 / FSRS-6, 109 pruebas, backup 20k y benchmark final 129,9/150 ms en su entorno. C04 tiene JWT/API D1 append-only y Static Assets autenticados, 26 pruebas, revisión y dry-run. No rehacer esas entregas; C14/C15 aún deben aceptar integración/servicio remoto. La app remota sigue siendo el Worker temporal 503 tras Access.

**C05 implementado/comprobado localmente, aún abierto:** transacción sesión/outbox, eventos/recibos, transporte por deltas, perfiles/identidad, caché privada por cuenta/versión y recuperación UI. Dos contextos Chromium con Worker/D1 locales convergieron en tres intentos y una presentación con IDs/fechas intactos. Se verificaron recarga offline, borrador, cola pendiente/reconexión, recurso no descargado, cambio de cuenta, bloqueo después de mismatch y logout/copia con pendientes. Identidad sintética; no acredita Access remoto ni otros motores/dispositivos. Fuente de contrato y evidencia: `docs/funcionalidades/acceso-y-sincronizacion.md`, sección C05 UI/identidad/caché, y `output/verification/c05-browser-20261024/{browser-results,identity-results}.json`, `c05-hook-browser-20261024/root-guard-results.json`.

**C07 parcial:** modelos N5 D02/D06, estímulos sin solución D09–D12 y 146 decisiones de variantes españolas integrados. Significado aislado conserva alternativas; contexto admite lista explícita, sin excepciones por palabra. `b2e130c` conserva 1.806 transiciones históricas exactas, prefijos 432/81/20.922 y cursores. Quedan oportunidades compactas, motivos de audio, bases F08–F10, otros hallazgos, cobertura, portadas/medios y muestra final. Consultar solo la sección/hallazgo pertinente de `docs/funcionalidades/contenido-grafo-y-repasos.md` y AU-04a/b.

## Trabajo sin commit: no perder ni considerar aprobado

El checkpoint `output/verification/usage-limited-20261024/state.json` referencia `uncommitted-candidates.patch` y copias de los tres archivos nuevos en `untracked-candidates/`. Comprobación del relevo: `git diff HEAD --binary` coincide byte a byte con el patch de 25.310 bytes, SHA256 `e05daf645c52cc4362da6116d63df01568433c2a5fe34d68a3d5b2e132f5d4af`; los tres archivos nuevos coinciden con sus hashes. `git diff` sin HEAD usa otro prefijo (`i/` frente a `c/`) y cambia el hash del texto, no el contenido de producto.

| Pieza | Fuente ya recuperada en raíz | Candidato/evidencia y siguiente acción |
|---|---|---|
| C05 reintentos | Modificados `src/learning/sync-client.ts`, `tests/sync-client.test.ts`; nuevo `src/learning/sync-policy.json`. | `63e78a681197d2ecc390869506f0dd2a02c07cf8`, worktree `/home/chris/.t3/worktrees/shirube/t3-a7ed88d5`. Log `output/verification/c05-20261024/retry-integration-first.log`: 4 pasan, 3 timeouts a 5 s. Diagnosticar con pruebas focales; no aumentar timeout para ocultar la causa. |
| C07 oportunidades compactas | Modificado `scripts/build-content-batches.mjs`; nuevo `scripts/check-compact-opportunities.mjs`. | `d543ee69cabcf0a3a6c77ccbe0a955e801ae0bc5`, worktree `/home/chris/.t3/worktrees/shirube/t3-fa5c1e10`. Fuente focal verificada, derivados globales pendientes; evidencia `output/verification/c07-compact-integrated-20261024.json`. |
| C07 motivos auditivos | Modificado `src/course/eligibility.ts`; nuevo `tests/lesson-media-reasons.test.ts`. | `415287007fb97fe5831133a428d43c026c6eec42`, worktree `/home/chris/.t3/worktrees/shirube/t3-d7ee96ae`. Fuente focal verificada; integración final pendiente. |

Los tres tests fallidos de C05 cubren espera/límite de reintentos transitorios, petición bloqueada con timeout reconocible y aborto sin reintentar autorización/conflicto. Todos usan temporizadores simulados; comprobar su interacción con la preparación asíncrona y el cliente antes de atribuir la causa. Reproducir y corregir la causa común, sin ejecutar todo el build para diagnosticar.

**Propiedad:** Sol integra derivados/manifiestos, lockfile y docs. Un hijo nuevo en worktree arranca del commit, NO de estos cambios sin commit: transferirle explícitamente sus archivos candidatos/patch, preservando el original y sin llevar docs antiguas. Si se separan C05 y C07, dar solo los paths de cada fila. No confirmar todo el árbol con `git add -A`.

## F08–F10: investigación terminada, implementación F08 interrumpida

La tarea hija F08 falló por límite del proveedor. Su worktree `/home/chris/.t3/worktrees/shirube/t3-49e22e91`, rama `t3/add-f08-receptive-source`, quedó limpio en `f73e0c5`, sin archivos de producto nuevos. No hay un commit F08 que integrar.

Reutilizar el mapa ya terminado: `/home/chris/.t3/worktrees/shirube/t3-d2299d6c/output/verification/c07-f08f10-map-20261024/README.md`. Identifica 19 IDs pendientes (F08:7, F09:6, F10:6), proveedores y límites acústicos. No volver a investigar todo desde cero.

Pieza F08 asignable a Luna: **solo nuevos** `src/course/f08-batch.json`, `src/content/audio-references/f08.json`, `scripts/check-f08-source.mjs`, reutilizando `course-batch-adapter` y formatos F07/F12. Recepción observable por escucha y respuesta escrita, modelo previo y dos oportunidades auditivas independientes; transcripción oculta, sin opción múltiple principal. Habla/articulación separadas, sin imponer habla como puerta N5 ni afirmar rasgos acústicos no comprobados. `sourceRefs`, licencia original, revisión draft, portadas pendientes y medios previstos con referencias/transcripciones reales. Sol integra catálogos, teaching/disposition y medios; el hijo no toca esas fuentes globales. El prompt anterior se conserva en la tarea `shirube-c07-f08-receptive-source-20261024`; si hace falta una ronda, `delegate_task` nuevo, nunca reactivar childThreadId.

El coordinador anterior recuperó **VOICEVOX 0.26.0 local** en `127.0.0.1:50021` usando el binario ya instalado, CPU y APIs de modificación deshabilitadas. Comprobar si sigue disponible antes de usarlo; no asumir que un proceso sigue vivo ni arrancar Docker/sudo/servicios de pago. No repetir síntesis existente. TTS generado sigue sin revisión de pronunciación.

## Infraestructura, permisos y límites vigentes

**Gasto cero obligatorio:** Workers/D1 Free y Zero Trust Free; R2 retirado, bucket/binding eliminados, renovación cancelada con efecto 2026-11-23. No reactivar R2, subir de plan ni usar servicios con exceso facturable. Al agotar cuota, conservar datos locales y rechazar/reintentar según política; sin fallback público. Alerta US$0,01 no es tope duro. Mantener medios en Static Assets autenticados y comprobar límites del artefacto final completo.

`wrangler.jsonc` y `worker/access-policy.json` poseen configuración e identidades. Cloudflare/Access/OTP y D1 ya preparados; usuario probado hasta 503. Permitidos `capazape@unsa.edu.pe` y `krisrk10@gmail.com`, ampliables hasta cinco autorizados. Hostname `https://shirube.swayinx.workers.dev`, D1 `shirube-db`, previews deshabilitados. JWT/propietario se verifican antes de API/activos; no confiar en `ctx.access` detrás de Static Assets. Migración/despliegue/dos contextos remotos quedan en C15; no reabrir la preparación ni pedir otra vez correos/OTP.

Wrangler OAuth local permite desplegar y renovar su sesión; nunca imprimir credenciales. El login del panel es GitHub; su sesión autorizada se usa para Access cuando el token devuelve datos incompletos/1010. No extraer cookies. Repositorio privado `https://github.com/swayinx/shirube`, origin SSH `git@github.com:swayinx/shirube.git`, acceso SSH preparado y sin despliegue automático. Conservar licencia privada y avisos de terceros, historial y respaldos; no force push. No volver a borrar los recursos antiguos ya retirados. Detalles en la ficha de acceso y `relevo-preparacion-cloudflare.md`.

## Ejecución hasta el cierre

Conservar Session v1, IDs/orden/prefijos, revisiones y fechas reales; separar modalidades, ayuda/corrección/recuperación. Abiertas sin nota ficticia. Contenido por tablas/generador común; portadas vectoriales únicas/semánticas ocultas durante recuperación; temas/configuración con fuente dueña. Sin skills de UI ni temporizadores de rendimiento del estudiante.

Actualización expresa 2026-10-24: Luna max/default para todas las nuevas tareas hijas, mediante `target.options={reasoningEffort:"max",serviceTier:"default"}` real y verificado; conservar hijos ya iniciados sin reinicio; máximo dos hijos, sin nietos. Prompts autosuficientes, ownership exacto, avisar que no están solos y no deben revertir a otros. T3 `isolation:"worktree"` y setup existente, opciones/modelo explícitos. Una revisión nueva es tarea nueva con hallazgos y respuestas previas. Sin polls/watchers ni nuevas fases globales. Usar evidencia vigente y comprobaciones proporcionales; no repetir C00–C04 por cambiar de chat.

Los ocho informes no seguidos de `docs/plan-maestro/` siguen siendo ajenos: `auditoria-n4.md`, `auditoria-n4-reauditoria-2026-10-21-sol61.md`, variantes `-126c3a6/-488fd3c/-71d9434/-799143b`, `revision-argon-g1.md`, `revision-argon-plan-final.md`. Preservarlos. Los tres archivos nuevos de producto de la tabla sí son trabajo pendiente del cierre y no deben confundirse con esos informes.

C14 exige aceptación integrada y simulación completa F→N1 sin bloqueos ni escucha obligatoria omitida; C15 URL privada/sync real y operación; C16 evidencia final, cero P0/P1, sin hijos activos y goal completo. El corte por límite no rebaja criterios ni acredita producto terminado.
