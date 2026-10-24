# Reglas de ejecución del cierre C00–C16

Vigentes desde 2026-10-23. Complementan el [plan único](plan-final-curso-completo.md); reemplazan el antiguo encadenamiento G0–G8/Argon y los prompts por fase. No sustituyen invariantes de datos, enseñanza, licencia o accesibilidad.

## 1. Contexto mínimo y autoridad

1. Leer `docs/estado-actual.md` y la entrada asignada de `ejecucion-cierre.json`.
2. Consultar la ficha de funcionalidad y los archivos/contratos que se van a cambiar. Leer solo los apartados aplicables del plan, decisiones o informes históricos.
3. Fijar antes de editar: salida observable, archivos propios, dependencia satisfecha y verificación relevante. No pedir al usuario otra aprobación para una tarea ya incluida en C00–C16.

D14/plan prevalecen sobre secuencias antiguas. `docs/continuidad-y-orden.md`, auditorías AU/AG y documentos retirados son memoria/evidencia: sus frases “no abrir etapa”, “sin decisión”, “requiere Argon” o “pendiente de definir” no reactivan bloqueos sustituidos. Los defectos técnicos que documenten sí deben resolverse. El temario no se vuelve a investigar desde cero; usar índices/IDs y tablas dueñas.

## 2. Verificación proporcional

| Cambio | Comprobación mínima | Cuándo ampliar |
|---|---|---|
| S documental, enlace, aclaración sin contrato de ejecución nuevo | Diff, enlaces modificados y consistencia del dato citado. Sin tests/build. | Si cambia alcance/dependencias, revisar DAG y cobertura de criterios una vez. |
| S de código localizado | Reproducir el defecto concreto; test existente o prueba focal; typecheck del área si aplica. | Cambió un contrato compartido o aparecen efectos fuera del área. No crear un test que solo copie la implementación. |
| M de datos/tramo | Esquema y referencias del tramo + cierre de dependencias por IDs; generar solo lo afectado; muestras editoriales de §3; comprobar prefijos/IDs si toca datos publicados. | Cierre de nivel: métricas y control global del nivel una vez. |
| M de UI/estilos | Navegación real del flujo tocado, entrada/viewport pertinente; `npm run check:themes` al tocar estilos; `npm run build:ui` una vez en la revisión integrada. | Componentes compartidos, foco/IME, responsive o estado de perfil/red afectan varias vistas. |
| L de motor, almacenamiento o conexión | Pruebas de contrato y regresión del área: elegibilidad/evidencia, Session/backup, autorización/sync/offline según cambio. Benchmark solo si toca ruta de rendimiento/datos relevantes. | Integración entre esas áreas; entonces comprobar sus uniones, no todo el curso a cada commit. |
| C14 de release | Una preparación reproducible, todos los controles pertinentes sobre ese artefacto, build final, presupuesto/rendimiento, navegación integrada y una simulación F→N1 completa sin bloqueos ni escucha obligatoria omitida. | Si un fallo obliga a cambiar entradas, repetir controles afectados; la pasada final debe corresponder al artefacto entregado. |

No ejecutar simultáneamente builds/generadores sobre el mismo checkout o manifiesto. Mientras C01 simplifica el pipeline, conservar los comandos existentes y reconocer su alcance real: `validate-content-batches --domain` actualmente carga todo; `build:ui` también valida contenido y medios. No encadenar además manualmente cada control que ya ejecuta el build. Tras C01, documentar comandos nuevos efectivos en la ficha; este plan no afirma que ya existan.

C01 excluye `output/**`, copias de workspaces y derivados de Vitest **sin quitar pruebas originales**. El validador focal lee/valida el dominio y las referencias necesarias desde un índice; JSON ilegible nunca desaparece del inventario ni permite un “todo correcto”. Un chequeo integral sigue detectando corrupción fuera del ámbito focal. La optimización de cargas conserva el orden generar → validar → compilar y no usa caché obsoleta como evidencia.

Una comprobación pasada se reutiliza si sus fuentes, contratos, derivados, entorno relevante y condiciones no cambiaron. Registrar comando, exit, fecha, SHA, ámbito y cuando haga falta hash de entradas/artefactos. Un commit solo documental no invalida UI ni perf. No reejecutar para obtener otra medición verde; un fallo de performance requiere causa, entorno y comparación. El benchmark de 1.400 lecciones no puede fallar solo porque el catálogo real supera 1.400 ni truncarlo para aprobar: separar fixture contractual de medición real.

