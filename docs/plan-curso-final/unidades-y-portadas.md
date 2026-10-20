> Regla vigente ampliada por el usuario (2026-10-15): portada propia por unidad **y subunidad**, relacionada con lo enseñado. `P = U + S` para destinos curriculares reales; repasos excluidos. La antigua propuesta `P = U` y las tres portadas decorativas siguientes son históricas. Hoy hay 11 unidades/20 subunidades y 31 composiciones temáticas. [Fuente y cómo editar](../funcionalidades/portadas-relacionadas.md). Reutilizar contornos de caracteres/pictogramas como componentes de panoramas y detalles de contenido distintos no equivale a duplicar una portada con otro color.

# Unidades didácticas y portadas únicas

**Fecha:** 15 de octubre de 2026. **Estado:** propuesta de arquitectura editorial;
no son unidades listas ni assets aprobados. No se generó arte ni se descargaron
recursos.

**Actualización de implementación (2026-10-15):** los tres IDs propuestos ya
existen en `src/course/catalog.ts`, con siete partes de alcance explícito y
portadas distintas seleccionadas para preview. [Contrato/UI y evidencia vigente](../funcionalidades/recorrido-por-unidades.md),
[revisión técnica de obras](revision-portadas-iniciales.md). El resto de este
documento conserva la propuesta e investigación originales; las frases «no
incorporado»/«no validador» son históricas y no sustituyen esas fichas. Unidades,
japonés y cubiertas continúan pendientes de aprobación humana; no son curso completo.

## Decisiones

- El orden es **tema/capítulo editorial → unidad didáctica → lecciones y partes →
  objetivos por modalidad → tareas y recursos**. Un ID del temario identifica el
  origen, no una unidad lista ni una sesión obligatoria.
- Cada **unidad didáctica real** tendrá una portada vectorial propia: una asignación
  y un archivo/obra visual distintos por unidad (`P = U`). Una variación de color,
  recorte, escala, fondo o texto no vuelve único el arte. Las tarjetas grandes
  conservan dos columnas en móvil y la referencia visual de seis tarjetas
  cuando haya seis unidades, adaptándose a tableta/PC; la portada no reemplaza texto seleccionable, alternativas accesibles
  ni medios que enseñen.
- La prioridad de portada es facilitar que la persona identifique y elija una
  unidad. Para este lote se seleccionarán y revisarán plantillas vectoriales
  existentes con permiso adecuado, buscando un estilo adulto/editorial,
  composiciones distinguibles y utilidad a tamaño reducido; evitar fotografías
  infantiles, imágenes repetidas y arte generado por IA. Este plan no encarga ni
  crea arte. Las portadas no deben revelar respuestas de una tarea.
- Una **ruta de repaso** puede cruzar varias unidades, pero no se contabiliza como
  tema editorial o unidad y no recibe portada que incremente `U`. Puede presentar
  las portadas originales como navegación de vuelta a sus unidades, manteniendo el
  ID de origen.
- Portada, imagen didáctica, representación SVG de trazo y audio son familias de
  recursos diferentes, con IDs, requisitos, licencias y estados propios. No se
  usa una portada como evidencia de escucha, escritura o aprendizaje.

La propuesta previa de `inventario-visual.md` dejaba que `P < U` si se reutilizaban
imágenes; esta regla nueva del usuario la reemplaza para el catálogo de unidades.
Las cifras de 36/72/144 imágenes didácticas siguen siendo hipótesis ajenas a este
conteo. Hoy el mapa no determina `U`: **no asumir que son 258**, que una colección
trae 258 piezas utilizables, ni que todos los apartados editoriales se convierten
en unidad.

## Jerarquía e identidad

| Nivel | Identidad propuesta | Contrato mínimo |
|---|---|---|
| Tema editorial/capítulo | ID canónico existente (p. ej. `F.03`) | Título y enlace al índice original. No reinterpretar rótulos JLPT como requisito oficial. |
| Subtema/parte editorial | ID canónico existente (p. ej. `F.03.2`) más selector de parte cuando el título agrupa contenidos | Mantener la redacción y el vínculo original; declarar qué parte se desarrolla y cuál queda pendiente. |
| Unidad didáctica | ID nuevo e inmutable, propuesta `ud.fund.hiragana.vocales` | Un conjunto coherente de objetivos y requisitos, una portada propia y estado editorial/revisión. La revisión/versión del contenido se registra aparte del ID. |
| Lección/parte | ID subordinado a unidad (p. ej. `leccion.presentacion`, `leccion.practica`) | Puede combinar explicación, ejemplo, práctica guiada, recuperación, aplicación y repaso; no asumir que cada apartado es una lección. |
| Objetivo | ID estable por habilidad y contenido | Enunciado observable, evidencia que cuenta, variantes y requisitos explícitos. |
| Tarea/recurso | IDs propios referenciados desde el objetivo | Tipo, procedencia, licencia, revisión, accesibilidad y condición de ayuda/evaluación. |

