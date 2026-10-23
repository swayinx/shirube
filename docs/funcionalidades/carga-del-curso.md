# PERF-01 · Índice didáctico ligero y carga de contenido

## C01 — preparación y checks proporcionales (2026-10-23, en curso)

**Contrato implementado:** `npm run prepare:course` posee el orden común de
metadatos, textos, lotes, enseñanza, payloads, shards y CSS Tabler. El pool
editorial se prepara y comprueba una vez en release, porque no lo consume el
arranque de la aplicación. `dev`
y `build` lo consumen; release conserva todas las guardias originales.
`npm run setup:worktree [-- --media-from <checkout>]` instala desde lockfile,
verifica SHA-256 de cada audio disponible y copia solo archivos ausentes o con
hash distinto desde el checkout indicado (por defecto, raíz Git compartida),
y genera el índice curricular ignorado. Los demás derivados viajan en el commit
base; regenerarlos con `prepare:course` cuando cambian sus fuentes. Falla si el
origen no proporciona los hashes declarados.
No sintetiza ni revisa pronunciación, y no copia caches/output ni perfiles.

Vitest conserva sus exclusiones estándar y excluye `output/**`, dist y derivados;
las tres pruebas fuente anteriores permanecen. `npm run check:runtime` ejecuta
las consignas de respuesta y cinco controles existentes de Inicio, actividades,
flujo docente, evidencia e informe con una sola carga SSR. Solo comparte durante
esa ronda de entradas inmutables; generadores, perfiles y perf conservan procesos
aislados. Al terminar se destruyen servidor y caché temporal. Los comandos
focales antiguos siguen funcionando aisladamente. `build:ui` sigue siendo la
compilación integrada de UI con sus guardias; no encadenar manualmente las
guardias que ya incluye.

**Archivos responsables:** `vitest.config.ts`, `package.json`,
`scripts/{prepare-course,setup-worktree,check-runtime,check-script-pipeline}.mjs`,
`scripts/lib/check-server.mjs` y los cinco consumidores de checks. Cambiar el
orden de generación en `prepare-course`; cambiar un check en su script original.
No cambia Session v1, curso ni datos de usuarios.

**Comprobado:** Vitest 3 archivos/23 pruebas, exit 0; los cinco checks compartidos,
exit 0 (log `output/verification/c00-recovery-20261023/check-runtime.log`); prueba
de una carga compartida, cierre de cesión y lectura nueva entre rondas, exit 0
(`node scripts/check-script-pipeline.mjs`). La versión mínima del setup también
pasa desde otro archivo Git limpio: npm ci, 1.407 hashes (1.402 copias) e índice
curricular, sin regenerar payloads/shards;
`output/verification/c01-minimal-clean-setup.log`. T3 tiene registrado
`npm run setup:worktree` para crear nuevos worktrees. Preparación desde archivo Git limpio: `node scripts/setup-worktree.mjs --media-from <raíz>`
exit 0, dependencias por lockfile, 1.407 audios verificados (1.402 copiados),
índice curricular y 496 payloads generados; log `output/verification/c01-clean-setup.log`.
Los scripts de setup/preparación son idénticos entre prueba y raíz; Vitest
se comprueba aparte conservando la configuración y plugin de Vite existentes.
Paridad del build: los 64 comandos anteriores siguen presentes; se añaden
selector de audio, consignas, prueba del pool y Vitest. La paridad de comandos
no equivale a una build ejecutada. El validador focal sigue en comprobación; no se declara C01 cerrada ni mejor perf de producto.


**Corte G2 histórico (2026-10-20):** disposición 1.444/1.444 IDs F–N1
y 160/160 IDs T; el verificador rechaza duplicados, referencias rotas y ciclos.
La ruta separa unidades por nivel, renderiza el nivel abierto y mantiene
“Continuar” con su disponibilidad. `npm run build` y `build:ui` pasan; la entrada
estática mide **69.125/204.800 B gzip**. El benchmark integrado midió **86,7 ms**
combinados (ruta 63,3; Inicio 3,3; repasos 20,1; 10.000 ítems, 1.400 lecciones
y 20.000 intentos); `check:perf` focal midió 114,2 ms. `check:level-shards`
registra N5 como shard mayor en 133.675 B gzip y **202.796 B** de arranque F+N5
(1.116 ítems, 2.783 objetivos, 288 lecciones). Session v1 conserva sus 288
posiciones y los datos históricos. El navegador abrió cinco lecciones F en
vista previa; la unidad N5 inspeccionada mantiene sus prerrequisitos observables.
VOICEVOX local no respondió y el contenido no tiene revisión humana. Vite
conserva los avisos de chunks >500 kB y del import dinámico ineficaz de
`src/course/lesson-payloads/index.json`; no afectan al presupuesto de entrada.
Detalle y límites en [ejecución G2](../plan-maestro/ejecucion-g2.md). La medida
histórica de primera apertura (273.616 B gzip en G0) cubría otro grafo y no se
suma al presupuesto estático.

**G1.1 histórico (2026-10-20):** `level-shards` divide catálogo, enseñanza,
medios y requisitos entre `F`–`N1`; los seis shards se hidratan completos al
importar `course-shards.ts`, antes de `bootstrap()` o `decodeSession()`. La API
de curso sigue síncrona y el ensamblado conserva el orden Session v1. Los mapas
por ID e índices por snapshot dieron 146,2 ms combinados en la medición de cierre.
La ejecución original está documentada en
[G1.1](../plan-maestro/ejecucion-g1.md).

**Corte histórico (2026-10-19, F2-T9 y F2-T8 completadas):** el índice estaba en esquema 6.
El build de cierre de Fase 2 mide **180.292/180.296 bytes gzip**; cumple el
objetivo de no crecer frente a F2-T6 y deja margen de 24.508 al techo de 204.800.
El runtime reconstruye el contrato y enlaza las cuatro portadas D01 al recorrido.
Métricas y cierre quedaron registrados; Fase 3 sigue activa. `build:ui`, validadores
focales y build completo pasan.
Vite mantiene avisos no bloqueantes de chunks >500 kB e import dinámico ineficaz.

