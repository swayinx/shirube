/**
 * Catálogo tipado de puntos ciegos pedagógicos del japonés real.
 * Fuente de requisitos: docs/investigacion-pedagogica/05-huecos-criticos-y-reglas-ui.md
 */

export type ContractionRegister =
  | 'casual'
  | 'familiar'
  | 'polite-conversational'
  | 'keigo'
  | 'formal-written'
  | 'business-email';

export interface SpokenContraction {
  readonly id: string;
  readonly fullForm: string;
  readonly contractedForm: string;
  readonly readingFull: string;
  readonly readingContracted: string;
  readonly allowedRegisters: readonly ContractionRegister[];
  readonly prohibitedRegisters: readonly ContractionRegister[];
  readonly registerNote: string;
  readonly example: {
    readonly full: string;
    readonly contracted: string;
    readonly readingContracted: string;
    readonly translationEs: string;
  };
}

export type OnomatopoeiaCategory = 'giongo' | 'gitaigo' | 'giseigo';

export interface OnomatopoeiaChunk {
  readonly id: string;
  readonly baseForm: string;
  readonly reading: string;
  readonly category: OnomatopoeiaCategory;
  readonly dakutenPair: {
    readonly voicedForm: string;
    readonly voicedReading: string;
    readonly contrastNote: string;
  } | null;
  readonly grammaticalPattern: string;
  readonly mandatoryChunk: string;
  readonly chunkTranslationEs: string;
}

export type BunkachoKeigoType =
  | '尊敬語'
  | '謙譲語Ⅰ'
  | '謙譲語Ⅱ'
  | '丁寧語'
  | '美化語';

export type KeigoDirection =
  | 'elevates-other'
  | 'lowers-self-to-recipient'
  | 'solemn-to-listener'
  | 'polite-to-listener'
  | 'beautifies-referent';

export interface KeigoScenario {
  readonly id: string;
  readonly bunkachoType: BunkachoKeigoType;
  readonly bunkachoLabelEs: string;
  readonly situation: string;
  readonly speakerRole: string;
  readonly listenerRole: string;
  readonly targetDirection: KeigoDirection;
  readonly expression: string;
  readonly reading: string;
  readonly exampleSentence: string;
  readonly translationEs: string;
}

export interface HomophoneCandidate {
  readonly kanji: string;
  readonly meaningEs: string;
  readonly clozeSentence: string;
  readonly translationEs: string;
}

export interface ImeHomophoneDrill {
  readonly id: string;
  readonly kanaInput: string;
  readonly romajiInput: string;
  readonly candidates: readonly HomophoneCandidate[];
}

export interface ImmersionBridge {
  readonly id: string;
  readonly name: string;
  readonly url: string;
  readonly suggestedLevel: string;
  readonly purpose: string;
  readonly reliability: string;
}

