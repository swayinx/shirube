# Guía de implementación del núcleo léxico de alta frecuencia

**Estado: procedimiento planificado, no ejecución ni aprobación curricular.**
Complementa la [matriz candidata](nucleo-frecuencia-lexica.md), la
[ruta F–N1](ruta-completa-f-n1.md), el [plan cuantitativo](../material/plan-cobertura-f-n1.md)
y la [guía de modificaciones](../desarrollo/guia-de-modificaciones.md). No
reemplaza temario, contratos, catálogo, guardias ni revisión humana.

## Objetivo y autoridad

Construir un núcleo útil y trazable de vocabulario japonés a partir de fuentes
por registro, relacionarlo con usos enseñables de Shirube y avanzar por paquetes
didácticos completos. El objetivo interno anotado es aproximadamente 1.000
lexemas/expresiones deduplicados; **no es una cuota oficial JLPT ni una lista
aprobada**. El catálogo, las lecciones y sus tareas solo reflejan contenido
realmente integrado. Una candidatura o relación editorial no se cuenta como
aprendida, revisada ni publicada.

Autoridad en orden:

1. Temario y fichas fuente para los IDs y el alcance editorial.
2. Contratos/catalogos y fuentes de lote para lo que la aplicación enseña y
   evalúa.
3. Guardias y artefactos generados para demostrar correspondencia técnica.
4. BCCWJ1 y CEJC para evidencia de frecuencia limitada a sus registros y
   condiciones de uso; diccionarios para lema, lectura, sentido y construcción.
5. Decisión editorial humana documentada para escoger, ubicar o excluir una
   candidatura. Un corpus no decide nivel, prerrequisito ni objetivo.

Si fuente, sentido, requisito o derecho no están claros, marcar `unresolved`,
no inferir y no integrar esa fila.

## Evidencia disponible y límites

La matriz existente contrasta BCCWJ1 (escritura en varios géneros) con CEJC-WSD
(conversación cotidiana) y coloca candidatos por familias F–N1. Aún faltan una
medida de dispersión reproducible, deduplicación completa contra Shirube y
diccionarios, validación humana de sentidos y expansión/curaduría hasta el
objetivo interno. Los dos corpus no son intercambiables ni se deben mezclar en
un único ranking opaco. Una frecuencia alta no prueba que la palabra sea útil
para cada tarea ni que corresponda a un nivel JLPT.

**Derechos:** no guardar ni distribuir en el repo/runtime la tabla cruda,
rankings, frecuencias o ejemplos CEJC. La matriz actual conserva candidatos y
glosas provisionales, no la tabla fuente. Mantener BCCWJ1 fuera del runtime y
confirmar con NINJAL permisos para el uso previsto, en especial comercial y
para redistribuir derivados. La consulta educativa no equivale automáticamente
a permiso de producto comercial. No copiar frases de corpus; crear ejemplos
originales o usar material con licencia documentada. Si el permiso no cubre
la salida planeada, detener ese uso y elegir una fuente permitida.

## Registro editorial antes de autoría

Antes de editar contenido, congelar el alcance de un paquete y elaborar su
tabla ID→uso. Cada fila de candidatura debe registrar al menos:

| Campo | Regla |
|---|---|
| `candidateId` | ID estable editorial, distinto del ID de ítem/objetivo/tarea runtime. |
| Lema, lectura, POS, sentido y construcción | Una unidad léxica por sentido enseñable; especificar homógrafos, variantes y registro. Fuente lexicográfica y fecha. |
| Evidencia de corpus | Corpus/versión, registro y localizador; conservar solo lo autorizado. No incorporar cifras/rangos CEJC. Dispersión solo si se calculó y se puede reproducir/legalmente conservar. |
| ID editorial destino | IDs exactos del temario, no solo título de capítulo; marcar `propuesta` hasta aprobación. |
| Objetivo observable | Qué comprende o produce el alumno en qué situación; no “aprender la palabra”. |
| Enseñanza previa | Explicación/ejemplo original, sentido y forma realmente presentados antes de evaluar. |
| Tarea y respuesta | Consigna, respuesta, variantes aceptadas, errores cercanos y qué dimensión se mide. No puntuar lo que no se enseñó. |
| Modalidad | Lectura, escucha, producción escrita, entrada por teclado, escritura manual o habla, por separado. No inferir una de otra. |
| Requisitos/gates | ID y evidencia del requisito solo cuando sea necesario para completar esa tarea; distinguir requisito, apoyo y transferencia. Resolver ciclos y autorreferencias. |
| Coincidencia actual | Buscar catálogo, ítems, objetivos, lotes fuente y palabras enseñadas. Reutilizar el significado existente si coincide; no duplicarlo por grafía. |
| Procedencia y estado | Fuente/versión/licencia o permiso, responsable, revisión y fecha. Estados independientes: candidato, draft, integrado, QA, revisión, derechos y publicación. |
| Decisión | incluir, diferir, excluir o `unresolved`, con motivo y responsable. |

