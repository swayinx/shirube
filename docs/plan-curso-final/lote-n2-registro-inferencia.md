# N2.01–.04: primer uso evaluable de registro y comprensión inferencial

**Estado: AUTORÍA PREPARADA NO INTEGRADA.** Propuesta curricular y de contrato;
no crea objetivos N2, lecciones, cobertura, revisión humana ni medios. No se tocó
código, catálogo ni documento compartido en esta entrega. Fecha: 2026-10-17,
America/Lima. **Revisión 2026-10-17:** fija granularidad de intento (T4/T6–T7),
aclara la justificación como instrumento de inferencia, declara la decisión futura
sobre evidencia no puntuada y marca el límite de una fuente comunitaria (ver más
abajo).

**Alcance editorial:** `N2.01.1–.6`, `N2.02.1–.6`, `N2.03.1–.6`, `N2.04.1–.6`
(24 IDs) del [temario-04](../../temario-04-n2-n1.md#N2-01). El primer uso
evaluable propuesto se limita a una selección finita y declara el resto como
segundo lote. **Relación:** prioridad 6 de la [cola global](cola-global.md)
(«control de registro y comprensión inferencial sustentados por tareas reales y
evaluación compartida»); antecede al [puente N2–N1](puente-n2-n1.md).

Esta autoría no sustituye ni duplica [bloque comunicación N5](bloque-comunicacion-inicial-n5.md)
ni [N5.05–.10](bloque-n5-cantidades-tiempo-y-acciones.md). Un identificador
editorial conserva su identidad; una unidad didáctica puede reunir varios IDs si
comparten un desempeño. **Ningún conteo de cobertura, aprendizaje, revisión,
derechos, medios o publicación se deriva de este documento.**

## Decisión de alcance

Entregar un primer uso real y verificable de dos desempeños que la app todavía no
puede evaluar sin ambigüedad:

1. **Registro:** elegir y producir la forma adecuada a relación, rol, canal y
   propósito, con honorífico/humilde y atenuación observables (N2.01, N2.02.3,
   N2.04.1/.2).
2. **Comprensión inferencial:** inferir presuposición, indirectividad, grado de
   imposición, objeción o reserva a partir de un estímulo escrito, y justificar la
   inferencia con evidencia del propio texto (N2.01.5, N2.02.2).

La salida del alumno es **producción escrita con teclado en japonés y texto de
justificación**; nunca una selección de opción múltiple como evidencia principal
(AGENTS.md). No se exige escucha, habla, trazo manual ni audio revisado para este
primer uso. Kanji/IME se consideran solo como signos necesarios para leer el
estímulo o escribir la respuesta, y son objetivo aparte si se evalúan.

No se presenta como «N2 oficial», «requisito JLPT» ni dominio. La etiqueta de banda
es organizativa, no una lista oficial de contenidos.

### Primer lote (mínimo viable, 7 observaciones)

**Regla de granularidad (I-1/I-2):** cada tarea observa **un** objetivo
(`Task.objectiveId`) y cada intento produce **una** respuesta. Dos producciones
(p. ej. correo + seguimiento, o dos destinatarios) son **dos tareas/intentos**, con
su propio `objectiveId` y rúbrica; un solo intento **no** acredita dos IDs. Dentro
de ese único `objectiveId`, la rúbrica **sí** puntúa varios criterios separables
(ver Rúbrica observacional): un intento puede puntuar los criterios (a–d) del
objetivo que observa, nunca los de otro ID. Una escena puede reutilizarse como
**estímulo**, pero el estímulo **nunca** cuenta como respuesta del alumno (el caso
de T4).

| # | ID propuesto (no runtime) | Objetivo observable | Estímulo / producción | ID editorial |
|---|---|---|---|---|
| T1 | `task.n2.register.relationship-fit` | Producir la apertura/cierre adecuados a relación, rol, canal y propósito declarados. | Escena textual con relación explícita; producción escrita abierta. | N2.01.1 |
| T2 | `task.n2.register.mitigated-request` | Formular solicitud, rechazo, disculpa o agradecimiento con atenuación proporcionada. | Escena de petición/rechazo; producción escrita abierta. | N2.01.3 |
| T3 | `task.n2.inference.imposition` | Inferir el grado de imposición o la indirectividad y justificarlo con evidencia textual. | Intercambio escrito; respuesta abierta + cita. | N2.01.5 |
| T4 | `task.n2.inference.objection` | Identificar la objeción o reserva real de una intervención y su fundamento. | **Estímulo:** propuesta + réplica. **Respuesta del alumno:** identificar la objeción y citar evidencia (no es producción de desacuerdo). | N2.02.2 |
| T5 | `task.n2.register.decision-summary` | Reformular y confirmar una decisión conservando el registro y lo acordado. | Minuta/nota de reunión; producción escrita abierta. | N2.02.3 |
| T6 | `task.n2.register.email-structure` | Redactar un correo con asunto, saludo, propósito, petición y cierre para la relación declarada. | Un destinatario/relación; una producción (un intento). | N2.04.1 |
| T7 | `task.n2.register.followup` | Solicitar, confirmar, responder o dar seguimiento por escrito en una relación distinta. | Destinatario/relación distinta de T6; una producción (un intento aparte). | N2.04.2 |

**Segundo lote (declarado, no definido aquí):** N2.01.2/.4/.6 (honoríficos
productivos, fórmulas de apertura/sostén/cierre, léxico de cortesía), N2.02.1/.4/.5/.6
(agenda/plazos; **N2.02.4** turnos de habla y desacuerdo cortés **productivo**, que
requiere tarea y rúbrica propias y no se acredita con el estímulo de T4; modalidad de
obligación/permiso; nominalización de gestión), N2.03.1–.6 (empleo/carrera),
N2.04.3–.6 (plazos/documentos, estilo cortés escrito, condensación nominal, léxico
administrativo). No se reclama cobertura de esos IDs.

## Matriz editorial y desempeño

«Entrada» describe evidencia posible, no requisito global. El responsable de
implementación deberá declarar `objectiveId`, `responseSpec`, presentación,
requisitos y variantes en el catálogo dueño.

| ID editorial | Objetivo propuesto y contenido acotado | Aplicación que aporta evidencia | Frontera / no acredita |
|---|---|---|---|
| N2.01.1 | Elegir registro según jerarquía, vínculo, canal y propósito en una situación con roles explícitos. | Producir apertura/cierre o una réplica ajustada al rol declarado; justificar la elección. | No universalizar una norma de trato ni una jerarquía fija; variedad dialectal/generacional y «マニュアル敬語» existen (文化庁). Requiere revisión humana. |
| N2.01.3 | Solicitar/rechazar/disculparse con atenuación funcional, no con fórmulas excesivas. | Escena de petición y rechazo; producción escrita. | La cortesía prefabricada no se premia por acumulación; exceso (二重敬語) no es acierto. |
| N2.01.5 | Inferir presuposición, indirectividad y grado de imposición a partir del texto. | Respuesta abierta + evidencia citada del estímulo. | Inferir no es afirmar como hecho lo implícito; la respuesta debe distinguir hecho de conjetura. |
| N2.02.2 | Reconocer propuesta, objeción y reserva, y su fundamento. | Propuesta + réplica como estímulo; identificar la objeción real y citar evidencia del texto. | Discrepar de la idea, no de la persona; no inferir acuerdo desde una respuesta ambigua. **El estímulo no es la respuesta.** |
| N2.02.4 (diferido) | Turnos de habla y desacuerdo cortés **productivo**. | Fuera del primer uso escrito: exige producción/interacción propia y rúbrica aparte. | No acreditarlo con T4: reconocer una objeción no es producir desacuerdo cortés. |
| N2.02.3 | Reformular, confirmar y resumir una decisión sin deformarla. | Minuta breve con responsable/estado declarados. | No inventar consenso ni responsable; conservar lo que quedó pendiente. |
| N2.04.1 | Estructura de correo: asunto, saludo, propósito, petición y cierre. | T6; una producción para la relación declarada (un intento). | El registro formal escrito no se mide por longitud ni por número de fórmulas; contenido y relación deciden. |
| N2.04.2 | Solicitud, confirmación, respuesta y seguimiento escritos. | T7; producción e intento aparte, relación distinta de T6. | Un intento no acredita N2.04.1 y N2.04.2 a la vez; cada ID tiene su propia observación. |

El inventario de este informe **no** es requisito oficial JLPT ni medición de
frecuencia. La partición final de unidad y la selección léxica pertenecen al líder
curricular tras el cotejo.

## Contrato de respuesta abierta: familia compartida que faltaría

La app vigente **no puede** registrar estos desempeños sin ambigüedad. Estado real
leído por inspección local de `src/course/catalog.ts`, `src/course/session.ts`,
`src/course/review-catalog.ts` y `prototipo-ui/beginner-practice.tsx` (solo
lectura; no se modificó nada):

- `Task.kind` admite `'reading' | 'writing' | 'meaning' | 'short-answer'`.
- `ObjectiveDimension` admite `'kana-decoding' | 'lexical-meaning-retrieval' |
  'written-form-production' | 'kana-structure-retrieval' | 'written-structure-retrieval'`.
- `Attempt.outcome` admite `'correct' | 'wrong' | 'omitted' | 'redirected'`.
- `short-answer` exige `prompt` + `acceptedAnswers` y se evalúa por
  `matchesDeclaredAnswer()` (coincidencia normalizada contra una lista declarada,
  `evaluationVersion: 'declared-answer-v1'`). No existe ruta de respuesta abierta,
  rúbrica, ni estado «pendiente de revisión».
- El campo `Task.stimulus` ya existe, se renderiza en `beginner-practice.tsx` y se
  conserva en las copias de repaso (`review-catalog.ts`); hoy no interviene en la
  evaluación. Es la base natural del estímulo de lectura inferencial.

Faltaría implementar, como **contrato compartido**, no como motor por bloque:

1. **Dimensión de objetivo** para registro y para comprensión inferencial (nombres
   exactos a acordar con el líder; p. ej. `register-choice`/`register-production` y
   `inferential-comprehension`). Debe declararse por modalidad: lectura (inferir) y
   producción escrita (registro) son dimensiones distintas aunque compartan escena.
2. **`Task.kind` nuevo** (p. ej. `open-response`) que exija `prompt`, `stimulus` o
   escena textual y una **referencia a rúbrica** (`rubricRef`), y que **prohíba**
   `acceptedAnswers` como única especificación. Su evaluación **no** puede ser
   coincidencia exacta ni similitud.
3. **Estado de intento no puntuado** (p. ej. `submittedForReview`) que **no** sea
   `correct`/`wrong`, conservado append-only, y que **no** entre en los porcentajes
   de recuperación independiente. Compatible con sesiones v1 y `decodeSession`.
   **Decisión futura explícita (no un `o` ambiguo):** cómo se presenta ese estado
   —oculto de los porcentajes o además mostrado etiquetado y aparte— debe elegirse y
   documentarse; el requisito fijo es que nunca cuente como acierto.
4. **Catálogo de rúbrica dueño** (criterios y niveles por objetivo/tarea) fuera de
   la vista y del evaluador; consumido por la UI de revisión y por Mi aprendizaje.
5. **Cola de revisión humana** que conserve respuesta literal + tarea + objetivo +
   rúbrica + revisor + fecha, y que se muestre etiquetada, nunca como acierto.
6. **Regla explícita anti-similitud:** ninguna puntuación automática por
   solapamiento léxico/embeddings/LLM como único determinante; si se ofrece una
   pista generada, es apoyo y no produce resultado.
7. **Granularidad de intento:** un intento = una respuesta = un `objectiveId`. Una
   tarea con dos producciones (dos correos, o correo + seguimiento) se registra como
   **dos intentos**; los criterios y la rúbrica se registran **por ID**, sin
   acreditar dos veces una sola respuesta ni puntuar automáticamente.

Consumidores afectados (a integrar en secuencia por el líder, no por esta autoría):
`catalog.ts` (`Task`, `ObjectiveDimension`, `validateTaskContract`),
`session.ts` (`recordAnswer`, `evaluateAttempt`, `decodeSession`),
`review-catalog.ts` (preservar `prompt`/`stimulus`/`rubricRef`), `evidence.ts` y
`learning-report.ts` (excluir el estado no puntuado de independientes o mostrarlo
aparte), `validate-catalog.mjs`, y `beginner-practice.tsx` (área de escritura
abierta, sin interceptar composición IME).

## Rúbrica observacional

La rúbrica **observa**; no estima dominio, probabilidad, velocidad ni minutos.

- **Registro (N2.01.1/.3, N2.02.3, N2.04.1/.2):** criterios separables — (a) ajuste
  a relación/rol/canal/propósito; (b) honorífico/humilde correcto en la forma
  pedida; (c) atenuación funcional sin exceso de fórmula; (d) contenido conservado
  (petición/decisión/cierre sin inventar datos).
- **Inferencia (N2.01.5, N2.02.2):** (a) identifica la inferencia correcta;
  (b) la respalda con evidencia textual citable —la cita es **instrumento** de la
  inferencia, no una producción escrita separada; puede ser parcial y transcrita del
  estímulo, y su peso se decide **dentro** del criterio de interpretación—;
  (c) distingue hecho de conjetura; (d) no convierte una anécdota o una respuesta
  ambigua en regla general. La **lengua de la justificación** —japonés o
  metalenguaje español— no se decide aquí; queda como decisión pendiente de la
  rúbrica (M-3, ver Dudas abiertas).
- Niveles tipo `no hay evidencia / emergente / adecuado según criterio / no
  adecuado por registro o inferencia`, **declarados en el catálogo de rúbrica**,
  no incrustados en el componente.
- Al menos una persona competente en registro japonés evalúa; la discrepancia se
  resuelve por un tercero o se registra sin forzar acuerdo. La rúbrica humana no
  se sustituye por aprobación automática.
- Se conservan la respuesta original, los criterios y la fecha reales. El error y
  el intento asistido previos no se reescriben; ayuda y corrección se registran
  aparte y no pasan a recuperación independiente.

## Fuentes primarias y procedencia

Paráfrasis propia; no se copian textos, ejemplos ni medios. Las fuentes respaldan
hechos lingüísticos y decisiones de alcance; **no** prueban eficacia de Shirube,
frecuencia JLPT, revisión humana ni permisos de reutilización.

| Fuente primaria | Hecho que respalda y límite |
|---|---|
| [文化審議会答申「敬語の指針」, 2007](https://www.bunka.go.jp/seisaku/bunkashingikai/kokugo/hokoku/pdf/keigo_tosin.pdf) (文化庁) | Clasifica el keigo en cinco tipos (尊敬語, 謙譲語Ⅰ, 謙譲語Ⅱ/丁重語, 丁寧語, 美化語) y trata explícitamente la diversidad dialectal/generacional y el «マニュアル敬語». Respalda que el registro se enseñe por contexto y contraste, no como equivalencias mecánicas, y que requiere criterio humano. No se redistribuye. |
| [JF Standard, panfleto y descriptores Can-do](https://www.jfstandard.jpf.go.jp/summaryen/ja/render.do) | Organiza los objetivos como tareas comunicativas («I can…»), no por cantidad de gramática/kanji. Respalda objetivos observables por desempeño. Las bandas no equivalen a listas oficiales JLPT. |
| [Irodori / JF Can-do for Life in Japan](https://www.irodori.jpf.go.jp/en/about.html) | Progresión por tareas y alfabetización; incluye interacción respetuosa en B1. Se usa como contraste de alcance; no se copian lecciones ni audio. |
| [Marugoto Intermediate 1–2, índices JF](https://marugoto.jpf.go.jp/en/teacher/resource/) | Contraste de registro y diversidad cultural en banda intermedia. Sus etiquetas B1 no se convierten en N2 oficial. |
| [Shin Kanzen Master Grammar N2 (índice público)](https://www.3anet.co.jp/np/books/3602/) | Contraste de familias gramaticales y contrastes; es preparación de gramática, no curso integral ni temario oficial. |

### Críticas de comunidad (orientan diseño, no validan material)

- [r/LearnJapanese sobre keigo en el trabajo](https://www.reddit.com/r/LearnJapanese/search/?q=keigo+workplace),
  resumido en [Mikey Does, 2026-04](https://mikeydoes.com/articles/keigo-register-acquisition-japanese-learners):
  aprendices que superan N1 siguen fallando el **juicio contextual** (cuándo subir
  de registro, cómo apilar humilde y respetuoso en la misma frase); incluso
  nativos necesitan socialización explícita; la inmersión pasiva no basta sin
  retroalimentación. Anécdota agregada y sesgada, no estudio.
- [Japanese Language Stack Exchange, 2025](https://japanese.stackexchange.com/questions/108036/politeness-levels-in-speech-and-writing):
  **límite declarado** — la URL responde **403** a clientes automatizados
  (comprobado 2026-10-17 con `curl -L`), por lo que su contenido **no pudo
  verificarse directamente**; se cita solo como puntero temático. La observación de
  que cortesía y formalidad son ejes independientes y que `である` es formal pero no
  cortés se registra como **nota de autoría** (conocimiento general de registro),
  **no** como hallazgo verificado en esa página ni como norma. Discusión comunitaria,
  no norma.

### Texto auténtico: recurso pendiente, sin copiar

Las tareas T4/T5/T6 se benefician de documentos verosímiles (agenda, minuta,
correo, aviso). **No hay recurso licenciado seleccionado.** Dos vías, ambas
registradas por ID antes de usarse: (a) **escenas ficticias de autoría** (personajes
y situaciones propios, como en [N5.01.3–.5](lote-n5-referentes.md)), revisadas
como cualquier contenido; (b) **documento auténtico** solo con fuente, licencia,
hash y estado de revisión declarados. Mientras no exista, el recurso queda
**pendiente** y no se extrae de Irodori/Marugoto/QUARTET/Manabou ni de la web sin
derecho. No se genera audio, portada ni ilustración para esta matriz.

## Criterios de pruebas y QA propuestos (no ejecutados)

Se registran como criterio de cierre; no se corrieron builds ni checks en esta
entrega (N5 controla Vite y derivados).

- **Contrato:** `validateTaskContract` acepta una tarea abierta **solo** con
  `prompt` + estímulo/escena + `rubricRef`, y rechaza una abierta especificada
  únicamente por `acceptedAnswers`. `validate-catalog.mjs` sin referencias faltantes.
- **Sesión:** una respuesta abierta se registra literal con estado **no puntuado**;
  no fija `feedback` a `correct`/`wrong`; no crea evento de recuperación
  independiente; ayuda/corrección se conservan; `decodeSession` hace round-trip.
- **Granularidad:** dos producciones se registran como dos intentos, cada uno con su
  `objectiveId`; un intento no genera observaciones de dos IDs distintos ni acredita
  dos objetivos, aunque sí puede puntuar varios criterios separables de su único
  `objectiveId`.
- **Evidencia:** `evidenceForUnit` y `learningReport` excluyen el estado no
  puntuado de los porcentajes de recuperación independiente, sin alterar el
  denominador de datos anteriores. **Decisión futura abierta:** si además se muestra
  etiquetado y aparte, debe declararse explícitamente; el requisito fijo es que nunca
  cuente como acierto (ver Dudas abiertas).
- **Repasos:** las copias conservan `prompt`/`stimulus`/`rubricRef`; una tarea no
  puntuada no genera vencimiento ni dominio sintético.
- **Compatibilidad:** prefijos de lección e índices posicionales previos se
  conservan; el `kind` nuevo solo aparece en contenido nuevo, anexado al final del
  banco; v1 sin migración destructiva.
- **Accesibilidad (recorrido real, posterior, no de esta autoría):** teclado y mouse
  completos; composición IME no interceptada; foco visible; sin desbordamiento
  horizontal en los tamaños comprobados; modelo/portada ocultos en recuperación;
  el feedback no revela la respuesta esperada antes del intento.
- **Revisión humana:** ninguna comprobación automática aprueba registro o
  inferencia; la rúbrica exige evaluador competente y fecha real.

## Lista verificable de IDs y faltantes

- **IDs editoriales de alcance (24):** N2.01.1–.6; N2.02.1–.6; N2.03.1–.6;
  N2.04.1–.6. **Mapeo tarea→ID (primer lote):** T1→N2.01.1; T2→N2.01.3;
  T3→N2.01.5; T4→N2.02.2; T5→N2.02.3; T6→N2.04.1; T7→N2.04.2.
- **Primer lote observado (7 IDs, uno por tarea/intento):** N2.01.1, N2.01.3,
  N2.01.5, N2.02.2, N2.02.3, N2.04.1, N2.04.2. N2.02.4 se difiere (ver segundo
  lote) y no se acredita con el estímulo de T4.
- **Estado en el ledger derivado:** los 24 IDs figuran como `ambito_por_revisar` y
  los 24 conservan `propuestaHeuristicaHeredada` con estado
  `requiere_revision_no_adoptada` (familias heredadas variables — p. ej. N2.01.1
  `estrategia-cultural`, N2.01.5 `decodificacion`+`comprension`, N2.04.1
  `interaccion` — y frase automática no adoptada del tipo «Explicar una elección de
  uso relacionada con <título> en una situación contextualizada»). Es evidencia
  heredada de `docs/material/cobertura.json` que **no se adopta** aquí
  (`docs/plan-curso-final/ledger.json` es **derivado y no se edita**).
- **Faltante compartido a integrar:** dimensión de registro e inferencial;
  `Task.kind` de respuesta abierta con `rubricRef`; estado de intento no puntuado;
  granularidad de intento (un `objectiveId` por respuesta); catálogo de rúbrica;
  cola de revisión; regla anti-similitud; exclusión de evidencia no puntuada.
  Archivos: `catalog.ts`, `session.ts`, `review-catalog.ts`, `evidence.ts`,
  `learning-report.ts`, `validate-catalog.mjs`, `beginner-practice.tsx`, y
  validadores de sesión.
- **Faltante de contenido:** escenas/estímulos propios o documento licenciado
  (recurso pendiente); objetivos N2 ejecutables; rúbrica redactada y revisada.

## Dudas abiertas

- Nombres runtime exactos de dimensión/`kind`/outcome dependen de decisión del
  líder (`src/course/catalog.ts` es compartido, fuera de esta propiedad).
- ¿Una respuesta abierta necesita objetivos separados por modalidad o uno
  compartido con rúbrica por criterio? ¿Cómo encaja en repasos sin puntuación?
- ¿N2.03 (empleo/carrera) entra en el primer lote o se difiere a un segundo uso?
- ¿Qué documento auténtico, si alguno, se licenciará, y bajo qué permiso?
- **Justificación con cita (M-1): decidido** que es **instrumento** de la inferencia,
  no producción escrita separada; la cita puede ser parcial y transcrita del
  estímulo, y se pondera **dentro** del criterio de interpretación. Residuo: el peso
  exacto lo fija la rúbrica del catálogo dueño.
- **Presentación del estado no puntuado (M-2): decisión futura explícita** — oculto
  de los porcentajes, o además mostrado etiquetado y aparte. No se resuelve con un
  `o` silencioso; el requisito fijo es que nunca cuente como acierto.
- **Lengua de la justificación (M-3): decisión pendiente de rúbrica** — no se fija
  si la justificación puede escribirse en español (metalenguaje) mientras la
  producción observada es el japonés por teclado, o si debe producirse en japonés.
  La rúbrica del catálogo dueño deberá declararlo antes de puntuar; no se inventa
  una regla aquí.
- **Granularidad de intento (I-2): decidido** que dos producciones son dos intentos
  con un `objectiveId` cada uno. Residuo: si en el futuro un intento indivisible
  debiera observar dos objetivos, haría falta un campo de objetivo por intento, que
  hoy no existe en el contrato.

## Criterio de cierre

Primer uso evaluable definido con IDs, contrato faltante nombrado, rúbrica y
fronteras explícitas, fuentes primarias y comunitarias citadas, recurso de texto
declarado pendiente y criterios de test/QA propuestos. **No integrado, no contado
como cobertura, sin revisión humana, sin derechos resueltos y sin publicación.**
La integración de código y la decisión de contrato corresponden al líder; el
recuento de cobertura solo tras integración y revisión reales.