Los nombres `ud.*` que aparecen aquí son **propuestas** y no están incorporados
al catálogo ni a la app. Al materializar la fuente, cada unidad registra al menos:
`id`, `titulo`, `estado`, `idsEditoriales[]`, `partesDeOrigen[]`, `objetivos[]`,
`requisitos[]`, `lecciones[]`, `portadaId`, `revision`, `version`. El ID de unidad
no incluye versión editorial; no reutilizarlo para otra unidad. No modificar
`ledger.json`: se regenera desde la cobertura y reserva los IDs editoriales.
Mantener el mapeo de unidades en fuente editorial propia, no en la vista/UI ni
como una reclasificación regex del ledger.

Lectura visual, escucha, entrada por teclado, escritura manual, producción escrita
y habla continúan como modalidades independientes. Una modalidad no aplicable se
marca y justifica; no se rellena por simetría. Pistas, modelos y correcciones son
ayuda, no evidencia independiente. Kanji que aparezcan como grafía de referencia
no pasan a ser objetivos de lectura o escritura por ello.

## Primer lote concreto propuesto

Los tres IDs de unidad y los objetivos siguientes son una **propuesta de
partición**, no implementación o contenido revisado. La frase de objetivos es un
borrador de trabajo; la cobertura del ledger continúa pendiente de autoría.

| Unidad propuesta | Mapeo editorial exacto | Objetivo y alcance de lote | Portada única propuesta | Límite |
|---|---|---|---|---|
| `ud.fund.hiragana.vocales` | `F.03.1`; apoyos pertinentes de `F.02.1` y `F.02.2` | Reconocer las cinco correspondencias de hiragana; separar kana→lectura, audio→kana si existe audio revisado, y entrada de kana por teclado. | Seleccionar una plantilla vectorial existente que sea visualmente distinguible de las otras dos y legible en tarjeta. | No medir pronunciación oral sin evaluador ni convertir producción manual en requisito. |
| `ud.fund.mora-y-vocales-seguidas` | `F.02.3`; solo los apoyos pertinentes de `F.02.4` | Tras presentar las vocales, contrastar pulsos moraicos y vocales consecutivas; introducir `いえ`, `あお`, `あい` como lexemas candidatos, con recuperación de **significado** en una tarea distinta de kana/lectura/audio. | Seleccionar otra plantilla vectorial existente, distinta de las otras portadas y adecuada al tema sin revelar la respuesta. | Sentidos y ejemplos japoneses pendientes de revisión. No cubrir `ん`, `っ`, vocal larga, yōon ni palabras como contenido aprobado. |
| `ud.fund.hiragana.k-y-aplicacion` | **Parte K** de `F.03.2` (`か行: か き く け こ`) | Relacionar los cinco kana K con lectura y teclado; añadir `かお`, `こえ`, `いけ` como léxico candidato, con significado/contexto separado de decodificar su forma. Separar escucha/escritura manual si se habilitan. | Seleccionar una tercera plantilla vectorial existente, con composición propia; no simular singularidad recoloreando otra. | **No** declarar cubiertas las cinco kana S del mismo subtema. Revisión de lexemas/medios pendiente. |

Después del lote, la ruta propuesta `repaso.inicial` mezcla solo contenido
efectivamente presentado en estas tres unidades y conserva evidencia por objetivo.
**No es una unidad ni una portada nueva** y no fija una nueva cantidad de tareas.
Los seis tramos y 41 ítems de la maqueta siguen siendo demostración de UI, no
unidades listas.

Yōon queda para ampliación posterior, no como cuarta unidad inicial. Al diseñarla,
declarar requisitos por objetivo: conocimiento de las bases aplicables (por
ejemplo, `き` para `きゃ/きゅ/きょ`), formas pequeñas `ゃゅょ` y, cuando el objetivo
sea el contraste moraico, la distinción ya enseñada entre `きゃ` y `きや`. No dar
por cumplido todo `F.06` al autorar solo una fila.