La tabla de correspondencia tiene que mostrar explícitamente:
**ID editorial → objetivo → enseñanza previa → tarea/respuesta/modalidad →
prerrequisitos**. Un ID puede aportar a más de un uso, pero cada relación debe
tener evidencia propia. No forzar relación uno-a-uno entre 1.604 IDs editoriales
y lecciones.

## Selección reproducible y revisión lingüística

1. Comparar por separado evidencia escrita BCCWJ1 y conversacional CEJC. Si se
   calculan medidas adicionales, fijar antes corpus/versiones, unidad de
   segmentación, normalización, tratamiento de homógrafos, denominador y script;
   guardar solamente resultados que la licencia permita conservar.
2. Usar bandas descriptivas, no una suma ponderada inventada: `consenso entre
   registros`, `sesgo escrito`, `sesgo conversacional`, `solo una fuente` o
   `evidencia insuficiente`. Una discrepancia se conserva; no se “promedia”.
3. Contrastar lema/lectura/sentido en diccionarios confiables y con contexto
   original propio. Confirmar colocación, transitividad, partícula, cortesía,
   polisemia y adecuación al escenario. La fuente de frecuencia no sustituye
   revisión japonesa competente.
4. Evaluar utilidad de la tarea, cobertura actual, posibilidad de enseñarlo y
   probarlo sin ambigüedad, prerequisitos y derechos. Registrar las exclusiones
   y las palabras frecuentes diferidas; no meterlas en una actividad solo para
   inflar el conteo.
5. Una revisión lingüística/editorial del paquete completo antes de integrar;
   confirmar que cada glosa, ejemplo y respuesta expresa el mismo sentido. Si
   hay objeciones, agrupar la corrección y repetir la revisión de cierre una vez.

## Paquetes y flujo de trabajo

Trabajar por una familia de uso con un conjunto acotado de palabras relacionadas,
no por palabra aislada ni por cada enlace editorial. Para el primer piloto,
seleccionar una familia N5 con tareas cortas y requisitos ya resolubles; el
número de entradas se fija por las tareas y la revisión que realmente caben en
el paquete, no por una cuota rígida. N5 tiempo/lugar/acciones o vida cotidiana
son candidatos a explorar; evitar duplicar términos ya integrados en N5.05/.06,
N5.07/.08 y N5.09–.10. La matriz actual da ubicaciones para cotejar, no autoriza
expansión automática de esos paquetes.

### Puerta A: preflight antes de escribir

- Congelar IDs y objetivo de uso; leer la ficha pertinente, la modificación
  guide y la función/contrato que se consumirá.
- Completar la tabla de correspondencia anterior y buscar duplicados en datos
  integrados y drafts conocidos.
- Fijar sentidos, lecturas, construcción, tarea, respuesta, variantes, modalidad,
  enseñanza precedente y gates. Cada prerrequisito debe estar disponible o
  declararse como dependencia concreta.
- Verificar fuente y permiso; decidir qué datos pueden persistir en el repo y
  cuáles solo pueden consultarse localmente.
- Congelar propietario por archivo, checks focales, casos de aceptación y
  límites del paquete. Si falta una función del runtime, separar contrato de
  contenido y abrir una tarea de capacidad; no inventar excepciones curriculares.

No empezar autoría de runtime con filas `unresolved`, sin tarea evaluable o sin
respuesta que el contrato pueda representar.

### Puerta B: draft y dueño

- Una persona/agente es writer único de cada archivo fuente y ficha del paquete.
- Autoría aislada puede producir fuente, tabla de mapeo y guardia propia; no
  toca catálogo, adaptadores compartidos, índices/generados, docs globales ni
  Chromium perteneciente a otro paquete.
