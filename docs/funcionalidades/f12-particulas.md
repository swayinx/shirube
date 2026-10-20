# F12-AUTORÍA-01 — Grafía contextual de partículas は・へ・を

> Los bullets siguientes conservan el corte de preparación del 2026-10-17 como
> antecedente. Su estado de runtime, requisitos y evidencia actualizados están
> en «Integración raíz y resultado» al final.

- **Finalidad y estado:** integrada en raíz en **draft/preview** para F.12.1–.3.
  No acredita F.12 por omisión/elipsis ni por contenido no enseñado. No acredita
  revisión humana, derechos, medios ni publicación.
- **Contrato:** tres objetivos de recuperación de grafía, con una tarea
  `short-answer` independiente por lección, entrada hiragana por teclado y una
  variante exacta: は, へ o を. La enseñanza precede y nombra cada uso y contraste
  de lectura. Las consignas requieren completar una frase explícita; omitir la
  partícula no está aceptado. No se modifican evaluadores.
- **Fuente responsable:** `src/course/f12-particles-batch.json` (schema 1).
  IDs: `pattern.f12.particle-wa/e/o`,
  `obj.pattern.f12.particle-wa/e/o.written-structure-retrieval`,
  `batch.f12.f12-1/2/3`, `ud.fund.f12-1/2/3`, `part.f12.1/2/3`.
- **Reglas y fuentes:** F.12.1–.3 bajo el ancla existente `#F-12` en
  `temario-01-fundamentos.md`; los contextos
  本を読みます, 駅へ行きます y la alternativa 学校に行きます se citan desde
  N5.09 en
  `temario-02-n5-n4.md`; la frase わたしはマルシアです se cita desde
  `src/course/n5-communication-batch.json`. はな pertenece a F.12.4 y queda
  fuera de enseñanza y evaluación aquí. 駅に行きます también aparece como
  alternativa natural en N5.09.2; esta tarea evalúa la grafía del modelo con へ,
  no una elección semántica, y no acepta ni enseña に. Son ejemplos/descriptores internos;
  no prueban que requisitos N5 estén integrados o disponibles. Sin investigación
  externa o licencia de medios en este hito. F.12.3 enseña que を generalmente se
  realiza o, pero la tarea solo evalúa escritura. Las actividades comunicativas
  que requieran vocabulario adicional quedan pendientes de cotejo. Los
  `prerequisites` vacíos de los tres objetivos son provisionales: los prerrequisitos
  de kana y léxico se calcularán al integrar y no afirman elegibilidad.
- **Entradas/salidas:** frase escrita con hueco explícito → un kana exacto.
  Ayudas, explicaciones y elipsis no son evidencia independiente. No se evalúa
  pronunciación, escucha, escritura manual ni producción libre.
- **Funciones y consumidores:** aún sin función ni consumidor en runtime. Al
  integrar: adaptador `f12-particles-batch.ts`, plan de enseñanza y su proyección;
  catálogo/eligibilidad solo tras definir requisitos válidos.
- **Cómo modificar:** editar únicamente la fuente JSON, manteniendo IDs; añadir
  nuevos usos solo con enseñanza, ejemplos, tarea independiente, origen/licencia,
  requisitos demostrados y prueba positiva/negativa en la guardia. Si cambia un
  ID ya persistido, requerirá política de migración antes de integración.
- **Persistencia:** no genera intentos ni altera claves existentes en estado
  preparado; no cambia datos anteriores.
- **Recursos/dependencias:** sin recursos multimedia; portadas de cada unidad y
  parte están `pending-selection`. No crear portadas de relleno.
- **Comprobaciones:** `node scripts/check-f12-particles-batch.mjs` — código 0,
  2026-10-17: 3 ítems, 3 objetivos, 3 lecciones; respuestas ligadas a la forma
  objetivo y rechazo directo de に en respuestas de F.12.2. JSON y enlaces locales/ancla
  `#F-12` — código 0. No se ejecutaron builds, checks globales, navegador,
  adaptador ni QA curricular.
- **Pendiente y dependencias:** integrar en ventana coordinada con QA N5. Rutas
  compartidas necesarias: `scripts/generate-teaching-runtime.mjs`,
  `src/course/catalog.ts`, `src/course/eligibility.ts`,
  `src/course/course-batch-adapter.ts` (consumo de contrato existente, sin
  modificarlo salvo necesidad concreta), `package.json`; nuevas rutas runtime
  asignadas al integrador: `src/course/f12-particles-batch.ts`,
  `src/course/f12-particles-teaching.ts`. Generar, no editar a mano,
  `src/course/f12-particles-batch.runtime.json` y
  `src/course/f12-particles-batch.teaching.json`. Ver el detalle de integración,
  checks y QA en `docs/plan-curso-final/lote-f12-particulas.md`. Pendientes:
  cotejo de requisitos/vocabulario y progresión en fuentes primarias, revisión
  humana, derechos/medios, integración completa, build y recorrido navegador.

## Integración raíz y resultado (2026-10-18)

