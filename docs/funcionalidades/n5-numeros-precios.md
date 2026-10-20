# N5-NUMEROS-PRECIOS-01 — números cardinales, precios y cuantificación inicial

- **Estados (2026-10-18):** fuente y runtime en preview `draft`, alcance parcial limitado a `N5.05.1` y `.6`; 4 lecciones de práctica/7 tareas y una review de unidad generada, 5 lecciones runtime. IDs: prácticas 144–147, `review.unit.ud.n5.numbers-prices` en 152. Teléfono diferido, tope 10.000. QA Chromium curricular previa sintética cubre transferencia 9.200 frente a 2.900 y precio 2.900円/たくさん; no acredita aprendizaje humano ni IME físico. `build:ui` y `build` pasan; PERF-01 mide 196.932/204.800 bytes gzip (7.868 de margen). Revisión japonesa, derechos, medios y 5 portadas propias (`pending-selection`) pendientes; publicación sigue pendiente.
- **Contrato:** una unidad didáctica (`ud.n5.numbers-prices`), cuatro lecciones fuente con planes de enseñanza, siete objetivos observables y siete tareas independientes `short-answer` por teclado en hiragana. El generador añade `review.unit.ud.n5.numbers-prices`. La transcripción telefónica se difiere: estímulo y respuesta idénticos solo medirían copia/formato. El lote no cubre contadores.
- **Finalidad y límites:** `N5.05.1` cubre producción escrita de 300 (`さんびゃく`), 2.900 (`にせんきゅうひゃく`) y transferencia a 9.200 (`きゅうせんにひゃく`), con techo inicial inclusivo de 10.000. `N5.05.6` cubre consulta cortés de precio (`いくらですか`), 300円 y 2.900円 añadiendo `えん`, más `たくさん` como cantidad imprecisa. Sin cálculo mental, producción de kanji, escucha, habla ni escritura manual. N5.05.2–.5 y teléfonos quedan diferidos; cobertura parcial, no nivel JLPT ni curso completo.

## Fuentes y reglas

