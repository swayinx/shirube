# N5.09.1–.6 + N5.10.1 — matriz de implementación parcial

**Fecha:** 2026-10-18 (America/Lima). **Estado:** integración técnica draft/preview; revisión japonesa, derechos, medios y publicación pendientes. El preflight previo identificó faltantes de léxico y joins; esta corrección autoró contenido mínimo en vez de tratar esos faltantes como bloqueo.

## Matriz ID → objetivo → enseñanza → tarea

| ID | Contrato observable | Enseñanza y contenido | Tarea, respuesta y modalidad | Prerrequisitos / estado |
|---|---|---|---|---|
| N5.09.1 | Distinguir を como objeto en una frase de lectura. | Modelo `ほんをよみます`; consigna glosa `ほん` = libro, `よみます` = leer. Estas dos formas son apoyo de consigna, no nuevos lexemas evaluados. | `task.n5journey.object-wo`, una respuesta `を`; producción escrita hiragana por teclado. | Decodificación kana del estímulo por objetivos canónicos. Parcial: no evalúa léxico ni frase completa. |
| N5.09.2 | Marcar destino de いきます con に. | Escena propia `がっこう` (escuela), `いきます` (ir); se explica que へ también puede expresar dirección. | `task.n5journey.destination-ni`, respuesta estricta `に`; producción escrita/teclado. | Kana canónicos del estímulo. Parcial: へ se excluye de acceptedAnswers, no hay tarea de contraste. |
| N5.09.3 | Recuperar origen espacial から y límite espacial まで como dos objetivos. | `えき` (estación) → `がっこう` (escuela); se presentan ambos usos como espaciales y se contrastan con ejemplos temporales N5.06 sin heredar sus objetivos. | `task.n5journey.spatial-origin` → `から`; `task.n5journey.spatial-limit` → `まで`; respuestas separadas, hiragana por teclado. | Gates kana por estímulo. Dos objetivos distintos. Integrados parcialmente. |
| N5.09.4 | Marcar un medio de transporte. | `でんしゃ` (tren), modelo `でんしゃでがっこうへいきます`; se explica medio で. | `task.n5journey.transport`, respuesta `で`; hiragana por teclado. | Kana canónicos. Parcial: un único medio; ruta を excluida. |
| N5.09.5 | Contrastar destino/medio/origen/límite en nuevos contextos. | La enseñanza explica las funciones, pero no desarrolla una selección contrastiva general. | Sin tarea integrada: el contrato actual solo permite acreditar una meta por respuesta. | Excluido hasta rúbrica/motor con crédito separado por objetivo. |
| N5.09.6 | Producir un trayecto breve con varias funciones. | Se presenta una escena modelo, pero no se pide reproducir una cadena libre. | Sin respuesta libre calificada. | Excluido: sin scoring multipropósito que evite falso crédito. |
| N5.10.1 | Distinguir el lugar de una actividad. | `がっこう` y `べんきょうします` (estudiar); modelo `がっこうでべんきょうします`. | `task.n5journey.action-place`, respuesta `で`; hiragana por teclado. | Kana canónicos. Objetivo distinto al で de transporte. Integrado parcialmente. |

La unidad contiene dos lecciones cohesivas, `lesson.n5journey.route` y `lesson.n5journey.route-actions`, más repaso unitario generado. Fuente dueña: [`n5-journeys-action-place-batch.json`](../../src/course/n5-journeys-action-place-batch.json). Cuatro lexemas propios están registrados con IDs/procedencia/revisión y se enseñan antes de evaluar: えき, がっこう, でんしゃ, べんきょうします. No se añaden tienda ni autobús por no ser necesarios para esta escena.

## Fuentes primarias

- The Japan Foundation, *IRODORI Starter*, Grammar Notes, [PDF oficial](https://www.irodori.jpf.go.jp/assets/data/Grammar_all.pdf): L13, PDF físico pp.23–27, destino に, から／まで espaciales y transporte で (ejemplos con 学校／電車／バス); L8, PDF físico p.23, lugar de acción con で. Redacción y escenario de Shirube son propios, sin copiar ejercicios.
- The Japan Foundation, *Marugoto Starter A1*, [Teacher’s Notes](https://marugoto.jpf.go.jp/assets/docs/teacher/resource/starter_a/starter_activities_teachers_notes_EN.pdf), Can-do 35: contexto de trayecto a destino; no se reutiliza mapa ni consigna.
- El [temario N5–N4](../../temario-02-n5-n4.md#N5-09) es el índice editorial local, no prueba de lección o requisito JLPT oficial.

## Integración, reglas y límites

El adaptador suma el batch al runtime N5-small; el generador de metadata conserva gates síncronos, índice esquema 2, IDs anteriores y Session v1. Enseñanza/respuestas se generan en payload diferido con hash. El paquete nuevo y su repaso se anexan después de las 159 lecciones previas. Sin imágenes/audio de relleno; portadas únicas pendientes. `から／まで` espaciales no reciben prerrequisito/credit temporal heredado de N5.06.

Checks ejecutados: `check:n5-journeys`, `check:n5-small-integration`, `check:n5-counters`, `check:lesson-payloads`, `check:teaching`, `check:course-route`, `check:course`, typecheck, `build:ui` y `build`, todos exit 0. Guardias comparan fuente→objetivo/tarea→respuesta→payload/hash, enseñanza anterior, gates y negativos destino≠medio≠lugar de acción. Catálogo append-only: 159 previas → 162 lecciones runtime; Session v1, índice esquema 2 y lazy payloads conservados. El build de este paquete midió 199.920/204.800 bytes gzip (margen 4.880), en la misma entrada y límite; el aviso de chunks grandes de Rollup queda no bloqueante.

Chromium Incognito (18/10 America/Lima), perfil exclusivamente sintético con 17 intentos de base preparados por las API de perfil y los seis objetivos del paquete elegibles: se verificó intro/enseñanza antes de evaluación, `に` destino correcto mediante clic, `から` espacial correcto al escribir y pulsar Enter, y composición sintética activa impidiendo envío accidental con Enter. No se recorrieron prerequisitos manualmente, no se completó la batería y no se atribuye aprendizaje humano ni soporte físico de IME. Detalle: [`reporte Chromium`](../../output/playwright/n5-trayectos-lugar-accion-20261018/report.json). Revisión japonesa, licencia/derechos, QA de IME real, medios/portadas y decisión de publicación se registran separadamente.
