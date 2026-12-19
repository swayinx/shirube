# Reporte de auditoría para cierre de C07 (Fundamentos + N5)

Fecha de corte: `2026-12-19`
Alcance: solo lectura y conteos por script sobre `main` (sin edición de datos, sin promoción de estados `sin revisar`, sin commit).
Fuentes auditadas: `src/audio/manifest.json`, `src/generated/stage-shards/{catalog-index,catalog-Fundamentos,catalog-N5,audio-Fundamentos,audio-N5}.json`, `src/course/{f12-particles-batch,cover-plan,media-catalog}.json`, `src/content/curriculum-disposition.json`, `docs/plan-maestro/ejecucion-cierre.json`, `prototipo-ui/assets/course-covers/*.svg`, `public/audio/bundles/*.tar`.

> **Nota sobre archivos modificados por el comando de auditoría:** la ejecución de `npm run audit:content` regenera automáticamente `docs/completitud/{bloqueos.json,items.json,plan.json,resumen.md}` (sin tocar código ni contenido fuente).

---

## 1. Salidas reales de los comandos ejecutados

| Comando | Código | Salida real |
| --- | :---: | --- |
| `npm run audit:content` | `0` | `[audit:content] OK — 70 ítems auditados en 14 lecciones ready. Salidas escritas en docs/completitud/.` |
| `npm run check:jp` | `0` | `check:jp OK — 22 archivos visuales verificados sin japonés fuera de <Jp>.` |

### Por qué `audit:content` reporta solo 70 ítems / 14 lecciones

`scripts/audit-content.mjs` importa directamente `src/course/catalog.ts` (el catálogo base reducido tras el sharding por nivel), no los shards compilados de `src/generated/stage-shards/`. Por esa razón:

- `docs/completitud/resumen.md` muestra **70 ítems / 14 lecciones `ready`** (`Fundamentos`: 29 ítems / 5 lecciones; `N5`: 21 ítems / 4 lecciones; `N4–N1`: 20 ítems / 5 lecciones).
- Mientras tanto, `src/generated/stage-shards/catalog-index.json` contiene el curso shardeado completo: **4.395 `completenessItems` + 1.757 `promotedItems` = 6.152 ítems** y **658 `completenessLessons` + 305 `promotedLessons` = 963 lecciones** (**Fundamentos: 308 ítems / 59 lecciones; N5: 1.072 ítems / 174 lecciones**).
- `docs/completitud/bloqueos.json` conserva además texto histórico desactualizado (habla de `prototipo-ui/assets/audio/` y de «5 grabaciones originales verificadas»), cuando en `src/audio/manifest.json` actual los 4.575 clips tienen `origin: "sintesis-local"` y `reviewStatus: "sin revisar"` en `public/audio/` o `public/audio/bundles/*.tar`.

---

## 2. Resumen ejecutivo de C07 (`Fundamentos` + `N5`)

| Dimensión | Fundamentos (`F.01`–`F.20`) | N5 (`C07`) | Total C07 |
| --- | ---: | ---: | ---: |
| Subtemas en `curriculum-disposition.json` | **138 / 138** (`implemented-in-demo`) | **156 / 156** (`implemented-in-demo`) | **294 / 294** |
| Unidades únicas en `curriculum-disposition.json` | 10 (`unit-*`) | 21 (`ud.n5.*`) | 31 |
| Lecciones en shard (`ready` / tamaño 4–8) | **59 / 59** (0 fuera de 4–8) | **174 / 174** (86 comp. + 88 promo; 0 fuera de 4–8) | **233 / 233** |
| Ítems en shard (huérfanos) | **308** (0 huérfanos) | **1.072** (574 comp. + 498 promo; 0 huérfanos) | **1.380** |
| Ítems sin glosa / sin lectura | **0 / 0** | **0 / 0** | **0 / 0** |
| Glosas `sin revisar` en shard | **0** (308 `revisado-fuente`) | **499** (1 `lote-3-nf01` + 498 `lote-10`) | **499** |
| Ítems sin oración (`sentenceOrigin: "ninguna"`) | **0** (308 `redactada`) | **260** (57 palabras + 203 kanji) | **260** |
| Oraciones `sin revisar` en shard | **22** (`F.15`–`F.20`) | **498** (`lote-10`: 468 `tatoeba` + 30 `redactada`) | **520** |
| Clips en `audio-<nivel>.json` | **343** (306 WAV + 37 `extras.tar`) | **595** (56 WAV + 526 `n5.tar` + 13 `extras.tar`) | **938** |
| Clips `sin revisar` en `manifest.json` | **343 / 343** | **595 / 595** | **938 / 938** |
| Ítems sin `audioAssetId` declarado | **0** | **953** (455 coinciden por `jp`; **487 sin audio alguno** + 11 sin vincular) | **953** |
| Audios `planned` en `media-catalog.json` | **36** (`f09`, `f10`, `modelo`) | **208** (`n5.d01`–`d12`) | **244** |
| Portadas `pending` en `cover-plan.json` (SVG en disco) | **48** (48/48 SVG existen) | **39** (39/39 SVG existen) | **87** |

