# N5-PUENTE-VERBAL-01 — paradigma cortés y entrada de diccionario

- **Finalidad/estado:** integrada en catálogo draft/preview para N5.07.1–.4,
  dentro de la unidad compartida `ud.n5.verb-bridge` con N5.08. No afirmar
  revisión aprobada, cobertura editorial completa ni aprendizaje.
- **Contrato:** cuatro lecciones draft con enseñanza, práctica apoyada y 20 tareas
  independientes por teclado, una por lexema y forma. Hay 20 objetivos
  observables ligados a su forma/item concreto. Paradigma ～ます／～ません／～ました／
  ～ませんでした; en N5.07.4, reconocimiento semántico de forma de diccionario
  junto a ～ます, sin producción de conversiones ni tarea de reconocimiento
  diccionario→～ます. Las 16 producciones usan `kind: writing` y dimensión `written-form-production`; meaning usa `kind: meaning` y evalúa `Item.meaning/meanings`. `acceptedAnswers` no es requisito de `writing`: `session.ts` evalúa contra `Item.form/forms`; `validateTaskContract` solo exige respuestas declaradas a `short-answer`.
- **Fuente responsable:** `src/course/n5-verb-bridge-batch.json`; inventario
  cerrado de のむ, たべる, いく, する. Los datos y respuestas pertenecen al
  paquete, no a vista/evaluador. Entrada/salida: contexto + respuesta declarada; kana de respuesta o texto español según `responseSpec`. Los contextos visibles de meaning no incluyen `Item.meaning/meanings`. Las lecturas romaji de `Item.reading` son metadatos de autoría revisables, no pronunciación auditiva ni audio.
- **Reglas/fuentes:** Irodori Starter Grammar Notes L5-25–26 y Starter L17-24,
  referencias, afirmaciones y licencias anotadas en el
  JSON y en [informe de lote](../plan-curso-final/lote-n5-puente-verbal.md).
  Ejemplos propios; formas candidatas distintas del ejemplo 飲む requieren
  verificación humana. La evaluación meaning replica `session.ts`: NFKC, trim, minúsculas españolas y colapso de espacios sobre `Item.meaning/meanings`; no se añaden sinónimos sin revisión lexicográfica. La fecha no pasada se interpreta por contexto. Sin F.12,
  partículas, kanji, medios ni competencia oral.
- **Archivos/consumidores:** `n5-verb-bridge-batch.json` →
  `n5-verb-bridge-runtime.ts` → `generate-n5-runtime.mjs` → metadata ligera del
  catálogo y payload diferido; enseñanza adaptada en `n5-verb-teaching.ts` y
  completa solo en índice/payload. `teaching.ts` conserva únicamente la API y los
  planes eager. Los stubs N5 mantienen IDs y revisión, con forma/lectura vacías;
  el payload restaura ítems, tareas, formas y planes completos al abrir la lección.
  La evaluación usa
  `Item.form/forms` y `Item.meaning/meanings`; no consume respuestas editoriales.
  Guardias `check:n5-verb-bridge`, `check:course`, `check:teaching` y
  `check:eligibility`, incluidas en `build` y `build:ui`.
- **Cómo modificar:** editar inventario y sus formas/IDs/fuentes en el JSON;
  actualizar teaching, tasks, variantes y kanaRequirements de forma coherente;
  ampliar la guardia para toda forma o contrato nuevo. No cambiar IDs que puedan
  persistirse después de integrar sin política de migración.
- **Datos anteriores:** IDs del lote preservados; no se reescriben sesiones ni
  intentos. Se conservan Session v1 y prefijo histórico 110/216/296.
- **Comprobaciones:** `npm run check:n5-verb-bridge` valida referencias
  y compatibilidad con `Task`, `validateTaskContract`, `matchesMeaning` y
  normalización runtime. La guardia integrada `check:course` enlaza tareas,
  ítems, objetivos, unidad y prerrequisitos; `check:teaching` valida los planes y
  su gate draft.
- **Presupuesto (2026-10-18):** la separación de teaching deja el build raíz en
  209,1 KiB; al compactar los 51 stubs N5 (`id`, forma/lectura vacías, revisión)
  baja a 207,4/200 KiB gzip. `build:ui` pasa; el build raíz sigue bloqueado por
  7,4 KiB sobre límite. Inicio no descarga los payloads; Chromium solicitó solo
  índice + JSON de N5.07.1 (4 ítems, 4 tareas, 2 pasos) y N5.08.1 (6 ítems,
  12 tareas, un paso, forma `はたらきます`). Un perfil vacío sigue bloqueado como se
  espera. No se repitió práctica completa: la preparación de 18 requisitos no
  satisfizo el gate de tarea; el informe previo conserva el recorrido con Ayuda/
  conversión romaji y seis timeouts de locators. Sin IME físico ni evidencia de
  aprendizaje.
- **Límites/siguiente acción:** kana requeridos enlazados a objetivos canónicos,
  incluidos F.05/F.07 cuando corresponde; elegibilidad se valida con el contrato
  compartido, sin declarar prerrequisitos aprendidos. Chromium QA preview cubrió
  explicación/modelos, Ayuda y conversión de teclado usando prerrequisitos
  sintéticos etiquetados; falta QA con IME físico y revisión japonesa humana.
  «Ayer» permanece traducido porque きのう depende del prerrequisito editorial N5.06.2, no integrado; no se exige como kana ni se presupone disponible. する es
  representante irregular aislado, sin extenderlo a compuestos. Se conservan los
  IDs locales `batch.n5.verb.*`, `pattern.n5.verb-*`, `obj.n5.verb.*`; cualquier
  cambio por convención legacy se decidirá con migración. F.12 es
  pendiente no satisfecho. Ver los pasos exactos y cierre en
  el informe enlazado.
