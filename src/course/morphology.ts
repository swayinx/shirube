import type { ComparisonSpec, StageId } from './catalog';

export interface WordWritingForm {
  formJp: string;
  kanjiForm?: string;
  romaji: string;
  badge: string;
  badgeTone: 'noun' | 'adjective' | 'verb' | 'particle' | 'compound';
  ruleEs: string;
  exampleJp: string;
  exampleEs: string;
}

export interface WordMorphologyFamily {
  id: string;
  stage: StageId;
  lessonId: string;
  categoryTitle: string;
  headline: string;
  summaryEs: string;
  coreRuleEs: string;
  forms: WordWritingForm[];
  relatedPairs: Array<{
    baseJp: string;
    baseReading: string;
    baseRole: string;
    altJp: string;
    altReading: string;
    altRole: string;
    exampleJp: string;
    exampleEs: string;
  }>;
}

export const ITEM_WRITING_FORMS: Record<string, WordWritingForm[]> = {
  ao: [
    {
      formJp: 'あお',
      kanjiForm: '青',
      romaji: 'ao',
      badge: '1. Sustantivo (nombre del color)',
      badgeTone: 'noun',
      ruleEs:
        'Nombra el color como cosa independiente («el azul»). NO se puede pegar directamente delante de otro sustantivo.',
      exampleJp: 'あお。',
      exampleEs: 'El color azul.'
    },
    {
      formJp: 'あおい',
      kanjiForm: '青い',
      romaji: 'aoi',
      badge: '2. Adjetivo en -い (modifica directo)',
      badgeTone: 'adjective',
      ruleEs:
        'Al añadir -い fuera del kanji (okurigana) se vuelve adjetivo y va DIRECTAMENTE delante del sustantivo sin partículas.',
      exampleJp: 'あおい いえ。',
      exampleEs: 'Una casa azul.'
    },
    {
      formJp: 'あおの + Sustantivo',
      kanjiForm: '青の...',
      romaji: 'ao no ...',
      badge: '3. Sustantivo + partícula の',
      badgeTone: 'particle',
      ruleEs:
        'Si usas el sustantivo あお para clasificar un objeto («el de categoría azul»), debes unirlo con la partícula の (Paso 5).',
      exampleJp: 'あおの いえ。',
      exampleEs: 'La casa de color azul (categoría).'
    },
    {
      formJp: 'あお + Raíz',
      kanjiForm: '青空 (あおぞら)',
      romaji: 'aozora',
      badge: '4. Palabra compuesta (pierde -い)',
      badgeTone: 'compound',
      ruleEs:
        'Cuando se fusiona con otro sustantivo para formar una sola palabra fija del diccionario, se usa la raíz あお sin -い.',
      exampleJp: 'あおぞら (青空)',
      exampleEs: 'Cielo azul (sustantivo compuesto).'
    }
  ],
  aoi: [
    {
      formJp: 'あおい',
      kanjiForm: '青い',
      romaji: 'aoi',
      badge: '1. Adjetivo en -い (descriptivo directo)',
      badgeTone: 'adjective',
      ruleEs:
        'Va directamente delante de cualquier sustantivo sin ninguna partícula intermedia, o cierra la oración.',
      exampleJp: 'あおい いえ。 / あおい えき。',
      exampleEs: 'Casa azul. / Estación azul.'
    },
    {
      formJp: 'あお',
      kanjiForm: '青',
      romaji: 'ao',
      badge: '2. Sustantivo raíz (sin -い)',
      badgeTone: 'noun',
      ruleEs:
        'Es el nombre del color por sí solo («el azul»). Si quieres unirlo a otro nombre sin usar -い, requiere の.',
      exampleJp: 'あお。 / あおの いえ。',
      exampleEs: 'El azul. / Casa de color azul.'
    },
    {
      formJp: 'あかい / しろい / くろい',
      kanjiForm: '赤い / 白い / 黒い',
      romaji: 'akai / shiroi / kuroi',
      badge: '3. Misma familia de colores duales',
      badgeTone: 'compound',
      ruleEs:
        'Los colores primarios japoneses siguen exactamente la misma regla dual: あか (el rojo) → あかい (rojo), しろ → しろい, くろ → くろい.',
      exampleJp: 'あかい いえ。',
      exampleEs: 'Una casa roja (con か del Paso 3).'
    }
  ],
  ie: [
    {
      formJp: 'いえ',
      kanjiForm: '家',
      romaji: 'ie (2 pulsos)',
      badge: '1. Sustantivo físico (1 sola い)',
      badgeTone: 'noun',
      ruleEs:
        'Con una sola い corta (2 moras) significa «casa / vivienda / edificio residencial».',
      exampleJp: 'あおい いえ。',
      exampleEs: 'Casa azul.'
    },
    {
      formJp: 'いいえ',
      romaji: 'iie (3 pulsos · doble い)',
      badge: '2. Expresión negativa (doble い)',
      badgeTone: 'particle',
      ruleEs:
        'Al duplicar la い inicial dura 3 pulsos y cambia por completo de significado a «no / de nada».',
      exampleJp: 'いいえ、あおい いえ。',
      exampleEs: 'No, una casa azul.'
    },
    {
      formJp: 'うち',
      kanjiForm: '家 / 内',
      romaji: 'uchi',
      badge: '3. Otra lectura del mismo kanji 家',
      badgeTone: 'compound',
      ruleEs:
        'El mismo kanji 家 se lee いえ cuando hablas de la vivienda física y うち cuando hablas de «mi hogar / mi familia».',
      exampleJp: 'いえ (vivienda) / うち (mi hogar)',
      exampleEs: 'Doble lectura de 家 según matiz.'
    }
  ],
  iie: [
    {
      formJp: 'いいえ',
      romaji: 'i-i-e (3 moras)',
      badge: '1. Negación cortés (con doble い)',
      badgeTone: 'particle',
      ruleEs:
        'En teclado escribe "iie". Mantén el sonido «i» durante dos tiempos completos antes de «e».',
      exampleJp: 'いいえ。',
      exampleEs: 'No. / De nada.'
    },
    {
      formJp: 'いえ',
      kanjiForm: '家',
      romaji: 'i-e (2 moras)',
      badge: '2. Sustantivo «casa» (1 sola い)',
      badgeTone: 'noun',
      ruleEs:
        'Si escribes una sola "i" ("ie"), estás diciendo «casa» en lugar de «no».',
      exampleJp: 'いいえ、いえです。',
      exampleEs: 'No, es una casa.'
    }
  ],
  ookii: [
    {
      formJp: 'おおきい',
      kanjiForm: '大きい',
      romaji: 'ookii (doble お)',
      badge: '1. Adjetivo en -い estándar',
      badgeTone: 'adjective',
      ruleEs:
        'Funciona delante de sustantivos o al final de la frase (con o sin です). Empieza con dos お seguidas.',
      exampleJp: 'おおきい いえ。 / いえが おおきい。',
      exampleEs: 'Casa grande. / La casa es grande.'
    },
    {
      formJp: 'おおきな',
      kanjiForm: '大きな',
      romaji: 'ookina',
      badge: '2. Variante pre-nominal en -な',
      badgeTone: 'compound',
      ruleEs:
        'Otra forma de escribirlo únicamente delante de un sustantivo (sobre todo con matiz expresivo o figurado). No puede ir al final con です.',
      exampleJp: 'おおきな こえ (大きな声)',
      exampleEs: 'Una gran voz / voz potente.'
    }
  ],
  iku: [
    {
      formJp: 'いく',
      kanjiForm: '行く',
      romaji: 'iku',
      badge: '1. Forma diccionario (llana / subordinada)',
      badgeTone: 'verb',
      ruleEs:
        'Forma base terminada en -く. Se usa en conversación de confianza y es obligatoria delante de estructuras como とおもいます (N4).',
      exampleJp: 'えきへ いく。',
      exampleEs: 'Ir a la estación.'
    },
    {
      formJp: 'いきます',
      kanjiForm: '行きます',
      romaji: 'ikimasu',
      badge: '2. Forma cortés (-ます · Lección 9)',
      badgeTone: 'verb',
      ruleEs:
        'Cambia -く por -き + ます. Es la forma habitual para hablar con educación a cualquier persona.',
      exampleJp: 'きょう、えきへ いきます。',
      exampleEs: 'Hoy voy a la estación.'
    },
    {
      formJp: 'いきたい',
      kanjiForm: '行きたい',
      romaji: 'ikitai',
      badge: '3. Forma de deseo (-たい · Lección 10)',
      badgeTone: 'adjective',
      ruleEs:
        'Cambia -ます por -たい («quiero ir»). Termina en -い y se comporta como el adjetivo あおい.',
      exampleJp: 'えきへ いきたいです。',
      exampleEs: 'Quiero ir a la estación.'
    }
  ],
  kaku: [
    {
      formJp: 'かく',
      kanjiForm: '書く',
      romaji: 'kaku',
      badge: '1. Forma diccionario (-く)',
      badgeTone: 'verb',
      ruleEs:
        'Forma base del verbo «escribir». El kanji 書 deja fuera la última sílaba く (okurigana) porque cambia al conjugarse.',
      exampleJp: 'なまえを かく。',
      exampleEs: 'Escribir el nombre.'
    },
    {
      formJp: 'かきます',
      kanjiForm: '書きます',
      romaji: 'kakimasu',
      badge: '2. Forma cortés (-ます)',
      badgeTone: 'verb',
      ruleEs:
        'Cambia -く por -き + ます para hablar con cortesía.',
      exampleJp: 'にほんごを かきます。',
      exampleEs: 'Escribo en japonés.'
    },
    {
      formJp: 'かいて',
      kanjiForm: '書いて',
      romaji: 'kaite',
      badge: '3. Forma -て (secuencia y peticiones)',
      badgeTone: 'compound',
      ruleEs:
        'Los verbos en -く cambian a -いて para unir acciones (かいてから «después de escribir») o pedir con ください.',
      exampleJp: 'ここに かいてください。',
      exampleEs: 'Escriba aquí, por favor.'
    }
  ],
  kiku: [
    {
      formJp: 'きく',
      kanjiForm: '聞く',
      romaji: 'kiku',
      badge: '1. Forma diccionario («escuchar / preguntar»)',
      badgeTone: 'verb',
      ruleEs:
        'Forma base terminada en -く. Significa tanto «escuchar» (una voz/música) como «preguntar» a alguien.',
      exampleJp: 'こえを きく。',
      exampleEs: 'Escuchar la voz.'
    },
    {
      formJp: 'ききます',
      kanjiForm: '聞きます',
      romaji: 'kikimasu',
      badge: '2. Forma cortés (-ます)',
      badgeTone: 'verb',
      ruleEs:
        'Cambia -く por -き + ます en registro cortés.',
      exampleJp: 'せんせいに ききます。',
      exampleEs: 'Le pregunto al profesor.'
    },
    {
      formJp: 'きいてから',
      kanjiForm: '聞いてから',
      romaji: 'kiite kara',
      badge: '3. Secuencia en forma -て (Lección 10)',
      badgeTone: 'compound',
      ruleEs:
        'きく pasa a きいて + から para indicar «después de escuchar».',
      exampleJp: 'こえを きいてから、かきます。',
      exampleEs: 'Después de escuchar la voz, escribo.'
    }
  ],
  'wa-particle': [
    {
      formJp: 'は (leído «wa»)',
      romaji: 'wa (en teclado: ha)',
      badge: '1. Como partícula de tema',
      badgeTone: 'particle',
      ruleEs:
        'Cuando va pegada detrás de un sustantivo marcando el tema de la frase, SIEMPRE se pronuncia «wa», aunque se escriba は.',
      exampleJp: 'ここは えきです。',
      exampleEs: 'Aquí es la estación.'
    },
    {
      formJp: 'は (leído «ha»)',
      romaji: 'ha (en teclado: ha)',
      badge: '2. Dentro de una palabra normal',
      badgeTone: 'noun',
      ruleEs:
        'Cuando forma parte de una palabra común (como はい «sí»), conserva su sonido original «ha».',
      exampleJp: 'はい、わたしは がくせいです。',
      exampleEs: 'Sí (hai), yo (watashi wa) soy estudiante.'
    }
  ],
  'wo-particle': [
    {
      formJp: 'を (teclado: "wo")',
      romaji: 'o (escritura: wo)',
      badge: '1. Exclusivo para objeto directo',
      badgeTone: 'particle',
      ruleEs:
        'Suena «o», pero solo se usa como partícula entre el sustantivo que recibe la acción y el verbo.',
      exampleJp: 'みずを ください。 / こえを きく。',
      exampleEs: 'Deme agua. / Escuchar la voz.'
    },
    {
      formJp: 'お (teclado: "o")',
      romaji: 'o',
      badge: '2. Vocal «o» dentro de palabras',
      badgeTone: 'noun',
      ruleEs:
        'En todas las palabras normales (あお, おおきい, おねがいします) el sonido «o» se escribe con お, nunca con を.',
      exampleJp: 'おおきい こえを きく。',
      exampleEs: 'Escuchar una voz fuerte.'
    }
  ],
  'he-particle': [
    {
      formJp: 'へ (leído «e»)',
      romaji: 'e (en teclado: he)',
      badge: '1. Como partícula de dirección',
      badgeTone: 'particle',
      ruleEs:
        'Detrás de un lugar hacia el que te diriges (con いく / いきます), se escribe へ pero se pronuncia suavemente «e».',
      exampleJp: 'えきへ いく。',
      exampleEs: 'Ir hacia la estación.'
    },
    {
      formJp: 'え (vocal «e»)',
      romaji: 'e (en teclado: e)',
      badge: '2. Dentro de palabras (いえ, えき)',
      badgeTone: 'noun',
      ruleEs:
        'Dentro del sustantivo えき («estación») la vocal es え; la partícula de dirección que le sigue se escribe へ.',
      exampleJp: 'えきへ いきます。',
      exampleEs: 'Voy a la estación.'
    }
  ],
  'no-particle': [
    {
      formJp: 'Sustantivo + の + Sustantivo',
      romaji: 'A no B',
      badge: '1. Unión entre dos sustantivos',
      badgeTone: 'particle',
      ruleEs:
        'Cuando conectas dos sustantivos (como «casa» + «arriba», o el sustantivo «azul» あお + «casa»), es obligatorio poner の en medio.',
      exampleJp: 'いえの うえ。 / あおの いえ。',
      exampleEs: 'Encima de la casa. / Casa de color azul.'
    },
    {
      formJp: 'Adjetivo -い + Sustantivo',
      romaji: 'aoi ie (sin の)',
      badge: '2. Adjetivo en -い (NO lleva の)',
      badgeTone: 'adjective',
      ruleEs:
        'Si usas la forma adjetiva terminada en -い (あおい, おおきい), va directamente delante del sustantivo SIN の.',
      exampleJp: 'あおい いえ。 / おおきい えき。',
      exampleEs: 'Casa azul. / Estación grande.'
    }
  ],
  benri: [
    {
      formJp: 'べんりな + Sustantivo',
      kanjiForm: '便利な...',
      romaji: 'benri na ...',
      badge: '1. Delante de un sustantivo (exige な)',
      badgeTone: 'adjective',
      ruleEs:
        'A diferencia de あおい (adjetivo -い), べんり es un adjetivo en -な: para describir un sustantivo necesita colocar な en medio.',
      exampleJp: 'べんりな えき。 / べんりな でんしゃ。',
      exampleEs: 'Estación práctica. / Tren práctico.'
    },
    {
      formJp: 'べんりです / べんりだ',
      kanjiForm: '便利です',
      romaji: 'benri desu',
      badge: '2. Al final de la oración (con です)',
      badgeTone: 'noun',
      ruleEs:
        'Cuando cierra la oración, desaparece な y se une directamente a です (cortés) o だ (forma corta antes de とおもいます).',
      exampleJp: 'ここは べんりです。',
      exampleEs: 'Este lugar es práctico.'
    }
  ],
  ikimasu: [
    {
      formJp: 'いきます',
      kanjiForm: '行きます',
      romaji: 'ikimasu',
      badge: '1. Forma cortés afirmativa (-ます)',
      badgeTone: 'verb',
      ruleEs: 'Presente/futuro cortés («voy / iré»). Es la versión educada de いく (Paso 4).',
      exampleJp: 'きょう、えきへ いきます。',
      exampleEs: 'Hoy voy a la estación.'
    },
    {
      formJp: 'いく',
      kanjiForm: '行く',
      romaji: 'iku',
      badge: '2. Forma diccionario (llana)',
      badgeTone: 'verb',
      ruleEs: 'Forma corta aprendida en el Paso 4; necesaria antes de conectores como とおもいます.',
      exampleJp: 'えきへ いくと おもいます。',
      exampleEs: 'Creo que iré a la estación.'
    },
    {
      formJp: 'いきたい',
      kanjiForm: '行きたい',
      romaji: 'ikitai',
      badge: '3. Deseo (-たい · Lección 10)',
      badgeTone: 'adjective',
      ruleEs: 'Sustituye -ます por -たい para expresar «quiero ir».',
      exampleJp: 'えきへ いきたいです。',
      exampleEs: 'Quiero ir a la estación.'
    }
  ],
  minaosu: [
    {
      formJp: 'みなおす',
      kanjiForm: '見直す',
      romaji: 'minaosu',
      badge: '1. Forma diccionario (compuesto N2)',
      badgeTone: 'verb',
      ruleEs: 'Une la raíz み- (de みる/みます «ver») + なおす («corregir/rehacer») = «revisar / replantear».',
      exampleJp: 'よていを みなおす。',
      exampleEs: 'Revisar el plan.'
    },
    {
      formJp: 'みなおします',
      kanjiForm: '見直します',
      romaji: 'minaoshimasu',
      badge: '2. Forma cortés (-ます)',
      badgeTone: 'verb',
      ruleEs: 'Cambia -す final por -します para uso formal y profesional.',
      exampleJp: 'きょうの よていを みなおします。',
      exampleEs: 'Reviso el plan de hoy.'
    },
    {
      formJp: 'みなおさざるをえない',
      kanjiForm: '見直さざるを得ない',
      romaji: 'minaosazaru o enai',
      badge: '3. Con inevitabilidad N2 (-ざるをえない)',
      badgeTone: 'compound',
      ruleEs: 'Pasa -す a la columna -a (みなおさ-) + ざるをえない («no queda más remedio que revisar»).',
      exampleJp: 'よていを みなおさざるをえない。',
      exampleEs: 'No queda más remedio que replantear el plan.'
    }
  ]
};

