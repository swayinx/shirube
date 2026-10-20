> La revisión técnica siguiente es histórica. El usuario corrigió el criterio: las portadas deben relacionarse con el tema. Las Open Doodles se retiraron de todos los destinos; sus archivos y procedencia se preservan. [31 portadas relacionadas y evidencia vigente](../funcionalidades/portadas-relacionadas.md).

# Revisión técnica visual de portadas de unidades y subunidades

**Fecha:** 2026-10-15 (America/Lima). **Estado:** asignaciones de vista previa
implementadas; inspección técnica automatizada/Codex visual; aprobación humana y
publicación pendientes.

## Alcance y método

Se inspeccionaron 31 obras originales Open Doodles: seis SVG ya presentes con
procedencia en `prototipo-ui/assets/procedencia.json` y 25 descargados desde el
servidor oficial. La página oficial de [Open Doodles](https://www.opendoodles.com/about)
declara CC0. Cada archivo tiene ruta, SHA-256 y `source.workId` en el catálogo;
los datos no sustituyen una evaluación legal humana.

Para comparar composición, se rasterizaron SVG nuevos con `rsvg-convert` a
240 × 180 px y se inspeccionaron láminas locales por lote; las tres unidades
padre iniciales también se habían comparado a 360 × 270 px. Se compararon
silueta, posición del motivo, espacio negativo y encuadre. Las ilustraciones
comparten el estilo Open Doodles pero proceden de obras distintas, no de recolor,
hash solamente ni cambios de recorte.

| Unidad padre | ID de medio | Obra identificada en la fuente | SHA-256 local comprobado | Observación visual |
|---|---|---|---|---|
| `ud.fund.hiragana.vocales` | `cover.reference.reading-side` | `opendoodles/reading-side` | `bc98d93429c03fe206050649841d0cecab51c928fcb6f7e842ff4af6a5585593` | Figura sentada leyendo en el lado izquierdo; planta y taza separadas al lado derecho. Composición horizontal abierta. |
| `ud.fund.mora-y-vocales-seguidas` | `cover.reference.coffee` | `opendoodles/coffee` | `b3d514f21436095dcb0a82673f43d347b428515c141acbaf47f98d2142ad69d6` | Taza de gran tamaño y motivo compacto centrado; la figura queda parcialmente integrada en la taza. Silueta y distribución distintas de las otras obras. |
| `ud.fund.hiragana.k-y-aplicacion` | `cover.reference.groovy` | `opendoodles/groovy` | `12c591694ce270e464ebe99b61b5d0a638326b13c47876aba39eeb716258792d` | Figura de cuerpo entero en pose de movimiento diagonal, con amplio espacio negativo. No comparte la escena de lectura ni la taza central. |

La revisión solo constata que los archivos son recursos decorativos visualmente
distintos y que encajan en el formato de tarjeta inspeccionado. No dictamina que
representen pedagógicamente sus unidades ni que la identidad visual complete
las portadas del curso final.

## Asignaciones de las cuatro subunidades iniciales

La asignación curricular prevista da a cada `Lesson.id` una obra distinta de las
tres unidades padre y de las otras subunidades. Reutiliza tres obras existentes
que no pertenecen a los padres y suma la obra nueva `dancing`; la reusabilidad de
los archivos para repasos no cuenta como una asignación curricular adicional.

| Lección | ID de medio propuesto | Obra identificada en la fuente | SHA-256 local comprobado | Observación visual |
|---|---|---|---|---|
| `demo.vowels` | `cover.reference.sitting-reading` | `opendoodles/sitting-reading` | `957f2c9047d12fed332378f307609990934403b4e2421f49d027d6793faa81d5` | Figura sentada con un libro; composición centrada y abierta, apropiada como cubierta de lectura. |
| `demo.vowel-words` | `cover.reference.dancing` | `opendoodles/dancing` | `595e589dfd0927cb3cf71174543c05a940ca3743dd99a3dcdd1f3cb757168edf` | Figura de pie con pose de baile y motivo rosa; silueta vertical, sin libro, taza ni composición de lectura. |
| `demo.k-row` | `cover.reference.meditating` | `opendoodles/meditating` | `fbd94062293864a062428c2d7ba1fb5eb4c6b01681c27ff5e27220368a1ea74d` | Figura sentada en pose de meditación; composición compacta distinta de las cubiertas padre. |
| `demo.k-words` | `cover.reference.strolling` | `opendoodles/strolling` | `b8e031d834dc3106969d8a6dbf74e47c487bab39e97c4ff600d270c98230909e` | Figura de cuerpo entero caminando; silueta y postura distintas de la obra `groovy` asignada al padre. |

El catálogo inicial ya expone estas asignaciones por `Lesson.coverMediaId` y el
manifiesto las enlaza también con `coverFor`. La asignación no equivale a contenido
completo ni a aprobación pedagógica.

## Lote Hiragana: 8 unidades y 16 lecciones

El manifiesto ofrece `coverFor` exacto para cada ID curricular. Las aplicaciones
léxicas están dentro de sus filas; tienen lección propia y por ello obra propia.
Las 24 obras se inspeccionaron como SVG originales. Las observaciones de
composición por recurso están en `reviews.decorative.note`.

| Destino curricular | ID de medio | Obra Open Doodles | SHA-256 local |
|---|---|---|---|
| `ud.fund.hiragana.s` | `cover.reference.reading` | `opendoodles/reading` | `902934889ec6599d4820d3ff7d47f7a6a1d0cbe01362f60f6548c2d1b1894550` |
| `ud.fund.hiragana.t` | `cover.reference.plant` | `opendoodles/plant` | `9ba5faae5233f4fac4e9dc120b68ee4855a49757180910729ccb5227961aa91b` |
| `ud.fund.hiragana.n` | `cover.reference.running` | `opendoodles/running` | `316d030f281cfd434ddcf115bea04ec3a9f176298f6e8f488307d6c40d02c3e7` |
| `ud.fund.hiragana.h` | `cover.reference.ballet` | `opendoodles/ballet` | `9e9446cdad7b39b76dff2111a9b7352c8cb432b96ef93e92798902bcf0091d2d` |
| `ud.fund.hiragana.m` | `cover.reference.sitting` | `opendoodles/sitting` | `6245f1c3b2b2a9ce37ec7a6e58c8e3ccd0d2dc3445116a9329c3fdd47062d062` |
| `ud.fund.hiragana.y` | `cover.reference.jumping` | `opendoodles/jumping` | `3e92d083e118f3ea00c852a0e718a0549708685da44dabf2472a9411013c9a39` |
| `ud.fund.hiragana.r` | `cover.reference.float` | `opendoodles/float` | `e4d4f06ffc6b2795a69f2e5b1e12cd9425f517705ba29c053999829b9897d587` |
| `ud.fund.hiragana.w` | `cover.reference.loving` | `opendoodles/loving` | `ec2530045eace13aa9d9f10ffc091cab561233ec57564f04f045e6ec53bbd62a` |
| `batch.hiragana.s-row` | `cover.reference.roller-skating` | `opendoodles/roller-skating` | `0aa5aae7151041845d881e91770dfa677474749d10324f596b245f785919e8ed` |
| `batch.hiragana.t-row` | `cover.reference.clumsy` | `opendoodles/clumsy` | `75ce995657fdd723be79059e129e05093d2b4cb537f4a817da301b034a870c70` |
| `batch.hiragana.n-row` | `cover.reference.moshing` | `opendoodles/moshing` | `d391bbe1c7499fa8a5b31d6d18f6b5d66ce8a9560c344bac9533ca76dac33179` |
| `batch.hiragana.h-row` | `cover.reference.rolling` | `opendoodles/rolling` | `b72df1f609039586c5c2490de3deae24d09533cc1cb53c222f38cb6f9d0156bd` |
| `batch.hiragana.m-row` | `cover.reference.unboxing` | `opendoodles/unboxing` | `2baafd8c17ef5046318397bb5f08f25f6e613e7e56553c5741362cca87d33586` |
| `batch.hiragana.y-row` | `cover.reference.swinging` | `opendoodles/swinging` | `adf4d5a57b937d61ba7b31e16d8a88984abee2a8ba9e4b47613d34c879932303` |
| `batch.hiragana.r-row` | `cover.reference.petting` | `opendoodles/petting` | `39fa8760f02e5db4858d2daff5ee09ba2a39b4e6804b8c829c8cd3525b1ddb83` |
| `batch.hiragana.w-row` | `cover.reference.ice-cream` | `opendoodles/ice-cream` | `3a0d637d9e17b8e7d212f6d0c4586d0b62da5cd90610f598bee39967866f2820` |
| `batch.hiragana.s-application` | `cover.reference.zombieing` | `opendoodles/zombieing` | `d2c516a46dacba43900f7a2ea027001dcca5da7b6030ee048f1e93cb175cad15` |
| `batch.hiragana.t-application` | `cover.reference.sleek` | `opendoodles/sleek` | `d0cf2e8b1319e1621ea10c68869cebc2db8b089355b72478ea7f8345b7f0dc5a` |
| `batch.hiragana.n-application` | `cover.reference.dog-jump` | `opendoodles/dog-jump` | `e523b5af8328bc18e9ca6216ab0102b115bd955c3f46527da61428a0cdf6158d` |
| `batch.hiragana.h-application` | `cover.reference.selfie` | `opendoodles/selfie` | `54865e02673b21f88e4ff1ad60d3eeb4e67c137ec586ee57d02bb7b0ce94ddc9` |
| `batch.hiragana.m-application` | `cover.reference.doggie` | `opendoodles/Doggie` | `902bc544f1edb1131c9a56dcbdb07a6a8c30427c70e3243a49164adf592c3f7b` |
| `batch.hiragana.y-application` | `cover.reference.laying` | `opendoodles/laying` | `1d6d130d58a185b55adbe6464fc926cf3ebe60375b3d0ff37059f8a14eae53fc` |
| `batch.hiragana.r-application` | `cover.reference.levitate` | `opendoodles/levitate` | `c5f7a30e08fa3bde8c8d346ef3e957cc0d7f9f2f9541cbfa5ff8011941fc78d6` |
| `batch.hiragana.w-application` | `cover.reference.chilling` | `opendoodles/chilling` | `bd2d45ec903eb4ed3eb87109098a079ec63d021ed8ff8a3e9d057307e4ed5e04` |

## Registro y límites

El manifiesto registra `source.workId` como identidad de obra de la fuente para
detectar referencias repetidas, incluso si se copiaran o recolorearan en otro
archivo. El identificador del proveedor es un control de asignación; no demuestra
por sí solo singularidad visual. El checker compara ID, ruta, hash y `workId` de
cubiertas globalmente entre unidades y lecciones curriculares. Los repasos quedan
fuera. Un destino sin obra se informa pendiente y no hereda la cubierta del padre.

Las revisiones de recurso y composición usan estado `checked`, revisor
identificado explícitamente como Codex y alcance/fecha. No están en estado
`approved`; `mediaUsable(..., {access: 'published'})` sigue bloqueado. Las obras
añadidas tienen inspección técnica/Codex local; no aprobación humana. Las rutas
de repaso no cuentan como destinos curriculares ni requieren nuevas cubiertas.

El checker SSR verifica las 24 asignaciones del nuevo builder `fundamentals-batch.ts`
y las siete cubiertas del catálogo inicial: un ID por unidad o lección, obra,
archivo y hash distintos. La integración de thumbnails de este lote en UI y la
revisión humana de pertinencia/encuadre quedan pendientes. Las tres cubiertas de
la UI inicial tienen comprobación visual Chromium en [evidencia de integración](../funcionalidades/recorrido-por-unidades.md),
no aprobación humana. Cualquier sustitución requiere ID/fuente/hash nuevos y
repetir la comparación. Esta comprobación no aprueba contenido ni otros usos
didácticos.