export const SPOKEN_CONTRACTIONS: readonly SpokenContraction[] = [
  {
    id: 'contraction.te-iru',
    fullForm: '〜ている',
    contractedForm: '〜てる',
    readingFull: 'te iru',
    readingContracted: 'teru',
    allowedRegisters: ['casual', 'familiar', 'polite-conversational'],
    prohibitedRegisters: ['keigo', 'formal-written', 'business-email'],
    registerNote:
      'Admitido en conversación cotidiana (también con です como てるんです); evitar en keigo y redacción formal.',
    example: {
      full: '今、駅に向かっている。',
      contracted: '今、駅に向かってる。',
      readingContracted: 'いま、えきにむかってる。',
      translationEs: 'Ahora voy de camino a la estación.'
    }
  },
  {
    id: 'contraction.te-shimau',
    fullForm: '〜てしまう',
    contractedForm: '〜ちゃう',
    readingFull: 'te shimau',
    readingContracted: 'chau',
    allowedRegisters: ['casual', 'familiar'],
    prohibitedRegisters: ['keigo', 'formal-written', 'business-email'],
    registerNote:
      'Uso estrictamente coloquial para verbos en forma て; prohibido en keigo o informes.',
    example: {
      full: '鍵を忘れてしまった。',
      contracted: '鍵を忘れちゃった。',
      readingContracted: 'かぎをわすれちゃった。',
      translationEs: 'Se me olvidaron las llaves.'
    }
  },
  {
    id: 'contraction.de-shimau',
    fullForm: '〜でしまう',
    contractedForm: '〜じゃう',
    readingFull: 'de shimau',
    readingContracted: 'jau',
    allowedRegisters: ['casual', 'familiar'],
    prohibitedRegisters: ['keigo', 'formal-written', 'business-email'],
    registerNote:
      'Variante sonora tras verbos en む・ぶ・ぬ・ぐ (forma で); restringido a habla informal.',
    example: {
      full: 'コーヒーを全部飲んでしまった。',
      contracted: 'コーヒーを全部飲んじゃった。',
      readingContracted: 'こーひーをぜんぶのんじゃった。',
      translationEs: 'Me terminé tomando todo el café.'
    }
  },
  {
    id: 'contraction.no-da',
    fullForm: '〜のだ',
    contractedForm: '〜んだ',
    readingFull: 'no da',
    readingContracted: 'nda',
    allowedRegisters: ['casual', 'familiar', 'polite-conversational'],
    prohibitedRegisters: ['formal-written', 'business-email'],
    registerNote:
      'En habla oral sustituye casi siempre a のだ; en textos académicos o formales usar のだ・のである.',
    example: {
      full: '明日、早いのだ。',
      contracted: '明日、早いんだ。',
      readingContracted: 'あした、はやいんだ。',
      translationEs: 'Es que mañana madrugo.'
    }
  },
  {
    id: 'contraction.te-oku',
    fullForm: '〜ておく',
    contractedForm: '〜とく',
    readingFull: 'te oku',
    readingContracted: 'toku',
    allowedRegisters: ['casual', 'familiar'],
    prohibitedRegisters: ['keigo', 'formal-written', 'business-email'],
    registerNote:
      'Indica acción preparatoria previa; en contexto laboral usar ておきます sin contraer.',
    example: {
      full: '資料を読んでおく。',
      contracted: '資料を読んどく。',
      readingContracted: 'しりょうをよんどく。',
      translationEs: 'Dejo leído el material de antemano.'
    }
  },
  {
    id: 'contraction.de-oku',
    fullForm: '〜でおく',
    contractedForm: '〜どく',
    readingFull: 'de oku',
    readingContracted: 'doku',
    allowedRegisters: ['casual', 'familiar'],
    prohibitedRegisters: ['keigo', 'formal-written', 'business-email'],
    registerNote:
      'Variante sonora de 〜ておく para verbos cuya forma conjuntiva termina en で.',
    example: {
      full: '友達を呼んでおくよ。',
      contracted: '友達を呼んどくよ。',
      readingContracted: 'ともだちをよんどくよ。',
      translationEs: 'Aviso a los amigos con tiempo.'
    }
  },
  {
    id: 'contraction.nakereba-naranai',
    fullForm: '〜なければならない',
    contractedForm: '〜なきゃ',
    readingFull: 'nakereba naranai',
    readingContracted: 'nakya',
    allowedRegisters: ['casual', 'familiar'],
    prohibitedRegisters: ['keigo', 'formal-written', 'business-email'],
    registerNote:
      'Obligación coloquial; en correo profesional mantener なければなりません.',
    example: {
      full: 'もう帰らなければならない。',
      contracted: 'もう帰らなきゃ。',
      readingContracted: 'もうかえらなきゃ。',
      translationEs: 'Ya me tengo que ir a casa.'
    }
  },
  {
    id: 'contraction.te-iru-no-desu',
    fullForm: '〜ているのです',
    contractedForm: '〜てるんです',
    readingFull: 'te iru no desu',
    readingContracted: 'teru n desu',
    allowedRegisters: ['polite-conversational', 'familiar'],
    prohibitedRegisters: ['keigo', 'formal-written', 'business-email'],
    registerNote:
      'Combina la elisión de い y のだ en registro cortés cotidiano (です); evitar en documentos formales.',
    example: {
      full: '日本語を勉強しているのです。',
      contracted: '日本語を勉強してるんです。',
      readingContracted: 'にほんごをべんきょうしてるんです。',
      translationEs: 'Es que estoy estudiando japonés.'
    }
  },
  {
    id: 'contraction.te-iku',
    fullForm: '〜ていく',
    contractedForm: '〜てく',
    readingFull: 'te iku',
    readingContracted: 'teku',
    allowedRegisters: ['casual', 'familiar', 'polite-conversational'],
    prohibitedRegisters: ['keigo', 'formal-written', 'business-email'],
    registerNote:
      'Elisión de い tras て en verbos de dirección o continuidad; frecuente en habla rápida.',
    example: {
      full: 'これから慣れていくよ。',
      contracted: 'これから慣れてくよ。',
      readingContracted: 'これからなれてくよ。',
      translationEs: 'Me iré acostumbrando poco a poco.'
    }
  },
  {
    id: 'contraction.de-wa-nai',
    fullForm: '〜ではない',
    contractedForm: '〜じゃない',
    readingFull: 'de wa nai',
    readingContracted: 'ja nai',
    allowedRegisters: ['casual', 'familiar', 'polite-conversational'],
    prohibitedRegisters: ['formal-written'],
    registerNote:
      'Negación estándar oral de sustantivos y adjetivos な; en ensayos y normas escritas usar ではない.',
    example: {
      full: 'これは問題ではない。',
      contracted: 'これは問題じゃない。',
      readingContracted: 'これはもんだいじゃない。',
      translationEs: 'Esto no es un problema.'
    }
  }
];

