# N4-01 — Paquete didáctico integrado de formas cortas verbales

**Estado:** integrado como paquete didáctico usable runtime en `ud.n4.short-forms.verbs` (unidad 50). Lecciones `lesson.n4sf.nonpast`, `lesson.n4sf.past` y repaso unitario `review.unit.ud.n4.short-forms.verbs` (índices 141..143 de `catalog.lessons`). Creado el 2026-10-17; integrado y verificado el 2026-10-18.

Plan editorial y decisiones de alcance: [lote N4 formas cortas](../plan-curso-final/lote-n4-formas-cortas.md).
Puente de dependencias relacionado: [puente N4–N3](../plan-curso-final/puente-n4-n3.md).

## Contrato, arquitectura e integración runtime

- **Fuente canónica editable:** [`src/course/n4-short-forms-batch.json`](../../src/course/n4-short-forms-batch.json).
- **Metadatos sincronizados de catálogo:** [`src/course/n4-catalog-metadata.json`](../../src/course/n4-catalog-metadata.json), generados por `scripts/generate-n4-catalog-metadata.mjs`.
- **Adaptador de lote:** [`src/course/n4-short-forms-batch.ts`](../../src/course/n4-short-forms-batch.ts).
- **Planes de enseñanza:** [`src/course/n4-short-forms-teaching.ts`](../../src/course/n4-short-forms-teaching.ts).
- **Payloads diferidos verificados:** [`src/course/lesson-payloads/lesson.n4sf.nonpast.json`](../../src/course/lesson-payloads/lesson.n4sf.nonpast.json) y [`src/course/lesson-payloads/lesson.n4sf.past.json`](../../src/course/lesson-payloads/lesson.n4sf.past.json), con hashes SHA-256 en `src/course/lesson-payloads/index.json`.
- **Guardia focal determinista:** [`scripts/check-n4-short-forms-batch.mjs`](../../scripts/check-n4-short-forms-batch.mjs), ejecutable mediante `npm run check:n4`. Comprueba integridad del lote fuente, correspondencia exacta de metadatos, paridad de payloads SHA-256, preservación del catálogo append-only (índices 0..140 intactos, prefijo histórico 110) y evaluación de elegibilidad tanto en sesión vacía (bloqueada) como en fixture sintético (elegible con 0 prerrequisitos pendientes).
- **Alcance estricto N4.01.1–.2:** cuatro tareas escritas, cada una ligada a un ítem y a un único `objectiveId`. Utilizan el contrato vigente `short-answer` con dimensión `written-structure-retrieval`, modalidad `written-production` y especificación `ja/hiragana/keyboard`. Se excluye explícitamente cualquier expansión hacia N4.01.3–.6, modalidades de lectura, escritura manual, escucha o habla.
- **Transformaciones implementadas:**
  - N4.01.1 (no pasado): のみます → のむ (afirmativa), たべません → たべない (negativa).
  - N4.01.2 (pasado): いきました → いった (afirmativa excepcional con sokuon N5.08.5), しませんでした → しなかった (negativa irregular de する).
- **Preservación contractual:**
  - Session v1 preservada sin mutaciones ni cambios de esquema.
  - Append-only estricto: lecciones 0..140 del catálogo preservadas en su orden y contenido exactos; lecciones 141, 142 y 143 añadidas al final.
  - Portadas: 3 registros añadidos a `cover-plan.json` con estado `pending-selection` (`pending.unit.ud-n4-short-forms-verbs`, `pending.lesson.lesson-n4sf-nonpast`, `pending.lesson.lesson-n4sf.past`). Sin portadas ni imágenes de relleno.

## Matriz de correspondencia por ID

