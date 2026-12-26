import assert from 'node:assert/strict';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { execFileSync } from 'node:child_process';
import { gunzipSync } from 'node:zlib';
import { createServer } from 'vite';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const output = path.join(root, 'output/verification/c07-meaning-decisions-d07d09-20261024');
const files = ['d07-desplazamientos-estaciones.json', 'd08-coordinacion-naturaleza.json', 'd09-forma-te.json'];
const records = [
  ['word.n5.d07.iku', ['1'], 'regresar'], ['word.n5.d07.kaeru', ['1'], 'ir'],
  ['word.n5.d07.chikatetsu', ['1'], 'tren bala'], ['word.n5.d07.shinkansen', ['1'], 'metro'],
  ['word.n5.d07.ryoukin', ['1'], 'billete'], ['word.n5.d07.kuruma', ['1'], 'bicicleta'],
  ['word.n5.d07.fune', ['1'], 'coche'], ['word.n5.d07.koutsuu', ['1'], 'semáforo'],
  ['word.n5.d07.kippu', ['1'], 'horario'], ['word.n5.d07.noriba', ['1'], 'tren'],
  ['word.n5.d07.jikokuhyou', ['1'], 'estación'], ['word.n5.d07.noru', ['1'], 'bajar del tren'],
  ['word.n5.d07.oriru', ['2'], 'subir al tren'], ['word.n5.d07.norikaeru', ['1'], 'bajar del tren'],
  ['word.n5.d07.michi', ['1'], 'semáforo'], ['word.n5.d07.kousaten', ['1'], 'estación'],
  ['word.n5.d07.shingou', ['2'], 'intersección'], ['word.n5.d07.magaru', ['2'], 'cruzar'],
  ['word.n5.d07.wataru', ['1'], 'girar'], ['word.n5.d07.tooru', ['1'], 'detenerse'],
  ['word.n5.d07.tomaru', ['1'], 'salir'], ['word.n5.d07.dekakeru', ['1'], 'regresar a casa'],
  ['word.n5.d07.issho', ['1'], 'solo'], ['word.n5.d07.hitori', ['1', '2', '4'], 'juntos'],
  ['word.n5.d07.au', ['1'], 'recibir'], ['word.n5.d07.mukaeru', ['1'], 'despedir'],
  ['word.n5.d07.shuppatsu', ['1'], 'llegada'], ['word.n5.d07.tochuu', ['1', '2'], 'destino'],
  ['word.n5.d07.g2.04.futsuu', ['1'], 'tren local'], ['word.n5.d07.g2.06.massugu', ['1'], 'curvo'],
  ['word.n5.d07.g2.08.michijun', ['1'], 'horario'],
  ['word.n5.d08.hayashi', ['1'], 'campo abierto'], ['word.n5.d08.ki', ['1','2'], 'flor'],
  ['word.n5.d08.kisetsu', ['1'], 'clima'], ['word.n5.d08.midori', ['1'], 'vegetación'],
  ['word.n5.d08.hare', ['1'], 'lluvia'], ['word.n5.d08.kaminari', ['1'], 'cielo despejado'],
  ['word.n5.d08.hikari', ['1', '2'], 'sombra'], ['word.n5.d08.hareru', ['1'], 'llover'],
  ['word.n5.d08.yamu', ['1'], 'despejarse'], ['word.n5.d08.keshiki', ['1'], 'clima'],
  ['word.n5.d08.g2.08.inaka', ['1'], 'estación de tren'],
  ['word.n5.d09.toru', ['1'], 'romper'], ['word.n5.d09.motsu', ['1'], 'soltar'],
  ['word.n5.d09.tatsu', ['1', '2'], 'sentarse'], ['word.n5.d09.asobu', ['1'], 'estudiar'],
  ['word.n5.d09.osu', ['1', '2'], 'borrar'], ['word.n5.d09.ireru', ['1'], 'sacar'],
  ['word.n5.d09.oshieru', ['1'], 'aprender'], ['word.n5.d09.dasu', ['1'], 'guardar'],
  ['word.n5.d09.kesu', ['1'], 'encender'], ['word.n5.d09.haru', ['1'], 'cortar'],
  ['word.n5.d09.kiru', ['1'], 'quitarse'], ['word.n5.d09.shukudai', ['1'], 'clase'],
  ['word.n5.d09.mondai', ['1'], 'respuesta'], ['word.n5.d09.kanji', ['1'], 'hiragana'],
  ['word.n5.d09.jugyou', ['1'], 'deberes'], ['word.n5.d09.souji', ['1'], 'cocinar'],
  ['word.n5.d09.ryouri', ['1'], 'limpiar'], ['word.n5.d09.sentaku', ['1'], 'limpiar'],
  ['word.n5.d09.sanpo', ['1'], 'correr'], ['word.n5.d09.renshuu', ['1'], 'enseñar'],
  ['word.n5.d09.yomikata', ['1', '2'], 'escritura'], ['word.n5.d09.hajimaru', ['1'], 'terminar'],
  ['word.n5.d09.kutsu', ['1'], 'sombrero'], ['word.n5.d09.denki', ['2'], 'gas'],
  ['word.n5.d09.g2.03.oku', ['1'], 'entregar'], ['word.n5.d09.g2.06.watasu', ['3'], 'colocar'],
];
const expectedIds = new Set(records.map(([id]) => id));
const baselineEntries = new Map<string, any>();
const baselineCandidates = new Set<string>();
const baselineOrder: string[] = [];
for (const file of files) {
  const original = JSON.parse(execFileSync('git', ['show', `07d9671:src/content/lexicon/${file}`], { cwd: root, encoding: 'utf8' }));
  for (const entry of original.entries) {
    baselineEntries.set(entry.id, entry);
    baselineOrder.push(entry.id);
    if (entry.acceptedMeaningsEs?.length === 1 && entry.acceptedMeaningsEs[0].includes(';')) baselineCandidates.add(entry.id);
  }
}
assert.deepEqual(baselineCandidates, expectedIds, 'La lista del check cubre exactamente las candidatas de las tres fuentes en la base indicada.');
const stripReviewedFields = entry => {
  const copy = structuredClone(entry);
  for (const key of ['meaningEs', 'acceptedMeaningsEs', 'contextAcceptedMeaningsEs', 'evidenceRevision', 'contextNoteEs', 'pos']) delete copy[key];
  for (const example of copy.examples ?? []) delete example.es;
  return copy;
};
const lexical = new Map<string, any>();
const currentOrder: string[] = [];
for (const file of files) {
  const data = JSON.parse(await readFile(path.join(root, 'src/content/lexicon', file), 'utf8'));
  assert.equal(data.level, 'N5');
  for (const entry of data.entries) {
    lexical.set(entry.id, { file, entry });
    currentOrder.push(entry.id);
    assert.deepEqual(stripReviewedFields(entry), stripReviewedFields(baselineEntries.get(entry.id)), `${entry.id}: se conservan identidad, forma, lectura, objetivos, aliases, medios y metadatos ajenos a la decisión.`);
  }
}
assert.deepEqual(currentOrder, baselineOrder, 'El orden de las entradas permanece intacto.');
assert.equal(records.length, 68, 'El alcance fijado comprende las 68 filas heredadas con glosas compuestas.');
assert.equal(new Set(records.map(([id]) => id)).size, records.length, 'No hay IDs repetidos en el inventario.');
const xml = gunzipSync(await readFile(path.join(root, 'docs/material/kanji/upstream/jmdict-ng/JMdict_e_NG.gz'))).toString('utf8');
const senseFor = (jmdictId, wanted) => {
  const marker = `<ent_seq>${jmdictId}</ent_seq>`;
  const at = xml.indexOf(marker);
  assert.notEqual(at, -1, `JMdict ${jmdictId} presente en snapshot local`);
  const start = xml.lastIndexOf('<entry>', at);
  const end = xml.indexOf('</entry>', at) + '</entry>'.length;
  const entry = xml.slice(start, end);
  const senses = [...entry.matchAll(/<sense>([\s\S]*?)<\/sense>/gu)].map(([, body], index) => {
    const glosses = [...body.matchAll(/<gloss(?: xml:lang="eng")?>([\s\S]*?)<\/gloss>/gu)].map(([, gloss]) => gloss.replaceAll('&amp;', '&').replaceAll('&lt;', '<').replaceAll('&gt;', '>'));
    const pos = [...body.matchAll(/<pos>(.*?)<\/pos>/gu)].map(([, value]) => value);
    return { senseId: String(index + 1), pos, glosses };
  });
  return wanted.map(id => {
    const sense = senses.find(value => value.senseId === id);
    assert.ok(sense?.glosses.length, `JMdict ${jmdictId} sense ${id} has concrete gloss`);
    return sense;
  });
};

