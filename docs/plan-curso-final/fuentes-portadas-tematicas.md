# Insumos SVG temáticos para el primer vocabulario

**Estado:** insumos descargados y verificados por procedencia/hash (2026-10-15).
Esto no aprueba su composición, pertinencia didáctica ni publicación. Las
asociaciones semánticas siguen pendientes de revisión editorial.

## Alcance

`prototipo-ui/assets/sources/provenance.json` conserva las fuentes originales
sin modificar y ofrece dos índices: `itemMedia` asocia los recursos léxicos y
los ítems de kana con IDs estables de asset; `kanaForms` asocia cada forma de
hiragana con su SVG KanjiVG. Los archivos son insumos que la capa curricular/UI
puede componer; este registro no los asigna a unidades ni lecciones y no acredita
que una portada completa esté lista.

El manifiesto contiene **46 formas de hiragana**, **14 símbolos de vocabulario
OpenMoji** y **1 ardilla** de Wikimedia Commons. `word.ike` (いけ, estanque) queda
sin archivo ni mapping. La página candidata de Openclipart no respondió de forma
fiable durante la comprobación y no se sustituye por una fuente o imagen distinta.
Una ausencia en `itemMedia` significa pendiente, no cubierta.

## Fuentes y obligaciones

| Fuente fijada | Uso | Procedencia/licencia |
|---|---|---|
| [KanjiVG `r20260714`](https://github.com/KanjiVG/kanjivg/releases/tag/r20260714), commit `d95a97627fd9fe5b2c8d06ca81e38149609c0c1e` | SVG por codepoint para las 46 formas básicas (あ–ん, sin ゐ/ゑ) | Ulrich Apel y colaboradores; [CC BY-SA 3.0](https://creativecommons.org/licenses/by-sa/3.0/). Atribuir y enlazar la licencia; indicar cambios. Las adaptaciones deben publicarse bajo la misma o licencia compatible. Los bytes locales son originales, no adaptados. |
| [OpenMoji `17.0.0`](https://github.com/hfg-gmuend/openmoji/releases/tag/17.0.0), commit `f9fc506a3f913be9897ab0181d611d4c910a4104` | Casa, cuadrado azul, corazón rojo, rostro, cabeza que habla, sushi, luna, gato, perro, velero, insecto, oreja, montaña y persona | Autor por recurso en los metadatos `openmoji.json` de esa release; gráficos [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/). Dar crédito a OpenMoji, enlazar licencia e indicar cambios. Si se adapta el gráfico, compartir la adaptación bajo CC BY-SA 4.0. |
| [Wikimedia Commons: Squirrel icon.svg](https://commons.wikimedia.org/wiki/File:Squirrel_icon.svg), revisión 2011-05-31 | Ardilla para `word.risu` | Luděk Kovář; se registra la opción [CC BY-SA 3.0 Unported](https://creativecommons.org/licenses/by-sa/3.0/) ofrecida en la página. Atribuir a Luděk Kovář/Wikimedia Commons, enlazar licencia e indicar cambios; las adaptaciones usan la misma o compatible. La página ofrece además otras licencias, pero el manifiesto selecciona CC BY-SA 3.0. |

Las URL del repositorio y descarga, versión, autor, licencia, IDs de ítem y
SHA-256 local están repetidos por asset en `provenance.json` para que cada
registro pueda auditarse por separado. OpenMoji no trae licencia de software
para sus gráficos: aplica la licencia CC BY-SA indicada en su documentación.

## Mapeo léxico

`itemMedia` enlaza `word.ie` con house; `word.ao` con blue square; `word.ai` con
red heart; `word.kao` con grinning face; `word.koe` con speaking head;
`word.sushi` con sushi; `word.tsuki` con crescent moon; `word.neko` con cat;
`word.inu` con dog; `word.fune` con sailboat; `word.mushi` con bug;
`word.mimi` con ear; `word.yama` con mountain; `word.watashi` con person; y
`word.risu` con Squirrel icon.svg. Las dos últimas asociaciones aún necesitan
contexto visual/didáctico: la persona genérica no expresa por sí sola «yo», y
un velero es un tipo específico de barco. La cabeza que habla representa voz
de forma simbólica. No presentar el símbolo como definición literal ni como
respuesta suficiente sin revisar la composición con el texto de aprendizaje.

`kanaForms` incluye la tabla básica: vocales; filas K, S, T, N, H, M, Y, R; y
わ・を・ん. `itemMedia` también enlaza esas 46 formas con los IDs existentes
`kana.*`. KanjiVG muestra el glifo y los trazos; no ilustra el significado de
una palabra. Los SVG se conservan con atributos de estructura de trazo intactos.

## Cambios y comprobación

Para cambiar una fuente, mantener el archivo original, fijar release/commit o
revisión, anotar origen de descarga, autor y licencia exacta, añadir el mapping
por `itemId`/forma y calcular SHA-256 sobre el archivo local. No rellenar IDs con
un default ni sustituir `word.ike` por una ilustración distinta. Una composición
derivada necesita su propio registro de procedencia/licencia y debe respetar
ShareAlike; revisar además si la imagen comunica el concepto aprendido y si se
lee bien a tamaño de tarjeta.

Comprobación realizada el 2026-10-15: 46 de 46 SVG de kana, 14 de 14 SVG
OpenMoji y el SVG de ardilla existen localmente; sus hashes se almacenan junto
al origen exacto. La consulta del SVG propuesto para estanque falló por timeout
del sitio y cierre TLS en la descarga; por eso ese recurso queda fuera. Esta
revisión automatizada acredita identidad de archivo/procedencia y no sustituye
la revisión humana de idioma, pertinencia, estilo adulto, encuadre o publicación.