---

## 3. Inventario exacto de `Fundamentos`

### 3.1 Estado global de audio en `src/audio/manifest.json`

- Total de entradas: **4.575**
- `reviewStatus`: **`"sin revisar"` en 4.575 / 4.575 (100 %)**
- `origin`: **`"sintesis-local"` en 4.575 / 4.575 (100 %)**
- Almacenamiento físico real:
  - **533** archivos WAV en `public/audio/*.wav` (533/533 existen en disco; 0 rotos).
  - **4.042** entradas en bundles `.tar` bajo `public/audio/bundles/`: `extras.tar` (2.887.680 B), `n5.tar` (5.068.800 B), `n4.tar` (6.676.480 B), `n3.tar` (4.833.280 B), `n2.tar` (9.082.880 B), `n1.tar` (8.355.840 B).
- Licencias/motores registrados:
  - `VOICEVOX:九州そら (ノーマル · Estudio Cálida 1.05x) · local offline`: **436**
  - `VOICEVOX:九州そら (ノーマル · Estudio Cálida 1.05x) · colab gpu`: **18** (incluye 8 `fund-f*`: `f01`×2, `f04`×1, `f10`×1, `f15`×1, `f17`×1, `f19`×1, `f20`×1)
  - `VOICEVOX:九州そら (ノーマル · Estudio Cálida 1.05x) · colab bundle`: **4.042**
  - Multi-voz diálogos JLPT (`四国めたん`, `春日部つむぎ`, `玄野武宏`): **79** (62 `local offline` + 17 `colab cpu`)

### 3.2 Partición exacta de los 343 clips de `audio-Fundamentos.json`

Los 343 clips de `audio-Fundamentos.json` son **todos `reviewStatus: "sin revisar"` en `src/audio/manifest.json`**:

- **214** `audioAssetId` únicos referenciados por los 308 ítems de `catalog-Fundamentos.json`:
  - **104** de `lote-1-kana` (94 `kana-*` compartidos entre hiragana y katakana + 10 katakana exclusivos) → `catalog.audioReviewStatus = "sin revisar"`.
  - **88** de `lote-6-gramatica-y-uso` (75 `word` + 13 `phrase`) → **`catalog.audioReviewStatus = "revisado-fuente"`** (inconsistente con `manifest.json`, donde siguen `"sin revisar"`).
  - **22** de `F.15`–`F.20` (`lote-6-gramatica-y-uso`, `kind: word`) → `catalog.audioReviewStatus = "sin revisar"` y `catalog.sentenceReviewStatus = "sin revisar"`.
- **129** clips adicionales en `audio-Fundamentos.json` (no referenciados por `completenessItems.audioAssetId`), todos `sin revisar` en `manifest.json`:
  - **30** en `extras.tar` (`bs-*`: 20 `bs-con-contraction.*` + 10 `bs-ono-ono.*`)
  - **4** en `extras.tar` (`dlg-micro.F.01-0`, `dlg-micro.F.01-1`, `dlg-micro.F.02-0`, `dlg-micro.F.02-1`)
  - **3** en `extras.tar` (`read-caso.F.01`, `read-caso.F.02`, `read-caso.F.03`)
  - **27** WAV (`gram-frag-ie-wa` + 26 `gram-sent-*`)
  - **5** WAV (`vowel-a`, `vowel-e`, `vowel-i`, `vowel-o`, `vowel-u`)
  - **60** WAV (`word-*` base)

