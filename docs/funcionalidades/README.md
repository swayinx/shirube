# Funcionalidades: contratos, ubicación y ampliaciones

Actualizado: 2026-12-19. Registro mantenido por el coordinador. El estado general
vive en [estado-actual.md](../estado-actual.md); aquí se localiza cada capacidad.
No crear un registro por chat ni copiar esta tabla a otros documentos.

**CONTINUIDAD-01 — relevo automático (2026-10-24):**
[`CONTINUAR.md`](../../CONTINUAR.md) reúne estado, pendientes y contrato para
cualquier modelo sin chats. `scripts/update-continuation.mjs` proyecta la cola,
plan, reglas y AGENTS; `.githooks/pre-commit` usa sus versiones preparadas en Git
y confirma solo el derivado. `scripts/setup-worktree.mjs` instala el hook sin
sustituir hooks ajenos. El coordinador mantiene avance/evidencia/`nextAction` en
la cola; ninguna inferencia automática convierte código o mensajes en un cierre.
Contrato, modificación, comprobación y límites en la sección «Mantener este
relevo» del propio MD. No modifica datos de aprendizaje ni ejecuta la suite.
Verificado con `python3 output/verification/continuation-20261024/smoke.py`:
commits reales en repositorio temporal, lectura del índice, `commit --only`,
idempotencia, preservación de ediciones/hook ajenos, fallo de JSON y enlaces.
Resultado fechado: `output/verification/continuation-20261024/smoke.json`.

[Guía de modificación por responsabilidad](../desarrollo/guia-de-modificaciones.md) ·
[Auditoría de valores fijos](../desarrollo/auditoria-hardcoding.md) ·
[Plantilla obligatoria de mantenimiento](PLANTILLA.md) ·
[Plan y orden de cierre C00–C16](../plan-maestro/plan-final-curso-completo.md).