export const EXTRA_ITEM_COMPARISONS: Record<string, ComparisonSpec> = {
  koe: {
    title: 'Diferencia visual y sonora: こえ (voz) vs ここ (aquí)',
    left: {
      jp: 'こえ (声)',
      reading: 'koe (こ + え)',
      roleLabel: 'SUSTANTIVO («VOZ»)',
      meaningEs: '«Voz humana»',
      howToUseEs: 'Se combina con おおきい (おおきい こえ «voz fuerte») y con きく (こえを きく «escuchar la voz»).'
    },
    right: {
      jp: 'ここ',
      reading: 'koko (こ + こ)',
      roleLabel: 'LUGAR («AQUÍ»)',
      meaningEs: '«Aquí / este lugar»',
      howToUseEs: 'Repite dos veces la sílaba こ para señalar el lugar donde estás.'
    },
    learnNowEs: 'En japonés una voz alta se dice «voz grande»: おおきい こえ.'
  },
  aki: {
    title: 'Par mínimo por vocal inicial: あき (otoño) vs えき (estación)',
    left: {
      jp: 'あき (秋)',
      reading: 'aki (empieza con あ)',
      roleLabel: 'ESTACIÓN DEL AÑO',
      meaningEs: '«Otoño»',
      howToUseEs: 'Empieza con la primera vocal あ (a) seguida de き (ki).'
    },
    right: {
      jp: 'えき (駅)',
      reading: 'eki (empieza con え)',
      roleLabel: 'LUGAR DE TRANSPORTE',
      meaningEs: '«Estación de tren»',
      howToUseEs: 'Empieza con la vocal え (e) seguida de き (ki).'
    },
    learnNowEs: 'Cambiando únicamente la primera vocal pasas de えき (estación) a あき (otoño).'
  },
  'wa-particle': {
    title: 'Doble lectura de は: partícula «wa» vs sílaba «ha»',
    left: {
      jp: 'ここは / わたしは',
      reading: 'koko wa / watashi wa',
      roleLabel: 'PARTÍCULA DE TEMA (SUENA «WA»)',
      meaningEs: 'Marca de quién o de qué hablas',
      howToUseEs: 'Se escribe con el carácter は (teclado "ha"), pero como partícula siempre se pronuncia «wa».'
    },
    right: {
      jp: 'はい',
      reading: 'hai («sí»)',
      roleLabel: 'DENTRO DE PALABRA (SUENA «HA»)',
      meaningEs: 'Sonido original «ha»',
      howToUseEs: 'Cuando forma parte de un vocabulario normal como はい, se pronuncia «ha».'
    },
    learnNowEs: 'Regla clave de escritura: para escribir la partícula «wa» en teclado japonés, pulsa siempre "h-a" (は).'
  },
  'wo-particle': {
    title: 'Diferencia de escritura: を (objeto directo) vs お (vocal «o»)',
    left: {
      jp: 'こえを きく',
      reading: 'koe o kiku (teclado: wo)',
      roleLabel: 'PARTÍCULA DE OBJETO DIRECTO (を)',
      meaningEs: 'Une el objeto con la acción del verbo',
      howToUseEs: 'Suena «o», pero se escribe を ("wo") exclusivamente para señalar qué cosa escuchas, escribes, comes o pides.'
    },
    right: {
      jp: 'あお / おおきい',
      reading: 'ao / ookii (teclado: o)',
      roleLabel: 'VOCAL «O» EN PALABRAS (お)',
      meaningEs: 'Letra «o» de uso general',
      howToUseEs: 'Dentro de cualquier palabra el sonido «o» se escribe siempre con お.'
    },
    learnNowEs: 'Con を ya puedes unir cualquier sustantivo a tus verbos: こえを きく («escuchar la voz»), あいを かく («escribir amor»).'
  },
  'he-particle': {
    title: 'Cómo funciona へ (leída «e») para indicar dirección',
    left: {
      jp: 'えきへ いく',
      reading: 'eki e iku (teclado: he)',
      roleLabel: 'PARTÍCULA DE DIRECCIÓN (へ)',
      meaningEs: '«Hacia / a [un destino]»',
      howToUseEs: 'Se coloca detrás del lugar (えき, いえ, ここ) y antes del verbo いく (ir). Se pronuncia «e».'
    },
    right: {
      jp: 'えき (駅)',
      reading: 'eki (vocal え)',
      roleLabel: 'VOCAL «E» EN SUSTANTIVOS (え)',
      meaningEs: 'Sonido «e» léxico',
      howToUseEs: 'La palabra えき empieza con え ("e"), pero la partícula «a/hacia» se escribe へ ("he").'
    },
    learnNowEs: 'Estructura de movimiento completa: [Destino] + へ + いく → えきへ いく («ir a la estación»).'
  },
  'desu-copula': {
    title: 'Afirmación cortés (です) vs Pregunta cortés (ですか)',
    left: {
      jp: 'ここは えきです。',
      reading: 'koko wa eki desu.',
      roleLabel: 'ORACIÓN AFIRMATIVA (です)',
      meaningEs: '«Aquí es la estación.»',
      howToUseEs: 'Cierra la frase con cortesía. La «u» final de です casi no suena («des»).'
    },
    right: {
      jp: 'ここは えきですか。',
      reading: 'koko wa eki desu ka.',
      roleLabel: 'ORACIÓN INTERROGATIVA (ですか)',
      meaningEs: '«¿Aquí es la estación?»',
      howToUseEs: 'Añadiendo か (del Paso 3) al final de です conviertes cualquier afirmación en pregunta.'
    },
    learnNowEs: 'Ya sabes afirmar (ここは えきです) y preguntar (ここは えきですか) con total naturalidad.'
  },
  hai: {
    title: 'Contraste directo de respuesta: はい (sí) vs いいえ (no)',
    left: {
      jp: 'はい',
      reading: 'hai (2 moras)',
      roleLabel: 'AFIRMACIÓN CORTÉS («SÍ»)',
      meaningEs: '«Sí / de acuerdo / le escucho»',
      howToUseEs: 'Aquí は suena «ha» porque es parte de la palabra, no partícula.'
    },
    right: {
      jp: 'いいえ',
      reading: 'iie (3 moras · Paso 2)',
      roleLabel: 'NEGACIÓN CORTÉS («NO»)',
      meaningEs: '«No / de nada»',
      howToUseEs: 'Aprendida en el Paso 2 con las vocales puras.'
    },
    learnNowEs: 'Con はい y いいえ ya cubres ambos polos de respuesta ante cualquier pregunta con ですか.'
  },
  arigatou: {
    title: 'Cómo funciona la vocal larga en ありがとう (arigatō)',
    left: {
      jp: 'ありがとう',
      reading: 'a-ri-ga-to-u (5 moras)',
      roleLabel: 'VOCAL LARGA CON う FINAL',
      meaningEs: '«Gracias» (registro cercano)',
      howToUseEs: 'Para alargar el sonido «o» de と (to), en hiragana se añade う detrás: とう (tō).'
    },
    right: {
      jp: 'ありがとうございます',
      reading: 'arigatou gozaimasu',
      roleLabel: 'REGISTRO FORMAL COMPLETO',
      meaningEs: '«Muchas gracias» (cortés)',
      howToUseEs: 'Añade ございます cuando hablas con desconocidos, profesores o en tiendas.'
    },
    learnNowEs: 'No olvides escribir la う final en teclado ("arigatou") para que la vocal larga quede completa.'
  },
  sumimasen: {
    title: 'Los 3 usos reales de すみません en Japón',
    left: {
      jp: 'すみません、えきは…',
      reading: 'sumimasen, eki wa...',
      roleLabel: '1. LLAMAR LA ATENCIÓN («DISCULPE»)',
      meaningEs: 'Para iniciar una pregunta en la calle o en un local',
      howToUseEs: 'Úsalo siempre antes de preguntar どこですか o pedir algo.'
    },
    right: {
      jp: 'すみません！',
      reading: 'sumimasen!',
      roleLabel: '2. PEDIR PERDÓN O AGRADECER UN FAVOR',
      meaningEs: '«Perdón / disculpe la molestia»',
      howToUseEs: 'Sirve tanto para disculparse como para agradecer cuando alguien se toma una molestia por ti.'
    },
    learnNowEs: 'Une すみません con lo aprendido en el Paso 5: «すみません、ここは えきですか。»'
  },
  onegaishimasu: {
    title: 'Diferencia clave: おねがいします vs ください',
    left: {
      jp: 'みずを おねがいします',
      reading: 'mizu o onegaishimasu',
      roleLabel: 'ENCARGO CORTÉS («POR FAVOR»)',
      meaningEs: '«Agua, por favor (se lo encargo)»',
      howToUseEs: 'Ideal al pedir en un restaurante, hacer una reserva (よやくを おねがいします) o pedir repetición.'
    },
    right: {
      jp: 'みずを ください',
      reading: 'mizu o kudasai (Paso 9)',
      roleLabel: 'PETICIÓN DIRECTA («DEME...»)',
      meaningEs: '«Deme agua, por favor»',
      howToUseEs: 'Pide directamente que te entreguen un objeto o realicen una acción en -て.'
    },
    learnNowEs: 'Ambas estructuras usan la partícula を detrás del sustantivo pedido.'
  },
  'mou-ichido': {
    title: 'Desglose de もういちど: もう (más) + いちど (una vez)',
    left: {
      jp: 'もういちど',
      reading: 'mou ichido (con う larga)',
      roleLabel: 'EXPRESIÓN («UNA VEZ MÁS»)',
      meaningEs: '«Otra vez / de nuevo»',
      howToUseEs: 'もう lleva vocal larga (も + う).'
    },
    right: {
      jp: 'もういちど おねがいします',
      reading: 'mou ichido onegaishimasu',
      roleLabel: 'FRASE DE SUPERVIVENCIA',
      meaningEs: '«Una vez más, por favor»',
      howToUseEs: 'Te permite seguir en japonés cuando no captaste una palabra a la primera.'
    },
    learnNowEs: 'Dila completa: «すみません、もういちど おねがいします。»'
  },
  namae: {
    title: 'Dos formas de usar なまえ (nombre): propio vs ajeno',
    left: {
      jp: 'なまえ (名前)',
      reading: 'namae (sin prefijo)',
      roleLabel: 'FORMA NEUTRA / PROPIA',
      meaningEs: '«Nombre» (el mío o en general)',
      howToUseEs: 'Se usa al hablar de tu propio nombre o en formularios: なまえを かく («escribir el nombre»).'
    },
    right: {
      jp: 'おなまえ (お名前)',
      reading: 'onamae (con お- de respeto)',
      roleLabel: 'FORMA CORTÉS PARA OTRA PERSONA',
      meaningEs: '«Su nombre (de usted)»',
      howToUseEs: 'Añade お delante al preguntar el nombre a otra persona: おなまえは？'
    },
    learnNowEs: 'Combínalo con el verbo del Paso 4: なまえを かく («escribir el nombre»).'
  },
  watashi: {
    title: 'Cómo se escribe y usa わたしは (Yo...)',
    left: {
      jp: 'わたし (私)',
      reading: 'wa-ta-shi (con わ)',
      roleLabel: 'PRONOMBRE («YO»)',
      meaningEs: 'Empieza con el kana わ (wa)',
      howToUseEs: 'Dentro de la palabra «yo» el sonido «wa» se escribe con わ.'
    },
    right: {
      jp: 'わたしは',
      reading: 'watashi wa (わ... + は)',
      roleLabel: 'YO COMO TEMA DE LA FRASE',
      meaningEs: '«En cuanto a mí / Yo...»',
      howToUseEs: 'Observa el contraste en la misma palabra: わ (sílaba wa) al inicio y は (partícula wa) al final.'
    },
    learnNowEs: 'Cuando ya está claro que hablas de ti, en japonés natural puedes omitir わたしは.'
  },
  gakusei: {
    title: 'Palabras que comparten せい (生): がくせい vs せんせい',
    left: {
      jp: 'がくせい (学生)',
      reading: 'gakusei (学 + 生)',
      roleLabel: 'ROL («ESTUDIANTE»)',
      meaningEs: 'Quien estudia (学)',
      howToUseEs: 'わたしは がくせいです («Yo soy estudiante»).'
    },
    right: {
      jp: 'せんせい (先生)',
      reading: 'sensei (先 + 生)',
      roleLabel: 'ROL («PROFESOR / MAESTRO»)',
      meaningEs: 'Quien nació o recorrió el camino antes (先)',
      howToUseEs: 'En ambas palabras la terminación せい suena como una «e» larga (sē).'
    },
    learnNowEs: 'Presentación completa: «わたしは がくせいです。» («Soy estudiante.»)'
  },
  sensei: {
    title: 'Cómo usar せんせい (先生) con la partícula の',
    left: {
      jp: 'せんせい (先生)',
      reading: 'sen-sei',
      roleLabel: 'SUSTANTIVO / TÍTULO',
      meaningEs: '«Profesor / maestro / doctor»',
      howToUseEs: 'Nunca te llames せんせい a ti mismo; es un título de respeto hacia la otra persona.'
    },
    right: {
      jp: 'せんせいの こえ',
      reading: 'sensei no koe',
      roleLabel: 'CONECTADO CON の (PASO 5)',
      meaningEs: '«La voz del profesor»',
      howToUseEs: 'Une せんせい + の + こえ (Paso 4) + を + きく = せんせいの こえを きく.'
    },
    learnNowEs: 'Mira cómo conectas 3 lecciones en una frase real: «せんせいの こえを きく。»'
  },
  nihongo: {
    title: 'Diferencia entre にほん (Japón) y にほんご (idioma japonés)',
    left: {
      jp: 'にほん (日本)',
      reading: 'Nihon',
      roleLabel: 'PAÍS («JAPÓN»)',
      meaningEs: 'El país Japón',
      howToUseEs: 'Nombre del país.'
    },
    right: {
      jp: 'にほんご (日本語)',
      reading: 'Nihongo (con sufijo -ご)',
      roleLabel: 'IDIOMA («IDIOMA JAPONÉS»)',
      meaningEs: 'Añade 語 (ご, lengua/idioma)',
      howToUseEs: 'にほんごを かく («escribir japonés»), にほんごの ほん («libro de japonés»).'
    },
    learnNowEs: 'Con の puedes describir objetos: にほんごの ほん («libro de japonés»).'
  },
  kore: {
    title: 'Sistema espacial japonés こ・そ・あ・ど (Cerca de mí vs de ti vs lejos)',
    left: {
      jp: 'これ / ここ',
      reading: 'kore (esto) / ここ (aquí)',
      roleLabel: 'SERIE こ- (CERCA DE MÍ)',
      meaningEs: 'En mi mano o donde yo estoy',
      howToUseEs: 'Empiezan con こ: これ («esto») y ここ («aquí»).'
    },
    right: {
      jp: 'それ / あれ',
      reading: 'sore (eso) / are (aquello)',
      roleLabel: 'SERIE そ- (TÚ) Y あ- (LEJOS)',
      meaningEs: 'それ = cerca de ti · あれ = lejos de ambos',
      howToUseEs: 'Solo cambia la primera sílaba (こ → そ → あ) manteniendo la misma lógica.'
    },
    learnNowEs: 'Frase real inmediata: «これは ほんです。» («Esto es un libro.»)'
  },
  sore: {
    title: 'Contraste directo: これ (conmigo) vs それ (contigo)',
    left: {
      jp: 'それ',
      reading: 'sore (raíz そ-)',
      roleLabel: 'CERCA DEL OYENTE («ESO»)',
      meaningEs: '«Eso» (lo que tienes tú)',
      howToUseEs: 'それは みずです («Eso es agua»).'
    },
    right: {
      jp: 'これ',
      reading: 'kore (raíz こ-)',
      roleLabel: 'CERCA DEL HABLANTE («ESTO»)',
      meaningEs: '«Esto» (lo que tengo yo)',
      howToUseEs: 'これは みずです («Esto es agua»).'
    },
    learnNowEs: 'Pregunta y respuesta: «それは みずですか。 — はい、これは みずです。»'
  },
  are: {
    title: 'Distancia lejana: あれ (aquello) frente a これ y それ',
    left: {
      jp: 'あれ',
      reading: 'are (raíz あ-)',
      roleLabel: 'LEJOS DE AMBOS («AQUELLO»)',
      meaningEs: '«Aquello» (un edificio o cosa a distancia)',
      howToUseEs: 'Ideal para señalar lugares en la calle: あれは えきです («Aquello es la estación»).'
    },
    right: {
      jp: 'どこ',
      reading: 'doko (raíz interrogativa ど-)',
      roleLabel: 'PREGUNTA DE LUGAR («¿DÓNDE?»)',
      meaningEs: '«¿Dónde?»',
      howToUseEs: 'Completa la familia こ・そ・あ・ど.'
    },
    learnNowEs: 'Combina con adjetivos del Paso 2 y 4: «あれは おおきい えきです。» («Aquella es una estación grande.»)'
  },
  doko: {
    title: 'Orden de pregunta en japonés: えきは どこですか vs えきは ここです',
    left: {
      jp: 'えきは どこですか。',
      reading: 'eki wa doko desu ka.',
      roleLabel: 'PREGUNTA CON どこ («¿DÓNDE?»)',
      meaningEs: '«¿Dónde está la estación?»',
      howToUseEs: 'En japonés どこ NO va al inicio: se coloca exactamente en el hueco donde irá la respuesta.'
    },
    right: {
      jp: 'えきは ここです。',
      reading: 'eki wa koko desu.',
      roleLabel: 'RESPUESTA CON ここ («AQUÍ»)',
      meaningEs: '«La estación está aquí.»',
      howToUseEs: 'Basta sustituir どこ por ここ y quitar か.'
    },
    learnNowEs: 'Esta estructura te sirve para encontrar cualquier lugar en Japón: [Lugar] は どこですか。'
  },
  mizu: {
    title: 'Dos maneras reales de pedir agua (みず) en un restaurante',
    left: {
      jp: 'みずを おねがいします',
      reading: 'mizu o onegaishimasu',
      roleLabel: 'CON おねがいします (PASO 6)',
      meaningEs: '«Agua, por favor (encargo cortés)»',
      howToUseEs: 'Muy natural al hacer un pedido en mesa.'
    },
    right: {
      jp: 'みずを ください',
      reading: 'mizu o kudasai (Paso 9)',
      roleLabel: 'CON ください (PASO 9)',
      meaningEs: '«Deme agua, por favor»',
      howToUseEs: 'Petición directa del objeto.'
    },
    learnNowEs: 'Recuerda escribir ず con "zu" (す con dakuten).'
  },
  hon: {
    title: 'El kanji 本 en dos palabras clave: ほん (libro) vs にほん (Japón)',
    left: {
      jp: 'ほん (本)',
      reading: 'hon',
      roleLabel: 'SUSTANTIVO («LIBRO»)',
      meaningEs: '«Libro»',
      howToUseEs: 'Con の describes de qué es el libro: にほんごの ほん («libro de japonés»).'
    },
    right: {
      jp: 'にほん (日本)',
      reading: 'Nihon',
      roleLabel: 'ORIGEN DEL SOL («JAPÓN»)',
      meaningEs: '«Japón»',
      howToUseEs: 'El mismo kanji 本 significa tanto «raíz/origen» como «libro».'
    },
    learnNowEs: 'Frase completa: «これは にほんごの ほんです。» («Este es un libro de japonés.»)'
  },
  kyou: {
    title: 'Escritura de sílaba contraída (yōon): きょう (hoy) vs きよう',
    left: {
      jp: 'きょう (今日)',
      reading: 'kyou (き + ょ pequeño + う)',
      roleLabel: '2 MORAS (SONIDO «KYŌ»)',
      meaningEs: '«Hoy»',
      howToUseEs: 'La ょ pequeña se funde con き para sonar «kyo», y la う alarga la «o». En teclado escribe "kyou".'
    },
    right: {
      jp: 'きよう',
      reading: 'ki-yo-u (con よ grande)',
      roleLabel: '3 MORAS (PALABRA DISTINTA)',
      meaningEs: 'Si la よ es grande suena «ki-yo-u»',
      howToUseEs: 'Por eso en japonés el tamaño de ゃ・ゅ・ょ cambia la palabra.'
    },
    learnNowEs: 'きょう se coloca al inicio sin necesitar la partícula に: «きょう、えきへ いきます。»'
  },
  ikimasu: {
    title: 'Las 3 formas del verbo «ir»: いく (llana) vs いきます (cortés) vs いきたい (deseo)',
    left: {
      jp: 'いく (行く)',
      reading: 'iku (forma diccionario · Paso 4)',
      roleLabel: 'FORMA CORTA / BASE',
      meaningEs: '«Ir» (registro llano y cláusulas internas)',
      howToUseEs: 'Termina en -く. Se usa con amigos o antes de とおもいます.'
    },
    right: {
      jp: 'いきます (行きます)',
      reading: 'ikimasu (forma -ます · Paso 9)',
      roleLabel: 'FORMA CORTÉS DIARIA',
      meaningEs: '«Voy / iré» (registro educado)',
      howToUseEs: 'Cambia -く por -き + ます. Es la forma estándar para hablar en público.'
    },
    learnNowEs: 'La misma regla convierte かく → かきます (escribir) y きく → ききます (escuchar).'
  },
  tabemasu: {
    title: 'Afirmativo vs Negativo cortés: たべます (como) vs たべません (no como)',
    left: {
      jp: 'たべます (食べます)',
      reading: 'tabemasu (raíz たべ + ます)',
      roleLabel: 'PRESENTE / FUTURO AFIRMATIVO',
      meaningEs: '«Como / comeré»',
      howToUseEs: 'Su forma de diccionario es たべる (comer).'
    },
    right: {
      jp: 'たべません (食べません)',
      reading: 'tabemasen (-ます → -ません)',
      roleLabel: 'PRESENTE / FUTURO NEGATIVO',
      meaningEs: '«No como / no comeré»',
      howToUseEs: 'En todos los verbos en -ます el negativo se forma cambiando -ます por -ません.'
    },
    learnNowEs: 'Ejemplo real: «いえで たべます。» («Como en casa.»)'
  },
  mimasu: {
    title: 'De N5 a N2 con la misma raíz 見 (み): みます (ver) → みなおす (revisar)',
    left: {
      jp: 'みます / みる (見ます)',
      reading: 'mimasu (cortés) / miru (diccionario)',
      roleLabel: 'VERBO BASE («VER / MIRAR»)',
      meaningEs: '«Ver / mirar»',
      howToUseEs: 'ほんを みます («Miro el libro»).'
    },
    right: {
      jp: 'みなおす (見直す · N2)',
      reading: 'minaosu (み + なおす)',
      roleLabel: 'VERBO COMPUESTO («REVISAR»)',
      meaningEs: '«Volver a mirar para corregir»',
      howToUseEs: 'En la Lección 13 unirás esta misma raíz み con なおす.'
    },
    learnNowEs: 'No confundas みず (mizu = «agua») con みます (mimasu = «ver/mirar»).'
  },
  kudasai: {
    title: 'Dos construcciones con ください: pedir un objeto vs pedir una acción',
    left: {
      jp: 'みずを ください',
      reading: '[Sustantivo] + を + ください',
      roleLabel: '1. PEDIR UN OBJETO',
      meaningEs: '«Deme agua, por favor»',
      howToUseEs: 'Coloca el objeto + を + ください en tiendas, cafeterías o mostradores.'
    },
    right: {
      jp: 'かいて ください',
      reading: '[Verbo en -て] + ください',
      roleLabel: '2. PEDIR UNA ACCIÓN',
      meaningEs: '«Escriba, por favor»',
      howToUseEs: 'Coloca el verbo en forma -て + ください para pedir que alguien haga algo.'
    },
    learnNowEs: 'Frase lista para usar hoy: «すみません、にほんごの ほんを ください。»'
  },
  ikitai: {
    title: 'Cómo el deseo いきたい (-たい) se convierte en un adjetivo en -い como あおい',
    left: {
      jp: 'いきます (行きます)',
      reading: 'ikimasu (verbo en -ます)',
      roleLabel: 'ACCIÓN («VOY / IRÉ»)',
      meaningEs: 'Indica que vas a ir',
      howToUseEs: 'Termina en -ます.'
    },
    right: {
      jp: 'いきたい (行きたい)',
      reading: 'ikitai (raíz いき + たい)',
      roleLabel: 'DESEO («QUIERO IR» · TERMINA EN -い)',
      meaningEs: '«Quiero ir»',
      howToUseEs: 'Al terminar en -たい funciona como un adjetivo en -い: lleva です detrás (いきたいです) o va directo antes de とおもいます.'
    },
    learnNowEs: 'La misma regla sirve para cualquier verbo: かきます → かきたい («quiero escribir»), たべます → たべたい («quiero comer»).'
  },
  node: {
    title: 'Dos formas de decir «porque»: ので (causa suave/cortés) vs から (causa directa)',
    left: {
      jp: '…ので (〜ので)',
      reading: 'node',
      roleLabel: 'CAUSA SUAVE Y CORTÉS',
      meaningEs: '«Dado que / como...»',
      howToUseEs: 'Suaviza la explicación; es la forma preferida al pedir un favor, justificarse o hablar con cortesía.'
    },
    right: {
      jp: '…から (〜から)',
      reading: 'kara',
      roleLabel: 'CAUSA SUBJETIVA DIRECTA',
      meaningEs: '«Porque...»',
      howToUseEs: 'Resalta la razón personal de forma más directa.'
    },
    learnNowEs: 'Cuando expreses una razón en un entorno educado, ので siempre suena más considerado.'
  },
  tekara: {
    title: 'No confundir: [Verbo-て + から] («después de») vs [Oración + から] («porque»)',
    left: {
      jp: 'きいてから、かきます',
      reading: 'kiite kara, kakimasu',
      roleLabel: 'FORMA -て + から («DESPUÉS DE»)',
      meaningEs: '«Después de escuchar, escribo»',
      howToUseEs: 'Cuando から sigue a un verbo en forma -て (きいて, かいて, たべて), marca orden cronológico.'
    },
    right: {
      jp: 'すきだから、かきます',
      reading: 'suki dakara, kakimasu',
      roleLabel: 'ORACIÓN + から («PORQUE»)',
      meaningEs: '«Porque me gusta, escribo»',
      howToUseEs: 'Cuando sigue a una oración completa en presente/pasado, indica causa.'
    },
    learnNowEs: 'Fíjate siempre en lo que va justo delante de から: si es forma -て, significa «después de hacer X».'
  },
  yoyaku: {
    title: 'Doble uso de よやく (予約): como sustantivo y como verbo con します',
    left: {
      jp: 'よやくを おねがいします',
      reading: 'yoyaku o onegaishimasu',
      roleLabel: '1. COMO SUSTANTIVO («LA RESERVA»)',
      meaningEs: '«Una reserva, por favor»',
      howToUseEs: 'Lleva partículas de sustantivo como を o の (よやくの かくにん «confirmación de la reserva»).'
    },
    right: {
      jp: 'よやくします (予約します)',
      reading: 'yoyaku shimasu',
      roleLabel: '2. COMO VERBO («RESERVAR»)',
      meaningEs: '«Reservo / haré una reserva»',
      howToUseEs: 'Añadiendo します (hacer) sin partícula en medio se convierte en verbo.'
    },
    learnNowEs: 'Muchos sustantivos de dos kanji (よやく, かくにん, だきょう) se vuelven verbos simplemente añadiendo します.'
  },
  'to-omoimasu': {
    title: 'Por qué aprendiste la forma corta (いく, あおい): conexión con とおもいます',
    left: {
      jp: 'いくと おもいます',
      reading: 'iku to omoimasu',
      roleLabel: 'CON VERBO O ADJETIVO EN -い',
      meaningEs: '«Creo que iré» / «Creo que es grande (おおきいと おもいます)»',
      howToUseEs: 'Los verbos en diccionario (いく) y adjetivos en -い (あおい, おおきい, いきたい) se unen DIRECTAMENTE a とおもいます.'
    },
    right: {
      jp: 'べんりだと おもいます',
      reading: 'benri da to omoimasu',
      roleLabel: 'CON SUSTANTIVO O ADJETIVO EN -な',
      meaningEs: '«Creo que es práctico»',
      howToUseEs: 'Los sustantivos y adjetivos en -な (べんり) cambian です por だ antes de とおもいます.'
    },
    learnNowEs: '¡Todo lo que aprendiste en los Pasos 2 y 4 (あおい, おおきい, いく) encaja directamente delante de とおもいます!'
  },
  densha: {
    title: 'Pareja ferroviaria esencial: でんしゃ (tren) vs えき (estación)',
    left: {
      jp: 'でんしゃで (電車で)',
      reading: 'densha de (con partícula で)',
      roleLabel: 'MEDIO DE TRANSPORTE («EN TREN»)',
      meaningEs: 'Marca el vehículo con で',
      howToUseEs: 'La partícula で después de un transporte indica «en / mediante».'
    },
    right: {
      jp: 'えきへ (駅へ)',
      reading: 'eki e (con partícula へ)',
      roleLabel: 'DESTINO («A LA ESTACIÓN»)',
      meaningEs: 'Marca el destino con へ',
      howToUseEs: 'Une ambas en una sola frase: でんしゃで えきへ いきます («Voy a la estación en tren»).'
    },
    learnNowEs: 'Frase completa N4: «きょうは でんしゃで えきへ いきます。»'
  },
  benri: {
    title: 'La gran diferencia entre los 2 tipos de adjetivos japoneses: -い (あおい) vs -な (べんり)',
    left: {
      jp: 'べんりな えき (便利な駅)',
      reading: 'benri na eki (CON な)',
      roleLabel: 'ADJETIVO EN -な (NECESITA な)',
      meaningEs: '«Estación práctica / conveniente»',
      howToUseEs: 'Aunque べんり termina en la vocal «i» (り = ri), su categoría es adjetivo en -な: exige poner な delante del sustantivo.'
    },
    right: {
      jp: 'あおい いえ / おおきい えき',
      reading: 'aoi ie / ookii eki (SIN な)',
      roleLabel: 'ADJETIVO EN -い (VA DIRECTO)',
      meaningEs: '«Casa azul / estación grande»',
      howToUseEs: 'Terminan en la mora い suelta (okurigana) y se unen directamente sin な ni の.'
    },
    learnNowEs: 'Resumen definitivo para modificar un sustantivo: Adjetivo -い → directo (あおい いえ) · Adjetivo -な → con な (べんりな えき) · Sustantivo → con の (あおの いえ).'
  },
  maniaimasu: {
    title: 'Estructura de puntualidad: でんしゃに まにあいます («llegar a tiempo al tren»)',
    left: {
      jp: 'まにあいます (間に合います)',
      reading: 'maniaimasu (cortés) / まにあう (llana)',
      roleLabel: 'LLEGAR A TIEMPO',
      meaningEs: '«Alcanzar / estar a tiempo para»',
      howToUseEs: 'Usa la partícula に para indicar a qué llegas a tiempo: でんしゃに まにあいます.'
    },
    right: {
      jp: 'まにあわない',
      reading: 'maniawanai (forma negativa)',
      roleLabel: 'NO LLEGAR A TIEMPO',
      meaningEs: '«No alcanzar a tiempo»',
      howToUseEs: 'Muy frecuente con ので (Lección 10) para avisar si hay retraso.'
    },
    learnNowEs: 'Con とおもいます puedes decir: «でんしゃに まにあうと おもいます。» («Creo que llegaré a tiempo al tren.»)'
  },
  kakunin: {
    title: 'Tres formas reales de usar かくにん (確認 · confirmación)',
    left: {
      jp: 'よやくを かくにんします',
      reading: 'yoyaku o kakunin shimasu',
      roleLabel: 'VERBO ACTIVO (CON します)',
      meaningEs: '«Confirmo / verifico la reserva»',
      howToUseEs: 'Añade します para convertir el sustantivo かくにん en verbo.'
    },
    right: {
      jp: 'ごかくにんください (ご確認ください)',
      reading: 'go-kakunin kudasai',
      roleLabel: 'FÓRMULA CORTÉS EN AVISOS Y CORREOS',
      meaningEs: '«Por favor, verifíquelo»',
      howToUseEs: 'Con el prefijo culto ご- y ください (Lección 9) es una de las frases más escritas en Japón.'
    },
    learnNowEs: 'Une N4 y N3: «よやくを かくにんしてから、いきます。» («Después de confirmar la reserva, voy.»)'
  },
  yotei: {
    title: 'Familia con el kanji 予 (よ · «de antemano»): よてい (plan) vs よやく (reserva)',
    left: {
      jp: 'よてい (予定)',
      reading: 'yotei (予 + 定 fijar)',
      roleLabel: 'PLAN / AGENDA PREVISTA',
      meaningEs: '«Plan / agenda»',
      howToUseEs: 'きょうの よてい («el plan de hoy»).'
    },
    right: {
      jp: 'よやく (予約 · Lección 10)',
      reading: 'yoyaku (予 + 約 compromiso)',
      roleLabel: 'RESERVA PREVIA',
      meaningEs: '«Reserva / cita»',
      howToUseEs: 'Ambos empiezan con 予 (よ) porque se deciden por adelantado.'
    },
    learnNowEs: 'Frase natural N3: «きょうの よていを かくにんします。» («Verifico el plan de hoy.»)'
  },
  okagede: {
    title: 'Contraste de causa positiva vs negativa: おかげで («gracias a») vs せいで («por culpa de»)',
    left: {
      jp: 'せんせいの おかげで',
      reading: 'sensei no okage de',
      roleLabel: 'CAUSA POSITIVA («GRACIAS A»)',
      meaningEs: 'Expresa gratitud hacia una causa favorable',
      howToUseEs: 'Se une a sustantivos con の (せんせいの おかげで) o a verbos/adjetivos.'
    },
    right: {
      jp: '…の せいで',
      reading: '... no sei de',
      roleLabel: 'CAUSA NEGATIVA («POR CULPA DE»)',
      meaningEs: 'Atribuye un resultado desfavorable',
      howToUseEs: 'Nunca uses おかげで para resultados negativos a menos que sea ironía.'
    },
    learnNowEs: 'Une con vocabulario que ya dominas: «せんせいの おかげで、にほんごを かきます。»'
  },
  nikanshite: {
    title: 'Registro formal vs cotidiano: にかんして (con respecto a) vs について (sobre)',
    left: {
      jp: 'よていに かんして (予定に関して)',
      reading: 'yotei ni kanshite',
      roleLabel: 'REGISTRO PROFESIONAL / ESCRITO (N3)',
      meaningEs: '«Con respecto al plan / en relación con el plan»',
      howToUseEs: 'Va directamente detrás del sustantivo (Sustantivo + にかんして).'
    },
    right: {
      jp: 'よていに ついて',
      reading: 'yotei ni tsuite',
      roleLabel: 'REGISTRO CONVERSACIONAL ESTÁNDAR',
      meaningEs: '«Sobre el plan»',
      howToUseEs: 'Más cotidiano y específico.'
    },
    learnNowEs: 'Si necesitas modificar a otro sustantivo después, añade の: よていに かんしての かくにん.'
  },
  minaosu: {
    title: 'Cómo construir verbos compuestos con -なおす («volver a hacer mejor»)',
    left: {
      jp: 'みます (見ます) → みなおす (見直す)',
      reading: 'mimasu → minaosu / minaoshimasu',
      roleLabel: 'VER (N5) → REVISAR / REPLANTEAR (N2)',
      meaningEs: '«Volver a mirar para corregir»',
      howToUseEs: 'Toma la raíz antes de -ます (み-) y une なおす.'
    },
    right: {
      jp: 'かきます (書きます) → かきなおす (書き直す)',
      reading: 'kakimasu → kakinaosu',
      roleLabel: 'ESCRIBIR (Paso 4) → REESCRIBIR (N2)',
      meaningEs: '«Volver a escribir corrigiendo»',
      howToUseEs: 'Exactamente la misma regla con かく (Paso 4): raíz かき- + なおす.'
    },
    learnNowEs: 'Así funciona el grafo del japonés: con raíces N5 (み-, かき-, きき-) + なおす desbloqueas toda una familia de verbos N2.'
  },
  nichigainai: {
    title: 'Grado de certeza: とおもいます («creo que» · N4) vs にちがいない («sin duda» · N2)',
    left: {
      jp: 'べんりだと おもいます',
      reading: 'benri da to omoimasu (N4)',
      roleLabel: 'OPINIÓN PERSONAL («CREO QUE»)',
      meaningEs: 'Impresión suave del hablante',
      howToUseEs: 'Lleva だ antes de とおもいます con adjetivos -な.'
    },
    right: {
      jp: 'べんりにちがいない (便利に違いない)',
      reading: 'benri ni chigainai (N2)',
      roleLabel: 'DEDUCCIÓN FIRME («SIN DUDA»)',
      meaningEs: '«Sin duda es práctico / no cabe duda»',
      howToUseEs: 'Se une directamente a la raíz de adjetivos -な, sustantivos o verbos en forma corta.'
    },
    learnNowEs: 'Con verbos en forma corta: «まにあうにちがいない。» («Sin duda llegará a tiempo.»)'
  },
  zaruwoenai: {
    title: 'Escalera de obligación: ざるをえない (N2 · verbo) vs よぎなくされる (N1 · sustantivo)',
    left: {
      jp: 'みなおさざるをえない',
      reading: 'minaosazaru o enai (raíz -a + ざるをえない)',
      roleLabel: 'CON VERBOS («NO QUEDA MÁS REMEDIO QUE»)',
      meaningEs: '«No tener más remedio que revisar»',
      howToUseEs: 'Toma la raíz negativa (-a) del verbo: いく → いかざるをえない, みなおす → みなおさざるをえない.'
    },
    right: {
      jp: 'へんこうを よぎなくされる',
      reading: 'henkou o yoginaku sareru (N1)',
      roleLabel: 'CON SUSTANTIVOS («VERSE FORZADO A»)',
      meaningEs: '«Verse forzado a un cambio»',
      howToUseEs: 'En la Lección 14 verás su pareja de nivel N1 para sustantivos.'
    },
    learnNowEs: 'Expresa que la decisión no es por gusto, sino inevitable por las circunstancias.'
  },
  eikyou: {
    title: 'Cómo se conecta えいきょう (影響 · impacto) en noticias y avisos reales',
    left: {
      jp: 'でんしゃの えいきょうで',
      reading: 'densha no eikyou de',
      roleLabel: 'CAUSA POR AFECTACIÓN (CON で)',
      meaningEs: '«Debido al impacto / afectación de los trenes»',
      howToUseEs: 'Une el sustantivo con の y cierra con で causal.'
    },
    right: {
      jp: 'えいきょうが あります',
      reading: 'eikyou ga arimasu',
      roleLabel: 'HABER IMPACTO / REPERCUSIÓN',
      meaningEs: '«Tiene impacto / influye»',
      howToUseEs: 'でんしゃに えいきょうが あります («Hay afectación en los trenes»).'
    },
    learnNowEs: 'Frase completa N2: «でんしゃの えいきょうで、よていを みなおさざるをえない。»'
  },
  konkyo: {
    title: 'Precisión léxica N1: こんきょ (根拠 · evidencia objetiva) vs りゆう (理由 · motivo)',
    left: {
      jp: 'たしかな こんきょ (確かな根拠)',
      reading: 'tashika na konkyo',
      roleLabel: 'EVIDENCIA / BASE PROBATORIA (N1)',
      meaningEs: '«Fundamento sólido / prueba»',
      howToUseEs: 'Exige datos o hechos que respalden una tesis o conclusión.'
    },
    right: {
      jp: 'こんきょが ない',
      reading: 'konkyo ga nai',
      roleLabel: 'SIN FUNDAMENTO',
      meaningEs: '«Carecer de base o pruebas»',
      howToUseEs: 'Expresión crítica clave en textos argumentativos.'
    },
    learnNowEs: 'Se combina con かくにんします (N3): «たしかな こんきょを かくにんします。»'
  },
  dakyou: {
    title: 'Dos formas de escribir y usar だきょう (妥協 · concesión)',
    left: {
      jp: 'だきょうする / だきょうします',
      reading: 'dakyou suru / shimasu',
      roleLabel: 'CEDER / PACTAR UN TÉRMINO MEDIO',
      meaningEs: '«Llegar a un acuerdo cediendo ambas partes»',
      howToUseEs: 'Funciona como verbo con する / します.'
    },
    right: {
      jp: 'だきょうせずに (妥協せずに)',
      reading: 'dakyou sezu ni (negación culta N1)',
      roleLabel: '«SIN HACER CONCESIONES / SIN TRANSIGIR»',
      meaningEs: '«Sin ceder en la calidad o criterio»',
      howToUseEs: 'En verbos con する, la forma culta de «sin hacer X» reemplaza する por せずに.'
    },
    learnNowEs: 'Frase N1: «だきょうせずに みなおします。» («Lo reviso sin hacer concesiones.»)'
  },
  yoginakusareru: {
    title: 'Culminación de las estructuras de inevitabilidad: ざるをえない (N2) vs をよぎなくされる (N1)',
    left: {
      jp: 'へんこうを よぎなくされる',
      reading: '[Sustantivo de acción] + を + よぎなくされる',
      roleLabel: 'CON SUSTANTIVOS DE ACCIÓN (N1)',
      meaningEs: '«Verse forzado a un cambio»',
      howToUseEs: 'Se une mediante la partícula を a sustantivos como へんこう (cambio).'
    },
    right: {
      jp: 'みなおさざるをえない',
      reading: '[Verbo en raíz -a] + ざるをえない',
      roleLabel: 'CON VERBOS (N2 · LECCIÓN 13)',
      meaningEs: '«No tener más remedio que revisar»',
      howToUseEs: 'Ambas expresan inevitabilidad, pero una toma sustantivo + を y la otra verbo.'
    },
    learnNowEs: 'Frase N1: «よていの へんこうを よぎなくされる。» («Verse forzado a un cambio de planes.»)'
  },
  kiwamarinai: {
    title: 'Grado superlativo formal N1: きわまりない («sumamente / sin límite»)',
    left: {
      jp: 'きけんきわまりない (危険極まりない)',
      reading: '[Adjetivo -な sin な] + きわまりない',
      roleLabel: 'UNIÓN DIRECTA A LA RAÍZ',
      meaningEs: '«Sumamente peligroso»',
      howToUseEs: 'Con adjetivos en -な de dos kanji se pega directamente sin な.'
    },
    right: {
      jp: 'とても / ひじょうに',
      reading: 'totemo (N5) / hijou ni (N3)',
      roleLabel: 'ADVERBIOS ANTERIORES («MUY»)',
      meaningEs: 'Van delante del adjetivo',
      howToUseEs: 'Mientras とても va delante, きわまりない cierra el adjetivo al final con fuerza editorial.'
    },
    learnNowEs: 'Frase de cierre N1: «こんきょが なく、きけんきわまりない。»'
  }
};