### 3.3 Lista exacta de IDs de `F.15`–`F.20` (32 clips en total: 22 `sin revisar` + 10 desincronizados)

#### A) Los **22** clips `F.15`–`F.20` con `sin revisar` en catálogo **y** en `manifest.json`

| Bloque | ID exacto | Texto (lectura) | Duración | Origen síntesis | `cat.sentRev` / `cat.audRev` | `manifest.reviewStatus` |
| --- | --- | --- | ---: | --- | --- | --- |
| F.15 | `fund-f15-hen` | へん (へん) | 501 ms | local offline | `sin revisar` / `sin revisar` | `sin revisar` |
| F.15 | `fund-f15-tsukuri` | つくり (つくり) | 779 ms | local offline | `sin revisar` / `sin revisar` | `sin revisar` |
| F.15 | `fund-f15-itaiji` | 異体字 (いたいじ) | 960 ms | **colab gpu** | `sin revisar` / `sin revisar` | `sin revisar` |
| F.16 | `fund-f16-takakatta` | 高かった (たかかった) | 1141 ms | local offline | `sin revisar` / `sin revisar` | `sin revisar` |
| F.16 | `fund-f16-nanori` | 名乗り (なのり) | 704 ms | local offline | `sin revisar` / `sin revisar` | `sin revisar` |
| F.16 | `fund-f16-kanwajiten` | 漢和辞典 (かんわじてん) | 1291 ms | local offline | `sin revisar` / `sin revisar` | `sin revisar` |
| F.17 | `fund-f17-jukugo` | 熟語 (じゅくご) | 800 ms | local offline | `sin revisar` / `sin revisar` | `sin revisar` |
| F.17 | `fund-f17-yamakaji` | 山火事 (やまかじ) | 949 ms | **colab gpu** | `sin revisar` / `sin revisar` | `sin revisar` |
| F.17 | `fund-f17-sokuonka` | 促音化 (そくおんか) | 1120 ms | local offline | `sin revisar` / `sin revisar` | `sin revisar` |
| F.17 | `fund-f17-jukujikun` | 熟字訓 (じゅくじくん) | 1077 ms | local offline | `sin revisar` / `sin revisar` | `sin revisar` |
| F.17 | `fund-f17-ateji` | 当て字 (あてじ) | 789 ms | local offline | `sin revisar` / `sin revisar` | `sin revisar` |
| F.19 | `fund-f19-tome` | 止め (とめ) | 640 ms | local offline | `sin revisar` / `sin revisar` | `sin revisar` |
| F.19 | `fund-f19-hane` | 跳ね (はね) | 693 ms | local offline | `sin revisar` / `sin revisar` | `sin revisar` |
| F.19 | `fund-f19-harai` | 払い (はらい) | 704 ms | local offline | `sin revisar` / `sin revisar` | `sin revisar` |
| F.19 | `fund-f19-yokogaki` | 横書き (よこがき) | 949 ms | local offline | `sin revisar` / `sin revisar` | `sin revisar` |
| F.19 | `fund-f19-genkouyoushi` | 原稿用紙 (げんこうようし) | 1365 ms | local offline | `sin revisar` / `sin revisar` | `sin revisar` |
| F.19 | `fund-f19-kinsoku` | 禁則処理 (きんそくしょり) | 1184 ms | **colab gpu** | `sin revisar` / `sin revisar` | `sin revisar` |
| F.20 | `fund-f20-heiban` | 平板型 (へいばんがた) | 1173 ms | local offline | `sin revisar` / `sin revisar` | `sin revisar` |
| F.20 | `fund-f20-atamadaka` | 頭高型 (あたまだかがた) | 1419 ms | local offline | `sin revisar` / `sin revisar` | `sin revisar` |
| F.20 | `fund-f20-nakadaka` | 中高型 (なかだかがた) | 1280 ms | local offline | `sin revisar` / `sin revisar` | `sin revisar` |
| F.20 | `fund-f20-odaka` | 尾高型 (おだかがた) | 1088 ms | local offline | `sin revisar` / `sin revisar` | `sin revisar` |
| F.20 | `fund-f20-hyoujungo` | 標準語 (ひょうじゅんご) | 1056 ms | **colab gpu** | `sin revisar` / `sin revisar` | `sin revisar` |

