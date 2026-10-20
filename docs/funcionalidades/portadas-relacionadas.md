# VIS-02 — Portadas relacionadas con el contenido

- **Finalidad y estado:** registrar y validar que la portada propia de cada unidad y subunidad curricular esté asociada a contenido real. Al cierre de D12, el plan cubre 285 destinos (66 unidades + 219 lecciones curriculares; excluye repasos): 244 seleccionados y 41 pendientes con razón registrada. Las 126 portadas de D01–D12 están seleccionadas. La asociación es explícita y verificable por IDs; no determina por sí sola que la imagen sea pedagógicamente adecuada. Las ilustraciones continúan en vista previa hasta revisión humana.
- **Contrato:** `src/course/cover-plan.json` usa `shirube.cover-plan.v1` y contiene una entrada por destino, con `id`, `targetId`, `kind`, listas de kana/patrones/palabras y `note`. Los tipos son `unit-overview`, `kana-detail`, `lexical-scene` y `pattern-scene`. El plan cubre exactamente unidades y lecciones curriculares; los repasos no reciben cubiertas. Un panorama mixto puede combinar glifos enseñados y referentes léxicos de la unidad; las escenas de patrón vinculan estructuras y, si corresponde, palabras enseñadas. No se permite decoración de relleno.
- **Relación con medios:** cada recurso de cubierta declara `coverFor: [targetId]` y `semantic: { planId, itemIds, relation, note }`. `planId` corresponde al ID del plan; `itemIds` enumera exactamente los IDs de contenido relacionados; `relation` coincide con `kind`, y `note` con la nota editorial. Una obra/archivo/hash no puede reutilizarse entre destinos. Los medios sin semántica, con referencias ajenas al contenido, o procedentes de Open Doodles no satisfacen el contrato de cubierta relacionada. No se añade aprobación, revisión lingüística ni licencia por pasar el checker.
- **Fuente responsable:** `src/course/cover-plan.json` declara los objetivos de cada imagen; `src/course/catalog.ts` aporta las unidades, lecciones y los ítems disponibles; `src/course/media-catalog.json` registra recursos y procedencia. El checker no accede a sesión ni a UI. No intenta inferir significado desde una ilustración o su nombre de archivo.
- **Funciones y comprobación:** `validateSemanticCovers(course, plan, resources)` en `scripts/check-semantic-covers.mjs` detecta esquema inválido, destinos/ítems fuera de lugar, categorías incompatibles, `coverFor` no uno-a-uno, metadatos discordantes, recursos repetidos o una selección que no esté enlazada al `mediaId` del destino. La CLI carga el catálogo mediante Vite SSR. Sus fixtures negativos prueban relaciones y asignaciones sin mutar archivos reales.
- **Proyección al catálogo:** `src/course/cover-plan.json` es la fuente de selección. `scripts/build-content-batches.mjs` proyecta todos los destinos `selected` a `coverAssignments` en `content-batches.generated.json`; `src/course/catalog.ts` aplica esos IDs a unidades y lecciones estáticas o generadas. Los destinos `pending` no reciben asignación. Regenerar contenido conserva selecciones por `targetId`; no se mantienen listas paralelas en las vistas.
- **Cómo editar:** al cambiar una ilustración, actualizar primero su `covers[]` con IDs existentes del catálogo y una nota breve que describa su relación; luego actualizar `semantic` y `coverFor` del recurso manifiesto para que coincidan exactamente. Si se reemplaza la obra, conservar ID/archivo/hash/procedencia/licencia correctos y distintivos; no reciclar la imagen de un destino distinto. No poner kana, lecturas ni palabras en una portada que permanezca visible durante una recuperación. El flujo actual oculta cubiertas en práctica y repaso; verificarlo si se modifica esa vista.
- **Comprobaciones y evidencia (2026-10-15):** `node scripts/check-semantic-covers.mjs` validó los 31 destinos y las relaciones `planId`/`itemIds`/`relation`/`note`/`coverFor`; sus fixtures negativos rechazan target/ítem desconocido, duplicado, metadata ausente o desalineada y procedencia Open Doodles. `node scripts/check-course-media.mjs` verificó 78 recursos: 67 archivos con hash válido, 31 cubiertas curriculares propias y ningún destino pendiente; cero medios son publicables y 11 modelos de audio siguen planeados. `node scripts/check-course-route.mjs` pasó sus comprobaciones de once unidades, preview, índice legacy, pausas y repasos. El checker semántico verifica relaciones, no rasteriza ni revisa visualmente SVG. Licencia/hash/archivo/unicidad técnica se validan por el checker de medios; pertinencia requiere inspección humana.
- **Datos anteriores y límites:** no cambia IDs de tareas, objetivos, unidades, sesiones ni intentos. `cover-plan.json` no migra eventos existentes. La portada de la aplicación K representa `word.kao` y `word.koe`, pero no `word.ike`: el estanque continúa sin recurso verificable y no se sustituye por una escena inventada. El validador no puede demostrar relevancia semántica real, precisión lingüística, calidad didáctica, ausencia de estereotipos o que una obra no anticipe una respuesta; esos dictámenes requieren revisión humana. Las portadas se ocultan durante práctica/repaso para no servir de pista, y los kana/ejemplos mostrados en navegación no acreditan recuperación. Una asociación estructural correcta no es aprobación para publicar.
- **Archivos/consumidores:** `src/course/cover-plan.json`, `src/course/catalog.ts`, `src/course/media-catalog.json`, `scripts/check-semantic-covers.mjs`, `scripts/generate-course-covers.py` y `scripts/render-cover-sheet.mjs`; la vista de unidades/lecciones consume los IDs de cubierta por los contratos de catálogo y medios existentes.