**Fase 3, D02 (2026-10-20):** el índice pasa a esquema 7: el valor diferido de
ítems y lecciones se representa con el marcador numérico `1` y se rehidrata como
`payloadLoading: 'deferred'`; el estado `draft` continúa siendo el default. El
índice omite contenido léxico de ítems diferidos y conserva el payload completo,
fuentes, licencias y hashes por lección. `check:lesson-payloads` compara la
proyección rehidratada y el payload con sus fuentes, y conserva el orden/IDs
históricos. `validate-content-batches`, `check:content-batches`,
`check:lesson-payloads`, `build:ui` y `npm run build` pasan; entrada inicial
**204.773/204.800 bytes gzip**, margen de 27. No cambia Session v1. Vite mantiene
los avisos no bloqueantes de chunks grandes e import dinámico ineficaz.

**Auditoría de salida D12 (2026-10-20):** se eliminó la importación estática de
`catalog-index.json` desde `media.ts`; el runtime de medios conserva ahora los
`semantic.itemIds` directos y el generador sigue compactando atribución/licencia.
`check:media`, `check:covers`, `check:lesson-payloads`, typecheck y `build:ui`
pasan. El build raíz termina sus guardias y Vite, pero `check-budget` informa
**301.301/204.800 bytes gzip** (+96.501). El manifiesto incluye `catalog-index`
de 108.618 bytes gzip en el grafo estático porque `catalog-runtime` conserva sus
consumidores síncronos. Este ajuste desacopla medios del índice, pero no resuelve
el techo. Próximo paso: completar la carga por unidad D4 sin reescribir los
contratos síncronos ni cambiar Session v1/IDs.

**Estado histórico (2026-10-19, F2-T4 comprobada):** en esquema 4, `audioRef`
se serializaba solo en las tareas auditivas y no agregaba ranuras `null` a las
demás. `npm run build` completo pasó: **179.553/204.800 bytes gzip**, margen
25.247; conserva los avisos Vite de chunk >500 kB e import dinámico ineficaz.
Las guardias focales, `typecheck:ui` y QA de navegador de audio pasaron; evidencia
y límites en [`ejecucion-f2-t4.md`](../plan-maestro/ejecucion-f2-t4.md).

**Estado histórico (2026-10-19, F2-T1 comprobada):** el índice pasó a esquema 3 y midió
**179.646 bytes gzip / 204.800** en `npm run build` (354 bytes bajo el objetivo
específico de 180.000; 20.274 menos que la línea base). Se conservan los 162 IDs
históricos, tareas de repaso, gates, Session v1 y procedencia/licencia runtime.
Descripción de unidades/lecciones se carga al abrir Inicio o Recorrido. Pasan
`check:lesson-payloads`, `check:media`, `check:course-route` y `typecheck`, además
del build completo. La navegación visual no se pudo comprobar: el preview agotó
dos veces el tiempo de captura y CUA no expuso un navegador; queda pendiente QA
visual con un navegador disponible. Vite mantiene avisos no bloqueantes de chunks
asíncronos >500 kB y de un import dinámico ineficaz.

**Estado (2026-10-18):** F12 conserva seis payloads diferidos y N5.07/.08
conserva nueve. El índice global mantiene ruta, revisión, Session v1 y elegibilidad
síncronas con esquema 2: referencias numéricas y tuplas generadas desde el catálogo,
rehidratadas por `catalog-runtime.ts`. Los requisitos de modalidad de unidad son
metadata generada separada y se solicitan al abrir evidencia de unidad; los gates y
sus fundamentos permanecen completos. Tras N5.05.2–.5 contadores, el build raíz
mide **198.627 bytes gzip / 204.800**, margen **6.173 bytes**; 196.932 bytes
corresponde al corte anterior. Ahorra 10.706 bytes frente a la corrida bloqueada
de 209.333 y queda 5.109 bytes por debajo de N4 (203.736). No cambia el límite,
Session v1 ni los gates; los nuevos IDs son append-only. [Manifiesto, hashes y
logs](../../output/verification/n5-counters-package-20261018/build-manifest.json).

La lectura lazy de payload ausente ahora falla de forma tipada con el ID de
lección; Estudio muestra el error visible en lugar de conservar «Verificando el
contenido…». La comprobación focal verifica el contrato de `undefined`; no altera
Session v1 ni agrega excepciones por lección.

La verificación Chromium se completó en Incognito con una fixture QA aislada:
N5.07.1 y N5.08.1 cargaron por HTTP (200), recorrieron enseñanza y práctica,
registraron un acierto apoyado tras abrir/cerrar Ayuda sin pista y el siguiente
acierto como independiente. La evaluación que antes no pudo importar un módulo
no falló al repetirla con servidor Vite estable; su causa anterior no queda
atribuida. [Reporte Chromium](../../output/playwright/n5-catalog-index-qa-20261018/report.json).
Esto no es aprendizaje humano, revisión editorial ni cierre de N5. Los apartados
siguientes describen el contrato compartido; las cifras anteriores al corte de
índice global son historia de sus corridas y no medición vigente.

En el cierre del 2026-10-18, `build:ui` y `build` salieron 0 con **196.932 bytes
gzip y 7.868 de margen**. El cierre estático suma 96.004 bytes JS de entrada,
28.685 CSS y chunks compartidos, incluido el índice compacto (49.665 gzip). El
chunk diferido de requisitos de unidad mide 2.973 gzip y queda fuera del cierre
inicial de PERF-01. Chromium Incognito abrió `#curso`, mostró las 52 unidades y
la sección de modalidades tras solicitar ese recurso. QA sintético de carga, no
aprendizaje humano ni revisión editorial. [Manifiesto y hashes](../../output/verification/n5-bundle-compaction-20261018/budget-manifest.json) ·
[QA](../../output/playwright/n5-bundle-compaction-20261018/report.json).

## Contrato

La sesión y el gate de publicación consumen un índice síncrono sin importar
párrafos, ejemplos o referencias bibliográficas:

```ts
teachingIndexForLesson(lessonId): TeachingPlanIndex | undefined
teachingPublicationIssuesFromIndex(lessonId): string[]
```

`TeachingPlanIndex` conserva `lessonId`, los IDs de paso y los
`introducedObjectiveIds`, la revisión completa y el resultado local del gate.
El gate se genera desde `teachingPublicationIssues()` después de
`validateTeaching()`: una revisión aprobada no puede ocultar errores del plan;
un borrador bloquea, un repaso conocido devuelve `[]` y una actividad desconocida
devuelve el error de catálogo. `publicationReady` es verdadero solo cuando la
lista de objeciones derivada está vacía.

