# N5.08 · flexión inicial

**Estado vigente (2026-10-18):** integrado en `ud.n5.verb-bridge` como borrador
ejecutable, con N5.07 precedente y nueve actividades del paquete en catálogo/UI.
Continúa bloqueado para publicación y acceso real por estado draft y
prerrequisitos. La autoría descrita abajo mantiene sus saldos y límites; las
frases antiguas «no integrado» son contexto histórico y quedan superadas por la
sección «Integración y verificación vigente» al final.

## Alcance

Cinco lecciones draft parciales: N5.08.1 godan ～ます; .2 ichidan ～ます; .3
する／くる; .4 negativa ～ない; .5 pasado ～た／～だ. El inventario cerrado de once lexemas y
sus formas está en [`n5-inflections-batch.json`](../../src/course/n5-inflections-batch.json).
Incluye いく→いった como par lexical excepcional. No se acredita N5.08.6 ni se
transfiere esa excepción a otros verbos terminados en ～く. Saldo editorial:
N5.08.3 solo muestra する／くる simples en ～ます; quedan fuera compuestos
frecuentes de する. N5.08.5 contiene formas aisladas sin frases frecuentes
contextualizadas. Ambas partes conservan esos pendientes y no se declaran completas.

Cada lección contiene dos objetivos separados: recuperación de significado
léxico (`lexical-meaning-retrieval`, modalidad `reading`) y producción de forma
escrita (`written-form-production`, modalidad `written-production`). Los cinco
IDs previos se conservan para producción y se añaden cinco IDs de significado.
Así, las diez tareas conservan su ID y `kind` refleja lo que se responde:
`meaning` para español y `writing` para kana. Una respuesta española no cuenta
como escritura japonesa. En total: cinco lecciones, diez objetivos, once lexemas
y diez tareas; no se añaden tareas ni se integran proyecciones.

Cada lección separa reconocimiento escrito y producción escrita por teclado.
Las reglas/modelos deben presentarse antes de recuperar y ocultarse durante la
recuperación. Las respuestas de forma se limitan a la forma en kana enumerada;
las variantes semánticas aún requieren revisión y declaración exacta en runtime.
`Item.meaning` es la glosa primaria única; `Item.meanings` recoge variantes
opcionales explícitas, distintas y revisables. つくる conserva «hacer» como
primaria y «fabricar» como variante heredada de la glosa previa; no se infieren
otros sinónimos. El runtime compartido usa `Item.meaning`/`Item.meanings` y
`Task.kind`; el JSON indica `meaningFrom` y `acceptedMeaningsFrom` para el adapter.
`inventory[].forms` es un objeto indexado por `formKey`; `Item.forms?: string[]`
en runtime representa variantes gráficas aceptables de un solo ítem. El adaptador
futuro no debe proyectar el objeto ni aplanar todas sus formas como equivalentes.
Debe crear un `Item` por combinación objetivo de forma/lexema, con `reading`
romaji obligatorio; cada `Task.itemId` será singular. Al desglosar answer maps
agrupados, el adaptador tendrá que replicar tareas y objetivos según los IDs de
forma/lexema. Así cada producción compara una forma específica. Esta es una
regla de diseño pendiente, no integración ni contrato runtime atribuido a este draft.
El significado repetido entre formas conjugadas no distingue la morfología: esta
actividad acredita recuperación de significado léxico, no identificación de la
forma flexionada ni lectura fonológica como objetivo independiente.
Requisitos modales y la lista provisional de kana están en el JSON. La lista se
comprueba contra diccionarios y formas y contiene っ, ん y los kana con dakuten
usados, incluidos が/ぎ/ぐ/べ. La vinculación sigue pendiente: dakuten depende de
F.05.1 y っ/ん de F.07; este lote no demuestra disponibilidad de esos requisitos.

## Fuentes y evidencia lingüística

