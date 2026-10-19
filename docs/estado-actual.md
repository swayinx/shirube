# Shirube: estado vigente

**Paso actual (2026-10-19): Fase 0 — higiene, clase M.** El [plan maestro](plan-maestro/README.md) fija el orden y las [reglas de ejecución](plan-maestro/reglas-de-ejecucion.md) fijan el ritmo. La salida de Fase 0 sigue pendiente: separar commits, retirar del índice solo artefactos ignorados y dejar el árbol limpio. Por petición expresa se trabajará F2-T1 como tarea aislada; esto no declara cerradas Fase 0/1 ni autoriza F2-T2.

**Meta vigente:** «N5 usable de principio a fin». El último corte documentado antes de esta fase registra 162 lecciones, 54 unidades, 357 ítems, 500 objetivos y 1.683 tareas (`npm run check:course`); son cifras de ese corte, no una medición nueva de uso o revisión. Audio publicable, revisión humana del contenido y uso real: pendientes. [Contexto y límites del corte](historial/estado-2026-10-19.md) · [historial de continuidad](continuidad-y-orden.md).

**Línea base (2026-10-19, America/Lima):** `npm run build` terminó con código 0; CSS y JavaScript iniciales: **199.920 bytes gzip / 204.800**, margen 4.880; no incluye ilustraciones ni medios. Vite avisó de chunks >500 kB y de un import dinámico ineficaz; el build no acredita QA de navegador, revisión lingüística ni uso real.

## Pendientes con ID

| ID | Estado y siguiente acción | Fuente / evidencia |
|---|---|---|
| F0-GIT | Separar el trabajo previo en commits temáticos; confirmar propuesta y retirar del índice únicamente los artefactos ignorados. No borrar archivos del disco. | `git status`, `.gitignore`, [Fase 0](plan-maestro/README.md#fase-0--higiene-primero-corta). |
| F0-BASE | Comprobado el 2026-10-19: `npm run build`, código 0 y 199.920 bytes gzip iniciales. | `package.json`, `scripts/check-budget.mjs`. |
| D1–D7 | Aprobadas para guiar Fase 2/3; ajustes de especificación solicitados por Argon registrados en sus documentos. | [Decisiones](plan-maestro/decisiones.md) · [revisión Argon](plan-maestro/revision-argon.md). |
| ARGON-OPT-10 | Pendiente para F2-T5/T7: el audio debe poder quedar `planned` si VOICEVOX local no está disponible y pasar a `available` solo con archivo y SHA-256 comprobados. | [Hallazgo opcional 10](plan-maestro/revision-argon.md#seguimiento-de-hallazgos). |
| MAT-01 | Autoría/cobertura curricular completa pendiente; conservar IDs y modalidades. | [Plan de construcción](construccion-del-curso-completo.md), `docs/material/`. |
| MAT-02 | Revisión humana del japonés/audio y permisos de publicación pendientes. | `docs/material/revision-linguistica.md`, `docs/material/licencias-y-carencias.md`. |
| VIS-01 | Portadas vinculadas a contenido real, revisión y recursos pendientes; no asignar relleno. | `src/course/cover-plan.json`, [PORTADA-02](funcionalidades/portadas-relacionadas.md). |
| DAT-01 | Cinco perfiles locales y backup integrados en el corte anterior; faltan acceso remoto y casos de restauración. | [Contrato y límites](funcionalidades/perfiles-y-compatibilidad.md). |
| PERF-01 | Medir el presupuesto gzip en el build de esta fase y conservar el límite. | `scripts/check-budget.mjs`, [ficha](funcionalidades/carga-del-curso.md). |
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
