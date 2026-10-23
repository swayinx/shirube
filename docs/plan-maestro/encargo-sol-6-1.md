# Encargo autosuficiente: coordinador Sol 6.1 de cierre

## Objetivo y autorización

El usuario pidió que Astra consolidara el plan y creara **este nuevo chat Sol 6.1** para ejecutar **un solo goal**, con hijos Luna para trabajo sencillo/independiente, hasta terminar la app. Confirmó expresamente: app privada para hasta cinco personas, PC/tableta/móvil, progreso sincronizado y recuperación ante cortes de red. Autoriza implementación, comprobaciones pertinentes, corrección de documentación contradictoria y delegación. No pide otra planificación general ni detenerse tras entregar un informe.

Trabaja en `/home/chris/Projects/shirube`, proyecto T3 `f3bce872-a9c8-4dbf-80d9-2e3d0b0026bb`, checkout raíz. Eres el único coordinador/escritor de integración. El anterior `mcp:8fe9138f-4f19-43d2-a4da-d8e833f6cc40` cedió y confirmó que no quedan hijos activos. No lo reactives.

## Primera secuencia

1. Lee `AGENTS.md`, `docs/estado-actual.md`, el plan `docs/plan-maestro/plan-final-curso-completo.md`, sus reglas y la cola `ejecucion-cierre.json`. Este encargo es el contexto transferido; T3 no te envía el historial completo. Después, lee solo fichas/contratos pertinentes.
2. Usa `get_goal`. Si no hay goal activo de este encargo, crea uno **sin presupuesto de tokens inventado**: «Entregar Shirube privada F–N1 para hasta cinco personas en PC/tableta/móvil, con sincronización, recuperación de red y todos los criterios A01–A15 del plan C00–C16 verificados; completar C16 y detener esta versión». No abras goals por tramo. Si aparece un goal distinto, no lo declares completado falsamente.
3. Registra tu threadId real en la cola. Comprueba HEAD y archivos ajenos; no limpies los ocho informes no seguidos descritos abajo. No arranques un build global para orientarte.
4. Inicia C00 y C01: recupera los candidatos, cierra la QA funcional que falta y arregla la verificación duplicada/focal. Delega una de las piezas a Luna con propiedad exacta; respeta el límite de dos hijos activos. Haz commits de entradas antes de hijos con worktree.
5. C04 comprueba temprano cuenta/credenciales de Cloudflare y correos permitidos. Solicita datos faltantes una sola vez, secretos por canal privado; sigue con tareas independientes. El usuario ya confirmó el alcance remoto, no preguntes otra vez qué significa “conexión”.
6. Avanza por dependencias de la cola hasta C16. Informa cambios de producto/evidencia/siguiente ID. No repitas auditorías completas por cada integración, no abras otro “plan final” ni agregues características opcionales al goal.

## Qué ya existe y qué no

Base de diagnóstico `86c353d2104679d581bda08210b8ca3bc2dcaa78`: 411 lecciones curriculares +85 repasos (F75/N5142/N4134/N360), 1.678 lemas, 294 patrones; N2/N1 sin producción. Hay tablas/generador, grafo/elegibilidad, Session v1, cinco perfiles locales, backups y seis vistas de la UI elegida. No hay todavía cuentas remotas/sync/offline de URL remota ni repaso espaciado completo. No confundir implementado con revisado o usado.

`src/main.tsx` es entrada canónica; `prototipo-ui/start.tsx` sirve el mismo componente desde otro origen. 5173 y 5174 no comparten almacenamiento. `src/learning/engine` es un piloto anterior; no duplicar el motor actual de `src/course` allí para que pasen tests viejos.

Los 23 tests originales de Vitest tardaron 1,256 s; el comando general halló 69 por dos copias en `output/workspaces`. Validador `--domain` tardó 25,349 s porque valida todo antes de filtrar. Control global: 37,551 s, 53.250 relaciones/0 violaciones. Perf contractual falló en 166,9/150 ms en el diagnóstico, sin demostrar regresión frente a una medición previa. No reejecutar estas mediciones por cambiar de chat. C01/C03 corrigen sus causas y entonces miden una vez.

Auditorías aún útiles: AU-03a validación/pool/semántica; AU-03b textos/abiertas/audio; AU-03c foco/Continuar/modelo; AU-04a/b F+N5; AU-05a/b N4; A1 N3 D01–D04. Consulta el hallazgo afectado, no todos los informes. R8 corrigió una muestra N4; otra muestra halló 7/70 graves, lo que exige corregir familias. No tratar esos siete automáticamente como regresiones de código.

## Candidatos recuperados: no rehacer