La muestra de inicio ya plantea seis palabras candidatas y 16 modelos lógicos de
audio, con revisión y archivos pendientes en `inicio-muestra.md` y
`medios-inicio.json`. Reutilizar ese trabajo para diseñar ejemplos, pero no
promoverlo a contenido aprobado, ni inferir que 16 modelos son 16 archivos finales.

## Regla verificable de unicidad y manifiesto

Para cada unidad `U` debe existir exactamente una asignación `coverId` a una
plantilla/ilustración distinta. Antes de declarar cobertura del lote:

1. El ID de unidad y el ID de portada son únicos y estables; no asignar la misma
   ilustración a dos unidades. El manifiesto guarda `unitId`, `assetId`, archivo,
   autor/fuente, licencia y atribución requeridas, SHA-256, estado de revisión y
   persona/fecha que hizo la comprobación visual.
2. Confirmar visualmente que cada plantilla tiene composición distinguible y no es
   solo otra pieza recoloreada/recortada. Un SHA distinto identifica archivos
   distintos, pero no demuestra diferencia visual.
3. Revisar legibilidad a tamaño de tarjeta y en la cuadrícula móvil 2×3, tableta y
   PC; conservar la fuente original y la información de permisos.

Comparaciones de SVG normalizado o hashes perceptuales pueden ayudar a detectar
duplicados si aparece un catálogo grande, pero no prueban por sí solos unicidad
semántica y no son requisito para este primer lote.

No hay aún un validador local de unicidad ni un catálogo de portadas finales. Los
criterios son una puerta propuesta para el primer lote, no evidencia ya ejecutada.

## Colecciones vectoriales revisadas

Consulta web: 15 de octubre de 2026. Las páginas describen permisos; no demuestran
calidad visual para Shirube, adecuación curricular, diversidad suficiente o
capacidad para producir cientos de piezas únicas. No se descargó ni incorporó
ningún asset.

