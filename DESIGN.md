# DESIGN.md — Shirube: Sistema de Diseño «Papel y Tinta · Una Cosa a la Vez»

Este documento es la autoridad de diseño e ingeniería de interfaz de **Shirube**. Ninguna pantalla ni componente puede desviarse de las especificaciones aquí definidas sin actualizar antes este documento.

---

## A1. Pantallas, Navegación Visible y Etiquetas Honestas de Nivel

1. **Navegación visible con texto (`src/ui/TopContextBar.tsx`) — SOLO fuera de Estudio**:
   - Presente en **Hoy**, **Mapa**, **Cobertura** y **Ajustes**. **Totalmente ausente en Estudio** (que mantiene su cuadrícula `100dvh` sin barra ni distracciones).
   - **Cuatro destinos con etiqueta de texto explícita**: **`Hoy` · `Mapa` · `Cobertura` · `Ajustes`**. `Ajustes` lleva siempre la etiqueta de texto `"Ajustes"`, nunca un icono de engranaje solitario. El destino activo se marca claramente (`aria-current="page"`, texto en `--color-brand` en negrita y línea inferior activa).
   - **Escritorio (`> 640px`)**: barra superior horizontal con la marca `<Jp>標</Jp>` y los cuatro destinos de texto (`Hoy`, `Mapa`, `Cobertura`, `Ajustes`) con tamaño de fuente igual al del cuerpo (`1rem` / `text-body`) y contraste WCAG $\ge 4.5:1$.
   - **Móvil ($\le 640\text{ px}$)**: barra inferior fija (`fixed bottom-0 left-0 right-0`) con los mismos cuatro destinos de texto (`Hoy`, `Mapa`, `Cobertura`, `Ajustes`), cada uno con objetivo táctil **$\ge 44\times 44\text{ px}$** (`min-h-[48px]`). Sin menú hamburguesa ni desplegables ocultos. Cada destino se alcanza con un solo clic o toque y es visible sin hover ni scroll tanto a `1366x768` como a `390x844`.

2. **Etiquetas honestas de ubicación y de nivel (`minItemsForLevelConfidence: 20`)**:
   - La ubicación nunca sugiere una lista plana única de principio a fin (`"Paso 1 de 14"` prohibido). Muestra siempre el paso real dentro del nivel actual calculado dinámicamente desde el catálogo activo: **`"Fundamentos · Paso 1 de X"`** (o `"N5 · Paso 1 de Y"`, etc.).
   - Cualquier nivel con `0` ítems con lección muestra **`"Sin lecciones aún"`** sin porcentaje.
   - Cualquier nivel con menos de `N = 20` ítems con lección (`minItemsForLevelConfidence: 20` en `src/course/review-policy.json`) se muestra como **`"Contenido inicial: X ítems"`**, sin porcentaje de confianza. Todos los niveles que superan los 20 ítems con lección activa muestran su conteo real **`"A/B pasos · C ítems"`** calculado en tiempo real desde `src/course/catalog.ts`.

