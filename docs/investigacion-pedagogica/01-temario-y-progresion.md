# 01. Temario y Progresión Curricular (F–N1)

## 1. Qué enseña Shirube hoy

El índice editorial vigente en [temario-oficial-japones.md](../../temario-oficial-japones.md) (v3.0) organiza el curso en **258 capítulos y 1604 subtemas** distribuidos en cinco volúmenes:

| Volumen / Nivel | Archivo fuente | Capítulos | Subtemas |
| :--- | :--- | :---: | :---: |
| Fundamentos (F) | [temario-01-fundamentos.md](../../temario-01-fundamentos.md) | 20 | 138 |
| N5 | [temario-02-n5-n4.md](../../temario-02-n5-n4.md) | 27 | 156 |
| N4 | [temario-02-n5-n4.md](../../temario-02-n5-n4.md) | 40 | 244 |
| N3 | [temario-03-n3.md](../../temario-03-n3.md) | 45 | 270 |
| N2 | [temario-04-n2-n1.md](../../temario-04-n2-n1.md) | 54 | 324 |
| N1 | [temario-04-n2-n1.md](../../temario-04-n2-n1.md) | 52 | 312 |
| Campos transversales (T.01–T.20) | [temario-05-campos-tematicos.md](../../temario-05-campos-tematicos.md) | 20 | 160 |

Según [docs/metodo-adaptativo-frecuencia-kanji-y-despliegue.md](../metodo-adaptativo-frecuencia-kanji-y-despliegue.md), las etiquetas N5–N1 funcionan como **bandas editoriales aproximadas** y no deben presentarse como listas oficiales cerradas del examen JLPT. En el código, el catálogo se construye desde lotes modulares (`fundamentals-batch.json`, `yoon-batch.json`, `f07`–`f12`, `n5-nominal-batch.json`, `n5-communication-batch.json`, entre otros) proyectados en `src/course/catalog.ts` y `src/course/level-shards/`.

---

## 2. Contraste con marcos oficiales, series editoriales y consenso SLA

### 2.1 Marcos oficiales y currículos de referencia
- **JF Standard (Japan Foundation) / CEFR:** Estructura la progresión por tareas comunicativas (*Can-do statements*, A1–C2). Sus materiales oficiales son:
  - **Irodori** (`Starter` A1 ≈ N5; `Elementary 1 & 2` A2 ≈ N4; `Pre-Intermediate` B1 ≈ N3): enfocado en supervivencia cotidiana y entorno laboral en Japón.
  - **Marugoto** (`Katsudoo` comunicativo + `Rikai` estructural, A1–B2): separa explícitamente la práctica comunicativa del análisis estructural.
- **JLPT (N5–N1):** Evalúa conocimiento lingüístico, lectura y escucha (N5–N4 básico; N3 puente hacia uso cotidiano; N2–N1 comprensión compleja), pero **no evalúa producción escrita ni oral**.
- **Ruta editorial clásica:** *Genki I–II* (N5–N4, andamiaje gramatical explícito) -> *Quartet I–II* (puente equilibrado N3–N2 en cuatro habilidades) o *Tobira* (transición más exigente N3–N2).

### 2.2 Consenso de comunidad especializada y SLA
La evidencia de adquisición de segundas lenguas (SLA) y el consenso técnico de comunidades especializadas (`r/LearnJapanese`, TheMoeWay, Tofugu) muestran por qué fallan las aplicaciones convencionales (p. ej. Duolingo) y qué secuencia funciona:

1. **Kana como infraestructura rápida (`<= 1 semana`):**
   - Enseñar **hiragana primero** y **katakana inmediatamente después** (nunca mezclados al mismo tiempo para evitar interferencia visual y fonética).
   - Apoyar la codificación inicial con mnemotécnicos breves y pasar de inmediato a leer palabras reales. Prolongar semanas de tarjetas aisladas de kana retrasa la adquisición real.
2. **Gramática nuclear temprana (N5–N4) + transición *Just-in-Time*:**
   - La estructura japonesa (orden SOV, partículas funcionales, conjugación base como forma *-te* y distinción registro llano/cortés) no se adquiere de forma eficiente por pura exposición pasiva al inicio. Requiere explicación explícita y concisa hasta nivel N5–N4 para que el aprendiz pueda segmentar (*parsear*) oraciones reales.
   - Superado el núcleo N5–N4, la gramática pasa a modo *Focus on Form* (*just-in-time*): se introduce al encontrar fricción real en lectura o escucha.
