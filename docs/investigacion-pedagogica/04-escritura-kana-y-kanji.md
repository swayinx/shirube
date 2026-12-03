# 04. Escritura de Hiragana, Katakana y Kanji

## 1. Estado actual en Shirube

- **En el temario ([temario-01-fundamentos.md](../../temario-01-fundamentos.md)):** la unidad F.15.2 distingue trazos frente a caligrafía y la unidad F.19 cubre explícitamente *tome / hane / harai* (`F.19.1`), reglas de orden (`F.19.2`), proporción, centro visual y manuscrito vs impreso (`F.19.3`), kana pequeños (`F.19.4`) y composición vertical/horizontal/genkō yōshi (`F.19.5`–`.8`).
- **En el código:**
  - [kanjivg-strokes.ts](../../src/learning/kanjivg-strokes.ts): parsea SVGs locales de KanjiVG (`75` hiragana, `50` katakana y `248` kanji en `prototipo-ui/assets/sources/kanjivg-*`), con soporte NFD para *dakuten*/*handakuten* y mapeo de kana pequeños.
  - [StrokeOrderPreview.tsx](../../src/ui/StrokeOrderPreview.tsx): visor en cuadrícula 2x2 (`109x109`) con trazos numerados interactivos y `strokeHint`, montado en [StudyStageScreen.tsx](../../src/screens/StudyStageScreen.tsx) en `teaching` y en `"Ver respuesta"`.
  - [ManualWritingCanvas.tsx](../../src/ui/ManualWritingCanvas.tsx): lienzo `<canvas>` `220x220` con `PointerEvent`, cuadrícula 2x2, botón `"Calco guía"` (glifo completo a opacidad `0.22`), deshacer/limpiar, contador `Tus trazos / Modelo` y autoevaluación (`"Me salió bien"` / `"Volver a intentar"`), montado cuando `practiceModality === 'writing'`.
- **Brechas actuales:**
  1. `ManualWritingCanvas` opera como práctica desconectada del progreso (*"no afecta tu avance"*) y `StudyStageScreen.tsx` no le pasa `onSelfChecked`.
  2. No hay flujo progresivo (trazo-a-trazo guiado -> fantasma -> lienzo libre), ni animación direccional, ni enseñanza explícita de *tome / hane / harai* o diferencias con tipografía impresa.
  3. Solo existen 248 kanji SVG frente al objetivo de 2,500 en `Cobertura`.

---

## 2. Normativa oficial: MEXT, Bunkacho 2016 y *Kyōkashotai*

### 2.1 Reglas de orden de trazos (*Hitsujun Shidō no Tebiki*, 1958)
1. **De arriba a abajo** (*ue kara shita e*).
2. **De izquierda a derecha** (*hidari kara migi e*).
3. **Horizontal antes que vertical** en cruces perpendiculares (salvo excepciones estructurales).
4. **Centro antes que laterales simétricos** (ej. `水`, `小`).
5. **Marco exterior antes del contenido**, cerrando la base al final (ej. `口`, `田`: `冂` -> interior -> cierre inferior).
6. **Trazo central o vertical que atraviesa** suele trazarse al final (ej. `中`, `車`).
7. **Puntos finales** (*ten* `丶`) suelen ir al final (ej. `犬`, `玉`).
8. **Casos de cruce clásico (`右` vs `左`) y puntos (`必`):**
   - En `右` (horizontal corto, *hidari-harai* `ノ` dominante): va **horizontal primero** (`一 -> ノ -> 口`).
   - En `左` (*hidari-harai* `ノ` primero, horizontal corto): va **`ノ` primero** (`ノ -> 一 -> エ`).
   - En `必`: secuencia estándar `丶 -> ノ -> 丶 -> ㇈ -> 丶`.

### 2.2 Terminaciones (*Tome*, *Hane*, *Harai*) y criterio Bunkacho (2016)
- **Tome (`止め`):** parada firme al final del trazo antes de levantar.
- **Hane (`跳ね`):** gancho o rebote breve hacia arriba o hacia el trazo siguiente.
- **Harai (`払い`):** barrido progresivo que afina el trazo hasta despegar.
- **Directriz *Jōyō Kanji-hyō no Jitai-Jikei ni Kansuru Shishin* (Bunkacho, 2016):** distingue el esqueleto estructural (**jitai**) de la forma visual concreta (**jikei**). Aclara que la tipografía impresa (*Minchōtai*) difiere de la escritura manual (*kaisho*) y prohíbe marcar como incorrectas variaciones menores de *tome* vs *hane*, longitud o contacto si el esqueleto es legible.

### 2.3 Tipografía digital vs escritura manual (*Kyōkashotai* `教科書体`) en kana
Las fuentes digitales de pantalla (*Gothic* / *Minchō*) unen o simplifican trazos que a mano se escriben separados. Deben explicarse explícitamente en `teaching`:
- **`き` y `さ`:** el lazo inferior es **desconectado** en escritura real (*Kyōkashotai*), a diferencia del lazo cerrado típico de fuentes *Gothic*.
- **`そ`:** trazo continuo en forma de Z (derivado de `曽`), distinto de algunas variantes tipográficas partidas.
- **`り`:** dos trazos separados con *harai*/*hane* marcados, frente a versiones impresas unidas en un solo arco.

