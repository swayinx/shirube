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
> Objetivo G0 del plan final. Si existe `revision-argon-plan-final.md`, aplica primero todos los hallazgos «bloquea» y «corrige» en documentos de plan, en un commit propio; registra los opcionales como pendientes. G0 es clase L: escribe `docs/plan-maestro/ejecucion-g0.md` (≤ 1 página) antes de implementar.
> 1. Ejecuta el mínimo de F3-T2 §8 que deje `npm run build` en ≤ 204.800 B gzip con esquema 8. Conserva `form`/`reading` síncronos si Inicio/evidencia los consumen y comprueba los 162 IDs históricos con `deepStrictEqual`.
> 2. Levanta VOICEVOX con Docker (`docker run -d --name voicevox -p 127.0.0.1:50021:50021 voicevox/voicevox_engine:cpu-latest`), comprueba `/version`, añade `audioRef` deterministas a las tablas dueñas y genera F+N5 con `npm run generate:audio` de forma reanudable. Comprueba integridad/correspondencia antes de marcar `asset`/`didactic` como `checked`; respeta créditos por voz y `pronunciation: pending` (D5/D12).
> 3. Crea `scripts/simulate-learner.mjs` con fixture sintético identificado. Recorre en `preview` el orden topológico F→N5, responde correctamente, verifica prerrequisitos independientes previos y falla ante toda lección bloqueada. Corrige datos/requisitos comunes, sin excepciones por palabra o unidad y sin reordenar el arreglo histórico `lessons[]`.
> Salida: build ≤ 204.800 B gzip; 162 IDs intactos; audio disponible ≥ 95 % de los 646 lemas F+N5 (resto con motivo); simulador sin bloqueos; estado vigente dice «F+N5 usable en preview, sin revisión nativa». Detente aquí; el fixture no cuenta como `usado` ni `revisado`.

## `G1.1` — Luna, motor de escala y perfil

> [Bloque común]
> Ejecuta G1.1 del plan final (G1-A, G1-B, G1-C, G1-F), clase L. Antes, registra en `docs/plan-maestro/ejecucion-g1.md` un plan de ≤ 1 página para G1.1/G1.2. Mantén las funciones síncronas y Session v1; carga shards completos antes de decodificar perfiles. Actualiza las fichas existentes de carga del curso y perfiles.
> Salida: criterios G1.1 verdes y perfil previo restaurado idéntico. Detente antes de G1.2.

## `G1.2` — Luna, contratos de contenido, medios y UI

> [Bloque común]
> Continúa con G1.2 del plan final (G1-J, G1-D, G1-E, G1-H, G1-I, G1-G; G1-I es M). Actualiza las fichas existentes `carga-del-curso.md`, `perfiles-y-compatibilidad.md`, `contenido-grafo-y-repasos.md` y `audio-de-ensenanza.md`; no crees una ficha por fila. Extiende contratos compartidos y conserva `acceptedAnswers`/Session v1.
> Salida: todos los criterios G1.2 verdes, `npm run build`, `scripts/check-perf.mjs` ≤ 150 ms, muestra de navegación por niveles, escucha y `open-response`. Detente aquí.

## `G2` — Luna, cierre de F + N5

> [Bloque común]
> Objetivo: etapa G2. Aplica primero los hallazgos «bloquea/corrige» de la última revisión Argon si existen. Ejecuta `F3-T3` (≥ 750 lemas, 24 pasajes migrados a la tabla `texts`, 156/156 subtemas N5 enlazados y partes `implemented`), asegura ≥ 36 tareas de escucha N5, audio 100 % (o motivo por clip), simulador verde y muestra de 5 lecciones en navegador. Portadas: no las toques (G8).
> Salida: criterios §6.2 de `fase-2-tareas.md` salvo portadas; estado vigente pasa a «Fase 4 en paralelo: uso real de N5». Detente aquí.

## `G-NIVEL` — Luna, producir un nivel completo (usar con N4, luego N3, N2, N1)

> [Bloque común]
> Objetivo: etapa del nivel **{NIVEL}** del plan final (§3, tabla de dimensionamiento). Aplica primero los hallazgos «bloquea/corrige» de la última auditoría Argon y las entradas bloqueantes de `docs/plan-maestro/bitacora-uso.md`.
> 1. Escribe `docs/plan-maestro/alcance-{nivel}.md` (≤ 1 página): capítulos de `temario-02-n5-n4.md` / `temario-03-n3.md` / `temario-04-n2-n1.md` → dominios en orden de prerrequisitos y utilidad, con lemas, kanji, patrones, pasajes y escucha objetivo por dominio, calculados desde `scripts/build-lexicon-pool.mjs`. Incluye los IDs `T` y campos de `temario-05-campos-tematicos.md` que correspondan.
> 2. Trabaja un tramo de 3–4 dominios por chat. En cada dominio: tablas `src/content/lexicon`, `grammar` y `texts` → generar → `validate-content-batches.mjs --domain {DOMINIO}` → `simulate-learner.mjs --level {NIVEL}` con snapshot sintético de niveles previos ya completados → commit y una línea en continuidad. Tamaños según D13. No escribas código por lote; si falta una capacidad, regístrala como bloqueo.
> 3. Cierre del nivel: todos los IDs editoriales del nivel con disposición; métricas dentro de ±10 % del presupuesto o desvío explicado; simulador completo F→{NIVEL} sin bloqueos; muestra de ≈ 5 lecciones en navegador; `build:ui` y `npm run build` verdes.
> Si el contexto se agota, cierra el commit y actualiza el estado. Retoma el siguiente tramo en otro chat; detente al terminar cada tramo y al cerrar el nivel.

## `R-GATE` — Argon, revisión de capacidades tras G1 (solo lectura)

> Revisa el diff `git diff <commit-inicio-G1.1>..HEAD` y `docs/plan-maestro/ejecucion-g1.md` contra G1.1/G1.2 y los invariantes de `AGENTS.md`. Prioriza: integridad de perfiles, orden/IDs, métricas reproducibles, currículo no enseñado y accesibilidad. Entrega `docs/plan-maestro/revision-argon-g1.md`: gravedad, evidencia y cambio exacto. No edites código.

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