Coherencia C02 (2026-10-24): relaciones editoriales recíprocas verificadas en todas las bandas/T, sin promover cobertura. [Contrato, archivos y límites](contenido-grafo-y-repasos.md#c02--coherencia-editorial-fn1t-2026-10-24).

C02 (2026-10-24): [densidad y revisiones históricas](contenido-grafo-y-repasos.md#c02--densidad-y-revisiones-2026-10-24), [modelos de audio esperados](audio-de-ensenanza.md#c02--modelos-esperados-y-referencias-ausentes-2026-10-24) y [migración docente](ensenanza-y-aplicacion.md#c02--revisiones-docentes-e-historial-2026-10-24) integrados; evidencia final en la cola.

C03 implementada y comprobada localmente: [memoria/mezcla/carga](repasos-por-objetivo.md#c03--contrato-de-memoria-en-implementación-2026-10-24) y [selección por utilidad/frecuencia](inicio-y-siguiente-paso.md#c03--utilidad-y-frecuencia-2026-10-24). [Cierre, carga y límites](repasos-por-objetivo.md#c03--cierre-de-implementación-2026-10-24). C07 repara [modelos de lectura](contenido-grafo-y-repasos.md#c07--modelos-de-lectura-d02d06-2026-10-24).

C07 H01: [sentidos aislados y contextuales](contenido-grafo-y-repasos.md#c07--sentidos-aislados-y-contextuales-2026-10-24), con historial conservado y medios focales; C07 continúa abierta.

C05: [UI, identidad y caché](acceso-y-sincronizacion.md#c05--ui-identidad-y-caché-integradas-2026-10-24), con navegador compilado y Worker/D1 locales; revisión final y C15 remoto pendientes.

## Catálogo

Los conteos/resultados fechados conservan su alcance histórico. Las menciones G0–G8 y “siguiente paquete” en fichas no ordenan la ejecución actual: manda C00–C16.

La UI de `prototipo-ui/`, localhost 5174, fue aprobada como dirección de la app
final el 15/10 y está integrada en la entrada principal `src/main.tsx` (5173),
con núcleo `src/course/` y perfiles en `src/learning/profile-*`. La ruta 5174 monta
el mismo componente en otro origen. «Maqueta» y «base local» en fichas históricas
conservan su alcance; `src/App.tsx` y sus vistas son el piloto anterior. Implementación, comprobación y revisión humana
son estados separados. [Comprobaciones nuevas](verificacion-evaluacion-seguridad.md).

| ID | Funcionalidad y estado | Fuente editable / punto de extensión |
|---|---|---|
| UI-02 | C06 cerrada localmente: tres motores, seis vistas, responsive, zoom nativo200% y entrada/pegado comprobados; sin certificación física. [Cierre/evidencia](perfiles-y-compatibilidad.md#c06--cierre-local-de-ui-y-entrada-2026-10-24). Integrada/comprobada la primera entrega real: UI y núcleo compartidos, cola por perfil, respaldos y recuperación. Curso completo pendiente. | [Montaje, funciones, comprobaciones y límites](integracion-app-real.md). |
| CONTRATO-01 | Fuente compartida: corte histórico de 216 ítems, 488 tareas curriculares, 13 repasos legacy, 592 tareas derivadas y 296 objetivos en 42 unidades draft. No equivale al total vigente de raíz; recalcular al cerrar el próximo catálogo. Extensión aditiva. | [Contratos y ampliación](contratos-curso.md); `src/course/`; `npm run check:course`. |
| INICIO-01 | Implementado/comprobado: ejemplos/cantidades del catálogo, reanudación, hechos del perfil y enlaces a bases. Tarjetas por unidad real. | [Contrato, funciones, modificación y evidencia](inicio-y-siguiente-paso.md); `overview.ts`, `home.tsx`, `selection-policy.json`; `npm run check:home`. |
| RECORRIDO-01 | Integrado: 78 unidades/514 partes, requisitos, repasos separados y consulta editorial completa. Contenido draft. El chequeo contrasta estados de partes generadas (`partial`/`planned`) con la fuente del lote, incluidas las partes sin lecciones enlazadas. | [Contrato/UI/comprobaciones y límites](recorrido-por-unidades.md); `route.ts`, `course-route.tsx`, `check-course-route.mjs`; `npm run check:course-route`. |
| ENSENANZA-01 | C00 cerrada: foco y H02/H03 con QA independiente/Chromium sintético, identidad de fuentes y build UI 0. `DidacticUnit.supportObjectiveIds?` enlaza objetivos existentes; `overview.ts` consume el enlace. F.03.2 K/`こ` se conserva; F12 añade tres unidades/lecciones draft y tres repasos, con payload diferido y carga activa. Chromium verificó F.12.1 con ayuda e independiente, persistencia y tarea de repaso mixto con identidad estable; requisitos de perfil QA son fixture determinista, no aprendizaje humano. El mapa K/`こ` valida ruta hacia G y diez gates N5 bloqueados desde vacío; no obliga a que todos dependan de G. `demo.k-row` y `demo.k-words` se muestran en un paso compacto cada una, con formas y significados juntos; se conservan IDs de cursores anteriores. Ambas caben en una vista de 1280×800 con sus formas y acción visibles. El corte histórico de Comunicación N5 reportó 199,0/200 KiB; medición vigente trazable N4 203.736 bytes gzip / 200 KiB. N5 comunicación 10/10 IDs mapeados; fixture de elegibilidad separado de Chromium UI 3/10; no aprendizaje humano ni IME nativo. Portadas, revisión lingüística/derechos, medios y publicación pendientes; 110/216/296 es prefijo histórico. | [Contrato y límites](ensenanza-y-aplicacion.md), [matriz F12](../plan-curso-final/lote-f12-particulas.md), [QA](../../output/playwright/f12/root-integration-20261018/qa.json), [mapa K](../../output/verification/f032-k-recovery-20261018/catalog-map.json), [mapa N5](../../output/verification/n5-communication-package-20261018/catalog-map.json), [QA N5](../../output/playwright/comunicacion-inicial-n5/qa-package-20261018/report.json); catálogo, ruta, enseñanza y guardias. |
| PERF-01 | C01 cerrada y ampliada el 2026-12-19 (`0a524be`, `d37f861`, `156428c` + sharding por nivel): `scripts/build-stage-shards.mjs` particiona catálogo, léxico promovido, respuestas aceptadas y manifiesto de audio en `src/generated/stage-shards/` (`Fundamentos`, `N5`–`N1` + `catalog-index.json`/`audio-meta.json`), cargados bajo demanda con caché en memoria y limpieza en `.catch()` mediante `src/course/stage-loader.ts`, `catalog.ts`, `exercise-engine.ts` y `audio/index.ts`; `OneThingShell.tsx` hidrata solo niveles presentes en `events` antes del replay y precarga el siguiente nivel en `requestIdleCallback`; `check-perf.mjs` verifica ausencia de chunks monolíticos y presupuesto gzip (`entry` 103.07 KiB <= 250 KiB; `entry + stage-index + shards Fundamentos` 223.24 KiB <= 350 KiB; 15 shards diferidos `N5`–`N1` = 1,334.84 KiB bajo demanda; `replayStudyEventsToState` 34.66 ms mediana en 5.000 eventos). Conserva IndexedDB v3 (`by_profileId` + migración legacy a `'default'`), `knowledgeGraphNodes` O(1), diálogos/casos diferidos, fuentes JP bajo demanda, caché inmutable en `worker/index.ts` y deploy CI/CD verde en Cloudflare Workers + D1 Free sin R2. | [Contrato, algoritmos, procedencia, evidencia y límites](carga-del-curso.md#cierre-r7--g1-b-verificado-e-integrado-2026-10-23); `scripts/build-stage-shards.mjs`, `scripts/prepare-course.mjs`, `src/course/stage-loader.ts`, `src/generated/stage-shards/`, `catalog.ts`, `exercise-engine.ts`, `audio/index.ts`, `frequency-coverage.ts`, `study-event-log.ts`, `OneThingShell.tsx`, `RouteTimelineScreen.tsx`, `JlptMockScreen.tsx`, `TextsPracticeScreen.tsx`, `vite.config.ts`, `scripts/check-perf.mjs`. |
| ORTOGRAFIA-01 | F01 en integración:6 lecciones/28 tareas conceptuales y6 modelos TTS. Distingue convenciones de escritura de lectura léxica, trazo, teclado y habla; estímulos no léxicos sin inflar presupuestos. | [Contrato, archivos y evidencia](contenido-grafo-y-repasos.md#c07--f01-y-convenciones-escritas-compartidas-2026-10-24); revisión humana y siete portadas pendientes. |
| FONETICA-01 | F08/F09 draft integrados por registro/adaptador común: 13 lecciones, 57 tareas; 47 clips TTS disponibles y 25 F09 planned. Estímulos fonéticos separados del presupuesto léxico y de prerequisitos implícitos. F10 y formatos auditivos compartidos en integración. | [Contrato, archivos, evidencias y siguiente acción](contenido-grafo-y-repasos.md#c07--f08f09-declarativos-y-estímulos-fonéticos-2026-10-24); no revisión humana ni cierre F/N5. |
| AUDIO-01 | C02: compuerta de escucha exige cobertura real de todos los segmentos `played`; seeking al final no habilita. C00 conserva los cinco OGG integrados. Modelos/medios restantes y pronunciación siguen pendientes. | [Contrato, archivos y regresión C02](audio-de-ensenanza.md#c02--reproducción-efectiva-de-todos-los-segmentos-2026-10-23); `audio-playback.ts`, `listening-practice-audio.tsx`, pruebas focales y navegador T3. |
| PORTADA-02 | Pipeline progresivo implementado; 244/429 destinos tienen portada propia seleccionada y 185 siguen pendientes con motivo para G8. Las hojas de contacto tienen inspección técnica; aprobación humana sigue pendiente. Cubiertas ocultas durante recuperación. | [Contrato/generación](portadas-relacionadas.md), `cover-plan.json`, `generate-course-covers.py`, `render-cover-sheet.mjs`; `npm run check:covers`. |
| APRENDIZAJE-01 | Informe compartido, filtros por unidad/subtema/habilidad/objetivo, paginación, apoyos/correcciones e historial por perfil. | [Contrato y evidencia](mi-aprendizaje.md); `learning-report.ts`, `learning-history.tsx`, `evidence-summary.tsx`; `check:learning-report`. |
| TEMARIO-01 | Acceso principal a Fundamentos/N5–N1/transversales, ubicación real y estados de contenido/acceso separados. | [Contrato y modificación](recorrido-por-unidades.md#temario-01--acceso-directo-y-ubicación-actual-2026-10-15); `location.ts`, `course-syllabus.tsx`, `editorial-map.tsx`. |
| TEMARIO-02 | Seis tarjetas cuadradas con imágenes de Takashi Mifune/Irasutoya, fuentes/licencias enlazadas, cuadrícula 4/3/2, cabecera compacta y regreso; detalle reutiliza EditorialMap. WebP optimizados se sirven desde public en ambas entradas Vite; límites comerciales de hasta 20 ilustraciones por obra y prohibición de redistribuir paquetes documentados. | [Contrato, fuentes, licencia, revisión y límites](recorrido-por-unidades.md#temario-02--selector-visual-de-seis-bandas-2026-10-15); `syllabus-art-catalog.json`, `public/media/temario/`, `prototipo-ui/local-preview/` (archivo local ignorado), `course-syllabus.tsx`, `inicio-cero.tsx`, `inicio-cero.css`. |
| EVIDENCIA-02 | Implementado/comprobado: porcentaje observado por unidad, modalidad/dimensión y objetivo, con cobertura, apoyo/redirección aparte y repasos asociados. | [Contrato y modificación](evidencia-por-unidad.md); `src/course/evidence.ts`, `unit-evidence.tsx`; `npm run check:unit-evidence`. Unidad, cierre y Mi aprendizaje consumen el mismo cálculo/renderer por objetivo. |
| ELEGIBILIDAD-01 | G1-B de58 aprobado por R7 e integrado: API síncrona/eager, modos/introducción/audio/A-B-A/copias/mutabilidad comprobados; fuente intacta. Build y navegación R7 verdes; paridad R6 reutilizada con procedencia. Sin revisión humana ni ratificación global. | [Contrato, archivos, modificación, evidencia y límites](elegibilidad-curricular.md#candidato-g1-b-desde-c2--ronda-autorizada-2026-10-23); `session.ts`, `eligibility.ts`. Siguiente paquete 3 condicionado a G1.1, sin iniciarlo. |
| SIMULADOR-01 | Fixture sintética completa F→N4 en 351 lecciones con 12.010 respuestas cerradas, 96 abiertas sin calificación, 66 tareas de audio `planned` omitidas con motivo y 0 bloqueos sin motivo. Antes de N4 se clona/valida Session v1 con F/N5 completados (217 lecciones). No cuenta como uso humano. | [Contrato y evidencia](contenido-grafo-y-repasos.md#remediación-g3-n4-d10-d12-2026-10-21); `scripts/simulate-learner.mjs --level N4`. |
| TEMAS-01 | Implementado: paleta compartida y temas desde archivos; resultado reconocido informativo, cubiertas por rol, preferencias persistentes y guardia en ambas rutas. El escáner acepta longitudes hex CSS válidas y preserva IDs numéricos de fuentes. | [Contrato, funciones y cómo modificar](temas-y-presentacion.md); `src/theme.ts`, `src/theme-contract.json`, `theme-bridge.css`, `ui-settings.json`, `scripts/check-themes.mjs`. |
| REPASO-02 | Integrados 42 bancos unitarios y uno mixto: 296 objetivos, cola parcial, prioridad por fallo/omisión, filtro, pausa/backup; historial de tareas solo se atribuye a la revisión vigente y conserva eventos anteriores fuera de la resolución. Sin programación espaciada. | [Contrato, historial y límites](repasos-por-objetivo.md#atribucion-de-intentos-ante-cambios-de-estimulo-2026-10-21); `review-policy.json`, `review-catalog.ts`, `reviews.ts`, `session.ts`, `review-hub.tsx`; checks reviews/session/profiles. |
| CONTENIDO-PIPELINE-01 | C07: 105 compactas con 210 tareas adicionales, prefijos preservados y motivos auditivos de lección trazables; build/navegación focal pasan. Semántica y cierre F/N5 pendientes. C02: filtros JMdict por entidades y pareja/sentido, prioridad por variante y pool regenerado; 33.734 candidatos tras revisión de variantes; anclaje de fuentes disponible, sin glosas ni promoción curricular. Resolución de tablas/alias y otras familias C02 pendientes. | [Contrato y evidencia de pool C02](contenido-grafo-y-repasos.md#contratos-compartidos-g12-2026-10-20); `lexicon-jmdict.mjs`, generador y cuatro pruebas focales. Conserva historial de remediaciones N4 en la ficha. |
| REPASO-01 | Implementado/comprobado en preview aislado: Repasos enfoca su acción principal; comenzar un grupo abre directamente la primera pregunta. El estado vacío también enfoca «Continuar recorrido». | [Contrato y evidencia](ensenanza-y-aplicacion.md#vista-compacta-de-fila-k-y-entrada-directa-a-repasos-2026-10-21); `inicio-cero.tsx`, `review-hub.tsx`, `beginner-practice.tsx`; `npm run check:review-session`. |
| TECLADO-01 | Enter comprueba; otro Enter continúa. Tab/Shift+Tab siguen recorriendo controles; al abrir una pregunta o avanzar se enfoca su campo de respuesta cuando está habilitado. Preview confirmó el primer campo de un repaso; IME físico pendiente. | [Contrato y evidencia](ensenanza-y-aplicacion.md#vista-compacta-de-fila-k-y-entrada-directa-a-repasos-2026-10-21); `beginner-practice.tsx`, `inicio-cero.tsx`; foco de acciones en `review-hub.tsx`. |
| ENTRADA-01 | Implementado: conversión automática de romaji al sistema kana de la lectura aceptada en escritura léxica; la lectura romanizada conserva letras latinas. El generador protege formas canónicas mixtas mediante su alternativa kana. IME físico sigue pendiente. | [Contrato](contratos-curso.md) · `scripts/build-content-batches.mjs`, `beginner-input.ts`, `src/learning/input-conversion.ts`; binding en `beginner-practice.tsx`; fixture `npm run check:content-batches`. |
| IME-01 | Implementado: guardas de composición, Enter de confirmación y repetición de tecla. Pendiente IME físico y otros navegadores. | `beginner-practice.tsx`; no usar atajos de letras que intercepten la escritura. |
| RESULTADO-01 | Maqueta: acierto, fallo, cercanía formal, omisión y respuesta vacía diferenciados. | `feedbackForAttempt()` y `nearDifference()` en `beginner-input.ts`; diagnóstico conservador en `beginner-course.ts`. |
| RESULTADO-02 | Implementado: consigna de lectura/significado/forma, variantes declaradas, significado válido en otra consigna sin falso fallo y reclasificación histórica visible. | [Contrato](evaluacion-por-objetivo.md); `beginner-course.ts`, `beginner-input.ts`, `beginner-practice.tsx`. |
| SEGURIDAD-01 | Implementado: porcentaje observado, cobertura e ítems por habilidad en cada unidad y cierre. Estimación de recuerdo futura pendiente. | [Contrato e investigación](seguridad-y-evidencia.md); `learning-evidence.ts`, `beginner-evidence.tsx`. |
| CONTENIDO-01 | Registro histórico de producción; cierre vigente C07–C12. Corte vigente 2026-10-18: paquete comunicación N5 con 10/10 vínculos editoriales verificados, 3/10 QA Chromium focal y fixture sintético aislado; paquete draft/preview, N5 global abierto. Un build de Comunicación N5 reportó 199,0/200 KiB en su propia corrida (log enlazado); sin IME nativo ni aprendizaje humano. Comunicación N5: guardia estructural POST-generación pasó 2026-10-17 21:13 America/Lima (código 0; 10 partes/lecciones, 48 ítems, 80 objetivos, 82 tareas, 19 apoyos, 7 elegibles; prefijos exactos). QA aislado en `isolated-snapshot-20261018` (copia 745/745 archivos con dependencias): `build:ui`, `build` y `check:n5-communication` del SNAPSHOT con código 0 y 199,9/200 KiB gzip; esa medida pertenece al snapshot, no a la raíz. Última corrida de recorrido Chromium 00:49 cursó F.03.4 Fila H: 10 intentos (5 con apoyo/5 independientes), revisión 114/34 intentos. Reevaluación 00:56 sin recorrido confirmó misma revisión/intentos; N5.02.5 bloqueada con 16 requisitos y N5.01.2 con 55. Fila G (`ご`) espera `こ`; tras la evaluación se implementó `curriculum.hiragana.ko-recovery` (F.03.2 parcial). Fixture confirma elegibilidad y desbloqueo de Fila G; aún sin QA real del perfil después del build. N5.01.1/.2 históricos sin atribución suficiente; N5.01.3 sintética excluida; N5 sigue abierto. Sin revisión humana/publicación. | [Matriz y límites](../plan-curso-final/bloque-comunicacion-inicial-n5.md), [QA de snapshot](../../output/playwright/comunicacion-inicial-n5/isolated-snapshot-20261018/run-summary.json), [JSON QA de recorrido](../../output/playwright/comunicacion-inicial-n5/qa-followup-20261018-0049-lima.json), [reevaluación](../../output/playwright/comunicacion-inicial-n5/qa-followup-20261018-0056-lima.json); `src/course/n5-communication-batch.json`, `scripts/check-n5-communication-batch.mjs`. |
| N5-FLEXIÓN-01 | Integrada en preview draft: cinco lecciones N5.08.1–.5, diez objetivos/tareas, once lexemas; reconocimiento semántico y producción escrita separados. En unidad compartida con N5.07. Planes y contenido completos en payload diferido; gates/IDs síncronos. Checks focales y `build:ui` pasan; build raíz 207,4/200 KiB bloqueado. Chromium confirma carga del payload; flujo de práctica no repetido por gate de fixture. Sin IME físico, revisión humana ni publicación. | [Contrato, fuentes, comprobaciones y límites](n5-flexion-inicial.md); runtime `n5-inflections-runtime.ts`; guardia `check:n5-inflections`; [lote](../plan-curso-final/lote-n5-flexion-inicial.md). |
| N5-PUENTE-VERBAL-01 | Integrado en preview draft: N5.07.1–.4, cuatro lecciones/20 tareas independientes por teclado (～ます／～ません／～ました／～ませんでした y significado de forma diccionario). Comparte unidad con N5.08. Planes y contenido completos en payload diferido; gates/IDs síncronos. Build raíz bloqueado en 207,4/200 KiB tras optimización acotada; QA Chromium de carga perezosa verificado. Revisión humana/IME físico pendientes; no publicado. | [Contrato, fuentes, comprobaciones y límites](n5-puente-verbal.md); runtime `n5-verb-bridge-runtime.ts`; guardia `check:n5-verb-bridge`; [lote](../plan-curso-final/lote-n5-puente-verbal.md). |
| N5-05-NÚMEROS-01 | Fuente draft; 4 lecciones de práctica/7 tareas y 1 review de unidad generada (5 IDs runtime); cardinales hasta 10.000 y vínculos cardinal→precio explícitos; teléfono diferido. QA curricular previo sintético, sin aprendizaje humano. Revisión humana, derechos, medios y 5 portadas propias pendientes. PERF-01 está bajo el límite F2-T1: build raíz 179.646/204.800 bytes gzip. Publicación sigue pendiente por revisión y medios. | [Contrato, mapeo y límites](n5-numeros-precios.md), fuente JSON; [medición/hash](../../output/verification/n5-bundle-compaction-20261018/budget-manifest.json), [mapa](../../output/verification/n5-numbers-time-agenda-20261018/catalog-map.json), [QA curricular](../../output/playwright/n5-numbers-time-agenda-20261018/report.json), [QA de carga](../../output/playwright/n5-bundle-compaction-20261018/report.json). |
| N5-06-TIEMPO-01 | Fuente draft; 4 lecciones de práctica/8 tareas y 1 review de unidad generada (5 IDs runtime); minutos, fechas completas y ごろ diferidos. QA curricular previo sintético para に/intervalo/persistencia, sin aprendizaje humano. Revisión humana, derechos, medios y 5 portadas propias pendientes; no acredita cobertura JLPT. PERF-01 está bajo el límite F2-T1: build raíz 179.646/204.800 bytes gzip. | [Contrato, mapeo y límites](n5-tiempo-agenda.md), fuente JSON; [medición/hash](../../output/verification/n5-bundle-compaction-20261018/budget-manifest.json), [mapa](../../output/verification/n5-numbers-time-agenda-20261018/catalog-map.json), [QA curricular](../../output/playwright/n5-numbers-time-agenda-20261018/report.json), [QA de carga](../../output/playwright/n5-bundle-compaction-20261018/report.json). |
| N5-05-CONTADORES-01 | Integrado en preview draft: N5.05.2–.5, 4 prácticas/15 tareas atómicas/14 objetivos únicos y 1 repaso; 159 lecciones totales; Session v1/prefijo 154 preservados. N5.05.4 solo ～つ/いくつ; さんぼん repetido comparte objetivo. La proyección añade respuesta modelo a los ejemplos y la guardia compara fuente→payload en las cuatro prácticas. Chromium N5.05.2 4/4 sigue siendo QA histórica; corrección actual Chromium N5.05.5 cubre fallo de chunk→recarga de página con Enter→carga de primera tarea, fixture sintética; no recorrió la práctica completa. `build:ui` y `build` código 0, 198.630/204.800 bytes gzip, margen 6.170. Revisión humana, derechos, IME físico, medios, portadas y publicación pendientes. | [Contrato y límites](n5-contadores.md); fuente JSON, adaptador `n5-small-batches.ts`, UI de práctica; `npm run check:n5-counters`; [mapa](../../output/verification/n5-counters-package-20261018/catalog-map.json), [QA histórico N5.05.2](../../output/playwright/n5-counters-package-20261018/report.json), [QA retry N5.05.5](../../output/playwright/n5-counters-retry-20261018/retry-report.json), [build de corrección](../../output/verification/n5-counter-correction-20261018/build-manifest.json). |
| N5-TRAYECTOS-01 | Integrado parcialmente en preview draft: 5/7 IDs editoriales vinculados (N5.09.1–.4 y N5.10.1), dos lecciones, seis tareas/objetivos, cuatro lexemas enseñados, un repaso generado. `.5/.6` excluidos por límite de scoring multipropósito. Checks focales, Chromium Incognito sintético y build raíz pasan; entrada gzip 199.920/204.800 bytes (margen 4.880). Revisión japonesa, derechos, portadas/medios y publicación pendientes. | [Contrato, mapa, fuentes, QA y límites](n5-trayectos-lugar-accion.md); [matriz](../plan-curso-final/lote-n5-trayectos-lugar-accion.md); [reporte Chromium](../../output/playwright/n5-trayectos-lugar-accion-20261018/report.json). |
| N4-01 | Integrada como paquete didáctico usable runtime en preview: N4.01.1–.2, dos lecciones/cuatro tareas escritas (のむ・たべない・いった・しなかった) y repaso unitario append-only; guardia focal y dependencias N5.07/.08 verificadas. Build raíz trazable 203.736 bytes gzip (198,9609 KiB / 200 KiB), código 0. Sin lectura/escucha/habla/medios; revisión humana lingüística y de derechos, portadas y publicación pendientes. No acredita aprendizaje humano. | [Contrato, evidencia y límites](n4-formas-cortas.md); `src/course/n4-short-forms-batch.json`, `scripts/check-n4-short-forms-batch.mjs`; [lote](../plan-curso-final/lote-n4-formas-cortas.md), [puente N4–N3](../plan-curso-final/puente-n4-n3.md), [medición reproducible](../../output/verification/n4-shortforms-final-20261018/). |
| F12-AUTORÍA-01 | Integrado en raíz en draft/preview: tres lecciones, repasos unitarios y cola mixta habilitada tras presentación/gates; seis payloads SHA-256 diferidos, metadata de catálogo ligera y frontera lazy. En `0a524be`–`37c0958` (2026-12-19) se limpiaron textos meta en `f12-particles-batch.json`, se añadieron contrastes exclusivos de Fundamentos (`f12-wa-topic`, `f12-e-direction`, `f12-o-object`) más `n5-wo-object` con resolución exacta por `stage`, se invirtió la secuencia gramatical a `P6 → P5 → P1` respetando `teachingWaveSizeGrammar`, y se habilitó escritura guiada progresiva `demo → guided → ghost → free` con dígrafos (excluyendo `demo`/`guided` de FSRS). Ampliación Swarm (2026-12-19): +8 contrastes N5–N4 en `grammar-contrasts.json` (validados en `tests/grammar-contrasts.test.ts`), suite anti-regresión `tests/qa-regressions-2026-12.test.ts`, auditoría de exclusiones TS en `docs/auditoria-deuda-ts.md` (0/38 eliminables) y reporte accionable `C07` en `docs/completitud/reporte-cierre-c07.md`. Despliegue continuo activo en `.github/workflows/deploy.yml` hacia Cloudflare Workers + D1 Free (sin R2). | [Contrato, arquitectura, QA y límites](f12-particulas.md); `f12-particles-batch.json`, `grammar-contrasts.json`, `GrammarContrastCard.tsx`, `tests/grammar-contrasts.test.ts`, `tests/qa-regressions-2026-12.test.ts`, `docs/auditoria-deuda-ts.md`, `docs/completitud/reporte-cierre-c07.md`, `.github/workflows/deploy.yml`. |
| N2-RESPUESTA-ABIERTA-01 | C07: escucha abierta española y formato por contrato, sin puntuación, en integración. C02: outcomes abiertos antiguos preservados como historial y proyectados sin calificación, también al reabrir checkpoints; excluidos de porcentajes, elegibilidad y Repasos. | [Contrato, archivos y regresión C02](n2-respuesta-abierta.md#c02--outcomes-históricos-y-checkpoints-2026-10-23); guardia focal y typecheck raíz, evidencia de hijo acotada. |
| AYUDA-01 | Maqueta: diálogo nativo, pista y teclado de apoyo; ayuda y corrección separadas del resultado. | `beginner-practice.tsx`, `Session.helpUsed`/`correctionUsed`, `Attempt.assisted`/`correction`. |
| SESION-01 | Integrado: sesión por perfil, cola serial y pausa/recarga; texto, pendingLatin, ayuda, resultado e introducciones reales conservados. Sesiones antiguas sin eventos nuevos ficticios. | [Contrato UI](integracion-app-real.md), [presentaciones](elegibilidad-curricular.md); `src/course/session.ts`, `use-profile-session.ts`; clave legacy preservada. |
| SESION-02 | Implementado/comprobado: cambiar de actividad guarda/restaura cursor, texto, buffer, ayuda/corrección, resultado y ronda sin reordenar historial. | [Contrato y ampliación](pausa-por-actividad.md); `openLesson`, `activeAttempt`, `decodeSession`; `npm run check:activities`. Backup incluye checkpoints. |
| HISTORIAL-01 | Maqueta: intentos reales con respuesta, fecha, modalidad, ayuda y corrección. No declara dominio. | `Attempt`/`independent()` y rama `historial` de `inicio-cero.tsx`. |
| PORTADA-01 | Contrato histórico de unicidad ampliado a unidad/subunidad; PORTADA-02 exige además relación con el contenido. Aprobación humana pendiente. | `DidacticUnit.cover`, `media-catalog.json`, `course-art.ts`; [revisión técnica y límites](../plan-curso-final/revision-portadas-iniciales.md). |
| MEDIOS-01 | G3 mantiene 244/429 portadas asignadas y 185 pendientes para G8. `check:media` valida archivos/hash y registra 0 audios N4 publicables; los 75 refs pendientes tienen motivos por clip. Revisión humana sigue pendiente. | [Contrato, generación y límites](medios-curriculares.md), [PORTADA-02](portadas-relacionadas.md); `src/course/media.ts`, `media-catalog.json`, `cover-plan.json`; `npm run check:media`, `npm run check:covers`. |
| TEMARIO-01 | Existe: catálogo editorial y generación de 258 capítulos/1604 subtemas. No son lecciones listas. | `temario-oficial-japones.md`, volúmenes, `scripts/curriculum.mjs`, `scripts/material-cobertura.mjs`. |
| GRAFO-01 | G2 comprobó objetivos, planes y disposición de 1.444 IDs F–N1 + 160 T. G3 dispone los 244 IDs N4: 242 enlazados como `partial-in-demo` y N4.03.6/N4.07.6 `planned`; los 160 IDs T conservan cobertura global. | `src/course/catalog.ts`, `eligibility.ts`, `scripts/check-global-course.mjs`, `src/content/curriculum-disposition.json`; [contrato y evidencia](contenido-grafo-y-repasos.md#cierre-g3-n4-d10-d12-2026-10-21). |
| MEMORIA-01 | `open-response` se registra como `submitted-for-review` y se excluye de recuperación independiente; los repasos conservan el Session v1 existente. FSRS y selección curricular futura siguen pendientes. | `src/course/session.ts`, `reviews.ts`, `review-policy.json`; [contrato G1.2](contenido-grafo-y-repasos.md). |
| FAMILIAS-01 | Interacción compartida integrada, incluida respuesta breve kana F.07, buffer por sistema y variantes nominales `Item.forms` con consignas preservadas en repaso. Otras familias pendientes. | `beginner-practice.tsx` y `Task`; `src/learning/study-contract.ts`, `content.ts`, `engine.ts`. |
| AUDITORIA-01 | Existen generadores y auditorías de material. Propuesto manifiesto por ejecución y detección de obsolescencia. | `scripts/material-*.{py,mjs}`, [protocolo](../plan-recursos-y-trabajo/README.md). |
| DAT-01 | G1-C/G1.2 comprobadas. Paquete 2a R2 deja candidato el orden persistido de Session v1, sin migración ni cambios al recorrido; reauditoría independiente y build completo siguen pendientes. | [Contrato, implementación, evidencia y límites](perfiles-y-compatibilidad.md); `catalog-order.*`, `catalog.ts`, `review-catalog.ts`, generadores de enseñanza/payloads/shards. |

Las rutas cortas de la maqueta en esta tabla son relativas a `prototipo-ui/`.

## Entrada, teclado y resultados

### ENTRADA-01 / TECLADO-01 / IME-01

- La consigna determina el tipo de respuesta. Para reconocer あ se pide `a`, sin
  conversión. Para escribir «casa», `ie` se convierte en `いえ` mientras se escribe.
  El helper reconoce katakana en el objetivo, pero esta muestra solo contiene
  escritura hiragana y lectura latina; katakana no se declara comprobado aquí.
- La conversión es una herramienta de entrada, no una pista con la respuesta.
  Se conservan cursor, selección y el buffer sin completar. El conversor existente
  trata edición y pegado; su integración nueva necesita más casos de dispositivo.
- Enter comprueba una respuesta no vacía. Con el resultado visible, Enter activa
  Siguiente o Ver cierre; no lo oculta automáticamente ni espera un temporizador.
  La tecla mantenida no debe saltarse preguntas.
- La composición del teclado japonés pertenece al IME. Su Enter de confirmación
  no envía la respuesta. No convertir kanji automáticamente desde significado;
  futuros ejercicios con kanji necesitan IME/variantes y contrato explícitos.
- Tab y Shift+Tab mantienen las vías nativas. El diálogo de ayuda usa `showModal()`:
  foco contenido en el diálogo, Escape cierra y se devuelve el foco al control.
  Al insertar un signo de apoyo se vuelve al campo de respuesta.

### RESULTADO-01 / AYUDA-01

| Situación | Mensaje principal | Qué se registra |
|---|---|---|
| Acierto sin ayuda | «Correcto» | `correct`; condiciones independientes si corresponden. No certifica dominio. |
| Acierto guiado o con pista | «Correcto con apoyo» | `correct` y ayuda; fuera de recuperación independiente. |
| Significado válido al pedir lectura | «Significado correcto», lectura solicitada y ausencia de fallo | `redirected`, `target-mismatch`; fuera de porcentajes. Historial antiguo conserva original y muestra corrección de interpretación. |
| Fallo | «Aún no coincide» | `wrong`; respuesta esperada visible para comparar. |
| Cercanía de forma | «Casi en la forma» + signo/posición que falta, sobra o difiere | `wrong` y `diagnosis: near-form`. Nunca autocorregirlo a acierto. |
| Omisión voluntaria | «Vamos a repasarla» | `omitted`, con fecha real. No inventa un vencimiento futuro. |
| Respuesta vacía | «Escribe una respuesta o elige “No lo recuerdo”» | Ningún intento nuevo. |
| Acierto tras corrección | «Correcto tras la corrección» | Nuevo intento asistido/tras corrección, conservando el error anterior. |

La cercanía es una heurística de forma para dos o más signos kana y una edición,
no un diagnóstico de causa o significado. Una palabra distinta puede parecerse
mucho. No llamarla «typo», no perdonar vocales largas/pequeños kana y no aplicar
este criterio a respuestas libres de niveles superiores sin una rúbrica nueva.

La ayuda puede consultarse sin revelar la solución. Mostrar la pista o abrir el
teclado de signos marca apoyo aunque se cierre después. El resultado ya registrado
no se reescribe por cambios de presentación. El reintento conserva que se vio la
corrección; el texto no lo llama siempre «segundo», pues puede haber más intentos.

## REPASO-01: distribución y límites

Mantener pregunta, respuesta o resultado y acción principal juntos. El resultado
reemplaza el formulario para evitar apilar dos pantallas. La ayuda adicional se
abre a petición. La navegación de la app se conserva.

Se adaptan márgenes/tamaño del estímulo en alturas reducidas usando la altura del
viewport visual. No ocultar contenido con `overflow:hidden`, reducir el tamaño de
texto a ilegible ni bloquear el zoom para aparentar ausencia de desplazamiento.
Ayuda extensa, zoom/accesibilidad o teclado virtual real pueden necesitar reflow;
los tamaños comprobados no garantizan todos los dispositivos/estados.

La vista Repasos retoma el punto actual del recorrido. Si todavía no se presentaron
las bases, continúa la enseñanza; no salta al alumno a un ejercicio nuevo ni
inventa repasos vencidos. El selector curricular completo sigue pendiente.

## Cómo ampliar cada área

1. **Cambiar una portada:** registrar recurso/archivo en `media-catalog.json`,
   fuente/licencia/hash/revisión y referenciarlo mediante `coverMediaId`.
   `courseArt()` resuelve la cubierta de vista previa; `art` es alias legacy.
   Una portada se reutiliza entre tamaños. Revisar asignación/encuadre y mantener
   una distinta por unidad real. [MEDIOS-01](medios-curriculares.md).
2. **Añadir imagen explicativa o audio a una actividad:** definir primero su
   función y `mediaId`, procedencia/revisión y estado de visibilidad; enlazarlo al
   objetivo y tarea. El contrato `media.ts` distingue portada/uso didáctico/escucha;
   las actividades auditivas aún necesitan objetivo, tipo y renderizador.
   Extender el contrato existente; [MEDIOS-01](medios-curriculares.md).
3. **Añadir tareas iniciales:** editar `items`/`lessons` en `src/course/catalog.ts`,
   con IDs únicos, objetivo, respuesta y fuente. No modificar preguntas ya hechas
   conservando su ID si cambia su significado. La demo aún no tiene migración
   general de versiones de contenido: diseñarla antes de cambios incompatibles.
4. **Ampliar el curso real:** conservar IDs del temario; redactar actividades y
   requisitos por modalidad. El sistema resolverá/validará las conexiones
   declaradas, generará índices e impacto y rechazará ciclos/huérfanos. El título
   del apartado no determina automáticamente qué debe saber el alumno.
5. **Añadir una familia:** extender una interacción/evaluador compartido y validar
   una muestra representativa. Después usar datos por lote; no crear un componente
   o motor por tema. Lectura, escucha, teclado, trazo, producción y habla siguen
   separadas, incluida la evidencia que cada medio permite obtener.

## Secuencia vigente

El [plan C00–C16](../plan-maestro/plan-final-curso-completo.md) y [su cola](../plan-maestro/ejecucion-cierre.json) sustituyen la secuencia anterior. C00 recupera candidatos de foco/audio, C01 reduce repetición de checks y C02 corrige familias de errores. Motor/memoria, acceso privado, sincronización y producción continúan por sus dependencias, no por el orden de esta tabla.

**Capacidades de cierre: contratos y estado comprobado por ámbito:**

| ID | Contrato / propietario previsto | Evidencia y siguiente acción |
|---|---|---|
| ACCESO-01 | AUTH y API/D1 implementados y comprobados localmente: propietario verificado, eventos inmutables, conflicto transaccional y deltas. C04 de implementación/preparación cerrada localmente; C15 verifica migración/despliegue remoto y dos contextos. | [Contrato, archivos y comprobación local](acceso-y-sincronizacion.md#c04--auth-y-api-local-2026-10-23); `npm run check:worker`. Workers/D1 y Zero Trust Free; R2 excluido. Sync/offline en C05. |
| SYNC-01 | Eventos idempotentes, outbox durable, deltas/conflictos y progreso convergente sin mezclar cuentas. Store local + Worker API. | [Contrato C05 y comprobaciones locales](acceso-y-sincronizacion.md#c05--reintentos-acotados-e-identidad-2026-10-24). 32 pruebas focales, timeout/backoff/cancelación/identidad; UI/cache local comprobadas. C05 cerrada localmente; revisión focal 0 hallazgos. Aceptación remota C15 pendiente. |
| OFFLINE-01 | Reabrir app/lección descargada y guardar durante un corte; sincronizar al volver. Caché/service worker y estado de guardado. | Pendiente C05/C06, A10; IndexedDB local por sí solo no lo acredita. |
| MEMORIA-02 | Vencimientos por objetivo/modalidad, eventos reales y reconstrucción determinista; sin calificación ficticia de ayuda/abiertas. Adaptador compartido con repasos. | Pendiente C03, A06; la cola observada actual no es espaciado. |

Al implementar, ampliar la ficha responsable y actualizar esta fila con evidencia/limitaciones; no duplicar el plan en nuevas fichas.

## Mantenimiento del registro

Por cada capacidad nueva o modificada: conservar/asignar ID, registrar propósito,
datos/contrato, archivo/símbolo, dependencias, evidencia, límites y siguiente acción.
Para decisiones duraderas, enlazar el motivo/fuentes y lo que reemplazan. El estado
vigente enlaza esta ficha; no duplica todas sus instrucciones.

## Investigación y fuentes actuales

- [Investigación de entrada y feedback](investigacion-entrada-feedback.md) y
  [contenido, grafo y memoria](contenido-grafo-y-repasos.md): fuentes técnicas,
  repositorios, foros y experiencias distinguidas de comprobaciones locales.
- [W3C: teclado](https://www.w3.org/WAI/WCAG22/Understanding/keyboard.html) y
  [reflow](https://www.w3.org/WAI/WCAG22/Understanding/reflow.html), consultados
  2026-10-15: controles operables por teclado y acceso al contenido al reorganizarlo.
  No exigen que cualquier interfaz quepa entera sin scroll a cualquier zoom.
- [MDN: VisualViewport](https://developer.mozilla.org/en-US/docs/Web/API/VisualViewport),
  consulta 2026-10-15: distingue viewport visual/layout al aparecer el teclado o
  ampliar. Su API no sustituye comprobar iOS/Android reales.
- [Incidencia iOS/PWA de septiembre de 2026](https://github.com/vjt/grappa-irc/issues/1791):
  reporta un campo fuera de vista tras restaurar teclado. No reproducida en Shirube;
  orienta incluir pausa/reanudación y teclado físico/virtual en la comprobación real.

Las fuentes fundamentan criterios; ninguna demuestra una UI óptima para todos ni
valida pedagógicamente los mensajes de esta maqueta. Las formulaciones elegidas
necesitan valoración del usuario y pruebas con estudiantes.

| PRACTICA-RONDAS-01 | C02 D14: presentación en rondas de 12/16 preguntas con continuidad explícita, banco/Session v1 íntegros. | [Contrato, archivos y comprobación](ensenanza-y-aplicacion.md#c02--rondas-d14-sin-modificar-session-v1-2026-10-23); `practice-policy.json`, `practice-round.ts` y UI de práctica. |
| POLITICA-AUDIO-ESTUDIO-01 | Política anti-atajo de audio (`ExerciseAudioPolicy`: audio previo solo en `teaching`, contraste y `P2`, reproducción confirmatoria tras comprobar en `P1/P3/P4/P5`), profundidad articulación/trazos/contraste en Fundamentos (`teachingForLesson` + `phoneticTipEs`/`strokeHint`/`comparison`), evaluación ortográfica estricta (`ー`, `っ/ッ`, `は`/`を`/`へ`), intercalado acumulativo (`spiralBridgeCards`) y consolidación de 3 aciertos limpios multi-modalidad en `evaluateBlockAssurance`. | `exercise-engine.ts`, `study-event-log.ts`, `StudyStageScreen.tsx`, `catalog.ts`, `audio/index.ts`, `build-completeness-batches.mjs`; `npm run test`, `npm run check:themes`, `npx vite build`. |
| FUNDAMENTOS-COMPLETO-01 | Cobertura íntegra de Fundamentos (`F.01`–`F.20`, 20/20 capítulos, 138/138 subtemas en `implemented-in-demo`, 64 lecciones `ready`, lecciones `F.08`–`F.20` incluidas), 454 WAV únicos (432 previos + 22 nuevos de `F.15`–`F.20` con `reviewStatus: "sin revisar"`) con **VOICEVOX `九州そら` (Kyushu Sora · Normal `id=16`, Perfil Estudio Cálida `1.05x`)** 48 kHz `soxr` (`intonation=0.95` mora única / `1.08` frases, `pre=0.10s`, `post=0.14s`, moras únicas `consonant>=0.048s` / `vowel>=0.175s`, `kana-ha`/`kana-he` con `'h'`, `highpass=75Hz` + `+1.2dB@280Hz` + `-1.5dB@6.8kHz`, fade 6ms/20ms, `-3.0 dBFS`) servidos desde `public/audio/` con `?v=<sha256[:12]>` sin fallback TTS mixto, máquina de estados estricta `question -> evaluated -> advance` (`card-state-machine.ts`) con guardas IME/keyup/vacío, tarjetas `teaching` proporcionadas en 2 columnas, UI de hiperfoco centrada en zona óptica superior (`max-w-3xl`/`max-w-2xl`, `pb-[7dvh]`), pulso perimetral efímero (`study-page-glow-ok/warn/err` 1.25s) y práctica aislada de escritura/habla. | `rebuild-audio-from-scratch.py`, `card-state-machine.ts`, `audio/index.ts`, `index.css`, `build-completeness-batches.mjs`, `prepare-course.mjs`, `catalog.ts`, `covers.ts`, `kanjivg-strokes.ts`, `StrokeOrderPreview.tsx`, `ManualWritingCanvas.tsx`, `SpeechPracticeBox.tsx`, `StudyStageScreen.tsx`, `TodayScreen.tsx`, `RouteTimelineScreen.tsx`; `test/card-state-machine.test.mjs`, `test/fundamentos-completeness.test.mjs`, `npm run test`, `npx vite build`. |
| ESTUDIO-OPT-01 | Dosificación por micro-oleadas progresivas (`teachingWaveSizeWord: 2`, `teachingWaveSizeKana: 3` en `review-policy.json`: presentar 2 palabras o 3 kanas → práctica inmediata antes de la siguiente oleada → consolidación mixta final), modalidad receptiva **P6** (`japonés → español`, `expectedScript: 'spanish'` sin conversor romaji→kana y tolerante a tildes/artículos/sinónimos) y rotación léxica `wordExerciseSequence: ["P6", "P1", "P6", "P2"]` (~50 % lectura comprensiva P6, ~25 % producción P1, ~25 % dictado auditivo P2; reproducción automática tras confirmar en P1/P3/P4/P5/P6). | `review-policy.json`, `exercise-engine.ts`, `study-event-log.ts`, `session.ts`, `StudyStageScreen.tsx`, `check-content.mjs`, `study-event-log.test.ts`, `study-flow.test.mjs`; `npm run check:content`, `npm run check:themes`, `npm run test`, `npx vite build`. |
| UI-ESTUDIO-OPT-01 | Optimización minimalista de UI de estudio adaptada a TDAH sin códigos internos `(P1–P6)`, sin badges ni ecos duplicados ni iconos decorativos sobre el campo de entrada; selector textual discreto (`Teclado · Trazos · Voz`), detector preventivo no bloqueante de idioma/sistema (`detectInputModeMismatchHint`), respuesta escrita en `30–36 px` (`text-3xl sm:text-4xl`) con `.respuesta-linea::placeholder` discreto (`1rem`, peso normal, opacidad tenue `0.45`/`0.28` en foco y copia neutra `'Tu respuesta'` sin vocabulario que interfiera en la recuperación), pantalla de contraste previo (`showingPreStudyContrast`) con jerarquía amplia (`5xl/6xl` en kana, `xl/2xl` en significados), etiqueta explícita (`La que te toca recordar` destacada con borde de marca vs `La confundiste con`), resalte visual de caracteres diferenciales en pares con raíz compartida (`renderDiffJp`), corrección en `extractContrastLinesFromCatalog` para no mezclar terceros ítems del catálogo cuando existe confusión real distinta, feedback conciso de máximo 2 líneas en tamaño legible (`16–24 px` / `14 px`), sinónimos filtrados solo en `P6` (`filterDistinctSpanishSynonyms`) y pie limpio. Limpieza total de comillas angulares `«»` y barras fonéticas `/.../` alrededor de lecturas y romaji en vistas de estudio. Arquitectura secuencial para gramática/conectores (**GRAMMAR-UI-01**): intro de bloque focalizada con 1 sola oración modelo (`GrammarBridgeIntroView`, sin tira de orden ni leyendas ni tabla de variantes simultáneas), seguida de presentación 1 a 1 en 2 pantallas por conector (`grammarTeachStep`: Vista 1 `'symbol'` en `GrammarSymbolIntroBody` con símbolo centrado gigante y nota breve de qué es/cómo suena → Vista 2 `'examples'` en `GrammarTeachingBody` + `InterlinearSentenceCard` con pestañas `Ejemplo 1 / Ejemplo 2 / Ejemplo 3` exclusivas de ese conector, tipografía japonesa grande, subrayado limpio por pieza y audio dedicado por oración completa `gram-sent-*`/`gram-frag-*` vía `playAudioAssetById`), sin producir scroll vertical en desktop (`1280×720` y `1280×800`). Desgloses de palabras coloreadas agrupados horizontalmente con menor separación (`InterlinearSentenceCard`, `OrthographyContrastBlock`, `GrammarBridgeIntroView`) y jerarquía vertical separada por niveles (Japonés → Romaji → Español → Rol gramatical) aplicada consistentemente en `GrammarBreakdown.tsx`, `StudyStageScreen.tsx` y `RouteTimelineScreen.tsx`. | `src/index.css`, `src/audio/index.ts`, `src/theme-contract.json`, `src/themes/*.json`, `src/course/grammar-schemas.ts`, `src/ui/GrammarBreakdown.tsx`, `src/ui/StrokeOrderPreview.tsx`, `src/ui/ManualWritingCanvas.tsx`, `src/learning/card-state-machine.ts`, `src/learning/exercise-engine.ts`, `src/learning/study-event-log.ts`, `src/screens/StudyStageScreen.tsx`, `src/screens/TodayScreen.tsx`, `src/screens/RouteTimelineScreen.tsx`, `src/screens/CoverageBarsScreen.tsx`, `src/screens/PreferencesLogScreen.tsx`, `test/card-state-machine.test.mjs`, `test/audio-system.test.mjs`, `src/learning/study-event-log.test.ts`; `npm run check:themes`, `npm run check:jp`, `npm run check:content`, `npm run test`, `npx vite build`. |
