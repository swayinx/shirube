# Inventario visual y presupuesto de medios para Shirube

**Fecha:** 15 de octubre de 2026. **Estado:** estimación de planificación; no es
un listado de recursos aprobados ni una orden de producción. No se creó arte.

## Requisito vigente de portadas (actualización 15/10)

El usuario pide una imagen distinta por cada unidad real. **Se adopta `P = U`**:
una portada no se comparte entre unidades ni se considera nueva solo por recolor,
recorte o texto. [Unidades y portadas](../plan-curso-final/unidades-y-portadas.md)
define el criterio actual. Las menciones siguientes de `P < U` o reutilización de
portadas son alternativas históricas descartadas para el catálogo final; las
imágenes didácticas sí pueden reutilizarse cuando corresponda. `U` aún depende
del mapeo editorial: no se sustituye automáticamente por 258 capítulos.

## Cifra de planificación

El índice vigente tiene **258 capítulos y 1604 subtemas**. Ninguna cifra equivale a
lecciones listas ni implica una ilustración por subtema. Para dimensionar imágenes
informativas reutilizables, este informe usa tres escenarios de diseño: **36 como
mínimo de planificación, 72 como objetivo y 144 como apoyo visual amplio**, más
**portadas vectoriales para las tarjetas de unidades** y un conjunto decorativo
opcional separado. La suficiencia de cualquiera de estos rangos no está demostrada: habrá
que revisarlos cuando existan lecciones redactadas y un mapa de unidades.

El total se expresa como fórmula porque el índice distingue capítulos de unidades
reales y aún no existe el mapeo. `U` cuenta unidades/tarjetas y `P` cuenta portadas
únicas seleccionadas: en la petición vigente se exige `P = U`. El escenario previo que permitía
compartir portadas queda reemplazado para unidades finales. La tabla separa
el pool decorativo total de los archivos decorativos nuevos: seis ya están en el
prototipo y, si se reutilizan, no se vuelven a contar como producción nueva.

## Auditoría local reproducible

El índice desglosa: Fundamentos 20 capítulos/138 subtemas, N5 27/156, N4 40/244,
N3 45/270, N2 54/324, N1 52/312 y campos transversales 20/160; la suma es **258 /
1604**. Se contrastaron los totales con los encabezados con ID en los cinco
archivos de desarrollo. Fuente: [índice editorial](../../temario-oficial-japones.md).

Conteo actual de medios del producto/prototipo:

| Tipo | Existencia comprobada | Cómo se cuenta |
| --- | ---: | --- |
| SVG Open Doodles en `prototipo-ui/assets/` | 6 | Ilustraciones decorativas candidatas con hash/procedencia; no portadas por unidad ni arte didáctico. |
| Imágenes didácticas del curso | 0 | No existe catálogo de ilustración/fotografía curricular. |
| Portadas finales de unidades reales | 0 aprobadas | La galería usa los seis SVG como ejemplos de tarjetas; no existe un catálogo final de unidades/portadas aprobado. |
| Datos/archivos de trazo de kanji y kana | 0 en medios de Shirube | No se ha integrado KanjiVG ni otro conjunto de trazos. No confundir con texto de caracteres ni ilustraciones didácticas. |
| WAV en `public/media/` | 2 | Muestras sintéticas en borrador, sin revisión humana; constan en `src/learning/media.json`. Audio queda fuera de los presupuestos de imagen. |
| Capturas de referencia y pruebas | Muchas | Excluidas: son evidencia visual de diseño/UI, no contenido del curso. |
| Portadas por capítulo editorial | 0 | No son el requisito; la portada requerida corresponde a unidad real, que aún debe mapearse. |