- Redactar enseñanza antes de la práctica y crear ejemplos originales. No
  añadir audio, ilustración o portada por decoración: cada medio tiene ID,
  fuente/licencia, propósito didáctico y revisión. Sin recurso adecuado, queda
  pendiente.
- Identificar explícitamente `draft`. La revisión previa a integración valida
  cobertura del brief y puntos bloqueantes; los cambios menores independientes
  se agrupan en la misma ronda.

### Puerta C: integración

- Un solo dueño de integración modifica catálogo/adaptador/enseñanza/contrato y
  cualquier índice generado que corresponda. Regenerar índices mediante el
  script dueño; no editarlos a mano.
- Mantener IDs existentes, orden append-only, las 110 lecciones históricas y
  compatibilidad Session v1. No reordenar prefijos ni reciclar IDs cuyo sentido
  o respuesta cambió.
- Enlazar solo objetivos y requisitos comprobados. Gates declarados no implican
  que el alumno los haya superado.
- Ejecutar guardia focal del paquete y controles globales pertinentes una vez
  tras integración completa; `git diff --check` sobre las rutas del paquete.
  Ejecutar `build:ui` y `build` una vez cuando el paquete integrado afecte esa
  salida. No repetir por cada palabra o subtema.

Comandos actuales que sirven de base desde la raíz (confirmar el `package.json`
del día antes de asignar, porque los nombres focales pueden crecer):

```sh
npm run check:course
npm run check:teaching
npm run check:lesson-payloads
npm run check:eligibility
npm run check:course-route
```

Añadir el check focal del paquete (por ejemplo, `check:n5-journeys` o
`check:n4`) y `check:media`/`check:covers` solo si el alcance declara medios o
portada; `check:activities` y `check:profiles` si altera contratos/sesión. Tras
integrar datos/código de UI, ejecutar `npm run build:ui` y `npm run build` una
vez cada uno. Guardar código de salida y artefactos con la revisión exacta; si
otro writer mantiene servidor/Chromium, esperar a que libere ese recurso antes
de navegar o construir. Un build completo no reemplaza QA UI ni revisión.

### Puerta D: QA con señal nueva

- Un dueño de Chromium a la vez, después de integración y con perfil de prueba
  declarado. Recorrer un caso representativo de cada familia de interacción y
  solo los bordes que agregan señal distinta: ambigüedad/variante, ayuda y
  cierre, persistencia/recarga, teclado/IME o carga de recurso si aplica.
- La guardia determinista recorre el inventario completo y valida IDs, mapeos,
  requisitos, enseñanza→tarea→respuesta, modalidad, duplicados y estados. No
  sustituir este recorrido exhaustivo de datos por QA manual repetitivo.
- Registrar ruta, lección, perfil, acciones, esperado/observado, errores de
  consola/red y evidencia. Perfil sintético valida contrato/elegibilidad; se
  etiqueta `fixture sintético`, nunca recorrido real ni aprendizaje.
- QA real de usuario/aprendiz se mantiene como evidencia independiente. Su falta
  no bloquea autoría de paquetes no relacionados ni convierte una prueba
  automatizada en evidencia humana.

### Puerta E: cierre editorial

Un revisor independiente lee brief, diff, tabla mapeada, evidencia y respuestas
a hallazgos una vez que el paquete integrado y su QA estén disponibles. Debe
clasificar blocker/importante/menor y citar archivo/ID/evidencia. El writer
resuelve hallazgos válidos en una corrección agrupada; se hace una revisión final
solo para las correcciones relevantes. No abrir hilos para cada detalle ni
mantener al revisor continuo. Si el hallazgo requiere decisión lingüística o de
permisos que no tiene evidencia, dejarlo bloqueado y excluir esa parte.

## Guardias mínimas y aceptación

La guardia focal debe fallar con diagnóstico y fixture negativa si hay:

- ID editorial o runtime duplicado, inexistente o cambiado; mapeo sin objetivo;
- enseñanza ausente o posterior a la primera evaluación;
- tarea sin respuesta/modo definido o que evalúa un sentido/forma no enseñados;
- gate inexistente, cíclico, autorreferente o confundido con apoyo;
- sentido/lectura pendiente, duplicado no resuelto o variante ambigua;
- procedencia/estado requerido ausente o medio sin licencia/proveniencia;
- dato CEJC no permitido, ejemplo de corpus retenido o claim de nivel JLPT
  derivado de una lista editorial.