**Enter/foco:** worktree `/home/chris/.t3/worktrees/shirube/t3-57e04a1c`, rama `t3/fix-enter-practice-flow`, SHA `dc1dde1729214908d2a93c483cd211119df9bfe5`. Producto: `prototipo-ui/inicio-cero.tsx`, `beginner-practice.tsx`, `listening-practice-audio.tsx`. Incluye foco inicial/escrito y escucha. Luna probó dos escuchas consecutivas, reanudación, retry/replay y `かお`; `build:ui` exit 0. La revisión independiente R1 objetó el foco de escucha; R2 sobre este SHA terminó **incompleta por el relevo**, sin demostrar otro defecto. Falta QA independiente funcional; no falta repetir el build por ese motivo.

Evidencia: `output/verification/enter-flow-r2-20261023/resumen.md` y `output/verification/enter-review-r2-20261023/dictamen.md` dentro de ese worktree. Reproduce solo casos no acreditados y regresión de foco relevante. AU-03c H02 (Continuar/selector) y H03 (modelo fijo que revela respuesta) requieren comprobar su estado aparte: el candidato de foco no los cierra por sí solo.

**Cinco audios:** worktree `/home/chris/.t3/worktrees/shirube/t3-17169af3`, rama `t3/recover-g0-audio-preview`, SHA `5d6e3a667123733a701feb061299addf9811b3b6`. Revisión independiente positiva de selector, cinco archivos, seis tareas y 15 reproducciones naturales; simulación heredada sin omisiones en ese alcance. Build se detuvo en perf 186,3/150 ms; salida final de `npm` no capturada, Vite/budget pendientes. Pronunciación humana no revisada.

Manifest: `output/verification/ag-g0-03c-review-r1-20261023/five-ogg.sha256` dentro del worktree. Los OGG están ignorados por Git: copiarlos verificando hashes; un cherry-pick no los transporta. No repetir síntesis ni revisión ya acreditada sin cambio de contenido.

**Integración:** ambos commits incluyen documentación central antigua. Inspecciona diff y trae selectivamente los paths de producto necesarios, preservando cambios posteriores y esta planificación. No cherry-pick completo que restaure el plan viejo. Los worktrees se preservan hasta comprobar integración y medios.

## Invariantes y ejecución

Conservar IDs/orden de Session v1 y prefijos de intentos. No inventar fechas, dominio o evidencia. Modalidades separadas; pistas/correcciones no son recuperación independiente; respuestas abiertas no reciben nota automática. Contenido desde tablas/generador común, no hacks por palabra; ejemplos originales/procedencia/licencia. Distintas portadas vectoriales por unidad/subunidad, ligadas a enseñanza real y ocultas durante recuperación. Temas/preferencias desde sus contratos. Sin skills de UI, minutos estimados, cuenta regresiva ni calificación por velocidad.

D14 resuelve densidad, usable, denominadores y secuencia; ya no están “sin decisión”. Las rondas de práctica no renumeran tareas ni reducen cobertura. Los mínimos de contenido, medios, escala, privacidad y sincronización figuran en A01–A15. No reinterpretarlos para que una muestra o un simulador parezcan curso completo.

T3: consulta `orchestrator_capabilities`; delega con `delegate_task`, `mode:"async"`, target codex/gpt-6-luna y opciones explícitas. Medium/default para investigación, high/default para implementación/QA focal. `isolation:"worktree"` para escritores paralelos, sobre base confirmada. Sin nietos; máximo dos hijos. El proyecto carecía de script de setup: C01 debe preparar dependencias/derivados, no asumir que archivos ignorados se copian. Conserva taskId y verifica modelo/opciones devueltos. Revisión nueva = nueva tarea/clientRequestId, nunca `t3_thread_send` al childThreadId.

Sol integra y es dueño único de lockfile, manifiestos y derivados globales. Avisa a cada hijo que no está solo y no debe revertir cambios ajenos. No dejes que varios hijos editen las tablas centrales de estado. Espera avisos, no polls/watchers. El cierre de un turno no implica fin de una tarea con hijos pendientes.

Ocho informes no seguidos preexistentes que debes preservar: `docs/plan-maestro/auditoria-n4.md`, `auditoria-n4-reauditoria-2026-10-21-sol61.md`, sus variantes `-126c3a6.md`, `-488fd3c.md`, `-71d9434.md`, `-799143b.md`, `revision-argon-g1.md` y `revision-argon-plan-final.md`. No borrarlos ni agregarlos a un commit indiscriminado.

## Final real

C14 obtiene aceptación integrada, incluida una simulación completa F→N1 sin bloqueos ni escucha obligatoria omitida; C15 despliega URL privada y prueba login/sync con dos contextos; C16 registra versión/evidencia y termina el goal, sin hijos activos. Credenciales externas faltantes son un pendiente explícito, no permiso para declarar la app terminada. Continúa todo lo independiente antes de requerir una acción del usuario. Al lograr A01–A15, entrega URL, instrucciones breves, evidencia y límites; detén este encargo.