#### B) Los **10** clips `F.15`–`F.20` marcados `revisado-fuente` en catálogo pero **`sin revisar` en `manifest.json`**

`fund-f15-bushu`, `fund-f16-kunyomi`, `fund-f16-onyomi`, `fund-f17-rendaku`, `fund-f18-gojuuon`, `fund-f18-jisho`, `fund-f18-kakusuu`, `fund-f18-sakuin`, `fund-f18-tegaki-kensaku`, `fund-f20-pitch`.

#### C) Otros bloques `fund-f*` en `manifest.json` (41 clips, todos `sin revisar`)

- `fund-f01-*` (5): `furigana`, `hiragana` *(colab gpu)*, `katakana`, `mixta`, `okurigana` *(colab gpu)*
- `fund-f03-*` (1): `wo-residual`
- `fund-f04-*` (4): `ku-ke` *(colab gpu)*, `shi-tsu`, `so-n`, `wa-u`
- `fund-f08-*` (5): `gakusei-devoice`, `kutsushita`, `ringo-r`, `sanpo-m`, `shinkansen`
- `fund-f10-*` (5): `ame-caramelo`, `ame-lluvia`, `ima-salon`, `kaki-fruta` *(colab gpu)*, `kaki-ostra`
- `fund-f11-*` (5): `kagikakko`, `kuten`, `odoriji`, `tategaki`, `touten`
- `fund-f12-*` (5): `hana-kana`, `hashi-palillos`, `hashi-puente`, `heya-kana`, `kami-papel`
- `fund-f13-*` (6): `building`, `check`, `file`, `party`, `violin`, `website`
- `fund-f14-*` (5): `bunsetsu`, `henkan-ime`, `komoji-x`, `nyuuryoku`, `romaji-hepburn`

### 3.4 Estado de `src/course/f12-particles-batch.json`

Permanece íntegramente en borrador (`status: "draft"`):

- **3 ítems** (`review.status: "draft"`): `pattern.f12.particle-wa` (`は`), `pattern.f12.particle-e` (`へ`), `pattern.f12.particle-o` (`を`).
- **3 objetivos** (`status: "draft"`, `review.status: "draft"`): `obj.pattern.f12.particle-{wa,e,o}.written-structure-retrieval`.
- **3 lecciones** (`status: "draft"`, `payloadLoading: "deferred"`): `batch.f12.f12-1`, `batch.f12.f12-2`, `batch.f12.f12-3`.
- **3 unidades** (`status: "draft"`, `parts[].status: "partial"`, `review.status: "draft"`): `ud.fund.f12-1`, `ud.fund.f12-2`, `ud.fund.f12-3` — con portadas `pending` en `cover-plan.json` (`pending.ud-f12-1`, `pending.ud-f12-2`, `pending.ud-f12-3`), aunque sus SVG sí existen en disco.
- **3 `teachingPlans`** (`review.status: "draft"`): `f12-1.teaching`, `f12-2.teaching`, `f12-3.teaching`.
- **Modalidades sin tarea** en las 3 unidades: `reading`, `listening`, `handwriting`, `speaking` (`not-applicable`); solo `keyboard` y `written-production` están en `present-demo`.

---

## 4. Inventario exacto de `N5` (`C07`)

### 4.1 Estructura de lecciones e ítems (`catalog-N5.json`)

