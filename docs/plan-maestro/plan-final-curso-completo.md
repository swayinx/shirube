# Plan final: Shirube completo y usable (F + N5–N1)

**Fecha:** 2026-10-20 · **Corte de partida:** `26d5584` · **Estado:** plan aprobado por el usuario; sustituye la meta «N5 primero» del [plan maestro](README.md) (ver [D9](decisiones.md#d9--alcance-global-f-n1-y-orden-de-trabajo-decisión-del-usuario-2026-10-20)).
**Ejecuta:** worker GPT «Luna xhigh» en T3code. **Revisa:** Gemini Argon (solo lectura, en puertas). **Prompts listos:** [prompts-goal-luna.md](prompts-goal-luna.md).

## 0. Meta y reglas que no cambian

**Meta final:** una persona abre Shirube y estudia de Fundamentos a N1 sin huecos: kana, kanji en palabras, vocabulario, gramática, lectura, escucha con audio, producción escrita y repaso, con la UI conectada. Las portadas tipográficas se hacen **al final** (G8). Después solo quedan mejoras pequeñas del usuario.

Se mantienen sin excepción: invariantes de `AGENTS.md`, Session v1 y IDs append-only, contenido solo en tablas (`src/content/`), estados honestos (`generado → validado → revisado → usado`), audio TTS marcado «sin revisión nativa», cero datos CEJC/BCCWJ en el repo, cero afirmaciones de «lista oficial JLPT», sin minutos ni cronómetros en la UI.

**Lo que «usable» significa aquí:** `validado` + recorrido simulado sin bloqueos + audio disponible + QA por muestra. **No** significa `revisado`: no hay hablante nativo (D6). El porcentaje revisado seguirá en 0 % y la UI lo dice.

## 1. Punto de partida (hechos medidos, `node scripts/metrics.mjs`, 2026-10-20)

| Métrica | Valor | Comentario |
|---|---:|---|
| Lemas únicos | 646 (613 N5) | Meta N5: ≥ 750 |
| Kanji N5 en palabras | 84/84 | Cumplido |
| Patrones | 170 (153 N5) | Cumplido para N5 |
| Lecciones / repasos | 219 / 69 | F + D01–D12 |
| Tareas independientes | 4.683 | — |
| Audio disponible | 0 % (0/646) | VOICEVOX no corría; Docker sí está instalado |
| Portadas | 244/285, con clipart | Se rehacen en G8 |
| Entrada gzip | 301.301 / 204.800 | `npm run build` falla en `check-budget` |
| N4 / N3 / N2 / N1 | 1 unidad / 0 / 0 / 0 | Temario: 40 / 45 / 54 / 52 capítulos |
| Pool léxico local (OpenJLPT, CC BY-SA 4.0) | N5 497 · N4 481 · N3 1.350 · N2 1.224 · N1 1.961 | Solo palabras con kanji; bandas comunitarias, no oficiales. JMdict NG completo (11 MB) disponible para kana/préstamos |

## 2. Por qué hace falta una etapa de capacidades antes de producir N4–N1

Con el modelo actual cada dominio añade ≈ 2–4 KiB gzip al índice **inicial** y los repasos/rutas recorren listas con `find` anidados. A ≈ 10.000 lemas, ≈ 1.400 lecciones y ≈ 50.000 tareas eso rompe el peso, el rendimiento y el almacenamiento del perfil. Tampoco existen contratos para pasajes de lectura largos, diálogos de escucha con varias voces ni producción abierta usable sin revisor. Se resuelve **una vez** (G1) y después cada nivel es solo datos.

## 3. Etapas

Cada etapa = **un chat nuevo de Luna** con su prompt de [prompts-goal-luna.md](prompts-goal-luna.md). No se abre la siguiente sin cumplir la salida. Entre etapas, una revisión Argon de solo lectura (§7).

### G0 — Desbloqueo inmediato de F + N5 (M)

1. `F3-T2` adaptado: bajar la entrada a ≤ 204.800 B gzip con las compactaciones medidas (ítems diferidos sin `form/reading`, quinteto de tareas por descriptor, `media-runtime` sin `sha256`/notas, `teaching-index` con índices). Si G1 lo resuelve mejor, se hace solo lo mínimo para que `npm run build` vuelva a verde.
2. Levantar VOICEVOX con Docker (`voicevox/voicevox_engine:cpu-latest`, puerto 50021) y generar audio de F + N5 (palabras, ejemplos, estímulos de escucha) con `npm run generate:audio`, reanudable.
3. Verificar con un **aprendiz simulado** (`scripts/simulate-learner.mjs`, nuevo, fixture sintético) que en `preview` se puede recorrer F → N5 en orden sin bloqueo: «D01 bloqueada por prerequisitos/draft» debe desaparecer o explicarse con un requisito real alcanzable.

**Salida G0:** `npm run build` verde; audio F+N5 ≥ 95 % `available` (el resto con motivo); el simulador completa todas las lecciones F+N5 sin bloqueos; el usuario empieza a estudiar (Fase 4 en paralelo, `docs/plan-maestro/bitacora-uso.md`).

### G1 — Capacidades de escala (L, una sola vez)

| ID | Capacidad | Criterio de aceptación |
|---|---|---|
| G1-A | **Datos del curso por nivel** ([D10](decisiones.md#d10--carga-por-nivel-para-el-curso-completo)): `catalog-index` y `teaching-index` partidos en shards `F`, `N5`…`N1` cargados antes de montar la app; APIs síncronas intactas tras `await bootCourse()`. | Entrada JS/CSS ≤ 204.800 B gzip; cada shard ≤ 150 KiB gzip; datos de arranque totales con N1 completo simulado ≤ 1,2 MiB gzip; perfiles antiguos decodifican igual. |
| G1-B | **Índices en memoria** (`Map` por ID) en `catalog-runtime`, `route`, `overview`, `eligibility`, `reviews`, `evidence`. | `scripts/check-perf.mjs`: catálogo sintético de 10.000 ítems/1.400 lecciones + 20.000 intentos → `courseRoute`+`courseOverview`+`reviewOverview` ≤ 150 ms en Node. |
| G1-C | **Perfil grande**: sesión con 20.000 intentos se guarda/restaura (IndexedDB) y el backup funciona. | `check:profiles` ampliado con ese caso; sin pérdida al recargar. |
| G1-D | **Tabla `texts`** (`src/content/texts/<nivel>-<dominio>.json`): pasajes de lectura y diálogos de escucha (hablantes, líneas, preguntas, respuestas aceptadas) → lecciones de integración. | Validador + generador la aceptan; transcripción oculta durante la pregunta de escucha; `metrics.mjs` cuenta pasajes y tareas de escucha por nivel. |
| G1-E | **Producción escrita usable sin revisor**: `open-response` muestra tras enviar una respuesta modelo y una rúbrica de autocomprobación; queda como `submitted-for-review` (no cuenta como recuperación independiente). Sin cambio de Session v1. | Prueba focal + muestra en navegador. |
| G1-F | **Cola diaria de repaso** en `review-policy.json`: tope de tareas por sesión y orden por fallos pendientes → expuestos sin recuperación → recuperación independiente más antigua. Sin intervalos inventados. | `check:reviews` y `check:review-session` con 20.000 intentos sintéticos. |
| G1-G | **Ruta por niveles** en la UI: Recorrido agrupado F/N5/…/N1, niveles plegables, render solo del nivel abierto, «continuar» siempre visible. Teclado y foco correctos. | `build:ui` + muestra en navegador. |
| G1-H | **Audio a escala** ([D12](decisiones.md#d12--audio-a-escala-y-almacenamiento)): lotes reanudables, dos voces para diálogos, archivos fuera de git y manifiesto con hash dentro. | Regenerar 20 clips da el mismo SHA-256; `check:media` distingue «archivo local ausente» de «hash erróneo». |
| G1-I | **Pool léxico N4–N1** ([D11](decisiones.md#d11--fuente-léxica-y-gramatical-para-n4-n1)): `scripts/build-lexicon-pool.mjs` desde OpenJLPT + JMdict NG locales → candidatos por banda con lema, lectura, ID JMdict y etiquetas de prioridad (sin sentidos copiados). | Conteos por banda impresos por script; ningún dato CEJC/BCCWJ. |
| G1-J | **Validador global**: nivel declarado, prerrequisitos entre niveles, kana/kanji enseñados antes, lemas duplicados entre niveles, lecturas contra JMdict, ningún claim JLPT oficial, límites por lección. | Fixtures negativas para cada regla. |

**Salida G1:** todas las filas pasan; `npm run build` verde; ficha de funcionalidad actualizada para cada capacidad (son clase L).

### G2 — Cierre de F + N5 (M)

`F3-T3` (≥ 750 lemas, 24 pasajes migrados a `texts`, 156/156 subtemas enlazados, partes `implemented`) + escucha N5 ≥ 36 tareas + audio 100 % + simulador verde + muestra de 5 lecciones en navegador. **Salida:** criterios §6.2 de [fase-2-tareas.md](fase-2-tareas.md) excepto portadas (pasan a G8).

### G3–G6 — N4, N3, N2, N1 (M por lote, repetitivo)

Por nivel, en este orden: (1) **alcance de una página** `docs/plan-maestro/alcance-<nivel>.md` (capítulos del temario → dominios, conteos objetivo desde el pool); (2) dominios en orden de prerrequisitos y utilidad; (3) cada dominio: tablas `lexicon` + `grammar` + `texts` → generar → validar → audio → simulador → commit → una línea en continuidad; (4) cierre del nivel: muestra de ≈ 5 lecciones en navegador, `metrics.mjs`, auditoría Argon de muestra (Sesión C).

| Nivel | Lemas nuevos (acumulado) | Kanji nuevos en palabras | Capítulos | Patrones | Lotes × lemas | Lecciones aprox. | Pasajes | Escucha |
|---|---:|---:|---:|---:|---:|---:|---:|---:|
| F + N5 | 750 | 84 | F 20 + 27 | ≥ 60 | 12 × 50 (hecho) | 219 | 24 | 36 |
| N4 | +750 (1.500) | 169 | 40 | 90–110 | 12 × 62 | 130 | 30 | 60 |
| N3 | +2.250 (3.750) | 387 | 45 | 110–130 | 18 × 125 | 300 | 45 | 90 |
| N2 | +2.250 (6.000) | 398 | 54 | 130–150 | 18 × 125 | 300 | 54 | 108 |
| N1 | +4.000 (10.000) | hasta 1.345* | 52 | 130–150 | 25 × 160 | 450 | 75 | 150 |

\* Kanji N1 sin palabra útil en el pool se registran como diferidos con motivo; no se fuerzan.
Las cifras son **presupuestos editoriales internos** ([plan de cobertura](../material/plan-cobertura-f-n1.md)), no requisitos JLPT. Desvío permitido ±10 % documentado por script.

Tamaño de lección ([D13](decisiones.md#d13--tamaño-de-lección-y-lote-por-nivel)): N4 5–7 lemas; N3–N1 8–10 lemas; gramática 1–2 patrones; integración 2 pasajes + 3 audios. N3+ añade 1 tarea `open-response` por dominio como mínimo; N2–N1 al menos 2.

Temas transversales (IDs `T`, 160) y campos de `temario-05-campos-tematicos.md` se asignan **dentro** de los dominios de cada nivel; no forman etapa propia. Cada ID editorial F–N1 queda con disposición (cubierto/combinado/contextual/diferido con motivo).

### G7 — Integración final (M)

Recorrido simulado F → N1 completo; repaso global y cola diaria con todo el catálogo; Mi aprendizaje con todos los niveles; backup/restauración de un perfil grande; `npm run build`; muestra en navegador por nivel (≈ 3 lecciones + repaso); estado vigente y métricas finales.

### G8 — Portadas tipográficas (L, al final)

`F3-T1` extendido a **todas** las unidades y lecciones F–N1: láminas tipográficas/caligráficas con contenido real (D8), cero clipart, 100 % asignadas, hoja de contacto revisada en claro/oscuro. No bloquea el uso.

## 4. Calidad sin hablante nativo

1. Guardias deterministas: lectura/grafía contra JMdict, kana/kanji enseñados antes, respuestas aceptadas sin ambigüedad, ejemplos originales (sin frases de corpus), límites por lección.
2. Argon audita **una muestra** por nivel (≈ 60 filas aleatorias + 10 pasajes) y devuelve fila → problema → corrección; Luna aplica en la tabla y regenera. No cuenta como `revisado`.
3. Durante el uso real, el usuario anota fallos en `bitacora-uso.md`; los bloqueantes se corrigen primero.
4. Si una muestra Argon encuentra > 5 % de errores graves, se detiene la producción de ese nivel y se corrige la plantilla/prompt antes de seguir.

## 5. Criterios de salida global («curso completo usable»)

Todos medidos por `node scripts/metrics.mjs`, `npm run build` y el simulador:

- Lemas únicos ≥ 9.000 (meta 10.000) con desvío documentado; kanji en palabras ≥ 2.000 del inventario de 2.383 y el resto diferido con motivo.
- Patrones ≥ 500; 100 % de IDs editoriales F–N1 (1.444) y T (160) con disposición.
- Pasajes de lectura ≥ 228; tareas de escucha ≥ 444; `open-response` ≥ 1 por dominio N3 y ≥ 2 por dominio N2–N1.
- Audio `available` ≥ 98 % de lemas, ejemplos y textos (el resto con motivo).
- Simulador completa F → N1 sin bloqueos; `check-perf` ≤ 150 ms; perfil de 20.000 intentos estable.
- Entrada ≤ 204.800 B gzip; shards ≤ 150 KiB; arranque ≤ 1,2 MiB gzip.
- `% revisado` reportado tal cual (0 % hasta que haya revisor).
- Portadas 100 % tipográficas (G8).

## 6. Riesgos

| Riesgo | Mitigación |
|---|---|
| Japonés generado incorrecto a escala | Guardias + muestra Argon por nivel + bitácora de uso; nunca `revisado` sin persona |
| El worker se atasca o infla proceso | Un chat por etapa; reglas S/M/L; tras dos fallos del mismo arreglo, escribe el bloqueo y para |
| Peso/rendimiento con 10.000 lemas | G1-A/B/C antes de producir N4 |
| VOICEVOX lento o caído | Generación reanudable en segundo plano; contenido usable sin audio con estado honesto |
| Pérdida de datos de perfil | Session v1 intacta; backup probado en G1-C y G7 |
| Repositorio pesado por audio | Audio fuera de git, regenerable, manifiesto con hash (D12) |

## 7. Operación: qué chat, cuándo y dónde

| Paso | Dónde | Modelo | Prompt | Termina cuando |
|---:|---|---|---|---|
| 1 | T3code, chat nuevo | Argon (solo lectura) | `R-PLAN` | Entrega `revision-argon-plan-final.md` |
| 2 | T3code, chat nuevo | Luna xhigh, modo goal | `G0` (incluye aplicar «bloquea/corrige» de R-PLAN) | Salida G0 |
| 3 | T3code, chat nuevo | Luna xhigh, modo goal | `G1` | Salida G1 |
| 4 | T3code, chat nuevo | Argon | `R-GATE` (G1) | Hallazgos; Luna los aplica al inicio de G2 |
| 5 | T3code, chat nuevo | Luna xhigh, modo goal | `G2` | Salida G2 → **empiezas a usar N5 a diario** |
| 6–9 | T3code, un chat por nivel | Luna xhigh, modo goal | `G-NIVEL` con N4, N3, N2, N1 | Salida del nivel |
| tras cada nivel | T3code, chat nuevo | Argon | `R-CONTENIDO` | Tabla de correcciones aplicada en el siguiente chat |
| 10 | T3code, chat nuevo | Luna xhigh, modo goal | `G7` | Salida global §5 salvo portadas |
| 11 | T3code, chat nuevo | Luna xhigh, modo goal | `G8` | Portadas 100 % |
| si algo falla dos veces | Antigravity o T3code | Opus | `RESCATE` | Plan corto de desbloqueo |

Reglas de operación: no reutilices un chat largo para otra etapa (abre uno nuevo; el estado vive en `docs/estado-actual.md`). Si un chat de nivel se queda sin contexto, abre otro con el mismo prompt: retoma desde `estado-actual.md` y el último commit. Puedes estudiar en la app mientras Luna produce; solo evita tener la app abierta durante un cambio de esquema de G1.
