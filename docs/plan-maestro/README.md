# Shirube: entrada al cierre definitivo

Desde 2026-10-23 hay **un solo plan operativo**. La aplicación aún no está terminada; el alcance privado con sincronización fue confirmado por el usuario.

1. [Estado actual](../estado-actual.md): punto de partida y siguiente acción.
2. [Plan C00–C16](plan-final-curso-completo.md): alcance, criterios A01–A15, entregas y arquitectura.
3. [Cola única](ejecucion-cierre.json): estados, responsables y evidencia de cada entrega/tramo.
4. [Reglas proporcionales](reglas-de-ejecucion.md): qué leer, qué probar y cuándo delegar.
5. [Encargo de Sol 6.1](encargo-sol-6-1.md): contexto autosuficiente y candidatos recuperados.

[Decisiones D1–D14](decisiones.md) conserva contratos y sus sustituciones. Las auditorías AU/AG y sus reauditorías son evidencia de defectos/resultados; no gobiernan la secuencia. Los nueve prompts/planes retirados enlazan al plan vigente y a su versión Git. No hay otra cola activa en `plan-curso-final`.

## Orquestación T3 adoptada

**Verificado en el catálogo vivo el 2026-10-23:** proveedor `codex`; modelos `gpt-6.1-sol` y `gpt-6-luna`; opciones Codex `reasoningEffort` y `serviceTier`. Coordinador: Sol high/default. Hijos: Luna medium/default para investigación/documentación y high/default para implementación/QA acotada. Consultar catálogo si cambian capacidades; pasar opciones en el argumento, no solo en el texto. Comparar proveedor, modelo y opciones devueltos.

`delegate_task` crea trabajo hijo con taskId y aviso al padre; recibe el prompt, no el historial. `mode:"async"` permite continuar trabajo independiente. `isolation:"worktree"` prepara y enlaza el checkout desde el commit local del padre; cambios sin commit no se copian. La configuración del proyecto estaba sin script de setup: C01 debe hacer explícita la preparación. Un timeout al esperar no cancela el hijo.

`t3_thread_launch` abre un chat superior independiente y puede elegir root, worktree nuevo o existente. Se usa aquí porque el usuario pidió expresamente otro chat. No ofrece clave de reintento: si se pierde la respuesta, inspeccionar hilos antes de crear otro. El goal nativo pertenece al proveedor; no reemplaza la cola de entregas ni coordina automáticamente a los hijos.

Una revisión nueva se delega como nueva tarea, conservando hallazgos/respuestas y clientRequestId por ronda. No reabrir una revisión enviando mensajes al childThreadId. No duplicar tareas activas ni crear watchers. El antiguo coordinador `mcp:8fe9138f-4f19-43d2-a4da-d8e833f6cc40` confirmó relevo terminado y ningún hijo activo; sus dos candidatos están detallados en el encargo.

## Fuentes y límites verificados (2026-10-23)

| Fuente primaria / experiencia de primera mano | Hallazgo aplicable; límite |
|---|---|
| [Contrato MCP T3](https://github.com/pingdotgg/t3code/blob/main/docs/orchestration-v2/orchestrator-mcp-server.md) | Diferencia tarea hija/chat superior, prompts autosuficientes, estados/avisos y worktrees. El catálogo de esta sesión decide las opciones efectivamente disponibles. |
| [Discusión T3 sobre worktrees](https://github.com/pingdotgg/t3code/discussions/16460) | Reporte de workspace mal enlazado y respuesta del mantenedor sobre aislamiento nativo; justifica usar la opción de T3, no solo cambiar cwd. |
| [Providers y goals](https://github.com/pingdotgg/t3code/blob/main/docs/internals/providers.md) y [propuesta de iniciativa persistente](https://github.com/pingdotgg/t3code/discussions/16269) | Persistencia del proveedor no equivale a una iniciativa que gestione automáticamente plan, hijos y cierre. La propuesta no se anuncia como función disponible. |
| [Reporte `parent_not_active`](https://github.com/pingdotgg/t3code/issues/23006) | Usuario reporta fallo tras ciertos cambios/reanudaciones. Es un caso observado, no garantía de que todas las sesiones fallen. Evitar reintentos ciegos. |
| [OpenAI: multiagente](https://developers.openai.com/api/docs/guides/agents-api/multi-agent) y [contexto de skills/prompts](https://developers.openai.com/blog/rethinking-skills-and-prompts-for-gpt-6-astra) | Separar trabajo independiente, especificar resultado/propiedad y leer referencias condicionalmente. No prueba por sí solo un ahorro de tiempo en Shirube. |
| [Cloudflare Static Assets](https://developers.cloudflare.com/workers/static-assets/) y [Access en Workers](https://developers.cloudflare.com/workers/configuration/cloudflare-access/) | Arquitectura propuesta compatible con activos/API. La documentación advierte que `ctx.access` no se propaga detrás del router de Static Assets: validar JWT en la API. |
| [D1 API](https://developers.cloudflare.com/d1/worker-api/d1-database/) y [R2 bindings](https://developers.cloudflare.com/r2/api/workers/workers-api-usage/) | Sentencias preparadas/batch transaccional y medios privados mediante binding; la política de autorización sigue siendo responsabilidad de la app. |
| [Límites Workers](https://developers.cloudflare.com/workers/platform/limits/) | Los activos tienen límites por plan (20.000 en el gratuito consultado); la biblioteca completa de audio puede superarlos. R2 evita tratar cada clip como activo del bundle. Comprobar límites/coste antes de desplegar, sin autorizar gasto por este documento. |
| [ts-fsrs, repositorio del desarrollador](https://github.com/open-spaced-repetition/ts-fsrs) | Adaptador de scheduler existente para estudiar en C03. Fijar versión de paquete y modelo FSRS separadamente; no copiar algoritmos de un blog ni confundir vencimiento calculado con dominio demostrado. |

Investigación acotada por Luna: contrato oficial, código/documentación del desarrollador y experiencias negativas del propio proyecto. No se encontraron aquí cuotas o coste fijo por delegación; no se promete ahorro numérico. La planificación de permisos/cuentas no sustituye probar autenticación y sincronización en la app real.


## Comprobación documental de este relevo

2026-10-23: diff sin errores de whitespace; 17 IDs únicos, dependencias sin ciclos, A01–A15 asignados y 16 tramos sin huecos/duplicados; enlaces/fragmentos nuevos válidos y destinos del estado archivado preservados. Ningún archivo de producto cambió. No se ejecutaron tests ni builds por este cambio documental.

Revisión independiente Sol 6.1 high/default, tarea `shirube-cierre-plan-review-sol61-20261023-r1`: detectó dos ambigüedades, corregidas en A13 (índices globales compatibles frente a payloads focales) y C14 (simulación F→N1 obligatoria una vez). No halló otros bloqueos en el alcance documental; no acredita ejecución de la app ni disponibilidad de Cloudflare. El coordinador nuevo verificará y registrará el lanzamiento/goal en la cola al iniciar.