Fuente primaria contrastada en el PDF completo: [Irodori Elementary 1,
Grammar_all](https://www.irodori.jpf.go.jp/assets/data/elementary01/pdf/Y_all.pdf),
© The Japan Foundation; consultada el 2026-10-17. La copia descargada ese día tiene
SHA-256 `7ab9a18ee37abcc0466d6f6c1b63278d19e72ef464d815992a8ef244132759f2`.
El hash identifica esa copia; la guardia no descarga ni coteja citas contra el PDF.
Ubicaciones comprobadas con extracción del PDF: tabla Verb groups, 初級1 L1-18
(PDF p. 59, pie L1-18); tabla de タ形, L8-17 (PDF p. 177); tabla de ナイ形,
L13-18 (PDF p. 284). Citas breves:

> “働く → 働きます” (L1-18, PDF p. 59, tabla de grupos).

> “見る → 見ます” (L1-18, PDF p. 59, tabla de grupos).

> “行く → 行った” (L8-17, tabla de タ形).

> “来る → 来ない” (L13-18, tabla de ナイ形).

Las citas están limitadas a modelos breves. Las tablas de ナイ形 y タ形 confirman
las reglas correspondientes, no la completitud curricular de estas lecciones ni
cualquier forma/significado del inventario. La lectura contextual de 来る,
significados, consignas y selección léxica aún requieren revisión humana. La
dependencia ortográfica F.05.1 (dakuten) se declara en la lista de requisitos del
lote y debe enlazarse a objetivos realmente disponibles. Licencia de uso del lote:
citas breves y paráfrasis propias;
no redistribuye páginas, ejercicios o audio del material © Japan Foundation.

## Dependencias de integración compartida

1. Vincular los cinco objetivos/partes editoriales con IDs canónicos y respetar
   dependencias/requisitos por modalidad; runtime N5.07 ausente/no confirmado.
2. Vincular kana requerido a objetivos efectivamente enseñados y recuperables:
   dakuten de F.05.1 y っ/ん de F.07; no publicar tareas mientras falten.
3. Adaptar enseñanza, tareas, objetivos, inventory y requisitos al contrato de
   runtime compartido. Ningún registro de intento previo cambia porque este lote
   no está integrado.
4. Adaptar el consumidor a `Item.meanings` y `Task.kind`, declarar variantes
   semánticas y reglas de aceptación exactas; teclado kana,
   IME y compatibilidad de respuestas deben conservar los contratos compartidos.
5. Completar revisión lingüística humana y de variantes; después checks del
   catálogo/adapters y QA real de lectura y teclado. Sin audio,
   habla, trazo ni portada en este alcance.

## Comprobación local

La guardia focal actual valida cardinalidad exacta (5 lecciones, 10 objetivos,
11 lexemas, 10 tareas), relaciones bidireccionales
lección↔objetivo↔tarea, coherencia modalidad/dimensión/`kind`, glosa primaria y
variantes no vacías/únicas, conjugaciones del inventario y ejemplos de enseñanza,
igualdad exacta del conjunto
de kana evaluados, mapas deterministas de reconocimiento/producción y saldos .3/.5. Rechaza además
cinco mutaciones focales que quitan un objetivo, alteran skill/respuesta de
producción, rompen el vínculo a `meanings` o invalidan `meaningReview`.
La revisión r1 reportó cinco mutaciones históricas; el registro anterior enumeraba
solo cuatro casos (`こきます`, omitir っ, mapa incompleto y etiqueta ～ません). No quedó
persistido el detalle del quinto caso, así que no se le atribuye una mutación concreta.
No comprueba automáticamente el texto citado contra la fuente; el hash documenta
la copia descargada y cotejada, no una prueba de veracidad de cada cita.

## Integración y verificación vigente — 2026-10-18, America/Lima

La unidad compartida `ud.n5.verb-bridge` reúne los cuatro tramos N5.07 y los
cinco N5.08. Se conservan los IDs de producción/tareas anteriores, el prefijo
histórico 110 y Session v1. El catálogo mantiene stubs con carga diferida; los
payloads contienen formas, consignas y enseñanza completos. Los enlaces entre
.07/.08 se basan en lexemas compartidos declarados, y los prerrequisitos kana
apuntan a objetivos canónicos, incluidos F.05/F.07 donde corresponde. No se
añadieron medios; cubiertas pendientes sin relleno. El recorrido F→N1 queda
documentado en [ruta completa](ruta-completa-f-n1.md).

**Comprobaciones focales y globales pertinentes:** `check:n5-inflections`,
`check:n5-verb-bridge`, `check:n5-runtime`, `check:course`, `check:teaching`,
`check:lesson-payloads`, `check:eligibility`, `check:course-route`, `check:covers`,
`check:reviews` y `check:learning-report`. Catálogo vigente: 318 ítems, 461
objetivos, 1600 tareas, 141 lecciones, 49 unidades y 68 partes; 1264 aristas
de prerrequisito sin ciclos ni referencias huérfanas. Chromium dev 4174: perfil
Incognito separado y rotulado como QA sintético; 18 prerequisitos, 18 intentos
fixture y 10 presentaciones sintéticas prepararon N5.08.1. Se verificó la pantalla
de modelos, apertura de Ayuda sin revelar respuesta, conversión de teclado
`hatarakimasu` → `はたらきます` y evaluación de forma correcta. No se recorrió el
paquete completo ni se empleó IME físico. Un locator de navegación se agotó tras
un cambio de pregunta; el snapshot actualizado permitió continuar.

La corrección del generador de carga diferida conserva `prompt`/respuestas del
repaso N5 por objetivo, aunque la clase de tarea elegida por la política de review
no coincida con la declarada por el lote. Fixture de regresión: los nueve
payloads curriculares cargan consigna/enseñanza y el repaso carga consigna sin
modelos de enseñanza; F12 diferido conserva su gate draft. `build:ui` pasó tras
typecheck, con advertencias de chunks grandes y un dynamic import inefectivo; log
en `output/verification/n5-verb-flexion-package-20261018/build-ui.log`. `build`
llegó a Vite correctamente y falló solo en `check-budget.mjs`: entrada inicial
209,1 / 200 KiB gzip; umbral intacto. Log en el mismo directorio.
`git diff --check` pasa. Corregida la guardia de índice docente: la proyección
síncrona conserva el gate draft aunque la API de curso mantenga planes para
decodificar cursores; payloads N5/F12 se validan por separado. No afirmar revisión
humana, medios asignados, integridad total N5 ni publicación. Saldos N5.08.3/.5
y optimización de entrada para recuperar el presupuesto siguen pendientes.
