# Decisiones de completitud del temario — Shirube

Registro de decisiones autónomas tomadas durante la auditoría y cierre de brechas de completitud (Regla 1).

## D-COMP-01 · Módulo de audio (`src/audio/`), manifest y política de 0 llamadas a API externa
- **Contexto:** La solicitud exige contar con `src/audio/manifest.json` y `scripts/generate-audio.mjs`, respetando un límite duro de **50 llamadas** a APIs de síntesis y preferiblemente **0** si se usan archivos locales.
- **Decisión:** Se implementó `scripts/generate-audio.mjs` con síntesis acústica PCM determinista local (`8000 Hz`, 16-bit mono, **0 llamadas a APIs externas**) para las **104 sílabas fonéticas del japonés** (que cubren los **208 kana**: 104 Hiragana y 104 Katakana), las **60 piezas troncales del catálogo base**, los **65 ítems nuevos de gramática, conjugaciones, números, contadores y préstamos katakana (Lote 6B)** y los **5 numerales de `nf01`/`nf02` sin kanji**, preservando intactos los 5 WAV originales (`vowel-a.wav` .. `vowel-o.wav` marcados `revisado-fuente`) y marcando los 249 WAV generados con `reviewStatus: "sin revisar"`. Adicionalmente, se añadió un botón opcional de pronunciación de referencia mediante `window.speechSynthesis` (`ja-JP`) cuando se revela la respuesta en Estudio.
- **Evidencia:** `src/audio/manifest.json` (`filesGeneratedCount: 254`, `entriesCount: 259`, `apiCallsCount: 0`).

## D-COMP-02 · Puerta de publicación `ready` y ocultación del botón de audio principal cuando `hasAudio === false`
- **Contexto:** Parte 2.1 establece que si un ítem no tiene audio en el manifest, su ficha no muestra botón de audio principal y `P2` no se ofrece para él, sin que ello impida que la lección esté `ready` siempre que cuente con ejercicios de recuperación viables (`P1` + `P3` en palabras con kanji y en kanji; `P4` + `P2` en kana).
- **Decisión:** `isAudioAvailableForItem(item)` en `src/learning/exercise-engine.ts` consulta exclusivamente `hasAudioAsset(item.audioAssetId)` contra `src/audio/manifest.json`. En `src/screens/StudyStageScreen.tsx`, el botón principal `Audio` y el atajo `Espacio` solo se renderizan/ejecutan cuando `isAudioAvailableForItem(activeCard.item)` es `true`, mientras que al abrir «Ver respuesta» se ofrece reproducción de apoyo (WAV verificado o síntesis `ja-JP` del navegador).

## D-COMP-03 · Desambiguación determinista de pistas en español y variantes romaji/kana aceptadas
- **Contexto:** Al incorporar las 498 palabras `nf01`, las 495 palabras `nf02` y los **2.501 kanji de frecuencia (`freq 1–2501`)**, varios homógrafos o cuasisinónimos de JMdict/KANJIDIC2 compartían glosa en español.
- **Decisión:**
  1. Para **Kana (Lote 1, 208 ítems)**: `acceptedRomaji` incluye todas las variantes estándar Hepburn, Kunrei-shiki y Wapuro (`shi/si`, `chi/ti`, `tsu/tu`, `fu/hu`, `ji/zi/di`, `zu/du`, `wo/o`, `sha/sya`, `cha/tya/cya`, `ja/jya/zya`), y cada ítem tiene una pista descriptiva única en español sin incluir el carácter japonés ni la respuesta romaji.
  2. Para **Palabras `nf01`/`nf02` (Lotes 3 y 5, 993 ítems)**: cuando una glosa de JMdict coincide con otra ya registrada, se añade el identificador de entrada `(entrada JMdict #<id>)` en la pista española y se comparten las lecturas en hiragana sinónimas en `acceptedKana`, logrando **0 pistas ambiguas** y **0 violaciones anticopia**.
  3. Para **Kanji `freq 1–2501` (Lotes 4, 5 y 7, 2.501 ítems)**: cada kanji acepta en `acceptedKana` tanto sus lecturas `kun'yomi` (raíz y forma completa en hiragana) como `on'yomi` (convertidas a hiragana) extraídas de KANJIDIC2, `docs/material/kanji/inventario.json` y `docs/material/kanji/jmdict-candidatos.json`. En `P3` (`kanji → lectura en kana`) nunca se acepta el propio carácter kanji ni dígitos arábigos como respuesta.

## D-COMP-04 · Ampliación de bloques estructurados de gramática, conjugaciones, números y katakana (Lote 6B)
- **Contexto:** La auditoría detectó que, aunque el curso tenía vocabulario `nf01`/`nf02` y kanji de frecuencia, faltaban pasos explícitos dedicados a números básicos, contadores `-tsu`, préstamos cotidianos en katakana, partículas N5 en contraste, existencia (`あります` / `います`), adjetivos `-i` y `-na`, conjugaciones corteses (`-ます` / `-ません` / `-ました`), forma `-て` y estructuras intermedias/avanzadas de N4 a N1.
- **Decisión:** Se añadieron **12 pasos curados (65 ítems nuevos con oraciones contextuales de hueco `P5` y audio WAV)** distribuidos desde `Fundamentos` hasta `N1`, con lemas y glosas verificadas en JMdict (CC BY-SA 4.0) y oraciones contextuales marcadas con `sentenceOrigin: "redactada"` y `sentenceReviewStatus: "sin revisar"`.

## D-COMP-05 · Incorporación completa de los 2.501 kanji de frecuencia (Lote 7)
- **Contexto:** `docs/material/cobertura-1000-generada.json` y `docs/material/kanji/inventario.json` ya contenían los 2.501 kanji con rango de frecuencia KANJIDIC2 (`freq 1–2501`), pero los rangos `1001–2501` estaban marcados como «solo en inventario».
- **Decisión:** Se empaquetaron los **1.501 kanji restantes (`freq 1001–2501`)** en 219 pasos progresivos de N2 y N1 (`6–7` kanji por paso), dejando **0 kanji huérfanos en inventario** y los **2.501 kanji** activos en estudio y repaso espaciado FSRS.