El ejemplo de consumidor es la sesión: itera `plan.steps`, registra los IDs vistos
y calcula los objetivos presentados sin importar el texto de estudio. El panel
`StudyIntroduction` carga enseñanza completa al abrirse el estudio. La API
síncrona `teachingForLesson()` contiene solo planes eager; N5.07/.08 vive en
`n5-verb-teaching.ts` y payloads, mientras `teaching-index.generated.json`
conserva sus cursores y gates sin párrafos, ejemplos ni fuentes extensas. Los
stubs N5 del catálogo retienen IDs, forma/lectura vacías y revisión; el payload
seleccionado restaura ítem completo antes de práctica.

### Índice global y payload de lección

`scripts/generate-lesson-payloads.mjs` proyecta `src/course/catalog.ts` a
`src/course/lesson-payloads/catalog-index.json` y genera los payloads por ID de
lección. `src/course/catalog-runtime.ts` rehidrata el contrato síncrono consumido
por `route.ts`, `eligibility.ts`, `session.ts`, `reviews.ts`, resúmenes y vistas.
No se mantiene una segunda lista manual. El índice conserva orden/título/objetivos,
IDs de ítem y tarea, `kind`, `mode` y `responseSpec`, prerrequisitos/gates y la
estructura necesaria para ruta y repaso. La Session sigue siendo v1; la ruta
histórica 110 y los bancos de repaso no se reindexan ni migran.

El esquema 3 compactó IDs de ítem, objetivo, lección y unidad como índices a sus
tablas; el esquema 4 conservó esa proyección y añadió `audioRef` solo para tareas
que la declaran. Las tareas sin audio mantienen tuplas de seis posiciones. El
esquema 5 guarda exclusiones del repaso transversal por índice de objetivo; así
puede dejar fuera dimensiones exentas como escucha sin quitar el resto de su
unidad. Todas las referencias usan listas locales a las lecciones y las
unidades derivan sus objetivos desde `unitId`. Los repasos se reconstruyen en el
orden canónico. La guardia compara proyección,
objetivos, tareas, respuestas y payloads con la fuente. Requisitos, notas y
descripciones de unidad/lección se generan en `unit-requirements.runtime.json`;
`loadCourseDescriptions()` las carga para Inicio y Recorrido, y
`loadUnitRequirements()` las solicita al mostrar evidencia. `check:lesson-payloads`
verifica contenido y paridad exacta con el catálogo autoritativo.

El índice omite campos que no se requieren antes de abrir una actividad. Los
datos largos de enseñanza, prompts, estímulos, respuestas aceptadas y contexto,
procedencia o componentes del ítem se cargan del payload SHA-256 de esa lección.
Los valores compactos de tipo/modo/especificación también se derivan en tablas
desde la misma fuente y se reconstruyen en runtime. La
procedencia de ítems para Ajustes se deriva en `catalog-sources.json` y solo se
importa con la vista diferida de Ajustes.

La guardia `check:lesson-payloads` compara cobertura, orden e IDs entre catálogo,
índice y payloads, verifica SHA-256, tareas/respuestas, objetivos/requisitos y
referencias de ítems. `check:content-boundary` evita imports síncronos del catálogo fuente
autoritativo por consumidores runtime. Una carga de ID ausente devuelve
`undefined`; práctica lo convierte en un error visible con `requireLessonPayload`,
igual que ante fallo de hash/módulo, y conserva la sesión. `check:lesson-payloads`
verifica ese caso para evitar carga indefinida.

El esquema 6 añade compactaciones con rehidratación en `catalog-runtime.ts`:
las cuatro razones estándar de prerrequisito usan códigos `-1` a `-4` y vuelven
a su texto exacto; los IDs canónicos de objetivo se derivan de ítem y dimensión;
los IDs de tarea guardan solo su sufijo cuando coinciden con modo/tipo/ítem; y
los defaults opcionales se omiten de las tuplas. Para una portada seleccionada,
el índice omite el `mediaId` redundante cuando coincide con
`cover.reference.thematic.<targetId>` y lo reconstruye desde el destino. Los
IDs personalizados conservan su valor literal. `check:lesson-payloads` verifica
integridad, orden, IDs, hashes y referencias después de rehidratar.

El esquema 8 compacta tareas por objetivo y plantilla de tipo/modo/respuesta,
deriva los IDs canónicos de tarea cuando su prefijo coincide y representa las
aristas por índices a plantillas de modalidad/relación/motivo. Elimina del índice
la copia de `introducedObjectiveIds` y la reconstruye desde los planes de
enseñanza indexados, conserva `form`/`reading` en los ítems y reduce hashes/notas
que el runtime inicial de medios no consulta. `teaching-index.generated.json`
guarda las posiciones de lección y los objetivos introducidos por paso como
índices. La guardia rehidrata los contratos y comprueba el prefijo histórico de
162 IDs por igualdad profunda. `scripts/check-budget.mjs` suma solo la entrada
estática declarada en el manifiesto de Vite; no incluye imports dinámicos. El
bootstrap carga la app de forma asíncrona después del primer estado.

En el mismo esquema, `catalog-index.json` omite la tabla redundante de IDs de ítem
por lección cuando coincide en orden con los ítems de las tareas compactas; el
runtime la reconstruye desde los objetivos de esas tareas. Si hay ítems didácticos
sin tarea, conserva la lista explícita. `check:lesson-payloads` compara ambos
órdenes con el catálogo fuente antes de aceptar el derivado.

Los medios VOICEVOX generados también se proyectan como tuplas con ID,
transcripción, ítems, voz, producción/fecha y ruta. El adaptador reconstruye los
créditos/licencia de cada voz y deja pronunciación `pending`; hashes, propuestas y
notas siguen en `media-catalog.json`. Solo se usa la tupla cuando los metadatos
coinciden con el contrato de generación; otros audios conservan la proyección
completa necesaria.

En G0, antes de `level-shards`, el grafo de primera apertura sumó 273.616 B gzip
(entrada + módulo de app + dependencias estáticas). En G1-A los seis shards y el
manifiesto suman 221.407 B gzip; `check-budget` sigue aplicándose a la entrada
estática, que en el build G1.1 mide 69.144/204.800 B. Son medidas distintas y no
se suman ni se presentan como si una sustituyera la otra.

## Fuente y derivados

`fundamentals-batch.json` sigue siendo la fuente editable completa. El generador
produce cuatro derivados versionados por hash de fuente:

- `fundamentals-batch.runtime.json`: catálogo curricular necesario para Inicio,
  incluyendo tareas, objetivos, unidades y recorrido, sin cuerpos didácticos.
- `fundamentals-batch.teaching.json`: referencias y planes extensos que consume
  `teaching.ts`.