export const ONOMATOPOEIA_CHUNKS: readonly OnomatopoeiaChunk[] = [
  {
    id: 'ono.korokoro',
    baseForm: 'ころころ',
    reading: 'korokoro',
    category: 'gitaigo',
    dakutenPair: {
      voicedForm: 'ごろごろ',
      voicedReading: 'gorogoro',
      contrastNote:
        'ころころ describe objetos pequeños y ligeros rodando; ごろごろ denota masa pesada, trueno o pasar el día tumbado.'
    },
    grammaticalPattern: '〜と + verbo / 〜する',
    mandatoryChunk: 'ころころ転がる',
    chunkTranslationEs: 'rodar de forma ligera y continua'
  },
  {
    id: 'ono.kirakira',
    baseForm: 'きらきら',
    reading: 'kirakira',
    category: 'gitaigo',
    dakutenPair: {
      voicedForm: 'ぎらぎら',
      voicedReading: 'giragira',
      contrastNote:
        'きらきら es un destello limpio o estelar; ぎらぎら es un resplandor intenso, cegador o agresivo.'
    },
    grammaticalPattern: '〜と + verbo / 〜する',
    mandatoryChunk: 'きらきら光る',
    chunkTranslationEs: 'brillar con destellos suaves'
  },
  {
    id: 'ono.sarasara',
    baseForm: 'さらさら',
    reading: 'sarasara',
    category: 'gitaigo',
    dakutenPair: {
      voicedForm: 'ざらざら',
      voicedReading: 'zarazara',
      contrastNote:
        'さらさら indica textura seca, suelta o fluida; ざらざら indica superficie áspera o granulosa.'
    },
    grammaticalPattern: '〜している',
    mandatoryChunk: '髪がさらさらしている',
    chunkTranslationEs: 'tener el cabello suelto y sedoso'
  },
  {
    id: 'ono.perapera',
    baseForm: 'ぺらぺら',
    reading: 'perapera',
    category: 'gitaigo',
    dakutenPair: {
      voicedForm: 'べらべら',
      voicedReading: 'berabera',
      contrastNote:
        'ぺらぺら expresa fluidez en un idioma o papel delgado; べらべら implica parlotear sin filtro o con matiz molesto.'
    },
    grammaticalPattern: '〜だ / 〜と + verbo',
    mandatoryChunk: '日本語がぺらぺらだ',
    chunkTranslationEs: 'hablar japonés con fluidez'
  },
  {
    id: 'ono.parapara',
    baseForm: 'ぱらぱら',
    reading: 'parapara',
    category: 'giongo',
    dakutenPair: {
      voicedForm: 'ばらばら',
      voicedReading: 'barabara',
      contrastNote:
        'ぱらぱら describe gotas aisladas o pasar páginas; ばらばら describe piezas dispersas o desordenadas.'
    },
    grammaticalPattern: '〜と + verbo / 〜になる',
    mandatoryChunk: '雨がぱらぱら降る',
    chunkTranslationEs: 'lloviznar con gotas sueltas'
  },
  {
    id: 'ono.tonton',
    baseForm: 'とんとん',
    reading: 'tonton',
    category: 'giongo',
    dakutenPair: {
      voicedForm: 'どんどん',
      voicedReading: 'dondon',
      contrastNote:
        'とんとん marca golpes ligeros o progreso equilibrado; どんどん marca ritmo rápido y continuo o golpes fuertes.'
    },
    grammaticalPattern: '〜と + verbo / 〜叩く',
    mandatoryChunk: 'ドアをとんとん叩く',
    chunkTranslationEs: 'dar golpecitos ligeros en la puerta'
  },
  {
    id: 'ono.surasura',
    baseForm: 'すらすら',
    reading: 'surasura',
    category: 'gitaigo',
    dakutenPair: {
      voicedForm: 'ずらずら',
      voicedReading: 'zurazura',
      contrastNote:
        'すらすら es leer o hablar sin trabas; ずらずら es alinear o enumerar muchos elementos seguidos.'
    },
    grammaticalPattern: '〜と + verbo',
    mandatoryChunk: '漢字がすらすら読める',
    chunkTranslationEs: 'poder leer kanji de corrido sin trabarse'
  },
  {
    id: 'ono.pikapika',
    baseForm: 'ぴかぴか',
    reading: 'pikapika',
    category: 'gitaigo',
    dakutenPair: null,
    grammaticalPattern: '〜に + verbo / 〜だ',
    mandatoryChunk: '靴をぴかぴかに磨く',
    chunkTranslationEs: 'lustrar los zapatos hasta dejarlos relucientes'
  },
  {
    id: 'ono.wakuwaku',
    baseForm: 'わくわく',
    reading: 'wakuwaku',
    category: 'giseigo',
    dakutenPair: null,
    grammaticalPattern: '〜する',
    mandatoryChunk: '旅行の前でわくわくする',
    chunkTranslationEs: 'sentir ilusión antes del viaje'
  },
  {
    id: 'ono.shikkari',
    baseForm: 'しっかり',
    reading: 'shikkari',
    category: 'gitaigo',
    dakutenPair: null,
    grammaticalPattern: '〜 + verbo / 〜する',
    mandatoryChunk: '基本をしっかり覚える',
    chunkTranslationEs: 'memorizar con firmeza lo básico'
  }
];

