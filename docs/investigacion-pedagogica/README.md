# Investigación Pedagógica y Guía Consolidada de Shirube

Índice maestro de referencia pedagógica, curricular, visual y de escritura para Shirube. Consolida la auditoría interna del repositorio (documentación y código en `src/`) con la investigación externa verificada sobre adquisición de segundas lenguas (SLA), carga cognitiva en perfiles con TDAH, didáctica de escritura japonesa y puntos ciegos habituales en aplicaciones de japonés.

## Índice de documentos

1. [01-temario-y-progresion.md](./01-temario-y-progresion.md): estructura vigente F–N1, contraste con JF Standard, Irodori, Marugoto, JLPT y consenso de comunidad/SLA, más ajustes recomendados de progresión.
2. [02-pedagogia-y-mejoras-ensenanza.md](./02-pedagogia-y-mejoras-ensenanza.md): flujo real implementado en Shirube, ciclo ejemplo trabajado -> traza concreta -> práctica gradual -> teoría just-in-time, FSRS, *i+1*, *shadowing*, *interleaving*, carga cognitiva TDAH y evaluación honesta.
3. [03-imagenes-y-multimedia.md](./03-imagenes-y-multimedia.md): *Dual Coding*, principio de coherencia de Mayer, *seductive details*, ocultación en recuperación, mnemotécnicos vs anclas situacionales, portadas SVG semánticas y audio fijo VOICEVOX Kyushu Sora (`speaker_id=16`).
4. [04-escritura-kana-y-kanji.md](./04-escritura-kana-y-kanji.md): normativa MEXT y Bunkacho 2016 (*tome*, *hane*, *harai*, *jitai* vs *jikei*), cuadrícula 2x2, componentes *keisei*, flujo progresivo con KanjiVG para PC/tableta/móvil y alcance real de escritura manual vs reconocimiento + IME.
5. [05-huecos-criticos-y-reglas-ui.md](./05-huecos-criticos-y-reglas-ui.md): *pitch accent*, ensordecimiento vocálico, contracciones habladas, *keigo* pragmático, lectura extensiva Tadoku, onomatopeyas en *chunks*, transición a inmersión, dominio del IME, prevención de *burnout* SRS y restricciones estrictas de UI.

---

## Mapa de documentos previos de Shirube vs esta guía

| Fuente previa en el repositorio | Estado real observado | Relación con esta guía consolidada |
| :--- | :--- | :--- |
| [temario-oficial-japones.md](../../temario-oficial-japones.md) y [temario-01](../../temario-01-fundamentos.md) a [temario-05](../../temario-05-campos-tematicos.md) | Vigentes (v3.0, 258 capítulos, 1604 subtemas) | Base curricular analizada y contrastada en [01-temario-y-progresion.md](./01-temario-y-progresion.md) y [04-escritura-kana-y-kanji.md](./04-escritura-kana-y-kanji.md) (F.15.2, F.19) |
| [docs/metodo-adaptativo-frecuencia-kanji-y-despliegue.md](../metodo-adaptativo-frecuencia-kanji-y-despliegue.md) | Vigente en bandas JLPT aproximadas; desfasado en latencia y R2 | Referente de bandas aproximadas y frecuencia; sus reglas de latencia y R2 quedan superadas por [DESIGN.md](../../DESIGN.md) y las restricciones de gasto cero |
| [DESIGN.md](../../DESIGN.md) | Vigente e implementado en `src/` | Describe la arquitectura real de 5 pantallas, flujo `teaching` / `practice` / `review` (`P1`–`P5`) y política de latencia C1 |
| [aprendizaje-por-bloques-y-dominio.md](../../aprendizaje-por-bloques-y-dominio.md), [evidencia-memoria-y-repasos.md](../../evidencia-memoria-y-repasos.md), [flujo-estudio-multimedia-y-evaluacion.md](../../flujo-estudio-multimedia-y-evaluacion.md) | Documentos de octubre marcados como no implementados | Superados parcialmente por [DESIGN.md](../../DESIGN.md) y `src/`; sus propuestas vigentes (anclas visuales, bloques, criterio) se integran y reconcilian en [02](./02-pedagogia-y-mejoras-ensenanza.md) y [03](./03-imagenes-y-multimedia.md) |
| [docs/funcionalidades/portadas-relacionadas.md](../funcionalidades/portadas-relacionadas.md) y [src/course/cover-plan.json](../../src/course/cover-plan.json) | Implementado en vista previa técnica (`shirube.cover-plan.v1`) | Documentado y alineado con *Dual Coding* y ocultación en recuperación en [03-imagenes-y-multimedia.md](./03-imagenes-y-multimedia.md) |
| Código real: [StudyStageScreen.tsx](../../src/screens/StudyStageScreen.tsx), [TodayScreen.tsx](../../src/screens/TodayScreen.tsx), [CoverageBarsScreen.tsx](../../src/screens/CoverageBarsScreen.tsx), [RouteTimelineScreen.tsx](../../src/screens/RouteTimelineScreen.tsx), [study-event-log.ts](../../src/learning/study-event-log.ts), [frequency-coverage.ts](../../src/course/frequency-coverage.ts), [kanjivg-strokes.ts](../../src/learning/kanjivg-strokes.ts), [StrokeOrderPreview.tsx](../../src/ui/StrokeOrderPreview.tsx), [ManualWritingCanvas.tsx](../../src/ui/ManualWritingCanvas.tsx) | Implementación activa | Línea base auditada sobre la que se formulan todas las mejoras de [02](./02-pedagogia-y-mejoras-ensenanza.md), [03](./03-imagenes-y-multimedia.md) y [04](./04-escritura-kana-y-kanji.md) |

