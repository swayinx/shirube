# N2-REGISTRO-INFERENCIA-BATCH-01

## Finalidad y estado

Autoría aislada del primer paquete editorial de siete observaciones N2. **Draft
aislado**: no integrado al catálogo, no elegible en runtime, sin QA de UI/Chromium,
sin revisión lingüística humana y sin publicación. No declara cobertura ni dominio.
Los siete IDs existen como propuesta; N2.01.5 y N2.02.2 quedan explícitamente
pendientes de estímulo original japonés, así que no cuentan como contenido cubierto.

## Contrato y fuente responsable

`src/course/n2-register-inference-batch.json` guarda ID de tarea, `objectiveId`,
fuente/localizador, objetivo, enseñanza previa y gate, estímulo original,
respuesta/modalidad, rúbrica y variante/límite. La respuesta es una por tarea y
objetivo; los estímulos nunca son respuesta del alumno. La modalidad propuesta
para las siete es `open-response`, japonés de texto libre por teclado. La rúbrica
mantiene separados contenido, evidencia y registro; los criterios no son
aceptación automática de respuestas.

El contrato ejecutable vigente se inspeccionó en `src/course/catalog.ts`:
`Task.kind`, `validateTaskContract` y la compatibilidad de dimensiones aceptan
`open-response`, `prompt`, estímulo textual, `rubricRef` y japonés libre por
teclado, y rechazan `acceptedAnswers`. `src/course/session.ts` conserva el envío
como `submitted-for-review`; no lo evalúa como acierto. Esto describe el runtime
actual, no integra ni hace consumible este lote. La respuesta del runtime requiere
`prompt` y `rubricRef`; este paquete usa `taskId` y campos editoriales, por lo que
la integración necesita un adaptador explícito del writer responsable.

## Fuentes, criterio y derechos

- Cultura Agency, *敬語の指針* (2007), pp. impresas 5–11, 14–21, 33–35 y 48–50
  (PDF pp. 7–13, 16–23, 35–37 y 50–52),
  [documento primario](https://www.bunka.go.jp/seisaku/bunkashingikai/kokugo/hokoku/pdf/keigo_tosin.pdf):
  registro contextual, moderación y variación regional/generacional. No define
  respuestas únicas ni textos de los estímulos.
- Japan Foundation, [JF Standard](https://www.jfstandard.jpf.go.jp/summaryen/ja/render.do),
  “About JF Standard”, líneas 24–30 y 51–68: objetivos por tareas observables y
  niveles Can-do; no convierte estos IDs ni bandas en listas JLPT oficiales.
- Japan Foundation, [Irodori: About](https://www.irodori.jpf.go.jp/en/about.html),
  líneas 137–169: orientación de tareas comunicativas y materiales auténticos o
  cuasi auténticos. No se copiaron lecciones, medios ni ejemplos.
- [Mapa editorial N2](../plan-curso-final/lote-n2-registro-inferencia.md), T1–T7
  y tabla de desempeño: asignación exacta de IDs y fronteras. No se adopta su
  formulación de contrato anterior cuando difiere del runtime inspeccionado.

Las escenas del JSON son autoría original en español; no se reutiliza prosa de
fuentes. Los dos estímulos inferenciales están vacíos porque una escena en español
no mide inferencia de japonés y no había base revisada para redactar japonés. No
hay medio ni portada. Las fuentes se consultaron como referencia, no se redistribuye
su contenido; su consulta no resuelve licencias de recursos futuros.

## Enseñanza previa y puertas

Los objetivos editoriales no prueban que la enseñanza exista. En la inspección del
catálogo ejecutable no se encontró una secuencia N2 que declare estos prerrequisitos;
por ello cada tarea lleva `priorTeaching.status: gate-pending`, evidencia de la
ausencia y un gate que impide tratarla como elegible. T3/T4 añaden estímulo japonés
original pendiente. Antes de integrar, el líder debe vincular unidades/objetivos
reales y sus prerequisitos; no completar el gate por pertenecer a N2.

T4 observa comprensión de objeción y fundamento. No mide producir desacuerdo cortés
y no acredita N2.02.4. T6 y T7 son destinatarios, propósitos, tareas e intentos
distintos; una respuesta no se comparte entre N2.04.1 y N2.04.2.

## Archivos y comprobación

- `src/course/n2-register-inference-batch.json`: única fuente de contenido del
  paquete aislado.
- `scripts/check-n2-register-inference-batch.mjs`: guardia determinista para IDs
  exactos/únicos, relación 1:1 tarea-objetivo-ID, una respuesta, rúbrica separada,
  estímulo/estado/gate coherentes y límites T4/T6/T7. Incluye negativos de riesgo
  para duplicación de ID/intent, estímulo ausente, criterio ausente, cobertura falsa
  y gate eliminado.

Comprobación solicitada el 2026-10-18: ejecutar únicamente
`node scripts/check-n2-register-inference-batch.mjs` y `git diff --check` limitado a
estas tres rutas. No ejecutar tests globales, build o navegador. La guardia valida
integridad editorial local; no demuestra corrección lingüística, enseñanza previa,
permisos de uso, funcionamiento de UI ni publicación.

## Integración, límites y siguiente acción

El escritor N4 integra catálogo y controla Chromium. Para integrar, mapear explícita
y revisadamente `taskId`/ID a la forma runtime `prompt` + `stimulus` + `rubricRef`,
confirmar `objectiveId` y modalidad, y resolver gates con contenido previo real. La
revisión japonesa competente debe validar cada estímulo, producción esperada y
aceptabilidad de variantes antes de habilitar revisión humana. Después corresponde
QA de ruta/IME y derechos de cualquier fuente externa que se proponga usar.
