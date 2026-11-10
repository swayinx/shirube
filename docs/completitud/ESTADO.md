# Estado de completitud por lotes — Shirube

Actualizado tras ejecutar `node scripts/generate-audio.mjs`, `node scripts/build-completeness-batches.mjs`, `npm run audit:content` y `npm run check:content`.

## 1. Resumen de lotes cerrados y reconciliación del catálogo

El catálogo activo (`src/course/catalog.ts`) es la fuente única de verdad y suma **70 ítems base** (en **14 pasos base**) más **3.872 ítems generados** (en **574 pasos generados** por `scripts/build-completeness-batches.mjs`), para un total exacto de **3.942 ítems** y **588 pasos `ready`** distribuidos en **38 unidades temáticas**.

| Lote | Alcance | Estado | Ítems en catálogo `ready` | Lecciones `ready` | Ejercicios activos | Cómo revertir |
| --- | --- | --- | ---: | ---: | --- | --- |
| **Pre-lote Audio** | Módulo `src/audio/`, `src/audio/manifest.json` y `scripts/generate-audio.mjs` | **CERRADO** | **354 IDs = 354 WAV** (correspondencia 1 a 1) | — | Habilita `P2` con 0 llamadas a API externa (5 grabaciones originales verificadas + 349 síntesis formánticas locales marcadas `"sin revisar"`) + TTS japonés | `git revert <sha-audio>` |
| **Lote 1** | Kana 100 % completo: 104 Hiragana (46 básicos, 25 dakuten/handakuten, 33 yōon) + 104 Katakana (46 básicos, 25 dakuten/handakuten, 33 yōon) | **CERRADO** | **208** (10 base + 198 generados) | **34** (2 base + 32 generadas, 4–6 ítems/lección) | `P4` + `P2` + `P1` | `git revert <sha-lotes>` |
| **Lote 2** | Ítems del catálogo base de Fundamentos y N5 con audio WAV, procedencia y contraste hasta `ready` | **CERRADO** | **40** (base adicionales a los 10 kana base) | **7** (base adicionales a las 2 de kana base) | `P1` + `P2` (+ `P3`/`P5` donde aplica) | `git revert <sha-lotes>` |
| **Lote 3** | Palabras comunes `nf01` (`docs/material/cobertura-1000-generada.json`, JMdict) en pasos de 6–7 ítems | **CERRADO** | **498** (`456` `jmdict-spa` + `42` traducidas `"sin revisar"`) | **72** (`36` N5 + `36` N4) | `P1` + `P3` (`P1` + `P2` en 3 numerales sin kanji) | `git revert <sha-lotes>` |
| **Lote 4** | Kanji `freq 1–500` (KANJIDIC2 + `docs/material/kanji/inventario.json`) en pasos de 6–7 ítems | **CERRADO** | **500** (con `20` kanji en el catálogo base) | **72** (`29` N5 + `43` N4) | `P3` + `P1` | `git revert <sha-lotes>` |
| **Lote 5** | Palabras `nf02` (495) + Kanji `freq 501–1000` (500) en pasos de 6–7 ítems | **CERRADO** | **995** (`495` palabras + `500` kanji) | **144** (`72` palabras + `72` kanji en N3–N1) | `P1` + `P3` (`P1` + `P2` en 2 numerales sin kanji) | `git revert <sha-lotes>` |
| **Lote 6A** | N4–N1 troncales del catálogo base con fuente verificada | **CERRADO** | **20** (base) | **5** (`N4: 2, N3: 1, N2: 1, N1: 1` base) | `P1` + `P2` + `P5` | `git revert <sha-lotes>` |
| **Lote 6B** | Gramática contextual, conjugaciones, saludos, tiempo, diálogos (`docs/material/dialogos.json`), casos de comprensión lectora y producción (`docs/material/casos.json`), números, contadores y katakana de viaje (F–N1) con audio WAV | **CERRADO** | **160** (generados) | **31** (`F: 7, N5: 8, N4: 5, N3: 5, N2: 3, N1: 3` generadas) | `P1` + `P2` + `P5` (+ `P3` con kanji) | `git revert <sha-lotes>` |
| **Lote 7** | Kanji `freq 1001–2501` (KANJIDIC2 + `docs/material/kanji/inventario.json`) en pasos de 6–7 ítems con lecturas válidas y glosas 100 % en español | **CERRADO** | **1.521** (`20` kanji base + `1.501` en Lote 7; total `2.501` kanji en curso) | **219** (`N2: 110, N1: 109` generadas) | `P3` + `P1` | `git revert <sha-lotes>` |
| **Total activo** | **Catálogo completo (`70 base + 3.872 generados`) en 38 unidades temáticas** | **VERDE** | **3.942 ítems** | **588 lecciones (`14 base + 574 generadas`)** | **100 % pasa `check:content`** | — |

