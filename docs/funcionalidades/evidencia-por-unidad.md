# Evidencia observada por unidad didáctica

**ID:** EVID-UD-01\
**Estado:** implementación integrada en la ruta del curso; la ficha aún requiere registro en el índice de funcionalidades.\
**Alcance:** porcentajes descriptivos por objetivo de las unidades definidas en `src/course/catalog.ts`.

## Contrato

`evidenceForUnit(unitId, session): UnitEvidence` vive en
`src/course/evidence.ts`. Una unidad desconocida lanza `RangeError`. Para cada
objetivo declarado en `DidacticUnit.objectiveIds`, agrupa intentos por su
modalidad y dimensión (`kana-decoding`, `lexical-meaning-retrieval` y
`written-form-production` permanecen separados). La fila incluye conteos por
objetivo y agregados: aciertos, denominador, porcentaje observado y cobertura
de objetivos con al menos una respuesta independiente. Cada detalle conserva su
`objectiveId` como clave estable, aunque un mismo item aparezca en dimensiones
distintas.

Un intento de una lección de repaso se atribuye al objetivo que figura en la
tarea. Así, un repaso puede aportar evidencia a una unidad anterior, pero no
arrastra a la unidad otros objetivos mezclados en esa actividad. Los eventos
repetidos de la misma combinación `(lessonId, taskId, round)` conservan el
primer registro del arreglo append-only. El campo `at` mantiene la fecha real
de cada evento, pero no ordena intentos: el reloj local puede retroceder. Cada
ronda genuina posterior sí es otra primera respuesta de esa ronda.

El denominador incluye respuestas independientes incorrectas y omitidas. Los
aciertos son el numerador. Ayuda, corrección y tareas guiadas quedan fuera del
porcentaje y se cuentan como apoyo; `redirected` se cuenta aparte antes de
clasificar el apoyo. La estructura se devuelve incluso sin intentos, para que
cada habilidad muestre `Sin datos` y cobertura `0/N`; si solo hubo apoyo o
redirecciones, también se devuelve con porcentaje `null`. Ningún porcentaje
equivale a dominio ni predice recuerdo futuro.

`UnitEvidence({unitId, session})` en `prototipo-ui/unit-evidence.tsx` presenta
este contrato, formas japonesas del catálogo, denominador y cobertura. Las
modalidades con requisitos `proposed` o `not-applicable` se muestran con el
motivo del catálogo, no se infieren desde el método de entrada. Ejemplo de
consumo previsto:

```tsx
<UnitEvidence unitId={unit.id} session={session} />
```

## Fuente y modificación

- Objetivos y dimensiones: `objectives` y `DidacticUnit.objectiveIds` en
  `src/course/catalog.ts`.
- Tareas, modalidad de respuesta e identidad: `lessons[].tasks` del mismo
  catálogo; intentos y evaluación de respuestas redirigidas:
  `src/course/session.ts` (`evaluateAttempt`, `independent`).
- La vista solo traduce enums del contrato a etiquetas. No copia preguntas ni
  razones curriculares.
- Para añadir una dimensión/modo, primero actualizar el catálogo y comprobar que
  `Task.objectiveId` apunta al objetivo correspondiente. Después ampliar esta
  proyección/presentación y los escenarios de `scripts/check-unit-evidence.mjs`.

## Comprobación

`node scripts/check-unit-evidence.mjs` carga los módulos con Vite SSR y construye
sesiones sintéticas en memoria. Comprueba ausencia, unidad desconocida, tarea
guiada, duplicado/reintento, redirección del significado a lectura, repaso
transversal y omisión. No abre ni modifica almacenamiento local.

## Compatibilidad y límites

El cierre de actividad y Mi aprendizaje consumen el mismo cálculo. Se añadieron
`evidenceForObjectives(objectiveIds, {attempts})` y
`evidenceForLesson(lesson, {attempts})`: selección explícita por objetivo; una
lección curricular usa objetivos introducidos y de sus tareas, y un repaso solo
los de sus tareas (también cuando su banco es parcial). La evidencia de esos
objetivos incluye cualquier actividad o repaso, sin filtrar por lección de origen.
`evidenceForUnit` conserva API y resultado. IDs desconocidos se rechazan y la
selección se deduplica. `learning-evidence.ts` es una fachada, sin cálculo propio;
`evidence-summary.tsx` es el renderer común de unidad, cierre y Mi aprendizaje.
Se eliminó la selección por `itemId/kind` y fecha mínima del consumidor anterior.
Así, una corrección con reloj regresivo no sustituye el primer fallo registrado.

`check:unit-evidence` verifica equivalencia de los tres alcances, aportación de
repasos transversales, bancos parciales, objetivos diferentes del mismo ítem,
deduplicación e inmutabilidad, además de sus casos anteriores. El informe y los
filtros de página se describen en [APRENDIZAJE-01](mi-aprendizaje.md).


La salida describe intentos registrados y cobertura del catálogo actual. No
infiera presentación, dominio, retención diferida, calidad pedagógica ni
actividad futura; no evalúa modalidades solo porque estén declaradas como
requisito. La lectura de significados alternativos continúa dependiendo de la
clasificación central de `evaluateAttempt`.