| Lote (`batchId`) | Lecciones | Ítems | Tipo | Glosa `sin revisar` | Sin oración | Oración `sin revisar` | Sin `audioAssetId` |
| --- | ---: | ---: | --- | ---: | ---: | ---: | ---: |
| `lote-3-nf01` | 36 | 252 | `word` | **1** (`word-1294330`) | **57** | 0 | **252** *(coinciden por `jp` en `n5.tar`)* |
| `lote-4-kanji-500` | 29 | 203 | `kanji` | 0 | **203** | 0 | **203** *(coinciden por `jp` en `n5.tar`)* |
| `lote-6-gramatica-y-uso` | 9 | 48 | 28 `phrase` + 20 `word` | 0 | 0 | 0 | 0 *(48 WAV en disco)* |
| `lote-8-gramatica-n5-n1` | 12 | 71 | `grammar` | 0 | 0 | 0 | 0 *(71 en `n5.tar`)* |
| `lote-10-lexico-promovido` | 88 | 498 | `word` | **498** | 0 *(468 `tatoeba` + 30 `redactada`)* | **498** | **498** *(487 sin audio + 11 sin vincular)* |
| **Total N5** | **174** | **1.072** | — | **499** | **260** | **498** | **953** |

Capítulos cubiertos por las 174 lecciones: `N5-11` (1), `N5-13` (1), `N5-14` (1), `N5-15` (1), `N5-16` (1), `N5-18` (1), `N5-19` (1), `N5-22` (2), `N5-23` (29), `N5-24` (36), `N5-GRAM` (12), `N5.LEX` (88).

### 4.2 Qué falta exactamente en N5 para cerrar `C07`

1. **Glosas por revisar (`499`):**
   - **1** de `lote-3-nf01` con `glossOrigin: "traducido"`: `word-1294330` (`妻` — «esposa», en `lesson-nf01-22`).
   - **498** de `lote-10-lexico-promovido` (`promo-word-*`, `glossOrigin: "jmdict-spa"`, `glossReviewStatus: "sin revisar"`).

2. **Oraciones de contexto faltantes (`260`) y por revisar (`498`):**
   - **57 palabras de `lote-3-nf01` con `sentenceOrigin: "ninguna"`:**
     `word-1160140(医療)`, `word-1171010(右)`, `word-1190580(加盟)`, `word-1191320(夏)`, `word-1194500(花)`, `word-1198500(会見)`, `word-1198770(会長)`, `word-1203940(外相)`, `word-1204140(外務省)`, `word-1205200(拡大)`, `word-1206310(閣僚)`, `word-1212110(幹事)`, `word-1212170(幹部)`, `word-1217730(顔)`, `word-1220550(期間)`, `word-1221520(気)`, `word-1226020(議員)`, `word-1226140(議長)`, `word-1226630(客)`, `word-1235570(協議)`, `word-1241750(筋)`, `word-1243290(金融)`, `word-1243330(金利)`, `word-1245050(具体的)`, `word-1248080(軍事)`, `word-1250220(形)`, `word-1260070(見方)`, `word-1268060(五)`, `word-1269320(後)`, `word-1272780(光)`, `word-1282010(行政)`, `word-1286240(国会)`, `word-1290800(左)`, `word-1294330(妻)`, `word-1296830(財政)`, `word-1298110(削減)`, `word-1307710(姿)`, `word-1307770(子)`, `word-1310100(支援)`, `word-1311110(私)`, `word-1317410(自衛隊)`, `word-1319210(七)`, `word-1323080(車)`, `word-1327190(手)`, `word-1329360(首脳)`, `word-1331840(州)`, `word-1332650(秋)`, `word-1341000(春)`, `word-1342530(初)`, `word-1344000(書記)`, `word-1351610(証券)`, `word-1371140(推進)`, `word-1371260(水)`, `word-1375150(勢力)`, `word-1375930(政権)`, `word-1376060(政党)`, `word-1380440(声)`.
   - **203 kanji de `lote-4-kanji-500` con `sentenceOrigin: "ninguna"`** (`kanji-freq-0001(日)` … `kanji-freq-0025(議)` y los 178 restantes del bloque).
   - **498 ítems de `lote-10-lexico-promovido`** tienen oración (`468` `tatoeba` con `tatoebaId` + `30` `course-authored`/`redactada`), pero **498 / 498** conservan `sentenceReviewStatus: "sin revisar"`.

