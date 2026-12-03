# 02. Pedagogía, Carga Cognitiva TDAH y Mejoras de Enseñanza

## 1. Cómo enseña Shirube hoy

Según [DESIGN.md](../../DESIGN.md) y la implementación auditada en [StudyStageScreen.tsx](../../src/screens/StudyStageScreen.tsx), [TodayScreen.tsx](../../src/screens/TodayScreen.tsx), [CoverageBarsScreen.tsx](../../src/screens/CoverageBarsScreen.tsx), [study-event-log.ts](../../src/learning/study-event-log.ts) y [frequency-coverage.ts](../../src/course/frequency-coverage.ts):

- **Estructura de pantallas:** 5 pantallas (`Hoy`, `Estudio`, `Mapa`, `Cobertura`, `Ajustes`). La vista `Estudio` ocupa `100dvh` sin barra de navegación ni cifras de cobertura, centrada en una única ficha (`.ficha-papel`) y un espacio fijo de feedback de `52px`.
- **Exposición inicial (`phase === 'teaching'`):** sin entrada escrita; muestra japonés/kana/romaji, significado, nota breve y audio con un único botón `"Entendido"`, registrando `kind: 'exposure'` (sin impacto en FSRS ni en cobertura).
- **Recuperación escrita (`practice` y `review`, `P1`–`P5`):**
  - `P1`: significado -> japonés.
  - `P2`: audio/dictado -> japonés.
  - `P3`: kanji -> lectura.
  - `P4`: kana -> sonido romaji (con conversión automática `romaji -> kana` desactivada).
  - `P5`: frase con hueco.
  - La selección de ejercicio (`chooseExerciseType`) es determinista, evita repetir el mismo tipo de forma consecutiva y aplica un *derangement* anti-Gojūon para romper el orden alfabético predecible.
- **Evidencia y FSRS:**
  - Registro append-only v4 (`shirube-review-policy-v4`) en IndexedDB. Los eventos `legacy-copy` y `exposure` se conservan en historial pero no cuentan para FSRS, confianza ni cobertura.
  - Criterio unificado de pieza aprendida en [frequency-coverage.ts](../../src/course/frequency-coverage.ts): `>= 2` recuperaciones escritas independientes sin ayuda (`correct && !assisted && !correction`) en `P1`–`P5`.
  - Latencia (`DESIGN.md` C1): mediana por `(pieceType, exerciseType)` con `>= 5` muestras para subir `Good -> Easy` (`<= 0.6 * mediana`); nunca baja calificación ni se muestra al usuario.
- **Protección TDAH vigente:** `Hoy` limita la acción principal a un botón (`"Continuar"`), máximo 3 cifras visibles, estados vacíos amables (`"aún sin práctica"`) y cero temporizadores o minutos estimados.

---

## 2. Mejoras concretas basadas en evidencia

### 2.1 Ciclo de cuatro fases por pieza o patrón
En perfiles con TDAH, la memoria de trabajo (particularmente el ejecutivo central) se satura con tarjetas descontextualizadas o preguntas abiertas prematuras. La transición `teaching -> practice` debe formalizarse en este ciclo:

1. **Ejemplo trabajado (Worked Example — Sweller):** antes de pedir producción, mostrar una oración o pieza resuelta con desglose visual limpio y audio nativo. Reduce la carga cognitiva extrínseca.
2. **Traza concreta:** señalar explícitamente qué parte cumple cada función en ese ejemplo único (p. ej. qué morfema marca el tema o el tiempo), presentando conectores y piezas nuevas **de uno en uno**: primero símbolo aislado en grande (qué es y cómo suena) y después sus ejemplos exclusivos, sin tablas comparativas simultáneas ni variantes múltiples.
3. **Práctica gradual (*Fading* + *Retrieval Practice* — Roediger & Karpicke):** progresar de reconocimiento guiado -> completar pieza acotada en contexto (`P5`) -> producción escrita independiente (`P1`–`P4`).
4. **Teoría *Just-in-Time* (*Focus on Form* — Long):** mostrar la regla gramatical breve únicamente cuando surge la necesidad comunicativa o tras un error real, nunca como muro teórico previo.

### 2.2 Planificador FSRS sobre SM-2
- El algoritmo SM-2 clásico sufre de *"ease hell"*: penalizaciones acumulativas al marcar *Hard* inflan artificialmente la frecuencia de repasos futuros.
- **FSRS (modelo DSR: *Difficulty, Stability, Retrievability*):** validado en `open-spaced-repetition/srs-benchmark` con menor *Log Loss* y *RMSE*, reduce la carga diaria entre **~20% y 30%** a igual tasa de retención.
- Para TDAH, esta reducción evita la avalancha diaria que desencadena parálisis ejecutiva y abandono. Debe mantenerse una retención deseada base de `0.90`, ajustable a `0.85–0.88` en periodos de recuperación de atrasos.

