# Diseño de la canalización y tareas de la Fase 2

**Fecha:** 2026-10-19 · **Estado:** especificación ejecutable de la Fase 2 y orden de dominios de la Fase 3 · **Autoridad:** implementa las decisiones [D1–D7](decisiones.md) bajo el [plan maestro](README.md) y las [reglas de ejecución](reglas-de-ejecucion.md).

---

## 1. Esquema JSON exacto de las tablas de léxico y gramática

Todo el contenido nuevo de N5 vive en dos directorios dueños bajo `src/content/`:
- `src/content/lexicon/<domainId>.json` (`schema: 1`)
- `src/content/grammar/<domainId>.json` (`schema: 1`)

### 1.1. Contrato JSON de la tabla de léxico (`src/content/lexicon/<domainId>.json`)

Cada archivo declara el metadato del lote (`schema`, `domainId`, `level`, `unitId`, `unitTitle`, `unitDescription`, `coverTone`, `editorialIds`) y el arreglo `entries`. Cada fila de `entries` representa **un único sentido pedagógico** (`lema + lectura + sentido`):

Las fuentes llevan `accessedAt` (fecha real `YYYY-MM-DD`) para que el generador
pueda crear `TeachingSourceRef` sin inventar cuándo se consultó una referencia.
Las fechas de los ejemplos de este documento ilustran el formato; la tabla
productiva registra la consulta efectivamente realizada.

Toda palabra de apoyo usada por un ejemplo, explicación o ejercicio debe estar en el lote o declarada mediante `prerequisiteItemIds`/`prerequisiteIds`, y existir antes de que el objetivo la necesite. El validador rechaza referencias ausentes o no enseñadas.

```json
{
  "schema": 1,
  "domainId": "d02-demostrativos-existencia",
  "level": "N5",
  "unitId": "ud.n5.d02.existence-location",
  "unitTitle": "Existencia, ubicación y objetos cercanos",
  "unitDescription": "Demostrativos これ・それ・あれ, localización básica y existencia con ある・いる.",
  "coverTone": "vocabulary",
  "editorialIds": ["N5.03.1", "N5.04.1", "N5.11.1", "N5.12.1"],
  "lessons": [
    {
      "id": "batch.n5.d02.l01",
      "editorialId": "N5.11.1",
      "title": "Cosas y seres en un lugar",
      "description": "Existencia de objetos inanimados y seres vivos en casa y en el aula.",
      "intro": "Observa primero cómo nombramos el lugar y qué hay dentro antes de practicar."
    }
  ],
  "entries": [
    {
      "id": "word.n5.d02.ie",
      "lessonId": "batch.n5.d02.l01",
      "lemma": "家",
      "reading": "いえ",
      "romaji": "ie",
      "meaningEs": "casa",
      "acceptedMeaningsEs": ["casa", "vivienda"],
      "pos": "noun",
      "level": "N5",
      "editorialIds": ["N5.11.1", "N5.25.1"],
      "kanji": [
        { "char": "家", "role": "recognition", "readingInWord": "いえ" }
      ],
      "prerequisiteItemIds": ["kana.i", "kana.e", "word.ie"],
      "registerBand": "consenso-registros",
      "contextNoteEs": "Se refiere a una casa o vivienda física.",
      "examples": [
        {
          "id": "ex.word.n5.d02.ie.1",
          "ja": "家",
          "reading": "いえ",
          "segments": ["家"],
          "es": "casa (grafía en kanji)",
          "audioRef": "audio.n5.d02.ex.ie.1"
        }
      ],
      "audioRef": "audio.n5.d02.word.ie",
      "source": {
        "lexicon": "JMdict:1191730",
        "url": "https://www.edrdg.org/edrdg/licence.html",
        "accessedAt": "2026-10-19",
        "examplesAuthor": "Shirube"
      },
      "license": {
        "lexicon": "CC-BY-SA-4.0",
        "examples": "Shirube-Original-1.0"
      },
      "status": "validado",
      "review": {
        "status": "draft",
        "note": "Validado contra JMdict; pendiente de revisión por hablante nativo."
      }
    },
    {
      "id": "word.n5.d02.iru",
      "lessonId": "batch.n5.d02.l01",
      "lemma": "いる",
      "reading": "いる",
      "romaji": "iru",
      "meaningEs": "estar / haber (seres animados)",
      "acceptedMeaningsEs": ["estar", "haber", "estar (animado)", "haber (animado)"],
      "pos": "verb-ichidan",
      "level": "N5",
      "editorialIds": ["N5.11.1"],
      "kanji": [],
      "prerequisiteItemIds": ["kana.i", "kana.ru", "kana.ga", "word.neko"],
      "registerBand": "consenso-registros",
      "contextNoteEs": "Se usa para personas y animales que están en un lugar; en forma cortés no pasada es います.",
      "examples": [
        {
          "id": "ex.word.n5.d02.iru.1",
          "ja": "ねこがいます。",
          "reading": "ねこがいます。",
          "segments": ["ねこ", "が", "います"],
          "es": "Hay un gato.",
          "audioRef": "audio.n5.d02.ex.iru.1"
        }
      ],
      "audioRef": "audio.n5.d02.word.iru",
      "source": {
        "lexicon": "JMdict:1577980",
        "url": "https://www.edrdg.org/edrdg/licence.html",
        "accessedAt": "2026-10-19",
        "examplesAuthor": "Shirube"
      },
      "license": {
        "lexicon": "CC-BY-SA-4.0",
        "examples": "Shirube-Original-1.0"
      },
      "status": "validado",
      "review": {
        "status": "draft",
        "note": "Validado contra JMdict; pendiente de revisión por hablante nativo."
      }
    },
    {
      "id": "word.n5.d02.naka",
      "lessonId": "batch.n5.d02.l01",
      "lemma": "中",
      "reading": "なか",
      "romaji": "naka",
      "meaningEs": "dentro / interior",
      "acceptedMeaningsEs": ["dentro", "interior", "adentro"],
      "pos": "noun",
      "level": "N5",
      "editorialIds": ["N5.11.3", "N5.25.1"],
      "kanji": [
        { "char": "中", "role": "recognition", "readingInWord": "なか" }
      ],
      "prerequisiteItemIds": ["kana.na", "kana.ka"],
      "registerBand": "consenso-registros",
      "contextNoteEs": "Con lectura なか indica el interior físico de un objeto o lugar.",
      "examples": [
        {
          "id": "ex.word.n5.d02.naka.1",
          "ja": "中",
          "reading": "なか",
          "segments": ["中"],
          "es": "dentro; interior",
          "audioRef": "audio.n5.d02.ex.naka.1"
        }
      ],
      "audioRef": "audio.n5.d02.word.naka",
      "source": {
        "lexicon": "JMdict:1423310",
        "url": "https://www.edrdg.org/edrdg/licence.html",
        "accessedAt": "2026-10-19",
        "examplesAuthor": "Shirube"
      },
      "license": {
        "lexicon": "CC-BY-SA-4.0",
        "examples": "Shirube-Original-1.0"
      },
      "status": "validado",
      "review": {
        "status": "draft",
        "note": "Validado contra JMdict; pendiente de revisión por hablante nativo."
      }
    }
  ]
}
```

### 1.2. Contrato JSON de la tabla de gramática (`src/content/grammar/<domainId>.json`)

Cada fila de `patterns` representa un patrón funcional o morfológico evaluable
mediante `short-answer` de texto por teclado. `source.accessedAt` registra la
fecha real de consulta usada por el plan de enseñanza:

```json
{
  "schema": 1,
  "domainId": "d02-demostrativos-existencia",
  "level": "N5",
  "unitId": "ud.n5.d02.existence-location",
  "patterns": [
    {
      "id": "pat.n5.d02.ni-arimasu",
      "lessonId": "batch.n5.d02.l02",
      "editorialIds": ["N5.11.1", "N5.11.2"],
      "pattern": "[Lugar] に [Cosa] が あります",
      "reading": "にがあります",
      "functionEs": "Expresar la existencia o ubicación de objetos inanimados, plantas y eventos.",
      "structure": "Sustantivo (lugar) + に + Sustantivo (inanimado) + が + あります／ありません",
      "level": "N5",
      "prerequisiteIds": ["word.n5.d02.ie", "word.n5.d02.naka", "kana.no", "kana.ni", "kana.ga"],
      "explanationEs": [
        "La partícula に marca aquí el punto estático donde se encuentra algo, y が presenta la entidad que existe en ese lugar.",
        "Se usa あります para cosas inanimadas (libros, edificios, llaves); para negar su presencia se reemplaza por ありません."
      ],
      "contrastNoteEs": "No confundir に (ubicación estática con あります／います) con で (lugar donde ocurre una acción dinámica).",
      "examples": [
        {
          "id": "ex.pat.n5.d02.ni-arimasu.1",
          "ja": "いえのなかにあります。",
          "reading": "いえのなかにあります。",
          "segments": ["いえ", "の", "なか", "に", "あります"],
          "es": "Está dentro de la casa.",
          "audioRef": "audio.n5.d02.ex.pat.ni-arimasu.1"
        }
      ],
      "drills": [
        {
          "id": "drill.pat.n5.d02.ni-arimasu.guided",
          "mode": "guided",
          "kind": "short-answer",
          "modality": "written-production",
          "dimension": "written-structure-retrieval",
          "prompt": "Completa en hiragana: «En la casa existe» (いえに ＿＿＿).",
          "stimulus": "いえに ＿＿＿。",
          "responseSpec": { "language": "ja", "system": "hiragana", "input": "keyboard" },
          "acceptedAnswers": ["あります", "あります。"]
        },
        {
          "id": "drill.pat.n5.d02.ni-arimasu.indep.1",
          "mode": "independent",
          "kind": "short-answer",
          "modality": "written-production",
          "dimension": "written-structure-retrieval",
          "prompt": "Escribe en hiragana «Hay una casa» (いえ + が + あります).",
          "stimulus": "Hay una casa.",
          "responseSpec": { "language": "ja", "system": "free-text", "input": "keyboard" },
          "acceptedAnswers": ["いえがあります", "いえがあります。"]
        },
        {
          "id": "drill.pat.n5.d02.ni-arimasu.indep.2",
          "mode": "independent",
          "kind": "short-answer",
          "modality": "written-production",
          "dimension": "written-structure-retrieval",
          "prompt": "Escribe en hiragana «Está dentro de la casa» (いえのなかに あります).",
          "stimulus": "Está dentro de la casa.",
          "responseSpec": { "language": "ja", "system": "hiragana", "input": "keyboard" },
          "acceptedAnswers": ["いえのなかにあります", "いえのなかにあります。"]
        }
      ],
      "audioRef": "audio.n5.d02.ex.pat.ni-arimasu.1",
      "source": {
        "reference": "temario-02-n5-n4.md#N5-11",
        "accessedAt": "2026-10-19",
        "author": "Shirube"
      },
      "license": "Shirube-Original-1.0",
      "status": "validado",
      "review": { "status": "draft", "note": "Explicación y ejercicios originales; pendiente de revisión humana." }
    },
    {
      "id": "pat.n5.d02.ni-imasu",
      "lessonId": "batch.n5.d02.l02",
      "editorialIds": ["N5.11.1", "N5.11.2"],
      "pattern": "[Lugar] に [Ser animado] が います",
      "reading": "にがいます",
      "functionEs": "Expresar la presencia o ubicación de personas y animales.",
      "structure": "Sustantivo (lugar) + に + Sustantivo (animado) + が + います／いません",
      "level": "N5",
      "prerequisiteIds": ["word.n5.d02.iru", "word.neko", "kana.ga", "pat.n5.d02.ni-arimasu"],
      "explanationEs": [
        "Cuando quien está en el lugar es una persona o un animal, el verbo de existencia cambia a います.",
        "La estructura de partículas ([Lugar] に [Sujeto] が) se mantiene idéntica a la de あります."
      ],
      "contrastNoteEs": "Usa います para personas y animales; usa あります para objetos, plantas e ideas.",
      "examples": [
        {
          "id": "ex.pat.n5.d02.ni-imasu.1",
          "ja": "ねこがいます。",
          "reading": "ねこがいます。",
          "segments": ["ねこ", "が", "います"],
          "es": "Hay un gato.",
          "audioRef": "audio.n5.d02.ex.iru.1"
        }
      ],
      "drills": [
        {
          "id": "drill.pat.n5.d02.ni-imasu.guided",
          "mode": "guided",
          "kind": "short-answer",
          "modality": "written-production",
          "dimension": "written-structure-retrieval",
          "prompt": "Completa para afirmar que el gato está presente: «ねこが ＿＿＿».",
          "stimulus": "ねこが ＿＿＿。",
          "responseSpec": { "language": "ja", "system": "hiragana", "input": "keyboard" },
          "acceptedAnswers": ["います", "います。"]
        },
        {
          "id": "drill.pat.n5.d02.ni-imasu.indep.1",
          "mode": "independent",
          "kind": "short-answer",
          "modality": "written-production",
          "dimension": "written-structure-retrieval",
          "prompt": "Escribe en hiragana «Hay un gato» (ねこがいます).",
          "stimulus": "Hay un gato.",
          "responseSpec": { "language": "ja", "system": "hiragana", "input": "keyboard" },
          "acceptedAnswers": ["ねこがいます", "ねこがいます。"]
        },
        {
          "id": "drill.pat.n5.d02.ni-imasu.indep.2",
          "mode": "independent",
          "kind": "short-answer",
          "modality": "written-production",
          "dimension": "written-structure-retrieval",
          "prompt": "Completa para negar que el gato está presente: «ねこが ＿＿＿».",
          "stimulus": "ねこが ＿＿＿。",
          "responseSpec": { "language": "ja", "system": "hiragana", "input": "keyboard" },
          "acceptedAnswers": ["いません", "いません。"]
        }
      ],
      "audioRef": "audio.n5.d02.ex.iru.1",
      "source": {
        "reference": "temario-02-n5-n4.md#N5-11",
        "accessedAt": "2026-10-19",
        "author": "Shirube"
      },
      "license": "Shirube-Original-1.0",
      "status": "validado",
      "review": { "status": "draft", "note": "Explicación y ejercicios originales; pendiente de revisión humana." }
    },
    {
      "id": "pat.n5.d02.no-posicion",
      "lessonId": "batch.n5.d02.l02",
      "editorialIds": ["N5.11.3"],
      "pattern": "[Referente] の 中 に",
      "reading": "のなかに",
      "functionEs": "Precisar la posición relativa (arriba, abajo, dentro, delante, detrás) respecto a un objeto de referencia.",
      "structure": "Sustantivo + の + 中 (なか) + に",
      "level": "N5",
      "prerequisiteIds": ["word.n5.d02.ie", "word.n5.d02.naka", "kana.no", "kana.ni", "pat.n5.d02.ni-arimasu"],
      "explanationEs": [
        "中 (なか, dentro) funciona como sustantivo y se une al referente mediante la partícula の.",
        "Después del sustantivo de posición se añade に para indicar el punto donde está el objeto o la persona."
      ],
      "contrastNoteEs": "El orden es inverso al español: primero el referente (いえ) + の + posición (なか) + に («de la casa, en el interior»).",
      "examples": [
        {
          "id": "ex.pat.n5.d02.no-posicion.1",
          "ja": "いえのなかにあります。",
          "reading": "いえのなかにあります。",
          "segments": ["いえ", "の", "なか", "に", "あります"],
          "es": "Está dentro de la casa.",
          "audioRef": "audio.n5.d02.ex.naka.1"
        }
      ],
      "drills": [
        {
          "id": "drill.pat.n5.d02.no-posicion.guided",
          "mode": "guided",
          "kind": "short-answer",
          "modality": "written-production",
          "dimension": "written-structure-retrieval",
          "prompt": "Escribe en hiragana «dentro de la casa» (いえ + の + なか + に).",
          "stimulus": "dentro de la casa = ＿＿＿",
          "responseSpec": { "language": "ja", "system": "hiragana", "input": "keyboard" },
          "acceptedAnswers": ["いえのなかに"]
        },
        {
          "id": "drill.pat.n5.d02.no-posicion.indep.1",
          "mode": "independent",
          "kind": "short-answer",
          "modality": "written-production",
          "dimension": "written-structure-retrieval",
          "prompt": "Escribe la oración en hiragana: «Está dentro de la casa» (いえのなかにあります).",
          "stimulus": "Está dentro de la casa.",
          "responseSpec": { "language": "ja", "system": "hiragana", "input": "keyboard" },
          "acceptedAnswers": ["いえのなかにあります", "いえのなかにあります。"]
        },
        {
          "id": "drill.pat.n5.d02.no-posicion.indep.2",
          "mode": "independent",
          "kind": "short-answer",
          "modality": "written-production",
          "dimension": "written-structure-retrieval",
          "prompt": "Completa en hiragana: «いえの ＿＿＿ にあります».",
          "stimulus": "いえの ＿＿＿ にあります。",
          "responseSpec": { "language": "ja", "system": "hiragana", "input": "keyboard" },
          "acceptedAnswers": ["なか", "なか。"]
        }
      ],
      "audioRef": "audio.n5.d02.ex.naka.1",
      "source": {
        "reference": "temario-02-n5-n4.md#N5-11",
        "accessedAt": "2026-10-19",
        "author": "Shirube"
      },
      "license": "Shirube-Original-1.0",
      "status": "validado",
      "review": { "status": "draft", "note": "Explicación y ejercicios originales; pendiente de revisión humana." }
    }
  ]
}
```