| Colección | Permisos/restricciones visibles | Encaje y crítica de uso | Decisión para Shirube |
|---|---|---|---|
| [Open Doodles](https://www.opendoodles.com/about) | Pablo Stanley declara CC0; hay archivos fuente para inspeccionar. | El autor permite copiar/adaptar y describe el set como posible placeholder antes de contratar una ilustradora. Son dibujos de personas y no cubren por sí solos todos los conceptos curriculares; se debe revisar la pertinencia visual de cada plantilla. | Considerar las plantillas existentes del proyecto y seleccionar con revisión humana las que encajen y sean distintas. El permiso CC0 no demuestra calidad o pertinencia. |
| [Open Peeps](https://www.openpeeps.com/) | El creador declara CC0 y ofrece SVG/PNG; confirmar el archivo/licencia de la versión concreta. | Kit de personas combinables; útil si una lección realmente trata de interacción humana. Los componentes pueden producir avatares derivados parecidos, lo que arriesga unicidad aparente y no representa directamente vocales, moras o estructura de kana. | No usar el combinador como atajo para simular unidades diferentes; puede ser candidato puntual si una composición existente encaja y los derechos quedan registrados. |
| [unDraw](https://undraw.co/license) | Su licencia permite usos y modificaciones dentro de proyectos, prohíbe distribuir packs y excluye replicar un servicio competidor; su resumen aconseja no proceder cuando las ilustraciones son centrales o se agregan a una app. El alcance de ese resumen en el caso Shirube requiere aclaración con el autor. | No encontramos evidencia independiente reciente que compare su calidad visual/educativa con otras colecciones para este producto. | No clasificarlo como prohibido para toda app. Antes de seleccionarlo como portada central, consultar al titular sobre este caso y guardar el permiso aplicable; considerar mientras tanto otras plantillas existentes. |
| [Storyset](https://storyset.com/terms) | Términos limitan colección, sublicencia y uso por terceros; las ilustraciones gratuitas requieren atribución según su [FAQ](https://storyset.com/faqs). La restricción explícita de usar assets como elemento principal aplica a apps destinadas a reventa. | Shirube se plantea para hasta cinco personas; no asumir que sea una app destinada a reventa. Los términos siguen requiriendo revisión de la modalidad concreta de distribución y de atribución. No se encontró prueba independiente de calidad pedagógica. | Mantener como candidata sujeta a comprobar la licencia aplicable al despliegue concreto, sin tratarla como prohibida por defecto. |
| [DrawKit](https://www.drawkit.com/about) | La FAQ actual permite editar y usar assets en proyectos comerciales, pero prohíbe re-subir su contenido a otra web sin permiso. Hay además una licencia antigua archivada con restricciones explícitas de redistribución; aplica la licencia/versionado del archivo adquirido, no asumir que la página histórica rige descargas actuales. | Catálogo de estilos mixtos; número de descargas no prueba coherencia, distintividad ni pertinencia de cada composición. Sin revisión individual no se puede afirmar calidad de un pack para esta necesidad. | No incluir un asset sin comprobar los términos que aplican al archivo adquirido y a su uso/distribución en Shirube. |

No encontramos evidencia independiente reciente que compare estas colecciones
para Shirube. Sus propias páginas describen formatos/licencias, pero no prueban
calidad pedagógica, adecuación visual ni capacidad suficiente de portadas únicas.
Priorizar la selección humana entre las plantillas vectoriales existentes con
permiso adecuado. Si ninguna cubre una necesidad visual concreta, registrar ese
faltante; contratar/encargar ilustración propia queda como alternativa futura, no
adoptada y sin presupuesto asignado.

## Can-do y objetivos curriculares

El [JF Standard](https://www.jfstandard.jpf.go.jp/summaryen/ja/render.do) define
Can-do como tareas que una persona puede realizar en japonés en seis niveles A1–C2;
el nivel no se decide por cantidad de kanji, palabras o gramática. El sitio permite
buscar Can-do por nivel, categoría y actividad. [Irodori](https://www.irodori.jpf.go.jp/about.html)
usa Can-do contextualizados y sitúa Starter en A1, Elementary 1/2 en A2 y
Pre-intermediate en A2/B1; es útil como referencia para dar usos reales a las
unidades en cuanto existan recursos y requisitos adecuados.

Estos marcos ayudan a formular objetivos de aplicación (pedir, leer, comprender,
interactuar) y requisitos por tarea. No son respaldo para afirmar que un ejercicio
aislado de kana logra un Can-do, ni reemplazan las modalidades y evidencias propias
de lectura, escucha, teclado, escritura manual y habla. Para objetivos de letras y
sonidos, redactar logros observables locales; enlazar Can-do solo cuando el conjunto
de tareas y condiciones lo soporte. No esperar a que se cierre un volumen editorial
si una aplicación real ya cumple sus requisitos.

## Recomendación de trabajo y goal

El encargo de definir este mapa puede seguir como tarea normal: el resultado es una
propuesta acotada. Construir durante varios turnos una app curricular completa,
mapear unidades, autorar/revisar contenido, asignar portadas únicas y conectar
modalidades tiene hitos y dependencias sostenidas. **Recomiendo una sola goal global
para el producto/curso con hitos**, no una goal por tema ni por portada; registrar
esta propuesta como recomendación únicamente. El usuario debe pedir expresamente
que se cree la goal; aquí no se activa.

La goal, si el usuario la solicita, debe tomar los seis hitos de
`docs/construccion-del-curso-completo.md`, y sumar como puerta editorial: unidades
y mapeo por ID, primera tanda revisada, manifiesto de portadas con `P = U`, revisión
de fuentes/licencias, contenido multimodal separado y cobertura global consultable
por ID. No declarar completado el temario por importar 258/1604 IDs; ni producir
todas las imágenes antes de validar el flujo y la calidad del primer lote.

## Fuentes, consultas y límites

- Fuentes oficiales de idiomas: [JF Standard](https://www.jfstandard.jpf.go.jp/summaryen/ja/render.do), [Can-do search](https://www.jfstandard.jpf.go.jp/cando/search/home/ja/render.do), [Irodori](https://www.irodori.jpf.go.jp/about.html) y [Irodori FAQ](https://www.irodori.jpf.go.jp/en/faq.html).
- Fuentes/licencias primarias de ilustración y autores: Pablo Stanley, [Open Doodles](https://www.opendoodles.com/about) y [Open Peeps](https://www.openpeeps.com/); [unDraw license](https://undraw.co/license); [Storyset terms/FAQ](https://storyset.com/terms); [DrawKit FAQ](https://www.drawkit.com/about). Para colecciones agregadas en GitHub, verificar que no sea un espejo no oficial y que el permiso de las ilustraciones sea compatible aparte de la licencia del código/repositorio.
- No se usan como evidencia actual los hilos comunitarios hallados: son de 2020 y 2024. No encontramos comparativas independientes recientes que midan estas colecciones para el caso Shirube.
- No se evaluaron muestras en tamaños reales, no se comprobó cada SVG de los packs ni dictaminó un abogado. La autorización final requiere archivar la versión/licencia del archivo específico, confirmar redistribución en la app, revisar derivados/atribución y aprobación visual humana. No se afirma calidad no comprobada.
