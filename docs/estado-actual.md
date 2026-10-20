# Shirube: estado vigente

**Paso actual (2026-10-19): Fase 3 — completar las portadas base pendientes de Fundamentos; después producir D01–D12 por dominio.** Fases 0–2 cerradas. T8 confirmó con métricas de script y build el límite sin crecimiento: **180.292/180.296 bytes gzip**. D1–D8 rigen el trabajo; no abrir el lote siguiente sin terminar la salida vigente. [Plan maestro](plan-maestro/README.md) · [reglas](plan-maestro/reglas-de-ejecucion.md).

**Meta vigente:** «N5 usable de principio a fin». El último corte documentado antes de esta fase registra 162 lecciones, 54 unidades, 357 ítems, 500 objetivos y 1.683 tareas (`npm run check:course`); son cifras de ese corte, no una medición nueva de uso o revisión. Audio publicable, revisión humana del contenido y uso real: pendientes. [Contexto y límites del corte](historial/estado-2026-10-19.md) · [historial de continuidad](continuidad-y-orden.md).

**Build de cierre de Fase 0 (2026-10-19, America/Lima):** `npm run build` terminó con código 0; CSS y JavaScript iniciales: **179.646 bytes gzip / 204.800**, margen 25.154; no incluye ilustraciones ni medios. Vite avisa de chunks >500 kB y de un import dinámico ineficaz. La medición previa a F2-T1 fue 199.920 bytes. El build no acredita revisión lingüística ni uso real.

**Build de cierre de F2-T2 (2026-10-19):** validador con fixtures, `npm run build:ui` y batería `npm run build` terminaron con código 0; la entrada inicial sigue en **179.646 / 204.800 bytes gzip**. No se escribieron tablas de producción ni se modificaron IDs, sesiones o payloads históricos.

**Build de cierre de F2-T4 (2026-10-19):** `npm run build` pasó con **179.553 / 204.800 bytes gzip**. Checks focales y typecheck pasan; QA con fixture confirma reproducción completa antes de responder y transcripción solo tras enviar. No añadió contenido ni medios productivos; conteos siguen en 357 ítems, 1.683 tareas, 500 objetivos, 162 lecciones, 54 unidades y 87 partes. Vite avisa de chunk grande e import dinámico ineficaz. [Evidencia](plan-maestro/ejecucion-f2-t4.md).

**Build de cierre de F2-T5 (2026-10-19):** `npm run build` pasó con **180.296 / 204.800 bytes gzip**. `generate:audio --check`, `check:media`, `build:ui` y QA de créditos en Inicio/Ajustes pasan. El servicio VOICEVOX local no respondió; quedan 11 medios `planned`, 0 referencias en tablas productivas y `ARGON-OPT-10` pendiente. No se declara audio sintetizado ni pronunciación revisada. [Evidencia](plan-maestro/ejecucion-f2-t5.md).

**Cierre de F2-T7 y resolución Argon para F2-T8/T9 (2026-10-19):** D01 añadió 20 lemas, 2 patrones y 3 lecciones más un repaso; tablas `validado`, revisión `draft`. Validador, checks focales, `build:ui` y `build` pasan. Entrada: **185.685/204.800 bytes gzip**, +5.389 vs. T6. Argon resolvió la retención de `F2-T8` añadiendo `F2-T9` (compactación esquema 6 de plantillas de `prerequisiteReasons` para bajar a `≤ 180.296 B gzip` + pipeline de portadas vectoriales progresivas `D8` con hoja de contacto PNG para inspección multimodal de Luna). [Ficha PERF-01](funcionalidades/carga-del-curso.md) · [tareas](plan-maestro/fase-2-tareas.md).