---

## 2. Pipeline `tabla → lecciones` y estado de las plantillas de ejercicio

### 2.1. Transformación determinista (`scripts/build-content-batches.mjs`)

El generador lee todos los archivos `src/content/lexicon/*.json` y `src/content/grammar/*.json` y proyecta sin intervención manual las entidades que consume `src/course/catalog.ts` y `scripts/generate-lesson-payloads.mjs`:

1. **`Item`:**
   - Cada fila de `lexicon` sin `reusesCanonicalItemId` genera un `Item` (`id`, `form: entry.lemma`, `reading: entry.reading`, `meaning: entry.meaningEs`, `meanings: entry.acceptedMeaningsEs`, `context: entry.contextNoteEs`, `source: "${entry.source.lexicon} (${entry.source.url})"`, `payloadLoading: 'deferred'`). Si declara `reusesCanonicalItemId`, solo puede reutilizar el mismo `Item` sin cambiar `form`/`reading` ni crear objetivos; si el lote enseña una forma nueva, crea su propio `Item` y declara el vínculo como prerrequisito. La fecha de fuente permanece en `TeachingPlan`, no se proyecta como contenido del Item.
   - Cada fila de `grammar` genera un `Item` estructural (`id: pat.id`, `form: pat.pattern`, `reading: pat.reading`, `meaning: pat.functionEs`, `payloadLoading: 'deferred'`).
2. **`Objective` (con prerrequisitos calculados):**
   - Por cada palabra de léxico se generan 2 objetivos:
     - `obj.<itemId>.lexical-meaning-retrieval` (`modality: 'reading'`, `dimension: 'lexical-meaning-retrieval'`), cuyos `prerequisites` apuntan automáticamente a `obj.<kanaId>.kana-decoding` (`relation: 'independent-recall'`) de cada unidad canónica de `entry.reading`, eligiendo la coincidencia de mayor longitud (por ejemplo, `きゃ` → `kana.kya`). Los símbolos estructurales sin ítem canónico (como `っ` y `ー`) requieren un `prerequisiteItemId` explícito con objetivo de lectura enseñado; se proyecta su objetivo `kana-structure-retrieval`.
     - `obj.<itemId>.written-form-production` (`modality: 'written-production'`, `dimension: 'written-form-production'`), cuyo prerrequisito es `obj.<itemId>.lexical-meaning-retrieval` (`relation: 'introduced'`).
   - Por cada kanji con `role: "recognition"` se registra además `obj.<itemId>.kana-structure-retrieval` (`modality: 'reading'`, `dimension: 'kana-structure-retrieval'`) si `lemma !== reading`; se responde en hiragana con `kind: 'short-answer'` y `responseSpec: { language: 'ja', system: 'hiragana', input: 'keyboard' }`. No usar `kind: 'reading'`, que compara la respuesta latina contra `entry.reading`.
   - Por cada patrón de gramática se genera `obj.<patId>.written-structure-retrieval` (`modality: 'written-production'`, `dimension: 'written-structure-retrieval'`), con prerrequisitos hacia los objetivos de `pat.prerequisiteIds`.
   - Por cada ítem con audio se genera `obj.<itemId>.listening-comprehension` con dimensión propia `listening-comprehension`; F2-T4 añade esa dimensión al contrato y declara su exención de bancos de repaso en `review-policy.json` y `check-course-reviews.mjs` hasta que exista una plantilla compatible.
3. **`TeachingPlan`:**
   - Para lecciones de léxico: agrupa las 5–7 palabras en 2 pasos (`TeachingStep`), inyectando `contextNoteEs`, las oraciones de `examples` con `segments` y los `introducedObjectiveIds`.
   - Para lecciones de gramática: genera 1 paso por patrón con `explanationEs`, `contrastNoteEs` y `examples`.
4. **`Task` (cumpliendo el piso de ≥ 2 oportunidades independientes por objetivo):**
   - Por cada palabra en una lección de léxico:
     - 1 tarea `guided` (`kind: 'meaning'` o `'reading'`)
     - 2 tareas `independent` para `lexical-meaning-retrieval`, ambas `kind: 'meaning'`: una con la palabra aislada y otra con la palabra objetivo en una oración de contexto.
     - 2 tareas `independent` para `written-form-production`, ambas `kind: 'writing'`: una desde la glosa y otra con contexto de oración, sin cambiar la modalidad ni la dimensión del objetivo.
   - Por cada patrón en una lección de gramática: proyecta sus `drills` como `kind: 'short-answer'`, `modality: 'written-production'`, `dimension: 'written-structure-retrieval'` (1 `guided` + ≥ 2 `independent`).
   - Por cada objetivo auditivo, genera al menos 2 tareas `independent` de respuesta libre en español desde 2 `audioRef` distintos; el generador rechaza una sola referencia para no duplicar una oportunidad.
5. **`DidacticUnit` y bancos de repaso:**
   - Crea la unidad `unitId` con sus `DidacticPart` enlazadas a `editorialIds` y delega en `buildUnitReviews()` la creación de `review.unit.<unitId>`.

### 2.2. Familias de ejercicio existentes vs. plantillas que faltan

| Familia / `Task['kind']` | Estado actual en el motor (`session.ts` + `beginner-practice.tsx`) | Qué falta construir en Fase 2 |
|---|---|---|
| `reading` (`ja` → `romaji`) | **Existe y funciona** (`matchesReading`, etiqueta `ja-Latn`). | Nada en el motor; el generador la usa para katakana y lectura guiada. |
| `meaning` (`ja` → `es` texto libre) | **Existe y funciona** (`matchesMeaning` contra `meaning` / `meanings`). | Nada en el motor; el generador poblará `meanings` desde `acceptedMeaningsEs`. |
| `writing` (`es` → `ja` kana/teclado con conversión romaji→kana e IME) | **Existe y funciona** (`matchesWrittenForm`, diagnóstico `near-form`). | Nada en el motor; el generador la instancia para cada palabra nueva. |
| `short-answer` (`ja` o `es` contra `acceptedAnswers`) | **Existe y funciona** (`matchesDeclaredAnswer` en `session.ts`, soporta `hiragana`, `katakana`, `romaji` y `free-text`). | Usarlo para estructura escrita y lectura de kanji respondida en hiragana, con dimensión y modalidad compatibles. Pasajes de lectura corta requieren plantilla específica (`N5.26`). |
| **Escucha evaluable (`modality: 'listening'`)** | `Modality` ya incluye `'listening'`; `beginner-practice.tsx` reproduce `audioRef` sin transcript y revela la transcripción al responder. | Audio de pronunciación pendiente usa `listening-practice-unverified` solo en `preview`, con etiqueta de TTS sin revisión; `listening-model` continúa bloqueado hasta pronunciación aprobada y `published` no acepta TTS pendiente. El acceso a la tarea exige completar la reproducción. Eximir esa dimensión de repasos hasta una plantilla compatible. |
| `open-response` | Existe para N2 (`submitted-for-review`). | No se usa en N5 (queda para N2–N1). |

### 2.3. Pipeline de portadas caligráficas/tipográficas limpias e inspección visual (`D8` / `VIS-01` / `PORTADA-02`, actualizado 2026-10-20)

