# Autoría preparada: N5.06.1–.6 — tiempo, agenda y concertación de horarios

**Estado: AUTORÍA PREPARADA NO INTEGRADA.** Borrador para revisión e integración
posterior. No es lección en runtime, no se ha añadido a `catalog.ts` y no suma
cobertura en `estado-actual.md`, aprendizaje, revisión humana, derechos, medios
ni publicación. Fecha de preparación: 2026-10-18.

Paquete JSON y guardia focal preparados en [`N5-TIEMPO-AGENDA-01`](../funcionalidades/n5-tiempo-agenda.md);
continúan estrictamente aislados del runtime y sujetos a las dependencias N5/N4
descritas más abajo.

---

## Alcance editorial y decisión de diseño

Temario canónico de referencia: [N5.06 — Tiempo, calendario y horarios](../../temario-02-n5-n4.md#N5-06):
- **N5.06.1** Horas, minutos, media hora y preguntas 何時／何分.
- **N5.06.2** Días de semana, fechas, meses, días del mes y expresiones de hoy/mañana/ayer.
- **N5.06.3** Partícula に con hora y fecha específicas: 7時に起きます (frente a adverbios relativos sin に).
- **N5.06.4** Duración con ～時間, ～分 y periodo sin に: 三時間勉強します.
- **N5.06.5** Secuencia temporal básica: ～から～まで, ～ごろ.
- **N5.06.6** Horarios de transporte, comercios, clases y turnos; disponibilidad básica y concertación.

### Delimitación honesta de cobertura (parcial evaluado vs alcance diferido)

Siguiendo las directrices del proyecto (`AGENTS.md`, `construccion-del-curso-completo.md`),
los identificadores del temario representan un índice conceptual y analítico, no una
imposición de pantallas fragmentadas. Para evitar inflar el paquete con tareas redundantes
o superficiales, se delimita con honestidad el alcance exacto de este primer lote draft:

1. **N5.06.1 (Parcial evaluado):** cubre las 12 horas del reloj, sus tres irregularidades
   fonéticas canónicas (よじ, しちじ, くじ) y la media hora con 半 (はん).
   *Alcance diferido:* los minutos (～分／～ぷん) y las preguntas interrogativas 何時／何分
   quedan diferidos a un lote complementario de precisión cronométrica.
2. **N5.06.2 (Parcial evaluado):** cubre los siete días de la semana con sufijo 曜日 (ようび)
   y el adverbio temporal relativo básico あした como modificador adverbial directo sin partícula に.
   *Alcance diferido:* las fechas completas de calendario, los doce meses (～月), los días
   particulares del mes (1日～31日) y los relativos secundarios (おととい, あさって) quedan diferidos.
3. **N5.06.3 (Completo en su núcleo gramatical):** marcación estricta de punto temporal
   numérico con partícula に (7時に) en contraste con expresiones relativas que no admiten に.
4. **N5.06.4 (Parcial evaluado):** contador de duración cuantitativa acumulada con ～時間
   (さんじかん) en posición adverbial directa sin partícula に, contrastado con la hora del reloj.
   *Alcance diferido:* la duración fraccionaria o complementaria en minutos (～分間) queda diferida.
5. **N5.06.5 (Parcial evaluado):** rango temporal de inicio y fin con partículas correlativas
   ～から y ～まで (estímulo inequívoco `9:00 - 5:00` -> respuesta `くじからごじまで`).
   *Alcance retirado/diferido:* la partícula aproximativa ～ごろ se retira formalmente de la enseñanza
   y evaluación de este lote para no comprometer el evaluador binario sin calibración previa de matices.
6. **N5.06.6 (Completo en su núcleo pragmático):** fórmulas de concertación de agenda, confirmación
   cortés afirmativa con いいです / いいですよ y declinación indirecta socialmente adecuada con ちょっと.

### Estructura mínima, cohesiva y suficiente: cuatro lecciones y ocho tareas

El paquete agrupa las 8 tareas en **cuatro lecciones de uso comunicativo** bajo la unidad didáctica
`ud.n5.time-agenda` ("Tiempo, agenda y concertación de horarios"), con trazabilidad 1 a 1 entre cada
tarea y un único objetivo observable exclusivo:

1. **`lesson.n5time.clock` (Reloj y momento puntual):**
   - Tarea 1 (`task.n5time.clock-half`): lectura y producción de hora del reloj con media hora (`N5.06.1`).
   - Tarea 2 (`task.n5time.point-ni`): anclaje de acción a un punto temporal numérico con partícula に (`N5.06.3`).
2. **`lesson.n5time.calendar` (Días de calendario y referencias relativas):**
   - Tarea 3 (`task.n5time.calendar-day`): identificación y escritura del día de la semana (`N5.06.2`).
   - Tarea 4 (`task.n5time.relative-day`): expresión de día relativo sin partícula に (`N5.06.2` / `N5.06.3`).
3. **`lesson.n5time.duration-span` (Duración e intervalos de horario):**
   - Tarea 5 (`task.n5time.duration-hours`): duración cuantitativa con ～じかん sin に (`N5.06.4`).
   - Tarea 6 (`task.n5time.span-kara-made`): rango temporal de servicio desde/hasta con ～から～まで (`N5.06.5`).
4. **`lesson.n5time.coordination` (Concertación y disponibilidad de agenda):**
   - Tarea 7 (`task.n5time.coordination-agree`): confirmación cortés de conveniencia con いいです (`N5.06.6`).
   - Tarea 8 (`task.n5time.coordination-decline`): declinación indirecta y cortés de disponibilidad con ちょっと (`N5.06.6`).

---

## Tabla verificable de trazabilidad curricular

| ID editorial | Objetivo observable | Enseñanza previa en plan | Tarea y estímulo | Respuesta escrita y modalidad | Kana requeridos / Lexema / Prerrequisitos canónicos | Variantes justificadas y rechazos contrastivos |
|---|---|---|---|---|---|---|
| **N5.06.1** | `obj.pattern.n5time.clock-half.written-structure-retrieval` | Explicación de horas 1-12, irregularidades (よじ, しちじ, くじ) y sufijo de media hora 半 (はん). Modelo 7:30 = しちじはん. | `task.n5time.clock-half`<br>Estímulo: `7:30`<br>Prompt: Escribe en hiragana la hora señalada en el horario (7:30) usando la forma con media hora. | Respuesta: `しちじはん`<br>Modalidad: `written-production`<br>Dimensión: `written-structure-retrieval` | Kana: `しちじはん`<br>Lexema: `lex.n5time.shichijihan`<br>Prerrequisitos canónicos: `obj.kana.shi.kana-decoding`, `obj.kana.chi.kana-decoding`, `obj.kana.ji.kana-decoding`, `obj.kana.ha.kana-decoding`, `obj.kana.n.kana-decoding`. | Variantes aceptadas: ninguna.<br>Rechazos contrastivos: `ななじはん` (error de lectura; 7時 se lee しちじ); cifras arábigas `7:30` (consigna exige hiragana); `しちじ` (omite media hora). |
| **N5.06.3** | `obj.pattern.n5time.point-ni.written-structure-retrieval` | Regla de la partícula に para fijar el momento puntual de una acción (7時に起きます). Contraste con expresiones sin に. | `task.n5time.point-ni`<br>Estímulo: `7:00`<br>Prompt: Responde a qué hora empieza la reunión (a las 7:00), escribiendo la hora y la partícula puntual en hiragana. | Respuesta: `しちじに`<br>Modalidad: `written-production`<br>Dimensión: `written-structure-retrieval` | Kana: `しちじに`<br>Lexema: `lex.n5time.shichijini`<br>Prerrequisitos canónicos: `obj.kana.shi.kana-decoding`, `obj.kana.chi.kana-decoding`, `obj.kana.ji.kana-decoding`, `obj.kana.ni.kana-decoding`. | Variantes aceptadas: ninguna.<br>Rechazos contrastivos: `しちじ` (error por omisión de partícula に solicitada); `あしたに` (agramatical; に no va con relativos); `ななじに` (lectura errónea). |
| **N5.06.2** | `obj.pattern.n5time.calendar-day.written-structure-retrieval` | Presentación de los siete días de la semana con sufijo 曜日 (ようび). Modelo: miércoles = すいようび. | `task.n5time.calendar-day`<br>Estímulo: `miercoles`<br>Prompt: Escribe en hiragana el día de la semana correspondiente al miércoles en el calendario. | Respuesta: `すいようび`<br>Modalidad: `written-production`<br>Dimensión: `written-structure-retrieval` | Kana: `すいようび`<br>Lexema: `lex.n5time.suiyoubi`<br>Prerrequisitos canónicos: `obj.kana.su.kana-decoding`, `obj.kana.i.kana-decoding`, `obj.kana.yo.kana-decoding`, `obj.kana.u.kana-decoding`, `obj.kana.bi.kana-decoding`. | Variantes aceptadas: ninguna.<br>Rechazos contrastivos: otros días (`げつようび`, `きんようび`); abreviaturas o kanji sin consigna (`水`); traducción al español. |
| **N5.06.2 / N5.06.3** | `obj.pattern.n5time.relative-day.written-structure-retrieval` | Regla gramatical: las referencias relativas (きょう, あした, きのう, まいにち) actúan como adverbios directos sin partícula に. | `task.n5time.relative-day`<br>Estímulo: `manana`<br>Prompt: Escribe en hiragana la referencia temporal para 'mañana', sin añadir ninguna partícula. | Respuesta: `あした`<br>Modalidad: `written-production`<br>Dimensión: `written-structure-retrieval` | Kana: `あした`<br>Lexema: `lex.n5time.ashita`<br>Prerrequisitos canónicos: `obj.kana.a.kana-decoding`, `obj.kana.shi.kana-decoding`, `obj.kana.ta.kana-decoding`. | Variantes aceptadas: ninguna.<br>Rechazos contrastivos: `あしたに` (error crítico: añadir に a un adverbio temporal relativo); `きのう` o `きょう` (contradicción semántica con el estímulo). |
| **N5.06.4** | `obj.pattern.n5time.duration-hours.written-structure-retrieval` | Explicación del contador de duración ～時間 (じかん). Contraste sistemático entre hora de reloj (さんじ = 3:00) y duración (さんじかん = 3 horas sin に). | `task.n5time.duration-hours`<br>Estímulo: `3 horas`<br>Prompt: Escribe en hiragana la duración de estudio (3 horas), usando el contador de duración sin partícula. | Respuesta: `さんじかん`<br>Modalidad: `written-production`<br>Dimensión: `written-structure-retrieval` | Kana: `さんじかん`<br>Lexema: `lex.n5time.sanjikan`<br>Prerrequisitos canónicos: `obj.kana.sa.kana-decoding`, `obj.kana.n.kana-decoding`, `obj.kana.ji.kana-decoding`, `obj.kana.ka.kana-decoding`. | Variantes aceptadas: ninguna.<br>Rechazos contrastivos: `さんじ` (confunde duración con hora del reloj); `さんじかんに` (error sintáctico al colocar に tras duración cuantitativa). |
| **N5.06.5** | `obj.pattern.n5time.span-kara-made.written-structure-retrieval` | Delimitación de horario comercial/clase con から (desde) y まで (hasta). Lectura de 9時 como くじ y 5時 como ごじ. Estímulo unívoco 9:00 - 5:00. | `task.n5time.span-kara-made`<br>Estímulo: `9:00 - 5:00`<br>Prompt: Escribe en hiragana el horario de atención: 'desde las 9 hasta las 5', usando から y まで. | Respuesta: `くじからごじまで`<br>Modalidad: `written-production`<br>Dimensión: `written-structure-retrieval` | Kana: `くじからごじまで`<br>Lexema: `lex.n5time.kujikaragojimade`<br>Prerrequisitos canónicos: `obj.kana.ku.kana-decoding`, `obj.kana.ji.kana-decoding`, `obj.kana.ka.kana-decoding`, `obj.kana.ra.kana-decoding`, `obj.kana.go.kana-decoding`, `obj.kana.ma.kana-decoding`, `obj.kana.de.kana-decoding`. | Variantes aceptadas: ninguna.<br>Rechazos contrastivos: `きゅうじから` (lectura incorrecta de 9時); omisión de から o まで; confusión con origen/destino espacial (N5.09). |
| **N5.06.6** | `obj.pattern.n5time.coordination-agree.written-structure-retrieval` | Fórmulas de concertación: propuesta con ～はどうですか y respuesta afirmativa de conformidad y disponibilidad con いいです / いいですよ. | `task.n5time.coordination-agree`<br>Estímulo: `さんじはどうですか。`<br>Prompt: Te proponen las 3:00 para la cita y te resulta conveniente. Confirma tu acuerdo con la expresión cortés estándar. | Respuesta: `いいです`<br>Modalidad: `written-production`<br>Dimensión: `written-structure-retrieval` | Kana: `いいです`<br>Lexema: `lex.n5time.iidesu`<br>Prerrequisitos canónicos: `obj.kana.i.kana-decoding`, `obj.kana.de.kana-decoding`, `obj.kana.su.kana-decoding`, `obj.kana.yo.kana-decoding`. | Variantes aceptadas: `いいですよ` (partícula interpersonal よ documentada en Irodori L9-17).<br>Rechazos contrastivos: `だめです` (contradice la disponibilidad); `うん` (registro informal inadecuado); respuestas descontextualizadas. |
| **N5.06.6** | `obj.pattern.n5time.coordination-decline.written-structure-retrieval` | Pragmática de cortesía: evitar la negativa tajante; responder con elemento focalizado seguido de ちょっと (ej. すいようびはちょっと). | `task.n5time.coordination-decline`<br>Estímulo: `すいようびはどうですか。`<br>Prompt: Te proponen reunirse el miércoles, pero ese día no puedes. Expresa tu indisponibilidad de forma cortés e indirecta. | Respuesta: `すいようびはちょっと`<br>Modalidad: `written-production`<br>Dimensión: `written-structure-retrieval` | Kana: `すいようびはちょっと`<br>Lexema: `lex.n5time.chotto`<br>Prerrequisitos canónicos: `obj.kana.su.kana-decoding`, `obj.kana.i.kana-decoding`, `obj.kana.yo.kana-decoding`, `obj.kana.u.kana-decoding`, `obj.kana.bi.kana-decoding`, `obj.kana.ha.kana-decoding`, `obj.kana.cho.kana-decoding`, `obj.pattern.f07.sokuon.kana-structure-retrieval`, `obj.kana.to.kana-decoding`. | Variantes aceptadas: `ちょっと` (forma elíptica cortés suficiente).<br>Rechazos contrastivos: `だめ` o `いやです` (rechazo descortés inapropiado en japonés cotidiano); `いいです` (contradice el impedimento de agenda). |

---

## Contratos del paquete y evaluador runtime

El catálogo compartido (`catalog.ts`, `response-contract.ts`) estipula:
- Cada tarea observa un único objetivo explícito (`Task.objectiveId`).
- `Task.kind: 'short-answer'` es compatible con la dimensión `written-structure-retrieval` y modalidad `written-production`.
- `responseSpec` es `{ language: 'ja', system: 'hiragana', input: 'keyboard' }`.
- El evaluador runtime de `short-answer` opera de manera binaria estricta contra `Task.acceptedAnswers` (igual a `[Task.answer, ...Task.acceptedVariants]`).
- Los caracteres kanji se preservan exclusivamente en los ejemplos ilustrativos y explicaciones gramaticales para ofrecer contexto ortográfico japonés real; la recuperación independiente evaluada se realiza 100% en hiragana.

---

## Prerrequisitos y dependencias de integración

El borrador resuelve y vincula formalmente los **prerrequisitos canónicos reales de decodificación kana** leídos de los lotes de Fundamentos (`fundamentals-batch.json`, `kana-extension.json`, `yoon-batch.json`, `f07-batch.json` y `catalog.ts`):

1. **Prerrequisitos canónicos por objetivo:**
   - Se eliminaron los arrays vacíos de placeholder `prerequisites: []`.
   - Cada uno de los 8 objetivos declara sus dependencias directas con `{ objectiveId, modality: 'reading', relation: 'independent-recall', reason }`.
   - La unión de todos los kana evaluados en producción escrita (`written-production`) contiene exactamente 23 caracteres únicos: `あいうかくごさしじすたちっでとにはびまょよらん`.
2. **Dependencias de integración (`integrationDependencies`):**
   - **`F.03` (Hiragana básico):** 17 objetivos canónicos (`obj.kana.a`, `i`, `u`, `ka`, `ku`, `sa`, `shi`, `su`, `ta`, `chi`, `to`, `ni`, `ha`, `ma`, `yo`, `ra`, `n`).
   - **`F.05` (Dakuten):** 4 objetivos canónicos (`obj.kana.go`, `ji`, `de`, `bi`).
   - **`F.07/F.09` (Yōon y Sokuon):** 2 objetivos canónicos (`obj.kana.cho.kana-decoding` para ちょ y `obj.pattern.f07.sokuon.kana-structure-retrieval` para っ).
   - **`N5.01/N5.02`:** fórmulas dialógicas de cortesía (はい, いいえ, すみません) para ambientar los diálogos.
   - **`N5.07.1–.3` y `N5.08.1–.5`:** verbos rutinarios (起きます, 寝ます, 勉強します) usados en ejemplos sin acreditar ni evaluar flexión verbal.
   - **`N4.01`:** formas cortas verbales aisladas e independientes.
3. **Guardia contra integración vacía:**
   - La guardia focal automatizada `scripts/check-n5-time-agenda-batch.mjs` verifica que ningún objetivo tenga prerrequisitos vacíos y que todos los IDs canónicos existan en el catálogo base.

---

## Fuentes primarias, procedencia y límites de derechos

| Fuente primaria | Localizador / Folio exacto | Evidencia que sustenta | Límite de derechos y uso |
|---|---|---|---|
| [Temario-02](../../temario-02-n5-n4.md#N5-06) | Capítulo `N5.06`, apartados `.1` a `.6` | Define el alcance temático analítico del curso Shirube. | Contenido propio del proyecto; licencia formal pendiente. |
| [IRODORI Starter (入門) Grammar Notes](https://www.irodori.jpf.go.jp/assets/data/Grammar_all.pdf) | PDF p. 26 = L9-16 (notas 1, 2, 3)<br>PDF p. 27 = L9-17 | Respalda el patrón puntual con に, el intervalo から/まで, y la concertación con いいです / ちょっと…. La nota 2 sobre ごろ se consultó como contraste gramatical; ごろ queda excluido de la evaluación de este lote. | Fuente lingüística de consulta oficial JPF. No se copian ilustraciones, ejercicios ni audios protegidos. |
| [Marugoto Starter A1 Wordbook](https://marugoto.jpf.go.jp/assets/docs/download/starter_a/MarugotoStarterWordbook_EN.pdf) | PDF p. 76 (semana y relativos)<br>PDF p. 77 (meses)<br>PDF p. 78 (horas y media hora) | Inventario léxico de días de la semana, adverbio relativo あした, horas 1-12, irregularidades (よじ, しちじ, くじ) y media hora. | Vocabulario de referencia estándar JPF. Modelos y estímulos redactados originalmente para Shirube. |
| [IRODORI Elementary 1 (初級1) Textbook (Y_all.pdf)](https://www.irodori.jpf.go.jp/assets/data/elementary01/pdf/Y_all.pdf) | Lección 7 (pp. 98–110, Can-do 20–21: "道に迷ってちょっと遅れます") | Sustenta el uso del contador y sustantivo 時間 para la gestión de tiempo de citas (待ち合わせの時間, 6時はどうですか？), y el contraste adverbial de duración sin partícula に frente al punto temporal con に. | Referencia didáctica oficial JPF. Sin reutilización de ejercicios de terceros. |

---

## Verificación focal y cierre

- **Guardia ejecutada:** `node scripts/check-n5-time-agenda-batch.mjs`.
  - Resultado: salida con código 0, validando:
    1. Estructura de 1 unidad, 4 lecciones, 8 tareas, 8 objetivos, 8 ítems, 8 lexemas y 4 fuentes.
    2. Correspondencia exacta entre `plan.steps.introducedObjectiveIds` y las tareas de la lección.
    3. Unión real estricta de 23 caracteres kana en `modalityRequirements['written-production'].kana`.
    4. Vinculación canónica real de 23 prerrequisitos kana en objetivos y dependencias de integración, bloqueando placeholders vacíos.
    5. Estímulo inequívoco `9:00 - 5:00` para N5.06.5.
  - **4 Comprobaciones negativas superadas:**
    1. Rechazo automático de plan de enseñanza que omita objetivos de tareas de su lección.
    2. Rechazo automático de lista de kana incompleta en `written-production`.
    3. Rechazo automático de prerrequisitos vacíos en objetivos.
    4. Rechazo automático de estímulo ambiguo 24h (`9:00 - 17:00`) frente a `ごじ`.
- **Git diff verificado:** `git diff --check` ejecutado sobre las rutas exclusivas del paquete, sin advertencias de formato, espacios en blanco ni conflictos de checkout.
- **Estado final:** paquete completo en draft aislado, listo para revisión editorial previa a su integración en el catálogo runtime de Shirube.