- Shirube, [temario N5–N4, N5.05](../../temario-02-n5-n4.md#N5-05): alcance editorial de cardinales y precios/cuantificación.
- The Japan Foundation, [Marugoto Starter A1 Wordbook](https://marugoto.jpf.go.jp/assets/docs/download/starter_a/MarugotoStarterWordbook_EN.pdf): PDF p. 80, tabla cardinal; p. 74, consulta `いくら` y sufijo `～円`; **PDF p. 79, tabla 「りょう」, entrada `たくさん` (“a lot)**. La fuente solo respalda la forma/acepción citada; no se copia material protegido. Licencia de reutilización pendiente.
- The Japan Foundation, [IRODORI Starter Grammar Notes](https://www.irodori.jpf.go.jp/assets/data/Grammar_all.pdf), PDF p. 15 = L6-18: contexto de compras/precios. No se usa como fuente para `たくさん`.

`いくら` se evalúa solo en escena de tienda dirigida al vendedor con expectativa cortés; se acepta exclusivamente `いくらですか`, no el fragmento `いくら`. La repetición de cardinales en precios tiene vínculos canónicos explícitos: objetivos de 300円→objetivo cardinal 300 y 2.900円→objetivo cardinal 2.900; ambas lecciones de precio declaran la lección cardinal como prerrequisito y el orden se comprueba en la guardia.

## Matriz de cobertura activa

| ID | Objetivo / respuesta | Enseñanza y fuente |
|---|---|---|
| N5.05.1 | `obj.pattern.n5num.cardinal-sanbyaku.written-structure-retrieval` — 300, `さんびゃく` | Centenas irregulares; Marugoto p. 80. |
| N5.05.1 | `obj.pattern.n5num.cardinal-compound-2900.written-structure-retrieval` — 2.900, `にせんきゅうひゃく` | Millares + centenas; Marugoto p. 80. |
| N5.05.1 | `obj.pattern.n5num.cardinal-transfer-9200.written-structure-retrieval` — 9.200, `きゅうせんにひゃく` | Transferencia a combinación no modelada, dentro del rango inicial hasta 10.000; Marugoto p. 80. |
| N5.05.6 | `obj.pattern.n5num.price-ask-ikura.written-structure-retrieval` — `いくらですか` | Escena cortés de tienda; Marugoto p. 74, IRODORI L6-18. |
| N5.05.6 | `obj.pattern.n5num.price-answer-300yen.written-structure-retrieval` — `さんびゃくえん` | Reutiliza cardinal 300, con dependencia explícita; Marugoto pp. 74, 80. |
| N5.05.6 | `obj.pattern.n5num.price-answer-2900yen.written-structure-retrieval` — `にせんきゅうひゃくえん` | Reutiliza cardinal 2.900, con dependencia explícita; Marugoto pp. 74, 80. |
| N5.05.6 | `obj.pattern.n5num.quantity-takusan.written-structure-retrieval` — `たくさん` | Cantidad imprecisa sin valor exacto; Marugoto p. 79, 「りょう」. |

Los siete objetivos requieren decodificación kana mediante IDs canónicos; los enlaces aparecen en `prerequisites`. Teléfono no forma parte de los objetivos, tareas ni enseñanza evaluable de este lote.

## Archivos y mantenimiento

- Fuente de datos y contratos: `src/course/n5-numbers-prices-batch.json`.
- Guardia focal y pruebas negativas: `scripts/check-n5-numbers-prices-batch.mjs`.
- Esta ficha: `docs/funcionalidades/n5-numeros-precios.md`.
- Consumidores: `generate-n5-small-catalog-metadata.mjs` genera el índice síncrono; `n5-small-batches.ts` consume la fuente para payloads completos y enseñanza; `generate-lesson-payloads.mjs` genera payloads, SHA-256, reviews y procedencia. Append-only después del prefijo N4 de 144 lecciones; Session v1 e IDs anteriores conservados.
- Para cambiar inventario o tarea, editar el JSON fuente y regenerar índice, mapa de enseñanza, payload y hash. Mantener los vínculos cardinal→precio y requisitos canónicos. Guardias: `check:n5-numbers-prices`, `check:n5-small-catalog-metadata`, `check:n5-small-integration`, paridad de payloads, ruta, elegibilidad y reviews.
- No modifica intentos ni presentaciones anteriores. El contenido completo se carga por lección; requisitos y elegibilidad permanecen síncronos.

## Evidencia, alcance y límites

Guardia focal (2026-10-18): 1 unidad, 4 lecciones, 7 tareas, 7 objetivos, 7 ítems, 7 lexemas, 3 fuentes, 18 IDs canónicos de prerrequisito distintos y 18 caracteres kana únicos en la unión de producción escrita. Diez mutaciones negativas focales comprueban cobertura plan↔tarea, errores de 2.900/9.200, rechazo de respuesta telefónica copiada, cuantificación no exacta, prerrequisitos vacíos, cobertura kana, exclusión de otros IDs editoriales, vínculo cardinal→precio y restricción contextual de `いくら` y techo cardinal de 10.000.

La guardia focal comprueba contratos estructurales, respuestas (incluido 9.200/2.900) y límites; no aprueba naturalidad, suficiencia pedagógica, pronunciación, medios, derechos ni aprendizaje humano. Portada propia de unidad y lecciones en `pending-selection`, con contenido de referencia en `cover-plan.json`; no se asigna relleno. Recuento runtime conciliado: 144 previas + 8 lecciones fuente + 2 reviews generadas = 154; no hay dos lecciones concurrentes ajenas a estos lotes. [Mapa, hashes y paridad](../../output/verification/n5-numbers-time-agenda-20261018/catalog-map.json) · [presupuesto PERF-01](../../output/verification/n5-bundle-compaction-20261018/budget-manifest.json) · [QA Chromium curricular](../../output/playwright/n5-numbers-time-agenda-20261018/report.json).