| ID Objetivo | Parte Editorial | Tarea / ID | Estímulo → Respuesta | Modalidad y Dimensión | Kana requeridos / Lexema | Prerrequisitos exactos | Enseñanza previa comprobable | Fuentes primarias |
|---|---|---|---|---|---|---|---|---|
| `obj.pattern.n4sf.nomu.written-structure-retrieval` | N4.01.1 | `task.n4sf.nomu.nonpast-positive` | のみます → `のむ` | `written-production` / `written-structure-retrieval` (`ja/hiragana/keyboard`) | `の`, `み`, `ま`, `す`, `む` / のむ (`pattern.n4sf.nomu`) | `obj.kana.no.kana-decoding`, `obj.kana.mi.kana-decoding`, `obj.kana.ma.kana-decoding`, `obj.kana.su.kana-decoding`, `obj.kana.mu.kana-decoding`, `obj.n5.verb.affirmative.nomu`, `obj.n5.verb.dictionary.nomu` | `teaching.lesson.n4sf.nonpast.step1`: cuadro comparativo de formas cortas de no pasado, derivación de godan u-final (`のみます → のむ`) | Irodori Starter L12 / Irodori Elem 1 L01 / Genki I Cap 8 |
| `obj.pattern.n4sf.taberu.written-structure-retrieval` | N4.01.1 | `task.n4sf.taberu.nonpast-negative` | たべません → `たべない` | `written-production` / `written-structure-retrieval` (`ja/hiragana/keyboard`) | `た`, `べ`, `ま`, `せ`, `ん`, `な`, `い` / たべる (`pattern.n4sf.taberu`) | `obj.kana.ta.kana-decoding`, `obj.kana.be.kana-decoding`, `obj.kana.se.kana-decoding`, `obj.kana.n.kana-decoding`, `obj.kana.na.kana-decoding`, `obj.kana.i.kana-decoding`, `obj.n5.verb.negative.taberu`, `obj.form.nai.taberu.writing` | `teaching.lesson.n4sf.nonpast.step1`: derivación de forma nai para ichidan (`たべません → たべない`) | Irodori Starter L12 / Irodori Elem 1 L01 / Genki I Cap 8 |
| `obj.pattern.n4sf.iku.written-structure-retrieval` | N4.01.2 | `task.n4sf.iku.past-positive` | いきました → `いった` | `written-production` / `written-structure-retrieval` (`ja/hiragana/keyboard`) | `い`, `き`, `ま`, `し`, `た`, `っ` / いく (`pattern.n4sf.iku`) | `obj.kana.i.kana-decoding`, `obj.kana.ki.kana-decoding`, `obj.kana.ma.kana-decoding`, `obj.kana.shi.kana-decoding`, `obj.kana.ta.kana-decoding`, `obj.pattern.f07.sokuon.kana-structure-retrieval`, `obj.n5.verb.past.iku`, `obj.form.ta.iku.writing` | `teaching.lesson.n4sf.past.step1`: explicación explícita de la excepción fonológica de geminación (sokuon) `いきました → いった` frente a la regla general de terminación en -ku | Irodori Starter L17 / Irodori Elem 1 L01 / Genki I Cap 8–9 |
| `obj.pattern.n4sf.suru.written-structure-retrieval` | N4.01.2 | `task.n4sf.suru.past-negative` | しませんでした → `しなかった` | `written-production` / `written-structure-retrieval` (`ja/hiragana/keyboard`) | `し`, `ま`, `せ`, `ん`, `で`, `た`, `な`, `か`, `っ` / する (`pattern.n4sf.suru`) | `obj.kana.shi.kana-decoding`, `obj.kana.ma.kana-decoding`, `obj.kana.se.kana-decoding`, `obj.kana.n.kana-decoding`, `obj.kana.de.kana-decoding`, `obj.kana.ta.kana-decoding`, `obj.kana.na.kana-decoding`, `obj.kana.ka.kana-decoding`, `obj.pattern.f07.sokuon.kana-structure-retrieval`, `obj.n5.verb.past-negative.suru`, `obj.form.nai.suru.writing` | `teaching.lesson.n4sf.past.step1`: flexión irregular de pasado negativo del verbo する (`しませんでした → しなかった`) | Irodori Starter L17 / Irodori Elem 1 L01 / Genki I Cap 8–9 |

## Presupuesto de carga y rendimiento medido (PERF-01)

