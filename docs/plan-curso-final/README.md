# Plan navegable del curso final

**Estado:** los 258 capítulos/1.604 subtemas son ámbitos por revisar, no objetivos ni lecciones redactados. Solo [la muestra de inicio](./inicio-muestra.md) está desarrollada en detalle como plan editorial; tampoco tiene japonés/audio aprobados ni recorrido integrado. Este documento no crea lecciones listas ni cambia el estado de la aplicación.

[Dirección aprobada, orden de implementación y recomendación de goal](./hoja-ruta.md).

[Orquestación de la app real y texto de goal global](./orquestacion-app-real.md) ·
[Unidades didácticas y una portada única por unidad](./unidades-y-portadas.md).

**Goal global activa:** [goal-global.md](./goal-global.md).
Incluye orden de apartados, agentes, curso por lotes, invariantes y cierre; su
ejecución se sigue en [estado actual](../estado-actual.md).

[Cola global priorizada](cola-global.md) · [Lote nominal N5 integrado, alcance parcial](lote-n5-nominal.md).

[Ruta ejecutable F→N1](ruta-completa-f-n1.md): autoridad y denominadores separados,
paquetes respaldados por IDs, puertas, ownership y scorecard. Los 1.604 IDs están
indexados; los vínculos didácticos faltantes continúan pendientes.

## Recorrido

- [Fundamentos](./volumen-1.md)
- [N5–N4](./volumen-2.md)
- [N3](./volumen-3.md)
- [N2–N1](./volumen-4.md)
- [Campos temáticos](./volumen-5.md)
- [Muestra desarrollada: vocales, fila K y repasos](./inicio-muestra.md)
- [Lote integrado yōon hiragana F.06.1–F.06.7](./lote-yoon-hiragana.md)
- [Manifiesto de medios de la muestra](./medios-inicio.json)
- [Ledger JSON con los 258 capítulos y 1.604 IDs](./ledger.json)
- [Generador reproducible](./generar.mjs)

Los cinco resúmenes listan los IDs y títulos originales y enlazan al temario canónico. El ledger deriva de `docs/material/cobertura.json`: conserva las heurísticas heredadas solo bajo `propuestaHeuristicaHeredada`, marcadas como no adoptadas, y añade un slot por subtema para seis modalidades, partes funcionales y revisión. Salvo los ejemplos detallados en la muestra, esos slots no afirman un objetivo concreto redactado por modalidad. El catálogo original sigue siendo la fuente de identidad; esto no es un temario duplicado ni otra verdad de cobertura.

## Lectura de estados

| Estado | Qué afirma |
|---|---|
| `ambito_por_revisar` | El ID conserva el encabezado original; el objetivo, modalidad/familia y contenido necesitan definición editorial. No es un objetivo propuesto o aprobado. |
| `requiere_revision_no_adoptada` | Heurística previa de familia/frase guardada para trazabilidad. No se usa como recomendación didáctica. |
| `aplicabilidad_y_objetivo_pendientes_de_autoria` | Debe decidirse si esa habilidad corresponde a la modalidad y redactar un objetivo medible. `null` no significa que esté dominada. |
| `pendiente_de_*` | Falta autoría, revisión humana nativa, recurso, criterio o implementación que nombre el campo. |
| `disponible` | No se usa en esta salida. Exige aprobación humana, permisos, evaluador/accesibilidad y comprobación en la app por modalidad. |

No inferir prerequisitos de los títulos. Objetivo nuevo, conocimientos de apoyo, requisito obligatorio y ayudas son relaciones distintas. Lectura, escucha, teclado, escritura manual, producción escrita y habla guardan evidencia separada; una destreza integrada solo puede atribuirse a objetivos que la tarea haya observado.

## Hallazgo del catálogo heredado

La clasificación automática existente en `docs/material/cobertura.json` produce asignaciones inadecuadas para algunos encabezados iniciales. **F.02.1** y **F.03.1** heredan la familia `estrategia-cultural` y frases del tipo «Explicar una elección de uso relacionada con vocales», que no constituyen objetivos pedagógicos útiles. El ledger conserva exactamente ese rastro en `propuestaHeuristicaHeredada` con estado `requiere_revision_no_adoptada`; los resúmenes muestran solo las familias heredadas como pendientes y nunca esas frases. La muestra [define objetivos específicos para vocales y fila K](./inicio-muestra.md). Siguiente trabajo editorial/técnico: revisar el clasificador heredado en [`scripts/material-cobertura.mjs`](../../scripts/material-cobertura.mjs), sin tomar su salida actual como autoría ni reemplazar manualmente el ledger derivado.

