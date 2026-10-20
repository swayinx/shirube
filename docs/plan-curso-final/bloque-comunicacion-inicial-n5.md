# Matriz y auditoría del bloque «Comunicación inicial N5»

**Estado del informe:** correspondencia catálogo/objetivos/enseñanza/tareas/modos/gates validada para 10/10 IDs; acceso draft/preview comprobado con fixture determinista. QA Chromium focal de 3/10 lecciones en perfil aislado, N5 global abierto. Build raíz 199,0/200 KiB gzip (log de esta entrega). Prefijo posicional y `learningPathLessonIds` conservados. Portadas pendientes.
**Fecha de corte:** 2026-10-18.
**Alcance:** N5.01.1–N5.01.5 y N5.02.1–N5.02.5; enlaces de apoyo a N5.04 y F.12 solo donde se enseñen y evalúen explícitamente.

Este documento distingue **propuesta**, **implementación observada** y **comprobación**. Los estados parciales describen el contenido existente; no implican cobertura completa de los subtemas editoriales.

## Contrato del bloque

## Correspondencia implementada y QA focal — 2026-10-18

La guardia [mapa contractual](../../output/verification/n5-communication-package-20261018/catalog-map.json)
fija los diez vínculos editoriales a `lessonId`, IDs estables de objetivos/tareas,
pasos de enseñanza, modalidades declaradas, modos efectivos de tarea y número de
prerrequisitos ausentes. Son diez IDs editoriales relacionados en diez lecciones
ya existentes; no se crearon diez sesiones. Totales del paquete: 48 ítems, 80
objetivos, 82 tareas de respuesta independiente por teclado y 19 relaciones de
apoyo. Las tareas se ofrecen al satisfacerse sus requisitos y el estado del contenido
sigue `draft`; el mapa comprueba que cada objetivo/ítem se enseña antes de evaluarse.
La guardia calcula elegibilidad sintética con todos los requisitos recuperados; los
diez destinos resultan elegibles en ese fixture, sin acreditar progreso de personas.

| ID editorial | lessonId estable | Objetivos / tareas | Núcleo evaluado por respuesta escrita | Estado y gate de catálogo |
|---|---|---:|---|---|
| N5.01.1 | `batch.n5.communication.identity` | 18 / 18 | Vocabulario y construcciones de presentación, procedencia e idioma | draft; 72 requisitos ausentes desde estado vacío |
| N5.01.2 | `batch.n5.communication.nominal` | 6 / 6 | Afirmación, negación e identificación nominal | draft; 67 ausentes |
| N5.01.3 | `batch.n5.communication.referents` | 15 / 15 | Referentes nominales según contexto | draft; 42 ausentes |
| N5.01.4 | `batch.n5.communication.questions` | 12 / 12 | Preguntas/respuestas de identificación | draft; 37 ausentes |
| N5.01.5 | `batch.n5.communication.treatment` | 2 / 3 | Nombres y tratamientos con las formas presentes | draft; 25 ausentes |
| N5.02.1 | `batch.n5.communication.greetings` | 6 / 6 | Saludos, despedidas y expresiones de entrada | draft; 18 ausentes |
| N5.02.2 | `batch.n5.communication.meeting` | 12 / 12 | Primer intercambio y respuestas escritas | draft; 42 ausentes |
| N5.02.3 | `batch.n5.communication.courtesy` | 4 / 4 | Cortesía y significado contextual | draft; 13 ausentes |
| N5.02.4 | `batch.n5.communication.repair` | 4 / 4 | Pedir repetición, lentitud o confirmación | draft; 35 ausentes |
| N5.02.5 | `batch.n5.communication.ask-meaning` | 2 / 2 | Preguntar qué significa o cómo se dice | draft; 23 ausentes |

La guardia registra las modalidades que declara cada unidad (lectura, escucha,
teclado, escritura manual, producción escrita y habla) por separado de lo que evalúan
las tareas actuales: recuperación escrita/entrada por teclado, incluidos campos de
español y japonés en kana. Esto no acredita escucha, habla, pronunciación ni trazo.
Se corrigió en el plan de enseñanza del batch la puntuación duplicada `..` que
aparecía en los párrafos afectados; la guardia exige cobertura de objetivos e ítems
enseñados antes de la tarea. El flujo común ahora registra apertura de Ayuda como
uso de apoyo aunque el diálogo se cierre sin revelar una pista.

