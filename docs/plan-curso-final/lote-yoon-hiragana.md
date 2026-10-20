# Lote F.06.1–F.06.7: núcleo yōon en hiragana

Fecha: 2026-10-17, America/Lima. Coordinación y contraste en el chat principal;
investigación y mapa técnico en dos chats de solo lectura Luna High/Medium;
implementación con un único responsable Luna High. La [goal global](goal-global.md)
conserva su alcance completo. Este lote no cubre F.06.8–F.06.10.

## Criterios y decisiones de autoría

El núcleo pedido tiene 33 combinaciones, agrupadas por las cinco familias del
índice. F.06.6 exige recuperar la regla y sus exclusiones; F.06.7 exige distinguir
la escritura pequeña, lectura y número de moras. Una lista positiva de kana no
basta para acreditar esos dos apartados. Las secuencias de contraste no se
presentan como vocabulario real. La aplicación usa léxico con referencia y
contexto propio; ni frecuencia ni adscripción JLPT se deducen del material.

Se reutilizan catálogo, adaptación de lotes, enseñanza, elegibilidad, eventos y
repasos existentes. La respuesta breve conceptual se separa del significado
léxico; variantes aceptadas se declaran en datos, sin reglas por palabra o unidad.
Ayuda, corrección y práctica guiada no acreditan recuperación independiente.
La transliteración de romaji mostrado con conversión automática es práctica de
entrada; copiar el estímulo no acredita recuerdo ortográfico independiente.
Teclado es una vía completa de entrada y no acredita por sí solo su competencia
como modalidad. Escucha, trazo y habla requieren evidencias propias. Audio
revisado y portadas adecuadas quedan pendientes; no se generan medios de relleno.

## Fuentes contrastadas y alcance

Consultadas el 2026-10-17. Hechos lingüísticos y decisiones curriculares son
categorías distintas: las fuentes no revisan ni avalan el contenido de Shirube.