- `teaching-index.generated.json`: resumen de los planes y gate construido al
  cargar `teaching.ts` por Vite SSR y ejecutar su validador real.
- `media-runtime.json`: cubiertas curriculares, medios usados por lecciones
  (incluidos repasos) y candidatos de audio. Los 31 Doodles históricos no
  asignados se conservan en `media-catalog.json`, pero no se empaquetan como
  metadatos de la entrada principal.

El generador primero separa el lote autoritativo y luego carga los módulos con
Vite SSR; así no deriva un índice del plan anterior ni mantiene un segundo
validador de publicación. `fundamentals-batch.ts` solo importa la proyección del
curso. `fundamentals-teaching.ts` resuelve `batchTeachingPlans` y se importa desde
la enseñanza completa. `validateFundamentalsBatch()` verifica la proyección
estructural; referencias, ejemplos y cobertura didáctica se validan en
`validateTeaching()`.

Para N5.07/.08, `n5-verb-teaching.ts` adapta el plan de N5.07 y el builder de
N5.08 materializa la enseñanza completa para el índice/payloads; la enseñanza
compartida no importa esos JSON al entrar. `n5-content.runtime.json` mantiene
los IDs y referencias necesarios en sincronía y omite metadatos de ítems que el
payload aporta al estudiar. El validador de plan no vuelve a asociar fuentes a
ítems stub sin `source`; la guardia N5 y la verificación íntegra del payload
conservan autoría y procedencia completas.

El índice global se genera del catálogo existente, no de nuevos JSON de
contenido. Los stubs retienen `form`, alternativas, lectura y significado que
necesitan vistas y repaso; contextos, fuentes y detalles editoriales diferidos
vienen del payload al estudiar. `catalog-runtime.ts` es el adaptador síncrono; no
reemplace consumidores por acceso parcial a `catalog.ts` ni cambie los gates para
reducir el bundle. Para añadir campos, clasifique primero si el consumidor los
necesita al construir ruta/elegibilidad/revisión o solo al abrir el estudio, y
actualice la paridad del generador y su guardia.

`generate-level-shards.mjs` divide las salidas completas de catálogo, enseñanza,
medios y requisitos entre `level-shards/{F,N5,N4,N3,N2,N1}.json` y escribe el
manifiesto. `course-shards.ts` importa todos esos archivos, comprueba integridad
y reconstruye los arrays en sus índices globales antes de exportar el runtime.
Los shards son derivados completos, no payloads parciales por usuario o nivel.

## Modificación y comprobación

1. Editar planes, fuentes y contenido únicamente en `fundamentals-batch.json` o
   `teaching.ts`, según su propietario.
2. Ejecutar `node scripts/generate-teaching-runtime.mjs` para actualizar las
   proyecciones y el índice. El generador separa las fuentes completas, carga el
   catálogo por Vite SSR y escribe las proyecciones filtradas de runtime.
3. Ejecutar `node scripts/check-teaching-index.mjs`,
   `node scripts/check-fundamentals-batch.mjs`,
   `node scripts/check-course-teaching.mjs` y `npm run typecheck`.
4. El comando `generate-teaching-runtime.mjs --check` detecta derivados ausentes
   o desactualizados comparando el contenido completo esperado, incluidos los
   SHA-256 de las fuentes. El checker confirma que los gates del índice coinciden
con el validador de enseñanza para cada lección.
5. Para cambiar la proyección global, ejecutar `node scripts/generate-lesson-payloads.mjs`,
   `node scripts/generate-teaching-runtime.mjs` y `npm run generate:level-shards`;
   no editar JSON derivados. Después `npm run check:lesson-payloads` (incluye
   payloads y paridad/frescura de shards),
   `npm run check:content-boundary`, `npm run check:course`,
   `npm run check:eligibility`, `npm run check:course-route`,
   `npm run check:reviews`, `npm run check:profiles` y los checks focales de
   tareas/respuestas afectados. Medir la raíz con `npm run build`; `build:ui`
   conserva su guardia de autoría.

## Evidencia y límites

**F2-T9, esquema 6 y portadas enlazadas (2026-10-19):** `npm run build:ui` y
`npm run build` pasan; la entrada inicial mide **180.292/204.800 bytes gzip** y
queda 4 bytes bajo el límite de cierre de Fase 2 (180.296). El índice conserva
los 162 IDs previos y el orden de repasos; `check:course-route` confirma que el
panorama y las tres escenas D01 llegan a sus destinos mediante ID. `check:covers`
verifica 35 SVG y 85 originales; hay 35/163 destinos asignados y 128 pendientes.
El PNG `output/cover-sheets/d01-pilot.png` se inspeccionó a tamaños de unidad y
miniatura con temas claro/oscuro; es revisión técnica, no aprobación didáctica
humana. El checker informa 122 medios, 71 archivos con hash válido, 51 propuestas
pendientes y cero publicables. D01 sigue en borrador y bloqueado por requisitos/
revisión; las cubiertas no cambian esa elegibilidad. Vite conserva sus dos avisos.

**F2-T7, esquema 5 (2026-10-19):** `scripts/generate-lesson-payloads.mjs`
emite `globalReviewExcludedObjectiveIndices`; `src/course/catalog-runtime.ts`
lo rehidrata y reconstruye el repaso global. La fuente sigue siendo el catálogo,
los objetivos revisables y sus modalidades; no se mantienen excepciones por
unidad. Consumidores: catálogo síncrono, elegibilidad y bancos de repaso. La
paridad generada conserva los 162 IDs históricos, Session v1 y el orden de
repasos; no requiere migración de perfiles. Para modificarlo, cambiar política/
fuente responsable y regenerar índice/payloads, luego correr `check:reviews`,
`check:lesson-payloads`, checks focales, `build:ui` y build completo cuando toque
contrato. En el piloto: 562 objetivos, 55 repasos unitarios, 1 global y 1.084
tareas de repaso; QA de tres rutas D01 confirmó los gates de revisión/prerrequisitos.
Las vistas de estudio D01 no habilitaron práctica. Audio: 40 referencias/51
medios `planned`, 0 nuevos disponibles; VOICEVOX local no respondió. La UI no
declara D01 revisado, usable ni publicable. Vite mantiene sus dos avisos arriba.