---

## 3. Cuadrícula 2x2, progresión en 4 fases y descomposición *Keisei*

### 3.1 Cuadrícula *Jūji Rīdā* (`十字リーダー` 2x2) y flujo progresivo
La escuela japonesa (*kanji masu* `漢字マス`) utiliza una caja cuadrada dividida por una cruz central punteada en cuatro cuadrantes para entrenar proporción, simetría y puntos de cruce. El flujo de Shirube debe evolucionar hacia 4 fases:

1. **Demostración animada + nota mínima:** orden numérico, dirección de cada trazo y regla MEXT aplicable.
2. **Trazo guiado paso a paso (*nazorigaki* `なぞり書き`):** modelo tenue sobre cuadrícula `2x2` destacando únicamente el trazo activo en ese instante.
3. **Fantasma / puntos de anclaje:** reducción de andamiaje dejando solo puntos de inicio/dirección o silueta muy tenue.
4. **Lienzo libre (recuperación):** cuadrícula `2x2` vacía con el **modelo oculto** durante el intento; al terminar, superposición directa del SVG KanjiVG sobre el trazo del usuario para comparación visual honesta.

### 3.2 Radicales (*Bushu*) y compuestos fono-semánticos (*Keisei* `形声文字`)
- Aproximadamente el **80% de los kanji** son *keiseimoji*: combinan un componente **semántico** (habitualmente el radical *bushu*, como `言` habla o `氵` agua) con un componente **fonético** que orienta la lectura *on'yomi*.
- Enseñar el rol real de los componentes (semántico vs fonético) permite agrupar familias de kanji por sonido y significado, reduciendo la memorización arbitraria y reservando los mnemotécnicos puros para componentes opacos.

---

## 4. Implementación multi-dispositivo con KanjiVG (sin falsa precisión)

KanjiVG (`viewBox="0 0 109 109"`, CC BY-SA 3.0) provee jerarquía de componentes (`kvg:element`, `kvg:radical`) y tipos de trazo (`kvg:type`), lo que permite construir evaluación ligera en navegador (en línea con HanziWriter y Mantelli, 2025) sin modelos pesados en servidor:

