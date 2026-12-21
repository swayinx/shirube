# Auditoría de completitud del temario — Shirube

Generado automáticamente por `npm run audit:content` (`scripts/audit-content.mjs`).

## 1. Inventario por nivel y tipo (con lección `ready` en catálogo)

| Nivel | Kana | Palabra | Kanji | Frase | Gramática | Total en lección | Lecciones `ready` | Solo en datos (`inventario`/`1000`) | Capítulos índice (con lección / total) | Subtemas índice (con lección / total) |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| **Fundamentos** | 208 | 111 | 0 | 13 | 5 | **337** | 64 | 0 | 20 / 20 | 138 / 138 |
| **N5** | 0 | 785 | 203 | 34 | 71 | **1093** | 178 | 0 | 27 / 27 | 92 / 156 |
| **N4** | 0 | 685 | 297 | 24 | 100 | **1106** | 178 | 1 | 37 / 40 | 130 / 244 |
| **N3** | 0 | 503 | 252 | 11 | 30 | **796** | 124 | 5 | 13 / 45 | 52 / 270 |
| **N2** | 0 | 553 | 910 | 10 | 22 | **1495** | 223 | 12 | 6 / 54 | 3 / 324 |
| **N1** | 0 | 523 | 839 | 11 | 22 | **1395** | 210 | 162 | 5 / 52 | 3 / 312 |
| **Total** | **208** | **3160** | **2501** | **103** | **250** | **6222** | **977** | **180** | **118 / 258** | **443 / 1604** |

*Nota sobre reconciliación del catálogo:* El índice sharded (`src/generated/stage-shards/catalog-index.json`) aporta **6152 ítems** (4395 de completitud + 1757 promovidos) en **963 lecciones** (658 de completitud + 305 promovidas); junto con los **70 ítems base** (en **14 pasos base**) definidos en `src/course/catalog.ts`, el catálogo hidratado suma exactamente **6222 ítems** y **977 pasos `ready`**.

*Nota sobre el índice editorial:* De los **258 capítulos** (**1604 subtemas**, incluyendo 20 capítulos transversales), **118** capítulos y **443** subtemas cuentan con lección real en el catálogo (`Fundamentos`: **20 / 20** capítulos y **138 / 138** subtemas); los restantes pertenecen a bloques gramaticales/discursivos N4–N1 y transversales registrados como `BLOQUEADO` en `docs/completitud/bloqueos.json`.

## 2. Conteos por área (1.4) y chequeos de calidad (1.3)

| Área / Chequeo | Resultado medido | Detalle |
| --- | ---: | --- |
| **Hiragana completo** | **104 / 104** | 46 básicos, 25 dakuten/handakuten, 33 yōon |
| **Katakana completo** | **104 / 104** | 46 básicos, 25 dakuten/handakuten, 33 yōon |
| **Palabras nf01 + nf02 en lección** | **993 / 993** | 498 `nf01` (Lote 3) + 495 `nf02` (Lote 5) |
| **Kanji freq 1–2501 en lección** | **2.501 / 2.501** | 500 `freq 1–500` (Lote 4) + 500 `freq 501–1000` (Lote 5) + 1.501 `freq 1001–2501` (Lote 7) |
| **Archivos de audio en manifest** | **533 / 4575** | 533 archivos individuales en `public/audio/`, 4575 IDs en manifest (incluyendo bundles), **0** llamadas a API externa |
| **IDs duplicados / sin lectura o glosa** | **0 / 0** | 0 duplicados, 0 ítems vacíos |
| **Pistas ambiguas / anticopia fallida** | **0 / 0** | 0 pistas ambiguas, 0 violaciones anticopia |
| **Prerrequisitos cíclicos / fuera de 4–8 ítems** | **0 / 0** | DAG válido, todas las lecciones tienen entre 4 y 8 ítems |
