# Añadir contenido, grafo de requisitos y repasos sin rehacer el motor

Investigación y propuesta documental, 2026-10-15. Esa entrega no implementó
esquema, validador, contenido, audio ni algoritmo de repaso. F2-T2 incorporó
después el contrato versionado de entrada y su validador; F2-T3 añadió la
generación directa al catálogo. Los lotes N5 D01–D12 y el tramo N4 D01–D03 incorporan tablas productivas en
estado `validado`; su revisión humana sigue en `draft`. Audio publicable y
cambios al algoritmo de repaso continúan pendientes. Se consultaron
las especificaciones de Shirube indicadas abajo y documentación/repositorios
primarios actuales de Anki, FSRS, Kolibri y H5P, más reportes de usuarios. Las
referencias externas sirven como patrones y límites; Shirube no adoptará sus
modelos completos.

## Cobertura F3-T3 / G2 (2026-10-20)

Las tablas y sus derivados registran 750 lemas únicos; 24 pasajes de lectura y
un pasaje de escucha están en `src/content/texts/`. Los 156 subtemas N5 tienen
enlace y parte `implemented`; el simulador y una muestra de cinco lecciones en
navegador se verifican al cerrar G2. `check:global-course` confirma 1.444/1.444
IDs F–N1 y 160/160 T, 2.783 objetivos y 219 planes curriculares. Los 1.276
ejercicios independientes de escucha N5 superan el mínimo de 36. Los aliases
léxicos conservan `reusesCanonicalItemId` y reutilizan el audio canónico: no se
les añaden refs independientes.

El contenido sigue en `validado` y revisión `draft`; las comprobaciones de
Argon/automatizadas no cuentan como revisión humana ni como uso. Evidencia de
cierre, salida del simulador y muestra de navegador: [ejecución G2](../plan-maestro/ejecucion-g2.md).

## Tramo G3 N4 D01–D03 (2026-10-20)

**Finalidad y contrato.** Se añadieron tres dominios de 62 lemas, 10 patrones y
cinco pasajes cada uno (tres lecturas y dos diálogos), derivados de candidatos
N4 del pool sin copiar sus sentidos. Las tablas `lexicon`, `grammar` y `texts`
conservan `schema: 1`, IDs estables, procedencia/licencia y revisión `draft`;
`validado` describe la comprobación estructural, no revisión japonesa.

**Fuentes, consumidores y efectos.** Los capítulos N4.01–.09 de
`temario-02-n5-n4.md`, los campos T enlazados en
[`alcance-n4.md`](../plan-maestro/alcance-n4.md), el pool JMdict/OpenJLPT y D13
rigen la selección. Fuentes: `src/content/{lexicon,grammar,texts}/n4-d01-*` a
`n4-d03-*` y `curriculum-disposition.json`. `build-content-batches.mjs`
proyecta `src/course/content-batches.generated.json`, grafo, tareas y partes; los
generadores de audio, textos, payloads, enseñanza y shards sirven esos datos a
elegibilidad, UI y simulador. Para ampliar: editar las tres tablas y la disposición;
ejecutar `generate:content-batches` → `generate:audio` → `generate:lesson-payloads`
→ `generate:texts` → `generate:teaching-runtime` → `generate:level-shards`;
validar el dominio, simular N4 y cerrar con commit y línea de continuidad. No se
cambió el contrato de sesión ni se migraron intentos anteriores; 48 IDs
editoriales se declaran `partial-in-demo`, dos sin lección siguen `planned`.

**Evidencia y límites.** Los tres `validate-content-batches.mjs --domain` pasan.
`simulate-learner.mjs --level N4` completa F→N4 (252 lecciones) con 0 bloqueos
sin motivo; omite 33 tareas cuyos clips permanecen `planned`. `metrics.mjs`
mide 186 lemas y 34 patrones N4, 9 lecturas/6 escuchas, 36 recursos N4
pendientes y 0 % revisión humana. Contra el inventario, las formas cubren
157/169 caracteres candidatos N4 (145 estaban en formas de F+N5); quedan 12
ausentes. Estar en una forma no equivale a dominio del kanji. `build:ui` pasa; Vite conserva advertencias de chunks grandes y un import dinámico
ineficaz. VOICEVOX local no responde;
la bitácora de uso no existe y no hay revisión humana, muestra de navegador N4 ni
uso real. Siguiente tramo: D04–D06; no se cierra G3 hasta cumplir su salida.

## Tramo G3 N4 D04–D06 (2026-10-20)

Las tablas [D04](../../src/content/lexicon/n4-d04-conexion-relato-comparacion.json),
[D05](../../src/content/lexicon/n4-d05-condicion-consejo.json) y
[D06](../../src/content/lexicon/n4-d06-voces-instrucciones.json), con sus pares
de gramática, textos y filas de `curriculum-disposition.json`, añaden 62 lemas
del pool, 8 patrones y 3 lecturas/1 escucha por dominio; 17, 23 y 23 IDs
editoriales respectivamente quedan `partial-in-demo`. La escucha usa 4 objetivos
independientes por dominio (2 tareas de texto y 2 de ejemplos con `audioRef`).
Se preserva el esquema y se anexan IDs; no cambia la sesión ni migra evidencia.

**Flujo y evidencia (2026-10-20).** `validate-content-batches.mjs --domain`
pasó para D06; los generadores de contenido, audio, payloads, textos, enseñanza
y shards terminaron. `metrics.mjs`: N4 372 lemas, 58 patrones, 18/9 pasajes
lectura/escucha, 68/7 lecciones curriculares/repaso y 54 audios `planned`.
El inventario tiene 169/169 caracteres candidatos presentes en formas; el
simulador sintético F→N4 recorrió 285 lecciones, omitió 45 tareas por clips con
motivo y tuvo 0 bloqueos sin motivo. `build:ui` pasa; Vite avisa de chunks
grandes y un import dinámico ineficaz. Se ajustaron dos guardias compartidas:
`catalog.ts` acepta `mixed`, válido en el contrato, y `check-themes.mjs` solo
considera longitudes hex CSS válidas, preservando IDs JMdict numéricos.
No se hizo recorrido de navegador ni revisión humana; los 54 clips siguen
`planned`, `bitacora-uso.md` no existe y el build raíz se reserva para el cierre
G3. Siguiente: D07–D09. [Alcance](../plan-maestro/alcance-n4.md) ·
[estado](../estado-actual.md).

## Contratos compartidos G1.2 (2026-10-20)

`src/content/curriculum-disposition.json` declara una disposición por cada ID
editorial estable. `scripts/check-global-course.mjs` contrasta cobertura y orden,
prerrequisitos de objetivos, referencias y ciclos, y ejecuta fixtures negativas
para IDs duplicados, prerrequisitos ausentes y ciclos. La salida mide por nivel
lecciones, unidades, lemas de catálogo, kanji en palabras, deferidos, patrones,
textos, referencias de audio y tareas `open-response`; no confunde estos estados
con contenido `revisado` o `usado`.

`src/content/texts/*.json` es la fuente de lectura y escucha. Cada pasaje declara
procedencia/licencia y al menos dos tareas independientes; los turnos de diálogo
declaran `audioRef` y un `voiceId` escalar. La lectura proyecta
`inferential-comprehension`; la escucha, `listening-comprehension`. Los medios se
rehidratan por referencia y la interfaz secuencia los turnos y retiene la
transcripción hasta enviar. El generador y `check:texts` validan nivel, lección,
objetivo, tarea, voces, créditos y audios asociados.

G1-E amplía el contrato compartido `Task` con `rubricRef`, `modelAnswer`,
`selfCheckCriteria` y `textRef`. Después del envío, la interfaz presenta modelo y
criterios. Las tareas abiertas no incluyen `acceptedAnswers`; `recordAnswer`
produce `submitted-for-review`, que no acredita acierto ni recuperación
independiente. La sesión y los IDs históricos siguen en Session v1.

G1-I genera `src/content/lexicon-pool.generated.json` desde las fuentes locales
OpenJLPT y JMdict NG. C02 corrigió entidades XML y resolución por pareja/sentido
(AU03a-H02/H03): cada candidato conserva `jmdictId` y `senseIds` permitidos,
restricciones `re_restr/stagk/stagr/re_nokanji` y prioridad de su variante; la
banda directa usa los kanji de la forma emitida. Se admite cualquier sentido
no excluido compatible con esa pareja, sin copiar glosas ni afirmar que la glosa
española de una tabla esté validada. Una entrada puramente kana no requiere
`re_nokanji`; la revisión de integración detectó y corrigió ese caso ausente del
candidato original.

Comprobación C02 2026-10-23: la primera integración cotejó 32.542 parejas.
La revisión de fuentes detectó que excluir todo `ateji` retiraba grafías comunes
como 布団/試合: ese tag describe grafía fonética, no rareza. El filtro conserva
ahora únicamente la grafía ateji con prioridad común propia, sin admitir sus
variantes marginales. Una forma común con Han ajeno al inventario interno
obtiene banda candidata conservadora N1; no asigna nivel de enseñanza ni JLPT
oficial y no hereda la banda de otra grafía.

Último pool por script: N4 5.211, N3 10.785, N2 6.255, N1 11.483; total 33.734.
Generación/`--check` exit 0 y siete pruebas de filtro/anclaje pasan. Evidencia y
hash: `output/verification/c02-pool-20261023/final-result.json`; el snapshot JMdict
permanece fijado. Modificar `scripts/lexicon-jmdict.mjs`/`build-lexicon-pool.mjs`,
ampliar fixtures y regenerar una vez. No hay excepciones por palabra en el motor.

`anchor-lexicon-sources.mjs` propone por defecto anclajes forma/lectura exactos y
únicos, valida el ID JMdict ya declarado y conserva decisiones existentes. Solo
`--write` modifica fuentes. Adjunta IDs de sentidos admisibles sin seleccionar
semánticamente la glosa española: estado editorial `draft` se conserva. Incluye
los canónicos de aliases N4–N1; no mezcla ni aprueba sentidos por igualdad de
forma. La propuesta deja visibles parejas ausentes/ambiguas y contradicciones de
fuente, con exit 1. Resolver los nueve aliases y la lectura irregular detectada
sigue pendiente antes de cerrar H05. Los intentos e IDs del curso no cambian al
actualizar candidatos. Conserva reemplazos 段/腹/矢 por 階段/空腹/矢印; sin CEJC/BCCWJ.

**Evidencia de catálogo (`check:global-course`, G2):** cobertura 1.444/1.444 F–N1
y 160/160 T; 2.783 objetivos, 219 planes, 219 lecciones curriculares, 66 unidades,
750 lemas únicos, 495 kanji en esas palabras, 170 patrones, 25 pasajes `texts`,
1.609 referencias de audio y 48 `open-response`. Hay 759 payloads diferidos y
0 filas en `kanji-deferrals.json`; no son cobertura de enseñanza. Las tablas
permanecen en `validado`, con revisión humana pendiente; no se declaran `revisadas`
ni `usadas`.

## Implementación del validador de lotes (F2-T2)