- **Presupuesto límite de bundle inicial:** $\le 200\text{ KiB}$ gzip (JS + CSS de entrada).
- **Medición trazable del checkout actual (2026-10-18, America/Lima):** `npm run build:ui` y `npm run build` terminaron con código 0. Sobre el `dist` emitido por el segundo comando, la suma gzip de los archivos de entrada JS/CSS y sus imports del manifest fue **203.736 bytes = 198,9609375 KiB**; margen **1.064 bytes** respecto a 204.800 bytes. La salida `check-budget` redondea a **199,0 KiB / 200 KiB**. Esta medición reemplaza la cifra histórica de 199,00 KiB cuyos artefactos N4 no estaban identificados.
- **Artefactos reproducibles:** [`build-ui.log`](../../output/verification/n4-shortforms-final-20261018/build-ui.log), [`build.log`](../../output/verification/n4-shortforms-final-20261018/build.log), códigos de salida, hora, [`measurement.json`](../../output/verification/n4-shortforms-final-20261018/measurement.json), [`vite-manifest.json`](../../output/verification/n4-shortforms-final-20261018/vite-manifest.json) y [`dist.sha256`](../../output/verification/n4-shortforms-final-20261018/dist.sha256). Los hashes corresponden al `dist` final después de `npm run build`.
- **Estrategia de contención:** los contenidos de las lecciones N4 (ítems, tareas detalladas, consignas y planes de enseñanza) se cargan de forma diferida vía `loadLessonPayload` desde archivos JSON independientes, manteniendo en la entrada síncrona únicamente los metadatos compactos de orden, requisitos y referencias de catálogo.

## Verificación en Chromium (QA)

- **Fecha de ejecución:** 2026-10-18 (America/Lima).
- **Entorno:** T3 Chromium, sesión Incognito, servidor Vite en `http://127.0.0.1:5173/`.
- **Reporte completo:** [`output/playwright/n4-short-forms/report.json`](../../output/playwright/n4-short-forms/report.json).
- **Perfil sintético de elegibilidad técnica:** `QA sintética N4 formas cortas · fixture aislado 2026-10-18` (ID `72bea3cb-59b0-47b1-a8d8-a1144e8145c3`).
  - Sesión vacía inicial: bloqueada correctamente (`lesson.n4sf.nonpast` faltan 15 prerrequisitos; `lesson.n4sf.past` faltan 16).
  - Fixture con 30 prerrequisitos transitivos satisfechos: ambas lecciones resultan elegibles (`missing: 0`).
- **Casos ejecutados:**
  1. **Caso representativo (N4.01.1 `lesson.n4sf.nonpast`):**
     - Carga de plan de enseñanza: paso didáctico con ejemplos `のみます → のむ` y `たべません → たべない`.
     - Apertura y cierre del diálogo de Ayuda sin consultar pistas: `helpUsed` marcado en `true`.
     - Tarea 1 (`task.n4sf.nomu.nonpast-positive`): respuesta asistida `のむ` (`assisted: true`, outcome `correct`, no computado como recuerdo independiente).
     - Tarea 2 (`task.n4sf.taberu.nonpast-negative`): respuesta independiente `たべない` (`assisted: false`, outcome `correct`, computado como recuerdo independiente).
  2. **Caso límite (N4.01.2 `lesson.n4sf.past`):**
     - Excepción fonológica de geminación (sokuon): `task.n4sf.iku.past-positive` (`いきました → いった`, outcome `correct`, independiente).
     - Pasado negativo irregular: `task.n4sf.suru.past-negative` (`しませんでした → しなかった`, outcome `correct`, independiente).
- **Persistencia y recuperación:** estado de sesión decodificado con `sessionApi.decodeSession`, validado con contrato Session v1, guardado con `profileStore.saveProfileState` y exportado con `profileStore.exportRawRecovery` (42.852 bytes).

## Declaración de límites y revisiones pendientes

1. **Distinción de datos:** los intentos del fixture sintético validan exclusivamente la satisfacción técnica de prerrequisitos y no constituyen aprendizaje humano ni dominio del estudiante.
2. **Entrada de texto:** la entrada automatizada valida la evaluación de cadenas kana normalizadas; no sustituye la interacción con un IME físico del sistema operativo.
3. **Estado del contenido:** paquete didáctico usable runtime en preview; build y guardia focal comprobados. Quedan explícitamente pendientes:
   - Revisión lingüística japonesa completa por hablante nativo.
   - Revisión de derechos de autor y licencias de fuentes de consulta (Irodori / Genki).
   - Portadas finales ilustradas (actualmente registradas como `pending-selection` en `cover-plan.json` sin portadas de relleno).
   - Aprobación formal de publicación del curso.
4. **Alcance de esta comprobación:** no se repitió Chromium ni la batería de guardias ya pasada en la integración N4. Las autorías aisladas N5.05/N5.06 y N2 en `output/workspaces/` no forman parte de este artefacto ni entran al runtime por esta medición.
