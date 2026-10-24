# Shirube — estado vigente

**Actualizado:** 2026-10-23. **Situación:** relevo a un nuevo coordinador/goal solicitado expresamente; C00/C01 cerradas, aplicación incompleta. El usuario confirmó acceso privado para hasta cinco personas, PC/tableta/móvil, progreso sincronizado y recuperación ante cortes de red.

**Autoridad:** [plan único C00–C16 y criterios A01–A15](plan-maestro/plan-final-curso-completo.md). **Estado de entregas:** [ejecucion-cierre.json](plan-maestro/ejecucion-cierre.json). **Pruebas/delegación:** [reglas proporcionales](plan-maestro/reglas-de-ejecucion.md). El orden antiguo G0–G8 y sus aprobaciones se sustituyen; sus defectos/resultados permanecen como evidencia.

## Siguiente acción

El usuario interrumpió el chat Sol anterior y pidió **crear otro chat que continúe el cierre**, porque su goal nativa pausada no podía reanudarse. El [encargo actualizado](plan-maestro/encargo-sol-6-1.md) reemplaza las órdenes de conservar el mismo hilo/goal. El nuevo Sol 6.1 debe crear y verificar su goal `active`, registrar sus IDs en la cola y continuar **C02/C04**, conservando C00/C01 cerradas. El goal anterior queda como antecedente pausado, sin declararlo completo.

Astra leyó los dos chats: coordinador `mcp:babf5cf2-8b67-4a78-8791-c531d1496f45` interrumpido y preparación `mcp:aea6fb6d-c88e-46cd-bad9-8d3061a706f4` completada. No hay otros coordinadores/hijos activos al preparar este relevo. Se preservan AUTH candidato `4f07256` y C02 parcial en sus worktrees; rutas, estado y comprobaciones pendientes en el encargo. No reiniciar C00/C01 ni volver a sintetizar sus audios.

**Gasto cero:** Workers/D1 y Zero Trust Free. R2 retirado y renovación cancelada; no reactivarlo. Medios mediante Static Assets autenticados; rechazar operaciones al agotar cuota Free. La alerta de US$0,01 no impide cargos. [Contrato y evidencia](funcionalidades/acceso-y-sincronizacion.md#restricción-de-gasto-cero--2026-10-23).

Cuenta, Access/OTP y D1 preparados; únicamente está publicado un Worker temporal 503. Repositorio privado en origin/main, con SSH y sin despliegue automático. No repetir preparación ni pedir credenciales/correos ya disponibles. La app, API y sincronización aún deben implementarse y verificarse; [relevo de infraestructura](plan-maestro/relevo-preparacion-cloudflare.md).

## Base comprobada y límites

- Sobre `86c353d`: 411 lecciones curriculares +85 repasos (F75/N5142/N4134/N360), 1.678 lemas y 294 patrones; N2/N1 sin producción. Inventario ≠ cobertura pedagógica ni producto terminado.
- Ya existen tablas/generador, grafo/elegibilidad, UI elegida, Session v1, cinco perfiles locales y copias. Entrada canónica `src/main.tsx`; núcleo `src/course/`; perfiles `src/learning/profile-*`; UI `prototipo-ui/`. Los orígenes 5173/5174 guardan datos separados.
- Pendientes: fallos compartidos de contenido/evaluación, completar curso y medios, repaso espaciado, cuentas remotas, sincronización/offline, QA integral y despliegue privado. Las nuevas capacidades de conexión siguen **propuestas**, no implementadas por este cambio documental.
- [RITMO-01](plan-recursos-y-trabajo/README.md#diagnóstico-de-ritmo--ritmo-01-2026-10-23): Vitest duplicaba copias bajo output; validación por dominio recorría todo; pipeline repite cargas. Benchmark 20k: 166,9/150 ms en el diagnóstico, sin atribuirlo a regresión no demostrada.
- [Matriz histórica AU/AG](plan-maestro/auditoria-global-g0-g8.md): localizar hallazgos, sin reejecutar todo. AU-03a/b → C02; AU-03c → C00/C06; AU-04a/b → C07; AU-05a/b → C08; A1 N3 → C09. Ruta y paridad históricas pasan en su ámbito; no cierran el producto entero.

## Cómo continuar sin volver a empezar

Leer la entrada asignada de la cola, [guía de modificaciones](desarrollo/guia-de-modificaciones.md) y ficha pertinente del [mapa de funcionalidades](funcionalidades/README.md). Consultar los volúmenes/IDs necesarios, no todo el temario. Un dueño por archivo/derivado, máximo dos hijos, un commit por pieza cerrada. No abrir otro plan ni pedir de nuevo el alcance de conexión.

El [estado anterior detallado](historial/estado-2026-10-23.md) conserva el relevo histórico y las auditorías. Los ocho informes no seguidos preexistentes se preservan; no borrarlos ni agregarlos indiscriminadamente. El [historial](continuidad-y-orden.md) recibe una línea por cierre; este archivo se mantiene breve.

## Dependencia externa detectada temprano

C04: Cloudflare OAuth disponible; permitidos inicialmente
`capazape@unsa.edu.pe` y `krisrk10@gmail.com`, lista ampliable hasta cinco. Zero Trust Free ya está activado (equipo `wispy-disk-3d8d`); OAuth local consulta
Access pero crear OTP devolvió `auth.forbidden` (1010); el panel autenticado con
GitHub sí permitió comprobar OTP y crear app/política exacta con los dos correos.
D1 `shirube-db` vacío; R2 `shirube-audio` se creó y posteriormente se retiró
por la restricción de gasto cero, sin datos. [Configuración no secreta](../wrangler.jsonc) y
[evidencia/límites](funcionalidades/acceso-y-sincronizacion.md#preparación-de-cuenta--2026-10-23-americalima).
Workers y Zero Trust permanecen en Free. La afirmación anterior de ausencia de
planes de pago era imprecisa para R2: era pago por uso con franquicia gratuita;
su renovación ya está cancelada y no quedan buckets ni bindings R2.
El 2026-10-23, por petición del usuario, se retiraron
`nihongo-app` y `nihongo-db` tras exportar/validar restauración SQLite y guardar
Worker/configuración en `/home/chris/Backups/cloudflare/nihongo-20261023`.
El inventario posterior al retiro fue cero Workers/cero D1; ahora existe el D1
nuevo de Shirube. Solo está desplegado un Worker de preparación (503 vacío),
protegido por Access; previews deshabilitados. Producto/API/sync aún pendientes.

C01 cerrada: API focal con índice global de referencias y ciclos relacionados integrada
(`c4f286d`, `fdcc2d5`), incluido ciclo externo aguas arriba. El baseline con hashes (`ff7c082`) retira la reconstrucción del CLI;
focal exit 0, obsolescencia rechazada. Véase ficha/evidencia para el ámbito;
no se declara mejora de rendimiento de producto. C02 corrige familias y C04
conserva el acceso/API pendiente; la preparación Cloudflare ya terminó y el cierre general continúa en el nuevo coordinador autorizado.
