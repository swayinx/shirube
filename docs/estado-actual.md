# Shirube — estado vigente

**Actualizado:** 2026-10-23. **Situación:** ejecución pausada expresamente por el usuario; aplicación incompleta. El usuario confirmó acceso privado para hasta cinco personas, PC/tableta/móvil, progreso sincronizado y recuperación ante cortes de red.

**Autoridad:** [plan único C00–C16 y criterios A01–A15](plan-maestro/plan-final-curso-completo.md). **Estado de entregas:** [ejecucion-cierre.json](plan-maestro/ejecucion-cierre.json). **Pruebas/delegación:** [reglas proporcionales](plan-maestro/reglas-de-ejecucion.md). El orden antiguo G0–G8 y sus aprobaciones se sustituyen; sus defectos/resultados permanecen como evidencia.

## Siguiente acción

**Cierre general pausado, 2026-10-23.** C00/C01 están cerradas; C02/C04 siguen
incompletas y los hijos están detenidos. No continuar el cierre general hasta
nueva orden. El usuario activó exclusivamente la preparación Cloudflare con
«preparar cloudfare»: D1, Access/OTP y hosting de preparación comprobados.
El usuario confirmó PIN y mostró el 503 previsto; ninguna app curricular publicada.
[Encargo y avance](plan-maestro/relevo-preparacion-cloudflare.md).

**Gasto cero, ampliación expresa:** R2 retirado (bucket vacío eliminado y binding
quitado); renovación cancelada para 2026-11-23. Mantener Workers/D1 y Zero Trust
Free, medios previstos en Static Assets autenticados. La alerta de US$0,01 no
es un tope de cargos. [Comprobaciones y límites](funcionalidades/acceso-y-sincronizacion.md#restricción-de-gasto-cero--2026-10-23).

Código subido al repositorio privado [swayinx/shirube](https://github.com/swayinx/shirube),
con README, licencia de uso privado y avisos de terceros. SSH disponible y
`main` enlazada a `origin/main`; no hay despliegue automático. Esto no reanuda
el cierre ni sustituye el Worker 503 por la aplicación.

La goal nativa única permanece `paused`. No crear otra goal ni llamar
terminado al producto. El relevo distingue la configuración de cuenta del
cierre curricular/general, que seguirá en el chat original cuando se reanude.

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
conserva el acceso/API pendiente; la preparación Cloudflare se limita al chat
autorizado, con el cierre general pausado.