## Partes comunes por subtema

En el ledger cada ID tiene un plan explícito de presentación, ejemplo, recuperación escrita, aplicación, repaso, recursos y revisión. Esas partes están pendientes, salvo que una muestra concreta las especifique en `inicio-muestra.md`. La salida global no inventa ejemplos para 1.604 líneas cuando los encabezados no bastan para fundamentarlos.

Aplicación propuesta: presentar la novedad con apoyo; dar un ejemplo resuelto y explicar qué muestra; pedir después recuperación escrita independiente con el estímulo y criterios definidos; llevar el recurso lingüístico a otro contexto; intercalar práctica de temas anteriores y programar repasos con eventos/fechas reales cuando exista selector. Pista, teclado de apoyo, transcripción y corrección se registran como apoyo y no pasan a ser evidencia independiente. Ninguna métrica de velocidad o minutos estima dominio.

## Imágenes y audio

No hay una cuota de imágenes por subtema y no se encargan 2.383 piezas por el inventario de kanji. Una imagen se propone si el referente, la relación espacial, el documento o la escena enseñan información que el texto no transmite. Si el texto y una descripción accesible bastan, no hace falta arte. Los signos japoneses se representan como texto; la animación/vector de trazo se añade solo a objetivos de escritura manual, con procedencia/licencia compatible. Reutilizar imágenes identificadas por ID/hash y registrar autor, fuente, licencia, atribución, objetivo y revisión.

Para el arranque, [medios-inicio.json](./medios-inicio.json) propone **16 modelos lógicos de audio**: cinco vocales, cinco kana K y seis palabras candidatas. Son 0 archivos nuevos producidos; el número de archivos finales dependerá de tomas, montaje y si se agrupan clips. Los dos WAV de la aplicación base son borradores de otro diálogo y no cubren estos objetivos. Las secuencias extra y diálogos no tienen cantidad asignada. Se registran las seis portadas vectoriales actuales del prototipo como existentes, sin aprobarlas como ilustraciones didácticas finales. Kana usa texto (0 imágenes); el esquema de moras propuesto es HTML/SVG accesible; hay cuatro candidatos de ilustración léxica, todos opcionales, y dos palabras sin imagen sugerida. No asignamos imágenes a cada subtema.

El audio es necesario para una prueba de escucha y para el modelo de pronunciación cuando ese sea el objetivo; no se asigna automáticamente a todo bloque. Para japonés, grabación humana es la opción de referencia propuesta cuando la calidad léxica, segmentación, acento tonal o prosodia importan. TTS puede ayudar a producir práctica después de elegir voz, lectura y texto fonético; no se presenta como habla nativa ni como revisión. Guardar texto exacto, lectura pronunciada, voz/proveedor/versión, ajustes, licencia/permiso y dictamen auditivo de persona competente. Fallos de lectura homógrafa, partículas kana, fraseo y entonación invalidan el clip como modelo/prueba hasta corregirlo.

Durante una prueba auditiva se ofrece reproducción clara y repetición a petición, sin calificar por velocidad. No mostrar transcripción, furigana, traducción o título que revele la respuesta antes del intento. Tras responder, habilitar transcripción sincronizada, vocabulario y comparación. Ajustes de velocidad son práctica opcional; conservar el original a velocidad natural y no sustituirlo por ralentización que altere moras/prosodia. Si se evalúa la escucha, el texto accesible se puede revelar después o usarse como modalidad de lectura distinta; los controles y toda acción deben funcionar por teclado. Habla grabada del estudiante queda como práctica no evaluada hasta validar consentimiento, privacidad y rúbrica/revisor; reconocimiento automático no certifica pronunciación.

La pista `alt` de una imagen describe su función sin resolver la pregunta. Cuando ocultarla cambia la habilidad que se observa, ofrecer una tarea alternativa equivalente y registrar modalidad diferente, sin fingir que es la misma prueba.

## Criterios de priorización

El plan se deriva del índice completo, pero las lecciones se agrupan por objetivo, requisitos y familia reutilizable, no necesariamente por renglón editorial. Se ofrecen aplicaciones útiles apenas se conocen sus bases, incluso antes de cerrar un capítulo o una banda. Selección léxica de utilidad documentada y frecuencia por separado (con corpus, versión y permiso); ninguna lista de kanji/vocabulario editorial cuenta como requisito oficial JLPT. Revisar [frecuencia y método adaptativo](../metodo-adaptativo-frecuencia-kanji-y-despliegue.md) y [plan completo de construcción](../construccion-del-curso-completo.md).

## Investigación consultada (2026-10-15)