---

## Dictamen ejecutivo

1. **Arquitectura sólida con deuda de alineación documental:** El código actual en `src/` ([StudyStageScreen.tsx](../../src/screens/StudyStageScreen.tsx), [study-event-log.ts](../../src/learning/study-event-log.ts), [frequency-coverage.ts](../../src/course/frequency-coverage.ts)) ya aplica un diseño sobrio de foco único, registro append-only v4 y criterio unificado de cobertura (`>= 2` recuperaciones escritas independientes en `P1`–`P5`), pero varios MDs de octubre siguen declarando ese flujo como no implementado.
2. **Progresión curricular correcta con riesgo de sobrecarga inicial:** El temario F–N1 es amplio y cubre fundamentos críticos (incluyendo F.19 de escritura), pero debe garantizar en la práctica una salida rápida de kana (`<= 1` semana), gramática nuclear N5–N4 orientada a segmentar oraciones reales, vocabulario por frecuencia hacia el umbral 95–98% de Nation y kanji ligado a palabras frecuentes y componentes *keisei*, nunca listas sueltas de *on/kun*.
3. **Pedagogía TDAH y FSRS bien encaminados pero incompletos:** Falta incorporar explícitamente la secuencia *ejemplo trabajado -> traza concreta -> práctica gradual -> teoría just-in-time* en `teaching`/`practice`, *interleaving* controlado, práctica de *shadowing* y salvaguardas explícitas contra avalanchas SRS (`nuevas = 0` ante backlog, retención deseada `0.90` adaptable a `0.85–0.88`).
4. **Multimedia alineado con gasto cero:** Las 277 portadas SVG en `prototipo-ui/assets/course-covers/` y su ocultación en [StudyStageScreen.tsx](../../src/screens/StudyStageScreen.tsx) cumplen el principio de coherencia y evitan atajos visuales en recuperación. Falta añadir anclas visuales limpias en `teaching` (sin *seductive details*) y completar la revisión lingüística humana de las portadas.
5. **Escritura manual desconectada y sin progresión:** [ManualWritingCanvas.tsx](../../src/ui/ManualWritingCanvas.tsx) solo ofrece práctica libre sin registro de evidencia ni progresión didáctica (trazo-a-trazo -> fantasma -> lienzo libre). Debe priorizarse la escritura manual completa de kana y reglas base de orden de trazos, manteniendo la escritura de kanji como práctica selectiva/opcional con tolerancia adaptativa por dispositivo (`mouse` vs `pen`/`touch`) sin fingir evaluación caligráfica rígida.
6. **Puntos ciegos críticos por cubrir:** *Pitch accent* y ensordecimiento vocálico, contracciones habladas (`〜てる`, `〜ちゃう`, `〜んだ`, `〜とく`), *keigo* pragmático de 5 tipos (Bunkacho), lectura extensiva sin diccionario (Tadoku), onomatopeyas en *chunks*, puente hacia inmersión y dominio real del IME.

---

## Contradicciones resueltas y pendientes detectadas