## Generación, UI y comprobación visual

**Criterio para cada lote:** definir primero el contenido de la unidad/subunidad;
después seleccionar una imagen que represente sus signos, referentes o situaciones
efectivamente enseñados. Registrar qué representa y los IDs donde se enseña. Una
imagen distinta o una referencia válida no bastan para acreditar adecuación visual.
Si falta una imagen adecuada, mantener la portada pendiente y su alternativa textual.
No rellenar el espacio con una ilustración ajena. Antes de asignar imágenes de
nuevas familias, ampliar el contrato según sus objetivos y revisar la composición.

1. Editar `src/course/cover-plan.json` por IDs de contenido. `labels` solo anota sentidos como «yo» y debe coincidir con `Item.meaning`. No añadir sustitutos de significado distinto.
2. Incorporar fuentes verificadas a `assets/sources/provenance.json` con original/version/hash/licencia; conservar originales sin editar.
3. Ejecutar `npm run generate:covers`: `scripts/generate-course-covers.py` usa XML estándar, verifica hashes, compone SVG distintos por contenido y actualiza solo medios generados. Conserva datos/licencias históricas, retira asignaciones decorativas y genera `/course-cover-credits.html`. No llama a ImageGen ni inventa dibujos.
4. `npm run check:covers` confirma reproducción exacta de archivos/metadatos, relaciones y asignaciones del catálogo. Cambiar color o solo el rótulo no cuenta como una composición distinta. Para glifos se usan trazos KanjiVG fijados por hash; yōon compone kana pequeño a escala/posición diferenciadas. Referentes OpenMoji y sus créditos/licencias se registran en `assets/sources/provenance.json`. Tras generar, ejecutar `npm run generate:teaching-runtime` para actualizar la proyección de medios.

`mediaUsable(...,{purpose:'course-cover',access})` exige semántica, alternativa, archivo/hash/licencia y chequeo técnico; publicación requiere asset/didactic aprobados, actualmente pendientes. `courseArt` empaqueta únicamente SVG de cubiertas, sin incluir originales fuente. `courseArtAlt` aporta descripciones a Inicio, unidades, actividades y enseñanza. La galería histórica conserva referencias propias; las decorativas no pasan el propósito curricular. Vite sirve los SVG como archivos, sin incrustarlos en JavaScript; caches app/UI se separan de SSR.

