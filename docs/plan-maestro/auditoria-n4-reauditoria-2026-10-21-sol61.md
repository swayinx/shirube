# Reauditoría R-CONTENIDO N4 — Codex GPT-6.1-Sol

**Bloqueo de cierre: el HEAD compartido cambió de `5236b81` a `126c3a6f2de3b4eb79d88c278f29abb3376258b6` durante el encargo.** La comprobación final del comando reproducible se detuvo con `Error: HEAD distinto: detener auditoría`. No se auditó ese nuevo corte y este informe no puede presentarse como auditoría del HEAD actual. Se conservan abajo los 70 juicios ya obtenidos exclusivamente de los blobs de `5236b81`.

**Resultado exclusivo del corte 5236b81: 7/70 filas graves (10,0 %); la muestra no satisface el límite de ≤5 % (máximo 3/70).** Son **2 errores lingüísticos** y **5 defectos de atribución de recuperación independiente**. Corregir estos últimos también importa: leer/transcribir una construcción entregada no demuestra recuperarla.

- Fecha: 2026-10-21, America/Lima. Auditoría directa de Codex GPT-6.1-Sol como sustituto explícitamente solicitado de Argon; no se ha ejecutado Argon ni consulta nativa.
- Corte: **`5236b81b608c228f5e04568e0d766f310ddf4733`**, comprobado al inicio y fijado para todas las tablas mediante blobs Git.
- Alcance: **M, auditoría docente de solo lectura de un nivel**. Única entrega: este archivo. Sin cambios de tablas, generados, scripts, estado o historial; sin regeneraciones, builds, navegación ni registro de intentos. No se crea un commit para desplazar el HEAD compartido durante esta revisión.
- Protocolo: [R-CONTENIDO](prompts-goal-luna.md#r-contenido--argon-auditoría-de-muestra-de-un-nivel-solo-lectura), [calidad §4](plan-final-curso-completo.md#4-calidad-sin-hablante-nativo) y [muestra anterior](auditoria-n4-reauditoria-2026-10-21.md). Etapa G3: este informe no abre G4 ni acredita las demás salidas de G3.
- **No acredita contenido `revisado` ni `usado`**. La revisión externa de IA no sustituye revisión humana nativa. Las tablas auditadas conservan `review.status: draft`.

## 1. Corte, método y reproducción

Se revisaron las fuentes dueñas vigentes del commit, sus ejemplos, consignas, respuestas declaradas y referencias de prerrequisito. Las afirmaciones del brief y del informe anterior se tomaron como hipótesis; no como evidencia de que el defecto persista. Se consultó el contrato real de proyección/entrada/corrección para L30 y las tareas de gramática/escucha.

**Concurrencia:** al inicio había cambios ajenos en documentación. Durante la lectura apareció además una edición sin commit de `src/content/texts/n4-d01-normas-peticiones.json`: en T03 cambiaba `かくにん` por `確かめ` en dos transcripciones, sin cambiar `audioText`. Esa edición **no forma parte de 5236b81** y no se incorpora al juicio T03 ni al porcentaje. La selección completa se reextrajo de los blobs del corte y se comparó con la primera lectura: solo T03 difería. No se revirtió ningún trabajo ajeno.

Muestreo idéntico al anterior: semilla **20261022**, PRNG **mulberry32**, Fisher–Yates completo, selección ordenada por índice original. Un único estado del PRNG, sin reiniciarlo: por archivo/dominio ordenado D01–D12, primero 3 lemas y después 2 patrones; finalmente 10 textos del conjunto de pasajes concatenado por archivo e índice. Los textos **no** se estratifican de nuevo por dominio: salen D01–D07, como en la muestra anterior. Resultado: **36 + 24 + 10 = 70**; cada ID se coteja con su etiqueta L/G/T anterior.

Los índices son de base cero: `entries[i]`, `patterns[i]`, `passages[i]`. Los enlaces de las tablas dan archivo y línea del corte; el ID y el índice son la referencia estable si el árbol compartido cambia después.

### Comando reproducible de selección y cálculos

Se usa `git show` para fijar el contenido, en lugar de leer un árbol modificable durante la auditoría; el algoritmo y el orden de consumo aleatorio son los originales. El comando solo lee y escribe su salida estándar. Se detiene si HEAD cambia.

```bash
node <<'NODE'
const fs = require('fs'), cp = require('child_process'), crypto = require('crypto');
const cut = '5236b81b608c228f5e04568e0d766f310ddf4733';
const git = (...args) => cp.execFileSync('git', args, {
  encoding: 'utf8', maxBuffer: 32 * 1024 * 1024
});
if (git('rev-parse', 'HEAD').trim() !== cut) throw Error('HEAD distinto: detener auditoría');
const read = file => git('show', cut + ':' + file);
const files = kind => git('ls-tree', '-r', '--name-only', cut,
  'src/content/' + kind).trim().split('\n')
  .filter(f => f.split('/').pop().startsWith('n4-')).sort();
function mulberry32(a) {
  return () => {
    let t = a += 0x6D2B79F5;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
function pickN(arr, n, rng) {
  const copy = arr.map((item, idx) => ({ item, idx }));
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy.slice(0, n).sort((a, b) => a.idx - b.idx);
}
const rng = mulberry32(20261022);
const lf = files('lexicon'), gf = files('grammar'), tf = files('texts');
const rows = [], count = {L: 0, G: 0, T: 0};
function emit(kind, file, idx, item) {
  const label = kind + String(++count[kind]).padStart(2, '0');
  rows.push({label, file, idx, id: item.id});
  console.log(label, file + '#' + idx, item.id);
}
for (let d = 0; d < 12; d++) {
  for (const x of pickN(JSON.parse(read(lf[d])).entries, 3, rng))
    emit('L', lf[d], x.idx, x.item);
  for (const x of pickN(JSON.parse(read(gf[d])).patterns, 2, rng))
    emit('G', gf[d], x.idx, x.item);
}
const all = [];
for (const file of tf) JSON.parse(read(file)).passages.forEach((item, idx) =>
  all.push({file, idx, item}));
for (const x of pickN(all, 10, rng))
  emit('T', x.item.file, x.item.idx, x.item.item);
const prior = fs.readFileSync(
  'docs/plan-maestro/auditoria-n4-reauditoria-2026-10-21.md', 'utf8');
const oldRows = new Map(prior.split('\n').filter(l => /^\| [LGT]\d{2} \|/.test(l))
  .map(l => [l.split('|')[1].trim(), l]));
if (rows.length !== 70 || oldRows.size !== 70 ||
    rows.some(r => !oldRows.get(r.label)?.includes(r.id))) throw Error('Muestra distinta');
const sourceFiles = [...lf, ...gf, ...tf].sort();
const sourceManifest = sourceFiles.map(f => f + ' ' +
  crypto.createHash('sha256').update(read(f)).digest('hex')).join('\n') + '\n';
console.log('SHA256_MANIFIESTO_36',
  crypto.createHash('sha256').update(sourceManifest).digest('hex'));
const lexPaths = git('ls-tree', '-r', '--name-only', cut,
  'src/content/lexicon').trim().split('\n').filter(f => f.endsWith('.json'));
const lex = lexPaths.flatMap(f => (JSON.parse(read(f)).entries || [])
  .map(e => ({...e, file: f})));
const n4 = lex.filter(e => e.level === 'N4'), n5 = lex.filter(e => e.level === 'N5');
const matches = n4.filter(e => n5.some(b => b.lemma === e.lemma && b.reading === e.reading));
const first3 = n4.filter(e => /\/n4-d0[123]-/.test(e.file) && /\p{Script=Han}/u.test(e.lemma));
const missing = first3.filter(e => [...e.lemma].filter(c => /\p{Script=Han}/u.test(c))
  .some(c => !e.kanji.some(k => k.char === c && k.role === 'recognition' && k.readingInWord)));
console.log(JSON.stringify({sample: count, exactPriorIds: rows.length, lexiconN4: n4.length,
  overlaps: matches.length, aliases: matches.filter(e => e.reusesCanonicalItemId).length,
  own: matches.filter(e => !e.reusesCanonicalItemId).length,
  kanjiRowsD01D03: first3.length, missingRecognitionOrReading: missing.length}));
NODE
```

La extracción de blobs realizada mientras HEAD era 5236b81 produjo L=36, G=24, T=10; el cotejo de las tablas de ambos informes da **70/70 IDs coincidentes**. La ejecución final del comando completo mostrado arriba **no llegó a la selección**: detectó el cambio de HEAD y se detuvo. El manifiesto se calculó antes del cambio: 36 tablas, cada línea `ruta SHA256(blob)` ordenada por ruta, terminada en LF; SHA-256 del conjunto:

`8cd64dcc2b4c40a0fdcab4248d11f9981090e1719a2281a25b30fb49e29d398c`

Cálculos adicionales de ese mismo comando: **744 filas N4**, **148 coincidencias exactas de lema+lectura N4–N5**, de las cuales **9 aliases y 139 propias**; **180 filas con kanji en D01–D03, 0 con un carácter Han sin reconocimiento/lectura declarados**. Este último cálculo comprueba presencia y rol, no demuestra que todas las divisiones sean lingüísticamente correctas.

## 2. Criterio y resultados

Cada fila recibe la **máxima gravedad observada**, aunque contenga varios problemas:

- **Grave:** lectura/regla/sentido de enseñanza incorrectos, clave que reproduce un error lingüístico, consigna cerrada irresoluble por información ausente, o recuperación atribuida a estructura independiente cuando el estímulo entrega ya la construcción resuelta. Este último criterio aplica el invariante de que las pistas/modelos no cuentan como recuperación independiente.
- **Moderado:** ambigüedad acotable de consigna/clave, desajuste de glosa y ejemplo, explicación insuficiente o atribución de agente que puede inducir un fallo sin volver globalmente incorrecta la fila.
- **Leve:** redacción, delimitación de referente o precisión editorial. Una preferencia estilística o una variante de partícula posible no se eleva a error grave sin evidencia.
- **Ninguno:** no se identificó un error concreto en lo inspeccionado. No equivale a aprobación nativa.

Las cadenas presentadas como aceptadas proceden exclusivamente de las tablas o de su proyección real. Las correcciones son **propuestas pendientes**, no nuevas respuestas que se afirme que el sistema acepta. Los `modelAnswer` de lectura abierta son referencias y rúbricas, no claves de coincidencia literal. No se exige admitir toda paráfrasis imaginable; cuando hay una clave acotada, la consigna debe delimitar la forma que pretende evaluar.

| Subconjunto | Filas | Graves | Moderadas | Leves | Sin hallazgo | Graves / filas |
|---|---:|---:|---:|---:|---:|---:|
| Léxico | 36 | 0 | 2 | 2 | 32 | 0,0 % |
| Gramática | 24 | 7 | 8 | 1 | 8 | 29,2 % |
| Textos | 10 | 0 | 2 | 3 | 5 | 0,0 % |
| **Total** | **70** | **7** | **12** | **6** | **45** | **10,0 %** |

El desglose de las siete graves es **G16/G19: 2 lingüísticas (2,9 % del total)** y **G01/G04/G06/G14/G24: 5 de evidencia pedagógica (7,1 %)**. Contar solo las dos lingüísticas daría 2/70; **esa cuenta excluye un criterio obligatorio de independencia y no es el resultado aplicado al gate**. No se atribuyen errores graves al mero hecho de que un audio esté `planned`, al uso de kanji en lectura ni a una transformación cuya conjugación todavía deba realizar el alumno.

| Dominio | Léxico | Gramática | Textos | Total | Graves | Graves / total |
|---|---:|---:|---:|---:|---:|---:|
| n4-d01 | 3 | 2 | 3 | 8 | 1 | 12,5 % |
| n4-d02 | 3 | 2 | 1 | 6 | 1 | 16,7 % |
| n4-d03 | 3 | 2 | 1 | 6 | 1 | 16,7 % |
| n4-d04 | 3 | 2 | 1 | 6 | 0 | 0,0 % |
| n4-d05 | 3 | 2 | 2 | 7 | 0 | 0,0 % |
| n4-d06 | 3 | 2 | 1 | 6 | 0 | 0,0 % |
| n4-d07 | 3 | 2 | 1 | 6 | 1 | 16,7 % |
| n4-d08 | 3 | 2 | 0 | 5 | 1 | 20,0 % |
| n4-d09 | 3 | 2 | 0 | 5 | 0 | 0,0 % |
| n4-d10 | 3 | 2 | 0 | 5 | 1 | 20,0 % |
| n4-d11 | 3 | 2 | 0 | 5 | 0 | 0,0 % |
| n4-d12 | 3 | 2 | 0 | 5 | 1 | 20,0 % |

El 10/70 histórico correspondía a `b960a82`, no a este corte. Los cambios eliminan los defectos específicos previos descritos abajo, pero algunas sustituciones entregan el modelo dentro de una tarea independiente y aparecen dos problemas lingüísticos adicionales. Por ello no se infiere el resultado actual restando correcciones al conteo antiguo.

## 3. Los 70 juicios

**Nativo prioritario** indica revisión humana especialmente necesaria antes de aceptar la corrección o publicar el matiz. Todas las 70 filas necesitan revisión nativa para elevar su estado editorial; «—» solo significa que no se destaca una prioridad adicional.

### 3.1. Léxico

| Fila e ID | Fuente: dominio · índice · línea | Hallazgo / juicio docente | Corrección concreta propuesta | Gravedad | Nativo prioritario |
|---|---|---|---|---|---|
| L01 · `word.n4.d01.kisoku` | [D01 · entries[3] · L297](../../src/content/lexicon/n4-d01-normas-peticiones.json#L297) | Lectura きそく, sentido «norma» y を守る coherentes. La variante «reglamento» está declarada. | Conservar; las anotaciones 規=き y 則=そく ya son de reconocimiento. | **ninguno** | — |
| L02 · `word.n4.d01.kaji` | [D01 · entries[8] · L593](../../src/content/lexicon/n4-d01-normas-peticiones.json#L593) | 火事=かじ significa incendio en el ejemplo; «incendio» y «fuego» están declarados. El ejemplo no cambia el referente. | Conservar; no confundir la glosa amplia «fuego» con una afirmación de incendio en T03. | **ninguno** | — |
| L03 · `word.n4.d01.naosu` | [D01 · entries[46] · L2939](../../src/content/lexicon/n4-d01-normas-peticiones.json#L2939) | 直す=なおす es transitivo y toma el reloj como objeto. El pasado 直しました y la traducción concuerdan. | Conservar; el reparto 直=なお respeta el okurigana す. | **ninguno** | — |
| L04 · `word.n4.d02.daigakuin` | [D02 · entries[24] · L1605](../../src/content/lexicon/n4-d02-experiencia-planes.json#L1605) | 大学院=だいがくいん designa la escuela de posgrado; el contexto de investigar allí y la alternativa «escuela de posgrado» aclaran el sentido. | Conservar; no interpretar el lema como un título académico ya obtenido. | **ninguno** | — |
| L05 · `word.n4.d02.jouei` | [D02 · entries[33] · L2177](../../src/content/lexicon/n4-d02-experiencia-planes.json#L2177) | 上映=じょうえい y el ejemplo de proyección de película son coherentes; la pasiva 上映されます está bien formada. | Conservar. La comprensión de la pasiva del ejemplo debe acompañarse de traducción; no presupone haber recuperado productivamente esa voz. | **ninguno** | — |
| L06 · `word.n4.d02.kawaru` | [D02 · entries[40] · L2602](../../src/content/lexicon/n4-d02-experiencia-planes.json#L2602) | 変わる es intransitivo y el ejemplo lo usa con が. La nota distingue expresamente を変える／を替える. No persiste un fallo de transitividad. | Conservar; revisar con nativo el alcance de «cambiarse», que no debe entenderse como cambiarse de ropa en cualquier contexto. | **ninguno** | Sí |
| L07 · `word.n4.d03.mochimono` | [D03 · entries[8] · L607](../../src/content/lexicon/n4-d03-capacidad-favores-razones.json#L607) | 持ち物=もちもの, sus cuatro glosas y la revisión de pertenencias antes de entrar al recinto concuerdan. | Conservar las lecturas por carácter 持=も y 物=もの. | **ninguno** | — |
| L08 · `word.n4.d03.setsumei` | [D03 · entries[11] · L799](../../src/content/lexicon/n4-d03-capacidad-favores-razones.json#L799) | 説明=せつめい y 説明しました describen explicar el nuevo plan; no se fuerza una respuesta española con paréntesis. | Conservar; las alternativas «explicación», «explicar» y «aclaración» ya están separadas. | **ninguno** | — |
| L09 · `word.n4.d03.monogataru` | [D03 · entries[42] · L2704](../../src/content/lexicon/n4-d03-capacidad-favores-razones.json#L2704) | La forma 物語る=ものがたる es correcta y «revelar/reflejar» están aceptados, pero la nota genérica no explica el uso figurado del ejemplo; «Su expresión cuenta…» lo vuelve menos transparente. | Precisar en contextNoteEs que el ejemplo usa el sentido figurado «revelar/reflejar», ya presente en acceptedMeaningsEs; pulir ex.es conforme a ese sentido. | **leve** | Sí |
| L10 · `word.n4.d04.shujinkou` | [D04 · entries[28] · L1801](../../src/content/lexicon/n4-d04-conexion-relato-comparacion.json#L1801) | 主人公=しゅじんこう y «protagonista» corresponden al personaje central; la oración y la traducción concuerdan. | Conservar; no exigir una acepción adicional para este ejemplo. | **ninguno** | — |
| L11 · `word.n4.d04.shiraberu` | [D04 · entries[38] · L2435](../../src/content/lexicon/n4-d04-conexion-relato-comparacion.json#L2435) | 調べる=しらべる admite el sentido de investigar mediante fuentes; biblioteca e historia de la ciudad ofrecen un contexto real. | Conservar las alternativas declaradas «investigar» y «consultar». | **ninguno** | — |
| L12 · `word.n4.d04.kotori` | [D04 · entries[61] · L3871](../../src/content/lexicon/n4-d04-conexion-relato-comparacion.json#L3871) | 小鳥=ことり, la lectura por carácter y las variantes «pajarito»/«pájaro pequeño» son coherentes. | Conservar. | **ninguno** | — |
| L13 · `word.n4.d05.kaiin` | [D05 · entries[7] · L562](../../src/content/lexicon/n4-d05-condicion-consejo.json#L562) | 会員=かいいん y la reunión de miembros son coherentes. El plural español no contradice un sustantivo japonés sin número obligatorio. | Conservar; el ejemplo de información transmitida con そうです tiene traducción alineada. | **ninguno** | — |
| L14 · `word.n4.d05.kaichou` | [D05 · entries[9] · L691](../../src/content/lexicon/n4-d05-condicion-consejo.json#L691) | 会長=かいちょう designa a quien preside la asociación y no al gerente de una tienda; nota y ejemplo son compatibles. | Conservar las variantes de género ya declaradas. | **ninguno** | — |
| L15 · `word.n4.d05.tachiba` | [D05 · entries[38] · L2571](../../src/content/lexicon/n4-d05-condicion-consejo.json#L2571) | 立場=たちば se emplea como perspectiva de la otra persona; no hay un error demostrable de partícula en 相手の立場で考える. | Conservar; no convertir la preferencia estilística por otra colocación en un fallo gramatical. | **ninguno** | — |
| L16 · `word.n4.d06.chuushi` | [D06 · entries[1] · L180](../../src/content/lexicon/n4-d06-voces-instrucciones.json#L180) | 中止=ちゅうし se usa en 中止になりました para un partido cancelado por lluvia; sentido, resultado y traducción concuerdan. | Conservar; las glosas nominales y verbales ya están separadas. | **ninguno** | — |
| L17 · `word.n4.d06.shiyousha` | [D06 · entries[48] · L3285](../../src/content/lexicon/n4-d06-voces-instrucciones.json#L3285) | 使用者=しようしゃ puede designar a la persona que usa algo; pedir que introduzca un número es comprensible. La elección frente a 利用者 es pragmática, no un error probado de lectura. | Conservar como borrador; validar con nativo qué término usaría un aviso real de ese servicio y delimitar este sentido en la nota. | **ninguno** | Sí |
| L18 · `word.n4.d06.kogaisha` | [D06 · entries[54] · L3674](../../src/content/lexicon/n4-d06-voces-instrucciones.json#L3674) | 子会社=こがいしゃ: «filial» ya figura junto a «empresa subsidiaria», «subsidiaria» y «empresa filial». El ejemplo español tiene respaldo en las respuestas. | Conservar; el problema previo de rechazo de «filial» no subsiste. | **ninguno** | — |
| L19 · `word.n4.d07.01` | [D07 · entries[0] · L116](../../src/content/lexicon/n4-d07-servicios-trato.json#L116) | 申す=もうす: acceptedMeaningsEs ya incluye «decir», «llamarse», «decir (forma humilde)» y «presentarse como». 山田と申します es compatible con una presentación humilde. | Conservar las variantes. Validar con nativo el contexto de relación social; la etiqueta «humilde» no obliga a responder el paréntesis. | **ninguno** | Sí |
| L20 · `word.n4.d07.14` | [D07 · entries[13] · L962](../../src/content/lexicon/n4-d07-servicios-trato.json#L962) | 住む=すむ y 駅の近くに住んでいます son coherentes. En la comparación exacta lema+lectura con las tablas N5 no aparece un par para esta fila. | Conservar; no inferir duplicado por compartir un concepto general con vocabulario anterior. | **ninguno** | — |
| L21 · `word.n4.d07.57` | [D07 · entries[56] · L3665](../../src/content/lexicon/n4-d07-servicios-trato.json#L3665) | 用事 coincide con word.n5.d11.youji, pero la fila N4 exige ese ítem como prerrequisito y añade reconocimiento de 用/事; el ejemplo practica una condición temporal. | Conservar la ampliación explícita y no contar esta coincidencia como lema nuevo. La repetición del significado no demuestra por sí sola duplicación indebida. | **ninguno** | — |
| L22 · `word.n4.d08.38` | [D08 · entries[37] · L2443](../../src/content/lexicon/n4-d08-integracion-entorno.json#L2443) | 一週間 coincide con word.n5.d06.isshuukan; allí 一/週 eran exposure y aquí son recognition. La duración y la lectura いっしゅうかん son correctas. | Conservar el prerrequisito N5 y la ampliación de reconocimiento; no sumar otro lema neto. | **ninguno** | — |
| L23 · `word.n4.d08.39` | [D08 · entries[38] · L2516](../../src/content/lexicon/n4-d08-integracion-entorno.json#L2516) | 近く coincide con word.n5.d02.chikaku, requerido explícitamente; ahora 近 pasa de exposición a reconocimiento. La localización con の近くに es correcta. | Conservar; distinguir ampliación por modalidad de crecimiento del inventario léxico. | **ninguno** | — |
| L24 · `word.n4.d08.41` | [D08 · entries[40] · L2631](../../src/content/lexicon/n4-d08-integracion-entorno.json#L2631) | La glosa y las respuestas enseñan «medio de transporte/vehículo/transporte», pero el ejemplo del parque se traduce como «atracciones». La acepción efectivamente usada no está diferenciada; una respuesta basada en ex.es carece de alternativa contextual declarada. | Alinear el ejemplo con la acepción vigente de medio de transporte antes de usarlo para evaluar significado; si se conserva el uso de atracciones, documentar esa acepción y su respuesta contextual en la tabla, previa revisión nativa. | **moderado** | Sí |
| L25 · `word.n4.d09.40` | [D09 · entries[39] · L2451](../../src/content/lexicon/n4-d09-cambio-nominalizacion-preguntas.json#L2451) | 集まる coincide con word.n5.d11.g2.03.atsumaru, requerido en la fila. Aquí se anota 集=あつ como recognition frente a exposure previo y se contextualiza el lugar de reunión. | Conservar el vínculo N5 y el uso intransitivo; no computar un lema neto adicional. | **ninguno** | — |
| L26 · `word.n4.d09.56` | [D09 · entries[55] · L3414](../../src/content/lexicon/n4-d09-cambio-nominalizacion-preguntas.json#L3414) | El ejemplo traduce 心強かったです como «Me sentí respaldado», pero solo se aceptan «reconfortante» y «dar seguridad». Falta alinear la paráfrasis que el propio material enseña con su corrección cerrada. | Revisar con nativo la glosa de apoyo/seguridad; armonizar ex.es y acceptedMeaningsEs usando el mismo sentido. «Respaldado» procede del ejemplo, no se afirma que hoy esté aceptado. | **moderado** | Sí |
| L27 · `word.n4.d09.61` | [D09 · entries[60] · L3732](../../src/content/lexicon/n4-d09-cambio-nominalizacion-preguntas.json#L3732) | 泣く=なく se usa para llorar y la nota diferencia 鳴く para sonidos animales; la hermana llora al ver la película. | Conservar; no hay un par N5 exacto de lema+lectura que obligue a aliasar esta fila. | **ninguno** | — |
| L28 · `word.n4.d10.09` | [D10 · entries[8] · L589](../../src/content/lexicon/n4-d10-proposito-evidencia-tiempo-conectores.json#L589) | 非常に=ひじょうに funciona como intensificador; «muy/sumamente» y la traducción del frío son coherentes. | Conservar la nota de uso en explicaciones y avisos; no etiquetarlo como exclusivamente coloquial. | **ninguno** | — |
| L29 · `word.n4.d10.33` | [D10 · entries[32] · L2101](../../src/content/lexicon/n4-d10-proposito-evidencia-tiempo-conectores.json#L2101) | 地理=ちり y la clase donde se investiga la longitud de un río concuerdan con «geografía». | Conservar. | **ninguno** | — |
| L30 · `word.n4.d10.41` | [D10 · entries[40] · L2600](../../src/content/lexicon/n4-d10-proposito-evidencia-tiempo-conectores.json#L2600) | 消しゴム conserva la grafía convencional y declara reading=けしごむ. El ítem generado incluye forms:[けしごむ] y la tarea usa system:hiragana; esa alternativa sí la admite el contrato de escritura. | Conservar ambas representaciones. El arreglo resuelve la incompatibilidad de entrada de esta fila; no acredita escritura manual de kanji ni producción de grafía mixta mediante romaji. | **ninguno** | — |
| L31 · `word.n4.d11.27` | [D11 · entries[26] · L1698](../../src/content/lexicon/n4-d11-habito-deseo-continuidad.json#L1698) | 見える=みえる expresa visibilidad desde la ventana, con 海が. No se confunde con una decisión voluntaria de mirar. | Conservar la glosa «verse/ser visible» y el ejemplo. | **ninguno** | — |
| L32 · `word.n4.d11.30` | [D11 · entries[29] · L1881](../../src/content/lexicon/n4-d11-habito-deseo-continuidad.json#L1881) | 郊外=こうがい y el parque de las afueras son coherentes; no se está enseñando 公害, homófono con otro significado. | Conservar. | **ninguno** | — |
| L33 · `word.n4.d11.43` | [D11 · entries[42] · L2657](../../src/content/lexicon/n4-d11-habito-deseo-continuidad.json#L2657) | 人形=にんぎょう corresponde al regalo de una muñeca; あげました es compatible con la hermana menor como destinataria. | Conservar las variantes «muñeco/muñeca» ya declaradas. | **ninguno** | — |
| L34 · `word.n4.d12.21` | [D12 · entries[20] · L1339](../../src/content/lexicon/n4-d12-deferencia-integracion.json#L1339) | 講義=こうぎ se sitúa en la universidad y se define como exposición docente; «clase magistral» delimita la alternativa más amplia «conferencia». | Conservar el contexto universitario. | **ninguno** | — |
| L35 · `word.n4.d12.25` | [D12 · entries[24] · L1602](../../src/content/lexicon/n4-d12-deferencia-integracion.json#L1602) | 高等学校=こうとうがっこう: las lecturas 高=こう, 等=とう, 学=がっ, 校=こう y las glosas de secundaria superior son coherentes. No coincide exactamente con el lema N5 高校. | Conservar; no declarar equivalencia administrativa automática de bachillerato/preparatoria en todos los países. | **ninguno** | — |
| L36 · `word.n4.d12.41` | [D12 · entries[40] · L2625](../../src/content/lexicon/n4-d12-deferencia-integracion.json#L2625) | 売り場 designa un área de venta. La alternativa «mostrador» puede llevar a imaginar el mueble en lugar de la sección; el ejemplo solo acredita el área, no el mueble. | Delimitar en contextNoteEs el uso espacial y revisar con nativo la conveniencia de conservar «mostrador»; «sección de ventas» ya es alternativa declarada. | **leve** | Sí |

### 3.2. Gramática

| Fila e ID | Fuente: dominio · índice · línea | Hallazgo / juicio docente | Corrección concreta propuesta | Gravedad | Nativo prioritario |
|---|---|---|---|---|---|
| G01 · `pat.n4.d01.plain-verb-forms` | [D01 · patterns[1] · L128](../../src/content/grammar/n4-d01-normas-peticiones.json#L128) | independent.2 muestra 肉を食べる（forma diccionario） mientras acepta にくをたべる. La forma verbal que supuestamente se recupera ya está resuelta. Las consignas originales indeterminadas desaparecieron, pero esta tarea mide transcripción/lectura, no recuperación independiente de estructura. | En independent.2, sustituir stimulus por el sentido español ya presente («como carne») y conservar la petición de forma diccionario y la clave existente. Mantener el japonés resuelto solo en enseñanza o modo guided. | **grave** | — |
| G02 · `pat.n4.d01.teiru-state` | [D01 · patterns[7] · L958](../../src/content/grammar/n4-d01-normas-peticiones.json#L958) | Los dos independientes transforman correctamente 直る/乾く a estado con ている. El guided solo dice que la calefacción está encendida y exige だんぼうがついています sin suministrar el verbo objetivo; hay una selección léxica implícita. | Acotar el guided al verbo つく y a ている, sin cambiar su respuesta. La consigna debe indicar que se construye esa expresión, no cualquier paráfrasis de «encendida». | **moderado** | — |
| G03 · `pat.n4.d02.want-to` | [D02 · patterns[3] · L386](../../src/content/grammar/n4-d02-experiencia-planes.json#L386) | El contraste たい/たがる distingue deseo propio y observable de otra persona; el segundo ejemplo usa たがっています. Las respuestas y los sujetos están declarados en los estímulos. | Conservar. La variante de ir a la escuela aparece realmente en acceptedAnswers del guided; no se presupone una corrección semántica abierta. | **ninguno** | — |
| G04 · `pat.n4.d02.decide-yourself` | [D02 · patterns[6] · L834](../../src/content/grammar/n4-d02-experiencia-planes.json#L834) | independent.1 muestra この本を読むことにしました。 e independent.2 学習を続けることにしました。; ambas contienen íntegra la construcción y su tiempo. Las claves solo requieren pasarlas a hiragana. La antigua frase libre fue concretada, pero se entrega la solución estructural. | En ambos independientes, usar como stimulus las proposiciones españolas de sus prompt, sin oración japonesa resuelta. Conservar las claves actuales y especificar pasado cortés; dejar el modelo visible únicamente en guided. | **grave** | — |
| G05 · `pat.n4.d03.giving-receiving` | [D03 · patterns[2] · L253](../../src/content/grammar/n4-d03-capacidad-favores-razones.json#L253) | Ahora se dan objetos concretos: 本/道具. Los ejemplos ともだちがわたしにほんをくれました y わたしはともだちにどうぐをあげました son compatibles con la dirección del favor. No aparecen las dos cadenas objetadas anteriormente. | Conservar el contraste de emisor/receptor y las claves vigentes; revisión nativa de perspectiva y trato antes de publicación. No ratifico como regla que toda mención de お礼 con あげる sea agramatical. | **ninguno** | Sí |
| G06 · `pat.n4.d03.node-reason` | [D03 · patterns[8] · L1139](../../src/content/grammar/n4-d03-capacidad-favores-razones.json#L1139) | Los independientes muestran 時間がないので、先に帰ります。 y 今日は不安なので、相談します。 ya completos. ので, なので y el predicado final aparecen resueltos en el estímulo; la tarea se atribuye a written-structure-retrieval independiente. | Retirar esas oraciones del stimulus de los independientes y reutilizar sus prompt españoles como dato de partida. Indicar ～ので y mantener las claves actuales; explicar antes la unión de adjetivo な con なので. | **grave** | — |
| G07 · `pat.n4.d04.adjective-link` | [D04 · patterns[0] · L8](../../src/content/grammar/n4-d04-conexion-relato-comparacion.json#L8) | La unión い→くて y な/N→で se explica y los ejemplos y respuestas mantienen el sentido. La forma que corresponde al tipo de adjetivo todavía debe construirse. | Conservar; no tratar toda consigna de transformación como una pista que entregue ya la solución. | **ninguno** | — |
| G08 · `pat.n4.d04.kedo-contrast` | [D04 · patterns[1] · L115](../../src/content/grammar/n4-d04-conexion-relato-comparacion.json#L115) | independent.2 acepta solo へやはちいさいけれどきれいです, aunque la consigna no elige entre けれど/けど/が enseñados en la propia fila y el estímulo da 小さいです. Hay una elección de conector y estilo no delimitada. | Pedir explícitamente けれど, primera cláusula llana y final cortés, conservando la clave. Mantener la explicación de que が/けど también tienen usos correctos, sin afirmar que se aceptan aquí. | **moderado** | Sí |
| G09 · `pat.n4.d05.opinion` | [D05 · patterns[4] · L447](../../src/content/grammar/n4-d05-condicion-consejo.json#L447) | independent.2 solicita una razón y una opinión sobre consultar al médico, pero la única clave añade el consejo したほうがいい. El estímulo いしゃにそうだんする no exige ese matiz de conveniencia. | Concretar el prompt como opinión de que, por la fiebre, sería mejor consultar al médico, y pedir la construcción ほうがいい＋と思います ya usada por la clave. | **moderado** | Sí |
| G10 · `pat.n4.d05.reported-speech` | [D05 · patterns[5] · L554](../../src/content/grammar/n4-d05-condicion-consejo.json#L554) | Las citas con と y el reporte previo con 言っていました son gramaticales. La clave con dos は corresponde a un tema exterior y otro dentro de la cita; no es agramatical solo por repetir は. | Conservar. Validar con nativo el registro del reporte; no exigir eliminar automáticamente un は ni sustituir toda cita por otra estructura. | **ninguno** | Sí |
| G11 · `pat.n4.d06.causative` | [D06 · patterns[2] · L224](../../src/content/grammar/n4-d06-voces-instrucciones.json#L224) | La causativa transitiva conserva を para el libro/informe y に para quien lee/escribe; con 走る se utiliza を para el corredor. Los ejemplos y claves corresponden a la consigna. | Conservar; revisión nativa del matiz permitir/obligar según el contexto, sin asumir coerción de toda causativa. | **ninguno** | Sí |
| G12 · `pat.n4.d06.imperative-prohibition` | [D06 · patterns[5] · L550](../../src/content/grammar/n4-d06-voces-instrucciones.json#L550) | Se pide el imperativo 曲がれ en independent.1, pero structure solo dice «Grupo 1: forma imperativa». Ningún ejemplo enseña cómo formar el imperativo godan; los dos ejemplos ilustran な y なさい. | Añadir en structure/explanationEs la transformación godan de la terminación de serie u a serie e y enlazarla con まがれ, ya presente en acceptedAnswers. Conservar los límites de registro. | **moderado** | — |
| G13 · `pat.n4.d07.honorific-benefactive` | [D07 · patterns[3] · L324](../../src/content/grammar/n4-d07-servicios-trato.json#L324) | La función habla de deferencia hacia quien realiza o recibe el favor; いただく humilla al receptor/hablante, no lo eleva. Además, independent.1 pide una solicitud cortés con ていただく pero solo admite la interrogativa negativa potencial いただけませんか. | Corregir functionEs para distinguir elevación del benefactor y humildad del receptor; especificar en independent.1 la interrogativa negativa potencial usada por su clave. Revisar con nativo el trato del servicio. | **moderado** | Sí |
| G14 · `pat.n4.d07.honorific-constructions` | [D07 · patterns[4] · L430](../../src/content/grammar/n4-d07-servicios-trato.json#L430) | independent.2 pide pasar ご連絡します a kana y muestra 後ほどこちらからご連絡します。, aceptando ごれんらくします. La fórmula objetivo ya está visible, pero se registra como recuperación independiente de estructura escrita. La declaración de reconocimiento no corrige esa atribución. | Conservar esa transcripción como guided/reconocimiento y reemplazar la recuperación de estructura por una consigna semántica sin ご連絡します visible, usando la misma fórmula esperada. No acreditarla simultáneamente como producción estructural independiente. | **grave** | Sí |
| G15 · `pat.n4.d08.te-kara-route` | [D08 · patterns[0] · L8](../../src/content/grammar/n4-d08-integracion-entorno.json#L8) | El orden Vてから es correcto y las claves requieren formar 乗って/見て/買って. Los prerrequisitos enlazan N5 y la secuencia N4 D04: la repetición está declarada como aplicación a rutas. | Conservar la progresión contextual; no contar esta aplicación como prueba de una estructura inédita ni tratarla automáticamente como duplicado defectuoso. | **ninguno** | — |
| G16 · `pat.n4.d08.te-shimau` | [D08 · patterns[3] · L326](../../src/content/grammar/n4-d08-integracion-entorno.json#L326) | ex.1 y el guided usan 急行に乗り過ごす para «pasarse de la parada». に marca aquí indebidamente el tren como destino de 乗り過ごす; se mezcla la construcción de subir/perder un tren con sobrepasar el lugar donde se debía bajar. La clave reproduce ese problema. | En ex.1 y stimulus del guided, cambiar 急行に por un marco con 急行で y explicitar 降りる駅を como lugar sobrepasado; revisar la colocación con nativo y entonces derivar la clave corregida. Los otros dos ejemplos de resultado no requieren esa sustitución. | **grave** | Sí |
| G17 · `pat.n4.d09.state-change` | [D09 · patterns[0] · L8](../../src/content/grammar/n4-d09-cambio-nominalizacion-preguntas.json#L8) | La antigua traducción de 怖くなりました ya no está. El nuevo ejemplo 春になって、暖かくなりました corresponde a «Llegó la primavera y se puso templado»; las claves usan cambios con なる. | Conservar. Preferir, tras revisión nativa, el sujeto climático natural cuando se use 天気が暖かく; la alternativa sin sujeto あたたかくなりました sí está declarada. | **ninguno** | Sí |
| G18 · `pat.n4.d09.nominalization` | [D09 · patterns[4] · L486](../../src/content/grammar/n4-d09-cambio-nominalizacion-preguntas.json#L486) | Los estímulos terminan en 大切だ/好きだ/大事だ, pero solo se aceptan finales です y el prompt no pide pasar a estilo cortés. La nominalización puede estar bien construida y fallar por ese cambio no especificado. | Añadir «en estilo cortés, terminando en です» a las tres consignas, manteniendo las claves. Mantener la advertencia de que の/こと no son intercambiables en toda construcción. | **moderado** | — |
| G19 · `pat.n4.d10.probability-expectation` | [D10 · patterns[2] · L247](../../src/content/grammar/n4-d10-proposito-evidencia-tiempo-conectores.json#L247) | structure prescribe «Sustantivo/adjetivo な + な + はずだ». Para sustantivos la unión es のはず, mientras que な corresponde al adjetivo な. Es una regla de formación incorrecta, aunque los drills actuales solo ejemplifiquen verbos/adjetivo い. | Separar las reglas en structure: sustantivo＋の＋はずだ; adjetivo な＋な＋はずだ. Precisar también la supresión de だ tras N/な antes de かもしれない. Mantener las claves verbales correctas; validar la explicación con nativo. | **grave** | Sí |
| G20 · `pat.n4.d10.relative-time` | [D10 · patterns[3] · L352](../../src/content/grammar/n4-d10-proposito-evidencia-tiempo-conectores.json#L352) | Ejemplos y claves distinguen intervalos y oportunidad limitada; no persiste la antigua falta de ejemplo de 間/うちに. La fórmula abreviada «forma llana + とき…» no explicita las uniones de N y adjetivo な. | Completar structure con las uniones N＋の y adjetivo な＋な ante las expresiones temporales que correspondan, sin sustituir la distinción de evento/intervalo por una equivalencia universal. | **leve** | Sí |
| G21 · `pat.n4.d11.desire-action` | [D11 · patterns[1] · L118](../../src/content/grammar/n4-d11-habito-deseo-continuidad.json#L118) | 友だちに日記を見てほしいです expresa un deseo de que otra persona actúe. El prompt de independent.2 afirma que «pide a su amistad», aunque el enunciado no demuestra que se haya formulado una petición a esa persona. | Cambiar ese prompt a «Expresa con ～てほしい el deseo de que su amistad mire el diario». Conservar la clave; explicar que expresar ese deseo puede servir de petición según destinatario y situación. | **moderado** | Sí |
| G22 · `pat.n4.d11.continuity` | [D11 · patterns[3] · L349](../../src/content/grammar/n4-d11-habito-deseo-continuidad.json#L349) | La clave corregida es ふえつづけました, no ふえつづきました. Sin embargo, la explicación restringe 続ける a un agente que conserva una acción, mientras independent.2 usa el proceso intransitivo 増え続ける de una población. | Corregir structure/explanationEs para admitir también continuación de procesos no voluntarios en Vます-raíz＋続ける; conservar la clave vigente y diferenciarla del verbo independiente 続く. | **moderado** | Sí |
| G23 · `pat.n4.d12.permission-received` | [D12 · patterns[2] · L223](../../src/content/grammar/n4-d12-deferencia-integracion.json#L223) | Los sujetos y la perspectiva de permiso/favor son coherentes en させてくださいました, させてもらいました y させてくれました. La primera consigna sí especifica la forma honorífica que exige. | Conservar las claves y validar con nativo el contexto de autorización; no invertir quién fotografía y quién permite fotografiar. | **ninguno** | Sí |
| G24 · `pat.n4.d12.polite-listening` | [D12 · patterns[6] · L689](../../src/content/grammar/n4-d12-deferencia-integracion.json#L689) | independent.2 muestra 係の者が会場まで / ご案内いたします, exactamente la estructura que acepta al unir los fragmentos. Se atribuye recuperación estructural independiente a transcribir una fórmula ya resuelta. Por separado, los cuatro audioRef sí generan tareas de escucha en español: no diagnostico ausencia de escucha solo por leer los drills escritos. | En independent.2, usar el sentido español ya presente en ex.3.es como stimulus sin ご案内いたします visible, conservando la clave. Separar con claridad la explicación de las tareas de escucha y los ejercicios escritos; validar registro y pronunciación con nativo. | **grave** | Sí |

### 3.3. Textos

| Fila e ID | Fuente: dominio · índice · línea | Hallazgo / juicio docente | Corrección concreta propuesta | Gravedad | Nativo prioritario |
|---|---|---|---|---|---|
| T01 · `text.n4.d01.house-notice` | [D01 · passages[0] · L8](../../src/content/texts/n4-d01-normas-peticiones.json#L8) | El aviso y los dos modelos están sustentados en body. El primer prompt pregunta cómo debe ser el «horario nocturno», pero el aviso regula el comportamiento de noche, no fija un horario. | Sustituir esa parte del prompt por «¿cómo hay que comportarse por la noche?». Mantener modelo y criterios sobre guardar silencio. | **leve** | — |
| T02 · `text.n4.d01.appliance-repair` | [D01 · passages[1] · L58](../../src/content/texts/n4-d01-normas-peticiones.json#L58) | Avería de electrodomésticos, agua e interruptor son compatibles, pero «qué dos servicios o equipos» y «Nombra el equipo con avería» sugieren un aparato específico que el texto nunca identifica. El modelo solo da categorías. | Pedir «¿qué dos comprobaciones se harán?» y cambiar el criterio a identificar la revisión de electrodomésticos y de salida de agua; no exigir nombrar un aparato concreto. | **leve** | Sí |
| T03 · `text.n4.d01.emergency-dialogue` | [D01 · passages[4] · L240](../../src/content/texts/n4-d01-normas-peticiones.json#L240) | La revisión del fuego ya está apoyada: el turno final dice que se hará cuando pare el temblor. En el corte 5236b81, transcript/audioText usan ambos かくにん. Queda imprecisión: se pregunta qué hará primero, pero varias claves solo indican lugar; «origen del fuego» puede sugerir un incendio existente que el diálogo no afirma. | Ajustar la primera pregunta a destino («¿A dónde propone salir primero?»), manteniendo las claves de lugar declaradas; revisar con nativo el sentido contextual de 火元 y alinear sus glosas sin afirmar que hubo incendio. No incorporar la edición concurrente 確かめます a este corte. | **moderado** | Sí |
| T04 · `text.n4.d02.plan-change` | [D02 · passages[4] · L239](../../src/content/texts/n4-d02-experiencia-planes.json#L239) | El cambio de fecha afecta la proyección y el segundo turno la sitúa en la próxima semana. Ambas preguntas tienen respuestas explícitamente declaradas y sustentadas en el diálogo. | Conservar. «Ver la obra» sí figura como alternativa de la primera tarea; no atribuir al sistema otras paráfrasis. | **ninguno** | — |
| T05 · `text.n4.d03.skill-consultation` | [D03 · passages[0] · L8](../../src/content/texts/n4-d03-capacidad-favores-razones.json#L8) | El laboratorio, el aprendizaje de técnica y la necesidad de explicación por tareas que no puede realizar solo están en body. Los modelos y criterios no exigen un dato ausente. | Conservar; el modelo es referencia de respuesta abierta, no una clave automática que rechace todas las demás redacciones. | **ninguno** | — |
| T06 · `text.n4.d04.program-opinion` | [D04 · passages[1] · L25](../../src/content/texts/n4-d04-conexion-relato-comparacion.json#L25) | Los modelos de temas y de razón de comprensión están sustentados. 作者 aparece sin explicar de qué obra es autor dentro de un programa; no es un error probado de partícula, pero debilita el referente discursivo. | Precisar en body a qué autor se refiere o dar antes su relación con el programa, manteniendo los dos temas y la razón por ejemplos. Validar esa cohesión con nativo. | **leve** | Sí |
| T07 · `text.n4.d05.health-advice` | [D05 · passages[1] · L49](../../src/content/texts/n4-d05-condicion-consejo.json#L49) | El texto de consejo, las preguntas y los modelos coinciden: evitar ejercicio forzado, descanso/agua y consulta si no baja la fiebre. Los criterios no presentan una cura garantizada. | Conservar como material lingüístico en borrador; esta auditoría no valida recomendaciones clínicas. | **ninguno** | — |
| T08 · `text.n4.d05.press-report` | [D05 · passages[2] · L49](../../src/content/texts/n4-d05-condicion-consejo.json#L49) | El informe atribuye las obras al gobernador, la recomendación a los ciudadanos y la previsión al pronóstico. Los modelos responden a lo preguntado sin cambiar esas fuentes. | Conservar; たぶん＋でしょう no es por sí solo un error que deba corregirse. | **ninguno** | — |
| T09 · `text.n4.d06.work-assignment` | [D06 · passages[1] · L49](../../src/content/texts/n4-d06-voces-instrucciones.json#L49) | Las preguntas tienen respaldo y la causativa-pasiva es interpretable. El criterio de task.2 «Menciona que preparó el siguiente trabajo» no identifica quién preparó y puede atribuir la acción directa a la empresa; modelAnswer dice que hizo prepararlo al empleado. task.1 exige nombrar al jefe, aunque su propio modelo lo omite. | En task.2, sustituir el criterio por «Indica que la empresa hizo que el empleado preparara el siguiente trabajo»; en task.1, alinear modelo/criterio para que ambos incluyan al jefe o ambos permitan elipsis. Revisar con nativo la colocación 出張へ行かされました sin declarar へ automáticamente agramatical. | **moderado** | Sí |
| T10 · `text.n4.d07.service-registration` | [D07 · passages[0] · L8](../../src/content/texts/n4-d07-servicios-trato.json#L8) | Ahora la persona escribe la dirección y entrega los formularios; no aparece Kimura/ある人 como referente contradictorio. ご説明くださいました sí aporta la fórmula respetuosa que exige el criterio y figura en body/modelAnswer. | Conservar la reescritura. Revisar con nativo el trato de mostrador y la paráfrasis «documentos» para 用紙, sin restituir una fórmula humilde impropia por automatismo. | **ninguno** | Sí |

## 4. Reexamen de los diez hallazgos graves previos

| Fila anterior | Verificación en 5236b81 | Resultado del reexamen |
|---|---|---|
| L19 | Cuatro alternativas, incluidas «decir» y «llamarse»; lectura もうす y presentación 山田と申します. | La obligación de escribir la glosa parentética está resuelta. Ningún grave actual; pragmática nativa pendiente. |
| L30 | Fuente reading=けしごむ; ítem forms=[けしごむ]; tareas de escritura con system:hiragana. | Incompatibilidad de entrada resuelta en el contrato de esta fila. No hay un grave lingüístico nuevo identificado. |
| G01 | Consignas concretas y claves にくをたべない／きょうはにくをたべない／にくをたべる. | Desaparece la frase libre con clave oculta. Nuevo grave: el segundo independiente proporciona la forma diccionario ya resuelta. |
| G04 | Dos proposiciones concretas con ことにしました y claves correspondientes. | Desaparece la frase original indeterminada. Grave actual: ambos estímulos contienen la oración objetivo completa. |
| G05 | Objetos 本/道具, emisor y receptor expresos; claves gramaticales de あげる/くれる. | Las cadenas antes objetadas ya no están; no se presupone correcta la calificación lingüística anterior de cada cadena retirada. Sin grave actual. |
| G06 | Consignas de tiempo/consulta concretas y claves con ので/なので. | Se eliminó la frase libre; persiste un grave de otra causa: modelo estructural completo visible en ambos independientes. |
| G17 | Segundo ejemplo 春になって、暖かくなりました y traducción de primavera/temperatura. | Desapareció la traducción de «asustarse» como «ponerse templado». Sin grave actual. |
| G22 | independent.2 acepta このまちのじんこうはじゅうねんかんふえつづけました. | Se corrigió la forma verbal. Queda el moderado de explicar 続ける solo mediante un agente, pese al proceso no voluntario del propio ejercicio. |
| T03 | Turno final anuncia la revisión de 火元 tras terminar el temblor; la pregunta coincide con ese momento. | Resuelta la falta de sustento textual. Quedan precisión de glosa y consigna, moderadas. En el commit no hay la divergencia 確かめ/かくにん vista en el árbol concurrente. |
| T10 | Primera persona, dirección/formularios y ご説明くださいました en cuerpo y modelo. | Referente y fórmula respetuosa ahora sustentados. Sin grave actual; revisión nativa pendiente. |

## 5. Contratos, orden y duplicados: evidencia y límites de los juicios

1. **Entrada L30:** [generador, selección por lectura](../../scripts/build-content-batches.mjs#L87), [proyección de forms](../../scripts/build-content-batches.mjs#L168) y [tareas de forma](../../scripts/build-content-batches.mjs#L432) concuerdan con la tabla. [matchesWrittenForm](../../src/course/session.ts#L116) compara contra la forma y sus alternativas declaradas; no exige solo la grafía 消しゴム. El [convertidor](../../src/learning/input-conversion.ts#L9) convierte romaji al sistema seleccionado. Se inspeccionaron también el ítem y las tareas ya generadas; no se regeneraron ni se simuló una respuesta del usuario. El hiragana es aquí una representación de lectura aceptada; no se declara inválida la grafía mixta convencional del lema.
2. **Modelos visibles en gramática:** [proyección de drills](../../scripts/build-content-batches.mjs#L462) conserva `mode`, `stimulus` y objetivo estructural. La [vista de tarea](../../prototipo-ui/beginner-practice.tsx#L146) muestra `task.stimulus` antes de responder también en modo independiente. Se inspeccionó código, sin navegación ni skill de UI. La referencia visible no es un comentario editorial oculto. En G01/G04/G06/G14/G24 la forma estructural esperada ya está resuelta; eso se distingue de G07/G15/G23, donde el alumno todavía debe producir una transformación. Corregir requiere conservar la enseñanza/modelo como apoyo y disponer un estímulo que no entregue la recuperación que se pretende registrar.
3. **Corrección cerrada:** [normalise y matchesDeclaredAnswer](../../src/course/session.ts#L114) normalizan NFKC, espacios, mayúsculas y extremos; no realizan equivalencia semántica general ni borran toda puntuación. No se atribuye al sistema ninguna respuesta adicional por intuición. Los moderados G08/G09/G13/G18 se pueden resolver delimitando las consignas con las claves actuales. Las lecturas abiertas T01/T02/T05–T10 tienen modelos y criterios, sin `acceptedAnswers`: no se las juzga como si rechazaran automáticamente toda otra redacción.
4. **Escucha G24:** [audioTasksForPattern](../../scripts/build-content-batches.mjs#L80) genera tareas auditivas desde cada `audioRef`, con español y la traducción del ejemplo como única respuesta declarada. El artefacto contiene cuatro tareas separadas; los tres drills escritos son otra modalidad. La contradicción aparente entre la explicación de escucha y los drills japoneses no prueba que falte escucha. No se evaluó pronunciación ni se escucharon clips; tampoco se asume que una sola traducción exacta cubra todas las paráfrasis.
5. **Orden pedagógico:** se distinguen tareas de reconocimiento, transformación y recuperación. G12 exige un imperativo godan sin explicar su formación; G14 declara reconocimiento pero acredita estructura escrita ya mostrada; G22 enuncia una restricción que contradice su ejemplo poblacional. Se contrastaron las listas de prerrequisitos pertinentes y las explicaciones del mismo patrón; no se ha demostrado la cobertura de cada palabra auxiliar en todo el DAG.
6. **Duplicados:** el cálculo exacto confirma 9 aliases y 139 coincidencias propias, pero ese conteo solo prueba disposición técnica. En la muestra, L21/L22/L23/L25 enlazan sus ítems N5 y añaden reconocimiento de kanji frente a exposición/ausencia previa, por lo que no se marcan como graves por repetición. L20 no tiene coincidencia exacta. G15 declara la reutilización de la secuencia previa para una aplicación de ruta, y G21 amplía el deseo con てほしい. No se infiere que los 139 ítems propios tengan todos un objetivo nuevo válido: eso exigiría otra auditoría de alcance completo.
7. **Lecturas por carácter:** se comprobó presencia/rol en las 180 filas D01–D03 y se juzgaron las anotaciones de las 36 filas muestreadas. En ellas no se detectó una lectura grave incorrecta. La presencia de una anotación y las fuentes JMdict/inventario no convierten automáticamente una segmentación en pronunciación aprobada, ni prueban aprendizaje real.

## 6. Prioridad de revisión nativa y siguiente acción

**27 filas prioritarias**, marcadas en la tabla:

- Léxico: **L06, L09, L17, L19, L24, L26, L36**.

- Gramática: **G05, G08, G09, G10, G11, G13, G14, G16, G17, G19, G20, G21, G22, G23, G24**.

- Textos: **T02, T03, T06, T09, T10**.

Las prioridades lingüísticas más urgentes son **G16** (régimen de 乗り過ごす) y **G19** (uniones nominal/adjetival de はず y かもしれない), seguidas de **L19/G05/G13/G14/G23/G24/T10** para humildad, favor, permiso y jerarquía; **L24/L26/L36** para sentido y glosa; **T03** para la referencia a 火元 y la coherencia del diálogo. Los graves de estímulo visible pueden disponerse mecánicamente sin atribuir esa corrección a un hablante nativo, pero la redacción final sigue pendiente de revisión humana.

**Siguiente acción concreta:** fijar explícitamente el nuevo corte que se desea auditar en otro encargo; esta revisión se detiene ante el cambio de HEAD. Si se retoma 5236b81, las propuestas son corregir G16/G19 y retirar/reclasificar los modelos visibles de G01/G04/G06/G14/G24, resolver después los moderados, regenerar con el flujo existente y repetir R-CONTENIDO sobre un corte fijado. La reauditoría de esta muestra conocida sirve para comprobar remediación; conviene complementarla con una muestra nueva antes de inferir calidad del nivel completo. Este informe no aplica correcciones ni cierra G3.

## 7. Verificación de la entrega y límites

Se comprobó con lectura directa y cálculos pertinentes, antes del cambio: HEAD exigido, selección, hash de las 36 tablas, conteos/roles, aliases y contratos citados. La verificación final del HEAD falló porque ya era 126c3a6; por tanto no se afirma cierre satisfactorio del encargo sobre el HEAD compartido. Se comprueban aparte la integridad de los 70 juicios, el cotejo de IDs con la muestra anterior y los desgloses del Markdown; esas comprobaciones no auditan contenido del nuevo corte. No se ejecutan generadores, validadores con escritura, builds ni pruebas de UI para esta entrega.

Comando para recalcular el desglose desde los 70 juicios del informe (solo lectura):

```bash
python3 <<'PY'
from pathlib import Path
from collections import Counter
import re
p = Path("docs/plan-maestro/auditoria-n4-reauditoria-2026-10-21-sol61.md")
rows = []
for line in p.read_text().splitlines():
    m = re.match(r"^\| ([LGT]\d{2}) · ", line)
    if not m:
        continue
    cells = line.split("|")
    rows.append((m[1], cells[-3].strip().strip("*"),
                 cells[-2].strip() == "Sí"))
assert len(rows) == len({r[0] for r in rows}) == 70
assert Counter(r[0][0] for r in rows) == Counter(L=36, G=24, T=10)
for k in "LGT":
    print(k, dict(Counter(g for label, g, _ in rows if label.startswith(k))))
c = Counter(g for _, g, _ in rows)
assert c == Counter(grave=7, moderado=12, leve=6, ninguno=45), c
assert sum(n for _, _, n in rows) == 27
print("TOTAL", dict(c), "graves", f"{100*c['grave']/len(rows):.1f}%",
      "prioridad nativa", sum(n for _, _, n in rows))
PY
```

**Límites:** esta es una valoración docente de IA de una muestra conocida y estratificada, no una estimación imparcial del porcentaje de error de todas las filas N4. El porcentaje es de filas muestreadas con su máxima gravedad, no de tareas ni de lemas únicos; no se multiplica el error por cada aparición en un repaso. La evaluación de naturalidad/registro es provisional. La auditoría no acredita pronunciación, reproducción real de clips, orden completo de elegibilidad, escritura manual, habla, revisión nativa, ni uso real. Las proporciones lingüísticas y pedagógicas se publican separadas para que sea verificable qué sostiene el resultado. Las ediciones concurrentes fuera del corte quedan fuera de estos juicios.