**Contrato.** Los lotes de léxico y gramática usan `schema: 1` y las formas
documentadas en [Fase 2, §1](../plan-maestro/fase-2-tareas.md#1-esquema-json-exacto-de-las-tablas-de-léxico-y-gramática).
La función `validateContentBatchSet` comprueba campos requeridos, dominio y
unidad emparejados, IDs únicos, lecciones, referencias editoriales, prerrequisitos,
orden local, ciclos, kana canónico ya enseñado, fuente/licencia explícitas y
metadatos de revisión. También comprueba que `reusesCanonicalItemId` apunte a un
ítem canónico con la misma forma y lectura. Para aliases entre lotes, resuelve
tanto el catálogo como entradas canónicas de tablas previas; compara lecturas
kana, no romaji. Cada fuente registra `accessedAt`
como fecha real ISO; el pipeline lo usa al crear referencias de enseñanza, nunca
asigna la fecha de generación por defecto.

**Entradas y salidas.** `scripts/validate-content-batches.mjs` lee archivos JSON
directos de `src/content/lexicon/` y `src/content/grammar/`, además del catálogo
canónico que aporta IDs, formas, lecciones, unidades y objetivos de kana con una
tarea de recuperación. Devuelve diagnósticos con archivo, ruta del campo y
motivo; no produce ni modifica contenido. Las carpetas ausentes o vacías se
aceptan antes del primer lote. La misma orden ejecuta fixtures positivas y
negativas de schema y ciclos.

**Puntos de extensión y modificación.** La forma versionada y las reglas viven en
`src/content/schema.ts`; el escaneo, catálogo de entrada y fixtures viven en
`scripts/validate-content-batches.mjs`. `npm run validate-content-batches` es
el comando directo; `build:ui` lo consume junto con `check:course`,
`check:lesson-payloads`, `check:media`, `check:themes`, `typecheck:ui` y la
compilación Vite de la UI elegida. `npm run build` conserva la batería histórica
completa. Para cambiar el formato, actualizar tipos, guardias, fixtures y §1 de
`fase-2-tareas.md` en el mismo cambio.

**Compatibilidad y límites.** En el cierre de F2-T2 no se tocó `catalog.ts`, IDs
históricos, Session v1 ni payloads; las tablas de producción siguen vacías. La
ordenación entre dominios usa el orden lexicográfico de los nombres de archivo;
los prerrequisitos dentro del mismo dominio usan orden de lección/patrón. La
comprobación de segmentos detecta formas exactas conocidas, no tokeniza japonés
libre. Un estado `revisado` requiere campos nominales y fecha, pero el validador
no autentica a la persona ni demuestra calidad lingüística, permiso legal o uso
real; un `usado` necesita evidencia de perfiles fuera de esta tabla. F2-T3
respeta la reutilización canónica sin crear objetivos nuevos.

**Evidencia (2026-10-19).** `node scripts/validate-content-batches.mjs` pasó las
fixtures positiva y negativa y encontró 0 lotes productivos. `npm run build:ui`
y `npm run build` terminaron con código 0; el build completo midió 179.646 /
204.800 bytes gzip. Quedan los avisos conocidos de chunks mayores a 500 kB e
import dinámico ineficaz del índice de payloads. El generador T3 y su evidencia
se registran a continuación.

## Implementación del generador de lotes (F2-T3)

**Contrato y flujo.** `scripts/build-content-batches.mjs` lee las tablas
`schema: 1` en orden estable, valida el conjunto y genera
`src/course/content-batches.generated.json`. El artefacto contiene ítems,
objetivos y aristas tipadas, lecciones/tareas con carga diferida, unidades y
partes editoriales, teaching plans y los IDs de recorrido. Los ítems canónicos
referenciados con `reusesCanonicalItemId` se reutilizan sin duplicar ítem ni
objetivos. Las fuentes transfieren al plan `accessedAt` declarado por la tabla;
el generador no asigna la fecha actual.

El artefacto también lleva una proyección compacta de `coverAssignments` para
todas las entradas `selected` de `src/course/cover-plan.json`. `catalog.ts` la
aplica a los destinos estáticos y generados después de ensamblar el catálogo;
el plan sigue siendo la única fuente de selección.

**Tareas, repasos y portadas.** Cada lección léxica con entradas requiere 5–7
palabras y dos pasos de enseñanza. Cada palabra nueva obtiene una tarea guiada
de significado, dos recuperaciones independientes de significado y dos de forma
escrita; la fila de kanji de reconocimiento añade recuperación por respuesta
breve en hiragana. Los patrones proyectan sus ejercicios declarados. El catálogo
construye sus repasos unitarios y global desde esos objetivos y tareas. El
generador añade a `src/course/cover-plan.json` una fila `{ id, targetId,
status: "pending", note }` por cada unidad y lección curricular nueva; al
regenerar, retira primero las filas que había emitido para el artefacto
anterior. No asigna imágenes ni declara cobertura editorial completa.

**Consumidores y modificación.** `src/course/catalog.ts` importa el artefacto
directamente y anexa sus datos al catálogo; `src/course/teaching.ts` incorpora
sus planes. `scripts/generate-lesson-payloads.mjs` recibe esas lecciones por el
catálogo y produce sus payloads mediante el paso existente de `build`/`dev`.
Para modificar el contrato, actualizar `src/content/schema.ts`, el generador,
sus fixtures, esta ficha y §1–2 de `fase-2-tareas.md`. `npm run generate:content-batches`
regenera artefacto y portadas; `npm run check:content-batches` ejecuta el fixture
de integración, comprueba catálogo,
planes, bancos de repaso y portadas, restaura los archivos temporales y revisa
que las salidas productivas estén actualizadas. El build completo corre la
generación antes de producir payloads. `build:ui` mantiene el alcance fijado en
F2-T2.

**Efecto y límites.** La salida inicial permanece vacía hasta F2-T7; el
artefacto vacío no añade lecciones, objetivos, repasos ni portadas al catálogo.
Los consumidores anexan cualquier salida después del prefijo histórico. La
fixture sintética demuestra integración técnica, no calidad lingüística,
licencias, revisión humana, disponibilidad de medios ni uso real. Estados
`generado`/`validado` de una tabla no se elevan por la transformación.

**Evidencia inicial (2026-10-19).** `npm run check:content-batches` pasó una fixture de
cinco entradas (incluido kanji de reconocimiento), un patrón y doce objetivos,
con resolución yōon, soporte sokuon/marca larga, planes, tareas, repasos
unitario/global y portadas pendientes. `npm run build` terminó con código 0 y
midió 179.644/204.800 bytes gzip. No hay tablas productivas; la proyección
vigente contiene cero ítems/lecciones y no produce contenido.

**Lotes productivos (corte 2026-10-20).** D01–D12 se generan desde sus tablas y
mantienen fuentes/IDs append-only; D04 añade 55 entradas léxicas, 6 patrones y
10 lecciones; D05, 54 lemas canónicos, 3 patrones y 10 lecciones; D06, 50 lemas
canónicos, un alias reutilizado, 4 patrones y 10 lecciones; D07, 45 lemas
canónicos, tres alias reutilizados, 6 patrones y 9 lecciones; D11, 45 lemas
canónicos, 6 patrones y 9 lecciones. La revisión humana permanece `draft`.
`validate-content-batches`,
`check:content-batches`, `check:lesson-payloads`, `check:covers`, `check:media` y
`build:ui` pasan. La guardia de recorrido compara cada parte editorial generada
con el estado proyectado desde la tabla; admite `planned` cuando aún no hay
lección enlazada. La QA de D04 en navegador muestreó cinco tarjetas y la de D07
L01, L02, L03, L04 y L06, sin enviar respuestas. Las portadas siguen en vista
previa, los medios de audio de los lotes quedan `planned` y no se declara
contenido `revisado` ni `usado`.

### Lote D12: comparación, elección y lectura integrada (2026-10-20)

Las tablas
[léxica](../../src/content/lexicon/d12-comparacion-lectura-integrada.json) y
[gramatical](../../src/content/grammar/d12-comparacion-lectura-integrada.json)
aportan 45 lemas canónicos, 6 patrones y 10 lecciones. El generador valida y
proyecta los payloads diferidos, repasos y 11 portadas propias; los 7 candidatos
de kanji de D12 quedan asociados a objetivos de lectura. `build:ui`, las guardias
focales y el recorrido Chromium muestreado pasan; el recorrido no envió respuestas.
Las tablas permanecen `validado`/`review: draft`. La auditoría de Fase 3 queda
abierta: el total medido es 646/750 lemas; hay 10 ejemplos de varias oraciones
en D08/D11/D12, sin contrato de pasajes ni evidencia de los 24 requeridos; el
audio no está disponible y el build raíz excede el presupuesto. D03/D06
ajustan asignaciones editoriales duplicadas detectadas por el build integrador;
los checks focales de ambos dominios pasan después del ajuste.

### Lote D11: invitaciones, propuestas y causas (2026-10-20)

- **Contrato y contenido:** las tablas [léxica](../../src/content/lexicon/d11-invitaciones-planes-motivos.json)
  y [gramatical](../../src/content/grammar/d11-invitaciones-planes-motivos.json)
  aportan 45 lemas canónicos, 6 patrones y 9 lecciones. Cubren invitaciones,
  propuestas, respuestas, horario/lugar, causa con から, ayuda y cambios. Las
  entradas anclan fuente JMdict/licencia CC BY-SA 4.0; los ejemplos son originales
  de Shirube. Los candidatos `休・気・無` se integran según el reconocimiento
  declarado por los ítems; las filas mantienen estado `validado` y `review: draft`.
- **Integración y consumidores:** `validate-content-batches.mjs` valida las tablas;
  `build-content-batches.mjs` conserva las diez selecciones de portada y proyecta
  catálogo, objetivos, requisitos, enseñanza y repasos. VOICEVOX no responde y
  las referencias de audio siguen `planned`. Los generadores de `lesson-payloads`
  y `teaching-runtime` actualizan índice y payloads diferidos; no cambian IDs ni
  eventos anteriores.
- **Comprobaciones y evidencia (2026-10-20):** pasan
  `validate-content-batches`, `check:content-batches`, `check:covers`, `check:media`,
  `check:lesson-payloads`, `check:course-route`, `check:teaching`,
  `check:eligibility` y `build:ui`. Chromium muestreó L01, L02, L04, L06 y L09
  sin enviar respuestas. La hoja D11 se inspeccionó en claro/oscuro y tarjeta/
  miniatura; 233/274 portadas quedan asignadas.
- **Límites y siguiente acción:** ejemplos sin revisión lingüística humana, audio
  `planned`, materiales draft y publicación pendientes. La entrada gzip inicial es
  204.773/204.800 bytes. El build completo se reserva para D12; sigue ese dominio
  según el [plan maestro](../plan-maestro/README.md).

### Lote D04: adjetivos (2026-10-20)

- **Finalidad y contenido:** ampliar descripciones de tamaño, distancia, precio,
  temperatura, ritmo, sabor, emociones, lugares y personas. Las tablas
  [`d04-adjetivos-descripcion-valoracion.json` léxica](../../src/content/lexicon/d04-adjetivos-descripcion-valoracion.json)
  y [gramatical](../../src/content/grammar/d04-adjetivos-descripcion-valoracion.json)
  contienen 55 entradas (40 adjetivos い, 14 な y 起きる como verbo de apoyo), 6
  patrones y 10 lecciones. `起きる` permite contextualizar el patrón adverbial de
  N5.13.5; no se cuenta como adjetivo.
- **Reglas, fuentes y recursos:** conserva IDs editoriales N5.13, N5.14 y
  N5.25.5; las entradas registran referencia léxica JMdict NG y licencia
  CC BY-SA 4.0, mientras que ejemplos y contextos forman parte de la autoría del
  lote. Los cuatro kanji candidatos `大・小・高・長` se marcan para reconocimiento;
  el resto queda como exposición. `cover-plan.json` asigna una portada distinta
  a la unidad y a cada lección, con relación por IDs; procedencia y licencia de
  fuentes visuales están en `prototipo-ui/assets/sources/provenance.json`.
- **Generación y efecto en datos anteriores:** tras validar la tabla se ejecutan
  en orden `generate:content-batches`, `generate:lesson-payloads` y
  `generate:teaching-runtime`; las salidas anexan el lote al catálogo y agregan
  payloads diferidos/repasos sin modificar IDs ni intentos previos. Las 55
  entradas y 6 patrones están `validado`; sus 61 registros de revisión siguen
  `draft`.
- **Comprobaciones y evidencia:** el 2026-10-20 pasaron
  `validate-content-batches`, `check:content-batches`, `check:lesson-payloads`,
  `check:course-route`, `check:covers`, `check:media` y `build:ui`. En Chromium se
  muestrearon L01, L02, L03, L05 y L08; las pantallas mostraron sus descripciones
  y requisitos, no se enviaron respuestas y los gates permanecieron visibles.
  La hoja [D04](../../output/cover-sheets/d04-adjetivos-descripcion-valoracion.png)
  se inspeccionó técnicamente y contiene una cubierta de unidad más diez
  cubiertas distintas de lección.
- **Límites y siguiente acción:** no hay audio de enseñanza disponible; las 128
  referencias de audio del lote y el resto de medios pendientes permanecen
  `planned`. No hay revisión lingüística/didáctica humana ni permiso de
  publicación declarado. El siguiente lote es D05, comida y compras, siguiendo
  el [orden maestro](../plan-maestro/fase-2-tareas.md#5-orden-de-dominios-de-la-fase-3-y-justificacion-por-frecuencia-y-utilidad).

### Lote D05: comida, compras y transacciones (2026-10-20)

- **Finalidad y contenido:** construir vocabulario reutilizable para comidas,
  platos, frutas/verduras, proteínas, condimentos, bebidas, precios en yenes,
  pedidos, pago, compra y disponibilidad. Las tablas
  [léxica](../../src/content/lexicon/d05-comida-compras-transaccion.json) y
  [gramatical](../../src/content/grammar/d05-comida-compras-transaccion.json)
  reúnen 54 lemas canónicos nuevos, 3 patrones y 10 lecciones. Cuatro formas
  contextuales de 高い, 安い, おいしい y 甘い enlazan sus IDs canónicos de D04;
  no crean ítems ni objetivos duplicados. Las tablas están `validado` y la
  revisión humana de sus 57 registros nuevos sigue `draft`.
- **Reglas, fuentes y recursos:** las entradas léxicas identifican JMdict y
  licencia CC BY-SA 4.0; el kanji nuevo de precio/agua y otros referentes conserva
  el alcance `recognition` o `exposure` declarado por palabra. Los ejemplos y
  patrones originales atribuyen autoría a Shirube. Cada portada visualiza
  referentes realmente enseñados; unidad y diez lecciones tienen IDs propios,
  fuentes y relaciones registradas en `src/course/cover-plan.json` y
  `prototipo-ui/assets/sources/provenance.json`.
- **Generación y efecto en datos anteriores:** alias resueltos a canonicales D04
  antes de proyectar lote, planes de enseñanza, repasos y payloads. El validador
  de `src/content/schema.ts` ahora coteja la lectura kana y admite entradas
  canónicas de tablas previas; una fixture positiva protege esa reutilización.
  Los generadores `generate:content-batches`,
  `generate:lesson-payloads` y `generate:teaching-runtime` anexan D05 sin
  cambiar IDs ni intentos históricos.
- **Comprobaciones y evidencia:** el 2026-10-20 pasaron
  `validate-content-batches`, `check:content-batches`, `check:lesson-payloads`,
  `check:course-route`, `check:covers`, `check:media`, `build:ui` y
  `git diff --check`. Chromium recorrió L01, L02, L05, L07 y L10; mostró estados
  de vista previa y requisitos, sin enviar respuestas. La hoja
  [D05](../../output/cover-sheets/d05-comida-compras-transaccion.png) se
  inspeccionó técnicamente: contiene once composiciones distintas (unidad +
  diez lecciones), relevantes para su contenido.
- **Métricas y límites:** `metrics.mjs` mide 321 lemas únicos (288 N5), 203
  kanji (53/84 candidatos N5), 124 patrones (107 N5), 153/62 lecciones
  curriculares/repaso, 2.310 tareas independientes y 171/212 portadas; audio
  disponible 0/321 y revisión humana 0/445. El build raíz se difiere hasta D12;
  no hay audio publicable ni revisión humana lingüística/didáctica. El siguiente
  dominio es D06, siguiendo el [orden maestro](../plan-maestro/README.md).

### Lote D07: desplazamientos, estaciones y compañía (2026-10-20)

- **Finalidad y contenido:** consolidar destinos, direcciones, medios de
  transporte, viaje, información de estación y compañía. Las tablas
  [léxica](../../src/content/lexicon/d07-desplazamientos-estaciones.json) y
  [gramatical](../../src/content/grammar/d07-desplazamientos-estaciones.json)
  añaden 45 lemas canónicos, 6 patrones y 9 lecciones. Tres formas contextuales
  (`バス`, `タクシー`, `駅`) enlazan ítems canónicos de D01/D02 y no crean
  objetivos nuevos. Los seis candidatos del lote son `行・来・出・入・車・電`.
- **Contrato, reglas y fuentes:** se conservan IDs editoriales N5.09, N5.10,
  N5.21 y N5.25 con alcances parciales explícitos. Las entradas léxicas
  registran fuente JMdict y licencia CC BY-SA 4.0; ejemplos y patrones son
  originales de Shirube. Los seis caracteres candidatos se marcan para
  reconocimiento según cada lectura; otros kanji quedan en exposición. Los
  destinos de unidad y lección se seleccionan por IDs de contenido reales en
  `src/course/cover-plan.json`, y las obras/versiones/licencias están en
  `prototipo-ui/assets/sources/provenance.json`.
- **Entradas, salidas y consumidores:** el validador recibe las dos tablas JSON;
  `build-content-batches.mjs` resuelve los tres alias a `word.n5.d01.basu`,
  `word.n5.d01.takushii` y `word.n5.d02.eki` antes de producir catálogo,
  objetivos, requisitos, enseñanza y repaso. `generate-lesson-payloads.mjs`
  crea nueve payloads diferidos y sus índices; `generate-teaching-runtime.mjs`
  incorpora los planes. Diez cubiertas propias (unidad + nueve lecciones) se
  generan desde el plan y sus fuentes, sin cambiar los consumidores de UI.
- **Modificación y efecto en datos anteriores:** editar primero las tablas y
  asignaciones por ID; registrar fuentes de imagen en `provenance.json`; ejecutar
  `generate:content-batches`, `generate:lesson-payloads`,
  `generate:teaching-runtime`, `generate:covers` y `render-cover-sheet.mjs`.
  El lote se anexa sin migrar IDs ni eventos históricos; los alias apuntan a
  ítems existentes. La fuente visual de estación `1F689` también reemplaza el
  pictograma genérico de tren anterior en la portada de D02 para distinguir el
  referente; la regeneración actualiza esos SVG/hashes y sus créditos, sin
  cambiar IDs de contenido.
- **Comprobaciones y evidencia:** el 2026-10-20 pasaron
  `validate-content-batches`, `check:content-batches`, `check:lesson-payloads`,
  `check:course-route`, `check:eligibility`, `check:teaching`,
  `check:teaching-flow`, `check:teaching-index`, `check:course`, `check:covers`,
  `check:media`, `build:ui` y `git diff --check`. Chromium mostró L01, L02, L03,
  L04 y L06 en vista previa con gates y sin enviar respuestas. La hoja
  [D07](../../output/cover-sheets/d07-desplazamientos-estaciones.png) se
  inspeccionó técnicamente: las diez escenas son distintas y muestran medios,
  trayectos y referentes enseñados en cada destino.
- **Métricas y límites:** `metrics.mjs` mide 416 lemas únicos (383 N5), 279
  kanji (72/84 candidatos N5), 134 patrones (117 N5), 172/64 lecciones
  curriculares/repaso, 3.008 tareas independientes y 192/233 portadas. Audio
  disponible 0/416, revisión humana 0/550 y 204.773/204.800 bytes gzip. El audio
  sigue `planned` porque VOICEVOX no respondió; las tablas continúan con
  `review: draft`, las cubiertas son vista previa y el build raíz se difiere
  hasta D12. Sigue D08, según el [orden maestro](../plan-maestro/README.md).

### Lote G3 N4 D08: lectura integrada del entorno (2026-10-20)

Las tablas [léxica](../../src/content/lexicon/n4-d08-integracion-entorno.json),
[gramatical](../../src/content/grammar/n4-d08-integracion-entorno.json) y de
[textos](../../src/content/texts/n4-d08-integracion-entorno.json) contienen 62
lemas distintos del pool N4 de 5.187 candidatos, 7 patrones, una lectura y tres
referencias de audio para tareas auditivas independientes. Los ejemplos y el
pasaje conectan salidas de estación, clima, paisaje y cambio de recorrido. Las
12 filas N4.25.1–.6 y N4.26.1–.6 de `curriculum-disposition.json` enlazan la
unidad como `partial-in-demo`.

**Contrato, entradas y consumidores.** Se preservan `schema: 1`, IDs estables,
procedencia/licencia y estado `validado` con revisión humana `draft`. Los 73
caracteres kanji distintos en las formas del lote incluyen 29 no presentes en
D01–D07; estar en una palabra no acredita dominio. Las tablas generan el lote,
11 payloads de lección, runtime de textos, planes de enseñanza, tareas, medios y
shards consumidos por catálogo, elegibilidad, UI y simulador. No cambia Session
v1 ni se migran intentos.

**Modificación y comprobaciones.** Editar primero las tres tablas y las 12
disposiciones; ejecutar `generate:content-batches` → `generate:lesson-payloads`
→ `generate:texts` → `generate:audio` → `generate:teaching-runtime` →
`generate:level-shards`; validar con
`node scripts/validate-content-batches.mjs --domain n4-d08-integracion-entorno`
y simular con `node scripts/simulate-learner.mjs --level N4`. La enseñanza
compacta de medios se regenera después de `generate:audio` para incluir nuevos
refs. Validación, `check:global-course`, `generate:audio --check` y simulación
pasaron; el fixture recorrió F→N4 con 307 lecciones y 0 bloqueos sin motivo.
VOICEVOX no respondió: los tres clips siguen `planned`, 60 refs N4 esperan audio
y no hay revisión humana. `build:ui`, muestra de navegador N4 y build raíz se
reservan para el cierre G3; las portadas continúan pendientes para G8. Sigue
D09. [Alcance N4](../plan-maestro/alcance-n4.md) · [estado](../estado-actual.md).

### Lote G3 N4 D09: cambios, nominalización y referencias indefinidas (2026-10-20)

Las tablas [léxica](../../src/content/lexicon/n4-d09-cambio-nominalizacion-preguntas.json),
[gramatical](../../src/content/grammar/n4-d09-cambio-nominalizacion-preguntas.json)
y de [textos](../../src/content/texts/n4-d09-cambio-nominalizacion-preguntas.json)
contienen 62/62 lemas distintos del pool N4, 7 patrones, una lectura y tres
referencias auditivas independientes. N4.27.1–N4.30.7 (27 IDs) enlazan la unidad
como `partial-in-demo`. Las formas de los lemas exponen 61 kanji distintos, 26
nuevos frente a D01–D08; esto no acredita dominio.

**Contrato y consumidores.** Se mantienen `schema: 1`, IDs estables, procedencia
JMdict/licencia CC-BY-SA-4.0 y ejemplos originales; tablas `validado`, revisión
humana `draft`. Las tablas generan 11 payloads, runtime de texto, planes,
tareas auditivas, medios y shards para catálogo, elegibilidad, UI y simulador.
No cambia Session v1 ni se migran intentos.

**Modificación y comprobaciones.** Se editaron las tres tablas y 27 disposiciones;
se generaron sus proyecciones y se volvió a generar `teaching-runtime` tras
`generate:audio`. Pasaron `validate-content-batches --domain`, `metrics`,
`check:global-course`, `generate:audio --check`, `check:n4-catalog-metadata`,
`build:ui` y el simulador sintético F→N4 (318 lecciones, 0 bloqueos sin motivo).
Chromium mostró las cinco primeras lecciones con el gate de borrador y
prerrequisitos intacto, sin registrar respuestas. VOICEVOX no responde: los
tres clips D09 siguen `planned`; revisión humana pendiente. G3 continúa abierto;
sigue D10. [Alcance N4](../plan-maestro/alcance-n4.md) · [estado](../estado-actual.md).

## Cierre G3 N4 D10-D12 (2026-10-21)

**Contrato y fuentes.** Los dominios `n4-d10-proposito-evidencia-tiempo-conectores`,
`n4-d11-habito-deseo-continuidad` y
`n4-d12-deferencia-integracion` se editan en sus tablas dueñas de
`src/content/lexicon/`, `src/content/grammar/` y `src/content/texts/`, junto
con la disposición editorial por ID. Cada dominio aporta 62 lemas del pool,
7 patrones, 11 lecciones, una lectura y cuatro tareas auditivas. Los kanji en
formas son 79, 82 y 88 respectivamente; el nivel cierra con 744 lemas, 100
patrones, 24 lecturas, 9 escuchas y 60 tareas auditivas independientes.

**Generación y consumidores.** Los generadores producen lotes, textos,
payloads/planes, índice y shards de nivel, que consumen el catálogo, el grafo de
requisitos, la UI y el simulador. Para ampliar contenido, editar primero las
tres tablas y las disposiciones manteniendo IDs estables; regenerar los artefactos
con `npm run generate:content-batches`, `npm run generate:lesson-payloads`,
`npm run generate:texts`, `npm run generate:audio`,
`npm run generate:teaching-runtime` y `npm run generate:level-shards`; validar con
`node scripts/validate-content-batches.mjs --domain {DOMINIO}` y simular el
nivel con `node scripts/simulate-learner.mjs --level N4`. El cambio es
append-only: no migra `Session v1` ni introduce eventos anteriores.

**Evidencia y límites.** Los 244 IDs N4 tienen disposición: 242
`partial-in-demo`, N4.03.6 y N4.07.6 `planned`; las formas contienen 169/169
caracteres candidatos, sin que ello pruebe dominio. Tablas `validado`, revisión
humana `draft`. La simulación F→N4 recorrió 351 lecciones, 9.949 respuestas
cerradas correctas, 96 abiertas sin calificación y 66 tareas omitidas por audio
`planned` con motivo; 0 bloqueos sin motivo. Chromium muestreó cinco lecciones
D08-D12 sin respuestas; `npm run build:ui` y `npm run build` pasan. Se ajustó
`check-course-teaching.mjs` para reconocer los dos IDs legacy N4 por su prefijo
estable y no confundirlos con lecciones generadas D01.

**`SIM-SNAPSHOT-01` resuelto como capacidad compartida.** En `--level N4`, el
simulador conserva la ruta F→N4; antes de N4 exige que F/N5 estén completados,
clona el estado sintético, lo valida con `decodeSession` y comprueba que conserva
lecciones y objetivos presentados. Continúa N4 desde ese snapshot Session v1.
La salida informa niveles y lecciones incluidos. La corrida inicial de cierre G3:
351 lecciones, 9.949 respuestas cerradas correctas, 96 abiertas sin calificación, 66 omisiones
de audio con motivo y 0 bloqueos sin motivo; el snapshot previo contiene 217
lecciones F/N5. La fixture es efímera, no un perfil ni uso real; Session v1 y
datos previos no cambian. `ejecucion-sim-snapshot.md` registra contrato y
comprobaciones. Límites: 75 refs N4 de audio `planned`, revisión humana y 185
portadas para G8. [Alcance](../plan-maestro/alcance-n4.md) · [estado](../estado-actual.md).

## Remediación G3 N4 D01–D03: lecturas de kanji (2026-10-21)

**Finalidad y contrato.** La primera pasada anotó 147 entradas; esta continuación
completa las 180/180 filas con kanji de las tablas léxicas D01–D03. Cada carácter
Han del lema tiene `role: "recognition"` y lectura dentro de la palabra. Se
añadieron 14 objetivos proyectados. Las 15 anotaciones que faltaban se basaron
en las lecturas exactas de JMdict local y el inventario de kanji; no se
segmentaron lecturas por conjetura.

**Fuentes, datos y consumidores.** Las entradas dueñas son
`src/content/lexicon/n4-d01-normas-peticiones.json`,
`n4-d02-experiencia-planes.json` y
`n4-d03-capacidad-favores-razones.json`; las referencias son
`docs/material/kanji/upstream/jmdict-ng/JMdict_e_NG.gz` y
`docs/material/kanji/inventario.json`. El generador proyecta las anotaciones
en objetivos de lectura de kanji y tareas de recuperación, que consumen los
payloads, shards y simulador. No cambian IDs de fila ni la Session v1, y no se
migran intentos o evidencia guardada.

**Cómo modificarlo y evidencia.** Editar primero las tablas fuente; luego correr
`npm run generate:content-batches`, validar cada dominio con
`node scripts/validate-content-batches.mjs --domain {DOMINIO}` y regenerar
metadatos, textos, payloads, audio, enseñanza y shards. El proyector final
contiene 4.592 objetivos. Pasaron los tres validadores de dominio,
`check:content-batches`, `check:texts`, `check:n4`, checks de payloads/shards y
la simulación sintética F→N4. El simulador recorrió 351 lecciones, 12.010
respuestas cerradas correctas, 96 abiertas sin calificación, 66 tareas de audio
`planned` omitidas con motivo y 0 bloqueos sin motivo. Un conteo dirigido sobre
las 180 filas confirma 0 caracteres Han sin anotación `recognition`/lectura.

**Límites y siguiente paso.** La reauditoría Argon de 10/70 graves (14,3 %)
corresponde al corte previo a las correcciones y no certifica el árbol actual;
hay que repetir R-CONTENIDO y alcanzar ≤5 % para cerrar G3. El balance de 148
coincidencias N4→N5 queda explicado por 9 aliases seguros y 139 ítems propios;
el crecimiento neto es +595 frente al objetivo +750 (−20,7 %). `消しゴム` ya
no requiere entrada de grafía mixta: el ítem acepta su lectura `けしごむ`, y el
generador deriva `responseSpec.system: hiragana` de `entry.reading`, de modo que
la conversión integrada produce la alternativa aceptada. El generador rechaza
lecturas de filas léxicas propias que mezclen hiragana y katakana hasta disponer
de una alternativa de un solo sistema; los aliases no generan esa entrada. No
hay una excepción por palabra. La navegación
inspeccionó cinco paneles D01, pero las tareas siguen ocultas por prerrequisitos
y perfil local vacío; faltan cinco lecciones con tareas desbloqueadas y repetir
R-CONTENIDO para alcanzar ≤5 %. Revisión humana sigue `draft`.


## Sistema de escritura del generador desde la lectura aceptada (2026-10-21)

La fuente léxica mantiene la grafía canónica y la lectura como alternativa
escrita cuando difieren. `scripts/build-content-batches.mjs` elige ahora
`responseSpec.system` a partir de `entry.reading`, para que romaji se convierta
en una grafía kana aceptada aunque el lema combine kanji y katakana. El corte
actual halló un único desacuerdo: `word.n4.d10.41` (`消しゴム` / `けしごむ`);
la tarea proyecta `hiragana`, `keshigomu` convierte a `けしごむ` y la evaluación
lo acepta mediante `Item.forms`.

La fixture del generador cubre esa grafía; `npm run check:content-batches`
valida el escenario y los artefactos. Esto no implementa conversión arbitraria
de kana mixto ni acredita IME físico. Si una futura lectura mezcla hiragana y
katakana, se debe bloquear y documentar la fila en vez de inferir otro sistema.
La nueva política conserva IDs, respuestas registradas y Session v1.

La función implementada sigue siendo la del [pipeline G3](#cierre-g3-n4-d10-d12-2026-10-21); esta nota registra la remediación y sus límites.

## Reutilización canónica N5 en N4 D07-D10 (2026-10-21)

**Finalidad y criterio.** Se declararon 47 entradas N4 como aliases de ítems N5
cuando forma y lectura coinciden y cada significado aceptado en N4 ya está
contenido entre los significados del ítem canónico. Todas las filas tenían el
ID canónico en sus prerrequisitos y carecían de audio propio; no se eliminan
sentidos nuevos ni objetivos de escucha.

**Fuentes y consumidores.** Las tablas léxicas de D07–D09 declaran
`reusesCanonicalItemId` hacia `word.n5.*`. Las tablas de gramática D09 y léxico
D10 reemplazaron tres referencias de prerrequisito a esos IDs N4 por sus IDs N5
canónicos. `build-content-batches.mjs` proyecta el objetivo existente y no crea
un segundo ítem/objetivos para esos 47 pares; no cambia sus IDs editoriales ni
datos Session v1.

**Ejecución y evidencia.** Se modificaron tablas de D07–D10, se generó con
`npm run generate:content-batches`, se validaron individualmente los cuatro
dominios y se regeneraron metadatos, textos, payloads, audio, enseñanza y shards.
Pasaron `check:content-batches`, `check:texts`, `check:n4`,
`check:global-course`, `check:media` y la simulación F→N4: 351 lecciones,
11.613 respuestas cerradas, 96 abiertas sin calificación, 66 omisiones de audio
`planned` con motivo y 0 bloqueos sin motivo. La proyección quedó en 1.546
ítems, 4.445 objetivos y 246 lecciones; el catálogo contiene 690 ítems N4.

**Límites y siguiente paso.** Entre 148 pares de forma/lectura N4–N5, 47
aliases nuevos se aplicaron en este tramo; 11 equivalencias exactas restantes
pertenecen a D10–D12. Los otros pares requieren disposición por sentido. El
neto de lemas nuevos sigue en +595 frente a +750 (−20,7 %), explicado por ese
solapamiento, con disposición editorial pendiente. La reauditoría 10/70 (14,3 %)
precede a los cambios; G3 necesita una muestra Argon nueva ≤5 %, resolver el
bloqueo de escritura de `消しゴム`, completar la muestra de navegador y pasar los
builds de cierre antes de G4.

## Disposición de aliases N5 a N4 en D07-D09 tras reauditoría (2026-10-21)

Se revisaron las coincidencias exactas de forma y lectura según D1. La fila
`word.n4.d08.61` (`ずっと`) ahora declara como canónico
`word.n5.d12.g2.02.zutto`: forma, lectura, sentido aceptado y fuente JMdict
coinciden; no aporta kanji ni audio propios. La generación dejó de proyectarla
como ítem N4 duplicado.

Conteo global reproducido desde las tablas: 148 filas N4 coinciden con N5 por
forma y lectura; 65 ya son aliases. De las 83 restantes, 81 aportan al menos
un objetivo N4 de reconocimiento de kanji ausente del canónico N5, por lo que
se conservan como ítems propios con su prerrequisito N5. Solo quedan por revisar
por sentido `word.n4.d11.33` (`子`) y `word.n4.d12.23` (`高校`), ambos fuera de
este tramo. En D07–D09, las otras 58 coincidencias sin alias añaden objetivo de
reconocimiento y permanecen separadas.

La fila fuente y sus proyecciones se regeneraron. Pasan los validadores de
D07–D09, `check:content-batches`, `check:texts`, `check:n4`, `check:media` y la
simulación sintética F→N4 con snapshot F/N5: 351 lecciones, 11.520 respuestas
cerradas correctas, 96 abiertas sin calificación automática, 66 omisiones de
audio `planned` con motivo y 0 bloqueos sin motivo. El conteo de `metrics.mjs`
permanece en +595 lemas N4 nuevos frente a +750; el alias retira un ítem
duplicado, no un lema nuevo.

Esta disposición no cierra G3: la reauditoría posterior a remediación debe
quedar en ≤5 %, siguen pendientes las 15 lecturas ambiguas de D01–D03, la
escritura mixta de `消しゴム` y la revisión de sentido de los dos pares D11/D12.
La muestra final en navegador y `npm run build` también siguen pendientes.

## Remediación G3 N4 D10-D12 (2026-10-21)

**Finalidad y contrato.** Se aplicaron los hallazgos pendientes de la muestra
Argon y se reutilizaron 11 ítems N5 con forma, lectura y sentido coincidentes:
`word.n4.d10.16`→`word.n5.d11.konya`,
`word.n4.d10.32`→`word.n5.d10.suugaku`,
`word.n4.d10.38`→`word.n5.d02.g2.03.hikidashi`,
`word.n4.d10.59`→`word.n5.d08.g2.07.suna`,
`word.n4.d11.03`→`word.n5.d10.shousetsu`,
`word.n4.d11.11`→`word.n5.d08.hoshi`,
`word.n4.d11.23`→`word.n5.d04.nigai`,
`word.n4.d11.40`→`word.n5.d12.sekai`,
`word.n4.d11.45`→`word.n5.d10.suiei`,
`word.n4.d12.24`→`word.n5.d10.koukousei` y
`word.n4.d12.52`→`word.n5.d05.kome`. El proyector usa el objetivo canónico; los IDs
editoriales y las filas originales permanecen estables.

**Fuentes y consumidores.** Cambiaron las tablas léxicas y gramaticales de
D10–D12; las tablas `texts` no tenían hallazgos en este tramo. Se actualizaron
los prerrequisitos de gramática que apuntaban a aliases. G20 ahora ejemplifica
`とき`, `間`, `間に` y `うちに`; sus drills usan una sola cláusula y tiempo
pasado alineado. El nuevo ejemplo `毎日` declara el prerrequisito N5
`word.n5.d06.mainichi`. G23 usa una concesión honorífica coherente con el
dominio, y L35 acepta cuatro traducciones usuales de `高等学校`. G22 ya tenía
la forma correcta `ふえつづけました` en las tablas vigentes y no requirió
cambio. No se añade código ni se migran eventos, IDs ni Session v1.

**Generación y evidencia.** Se ejecutaron `generate:content-batches`, los tres
`validate-content-batches --domain`, metadatos N4, textos, payloads, audio,
enseñanza y shards. Pasan `check:content-batches`, `check:texts`, `check:n4`,
`check:n4-catalog-metadata`, `check:lesson-payloads`/shards,
`check:teaching`, `check:teaching-flow`, `check:teaching-index`,
`check:global-course` y `check:media`. La cobertura global sigue en 1.444/1.444
IDs editoriales + 160/160 IDs T, sin referencias rotas ni ciclos. `metrics.mjs`
registra 1.345 lemas globales, 679 ítems canónicos N4, 100 patrones y 24
lecturas + 9 escuchas. El simulador F→N4 completó 351 lecciones, 11.525
respuestas cerradas y 96 respuestas abiertas sin calificación; omitió 66 tareas
por audio `planned` con motivo y no encontró bloqueos. El snapshot previo de F/N5
valida Session v1 con 217 lecciones completadas.

`npm run build:ui` pasó. La vista previa del navegador mostró cinco lecciones de
D10–D12 (tiempo relativo; acción continua; servicio y formas humildes; lectura y
escucha integradas), con gates visibles y sin enviar respuestas; la última
inspección no registró errores de consola ni red. Vite sí avisó sobre chunks
grandes e import dinámico ineficaz.

**Límites y siguiente paso.** De los 148 pares de forma/lectura N4–N5, 64 ya
tienen alias exacto y 84 requieren disposición por sentido. El neto nuevo N4
sigue en +595 frente a +750 (−20,7 %), desvío explicado por el solapamiento.
La muestra Argon de 10/70 graves (14,3 %) es anterior a estas correcciones: se
debe repetir R-CONTENIDO y llegar a ≤5 % antes de G4. Siguen el bloqueo de
escritura mixta de `消しゴム` y las 15 filas de kanji incompletas D01–D03. Falta
`npm run build` de cierre G3. VOICEVOX no responde; los 297 recursos de audio
están `planned` con motivo. Contenido estructural `validado`, revisión humana
`draft`.

## Restauración de objetivos N4 ocultos por aliases D10-D12 (2026-10-21)

Una comprobación de las salidas de `build-content-batches.mjs` comparó los
objetivos `recognition` de cada fila N4 con los de su canónico N5. El proyector
omite ítem y objetivos de toda fila con `reusesCanonicalItemId`; por tanto, una
coincidencia de lema/lectura no es alias válido si la fila N4 añade reconocimiento
de kanji.

Se encontraron 58 aliases con objetivo de kanji N4 ausente del canónico: D07=21,
D08=22, D09=6, D10=4 y D11=5. Los nueve de D10–D11 se restauraron como ítems
propios en el tramo anterior; en el tramo D07–D09 se restauraron los 49 restantes.
Las 58 filas conservan sus prerrequisitos canónicos N5 y sus lecturas `recognition`.
Tres patrones
gramaticales ahora exigen el objetivo N4 pertinente:
`pat.n4.d10.relative-time`→`word.n4.d10.16`,
`pat.n4.d11.action-phase`→`word.n4.d11.03` y
`pat.n4.d11.directional-change-listening`→`word.n4.d11.45`. Estos son los 49 IDs
restaurados en D07–D09; cada fila ya declaraba el prerrequisito N5 y su
segmentación de lecturas se conservó sin inferencias:

- D07: `word.n4.d07.05`, `.08`, `.10`, `.11`, `.12`, `.17`, `.20`, `.21`,
  `.22`, `.24`, `.25`, `.27`, `.35`, `.38`, `.46`, `.49`, `.52`, `.58`, `.59`,
  `.60`, `.61`.
- D08: `word.n4.d08.03`, `.05`, `.07`, `.08`, `.09`, `.13`, `.14`, `.17`,
  `.21`, `.25`, `.27`, `.28`, `.29`, `.30`, `.34`, `.37`, `.38`, `.42`, `.43`,
  `.44`, `.47`, `.58`.
- D09: `word.n4.d09.02`, `.22`, `.26`, `.29`, `.34`, `.52`.

Los aliases seguros `子` (`word.n4.d11.33`) y `高校`
(`word.n4.d12.23`) se conservan porque no aportan objetivos nuevos; sus
traducciones aceptadas N4 se añadieron a los canónicos N5
`word.n5.d03.ko`/`word.n5.d10.koukou`. También se conservaron
`word.n4.d08.61` (`ずっと`) y `.62` (`もっと`): sus respuestas N4 se unieron a
las respuestas aceptadas de `word.n5.d12.g2.02.zutto` y
`word.n5.d12.motto`; el POS de `ずっと` se corrigió a `adverb` conforme a
JMdict `1006380`. `word.n4.d07.05` y `.27` quedaron como ítems propios, por lo
que sus glosas aceptadas no dependen del canónico.

La reauditoría se hizo sobre `b960a82`; en las tablas vigentes ya estaban
corregidos L19 (`申す`), G17 (`state-change`) y T10 (`service-registration`).
En este tramo se corrigieron además la traducción de
`pat.n4.d09.result-and-preparation`, los dos drills duplicados de
`pat.n4.d09.embedded-questions`, la segmentación de `一週間` y la nota de
`泣く`.

La generación proyecta ahora 1.590 ítems, 4.578 objetivos y 246 lecciones;
`metrics.mjs` registra 1.345 lemas globales y 734 lemas únicos N4 (+595 netos
frente a +750; los 148 solapamientos explican el desvío). Validan D07–D09;
pasan `check:content-batches`, `check:texts`, `check:n4`, medios y
`npm run build:ui` (con avisos de chunks grandes e import dinámico ineficaz).
Simulación F→N4 con snapshot F/N5: 351 lecciones, 11.968 respuestas cerradas,
96 abiertas sin calificación, 66 omisiones de audio `planned` con motivo y 0
bloqueos sin motivo. El snapshot previo valida Session v1 con 217 lecciones.
Siguen pendientes una nueva R-CONTENIDO ≤5 %, las 15 lecturas ambiguas de
D01–D03, escritura de `消しゴム`, muestra final de navegador y `npm run build`;
G4 no se abre todavía.

## Diseño recomendado para Shirube

Separar cuatro capas relacionadas por IDs, sin deducir una de otra:

1. **Índice editorial.** Capítulos y subapartados existentes conservan sus IDs y
   enlaces. `scripts/curriculum.mjs` genera su índice, no lecciones ni requisitos.
   `scripts/material-cobertura.mjs` deriva familias y objetivos tentativos del
   título de cada subapartado; su salida declara esos perfiles como propuestas.
   No editar a mano `docs/material/cobertura.json` ni usar esa clasificación por
   título para desbloquear temas.
2. **Contenido didáctico.** Autoría por familia en
   `docs/material/casos.json`, `muestras.json`, `dialogos.json` y `fuentes.json`,
   según [especificación de material](../material/especificacion.md). Luego de
   validar una familia con casos completos, crear más instancias de datos; no
   componentes de pantalla ni motor por cada capítulo. El prototipo previo está
   en `src/learning/content.ts`, con registros en `src/learning/media.json`; es
   una implementación local y borrador, no catálogo curricular de producción.
3. **Recursos.** Todo audio, imagen, diagrama u otro archivo recibe `mediaId`
   estable, hash, procedencia y versión concreta, autor, licencia y alcance de
   redistribución, atribución, idioma, objetivos que sirve, revisión técnica y
   lingüística separadas, y alternativa accesible. Referenciarlo desde una
   actividad mediante ID, no por título/archivo heurístico. Si el archivo cambia
   sustancialmente, nueva revisión/hash y vigencia explícita. Sin permiso conocido
   queda enlazado o interno; “se puede ver en web” no concede permiso para copiarlo.
   Audio generado se mantiene en borrador hasta escucha/revisión competente.
   Imagen solo cuando aporte referente o contraste necesario; evitar etiquetas,
   texto alternativo o nombre de archivo que revele la respuesta evaluada.
4. **Objetivos, requisitos y memoria.** Objetivos observables tienen modalidad y
   evidencia propia. Los requisitos obligatorios son aristas del grafo dirigidas
   hacia objetivos previos y se evalúan por modalidad. Apoyos, usos en un contexto,
   objetivos relacionados y transferencia son relaciones informativas, nunca
   compuertas obligatorias salvo decisión editorial respaldada para esa actividad.
   La identidad de memoria es una tarea de recuperación objetivo-modalidad, no el
   capítulo, palabra, tema o cada frase donde aparece. La selección curricular y
   su grafo no sustituyen el programador de memoria; el vencimiento de un repaso
   tampoco acredita requisitos curriculares.

### Forma de modelar el grafo

- Registrar aristas tipadas `requires` (obligatoria), `supports` (apoyo opcional),
  `uses-context` (aplicación) y `transfers-to` (uso nuevo). Solo `requires` entra
  en elegibilidad. Cada arista identifica la modalidad del requisito, actividad
  que la justifica, fuente/revisión y estado (`propuesta`, `revisada`, `activa`).
- Un nodo de requisito no puede depender del mismo objetivo evaluado como
  conocimiento previo. La explicación puede enseñar esa novedad y el ejercicio
  guiado puede usar un apoyo; su respuesta no se cuenta como recuperación
  independiente.
- Mantener como máximo seis familias de modalidad ya definidas por Shirube
  (lectura, escucha, teclado, escritura manual, producción escrita y habla), no
  fusionar lectura con escucha o teclado con trazo. La misma actividad puede
  declarar requisitos diferentes en cada modalidad.
- Modelar los nodos como capacidad y modalidad. Validar la unión de todas las
  aristas obligatorias, incluidas las que conectan modalidades diferentes; las
  vistas por modalidad no deben ocultar un ciclo cruzado. Verificar IDs únicos, aristas sin duplicados,
  extremos existentes, ausencia de ciclos obligatorios y evidencia que justifica
  cada arista activa. Reportar aparte requisitos pendientes, nunca “repararlos”
  conectando por similitud de títulos. Las aristas opcionales pueden formar ciclos
  explicativos si el schema los permite, pero tampoco influyen en selección.
- No transformar el grafo editorial completo en un orden lineal. Un vocabulario
  accesible con kana conocidos, por ejemplo, puede conectarse como aplicación
  temprana sin obligar a completar un capítulo; el significado del léxico sigue
  siendo contenido nuevo que debe enseñarse antes de evaluarlo.

### Medios, modalidad y evaluación

Un apartado no recibe imagen o audio solo por tenerlo en el índice. Asociar imagen
cuando la referencia visual o situación ayuda al objetivo; asociar audio cuando se
practica escucha, contraste fonológico o habla. El idioma, transcript/transcripción,
alternativa accesible, licencia y revisión deben concordar con la actividad. En la
prueba se oculta el medio alternativo que revela la respuesta; si se muestra como
apoyo, registrar la ayuda y no contar la respuesta como independiente. No inferir
dominio de habla por audio reproducido, ni pronunciación revisada por voz sintética.

Automatizar lo determinista: estabilidad/unicidad de IDs, revisiones requeridas,
referencias válidas, licencia/procedencia presente, hash de archivo, tipo MIME,
alternativa/transcripción requerida, objetivos/modalidades declarados, variantes
duplicadas, requisitos huérfanos, ciclos obligatorios, uso de objetivo nuevo como
prerrequisito, resultados sin fecha/evento real, e incompatibilidad entre versiones.
La automatización detecta faltantes; no certifica naturalidad, corrección de
significado, accesibilidad real, permiso legal ni que la arista sea pedagógicamente
necesaria. Eso requiere dictamen humano registrado.

### Identidad, revisiones y efecto en progreso

- Mantener `id` al corregir metadato o mejorar texto sin cambiar el objetivo;
  aumentar `revision` y guardar quién/cuándo/qué alcance revisó.
- Si se divide, fusiona o cambia sustancialmente un objetivo, asignar ID nuevo y
  declarar relación de sucesión/reemplazo. No reciclar IDs ni trasladar
  automáticamente historial al objetivo sucesor.
- Cada intento conserva el `activityId`, versión del contenido/evaluador,
  `eventId`, fecha real, modalidad, ayuda/corrección y evidencia original necesaria.
  No cambiar el intento pasado al actualizar respuesta esperada, grafo o audio.
- Las tareas con una revisión de atribución declaran `evidenceRevision` (la
  ausencia equivale a revisión 1); `session.ts` la copia al intento y
  `evidence.ts` solo acredita como independiente la revisión vigente. Los
  intentos anteriores se conservan y se proyectan como práctica con apoyo, sin
  reescribir sus eventos ni incluirlos en el denominador independiente.
- Versionar por separado el schema de contenido, la política de requisitos y el
  scheduler. Al cambiar aristas, regenerar elegibilidad con política versionada;
  al cambiar requisitos de memoria, no reescribir eventos ni dominio. Un evento
  ambiguo, asistencia, pausa o fallo técnico no debe producir una nota de memoria
  inventada.
- Guardar por qué se ofreció la actividad, las versiones de reglas/contenido y los
  requisitos satisfechos. Mantener IDs/eventos de la demo actual; no migrar su
  secuencia al motor completo antes de definir la traducción de evidencias.

**Tareas generadas y versiones de evidencia.** `catalog.ts` declara el campo
opcional `Task.evidenceRevision`; el generador lo emite para tareas cuyo estímulo
cambia de modo que altera qué información se entrega antes de responder. Los
drills gramaticales pueden declarar la misma revisión en su tabla fuente. Al
responder, `session.ts` guarda la revisión opcional en `Attempt`; ausencia en un
intento anterior se interpreta como revisión 1, por lo que `decodeSession` lo
conserva bajo Session v1. `evidence.ts` deduplica por tarea, revisión y ronda; si
la revisión histórica no coincide con la actual, conserva el intento como apoyo
y no lo atribuye a recuperación independiente. Para modificarlo, subir la
revisión solo de las tareas cuyo contrato de evidencia cambie, regenerar lotes y
payloads, y ejecutar `check:content-batches`, `check:lesson-payloads`,
`check:unit-evidence`, `check:profiles` y `check:learning-report`. No editar ni
migrar eventos guardados.

## Dónde trabajar en este repositorio

| Cambio | Fuente editable / responsable | Evitar |
|---|---|---|
| Añadir familias y criterios | `docs/material/especificacion.md`; casos representativos en `docs/material/casos.json` y `muestras.json`; ejemplos conversacionales en `dialogos.json` | Añadir requisitos curriculares a partir de títulos o editar la salida de cobertura generada. |
| Procedencia/licencias de fuentes | `docs/material/fuentes.json`, `docs/material/licencias-y-carencias.md`, revisión en `revision-linguistica.md` | Tratar un enlace como permiso de redistribución o audio TTS como pronunciación aprobada. |
| Requisitos de producción por tema | Primero autoría validada en archivos fuente del material; mantener `requisitosEspecificosPorRevisar` hasta que exista evidencia para una arista concreta | Rehacer `scripts/material-cobertura.mjs` para adivinar dependencias. |
| Validación reproducible | Ampliar `scripts/material-audit.py`, reutilizando su función `dag()` y controles de duplicados/ciclos/huérfanos, para el catálogo de producción separado por modalidad; la auditoría actual solo valida `muestras.json.capacidadesMuestra` | Otro generador paralelo o correr auditorías que sobrescriban evidencia sin registrar alcance/fecha. |
| Generación editorial/cobertura | `scripts/curriculum.mjs` y `scripts/material-cobertura.mjs` solo si cambia la derivación del índice; conservar IDs y regenerar por comando existente | Escribir manualmente `src/generated/` o reclasificar los 1604 subapartados como lecciones. |
| Contrato del motor | Cuando la muestra/familia esté aprobada, contrato compartido y motor bajo `src/learning/study-contract.ts`, `content.ts`, `engine.ts`; medios en `media.json`, guardado/revisión en `store.ts` y respaldo en `backup.ts` | Cambiar la demo aislada creyendo que ello actualiza el motor; reconstruir selector o scheduler por bloque. |
| Secuencia de repasos | Especificación/versiones en docs de memoria; estado/política del motor solo en el hito correspondiente, con migración y evidencia | Convertir `shirube-pilot-intervals-v1` en FSRS por similitud, ni confundir repaso de sesión con vencimiento futuro. |

La siguiente ampliación puede preparar una fuente canónica de aristas de
producción con IDs a objetivos, modalidad y `requires` tipado solo después de que
la primera familia complete autoría/revisión; por ahora la muestra y el validador
actual sirven para probar la regla. Si se crea ese registro, hacer que auditoría lo
lea junto a los catálogos existentes. No añadir todavía un segundo generador de
contenido.

## Evidencia consultada

### Documentación y repositorios primarios

- Shirube: [construcción por hitos](../construccion-del-curso-completo.md),
  [especificación de material](../material/especificacion.md),
  [método de elegibilidad/frecuencia y límites de implementación](../metodo-adaptativo-frecuencia-kanji-y-despliegue.md),
  [contratos y límites de la app local](../ux/contratos-y-auditoria.md). Las tres
  primeras son propuestas fechadas 2026-10-11; el contrato detalla qué no está
  implementado aún.
- [Manual de Anki: notas, plantillas y tarjetas](https://docs.ankiweb.net/getting-started.html#key-concepts)
  y [media](https://docs.ankiweb.net/media.html), consultados 2026-10-15. Una nota
  alimenta una o más tarjetas; revisión y medio se guardan a nivel propio, y su
  herramienta detecta archivos ausentes/no usados. Es patrón para separar datos de
  tarjeta y medios, no prueba que una tarjeta mida competencias complejas.
- [Manual de Anki: FSRS](https://docs.ankiweb.net/deck-options.html#fsrs),
  consultado 2026-10-15. Deseada retención y parámetros dependen del historial; el
  manual advierte límites al reconstruir historia ausente. Cambiar algoritmo o
  parámetros no justifica reinterpretar intentos antiguos.
- [FSRS4Anki y especificación de algoritmo](https://github.com/open-spaced-repetition/fsrs4anki/wiki/The-Algorithm)
  y [go-fsrs API](https://github.com/open-spaced-repetition/go-fsrs), consultados
  2026-10-15. El scheduler usa estado y valoración de revisión; API diferencia
  estado, nota/evento y función de reschedule/replay. La matemática de intervalos
  no modela el grafo curricular de Shirube.
- [FSRS Optimizer: esquema de review logs](https://github.com/open-spaced-repetition/fsrs-optimizer),
  consultado 2026-10-15. Requiere logs con IDs, fechas, calificación y estado para
  ajustar parámetros; los datos pobres no se reemplazan con títulos del temario.
- [Kolibri / ricecooker y jerarquía de contenido](https://github.com/learningequality/kolibri),
  [repositorio y guía de ricecooker](https://github.com/learningequality/ricecooker),
  consultados 2026-10-15. Es referencia de canalización/editoría e importación,
  no componente a instalar en Shirube.
- [H5P, paquete y manifiesto `h5p.json`](https://github.com/h5p/h5p-php-library/blob/master/doc/spec_en.html),
  consultado 2026-10-15. El paquete identifica nombre, idioma, autor, licencia,
  dependencias/versiones y contenido/medios; no sustituye una procedencia/licencia
  por archivo lingüístico ni nuestros objetivos.
- [H5P: recomendaciones por tipo de contenido](https://help.h5p.com/hc/en-us/articles/7505649072797-Content-types-recommendations)
  y [estado de accesibilidad por tipo](https://help.h5p.com/hc/en-us/articles/7505444789405-Accessibility-statement-for-H5P-com),
  consultados 2026-10-15. Evaluación reportada por tipo, con versiones/cobertura
  concretas y limitaciones; no asumir que una plantilla común hace accesibles todos
  los tipos.

### Issues, foros y experiencias de usuarios (no son normas)

- [Kolibri GitHub: limpieza de metadatos de contenido](https://github.com/learningequality/kolibri-library/issues/30),
  issue abierto en 2026. Su plan distingue corrección puntual en Studio frente a
  scripts reejecutables según origen del dato. Es un caso de mantenimiento concreto,
  no estimación de esfuerzo de Shirube.
- [Anki Reddit: sibling cards y auto-dispersal entre dispositivos](https://www.reddit.com/r/medicalschoolanki/comments/1tj18al/auto_disperse_siblings_not_working_fsrs_helper_add_on/),
  mayo de 2026. Usuarios discuten que una opción del add-on puede ejecutarse solo
  donde el add-on tiene acceso; muestra la diferencia entre scheduler principal y
  postproceso del plugin, no prueba frecuencia del problema.
- [Anki Reddit: media ausente en mazos compartidos](https://www.reddit.com/r/medicalschoolanki/comments/1rhl6di/missing_media_from_decks/),
  marzo de 2026, y [archivos de audio no usados](https://www.reddit.com/r/Anki/comments/1r1ay7t/unused_files_90033/),
  febrero de 2026. Reportes de usuarios sobre sincronización, referencias faltantes
  y residuos; justifican herramienta de verificación de media, no controles de
  licencia ni conclusiones estadísticas.
- [H5P GitHub: problemas abiertos de reflow/teclado/foco](https://github.com/h5p/h5p-php-library/issues),
  issues abiertos consultados 2026-10-15 (entre ellos #294 por ancho 320px y #292
  por foco visible). El rastreador muestra asuntos concretos del repositorio, no
  una auditoría global de H5P ni del prototipo Shirube.

## Límites y próximo paso

El inventario cubre 258 capítulos/1604 subapartados editoriales, no 1604 lecciones.
El DAG en `material-audit.py` prueba solo la muestra presente; el motor global,
dependencias finas, gestión de versiones y scheduler FSRS no están implementados.
La próxima acción concreta es cerrar una familia representativa con objetivos y
modalidades explícitos; después añadir sus requisitos revisados a una fuente
canónica y ampliar el auditor existente para detectar referencias inválidas,
ciclos y huérfanos por modalidad. Registrar resultados como evidencia de esa
familia, sin promover el resto del catálogo.

## Proyección de producción contextual y versión de evidencia (2026-10-21)

**Finalidad y contrato.** Una tarea `form.context` de escritura independiente no
debe mostrar en su estímulo la misma forma que pide producir. El proyector común
usa el ejemplo existente y sustituye cada aparición exacta del lema por `＿＿`;
la consigna pide la forma japonesa de diccionario que corresponde al contexto.
Si el estímulo cambia, la tarea lleva `evidenceRevision: 2`. Se conservan sus IDs,
objetivo, modalidad y modo independiente. La fixture comprueba que el lema no
aparece, el hueco sí y la tarea sigue independiente.

**Fuente, flujo y consumidores.** La regla vive en
`scripts/build-content-batches.mjs`; la tabla dueña sigue siendo la de léxico.
La revisión fluye por `src/content/schema.ts`, `src/course/catalog.ts`,
`src/course/session.ts` y `src/course/evidence.ts`, hasta los payloads y la
vista existente. Cambiar el comportamiento requiere editar el proyector, validar
el entero positivo en el esquema y añadir fixtures para estímulo y atribución.
Regenerar con `npm run generate:content-batches` y
`npm run generate:lesson-payloads`; no parchear derivados.

**Efecto en datos anteriores y límites.** Session v1 sigue aceptando intentos sin
`evidenceRevision` como revisión 1. Los intentos históricos se conservan sin
reescritura; cuando la tarea vigente usa revisión 2, esos intentos se clasifican
como asistidos y no acreditan recuperación independiente con el estímulo nuevo.
Los intentos nuevos guardan la revisión de su tarea. La regla aplica a cualquier
ejemplo léxico que revele el lema; no agrega excepciones por palabra. El hueco
puede requerir ajuste si cae dentro de una colocación; la auditoría Sol 6.1 nueva
debe cotejarlo. No cambia contenido `draft` a revisado ni acredita uso real.

**Evidencia.** Fixtures de generación y `check-unit-evidence.mjs` cubren la
nueva revisión y los intentos anteriores; pasaron `check:content-batches`,
`check:lesson-payloads`, `typecheck`, `check:profiles`,
`check:learning-report`, `check:n4`, `check:texts`, `metrics.mjs`,
simulación F→N4 y `build:ui`. El build integral (`npm run build`) pasó con
69.127/204.800 bytes gzip de entrada. Tras la simulación, preview aislado abrió
cinco lecciones N4.01.1–N4.02.1 con su primera tarea habilitada; no se añadieron
intentos durante la inspección. La sesión es sintética y no constituye uso real.

**Siguiente paso y límites.** G3 espera una reauditoría R-CONTENIDO de Sol 6.1
sobre el SHA inmutable de este corte, con ≤5 % de hallazgos graves. Revisión
humana sigue `draft`; audios N4 permanecen `planned` y la muestra técnica no
aprueba contenido ni publicación.

## Propagación de revisión de evidencia a tareas N4 (2026-10-21)

**Finalidad y contrato.** Cuando cambia el estímulo de una tarea, la revisión que
la identifica debe sobrevivir todos los pasos hasta el intento y sus
consumidores. La ausencia en un intento Session v1 equivale a revisión 1; una
tarea vigente en revisión 2 conserva el intento anterior, pero no lo atribuye
como recuperación independiente actual.

**Fuente, flujo y consumidores.** Las tablas/proyectores declaran
`Task.evidenceRevision`. `scripts/generate-lesson-payloads.mjs` lo codifica en la
tupla compacta de tarea; el índice pasa a esquema 9. `src/course/catalog-runtime.ts`
lo restaura en el catálogo eager. `taskFromLessonPayload` compara la revisión
normalizada del payload y del runtime y falla explícitamente ante una
discordancia. `recordAnswer` persiste la revisión recibida. La comparación
compartida `evidenceRevisionMatches` en `session.ts` rige `evidence.ts`,
`eligibility.ts`, `reviews.ts`, `learning-report.ts` y `overview.ts`: ningún
consumidor atribuye una respuesta de revisión anterior como recuperación de la
tarea actual.

**Cómo modificar y efecto en datos anteriores.** Cambiar la tabla o proyección
responsable, no los payloads generados a mano; ejecutar
`npm run generate:lesson-payloads` y `npm run generate:level-shards`. Session v1,
IDs, eventos y respuestas anteriores quedan intactos: los eventos sin campo
siguen representando revisión 1 y pasan a apoyo cuando el estímulo actual es
revisión 2. No se reescriben perfiles ni se inventa evidencia.

**Comprobaciones y límites.** `check:lesson-payloads` contrasta fuente, runtime,
payload e hidratación para las **1.095 tareas versionadas**; incluye rechazo de
revisiones discordantes. `check:unit-evidence` separa un intento antiguo sin
revisión de uno nuevo y verifica lo que `recordAnswer` guarda. `check:eligibility`
confirma que solo la revisión actual habilita el hecho de recuperación;
`check:reviews` que el historial antiguo no resuelve un fallo vigente;
`check:learning-report` que la primera respuesta se calcula por revisión;
`check:home` que Inicio excluye el acierto obsoleto. También pasan `typecheck`,
`build:ui` y `npm run build`; la entrada mide **69.123/204.800 bytes gzip**. Los
fixtures son sintéticos y no leen ni alteran perfiles. Chromium headless navegó
a `/#historial` y encontró «MI APRENDIZAJE», «Tu evidencia» y «Registro de
respuestas». El snapshot de T3 Preview agotó dos veces 15 s; se completó el
recorrido con Chromium local. G3 sigue abierto hasta la nueva auditoría Sol 6.1;
la [continuidad](../continuidad-y-orden.md) registra el alcance.

## Remediación R8 G3 N4: proyección compartida y correcciones (2026-10-21)

- **Finalidad y estado:** implementación y comprobación de las recomendaciones
  R8. Sol 6.1 auditó el SHA `40d17d7ca5f4e3eaa532c8740dacf89033ede461` y encontró
  0/70 graves; se corrigieron los patrones compartidos de proyección y las filas
  gramaticales/textuales señaladas. G3 queda cerrado por las salidas del plan,
  sin promover revisión humana.
- **Contrato:** `meaning.context` identifica el lema; `reading.context` pide su
  lectura de diccionario; `form.context` pide la forma de diccionario con la
  glosa española y oculta el lema si ya aparece en el ejemplo. Los cambios de
  estímulo/alcance se versionan. La misma regla se aplica a todas las tablas que
  consumen el proyector, incluidas N5 y N4.
- **Fuente responsable:** `scripts/build-content-batches.mjs` y sus fixtures;
  tablas dueñas en `src/content/grammar/` y `src/content/texts/`; contrato de
  ejemplos/tareas en `src/content/schema.ts`. `alternateAnswersEs` solo acompaña
  ejemplos con `audioRef`; las alternativas declaradas se propagan a la tarea
  auditiva.
- **Funciones y consumidores:** `buildProjection` genera tareas de lección y
  repaso; `generate-text-runtime.mjs`, `generate-lesson-payloads.mjs` y
  `generate-level-shards.mjs` reflejan las fuentes. La revisión llega hasta
  Session v1 y la comparación existente de evidencia. No se cambian IDs,
  Session v1 ni el contenido previo de perfiles.
- **Reglas y fuentes:** R8 propone correcciones por fila; los cambios comunes se
  implementan una vez en el proyector, y los casos de gramática/textos en su
  tabla. La [auditoría R8](../plan-maestro/auditoria-n4-reauditoria-2026-10-21-sol61-40d17d7.md)
  conserva su alcance exacto; 0/70 graves no equivale a revisión humana.
- **Cómo modificar:** editar tablas fuente, ajustar el proyector común solo si
  cambia el contrato general, ejecutar `npm run generate:texts`,
  `npm run generate:content-batches`, `npm run generate:lesson-payloads` y
  `npm run generate:teaching-runtime`/`generate:level-shards`; nunca corregir
  JSON derivado a mano.
- **Persistencia:** tareas cuyo prompt, estímulo o respuesta cambió reciben
  `evidenceRevision` 2 o 3 según el alcance. Se preservan IDs y eventos previos;
  las respuestas históricas no se atribuyen a la nueva revisión. Session v1 no
  requiere migración. El esquema valida revisiones positivas.
- **Recursos/dependencias:** los 75 refs N4 de audio siguen `planned` con motivo;
  no se publica ni se simula escucha para ellos. Se añadieron alternativas
  españolas donde la tabla declara variantes de traducción antes de habilitar
  los clips correspondientes.
- **Comprobaciones:** el 2026-10-21 pasan validación de las 24 tablas,
  `check:texts`, `check:content-batches`, `check:lesson-payloads` (3.543
  revisiones versionadas), `check:course`, `check:eligibility`, `check:reviews`,
  `check:learning-report`, `check:unit-evidence`, `build:ui` y `npm run build`
  (69.126/204.800 bytes gzip). Simulación sintética F→N4: 351 lecciones,
  12.010 respuestas cerradas, 96 envíos abiertos sin calificar, 66 clips
  `planned` omitidos con motivo y 0 bloqueos sin motivo. Chromium aislado abrió
  las cinco lecciones iniciales N4 con primera tarea habilitada; los intentos
  permanecieron en 6.124. El preview T3 agotó dos snapshots de 15 s; la
  comprobación local se hizo con Chromium.
- **Pendiente:** revisión humana continúa `draft`; no hay audio N4 publicable ni
  uso real acreditado. N4 tiene 734 lemas únicos dentro de ±10 % del presupuesto
  de 750; 139 formas repetidas respecto a N5 conservan objetivos N4 propios y
  explican el neto global de +595. El desvío queda visible para el recuento
  global de G7. [Alcance N4](../plan-maestro/alcance-n4.md) · [R8](../plan-maestro/plan-remediacion-r8.md).

## C02 — resolución, alias y prefijos (2026-10-23)

`lexicalResolution` declara decisión estable, ID JMdict y sentidos admisibles;
`lexical-resolution.ts` contrasta la pareja y las excepciones transparentes,
cuya composición debe cubrir la forma/lectura completas en orden. El anclaje
común escribió 1.253 decisiones mecánicas en N4/N3 y sus canónicos. Las glosas,
registro y ejemplos permanecen `draft`; no equivale a selección semántica humana.

`src/content/entry-objectives.ts` es el contrato común para validador y proyector:
un alias reutiliza objetivos canónicos unívocos para cada modalidad requerida,
puede usar un subconjunto de un canónico más rico y no oculta una modalidad nueva.
Se retiraron aliases de 安い/読む que ocultaban reconocimiento nuevo; sus IDs de
fila se conservan y sus objetivos propios no aumentan lemas deduplicados.

`preserveContentTaskPrefix` mantiene cada posición e identidad anterior (ID,
ítem, kind, mode y objetivo); nuevas tareas al final, eliminación/cambio exige
migración. Cotejo integrado contra `29d8fad`: 306 lecciones y 14.537 posiciones
históricas intactas; banco nuevo 14.664 tareas. No acredita todavía la migración
de cursores de enseñanza cuando cambia un modelo, que sigue pendiente en C02.

`evidenceRevision` de entrada añade su revisión a las revisiones existentes de
plantilla sin modificar el default anterior. La lectura irregular どうり se corrigió
a どおり (JMdict 1432930); el ejemplo ahora usa el sufijo en 計画通り y las ocho
tareas de esa entrada aumentan revisión, conservando eventos viejos. No hay
excepciones por palabra en evaluadores.

Comprobado: 28 tablas de cada familia válidas; prepare reproducible exit0;
70 pruebas integradas y typecheck exit0, además de la nueva regresión de variante
no mostrada. Prefijos, propuesta/escritura y límites en
`output/verification/c02-pool-20261023/`. Falta cerrar contratos de densidad,
coherencia editorial/proveedores globales y revisión de cursores antes de C02.

## C02 — proveedores reales de texto (2026-10-23)

`text-runtime-contract.mjs` cuenta caracteres de forma/lectura efectivamente
presentadas por objetivos reading en pasos docentes de la ruta; no considera
repasos ni variantes aceptadas que no se mostraron. No segmenta ni certifica
semánticamente todo el léxico o gramática. Se repararon siete pasajes: N5 D01 usa
léxico ya presentado y demostrativos básicos; N4 evita 揺 futuro y presenta わたし
en kana antes de su kanji. Se versionaron tareas; no se perdieron intentos.

El generador produce primero metadatos estructurales/de voces desde tablas,
sin depender de payloads antiguos. `--check` verifica después proveedores contra
la ruta y payloads nuevos, además de comparar el derivado. Así el orden común
es generar → validar, sin aceptar un índice previo como enseñanza del curso nuevo.
`prepare:course` no sustituye `check:texts`; build/build:ui lo conservan. Pasan
check:texts (70 pasajes/148 tareas/56 turnos) y la regresión de variante no mostrada;
estados editoriales humanos siguen draft. Evidencia en el directorio C02 de arriba.

## C02 — coherencia editorial F–N1/T (2026-10-24)

`curriculum-disposition-links.mjs` contrasta en todas las bandas la relación recíproca entre fila editorial, unidad, parte y lección. Una parte `implemented` requiere al menos dos oportunidades independientes; esto no aprueba su contenido. `reconcile-curriculum-links.mjs` propone por defecto, escribe solo con `--write`, conserva estados y rechaza deferidos contradictorios. Los enlaces demostrados N3/T pasan de `planned` a `partial-in-demo`, sin promoverlos a completos.

Para modificar, editar las tablas/disposición dueñas, generar y contrastar con `check:global-course`; no añadir excepciones al verificador. Las sesiones no cambian. Tres pruebas focales pasan; el chequeo integral conserva 1.444 IDs F–N1 y 160 T, 53.689 relaciones y cero violaciones en el catálogo actual. Evidencia: `output/verification/c02-pool-20261023/check-global-integrated.log` y `disposition-links.json`. No cierra C02: densidad y migración docente siguen en integración; N2/N1 no tienen producción.

## C02 — densidad y revisiones (2026-10-24)

**Contrato y fuentes.** `production-policy.json` y `production-density.ts` son la autoridad D14: lemas distintos por forma/lectura normalizadas, márgenes F–N4 4–8 y N3–N1 6–10, máximo dos patrones nuevos. Se infiere la clase de toda lección; un rótulo no evita el límite. `support` requiere motivo, no crea objetivos léxicos principales ni cuenta en cobertura; `reuse` exige enlace canónico. La validación rechaza tipos malformados sin depender de `.trim()` sobre datos desconocidos. El generador consume esa validación; se retiró su mínimo paralelo de cinco filas.

`GrammarPattern.teachingLessonId` ubica el modelo; `lessonId` conserva el banco histórico. Las dos fuentes N5 con tres patrones presentan ahora 欲しい en D10/l07 y どちら en D12/l03. Las tareas permanecen en l09/l05 con sus IDs/posiciones; el modelo del banco pasa a repaso sin introducir objetivos. `requiredIntroducedObjectiveIds` exige ver el modelo anterior y el orden de ruta exige un proveedor previo. Las partes enlazan ambas ubicaciones. Los ejemplos nuevos de enseñanza reciben IDs propios; los originales permanecen en el banco. El generador declara `supportObjectiveIds` para objetivos canónicos de otra unidad sin sumarlos al denominador principal.

**Correcciones y datos previos.** D12/どちら conserva solo los requisitos usados por sus modelos/ejercicios (北・南・右・左・どちら・近い y kana). Se corrigieron el español y la respuesta incongruentes de 近い; la tarea escrita y la tarea de traducción del ejemplo tienen revisión 2, sin modificar el clip japonés. Las revisiones de una tarea fuente se transmiten al repaso derivado. Esto completa la atribución de la lectura corregida どおり, también en los bancos.

El baseline `session-v1-order-baseline.json` sigue intacto. `session-v1-content-revisions.json` documenta 34 transiciones exactas: un ítem, tres objetivos y treinta tareas. Cada registro previo fue cotejado con el hash original y la fuente histórica; el checker exige el nuevo hash exacto, identidad estable y revisión de evidencia mayor en las tareas. Las pruebas negativas rechazan transiciones ausentes, stale, baseline alterado, reasignación de identidad y revisión no incrementada. No es una lista de excepciones del evaluador; solo permite comprobar las correcciones autorizadas sin declarar inmutable todo contenido defectuoso. Para otra corrección se revisa su transición, no se reemplaza el baseline.

**Archivos y consumidores.** Fuentes: `src/content/{schema,production-density}.ts`, las dos tablas gramaticales N5 y `scripts/build-content-batches.mjs`. Consumen catálogo, payloads, índice docente, elegibilidad y repasos. El versionado docente conserva la cobertura histórica de cada paso; la sesión reabre modelos modificados sin inventar eventos ni mover el cursor de tareas. [Contrato docente](ensenanza-y-aplicacion.md#c02--revisiones-docentes-e-historial-2026-10-24).

**Evidencia y límites.** `output/verification/c02-integrated-20261024/` conserva validación de 28 tablas por tipo, fixture del generador con cuatro lemas y apoyo sin objetivos, checks de ruta/elegibilidad y sesiones, hashes de transiciones y logs. `output/verification/c02-teaching-browser-20261024/browser.json` verifica en Chromium la reapertura y regreso a pregunta 1/ronda 7/borrador, evento histórico intacto y nueva presentación con fecha real. C02 cierra con 91 pruebas Vitest, typecheck, build UI y guardias finales exit 0; estos contratos no aprueban semánticamente los 1.253 anclajes mecánicos ni completan N2/N1 o los medios.

La proyección conserva también el orden de objetivos de cada unidad conforme al manifiesto global: los objetivos recién creados se anexan y no desplazan los históricos. `check-lesson-payloads.mjs` verificó la equivalencia exacta fuente/compacto y 4.773 revisiones de evidencia a través de fuente, runtime, payload e hidratación. No se duplicó la lista completa de objetivos dentro del protocolo compacto para resolver un desacuerdo de orden.

## C07 — modelos de lectura D02/D06 (2026-10-24)

Se corrigieron cuatro tareas abiertas de `texts/n5-d02.json` y `n5-d06.json`, sin mover IDs, orden ni cuerpos. D02 distingue los dos objetos que no están encima del escritorio (bolso debajo y silla delante), responde silla junto a la ventana y libro en la estantería. D06 conserva mañana con です y la semana pasada con でした. Cada prompt/modelo/criterio modificado tiene revisión 2; la tarea sobre hoy ya era coherente y se conserva. Las respuestas siguen enviadas para revisión humana, sin scoring automático.

`check-n5-text-h03.mjs` verifica fuente/contrato y las relaciones/tiempos concretos; exit 0. Los cuatro cambios nuevos se añadieron al registro exacto de transiciones históricas, conservando las 34 transiciones previas y el baseline original. Derivados actualizados por Root; el control de payloads conserva 4.777 revisiones fuente/runtime/payload/hidratación. Commit candidato `eae4e1d`, integrado `d71683e`. No cierra toda C07 ni aprueba revisión humana del curso. La continuidad se registra en su cola.

## C07 — estímulos independientes D09–D12 (2026-10-24)

Revisadas las 58 tareas independientes de los cuatro dominios y conservados los
29 modelos guiados. Las doce independientes de D12 mostraban la oración japonesa
resuelta: ahora reciben contexto en español y aumentan `evidenceRevision`.
Consignas, respuestas aceptadas, IDs, orden y movimientos docentes C02 se conservan.
La fuente es `src/content/grammar/d12-comparacion-lectura-integrada.json`;
`check-n5-hidden-models-d09d12.mjs` detecta copia normalizada de respuesta/ejemplo,
pero no certifica toda la semántica ni la graduación de los textos.

La integración regenera contenido, enseñanza, payloads e índices. El registro
`session-v1-content-revisions.json` conserva 49 transiciones exactas desde el
baseline congelado, incluidas las propagaciones históricas; no se sustituyó la
fixture original. Evidencia: `output/verification/c03-20261024/` (historial,
`integrated-hidden-models.log`, `integrated-review-session.log`). C07 sigue abierta
por las demás familias y la producción/aceptación F–N5.

## C07 — variantes españolas, primera corrección (2026-10-24)

Se recuperan siete correcciones de D01–D06 y nueve de D07–D12: alternativas
españolas explícitas, revisión de evidencia incrementada y referencias JMdict de
おばさん/つける corregidas. Las pruebas SSR de los candidatos comprobaron 21 y 28
respuestas positivas/negativas con `recordAnswer`; la validación N5 combinada se
registra en `output/verification/c03-20261024/c07-meanings-source-validation.log`.
La guardia D07–D12 conserva las otras 130 candidatas como `pending-individual-review`:
el motivo genérico del candidato no acredita una decisión semántica individual.
Los derivados/ledger se integrarán al terminar esa familia; no se declara H01
cerrada ni se altera el evaluador por palabra.

## C07 — sentidos aislados y contextuales (2026-10-24)

Las 146 candidatas con glosa española compuesta recibieron decisión explícita:
7 de D01–D06, 9 conocidas de D07–D12 y las 130 restantes (68 + 62). La integración
revisó 25 decisiones donde un único ejemplo eliminaba sinónimos o sentidos
docentes de la palabra aislada; 7 entradas delimitan además el primer ejemplo
con `contextAcceptedMeaningsEs`. No se separaron todas las glosas automáticamente.
JMdict NG local respalda forma/sentidos citados; la selección española sigue
siendo autoría del curso, sin atribuir revisión humana.

`schema.ts` comprueba que la lista contextual no esté vacía y sea subconjunto
de `acceptedMeaningsEs`. El generador conserva las alternativas del ítem y
proyecta la lista contextual en `Task.acceptedAnswers`; evaluación y feedback
comunes la consumen para meaning. Sin esa lista se conserva el contrato previo.
Por ejemplo, 確か admite certeza y recuerdo tentativo aislados, mientras el primer
ejemplo adverbial evalúa solo recuerdo tentativo. No hay ramas por palabra en
el evaluador. Se sustituyó la notación editorial «opuesto/a» por respuestas
naturales de género, y se corrigieron tres traducciones españolas provisionales.

Las revisiones de entrada invalidan evidencia anterior en tareas/bancos, no
reescriben intentos. El ledger conserva 1.806 transiciones exactas contra la
fixture original: 147 ítems (incluido 通り anterior), 3 objetivos y 1.656 tareas.
Pasan prefijos 432/81/20.922, cursores legacy y 20k. El chequeo docente detectó
un caso intermedio revisado con pasos posteriores ya vistos: `advanceTeaching`
ahora busca el primer paso pendiente y vuelve a práctica al no quedar ninguno;
98 pasos históricos y 49 objetivos añadidos conservan su migración.

Evidencia focal: `output/verification/c05-20261024/c07-*`, scripts de decisiones
por grupos y `tests/contextual-meaning.test.ts`; 139+127 respuestas positivas y
68+62 contrastes negativos de la segunda ronda. El build integrado pasa y la
parte compilada mayor mide 140.243 B gzip. C07 no está cerrada: quedan densidad de
oportunidades, otros hallazgos, bases receptivas F08–F10, portadas y medios,
producción y muestra independiente F/N5.

## C07 — oportunidades compactas y motivos auditivos integrados (2026-10-24)

Pieza M de datos/generación. `build-content-batches.mjs` conserva la omisión de
guiadas compactas y genera significado/forma aislados y contextuales desde el
primer ejemplo real de la tabla. No retira tareas ni renumera cursores: añade las
contextuales tras el prefijo existente. `--artifact-output` permite inspeccionar
una proyección sin tocar derivados globales. Para cambiar los estímulos editar
la tabla dueña; para cambiar oportunidades editar el generador común y comprobar
identidad/prefijos con el control focal. No hay excepciones por palabra.
`check-compact-opportunities.mjs` verifica las 105 canónicas compactas, 210 nuevas
tareas y dos estímulos por dimensión, sin IDs duplicados ni omisiones; antes de
regenerar comprobó el prefijo de las 306 lecciones. Esto es evidencia estructural,
no una aprobación semántica de todos sus ejemplos: naturalidad/alcance y la
muestra final de F/N5 siguen pendientes.

`eligibility.ts` conserva motivos concretos de cada audio bloqueado al agregar
la lección, deduplica el mensaje y mantiene tareas no auditivas elegibles. Incluye
ID del medio y motivo planned/archivo ausente solo cuando corresponde. La prueba
`tests/lesson-media-reasons.test.ts` cubre recurso disponible, archivo ausente,
deduplicación y lectura accesible. No cambia el gate ni convierte audio ausente
en requisito de aprendizaje. UI y selección consumen el mismo resultado.

Derivados regenerados: contenido, enseñanza, payloads, partes y baseline focal.
Pasan el control compacto, 432/81/20.922 prefijos históricos por hash, prueba de
motivos y `build:ui` (69.614 B gzip iniciales, parte mayor 140.769 B, arranque
534.656 B). Chromium 156 compilado con perfil QA sintético reabrió la nueva tarea
`content.word.n5.d09.g2.01.tsukeru.meaning.context`, aceptó «encender», conservó su
ID/revisión 3 y guardó el intento fechado sin ayuda/corrección; sin imágenes en la
recuperación. No es aprendizaje humano ni revisión editorial completa.
Evidencia: `output/verification/c07-handoff-*`,
`output/playwright/c07-handoff-20261024/{task-snapshot,browser-result}.txt`.
Preview T3 agotó dos snapshots (15 s); se usó Playwright CLI con Chromium local.
C07 sigue abierta por contenido/cobertura, bases F08–F10, medios, portadas y
muestra final. El candidato F08 `a31d4d0` no se integra: F.08.1 usa solo vocales
para consonante-vocal; una tarea nueva conserva/corrige la fuente y la completa.

## C07 — F08/F09 declarativos y estímulos fonéticos (2026-10-24)

Pieza L de integración. `supplemental-batches.json` registra fuentes; el módulo
común `supplemental-batches.ts` reutiliza `adaptCourseBatch` y resuelve fuentes de
enseñanza/ítems de apoyo sin código por lote. Solo las herramientas fuente cargan
esas tablas; la app conserva partes y payloads diferidos. `catalog.ts` añade
ítems/objetivos/unidades/lecciones y sus repasos al final del manifiesto existente;
`teaching.ts` incorpora los planes mediante el mismo módulo. Para ampliar otro
lote, crear la tabla compatible, registrarla y ejecutar los generadores comunes.

Fuentes integradas desde `d80be45`/`06bc149`: F08 contiene 42 ítems, 7 objetivos,
7 lecciones y 35 tareas; F09, 12 ítems, 11 objetivos, 6 lecciones y 22 tareas.
Los 54 ítems declaran `contentRole: phonetic-stimulus`: son soportes de recepción
fonética, no nuevos lemas/patrones. La instantánea de validación conserva el rol;
`schema.ts` los excluye de la detección implícita de vocabulario de apoyo, sin
excluir IDs ni requisitos explícitos. Evita que añadir una muestra から convierta
ese fragmento en requisito nuevo de ejemplos antiguos. La regresión reproduce
el caso y pasa tras la distinción. `metrics.mjs` no infla con ellos el presupuesto
léxico/gramatical y los modelos permanecen en el denominador de fundamentos.
Los datos antiguos conservan el comportamiento por defecto y Session v1.

Las referencias de audio poseen transcripción canónica, `associatedItemIds` y
`objectiveId` cuando representan otro objetivo (por ejemplo, un contraste).
`generate-audio.mjs` comprueba asociaciones contra el índice y los IDs del
manifiesto, respeta la voz declarada y distingue `productionMethod: voicevox`
de `human-recording`, que exige `recordingRequirement`. El segundo se registra
planned y no consulta el motor. La prueba con servidor local falla sin esta
regla y pasa con ella; incluye el enlace entre transcripción y objetivo de
contraste. No convierte una obligación de grabación en TTS por defecto.

Hay 35 clips F08 disponibles y 12 F09 (4 modelos y 8 oportunidades de duración/
sokuon); las cuatro parejas de oportunidades F09 tienen voces 2/13 y hashes
distintos. Los 25 restantes F09 siguen planned por sus requisitos acústicos.
La recepción F08 mide transcripción de modelos TTS; F.08.4/.5 conservan alcance
parcial para la realización fina/variantes humanas, sin inventar certificación.
Los 13 IDs editoriales F08/F09 tienen enlaces recíprocos y disposición parcial,
no cobertura completa ni revisión humana. Audio disponible, enseñanza, criterio
editorial y uso real permanecen separados. Binarios ignorados por D12: conservar
`public/course-audio/`; setup de worktree copia por hash, no reconstruye datos
humanos ni sintetiza de nuevo lo existente.

Comprobaciones: guard F08 y adaptador SSR; 35+37 referencias/archivos/hashes;
selección de audio con guard de grabación; regresión fonética; typecheck y build
UI (69.622 B gzip iniciales, parte mayor 140.775 B, arranque 545.491 B). Prefijos
432/81/20.922 por hash conservados en su corte. En Chromium compilado, una
introducción F08 fechada y escucha completa de 0,6465 s preceden al intento
correcto `kasa`, sin ayuda/corrección; transcripción oculta y campo bloqueado
antes de la reproducción. Es QA sintética, no aprendizaje humano ni pronunciación
revisada. El artefacto quedó congelado para QA en puerto 5192, evitando reemplazar
sus chunks durante la navegación.

Evidencia/entradas: `output/verification/c07-foundation-{inputs,counts,history,disposition}.json`
(el historial es `.log`), `c07-foundation-build-ui.log`, `c07-f0{8,9}-audio-check.log`,
`c07-audio-recording-policy-{red,green}.log`, `c07-phonetic-stimulus.log` y
`output/playwright/c07-foundation-20261024/f08-final-browser.json`.
**C07-F08-RESP resuelto en el tramo siguiente:** fuente `ja/romaji`, título auditivo
por objetivo y etiquetas según contrato. Navegador confirma la escucha completa
antes de responder `kasa`, sin transcripción visible. F10 incorpora seis lecciones,
12 tareas y ocho clips controlados; cuatro medios siguen planned. D13 añade
60 lemas y 122 clips; los borradores no acreditan revisión humana. C07 sigue
abierta por realización acústica, cobertura/portadas y muestra final.


## C07 — D13 y reutilización de construcciones (2026-10-24)

D13 aporta 60 lemas originales desde tablas, con procedencia JMdict y ejemplos
propios. La revisión focal `592ce03` encontró variantes contextuales recortadas
sin contraste de sentido y tres ejemplos con material no presentado. La fuente
restaura las alternativas mediante el fallback común, sustituye los ejemplos de
眼鏡/包帯 y simplifica 忘れる a la estructura de frecuencia ya enseñada; declara
los prerrequisitos correspondientes. No cambia el evaluador por palabra.

Una aplicación gramatical puede declarar `reusesPatternId`: debe referenciar una
construcción existente e incluirla entre prerrequisitos. `N が 痛いです` reutiliza
la predicación de adjetivo い; conserva sus tareas/ID y no incrementa el denominador
de construcciones nuevas en `metrics.mjs`. Responsable: `src/content/schema.ts`,
tabla gramatical y script de métricas. Los lotes anteriores sin ese campo mantienen
su comportamiento. La comprobación cubre vínculo ausente/inválido/válido y las
variantes restauradas; no promociona borradores a revisión humana.


El ejemplo puede declarar `retrievalTarget` cuando la superficie que debe ocultarse
no coincide con el lema (lectura kana o forma flexionada). El esquema exige que
sea un fragmento real no vacío; el generador lo sustituye por el hueco de recuperación.
D13 oculta `忘れます` al pedir 忘れる, sin reglas por palabra en el evaluador.
Las fuentes anteriores sin el campo conservan su proyección histórica. La fixture
del generador comprueba una lectura kana distinta de la grafía del lema; el caso
D13 y el rechazo de un fragmento ausente tienen comprobación focal.


Cierre de esta integración: 134 alternativas contextuales D13 pasan sobre tareas
proyectadas reales; cinco pruebas, typecheck, fixture del generador y prefijos
432/81/20.922 pasan. Build UI: 69.634 B gzip iniciales, parte mayor153.210 B y
arranque565.989 B. Ocho clips F10 y122 D13 pasan archivo/hash/procedencia; cuatro
F10 planned. Navegación: formato F08 correcto y escucha real; abierta F10 española
bloqueada por audio pendiente y sin modelo/rúbrica. El primer arnés de abierta
conservó un cursor docente de F08 y fue rechazado; al preparar un cursor válido,
la repetición pasó sin cambiar producto. Evidencia:
`output/verification/c07-d13-f10-*`, `c07-d13-projected-evaluation.json`,
`output/playwright/c07-d13-f10-20261024/`. No se acredita el envío UI de la abierta
F10 mientras ese clip siga pendiente; el outcome guardado/replay está probado
por contrato. Notas de disponibilidad F10 aún requieren actualización al resolver
sus cuatro clips, y F09 sigue en producción.


## C07 — F01 y convenciones escritas compartidas (2026-10-24)

F01 incorpora seis lecciones, seis objetivos y28 situaciones de respuesta escrita:
funciones de hiragana, katakana y kanji; escritura mixta/okurigana; apoyos de lectura;
y separación de modalidades. Los modelos son originales, con referencias JF/Bunka.
Seis clips TTS apoyan los modelos sin convertir la lectura de conceptos en escucha,
trazo o habla evaluados. Las lecciones que comparan sistemas requieren únicamente
su presentación; las demás están disponibles sin terminar un capítulo artificial.

`orthographic-understanding` identifica esta evidencia conceptual. Es `reading`
con `short-answer` por teclado y claves declaradas, español o japonés según la tarea;
no equivale a lectura de palabras, producción léxica japonesa ni destreza del IME.
`review-policy.json` deriva su banco de repaso sin otro scheduler. Los títulos de
práctica no contienen las claves; las explicaciones se retiran en recuperación.

Fuentes responsables: `f01-batch.json` y el registro `supplemental-batches.json`;
`audio-references/f01.json`; `labels.ts`; contratos/repasos compartidos.
`src/content/item-roles.json` define estímulos no léxicos (`phonetic-stimulus`,
`instructional-stimulus`); catálogo/esquema/métricas consumen esa clasificación.
No se cuentan como lemas/construcciones ni se convierten en prerrequisitos léxicos
implícitos de ejemplos anteriores. Ampliar tablas y el registro; añadir un rol solo
cuando su semántica sea distinta. No crear evaluadores por palabra/unidad.

Focales:28 tareas, modelos previos y seis tareas de banco pasan el adaptador/contrato;
dos pruebas de convención/roles, paridad fuente-runtime y typecheck pasan. Navegador
real completó la primera recuperación conceptual sin modelo, guardó un intento
con ID/fecha reales y conservó feedback al recargar. Evidencia en
`output/verification/c07-orthography-source-20261024/results.json`,
`c07-f01-final-tests.log`, `output/playwright/c07-f01-20261024/f01-result.json`.
Son borradores sin revisión humana ni prueba de las otras habilidades. Siete
portadas F01 siguen pendientes y se conserva el resto de fundamentos por producir.

La validación de tareas estaba duplicada: la copia del runtime aún rechazaba
escucha latina y abierta española al hidratar. La prueba reproduce ese rechazo
con el runtime previo y pasa con el contrato único de `response-contract.ts`;
catálogo fuente/runtime delegan y conservan sus APIs exportadas. La preparación
asíncrona de módulos se movió fuera del caso de prueba, sin subir timeout.
`practiceHeadings` de `response-instructions.json` posee títulos por dimensión;
las vistas consumen el contrato. Session v1 no cambia de formato ni se reescribe.

Los controles F10 generan ya los12 clips. La medición de F0 del audio real no
demuestra una rampa lenta a lo largo de toda la mora final del ejemplo de duda;
por eso el modelo/rúbrica no le atribuye ese rasgo a la toma. La referencia TUFS
sigue describiendo su ejemplo propio. La interpretación de nuestra toma permanece
abierta, contextual y sin nota. También se corrigió un contexto que adelantaba
la acción propuesta; ambos cambios conservan IDs y declaran revisión2. La
compilación y navegación de ese ajuste final se registrarán al confirmar la pieza.
