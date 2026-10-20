# Shirube: estado vigente

**Paso actual (2026-10-19): Fase 2 — F2-T8 (S), auditada; salida retenida.** Fase 0 quedó cerrada con commits temáticos; D1–D7 aprobadas. F2-T1–T7 completadas (T7 reclasificada de M a L por cambio del esquema 5). T8 confirma build correcto en 185.685/204.800 bytes (+5.389 vs. T6). La salida del README exige no crecer; D4 y §6 cuantifican un techo de 204.800. Se pide a Argon resolver el criterio o recomendar cómo mantenerlo sin crecer; Fase 3 no se abre mientras tanto. Rigen el [plan maestro](plan-maestro/README.md) y las [reglas de ejecución](plan-maestro/reglas-de-ejecucion.md).

**Meta vigente:** «N5 usable de principio a fin». El último corte documentado antes de esta fase registra 162 lecciones, 54 unidades, 357 ítems, 500 objetivos y 1.683 tareas (`npm run check:course`); son cifras de ese corte, no una medición nueva de uso o revisión. Audio publicable, revisión humana del contenido y uso real: pendientes. [Contexto y límites del corte](historial/estado-2026-10-19.md) · [historial de continuidad](continuidad-y-orden.md).

**Build de cierre de Fase 0 (2026-10-19, America/Lima):** `npm run build` terminó con código 0; CSS y JavaScript iniciales: **179.646 bytes gzip / 204.800**, margen 25.154; no incluye ilustraciones ni medios. Vite avisa de chunks >500 kB y de un import dinámico ineficaz. La medición previa a F2-T1 fue 199.920 bytes. El build no acredita revisión lingüística ni uso real.

**Build de cierre de F2-T2 (2026-10-19):** validador con fixtures, `npm run build:ui` y batería `npm run build` terminaron con código 0; la entrada inicial sigue en **179.646 / 204.800 bytes gzip**. No se escribieron tablas de producción ni se modificaron IDs, sesiones o payloads históricos.

**Build de cierre de F2-T4 (2026-10-19):** `npm run build` pasó con **179.553 / 204.800 bytes gzip**. Checks focales y typecheck pasan; QA con fixture confirma reproducción completa antes de responder y transcripción solo tras enviar. No añadió contenido ni medios productivos; conteos siguen en 357 ítems, 1.683 tareas, 500 objetivos, 162 lecciones, 54 unidades y 87 partes. Vite avisa de chunk grande e import dinámico ineficaz. [Evidencia](plan-maestro/ejecucion-f2-t4.md).

**Build de cierre de F2-T5 (2026-10-19):** `npm run build` pasó con **180.296 / 204.800 bytes gzip**. `generate:audio --check`, `check:media`, `build:ui` y QA de créditos en Inicio/Ajustes pasan. El servicio VOICEVOX local no respondió; quedan 11 medios `planned`, 0 referencias en tablas productivas y `ARGON-OPT-10` pendiente. No se declara audio sintetizado ni pronunciación revisada. [Evidencia](plan-maestro/ejecucion-f2-t5.md).

**Cierre de F2-T7/T8 (2026-10-19):** D01 añadió 20 lemas, 2 patrones y 3 lecciones más un repaso; tablas `validado`, revisión `draft`. Validador, checks focales, `build:ui` y `build` pasan. QA navegador inspeccionó tres rutas D01 bloqueadas por prerequisitos/revisión y dos vistas/interacciones de lección; solo la muestra base permitió responder, así que no se atribuye recorrido práctico a D01. Hay 40 referencias de audio planificadas, sin audio nuevo disponible. Entrada: **185.685/204.800 bytes gzip**, +5.389 vs. T6. T8 deja la salida de fase retenida: el README exige no crecimiento, mientras D4/§6 fijan el techo absoluto. Vite mantiene avisos de chunk >500 kB e import dinámico ineficaz. [Ficha PERF-01](funcionalidades/carga-del-curso.md) · [tareas](plan-maestro/fase-2-tareas.md).

## Pendientes con ID