Revisión de correspondencia lingüística: el ejemplo funcional de preguntar cómo se
dice una palabra concuerda con Irodori Starter L2 (`これは日本語で何と言いますか？`),
y presentación/origen con Irodori Starter L3. Fuentes: [Irodori L2](https://www.irodori.jpf.go.jp/assets/data/starter/pdf/X_L02.pdf),
[contenido Starter](https://www.irodori.jpf.go.jp/assets/data/starter/pdf/X_contents_en.pdf).
Los rótulos N5.01/N5.02 y sus partes son editoriales; el JLPT no publica desde
2010 inventarios oficiales de vocabulario, kanji o gramática: [FAQ oficial JLPT](https://www.jlpt.jp/e/faq/index.html).
Esta comprobación de correspondencia no equivale a revisión lingüística humana de
las diez lecciones ni aprobación editorial.

QA Chromium separado del fixture: un perfil Incognito aislado preparó elegibilidad
con 336 intentos sintéticos de prerrequisitos y excluyó de esa preparación los tres
destinos recorridos. N5.01.2 verificó que abrir y cerrar Ayuda marca como asistida
la respuesta correcta `わたしはがくせいです`, y que el siguiente envío correcto
`わたしはかいしゃいんです` sin apoyo es independiente; foco volvió al control
Ayuda. N5.02.5 aceptó dos construcciones japonesas escritas, conservó el borrador
tras reload y devolvió foco al campo. N5.02.3 aceptó `por favor` para おねがいします
como correcto e independiente. Evidencia/capturas: [reporte y artefactos Chromium](../../output/playwright/comunicacion-inicial-n5/qa-package-20261018/report.json).
La entrada se automatizó por teclado; IME japonés nativo no fue probado. Son pruebas
de UI, no aprendizaje humano. N5.01.1, .3, .4, .5, N5.02.1, .2 y .4 no se recorrieron
en este paquete; .01.3 conserva excluida su corrida 15/15 sintética histórica.
Por tanto N5 global no queda cerrado.

Métricas separadas: IDs vinculados 10/10; paquete disponible en draft/preview
condicionado a gates 10/10; recorridos UI focales nuevos 3/10; revisión lingüística
humana 0/10; portadas seleccionadas 0/10; medios/publicación no aprobados. Build
raíz pasó con 199,0/200 KiB gzip y umbral intacto; [build:ui](../../output/verification/n5-communication-package-20261018/build-ui.log)
y [build](../../output/verification/n5-communication-package-20261018/build.log).

## Implementación F.03.2 K y mapa de requisitos — 2026-10-18

Se añadió `curriculum.hiragana.k-recovery`: una unidad y una lección parcial con cuatro
objetivos existentes (`か・き・く・け`) y tareas guiada e independiente por base (8 tareas).
No añade objetivos ni ítems. `こ` permanece en su paquete curricular previo y ambos
paquetes conectan con los objetivos existentes de Fila G; `demo.k-row` no es fuente de
aprendizaje. El mapa generado por `check:fundamentals` está en
[catalog-map.json](../../output/verification/f032-k-recovery-20261018/catalog-map.json).
La guardia fija IDs/prefijos previos, Session v1, tareas sin respuestas incrustadas,
elegibilidad sintética de Fila G tras recuperación independiente y los gates de las
diez referencias N5.01.1–.5/N5.02.1–.5 desde perfil vacío. Son verificaciones estructurales,
no recorridos ni cierres de esas diez lecciones.

QA automatizado separado: en perfil Chromium aislado, una unidad K se abrió en preview
tras el requisito directo de vocales, se contrastó una pareja guiada/independiente para
`か`, se comprobó envío vacío sin intento y persistencia tras recarga. Fila G quedó
bloqueada con `き・く・け・こ`. No se recorrieron las otras tareas K ni N5. El perfil
persistente anterior rev.122/36 no se modificó; en ese perfil la medición previa tenía
K pendiente, N5.02.5 con 14 requisitos y N5.01.2 con 55. No equiparar esos contadores
entre perfiles. La QA no acredita aprendizaje humano ni IME japonés real; Chromium solo
envió eventos de teclado sintéticos.

Métricas separadas: IDs cubiertos = 4 objetivos K reutilizados; paquete usable = 1 unidad,
1 lección, 8 tareas en draft/preview; QA = un par K representativo y persistencia; revisión
lingüística = pendiente; derechos = sin asignaciones nuevas; medios = no creados y portada
propia pendiente; publicación = pendiente. N5 no está completo. Checks focales y build
principal pasaron; build gzip 197,7/200 KiB sin subir el límite. [Ficha](../funcionalidades/ensenanza-y-aplicacion.md) · [QA detallada](../../output/playwright/comunicacion-inicial-n5/qa-f032-k-recovery-20261018-1221-lima.json).

- El alcance curricular comprende presentarse y dar datos personales; preguntar/responder por procedencia, nacionalidad, idioma, profesión y afiliación; identificar personas y objetos; usar nombres, tratamientos y omisiones recuperables; saludar, despedirse, agradecer y disculparse; pedir repetición, habla más lenta o confirmación; preguntar el significado de una palabra o cómo se lee.
- La evidencia empieza por recuperación escrita y respuestas abiertas breves. El contexto puede ser una escena o intercambio escrito. No se exige opción múltiple como evidencia principal, ni pronombre explícito cuando el contexto permite omitirlo.
- Lectura, escucha, entrada por teclado, escritura manual y habla son capacidades separadas. Un input de teclado no acredita por sí mismo un objetivo de teclado, y una frase escrita no acredita escucha/habla.
- Una tarea tiene un `objectiveId`: si solicita a la vez recuperar vocabulario y construir una frase, dividir tareas o registrar evidencia separada; no asignar doble crédito a un solo objetivo.
- Las fuentes externas documentan ejemplos posibles; la cobertura del producto solo se declara si su propio catálogo enseña y evalúa esos datos.
- Evitar `kana-structure-retrieval` para sintaxis/frases. **Decisión coordinada con el líder:** usar `written-structure-retrieval` para recuperar construcción escrita por respuesta breve controlada, con respuestas/variantes declaradas. No crear `written-structure-production` salvo que exista una tarea abierta real y un evaluador que pueda medirla; no prometer evaluación abierta que el motor no soporta.

## Matriz propuesta

| ID editorial | Contenido y desempeño escrito observable | Tarea y evidencia mínima propuestas | Fuente / apoyo y límite |
|---|---|---|---|
| N5.01.1 | Presentar nombre y datos que estén en el inventario. Procedencia: recuperar `～から来ました` como bloque (país/ciudad + から来ました) o la respuesta nominal contextualizada `ブラジルです`. Lengua: preguntar `～語、できますか／わかりますか` y contestar dentro de lo enseñado; texto escrito solo demuestra construcción/interpretación escrita, no capacidad oral. Nacionalidad, profesión y afiliación quedan limitadas a los vocablos y formas concretas incorporados. | Completar o redactar una presentación breve contextualizada; responder una pregunta abierta sobre un dato. Registrar por separado vocabulario y construcción. | Irodori Starter L3-14–15 sustenta forma de procedencia, preguntas/respuestas de origen; L2-4–6 sustenta preguntas de lengua y respuestas. Marugoto Starter A1 RIKAI da vocabulario adicional. No asumir que Shirube cubre su inventario completo. |
| N5.01.2 | Afirmar, negar o preguntar por una categoría nominal con ～です / ～じゃありません / ～ですか. | Transformar una afirmación en negativa o pregunta y producir una respuesta contextualizada, aceptando variantes declaradas por el catálogo. | Lote nominal ya documenta cobertura parcial de .1–.2; verificar los IDs implementados y las formas aceptadas antes de declarar cierre. |
| N5.01.3 | Referir a わたし, これ/それ/あれ y omitir referencias recuperables sin volver ambigua la respuesta. | Describir o identificar por escrito personas/objetos en contexto y redactar una réplica con o sin pronombre según el antecedente. | Irodori Starter Grammar_all L16-23–24 sustenta demonstrativos; para omisión, Irodori Starter L3-14–16 muestra omisión contextual. Omitir わたし no acredita F.12. |
| N5.01.4 | Preguntar quién/qué con だれ, どなた, 何 (なに／なん) y contestar de modo elemental y cortés. | Responder en texto libre a una identificación; elegir forma solo si la tarea pide explícitamente contraste de cortesía/lectura. | TUFS y Irodori Grammar_all L17-21 sostienen usos y variantes. Exigir contexto para distinguir なに／なん; no convertir el contraste en regla sin excepción. |
| N5.01.5 | Usar nombre propio, ～さん y ～先生/tratamiento de manera adecuada; evitar ～さん para el propio nombre cuando ese contraste se enseñe. | Completar una presentación o identificar a otra persona con nombre y tratamiento en contexto. | Irodori Starter L3-15–16; Starter L4-3 para ～先生. El alcance de tratamientos adicionales depende del catálogo real. |
| N5.02.1 | Elegir saludo por momento y relación: おはよう（ございます）, こんにちは, こんばんは, si están en el inventario. | Escribir una respuesta breve a una escena con hora/relación indicada; respuesta libre. | Irodori Starter L1-1. La adecuación oral/entonación se mantiene fuera del alcance escrito. |
| N5.02.2 | Despedirse, agradecer, disculparse, saludar al conocer y cerrar una presentación con expresiones enseñadas. | Responder a una situación escrita (encuentro, despedida, favor, presentación); aceptar variantes de registro que catalogue la unidad. | Irodori Starter L1 y sus respuestas. No mezclar automáticamente `どうも`, `すみません` y `ごめん`; distinguir registro/función que se enseñe. |
| N5.02.3 | Usar cortesía elemental en clase/trabajo sin inferir reglas no enseñadas. | Redactar una petición o respuesta breve con relación situacional explícita. | Comprobar fuente y vocabulario de la implementación. Si queda solo como contenido editorial sin tareas, registrar pendiente. |
| N5.02.4 | Pedir repetición, habla más lenta o confirmación: por ejemplo, もういちどお願いします / もう少しゆっくり言ってください / わかりません (según inventario). | Leer una situación escrita y redactar qué pediría; distinguir la intención de cada expresión. | Irodori Starter L2-1 y L2-13. Evidencia escrita no acredita comprensión auditiva ni pronunciación. |
| N5.02.5 | Preguntar qué significa o cómo se dice una palabra en japonés; preguntar lectura solo hasta donde se enseñe kana/kanji y el formato de respuesta esté cubierto. | Escribir pregunta abierta sobre un referente léxico y contestar con palabra o lectura; separar significado/equivalente de lectura de kanji. | Irodori Starter L2-13 cubre equivalente/expresión léxica. “Cómo leer este kanji” aparece en Irodori Elementary 1 L9 (A2), solo como modelo posterior; no prueba cobertura N5 inicial. |

### Enlaces transversales controlados

- **N5.04.1–.5:** enlazar solo el subobjetivo que aparezca como prerrequisito o apoyo real de la tarea (interrogativos, こそあど, lugares, pregunta con か, respuesta elíptica). No añadir vínculos por compartir vocabulario o pertenecer al mismo capítulo.
- **F.12.1:** enlazar únicamente si el material enseña/recupera explícitamente que は se escribe は y se pronuncia *wa*. Irodori Starter L3-14 lo explicita; una tarea que solo use は o permita omitir わたし no basta.
- **F.12.6:** no enlazar por contracciones, interjecciones o elipsis salvo que la unidad las presente y mida como objetivo identificable. Separar familiaridad receptiva de producción.
- **Requisitos kana:** declararlos por tarea y formato (p. ej., descodificación de kana requerida para leer una consigna), no como bloqueo global del bloque si el flujo admite otra evidencia escrita legítima.

## Fuentes primarias cotejadas

| Fuente | Pasaje/página comprobada | Uso y límite |
|---|---|---|
| [Irodori Starter, índice de contenidos](https://www.irodori.jpf.go.jp/assets/data/starter/pdf/X_contents_jp.pdf) | PDF p.1: L1 saludos/agradecer/disculparse; L2 repetición, idiomas y equivalencia; L3 presentación, origen y formulario. | Mapa de funciones comunicativas del nivel Starter; no acredita cobertura en Shirube. |
| [Irodori Starter, L2](https://www.irodori.jpf.go.jp/assets/data/starter/pdf/X_L02.pdf) | L2-1 (PDF p.1), L2-4–6 (pp.3–5), L2-13 (p.12): repetición, habla más lenta, `～語、できますか／わかりますか`, `これは日本語で何ですか／何と言いますか`. | Evidencia A1 para reparación, pregunta por capacidad/comprensión en una lengua y equivalente léxico. La evidencia escrita no prueba producción oral ni escucha. |
| [Irodori Starter, L3](https://www.irodori.jpf.go.jp/assets/data/starter/pdf/X_L03.pdf) | L3-10–11 (PDF pp.9–10): formulario/datos; L3-12–16 (pp.11–15): presentación, `～から来ました` (p.13/L3-14), origen nominal `ご出身は？` (p.14/L3-15), は/wa, omisión, nombres y preguntas; L3-17 (p.16): negativa. | La forma `～から来ました` se enseña como un fraseologismo inicial, no como un análisis productivo del pasado verbal. La p.13/L3-14 explica は pronunciado *wa* y omisión contextual de 私; enlazar F.12 solo con evaluación explícita. |
| [Irodori Starter, L1](https://www.irodori.jpf.go.jp/assets/data/starter/pdf/X_L01.pdf) | L1-1 y L1-7; respuestas a L1. | Saludos y registros de agradecimiento/disculpa; aceptar expresiones según su situación y cortesía, no como sinónimos universales. |
| [Irodori Starter, Grammar_all](https://www.irodori.jpf.go.jp/assets/data/Grammar_all.pdf) | PDF p.51=L16-23, p.52=L16-24; PDF p.56=L17-21. | Demostrativos y tabla de 何. La p.56/L17-21 es la referencia de 何; no atribuirla a p.57/L17-22. |
| [Marugoto Starter A1 RIKAI, Competences Vocabulary Index](https://www.marugoto.org/assets/docs/download/starter_c/MarugotoStarterCompetencesVocabularyIndex2_EN.pdf) | PDF pp.2–3 (paginación impresa 2/10–3/10): países, idiomas, ～じん, profesiones, roles y 何/だれ. | Inventario de vocabulario A1 posible; no evidencia de que cada palabra ya esté en el catálogo. |
| [TUFS, だれ](https://www.coelang.tufs.ac.jp/mt/ja/vmod/v_search_detail.php?id=1712&ls=1.20,%E4%BA%BA%E9%96%93&rf=2), [何](https://www.coelang.tufs.ac.jp/mt/ja/vmod/v_search_detail.php?id=1933&ls=%E3%81%AA&rf=3), [どなた](https://www.coelang.tufs.ac.jp/mt/ja/vmod/v_search_detail.php?id=1358&ls=%E3%81%A8&rf=3) | Entradas léxicas en línea, sin paginación. | Significados, variantes de lectura/registro y ejemplos. Consultar en contexto; no promover reglas generales a partir de un ejemplo. |
| [Irodori Elementary 1, L9](https://www.irodori.jpf.go.jp/assets/data/elementary01/pdf/Y_L09.pdf) | L9-9–10 (PDF pp.8–9; impreso L9-9–10): petición de lectura de kanji; ejemplo contextual completo en L9-10. | Recurso A2 posterior para extensión/ejemplo de lectura; no requisito de nivel inicial. |

## Implementación observada y auditoría

**Lote congelado y alcance observado (2026-10-17):** `src/course/n5-communication-batch.json` añade diez lecciones correspondientes a N5.01.1–.5 y N5.02.1–.5, con 48 ítems, 80 objetivos, 82 tareas independientes, 19 enlaces de apoyo y 11 referencias con URL y fecha de consulta. La unidad nueva de Comunicación contiene ocho lecciones: la guardia ofrece siete antes de F.07 cuando se satisfacen sus requisitos y deja `ask-meaning` para después de recuperar vocabulario previo. Las dos lecciones N5.01.1–.2 se agregan a unidades nominales existentes. Los prefijos posicionales se conservan en el orden contractual que también reconstruyen `scripts/check-yoon-batch.mjs` y `output/playwright/f07/verify-kernel.mjs`; el orden de almacenamiento difiere de la recomendación pedagógica. No reordenar: `Session.lessonIndex` es posicional.

| Parte | Cobertura observada / límite comprobado |
|---|---|
| N5.01.1 | Parcial: nombre, procedencia de EE. UU., nacionalidad japonesa y preguntas/respuestas escritas sobre idiomas. Hay vocabulario de ocupaciones reutilizado desde el lote nominal; no hay afiliación ni evaluación de ocupaciones dentro de esta parte como datos separados. |
| N5.01.2 | Parcial: seis tareas de afirmación, negación y pregunta para 学生/会社員 en patrones nominales; no es inventario general de categorías. |
| N5.01.3 | Parcial: これ/それ/あれ, respuesta elíptica `ともだちです` con antecedente explícito y tarea separada sobre は escrita/wa pronunciada. No se generaliza toda la deixis ni se acredita F.12 por mera omisión. |
| N5.01.4 | Parcial: だれ/どなた, 何ですか y un ejemplo contextual de 何をしていますか. No establece una regla universal なに／なん ni enseña todos los interrogativos. |
| N5.01.5 | Parcial: tareas escritas de さん, 先生 y presentación del nombre propio; no amplía a honoríficos o títulos no enseñados. |
| N5.02.1 | Parcial: tres saludos vinculados a la hora en lectura y producción escrita; entonación, variación regional y habla no evaluadas. |
| N5.02.2 | Parcial: expresiones escritas de encuentro, despedida, agradecimiento y disculpa en contextos distintos; no se equiparan como sinónimos. |
| N5.02.3 | Parcial: petición/confirmación inicial escrita de aula/trabajo; el vocabulario `すみません` y `ありがとうございます` se trabaja en la parte de encuentro, y no se mide conducta oral ni cortesía completa. |
| N5.02.4 | Parcial: pedir repetición, mayor lentitud y confirmación en intercambio escrito; no mide escucha ni habla. |
| N5.02.5 | Parcial: preguntar qué es un objeto y cómo se dice en japonés; preguntar cómo se lee un kanji queda como extensión posterior, no como requisito inicial. |

**Hallazgos de contenido y resolución:** la revisión encontró una traducción antinatural para `ともだちです` y una atribución demasiado amplia a la fuente léxica de `にほんじん`. El líder cambió la glosa a «Es mi amigo/a» y apuntó el patrón de nacionalidad a Irodori Starter L3-12 (modelo `私はマルシアです`); Marugoto queda como referencia léxica para `にほんじん`. Estos cambios no alteraron IDs ni tareas. La ficha de pronunciación は/wa es una recuperación escrita explícita y conserva enlace a F.12.1. Los enlaces N5.04 se mantienen solo en interrogativos, demostrativos y elipsis efectivamente trabajados; no se añadió N5.04.3 ni F.12.6.

**Límites comunes:** las tareas evalúan lectura, interpretación escrita o producción escrita por teclado, nunca escucha, habla, pronunciación ni trazo manual. El acceso por teclado es una vía, no un objetivo de destreza. La frase de lectura de kanji procede de un modelo A2 posterior y no se declara cobertura de este lote. Las diez portadas siguen pendientes de selección por unidad; los contenidos se mantienen en borrador y no implican aprobación humana.

**QA de navegador (perfil nuevo, freeze actualizado):** Inicio mostró cero intentos; la ruta real habilitó las bases y llevó a N5.01.1 «Un título para otra persona». Una respuesta incorrecta, su corrección, el reintento, pausa/recarga y la fecha quedaron en historial; «profesor/a» se aceptó tras corregir «profesor» a «docente», sin contar como independiente. Lista de enseñanza: actividades N5 nominales primero y luego F.03.1, separadas del índice posicional `lessons`. F.03.1, Fila H y otras bases se respondieron por teclado; persistencia al pausar/recargar comprobada. En el recorrido actualizado, N5.02.1 se habilitó al registrar independientemente ざ, ま, に y ち desde sus bases; su explicación mostró tres saludos/modelos. Se completaron 6/6 tareas escritas independientes (3 significados, 3 formas); cierre 0 con apoyo. El repaso filtrado ofreció seis preguntas; una recuperación de おはようございます quedó correcta, independiente y en historial. Ajustes/Fuentes de las palabras mostró los tres saludos enlazados a Irodori X_L01. No se recorrieron las otras nueve lecciones del lote ni las siete elegibilidades. Chromium desktop; sin otros navegadores, IME físico ni dispositivos. Escape sigue inconsistente en muestra anterior, no confirmado como bug. Evidencia: [informe QA](../../output/playwright/comunicacion-inicial-n5/browser-verification.json), [guardia](../../output/playwright/comunicacion-inicial-n5/n5-communication-check.log), [capturas de historial, respuesta, repaso y fuentes](../../output/playwright/comunicacion-inicial-n5/).

**Aplicación N5.02.1 verificada; extensión a las demás lecciones pendiente:** se completaron tres significados y tres respuestas escritas en hiragana para mañana/día/noche. La forma naturalizada por lectura difiere de la grafía kana en こんにちは/こんばんは; la escritura de práctica usó las grafías は con entrada por teclado. En el repaso se reusó la consigna y el significado del saludo matinal y se registró respuesta independiente correcta. No se extiende esta muestra a N5.02.2–.5. La ruta Fila S→N5.01.1 no cuenta como evidencia N5.02.1; la evidencia válida proviene de seleccionar la unidad 43, completar bases faltantes y abrir expresamente la lección objetivo.

**Aclaración de orden y verificación de IDs:** la primera versión de `browser-verification.json` interpretó como regresión que kana-extension apareciera después de las reviews legacy. El coordinador contrastó esa lectura con `scripts/check-yoon-batch.mjs:84–96`, que reconstruye y valida los 75 índices previos (6 lecciones iniciales + batch base, reviews unitarias legacy/global y luego 26 lecciones curriculares kana-extension), y con `output/playwright/f07/verify-kernel.mjs:19–22`, que verifica el prefijo de 96. `src/course/catalog.ts` conserva esa disposición y `src/course/session.ts` usa `lessonIndex` posicional; no hay que reordenar ni migrar. El líder ajustó `prototipo-ui/study-introduction.tsx` para que la lista visible use `learningPathLessonIds`, separando recomendación pedagógica e índice de almacenamiento. Repetí después del cambio ambos builds, que pasan. QA corrigió su JSON y retiró el bloqueo; además comprobó la lista visible actualizada en Chromium. El líder recuperó la serialización histórica `{lessonId, taskIds}`: la guardia focal filtra de los bancos legacy las tareas `review` cuyos `objectiveId` pertenecen al bloque nuevo, comprueba que las tareas nuevas queden al final y compara el SHA-256 del vector histórico por lección con `9f9c…8977`; `npm run check:n5-communication` pasa. Así, no se observa mismatch de IDs de tareas previos. Siguen pendientes la aplicación N5.02 con repaso y la comprobación de fuentes diferidas en navegador.

| Clase de evidencia | Estado a 2026-10-17 |
|---|---|
| Propuesta curricular y referencias | Documentadas en este informe; referencias primarias cotejadas con páginas y pasajes específicos. |
| IDs/contratos del bloque | Freeze del líder inspeccionado; guardia focal, validador general y guardia Yōon ejecutados independientemente. Prefijos posicionales de lecciones, ítems, objetivos y serialización histórica de tareas por lección respaldados por guardias. |
| `npm run check:n5-communication` | POST-generación, 2026-10-17 21:13 America/Lima: código 0, log [`n5-communication-check-20261017-2113-lima.log`](../../output/playwright/comunicacion-inicial-n5/n5-communication-check-20261017-2113-lima.log); 10 partes/lecciones, 48 ítems, 80 objetivos, 82 tareas, 19 apoyos, 7 elegibles, portadas pendientes y prefijos exactos. Compara SHA-256 de las 110 lecciones históricas, excluye reviews de objetivos nuevos y asegura que se agreguen al final. |
| `npm run check:yoon` | Pasa; confirma `legacy: stable` con un prefijo semántico de 75 lecciones que incluye la posición de reviews antes de kana-extension. No compara task IDs históricos por lección. |
| `npm run check:course` | Pasa: 264 ítems, 1335 tareas, 376 objetivos, 121 lecciones, 43 unidades y 54 partes; 920/920 aristas de prerrequisito válidas, sin ciclos ni referencias faltantes. Se conserva colisión histórica documentada `review.writing.word.ao`. |
| `npm run build:ui` / `npm run build` | Los logs históricos `build-ui.log`/`build.log` terminaron con código 0 antes del cambio de fuente de las 19:45 local; 199,9/200 KiB gzip es medición histórica, no tamaño vigente. En la fase del 17/10 21:13 America/Lima quedaron sin ejecutar: Vite PID 24001 escucha en 127.0.0.1:5173 desde este checkout y su padre PPID 4269 es el app-server Codex activo. Los comandos regeneran proyecciones; se preservó el proceso y no se mutaron. Requiere ventana segura, logs nuevos y medición actual. |
| QA de navegador y ruta con entradas | Los recorridos históricos N5.01.4/N5.02.1–.4 y la ambigüedad de 2/2 y 6/6 de N5.01.1/.2 mantienen sus límites: no se reatribuyen los cierres que no conservan lessonId/activityId/sessionId y hay IDs/títulos homónimos. N5.01.3 15/15 sintética sigue excluida. En esta fase, Chromium privado mostró Inicio/F.03.1 en 127.0.0.1:5173, proceso Vite activo del app-server del usuario; no se abrió actividad ni se registraron intentos. No cuenta como QA N5 del checkout. Builds nuevos y recorrido propio de una lección .1/.2 siguen pendientes.
| Portadas y publicación | Las portadas quedan pendientes de selección/revisión humana; las lecciones siguen en borrador. Sin afirmación de aprobación o publicación. |

## Continuación QA UI de prerrequisitos (2026-10-18, America/Lima)

**Comprobación real de elegibilidad, sin fixture/importación (00:16):** perfil privado nuevo inicializado por el bootstrap normal de la app (`profileId` `353df751-4496-4add-b012-5c27ce979704`); fuentes legacy/piloto ausentes, importaciones vacías. Desde Inicio, F.03.1 «Las cinco vocales» fue la única actividad ofrecida como primer paso. Se completó por la UI (7 respuestas: 5 independientes, 2 guiadas; 7/7 correctas), recargó la ruta de historial y persistió en IndexedDB. Esto acredita una sesión QA y prerrequisitos, no aprendizaje humano ni cierre N5.

| Destino solicitado | ID de lección | Estado visible posterior a F.03.1 | Requisitos pendientes de UI |
|---|---|---|---|
| N5.01.2 | candidato `batch.n5.communication.nominal` | No elegible; unidad 35 muestra tres actividades homónimas, por lo que no se atribuyó a una actividad concreta | 17: がくせい, わ, た, し, は, が, く, せ, じゃ, り, ま, ん, かいしゃいん, か, しゃ, で, す |
| N5.01.5 | `batch.n5.communication.treatment` | Requisitos pendientes; no se abrió práctica | 24; lista visible incluye た, な, か, さ, ん, で, す, せんせい, わ, し, は, マ, リ, ア |
| N5.02.5 | `batch.n5.communication.ask-meaning` | Requisitos pendientes; no se abrió práctica | 22: こ, れ, は, な, ん, で, す, か, にほんご, に, ほ, ご, と, ま |

Para N5.01.5 el contador bajó de 25 a 24; para N5.02.5, de 23 a 22 tras la lectura independiente de い registrada en F.03.1. `にほんご` continúa pendiente. No se enseñó ni evaluó F.12; N5.07/.08 no se abrieron. N5.01.3 sintética permanece intacta y excluida.

La sesión N5 no puede cerrarse por este recorrido. El contrato `src/course/session.ts` y el registro guardado no tienen campo `sessionId`/`activityId`; se conservan `profileId`, `round`, `lessonId`, IDs de presentación e IDs de intento/tarea. No se fabricó un ID de sesión. La entrada se hizo con teclado automatizado al campo y clic automatizado en «Comprobar»; no se evaluó IME ni periférico físico. Los siete IDs y fechas, el estado persistido tras recarga y los límites están en [reporte browser-verification](../../output/playwright/comunicacion-inicial-n5/browser-verification.json). Capturas de los bloqueos: [N5.01.2](../../output/playwright/comunicacion-inicial-n5/qa-followup-20261018-n5012-prerequisite-blocker.png), [N5.01.5](../../output/playwright/comunicacion-inicial-n5/qa-followup-20261018-n5015-prerequisite-blocker.png), [N5.02.5](../../output/playwright/comunicacion-inicial-n5/qa-followup-20261018-n5025-prerequisite-blocker.png).

Vite se inició directamente en 5174 con la configuración existente, sin generadores ni builds; el Vite 5173 del usuario no se tocó. Los artefactos runtime/proyecciones no se regeneraron y su freshness no se afirma. Siguiente paso: continuar solo prerrequisitos reales desde UI, resolver la atribución entre actividades homónimas antes de evaluar N5.01.2 y volver a consultar elegibilidad; no iniciar una lección bloqueada.

## Continuidad y atribución de UI — 2026-10-18, 00:22 America/Lima

**No se pudo continuar el perfil anterior.** T3 preview abrió Chromium en perfil Incognito, pero el bootstrap normal creó `profileId` `2dbc2a41-2cb7-4be6-bc23-2575e701ee86` (revision 0, sesión no iniciada, cero intentos, imports vacíos y fuentes legacy/piloto ausentes), distinto del perfil QA documentado `353df751-4496-4add-b012-5c27ce979704`. No se usó este perfil nuevo para fingir continuidad. En su Inicio se ofrece F.03.1 «Las cinco vocales» como primer paso; no se inició. Por tanto esta corrida no comprueba la oferta posterior a los siete intentos históricos de F.03.1. En la unidad 35 el perfil limpio muestra 19 requisitos pendientes; esa cifra no sustituye los 17 observados en el perfil histórico tras F.03.1.

**Defecto de atribución observado:** Tu recorrido presenta dos controles seleccionables «Afirmar, negar y preguntar» y repite el mismo título en el detalle. Los controles solo exponen `class` y `aria-pressed`; no muestran ID estable, referencia diferencial ni `lessonId` en texto/ARIA/DOM. La inspección read-only del catálogo confirma candidatos homónimos `batch.n5.nominal.polarity` y `batch.n5.communication.nominal`; este último queda como candidato de N5.01.2 sin confirmar. No se abrió la práctica ni se acreditó ningún histórico. Requiere exponer en la UI el identificador y una etiqueta distinguible antes de atribuir intentos.

No se registraron intentos, `lessonId`, `activityId` ni `sessionId` para esta corrida. Capturas: [oferta del perfil Incognito](../../output/playwright/comunicacion-inicial-n5/qa-followup-20261018-ui-incognito-profile-offer.png) · [controles homónimos](../../output/playwright/comunicacion-inicial-n5/qa-followup-20261018-ui-nominal-duplicate-ids.png). Reporte actualizado: [browser-verification.json](../../output/playwright/comunicacion-inicial-n5/browser-verification.json). F.12 no se evaluó; N5.07/.08 no se abrieron. Vite QA 5174 se usó sin build/generadores y 5173 quedó intacto.

## Modificación de este informe

- **Finalidad/contrato:** definir el mapa curricular y la lista de auditoría de N5.01.1–.5 y N5.02.1–.5, con enlaces condicionales a N5.04/F.12.
- **Reglas/fuentes:** temario editorial N5 y F.12, fichas de lote nominal/referentes, Irodori Starter, Marugoto Starter A1 RIKAI y TUFS; referencias y límites indicados arriba.
- **Entradas/salidas:** entradas: IDs editoriales, inventarios y tareas; salida: matriz auditable, sin alterar catálogo ni datos existentes.
- **Archivo/consumidores:** este informe es propiedad del rol currículo/auditor; lo usan líder y QA para implementar y auditar el lote completo.
- **Cómo modificar:** preservar la separación propuesta/implementación/comprobación; cambiar cobertura solo con IDs y tareas verificables; actualizar fuentes/páginas si cambia la evidencia.
- **Efecto sobre datos anteriores:** ninguno; solo documentación. No reasigna IDs ni altera progreso.
- **Comprobaciones:** referencias primarias y páginas cotejadas; catálogo inspeccionado; checks/builds históricos ejecutados sobre cortes previos. Para la fuente POST-generación, `check:n5-communication` pasó 2026-10-17 21:13 America/Lima; `build:ui`/`build` pendientes por proceso Vite del usuario. Ver tabla de evidencia y reporte.
- **Límites/siguiente acción:** localizar por UI una tarea habilitada que registre la lectura de にほんご; la base enlazada llevó a «Datos personales y presentación» con 11 requisitos pendientes. Recorrer N5.02.5 cuando se habilite. N5.01.3 conserva solo la sesión sintética pausada (no cuenta) y N5.01.5 sigue pendiente. N5.01.2/.4 se completaron en perfil de QA mediante texto por teclado automatizado; no prueban aprendizaje humano ni IME físico, habla, escucha, pronunciación o trazo. Repaso/fuentes para estas dos rutas siguen sin comprobar. No reordenar el prefijo validado ni declarar multimedia, portadas o revisión humana como completadas.

## Historial

- 2026-10-17 21:13 America/Lima: check estructural POST-generación código 0 y log nuevo. Vite 5173 es hijo del app-server Codex activo del usuario; se preservó y no se ejecutaron builds que regeneran sus proyecciones. Pestaña privada observó Inicio/F.03.1, cero intentos y ninguna atribución de QA N5. `199,9/200 KiB` queda solo como medición histórica. [Reporte con procedencia, límites y bloqueo](../../output/playwright/comunicacion-inicial-n5/browser-verification.json) · [estado](../../estado-actual.md).

- 2026-10-17: propuesta inicial de matriz, fuentes y protocolo de auditoría. [Continuidad y orden](../continuidad-y-orden.md) — añadir enlace breve a esta entrada al cierre del lote global.
- 2026-10-17: auditoría del freeze N5, builds repetidos tras ajuste de la lista pedagógica y guardias de 75/96 posiciones; el JSON QA retira el falso positivo de orden. QA Chromium parcial; glosa/fuente corregidas por el líder. Fechas de esta entrada: America/Lima. El líder recupera la serialización histórica y añade comparación hash de `taskIds` por lección y guardia de anexado final para las reviews nuevas; quedan pendientes aplicación/repaso N5.02 y fuentes diferidas en navegador. [Evidencia QA](../../output/playwright/comunicacion-inicial-n5/browser-verification.json) y [continuidad del proyecto](../continuidad-y-orden.md).
- 2026-10-17: continuó QA en Chromium: disponibilidad y cierre N5.02.1 por cuatro requisitos reales; seis primeras respuestas escritas independientes, revisión nueva, historial y enlaces de fuente comprobados. Otros nueve subtemas nuevos y recorridos completos de apoyo siguen pendientes. [Evidencia actualizada](../../output/playwright/comunicacion-inicial-n5/browser-verification.json).

- 2026-10-17 America/Lima (captura 2026-10-18T01:43:38Z): QA Chromium de N5.02.2 después de cubrir los prerrequisitos visibles は, じ y ざ con Fila H y Z modificada. Cierre 12 intentos: diez aciertos independientes, seis significados al 100%, seis objetivos de teclado al 67%; se observaron dos salidas kana incorrectas y se avanzó sin corregir. Seis lecciones N5 nuevas siguen pendientes. [Informe y cierre](../../output/playwright/comunicacion-inicial-n5/browser-verification.json) · [captura](../../output/playwright/comunicacion-inicial-n5/n5-n5022-closure.png).

- 2026-10-17 (America/Lima; captura posterior con UTC del 18): Fila D modificada cubrió だ/ぢ/づ/で/ど (5/5 independientes, 5 con apoyo) y retoma de Fila Y aportó evidencia escrita para ゆ. N5.02.4 quedó disponible y cerró 4/4 respuestas japonesas independientes. N5.01.2 conserva cuatro lecturas pendientes; N5.02.5 solo にほんご, aún mediado por la actividad parcial Datos personales y presentación. Cinco lecciones por recorrer. [Informe actualizado](../../output/playwright/comunicacion-inicial-n5/browser-verification.json) · [estado](../../estado-actual.md).

- 2026-10-17: continuación del QA por la ruta de apoyo Fila K; el cierre registró 8 intentos para 7 preguntas, con 3 aciertos independientes y 3 intentos con apoyo después de dos errores por pérdida de foco. N5.01.2 bajó de 38 a 35 requisitos sin habilitarse. No se completaron las otras ocho lecciones. [Reporte actualizado](../../output/playwright/comunicacion-inicial-n5/browser-verification.json) · [continuidad](../continuidad-y-orden.md).

- 2026-10-17 America/Lima (captura UTC posterior): QA de N5.02.3 «Cortesía en clase y trabajo» por requisitos reales. La primera glosa «por favor» no coincidió con la respuesta combinada «por favor / se lo pido»; tras ver corrección, la forma completa pasó. Cierre: 5 intentos, 3 independientes y 1 asistido, 2/2 significado al 50%, 2/2 forma escrita al 100%. [Reporte](../../output/playwright/comunicacion-inicial-n5/browser-verification.json) · [captura](../../output/playwright/comunicacion-inicial-n5/n5-courtesy-closure.png).

- 2026-10-17 20:43 America/Lima (2026-10-18T01:43:38Z): continuación UI Chromium en perfil de QA reportó N5.01.1 2/2 y N5.01.2 6/6. Al no conservar IDs de actividad/sesión y existir actividades duplicadas, ambos resultados quedan sin atribución y no acreditan esas lecciones; mantenerlas pendientes hasta verificar IDs. N5.01.4 cerró 13 intentos (11 independientes correctos, una glosa inicial incorrecta para どなた y una correcta tras corrección; significado 75%, teclado y construcción escrita 100% observados). La recarga conservó el cierre. N5.02.5 sigue esperando にほんご; su enlace de base abrió Datos personales y presentación con 11 requisitos pendientes. La corrida sintética N5.01.3 sigue excluida e intacta. [Reporte y capturas](../../output/playwright/comunicacion-inicial-n5/browser-verification.json) · [estado](../estado-actual.md) · [continuidad](../continuidad-y-orden.md).


## QA persistente y DOM de unidad 35 — 2026-10-18, 00:34 America/Lima

En Chromium T3 preview se usó el perfil persistente `default` en la misma pestaña y sesión para toda la corrida. Bootstrap creó `profileId` `8f53d3fe-6a8a-47e3-96de-a91a4a23e234` (revision 0; cero intentos, importaciones vacías y sin fuentes legacy). Es distinto del histórico `353df751-4496-4add-b012-5c27ce979704`; se registra como perfil nuevo, sin atribuir continuidad histórica.

En la unidad 35 el DOM renderizado expuso dos botones homónimos con `data-lesson-id` `batch.n5.nominal.polarity` y `batch.n5.communication.nominal`. Todos los IDs DOM fueron únicos; cada `aria-describedby` resolvió al nodo que contiene exactamente la descripción del catálogo. Al seleccionar `batch.n5.communication.nominal`, `aria-pressed=true` y el detalle visible repitió su descripción. La guardia `check-course-route` solo inspecciona fuente/contrato y no acredita render; la comprobación Chromium se registra separadamente en [evidencia DOM](../../output/playwright/comunicacion-inicial-n5/qa-followup-20261018-unit35-dom.json).

La cronología de una misma sesión: (1) F.03.1 `demo.vowels`, round 1, 7 tareas completadas por UI, 5 independientes/2 guiadas, 7 correctas; (2) la pantalla ofreció `demo.vowel-words` «Tus primeras palabras» como siguiente actividad, que se cursó una sola vez, round 2, 7/7, 6 independientes/1 guiada; (3) reload completo de la ruta de cierre; (4) IndexedDB confirmó el mismo profileId, revision 50, ambos lessonId completados y los 14 attemptId intactos. La oferta siguiente después de esa actividad es el repaso transversal «Vuelve a encontrarlas», no abierto. Todos los IDs de tarea/intento y la secuencia están en [browser-verification.json](../../output/playwright/comunicacion-inicial-n5/browser-verification.json).

La actividad adicional no es de N5. Ninguna lección N5 de la matriz queda acreditada por esta corrida; N5.01.3 sintética continúa excluida, no se utilizaron cierres históricos por título, no se abrió F.12 ni N5.07/.08 y el bloque no se declara cerrado. QA automatizado de teclado/UI no equivale a aprendizaje humano ni IME físico. Vite propio 5174 sin builds/generadores; 5173 intacto y proceso QA detenido al terminar. El API del preview no exporta los PNG capturados como archivos locales; se conservan los snapshots DOM/evidencia estructurada, no se afirma una nueva captura PNG.

## Continuidad QA de perfil persistente y apoyo F.03.3 — 2026-10-18, 00:42 America/Lima

Se reabrió en T3 Chromium `default` la misma base del perfil de app solicitado. Antes de operar, IndexedDB confirmó `profileId` `8f53d3fe-6a8a-47e3-96de-a91a4a23e234`, revisión 50, los cierres `demo.vowels`/`demo.vowel-words`, 14 intentos, cero imports y fuentes legacy/piloto ausentes; los 14 IDs coinciden con el registro anterior. Reload conservó esta identidad y evidencia.

La UI por ID mostró las dos actividades homónimas de unidad 35 (`batch.n5.nominal.polarity` y `batch.n5.communication.nominal`) en «Espera requisitos o revisión». En la unidad 43, `batch.n5.communication.ask-meaning` también esperaba requisitos; el panel mostraba 22 no satisfechos e incluía `にほんご`. «Revisar esta base» en esa fila llevó a `batch.n5.communication.identity`, igualmente no elegible. En la unidad 6, `batch.hiragana.n-row` estaba disponible para iniciar y enseña に/ni, componente de にほんご. Se seleccionó y comprobó la tarjeta por `data-lesson-id` y `aria-pressed=true` antes de abrirla.

Se cursó por la UI solo ese apoyo de Fundamentos F.03.3, `batch.hiragana.n-row`: 10/10 correctas, 5 intentos con apoyo y 5 independientes; `taskId`/`attemptId` detallados en [evidencia JSON](../../output/playwright/comunicacion-inicial-n5/qa-followup-20261018-0042-lima.json). Tras reload, profileId igual, revisión 82, 24 intentos y el mismo cierre de Fila N. Al volver a revisar N5.02.5, quedan 19 requisitos no satisfechos (antes 22); `batch.n5.communication.ask-meaning` sigue no elegible. N5.01.2 tampoco es elegible; el control seleccionado `batch.n5.communication.nominal` mostraba 59 requisitos no satisfechos. La próxima acción es resolver requisitos pendientes reales y volver a consultar la elegibilidad antes de abrir otra lección.

Esta corrida añade registros de QA automatizado por quien prueba; no se atribuyen a aprendizaje humano. Fila N es apoyo, no lección N5. No se abrió el repaso transversal `Vuelve a encontrarlas`; N5.01.3 sintética sigue excluida; F.12/N2 y N5.07/.08 no se tocaron. Chromium actuó sobre la UI; las comprobaciones de IndexedDB fueron lecturas de solo lectura. Se usó Vite propio 5174 sin build/generadores y se detuvo al cerrar QA; 5173 quedó preservado. Inspección posterior de elegibilidad sin iniciar otra actividad: Fila H `batch.hiragana.h-row` aparece disponible y presenta ほ, otro componente de にほんご; Fila G `batch.hiragana.g-row` aún espera requisitos. Siguiente apoyo indicado por la UI: Fila H; reevaluar N5.02.5 luego, sin acreditarla antes de que su tarjeta sea elegible.

## Continuidad QA de perfil persistente y apoyo F.03.4 — 2026-10-18, 00:49 America/Lima

Se reabrió en Chromium T3 preview el perfil de app `8f53d3fe-6a8a-47e3-96de-a91a4a23e234`. Antes de actuar, la lectura de solo lectura de IndexedDB confirmó revision 82, 24 intentos, los cierres demo y Fila N, cero imports y las fuentes legacy/piloto ausentes. Los IDs previos coincidieron con el reporte de 00:42.

La UI de unidad 43 seleccionó por ID `batch.n5.communication.ask-meaning`: seguía en «Espera requisitos o revisión», con 19 requisitos y `にほんご` visible. N5.01.2 `batch.n5.communication.nominal` también esperaba requisitos y mostraba 59. En la unidad 7, Fila H `batch.hiragana.h-row` seguía «Disponible en vista previa» y la tarjeta describió は・ひ・ふ・へ・ほ. Se abrió su explicación y se cursó solo ese apoyo F.03.4 por la UI. Las diez respuestas de lectura por teclado fueron correctas: cinco guiadas/con apoyo y cinco independientes; las primeras no cuentan como recuperación independiente. Los diez `attemptId`, `taskId`, modo, apoyo, respuesta y hora están en [reporte JSON](../../output/playwright/comunicacion-inicial-n5/qa-followup-20261018-0049-lima.json).

Después de reload completo, IndexedDB confirmó el mismo perfil, revision 114, 34 intentos, las cuatro lecciones demo/apoyo completadas, los diez IDs nuevos y los 24 IDs previos preservados. Al volver a seleccionar los destinos por ID, N5.02.5 pasó de 19 a 16 requisitos; siguen visibles にほんご y otros nueve, por lo que no es elegible. N5.01.2 pasó de 59 a 55 y tampoco es elegible. No se abrió el repaso transversal ni se recorrió otra lección. Los intentos son QA automatizado, no aprendizaje humano; N5.01.1/.2 históricas siguen sin atribución suficiente y no se extrapola preservación más allá de los IDs leídos en esta sesión. No se tocaron F12/N2 ni N5.07/.08. Vite QA propio 5174 sin build/generadores; detenido al cerrar. El chequeo final dio HTTP 000 y ningún listener en 5173; no se gestionó ese puerto.


## Reevaluación de elegibilidad sin recorrido — 2026-10-18, 00:56 America/Lima

Se reabrió en Chromium T3 preview el perfil `8f53d3fe-6a8a-47e3-96de-a91a4a23e234`; IndexedDB tras recarga confirmó revisión 114, 34 intentos, las cuatro lecciones previas, cero imports y fuentes de migración con estado `absent`. No se creó ningún intento nuevo. La unidad 43 mantiene `batch.n5.communication.ask-meaning` (N5.02.5) en «Espera requisitos o revisión», con 16 requisitos; `にほんご` sigue pendiente. La unidad 35 mantiene `batch.n5.communication.nominal` (N5.01.2) en el mismo estado, con 55 requisitos.

La UI de la unidad 7 muestra `batch.hiragana.h-application` «Disponible en vista previa», pero su aplicación léxica no aporta ninguno de los requisitos pendientes identificados para esos destinos. La unidad 22 muestra `batch.hiragana.g-row` bloqueada; es la unidad curricular que introduce `ご` (`obj.kana.go.kana-decoding`), requisito de recuperación de `にほんご`. El catálogo especifica que `obj.kana.go.kana-decoding` requiere recuperar independientemente `obj.kana.ko.kana-decoding`. La única tarjeta visible disponible que cubre `こ` es `demo.k-row`, sintética: se excluye y no se recorrió. Por tanto, no se encontró una unidad curricular no sintética elegible que aporte ahora un requisito pendiente de N5.02.5/N5.01.2. No se abrió repaso transversal ni otra lección.

**Implementación posterior (2026-10-18):** se añadió `curriculum.hiragana.ko-recovery`,
una unidad curricular parcial F.03.2 con presentación y recuperación independiente
por teclado de `こ/ko`; reutiliza `obj.kana.ko.kana-decoding`. No amplía toda la fila K
y la portada queda pendiente. El grafo ya declara `obj.kana.go.kana-decoding` → `obj.kana.ko.kana-decoding`
(`independent-recall`); no se duplicó el nodo. La guardia de contrato comprobó que
la unidad es elegible desde prerrequisitos alcanzables y que una recuperación independiente
permite la elegibilidad de Fila G. La implementación no cambia el perfil; los dos
intentos QA de la corrida posterior se detallan abajo y no convierten el fixture en
evidencia de aprendizaje. Checks focales/typecheck pasaron; build compiló
pero falló el presupuesto en 205497/204800 bytes gzip (200.6807/200 KiB, +697 bytes).
La medición anterior 200,6/201 KiB es obsoleta. QA UI del perfil exacto se registra
abajo; se comprobó draft con acceso preview, no modo published.

Siguiente prerequisito concreto antes de la implementación: recuperar `こ/ko` en una lección curricular real; ese paso quedó comprobado abajo. El estado actual pide recuperar `か・き・く・け` mediante una lección curricular elegible; ahora solo `demo.k-row` presenta esas bases en conjunto y queda excluida. Después reevaluar N5.02.5; mantener N5.01.2 bloqueada hasta resolver sus requisitos propios. Evidencia histórica: [reporte de reevaluación](../../output/playwright/comunicacion-inicial-n5/qa-followup-20261018-0056-lima.json).

## QA Chromium de `curriculum.hiragana.ko-recovery` — 2026-10-18, 11:45 America/Lima

En Chromium T3 preview sobre la raíz (Vite propio 5174, sin build/generadores) se
reabrió antes de actuar el perfil `8f53d3fe-6a8a-47e3-96de-a91a4a23e234`, rev.114,
34 intentos, sin imports ni fuentes de migración. La tarjeta/actividad de Fila G
se seleccionó por ID DOM `batch.hiragana.g-row`: «Espera requisitos o revisión»,
cinco requisitos. «Revisar esta base» en `こ` seleccionó
`curriculum.hiragana.ko-recovery`, con estado «Borrador» y acceso «Disponible en
vista previa». `demo.k-row` no se abrió.

Se mostró la explicación F.03.2 y se completó la práctica por teclado: guiado
correcto con ejemplo visible (`attemptId` `1ba327dd-c135-4296-8f54-fcfe5e2baeec`)
y un acierto independiente sin ayuda/corrección (`2ff261cd-51b9-4ecb-83f6-32d445a48327`).
Tras recargar, ambos IDs persistieron; perfil rev.122/36 intentos y la nueva unidad
figura completada. Fila G sigue bloqueada con cuatro requisitos; la UI dice que
solo algunas tareas están disponibles y que no ofrece la lección completa antes
de resolverlos. N5.02.5 (`batch.n5.communication.ask-meaning`) sigue bloqueada,
con 14 requisitos (antes 16; `にほんご` y `ご` pendientes). N5.01.2
(`batch.n5.communication.nominal`) sigue bloqueada con 55. Ninguna de estas dos
lecciones N5 se inició. El recorrido automatizado no acredita aprendizaje humano.

[Evidencia cronológica con estados DOM/IDs y persistencia](../../output/playwright/comunicacion-inicial-n5/qa-f032-ko-recovery-20261018-1145-lima.json).
Build raíz continúa por encima del presupuesto fijo en +697 bytes; el `dist` parcial
no es publicable y no se recompiló.
Revisión lingüística/derechos, portada única y publicación siguen separadas.
