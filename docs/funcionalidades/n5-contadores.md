# N5.05.2–.5 · Contadores seleccionados

**Estado:** integrado en preview, contenido draft. N5.05.4 cubre solo ～つ e
いくつ. No acredita aprendizaje humano ni publicación. Actualizado 2026-10-18.

## Contrato y alcance

Una unidad didáctica agrupa cuatro prácticas parciales con 15 tareas de
respuesta breve en hiragana por teclado y 14 objetivos únicos. Cada tarea tiene
una respuesta explícita, sin variantes o separadores implícitos. La segunda
aparición de さんぼん comparte `itemId`/`objectiveId` con la primera: contexto
distinto, misma forma y misma dimensión, sin atribución de un segundo dominio.

N5.05.2: ひとり, ふたり, さんさい, じゅっさい. N5.05.3: にまい, にさつ,
さんぼん. N5.05.4: ふたつ e いくつ, sin oración ni partículas. N5.05.5:
ひとり, ふたり, ひとつ, ふたつ, いっぽん y práctica repetida de さんぼん.
～個, ～回, はたち, paradigmas completos, kanji, audio, escucha, habla y escritura
manual quedan fuera. Las cuatro partes editoriales permanecen `partial`.

Cada forma se enseña antes de la tarea. Los objetivos enlazan los kana a sus
prerrequisitos canónicos de lectura; los grupos yōon se enlazan como unidades,
y っ reutiliza el objetivo canónico de sokuon. Los requisitos permanecen
síncronos en índice esquema 2; enseñanza, estímulos y respuestas están en
payloads lazy SHA-256. Session v1 y las 154 lecciones anteriores permanecen
intactas; se anexan cuatro prácticas y un repaso (159 total).

## Fuente y estado editorial

The Japan Foundation, *Marugoto Starter A1 Wordbook*, p.81 impresa, se verificó
por descarga y extracción de texto en 2026-10-18. Incluye la tabla numérica y
filas de contadores de donde se seleccionan las formas; no implica licencia ni
revisión lingüística. Irodori Grammar Notes p.15/L6-18 se consultó y se retiró
como respaldo porque describe selección de comida, no estos contadores.

No se asignan recursos multimedia ni portadas de relleno. La unidad y cada
subunidad tienen portadas propias pendientes de selección. Derechos/licencia,
revisión humana de japonés, pronunciación y publicación siguen pendientes.

## Archivos y mantenimiento

- Fuente: [`n5-counters-batch.json`](../../src/course/n5-counters-batch.json).
- Proyección: `n5-small-batches.ts`, `generate-n5-small-catalog-metadata.mjs`,
  `generate-lesson-payloads.mjs` y catálogo runtime.
- Las notas de ejemplo proyectan cada respuesta de tarea como modelo visible en
  enseñanza; no crean tareas ni intentos. `check-n5-counters-batch.mjs` compara
  respuestas fuente con notas de ejemplos en los cuatro payloads generados y
  falla si la proyección falta o diverge.
- Ante error de carga/hash, la UI conserva la sesión y ofrece `Recargar y
  reintentar`. Chromium confirmó un fallo de chunk seguido de éxito tras recarga
  por teclado; el import dinámico fallido permanece cacheado por Chromium dentro
  del mismo documento aunque se elimine la promesa de aplicación, por eso el
  reintento crea un documento nuevo. Sin reintento automático ni bucle.
- Guardia: `npm run check:n5-counters`; integra referencias, paridad fuente→payload,
  orden, payload, contrato hiragana/teclado y negativos. La guarda general de catálogo,
  elegibilidad, enseñanza, reviews y payloads se ejecuta en `build:ui`/`build`.
- QA Chromium aislado recorrió N5.05.2 con cuatro respuestas por teclado
  (`ひとり`, `ふたり`, `さんさい`, `じゅっさい`), cierre 4/4 y persistencia
  tras recarga. `じゅっさい` cubre el caso límite de diez años. Diez intentos
  sintéticos de prerrequisitos habilitaron la vista previa; ni esos intentos ni
  las cuatro respuestas UI son aprendizaje humano. IME físico no verificado.
- Mapa y reporte: `output/verification/n5-counters-package-20261018/catalog-map.json`
  y `output/playwright/n5-counters-package-20261018/report.json`.
- Verificación de corrección (2026-10-18): `npm run build:ui` y `npm run build`
  pasaron; medición final root **198.630/204.800 bytes gzip**, margen 6.170.
  `git diff --check` en rutas modificadas pasó; el alcance global devuelve código 2
  por whitespace en cambios locales preexistentes ajenos, preservados.
  Payload N5.05.5 contiene modelos `ひとり`, `ふたり`, `ひとつ`, `ふたつ`,
  `いっぽん`, `さんぼん`; la paridad se comprobó para las cuatro lecciones.
  [Reporte Chromium de fallo→reintento](../../output/playwright/n5-counters-retry-20261018/retry-report.json)
  confirma un fallo inducido, reintento con Enter y recuperación del primer taskId
  de N5.05.5. No recorrió la práctica completa. Los comandos de checks y su
  resultado de presupuesto están en el [manifest de corrección](../../output/verification/n5-counter-correction-20261018/build-manifest.json)
  y [log](../../output/verification/n5-counter-correction-20261018/budget.log);
  el presupuesto previo 198.627 queda reemplazado por esta medición. Siguen pendientes revisión humana,
  IME físico, derechos, medios, portadas y publicación.

Los cambios anteriores no reciben intentos, fechas o presentaciones inventadas.