const server = await createServer({ root, configFile: false, logLevel: 'silent', appType: 'custom', server: { middlewareMode: true } });
try {
  const { lessons } = await server.ssrLoadModule('/src/course/catalog-runtime.ts');
  const { freshSession, recordAnswer } = await server.ssrLoadModule('/src/course/session.ts');
  const evidence: Array<Record<string, any>> = [];
  const checks: Array<Record<string, any>> = [];
  for (const [rawId, senseIds, negative] of records) {
    const id = String(rawId);
    const { file, entry } = lexical.get(id) ?? {};
    const original = baselineEntries.get(id);
    assert.ok(entry, `${id} remains in assigned lexical source`);
    assert.match(entry.source?.lexicon ?? '', /^JMdict:\d+$/u);
    assert.equal(entry.evidenceRevision, 2, `${id}: evaluation revision bumped`);
    assert.ok(Array.isArray(entry.acceptedMeaningsEs) && entry.acceptedMeaningsEs.length > 0);
    assert.ok(entry.acceptedMeaningsEs.every(value => typeof value === 'string' && value.trim() && !value.includes(';')), `${id}: accepted variants are independently answerable`);
    assert.equal(entry.meaningEs, entry.acceptedMeaningsEs[0], `${id}: primary meaning is a complete answer`);
    const jmdictId = Number(entry.source.lexicon.slice('JMdict:'.length));
    const senses = senseFor(jmdictId, senseIds);
    const lessonIndex = lessons.findIndex(lesson => lesson.id === entry.lessonId);
    assert.notEqual(lessonIndex, -1, `${id}: course lesson exists in SSR catalog`);
    const task = { id: `meaning-decision.${id}`, itemId: id, objectiveId: `obj.${id}.lexical-meaning-retrieval`, kind: 'meaning', mode: 'independent', evidenceRevision: entry.evidenceRevision };
    const item = { id, meaning: entry.meaningEs, meanings: entry.acceptedMeaningsEs, forms: [entry.reading] };
    for (const answer of entry.acceptedMeaningsEs) {
      const session = { ...freshSession(), started: true, phase: 'practice', lessonIndex, answer };
      const recorded = recordAnswer(session, false, item, task);
      assert.equal(recorded.attempts.at(-1).outcome, 'correct', `${id}: positive variant ${answer}`);
      assert.equal(recorded.attempts.at(-1).evidenceRevision, 2);
      checks.push({ id, answer, outcome: 'correct', evidenceRevision: 2 });
    }
    const wrongSession = { ...freshSession(), started: true, phase: 'practice', lessonIndex, answer: negative };
    const rejected = recordAnswer(wrongSession, false, item, task);
    assert.equal(rejected.attempts.at(-1).outcome, 'wrong', `${id}: plausible contrast ${negative}`);
    checks.push({ id, answer: negative, outcome: 'wrong', evidenceRevision: 2 });

    const customDecision = {
      'word.n5.d07.iku': 'JMdict s1 dice “to go / to move towards”; 学校へ行きます orienta el movimiento hacia la escuela. «Ir» y «ir a» expresan esa misma llegada dirigida por へ, así que cualquiera responde por sí sola.',
      'word.n5.d07.kaeru': 'JMdict s1 dice “to return / to come home / to go back”; 家へ帰ります fija la casa como destino de regreso. «Volver» y «regresar» son equivalentes completos aquí.',
      'word.n5.d07.chikatetsu': 'JMdict s1 define subway/metro/underground railway; で marca el medio de transporte para ir a la escuela. «Metro» y «tren subterráneo» nombran el mismo transporte sin necesitar ambas glosas.',
      'word.n5.d07.shinkansen': 'JMdict s1 identifica Shinkansen/bullet train; el ejemplo declara que es rápido. El nombre propio «Shinkansen» y «tren bala» son respuestas independientes para el servicio ferroviario japonés.',
      'word.n5.d07.ryoukin': 'JMdict s1 ofrece fee/charge/fare; 高い califica el importe pagado por el servicio. «Tarifa» y «precio del servicio» nombran ese importe.',
      'word.n5.d07.kuruma': 'JMdict s1 dice car/automobile/vehicle; 車で modifica el viaje a la escuela como medio. «Coche» y «automóvil» son equivalentes para este vehículo, no la acepción de rueda de s2.',
      'word.n5.d07.fune': 'JMdict s1 dice ship/boat/watercraft/vessel; で lo presenta como medio para ir. «Barco» y «embarcación» identifican el mismo vehículo acuático.',
      'word.n5.d07.koutsuu': 'JMdict s1 contempla traffic y transportation; la oración califica 交通 como conveniente, lectura natural del transporte/circulación. «Tráfico» y «transporte» se aceptan por separado para ese término general.',
      'word.n5.d07.kippu': 'JMdict s1 glosa ticket; comprar 切符 en 買います nombra un título de transporte. «Billete» y «boleto» son variantes regionales válidas del mismo objeto.',
      'word.n5.d07.noriba': 'JMdict s1 lista lugares de embarque, parada y plataforma; 駅 contextualiza aquí el andén. «Andén» es la realización ferroviaria y «lugar de embarque» la categoría general.',
      'word.n5.d07.jikokuhyou': 'JMdict s1 dice timetable/schedule; 見ます permite consultar ese cuadro. «Horario» y «tabla de horarios» designan por separado la misma programación.',
      'word.n5.d07.noru': 'JMdict s1 describe abordar o subir a tren, avión, bus o barco; 電車に identifica el tren. «Subir al tren» y «montar en el tren» expresan la acción completa.',
      'word.n5.d07.oriru': 'JMdict s2 dice alight/get off/disembark; 駅で marca el lugar donde se baja del vehículo. «Bajar de» y «apearse» son variantes de esa salida del transporte.',
      'word.n5.d07.norikaeru': 'JMdict s1 dice transfer/change bus or train; el tren y la estación del ejemplo sitúan el cambio de servicio. «Hacer transbordo» y «cambiar de vehículo» son dos formulaciones suficientes.',
      'word.n5.d07.michi': 'JMdict s1 agrupa road/path/street; 道はここです localiza una vía. «Camino» y «calle» caben en ese sentido de vía, sin tener que escribir ambas.',
      'word.n5.d07.kousaten': 'JMdict s1 dice crossing/intersection; どこ pregunta por el punto donde se cruzan vías. «Intersección» y «cruce» nombran ese mismo lugar.',
      'word.n5.d07.magaru': 'JMdict s2 dice “to turn”; ここで limita el giro a este punto de la ruta. «Girar» y «doblar» son verbos independientes para cambiar de dirección.',
      'word.n5.d07.wataru': 'JMdict s1 dice cross over/go across; 道を渡ります expresa pasar de un lado de la calle al otro. «Cruzar» y «atravesar» transmiten esa acción.',
      'word.n5.d07.tooru': 'JMdict s1 dice go by/go past/go along; 道を establece el camino por el que se pasa. «Pasar por» y «atravesar» son respuestas que no añaden otro objeto ni sentido.',
      'word.n5.d07.tomaru': 'JMdict s1 dice stop moving/come to a stop; 信号の前で da el punto donde cesa el movimiento. «Pararse» y «detenerse» son equivalentes intransitivos en esta oración.',
      'word.n5.d07.dekakeru': 'JMdict s1 dice go out/leave/depart; 家から marca el punto de partida. «Salir» basta, y «ir a algún lugar» explicita la salida con destino implícito.',
      'word.n5.d07.issho': 'JMdict s1 dice doing together; 友達と identifica a la compañía y 一緒に acompaña 行きます. «Juntos» y «en compañía» describen esa acción compartida.',
      'word.n5.d07.hitori': 'JMdict s1/s2/s4 cubre una persona, estar solo y alone; で駅へ行きます expresa viajar sin compañía. «Solo» es la lectura de la frase y «una persona» la acepción nominal del mismo lema.',
      'word.n5.d07.au': 'JMdict s1 dice meet/encounter/see; 駅で友達に marca el encuentro con una persona. «Encontrarse», «encontrarse con» y «ver a alguien» funcionan sin combinarse.',
      'word.n5.d07.mukaeru': 'JMdict s1 dice go out to meet/receive/welcome; 空港 y 友達 describen ir a recibir a quien llega. «Recibir» y «ir a buscar» son realizaciones válidas de ese encuentro de llegada.',
      'word.n5.d07.shuppatsu': 'JMdict s1 dice departure/leaving/setting off; 駅から marca desde dónde empieza el trayecto. «Salida» y «partida» nombran por separado ese comienzo.',
      'word.n5.d07.tochuu': 'JMdict s1/s2 cubre en route y midway; 学校へ行く fija un trayecto y 途中で ubica el descanso dentro de él. «En el camino» y «a mitad de trayecto» responden por sí solas en ese marco.',
      'word.n5.d07.g2.08.michijun': 'JMdict s1 dice route/way/course/directions; el término de ruta de la unidad admite «ruta» y «indicaciones» como respuestas autónomas sobre cómo llegar.',
      'word.n5.d08.hayashi': 'JMdict s1 dice wood/forest/grove/copse; 林は静かです sitúa el término en un paisaje natural. «Arboleda», «bosque» y «bosquecillo» son nombres de esa agrupación de árboles.',
      'word.n5.d08.kisetsu': 'JMdict s1 dice season/time of year; 寒い califica el periodo anual. «Estación del año» y «temporada» expresan ese intervalo temporal.',
      'word.n5.d08.hare': 'JMdict s1 dice clear/fine weather; 今日は晴れです describe el estado del cielo hoy. «Cielo despejado» y «tiempo soleado» son respuestas completas para ese tiempo.',
      'word.n5.d08.hikari': 'JMdict s1/s2 da light e illumination/ray/beam/glow; 太陽の光 identifica la fuente solar. «Luz» y «resplandor» recogen ese fenómeno visible sin pedir una lista de matices.',
      'word.n5.d08.hareru': 'JMdict s1 dice clear up/be sunny; 午後は晴れます sitúa el cambio de tiempo por la tarde. «Despejarse» y «ponerse soleado» expresan el mismo cambio atmosférico.',
      'word.n5.d08.yamu': 'JMdict s1 dice cease/stop/be over; 雨が es el sujeto explícito, por eso se acota a parar la lluvia. «Parar», «cesar» y «dejar de llover» son traducciones independientes de esa cesación.',
      'word.n5.d08.keshiki': 'JMdict s1 dice scenery/scene/landscape; 山の景色 nombra lo que se contempla desde la montaña. «Paisaje» y «vista» sirven como nombres de esa escena.',
      'word.n5.d08.g2.08.inaka': 'JMdict s1 dice rural area/countryside; la ficha de esta unidad enseña 田舎 como entorno rural. «Campo» y «zona rural» son formas completas de nombrarlo.',
      'word.n5.d09.toru': 'JMdict s1 dice take/pick up/grab; これを取ります selecciona recoger/tomar un objeto. «Tomar» y «coger» son respuestas independientes en ese uso transitivo.',
      'word.n5.d09.motsu': 'JMdict s1 dice hold/carry; 本を持ちます ofrece el libro como objeto llevado o sostenido. «Llevar», «sostener» y «tener en la mano» describen ese manejo físico.',
      'word.n5.d09.tatsu': 'JMdict s1/s2 distingue levantarse y mantenerse de pie; ここに立ちます da la postura en un lugar. «Ponerse de pie» y «estar de pie» son lecturas admitidas de la forma sin exigir ambas.',
      'word.n5.d09.asobu': 'JMdict s1 dice play/enjoy oneself; ここで localiza la actividad recreativa. «Jugar» y «divertirse» funcionan como respuestas completas para ese uso.',
      'word.n5.d09.osu': 'JMdict s1/s2 incluye push y press/push a button; これを押します deja abierto empujar o pulsar un control. Se aceptan ambas acciones documentadas, cada una sola.',
      'word.n5.d09.ireru': 'JMdict s1 dice put in/let in/take in; 水を入れます expresa introducir agua en un recipiente. «Poner dentro» e «introducir» describen esa colocación.',
      'word.n5.d09.haru': 'JMdict s1 dice stick/paste/affix; ここに fija el lugar donde se adhiere algo. «Pegar» y «fijar» cubren esa acción sin agregar un objeto específico.',
      'word.n5.d09.kiru': 'JMdict s1 dice wear/put on from the shoulders down; 着ます en la rutina diaria expresa llevar ropa puesta. «Vestirse» y «ponerse ropa» son formulaciones independientes.',
      'word.n5.d09.shukudai': 'JMdict s1 dice homework/assignment; 宿題があります afirma que hay tarea asignada. «Tarea» y «deberes» son equivalentes escolares en esta fila.',
      'word.n5.d09.kanji': 'JMdict s1 da kanji/Chinese character; 漢字を読みます habla de leer esos caracteres. Se acepta el nombre japonés «kanji» o su descripción «carácter chino».',
      'word.n5.d09.jugyou': 'JMdict s1 incluye lesson/class/teaching; 授業があります se refiere a una sesión de clase. «Clase» y «lección» son traducciones posibles de esa actividad docente.',
      'word.n5.d09.souji': 'JMdict s1 asocia cleaning con la forma verbal de 掃除する; 毎日、掃除します pide la acción, mientras «limpieza» traduce el sustantivo. Ambas formas son respuestas aisladas válidas.',
      'word.n5.d09.ryouri': 'JMdict s1 recoge cooking/cuisine; 料理する en 毎日、料理します expresa cocinar. «Cocina» nombra el campo/actividad y «cocinar» la acción con する.',
      'word.n5.d09.sentaku': 'JMdict s1 dice washing/laundry; 洗濯します activa el nombre verbal para lavar ropa. «Lavado de ropa» y «lavar la ropa» contestan desde la forma nominal y la acción.',
      'word.n5.d09.sanpo': 'JMdict s1 define walk/stroll; 毎日、散歩します expresa salir a pasear. «Paseo» es el nombre y «pasear» su uso verbal con する.',
      'word.n5.d09.renshuu': 'JMdict s1 dice practice/training/drill; 練習します expresa practicar de forma repetida. «Práctica» y «practicar» son respuestas autónomas para el nombre verbal.',
      'word.n5.d09.yomikata': 'JMdict s1/s2 da reading/pronunciation/way of reading; la pregunta この漢字の読み方は何ですか busca cómo leer el kanji. «Lectura», «pronunciación» y «manera de leer» responden a esa pregunta.',
      'word.n5.d09.hajimaru': 'JMdict s1 dice begin/start/commence; 授業が marca la clase como sujeto que empieza. «Empezar» y «comenzar» conservan la construcción intransitiva sin inventar un objeto.',
      'word.n5.d09.kutsu': 'JMdict s1 incluye shoe/shoes/footwear; 靴はここにあります muestra calzado en plural español. «Zapato» y «calzado» son nombres válidos para la categoría.',
      'word.n5.d07.g2.04.futsuu': 'Se seleccionó JMdict s1 y la oración 普通です, que solo permite «normal»; s3 «local train» queda fuera porque aquí no hay contexto de transporte.',
      'word.n5.d07.g2.06.massugu': 'JMdict s1 respalda «recto/derecho» y まっすぐです es predicativo; se retiró «directamente» porque sería una lectura adverbial sin trayecto en el ejemplo.',
      'word.n5.d07.shingou': 'Se citó JMdict s2 (traffic light) para 信号を見ます; se mantiene «semáforo» y se amplía a «señal de tránsito», mientras «señal» sola queda demasiado amplia para la fila vial.',
      'word.n5.d08.ki': 'JMdict s1 tree y s2 wood respaldan árbol y madera; 木があります admite ambas lecturas sin un referente que las distinga. La palabra aislada no exige recitar las dos.',
      'word.n5.d08.midori': 'Se eligió JMdict s1 (green): 葉は緑です atribuye un color a la hoja; la lectura nominal «vegetación» de s2 no aparece.',
      'word.n5.d08.kaminari': 'JMdict s1 incluye thunder/lightning, pero 雷が多いです se tradujo con el sonido «trueno»; se excluyó «tormenta eléctrica», que nombra un fenómeno más amplio.',
      'word.n5.d09.oshieru': '先生が教えます identifica la acción docente de JMdict s1; se prefirió «explicar» como variante y se quitó «decir», que puede sugerir el sentido distinto de informar un dato (s2).',
      'word.n5.d09.dasu': 'これを出します corresponde a sacar algo (JMdict s1); «entregar» se excluyó porque no hay destinatario ni material que se presente.',
      'word.n5.d09.kesu': '名前を消します activa borrar (JMdict s1); se retiró «apagar» de s2 porque el objeto es un nombre, no una luz o aparato.',
      'word.n5.d09.mondai': 'この問題があります se refiere a un problema/asunto; no hay prueba ni pregunta de examen que haga válida «ejercicio» en esta oración.',
      'word.n5.d09.denki': '電気を消します exige la luz eléctrica de JMdict s2; «electricidad» de s1 es un concepto más amplio que no se apaga como objeto de esta frase.',
      'word.n5.d09.g2.03.oku': 'Se seleccionó JMdict s1 poner/colocar; la forma 置きます sin objeto o lugar no ofrece evidencia para aceptar «dejar atrás» de s2.',
      'word.n5.d09.g2.06.watasu': 'Se seleccionó JMdict s3 hand over/pass; 渡します está en el tema de acciones y peticiones. El s1 de atravesar requiere un espacio ausente en este ejemplo.',
    };
    const originalSegments = original.meaningEs.split(';').map(value => value.trim());
    const rejectedSegments = originalSegments.filter(value => !entry.acceptedMeaningsEs.some(answer => answer.toLocaleLowerCase('es') === value.toLocaleLowerCase('es')));
    assert.ok(customDecision[String(id)], `${id}: requiere una razón de decisión individual`);
    const reason = customDecision[String(id)];
    evidence.push({ id, file, lemma: entry.lemma, reading: entry.reading, jmdictId, selectedSenses: senses,
      partOfSpeech: entry.pos, contextNoteEs: entry.contextNoteEs,
      example: { id: entry.examples[0].id, ja: entry.examples[0].ja, es: entry.examples[0].es },
      originalMeaningEs: original.meaningEs, originalSegments, rejectedSegments,
      meaningEs: entry.meaningEs, acceptedMeaningsEs: entry.acceptedMeaningsEs, decision: reason });
  }
  assert.equal(evidence.length, 68);
  assert.deepEqual(new Set(evidence.map(row => row.id)), expectedIds);
  const byFile = Object.fromEntries(files.map(file => [file, evidence.filter(row => row.file === file).length]));
  await mkdir(output, { recursive: true });
  await writeFile(path.join(output, 'decisions-by-id.json'), JSON.stringify({ date: '2026-10-24', source: 'Local JMdict_e_NG.gz snapshot (CC BY-SA 4.0)', candidateCount: evidence.length, byFile, rows: evidence }, null, 2) + '\n');
  await writeFile(path.join(output, 'ssr-record-answer.json'), JSON.stringify({ candidateCount: evidence.length, acceptedVariantChecks: checks.filter(value => value.outcome === 'correct').length,
    contrastChecks: checks.filter(value => value.outcome === 'wrong').length, checks }, null, 2) + '\n');
  console.log(`C07 meaning decisions: ${evidence.length} rows (D07 ${byFile[files[0]]}, D08 ${byFile[files[1]]}, D09 ${byFile[files[2]]}); ${checks.filter(value => value.outcome === 'correct').length} accepted variants correct; ${checks.filter(value => value.outcome === 'wrong').length} contextual contrasts rejected; evidence ${path.relative(root, output)}.`);
} finally { await server.close(); }
