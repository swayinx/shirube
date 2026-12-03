# Auditoría de completitud del temario — Shirube

Generado automáticamente por `npm run audit:content` (`scripts/audit-content.mjs`).

## 1. Inventario por nivel y tipo (con lección `ready` en catálogo)

| Nivel | Kana | Palabra | Kanji | Frase | Gramática | Total en lección | Lecciones `ready` | Solo en datos (`inventario`/`1000`) | Capítulos índice (con lección / total) | Subtemas índice (con lección / total) |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| **Fundamentos** | 208 | 111 | 0 | 13 | 5 | **337** | 64 | 0 | 20 / 20 | 138 / 138 |
| **N5** | 0 | 287 | 203 | 34 | 71 | **595** | 90 | 0 | 16 / 27 | 8 / 156 |
| **N4** | 0 | 256 | 297 | 24 | 100 | **677** | 102 | 1 | 11 / 40 | 5 / 244 |
| **N3** | 0 | 268 | 252 | 11 | 30 | **561** | 83 | 5 | 7 / 45 | 3 / 270 |
| **N2** | 0 | 255 | 910 | 10 | 22 | **1197** | 173 | 12 | 6 / 54 | 3 / 324 |
| **N1** | 0 | 226 | 839 | 11 | 22 | **1098** | 160 | 162 | 5 / 52 | 3 / 312 |
| **Total** | **208** | **1403** | **2501** | **103** | **250** | **4465** | **672** | **180** | **65 / 258** | **160 / 1604** |

*Nota sobre reconciliación del catálogo:* El catálogo activo (`src/course/catalog.ts`) integra **0 ítems base** (en **14 pasos base**) más **4465 ítems generados** (en **658 pasos generados** por `scripts/build-completeness-batches.mjs`), sumando exactamente **4465 ítems** y **672 pasos `ready`**.

*Nota sobre el índice editorial:* De los **258 capítulos** (**1604 subtemas**, incluyendo 20 capítulos transversales), **65** capítulos y **160** subtemas cuentan con lección real en el catálogo (`Fundamentos`: **20 / 20** capítulos y **138 / 138** subtemas); los restantes pertenecen a bloques gramaticales/discursivos N4–N1 y transversales registrados como `BLOQUEADO` en `docs/completitud/bloqueos.json`.

## 2. Conteos por área (1.4) y chequeos de calidad (1.3)

| Área / Chequeo | Resultado medido | Detalle |
| --- | ---: | --- |
| **Hiragana completo** | **104 / 104** | 46 básicos, 25 dakuten/handakuten, 33 yōon |
| **Katakana completo** | **104 / 104** | 46 básicos, 25 dakuten/handakuten, 33 yōon |
| **Palabras nf01 + nf02 en lección** | **993 / 993** | 498 `nf01` (Lote 3) + 495 `nf02` (Lote 5) |
| **Kanji freq 1–2501 en lección** | **2.501 / 2.501** | 500 `freq 1–500` (Lote 4) + 500 `freq 501–1000` (Lote 5) + 1.501 `freq 1001–2501` (Lote 7) |
| **Archivos WAV en manifest** | **454 / 4496** | Correspondencia 1 a 1 (454 archivos WAV en disco = 4496 IDs en manifest), **0** llamadas a API externa |
| **IDs duplicados / sin lectura o glosa** | **0 / 0** | 0 duplicados, 0 ítems vacíos |
| **Pistas ambiguas / anticopia fallida** | **0 / 0** | 0 pistas ambiguas, 0 violaciones anticopia |
| **Prerrequisitos cíclicos / fuera de 4–8 ítems** | **0 / 0** | DAG válido, todas las lecciones tienen entre 4 y 8 ítems |