**Contrato efectivo:** el catálogo conserva IDs fuente y expone metadata ligera;
los cuerpos completos de F12 se cargan bajo demanda para Estudio, Práctica y
repasos unitarios/mixtos. Cada uno de los seis payloads tiene SHA-256. El repaso
mixto solo recibe el objetivo después de presentación y gates elegibles. La UI
verifica identidad de lesson/task/item/objective antes de evaluar o registrar un
intento; un fallo de carga/integridad no añade respuesta. Session sigue v1.

**Reglas y referencias:** se conservan `source.f12.*`, las tareas escritas y el
alcance inicial de F.12.1–.3 descrito arriba. Los prerrequisitos concretos están
en el JSON de lote. La metadata omite tareas/contenido; el payload runtime es la
fuente del texto de estudio y sus tareas. No se convierte el ejemplo de frase en
un objetivo léxico ni en cobertura completa de N5.

**Flujo y consumidores:** metadata de catálogo → seleccionar actividad → cargar
y comprobar payload → presentar enseñanza → responder por teclado en práctica o
repaso → evento append-only con IDs originales. El contrato vive en
`lesson-payload-contract.ts`; metadata en `f12-catalog-metadata.json`; los
generadores/checkers son `generate-f12-catalog-metadata.mjs`,
`generate-lesson-payloads.mjs`, `check-f12-catalog-metadata.mjs`,
`check-lesson-payloads.mjs` y `check-course-content-boundary.mjs`. Consumidores
UI: `study-introduction.tsx`, `beginner-practice.tsx`, `beginner-input.ts` e
`inicio-cero.tsx`; reviews derivan de `review-catalog.ts`.

**Cómo modificarlo:** editar el batch fuente y plan de enseñanza dueño;
regenerar metadata, proyecciones/índices y payloads; actualizar guardias y
verificar hash/frontera, catálogo, teaching, reviews, ruta, tipos y presupuesto.
No editar índices, runtime ni manifiestos a mano. Los IDs existentes no se
renombran. Esta ficha no autoriza cambiar evaluadores globales.

**Datos anteriores:** se añadieron tres ítems, tres objetivos, tres lecciones,
tres unidades y tres partes; sus tres tareas de práctica alimentan tres tareas
por repaso unitario y tres entradas derivadas en la cola global. No se reescribió el prefijo histórico
110/216/296 ni IDs K/`こ`, N2 o N5. Conteo final deduplicado: 267 ítems, 379
objetivos, 1354 tareas, 131 lecciones, 48 unidades y 59 partes; Session v1.
Build raíz anterior a la corrección de metadata: 199,1/200 KiB gzip; el resultado vigente corregido queda registrado en «Límites/siguiente acción».

**QA y comprobaciones:** `build.log` registra guardias del catálogo, F12,
metadata, payload SHA-256, frontera de 71 módulos, N5, fundamentals, teaching,
ruta, reviews, typecheck y build. Chromium Incognito completó F.12.1 desde la
explicación; una respuesta con pista quedó asistida y otra, en segunda ronda sin
ayuda, independiente. Ambas persistieron tras recarga. El perfil tenía 36
eventos sintéticos de prerrequisitos para QA; no son aprendizaje humano. La cola
mixta de 22 tareas incluyó
`review.all.obj.pattern.f12.particle-wa.written-structure-retrieval`; el payload
conservó IDs de tarea, objetivo e ítem. [Reporte](../../output/playwright/f12/root-integration-20261018/qa.json) · [captura](../../output/playwright/f12/root-integration-20261018/mixed-review-preview.png) · [log histórico](../../output/verification/f12-reconcile-20261018/build.log) · [build vigente de esta entrega](../../output/verification/n5-communication-package-20261018/build.log).
Después de guardar la evidencia se eliminó IndexedDB del perfil Incognito de QA;
no quedan intentos sintéticos en la app.

**Límites/siguiente acción:** lecciones/repasos continúan draft/preview; guardia de reviews prueba fallo de identidad de payload, pero no una colisión adversa independiente por `itemId`/`objectiveId`/`kind`; no se simuló alteración real de hash para confirmar ausencia de intento. Session v1 y prefijo histórico 110/216/296 siguen preservados; K/こ, N2 y N5 no se sobrescribieron y N5 no se declara completo. Build corregido: `build:ui` y `build` código 0, 199,0/200 KiB gzip; evidencia vigente de esta entrega: [build.log](../../output/verification/n5-communication-package-20261018/build.log). `check:course` 267 ítems/379 objetivos/1354 tareas/131 lecciones/48 unidades/59 partes, 884 IDs y 943/943 aristas sin ciclos. Checks F12, metadata, payload, frontera, teaching, reviews/session, N5 y fundamentals, además de typechecks, código 0. No QA browser nueva: la vista de Estudio conserva su flujo verificado y Inicio/recorrido solo pierden el intro anticipado.

Chromium previo cubrió F.12.1; no recorrió F.12.2/.3. Las seis portadas siguen `pending-selection`, sin arte de relleno. Revisión lingüística, fuentes/derechos, medios y publicación siguen pendientes; no declarar cobertura humana ni curso N5 completo.
