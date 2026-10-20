# N5-TIEMPO-AGENDA-01 — tiempo, calendario, duración y concertación de horarios

- **Estados (2026-10-18):** fuente y runtime en preview `draft`, alcance parcial declarado para `N5.06.1–.6`: 4 lecciones fuente/8 tareas y una review de unidad generada, 5 lecciones runtime. Las prácticas ocupan 148–151 y `review.unit.ud.n5.time-agenda` el índice 153; minutos, fechas completas y ごろ diferidos. QA Chromium curricular previa sintética cubrió 7:30, に puntual frente a duración, さんじかん e intervalo から/まで con persistencia; no es aprendizaje humano ni IME físico, ni cobertura oficial JLPT. Guardias, `build:ui` y `build` pasan; PERF-01 mide 196.932/204.800 bytes gzip (7.868 de margen). Revisión humana, licencias, medios y 5 portadas propias (`pending-selection`) pendientes; publicación sigue pendiente.
- **Contrato:** una unidad didáctica draft (`ud.n5.time-agenda`) que reúne cuatro
  lecciones fuente de uso comunicativo (`lesson.n5time.clock`, `lesson.n5time.calendar`,
  `lesson.n5time.duration-span`, `lesson.n5time.coordination`), cuatro planes de enseñanza
  previa estructurados y ocho tareas independientes `short-answer` por teclado con respuesta
  estricta en hiragana (`ja/hiragana/keyboard`). Ocho objetivos observables con dimensión
  `written-structure-retrieval` y modalidad `written-production`. El contrato binario exige
  que `acceptedAnswers` coincida con `[answer, ...acceptedVariants]` y que cada tarea
  observe un único objetivo exclusivo.
  El generador añade `review.unit.ud.n5.time-agenda` al runtime sin alterar IDs fuente.
- **Delimitación de alcance honesto (parcial vs diferido):**
  - `N5.06.1` (parcial): cubre horas 1-12, lecturas irregulares (よじ, しちじ, くじ) y media hora con 半 (はん). Minutos (～分／～ぷん) y preguntas何時／何分 quedan formalmente diferidos a lote complementario.
  - `N5.06.2` (parcial): cubre los siete días de la semana (曜日) y el adverbio relativo básico あした sin partícula に. Fechas completas, meses (～月), días del mes (1日～31日) y calendario extendido quedan diferidos.
  - `N5.06.3` (completo para el núcleo temporal): marcación de punto temporal con partícula に (7時に) en contraste con adverbios relativos directos sin に.
  - `N5.06.4` (parcial): duración cuantitativa en horas con ～時間 (さんじかん) sin partícula に. Duración en minutos (～分間) queda diferida.
  - `N5.06.5` (parcial): delimitación de intervalo de servicio con ～から～まで (estímulo inequívoco `9:00 - 5:00` -> `くじからごじまで`). La aproximación horaria con ～ごろ queda retirada de la enseñanza y evaluación de este lote, reservada para lote de matices temporales.
  - `N5.06.6` (núcleo comunicativo): concertación horaria, conformidad cortés con いいです / いいですよ y rechazo indirecto con ちょっと.
- **Fuente responsable:** `src/course/n5-time-agenda-batch.json`. El inventario, los ítems
  patrón, las preguntas, los modelos, las variantes aceptadas y los estímulos pertenecen
  exclusivamente al archivo del paquete, no a componentes de UI, vistas ni controladores.
  Entrada/salida: contexto observable + respuesta corta tecleada en hiragana normalizada.
  Las respuestas no admiten equivalentes en caracteres latinos ni cifras arábigas cuando la
  consigna requiere explícitamente hiragana. Los kanji se preservan exclusivamente en los
  ejemplos y explicaciones para anclar la ortografía cotidiana, sin evaluarse.