Tras la revisión del usuario el 2026-10-20 («no me gustan las imágenes vectoriales que puso, solo quiero letras tipo placeholders pero a la vez un tanto agradables a la vista»), se eliminan por completo los iconos clipart de OpenMoji/Commons de las portadas y se unifica todo el curso bajo **composiciones de letras/caracteres japoneses reales (trazos KanjiVG + tarjetas tipográficas agradables)**:

1. **Validador [`scripts/check-semantic-covers.mjs`](../../scripts/check-semantic-covers.mjs) y plan [`src/course/cover-plan.json`](../../src/course/cover-plan.json):**
   - Mantener los 4 `kind` (`unit-overview`, `kana-detail`, `lexical-scene`, `pattern-scene`) vinculados estrictamente a `kanaItemIds`, `wordItemIds` y `patternItemIds` reales de cada unidad/lección.
   - Completar las 41 entradas restantes de `cover-plan.json` para que **las 285 unidades y lecciones (`100 %`) tengan `"status": "selected"`** (0 pendientes).
   - Rechazar tanto `Open Doodles` como iconos clipart de `OpenMoji` en las portadas curriculares, exigiendo composición caligráfica/tipográfica respaldada por `KanjiVG` (`CC BY-SA 3.0`).

2. **Compositor de láminas de letras agradables [`scripts/generate-course-covers.py`](../../scripts/generate-course-covers.py) y [`prototipo-ui/assets/sources/provenance.json`](../../prototipo-ui/assets/sources/provenance.json):**
   - Cada portada (`640×440`) presenta únicamente las letras/signos/palabras/estructuras reales enseñadas en su destino mediante **tarjetas redondeadas suaves** (`rx="22"`, `fill="currentColor" fill-opacity="0.045"`, `stroke="currentColor" stroke-opacity="0.14"`), retícula caligráfica sutil en cruz (`stroke-dasharray="4 6" stroke-opacity="0.09"`) y **trazos KanjiVG** centrados de los caracteres japoneses del ítem (kana, dígrafos *yōon*, partículas o kanji/kana de cada palabra `word.*` y patrón `pat.*`), acompañados en `lexical-scene` y `pattern-scene` de una pastilla tipográfica limpia con la forma japonesa completa (`item.form`) y su lectura en kana (`item.reading`) cuando desambigüe.
   - Sin colores hardcodeados: todo usa `currentColor` y opacidades para adaptarse automáticamente al `coverTone` de la tarjeta y a todos los temas claros/oscuros.

3. **Hoja de contacto visual para inspección con Luna (`scripts/render-cover-sheet.mjs`):**
   - Renderiza las hojas PNG en `output/cover-sheets/` a escala de tarjeta (`320×220`) y miniatura (`90×74`) en claro y oscuro para que Luna verifique visualmente que las letras y tarjetas se ven limpias, centradas y agradables a la vista.

---

## 3. Estrategia de carga por unidad para no aumentar el peso de entrada

