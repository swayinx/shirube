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

### G0 — Desbloqueo inmediato de F + N5 (L)

Antes de implementar, escribir `docs/plan-maestro/ejecucion-g0.md` (≤ 1 página). Mantener los cambios de datos en sus tablas dueñas, los IDs append-only y los estados editoriales honestos.

1. Aplicar el mínimo de `F3-T2` que deje `npm run build` bajo **204.800 B gzip**. Conservar `form`/`reading` en el índice síncrono mientras Inicio/evidencia los consuman; compactar tareas y aristas repetidas, hashes/notas del runtime de medios y el índice de enseñanza según necesidad. Usar esquema 8 y actualizar sus validadores/medidor. No se exige margen bajo el techo.
2. Poblar `audioRef` de forma determinista en las tablas dueñas para palabras, ejemplos y estímulos de escucha F+N5; regenerar los derivados y generar audio reanudable con VOICEVOX. Marcar asset/didáctica como `checked` solo cuando pasen sus comprobaciones técnicas declaradas; mantener `pronunciation: pending`, créditos por voz y binarios fuera de git (D5/D12).
3. Crear `scripts/simulate-learner.mjs` con fixture sintético explícito. Verificar una ruta topológica F → N5 en `preview`, respuestas correctas y ninguna lección bloqueada; no reordenar `lessons[]` ni su prefijo histórico de 162 IDs. Cada prerrequisito `independent-recall` debe tener una tarea independiente anterior en la ruta, y las tareas de escucha deben tener audio utilizable en preview.

**Salida G0:** `npm run build` verde y ≤ 204.800 B gzip; `deepStrictEqual` confirma los 162 IDs históricos; métricas acreditan audio `available` ≥ 95 % de los 646 lemas F+N5 (≥ 614; el resto con motivo); el simulador completa F → N5 sin bloqueos. El estado vigente dice «F+N5 usable en preview, sin revisión nativa». Detenerse en G0; fixture sintético no acredita `usado` ni `revisado`.

**Pendiente opcional Argon #10:** evaluar diferir las portadas SVG actuales con clipart en `course-art.ts`; reservado para G8 y no bloquea G0.

### G1.1 — Motor de escala y perfil (L)