En `n5-catalog-index-final2-20261018`, tomado el 2026-10-18 a 15:30:59
America/Lima, el cierre inicial fue 202.402 bytes gzip / 200 KiB; log,
`dist.sha256` y `.vite/manifest.json` corresponden a esa misma salida. La reducción
frente a la línea base 212.403 fue de 10.001 bytes. Se conservó el tope de
204.800 bytes; el límite incluye CSS y JavaScript iniciales, no medios ni portadas.
La primera pasada del índice todavía midió 206.008 bytes y excedía 1.208; el
manifiesto de [esa compilación](../../output/verification/n5-catalog-index-budget-retry-20261018/)
localizó el resto de redundancia en strings
repetidas de `kind`/`mode`/`responseSpec` y objetos de ítem dentro de la lección.
Se generaron tablas indexadas y referencias por ID desde la misma fuente, sin
quitar contratos ni respuestas del payload. La optimización final pasó en una
repetición trazable.
La compilación informó un chunk asíncrono mayor a 500 KB y una importación dinámica
inefectiva del índice compartido de payloads; no causaron fallo en esta QA, pero
conviene revisar la segmentación si cambia su grafo.

La QA cubrió una lección representativa por N5.07 y N5.08 en Incognito. Las 23
bases transitivas requeridas se presentaron y recuperaron en Session v1 sintética,
guardada por `saveProfileState`; los 16 gates pasaron en preview y desde sesión
vacía faltaban 15 y 29 bases respectivamente. En UI, Ayuda se abrió/cerró sin
pista; `helpUsed` produjo un acierto apoyado/no independiente y la siguiente
respuesta fue independiente en ambas lecciones. `nomimasu` se convirtió a
`のみます`; el IME físico no estaba disponible. Los checks de perfiles aprobaron;
la exportación de recuperación bruta del perfil QA capturó 5 stores en 152.882
bytes y conserva `validated:false`, por lo que no es un backup importable. El
loader devolvió `undefined` para un ID inexistente; `check:lesson-payloads`
verificó todos los hashes, cobertura y paridad. No se alteró ningún perfil de
alumno. [Reporte Chromium](../../output/playwright/n5-catalog-index-qa-20261018/report.json).

Los checks de enseñanza conservan 16 planes curriculares y cuatro legacy; el
módulo full conserva 20 planes, 28 pasos y 76 ejemplos. El índice generado solo
incluye pasos usados por la sesión y revisión/gate. En una compilación directa
Vite del 15/10, el texto didáctico aparece en el chunk dinámico de
`StudyIntroduction` y está ausente de todos los JS/CSS de entrada. El runtime vigente contiene 47 medios frente a 78 en la fuente. Las grabaciones y portadas siguen siendo archivos; el presupuesto no mide sus bytes ni representa Core Web Vitals. La entrada principal medida pasó de 221,5 a 152,5 KiB gzip tras separar enseñanza, historial, ajustes y la cola visual de repasos, y derivar el CSS utilizado. No se elevó el límite de 200 KiB.

### Medición anterior a F12 (corte histórico)

La implementación de F.03.2 añadió una unidad, una lección y dos tareas al catálogo
(sin nuevo nodo de objetivo). La corrida de integración anterior reportó 200,6 KiB y
se ajustó entonces el tope a 201 KiB; ese umbral no es el vigente. El límite se restauró
a 200 KiB y el build controlado actual mide 205497 bytes gzip (200.6807 KiB), excede
por 697 bytes y termina con código 1. Se mantiene el umbral de 200 KiB. No se encontró
una partición acotada segura del grafo compartido; diferir F12 con import lazy es la
dependencia pendiente para la siguiente integración. La nueva lección comparte el
objetivo existente con su unidad propietaria; guardias focales preservan índices e IDs.
El [log exacto](../../output/verification/f03-2-close-20261018/build.log) conserva la corrida.

La integración F12 posterior difirió los seis payloads y dejó la entrada inicial
en 199,1/200 KiB gzip; el nuevo resultado está en el log F12 enlazado arriba.

La generación exige Node/Vite ya instalados; no incorpora dependencias. Cambiar
la estructura del catálogo requiere regenerar los derivados antes del build.

## CSS de plantilla y componentes por demanda

- Fuente MIT intacta: `prototipo-ui/vendor/tabler-1.6.1.min.css`. Derivado:
  `tabler-used-1.6.1.css`; ambas entradas importan este último.
- `scripts/generate-tabler-css.mjs` usa PurgeCSS para conservar selectores encontrados
  en TS/TSX/JSON/HTML, variantes dinámicas de botones/alertas y estados interactivos.
  No elimina variables, fuentes o keyframes. Conserva atribución MIT.
- Editar los componentes y CSS propios; ejecutar `npm run generate:tabler`.
  `npm run check:tabler` rechaza un derivado desactualizado. Si aparece una clase
  construida dinámicamente, añadir un patrón acotado al safelist y comprobar sus estados.
- `dev`, `build` y `build:ui` regeneran índice/proyecciones/CSS antes de usarlos.
  `check:teaching-index` compara el gate de las 34 actividades con enseñanza completa.
- Historial, Ajustes y resumen de Repasos se cargan desde `learning-history.tsx`,
  `app-settings.tsx` y `review-hub.tsx`; conservar funciones/datos centrales al mover UI.