La comprobación anterior de portadas mixtas permanece como evidencia histórica. El ajuste vigente retira los objetos de las 11 unidades y conserva los referentes en las 10 aplicaciones. [Chromium: 31 imágenes, cinco tamaños y ausencia en recuperación](../../output/playwright/repasos-objetivos/portadas.json); [unidades en pantalla real](../../output/playwright/repasos-objetivos/unidades-1366.png), [hoja de unidades](../../output/playwright/repasos-objetivos/unidades-kana.png) y [subunidades con muestra a 90 × 74 px](../../output/playwright/repasos-objetivos/subunidades.png). Se inspeccionaron los kana y los diez referentes; «yo» requiere rótulo, corazón/voz son representaciones convencionales y el insecto es una larva, sin convertirlos en definiciones exhaustivas. Esta revisión visual técnica no sustituye aprobación didáctica o lingüística humana. No se incorpora ninguna imagen para `いけ` hasta encontrar un referente adecuado.

**Reconfirmación del usuario, 2026-10-15:** se hizo explícito el orden
contenido → selección de imagen y la regla de dejar pendientes las que falten.
`npm run check:covers` terminó con código 0: 31 destinos/61 originales verificados.
Se volvió a inspeccionar la hoja de subunidades existente; no se modificó la UI
ni se generaron imágenes. Esta comprobación no constituye aprobación humana.

**F2-T9 (2026-10-19):** el generador admite `unit-overview` mixtas y escenas
léxicas/de patrón con kana, dígrafos y referentes vinculados por IDs. Las cuatro
cubiertas D01 seleccionadas son: resumen con `ー` y autobús/pan/televisor; L01
con autobús/taxi/baño; L02 con pan/restaurante/helado y `ー`; L03 con televisor,
cuaderno/sándwich y `ッ`. `build-content-batches.mjs` propaga la selección a
unidad/lecciones; `check-course-route` confirma sus IDs en el recorrido. Se
generó e inspeccionó `output/cover-sheets/d01-pilot.png` en temas claro/oscuro y
tarjeta/miniatura; no se cortan ni superponen los elementos. La inspección visual
es técnica, no revisión lingüística/didáctica. D01 sigue en borrador. `check:covers`
pasa con 35 asignadas y 128 pendientes; ningún destino pendiente recibió relleno.

**VIS-01 base (2026-10-19):** se seleccionaron y generaron 87 cubiertas propias
adicionales para Fundamentos F.02–F.07/F.12, katakana, yōon y lecciones nominales
y de comunicación. `npm run check:covers` pasa con 122/163 destinos asignados;
`npm run check:media` confirma 209 recursos, 158 archivos presentes con hash válido
y cero aptos para publicar. Quedan 41 destinos pendientes: unidades sin los
referentes léxicos que requiere su panorama, formas abstractas sin icono inequívoco
o subunidades sin contenido que permita distinguirlas visualmente. Se abrió con
visión la hoja [`fundamentos-base.png`](../../output/cover-sheets/fundamentos-base.png),
completa y en recortes; se revisaron filas kana, yōon, escenas F.07, saludos e iconos
en temas claro/oscuro, sin solapamientos. El renderer distribuye dos cubiertas por
fila para respetar el límite de dimensión de librsvg y conservar vistas de 320×220
y 90×74. La inspección es técnica; revisión lingüística/didáctica y publicación
siguen pendientes.

**D01 (2026-10-20):** la ampliación a nueve lecciones seleccionó y generó seis
cubiertas nuevas (L04–L09); el panorama de unidad y las nueve escenas tienen IDs
propios. `npm run check:covers`, `npm run check:media` y `build:ui` pasan con
128/169 destinos seleccionados y 41 pendientes justificados. La hoja
[`d01-katakana-usos.png`](../../output/cover-sheets/d01-katakana-usos.png) se
inspeccionó y las cinco lecciones de muestra se recorrieron en navegador. Es una
comprobación técnica; adecuación didáctica y revisión humana siguen pendientes.

