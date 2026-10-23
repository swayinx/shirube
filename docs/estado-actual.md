# Shirube — estado vigente

**Actualizado:** 2026-10-23. **Situación:** planificación de cierre consolidada; aplicación incompleta. El usuario confirmó acceso privado para hasta cinco personas, PC/tableta/móvil, progreso sincronizado y recuperación ante cortes de red.

**Autoridad:** [plan único C00–C16 y criterios A01–A15](plan-maestro/plan-final-curso-completo.md). **Estado de entregas:** [ejecucion-cierre.json](plan-maestro/ejecucion-cierre.json). **Pruebas/delegación:** [reglas proporcionales](plan-maestro/reglas-de-ejecucion.md). El orden antiguo G0–G8 y sus aprobaciones se sustituyen; sus defectos/resultados permanecen como evidencia.

## Siguiente acción

El coordinador **Sol 6.1** (`mcp:babf5cf2-8b67-4a78-8791-c531d1496f45`) ejecuta el único goal nativo creado para el cierre, sin presupuesto artificial (la interrupción lo dejó `paused`; el usuario ordenó continuar y se retomó la ejecución). **C00/C01 cerradas; C02/C04 en curso**: integración selectiva de candidatos y QA pendiente; verificación focal, tests sin duplicados y preparación reproducible. Base de entrada `075824a`; commits de producto `eedfba5`, `52ddbaf` y preparación/checks `c5f52f4`. Ocho informes ajenos sin seguimiento preservados.

C00 integró selectivamente Enter/foco (`dc1dde1`) y cinco audios (`5d6e3a6`) desde sus worktrees; QA independiente focal aprobada y build UI integrada exit 0; fuentes finales cotejadas por hash. La revisión independiente nueva acreditó Enter, pausa/reanudación, retry, K/かお y dos escuchas D12 consecutivas con finales naturales. H02/H03 tienen QA propia. Ambos candidatos contienen docs antiguas: integrar paths de producto selectivamente. Rutas, manifiestos, evidencia y límites están en el encargo.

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
Access pero no puede crear OTP (`auth.forbidden`, 1010). R2 ya está habilitado; bucket privado pendiente.
Se mantiene el alcance gratuito y no se contrató ningún plan de pago. El 2026-10-23, por petición del usuario, se retiraron
`nihongo-app` y `nihongo-db` tras exportar/validar restauración SQLite y guardar
Worker/configuración en `/home/chris/Backups/cloudflare/nihongo-20261023`.
Inventario API posterior: cero Workers/cero D1. Shirube aún no está desplegada.

C01 cerrada: API focal con índice global de referencias y ciclos relacionados integrada
(`c4f286d`, `fdcc2d5`), incluido ciclo externo aguas arriba. El baseline con hashes (`ff7c082`) retira la reconstrucción del CLI;
focal exit 0, obsolescencia rechazada. Véase ficha/evidencia para el ámbito;
no se declara mejora de rendimiento de producto. C02 corrige familias y C04
implementa acceso/API; un hijo configura Cloudflare en la sesión autorizada.
