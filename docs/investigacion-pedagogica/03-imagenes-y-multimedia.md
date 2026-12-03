# 03. Imágenes, Portadas Semánticas y Multimedia

## 1. Estado actual en Shirube

De acuerdo con la auditoría de [docs/funcionalidades/portadas-relacionadas.md](../funcionalidades/portadas-relacionadas.md), [src/course/cover-plan.json](../../src/course/cover-plan.json), [src/course/covers.ts](../../src/course/covers.ts) y las pantallas en `src/screens/`:

- **Plan de portadas (`shirube.cover-plan.v1`):** cubre 285 destinos curriculares (66 unidades y 219 lecciones; los repasos no llevan portada): **244 `selected`** y **41 `pending`** justificados, con **277 SVGs** generados de forma determinista mediante [scripts/generate-course-covers.py](../../scripts/generate-course-covers.py) (KanjiVG + OpenMoji) y validados con [scripts/check-semantic-covers.mjs](../../scripts/check-semantic-covers.mjs).
- **Dónde se muestran y dónde se ocultan:** se renderizan en [TodayScreen.tsx](../../src/screens/TodayScreen.tsx) y [RouteTimelineScreen.tsx](../../src/screens/RouteTimelineScreen.tsx), y **se ocultan en [StudyStageScreen.tsx](../../src/screens/StudyStageScreen.tsx)** durante la recuperación activa para no regalar pistas visuales.
- **Huecos detectados:**
  1. No existen todavía imágenes pedagógicas dentro de la fase de estudio (`teaching` o escenas situacionales para describir), tal como contemplaba [flujo-estudio-multimedia-y-evaluacion.md](../../flujo-estudio-multimedia-y-evaluacion.md) §3.
  2. Todas las portadas permanecen en estado de vista previa técnica sin aprobación lingüística/didáctica humana completa.

---

## 2. Principios cognitivos para imágenes en Shirube

### 2.1 *Dual Coding* y *Picture Superiority Effect*
- La teoría de doble codificación (Paivio) y el modelo sensorial-semántico (Nelson et al., 1976; confirmado en reconocimiento asociativo por Hockley, 2008, y en modalidad auditiva+visual por Ensor et al., 2019) demuestran que combinar código verbal y visual crea **dos rutas independientes de recuperación** y mayor distintividad sensorial.
- **Condición estricta:** la imagen solo mejora el recuerdo si **codifica directamente el referente o la situación enseñada**. Una ilustración genérica o decorativa compite por la atención sin aportar ruta semántica.

### 2.2 *Seductive Details* y Carga Cognitiva en TDAH
- Los meta-análisis de Rey (2012) y Sundararajan & Adesope (2020), junto con el estudio de procesos metacognitivos de Schüler et al. (2024), confirman que los *seductive details* (imágenes llamativas, adornos o anécdotas no esenciales) **reducen significativamente la retención y la transferencia** al violar el **Coherence Principle** de Mayer.
- En personas con TDAH (con menor capacidad efectiva en agenda visuoespacial, bucle fonológico y control inhibitorio), cualquier detalle decorativo actúa como secuestrador atencional (*diversion effect*) y bloquea la construcción de esquemas (*germane load*).

### 2.3 Mnemotécnicos visuales vs Anclas semánticas/situacionales
| Estrategia visual | Fortalezas | Límites | Uso recomendado en Shirube |
| :--- | :--- | :--- | :--- |
| Mnemotécnico visual (*Keyword method*) | Acelera la adquisición inicial de vocabulario concreto y el mapeo aislado `L2 -> L1`. | Fatiga de generación a mediano plazo, interferencia entre imágenes parecidas y techo productivo (no enseña colocaciones ni sintaxis). | Uso acotado en kana inicial y vocabulario concreto temprano. |
| Ancla semántica / situacional | Superior para conceptos abstractos, gramática, registro social, colocaciones y producción real. | Más lenta en el primer contacto si el aprendiz no tiene contexto previo. | Estándar principal en unidades temáticas y frases *i+1* de `teaching`. |

---

## 3. Reglas operativas: cuándo mostrar, cuándo ocultar y portadas SVG

