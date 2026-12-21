# Recursos y componentes de terceros

La licencia privada de Shirube se aplica al código y materiales originales
del proyecto. Los recursos de terceros conservan sus condiciones; no se
relicencian por estar incluidos en este repositorio.

## Componentes y datasets activos

| Recurso | Licencia | Avisos y alcance |
|---|---|---|
| AivisSpeech / modelos de voz ACML 1.0 | ACML 1.0 | Voces pre-generadas en *build-time* (sin incluir el motor LGPL-3.0 ni pesos en el cliente): `阿井田 茂`, `morioki`, `みちのくあいり`, y crédito voluntario para Dopoiro: `[声は(x.com/dopoiro)のAI]`. La síntesis no equivale a pronunciación revisada. |
| UniDic 3.1.0 (NINJAL) | New BSD | Pipeline de prosodia libre (`scripts/build-prosody-free.py`, campos `aType`, `aConType`, `aModType`). Se excluyen explícitamente sub-diccionarios CC BY-NC-SA (`cwj`, `csj`). |
| OpenJTalk / NAIST-JDIC | BSD-3-Clause (y `pyopenjtalk` MIT) | Segunda fuente del votante determinista de *pitch accent*. |
| Wiktionary JA vía Kaikki.org | CC BY-SA 4.0 | Tercera fuente del votante determinista de *pitch accent* (acentos de Tokio). |
| KanjiVG | CC BY-SA 3.0 | Trazos vectoriales cuantizados (`0..100`) y metadatos `kvg:type` en `public/strokes/` (`shirube.stroke-shards.v2`). Procedencia detallada en [provenance.json](prototipo-ui/assets/sources/provenance.json). |
| EDRDG: JMdict, KANJIDIC2, KRADFILE | CC BY-SA 4.0 | Diccionario, lecturas y descomposición básica de radicales (Jaccard-IDF). Ver [NOTICE original](docs/material/kanji/upstream/NOTICE.md) y [documentación del material](docs/material/kanji/README.md). |
| Lars Yencken `kanji-confusion` | CC BY 3.0 | Señal de confusión visual para `scripts/build-smart-distractors.py`. |
| `siikamiika/similar-kanji` | MIT | Señal de similitud visual para `scripts/build-smart-distractors.py`. Se excluye explícitamente `mwil/wanikani-userscripts` (GPL-3.0). |
| `ts-fsrs` | MIT | Open Spaced Repetition; [licencia MIT conservada](public/licenses/ts-fsrs-MIT.txt). Parámetros en `src/course/memory-policy.json`. |
| Tabler Core / Lucide / Open Doodles | MIT / ISC / CC0 | Iconografía e ilustraciones; [Tabler LICENSE](prototipo-ui/vendor/tabler-LICENSE.txt) y [procedencia](prototipo-ui/assets/procedencia.json). |

## Recursos retirados o en transición

- **Kanjium (`accents.txt`)**: retirado de la cadena de scripts activos y archivado en `archivo/scripts-legacy/enrich-prosody-kanjium.py` por ausencia de licencia formal y disputa editorial. El reemplazo libre está implementado en `scripts/build-prosody-free.py`.
- **Voz HTS «Mei» e ilustraciones de Irasutoya**: retiradas de la tabla de dependencias activas. Como nota de transparencia, los archivos heredados `public/media/LICENSE-Mei.txt`, `public/media/p1-a.wav`, `public/media/p1-b.wav`, `public/media/temario/LICENSE.txt` y `public/media/temario/*.webp` siguen presentes físicamente en `public/media/` y quedan pendientes de retiro en una limpieza dedicada.

## Aviso legal obligatorio (JLPT / JEES)

Shirube es un proyecto independiente sin afiliación, patrocinio ni respaldo de
**Japan Educational Exchanges and Services (JEES)** ni de la **Japan Foundation**
(titulares de la marca JLPT). Las bandas editoriales o comunitarias utilizadas
para organizar el curso no constituyen requisitos oficiales del JLPT y la
aplicación no garantiza resultados de aprobación en ningún examen.

Las dependencias npm conservan las licencias de sus autores; sus versiones se
registran en [package-lock.json](package-lock.json). Este índice facilita
localizar los avisos y no sustituye los textos originales de cada licencia.