## 2. Distribución real por nivel (`LEVEL_CONTENT_AUDIT_TABLE`)

- **Fundamentos:** 50 pasos `ready` · 264 ítems · 9 unidades temáticas (104 Hiragana, 104 Katakana, vocales largas y sokuon `っ`, saludos cotidianos, números 1–10, contadores `-tsu`, préstamos en katakana, partículas nucleares y diálogos/casos de lectura inicial).
- **N5:** 116 pasos `ready` · 777 ítems · 7 unidades temáticas (partículas `de/ni/e/to/kara/made/mo`, existencia `arimasu/imasu`, adjetivos `-i/-na`, conjugaciones `-masu/-masen/-mashita`, forma `-te`, progresivo `-te imasu`, prohibición `-te wa ikemasen`, conectores, tiempo, diálogos de cafetería/edificio, casos de comprensión de avisos y mensajes cotidianos, vocabulario `nf01` y kanji `freq 1–200`).
- **N4:** 86 pasos `ready` · 581 ítems · 6 unidades temáticas (experiencia `-ta koto ga aru`, condicional `-tara`, obligación `-nakereba`, potencial, favores `-te ageru/morau/kureru`, intención `tsumori da / you to omou`, pasiva `-rareru`, causativa `-saseru`, diálogos de reserva de hotel, casos de lectura condicional y citas, vocabulario `nf01` y kanji `freq 201–500`).
- **N3:** 78 pasos `ready` · 533 ítems · 5 unidades temáticas (apariencia `-sou`, contraste `noni / ni taishite`, normas `koto ni natte iru`, juicio `beki da / hazu da / wake da`, causa `okage de / sei de`, diálogos laborales de plazos y punto de encuentro, casos de avisos e incidencias de servicio, vocabulario `nf02` y kanji `freq 501–750`).
- **N2:** 138 pasos `ready` · 965 ítems · 6 unidades temáticas (reserva argumental `wake dewa nai`, inevitabilidad `zaru wo enai`, riesgo `kanenai`, conectores formales `ni motozuite / wo towazu / bakari ka / ni saishite`, diálogos de negociación técnica, casos de lectura argumentativa y normativa, vocabulario `nf02` y kanji `freq 751–1750`).
- **N1:** 120 pasos `ready` · 822 ítems · 5 unidades temáticas (registro editorial `yoginaku sareru / kiwamarinai / tari tomo`, sintaxis culta `naradewa / ni sokushite / ni taenai / wo oite hoka ni nai / zu niwa okanai`, diálogos de investigación empírica, casos de síntesis crítica y registro institucional, y kanji `freq 901–1000` y `1751–2501`).

## 3. Verificación de las 6 lecciones de diálogos/casos (`F`–`N1`) y auditoría lingüística/audio