**Build de cierre de F2-T9 (2026-10-19):** `check:course`, `check:covers`, `check:media`, `check:lesson-payloads`, `check:course-route`, `check:content-batches`, `build:ui` y `build` pasan. Entrada inicial: **180.292/204.800 bytes gzip**, 4 bytes bajo el límite de T8 (180.296). Métricas del script: 82 lemas (49 N5), 0 kanji (0/84), 102 patrones (85 N5), 108 lecciones curriculares/58 repasos, 628 tareas independientes; 35/163 portadas asignadas, 128 pendientes; 0 % con audio y 0 % revisión humana. Sin medios publicables. [Ejecución F2-T9](plan-maestro/ejecucion-f2-t9.md) · [hoja visual](../output/cover-sheets/d01-pilot.png).

**Cierre de F2-T8 (2026-10-19):** `node scripts/metrics.mjs` midió 82 lemas (49 N5), 0 kanji (0/84), 102 patrones (85 N5), 108/58 lecciones curriculares/repaso, 628 tareas independientes, 0 % audio, 0 % revisión humana y 35/163 portadas. El build completo pasa con **180.292 bytes gzip**, 4 bytes bajo el umbral de no crecimiento. Fase 2 cerrada; comienza Fase 3 con las portadas pendientes de Fundamentos/base. [F2-T8](plan-maestro/fase-2-tareas.md#7-lista-de-tareas-de-la-fase-2-en-orden-de-ejecución) · [estado de ejecución T9](plan-maestro/ejecucion-f2-t9.md).

## Pendientes con ID

| ID | Estado y siguiente acción | Fuente / evidencia |
|---|---|---|
| F0-GIT | Completada: siete commits temáticos desde F2-T1; artefactos ignorados fuera del índice, copias locales preservadas y árbol limpio al cierre. | `git log`, `git status`, `git ls-files -ci --exclude-standard`; [Fase 0](plan-maestro/README.md#fase-0--higiene-primero-corta). |
| F0-BASE | Completada: `npm run build`, código 0, 179.646/204.800 bytes gzip. | `package.json`, `scripts/check-budget.mjs`; build 2026-10-19. |
| D1–D8 | Aprobadas para guiar Fase 2/3, incluyendo D8 (portadas e iconos vectoriales progresivos por unidad y lección + hoja de contacto visual para Luna). | [Decisiones](plan-maestro/decisiones.md) · [revisión Argon](plan-maestro/revision-argon.md). |
| ARGON-OPT-10 | Pendiente: en T7 se generaron 40 referencias de audio en estado `planned` (51 medios planeados); VOICEVOX local no respondió y no se generó audio nuevo ni se revisó pronunciación. | [Hallazgo opcional 10](plan-maestro/revision-argon.md#seguimiento-de-hallazgos) · D01 en [continuidad](continuidad-y-orden.md). |
| MAT-01 | Autoría/cobertura curricular completa pendiente; conservar IDs y modalidades. | [Plan de construcción](construccion-del-curso-completo.md), `docs/material/`. |
| MAT-02 | Revisión humana del japonés/audio y permisos de publicación pendientes. | `docs/material/revision-linguistica.md`, `docs/material/licencias-y-carencias.md`. |
| VIS-01 | Pipeline D8 implementado; 35/163 destinos asignados. Las cuatro cubiertas D01 están enlazadas e inspeccionadas técnicamente. Siguiente: completar Fundamentos/base y luego D01–D12; mantener 128 pendientes hasta definir contenido y recurso adecuado. | `src/course/cover-plan.json`, [PORTADA-02](funcionalidades/portadas-relacionadas.md), [D8](plan-maestro/decisiones.md#d8--portadas-e-iconos-vectoriales-progresivos-por-unidad-y-subunidad-en-navegación-vis-01--portada-02). |
| DAT-01 | Cinco perfiles locales y backup integrados en el corte anterior; faltan acceso remoto y casos de restauración. | [Contrato y límites](funcionalidades/perfiles-y-compatibilidad.md). |
| PERF-01 | F2-T9 comprobada en esquema 6; build `180.292/180.296 B gzip`, ≤ límite de cierre y ≤ 204.800 B de Fase 3. | `scripts/check-budget.mjs`, [ficha](funcionalidades/carga-del-curso.md), [D4](plan-maestro/decisiones.md#d4--estrategia-de-carga-por-unidad-para-el-presupuesto-de-peso-200-kib-gzip). |
| F2-T2 | Completada (L): contrato `schema: 1`, validador de estructura/referencias/ciclos con fixtures y `build:ui` reducido a las guardias aplicables más la UI elegida. No había tablas productivas. | `npm run validate-content-batches`, `npm run build:ui`, `npm run build`; [ficha](funcionalidades/contenido-grafo-y-repasos.md#implementación-del-validador-de-lotes-f2-t2). |
| F2-T3 | Completada (L): generador tabla → artefacto directo para catálogo/payloads, enseñanza y repasos; portada propia pendiente por unidad/lección. Resuelve unidades yōon y exige soporte explícito de estructura para símbolos como っ/ー. Sin tablas productivas. | [Plan/evidencia](plan-maestro/ejecucion-f2-t3.md) · [ficha](funcionalidades/contenido-grafo-y-repasos.md#implementación-del-generador-de-lotes-f2-t3). |
| F2-T4 | Completada (L): escucha `preview` gated, audio completo requerido, transcripción oculta durante pregunta; modelo/publicación requieren pronunciación aprobada. Sin recursos de producción. | [Evidencia y límites](plan-maestro/ejecucion-f2-t4.md). |
| F2-T5 | Completada (L): generador VOICEVOX/Ogg/Opus con SHA-256, términos por voz, créditos en Inicio/Ajustes y estado `planned` cuando el motor no responde. Sin audio sintetizado de producción ni tablas con `audioRef`. | [Evidencia](plan-maestro/ejecucion-f2-t5.md). |
| F2-T6 | Completada (S): `node scripts/metrics.mjs` produce métricas desde payloads, tablas, medios e inventario; 0,18 s; `npm run typecheck` pasa. Corte 2026-10-19: 62 lemas (29 N5), 0 kanji (0/84), 100 patrones (83 N5), 105 lecciones + 57 repasos, 504 tareas independientes, 0 % audio disponible, 0 % revisado, 180.296 bytes gzip. | Salida reproducible: `node scripts/metrics.mjs`; [tarea](plan-maestro/fase-2-tareas.md#7-lista-de-tareas-de-la-fase-2-en-orden-de-ejecución). |
| F2-T7 | Completada (L, reclasificada desde M): D01, 20 lemas, 2 patrones, 3 lecciones y repaso; índice esquema 5, validación y builds pasan. La práctica D01 permanece bloqueada por prerequisitos/revisión draft. | [Tarea](plan-maestro/fase-2-tareas.md#7-lista-de-tareas-de-la-fase-2-en-orden-de-ejecución) · [ficha PERF-01](funcionalidades/carga-del-curso.md). |
| F2-T9 | Completada (L): esquema 6; cuatro razones estándar, IDs/defaults compactos con contrato rehidratado; D01 tiene cuatro portadas seleccionadas, generadas y enlazadas; hoja de contacto inspeccionada; build `180.292/180.296 B gzip`. | [Ejecución](plan-maestro/ejecucion-f2-t9.md) · [ficha PERF-01](funcionalidades/carga-del-curso.md) · [ficha PORTADA-02](funcionalidades/portadas-relacionadas.md). |
| F2-T8 | Completada (S): métricas registradas desde `metrics.mjs`; build completo `180.292/180.296 B gzip`; salida de Fase 2 satisfecha. Fase 3 abre con portadas pendientes de Fundamentos/base. | [F2-T8](plan-maestro/fase-2-tareas.md#7-lista-de-tareas-de-la-fase-2-en-orden-de-ejecución) · [plan maestro](plan-maestro/README.md). |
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