Los seis SVG son `reading-side`, `coffee`, `groovy`, `sitting-reading`, `meditating`
y `strolling`. El JSON `prototipo-ui/assets/procedencia.json` registra URLs, hash,
licencia CC0 y estado de prototipo. [Open Doodles](https://www.opendoodles.com/about)
declara CC0 para sus ilustraciones. Es un permiso de reutilización, no evidencia de
pertinencia pedagógica ni obligación de adoptarlas. No conté el favicon, capturas
Playwright ni imágenes de terceros usadas como referencia.

## Totales incluyendo portadas y decoración

| Escenario | Imágenes didácticas | Portadas únicas | Decoración total | Total de imágenes usadas | Archivos nuevos si se conservan los 6 SVG |
| --- | ---: | ---: | ---: | ---: | ---: |
| Mínimo | 36 | P | 0 | 36 + P | 36 + P |
| Objetivo | 72 | P | 6 | 78 + P | 72 + P |
| Amplio | 144 | P | 12 | 156 + P | 150 + P |

La decoración total del objetivo es seis, no seis adicionales: con los seis SVG
actuales son cero archivos decorativos nuevos. Si se decide reemplazarlos, el pool
decorativo de seis implica seis recursos nuevos y el total de producción pasa a
`78 + P`. El escenario amplio conserva los seis existentes y suma seis decorativos.
Las fórmulas suponen pools distintos de portadas, decoración e imágenes didácticas.
Si una pieza sirve en más de uno, se deduplica por ID/hash antes de sumar; tampoco
se cuenta otra vez una portada ya incluida entre los seis SVG existentes.

Ejemplo condicional, no decisión editorial: si se ilustrara cada una de las 258
entradas de capítulo con una portada distinta y separada del resto, el escenario
objetivo sería **72 + 6 + 258 = 336 imágenes únicas**. Eso no convierte esos
capítulos en 258 lecciones ni demuestra que sean 258 unidades didácticas reales.

## Imágenes informativas: aritmética y cobertura candidata

Las sumas son composiciones únicas. Una escena que reaparece en varias lecciones
cuenta una vez; una variante con información visual diferente, una vez adicional.
No se calcula cuántas apariciones tendrá cada imagen: faltan lecciones y usos
curriculares redactados. Para evitar doble conteo, asignar a cada archivo una
familia principal; si sirve también en otra modalidad, eso es reutilización.

| Familia principal | Mínimo | Objetivo | Amplio | Aritmética/supuesto |
| --- | ---: | ---: | ---: | --- |
| Anclas léxicas y contrastes visuales | 20 | 40 | 80 | 1 / 2 / 4 composiciones por cada uno de los 20 dominios transversales T.01–T.20. |
| Escenas de interacción | 10 | 20 | 40 | 1 escena por cada pareja / 1 / 2 escenas por cada dominio transversal. |
| Documentos, mapas, señales y ejemplos culturales | 6 | 12 | 24 | 1 / 2 / 4 ejemplos para cada uno de seis tipos documentales enumerados abajo. |
| **Subtotal didáctico** | **36** | **72** | **144** | Suma de las filas. No incluye tarjetas por unidad ni decoración. |

### Dominios que fundamentan las anclas y escenas

Las 20 áreas editoriales transversales concretas son:

1. **T.01** identidad, biografía y pertenencia;
2. **T.02** familia, amistad y relaciones;
3. **T.03** tiempo, cantidad, espacio y medidas;
4. **T.04** vivienda y vida doméstica;
5. **T.05** alimentación y gastronomía;
6. **T.06** compras, consumo y dinero;
7. **T.07** transporte, movilidad y viajes;
8. **T.08** salud, cuerpo y cuidados;
9. **T.09** seguridad, emergencias y entorno comunitario;
10. **T.10** educación y vida académica;
11. **T.11** trabajo y organizaciones;
12. **T.12** trámites, servicios y ciudadanía;
13. **T.13** ocio, deporte y cultura popular;
14. **T.14** arte, literatura, historia y patrimonio;
15. **T.15** naturaleza, geografía y medio ambiente;
16. **T.16** tecnología y vida digital;
17. **T.17** sociedad, economía y actualidad;
18. **T.18** emociones, valores y pensamiento abstracto;
19. **T.19** relaciones culturales y variación social;
20. **T.20** organización del léxico en todos los campos.

La cuenta objetivo de **40 anclas** es dos composiciones por ámbito, no un hallazgo
empírico sobre el número suficiente. Posibles necesidades concretas incluyen
alimentos/ingredientes, habitación/objetos, precio/compra, estación/recorrido,
síntoma/cuidado, aula/trabajo, trámite/señal, deporte/objeto cultural, ecosistema,
dispositivo/interfaz y gráfico social; cada pieza se seleccionaría al escribir sus
objetivos. Para interacción, el objetivo de 20 permite bosquejar una escena por
ámbito (presentarse, invitar, acordar hora, reparar avería, pedir comida, devolver
producto, orientarse, explicar malestar, pedir ayuda, participar en clase, coordinar
trabajo, solicitar servicio, proponer ocio, visitar patrimonio, describir entorno,
pedir soporte digital, comentar actualidad, expresar desacuerdo, resolver choque
cultural y explicar una relación léxica). Son ejemplos para comprobar cobertura,
no encargos de ilustración aprobados.

Los seis tipos documentales del subtotal son menú/etiqueta de alimento, etiqueta de
producto/precio/recibo, horario/mapa/ruta, señal/formulario de servicio, comunicación
académica/laboral y noticia/gráfico sencillo. Su número de variantes (1/2/4 cada
familia) también es una hipótesis de planificación. La unidad final debe responder
a un objetivo observando si la imagen aporta información que el texto no aporta.

### Tarjetas grandes por unidad

El usuario solicita tarjetas grandes con imagen vectorial por **unidad didáctica
real** y una cuadrícula móvil de dos columnas por tres filas. La cuadrícula define
el espacio visual para seis tarjetas en el primer bloque visible (con desplazamiento
si hay más); no fija que el proyecto tenga seis unidades. El temario disponible
contiene seis bandas JLPT/Fundamentos más 20 temas transversales, pero esos rótulos
no son el mapa de unidades y no se convierten automáticamente en 26 o 258 portadas.

Cada tarjeta tendrá una ilustración vectorial visible, seleccionada de recursos
existentes con permiso. Se necesitan `U` asignaciones y `P` imágenes únicas; ambos
conteos quedan pendientes del mapa editorial y de la decisión sobre reutilización.
No se exige arte nuevo ni IA. La misma unidad usa el mismo recurso en PC, tableta,
móvil y otras rutas. Incluir `P` aparte de los 36/72/144 recursos didácticos si son
piezas distintas y evaluar esta familia en la revisión de tarjetas. Los seis Open
Doodles son ejemplos genéricos, no una selección final aprobada para todas las unidades.

## Kanji, kana, iconos y diagramas: inventarios aparte

- **Trazos:** hoy hay cero recursos de trazo integrados. El candidato del proyecto
  contiene **2383 caracteres kanji únicos** como inventario editorial comunitario,
  no lista oficial JLPT. Si se pretendiera cubrirlos todos con trazos, la cota de
  planificación sería hasta 2383 registros/datos vectoriales distintos; debe
  comprobarse cuántos están disponibles en KanjiVG antes de asumir cobertura. Se
  añadiría el inventario de kana y combinaciones que se decida enseñar; ese conteo
  aún no se ha hecho. Son
  visualizaciones de caracteres/trazos, no las 2383 ilustraciones didácticas del
  presupuesto anterior. Mantener procedencia y licencia por conjunto/versión.
- **KanjiVG:** el autor/repo declara [CC BY-SA 3.0](https://github.com/KanjiVG/kanjivg)
  y documenta SVG por carácter con información de componente y orden de trazo
  ([formato](https://kanjivg.tagaini.net/svg-format.html)). Reutilizarlo exige
  verificar atribución y cumplimiento ShareAlike antes de distribuir. No está
  instalado ni aprobado en Shirube.
- **Kanas/kanji como contenido escrito:** caracteres seleccionables con fuente
  japonesa adecuada no son imágenes. Las fichas ilustradas y tablas de referencia
  se diseñan aparte solo si el objetivo lo requiere.
- **Diagramas de formas/relaciones:** pueden construirse como HTML/SVG semántico
  (mora, articulación, flexión, relaciones gramaticales y organización de lectura).
  El número de instancias no se cuenta como dibujos estáticos; aún no está validado
  el inventario de componentes. Si requieren trazos o gráficos concretos, cuentan
  en sus respectivos inventarios de datos, no se ocultan dentro de “código”.
- **Iconos de controles:** no son ilustración didáctica. Si se adopta una colección,
  conservar licencia/atribución. [OpenMoji](https://github.com/hfg-gmuend/openmoji/blob/master/FAQ.md)
  declara CC BY-SA 4.0; es solo un candidato, no una dependencia instalada.
- **Audio:** queda fuera del encargo de cuantificar imágenes. Hay dos WAV de ejemplo
  con licencia/fuente declarada en `src/learning/media.json`, en borrador y sin
  revisión humana. No son cobertura de audio del curso ni pronunciación validada.

## Piloto inicial desde cero

El piloto real en continuidad abarca vocales, palabras decodificables con vocales
(**いえ・あお・あい**), repaso, fila K, palabras con K (**かお・こえ・いけ**) y
repaso combinado. No es práctica yōon de きゃ/きゅ/きょ. Su presupuesto visual
recomendado es **cero ilustraciones didácticas obligatorias**: kana y palabras se
presentan como texto; una escena para casa/azul/amor solo se incorpora si el objetivo
léxico justifica esa ayuda y se evita que revele la respuesta evaluada. Si una de
estas muestras tiene una unidad real con tarjeta grande, añadir una portada vectorial
para esa unidad; su número depende del mapeo `U_piloto`, que está pendiente.

No fijo una cantidad de audio para el piloto: el conteo de ilustraciones y clips
son presupuestos diferentes, y no hay especificación revisada de qué intentos serán
auditivos ni número de variantes por voz/contexto.

## Accesibilidad y riesgo de revelar respuesta

La guía [W3C WAI para imágenes](https://www.w3.org/WAI/tutorials/images/) recomienda
alternativa vacía para decoración, descripción con información para visuales
informativos y un equivalente completo para diagramas complejos. Evitar texto
incrustado; dar alternativas cercanas. [MDN documenta el uso y rotulado accesible
de SVG en HTML](https://developer.mozilla.org/en-US/docs/Web/SVG/Guides/SVG_in_HTML).
Un SVG no vuelve accesible por sí solo una interacción.

Las ilustraciones pueden contaminar la evaluación escrita: una imagen de casa
puede dar la respuesta いえ, y una alternativa accesible anticiparla igual que la
imagen visual. Para una recuperación libre, ocultar la imagen y descripción hasta
registrar la respuesta; para identificar una señal/objeto en la imagen, clasificar
la tarea como reconocimiento visual. Ofrecer una ruta accesible equivalente sin
presentar la respuesta antes de tiempo. La ilustración contextual no prueba por sí
misma lectura de kanji, escucha, habla, trazo ni dominio de otras habilidades.

## Recursos existentes y licencias

- **Open Doodles:** CC0 conforme a [la declaración de su autor](https://www.opendoodles.com/about).
  Seis SVG locales tienen URL, hash y licencia en `prototipo-ui/assets/procedencia.json`.
- **KanjiVG:** CC BY-SA 3.0 declarado por su [repositorio](https://github.com/KanjiVG/kanjivg);
  candidato únicamente para trazos, con atribución y ShareAlike por verificar en la
  distribución del producto.
- **Wikimedia Commons:** puede aportar fotos/mapas/documentos pero no tiene licencia
  única por colección. Sus [reglas de reutilización](https://commons.wikimedia.org/wiki/Commons:Reusing_content_outside_Wikimedia)
  requieren revisar licencia, autoría, atribución, cambios y restricciones de cada
  archivo. Ninguna pieza está contada como disponible hasta revisarla individualmente.
- **OpenMoji:** CC BY-SA 4.0 según su [FAQ](https://github.com/hfg-gmuend/openmoji/blob/master/FAQ.md);
  recurso candidato para iconos, no ilustraciones de vocabulario.
- **Sin arte generado por IA:** no se produjo arte ni se propone crear el lote antes
  de validar las familias de ejercicios. Dibujos propios y medios abiertos necesitan
  igualmente ID, fuente, licencia, revisión y texto alternativo por recurso.

## Decisiones y límites

1. Usar **72 imágenes informativas** como escenario objetivo provisional para los
   20 dominios T, más **`P` portadas vectoriales únicas** para las unidades aún no
   mapeadas. Conservar las seis decorativas actuales si se quiere decoración; el
   objetivo de seis decorativas es el tamaño total de ese pool, no seis adicionales.
2. Mantener los presupuestos de portadas, ilustración informativa, decoración, datos
   de trazo, iconos y audio separados. No sumar capítulos/subtemas como unidades.
3. Revisar la suficiencia tras redactar ejemplos representativos de vocabulario,
   interacción, lectura y gramática y probar si cada imagen añade valor sin revelar
   respuestas. Las cifras 36/72/144 son supuestos auditables, no resultado de un
   conteo de necesidades ya especificadas.
4. Registrar para cada recurso usado ID estable, fuente, licencia, atribución,
   cambios y estado de revisión; para los visuales, alternativa accesible adecuada
   a su uso. No se verificó compatibilidad visual en la app, pues este encargo solo
   inventaría medios y no modifica UI.