3. **Mapa de las 5 pantallas**:
   - **1. Hoy (`src/screens/TodayScreen.tsx`)**:
     - Jerarquía estricta de arriba abajo (un único botón principal, máximo **3 cifras**, **cero títulos ni descripciones cortadas a mitad de frase**):
       1. **Ubicación**: `"Fundamentos · Paso 1 de X"` + **título completo del paso actual** (con salto de línea limpio `text-balance`, sin truncar palabras ni cortar paréntesis explicativos) y subtítulo breve de objetivo.
       2. **UN botón principal `"Continuar"` (`Enter`)**, claramente el elemento más grande y dominante.
       3. **Debajo, un botón de texto claro: `"Ver qué veré hoy"`** (abre la previsualización completa de la tanda adaptativa sin cortar glosas ni truncar pasos).
       4. **Una sola fila de tres cifras, sin tarjetas ni bordes**, cada una con su etiqueta y enlazada a su pantalla:
          - **`"Palabras: X de 993"`** $\rightarrow$ enlaza a **Cobertura**.
          - **`"Kanji: X de 2500"`** $\rightarrow$ enlaza a **Cobertura**.
          - **`"Repasos hoy: X"`** $\rightarrow$ enlaza a **`"Ver qué veré hoy"`**.
     - **Estado vacío amable**: cuando aún no hay práctica válida (por ejemplo en sesión nueva o tras ignorar eventos antiguos `'legacy-copy'` y exposiciones `'exposure'`), las cifras nunca muestran `"0 de 993"` ni `"0 de 2500"`; muestran **`"Palabras: aún sin práctica"`**, **`"Kanji: —"`** y **`"Repasos hoy: —"`**.
     - **Criterio unificado de «Aprendida»**: `Hoy` y `Cobertura` usan **exactamente la misma función** (`buildCoverageReport(session)`): una palabra o kanji cuenta como aprendida cuando acumula $\ge 2$ recuperaciones escritas independientes sin ayuda (`correct && !assisted && !correction`) en ejercicios válidos (`P1`–`P5`), excluyendo `'legacy-copy'` y `'exposure'`.
     - Sin rachas, puntos, medallas ni comparaciones.
   - **2. Estudio (`src/screens/StudyStageScreen.tsx`)**:
     - Sin barra superior ni barra inferior de navegación; sin cifras de cobertura. Mantiene `100dvh`, cero scroll, una sola ficha (`.ficha-papel`) y zona de feedback reservada (`min-height: 52px`, permitiendo hasta 2 líneas limpias sin truncar respuestas largas ni notas de contraste).
     - Separa estrictamente la **primera exposición (`teaching`)** de los **ejercicios de recuperación (`practice` y `review`, tipos `P1`–`P5`)** para erradicar los ejercicios de copia.
     - **Tanda Dinámica y Aleatorización Restringida Anti-Inercia**: la tanda abarca la lección completa sin topes artificiales truncados (ej. las 5 vocales o la fila de kana íntegra en dos vueltas de práctica). La primera exposición (`teaching`) presenta las piezas en su orden canónico natural (ej. `あ → い → う → え → お`), pero toda la fase de recuperación práctica y repaso destruye el orden serial mediante un algoritmo de *derangement* anti-Gojūon (prohíbe el orden canónico y su inverso, evita bigramas adyacentes y separa al menos 3 posiciones las apariciones del mismo ítem).
   - **3. Mapa (`src/screens/RouteTimelineScreen.tsx`)**:
     - Encabezado de **Confianza por área** (`Hiragana`, `Katakana`, `Kanji`, `Vocabulario`, `Gramática`) calculada solo sobre intentos válidos de recuperación (`P1`–`P5`), acceso a **`"Puntos débiles"`**, filtro por categoría curricular (`Todos`, `Gramática y uso`, `Kana`, `Vocabulario`, `Kanji`) y secciones por nivel (`Fundamentos`, `N5`, `N4`, `N3`, `N2`, `N1`) con títulos y descripciones íntegras, sin recortar frases.
   - **4. Cobertura (`src/screens/CoverageBarsScreen.tsx`)**:
     - Tres barras reales (`Palabras` sobre 993 de `nf01`+`nf02` de JMdict, `Kanji` sobre 2500 de `freq` de KANJIDIC2, `Frases` sobre el corpus de oraciones contextuales del curso) + desplegable `"¿Cómo se calcula?"` con el criterio unificado de pieza aprendida, fuentes, licencias, límites metodológicos y tabla de auditoría dinámica por nivel.
   - **5. Ajustes (`src/screens/PreferencesLogScreen.tsx`)**:
     - Selector entre los 2 temas (`Claro (Papel)` y `Oscuro (Tinta)`), estado de la cola FSRS y exportación/importación/reinicio controlado del registro append-only en IndexedDB.

---

## A2. Reglas de Ejercicio en Estudio (`teaching` vs `P1`–`P5`, Cero Copia)

1. **Invariante 1.1 (Prohibido mostrar la respuesta en la pista)**:
   - En `practice` y `review`, **la pista NUNCA contiene la respuesta esperada**.
   - Comparando pista y respuesta normalizadas (`NFKC`, minúsculas, sin espacios y sin `ー`), la pista no es igual a ninguna respuesta esperada/aceptada ni la contiene como subcadena (`normCue !== normAns && !normCue.includes(normAns)`).
2. **Fase `teaching` (Primera exposición — Decisión explícita)**:
   - En la primera exposición de un ítem (`phase === 'teaching'`), **NO se escribe**.
   - La ficha `.ficha-papel` muestra la pieza en japonés (y su kanji si aplica), su lectura en kana/romaji, su significado en español, una nota breve de uso/contraste del catálogo y reproduce el audio, con **un único botón principal: `"Entendido"` (`Enter`)**.
   - Al confirmar `"Entendido"`, se registra un evento `kind: 'exposure'` (sin calificación y sin impacto en FSRS ni en la confianza) y el ítem pasa a evaluarse más adelante mediante ejercicios reales de recuperación escrita (`P1`–`P5`).
