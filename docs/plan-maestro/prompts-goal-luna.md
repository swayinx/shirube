# Prompts para ejecutar el plan final (Luna xhigh y Argon en T3code)

Pega cada prompt como **primer mensaje de un chat nuevo**. Si T3code ofrece modo goal u objetivo persistente, actívalo con el mismo texto; si no, el prompt ya trae su condición de parada. Orden y momento: [plan final §7](plan-final-curso-completo.md#7-operación-qué-chat-cuándo-y-dónde).

## Bloque común (va incluido al principio de cada prompt de Luna)

> Repositorio: `/home/chris/Projects/shirube`. Responde en español.
> Lee primero, en este orden y nada más al empezar: `AGENTS.md`, `docs/estado-actual.md`, `docs/plan-maestro/plan-final-curso-completo.md`, `docs/plan-maestro/reglas-de-ejecucion.md` y las decisiones citadas de `docs/plan-maestro/decisiones.md` (D1–D13). Busca por ID con `grep`; no releas el historial completo.
> Reglas: contenido solo en `src/content/` (tablas) y regenerar derivados con sus scripts; IDs append-only; Session v1 intacta; nunca declarar `revisado` ni audio «aprobado»; ejemplos originales; cero datos CEJC/BCCWJ; cero afirmaciones de lista oficial JLPT; sin minutos ni cronómetros en la UI; atajos compatibles con IME. Clasifica cada tarea S/M/L y verifica en proporción. Commit al cerrar cada tarea o lote (un tema por commit). Un lote = una línea en `docs/continuidad-y-orden.md` con la salida de `node scripts/metrics.mjs`. Actualiza `docs/estado-actual.md` solo si cambia el paso o un pendiente (< 100 líneas).
> Para: si el mismo arreglo falla dos veces, escribe el bloqueo en `docs/estado-actual.md`, haz commit y detente. Pregunta al usuario solo si hay que borrar datos/historial o hay una licencia dudosa.
> Al terminar la etapa: responde con qué cambió, qué comprobaste (comandos y resultados) y qué queda pendiente.

## `R-PLAN` — Argon, revisión del plan (solo lectura)

> Revisa críticamente como arquitecto escéptico `docs/plan-maestro/plan-final-curso-completo.md`, `docs/plan-maestro/decisiones.md` (D9–D13) y `docs/plan-maestro/prompts-goal-luna.md`, contrastándolos con `AGENTS.md`, `docs/estado-actual.md` y el código citado. Busca: decisiones sin evidencia, licencias mal leídas, riesgos de pérdida de datos de perfil, dependencias ocultas entre G0–G8, criterios no medibles, tareas mal clasificadas y pasos que añaden proceso sin acelerar. Para cada hallazgo: gravedad (bloquea / corrige / opcional), evidencia (ruta y línea), cambio exacto propuesto. No edites nada salvo crear `docs/plan-maestro/revision-argon-plan-final.md` con la lista.

## `G0` — Luna, desbloqueo inmediato de F + N5

> [Bloque común]
> Objetivo: etapa G0 del plan final. Si existe `docs/plan-maestro/revision-argon-plan-final.md`, aplica primero sus hallazgos «bloquea» y «corrige» en los documentos de plan (commit propio) y registra los «opcional» como pendientes.
> 1. Devuelve `npm run build` a verde: entrada ≤ 204.800 B gzip con las compactaciones mínimas de `F3-T2` (`docs/plan-maestro/fase-2-tareas.md` §8). Conserva los 162 IDs históricos (`deepStrictEqual`).
> 2. Levanta VOICEVOX con Docker (`docker run -d --name voicevox -p 127.0.0.1:50021:50021 voicevox/voicevox_engine:cpu-latest`), comprueba `/version` y genera el audio de F + N5 con `npm run generate:audio` de forma reanudable. Respeta D5 y D12 (créditos por voz, `pronunciation: pending`).
> 3. Crea `scripts/simulate-learner.mjs` (fixture sintético etiquetado como tal): recorre la ruta en `preview` respondiendo correctamente y falla si alguna lección queda bloqueada. Corrige la causa de cualquier bloqueo (p. ej. D01) en datos o requisitos, sin excepciones por palabra ni por unidad.
> Salida: build verde; audio F+N5 ≥ 95 % `available`; simulador F→N5 sin bloqueos; estado vigente dice «F+N5 usable en preview, sin revisión nativa». Detente aquí.

## `G1` — Luna, capacidades de escala

> [Bloque común]
> Objetivo: etapa G1 del plan final, filas G1-A a G1-J con sus criterios exactos. Todas son clase L: escribe antes un plan de ≤ 1 página en `docs/plan-maestro/ejecucion-g1.md`; actualiza la ficha de funcionalidad de cada capacidad en `docs/funcionalidades/`. No reescribas el motor ni la UI: extiende los contratos existentes (`catalog-runtime`, `lesson-payload-contract`, `review-policy.json`, `media.ts`, `beginner-practice.tsx`, vista de recorrido). Orden recomendado: A → B → C → J → D → H → I → E → F → G. Tras A y C, prueba que un perfil exportado antes de G1 se restaura idéntico.
> Salida: todos los criterios G1 verdes, `npm run build` verde, `scripts/check-perf.mjs` ≤ 150 ms, muestra en navegador de recorrido por niveles, una lección de escucha y una `open-response`. Detente aquí.

## `G2` — Luna, cierre de F + N5

> [Bloque común]
> Objetivo: etapa G2. Aplica primero los hallazgos «bloquea/corrige» de la última revisión Argon si existen. Ejecuta `F3-T3` (≥ 750 lemas, 24 pasajes migrados a la tabla `texts`, 156/156 subtemas N5 enlazados y partes `implemented`), asegura ≥ 36 tareas de escucha N5, audio 100 % (o motivo por clip), simulador verde y muestra de 5 lecciones en navegador. Portadas: no las toques (G8).
> Salida: criterios §6.2 de `fase-2-tareas.md` salvo portadas; estado vigente pasa a «Fase 4 en paralelo: uso real de N5». Detente aquí.

## `G-NIVEL` — Luna, producir un nivel completo (usar con N4, luego N3, N2, N1)

> [Bloque común]
> Objetivo: etapa del nivel **{NIVEL}** del plan final (§3, tabla de dimensionamiento). Aplica primero los hallazgos «bloquea/corrige» de la última auditoría Argon y las entradas bloqueantes de `docs/plan-maestro/bitacora-uso.md`.
> 1. Escribe `docs/plan-maestro/alcance-{nivel}.md` (≤ 1 página): capítulos de `temario-02-n5-n4.md` / `temario-03-n3.md` / `temario-04-n2-n1.md` → dominios en orden de prerrequisitos y utilidad, con lemas, kanji, patrones, pasajes y escucha objetivo por dominio, calculados desde `scripts/build-lexicon-pool.mjs`. Incluye los IDs `T` y campos de `temario-05-campos-tematicos.md` que correspondan.
> 2. Por cada dominio, en orden: tablas `src/content/lexicon`, `grammar` y `texts` → `build-content-batches` → `validate-content-batches` → audio → simulador → commit → una línea en continuidad. Tamaños según D13. No escribas código por lote; si falta una capacidad, para y regístrala como bloqueo.
> 3. Cierre del nivel: todos los IDs editoriales del nivel con disposición; métricas del nivel dentro de ±10 % del presupuesto o desvío explicado; simulador desde F hasta el final del nivel sin bloqueos; muestra de ≈ 5 lecciones en navegador; `npm run build` verde.
> Si el contexto del chat se agota, deja el estado en `docs/estado-actual.md` y un commit; el siguiente chat con este mismo prompt continúa desde ahí. Detente al cerrar el nivel.

## `R-GATE` — Argon, revisión de capacidades tras G1 (solo lectura)

> Revisa el diff `git diff <commit-inicio-G1>..HEAD` y `docs/plan-maestro/ejecucion-g1.md` contra los criterios G1-A a G1-J del plan final y los invariantes de `AGENTS.md`. Prioriza: riesgo de pérdida o corrupción de perfiles, cambios silenciosos en Session v1 o IDs, métricas de peso/rendimiento no reproducibles, evaluadores que acepten respuestas no enseñadas y accesibilidad de teclado/foco. Entrega `docs/plan-maestro/revision-argon-g1.md`: gravedad, evidencia (ruta:línea), cambio exacto. No edites código.

## `R-CONTENIDO` — Argon, auditoría de muestra de un nivel (solo lectura)

> Audita como docente de japonés una muestra aleatoria del nivel {NIVEL}: 60 filas de `src/content/lexicon` y `grammar` (de dominios distintos) y 10 entradas de `src/content/texts`. Usa `node -e` o lectura directa para muestrear con semilla fija y anota la semilla. Marca errores de lectura, sentido, registro, partícula, naturalidad del ejemplo, ambigüedad en respuestas aceptadas, orden pedagógico y duplicados. Entrega `docs/plan-maestro/auditoria-{nivel}.md` con tabla fila → problema → corrección → gravedad, el porcentaje de errores graves y qué filas requieren hablante nativo. No edites tablas. No cuenta como estado `revisado`.

## `G7` — Luna, integración final

> [Bloque común]
> Objetivo: etapa G7. Recorrido simulado F → N1 completo; cola diaria y repaso global con todo el catálogo; Mi aprendizaje con todos los niveles; backup/restauración de un perfil de 20.000 intentos; `npm run build`; muestra en navegador por nivel (≈ 3 lecciones + repaso, claro/oscuro, teclado). Comprueba los criterios de salida global §5 (salvo portadas) con `metrics.mjs` y deja el estado vigente en «curso completo usable; pendientes: portadas (G8), revisión nativa, mejoras del usuario». Detente aquí.

## `G8` — Luna, portadas tipográficas

> [Bloque común]
> Objetivo: etapa G8 = `F3-T1` extendido a todas las unidades y lecciones F–N1 según D8 (láminas tipográficas/caligráficas con caracteres, palabras o patrones reales de cada unidad, KanjiVG con procedencia, cero clipart). 100 % asignadas, `check:covers` y `check:media` verdes, hoja de contacto en `output/cover-sheets/` inspeccionada en claro y oscuro. Detente aquí.

## `RESCATE` — Opus, desbloqueo (solo si una etapa falla dos veces)

> Lee `AGENTS.md`, `docs/estado-actual.md` (sección del bloqueo), `docs/plan-maestro/plan-final-curso-completo.md` y los archivos citados en el bloqueo. Diagnostica la causa con evidencia y entrega un plan de desbloqueo de ≤ 1 página con tareas S/M/L, archivos y criterio de aceptación en `docs/plan-maestro/rescate-<fecha>.md`. No escribas código.