3. **Audio faltante, sin vincular y `sin revisar` en N5:**
   - **595 / 595** entradas de `audio-N5.json` están `sin revisar` en `src/audio/manifest.json`:
     - **56 WAV en disco**: `audio.n5.d12.text.directions.{answer-different,answer-south,question-sides,question-south}`, `jlpt-n5-l-{01..04}`, y 48 `word-*` (`arimasu`, `ashita`, `atarashii`, `atatakai`, `daijoubu`, `dakara`, `de-particle`, `dochirakara`, `hidari`, `iidesuka`, `ima`, `imasu`, `itsu`, `itte`, `kakimasu`, `kara-particle`, `kiite`, `kinou`, `kochiranomimasu`, `kokode`, `kyoushitsu`, `made-particle`, `mainichi`, `matte`, `migi`, `mite`, `mo-particle`, `naka`, `ni-particle`, `nikai`, `nomimasu`, `ochahitotsu`, `oishii`, `ringofutatsu`, `shikashi`, `shita`, `shizuka`, `soshite`, `suki`, `tabemasen`, `tabemashita`, `takai`, `teimasu`, `tewaikemasen`, `to-particle`, `tsumetai`, `yasui`, `yomimasu`).
     - **526 en `/audio/bundles/n5.tar`** (incluye 71 `gram-pat-*` de `lote-8`, 252 palabras de `lote-3-nf01` y 203 kanji de `lote-4-kanji-500`).
     - **13 en `/audio/bundles/extras.tar`**: `dlg-dialogo.N5.01-{0..4}`, `dlg-dialogo.N5.02-{0..4}`, `read-caso.N5.{01..03}`.
   - **487 ítems de `lote-10-lexico-promovido` NO tienen ningún clip en todo `manifest.json`** (ni por ID, ni por `word-<jmdictId>`, ni por `jp`). Es el mayor hueco de producción real de N5.
   - **11 ítems de `lote-10-lexico-promovido` sí tienen clip en `manifest.json` pero sin `audioAssetId` vinculado** (ojo con colisiones de homógrafos):
     - Por `jmdictId` (3): `promo-word-1526920 (マンガ)` → `word-1526920`, `promo-word-1307850 (子ども)` → `word-1307850`, `promo-word-1427900 (貼る)` → `word-1427900`.
     - Por `jp` únicamente (8): `promo-word-1084810 (トイレ)` → `word-toire`, `promo-word-1098390 (バス)` → `word-basu`, `promo-word-1122650 (ホテル)` → `word-hoteru`, `promo-word-1148850 (ワイン)` → `fund-f04-wa-u`, `promo-word-1049180 (コーヒー)` → `word-koohii`, `promo-word-1202150 (皆)` → `kanji-freq-1267`, `promo-word-1133790 (メニュー)` → `word-menyuu`, `promo-word-1207510 (額)` → `kanji-freq-0407`.
   - **455 ítems** (`lote-3-nf01`: 252 + `lote-4-kanji-500`: 203) carecen de `audioAssetId` explícito (`audioOrigin: "ninguno"`) pese a tener clip coincidente en `n5.tar`. Además, sus ítems declaran `audioReviewStatus: "revisado-fuente"` aunque los clips siguen `"sin revisar"` en `manifest.json`.
   - **`media-catalog.json`:** conserva **208** recursos de audio `status: "planned"` en N5 (`audio.n5.d01`: 20, `d02`: 18, `d03`: 24, `d04`: 20, `d05`: 20, `d06`: 20, `d07`: 16, `d08`: 16, `d09`: 16, `d10`: 16, `d11`: 12, `d12`: 10).