3. **Cinco tipos de ejercicios de recuperación escrita (`practice` y `review`)**:
   - **`P1` (`significado → japonés`, `cueKind: 'meaning'`, `expectedScript: 'kana'`, `conversionOn: true`)**:
     - Pista en la ficha: el significado en español con el matiz del catálogo cuando existen sinónimos o contrastes (ej. `"el color azul (sustantivo)"` vs `"azul (adjetivo -い)"`, `"ir (forma llana)"` vs `"ir (forma cortés)"`). Sin texto japonés ni romaji en la pista.
     - Respuesta escrita en kana con conversión `romaji → kana` activa. Para palabras con kanji se acepta la lectura en kana (y la forma en kanji si el usuario usa IME).
   - **`P2` (`audio → japonés (dictado)`, `cueKind: 'audio'`, `expectedScript: 'kana'`, `conversionOn: true`)**:
     - Pista en la ficha: botón de audio activo e indicación `"Dictado · Escucha y escribe en japonés"`, **sin texto japonés, sin romaji y sin significado en español**.
     - Si no hay audio disponible (ni archivo `.wav` ni síntesis `ja-JP` en el navegador), `P2` no se ofrece y se sustituye por `P1`.
   - **`P3` (`kanji → lectura`, `cueKind: 'kanji'`, `expectedScript: 'kana'`, `conversionOn: true`)**:
     - Pista en la ficha: el kanji enseñado (sin mostrar su lectura en kana ni en romaji).
     - Respuesta escrita: la lectura en kana (con conversión `romaji → kana` activa). Cumple el invariante porque el ideograma kanji y su lectura en hiragana son caracteres distintos.
   - **`P4` (`kana → sonido`, `cueKind: 'kana'`, `expectedScript: 'romaji'`, `conversionOn: false`)**:
     - Pista en la ficha: el carácter kana (ej. `<Jp>あ</Jp>`, `<Jp>か</Jp>`), sin romaji visible.
     - Respuesta escrita: el sonido en letras latinas (`romaji`, ej. `"a"`, `"ka"`), con la **conversión `romaji → kana` DESACTIVADA** (`conversionOn: false`), de modo que al teclear `"a"` el campo muestra `"a"`, nunca `"あ"`.
     - **Regla general de conversión**: la conversión automática `romaji → kana` se activa **únicamente** cuando `expectedScript === 'kana'`.
   - **`P5` (`frase con hueco`, `cueKind: 'cloze'`, `expectedScript: 'kana'`, `conversionOn: true`)**:
     - Pista en la ficha: la oración de contexto en japonés donde todas las apariciones del ítem objetivo han sido sustituidas por el hueco `［ ＿＿ ］`, acompañada de su traducción al español.
     - Respuesta escrita: la palabra o expresión que falta en kana (con conversión activa).
4. **Elección determinista del ejercicio y no repetición consecutiva (1.4)**:
   - Función pura `chooseExerciseType(item, attemptNumber, lastExerciseType, audioAvailable)` determinista en función de `itemId` y `attemptNumber`:
     - **Kanji** (`pieceType === 'kanji'`): usa **`P3`** (`kanji → lectura`) y alterna con **`P1`** (`significado → lectura en kana`) para no repetir nunca el mismo tipo en dos intentos consecutivos.
     - **Kana** (`pieceType === 'kana'`): alterna **`P4`** (`kana → sonido` en romaji) y **`P2`** (`audio → japonés` en kana; o `P5` si no hay audio).
     - **Frase** (`pieceType === 'frase'`): usa **`P5`** (`frase con hueco`) y alterna con **`P1`** (`significado → japonés`).
     - **Palabra** (`pieceType === 'palabra'`): alterna **`P1`** (`significado → japonés`) y **`P2`** (`audio → japonés`; si no hay audio disponible, usa `P1` / `P5`).
   - **Invariante de variedad**: nunca se generan dos ejercicios consecutivos del mismo `exerciseType` para el mismo ítem.
5. **«Ver respuesta» y Feedback (1.5 y 1.6)**:
   - Antes de revelar, la ficha jamás muestra la respuesta esperada.
   - Pulsar `"Ver respuesta"` abre el panel con el japonés, la lectura, el significado, el audio y las piezas parecidas, y marca `usedReveal = true` (calificación máxima `Hard`).
   - El slot de feedback reservado (`52px`) mantiene `"Correcto"` en verde o `"Era: X · Tu texto: Y"` en ámbar (`--warn`).

---

## A5. Wireframes ASCII Actualizados (Escritorio y Móvil)

