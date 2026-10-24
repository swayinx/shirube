# Shirube — estado vigente

**Actualizado:** 2026-10-24. **Situación:** coordinador vigente; última lectura nativa del goal: `usageLimited`; C00/C01 cerradas, aplicación incompleta. El usuario confirmó acceso privado para hasta cinco personas, PC/tableta/móvil, progreso sincronizado y recuperación ante cortes de red.

**Autoridad:** [plan único C00–C16 y criterios A01–A15](plan-maestro/plan-final-curso-completo.md). **Estado de entregas:** [ejecucion-cierre.json](plan-maestro/ejecucion-cierre.json). **Pruebas/delegación:** [reglas proporcionales](plan-maestro/reglas-de-ejecucion.md). El orden antiguo G0–G8 y sus aprobaciones se sustituyen; sus defectos/resultados permanecen como evidencia.

## Siguiente acción

Coordinador T3 `mcp:6bac7807-f705-4e5f-b2a7-b532529035ca`, Sol 6.1 high/default. `get_goal` confirmó inicialmente `active`; la última lectura del 2026-10-24 devuelve exactamente `usageLimited` e identificador nativo `01a16bfa-6d7b-77a0-a671-f6dd314be3a3` (campo `threadId`; la herramienta no devuelve `goalId` separado). Relevo y límite nativo registrados en la cola; el goal anterior se conserva pausado como antecedente.

**C04 de implementación/preparación cerrada localmente**: AUTH/API D1 y Static Assets, 26 pruebas, revisión estática y dry-run; continúa **C02**: abiertas históricas sin nota, compuerta auditiva y rondas D14 integradas/verificadas. C02 tiene integrados resolución/aliases, proveedores de textos, densidad, cobertura estructural y migración docente; C02 queda cerrada en contratos y muestras con 91 pruebas, build UI y compatibilidad histórica; no certifica semántica/medios completos. C03 queda cerrada localmente: FSRS/selección, 109 pruebas, backup de 20k y partes compiladas dentro de A13. Sigue C05 (sync/offline) y C07 (reparación curricular F/N5), conservando C04 local cerrada. La migración/despliegue y los dos contextos reales siguen en C15; la URL publicada conserva el 503. C00/C01 cerradas; no repetir preparación Cloudflare/GitHub ni los audios integrados. [Encargo](plan-maestro/encargo-sol-6-1.md).

**Gasto cero:** Workers/D1 y Zero Trust Free. R2 retirado y renovación cancelada; no reactivarlo. Medios mediante Static Assets autenticados; rechazar operaciones al agotar cuota Free. La alerta de US$0,01 no impide cargos. [Contrato y evidencia](funcionalidades/acceso-y-sincronizacion.md#restricción-de-gasto-cero--2026-10-23).

Cuenta, Access/OTP y D1 preparados; únicamente está publicado un Worker temporal 503. Repositorio privado en origin/main, con SSH y sin despliegue automático. No repetir preparación ni pedir credenciales/correos ya disponibles. AUTH/API y sync/offline tienen implementación y pruebas locales; resta completar revisión y aceptación integrada/remota; [relevo de infraestructura](plan-maestro/relevo-preparacion-cloudflare.md).

**Corte conservado:** `f73e0c5` integra UI/caché privada y QA local de C05; reintentos pendientes por tres tests con timeout. C07 compactas (`d543ee6`) y motivos auditivos (`4152870`) recuperados en el árbol, con checks focales y derivados pendientes. El hijo F08 falló por límite de uso del proveedor. Respaldo/hash del diff y candidatos: `output/verification/usage-limited-20261024/state.json`. No se declara goal active ni completa.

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