- **Reglas y fuentes primarias con localizadores exactos:**
  - *Shirube, temario N5–N4*: [temario-02-n5-n4.md#N5-06](../../temario-02-n5-n4.md#N5-06),
    define el alcance analítico de `N5.06.1` a `N5.06.6`.
  - *The Japan Foundation, IRODORI Starter (入門), Grammar Notes (Grammar_all.pdf)*:
    [Grammar_all.pdf](https://www.irodori.jpf.go.jp/assets/data/Grammar_all.pdf), PDF p. 26 =
    Lección 9-16 (nota 1: に puntual con hora, ej. 7時に起きます; nota 2: ごろ aproximativo sin に,
    consultada como contraste gramatical y excluida de evaluación en este paquete; nota 3: intervalo
    から y まで, ej. 12時から1時まで) y PDF p. 27 = Lección 9-17 (acuerdo sobre día y hora con いいです /
    いいですよ, y declinación cortés indirecta con ちょっと…).
  - *The Japan Foundation, Marugoto Starter A1, Wordbook*:
    [MarugotoStarterWordbook_EN.pdf](https://marugoto.jpf.go.jp/assets/docs/download/starter_a/MarugotoStarterWordbook_EN.pdf),
    PDF p. 76 (días de semana げつようび〜にちようび y relativos おととい, きのう, きょう, あした, あさって, まいにち),
    p. 77 (meses 1〜12月 y semanas relativas), p. 78 (horas 1〜12, lecturas irregulares よじ, しちじ, くじ,
    media hora ～はん, minutos y pregunta なんじ).
  - *The Japan Foundation, IRODORI Elementary 1 (初級1), Textbook (Y_all.pdf)*:
    [Y_all.pdf](https://www.irodori.jpf.go.jp/assets/data/elementary01/pdf/Y_all.pdf), Lección 7 (pp. 98–110,
    Can-do 20–21): acuerdo y consulta de horarios de encuentro (待ち合わせの時間、6時はどうですか？), uso del
    sustantivo y contador 時間 para gestión de agenda, y distinción sistemática entre hora puntual con に y
    construcciones de duración/adverbiales directas sin partícula に.
- **Mapeo ejecutable de prerrequisitos de integración:**
  - Los 8 objetivos observables declaran formalmente sus prerrequisitos canónicos de decodificación kana (`obj.kana.*.kana-decoding` y `obj.pattern.f07.sokuon.kana-structure-retrieval`):
    - `obj.pattern.n5time.clock-half.written-structure-retrieval`: `obj.kana.shi.kana-decoding`, `obj.kana.chi.kana-decoding`, `obj.kana.ji.kana-decoding`, `obj.kana.ha.kana-decoding`, `obj.kana.n.kana-decoding`.
    - `obj.pattern.n5time.point-ni.written-structure-retrieval`: `obj.kana.shi.kana-decoding`, `obj.kana.chi.kana-decoding`, `obj.kana.ji.kana-decoding`, `obj.kana.ni.kana-decoding`.
    - `obj.pattern.n5time.calendar-day.written-structure-retrieval`: `obj.kana.su.kana-decoding`, `obj.kana.i.kana-decoding`, `obj.kana.yo.kana-decoding`, `obj.kana.u.kana-decoding`, `obj.kana.bi.kana-decoding`.
    - `obj.pattern.n5time.relative-day.written-structure-retrieval`: `obj.kana.a.kana-decoding`, `obj.kana.shi.kana-decoding`, `obj.kana.ta.kana-decoding`.
    - `obj.pattern.n5time.duration-hours.written-structure-retrieval`: `obj.kana.sa.kana-decoding`, `obj.kana.n.kana-decoding`, `obj.kana.ji.kana-decoding`, `obj.kana.ka.kana-decoding`.
    - `obj.pattern.n5time.span-kara-made.written-structure-retrieval`: `obj.kana.ku.kana-decoding`, `obj.kana.ji.kana-decoding`, `obj.kana.ka.kana-decoding`, `obj.kana.ra.kana-decoding`, `obj.kana.go.kana-decoding`, `obj.kana.ma.kana-decoding`, `obj.kana.de.kana-decoding`.
    - `obj.pattern.n5time.coordination-agree.written-structure-retrieval`: `obj.kana.i.kana-decoding`, `obj.kana.de.kana-decoding`, `obj.kana.su.kana-decoding`, `obj.kana.yo.kana-decoding`.
    - `obj.pattern.n5time.coordination-decline.written-structure-retrieval`: `obj.kana.su.kana-decoding`, `obj.kana.i.kana-decoding`, `obj.kana.yo.kana-decoding`, `obj.kana.u.kana-decoding`, `obj.kana.bi.kana-decoding`, `obj.kana.ha.kana-decoding`, `obj.kana.cho.kana-decoding`, `obj.pattern.f07.sokuon.kana-structure-retrieval`, `obj.kana.to.kana-decoding`.
  - La unión exacta de kana requeridos para `written-production` consta de 23 caracteres: `あいうかくごさしじすたちっでとにはびまょよらん`.
  - Las dependencias de integración `integrationDependencies` agrupan estos IDs en F.03 (hiragana básico), F.05 (dakuten) y F.07/F.09 (yōon y sokuon).
- **Archivos y consumidores:**
  - Archivo fuente: `src/course/n5-time-agenda-batch.json`.
  - Script de validación focal: `scripts/check-n5-time-agenda-batch.mjs`.
  - Documento de diseño y plan: `docs/plan-curso-final/lote-n5-tiempo-agenda.md`.
  - Consumidores: generador de metadatos síncronos, `n5-small-batches.ts`, generador de payloads/índices y guardias focales e integración. Respuestas y enseñanza van en payload diferido; gates y prerrequisitos permanecen síncronos.
- **Cómo modificar:**
  - Editar inventario, patrones, explicaciones previas, tareas o variantes en `n5-time-agenda-batch.json`.
  - Mantener sincronizadas las referencias de `itemId`, `objectiveId`, `lexemeId` y `sourceRef`.
  - Ejecutar `npm run check:n5-time-agenda`, `npm run check:n5-small-integration`, `npm run check:lesson-payloads`, `npm run check:course-route`, `npm run check:eligibility` y `npm run check:reviews` en una entrega integrada.
- **Efecto en datos anteriores:**
  - Append-only después del prefijo N4 de 144 lecciones; no cambia IDs antiguos ni Session v1, y no altera intentos o presentaciones anteriores.
- **Comprobaciones y evidencia:**
  - `node scripts/check-n5-time-agenda-batch.mjs` verifica 1 unidad didáctica, 4 lecciones,
    8 tareas, 8 objetivos, 8 ítems, 8 lexemas, 4 fuentes primarias, 23 prerrequisitos canónicos y 4 comprobaciones negativas automatizadas (rechazo de plan con omisión de tareas, rechazo de kana incompleto en modalidad escrita, bloqueo de prerrequisitos vacíos y rechazo de estímulo ambiguo).
  - Mapa fuente→catálogo→payload, SHA-256, paridad y orden append-only: [evidencia](../../output/verification/n5-numbers-time-agenda-20261018/catalog-map.json). Recuento runtime conciliado: 144 previas + 8 lecciones fuente + 2 reviews generadas = 154; no hay dos lecciones concurrentes ajenas a estos lotes. [Medición PERF-01](../../output/verification/n5-bundle-compaction-20261018/budget-manifest.json).
- **Límites y siguiente acción:**
  - Revisión lingüística humana japonesa pendiente (`japaneseReview: "pending"`).
  - Revisión formal de derechos de fuentes primarias pendiente (`sourceLicenseReview: "pending"`).
  - Portada única de la unidad y cada lección en `pending-selection`, explicada en `cover-plan.json`; derechos y revisión humana pendientes, sin relleno.
  - QA Chromium: [reporte](../../output/playwright/n5-numbers-time-agenda-20261018/report.json). No se recorrieron las otras lecciones ni se afirma IME físico.