## 3. Muestras y defectos

- **Validación mecánica:** todas las filas afectadas, IDs/referencias/prerrequisitos, fuentes, medios exigibles y reglas de respuesta. Una muestra no reemplaza validación estructural completa del tramo.
- **Tramo nuevo:** muestra reproducible de 24 casos: 8 léxicos, 8 gramaticales, 4 de lectura/producción y 4 de escucha. Si hay menos casos en una familia, revisar todos y redistribuir a otra; no inventar 24 casos distintos. Repartir por dominio, modalidad y forma de ejercicio; incluir la primera aplicación útil desbloqueada.
- **Cierre de nivel:** una muestra independiente de 70 casos estratificados, incluidos casos fuera de la muestra usada para corregir. Si el conjunto tiene menos de 70, revisar todos. Conservar semilla/IDs y criterios, no cambiar la muestra para ocultar fallos. F/N5 se revisan juntos; N4, N3, N2 y N1 por separado.
- **Aceptación editorial:** cero fallos graves en la muestra. Grave: enseña una lectura/sentido/estructura incorrecta, rechaza respuesta válida prevista, filtra la respuesta al medir recuperación, exige algo no presentado o inventa evidencia/cobertura. Un fallo obliga a identificar y corregir la familia en todo el ámbito afectado, no solo la frase seleccionada.
- **Regresión:** conservar casos conocidos como pruebas de la regla común cuando sean relevantes; no mantener cientos de tests por palabra. Tras corregir, repetir casos fallidos y una muestra no vista de la familia afectada, no reauditar áreas inmutables.
- **Severidad de producto:** P0 = pérdida de datos/acceso indebido; P1 = bloqueo de flujo esencial, fallo grave de enseñanza o requisito A incumplido; P2 = defecto menor con alternativa razonable que no incumple A. C14 exige cero P0/P1. No rebajar severidad para cerrar.

Máximo dos rondas del mismo enfoque. Si sigue fallando, Sol toma la causa concreta y cambia la implementación/contrato responsable dentro de la misma entrega. No se decreta aceptación por agotar rondas, ni se lanza otra auditoría general. El nuevo diagnóstico declara qué evidencia anterior sigue válida.

Para AU-03a/03b/03c, AU-04a/b, AU-05a/b y A1, consultar el hallazgo específico y la respuesta previa. Ya hay reauditorías R1–R8: no repetirlas enteras. Un dictamen “incompleto” por interrupción o timeout conserva sus pruebas realizadas y solo deja pendiente el tramo no ejecutado.

## 4. Matriz de comprobación de producto

| Contrato | Casos que deben existir al cerrar; ejecutar cuando su área cambia |
|---|---|
| Selección/grafo | Prerrequisito por modalidad, proveedor alternativo, ciclo real, primera aplicación disponible, consulta sin intentos, desempate por política y unidad ya completada. Reutilizar censo 53.250 vínculos/0 violaciones mientras sus entradas no cambien. |
| Evaluación/memoria | Respuesta válida/rechazada, pistas/corrección, modelo oculto, tarea abierta no calificada, audio no reproducido/completo, replay, vencimientos con reloj controlado y reconstrucción tras sincronizar. |
| Datos | Session v1/prefijos, importación dos veces, backup/restauración, corrupción/rescate, cinco perfiles y límite, dos pestañas CAS; 20k intentos con identidad estable. |
| Privacidad | No login, token inválido/expirado/audiencia incorrecta, identidad permitida/revocada, sexta cuenta, ID ajeno, medio/ruta alternativa, caché después de cambio de cuenta. |
| Red/sync | Offline antes/después de enviar, respuesta perdida tras commit remoto, doble envío, dos clientes offline, conflicto de ID/payload, orden/reloj, recarga con outbox pendiente, login caducado, actualizaciones de curso y paginación. |
| UI | Las seis vistas; 320/390/768/1024/1440 px según formato; ambas orientaciones de tableta; zoom 200 % y reflow a 400 % en escritorio, contenido/acciones accesibles. Chromium/Firefox/WebKit reales en automatización; registrar versión y límites. |
| Entrada | Tab/Shift+Tab/Enter/Escape, foco tras feedback/reanudación, composición IME, romaji/kana/lectura latina, pegar/editar/vacío, mouse y tacto; teclado virtual/físico cuando haya dispositivo. No afirmar prueba física con eventos sintéticos. |
| Medios/carga | Integridad/hash, refs/transcripciones, reproducción natural del clip y ocultación del modelo; denominadores completos, portadas semánticas distintas, lazy-load y presupuesto real. |