### 1. Pantalla «Hoy» (`TodayScreen.tsx`) — Escritorio (`1366x768`) y Móvil (`390x844`)
```text
HOY — ESCRITORIO (<= 45 palabras, barra superior con texto)
+-------------------------------------------------------------------+
| 標   Hoy (activo)   Mapa   Cobertura   Ajustes                    |
| ----------------------------------------------------------------- |
|                                                                   |
|                 Fundamentos · Paso 1 de 5                         |
|              Las cinco vocales en hiragana                        |
|                                                                   |
|              [            Continuar ↵            ]                |
|                       Ver qué veré hoy                            |
|                                                                   |
|   Palabras: aún sin práctica  ·  Kanji: —  ·  Repasos hoy: —      |
|   (o con práctica: Palabras: 5 de 993 · Kanji: 2 de 2500 · Rep: 1)|
+-------------------------------------------------------------------+

HOY — MÓVIL (<= 640px, barra inferior fija con objetivos >= 44x44 px)
+-----------------------------------+
|     Fundamentos · Paso 1 de 5     |
|   Las cinco vocales en hiragana   |
|                                   |
|   [         Continuar ↵         ] |
|          Ver qué veré hoy         |
|                                   |
| Palabras: aún sin práctica        |
| Kanji: —   ·   Repasos hoy: —     |
| --------------------------------- |
| [ Hoy ] [ Mapa ] [Cobert.] [Ajust]|  <- Fija abajo, >= 44x44 px cada botón
+-----------------------------------+
```

### 2. Pantalla «Estudio» (`StudyStageScreen.tsx`) — Exposición (`teaching`) vs Recuperación (`P1`–`P5`)
```text
FASE TEACHING (1.ª EXPOSICIÓN, SIN ESCRIBIR)     RECUPERACIÓN P1/P3/P4/P5 (100dvh, CERO COPIA)
+---------------------------------------------+ +---------------------------------------------+
| Salir        [==--------------]  Ficha 1/8  | | Salir        [====------------]  Ficha 2/8  |
|                                             | |                                             |
|   +-------------------------------------+   | |   +-------------------------------------+   |
|   | Nueva pieza                   Audio |   | |   | Significado → japonés (P1)    Audio |   |
|   |                 いえ                |   | |   |                                     |   |
|   |             いえ · /ie/             |   | |   |               «casa»                |   |
|   |               «casa»                |   | |   |     Escribe en hiragana (kana)      |   |
|   +-------------------------------------+   | |   +-------------------------------------+   |
|                                             | |   Tu respuesta (conversión kana activa)     |
|   Observa y escucha la pieza nueva          | |   いえ____________________________          |
|   [            Entendido ↵            ]     | |   [ Comprobar ↵ ]            Ver respuesta  |
+---------------------------------------------+ +---------------------------------------------+
```

---

## C1. Registro Append-Only v4 (`shirube-review-policy-v4`), Exposiciones y Migración `legacy-copy`

1. **Tipos de eventos en IndexedDB (`src/learning/study-event-log.ts`)**:
   - **`StudyExposureEvent` (`kind: 'exposure'`)**: generado al pulsar `"Entendido"` en la fase `teaching`. Registra `itemId`, `pieceType`, `lessonId`, `at`, `versionPolitica`. **No tiene calificación ni afecta a FSRS, confianza ni conteo de palabras aprendidas.**
   - **`StudyAttemptEvent` (`kind: 'attempt'`)**: generado en `practice` y `review`. Guarda además de la latencia cruda:
     - `exerciseType: 'P1' | 'P2' | 'P3' | 'P4' | 'P5' | 'legacy-copy'`
     - `cueKind: 'meaning' | 'audio' | 'kanji' | 'kana' | 'cloze'`
     - `expectedScript: 'kana' | 'romaji'`
     - `conversionOn: boolean`
     - `versionPolitica: 'shirube-review-policy-v4'`
2. **Mediana de latencia para `"Easy"` por `(pieceType, exerciseType)`**:
   - Las latencias válidas se agrupan por la clave compuesta `${pieceType}:${exerciseType}` (nunca se mezclan ejercicios distintos como un dictado `P2` con una lectura `P4`). Se exige un mínimo de **5 muestras válidas previas** en ese par `(pieceType, exerciseType)` y latencia $\le 0.6 \times \text{mediana}_{20}$. Lo lento nunca baja la calificación.
3. **Tratamiento de eventos antiguos de copia (`legacy-copy`)**:
   - Todo evento `attempt` de versiones anteriores (`versionPolitica !== 'shirube-review-policy-v4'` o sin `exerciseType` `P1`–`P5`) se etiqueta como `exerciseType = 'legacy-copy'`.
   - Al reproducir el registro (`replayStudyEventsToState`), los eventos con `exerciseType === 'legacy-copy'` y los eventos `'exposure'` **se ignoran por completo en `fsrsCards`, `session.attempts`, la confianza por área y la cobertura de piezas aprendidas**, pero **se conservan intactos en IndexedDB y en la exportación JSON**.