- **`lesson-f10-dialogos-casos-fundamentos` (`Fundamentos`, 5 ítems 100 % en kana):** `word-sumimasen` (`すみません`), `word-mouichidoonegai` (`もういちどおねがいします`), `word-ikutsu` (`いくつ`), `sentence-f10-saludo-aula` (`おはようございます。せんせい、おはようございます。`), `sentence-f10-pedir-repeticion` (`すみません、もういちどおねがいします。`).
- **`lesson-n5-13-lectura-casos-cotidianos` (`N5`, 5 ítems):** `word-irasshaimase` (`いらっしゃいませ`), `word-kaigi` (`会議`), `word-deguchi` (`出口`), `sentence-n5-13-pedido-cafe` (`コーヒーを一つと水をください。`), `sentence-n5-13-aviso-reunion` (`明日の会議は十時から三階の部屋で行います。`).
- **`lesson-n4-08-lectura-condicional-citas` (`N4`, 5 ítems):** `word-yoyaku` (`予約`), `word-uketsuke` (`受付`), `word-touchaku` (`到着`), `sentence-n4-08-cambio-reserva` (`もし都合が悪くなったら、前日までに予約を変更してください。`), `sentence-n4-08-recepcion-hotel` (`駅の北口に着いたら、受付に電話していただけますか。`).
- **`lesson-n3-06-lectura-avisos-incidencias` (`N3`, 5 ítems):** `word-tenken` (`点検`), `word-henkou` (`変更`), `word-renraku` (`連絡`), `sentence-n3-06-aviso-mantenimiento` (`安全点検のため、本日はエレベーターが利用できません。`), `sentence-n3-06-incidencia-plazo` (`予定が変更になった場合は、早めに担当者へ連絡することになっている。`).
- **`lesson-n2-05-lectura-argumentacion-casos` (`N2`, 5 ítems):** `word-jouken` (`条件`), `word-kijun` (`基準`), `word-minaoshi` (`見直し`), `sentence-n2-05-criterio-revision` (`新しい基準に基づいて、契約の条件を見直さざるを得ない。`), `sentence-n2-05-riesgo-argumento` (`十分な説明がないまま実施すれば、混乱を招きかねない。`).
- **`lesson-n1-05-lectura-sintesis-registro` (`N1`, 5 ítems):** `word-datousei` (`妥当性`), `word-ikkansei` (`一貫性`), `word-kenshou` (`検証`), `sentence-n1-05-validez-empirica` (`調査の妥当性を検証するため、データの再分析を余儀なくされた。`), `sentence-n1-05-coherencia-tesis` (`論理の一貫性に欠ける主張は、厳しい批判を免れない。`).
- **Diálogos y casos interactivos en `Mapa`:** **12 diálogos** (`2` microinteracciones en `Fundamentos` + `10` diálogos en `N5`–`N1` desde `docs/material/dialogos.json`) y **18 casos de comprensión y producción escrita** (`3` por etapa en `Fundamentos`–`N1` desde `docs/material/casos.json`) con comprobación interactiva de respuesta escrita.
- **Integridad lingüística y de audio:** **0** duplicados léxicos `(jp, reading)` entre los 1.118 vocablos, **0** glosas con caracteres japoneses o coreanos filtrados, **0** lecturas truncadas de 1 mora, **354 WAV** únicos por SHA-256 (**5** grabaciones originales verificadas + **349** síntesis locales marcadas `"sin revisar"`), **198** glosas de kanji traducidas marcadas `"sin revisar"` y **42** glosas de palabras traducidas marcadas `"sin revisar"`.

## 4. Siguientes lotes pendientes para desarrollo local (`docs/completitud/plan.json`)

1. **Lote 8 (`lote-8-oraciones-tatoeba`):** Importar `docs/material/oraciones/tatoeba-jpn-spa.tsv` (CC BY 2.0 FR) para habilitar `P5` (oración con hueco) con ID de Tatoeba en las 993 palabras `nf01`/`nf02`.
2. **Lote 9 (`lote-9-subtemas-gramatica-n4-n1`):** Incorporar fuente abierta CC BY / CC BY-SA para los subtemas gramaticales adicionales del índice editorial.