4. **Portadas `pending` en `src/course/cover-plan.json` (87 en C07; 87/87 SVGs ya existen en disco):**
   - **N5 (`39 pending`, 39/39 con `.svg` en `prototipo-ui/assets/course-covers/`):**
     - 6 unidades de `curriculum-disposition.json`: `ud.n5.verb-bridge`, `ud.n5.numbers-prices`, `ud.n5.time-agenda`, `ud.n5.counters`, `ud.n5.journeys-action-place`, `ud.n5.d13.daily-life`.
     - 33 lecciones/lotes: `batch.n5.verb.{affirmative,negative,past,dictionary}`, `batch.n5.inflection.{godan-masu,ichidan-masu,irregular-masu,nai,ta}`, `lesson.n5num.{cardinal-compounds,cardinal-transfer,price-inquiry-response,price-compound-quantification}`, `lesson.n5time.{clock,calendar,duration-span,coordination}`, `lesson.n5counter.n5-05-{2..5}`, `lesson.n5journey.{route,route-actions}`, `batch.n5.d13.l{01..10}`.
   - **Fundamentos (`48 pending`, 48/48 con `.svg` en disco):** `batch.katakana.s-application`, `ud.fund.hiragana.yoon-f06-7`, `batch.yoon.f06-7`, `ud.fund.mora-f07-{1,4}`, `ud.fund.hiragana.k-ko-recovery`, `curriculum.hiragana.ko-recovery`, `ud.fund.f12-{1..3}`, `ud.fund.f08-{1..7}` + `batch.f08.f08-{1..7}`, `ud.fund.f09-{1..6}` + `batch.f09.f09-{1..6}`, `ud.fund.prosody-f10-{1..6}` + `batch.f10.f10-{1..6}`.
   - Además, los 10 `unitIds` de `Fundamentos` en `curriculum-disposition.json` usan nomenclatura `unit-*` (`unit-f01-vocales`, `unit-f02-fila-k`, `unit-f03-particulas-y-puente`, `unit-gen-fundamentos-*`) y **no figuran** en `cover-plan.json` (que usa `ud.fund.*`).

---

## 5. Inconsistencias documentales / de pipeline detectadas

1. **Discrepancia `59` vs `64` lecciones de Fundamentos:** `docs/continuidad-y-orden.md` y `docs/estado-actual.md` hablan de «64 lecciones `ready`» y «454 WAV», mientras que el shard actual `catalog-Fundamentos.json` tiene **59 lecciones** (`lote-1-kana`: 38 + `lote-6`: 21) y `audio-Fundamentos.json` tiene **343 clips** (los 454 coinciden con el total de entradas `九州そら` locales/colab-gpu en `manifest.json`: 436 + 18 = 454).
2. **Desincronización `catalog-*.json` vs `src/audio/manifest.json`:** `catalog-Fundamentos.json` marca 88 ítems como `audioReviewStatus: "revisado-fuente"` y `catalog-N5.json` marca 574 (incluidos 455 con `audioOrigin: "ninguno"`), pero `src/audio/manifest.json` marca los **4.575** clips como `reviewStatus: "sin revisar"`.
3. **`audit:content` desacoplado de los shards:** solo audita 70 ítems / 14 lecciones de `src/course/catalog.ts` y deja fuera los 6.152 ítems de `src/generated/stage-shards/`.
4. **Cobertura de portadas en los shards:** las 59 lecciones de `catalog-Fundamentos.json` y las 174 de `catalog-N5.json` no tienen entrada directa por ID de lección en `cover-plan.json` (los IDs del plan siguen el esquema modular `ud.*`/`batch.*`/`lesson.*`).

---

## 6. Plan recomendado de cierre de C07 en 3 sprints cortos y medibles