| ID | Capacidad | Criterio de aceptación |
|---|---|---|
| G1-A | **Datos del curso por nivel** ([D10](decisiones.md#d10--carga-por-nivel-para-el-curso-completo)): partir catálogo, enseñanza, medios y requisitos de unidad en shards `F`…`N1`, resueltos antes de `bootstrap()`/`decodeSession()`; APIs síncronas intactas. | Entrada ≤ 204.800 B gzip; cada shard ≤ 150 KiB gzip; arranque F–N1 ≤ 1,2 MiB gzip. Hidratar los datos requeridos antes de validar perfiles y preservar el orden posicional completo de `lessons[]` para Session v1. |
| G1-B | **Índices en memoria** (`Map` por ID) en `catalog-runtime`, `route`, `overview`, `eligibility`, `reviews`, `evidence` y `session.ts`. | Mapas `lessonById`, `lessonIndexById`, `taskByLessonAndId` y `objectiveById`; catálogo sintético de 10.000 ítems/1.400 lecciones + 20.000 intentos → ruta, Inicio y repaso ≤ 150 ms. |
| G1-C | **Perfil grande**: sesión con 20.000 intentos se guarda/restaura (IndexedDB) y el backup funciona. | `check:profiles` ampliado; preservar prefijos append-only con comparación amortizada; límites suficientes para 32 MiB por sesión y 64 MiB por backup sin truncar exportaciones. |
| G1-F | **Cola diaria de repaso**: añadir `dailyQueue` en `reviewOverview`, con tope configurable en `review-policy.json` (25 por defecto), sin truncar `due`, `available`, `mixedDue` ni `mixedAvailable`; desempate curricular para exposiciones `legacy-sin-fecha`. | `check:reviews` y `check:review-session` con 20.000 intentos sintéticos; no inventar fechas ni intervalos. |

**Salida G1.1:** estos cuatro criterios pasan; perfil anterior a G1 restaura intacto; se actualizan las fichas de carga del curso y perfiles.

### G1.2 — Contratos de contenido, medios y UI (L; G1-I es M)

| ID | Capacidad | Criterio de aceptación |
|---|---|---|
| G1-J | **Validador global y métricas por nivel**: reglas multi-nivel, prerrequisitos y orden de enseñanza; métricas F/N5/N4/N3/N2/N1/Total y `src/content/curriculum-disposition.json`. | Fixtures negativas; imprimir lecciones, unidades, lemas, kanji en palabras, diferidos (`kanji-deferrals.json`), patrones, textos, audio, `open-response` y cobertura de 1.444 IDs F–N1 + 160 IDs T. |
| G1-D | **Tabla `texts`**: pasajes de lectura y diálogos (`src/content/texts/<nivel>-<dominio>.json`). Cada turno tiene `audioRef` y `voiceId` escalar; reproducir turnos en secuencia con licencia/crédito 1:1. | Lectura usa `inferential-comprehension`; escucha, `listening-comprehension` y ≥ 2 tareas independientes por pasaje. Transcripción oculta durante la pregunta; métricas por nivel. |
| G1-E | **Producción escrita usable sin revisor**: `open-response` muestra tras enviar respuesta modelo y rúbrica. El payload incluye `rubricRef`, `modelAnswer` y `selfCheckCriteria`; `acceptedAnswers` sigue indefinido y Session v1 guarda `submitted-for-review`, no recuperación independiente. | Check focal y muestra en navegador; no cambiar Session v1. |
| G1-H | **Audio a escala** ([D12](decisiones.md#d12--audio-a-escala-y-almacenamiento)): lotes reanudables, dos voces para diálogos, archivos en `public/course-audio/<level>/<domainId>/` ignorados por git y manifiesto con hash versionado. | `ffmpeg` bitexact; regenerar 20 clips da SHA-256 estable; `check:media` distingue archivo ausente de hash erróneo. |
| G1-I (M) | **Pool léxico N4–N1** ([D11](decisiones.md#d11--fuente-léxica-y-gramatical-para-n4-n1)): OpenJLPT + JMdict NG locales, sin copiar sentidos. Priorizar `ichi1`/`news1`/`nf01..nf48`; excluir `name`/`arch`/`obs`; resolver `段`/`腹`/`矢` con `階段`/`空腹`/`矢印`. | Conteos por banda impresos; ningún dato CEJC/BCCWJ. |
| G1-G | **Ruta por niveles** en la UI: Recorrido F/N5/…/N1, niveles plegables, render solo del nivel abierto y «continuar» visible; teclado y foco correctos. | `build:ui` y muestra en navegador. |

**Salida G1.2:** criterios verdes y fichas existentes actualizadas (`carga-del-curso.md`, `perfiles-y-compatibilidad.md`, `contenido-grafo-y-repasos.md`, `audio-de-ensenanza.md`).

### G2 — Cierre de F + N5 (M)

`F3-T3` (≥ 750 lemas, 24 pasajes migrados a `texts`, 156/156 subtemas enlazados, partes `implemented`) + escucha N5 ≥ 36 tareas + audio 100 % contabilizado por clip (disponible o motivo explícito) + simulador verde + muestra de 5 lecciones en navegador. **Salida:** criterios §6.2 de [fase-2-tareas.md](fase-2-tareas.md) excepto portadas (pasan a G8).

**Cierre 2026-10-20:** cumplido: 750 lemas; 24 lecturas y un pasaje de escucha; 156/156 enlaces/partes implementados; 1.276 tareas independientes de escucha N5; 1.609 referencias de audio verificadas y todas las pendientes con motivo; simulador y build verdes; cinco lecciones abiertas en navegador. `Fase 4 en paralelo: uso real de N5` queda como paso vigente. 41 portadas siguen pendientes, sin cambios, para G8. No se marca contenido como `revisado` ni `usado`; detalle en [ejecución G2](ejecucion-g2.md).

### G3–G6 — N4, N3, N2, N1 (M por tramo de 3–4 dominios)

Por nivel, el primer chat crea `docs/plan-maestro/alcance-<nivel>.md` (una página: capítulos → dominios, prerrequisitos y conteos del pool). Después, cada chat cierra un tramo de 3–4 dominios con tablas → generación → `validate-content-batches.mjs --domain {DOMINIO}` → simulador de ese nivel con snapshot sintético de niveles previos ya completados → commit y una línea en continuidad. La simulación completa F → {NIVEL}, `build:ui`, `npm run build` y la muestra de ≈ 5 lecciones se reservan para el cierre del nivel. Auditoría Argon de muestra corresponde al prompt `R-CONTENIDO`.

| Nivel | Lemas nuevos (acumulado) | Kanji nuevos en palabras | Capítulos | Patrones | Lotes × lemas | Lecciones aprox. | Pasajes | Escucha |
|---|---:|---:|---:|---:|---:|---:|---:|---:|
| F + N5 | 750 | 84 | F 20 + 27 | ≥ 60 | 12 × 50 (hecho) | 219 | 24 | 36 |
| N4 | +750 (1.500) | 169 | 40 | 90–110 | 12 × 62 | 130 | 30 | 60 |
| N3 | +2.250 (3.750) | 387 | 45 | 110–130 | 18 × 125 | 300 | 45 | 90 |
| N2 | +2.250 (6.000) | 398 | 54 | 130–150 | 18 × 125 | 300 | 54 | 108 |
| N1 | +4.000 (10.000) | ≥ 962 de 1.345* | 52 | 130–150 | 25 × 160 | 450 | 75 | 150 |

\* Kanji N1 sin palabra útil en el pool se registran en `src/content/kanji-deferrals.json` con motivo; no se fuerzan.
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
- Patrones nuevos en tablas ≥ 520 (≥ 630 totales contando la base F+N5); 100 % de IDs editoriales F–N1 (1.444) y T (160) con disposición.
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
| 3 | T3code, chat nuevo | Luna xhigh, modo goal | `G1.1` | Salida G1.1 |
| 4 | T3code, chat nuevo | Luna xhigh, modo goal | `G1.2` | Salida G1.2 |
| 5 | T3code, chat nuevo | Argon | `R-GATE` (G1) | Hallazgos; Luna los aplica al inicio de G2 |
| 6 | T3code, chat nuevo | Luna xhigh, modo goal | `G2` | Salida G2 → **empiezas a usar N5 a diario** |
| 7–10 | T3code, chats por tramo de nivel | Luna xhigh, modo goal | `G-NIVEL` con N4, N3, N2, N1 | 3–4 dominios por chat; salida del nivel al completar todos los tramos |
| tras cada nivel | T3code, chat nuevo | Argon | `R-CONTENIDO` | Tabla de correcciones aplicada en el siguiente chat |
| después de G6 | T3code, chat nuevo | Luna xhigh, modo goal | `G7` | Salida global §5 salvo portadas |
| después de G7 | T3code, chat nuevo | Luna xhigh, modo goal | `G8` | Portadas 100 % |
| si algo falla dos veces | Antigravity o T3code | Opus | `RESCATE` | Plan corto de desbloqueo |

Reglas de operación: no reutilices un chat largo para otra etapa (abre uno nuevo; el estado vive en `docs/estado-actual.md`). Si un chat de nivel se queda sin contexto, abre otro con el mismo prompt: retoma desde `estado-actual.md` y el último commit. Puedes estudiar en la app mientras Luna produce; solo evita tener la app abierta durante un cambio de esquema de G1.