export const KEIGO_SCENARIOS: readonly KeigoScenario[] = [
  {
    id: 'keigo.sonkeigo',
    bunkachoType: '尊敬語',
    bunkachoLabelEs: 'Lenguaje honorífico (eleva al sujeto de la acción)',
    situation: 'Recibir a un cliente externo en la sala de reuniones.',
    speakerRole: 'Empleado anfitrión',
    listenerRole: 'Cliente visitante',
    targetDirection: 'elevates-other',
    expression: 'お掛けになる / いらっしゃる',
    reading: 'おかけになる / いらっしゃる',
    exampleSentence: 'どうぞこちらにお掛けになってください。',
    translationEs: 'Por favor, tome asiento aquí.'
  },
  {
    id: 'keigo.kenjogo-1',
    bunkachoType: '謙譲語Ⅰ',
    bunkachoLabelEs: 'Lenguaje humilde I (rebaja al hablante hacia el receptor)',
    situation: 'Confirmar a un superior que ya se revisó el documento enviado.',
    speakerRole: 'Subordinado',
    listenerRole: 'Jefe de departamento',
    targetDirection: 'lowers-self-to-recipient',
    expression: '拝見する',
    reading: 'はいけんする',
    exampleSentence: '先ほどお送りいただいた資料を拝見しました。',
    translationEs: 'He revisado el documento que me envió hace un momento.'
  },
  {
    id: 'keigo.kenjogo-2',
    bunkachoType: '謙譲語Ⅱ',
    bunkachoLabelEs: 'Lenguaje solemne o 丁重語 (respeto hacia el oyente sin receptor)',
    situation: 'Presentarse ante un cliente nuevo al inicio de una llamada.',
    speakerRole: 'Representante de empresa',
    listenerRole: 'Cliente',
    targetDirection: 'solemn-to-listener',
    expression: '申す / 参る',
    reading: 'もうす / まいる',
    exampleSentence: '担当の佐藤と申します。これから参ります。',
    translationEs: 'Me llamo Sato, soy el encargado. Iré para allá ahora.'
  },
  {
    id: 'keigo.teineigo',
    bunkachoType: '丁寧語',
    bunkachoLabelEs: 'Lenguaje cortés estándar (です・ます hacia el oyente)',
    situation: 'Responder una consulta general en mostrador o recepción.',
    speakerRole: 'Personal de atención',
    listenerRole: 'Visitante',
    targetDirection: 'polite-to-listener',
    expression: '〜です / 〜ます',
    reading: 'desu / masu',
    exampleSentence: '受付は二階にございます。あちらの階段を使います。',
    translationEs: 'La recepción está en el segundo piso. Se usan aquellas escaleras.'
  },
  {
    id: 'keigo.bikago',
    bunkachoType: '美化語',
    bunkachoLabelEs: 'Embellecimiento léxico (prefijos お・ご en referentes)',
    situation: 'Ofrecer té o mencionar dinero y comida en trato cuidado.',
    speakerRole: 'Anfitrión o vendedor',
    listenerRole: 'Invitado o cliente',
    targetDirection: 'beautifies-referent',
    expression: 'お茶 / お金 / ご飯',
    reading: 'おちゃ / おかね / ごはん',
    exampleSentence: '温かいお茶をお持ちしました。',
    translationEs: 'Le he traído té caliente.'
  }
];