**D02 (2026-10-20):** una cubierta de unidad y diez escenas de lección se
seleccionaron por contenido, generaron como SVG propios y enlazaron por ID. La
hoja [`d02-demostrativos-existencia.png`](../../output/cover-sheets/d02-demostrativos-existencia.png)
se inspeccionó técnicamente: combina los trazos de `中・上・下` con vivienda,
seres animados y objetos; las escenas de lección distinguen posición, existencia,
proximidad y referentes enseñados. `check:covers` confirma 139/180 asignaciones y
41 pendientes justificados. Las cubiertas siguen en vista previa; la inspección
técnica no reemplaza revisión humana lingüística o didáctica.

**D03 (2026-10-20):** una cubierta de unidad y nueve escenas de lección se
seleccionaron por contenido, generaron como SVG propios y enlazaron por ID. La hoja
[`d03-entorno-familia-personas.png`](../../output/cover-sheets/d03-entorno-familia-personas.png)
se inspeccionó en claro/oscuro y en tarjetas/miniaturas; muestra nombre/identidad,
familia, grupos, escuela/ocupación, contacto y pertenencias a partir de contenidos
enseñados en la unidad. La QA de navegador recorrió las tarjetas de nombres,
amistades y pertenencias; las tres siguen bajo requisitos y revisión, sin respuestas
registradas. `check:covers` confirma 149/190 asignaciones y 41 pendientes
justificados. Es inspección técnica; revisión humana lingüística/didáctica y
publicación siguen pendientes.

**D07 (2026-10-20):** se seleccionó y generó una cubierta propia para la unidad y
nueve para las lecciones de desplazamientos, estaciones y compañía. La hoja
[`d07-desplazamientos-estaciones.png`](../../output/cover-sheets/d07-desplazamientos-estaciones.png)
se inspeccionó en claro/oscuro y en tarjetas/miniaturas: los medios de transporte,
mapas, señales, acciones de estación, compañía y viaje corresponden a los IDs de
contenido de cada destino y las composiciones no se repiten. Se añadió el icono
OpenMoji de estación `1F689`; al regenerar, la escena anterior de estación D02
dejó de usar el pictograma genérico de tren. `check:covers` confirma 192/233
asignaciones y 41 pendientes justificados; `check:media` valida los archivos y
procedencias técnicas. Chromium mostró L01, L02, L03, L04 y L06 con gates, sin
respuestas registradas. La inspección es técnica, no aprobación humana; derechos,
adecuación didáctica/lingüística y publicación siguen pendientes.

**D11 (2026-10-20):** se seleccionó y generó una cubierta propia para la unidad y
nueve para las lecciones de invitaciones, acuerdos, ayuda y motivos. La hoja
[`d11-invitaciones-planes-motivos.png`](../../output/cover-sheets/d11-invitaciones-planes-motivos.png)
se inspeccionó en claro/oscuro, a 320×220 y 90×74: cada tarjeta muestra tres
referentes OpenMoji y una selección pertinente de KanjiVG, sin recortes ni
solapamientos visibles. Se incorporaron 17 trazos nuevos fijados por commit y
hash. `check:covers` confirma 233/274 asignaciones; `check:media` valida los
archivos y su procedencia técnica. Chromium mostró L01, L02, L04, L06 y L09 con
gates de borrador/requisitos y sin respuestas. La inspección es técnica; revisión
lingüística/didáctica, permisos y publicación siguen pendientes.

**D12 (2026-10-20):** se seleccionó y generó una cubierta propia para la unidad y
diez escenas para comparación, elección, direcciones y lectura integrada. La hoja
[`d12-comparacion-lectura-integrada.png`](../../output/cover-sheets/d12-comparacion-lectura-integrada.png)
se inspeccionó en claro/oscuro y a 320×220/90×74: las composiciones KanjiVG +
OpenMoji corresponden a los referentes de las tablas y no presentan solapamientos
visibles. `check:covers` valida 244/285 destinos totales; los 41 pendientes siguen
identificados sin asignación de relleno. Chromium muestreó seis lecciones sin
registrar respuestas. La inspección es técnica; revisión lingüística/didáctica,
licencias/publicación y 41 destinos pendientes conservan su estado.