1. **Ocultación estricta durante recuperación (*Fading / Cue-Reduction*):**
   - Si la imagen o portada permanece visible durante la pregunta (`practice` / `review`), el cerebro usa la ruta visual como atajo y evita recuperar la forma japonesa desde la memoria.
   - **Ciclo obligatorio:** mostrar portada o ancla visual en **codificación inicial (`teaching`)** -> **ocultar por completo en recuperación activa** (solo estímulo verbal o auditivo) -> revelar únicamente como parte del *feedback* tras un fallo.
2. **Una portada vectorial distinta por unidad y subunidad real:**
   - Según `AGENTS.md`, ninguna unidad o subunidad puede compartir imagen por defecto con su padre, hermana u otra unidad, ni reutilizar la misma ilustración recoloreada.
   - Cada portada debe representar contenido real efectivamente enseñado (kana, referente léxico o situación). Si no existe un recurso adecuado, debe permanecer en `pending` en [cover-plan.json](../../src/course/cover-plan.json) en lugar de asignar relleno.
3. **Almacenamiento con gasto cero:**
   - Cloudflare R2 fue retirado y no debe reactivarse (`AGENTS.md`). Todo recurso gráfico vectorial (`prototipo-ui/assets/course-covers/`) debe servirse de forma local/estática dentro del presupuesto gratuito de Cloudflare Workers / D1 y Zero Trust Free.

---

## 4. Política fija de audio (VOICEVOX Kyushu Sora)

El audio es el complemento auditivo obligatorio del canal visual para sostener *Dual Coding* sin saturación. Según la decisión expresa vigente en `AGENTS.md`, la voz fija definitiva del curso en `public/audio/` (generada mediante `scripts/rebuild-audio-from-scratch.py`) es:

- **Motor y hablante:** VOICEVOX `九州そら` (Kyushu Sora · Normal, `speaker_id=16`) — **Perfil Estudio Cálida**.
- **Parámetros prosódicos y fonéticos:**
  - `speed_scale=1.05`, `pitch_scale=0.0`, `pre_phoneme_length=0.10`, `post_phoneme_length=0.14`.
  - `intonation_scale=0.95` para mora única / `1.08` para palabras y oraciones.
  - Moras únicas con `consonant_length >= 0.048s` y `vowel_length >= 0.175s`.
  - `kana-ha` y `kana-he` forzados a `'h'`.
- **Cadena de procesamiento:** filtro `highpass=75Hz + EQ +1.2dB@280Hz + EQ -1.5dB@6.8kHz + soxr 48kHz`, *fade* `6ms/20ms` y normalización a `-3.0 dBFS`.
- **Invariante de calidad:** el audio generado no equivale automáticamente a pronunciación revisada; requiere verificación auditiva en muestras críticas (especialmente contracciones y *pitch accent*, ver [05-huecos-criticos-y-reglas-ui.md](./05-huecos-criticos-y-reglas-ui.md)).

---

## 5. Fuentes Verificadas

| # | Fuente | URL exacta | Fiabilidad (Admiralty / GRADE) |
| :-: | :--- | :--- | :--- |
| 1 | Sundararajan & Adesope (2020) — *Keep it Coherent: A Meta-Analysis of the Seductive Details Effect*, *Educational Psychology Review* | https://doi.org/10.1007/s10648-020-09522-4 | A1 / GRADE Alto |
| 2 | Rey, G. D. (2012) — *A review of research and a meta-analysis of the seductive detail effect*, *Educational Research Review* | https://doi.org/10.1016/j.edurev.2012.05.003 | A1 / GRADE Alto |
| 3 | Nelson, Reed & Walling (1976) — *Pictorial superiority effect*, *JEP:HLM* | https://doi.org/10.1037/0278-7393.2.5.523 | A1 / GRADE Alto |
| 4 | Hockley, W. E. (2008) — *The picture superiority effect in associative recognition*, *Memory & Cognition* | https://doi.org/10.3758/MC.36.7.1351 | A1 / GRADE Alto |
| 5 | Ensor, Bancroft & Hockley (2019) — *Listening to the Picture-Superiority Effect*, *Experimental Psychology* | https://doi.org/10.1027/1618-3169/a000437 | A1 / GRADE Alto |
| 6 | Schüler et al. (2024) — *Measuring (meta)cognitive processes in multimedia learning... seductive details*, *J. Computer Assisted Learning* | https://doi.org/10.1111/jcal.13051 | A2 / GRADE Moderado-Alto |