3. **Vocabulario por frecuencia (Regla del 95–98% de Paul Nation):**
   - La adquisición incidental (*i+1* de Krashen) requiere conocer entre **95% y 98% de las palabras** de un texto.
   - Las primeras **1,000–2,000 familias léxicas** cubren ~80–90% del uso cotidiano y habilitan el salto a lectura graduada sin depender del diccionario en cada palabra.
4. **Kanji en contexto vs memorización aislada:**
   - Memorizar listas sueltas de lecturas *on'yomi* y *kun'yomi* por kanji genera alta interferencia y no enseña qué lectura corresponde en cada compuesto.
   - El método RTK (palabras clave aisladas en inglés antes del vocabulario) retrasa el contacto con el japonés real.
   - **Punto óptimo híbrido:** ordenar kanji por **progresión de componentes/radicales modulada por frecuencia**, siempre **anclados desde el día 1 a palabras frecuentes reales** y contexto oracional (p. ej., aprender `生` mediante `先生` / `生きる`, no como etiqueta abstracta).
5. **Por qué fallan las apps gamificadas:**
   - Optimizan retención de usuario (rachas, XP) en lugar de adquisición lingüística. En particular, plataformas tipo Duolingo tratan el japonés como una lengua europea con poca explicación de partículas y registro, generando ilusión de progreso sin capacidad de leer textos básicos ni producir oraciones reales.
   - WaniKani acelera la barrera inicial del kanji por radicales, pero su ritmo fijo de 60 niveles y descontextualización oracional suele derivar en *burnout* por acumulación de repasos.

---

## 3. Ajustes recomendados para Shirube

| Tramo | Estado actual en Shirube | Ajuste recomendado |
| :--- | :--- | :--- |
| Fundamentos (F) | 20 capítulos que cubren kana, fonética, reglas básicas y F.19 de escritura | Mantener separación estricta **hiragana -> katakana** en bloque ágil (`<= 1 semana` objetivo en uso real) y pasar rápidamente de sílabas aisladas a palabras de alta frecuencia. |
| N5–N4 (Núcleo) | 67 capítulos totales; lotes modulares en `src/course/` | Priorizar las primeras 1,000–1,500 palabras de alta frecuencia junto con gramática nuclear SOV, partículas, forma *-te* y contraste llano/cortés para alcanzar capacidad temprana de lectura graduada. |
| Kanji (transversal) | Cobertura objetivo 2,500 en `Cobertura`; actualmente 248 kanji con SVG KanjiVG | Ordenar por complejidad de componentes (*bushu*/*keisei*) modulada por frecuencia léxica y **siempre ligados a palabras reales en oración**, evitando tarjetas de lecturas *on/kun* aisladas. |
| N3–N1 + T.01–T.20 | 151 capítulos N3–N1 + 20 campos transversales | Reducir el peso de explicación gramatical previa y operar bajo *Focus on Form* (*just-in-time*), conectando cada bloque con lectura extensiva (Tadoku / NHK Easy) e inmersión asistida. |
| Usos reales tempranos | Regla de `AGENTS.md`: ofrecer usos reales en cuanto sus requisitos estén listos | Alinear los desbloqueos con tareas funcionales tipo *Irodori* (saludos, compras, transporte, clínica, trámites) sin esperar a cerrar capítulos editoriales completos. |

---

## 4. Fuentes Verificadas

| # | Fuente | URL exacta | Fiabilidad (Admiralty / GRADE) |
| :-: | :--- | :--- | :--- |
| 1 | Japan Foundation — Irodori (JF Standard) | https://www.irodori.jpf.go.jp/en/index.html | A1 (Oficial) |
| 2 | Japan Foundation — Marugoto | https://www.marugoto.org/en/ | A1 (Oficial) |
| 3 | JLPT Oficial | https://www.jlpt.jp/ | A1 (Oficial; sitio en mantenimiento al consultar) |
| 4 | Nation, P. — *Frequency and Coverage* | https://doi.org/10.21832/9781847692092-004 | A1 / GRADE Alto |
| 5 | Tofugu — Learn Hiragana | https://www.tofugu.com/japanese/learn-hiragana/ | B1 (Guía pedagógica consolidada) |
| 6 | Tofugu — Learn Katakana | https://www.tofugu.com/japanese/learn-katakana/ | B1 (Guía pedagógica consolidada) |
| 7 | Tofugu — Genki Textbook Review | https://www.tofugu.com/reviews/genki-textbook/ | B1 (Análisis curricular) |
| 8 | TheMoeWay — Japanese Guide | https://learnjapanese.moe/guide/ | B2 (Consenso comunitario inmersión/frecuencia) |
| 9 | Tae Kim's Guide to Japanese Grammar | https://guidetojapanese.org/learn/ | B2 (Referencia gramatical comunitaria) |