**Fuentes primarias y criterios.** El [JF Standard](https://www.jfstandard.jpf.go.jp/summaryen/ja/render.do) organiza objetivos como Can-do de tareas comunicativas, no por cantidad de gramática/kanji; el [manual de Irodori para actividades](https://www.irodori.jpf.go.jp/assets/data/elementary01/pdf/Y_howto_en.pdf) propone objetivo Can-do, preparación léxica, escucha con imagen y escucha de diálogos antes de producir. La guía distingue actividades; no la copiamos como una secuencia obligatoria para todo subtema. El [JLPT oficial](https://www.jlpt.jp/e/guideline/testsections.html) especifica categorías de comprensión de escucha, comprensión de puntos clave, expresiones verbales y respuesta rápida; sus [preguntas de muestra](https://www.jlpt.jp/e/samples/forlearners.html) ilustran formatos, no permiten inferir distribución o frecuencia del examen real. Esto sustenta objetivos observables y prácticas específicas sin etiquetar como JLPT oficial el temario Shirube.

Para controles, la [WCAG 2.2](https://www.w3.org/TR/WCAG22/) pide acceso por teclado a la funcionalidad, manejo de audio y reflow; aquí sirve para determinar controles y vías de acceso, no para justificar que una pantalla o tarea quepa sin desplazarse. Irodori permite revisar su [página actual de medios](https://www.irodori.jpf.go.jp/en/elementary02/pdf.html), donde ofrece archivos MP3 y advierte que un paquete PDF con audio no se reproduce en todos los navegadores/dispositivos. Shirube debe servir audio web con controles propios y probarlo en móvil/tableta; enlazar o descargar gratis no concede permiso para redistribuir.

**Autores y repositorios reales.** [Kana Builder](https://github.com/horumyy/kana-app) deja una advertencia explícita de su autor: datos, romaji y audio pueden contener errores y no es fuente autoritativa. [NihonMaster](https://github.com/joppe2001/NihonMaster) documenta recursos VOICEVOX y KanjiVG; es una implementación consultable, no evidencia independiente de exactitud ni licencia de cada voz/archivo. Usamos esos repositorios para ver cómo autores declaran generación, datos y límites; no importamos contenido ni adoptamos reclamos de marketing como prueba pedagógica.

**Experiencias de usuarios y críticas.** En [r/LearnJapanese (julio de 2026)](https://www.reddit.com/r/LearnJapanese/comments/1ustc93/errors_in_duolingos_japanese_course/) usuarios reportan errores de lectura en TTS japonés y segmentación extraña; otra discusión explica por qué texto solo-kana puede inducir límites/lecturas equivocadas en [TTS](https://www.reddit.com/r/duolingo/comments/1uswrec/japanese_text_to_speech_mispronunciations_are/). En [una consulta de escucha (septiembre de 2026)](https://www.reddit.com/r/LearnJapanese/comments/1wolews/listening_speed_practice_help/) una persona describe frustración al pasar de audio claro/lento a habla más natural y recurre a la transcripción después. Son anécdotas con muestras sesgadas, no tasas de error ni consenso. La implicación de diseño es permitir repetición/ayuda para practicar y separar esas condiciones de la prueba; contrastar TTS y grabación antes de publicar cada audio.

**Alcance y límites.** Fuentes públicas consultadas para diseñar criterio; no se redistribuyen sus textos, grabaciones, imágenes o datos. Comentarios de usuarios orientan fallos para auditar, no validan material Shirube. Revisión competente de japonés, permiso de cada asset, grabación/voz, corrección nativa, evaluadores y prueba de accesibilidad de la app siguen pendientes. Consultar [licencias y carencias](../material/licencias-y-carencias.md), [especificación editorial](../material/especificacion.md) y [necesidades visuales existentes](../plan-recursos-y-trabajo/inventario-visual.md).

## Reproducción

Desde la raíz del repositorio: `node docs/plan-curso-final/generar.mjs`. Lee la cobertura existente; verifica conteos e IDs y vuelve a escribir `ledger.json` y cinco resúmenes. Guarda `sourceSha256` para identificar la versión de entrada. **Estos archivos son derivados y se sobrescriben al generar:** no editar el ledger ni los resúmenes a mano; cualquier autoría futura debe guardarse en una fuente editorial propia, separada de esta salida. La muestra, manifiesto de medios y marco metodológico sí son documentos editoriales. Para consultar una ficha sin cargar el ledger completo: `node docs/plan-curso-final/generar.mjs --id F.03.2`; el lector recorre el JSON en streaming. Revisión lingüística y licencias no son verificables por el script.