| ID | Estado y siguiente acción | Fuente / evidencia |
|---|---|---|
| F0-GIT | Completada: siete commits temáticos desde F2-T1; artefactos ignorados fuera del índice, copias locales preservadas y árbol limpio al cierre. | `git log`, `git status`, `git ls-files -ci --exclude-standard`; [Fase 0](plan-maestro/README.md#fase-0--higiene-primero-corta). |
| F0-BASE | Completada: `npm run build`, código 0, 179.646/204.800 bytes gzip. | `package.json`, `scripts/check-budget.mjs`; build 2026-10-19. |
| D1–D7 | Aprobadas para guiar Fase 2/3; ajustes de especificación solicitados por Argon registrados en sus documentos. | [Decisiones](plan-maestro/decisiones.md) · [revisión Argon](plan-maestro/revision-argon.md). |
| ARGON-OPT-10 | Pendiente: en T7 se generaron 40 referencias de audio en estado `planned` (51 medios planeados); VOICEVOX local no respondió y no se generó audio nuevo ni se revisó pronunciación. | [Hallazgo opcional 10](plan-maestro/revision-argon.md#seguimiento-de-hallazgos) · D01 en [continuidad](continuidad-y-orden.md). |
| MAT-01 | Autoría/cobertura curricular completa pendiente; conservar IDs y modalidades. | [Plan de construcción](construccion-del-curso-completo.md), `docs/material/`. |
| MAT-02 | Revisión humana del japonés/audio y permisos de publicación pendientes. | `docs/material/revision-linguistica.md`, `docs/material/licencias-y-carencias.md`. |
| VIS-01 | Portadas vinculadas a contenido real, revisión y recursos pendientes; no asignar relleno. | `src/course/cover-plan.json`, [PORTADA-02](funcionalidades/portadas-relacionadas.md). |
| DAT-01 | Cinco perfiles locales y backup integrados en el corte anterior; faltan acceso remoto y casos de restauración. | [Contrato y límites](funcionalidades/perfiles-y-compatibilidad.md). |
| PERF-01 | F2-T7 comprobada: índice esquema 5, exclusiones de repaso global por objetivo; build 185.685/204.800 bytes gzip (+5.389 vs. T6). Bajo el techo absoluto, pero incumple salida F2 de no crecimiento. | `scripts/check-budget.mjs`, [ficha](funcionalidades/carga-del-curso.md), [plan](plan-maestro/README.md#fase-2--canalización-de-producción-código-una-sola-vez). |
| F2-T2 | Completada (L): contrato `schema: 1`, validador de estructura/referencias/ciclos con fixtures y `build:ui` reducido a las guardias aplicables más la UI elegida. No había tablas productivas. | `npm run validate-content-batches`, `npm run build:ui`, `npm run build`; [ficha](funcionalidades/contenido-grafo-y-repasos.md#implementación-del-validador-de-lotes-f2-t2). |
| F2-T3 | Completada (L): generador tabla → artefacto directo para catálogo/payloads, enseñanza y repasos; portada propia pendiente por unidad/lección. Resuelve unidades yōon y exige soporte explícito de estructura para símbolos como っ/ー. Sin tablas productivas. | [Plan/evidencia](plan-maestro/ejecucion-f2-t3.md) · [ficha](funcionalidades/contenido-grafo-y-repasos.md#implementación-del-generador-de-lotes-f2-t3). |
| F2-T4 | Completada (L): escucha `preview` gated, audio completo requerido, transcripción oculta durante pregunta; modelo/publicación requieren pronunciación aprobada. Sin recursos de producción. | [Evidencia y límites](plan-maestro/ejecucion-f2-t4.md). |
| F2-T5 | Completada (L): generador VOICEVOX/Ogg/Opus con SHA-256, términos por voz, créditos en Inicio/Ajustes y estado `planned` cuando el motor no responde. Sin audio sintetizado de producción ni tablas con `audioRef`. | [Evidencia](plan-maestro/ejecucion-f2-t5.md). |
| F2-T6 | Completada (S): `node scripts/metrics.mjs` produce métricas desde payloads, tablas, medios e inventario; 0,18 s; `npm run typecheck` pasa. Corte 2026-10-19: 62 lemas (29 N5), 0 kanji (0/84), 100 patrones (83 N5), 105 lecciones + 57 repasos, 504 tareas independientes, 0 % audio disponible, 0 % revisado, 180.296 bytes gzip. | Salida reproducible: `node scripts/metrics.mjs`; [tarea](plan-maestro/fase-2-tareas.md#7-lista-de-tareas-de-la-fase-2-en-orden-de-ejecución). |
| F2-T7 | Completada (L, reclasificada desde M): D01, 20 lemas, 2 patrones, 3 lecciones y repaso; índice esquema 5, validación y builds pasan. La práctica D01 permanece bloqueada por prerequisitos/revisión draft. | [Tarea](plan-maestro/fase-2-tareas.md#7-lista-de-tareas-de-la-fase-2-en-orden-de-ejecución) · [ficha PERF-01](funcionalidades/carga-del-curso.md). |
| F2-T8 | Auditada; Fase 2 no cerrada. Build pasa bajo 204.800 bytes, pero el README exige que el peso no crezca y D4/§6 describen el techo absoluto. Pedir decisión a Argon antes de abrir D01 completo/Fase 3. | [README](plan-maestro/README.md#fase-2--canalización-de-producción-código-una-sola-vez) · [D4](plan-maestro/decisiones.md#d4--estrategia-de-carga-por-unidad-para-el-presupuesto-de-peso-200-kib) · [continuidad](continuidad-y-orden.md). |
| QA-01 | IME físico, Safari/Firefox, lector de pantalla y dispositivos reales pendientes. | [Historial y límites](historial/estado-2026-10-19.md#pendientes-vigentes). |
| OPS-01 | Manifiesto y frescura automática de verificaciones: propuesta, sin implementación. | [Protocolo](plan-recursos-y-trabajo/README.md). |

## Mapa de archivos

| Área | Entrada responsable |
|---|---|
| Plan y estado | `docs/plan-maestro/`, este archivo, [archivo histórico](historial/estado-2026-10-19.md), [continuidad](continuidad-y-orden.md). |
| Funcionalidades y contratos | [Índice por ID](funcionalidades/README.md), [guía de modificaciones](desarrollo/guia-de-modificaciones.md). |
| Curso, tareas y elegibilidad | `src/course/catalog.ts`, `src/course/`, `scripts/`; fuentes editoriales en `temario-oficial-japones.md` y `temario-01-*.md` a `temario-05-*.md`. |
| UI elegida y temas | `prototipo-ui/`, `src/main.tsx`, `src/themes/`, `src/theme-contract.json`. |
| Sesión, evidencia y perfiles | `src/course/session.ts`, `src/course/evidence.ts`, `src/learning/profile-store.ts`. |
| Medios y portadas | `src/course/media-catalog.json`, `src/course/cover-plan.json`, `prototipo-ui/assets/`. |
| Builds y métricas | `package.json`, `scripts/check-budget.mjs`; las métricas de curso vigentes deben salir de scripts. |

La [versión extensa anterior](historial/estado-2026-10-19.md) conserva antecedentes, fechas, comprobaciones y límites. Consultar su sección pertinente antes de reutilizar cifras o afirmar que un lote fue revisado, usado o publicable.