| Fuente directa | Evidencia utilizable y límite |
|---|---|
| [Fundación Japón, Irodori: tabla yōon](https://www.irodori-online.jpf.go.jp/a1/introduction/02-008-16-01/) | Inventario de formas y romanización. La tabla también contiene ぢ; el recorte a las 33 combinaciones procede de F.06.1–.7, no de una afirmación de que ぢ no exista. |
| [TUFS: Moras](https://www.coelang.tufs.ac.jp/ja/en/pmod/practical/01-10-01.php) | Unidad rítmica mora y combinación con kana pequeño contada como una mora. No se redistribuyen audio ni texto del módulo. |
| [TUFS: Consonant-glide](https://www.coelang.tufs.ac.jp/ja/en/pmod/practical/01-11-01.php) | Contraste きゃ/きや y ejemplo びょういん/びよういん. Sustenta la distinción, no una evaluación auditiva de esta app. |
| [Fundación Japón, Marugoto: índice por aparición, A2 Rikai](https://marugoto.jpf.go.jp/assets/docs/download/elementary1_c/MarugotoElementary1CompetencesVocabularyIndex2_EN.pdf) | Fuente del lote para しゃしん y しゅみ: página física 4/18, versión 2024-07-17; extracción de texto y página renderizada contrastadas. Traducción española y contexto de Shirube son autoría propia pendiente de revisión. No prueba frecuencia ni requisitos JLPT. |
| [Fundación Japón, Marugoto: índice A2](https://marugoto.jpf.go.jp/assets/docs/download/elementary1_c/MarugotoElementary1CompetencesVocabularyIndex_EN.pdf) | Candidato de investigación léxica; solo cuentan como fuente del lote las entradas que el catálogo vincule y compruebe expresamente. |

No se copian recursos gráficos, grabaciones ni lecciones de estas fuentes. Sus
copyrights permanecen con sus autores. La consulta pública no concede por sí
misma permiso para redistribuir material; cualquier incorporación futura de
medios debe pasar por el catálogo/licencias/revisión del proyecto.

## Aplicaciones y experiencia de usuarios

- [Kikikata: autor y usuarios en WaniKani](https://community.wanikani.com/t/srs-listening-app-kikikata/67672), octubre de 2024: el autor describe práctica de escucha por frases y palabras; usuarios señalan desajuste de requisitos y dificultad de voces/velocidad. Es experiencia individual, no evaluación comparativa. Inferencia aplicada: separar modalidades y ofrecer aplicación con requisitos disponibles; no habilitar escucha solo por haber leído kana.
- [Debate sobre carga de SRS](https://community.wanikani.com/t/is-srs-slowing-us-down/68768), diciembre de 2024: un estudiante relata saturación y tarjetas persistentes; otros discuten alternativas. Orienta conservar selección de repaso y fallos observados. No establece intervalos universales ni demuestra que SRS sea ineficaz.
- [Reddit: práctica de kana](https://www.reddit.com/r/japanese/comments/1n8frjx/kana_practicing_apps/): experiencias de aprendientes sobre reconocimiento, escritura y exposición. No prueba calidad o popularidad de una app, ni equivale a validación pedagógica local.
- [Kana Dojo, incidencia IME #7864](https://github.com/lingdojo/kana-dojo/issues/7864), abierta 2026-03-09 y mostrada cerrada en la consulta: reporta desajuste entre respuesta kana y consigna romaji con IME en Firefox/macOS. Se usa como caso de riesgo para comprobar contrato de respuesta/composición, no como fallo vigente reproducido en Shirube.
- [horumyy/kana-app, README del autor](https://github.com/horumyy/kana-app): describe selección de grupos y ensamblaje de palabras; advierte posibles errores en banco léxico, mapas romaji y audio. Patrón de implementación, no garantía de calidad ni de eficacia; Shirube conserva respuesta escrita abierta y revisión explícita.

La selección de familias y el repaso mezclado son decisiones de autoría coherentes
con los contratos existentes, no resultados de un ensayo con estudiantes. No se
adoptan concursos por velocidad ni opción múltiple como evidencia principal.

## Implementación y cobertura deduplicada

Fuente dueña: `src/course/yoon-batch.json`. Adaptación: `yoon-batch.ts` y
`course-batch-adapter.ts`; ensamblaje en `catalog.ts`; enseñanza en
`yoon-teaching.ts` y `teaching.ts`, proyectada por el generador existente.
[Contrato, consumidores, modificación y compatibilidad](../funcionalidades/ensenanza-y-aplicacion.md#f06--núcleo-yōon-hiragana-2026-10-17).

| IDs únicos | Objetivo observable y alcance implementado |
|---|---|
| F.06.1 | Leer por escrito las seis combinaciones K/G. |
| F.06.2 | Leer las nueve combinaciones S/J/T; aplicar しゃ/しゅ en しゃしん/しゅみ, recuperando lectura, significado y palabra desde contexto. |
| F.06.3 | Leer las tres combinaciones N; los modelos son signos, sin inventar palabras. |
| F.06.4 | Leer las nueve combinaciones H/B/P. |
| F.06.5 | Leer las seis combinaciones M/R. |
| F.06.6 | Recuperar vocal de base y tamaño del segundo kana; explicar mediante respuestas acotadas por qué く/ぐ y て/で quedan fuera del inventario estándar. |
| F.06.7 | Distinguir por escrito tamaño, lecturas kya/kiya y una/dos moras, con tres objetivos y repasos propios. |

Los siete IDs están catalogados, vinculados una sola vez por parte e implementados
en este alcance escrito. **0 revisados y 0 publicados.** El estado `implemented`
de parte no sustituye el estado `draft` de unidades, ítems, objetivos y enseñanza.
No incluye reconocimiento auditivo, pronunciación, trazo ni todo el capítulo F.06.

El lote aporta 35 ítems (33 combinaciones/dos palabras), 48 objetivos, 83 tareas
curriculares, siete unidades/ocho lecciones y ocho planes/ocho pasos/44 ejemplos.
Hay 35 preguntas independientes de lectura (33 signos/dos palabras), dos de
producción léxica desde significado y nueve conceptuales; las 37 restantes son
práctica guiada o recuperación de significado. Repaso: 48 tareas unitarias y
48 transversales, generadas por objetivo, sin intervalos inventados.

Acumulado: 184 ítems, 261 objetivos, 986 tareas (451 curriculares + 13 de repasos
legacy + 522 derivadas), 90 lecciones (54 curriculares/36 repasos), 33 unidades y
37 partes. Enseñanza: 54 planes/66 pasos/136 ejemplos. Vínculo editorial global:
26 IDs de subtema con parte/lecciones; 8 implementados en su alcance declarado y
18 parciales. No se cuentan notas como vínculos ni se declara un nivel JLPT completo.
[Conteo estructural y alcance](../../output/playwright/yoon/coverage.json).

Se resuelven los ítems de apoyo existentes por `supportItemIds`, sin copiar sus
formas/lecturas/fuentes. Los 75 índices previos de lección y la sesión v1 se
conservan; la extensión queda anexada. No se cambian intentos de perfiles reales.
Cada unidad declara las seis modalidades y su alcance: lectura/producción léxica
solo donde hay tarea; teclado como medio y otras modalidades propuestas o
inaplicables según el catálogo. Quince destinos de portada quedan explícitamente
pendientes en `cover-plan.json`; total: 31 seleccionados/56 pendientes. Sin audio
yōon revisado ni medios nuevos, ni afirmación de revisión de licencias/calidad.

## Comprobaciones técnicas del 2026-10-17

- `npm run check:yoon`: código 0. Inventario, siete partes/anclas, fuentes,
  objetivos, requisitos alcanzables, enseñanza, respuestas de repaso, bloqueo de
  publicación y prefijo completo de 75 lecciones. Decodifica una sesión v1 en
  índice previo. [Salida](../../output/playwright/yoon/check-yoon.log).
- `npm run build:ui` y `npm run build`: código 0; incluyen guardias de catálogo,
  elegibilidad, medios/portadas, Inicio, actividades, enseñanza/índice/flujo,
  recorrido/evidencia/historial, repasos/sesión, perfiles, temas, preferencias,
  Tabler y tipos. Build principal: 175,9/200 KiB gzip iniciales, excluye medios.
  [Build UI](../../output/playwright/yoon/build-ui.log),
  [build principal](../../output/playwright/yoon/build.log).
- `node scripts/generate-teaching-runtime.mjs --check`: código 0, derivados e
  índice vigentes. [Salida](../../output/playwright/yoon/freshness.log).
- Contraste independiente del núcleo: nueve preguntas/33 variantes aceptadas,
  rechazo de respuestas ajenas y moras invertidas, contraste kya/kiya, exclusión
  de ayudas y round-trip de eventos conceptuales en sesión v1; código 0.
  [Casos sintéticos](../../output/playwright/yoon/independent-checks.json).
- Revisión independiente de solo lectura: confirmó el prefijo real de 75
  lecciones tras corregir su primera interpretación del baseline; no encontró
  otro defecto concreto en consignas/variantes/evaluación/repaso. No ejecutó builds
  ni aprobó contenido lingüístico. El coordinador contrastó código y comandos.

Los primeros recorridos de navegador coincidieron con regeneraciones/HMR y un
cierre del servidor de desarrollo; no se cuentan como verificación completa.
Un tercer intento del verificador omitía pulsar «Empezar repaso»; se corrigió el
script, sin cambiar el flujo de la app. La verificación estable recorrió todo el
lote; su única aserción inicial comparaba prematuramente el buffer de `shashin`
con la forma confirmada. El conversor conserva `n` hasta enviar; el intento se
registró correctamente como しゃしん. Se corrigió esa aserción para comprobar la
finalización, y se contrastó el caso mediante un seguimiento focalizado. No se
corrigió el conversor para forzar una forma antes de confirmar el buffer.

La verificación de navegador y el seguimiento final se registran a continuación.

## Navegador real y cierre técnico

Chromium `/usr/bin/chromium`, aplicación principal en localhost 5173, contexto
isolado. El recorrido completo contestó las **83 tareas curriculares**, recorrió
los ocho planes y ejecutó **cuatro tareas de repaso**: una del error observado y
las tres comprobaciones de F.06.7. Registró 87 respuestas correctas (incluye
apoyos) y un error intencional, ocho presentaciones reales del recorrido de prueba
y 149 intentos previos **sintéticos de prerrequisitos**, identificados como fixture.
No se atribuyen aprendizaje ni dominio humano. Error, reintento, ayuda, recarga,
conversión, modelos ocultos y navegación por unidades quedaron comprobados.

Se inspeccionaron 16 combinaciones de estado/tamaño: error, feedback conceptual,
enseñanza de moras e historial, a 1440/768/390/320 px. Sin desbordamiento horizontal
ni errores de aplicación en los casos registrados; se revisaron visualmente las
capturas de móvil. [Registro original](../../output/playwright/yoon/browser-verification.json)
conserva la aserción prematura del buffer descrita arriba.

El ajuste final de modalidades, variantes y contrato de idioma se verificó después
mediante ambos builds, núcleo y **11 respuestas focalizadas** (ocho de aplicación,
tres de repaso), con **0 fallos y 0 errores de aplicación**. Se observó `しゃしn`
con buffer pendiente y su confirmación/envío correcto como `しゃしん`; `kya/kiya`
fue aceptado y campo/historial declararon `ja-Latn`. Dos tamaños adicionales
(1440/390 px) sin desbordamiento; el prefijo de intentos se conservó exactamente.
[Seguimiento final](../../output/playwright/yoon/final-contracts.json).

Un seguimiento inicial consultó un módulo anterior del verificador tras HMR,
aunque el DOM ya declaraba `ja-Latn`; el diagnóstico comparó ambos y se forzó
recarga completa antes de importar el catálogo. También se hizo explícita la
espera de la fase confirmada. No se atribuye esa incidencia al motor de guardado
ni se borra su evidencia. Los registros de prueba permanecen append-only.

[Resumen final de verificación](../../output/playwright/yoon/verification-summary.json)
reconcilia el recorrido y el seguimiento sin convertir la aserción incorrecta en
un fallo del conversor. El núcleo puede repetirse con
`node output/playwright/yoon/verify-kernel.mjs`; los scripts de navegador quedan
junto a sus resultados. Las comprobaciones certifican estructura y funcionamiento
observados, no corrección lingüística humana ni todos los dispositivos.

## Revisión y siguiente acción

Revisión humana pendiente de japonés, traducciones españolas, naturalidad de
contextos, variantes y alcance curricular. La comparación exacta no interpreta
cualquier paráfrasis válida: ampliar variantes tras revisión, sin parchear el
evaluador por palabra. Audio/pronunciación, recursos con permisos y portadas
adecuadas quedan pendientes antes de publicar. QA en IME físico, lectores de
pantalla, Firefox/Safari y dispositivos reales no se deduce de Chromium.
F.06.8–.10 y las carencias editoriales anteriores son trabajo posterior explícito.