Los fallos de infraestructura se reportan con error literal. En navegador T3: consultar estado/abrir preview; dos fallos del mismo paso permiten fallback según herramientas disponibles. No gastar rondas de producto en un preview roto. Si falta un navegador, instalar/usar el entorno autorizado y documentar dependencia; no declarar “compatible” solo porque no se ejecutó.

## 5. Orquestación, integración y progreso

Un coordinador Sol 6.1; máximo dos hijos Luna activos, sin nietos. Orden expresa del usuario 2026-10-24: las nuevas tareas hijas usan `gpt-6-luna` con `target.options={reasoningEffort:"max",serviceTier:"default"}`, comprobadas en la respuesta real. Conservar el trabajo de hijos iniciados antes, sin reiniciarlos para cambiar esfuerzo. Sol mantiene high/default y resuelve integraciones/contratos y bloqueos críticos. Tareas cortas/dependientes se resuelven en el coordinador.

Cada prompt hijo es autosuficiente: ID, objetivo, base SHA, archivos propios, contexto mínimo, invariantes, comando de aceptación, salida esperada y prohibiciones específicas. Avisar que comparte proyecto con otros y no debe revertir sus cambios. El hijo devuelve commit, paths, resultado/exit, evidencias y límites. No modifica estado/planes/catálogos globales si no se le asignaron.

Para implementación paralela: commit de entradas antes de delegar, `delegate_task` con `isolation:"worktree"`, modelo/opciones explícitos. T3 enlaza el workspace; no pedir que lo creen con shell. El proyecto no tenía script de setup el 2026-10-23: C01 debe preparar dependencias y derivados necesarios de forma reproducible. Audio ignorado por Git no aparece por arte de magia en el worktree: copiar solo los archivos requeridos verificando manifest/hash o generar en destino. No compartir carpetas de salida mutables entre hijos.

Sol es único dueño de integración, archivos generados globales, lockfile y docs centrales salvo cesión explícita. Integrar paths propios, resolver conflictos preservando cambios ajenos, generar derivados una vez. Revisar alcance antes de cherry-pick: los candidatos heredados contienen docs antiguas y requieren integración selectiva.

Guardar taskId/modelo/base/owner/evidencia en la cola. Esperar notificación de finalización, sin monitores ni sondeos periódicos. Consultar `task_status` cuando el resultado sea necesario o el estado dudoso. Una revisión nueva usa `delegate_task` y clientRequestId nuevo con hallazgos/respuestas previas; no reutilizar childThreadId. `parent_not_active`: revisar estado real y comunicar el bloqueo, no repetir a ciegas. `t3_thread_launch` solo para conversaciones superiores pedidas expresamente; el coordinador ya es una.

El objetivo nativo permanece único: primero `get_goal`; crear solo si no existe uno activo para este encargo; no declarar completo por agotar turno, contexto o presupuesto. Ante dependencia externa, avanzar lo independiente y aplicar las reglas reales de bloqueo del proveedor. No crear cron, watcher ni goals por tramo. Al terminar cada pieza, commit; en cada actualización, producto cambiado + evidencia pertinente + siguiente ID, sin recontar todo el historial.

## 6. Documentación que se actualiza

- Cola JSON: estado de entrega/tramo, dueño, taskId, commit y evidencia. Estados `pending`, `in_progress`, `blocked`, `done`; bloqueo con motivo y acción externa, nunca un falso `done`.
- Ficha existente: contrato/archivos/evidencia/límites de la capacidad modificada. No ficha nueva por typo ni reporte ceremonial por tarea S.
- Estado actual: siguiente acción y enlaces; conservarlo breve, sin copiar tablas de auditoría.
- Historial: una línea por entrega/tramo cerrado, con enlace. Los conteos proceden de script y llevan fecha/alcance.

C16 usa estos registros y una evidencia final por A01–A15. No crea “plan final 2”, no vuelve a abrir decisiones cerradas y no agrega funciones opcionales al goal.
