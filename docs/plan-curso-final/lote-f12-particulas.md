# F.12.1–.3: usos escritos de は, へ y を

**Estado: INTEGRADO EN RAÍZ, DRAFT/PREVIEW (2026-10-18).** Tres lecciones y tres
repasos unitarios con payload diferido; no suma aprendizaje humano ni aprobación
lingüística, derechos, medios seleccionados o publicación.

Los párrafos de preparación previos registran el corte 2026-10-17. El batch raíz
ahora declara requisitos concretos de kana; eligibilidad automatizada no equivale
a revisión lingüística o validación humana de esos requisitos.

**Ajustes tras revisión técnica (2026-10-17):** F.12.2 quedó formulada como
recuperación ortográfica del modelo leído «e»; se documenta que に puede ser
natural para destino, pero queda fuera de esta tarea. La guardia liga respuestas
aceptadas a `item.form` y comprueba directamente que las respuestas de F.12.2 no
incluyan に. Los prerrequisitos
vacíos se declaran provisionales; se corrigieron el ancla editorial, el alcance
de はな y la atribución de fuentes. Guardia local y validación JSON/enlaces: código
0. Sin integración ni cobertura acreditadas.

## Alcance y decisión

Prepara una tarea escrita independiente por cada contraste F.12.1–.3, ligada a
enseñanza explícita. La tarea pide completar la partícula visible en un ejemplo
N5 citado y excluye expresamente la omisión. No se acredita F.12 por elipsis,
por la mera presencia de una frase o porque un evaluador tolere formas distintas.
No se introducen excepciones en el evaluador ni se atribuye pronunciación a una
respuesta escrita.

| ID | Uso enseñado y recuperado | Contexto citado | Límite |
|---|---|---|---|
| F.12.1 | は como tema: escritura は, lectura wa | わたしはマルシアです; fuente interna `source.f12.n5-communication` | El objetivo recupera grafía en frase explícita; no cubre elipsis ni todo は/が. El contraste はな es F.12.4 y queda fuera de enseñanza/evaluación de este lote. |
| F.12.2 | へ direccional: grafía へ, lectura e | 駅へ行きます; `source.f12.n5-temario` / N5.09.2 | Es recuperación ortográfica del modelo, no elección semántica. に también puede ser natural para indicar destino, pero no corresponde a esta recuperación y no se acepta ni se enseña aquí. No cubre へ dentro de palabra. |
| F.12.3 | を de objeto: escritura を, realización generalmente o | 本を読みます; `source.f12.n5-temario` / N5.09.1 | Recuperación de grafía; no evalúa sonido ni todos los objetos/verbos. |

Las tres tareas usan `short-answer`, respuesta hiragana por teclado, modalidad
independiente y un único kana aceptado. Los ejemplos y contextos se atribuyen al
temario o al lote N5 preexistente; no se copian recursos externos. Su aparición en
el índice editorial no acredita que esas partes N5 estén implementadas ni que
sus lexemas estén habilitados para cada perfil. Hasta validar esos requisitos,
no se crean tareas de producción comunicativa con léxico adicional. Las listas
`prerequisites` vacías son provisionales: los prerrequisitos de kana y léxico se
calcularán al integrar; no afirman elegibilidad ni disponibilidad.

## Contrato y datos

Fuente editable: [`src/course/f12-particles-batch.json`](../../src/course/f12-particles-batch.json),
schema 1, `draft`. IDs estables reservados con prefijo `pattern.f12`,
`obj.pattern.f12`, `batch.f12`, `ud.fund.f12` y `part.f12`. Cada entidad declara
fuentes, licencia de autoría propia o revisión pendiente. `supportItemIds` queda
vacío para no depender de ítems no verificados. Un objetivo `reading` mide
recuperación de grafía por escrito; las capacidades de lectura oral, escucha,
trazo y habla quedan sin acreditar.

Las tres portadas de unidad y parte tienen estado `pending-selection`, con una
descripción del contenido que el arte deberá representar. No hay imagen asignada.
La atribución textual de un ejemplo editorial no autoriza a reproducir su página
ni medios.