### Sprint 1 — Coherencia de metadatos, enlaces y Fundamentos (`F.12` + `F.15`–`F.20`)
- **Objetivo:** cerrar todos los flecos de Fundamentos y alinear la fuente única de verdad entre catálogo, manifest y `cover-plan.json`.
- **Acciones:**
  1. Revisión humana auditiva de los **22** clips `F.15`–`F.20` (priorizando los 4 `colab gpu`: `fund-f15-itaiji`, `fund-f17-yamakaji`, `fund-f19-kinsoku`, `fund-f20-hyoujungo`) + los **10** clips `F.15`–`F.20` ya marcados `revisado-fuente` en catálogo; solo tras escucha real, promover `reviewStatus` en `manifest.json` y `catalog-Fundamentos.json`.
  2. Revisar y sacar de `draft` `src/course/f12-particles-batch.json` (3 ítems, 3 lecciones, 3 `teachingPlans`), o documentar explícitamente su reemplazo si `lote-6` ya cubre `F.12`.
  3. Validar visualmente y promover `pending → selected` las **48** portadas de Fundamentos y **39** de N5 en `src/course/cover-plan.json` (87/87 SVGs ya están en disco). Reconciliar los 10 `unitIds` `unit-*` de Fundamentos con `ud.fund.*`.
  4. Alinear `scripts/audit-content.mjs` para que lea `src/generated/stage-shards/` y actualice el texto obsoleto de `bloqueos.json`.
- **Criterio medible de salida:** 0 ítems `draft` sin decisión en `f12-particles-batch.json`; 32/32 clips `F.15`–`F.20` con estado coherente entre catálogo y `manifest.json`; 0 portadas `pending` en Fundamentos/N5 dentro de `cover-plan.json`.

### Sprint 2 — Producción de audio y vinculación de `N5` (`lote-3`, `lote-4`, `lote-10`)
- **Objetivo:** eliminar los **487** huecos reales de audio de `N5` y los **953** `audioAssetId` vacíos.
- **Acciones:**
  1. Generar con la voz fija del curso (**VOICEVOX `九州そら` Normal `id=16`, Perfil Estudio Cálida `1.05x`**) los **487** clips faltantes de `lote-10-lexico-promovido` e integrarlos en `n5.tar` (manteniendo `reviewStatus: "sin revisar"` hasta escucha humana).
  2. Rellenar `audioAssetId` explícito para los **455** ítems de `lote-3-nf01` (252) y `lote-4-kanji-500` (203), y los **11** `promo-word-*` coincidentes (revisando homógrafos como `額` y `ワイン` antes de enlazar).
  3. Corregir la desincronización de `audioReviewStatus: "revisado-fuente"` en los ítems que siguen `"sin revisar"` en `manifest.json`.
  4. Reconciliar o retirar las **244** entradas `planned` de `media-catalog.json` (36 `F` + 208 `N5`) ya cubiertas por `audio-{Fundamentos,N5}.json`.
- **Criterio medible de salida:** `lote-10` con **498 / 498** ítems con `audioAssetId` válido presente en `n5.tar`/`manifest.json`; **0** ítems N5 con `audioOrigin: "ninguno"`; **0** entradas N5 con discrepancia `catalog.audioReviewStatus` vs `manifest.reviewStatus`.

### Sprint 3 — Revisión editorial humana de glosas/oraciones y cierre de `C07`
- **Objetivo:** completar la revisión humana y las oraciones faltantes antes de abrir `C08` (`N4`).
- **Acciones:**
  1. Revisión editorial de `word-1294330` (`妻` — «esposa», único `glossOrigin: "traducido"` en N5) y de las **498** glosas + **498** oraciones de `lote-10-lexico-promovido` (468 `tatoeba` + 30 `redactada`).
  2. Cerrar o declarar explícitamente diferidas las **260** oraciones faltantes de N5 (`sentenceOrigin: "ninguna"`: **57** palabras `lote-3-nf01` + **203** kanji `lote-4-kanji-500`) usando únicamente fuentes verificadas (ej. Tatoeba con ID numérico).
  3. Revisión auditiva por muestreo/completa de los clips `sin revisar` de Fundamentos (198 kana + 129 extras) y N5 (595 previos + 487 nuevos), promocionando solo los efectivamente revisados.
  4. Regenerar shards, ejecutar `npm run audit:content`, `npm run check:jp`, `npm run build:ui`, y registrar el cierre de `C07` en `docs/plan-maestro/ejecucion-cierre.json`.
- **Criterio medible de salida:** **0** ítems N5 con `glossReviewStatus: "sin revisar"`; decisión documentada o cobertura completa de las 260 oraciones `ninguna`; `C07` listo para promoción a `done` y arranque de `C08`.