### 2.3 Input comprensible *i+1* (Krashen / Nation)
- Garantizar que en cada ejercicio contextual (`P5` y ejemplos de `teaching`) al menos **95% de los elementos circundantes ya sean conocidos** por el usuario.
- Aislar exactamente un elemento nuevo (`+1`) por ficha o pantalla. Si una frase de práctica introduce dos palabras desconocidas y una partícula nueva a la vez, falla el principio de foco único.

### 2.4 *Shadowing* e *Interleaving*
- **Shadowing (Kadota / Murphey):** entrenar *chunking* prosódico, memoria fonológica de trabajo y percepción *bottom-up* repitiendo en voz alta con ligero desfase sobre el audio nativo, siempre **después** de haber pre-activado el vocabulario del diálogo. La variante *delayed/recall shadowing* convierte la repetición en recuperación activa.
- **Interleaving (Roediger & Karpicke):** en lugar de encadenar 10 ejercicios seguidos de una sola partícula o conjugación (práctica en bloque que crea ilusión de competencia), alternar patrones y registros cercanos dentro de la sesión de repaso para forzar la discriminación real en contexto.

---

## 3. Diseño TDAH y carga cognitiva mínima

Reglas operativas para mantener en [StudyStageScreen.tsx](../../src/screens/StudyStageScreen.tsx) y pantallas de apoyo:
- **Un único foco cognitivo por pantalla:** máximo 3 jerarquías tipográficas visibles; sin paneles laterales ni barras de progreso densas durante la recuperación.
- **Lecturas fonéticas limpias:** mostrar kana y romaji sin barras `/.../` ni marcas crudas de transcripción.
- **Sin presión temporal:** prohibido mostrar minutos estimados, cuentas regresivas o penalizaciones por lentitud (`AGENTS.md`).
- **Estados vacíos y pausas sin culpa:** al retomar tras días sin estudiar, nunca mostrar contadores punitivos ni exigir completar todo el atraso antes de avanzar (ver protocolo anti-burnout en [05-huecos-criticos-y-reglas-ui.md](./05-huecos-criticos-y-reglas-ui.md)).

---

## 4. Evaluación honesta e integridad de evidencia

1. **Prioridad a respuestas escritas:** `P1`–`P5` siguen siendo la fuente primaria de evidencia. La opción múltiple no debe usarse como criterio principal de dominio.
2. **Pistas y correcciones aisladas:** si el usuario consulta una pista, activa el calco guía o corrige tras ver la respuesta (`assisted || correction`), ese intento **no cuenta** como recuperación independiente ni sube estabilidad en FSRS.
3. **Separación de modalidades:** mantener trazabilidad independiente para lectura, escucha, entrada por teclado, escritura manual y habla. Dominar reconocimiento visual no implica dominar dictado ni escritura manual.
4. **Reconciliación pendiente del criterio de dominio:** [aprendizaje-por-bloques-y-dominio.md](../../aprendizaje-por-bloques-y-dominio.md) §5 propuso 3 recuperaciones distribuidas + prueba mixta de bloque, mientras [frequency-coverage.ts](../../src/course/frequency-coverage.ts) aplica `>= 2` recuperaciones escritas independientes. Conviene conservar `>= 2` para el conteo de pieza aprendida y usar la prueba mixta con *interleaving* como verificación opcional o de cierre de bloque.

---

## 5. Fuentes Verificadas

| # | Fuente | URL exacta | Fiabilidad (Admiralty / GRADE) |
| :-: | :--- | :--- | :--- |
| 1 | Open Spaced Repetition — SRS Benchmark (FSRS vs SM-2) | https://github.com/open-spaced-repetition/srs-benchmark | A1 / GRADE Alto |
| 2 | Anki Official Manual — Deck Options / FSRS | https://docs.ankiweb.net/manual/deck-options | A1 (Documentación técnica oficial) |
| 3 | Nation, P. — *Frequency and Coverage* | https://doi.org/10.21832/9781847692092-004 | A1 / GRADE Alto |
| 4 | Literaturabase SLA/Cognitiva (Sweller CLT, Long *Focus on Form*, Krashen *i+1*, Roediger & Karpicke *Retrieval Practice & Interleaving*, Kadota & Murphey *Shadowing*) | Referencias primarias consolidadas en SLA (ver [01](./01-temario-y-progresion.md) y [03](./03-imagenes-y-multimedia.md) para DOIs verificados) | A1 / GRADE Alto |
