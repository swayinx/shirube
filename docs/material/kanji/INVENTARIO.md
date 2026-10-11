# Inventario candidato de kanji

Snapshot [OpenJLPT](https://github.com/evanclan/OpenJLPT) en `0d1d3410bec90bd4098a7c72de820543cb4f707c`; licencia del derivado: CC BY-SA 4.0. Estado: candidato, no revisado por humanos.

Las asignaciones N5–N1 siguen listas comunitarias de Jonathan Waller y son aproximaciones editoriales, no requisitos oficiales JLPT. Fundamentos tiene cero kanji obligatorios; se permite exposición cuando el material lo justifique.

| Banda | Filas Waller | Filas OpenJLPT | Suplementarios | Nuevos deduplicados | Acumulados |
| --- | ---: | ---: | ---: | ---: | ---: |
| F | — | — | — | 0 | 0 |
| N5 | 79 | 84 | 5 | 84 | 84 |
| N4 | 166 | 169 | 3 | 169 | 253 |
| N3 | 367 | 387 | 20 | 387 | 640 |
| N2 | 367 | 398 | 31 | 398 | 1038 |
| N1 | 1232 | 1345 | 113 | 1345 | 2383 |

Total: **2383 caracteres únicos**. Las filas fuente suman 2211; OpenJLPT añade 172 caracteres suplementarios. No se detectaron repeticiones entre bandas fuente ni en el inventario producido.

Se conservaron 5513 registros mínimos de palabra/lectura y 7493 relaciones kanji-palabra con ID JMdict. 3 enlaces de palabra no tuvieron relación de lectura disponible y se omitieron; el inventario JSON conserva solo candidatos relacionados con JMdict.

Déficit de relación en OpenJLPT: **550 kanji** sin palabras enlazadas (3 N2 y 547 N1). Todos conservan su banda editorial; el vacío es vocabulario/lectura candidato, no una banda faltante.
Ampliación con JMdict NG oficial, versión 1.10 (2026-10-11), CC BY-SA 4.0: 545 de esos 550 caracteres tienen hasta tres pares palabra/lectura compatibles (1611 relaciones); quedan **5 pendientes**: N1: 崚、彪、晟、舜、赳. No se infiere banda JLPT para esas palabras.
La selección mecánica prioriza etiquetas JMdict `ichi1`, `news1`, `spec1`, `spec2`, `gai1`; luego el rango `nfXX`, grafía más corta, grafía, lectura e ID. La lectura debe permitir la grafía según `re_restr`; solo se guardan palabra, lectura, ID y etiquetas de prioridad. Sin sentidos ni frases y sin revisión humana.

OpenJLPT elige hasta ocho palabras por carácter entre su vocabulario, ordenadas por banda más fácil y longitud; no representan todas las lecturas ni una selección humana.
Los 4 registros sin `jmdict_id` se excluyeron de las relaciones de lectura. Los enlaces sin candidato JMdict encontrados son: 段:一段と, 腹:中腹, 矢:矢鱈に.

La categoría `supplementary` la crea el script de OpenJLPT: incluye caracteres jōyō que no aparecen en Waller y los asigna a la banda más fácil del vocabulario OpenJLPT que los contiene, o a N1 si no encuentra una palabra. No es una etiqueta histórica ni oficial.

Procedencia: `upstream/README.md`, `NOTICE.md`, `LICENSE`, `meta.json`, `build-kanji.ts`, snapshots Waller y kanji. `source-manifest.json` valida offline esos snapshots; `upstream/jmdict-ng/manifest.json` fija URL, fecha, versión, licencia y SHA-256 del archivo oficial completo usado para extraer las relaciones adicionales. Para OpenJLPT se guardó solo `id`, `word`, `reading`, `level` y `jmdict_id`; para JMdict NG solo palabra, lectura, ID y etiquetas de prioridad. No se incluyeron frases ni datos Tatoeba, ni el corpus CEJC.

Para regenerar y validar offline: `python3 scripts/material-kanji.py`.

La atribución y licencia derivada se documentan en `README.md`; los términos completos upstream se conservan bajo `upstream/`.
