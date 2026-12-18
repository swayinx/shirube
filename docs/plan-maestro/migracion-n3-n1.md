# Plan de migración curricular N3–N1

> Estado actual: **`planned`** (medido con `node scripts/check-n3-n1-readiness.mjs`).
> Ninguna banda N3–N1 se promociona a `ready` mientras falle cualquiera de las tres puertas de calidad.

## 1. Línea base medida

| Nivel | (a) Kanji ≥ 2 palabras ancla | (b) Palabras con contexto + traducción + `acceptedMeanings` | (c) Gramática | (c) Lectura | (c) Escucha | Estado |
| :--- | :---: | :---: | :---: | :---: | :---: | :---: |
| **N3** | 24 / 252 (9,5 %) · 1 ancla: 98 · 0 anclas: 130 | 200 / 266 (75,2 %) · faltan 66 oraciones | 28 / 130 (brecha 102) | 8 / 45 (brecha 37) | 4 / 90 (brecha 86) | `planned` |
| **N2** | 7 / 910 (0,8 %) · 1 ancla: 98 · 0 anclas: 805 | 148 / 253 (58,5 %) · faltan 105 oraciones | 20 / 140 (brecha 120) | 0 / 54 (brecha 54) | 0 / 108 (brecha 108) | `planned` |
| **N1** | 9 / 839 (1,1 %) · 1 ancla: 47 · 0 anclas: 783 | 154 / 224 (68,8 %) · faltan 70 oraciones | 20 / 140 (brecha 120) | 0 / 75 (brecha 75) | 0 / 150 (brecha 150) | `planned` |
| **Total** | **40 / 2 001** | **502 / 743** (743 / 743 en `acceptedMeanings`) | **68 / 410** | **8 / 174** | **4 / 348** | **`planned`** |

Nota: la cobertura de `accepted-meanings.generated.json` en palabras nuevas ya es 100 % (266/266 N3, 253/253 N2, 224/224 N1). El déficit de la puerta (b) está íntegramente en `contextSentence` y `contextTranslation`.

## 2. Reglas editoriales no negociables

- **Cero kanji sueltos:** cada kanji de N3–N1 entra solo cuando al menos 2 palabras reales frecuentes del mismo nivel o niveles previos (`kind: "word"` en el catálogo) lo usan. Las notas de `KANJIDIC2` (`on'yomi` / `kun'yomi`) complementan, pero no sustituyen anclas reales.
- **Sin glosas genéricas:** toda palabra nueva requiere glosa natural en español verificada contra `JMdict-spa`, `acceptedMeanings` poblado (sin `«»` ni `/`) y una oración real con traducción natural.
- **Fuentes permitidas y trazabilidad:**
  - Léxico y prioridad de frecuencia: **JMdict / JMdict-spa** (etiquetas `ichi1`, `news1`, `nf02`–`nf24`).
  - Kanji y lecturas base: **KANJIDIC2**.
  - Oraciones de ejemplo: **Tatoeba (CC BY 2.0 FR)** con `tatoebaId` y licencia declarada, u oraciones originales marcadas como `draft` hasta revisión humana.
  - Pasajes de lectura y escucha: textos originales (`Shirube-Original-1.0`) en `src/content/texts/` con tareas `open-response` / `short-answer` y audio generado con la voz fija del curso solo después de validar el texto.
- **Modularización de esquemas gramaticales:** `src/content/grammar-schemas/` separa `f-n5.ts`, `n4.ts`, `n3.ts`, `n2.ts` y `n1.ts` con carga perezosa vía `loadGrammarSchemasByBand(band)` y constantes en `GRAMMAR_TARGETS_BY_BAND` (`N4: 110, N3: 130, N2: 140, N1: 140`). Hoy alberga 55 esquemas reales (5 F-N5, 4 N4, 2 N3, 22 N2, 22 N1) sin relleno.

## 3. Fases para cerrar brechas por nivel

### Fase 1 — Completar puerta (b) en el léxico existente (241 oraciones)

Orden: **N3 (66)** → **N2 (105)** → **N1 (70)**.

1. Emparejar los IDs reportados por `check-n3-n1-readiness.mjs --json` (`sampleIncomplete`) con oraciones reales de **Tatoeba** filtradas por nivel/longitud y forma superficial exacta.
2. Si un vocablo no tiene oración adecuada en Tatoeba, redactar oración original con lectura en kana y traducción natural en español, registrando `sentenceOrigin: "redactado"` y `sentenceReviewStatus: "draft"`.
3. Mantener `accepted-meanings.generated.json` regenerado y sin marcas crudas.

### Fase 2 — Anclar kanji existentes a ≥ 2 palabras reales (puerta a)

Orden: **N3 (228 kanji por anclar)** → **N2 (903 kanji)** → **N1 (830 kanji)**.

1. Cruzar los kanji con 0 o 1 ancla contra `src/content/lexicon-pool.generated.json` (JMdict ordenado por bandas `nf` y `ichi1`/`news1`).
2. Seleccionar hasta 2 palabras frecuentes por kanji que maximicen cobertura compartida (priorizando compuestos que anclen 2+ kanji pendientes a la vez).
3. En lugar de emitir kanji aislados en `completeness-batches.json`, agrupar cada lote de kanji detrás de sus palabras ancla en `src/content/lexicon/` y garantizar puerta (b) desde la ingesta.
4. Dejar explícitamente como `planned` (diferidos) los kanji de frecuencia muy baja que no reúnan ≥ 2 compuestos útiles en su nivel.

### Fase 3 — Gramática y pasajes N3 (cerrar primero N3 completo)

- **Gramática N3 (+102 patrones):** expandir `src/content/grammar/n3-d*.json` por dominio desde `temario-03-n3.md` hasta llegar a 130 patrones con `functionEs`, `structure`, `contrastNoteEs`, ≥ 2 ejemplos y `drills` de producción escrita. Incorporar sus esquemas a `src/content/grammar-schemas/n3.ts` desde la misma fuente JSON (sin duplicar texto).
- **Textos N3 (+37 lectura, +86 escucha):** añadir pasajes en `src/content/texts/n3-d*.json` reutilizando vocabulario y patrones ya introducidos en el dominio; cada escucha conserva `turns` con `transcript` y tareas de comprensión en `short-answer`.

### Fase 4 — Gramática y pasajes N2 y N1

- **Gramática N2 (+120 patrones) y N1 (+120 patrones):** dividir `src/content/grammar/n2-n1-grammar.json` en archivos por dominio (`n2-d*.json`, `n1-d*.json`) una vez superen los 40 patrones actuales, y mantener el mapeo automático en `src/content/grammar-schemas/n2.ts` y `n1.ts`.
- **Textos N2 (+54 lectura, +108 escucha) y N1 (+75 lectura, +150 escucha):** producir por lotes de dominio a partir de los temarios `temario-04-n2.md` y `temario-05-n1.md`, priorizando registros reales (avisos, correos, noticias breves, ensayos, debates).

## 4. Criterio de promoción (`planned` → `ready`)

Un nivel pasa a `ready` únicamente cuando:

1. `node scripts/check-n3-n1-readiness.mjs --strict` devuelve código `0` para ese nivel (puertas a, b y c en `OK`).
2. Los textos y oraciones `draft` completan revisión lingüística humana antes de marcarse `revisado`.
3. `npm run typecheck` y `npx vitest run tests/n3-n1-readiness.test.ts` pasan sin regresiones.
