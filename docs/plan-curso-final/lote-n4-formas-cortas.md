# Autoría preparada: N4.01.1–.2 — formas cortas verbales

**Estado: AUTORÍA PREPARADA NO INTEGRADA.** Borrador para revisión e integración
posterior. No es lección, no se ha añadido al catálogo y no suma cobertura,
aprendizaje, revisión humana, derechos, medios ni publicación. Fecha de preparación:
2026-10-17.

Paquete JSON y guardia focal preparados en [`N4-01`](../funcionalidades/n4-formas-cortas.md);
continúan no integrados y sujetos a las dependencias N5 descritas abajo.

## Alcance editorial y decisión

Temario canónico: [N4.01.1](../../temario-02-n5-n4.md#N4-01), formas cortas
presente/no pasado afirmativas y negativas de verbos; [N4.01.2](../../temario-02-n5-n4.md#N4-01),
pasado afirmativo y negativo. Se propone un lote pequeño para esos dos subtemas
con **producción escrita** evaluada por separado de la lectura: el paquete
actual implementa la producción de las cuatro formas con verbos previstos para el
lote y la tarea concreta demuestra producción por teclado, no lectura
independiente. Un objetivo de lectura, si se añade, requiere su propia
dimensión/modalidad compatible, objetivo/ítem y respuesta, sin reutilizar esta
evidencia.

Quedan expresamente sin enseñar: formas de adjetivos い/な y sustantivos/cópula
(N4.01.3), selección de registro e interlocutor (N4.01.4), forma corta antes de
と思う／から／けど y relativas (N4.01.5), y forma llana de です／だ y límites
de cortesía (N4.01.6). Tampoco se introducen paradigmas completos para todos los
verbos, formas de て, potencial, experiencia, conversación oral/escucha o kanji.
No convertir N4.01 en una sola lección automáticamente.

## Contrato propuesto del paquete

El catálogo vigente establece el patrón `obj.<itemId>.<dimension>` y el conjunto
cerrado `ObjectiveDimension`: `kana-decoding`, `lexical-meaning-retrieval`,
`written-form-production`, `kana-structure-retrieval` y
`written-structure-retrieval`. Los IDs finales se derivan del `itemId` estable;
no se amplía la dimensión cerrada.

**Compatibilidad real dimensión/modalidad (cotejada en `catalog.ts`,
`validateTaskContract`):** hoy el contrato compartido solo acepta
`written-structure-retrieval` con modalidad `written-production` (respuesta
`short-answer` tecleada); la rama `kana-structure-retrieval` es la única de este
tipo admitida con `reading`. Por eso las **cuatro tareas de este paquete** son
`written-production` + `written-structure-retrieval` con respuesta
`ja/hiragana/keyboard`, y coinciden con el JSON y su guardia. **No se implementa
aquí un objetivo de lectura con esta dimensión**: leer estructura requiere su
propio contrato (dimensión/modalidad compatible o una nueva homologada por el
catálogo compartido), su objetivo/ítem y su respuesta, sin reutilizar la
evidencia de producción. Queda anotado como lectura futura separada y no se
declara disponible.

| Objetivo | Puede demostrar | No demuestra |
|---|---|---|
| N4.01.1: formar (y, como propuesta futura separada, reconocer) presente/no pasado afirmativo y negativo de los verbos del conjunto explícito | Producción implementada en este paquete: recuperar por teclado la forma pedida. Lectura: objetivo futuro independiente, no incluido ni evaluado aquí | Habla, escucha, uso espontáneo, dominio de todas las clases verbales o adecuación social del registro |
| N4.01.2: formar (y, como propuesta futura separada, reconocer) pasado afirmativo y negativo del mismo conjunto | Producción implementada en este paquete: recuperar por teclado la forma pedida. Lectura: objetivo futuro independiente, no incluido ni evaluado aquí | Narración libre, experiencia, aspecto, todos los alomorfos de pasado ni kanji manuscrito |

Las dos filas describen el alcance editorial completo del subtema. La evidencia
que este paquete puede sostener hoy es solo la producción escrita tecleada; la
lectura no se declara por falta de contrato/dimensión compatible y de objetivo
propio.

Modalidades separadas:

- **Lectura (no implementada en este paquete; propuesta futura separada):**
  asociar forma escrita enseñada con la acción y tiempo/polaridad de
  una frase contextualizada; no demuestra producción de frases.
- **Entrada por teclado (modalidad de los ítems de esta ficha):** construir
  respuesta japonesa corta con teclado e IME/conversión
  ordinaria; aceptar variantes ortográficas solo si la ficha de ítem las declara.
- **Escritura manual:** objetivo futuro separado; este paquete no recoge trazo ni
  legibilidad manuscrita.
- **Escucha y habla:** no disponibles en este borrador; no inferirlas de lectura,
  audio generado ni respuesta tecleada.

## Transformaciones de ejemplo originales (borrador)

Transformaciones nuevas para esta propuesta, no citas ni adaptación de ejercicios
de los materiales citados. Su adecuación requiere revisión humana.

| Forma | Ejemplo | Función en este lote |
|---|---|---|
| No pasado afirmativo | のみます → forma corta | Forma cortés del lexema cerrado のむ, convertida a のむ |
| No pasado negativo | たべません → forma corta | Forma cortés del lexema cerrado たべる, convertida a たべない |
| Pasado afirmativo | いきました → forma corta | Forma cortés del lexema cerrado いく, convertida a いった; excepción léxica N5.08.5 |
| Pasado negativo | しませんでした → forma corta | Forma cortés del lexema cerrado する, convertida a しなかった |

**Quinta transformación: pendiente, fuera de este paquete (decisión explícita).**
La tabla anterior de este borrador incluía además `しました → した`
(transferencia controlada). No se incorpora al paquete y no se cuenta: es un
segundo pasado afirmativo del mismo lexema する que ya aporta
`しませんでした → しなかった`, sin una combinación nueva de tiempo/polaridad.
Añadirla exigiría otro ítem, otro objetivo exclusivo y otra tarea, y no amplía lo
que N4.01.1–.2 requieren para este lote acotado: una instancia por cada par
(tiempo, polaridad). Queda declarada como **tarea de transferencia futura**, con
su propio ítem/objetivo/contrato cuando se decida, y no como contenido,
cobertura ni aprendizaje. Las cuatro transformaciones implementadas son las del
JSON [`n4-short-forms-batch.json`](../../src/course/n4-short-forms-batch.json) y
su guardia; plan, ficha y guardia cuentan cuatro.

Los lexemas de estos ejemplos aparecen en inventarios cerrados preparados de
N5.07 y N5.08; eso no acredita cobertura ni disponibilidad. Se usan solo formas
en kana, sin kanji ni vocabulario contextual adicional. Antes de batch, cada
ítem debe resolver ID estable, lectura/sentido, referencias curriculares y
prerrequisitos de sus kana.

## Tarea escrita con claves y rúbrica propuesta

**Consigna:** Transforma la forma cortés indicada a la forma corta solicitada.

1. のみます → escribe la forma corta afirmativa de no pasado.
2. たべません → escribe la forma corta negativa de no pasado.
3. いきました → escribe la forma corta afirmativa de pasado.
4. しませんでした → escribe la forma corta negativa de pasado.

**Clave primaria:** 1 のむ; 2 たべない; 3 いった; 4 しなかった.
Las señales son formas corteses y las respuestas requeridas son formas cortas;
copiar la señal no produce la clave. Los modelos y tablas se ocultan durante la
recuperación independiente.
No aceptar variantes de registro/cortesía como equivalentes a la forma pedida.

**Variantes declarables:** solo formas en kana que el contrato escrito del ítem
declare expresamente. No aceptar erratas, formas conjugadas incorrectas ni la
respuesta cortés como variante de la forma corta; no se evalúa escritura de kanji.

**Rúbrica por respuesta (0–2, guía editorial):** 2 = lexema, conjugación,
polaridad y tiempo correctos; 1 = lexema recuperable con error de forma que
cambia o no expresa correctamente tiempo/polaridad (feedback, no logro
independiente); 0 = lexema incompatible, vacío o respuesta de otra forma
objetivo. Solo 2 cuenta como recuperación independiente; ayuda, pista, corrección
y reintento asistido se registran por separado según contrato vigente.

**Encaje en el evaluador vigente:** el evaluador runtime de `short-answer` es
binario: acepta o rechaza contra `acceptedAnswers`, sin estado parcial de 1.
Por eso esta rúbrica es **guía editorial y de revisión**, no una regla que se
incruste ahora: el paquete no añade un estado intermedio, no codifica excepciones
por frase y no altera `catalog.ts`/`session.ts`. Incorporar un nivel parcial (1)
exigiría un cambio de contrato compartido, decidido por el dueño del catálogo, no
por este lote. Mientras tanto, un error de forma se trata como no logro
independiente (rechazo) igual que 0, con feedback.

## Prerrequisitos y dependencias de integración

El puente limitado hacia N3.01–.04 está en [puente N4–N3](puente-n4-n3.md);
esa ficha enlaza de vuelta a este lote.

**Bloqueo de IDs verificable:** el catálogo actual ([`catalog.ts`](../../src/course/catalog.ts))
ensambla lotes Fundamentos/N5 y no contiene objetivos efectivos N5.07/N5.08 ni
N4/N3. El lote nominal visible cubre N5.01.1–.2, no verbos. Por tanto no existe
ID objetivo exacto verificable que pueda insertarse hoy en `prerequisites` para
N5.07 o N5.08; inventar uno sería presentar una propuesta como dependencia
resuelta.

Requisito previo al batch: integrar o localizar los IDs de objetivo para:

1. N5.07.1–.3: comprender/usar paradigma cortés de verbos, incluyendo contraste
   no pasado y pasado; solo los objetivos/modalidades realmente necesarios para
   interpretar las formas de entrada de este lote. Añadir N5.07.4 para recuperar
   el significado de las formas de diccionario en kana cuando esa lectura se
   use; lectura de forma y producción siguen siendo objetivos separados.
2. N5.08.1–.3 y .5, además de N5.08.6 solo si se amplía el inventario: clases
   verbales y flexión pertinentes a cada forma. El conjunto actual usa のむ、
   たべる、いく y する; いく→いった es el par excepcional cerrado, no una regla
   generalizable.
3. N5.08.4–.5: conocimiento previo contrastivo de ない y た/だ únicamente si
   el diseño de enseñanza/transferencia los usa como prerrequisitos y no los
   vuelve a enseñar en N4.01.1–.2. Decisión propuesta: tratarlos como exposición
   previa insuficiente por sí sola; requerir los objetivos concretos de forma
   corta y familias verbales correspondientes, no mera apertura o reconocimiento.

No se presume que N5.07/.08 estén aprendidos por pertenecer al índice. El
integrador debe reemplazar la descripción anterior por `objectiveId` existente,
`dimension`/modalidad y motivo de dependencia que requiera la actividad. Debe
revisar elegibilidad por tarea, introducir objetivos solo donde se explican y
conservar orden/índices históricos. Falta el campo/ID fuente para ligar estas
lecciones a `N4.01.1` y `N4.01.2` en el índice editorial canónico generado.

## Fuentes, procedencia y derechos

- [Temario-02, N5.07–.08 y N4.01](../../temario-02-n5-n4.md#N4-01): define el
  alcance editorial; bandas aproximadas, no inventario JLPT oficial.
- [GENKI 3.ª ed., syllabus oficial](https://bookclub2.japantimes.co.jp/download/files/genki3/genki-3rd_syllabus_E.pdf):
  contraste de progresión de formas cortas, no fuente de ejercicios copiados.
- [Japan Foundation, IRODORI Elementary 1](https://www.irodori.jpf.go.jp/en/elementary01/pdf.html)
  y [Elementary 2](https://www.irodori.jpf.go.jp/en/elementary02/pdf.html):
  referencia de tareas de vida diaria y progresión elemental, no atribución de
  cobertura objetivo por objetivo.
- [Marugoto, recursos docentes A2](https://marugoto.jpf.go.jp/en/teacher/resource/):
  contraste de patrones/contextos A2; el material fuente no se reproduce.

Ejemplos y tarea de esta ficha se redactaron aquí. No se copian pasajes,
ilustraciones, audio ni ejercicios. Derechos/licencia de cualquier material
fuente que se incorpore a un batch siguen **sin verificar**; el paquete no tiene
medios. Cada recurso futuro requiere ID, fuente, licencia, alcance de permiso y
revisión antes de uso/publicación. Las referencias no equivalen a aprobación
lingüística, pedagógica ni legal.

## Guardias y QA para cierre posterior

El integrador debe comprobar, con guardias acotadas del batch y contratos
compartidos:

- IDs de ejemplo/objetivo/tarea/lexema únicos; fuentes y vínculos editoriales
  válidos; cada prerrequisito apunta a objetivo real y dimensión/modalidad
  compatible; kana por tarea exacto; sin ciclos ni orden dependiente de índices.
- Toda respuesta/variante procede de datos del ítem; validación negativa de
  formas conjugadas erróneas, polaridad/tiempo cruzados, input vacío y respuestas
  asistidas. Pistas/correcciones no se cuentan como recuperación independiente.
- Introducción enseña exactamente las formas y sentidos evaluados; ocultar los
  modelos durante recuperación; lectura,
  teclado, escritura manual, escucha y habla quedan separadas. Tareas mixtas de
  repaso conservan consigna/respuesta/rúbrica y filtran por objetivo elegible.
- QA lingüístico humano de conjugación, naturalidad, contexto, traducciones,
  alternativas y límites de registro; revisión de procedencia/licencias y QA de
  accesibilidad/IME/navegación según contratos actuales.

Estas son condiciones propuestas, no comprobaciones ya ejecutadas. Evidencia
local de esta preparación: lectura cruzada de las rutas fuente citadas y cotejo
estático del ensamblador `catalog.ts`/lote N5 nominal el 2026-10-17. Sin tests,
builds, navegador, generación ni conteo de cobertura por instrucción del dueño
QA N5. Criterio de cierre de **esta entrega documental**: ficha y puente
enlazados, estados/límites inequívocos y diff limitado a los cuatro artefactos de
propiedad (plan, ficha, guardia focal y JSON del paquete), con plan, ficha,
guardia y JSON contando cuatro tareas.

## Siguiente paso del integrador

Consultar como autoría preparada [N5.07 puente verbal](lote-n5-puente-verbal.md)
y [N5.08 flexión inicial](lote-n5-flexion-inicial.md), sin considerarlos
integrados. Localizar/autorizar los objetivos fuente de N5.07/.08 y modalidades concretas;
resolver los IDs fuente ausentes; luego convertir la matriz en batch usando el
adaptador compartido, sin reconstruir el motor. Mantener el estado
**AUTORÍA PREPARADA NO INTEGRADA** hasta que ocurran integración, comprobaciones,
revisión humana y publicación por separado.

**Seguimiento fuera de esta propiedad:** solicitar a quien mantiene la cola y el
estado global que enlace este lote y [el puente N4–N3](puente-n4-n3.md). No se
modifican esos documentos en esta entrega.