Guardia local: `node scripts/check-f12-particles-batch.mjs`. Solo lee el JSON
asignado y comprueba JSON/IDs únicos, referencias, estados draft, enlaces entre
ítems/objetivos/tareas/enseñanza/unidades, tarea independiente por lección,
kana aceptados iguales a la grafía del ítem, grafías permitidas derivadas de los
ítems del lote, ausencia de variantes duplicadas, rechazo de に en F.12.2,
exclusión expresa de omisión y portadas
pendientes. No valida semántica japonesa,
requisitos reales, catálogo, adaptación, elegibilidad ni UI.

## Fuentes y límites de evidencia

- `temario-01-fundamentos.md#F-12`: descriptores y distinción de lectura
  frente a escritura para las tres grafías.
- `temario-02-n5-n4.md#N5-09`: ejemplos curriculares 本を読みます,
  駅へ行きます y 学校に行きます. Son referencias del temario del proyecto, no prueba de cobertura
  N5 integrada ni norma JLPT.
- `src/course/n5-communication-batch.json`, `source.f12.n5-communication`:
  ejemplo わたしはマルシアです. El contraste はな que también aparece allí
  corresponde a F.12.4 y no se enseña ni evalúa en este lote.
- `flujo-estudio-multimedia-y-evaluacion.md`: principios generales de conservar
  la partícula requerida y no inferir equivalencia desde similitud textual; no
  se atribuye a ese documento una frase japonesa exacta usada como ejemplo aquí.

No se hizo investigación externa en este encargo; no se atribuyen licencias ni
dictámenes de fuentes externas. El archivo de temario da ejemplos, pero falta
contrastar sus requisitos léxicos y progresión en fuentes primarias antes de
abrir usos comunicativos más amplios. La ficha permanece draft, con revisión
lingüística, variantes naturales y elegibilidad pendientes.

## Integración en raíz y evidencia de cierre técnico (2026-10-18)

La integración se hizo por contrato en raíz, evitando copiar sin reconciliar
catálogo, enseñanza, planes de portada, índice generado, documentación o UI.
`src/course/f12-particles-batch.json` quedó como fuente para
`scripts/generate-teaching-runtime.mjs`; se añadieron el adaptador
`src/course/f12-particles-batch.ts` y la enseñanza
`src/course/f12-particles-teaching.ts`; el generador proyecta los datos para
`src/course/catalog.ts`; requisitos/gates se validan desde las fuentes actuales;
`package.json` incluye guardias e integración de checks. Proyecciones no se
editaron a mano.

Los checks focales/globales, ambos typechecks y `npm run build:ui`/`npm run build`
pasaron en el corte F12 anterior, que midió 199,1/200 KiB gzip. La build raíz vigente
de esta entrega, ya con el paquete N5, mide 199,0/200 KiB gzip ([log actual](../../output/verification/n5-communication-package-20261018/build.log)). Catálogo final deduplicado: 267
ítems, 379 objetivos, 1354 tareas, 131 lecciones, 48 unidades, 59 partes; 943
aristas válidas, sin ciclos, 884 IDs únicos. Prefijo histórico 110/216/296, IDs
K/`こ`, N2/N5 y Session v1 preservados. La frontera excluye contenido F12 de
imports eager; seis payloads y siete archivos comprueban SHA-256.

Chromium Incognito confirmó F.12.1 y su tarea escrita; una respuesta con pista se
registró como asistida, otra en segunda ronda sin ayuda como independiente; la
presentación y los intentos persistieron tras reload. Un fixture aportó 36 eventos
sintéticos de gate. Desde Repasos, la cola mixta de 22 tareas incluía el ID F12
estable; el payload hidratado confirmó tarea/objetivo/ítem. Esto valida flujo y
contrato, no aprendizaje humano ni recorridos de prerrequisitos. No se probó un
fallo de hash en UI ni se recorrieron F.12.2/.3. [Reporte y captura](../../output/playwright/f12/root-integration-20261018/qa.json) · [log histórico F12](../../output/verification/f12-reconcile-20261018/build.log) · [build vigente de esta entrega](../../output/verification/n5-communication-package-20261018/build.log).

Siguiente: cotejo lingüístico y de requisitos, revisión de fuentes/derechos,
selección de portadas propias con contenido enseñado, revisión de medios y
preparación de aprobación/publicación. Las portadas siguen `pending-selection`;
no se asignaron imágenes genéricas.