La guardia global verifica todas las filas alcanzadas en una corrida; debe
conservar explícito el estado incompleto de las filas fuera del paquete. Añadir
reglas al checker dueño existente cuando sea claro y focal; no crear framework
paralelo. Aceptar el paquete técnico solo si todas las filas de su alcance pasan,
la revisión de japonés y derechos está identificada con estado real, el UI/QA
es coherente y no se rompen invariantes. Si falta revisión/derechos, puede quedar
integrado en draft/preview, pero no publicado.

## Cómo medir el avance sin inflarlo

Publicar métricas por separado y con numerador/denominador, fecha, fuente y
alcance congelado:

| Métrica | Conteo válido |
|---|---|
| Candidaturas de frecuencia | filas candidatas únicas y estado; nunca porcentaje del curso. |
| Núcleo léxico | lexemas/sentidos deduplicados y revisados / objetivo interno aprobado; declarar reglas de deduplicación. El objetivo actual ~1.000 sigue aproximado y no aprobado. |
| Correspondencia curricular | filas del alcance con ID→objetivo→enseñanza→tarea/respuesta/modo→gates completos / filas del alcance. |
| Paquetes utilizables | paquetes que superan las puertas pedagógica, técnica y de QA declaradas / paquetes aceptados en el roadmap. No equivale a cobertura editorial global. |
| Integración | filas/lecciones conectadas a runtime con guardia/paridad aprobada / alcance congelado de integración. |
| Revisión y derechos | filas/recursos revisados o autorizados, cada estado por separado. No heredar la aprobación de otra fila/medio. |
| QA | casos ejecutados por modalidad/familia, distinguiendo automatizado, fixture sintético, recorrido Chromium y evidencia humana. |
| Medios y publicación | recursos requeridos/revisados/licenciados y unidades publicables, con denominador definido por paquete; no estimar por ID editorial. |

Una ficha de cierre registra resultado y fallos, qué no se ejecutó, owner, rutas,
IDs, checks, ambiente y artefactos. Actualizar una sola vez `estado-actual.md`,
enlazar un resumen en `continuidad-y-orden.md`, y actualizar la ficha de
funcionalidad del lote. No copiar métricas a varias fuentes.

## Uso posible de Gemini 4 Argon

**No se envió nada a Argon en esta fase.** Su cuota limitada no aporta valor en
autoría repetitiva ni correcciones pequeñas. Si la lista ya tiene alcance
congelado, derechos documentados, tabla de correspondencias, diff integrado y
QA, se puede reservar un único encargo de revisión read-only de alto impacto:

> Audita el paquete léxico F–N1 adjunto como revisor independiente. No edites ni
> inventes datos. Para cada hallazgo cita ruta, ID y evidencia. Comprueba
> consistencia entre fuentes/versión/licencias, lema-lectura-sentido, ubicación
> y objetivo, prerequisitos, enseñanza previa, tarea/respuesta/modalidad,
> duplicados y distinción draft/integrado/QA/revisado/publicable. No deduzcas
> requisitos oficiales JLPT de los corpus ni de los IDs editoriales. Separa
> blocker/importante/menor, registra incertidumbres y abstente si falta una
> fuente. Responde solo con hallazgos accionables y cierre recomendado.

Usarlo solo si la revisión transversal puede evitar un error de impacto alto
(p. ej., asignación equivocada que se propagará por muchos paquetes, uso de
datos sin permiso o error sistemático de sentidos). Para implementación ordinaria
se conserva el modelo Codex/Luna disponible; para revisión normal, un modelo GPT
independiente suficiente. Argon no es autoridad curricular: el dueño humano y
las fuentes/validadores deciden.

## Fuentes de referencia

- NINJAL, [BCCWJ1 Word List](https://clrd.ninjal.ac.jp/bccwj/en/freq-list.html)
  y [manual](https://clrd.ninjal.ac.jp/bccwj/data-files/frequency-list/BCCWJ_frequencylist_manual_ver1_0.pdf).
- NINJAL, [CEJC](https://www2.ninjal.ac.jp/conversation/cejc.html),
  [registro de CEJC-WSD-frequency](https://repository.ninjal.ac.jp/records/2000167)
  y condiciones enlazadas desde el registro.
- [Candidatos Shirube](nucleo-frecuencia-lexica.md),
  [temarios F–N1](../../temario-oficial-japones.md),
  [guía de modificaciones](../desarrollo/guia-de-modificaciones.md) y
  [funcionalidades](../funcionalidades/README.md).