PurgeCSS 8.0.0 introdujo cuatro avisos altos por la cadena fast-glob/braces. Se
eligió 7.0.2 con override acotado de `postcss-selector-parser` 7.1.6, cuyo aviso
moderado afecta versiones anteriores. `npm audit` final informa cero avisos en
este lockfile; no es una auditoría de seguridad del producto. Fuentes primarias:
[API](https://purgecss.com/api.html),
[safelist](https://purgecss.com/safelisting.html),
[dependencias de 7.0.2](https://github.com/FullHuman/purgecss/blob/v7.0.2/packages/purgecss/package.json),
[aviso del parser](https://github.com/advisories/GHSA-rj75-hqrm-r3gf) y
[aviso de braces](https://github.com/advisories/GHSA-vfj7-8cjw-p6xm).
El override requiere comprobar compatibilidad al actualizar; no ejecutar `audit fix --force`.

Evidencia: CSS original 79 741 → derivado 21 116 bytes gzip. Las propiedades
computadas coincidieron exactamente en 120 estados (seis vistas × cinco tamaños
× cuatro temas) antes del ajuste explícito del espaciado móvil de Repasos.
Resultados completos en `output/playwright/repasos-objetivos/css-antes.json` y
`css-despues.json`; sin desborde horizontal. Esa comparación no cubre todos los
estados interactivos ni otros motores; las preguntas/resultados se verifican aparte.

Builds finales (`build-final.log`, `build-ui-final.log`) finalizaron con código 0
tras el ajuste móvil. Comandos y hashes: [resumen](../../output/playwright/repasos-objetivos/resumen.json).
El servidor de desarrollo 5173 respondió 200 con once portadas cargadas y sin
errores de página; el preview 5175 se usó para comprobación y no es la dirección
de trabajo del usuario.

Corte posterior Mi aprendizaje/Temario/preferencias: ambos builds pasan;
153,5/200 KiB gzip iniciales. Las comprobaciones anteriores de CSS son históricas;
las nuevas vistas/estados tienen [evidencia propia](mi-aprendizaje.md) en
`output/playwright/mi-aprendizaje/`. Se conserva la misma derivación y tope.


## Corte N5 nominal (2026-10-17)

Índice editorial ampliado con fuente/subtemas canónicos y conteo derivado, sin
cuerpos de capítulos en entrada inicial; nuevo lote mantiene proyecciones de
runtime/enseñanza. `build:ui`/`build` y guardia pasaron:180,6/200KiB gzip iniciales.
Editar fuente/generador, no derivados; consumidores conservan `subtopicCount`.
[Metadatos y límites](../plan-curso-final/lote-n5-nominal.md). No es presupuesto
de imágenes/audio ni prueba de todos los dispositivos.


## Freeze de comunicación inicial N5 (2026-10-17)

Auditoría del coordinador al congelar: `build` y `build:ui` terminaron con salida 0
(ejecuciones `exec-772beb0a-f72a-4e63-bfd4-764b218e3650` y
`exec-1fa65879-2147-4fd4-af70-8bde73736d0b` del chat de implementación).
El límite original de 200 KiB y la medición de CSS/JS del cierre estático de entradas
se conservan en `check-budget.mjs`; el líder informa 199,9 KiB. No se recortan
objetivos ni contenido para aprobar. QA de navegador de este freeze sigue en curso.

`generate-teaching-runtime.mjs` deriva las fuentes de ítems de comunicación N5
a `n5-communication-sources.runtime.json` desde su JSON autoritativo; su runtime
inicial omite esas URLs. Enseñanza y `app-settings.tsx` consumen la proyección
diferida. Las fuentes siguen disponibles y el checker compara la proyección
con la autoría; 48 ítems de autoría tienen procedencia no vacía. Los adaptadores
seleccionan propiedades responsables en lugar de propagar metadatos por spread.

`app-settings.css` se carga con la vista diferida de Ajustes; la galería conserva
su importación propia. QA debe comprobar estilo/responsive y enlaces reales al
abrir Ajustes, además del recorrido N5. No afirmar equivalencia visual ni
funcionamiento completo por el presupuesto únicamente.

Para modificar: editar el catálogo dueño/generador o el módulo responsable de
la vista; no editar las proyecciones. Mantener frescura y procedencia completa,
volver a medir tras cambios de carga y ejecutar navegación afectada. La carga
diferida no implica borrar fuentes ni cambiar versiones/IDs de datos anteriores.
[Informe vivo del bloque](../plan-curso-final/bloque-comunicacion-inicial-n5.md).


## G1-B desde C2 · ronda autorizada 2026-10-23 (L)

**Estado vigente:** de58 aprobado por R7 e integrado en main por el coordinador;
G1-B verificado en alcance comprobado, goal de esta ronda completado. El cierre
interrumpido siguiente se conserva como historial, superado por el cierre R7.
[Resultado vigente](#cierre-r7--g1-b-verificado-e-integrado-2026-10-23).

**Plan previo (≤1 página):** autorización expresa «Autorizar otra ronda acotada»;
Sol high/perfil actual, sin agentes ni cambio de modelo, máximo dos candidatos.
Main `44e6970`/producto `0752ca6` se conserva como base documental; importación
exclusiva de `src/` y `scripts/` de `c5c9faa`, 792 archivos idénticos antes de editar,
SHA eligibility `015253c006fe753bf6f52dd19a45f557f6e050cc686678d87e65a531e97ffbd6`.
La revisión previa 669/669 y focales exactos de C2 es antecedente; no integra G1.

**Causa medida actual:** una CPU C2 tras SSR/warmup original, cinco muestras,
mediana instrumentada 170,0 ms, exit 1. `createCourseEvaluationContext` acumula
151,9 ms inclusivos/5 muestras; `evaluatedAttempts` 72,0 y `indexLearningFacts`
69,2 ms. GC 138,1 ms muestreados. El fixture fuerza 300.000 evaluaciones y
100.000 copias adicionales de eventos para repasos en esas cinco muestras;
`flatMap` crea arrays efímeros y `evaluateAttempt` copia el evento completo solo
para leer `outcome`. C1 reducirá esas asignaciones (arrays retornados por `flatMap`, copia de evento y
spread adicional de repaso), manteniendo la misma regla
compartida de reclasificación y el mismo orden/índice/resultado. No cacheará
respuestas ni eventos por identidad. Los requisitos siguen siendo otro coste
medido (148,2 ms inclusivos); C2, si hace falta, exigirá causa correctiva explícita.

**Validez y consumidores:** sesiones, tareas, ítems, revisiones y medios pueden
mutar con igual identidad entre llamadas. Contexto fresco por operación, API
síncrona y JSON completo antes del retorno; identidades compactas solo internas.
Ruta, Inicio, elegibilidad, selector y repasos consumen las mismas proyecciones;
Session v1/legacy/H03/H04/snapshots/append/CAS y formatos no cambian. Audio por
tarea, modos, introducción local, A/B/A, orden/razones/conteos/colas/Siguiente
práctico intactos. Para modificar: editar únicamente el dueño algorítmico,
conservar una regla compartida y comprobar sus consumidores con guardias existentes.

**Criterios:** tras cada candidato, 669 JSON completos contra C2, focales Sol,
mutaciones anidadas/catálogo/medios/revisión, copias/accesos/sesiones/eager y
`typecheck`; `check:perf` original una sola vez por hash (10k/1400/20k, warmup,
5 muestras, ≤150 ms; orientativo 120). Solo con puerta focal verde, `npm run build`
íntegro una vez por candidato; su perf es gate necesario. Fallo de build cuenta
como candidato fallido. Dos fallos o bloqueo ejecutable irrecuperable → goal
pausada, evidencia y commit; sin tercer parche ni rerun por variación.

**Preparación/evidencia:** `/tmp/shirube-g1b-20261023-e2f79602/`, dependencias y
cachés privadas, logs persistentes con comando/hash de cada archivo/árbol/exit real.
1397 OGG copiados íntegros del raíz; 1677 disponibles verificados por SHA/existencia,
cero discrepancias. Preflight inicial falló antes de SSR por nombre de carpeta
de dependencias; corregido sin instalación ni captura CPU adicional. No afecta
a datos previos ni políticas/guardia/fixture. Sin integración, cierre global o
nueva producción; el coordinador hará otra revisión independiente del commit final.


**C1 fallido:** árbol fuente `fb12ab26ff989d71108364789f26d2773801e0d603a7c9f17e46bb016e0f6459`;
669 JSON, focal Sol, extra, 8 casos adicionales y typecheck exit 0. Guardia original
única exit 1: mediana **156,2 ms** (ruta 63,9 / Inicio 28,6 / repasos 63,7),
totales 202,3 / 169,5 / 156,2 / 152,9 / 154,4. Sin build: puerta focal fallida.
No se repite. `c1-{parity,focal,extra,independent,typecheck,perf}.{log,meta.json,exit}`.

**Plan C2, último candidato:** C1 no elimina los objetos intermedios de requisitos
ni los arrays de diagnósticos editoriales descartados. La CPU actual de la base
sitúa 148,2 ms inclusivos en requisitos/49,2 en identidades y 56,2 en
`publicationBlocked` (cinco muestras, no sumar costes anidados). Sustituir los
descriptores internos por IDs numéricos con signo que conserva la relación de
introducción; materializar/copiar los tres campos públicos como antes. Para un
objetivo no publicado, el resultado booleano editorial ya es bloqueado: evitar
construir diagnósticos que el consumidor descarta, conservando la comprobación
completa para publicados. Son eliminaciones de asignaciones en esos cuellos
medidos; no cambian políticas, motivos, acceso ni formatos. Mismos criterios;
primer fallo del segundo candidato → registro, commit y pausa definitiva de ronda.


### Cierre interrumpido y recuperación · 2026-10-23 15:44 UTC

**Histórico, superado por R7 y la integración del coordinador; no es el estado vigente.**

**Estado en aquel cierre: pausado; entonces objetivo no logrado. Dos candidatos usados, sin tercero.** C1 falló
la única guardia focal (156,2 ms, exit 1). C2 pasó la única focal (144,5 ms:
ruta 60,0 / Inicio 29,2 / repasos 55,3; margen 5,5 ms, exit 0). Ambos candidatos
habían terminado 669 comparaciones JSON completas contra C2, focal Sol, mutaciones
anidadas/catálogo/medios/revisión, 8 JSON adicionales y typecheck en exit 0.
Son resultados observados por el implementador antes de la interrupción, no una
revisión independiente nueva ni garantía de estabilidad. No se repitieron pruebas.

Se lanzó **una sola vez** `npm run build`, mediante `run.py c2-build npm run build`;
sesión de ejecución `35023`. Último log leído: guardias N5 completadas y entrada
a `check:eligibility`; no se observó entonces salida final del build. Tras la
interrupción, el usuario pidió recuperar únicamente proceso/log/exit existentes.
En el entorno reanudado no aparece el proceso; `write_stdin` devuelve exactamente
`Unknown process id 35023`. El directorio `/tmp/shirube-g1b-20261023-e2f79602/`
no existe/accede ahora; la búsqueda acotada en `/tmp` y `output/` tampoco recupera
`c2-build.{log,exit,meta.json}`. **Exit integral desconocido, no sustituido por 0
ni por 1.** Tampoco hay resultado recuperable de perf integrado, Vite o budget.
Los logs/CPU/manifiestos/focales nombrados arriba son referencias históricas de
esta ejecución, ahora no accesibles; no se reconstruyeron como si fueran originales.
No se infiere un fallo técnico del candidato a partir de esta pérdida de resultado.

La identidad sí se recuperó desde los archivos: 792 SHA-256 recalculados, árbol
fuente `5d345f42440a5c75948d78371dbef7d3655f39495dc9b91a7b145cfced099a40`,
exactamente igual al registrado en focales/perf/build C2 antes de interrumpirse.
Algoritmo del manifiesto: `git ls-files src scripts`, SHA-256 por contenido;
SHA-256 de `json.dumps(hashes, sort_keys=True).encode()` (Python, defaults).
`eligibility.ts`: `a19ab8921d0609b8723589f735d5c312eead3013b39a8e116456befc53be6d62`;
`session.ts`: `c8f46be59d38fec13990cc40c2568ecf11d049431dfe0929739c1a3c7bb70513`.
Guardia original: `73e33b78f72407a3ca2c1d8c85616a54d3575e82b252ec880a18413461a087b4`.
Comparación byte a byte contra `c5c9faa`: solo esos dos módulos difieren entre
los 792 archivos; profile-store/datos/generadores/políticas/guardia sin cambios.
La recuperación no modificó runtime. Los enlaces privados de dependencias en
`node_modules/` apuntan al directorio temporal ausente; no se repararon ni instalaron.

Se aplica la parada expresa por resultado no recuperable: sin reinicio, build
adicional, rerun focal ni tercer parche. La navegación prevista no se realizó:
solo se había abierto una pestaña propia de incógnito vacía, sin cargar la app
ni usar perfiles reales; dependía de recuperar build verde. En aquel cierre, goal existente
`01a16923-3483-7280-9bb1-932b6fc1ee31` devuelto por `get_goal` como `paused`,
sin presupuesto de tokens; no se crea otro ni se declara logrado. El goal previo
pausado sigue siendo antecedente. Siguiente acción del coordinador: nueva tarea
de revisión independiente del commit y decisión sobre la evidencia integral
faltante, sin integración ni ratificación G0–G3/G4/D05–D08/producción.


### Cierre R7 · G1-B verificado e integrado (2026-10-23)

**Resultado vigente:** R7 aprobó exclusivamente `de58c8545b9e6bf912a68e2f12bbb553fcdb2d8f`
en alcance G1-B; el coordinador verificó esa evidencia y después integró main por
fast-forward a de58, incluidos paquete 2b y G1-B. R7 no ejecutó la integración.
Este cierre documental no integra nada en el raíz ni añade candidatos: fueron dos.
El goal de esta ronda `01a16923-3483-7280-9bb1-932b6fc1ee31` queda completado
por los criterios, commit de producto y evidencia externa exacta; la misión F–N1
y el goal previo pausado conservan sus estados. Runtime/tests no se modifican.

**Evidencia independiente persistente:** [resultado R7](/home/chris/.t3/worktrees/shirube/t3-f7f8f213/output/verification/g1b-de58-review/r7-result.json),
[build R7](/home/chris/.t3/worktrees/shirube/t3-f7f8f213/output/verification/g1b-de58-review/r7-build.log) y [manifiesto posterior](/home/chris/.t3/worktrees/shirube/t3-f7f8f213/output/verification/g1b-de58-review/r7-manifest-after.json).
792 archivos fuente/script, SHA-256
`5d345f42440a5c75948d78371dbef7d3655f39495dc9b91a7b145cfced099a40`,
idénticos antes/después; 1931 versionados intactos en candidato y sandbox.
Revisión de código exit 0; 43 comparaciones completas y focales exit 0 cubren
H03, revisión/legacy, mutaciones anidadas con identidad estable de sesión/catálogo/
medios/revisión, modos, introducción local, audio por tarea, A/B/A, copias y eager
sin getters/proxies. Sin caché obsoleta ni freeze del caller en alcance probado.

**Procedencia de paridad:** R7 auditó con exit 0 los 669 registros reconstruidos
R6: 496 paquetes de lección, 150 de tarea, 15 de proyecciones y 8 arrays de intentos;
JSON completos, 319.204.085 bytes por lado. **No se reejecutaron en R7** ni se
recuperó la distribución original perdida del worker. El comando original R6
terminó exit 1 por `RangeError` al exportar el JSON gigante después de comparar;
esa salida y sus artefactos se preservan, no se presentan como exit 0 original
ni como fallo de producto. R7 reutiliza esa evidencia con procedencia auditada.

**Build R7:** `npm run build` real, único y en primer plano, exit 0; typecheck,
Vite y budget exit 0. Guardia original intacta (10.000 ítems/1.400 lecciones/
20.000 intentos, warmup y 5 muestras): ruta 59,3 + Inicio 24,6 + repasos 60,0 =
**143,9 ms**, margen **6,1 ms**. Bundle inicial **69.126/204.800 bytes gzip**,
margen 135.674; no incluye ilustraciones/medios. Log SHA-256
`f54f892aa0ee717fe1cbd4a298a7d0893b2be4e6cbccb72472cf9784066cba7f`.
El build interrumpido del implementador conserva exit desconocido; R7 aporta
una ejecución externa exacta nueva, sin inventar ni reemplazar el resultado perdido.

**Navegación R7:** Inicio/Recorrido y reanudación legacy 288:1 (`安全`), borrador y
ayuda conservados tras recarga, 0 intentos antes/después, sin errores de página/
consola, contexto temporal propio sin perfiles reales. T3 agotó dos capturas;
fallback Playwright en primer plano, fallos de preparación y originales preservados.
No se repite navegación en este cierre. Las guardias integradas de actividades,
repaso y perfiles comprobaron 432/81/20.922, cursores 288/1988, 20k, snapshots,
prefijo inmutable, fallback de rama externa, CAS, backup y aislamiento en su alcance.

**Límites:** una pasada no acredita estabilidad temporal. Persisten warnings Vite
por chunks >500 kB e import dinámico ineficaz. Sin revisión humana lingüística/
pronunciación ni uso real acreditados. G0–G3 compuestos sin ratificar, G4 NO
APROBABLE; D05–D08/producción bloqueados. Usable/denominadores/densidad pendientes.
Siguiente según matriz: paquete 3 / AG-G1-J1, condicionado a ratificar previamente G1.1 (AG-G1-11, dependencias A1/A2/A3/B/C/F); AG-G1-J2 depende de J1. No se inicia.
Este cierre comprueba solo whitelist documental, enlaces, diff y equivalencia de
`src/`, `scripts/`, `package*` y `prototipo-ui/` contra de58; no ejecuta producto.

### C01 — API focal integrada; arranque aún pendiente

`validateContentBatchSet` acepta `selectedFiles` opcional; los consumidores
integrales conservan la llamada anterior. Estructura y reglas de filas se
comprueban solo en la selección, con IDs/orden/grafo globales. El CLI emite
siempre JSON ilegible (también fuera del dominio pedido). Ciclos cruzados y
ciclos enteramente externos aguas arriba siguen bloqueando la fila dependiente.
Fixture aguas arriba falló antes del fix (`c01-upstream-cycle-red.log`) y pasó
después (`c01-focal-integrated.log`); no se inventa aceptación por agotar rondas.
La pasada integral del hijo: 28 dominios, exit 0; build UI integrada posterior
exit 0.

Medición focal integrada: 24,47 s, exit 0. No demuestra mejora temporal: todavía
se reconstruye `catalog.ts` para extraer el baseline; además hubo solapamiento
parcial con lectura de guardias UI, por lo que no se usa como benchmark limpio.
La siguiente corrección es un índice baseline con hashes de entradas y rechazo
de obsolescencia; no un catálogo parcial para Session v1. C01 permanece abierta.

### C01 cerrada — baseline verificado sin reconstrucción focal

El CLI carga `src/content/validation-catalog.generated.json` y valida sus hashes
antes de usarlo; solo `generate-validation-catalog.mjs` reconstruye el catálogo
fuente. El helper comparte exactamente la extracción baseline anterior (IDs
generados excluidos y soporte kana enseñado); no cambia Session v1. El índice
registra todos los `.ts`/`.json` de la raíz de `src/course`, el índice curricular
y sus dos scripts dueños. Un cambio/agregado/eliminación de entrada invalida
el índice con diagnóstico; las tablas de lote se indexan en vivo y sus ediciones
no invalidan el baseline. No son fuente ni checksum los perfiles del usuario.

`npm run generate:validation-catalog` se ejecuta al final de `prepare:course`,
después de generar las demás entradas. `npm run check:validation-catalog`
reconstruye y compara sin escribir: usar al cambiar el extractor, sin encadenarlo
tras una generación idéntica. El índice viaja en Git; setup de worktree solo
regenera el índice curricular ignorado y verifica/copia medios.

Hijo: focal 0,946 s exit 0; rechazo de obsolescencia, edición de tabla y JSON roto
comprobados. Raíz: generación exit 0 y focal con todas las fixtures exit 0
(`output/verification/c01-focal-indexed-root.json`). La medida es del CLI, no del
rendimiento de producto A13. UI y tablas no cambiaron desde la build integrada
exit 0; se conserva esa evidencia y no se repite su compilación.