export const IME_HOMOPHONE_DRILLS: readonly ImeHomophoneDrill[] = [
  {
    id: 'ime.kouen',
    kanaInput: 'こうえん',
    romajiInput: 'kouen',
    candidates: [
      {
        kanji: '公園',
        meaningEs: 'parque público',
        clozeSentence: '日曜日に家族と＿＿を散歩した。',
        translationEs: 'El domingo paseé por el parque con mi familia.'
      },
      {
        kanji: '講演',
        meaningEs: 'conferencia o charla',
        clozeSentence: '大学のホールで教授の＿＿を聞いた。',
        translationEs: 'Escuché la conferencia del profesor en el auditorio.'
      },
      {
        kanji: '後援',
        meaningEs: 'patrocinio o respaldo',
        clozeSentence: 'このイベントは市の＿＿を受けている。',
        translationEs: 'Este evento cuenta con el respaldo del municipio.'
      }
    ]
  },
  {
    id: 'ime.koukan',
    kanaInput: 'こうかん',
    romajiInput: 'koukan',
    candidates: [
      {
        kanji: '交換',
        meaningEs: 'intercambio o canje',
        clozeSentence: '初対面で名刺を＿＿する。',
        translationEs: 'Intercambiar tarjetas de presentación en el primer encuentro.'
      },
      {
        kanji: '好感',
        meaningEs: 'buena impresión o simpatía',
        clozeSentence: '丁寧な態度に＿＿を持った。',
        translationEs: 'Me dio buena impresión su actitud cortés.'
      }
    ]
  },
  {
    id: 'ime.hashi',
    kanaInput: 'はし',
    romajiInput: 'hashi',
    candidates: [
      {
        kanji: '橋',
        meaningEs: 'puente',
        clozeSentence: '川に架かる大きな＿＿を渡る。',
        translationEs: 'Cruzar el puente grande sobre el río.'
      },
      {
        kanji: '箸',
        meaningEs: 'palillos para comer',
        clozeSentence: '＿＿を使ってラーメンを食べる。',
        translationEs: 'Comer ramen usando palillos.'
      },
      {
        kanji: '端',
        meaningEs: 'borde o extremo',
        clozeSentence: '道の＿＿を歩いてください。',
        translationEs: 'Camine por la orilla del camino, por favor.'
      }
    ]
  },
  {
    id: 'ime.atsui',
    kanaInput: 'あつい',
    romajiInput: 'atsui',
    candidates: [
      {
        kanji: '熱い',
        meaningEs: 'caliente al tacto (objeto o bebida)',
        clozeSentence: '＿＿お茶をゆっくり飲む。',
        translationEs: 'Beber despacio el té caliente.'
      },
      {
        kanji: '暑い',
        meaningEs: 'caluroso (clima o ambiente)',
        clozeSentence: '今年の夏はとても＿＿。',
        translationEs: 'Este verano hace mucho calor.'
      },
      {
        kanji: '厚い',
        meaningEs: 'grueso o espeso',
        clozeSentence: '冬なので＿＿コートを着る。',
        translationEs: 'Como es invierno, me pongo un abrigo grueso.'
      }
    ]
  },
  {
    id: 'ime.kiku',
    kanaInput: 'きく',
    romajiInput: 'kiku',
    candidates: [
      {
        kanji: '聞く',
        meaningEs: 'oír o preguntar',
        clozeSentence: '駅員に電車の時間を＿＿。',
        translationEs: 'Preguntar al empleado de la estación la hora del tren.'
      },
      {
        kanji: '聴く',
        meaningEs: 'escuchar con atención (música o radio)',
        clozeSentence: '寝る前にクラシック音楽を＿＿。',
        translationEs: 'Escuchar música clásica antes de dormir.'
      },
      {
        kanji: '効く',
        meaningEs: 'hacer efecto (medicina o freno)',
        clozeSentence: 'この薬は頭痛によく＿＿。',
        translationEs: 'Esta medicina hace buen efecto para el dolor de cabeza.'
      }
    ]
  },
  {
    id: 'ime.hayai',
    kanaInput: 'はやい',
    romajiInput: 'hayai',
    candidates: [
      {
        kanji: '早い',
        meaningEs: 'temprano en el tiempo',
        clozeSentence: '明日は朝＿＿起きなければならない。',
        translationEs: 'Mañana tengo que levantarme temprano.'
      },
      {
        kanji: '速い',
        meaningEs: 'rápido en velocidad',
        clozeSentence: '新幹線はとても＿＿乗り物だ。',
        translationEs: 'El Shinkansen es un vehículo muy rápido.'
      }
    ]
  },
  {
    id: 'ime.au',
    kanaInput: 'あう',
    romajiInput: 'au',
    candidates: [
      {
        kanji: '会う',
        meaningEs: 'reunirse o verse con alguien',
        clozeSentence: '週末に古い友人に＿＿予定だ。',
        translationEs: 'Tengo planeado verme con un viejo amigo el fin de semana.'
      },
      {
        kanji: '合う',
        meaningEs: 'encajar, coincidir o quedar bien',
        clozeSentence: 'このサイズは私にぴったり＿＿。',
        translationEs: 'Esta talla me queda exacta.'
      }
    ]
  },
  {
    id: 'ime.miru',
    kanaInput: 'みる',
    romajiInput: 'miru',
    candidates: [
      {
        kanji: '見る',
        meaningEs: 'ver o mirar en general',
        clozeSentence: '窓から外の景色を＿＿。',
        translationEs: 'Mirar el paisaje exterior desde la ventana.'
      },
      {
        kanji: '診る',
        meaningEs: 'examinar médicamente a un paciente',
        clozeSentence: '医者が患者の喉を＿＿。',
        translationEs: 'El médico examina la garganta del paciente.'
      },
      {
        kanji: '観る',
        meaningEs: 'ver un espectáculo, cine o deporte',
        clozeSentence: '映画館で新しい作品を＿＿。',
        translationEs: 'Ver una película nueva en el cine.'
      }
    ]
  }
];

