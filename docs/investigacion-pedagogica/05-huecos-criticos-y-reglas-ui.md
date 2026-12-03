# 05. Puntos Ciegos Críticos y Restricciones Estrictas de UI

## 1. Nueve puntos ciegos habituales en cursos y apps de japonés

| # | Tema omitido | Problema habitual | Cómo integrarlo en Shirube |
| :-: | :--- | :--- | :--- |
| 1 | *Pitch accent* (`高低アクセント`) y ensordecimiento vocálico (`無声化`) | Se omiten o se usan voces planas; el aprendiz no distingue pares tonales ni el ensordecimiento natural de `[i]/[u]` entre consonantes sordas (`です` -> `des'`, `した` -> `sh'ta`). | Incluir marca visual mínima del núcleo acentual en `teaching` (sin saturar la ficha) y usar **OJAD / Suzuki-kun** como referencia de contorno oracional; verificar que el audio VOICEVOX Kyushu Sora respete naturalidad en frases (nota: grabaciones masculinas aisladas de OJAD evitan ensordecer `-masu` por claridad, usar frases completas como referencia). |
| 2 | Contracciones y japonés hablado real (`縮約形`) | Solo se enseñan formas de manual (`〜ている`, `〜てしまう`, `〜のだ`, `〜ておく`), dejando incomprensible el habla cotidiana (`〜てる`, `〜ちゃう / 〜じゃう`, `〜んだ`, `〜とく / 〜どく`) y la elisión de partículas (`は/を`). | Enseñar explícitamente la correspondencia directa `forma plena <-> contraída` junto con su **restricción de registro** (prohibida en *keigo* y escritura formal). |
| 3 | *Keigo* pragmático (más allá de `です/ます`) | Se relega al final del curso como lista de verbos irregulares sin contexto social. | Adoptar la clasificación oficial de 5 tipos de Bunkacho (*敬語の指針*, 2007): `尊敬語`, `謙譲語Ⅰ`, `謙譲語Ⅱ (丁重語)`, `丁寧語` y `美化語`, con ejercicios situacionales de jerarquía (quién sube o baja respecto a quién). |
| 4 | Lectura extensiva (Tadoku / *Graded Readers*) | Se entrena únicamente traducción analítica de micro-frases aisladas. | Integrar bloques de lectura fluida sin diccionario siguiendo **NPO Tadoku** (niveles 0–5 con soporte visual y audio) para automatizar decodificación y tolerancia a la ambigüedad. |
| 5 | Onomatopeyas (`擬音語/擬態語`) en *chunks* | Se presentan en listas sueltas difíciles de memorizar y aplicar. | Enseñarlas siempre dentro de su **chunk gramatical obligatorio** (`〜と + verbo`, `〜する`, `〜に`, reduplicación) y contrastando pares sonoros/dakuten (`ころころ` ligero vs `ごろごろ` pesado). |
| 6 | Transición de app a inmersión nativa | El salto directo desde una app gamificada a medios nativos produce bloqueo. | Definir ruta puente explícita: base (~1,000 palabras + kana) -> **Tadoku (niveles 0–4)** -> contenido puente (**NHK Easy News**, **Satori Reader**) -> inmersión asistida con diccionario pop-up (**Yomitan** + **Mokuro** para manga). |
| 7 | Dominio real del IME japonés | Ceguera de homófonos (aceptar el primer kanji con Enter/Espacio sin verificar, ej. `交換` vs `講演`), falsa sensación de dominio por autocompletado, bloqueo ante kanji raros y errores de mora (`っ`, vocales largas `ー`). | Añadir ejercicios en `P1`/`P2`/`P5` que exijan seleccionar entre homófonos reales en contexto, practicar entrada exacta de mora doble/larga y enseñar búsqueda por radical en IME. |
| 8 | Prevención de *burnout* y avalancha en SRS (FSRS) | Subir retención deseada a `0.95` dispara exponencialmente la carga diaria; tras unos días de pausa la cola de repasos genera parálisis y abandono. | Mantener `Desired Retention = 0.90` por defecto (bajar a `0.85–0.88` en recuperación). Aplicar la regla: **detener tarjetas nuevas a `0` en cuanto exista backlog** (`1` nueva/día ≈ `10` repasos/día en estado estacionario), pasos de aprendizaje `< 1 día` (ej. `10m`), suspensión de tarjetas de bajo rendimiento (*leeches*), mazos filtrados para digerir atrasos y **cero rachas punitivas**. |

---

## 2. Restricciones estrictas de diseño UI del usuario

Estas reglas son vinculantes para cualquier cambio futuro en la interfaz (`src/screens/`, `src/ui/`, `src/themes/`, `prototipo-ui/`) y en la documentación de Shirube:

1. **Nunca añadir *taglines* descriptivos ni subtextos bajo ítems de menú:** cada elemento de navegación o acción debe mostrar únicamente su etiqueta concisa, sin subtítulos explicativos redundantes debajo.
2. **Colores planos y sólidos para superficies y texto:** evitar gradientes innecesarios, *neon glows* o sombras coloreadas salvo indicación expresa del usuario. Todas las paletas deben residir exclusivamente en `src/themes/*.json` con contrato base en `src/theme-contract.json`, cargadas mediante `src/theme.ts` y verificadas con `npm run check:themes`.
3. **Cero emojis como íconos:** no usar emojis ni pictogramas Unicode decorativos como íconos en ningún componente de interfaz, título, lista o tabla de documentación. Usar únicamente iconografía vectorial sobria del sistema cuando haga falta.
4. **Carga cognitiva mínima (TDAH) y reglas de `AGENTS.md`:**
   - Máximo un foco cognitivo y un botón primario por pantalla de acción (`Hoy` / `Estudio`), con máximo 3 jerarquías tipográficas visibles.
   - Sin minutos estimados, temporizadores ni cuentas regresivas.
   - Lecturas fonéticas y romaji limpias, sin barras `/.../` ni marcas crudas.
   - Portadas semánticas ocultas durante la recuperación activa.

---

## 3. Fuentes Verificadas

| # | Fuente | URL exacta | Fiabilidad (Admiralty / GRADE) |
| :-: | :--- | :--- | :--- |
| 1 | OJAD — Online Japanese Accent Dictionary (Univ. of Tokyo) | https://www.gavo.t.u-tokyo.ac.jp/ojad/ | A1 (Académico / Oficial) |
| 2 | Bunkacho (Agency for Cultural Affairs) — 『敬語の指針』 / 国語施策 | https://www.bunka.go.jp/seisaku/kokugo_nihongo/kokugo_shisaku/ | A1 (Oficial) |
| 3 | NPO Tadoku Supporters — Free Graded Readers | https://tadoku.org/japanese/en/free-books | A1 (Referente oficial lectura extensiva) |
| 4 | SLA Pitch Accent Production (2021) — *Accuracy and Stability in English Speakers' Production of Japanese Pitch Accent* | https://doi.org/10.1177/00238309211022376 | A2 (Empírico) |
| 5 | Yomitan Official Wiki | https://yomitan.wiki/ | B1 (Referente técnico inmersión) |
| 6 | Open Spaced Repetition — SRS Benchmark (FSRS) | https://github.com/open-spaced-repetition/srs-benchmark | A1 / GRADE Alto |
| 7 | Anki Official Manual — Deck Options / FSRS | https://docs.ankiweb.net/manual/deck-options | A1 (Documentación técnica oficial) |