export const wordMorphologyFamilies: WordMorphologyFamily[] = [
  {
    id: 'family-colors-ao-aoi',
    stage: 'Fundamentos',
    lessonId: 'lesson-f01-palabras',
    categoryTitle: '1. Colores: Sustantivo (あお) vs Adjetivo en -い (あおい)',
    headline: '¿Por qué existe あお (ao) y también あおい (aoi)?',
    summaryEs:
      'En japonés los colores primarios tienen dos formas con reglas gramaticales distintas: la raíz sin -い es un SUSTANTIVO («el color azul») y la forma con -い final es un ADJETIVO («azul») que describe cosas directamente.',
    coreRuleEs:
      'Regla de oro: Para describir un sustantivo directamente usa la forma con -い (あおい いえ). Si usas el sustantivo sin -い (あお), necesitas la partícula の (あおの いえ) o fundirlo en una palabra compuesta (青空 aozora).',
    forms: ITEM_WRITING_FORMS.ao,
    relatedPairs: [
      {
        baseJp: 'あお (青)',
        baseReading: 'ao',
        baseRole: 'Sustantivo («el azul») → あおの いえ',
        altJp: 'あおい (青い)',
        altReading: 'aoi',
        altRole: 'Adjetivo -い («azul») → あおい いえ',
        exampleJp: 'あおい いえ。 / あおの いえ。',
        exampleEs: 'Casa azul (descriptivo) / Casa de color azul (categoría).'
      },
      {
        baseJp: 'あか (赤)',
        baseReading: 'aka',
        baseRole: 'Sustantivo («el rojo») → あかの...',
        altJp: 'あかい (赤い)',
        altReading: 'akai',
        altRole: 'Adjetivo -い («rojo») → あかい いえ',
        exampleJp: 'あかい いえ。',
        exampleEs: 'Casa roja (usando か de la Lección 3).'
      },
      {
        baseJp: 'しろ (白)',
        baseReading: 'shiro',
        baseRole: 'Sustantivo («el blanco») → しろの...',
        altJp: 'しろい (白い)',
        altReading: 'shiroi',
        altRole: 'Adjetivo -い («blanco») → しろい いえ',
        exampleJp: 'しろい いえ。',
        exampleEs: 'Casa blanca.'
      },
      {
        baseJp: 'くろ (黒)',
        baseReading: 'kuro',
        baseRole: 'Sustantivo («el negro») → くろの...',
        altJp: 'くろい (黒い)',
        altReading: 'kuroi',
        altRole: 'Adjetivo -い («negro») → くろい でんしゃ',
        exampleJp: 'くろい でんしゃ。',
        exampleEs: 'Tren negro.'
      }
    ]
  },
  {
    id: 'family-adjectives-i-vs-na',
    stage: 'N4',
    lessonId: 'lesson-n4-02-opinion',
    categoryTitle: '2. Los 3 conectores descriptivos: Adjetivo -い vs Adjetivo -な vs Sustantivo + の',
    headline: 'Cuándo va directo (あおい), cuándo lleva な (べんりな) y cuándo lleva の (あおの)',
    summaryEs:
      'Para describir un sustantivo en japonés existen exactamente tres vías según el tipo de palabra que pongas delante.',
    coreRuleEs:
      '1) Adjetivo en -い: se pega directo (あおい いえ, おおきい えき). 2) Adjetivo en -な: añade な (べんりな えき). 3) Sustantivo: añade の (にほんごの ほん, あおの いえ).',
    forms: ITEM_WRITING_FORMS.benri,
    relatedPairs: [
      {
        baseJp: 'あおい / おおきい',
        baseReading: 'aoi / ookii',
        baseRole: 'Adjetivo en -い (directo SIN partícula)',
        altJp: 'あおい いえ / おおきい えき',
        altReading: 'aoi ie / ookii eki',
        altRole: 'Modificación directa',
        exampleJp: 'おおきい えきです。',
        exampleEs: 'Es una estación grande.'
      },
      {
        baseJp: 'べんり (便利)',
        baseReading: 'benri',
        baseRole: 'Adjetivo en -な (predicado: べんりです)',
        altJp: 'べんりな えき',
        altReading: 'benri na eki',
        altRole: 'Delante de sustantivo añade な',
        exampleJp: 'ここは べんりな えきです。',
        exampleEs: 'Esta es una estación práctica.'
      },
      {
        baseJp: 'にほんご / あお',
        baseReading: 'nihongo / ao',
        baseRole: 'Sustantivo puro',
        altJp: 'にほんごの ほん / あおの いえ',
        altReading: 'nihongo no hon / ao no ie',
        altRole: 'Delante de sustantivo añade の',
        exampleJp: 'これは にほんごの ほんです。',
        exampleEs: 'Este es un libro de japonés.'
      }
    ]
  },
  {
    id: 'family-verbs-forms',
    stage: 'N5',
    lessonId: 'lesson-n5-03-acciones',
    categoryTitle: '3. Verbos en sus 4 formas: Diccionario (-u) ↔ Cortés (-ます) ↔ Deseo (-たい) ↔ Compuesto',
    headline: 'Por qué un mismo verbo se escribe いく, いきます, いきたい o みなおす',
    summaryEs:
      'En los verbos con kanji (行く, 書く, 聞く, 見る), la raíz permanece fija en el kanji y las últimas sílabas en hiragana (okurigana) cambian según la cortesía o función.',
    coreRuleEs:
      'Diccionario (-く/-る): conversación cercana y cláusulas antes de とおもいます. Forma -ます: conversación educada. Forma -たい: deseo («quiero...», funciona como adjetivo en -い).',
    forms: ITEM_WRITING_FORMS.iku,
    relatedPairs: [
      {
        baseJp: 'いく (行く)',
        baseReading: 'iku (Paso 4)',
        baseRole: 'Diccionario / antes de とおもいます',
        altJp: 'いきます / いきたい',
        altReading: 'ikimasu (Paso 9) / ikitai (Paso 10)',
        altRole: 'Cortés («voy») / Deseo («quiero ir»)',
        exampleJp: 'えきへ いきたいと おもいます。',
        exampleEs: 'Pienso que quiero ir a la estación.'
      },
      {
        baseJp: 'かく (書く)',
        baseReading: 'kaku (Paso 4)',
        baseRole: 'Diccionario («escribir»)',
        altJp: 'かきます / かいてから',
        altReading: 'kakimasu / kaite kara',
        altRole: 'Cortés («escribo») / Secuencia («después de escribir»)',
        exampleJp: 'なまえを かいてから、いきます。',
        exampleEs: 'Después de escribir el nombre, voy.'
      },
      {
        baseJp: 'きく (聞く)',
        baseReading: 'kiku (Paso 4)',
        baseRole: 'Diccionario («escuchar / preguntar»)',
        altJp: 'ききます / きいてから',
        altReading: 'kikimasu / kiite kara',
        altRole: 'Cortés / Secuencia en -て',
        exampleJp: 'こえを きいてから、かきます。',
        exampleEs: 'Después de escuchar la voz, escribo.'
      },
      {
        baseJp: 'みます (見ます)',
        baseReading: 'mimasu (Paso 9)',
        baseRole: 'Ver / mirar (N5)',
        altJp: 'みなおす / みなおします (見直す)',
        altReading: 'minaosu / minaoshimasu (Paso 13)',
        altRole: 'Compuesto N2 («revisar / volver a mirar»)',
        exampleJp: 'きょうの よていを みなおします。',
        exampleEs: 'Reviso el plan de hoy.'
      }
    ]
  },
  {
    id: 'family-particles-pronunciation',
    stage: 'Fundamentos',
    lessonId: 'lesson-f03-particulas',
    categoryTitle: '4. Partículas con lectura y escritura especial: は (wa), へ (e) y を (o)',
    headline: 'Cuándo se escribe は/へ/を y cuándo se escribe わ/え/お',
    summaryEs:
      'Tres partículas fundamentales del japonés conservan su ortografía histórica en hiragana aunque suenen como わ, え y お.',
    coreRuleEs:
      'Dentro de una palabra usa la letra fonética normal (わたし con わ, えき con え, あお con お). Cuando es la partícula que conecta palabras, escribe は (suena «wa»), へ (suena «e») y を (suena «o», teclado "wo").',
    forms: ITEM_WRITING_FORMS['wa-particle'],
    relatedPairs: [
      {
        baseJp: 'は (partícula)',
        baseReading: 'Pronunciado «wa» (teclado: ha)',
        baseRole: 'Marca el tema (ここは, わたしは)',
        altJp: 'わ / は (en palabras)',
        altReading: 'わたし (wa) / はい (ha)',
        altRole: 'Dentro de palabras sigue su sonido literal',
        exampleJp: 'はい、わたしは がくせいです。',
        exampleEs: 'Sí (hai), yo (watashi wa) soy estudiante.'
      },
      {
        baseJp: 'へ (partícula)',
        baseReading: 'Pronunciado «e» (teclado: he)',
        baseRole: 'Marca dirección hacia un destino',
        altJp: 'え (vocal)',
        altReading: 'えき (eki) / いえ (ie)',
        altRole: 'Vocal «e» dentro de palabras',
        exampleJp: 'えきへ いきます。',
        exampleEs: 'Voy a la estación (eki e ikimasu).'
      },
      {
        baseJp: 'を (partícula)',
        baseReading: 'Pronunciado «o» (teclado: wo)',
        baseRole: 'Marca el objeto directo del verbo',
        altJp: 'お (vocal)',
        altReading: 'あお (ao) / おおきい (ookii)',
        altRole: 'Vocal «o» en todas las palabras',
        exampleJp: 'おおきい こえを きく。',
        exampleEs: 'Escuchar una voz fuerte (ookii koe o kiku).'
      }
    ]
  },
  {
    id: 'family-vowel-length-pairs',
    stage: 'Fundamentos',
    lessonId: 'lesson-f01-palabras',
    categoryTitle: '5. Longitud vocálica y pares mínimos: いえ (casa) vs いいえ (no)',
    headline: 'Cómo una vocal extra o el tamaño de un kana cambia la palabra',
    summaryEs:
      'En japonés cada letra dura exactamente un pulso (1 mora). Duplicar una vocal o usar un carácter pequeño (ゃ・ゅ・ょ) distingue palabras completamente distintas.',
    coreRuleEs:
      'Cuenta siempre los pulsos: いえ (2 moras = casa) vs いいえ (3 moras = no); おおきい empieza con doble お (ookii); きょう (hoy) lleva ょ pequeña + う larga.',
    forms: ITEM_WRITING_FORMS.ie,
    relatedPairs: [
      {
        baseJp: 'いえ (家)',
        baseReading: 'ie (2 moras · una い)',
        baseRole: 'Sustantivo («casa / vivienda»)',
        altJp: 'いいえ',
        altReading: 'iie (3 moras · doble い)',
        altRole: 'Negación («no / de nada»)',
        exampleJp: 'いいえ、あおい いえです。',
        exampleEs: 'No, es una casa azul.'
      },
      {
        baseJp: 'えき (駅)',
        baseReading: 'eki (empieza con え)',
        baseRole: 'Lugar («estación de tren»)',
        altJp: 'あき (秋)',
        altReading: 'aki (empieza con あ)',
        altRole: 'Estación del año («otoño»)',
        exampleJp: 'あきの えき。',
        exampleEs: 'La estación en otoño.'
      },
      {
        baseJp: 'きょう (今日)',
        baseReading: 'kyou (き + ょ pequeña + う)',
        baseRole: '2 moras («hoy»)',
        altJp: 'ありがとう',
        altReading: 'arigatou (と + う larga)',
        altRole: 'La う final prolonga el sonido «o»',
        exampleJp: 'きょう、ありがとう。',
        exampleEs: 'Gracias por lo de hoy.'
      }
    ]
  },
  {
    id: 'family-suru-nouns',
    stage: 'N3',
    lessonId: 'lesson-n3-01-coordinacion',
    categoryTitle: '6. Sustantivos duales que se convierten en verbo con する / します',
    headline: 'Cómo よやく (reserva), かくにん (confirmación) y だきょう (concesión) actúan como nombre o verbo',
    summaryEs:
      'Centenares de compuestos de 2 kanji funcionan como sustantivo cuando llevan partículas (を, の) y se transforman inmediatamente en verbo al añadir します (cortés) o する (llana).',
    coreRuleEs:
      'Como sustantivo: [Palabra] + を/の (よやくを おねがいします). Como verbo: [Palabra] + します / する / せずに (よやくします, かくにんします, だきょうせずに).',
    forms: [
      {
        formJp: 'よやく / かくにん (Sustantivo)',
        kanjiForm: '予約 / 確認',
        romaji: 'yoyaku / kakunin',
        badge: '1. Como sustantivo (con を o の)',
        badgeTone: 'noun',
        ruleEs: 'Funciona como nombre y recibe partículas normales.',
        exampleJp: 'よやくの かくにんを おねがいします。',
        exampleEs: 'La confirmación de la reserva, por favor.'
      },
      {
        formJp: 'よやくします / かくにんします',
        kanjiForm: '予約します / 確認します',
        romaji: 'yoyaku shimasu / kakunin shimasu',
        badge: '2. Como verbo cortés (+ します)',
        badgeTone: 'verb',
        ruleEs: 'Al pegar します directamente detrás sin partícula significa «reservar» o «confirmar».',
        exampleJp: 'きょうの よていを かくにんします。',
        exampleEs: 'Confirmo el plan de hoy.'
      },
      {
        formJp: 'だきょうせずに',
        kanjiForm: '妥協せずに',
        romaji: 'dakyou sezu ni',
        badge: '3. Forma negativa culta N1 (+ せずに)',
        badgeTone: 'compound',
        ruleEs: 'Reemplaza する por せずに para expresar «sin hacer X» en registro formal.',
        exampleJp: 'だきょうせずに みなおします。',
        exampleEs: 'Lo reviso sin hacer concesiones.'
      }
    ],
    relatedPairs: [
      {
        baseJp: 'よやく (予約)',
        baseReading: 'yoyaku (Sustantivo N4)',
        baseRole: '«Reserva» → よやくを おねがいします',
        altJp: 'よやくします (予約します)',
        altReading: 'yoyaku shimasu (Verbo)',
        altRole: '«Reservar»',
        exampleJp: 'でんしゃを よやくします。',
        exampleEs: 'Reservo el tren.'
      },
      {
        baseJp: 'かくにん (確認)',
        baseReading: 'kakunin (Sustantivo N3)',
        baseRole: '«Confirmación» → ごかくにんください',
        altJp: 'かくにんします (確認します)',
        altReading: 'kakunin shimasu (Verbo)',
        altRole: '«Confirmar / verificar»',
        exampleJp: 'よやくを かくにんします。',
        exampleEs: 'Verifico la reserva.'
      },
      {
        baseJp: 'だきょう (妥協)',
        baseReading: 'dakyou (Sustantivo N1)',
        baseRole: '«Concesión / compromiso»',
        altJp: 'だきょうせずに (妥協せずに)',
        altReading: 'dakyou sezu ni (Adverbial N1)',
        altRole: '«Sin hacer concesiones»',
        exampleJp: 'だきょうせずに みなおします。',
        exampleEs: 'Lo reviso sin hacer concesiones.'
      }
    ]
  }
];