| Tema | Contradicción detectada en el repositorio | Estado y criterio vigente |
| :--- | :--- | :--- |
| Uso de latencia en FSRS | [evidencia-memoria-y-repasos.md](../../evidencia-memoria-y-repasos.md) y [metodo-adaptativo](../../docs/metodo-adaptativo-frecuencia-kanji-y-despliegue.md) prohíben usar latencia bruta para calificar; [DESIGN.md](../../DESIGN.md) C1 usa mediana por `(pieceType, exerciseType)` con `>= 5` muestras (`<= 0.6 * mediana`) para subir `Good -> Easy`. | **Resuelta a favor de `DESIGN.md` C1:** la latencia solo puede subir una calificación (`Good -> Easy`), nunca bajarla ni mostrarse al usuario. |
| Almacenamiento multimedia (R2 / PostgreSQL) | [flujo-estudio-multimedia-y-evaluacion.md](../../flujo-estudio-multimedia-y-evaluacion.md) y [metodo-adaptativo](../../docs/metodo-adaptativo-frecuencia-kanji-y-despliegue.md) mencionan Cloudflare R2 y PostgreSQL. | **Resuelta por política de gasto cero:** R2 fue retirado y no debe reactivarse; usar recursos locales empaquetados y Workers/D1 + Zero Trust Free. |
| Criterio de dominio de una pieza | [aprendizaje-por-bloques-y-dominio.md](../../aprendizaje-por-bloques-y-dominio.md) §5 propone 3 recuperaciones distribuidas + prueba mixta; [DESIGN.md](../../DESIGN.md) A1 §3.1 y [frequency-coverage.ts](../../src/course/frequency-coverage.ts) exigen `>= 2` recuperaciones escritas independientes en `P1`–`P5`. | **Pendiente de unificación documental:** el código aplica `>= 2` recuperaciones escritas independientes; decidir si la prueba mixta de bloque se añade como hito de cierre de unidad sin romper el contador base. |
| Estado de implementación en MDs | MDs de octubre se declaran "no implementada" y citan `prototipo-ui/` mientras `src/screens/` y `src/ui/` ya operan el flujo real. | **Pendiente de actualización documental** en la raíz y `docs/` (fuera del alcance de esta carpeta). |
| Modalidades de escritura manual y habla | Existen [ManualWritingCanvas.tsx](../../src/ui/ManualWritingCanvas.tsx) y `SpeechPracticeBox`, pero los lotes declaran no evaluables el trazo manual ni la producción oral. | **Pendiente de integración honesta:** conectar `onSelfChecked` para escritura manual de kana/kanji selectivo como evidencia separada de lectura/teclado y definir alcance real del módulo oral. |

---

## Hoja de ruta priorizada de mejoras

| Prioridad | Área | Acción concreta | Impacto esperado |
| :--- | :--- | :--- | :--- |
| P0 | Pedagogía / SRS | Implementar salvaguardas anti-burnout en FSRS (`Desired Retention` `0.90` con modo recuperación `0.85–0.88`, tope automático de nuevas `= 0` ante backlog, pasos `< 1 día`) y explicitar el ciclo *ejemplo trabajado -> traza -> práctica gradual -> teoría just-in-time* en `teaching`/`practice`. | Evita parálisis ejecutiva y abandono por avalancha de repasos; reduce carga cognitiva extrínseca. |
| P0 | Escritura Kana/Kanji | Añadir flujo progresivo en 4 fases (demo -> trazo guiado -> fantasma -> lienzo libre con modelo oculto y superposición) sobre [ManualWritingCanvas.tsx](../../src/ui/ManualWritingCanvas.tsx) y [StrokeOrderPreview.tsx](../../src/ui/StrokeOrderPreview.tsx), con tolerancia diferenciada (`mouse` vs `pen`/`touch`) y conexión opcional de autoevaluación (`onSelfChecked`) para kana completo y kanji selectivos. | Cierra la brecha F.19 del temario sin frustrar usuarios de PC ni fingir precisión caligráfica. |
| P1 | Puntos ciegos | Integrar en el catálogo y ejercicios: pares de contracciones habladas con registro, *chunks* de onomatopeyas, *keigo* situacional de 5 categorías (Bunkacho), ejercicios de desambiguación de homófonos en IME y señales de *pitch accent* / ensordecimiento en `teaching`. | Elimina la brecha entre japonés de manual y comprensión/uso real. |
| P1 | Imágenes y Multimedia | Mantener portadas ocultas en recuperación, completar revisión humana del `cover-plan.json` (41 pendientes y 244 `selected` en vista previa) e incorporar anclas visuales limpias (cero *seductive details*) en `teaching` para vocabulario concreto inicial. | Aprovecha *Dual Coding* donde realmente mejora la codificación sin crear atajos en test. |
| P2 | Inmersión y Fluidez | Añadir módulo o guía puente hacia lectura extensiva (Tadoku niveles 0–5), *shadowing* estructurado con audio fijo VOICEVOX Kyushu Sora y transición guiada a NHK Easy / Yomitan / Mokuro. | Facilita la salida controlada hacia contenido nativo tras consolidar N5–N4. |
