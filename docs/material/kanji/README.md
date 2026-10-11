# Material candidato de kanji

Este paquete contiene un inventario candidato N5–N1 derivado de [OpenJLPT](https://github.com/evanclan/OpenJLPT), fijado al commit `0d1d3410bec90bd4098a7c72de820543cb4f707c`. Las asignaciones de nivel proceden de las listas comunitarias de Jonathan Waller; lecturas y datos de kanji se atribuyen a JMdict y KANJIDIC2, ambos de EDRDG. La atribución detallada de OpenJLPT está en [`upstream/NOTICE.md`](upstream/NOTICE.md), y se conserva su [`LICENSE`](upstream/LICENSE).

Este derivado se distribuye bajo **Creative Commons Attribution-ShareAlike 4.0 International (CC BY-SA 4.0)**. Al reutilizarlo, atribuye OpenJLPT y sus fuentes pertinentes, enlaza la licencia y distribuye el material adaptado bajo CC BY-SA 4.0. Consulta [`upstream/README.md`](upstream/README.md) y [`upstream/NOTICE.md`](upstream/NOTICE.md) para los términos y procedencia completos.

Las bandas JLPT son aproximaciones editoriales, no listas oficiales vigentes. Fundamentos (F) no exige kanji; puede introducirlos como exposición contextual. Los caracteres que OpenJLPT marca `supplementary` resultan de su propia regla de asignación y no tienen etiqueta histórica de Waller. Este paquete está **sin revisión humana pedagógica**: sus palabras y lecturas son candidatos de diccionario, no contenido aprobado para lecciones.

El snapshot oficial [JMdict NG](https://www.edrdg.org/jmdict/j_jmdict.html) de EDRDG (versión 1.10, creado el 2026-10-11) se conserva comprimido en `upstream/jmdict-ng/JMdict_e_NG.gz`. Se usa bajo CC BY-SA 4.0; atribución, URL, fecha, versión y SHA-256 constan en `upstream/jmdict-ng/manifest.json`. Su filtro local retiene solo grafía, lectura compatible, ID JMdict y etiquetas de prioridad para los kanji sin palabras enlazadas en OpenJLPT. No infiere banda JLPT.

Los snapshots de vocabulario OpenJLPT conservan solo registros `id`, `word`, `reading`, `level` y `jmdict_id` que conectan palabras ejemplares con los kanji de OpenJLPT. Se excluyeron frases de ejemplo, Tatoeba y cualquier corpus CEJC. Los SHA-256 de los archivos upstream y de los snapshots locales están en [`upstream/source-manifest.json`](upstream/source-manifest.json); el script valida offline los snapshots, el archivo JMdict NG, los caracteres, la unicidad y los conteos.

Ejecuta `python3 scripts/material-kanji.py` desde la raíz del repositorio para validar hashes y regenerar [`INVENTARIO.md`](INVENTARIO.md) e [`inventario.json`](inventario.json).