De acuerdo con **[D4](decisiones.md#d4--estrategia-de-carga-por-unidad-para-el-presupuesto-de-peso-200-kib-gzip)**, la línea base está documentada en [estado actual](../estado-actual.md). Para que los lotes de N5 y las ~300 portadas SVG no aumenten el peso de entrada ni alteren índices persistidos, F2-T1 y el ajuste F2-T9 compactan el índice síncrono conservando IDs, elegibilidad y contratos de tareas:

1. **Reconstrucción en memoria de los bancos de repaso (`−12.512 B gzip`):**
   - `scripts/generate-lesson-payloads.mjs` deja de escribir las tareas de las 55 lecciones `review.unit.*` y `review.all-introduced` dentro de `catalog-index.json`, pero conserva para cada review una ranura mínima `[id, reviewForUnitIndex, reviewBank]` en su índice original.
   - `src/course/catalog-runtime.ts` reconstruye los bancos con `buildUnitReviews()` y los hidrata exactamente en sus ranuras originales. Una aserción en `check:lesson-payloads` usa `deepStrictEqual` para confirmar que los primeros 162 `lesson.id` no se reordenaron; Session v1 y perfiles guardados conservan sus índices.
2. **Compactación de referencias y plantillas de prerrequisitos en los índices (esquema 6):**
   - En `catalog-index.json`, cada arista de prerrequisito usa `[objectiveIdx, modalityIdx, relationIdx, reasonCode]`. Cuando `reason` sigue una de las 4 plantillas estándar del generador (`Recuperar <source> antes de <target>.`, `Presentar el significado de <form> antes de pedir su forma.`, `Presentar el significado escrito de <form> antes de recuperar su comprensión auditiva.`, `Presentar la estructura de <form> antes de recuperar su comprensión auditiva.`), `reasonCode` guarda un código negativo (`-1` a `-4`) y `catalog-runtime.ts` reconstruye la cadena exacta desde los ítems/objetivos ya presentes en el índice, ahorrando ~4,2 KiB gzip y evitando que `prerequisiteReasons` crezca con cada palabra nueva.
   - La lista de objetivos del repaso global se reconstruye en orden canónico usando exclusiones por objetivo; referencias de tarea usan posiciones locales. Las listas editoriales/objetivos de unidad se derivan de las partes y de la propiedad del objetivo.
   - Descripciones de lección/unidad y notas/alcances se omiten del índice eager y pasan a `unit-requirements.runtime.json`. Inicio, Recorrido y tarjetas cargan las descripciones al montar la vista; los checks comparan el mapa diferido con el catálogo fuente.
   - `scripts/generate-teaching-runtime.mjs` interna los mensajes duplicados de `publicationIssues` como índices a una tabla y `src/course/teaching-index.ts` los devuelve como `string[]`; conserva el contrato consumido por los checks y la elegibilidad.
3. **Filtrado/compactación de medios, portadas y payloads diferidos por lección/unidad:**
   - `scripts/generate-teaching-runtime.mjs` genera `media-runtime.json` con medios `available` o asignados a una portada activa, internando cadenas repetidas de proveedor/licencia/creador para que pasar de 31 a ~300 portadas SVG apenas añada bytes al bundle inicial. Los demás recursos `planned` y el detalle de auditoría quedan en `media-catalog.json`.
   - Todas las lecciones generadas desde `src/content/` llevan `payloadLoading: "deferred"` y guardan sus textos, `prompt`, `stimulus`, `acceptedAnswers` y `teachingPlan` en `src/course/lesson-payloads/<lessonId>.json`.

**Criterio de cierre de Fase 2 (`F2-T8`/`F2-T9`):** `npm run build` y `check:course`, `check:lesson-payloads`, `check:media`, `check:covers`, `check:course-route`, `check:reviews`, `check:review-session`, `check:teaching-index` y `typecheck` pasan; `deepStrictEqual` conserva los primeros 162 IDs y el orden/identidad de cada repaso; el build con el piloto `D01` y sus portadas mide **≤ 180.296 bytes gzip** (cero crecimiento neto respecto a `F2-T6` y ≥ 19,6 KiB bajo la línea base de `199.920 B`).

---

## 4. Tamaño de lección, tamaño de lote y estimación de lotes de N5

| Unidad de medida | Parámetro fijado ([D7](decisiones.md#d7--tamaño-de-lección-tamaño-de-lote-y-cantidad-de-lotes-de-n5)) | Composición |
|---|---|---|
| **Lección de léxico/kanji** | **5–7 palabras nuevas** | 2 pasos de enseñanza + **10–14 tareas** (1 guiada + ≥ 2 independientes por objetivo en lectura y teclado/oración) + **1 portada SVG (`lexical-scene`)**. |
| **Lección de gramática** | **1–2 patrones + 3–4 palabras** | 2 pasos de enseñanza + **8–12 tareas** (`short-answer` estructural, transformación y comprensión) + **1 portada SVG (`pattern-scene`)**. |
| **Lección de integración** | **2 lecturas cortas + 3 audios** | 1 paso de contextualización + **10–12 tareas** (`reading`, `listening` con transcripción oculta y `short-answer`) + **1 portada SVG (`lexical-scene`)**. |
| **Lote (= 1 dominio de Fase 3)** | **8–12 lecciones** (media: 9,5) | **45–55 palabras nuevas**, **6–8 kanji N5**, **4–6 patrones gramaticales**, **2 pasajes de lectura**, **≥ 3 ejercicios de escucha**, **1 banco de repaso de unidad** y **portadas SVG propias para la unidad y todas sus lecciones**. |
| **Total Fase 3 (N5 completo)** | **12 lotes (`D01`–`D12`)** | **≈ 114 lecciones nuevas** + **550–600 palabras nuevas** + **84 kanji N5** + **60–70 patrones**. Junto a la base existente (105 lecciones, ≈ 207 ítems léxicos), alcanza **≈ 219 lecciones curriculares** y **750–800 lemas únicos**. |

---

## 5. Orden de dominios de la Fase 3 y justificación por frecuencia y utilidad

El orden respeta estrictamente el grafo de prerrequisitos (primero cerrar la decodificación de katakana y los deícticos/existencia, luego expandir adjetivos, objetos cotidianos y forma `-te`, y cerrar con causas, comparaciones y lectura integrada) y prioriza las familias de mayor frecuencia combinada en escritura y conversación documentadas en [`docs/plan-curso-final/nucleo-frecuencia-lexica.md`](../plan-curso-final/nucleo-frecuencia-lexica.md):

| Orden / ID | Dominio (1 lote = 1 unidad didáctica) | Capítulos del temario cubiertos | Lecciones / Léxico / Kanji est. | Justificación por frecuencia, utilidad y prerrequisitos |
|---|---|---|---|---|
| **D01** | **Katakana en uso real y préstamos cotidianos** *(incluye las 20 palabras del piloto de Fase 2)* | `F.04`, `F.05`, `F.07`, `F.13` (base N5), `N5.24` (rótulos) | 9 lecciones · 50 palabras · 0 kanji | Cierra los huecos `partial` de katakana básico y moras especiales con palabras de alta utilidad inmediata en menús, transporte y objetos (`バス`, `ホテル`, `トイレ`, `コンビニ`, `パン`, `コーヒー`). Desbloquea préstamos en todos los dominios siguientes. |
| **D02** | **Demostrativos, preguntas de localización y existencia (`ある`/`いる`)** | `N5.03`, `N5.04`, `N5.11`, `N5.12`, `N5.25` | 10 lecciones · 50 palabras · **6 candidatos** (`中`, `上`, `下`, `前`, `後`, `外`) | Núcleo de máxima frecuencia en BCCWJ/CEJC (`ある`, `いる`, `これ`/`それ`/`あれ`, `ここ`/`そこ`/`あそこ`, `中`, `所`, `物`, `家`). Permite localizar objetos y personas y preguntar por servicios básicos. |
| **D03** | **Entorno inmediato, familia, personas y pertenencia** | `N5.01` (cierre), `N5.03`, `N5.11.4`, `N5.24`, `N5.25` | 9 lecciones · 50 palabras · **12 candidatos** (`人`, `父`, `母`, `子`, `男`, `女`, `友`, `先`, `生`, `名`, `何`, `誰`) | Alta frecuencia conversacional (CEJC) y escrita (`人`, `子供`, `先生`, `友達`, `家族`, `仕事`, `会社`, `大学`, `電話`). Completa la presentación personal y las relaciones de posesión con `の` y `が あります`. |
| **D04** | **Adjetivos `-i` y `-na`: descripción, precios y valoración** | `N5.13`, `N5.14`, `N5.25` | 10 lecciones · 55 palabras · **4 candidatos** (`大`, `小`, `高`, `長`) | Introduce el grupo adjetival de alta frecuencia de la matriz (`多い`, `高い`, `大きい`, `早い`, `悪い`, `強い`, `長い`, `おいしい`, `静か`, `きれい`, `有名`) en presente y pasado afirmativo/negativo. Otros kanji de esas palabras quedan como exposición y no cuentan para la cobertura del inventario. |
| **D05** | **Comida, compras y transacciones en tiendas y restaurantes** | `N5.12`, `N5.22`, `N5.25` | 10 lecciones · 50 palabras · **16 candidatos** (`水`, `食`, `円`, `百`, `千`, `万`, `一`, `二`, `三`, `四`, `五`, `六`, `七`, `八`, `九`, `十`) | Conecta los números/contadores ya integrados (`N5.05`) y los adjetivos de `D04` con los verbos de mayor utilidad situacional (`食べる`, `飲む`, `買う`) para pedir comida, preguntar precios y comprar. |
| **D06** | **Rutina diaria, horarios, verbos cotidianos y frecuencia adverbial** | `N5.06` (cierre), `N5.07`–`N5.08` (ampliación), `N5.23`, `N5.25` | 10 lecciones · 50 palabras · **15 candidatos** (`日`, `月`, `火`, `木`, `金`, `土`, `時`, `分`, `半`, `今`, `年`, `毎`, `午`, `間`, `雨`) | Amplía los verbos frecuentes (`聞く`, `書く`, `読む`, `作る`, `使う`, `見る`, `起きる`, `寝る`) junto con adverbios de frecuencia (`よく`, `ときどき`, `あまり`, `ぜんぜん`) y expresiones temporales (`今`, `今日`, `時間`, `年`). `水` se cuenta una sola vez en D05. |
| **D07** | **Desplazamientos, estaciones, direcciones y compañía (`に`/`へ`/`で`/`と`/`から`/`まで`)** | `N5.09` (cierre), `N5.10` (cierre), `N5.21`, `N5.25` | 9 lecciones · 45 palabras · **6 candidatos** (`行`, `来`, `出`, `入`, `車`, `電`) | Consolida y cierra el paquete parcial `N5.09`–`N5.10` añadiendo verbos de movimiento (`行く`, `来る`, `帰る`, `出る`, `入る`), compañía (`と`), medio/instrumento (`で`) y propósito de desplazamiento (`〜に 行きます`). Otros kanji de esas palabras quedan como exposición y no cuentan para la cobertura del inventario. |
| **D08** | **Coordinación de sustantivos, adjetivos y cláusulas (`と`/`や`/`て`/`が`/`から`)** | `N5.15`, `N5.25` | 8 lecciones · 45 palabras · **4 candidatos** (`白`, `山`, `川`, `天`) | Permite enlazar descripciones y contrastar opciones (`高くて おいしい`, `静かで きれい`, contraste con `が`) antes de entrar a la morfología verbal de la forma `-te`. Otros colores quedan como exposición y no cuentan para la cobertura del inventario. |
| **D09** | **Forma `-te`: secuencia de acciones, peticiones (`〜てください`), estado en curso (`〜ています`) y permiso** | `N5.18`, `N5.23.2`, `N5.25` | 11 lecciones · 50 palabras · **6 candidatos** (`見`, `聞`, `書`, `読`, `話`, `貼`) | Eje morfológico central del nivel N5: habilita pedir ayuda o instrucciones en la vida diaria (`書いて ください`, `聞いて ください`), describir acciones en curso (`食べて います`) y pedir permiso (`〜ても いいですか`). Otros kanji de esas palabras quedan como exposición y no cuentan para la cobertura del inventario. |
| **D10** | **Gustos, preferencias, deseos y habilidades (`好き`/`嫌い`/`たい`/`できる`)** | `N5.16`, `N5.25` | 9 lecciones · 45 palabras · **5 candidatos** (`語`, `本`, `学`, `校`, `丈`) | Alta frecuencia conversacional (CEJC) para expresar intereses, capacidades (`〜が わかります` / `できます`) y deseos propios (`〜たいです`); `丈` aparece en `大丈夫`. Otros kanji de esas palabras quedan como exposición y no cuentan para la cobertura del inventario. |
| **D11** | **Invitaciones, propuestas, causa/razón (`〜ませんか`/`〜ましょう`/`から`) y opinión inicial** | `N5.17`, `N5.19`, `N5.25` | 9 lecciones · 45 palabras · **3 candidatos** (`休`, `気`, `無`) | Cubre la interacción social para proponer planes (`行きませんか`, `行きましょう`), justificar motivos (`〜から`) y expresar descanso, estado o ausencia. Otros kanji de esas palabras quedan como exposición y no cuentan para la cobertura del inventario. |
| **D12** | **Comparación, elección (`より`/`いちばん`/`どちら`) y lectura/escucha integrada N5** | `N5.20`, `N5.26`, `N5.27` | 10 lecciones · 45 palabras · **7 candidatos** (`北`, `南`, `東`, `西`, `右`, `左`, `国`) | Cierra la gramática comparativa de N5, completa los **84 kanji candidatos del inventario** y reúne pasajes integradores de lectura (`N5.26`) y diálogos de escucha que combinan los 11 dominios anteriores. |

La suma deduplicada de las listas marcadas «candidatos» es **84/84**, igual al inventario candidato de `docs/material/kanji/INVENTARIO.md`. Los kanji adicionales que aparezcan en léxico real son exposición: no alteran esa cobertura ni representan una lista oficial JLPT.

### 5.1. Plan visual de portadas tipográficas/caligráficas limpias por bloque (`D8`, actualizado 2026-10-20)

Todas las portadas (`285/285`) se componen determinísticamente en `scripts/generate-course-covers.py` usando **únicamente caracteres japoneses reales (trazos KanjiVG + tarjetas tipográficas agradables)**, sin iconos clipart de OpenMoji ni Wikimedia Commons:

| Bloque / Lote | Portada de Unidad (`unit-overview`) | Portadas de Subunidades / Lecciones (`kana-detail` · `lexical-scene` · `pattern-scene`) | Fuente vectorial única |
|---|---|---|---|
| **Base Fundamentos (`F.01`–`F.07`, `F.12`), lotes N5 previos y N4 (`159 destinos`)** | Mosaico limpio de tarjetas redondeadas con retícula caligráfíca sutil y los signos kana (`あ…ん`, `ア…ン`, `きゃ…りょ`, `っ`/`ー`), partículas (`は・を・に・で・へ・の`) o kanji/formas de la unidad. | `kana-detail`: signo o dígrafo foco protagonista en tarjeta central (`300×300`) con signos hermanos laterales si aplica. `lexical-scene` / `pattern-scene`: 1–3 tarjetas tipográficas con trazos KanjiVG de la palabra/estructura y pastilla con su forma/lectura real. | KanjiVG (`CC BY-SA 3.0`) + fichas tipográficas SVG (`currentColor`). |
| **D01–D12 · Dominios N5 (`126 destinos`)** | Banda superior con los glifos KanjiVG nucleares de la unidad (katakana clave en `D01` o kanji candidatos del dominio en `D02`–`D12`) en tarjetas caligráficas + banda inferior con 2–3 fichas tipográficas de palabras/estructuras representativas de la unidad. | Cada lección (`l01`…`l11`) presenta en 2–3 tarjetas escalonadas o en fila las palabras (`word.n5.d*`) o patrones (`pat.n5.d*`) introducidos en esa lección con sus trazos KanjiVG y su forma japonesa limpia. | KanjiVG (`CC BY-SA 3.0`) + fichas tipográficas SVG (`currentColor`). |

---

## 6. Criterios de salida medibles de las Fases 2 y 3

### 6.1. Criterios de salida de la Fase 2 (Canalización de producción)

La Fase 2 se declara **cerrada** únicamente cuando se cumplen todos estos criterios medidos por comando:

1. **Tablas y generador operativos:** `node scripts/build-content-batches.mjs` transforma el lote piloto de **20 palabras y 2 patrones** (`src/content/lexicon/d01-katakana-usos.json` y `src/content/grammar/d01-katakana-usos.json`, 3 lecciones) en lecciones, objetivos, tareas y payloads sin escribir un archivo `.ts` manual para el lote, conservando las portadas `"status": "selected"` en `src/course/cover-plan.json`.
2. **Validador único de lote en verde:** `node scripts/validate-content-batches.mjs` pasa con código `0` verificando: IDs únicos y append-only, existencia de todos los prerrequisitos y de cada unidad canónica de `reading` en lecciones previas, soporte explícito de estructura para `っ`/`ー`, coincidencia `lemma`/`reading` con JMdict (o excepción documentada), `source` y `license` presentes, prohibición de datos `CEJC`/`BCCWJ` y ≥ 2 tareas independientes por objetivo introducido.
3. **Presupuesto gzip de entrada sin crecimiento neto respecto al corte pre-piloto (`F2-T6`):** tras la compactación esquema 6 (`F2-T9`), `npm run build` termina con código `0` y `scripts/check-budget.mjs` reporta **≤ 180.296 bytes gzip** (cero crecimiento neto frente a `F2-T6` en `180.296 B` y ≥ 19,6 KiB por debajo de la línea base histórica de `199.920 bytes gzip` del 2026-10-19, a pesar de incluir las 20 palabras del piloto y sus portadas SVG).
4. **Audio y plantilla de escucha operativos en `preview`:** `node scripts/generate-audio.mjs --check` y `npm run check:media` pasan en verde para los clips del lote piloto con metadatos `AudioProduction` y estado `pronunciation: "pending"`; la plantilla de escucha en `prototipo-ui/beginner-practice.tsx` oculta la transcripción japonesa durante la pregunta y la muestra en el feedback.
5. **Pipeline de portadas vectoriales e inspección visual operativos (`D8`):** `python3 scripts/generate-course-covers.py --check` y `npm run check:covers` pasan con código `0` con la unidad `ud.n5.d01.katakana-usos` y sus 3 lecciones del piloto en `"status": "selected"`, y `node scripts/render-cover-sheet.mjs` genera `output/cover-sheets/d01-pilot.png` inspeccionado visualmente por el agente.
6. **Métricas por script:** `node scripts/metrics.mjs` imprime la tabla canónica (lemas únicos, kanji únicos, patrones, lecciones, tareas independientes, `% con audio`, `% portadas asignadas`, `% revisado`, bytes gzip iniciales).

### 6.2. Criterios de salida de la Fase 3 (Producción de N5 por dominios)

La Fase 3 se declara **cerrada** cuando `node scripts/metrics.mjs`, `npm run check:course`, `npm run check:covers` y `npm run build` acreditan:

1. **Lemas únicos enseñados en F+N5:** **≥ 750** unidades léxicas deduplicadas (`lema + lectura + sentido`) en estado `validado`.
2. **Kanji únicos de N5 enseñados en palabras:** **84 / 84** caracteres del inventario candidato N5 asociados a objetivos de lectura en palabras reales.
3. **Patrones gramaticales y funcionales N5:** **≥ 60** patrones con explicación, ejemplo original y ≥ 2 ejercicios independientes cada uno.
4. **Cobertura editorial del temario N5:** el 100 % de los capítulos `N5.01` a `N5.27` (`156 / 156` subtemas) enlazados en `didacticUnits` con sus partes pertinentes en estado `implemented`.
5. **Lectura corta y escucha:** **≥ 24 pasajes de lectura corta (`N5.26`, 2 por dominio `D01`–`D12`)** contabilizados por `scripts/metrics.mjs` y **≥ 36 tareas independientes de escucha (`modality: 'listening'`)**. El **100 % de entradas y ejemplos** declara su recurso `teaching-audio` (y si el motor VOICEVOX local o fallback offline sintetiza los `.ogg`, quedan en `available` con `listening-practice-unverified` en `preview`; si el motor local no está instalado, las referencias quedan registradas y validadas por `check:media`).
6. **Portadas tipográficas/caligráficas limpias (`D8` / `VIS-01`):** el **100 % de las unidades y lecciones del catálogo (`285 / 285`, 0 pendientes)** tiene portada SVG propia `"status": "selected"` sin iconos clipart de OpenMoji/Commons, compuesta únicamente por trazos KanjiVG y tarjetas tipográficas agradables de sus ítems reales, validada por `npm run check:covers` e inspeccionada visualmente en su hoja de contacto PNG.
7. **Presupuesto de peso e integridad:** `npm run build` termina con código `0` y el peso inicial se mantiene en **≤ 204.800 bytes gzip (200 KiB)** con `Session v1` y las 162 lecciones previas intactas.

---

## 7. Lista de tareas de la Fase 2 (en orden de ejecución)

Máximo 10 tareas (se definen **9 tareas**), clasificadas según [`reglas-de-ejecucion.md`](reglas-de-ejecucion.md):

| # | ID | Tarea | Clase | Archivos probables | Criterio de aceptación |
|---|---|---|---|---|---|
| 1 | `F2-T1` | **Compactar el índice inicial (D4):** reconstruir los repasos en sus posiciones históricas; conservar el orden canónico y compactar exclusiones globales, referencias locales de tarea y listas derivadas de unidad. Internar prerrequisitos/`publicationIssues`, diferir descripciones/notas y filtrar/compactar el runtime de medios sin reducir el catálogo autoritativo. | **L** | `scripts/generate-lesson-payloads.mjs`, `src/course/catalog-runtime.ts`, `scripts/check-lesson-payloads.mjs`, `scripts/generate-teaching-runtime.mjs`, `src/course/teaching-index.ts`, `scripts/check-course-route.mjs`, `prototipo-ui/home.tsx`, `prototipo-ui/course-route.tsx`, `prototipo-ui/unit-cards.tsx`, derivados `catalog-index.json`, `unit-requirements.runtime.json`, `teaching-index.generated.json` y `media-runtime.json`, `docs/funcionalidades/carga-del-curso.md` | `npm run build` pasa y mide **≤ 180.000 bytes gzip**; guardias `check:course`, `check:lesson-payloads`, `check:media`, `check:course-route`, `check:reviews`, `check:review-session` y `check:teaching-index`, además de `typecheck`; `deepStrictEqual` conserva los primeros 162 `lesson.id` y orden/identidad de tareas de cada repaso; descripciones diferidas comparan exactamente con la fuente. QA visual/navegación se verifica cuando el navegador de preview está disponible. |
| 2 | `F2-T2` | **Definir contratos y validador único de lotes (`validate-content-batches`):** crear los esquemas de léxico/gramática y el validador; limpiar `build:ui` para que compile la UI elegida y ejecute solo las guardias de autoría/contratos aplicables, dejando la batería histórica en `npm run build`. | **L** | `src/content/schema.ts`, `scripts/validate-content-batches.mjs`, `package.json`, `docs/funcionalidades/README.md`, ficha de contenido/grafo | `node scripts/validate-content-batches.mjs` acepta fixtures positivas y rechaza negativas con diagnóstico; `npm run build:ui` corre `validate-content-batches`, `check:course`, `check:lesson-payloads`, `check:media`, `check:themes`, `typecheck:ui` y `vite build --config prototipo-ui/vite.config.ts`; `npm run build` completo pasa al cierre L. |
| 3 | `F2-T3` | **Construir el generador `tabla → lecciones/objetivos/tareas` (`build-content-batches`):** generar directamente un artefacto JSON consumido por `catalog.ts` y `generate-lesson-payloads.mjs`, con unidades, payloads diferidos, objetivos, prerrequisitos, teaching plans y tareas; actualizar automáticamente `cover-plan.json`. Para cada unidad y lección curricular nueva sin portada seleccionada aún, emitir `{ id, targetId, status: "pending", note }` y preservar cualquier portada `"status": "selected"` existente; no asignar arte de relleno. No crear adaptador `.ts` por lote. | **L** | `scripts/build-content-batches.mjs`, artefacto JSON generado, `src/course/catalog.ts`, `src/course/cover-plan.json`, `scripts/generate-lesson-payloads.mjs`, `docs/funcionalidades/contenido-grafo-y-repasos.md` | Al agregar un dominio JSON, generación y `check:course` integran sus unidades/lecciones/objetivos/repasos y su entrada de portada por destino, sin editar otro `.ts`; build completo pasa. |
| 4 | `F2-T4` | **Añadir soporte de escucha y su contrato de medio (D5):** introducir `listening-practice-unverified`, permitido solo en `preview` con asset/didáctica revisados y atribución válida; mantener `listening-model` bloqueado hasta pronunciación aprobada y bloquear publicación de TTS pendiente. La UI oculta la transcripción durante la pregunta. | **L** | `src/course/media.ts`, `src/course/review-policy.json`, `src/course/catalog.ts`, `src/course/eligibility.ts`, payloads/contrato, `prototipo-ui/beginner-practice.tsx`, `scripts/check-course-media.mjs`, `scripts/check-course-reviews.mjs`, `scripts/check-course-eligibility.mjs`, ficha de audio | `check:media`, `check:reviews`, `check:eligibility`, payload/typecheck y build completo pasan; tarea de escucha se reproduce con teclado/mouse, exige finalizar audio, oculta transcripción y la revela al responder; ninguna revisión `checked` carece de revisor, fecha ISO y alcance. |
| 5 | `F2-T5` | **Crear el generador de audio (`generate-audio`):** leer filas con `audioRef`, invocar VOICEVOX en kana, convertir a Ogg/Opus, calcular SHA-256 y registrar producción/licencia/atribución de cada voz, conservando pronunciación `pending`. | **L** | `scripts/generate-audio.mjs`, `src/course/{audio-voice-catalog,media-catalog}.json`, `prototipo-ui/{voicevox-credits,home,app-settings}.tsx`, `scripts/check-course-media.mjs`, `package.json`, ficha AUDIO-01 | `--check` y `check:media` validan archivo/hash cuando esté disponible, metadatos `source.provider`, `workId`, `title`, `creator`, `speaker`, `recordedAt`, `licenseUrl`, licencia y crédito visible en la presentación/Ajustes. `licenseUrl` identifica los términos de la biblioteca de voz aplicable, no la LGPL del motor. Si VOICEVOX local no responde, registrar/aceptar `planned` queda como pendiente ARGON-OPT-10; el build completo L pasa al cerrar. |
| 6 | `F2-T6` | **Crear el script de métricas del plan maestro (`scripts/metrics.mjs`):** medir e imprimir en una tabla Markdown/consola: fecha, lemas únicos enseñados (total y N5), kanji únicos enseñados (total y N5/84), patrones gramaticales, lecciones curriculares y de repaso, tareas independientes, `% con audio`, `% portadas asignadas`, `% revisado` y bytes gzip de entrada inicial. | **S** | `scripts/metrics.mjs`, `package.json` | `node scripts/metrics.mjs` termina con código `0` en < 3 segundos e imprime todas las métricas del §6 del plan maestro sin números hardcodeados. |
| 7 | `F2-T7` | **Producir e integrar el lote piloto de 20 palabras (`D01` inicial: katakana en uso real):** completar tablas, generar audio/payloads, validar y comprobar una muestra por navegador. | **L (reclasificada desde M: el piloto requirió cambiar el contrato del índice PERF-01 a esquema 5)** | `src/content/lexicon/d01-katakana-usos.json`, `src/content/grammar/d01-katakana-usos.json`, `scripts/generate-lesson-payloads.mjs`, `src/course/catalog-runtime.ts`, payloads e índices derivados, ficha PERF-01 | Validador, `check:course`, `check:media`, `npm run build:ui` y build completo pasan; QA con teclado/mouse inspecciona aproximadamente cinco rutas/vistas. Registrar si los gates permiten práctica y el estado de audio. Actualizar la ficha existente por el cambio de contrato; no crear ficha por lote. |
| 8 | `F2-T8` | **Cerrar la Fase 2 y actualizar el estado vigente:** registrar una línea del lote piloto con salida de `metrics.mjs`, correr el build completo de fase y actualizar el paso actual a Fase 3 solo si se cumple toda la salida (tras completar `F2-T9`). | **S** | `docs/estado-actual.md`, `docs/continuidad-y-orden.md` | `npm run build` pasa en **≤ 180.296 bytes gzip**; estado < 100 líneas y cita métricas reales; la salida de Fase 2 está satisfecha antes de abrir D01 completo y Fase 3. |
| 9 | `F2-T9` | **Compactar plantillas de prerrequisitos (esquema 6, D4) y habilitar el pipeline de portadas vectoriales progresivas con inspección visual (D8):** (a) codificar las razones estándar de prerrequisitos como códigos de plantilla en `generate-lesson-payloads.mjs` / `catalog-runtime.ts` y compactar metadatos de portadas en `media-runtime.json` para que el build con D01 baje a **≤ 180.296 bytes gzip**; (b) ampliar `check-semantic-covers.mjs` y `generate-course-covers.py` para admitir dígrafos *yōon*, kanji/patrones en KanjiVG, `unit-overview` con referentes léxicos + glifos y lecciones mixtas (`lexical-scene` / `pattern-scene`); (c) crear `scripts/render-cover-sheet.mjs`, generar las 4 portadas SVG del piloto `D01` (`ud.n5.d01.katakana-usos` y `batch.n5.d01.l01`–`l03`) con iconos OpenMoji + KanjiVG fijados en `provenance.json`, e inspeccionar visualmente el PNG resultante antes de cerrar `F2-T8`. | **L** | `scripts/generate-lesson-payloads.mjs`, `src/course/catalog-runtime.ts`, `scripts/generate-teaching-runtime.mjs`, `scripts/check-semantic-covers.mjs`, `scripts/generate-course-covers.py`, `scripts/build-content-batches.mjs`, `scripts/render-cover-sheet.mjs`, `scripts/metrics.mjs`, `prototipo-ui/assets/sources/provenance.json`, `src/course/cover-plan.json`, `docs/funcionalidades/carga-del-curso.md`, `docs/funcionalidades/portadas-relacionadas.md` | `python3 scripts/generate-course-covers.py --check`, `npm run check:covers`, `npm run check:media`, `npm run check:lesson-payloads` y `npm run build` pasan con **≤ 180.296 bytes gzip**; las 4 portadas de `D01` piloto están en `"status": "selected"` y su hoja de contacto PNG fue inspeccionada visualmente; desbloquea el cierre definitivo de `F2-T8`. |

**Resultado F2-T7 / F2-T9 / F2-T8 (2026-10-19):** Fase 2 cerrada con **180.292/180.296 bytes gzip**.

---

## 8. Tareas de cierre de la Fase 3 (`F3-T1` a `F3-T4`, 2026-10-20)

Con los 12 dominios `D01`–`D12` ya producidos y validados (`8510122`), restan **4 tareas acotadas** para satisfacer el 100 % de los criterios de salida de la Fase 3 (§6.2) y atender la preferencia visual del usuario:

| # | ID | Tarea | Clase | Archivos probables | Criterio de aceptación |
|---|---|---|---|---|---|
| 1 | `F3-T1` | **Reemplazar iconos vectoriales OpenMoji/Commons por láminas tipográficas/caligráficas agradables y cubrir 285/285 portadas (D8 actualizado):** (a) actualizar `scripts/generate-course-covers.py` para eliminar por completo la inserción de iconos clipart de OpenMoji/Commons y renderizar en su lugar **tarjetas redondeadas suaves (`currentColor` con opacidad sutil, retícula caligráfica en cruz, trazos KanjiVG centrados de los caracteres japoneses del ítem y pastillas tipográficas limpias con la forma/lectura japonesa real)**; (b) seleccionar en `src/course/cover-plan.json` las **41 portadas pendientes** (asignando sus `kanaItemIds`/`wordItemIds`/`patternItemIds` reales y registrando cualquier trazo KanjiVG faltante en `prototipo-ui/assets/sources/provenance.json`) para alcanzar **285/285 (`100 %`) portadas seleccionadas (`0 pendientes`)**; (c) actualizar `scripts/check-semantic-covers.mjs` para prohibir clipart OpenMoji en las portadas curriculares, regenerar todos los SVG, renderizar la hoja de contacto PNG e inspeccionarla visualmente con Luna. | **L** | `scripts/generate-course-covers.py`, `scripts/check-semantic-covers.mjs`, `src/course/cover-plan.json`, `prototipo-ui/assets/sources/provenance.json`, `src/course/catalog.ts`, `prototipo-ui/assets/course-covers/*.svg`, `src/course/media-catalog.json`, `docs/funcionalidades/portadas-relacionadas.md` | `python3 scripts/generate-course-covers.py --check`, `npm run check:covers` y `npm run check:media` pasan con **285 asignadas y 0 pendientes**; ninguna portada contiene iconos de OpenMoji/Commons; hoja visual en `output/cover-sheets/` inspeccionada por Luna en claro/oscuro. |
| 2 | `F3-T2` | **Compactar el runtime inicial al esquema 8 para devolver el build bajo 200 KiB (`≤ 195.000 bytes gzip`, D4):** reducir los `301.301 B gzip` actuales en > 105 KiB gzip sin tocar `Session v1`, los 162 IDs históricos ni ningún contrato público: (a) en `scripts/generate-lesson-payloads.mjs` y `src/course/catalog-runtime.ts` (esquema 8), omitir `form`/`reading` de los ítems diferidos `D01`–`D12` en `catalog-index.json` (ajustando `reasonFor` `-2`/`-3`/`-4` para usar `target.form || target.id`), codificar por plantilla o paquete por ítem las tareas `content.<itemId>.*` / `drill.<itemId>.*` y sus `audioRef`s estándar, y compactar en `objectives` las aristas estándar `[sourceIdx, 0, 0, -1]` como entero `sourceIdx` y las aristas derivadas de `form`/`kanji`/`listening`; (b) en `scripts/generate-teaching-runtime.mjs` y `src/course/media.ts`, omitir de `media-runtime.json` los hashes `sha256` de 64 chars y las notas `semantic.note` de las portadas (conservándolos en `media-catalog.json`) y compactar `plans` de `teaching-index.generated.json` con índices numéricos de objetivo y sufijos `~` de `step.id`. | **L** | `scripts/generate-lesson-payloads.mjs`, `src/course/catalog-runtime.ts`, `scripts/generate-teaching-runtime.mjs`, `src/course/media.ts`, `src/course/teaching-index.ts`, derivados `catalog-index.json`, `media-runtime.json`, `teaching-index.generated.json`, `docs/funcionalidades/carga-del-curso.md` | `npm run build` pasa con código `0` y `scripts/check-budget.mjs` reporta **≤ 195.000 bytes gzip** (`< 204.800 B`); pasan todas las guardias (`check:course`, `check:lesson-payloads`, `check:reviews`, `check:review-session`, `check:teaching-index`, `check:course-route`, `typecheck`); `deepStrictEqual` confirma los primeros 162 `lesson.id` intactos. |
| 3 | `F3-T3` | **Cerrar las brechas de cobertura de Fase 3 en `D01`–`D12` (lemas ≥ 750, 24 pasajes `N5.26` y 156/156 subtemas N5 `implemented`):** (a) añadir **≥ 104 lemas únicos canónicos** distribuidos entre `src/content/lexicon/d01..d12*.json` (elevando las lecciones de 5 palabras a 6–7 palabras con vocabulario N5 de alta frecuencia validado contra JMdict) para superar los **≥ 750 lemas únicos enseñados**; (b) declarar formalmente **2 pasajes de lectura corta (3–5 oraciones conectadas) por dominio (`24 pasajes` en total para `N5.26`)** con sus ejercicios de comprensión en `d01..d12` y actualizar `scripts/metrics.mjs` para contabilizarlos de forma determinista (`24/24`); (c) enlazar los **9 subtemas editoriales faltantes de `N5.01`–`N5.27`** y promover a `status: "implemented"` las partes de `N5.01`–`N5.27` cuya cobertura de objetivos y ejercicios independientes de N5 queda completa. | **M** | `src/content/lexicon/d01..d12*.json`, `src/content/grammar/d01..d12*.json`, `scripts/build-content-batches.mjs`, `scripts/validate-content-batches.mjs`, `scripts/metrics.mjs`, `src/course/catalog.ts`, artefactos regenerados | `node scripts/metrics.mjs` reporta **≥ 750 lemas únicos**, **84/84 kanji N5**, **≥ 60 patrones N5**, **≥ 24 pasajes de lectura corta (`N5.26`)**, **27/27 capítulos N5 (`156/156` subtemas) cubiertos** y **285/285 (100 %) portadas asignadas**; `npm run build` sigue **≤ 204.800 bytes gzip**. |
| 4 | `F3-T4` | **Cerrar Fase 3 (`F3-SALIDA`), verificar navegación real y actualizar estado vigente:** comprobar si VOICEVOX local está disponible para correr `npm run generate:audio` (o dejar documentado el estado `planned` honesto en `metrics.mjs` conforme a D5/D6 sin falsear audio ni revisión humana), ejecutar una muestra de navegación real en Chromium (Inicio, Recorrido con las nuevas portadas tipográficas en claro/oscuro, una lección de lectura/vocabulario y repaso), correr `npm run build` y `node scripts/metrics.mjs`, y declarar cerrada la Fase 3 en `docs/estado-actual.md`, `docs/plan-maestro/README.md` y una línea en `docs/continuidad-y-orden.md`. | **S** | `docs/estado-actual.md`, `docs/plan-maestro/README.md`, `docs/continuidad-y-orden.md` | `npm run build` pasa con código `0` (`≤ 204.800 B gzip`), `node scripts/metrics.mjs` acredita todos los umbrales de §6.2, `docs/estado-actual.md` (< 100 líneas) pasa el curso a **Fase 4 (Uso real de N5)**. |