export const IMMERSION_BRIDGES: readonly ImmersionBridge[] = [
  {
    id: 'bridge.npo-tadoku',
    name: 'NPO Tadoku',
    url: 'https://tadoku.org/japanese/en/free-books',
    suggestedLevel: 'N5–N3 (Niveles Tadoku 0–4)',
    purpose: 'Lectura extensiva graduada sin diccionario con apoyo visual y audio.',
    reliability: 'A1'
  },
  {
    id: 'bridge.nhk-easy',
    name: 'NHK News Web Easy',
    url: 'https://www3.nhk.or.jp/news/easy/',
    suggestedLevel: 'N4–N3',
    purpose: 'Noticias reales simplificadas con furigana opcional y audio nativo.',
    reliability: 'A1'
  },
  {
    id: 'bridge.ojad',
    name: 'OJAD (Online Japanese Accent Dictionary)',
    url: 'https://www.gavo.t.u-tokyo.ac.jp/ojad/',
    suggestedLevel: 'N5–N1 (transversal)',
    purpose: 'Consulta de núcleo acentual y contorno prosódico oracional (Suzuki-kun).',
    reliability: 'A1'
  },
  {
    id: 'bridge.yomitan',
    name: 'Yomitan',
    url: 'https://yomitan.wiki/',
    suggestedLevel: 'N4+ hacia inmersión nativa',
    purpose: 'Diccionario pop-up en navegador para lectura asistida y minado controlado.',
    reliability: 'B1'
  }
];