- **Entrada unificada (`PointerEvents`):** capturar `pointerdown`, `pointermove` y `pointerup` con `touch-action: none` sobre el lienzo para evitar *scroll* o *zoom* accidental en móvil/tableta, diferenciando `pointerType` (`mouse`, `touch`, `pen`).
- **Tolerancia adaptativa por dispositivo:**
  - **`mouse` / trackpad:** nunca exigir precisión caligráfica ni evaluar *tome/hane/harai*. En modo guiado, validar solo orden secuencial, vector direccional general y zona amplia del cuadrante (parámetro `leniency` alto, tipo `1.2–1.5+` en HanziWriter); en modo libre, usar superposición visual + autoevaluación honesta.
  - **`pen` / stylus y `touch`:** permitir trazo continuo con suavizado visual (Bezier cuadrática / Catmull-Rom) manteniendo tolerancia alineada a Bunkacho 2016 (no rechazar trazos legibles por ángulo menor o terminación).
- **Regla de integridad SRS:** activar la guía o mostrar el trazo fantasma tras un fallo convierte el intento en asistido (`assisted: true`) y **no cuenta** como recuperación independiente. Conectar `onSelfChecked` como modalidad de escritura manual separada de lectura y teclado.

---

## 5. Qué practicar a mano vs reconocimiento + IME

| Grupo | Recomendación consensuada | Justificación |
| :--- | :--- | :--- |
| Hiragana y Katakana (~92 signos base) | **Práctica manual completa obligatoria al inicio** | Fija la distinción entre pares confusos (`シ/ツ`, `ソ/ン`, `さ/ち`, `ぬ/め`) e interioriza las direcciones base de trazo. |
| Reglas de orden de trazos | **Práctica temprana guiada (~7 reglas)** | Permite predecir cómo se construye cualquier carácter nuevo y usar diccionarios por escritura manual u OCR. |
| Kanji generales (2,000+) | **Reconocimiento + teclado/IME como vía principal** | Exigir escritura manual de memoria de miles de kanji genera un cuello de botella severo y abandono en uso moderno digital. |
| Kanji selectivos (*doppelgängers*) | **Práctica manual opcional o selectiva** | Útil para desambiguar pares visualmente cercanos (p. ej. `末/未`, `土/士`, `待/持`) y reforzar consolidación visual puntual. |

---

## 6. Fuentes Verificadas

| # | Fuente | URL exacta | Fiabilidad (Admiralty / GRADE) |
| :-: | :--- | :--- | :--- |
| 1 | Bunkacho (2016) — *Jōyō Kanji-hyō no Jitai-Jikei ni Kansuru Shishin* | https://www.bunka.go.jp/seisaku/kokugo_nihongo/kokugo_shisaku/joyokanjihyo_sakuin/index.html | A1 (Oficial) |
| 2 | KanjiVG (Ulrich Apel) — Especificación y repositorio | https://kanjivg.tagaini.net/ y https://github.com/KanjiVG/kanjivg | A1 (Fuente técnica primaria) |
| 3 | Inoue, Chen & Ohyanagi (2024/2025) — *Assessing handwriting skills in a web browser...* (*Behavior Research Methods*, N=261) | https://doi.org/10.3758/s13428-024-02562-6 | A1 / GRADE Alto |
| 4 | Mantelli, A. (2025) — *An SVG-Based Approach for the Development of a Kanji Auto Assessment System* | https://doi.org/10.30687/annor/2385-3042/2025/01/015 | A2 (Académico) |
| 5 | HanziWriter Docs (`leniency` y *quiz matching*) | https://hanziwriter.org/ y https://hanziwriter.org/docs.html | B1 (Referente técnico OSS) |
| 6 | Tofugu — Kanji Stroke Order (MEXT/Tebiki) | https://www.tofugu.com/japanese/kanji-stroke-order/ | B1 (Guía pedagógica consolidada) |
| 7 | WaniKani Community — *Keisei* Semantic-Phonetic Composition | https://community.wanikani.com/t/userscript-keisei-%E5%BD%A2%E5%A3%B0-semantic-phonetic-composition/21479 | B2 (Recurso comunitario lingüístico) |
| 8 | Referentes de producto verificados | https://www.kakimashou.com/ , https://www.ringotan.com/ , https://skritter.com/ , https://www.renshuu.org/ | B2 (Referentes de producto) |
