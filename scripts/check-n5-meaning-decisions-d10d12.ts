import assert from 'node:assert/strict';
import { mkdir, readFile, readdir, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { gunzipSync } from 'node:zlib';
import { createServer } from 'vite';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const output = path.join(root, 'output/verification/c07-meaning-decisions-d10d12-20261024');
const files = ['d10-gustos-habilidades.json', 'd11-invitaciones-planes-motivos.json', 'd12-comparacion-lectura-integrada.json'];
const reviewed = {
  "word.n5.d10.shumi": {
    "before": "afición; pasatiempo",
    "after": [
      "afición",
      "pasatiempo"
    ]
  },
  "word.n5.d10.hima": {
    "before": "tiempo libre; estar libre",
    "after": [
      "estar libre",
      "tiempo libre"
    ]
  },
  "word.n5.d10.suki": {
    "before": "gustar; ser de gusto",
    "after": [
      "gustar"
    ]
  },
  "word.n5.d10.kirai": {
    "before": "no gustar; desagradable",
    "after": [
      "no gustar"
    ]
  },
  "word.n5.d10.daisuki": {
    "before": "gustar mucho; encantar",
    "after": [
      "gustar mucho",
      "encantar"
    ]
  },
  "word.n5.d10.daiji": {
    "before": "importante; serio",
    "after": [
      "importante"
    ]
  },
  "word.n5.d10.undou": {
    "before": "ejercicio; actividad física",
    "after": [
      "ejercicio",
      "actividad física"
    ]
  },
  "word.n5.d10.eigakan": {
    "before": "cine; sala de cine",
    "after": [
      "cine",
      "sala de cine"
    ]
  },
  "word.n5.d10.manga": {
    "before": "manga; cómic",
    "after": [
      "manga",
      "cómic"
    ]
  },
  "word.n5.d10.gaikoku": {
    "before": "país extranjero; extranjero",
    "after": [
      "país extranjero",
      "extranjero"
    ]
  },
  "word.n5.d10.kotoba": {
    "before": "palabra; lenguaje",
    "after": [
      "palabra",
      "lenguaje"
    ]
  },
  "word.n5.d10.bijutsu": {
    "before": "bellas artes; arte",
    "after": [
      "arte",
      "bellas artes"
    ]
  },
  "word.n5.d10.kokugo": {
    "before": "lengua nacional; asignatura de lengua",
    "after": [
      "asignatura de lengua",
      "lengua nacional"
    ]
  },
  "word.n5.d10.jouzu": {
    "before": "hábil; bueno en algo",
    "after": [
      "hábil",
      "bueno en algo"
    ]
  },
  "word.n5.d10.heta": {
    "before": "poco hábil; malo en algo",
    "after": [
      "poco hábil",
      "malo en algo"
    ]
  },
  "word.n5.d10.tokui": {
    "before": "ser bueno en; ser algo que se da bien",
    "after": [
      "ser bueno en",
      "ser algo que se da bien"
    ]
  },
  "word.n5.d10.nigate": {
    "before": "ser poco hábil en; costar",
    "after": [
      "ser poco hábil en",
      "costar"
    ]
  },
  "word.n5.d10.wakaru": {
    "before": "entender; comprender",
    "after": [
      "entender",
      "comprender"
    ]
  },
  "word.n5.d10.gakki": {
    "before": "periodo escolar; semestre",
    "after": [
      "periodo escolar",
      "semestre"
    ]
  },
  "word.n5.d10.e": {
    "before": "dibujo; pintura",
    "after": [
      "dibujo",
      "pintura"
    ]
  },
  "word.n5.d10.sakubun": {
    "before": "composición; redacción",
    "after": [
      "composición",
      "redacción"
    ]
  },
  "word.n5.d10.hoshii": {
    "before": "querer; desear (un objeto)",
    "after": [
      "querer",
      "desear (un objeto)"
    ]
  },
  "word.n5.d10.dekiru": {
    "before": "poder; saber hacer; ser posible",
    "after": [
      "saber hacer",
      "poder",
      "ser posible"
    ]
  },
  "word.n5.d10.shiai": {
    "before": "partido; competición",
    "after": [
      "partido",
      "competición"
    ]
  },
  "word.n5.d10.ji": {
    "before": "carácter; letra",
    "after": [
      "carácter",
      "letra"
    ]
  },
  "word.n5.d10.egaku": {
    "before": "dibujar; representar",
    "after": [
      "dibujar",
      "representar"
    ]
  },
  "word.n5.d11.shoutai": {
    "before": "invitación; invitar",
    "after": [
      "invitación",
      "invitar"
    ]
  },
  "word.n5.d11.yotei": {
    "before": "plan; agenda prevista",
    "after": [
      "plan",
      "agenda prevista"
    ]
  },
  "word.n5.d11.yakusoku": {
    "before": "promesa; cita acordada",
    "after": [
      "cita acordada",
      "promesa"
    ]
  },
  "word.n5.d11.tsugou": {
    "before": "conveniencia; disponibilidad",
    "after": [
      "disponibilidad",
      "conveniencia"
    ]
  },
  "word.n5.d11.yoyaku": {
    "before": "reserva; reservación",
    "after": [
      "reserva",
      "reservación"
    ]
  },
  "word.n5.d11.kondo": {
    "before": "esta vez; la próxima vez",
    "after": [
      "la próxima vez",
      "esta vez"
    ]
  },
  "word.n5.d11.yuugata": {
    "before": "atardecer; última parte de la tarde",
    "after": [
      "atardecer",
      "última parte de la tarde"
    ]
  },
  "word.n5.d11.jikan": {
    "before": "tiempo; duración",
    "after": [
      "tiempo",
      "duración"
    ]
  },
  "word.n5.d11.henji": {
    "before": "respuesta; contestación",
    "after": [
      "respuesta",
      "contestación"
    ]
  },
  "word.n5.d11.zannen": {
    "before": "lamentable; qué pena",
    "after": [
      "qué pena",
      "lamentable"
    ]
  },
  "word.n5.d11.sanka": {
    "before": "participación; participar",
    "after": [
      "participar",
      "participación"
    ]
  },
  "word.n5.d11.kotowaru": {
    "before": "rechazar; declinar",
    "after": [
      "rechazar",
      "declinar"
    ]
  },
  "word.n5.d11.kinjo": {
    "before": "vecindario; alrededores",
    "after": [
      "vecindario",
      "alrededores"
    ]
  },
  "word.n5.d11.riyuu": {
    "before": "razón; motivo",
    "after": [
      "razón",
      "motivo"
    ]
  },
  "word.n5.d11.isogashii": {
    "before": "ocupado; con mucho que hacer",
    "after": [
      "ocupado",
      "con mucho que hacer"
    ]
  },
  "word.n5.d11.youji": {
    "before": "asunto; diligencia",
    "after": [
      "asunto",
      "diligencia"
    ]
  },
  "word.n5.d11.tetsudau": {
    "before": "ayudar; echar una mano",
    "after": [
      "ayudar",
      "echar una mano"
    ]
  },
  "word.n5.d11.tanomu": {
    "before": "pedir; encargar",
    "after": [
      "pedir",
      "encargar"
    ]
  },
  "word.n5.d11.tasukeru": {
    "before": "ayudar; socorrer",
    "after": [
      "ayudar",
      "socorrer"
    ]
  },
  "word.n5.d11.nimotsu": {
    "before": "equipaje; paquete",
    "after": [
      "equipaje",
      "paquete"
    ]
  },
  "word.n5.d11.hakobu": {
    "before": "transportar; llevar",
    "after": [
      "transportar",
      "llevar"
    ]
  },
  "word.n5.d11.muri": {
    "before": "imposible; excesivo",
    "after": [
      "imposible",
      "excesivo"
    ]
  },
  "word.n5.d11.hitsuyou": {
    "before": "necesario; necesidad",
    "after": [
      "necesario",
      "necesidad"
    ]
  },
  "word.n5.d11.guai": {
    "before": "estado; condición física",
    "after": [
      "estado de salud",
      "estado",
      "condición física"
    ]
  },
  "word.n5.d11.kimeru": {
    "before": "decidir; fijar",
    "after": [
      "decidir",
      "fijar"
    ]
  },
  "word.n5.d11.kimaru": {
    "before": "quedar decidido; fijarse",
    "after": [
      "quedar decidido",
      "quedar fijado"
    ]
  },
  "word.n5.d11.henkou": {
    "before": "cambio; modificar",
    "after": [
      "modificar",
      "cambio"
    ]
  },
  "word.n5.d11.kawari": {
    "before": "sustitución; en lugar de",
    "after": [
      "en lugar de",
      "sustitución"
    ]
  },
  "word.n5.d11.tashika": {
    "before": "cierto; si no recuerdo mal",
    "after": [
      "si no recuerdo mal",
      "cierto"
    ]
  },
  "word.n5.d11.kanarazu": {
    "before": "sin falta; necesariamente",
    "after": [
      "sin falta",
      "necesariamente"
    ]
  },
  "word.n5.d11.kimochi": {
    "before": "sentimiento; sensación",
    "after": [
      "sentimiento",
      "sensación"
    ]
  },
  "word.n5.d11.okureru": {
    "before": "llegar tarde; retrasarse",
    "after": [
      "llegar tarde",
      "retrasarse"
    ]
  },
  "word.n5.d11.soudan": {
    "before": "consulta; consultar",
    "after": [
      "consultar",
      "consulta"
    ]
  },
  "word.n5.d11.g2.06.renraku": {
    "before": "comunicación; contactar",
    "after": [
      "contacto",
      "comunicación",
      "contactar"
    ]
  },
  "word.n5.d12.g2.03.hantai": {
    "before": "opuesto/a; contrario/a",
    "after": [
      "opuesto",
      "opuesta",
      "contrario",
      "contraria"
    ]
  },
  "word.n5.d12.g2.04.betsu": {
    "before": "otro/a; diferente",
    "after": [
      "diferente",
      "otro",
      "otra"
    ]
  }
};
const variants = {
  'word.n5.d10.shumi': ['afición', 'pasatiempo'], 'word.n5.d10.daisuki': ['gustar mucho', 'encantar'],
  'word.n5.d10.eigakan': ['cine', 'sala de cine'], 'word.n5.d10.manga': ['manga', 'cómic'],
  'word.n5.d10.jouzu': ['hábil', 'bueno en algo'], 'word.n5.d10.heta': ['poco hábil', 'malo en algo'],
  'word.n5.d10.tokui': ['ser bueno en', 'ser algo que se da bien'], 'word.n5.d10.nigate': ['ser poco hábil en', 'costar'],
  'word.n5.d10.wakaru': ['entender', 'comprender'], 'word.n5.d10.bijutsu': ['arte', 'bellas artes'], 'word.n5.d10.kotoba': ['palabra', 'lenguaje'], 'word.n5.d10.gakki': ['periodo escolar', 'semestre'],
  'word.n5.d10.sakubun': ['composición', 'redacción'], 'word.n5.d10.hoshii': ['querer', 'desear (un objeto)'],
  'word.n5.d10.shiai': ['partido', 'competición'], 'word.n5.d10.ji': ['carácter', 'letra'],
  'word.n5.d11.shoutai': ['invitación', 'invitar'], 'word.n5.d11.yotei': ['plan', 'agenda prevista'], 'word.n5.d11.henji': ['respuesta', 'contestación'], 'word.n5.d11.sanka': ['participar', 'participación'], 'word.n5.d11.nimotsu': ['equipaje', 'paquete'], 'word.n5.d11.henkou': ['modificar', 'cambio'], 'word.n5.d11.kimeru': ['decidir', 'fijar'], 'word.n5.d11.kimaru': ['quedar decidido', 'quedar fijado'], 'word.n5.d11.kawari': ['en lugar de', 'sustitución'], 'word.n5.d11.yoyaku': ['reserva', 'reservación'], 'word.n5.d11.zannen': ['qué pena', 'lamentable'],
  'word.n5.d11.kotowaru': ['rechazar', 'declinar'], 'word.n5.d11.kinjo': ['vecindario', 'alrededores'],
  'word.n5.d11.riyuu': ['razón', 'motivo'], 'word.n5.d11.isogashii': ['ocupado', 'con mucho que hacer'],
  'word.n5.d11.hakobu': ['transportar', 'llevar'],
  'word.n5.d11.kanarazu': ['sin falta', 'necesariamente'],
  'word.n5.d11.okureru': ['llegar tarde', 'retrasarse'], 'word.n5.d12.g2.03.hantai': ['opuesto','opuesta','contrario','contraria'],
};
const selectedSense = {
  'word.n5.d10.hima': 5, 'word.n5.d10.kotoba': 2, 'word.n5.d10.kokugo': 2, 'word.n5.d10.tokui': 2,
  'word.n5.d10.wakaru': 1, 'word.n5.d10.dekiru': 2, 'word.n5.d11.yakusoku': 2, 'word.n5.d11.tsugou': 1,
  'word.n5.d11.kondo': 2, 'word.n5.d11.jikan': 1, 'word.n5.d11.kotowaru': 1, 'word.n5.d11.tasukeru': 2,
  'word.n5.d11.muri': 2, 'word.n5.d11.hitsuyou': 1, 'word.n5.d11.guai': 2, 'word.n5.d11.kawari': 1,
  'word.n5.d11.tashika': 3, 'word.n5.d11.kimochi': 1, 'word.n5.d11.renraku': 1,
  'word.n5.d12.g2.03.hantai': 2, 'word.n5.d12.g2.04.betsu': 2,
};
const rationale = {
  'word.n5.d10.shumi': '趣味は何ですか pregunta por afición/hobby; «pasatiempo» es equivalente español y se acepta por separado.',
  'word.n5.d10.hima': '暇です predica disponibilidad de la persona el domingo; el sentido nominal «tiempo libre» no debe exigirse junto al adjetivo «estar libre».',
  'word.n5.d10.suki': '映画が好きです expresa preferencia por el cine; se evita la perífrasis poco natural «ser de gusto».',
  'word.n5.d10.kirai': '魚が嫌いです expresa desagrado; la respuesta evaluada es la preferencia negativa, no una propiedad objetiva del pescado.',
  'word.n5.d10.daisuki': '猫が大好きです intensifica el gusto; «encantar» se acepta como equivalente separado de «gustar mucho».',
  'word.n5.d10.daiji': '友達は大事です atribuye importancia a las amistades; «serio» corresponde a otra acepción y no a esta valoración.',
  'word.n5.d10.undou': '運動します describe ejercicio físico diario; se excluyen campaña o movimiento, sentidos que el ejemplo no expresa.',
  'word.n5.d10.eigakan': '映画館へ行きます nombra el lugar al que se va a ver cine; «sala de cine» es opción equivalente separada.',
  'word.n5.d10.manga': '漫画を読みます nombra el tipo de lectura; «cómic» es equivalente español y queda como respuesta independiente.',
  'word.n5.d10.gaikoku': '外国へ行きます refiere a un país extranjero como destino; el adjetivo/persona «extranjero» no es la respuesta nominal contextual.',
  'word.n5.d10.kotoba': 'この言葉を聞きます enfoca una expresión audible; la entrada JMdict también incluye language, así que palabra/lenguaje quedan como respuestas separadas.',
  'word.n5.d10.bijutsu': '美術が好きです habla de arte; «bellas artes» es la traducción habitual de esa categoría y se acepta por separado.',
  'word.n5.d10.kokugo': '国語の宿題 sitúa el término como materia escolar japonesa; «lengua nacional» no identifica la función de la tarea en este ejemplo.',
  'word.n5.d10.jouzu': '歌が上手です evalúa destreza al cantar; «bueno en algo» se acepta separadamente como paráfrasis de habilidad.',
  'word.n5.d10.heta': 'ピアノが下手です evalúa poca destreza tocando; «malo en algo» es una paráfrasis válida, no un segundo requisito.',
  'word.n5.d10.tokui': '水泳が得意です indica una habilidad destacada; «ser algo que se da bien» es paráfrasis equivalente aceptada aparte.',
  'word.n5.d10.nigate': '水泳が苦手です expresa falta de soltura; «costar» describe la misma dificultad en español sin sumar otra acepción.',
  'word.n5.d10.wakaru': 'この言葉が分かります afirma comprensión de una palabra; entender y comprender se registran como opciones separadas.',
  'word.n5.d10.gakki': '今学期 identifica un tramo del calendario escolar; «semestre» es una variante regional válida de «periodo escolar».',
  'word.n5.d10.e': '絵を見ます refiere a una imagen dibujada que se mira; «pintura» podría nombrar una obra, pero no es necesaria para esta respuesta.',
  'word.n5.d10.sakubun': '作文を書きます pide producir una composición escrita; «redacción» es equivalente español, aceptado por separado.',
  'word.n5.d10.hoshii': '本が欲しいです expresa querer un libro; se acepta «desear» como verbo equivalente, sin requerir los dos.',
  'word.n5.d10.dekiru': '料理ができます comunica capacidad para cocinar; «ser posible» es una lectura impersonal que no corresponde al sujeto implícito de habilidad.',
  'word.n5.d10.shiai': '試合を見ます nombra un encuentro deportivo; «competición» es variante contextual válida aceptada separadamente.',
  'word.n5.d10.ji': '字を書きます se refiere al carácter/letra escrita; el sentido de caligrafía/estilo de escritura no se pide en esta oración.',
  'word.n5.d10.egaku': '絵を描きます describe trazar o pintar una imagen; «representar» puede ser más amplio y no hace falta para el objetivo básico.',
  'word.n5.d11.shoutai': '招待します realiza la acción de invitar; JMdict también da invitation para el sustantivo, y ambas formas españolas son respuestas autónomas.',
  'word.n5.d11.yotei': '今週の予定 pregunta por lo previsto esta semana; plan y agenda prevista son traducciones separadas aceptables.',
  'word.n5.d11.yakusoku': '日曜日に友達と会う約束があります fija un encuentro con fecha; «promesa» sugeriría una afirmación/compromiso, no esta cita acordada.',
  'word.n5.d11.tsugou': '都合がいいですか pregunta si la tarde está disponible; se elige disponibilidad, no la abstracta conveniencia.',
  'word.n5.d11.yoyaku': '店を電話で予約します refiere a reservar en un local; reserva y reservación son variantes geográficas separadas.',
  'word.n5.d11.kondo': '今度 acompaña un plan futuro con amigos; el ejemplo fija «la próxima vez», no «esta vez».',
  'word.n5.d11.yuugata': '夕方 ubica el encuentro en el tramo vespertino; «última parte de la tarde» es una explicación temporal, no una segunda glosa obligatoria.',
  'word.n5.d11.jikan': '時間があります significa disponer de tiempo el domingo; «duración» requeriría una medida temporal ausente.',
  'word.n5.d11.henji': '返事をします pide contestar a un amigo; respuesta y contestación son equivalentes aceptados por separado.',
  'word.n5.d11.zannen': '残念です comenta la imposibilidad de ir al cine; «qué pena» comunica esa reacción, y «lamentable» es su variante separada.',
  'word.n5.d11.sanka': '参加します expresa unirse a la actividad; «participar» y «participación» se admiten por separado según el giro nominal/verbal.',
  'word.n5.d11.kotowaru': '誘いを断ります rechaza una invitación; «declinar» es equivalente de rechazar y queda como respuesta separada.',
  'word.n5.d11.kinjo': '近所の店 localiza una tienda en el vecindario; «alrededores» puede ser una descripción, no otro requisito acumulativo.',
  'word.n5.d11.riyuu': '休みの理由 nombra la causa del día libre; razón y motivo son equivalentes admisibles por separado.',
  'word.n5.d11.isogashii': '今週は忙しいです caracteriza esta semana como ocupada; la paráfrasis «con mucho que hacer» se acepta individualmente.',
  'word.n5.d11.youji': '今日は用事があります anuncia un asunto pendiente; «diligencia» restringiría el asunto a un trámite que el ejemplo no especifica.',
  'word.n5.d11.tetsudau': '友達を手伝います expresa ayudar a un amigo; «echar una mano» se acepta como equivalente coloquial.',
  'word.n5.d11.tanomu': '友達に頼みます señala una petición dirigida a un amigo; «encargar» supondría asignar una tarea concreta no mencionada.',
  'word.n5.d11.tasukeru': '病気の友達を助けます dice ayudar a un amigo enfermo; no afirma un rescate ni una emergencia.',
  'word.n5.d11.nimotsu': '荷物を持ちます presenta un bulto que se lleva; tanto equipaje como paquete caben sin añadir un sentido distinto.',
  'word.n5.d11.hakobu': '本を学校へ運びます describe trasladar un libro hasta la escuela; «llevar» es equivalente separado.',
  'word.n5.d11.muri': '今日は無理です expresa que hoy no es posible; «excesivo» requiere una cantidad o esfuerzo fuera de medida que aquí no aparece.',
  'word.n5.d11.hitsuyou': '必要な物 modifica «objeto» como necesario; el nombre abstracto «necesidad» no concuerda con esa función.',
  'word.n5.d11.guai': '具合が悪いです describe el estado de salud de la persona; el sentido amplio «estado» se precisa aquí por 悪い y el contexto corporal.',
  'word.n5.d11.kimeru': '旅行の日を決めます indica elegir la fecha del viaje; «fijar» es otra forma natural de expresar esa decisión.',
  'word.n5.d11.kimaru': '旅行の日が決まりました presenta la fecha como ya decidida, sin agente; «quedar fijado» conserva ese estado resultante.',
  'word.n5.d11.henkou': '予定を変更します muestra el uso verbal «modificar»; el nombre «cambio» también es una traducción autónoma del lema nominal.',
  'word.n5.d11.kawari': '土曜日 es el reemplazo del domingo; «en lugar de» y «sustitución» describen por separado esa relación de reemplazo.',
  'word.n5.d11.tashika': '確か introduce un recuerdo tentativo sobre la estación; «cierto» afirmaría seguridad, contraria a «si no recuerdo mal».',
  'word.n5.d11.kanarazu': '約束した時間に必ず来ます promete llegar a la hora sin excepción; «necesariamente» es opción equivalente en este contexto.',
  'word.n5.d11.kimochi': '今の気持ち se refiere a cómo se siente la persona hoy; «sensación» puede ser física y no es necesaria para este estado anímico.',
  'word.n5.d11.okureru': '約束の時間に遅れます indica llegar después de la hora acordada; retrasarse es variante verbal equivalente.',
  'word.n5.d11.soudan': '先生に相談します describe consultar al profesor; se usa la forma verbal «consultar», no el sustantivo «consulta».',
  'word.n5.d11.g2.06.renraku': '連絡です presenta un mensaje/contacto; la tabla no enseña aquí una conexión de transporte ni una relación abstracta.',
  'word.n5.d12.g2.03.hantai': '反対です expresa oposición o la cualidad de ser contrario; «opuesto» y «contrario» son alternativas equivalentes separadas.',
  'word.n5.d12.g2.04.betsu': '別です afirma que algo es diferente; «otro» significaría una entidad adicional y no una diferencia entre referentes.',
};
const source = new Map<string, Record<string, any>>();
for (const file of files) {
  const data = JSON.parse(await readFile(path.join(root, 'src/content/lexicon', file), 'utf8'));
  assert.equal(data.level, 'N5');
  for (const entry of data.entries) source.set(entry.id, { file, entry });
}
const decisions = Object.keys(reviewed).map(id => ({ file: source.get(id)?.file, entry: source.get(id)?.entry, before: reviewed[id] }));
const server = await createServer({ root, configFile: false, logLevel: 'silent', appType: 'custom', server: { middlewareMode: true, hmr: false } });
try {
  const schema = await server.ssrLoadModule('/src/content/schema.ts');
  const session = await server.ssrLoadModule('/src/course/session.ts');
  // Reuse the checked-in validation snapshot as data only; it is intentionally
  // not freshness-checked because C03 changed session.ts and this checkout's
  // generated curriculum index is absent.
  const catalog = JSON.parse(await readFile(path.join(root, 'src/content/validation-catalog.generated.json'), 'utf8')).catalog;
  const runtime = await server.ssrLoadModule('/src/course/catalog-runtime.ts');
  const readDirectory = async directory => Promise.all((await readdir(path.join(root, directory))).filter(file => file.endsWith('.json')).map(async name => ({
    file: `${directory}/${name}`, data: JSON.parse(await readFile(path.join(root, directory, name), 'utf8')),
  })));
  const [lexicons, grammars] = await Promise.all([readDirectory('src/content/lexicon'), readDirectory('src/content/grammar')]);
  const selected = new Set(files.map(file => `src/content/lexicon/${file}`));
  const issues = schema.validateContentBatchSet(lexicons, grammars, catalog, [], selected);
  assert.deepEqual(issues, [], `schema común de las tres tablas: ${JSON.stringify(issues)}`);
  const xml = gunzipSync(await readFile(path.join(root, 'docs/material/kanji/upstream/jmdict-ng/JMdict_e_NG.gz'))).toString('utf8');
  const results: Array<Record<string, any>> = [], evidence: Array<Record<string, any>> = [];
  for (const { file, entry, before } of decisions) {
    assert.ok(entry, `${before.id}: la fuente editada conserva el ID`);
    const oldOptions = entry.acceptedMeaningsEs;
    assert.deepEqual(oldOptions, before.after, `${entry.id}: opciones revisadas fijas`);
    assert.equal(entry.meaningEs, before.after[0], `${entry.id}: glosa principal registrada`);
    assert.equal(entry.evidenceRevision, 2, `${entry.id}: revisión nueva fija`);
    if (variants[entry.id]) assert.deepEqual(oldOptions, variants[entry.id], `${entry.id}: variantes independientes concretas`);
    assert.equal(entry.evidenceRevision, (before.evidenceRevision ?? 1) + 1, `${entry.id}: nueva revisión de evidencia`);
    assert.ok(entry.examples?.length, `${entry.id}: contexto propio disponible`);
    const jmdictId = entry.source.lexicon.match(/^JMdict:(\d+)$/)?.[1];
    assert.ok(jmdictId, `${entry.id}: referencia JMdict`);
    const at = xml.indexOf(`<ent_seq>${jmdictId}</ent_seq>`);
    assert.notEqual(at, -1, `${entry.id}: entrada JMdict local presente`);
    const start = xml.lastIndexOf('<entry>', at), end = xml.indexOf('</entry>', at) + 8;
    const text = xml.slice(start, end);
    const senses = [...text.matchAll(/<sense>([\s\S]*?)<\/sense>/g)].map((m, i) => ({ sense: i + 1, pos: [...m[1].matchAll(/<pos>(.*?)<\/pos>/g)].map(x => x[1].replace(/&amp;/g, '&')), glosses: [...m[1].matchAll(/<gloss[^>]*>(.*?)<\/gloss>/g)].map(x => x[1].replace(/&amp;/g, '&')) }));
    assert.ok(senses.length, `${entry.id}: sentidos JMdict parseados`);
    const lessonIndex = runtime.lessonIndexById.get(entry.lessonId);
    assert.notEqual(lessonIndex, undefined, `${entry.id}: lección runtime disponible`);
    const task = { id: `content.${entry.id}.meaning.isolated`, itemId: entry.id, objectiveId: `obj.${entry.id}.lexical-meaning-retrieval`, kind: 'meaning', mode: 'independent', evidenceRevision: entry.evidenceRevision };
    const item = { id: entry.id, form: entry.lemma, reading: entry.reading, meaning: entry.meaningEs, meanings: entry.acceptedMeaningsEs };
    for (const answer of oldOptions) {
      const result = session.recordAnswer({ ...session.freshSession(), lessonIndex, phase: 'practice', answer }, false, item, task);
      assert.equal(result.attempts.at(-1)?.outcome, 'correct', `${entry.id}: opción aceptada ${answer}`);
      assert.equal(result.attempts.at(-1)?.evidenceRevision, 2);
      results.push({ id: entry.id, outcome: 'correct', answer, evidenceRevision: 2 });
    }
    const excluded = before.before.split(';').map(value => value.trim()).filter(value => !entry.acceptedMeaningsEs.includes(value));
    const contrast = excluded.length
      ? { id: entry.id, answer: excluded[0], reason: rationale[entry.id] }
      : (() => { const found = [...source.values()].find(({ entry: candidate }) => candidate.id !== entry.id && candidate.meaningEs !== entry.meaningEs); if (!found) throw new Error(`${entry.id}: sin contraste`); return { id: found.entry.id, answer: found.entry.meaningEs, reason: `Respuesta de contraste de ${found.entry.id}, otra palabra del mismo dominio.` }; })();
    const result = session.recordAnswer({ ...session.freshSession(), lessonIndex, phase: 'practice', answer: contrast.answer }, false, item, task);
    assert.equal(result.attempts.at(-1)?.outcome, 'wrong', `${entry.id}: contraste contextual plausible ${contrast.answer}`);
    assert.equal(result.attempts.at(-1)?.evidenceRevision, 2);
    results.push({ id: entry.id, outcome: 'wrong', answer: contrast.answer, contrastId: contrast.id, reason: contrast.reason, evidenceRevision: 2 });
    const example = entry.examples[0];
    const original = before.before.split(';').map(value => value.trim());
    const rejectedSegments = original.filter(value => !entry.acceptedMeaningsEs.includes(value));
    const relevant = senses[(selectedSense[entry.id] ?? 1) - 1];
    assert.ok(relevant, `${entry.id}: sentido JMdict seleccionado existe`);
    assert.ok(rationale[entry.id], `${entry.id}: motivo individual documentado`);
    evidence.push({ id: entry.id, file, lemma: entry.lemma, reading: entry.reading, original: before.before, selected: entry.acceptedMeaningsEs, jmdict: { file: 'docs/material/kanji/upstream/jmdict-ng/JMdict_e_NG.gz', id: jmdictId, citedSense: relevant, allSenseCount: senses.length }, context: { ja: example.ja, es: example.es }, decision: rationale[entry.id], contextAccepted: entry.contextAcceptedMeaningsEs ?? entry.acceptedMeaningsEs, isolatedScope: 'Las variantes aisladas incluyen los sentidos docentes de la entrada; el primer ejemplo puede acotar una lista contextual explícita. Un único ejemplo no elimina un equivalente del mismo sentido.', excludedSegments: rejectedSegments });
  }
  const pending = [...source.values()].filter(({ entry }) => Array.isArray(entry.acceptedMeaningsEs) && entry.acceptedMeaningsEs.length === 1 && entry.acceptedMeaningsEs[0].includes(';'));
  assert.equal(decisions.length, 62, 'inventario focal fijo: 62 decisiones D10–D12');
  assert.equal(pending.length, 0, 'sin filas pendientes con glosa única multisentido');
  await mkdir(output, { recursive: true });
  await writeFile(path.join(output, 'decisions.json'), JSON.stringify({ date: '2026-10-24', scope: files, dictionary: { file: 'docs/material/kanji/upstream/jmdict-ng/JMdict_e_NG.gz', snapshot: '2026-10-11', license: 'CC BY-SA 4.0' }, counts: { candidates: 62, decided: decisions.length, pending, positiveChecks: results.filter(row => row.outcome === 'correct').length, negativeChecks: results.filter(row => row.outcome === 'wrong').length }, decisions: evidence, recordAnswer: { syntheticOnly: true, persistedAsLearnerHistory: false, checks: results }, limits: ['JMdict NG local English senses and original row examples were inspected; no human linguistic review is claimed.', 'Only the actual recordAnswer path was exercised; global validation-index freshness and regenerated derived catalogs belong to root integration.'] }, null, 2) + '\n');
  console.log(`C07 H01 D10–D12: schema válido; ${decisions.length} decisiones, ${pending.length} pendientes; recordAnswer ${results.filter(row => row.outcome === 'correct').length} positivas/${results.filter(row => row.outcome === 'wrong').length} negativas.`);
} finally { await server.close(); }
