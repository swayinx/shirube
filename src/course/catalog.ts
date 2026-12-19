import catalogIndexData from '../generated/stage-shards/catalog-index.json';
import { ensureAudioStageLoaded, hasAudioAsset } from '../audio';
import {
  EXTRA_ITEM_COMPARISONS,
  ITEM_WRITING_FORMS,
  wordMorphologyFamilies,
  type WordMorphologyFamily,
  type WordWritingForm
} from './morphology';

export {
  wordMorphologyFamilies,
  type WordMorphologyFamily,
  type WordWritingForm
};

export type StageId = 'Fundamentos' | 'N5' | 'N4' | 'N3' | 'N2' | 'N1';

export type Modality =
  | 'reading'
  | 'listening'
  | 'keyboard'
  | 'handwriting'
  | 'production'
  | 'speaking';

export type TaskKind =
  | 'romaji'
  | 'kana'
  | 'meaning'
  | 'audio'
  | 'sentence'
  | 'phrase';

export type ItemKind =
  | 'vowel'
  | 'k'
  | 'katakana'
  | 'word'
  | 'kword'
  | 'phrase'
  | 'grammar'
  | 'kanji';

export type GlossOrigin = 'jmdict-spa' | 'kanjidic2-es' | 'traducido' | 'redactado';
export type SentenceOrigin = 'tatoeba' | 'redactada' | 'ninguna';
export type AudioOrigin = 'archivo' | 'voz-verificada' | 'ninguno';
export type ContentReviewStatus = 'revisado-fuente' | 'sin revisar';
export type KanaCategory =
  | 'hiragana-basico'
  | 'hiragana-dakuten'
  | 'hiragana-yoon'
  | 'katakana-basico'
  | 'katakana-dakuten'
  | 'katakana-yoon';

export interface KanjiExposure {
  char: string;
  meaningEs: string;
  readingUsed: string;
  noteEs: string;
}

export interface ComparisonSide {
  jp: string;
  reading: string;
  roleLabel: string;
  meaningEs: string;
  howToUseEs: string;
}

export interface ComparisonSpec {
  title: string;
  left: ComparisonSide;
  right: ComparisonSide;
  learnNowEs: string;
  laterRouteEs?: string;
}

export interface SentenceSourceProvenance {
  kind: 'tatoeba' | 'course-authored';
  tatoebaId: number | null;
  labelEs: string;
}

export interface Item {
  id: string;
  form: string;
  jp: string;
  reading: string;
  romaji: string;
  meaning?: string;
  acceptedMeanings?: string[];
  kind: ItemKind;
  stage?: StageId;
  unitId?: string;
  subunitId?: string;
  mnemonic?: string;
  grammarNote?: string;
  contrastNote?: string;
  moraBreakdown?: string;
  kanjiExposure?: KanjiExposure;
  comparison?: ComparisonSpec;
  writingForms?: WordWritingForm[];
  contextSentence?: string;
  contextWithTarget?: string;
  contextTranslation?: string;
  contextSentenceSource?: SentenceSourceProvenance;
  audioAssetId?: string;
  strokes?: string[];
  strokeHint?: string;
  phoneticTipEs?: string;
  orthographyWarnings?: Array<{ wrongCandidate: string; messageEs: string }>;
  // Metadatos de completitud y procedencia (Parte 1.2 y Parte 2.3)
  kanaCategory?: KanaCategory;
  acceptedRomaji?: string[];
  acceptedKana?: string[];
  jmdictId?: string;
  frequencyBand?: 'nf01' | 'nf02';
  priorityTags?: string[];
  kanjiFreqRank?: number;
  jlptLevel?: StageId | null;
  glossOrigin?: GlossOrigin;
  glossReviewStatus?: ContentReviewStatus;
  sentenceOrigin?: SentenceOrigin;
  sentenceReviewStatus?: ContentReviewStatus;
  audioOrigin?: AudioOrigin;
  audioReviewStatus?: ContentReviewStatus;
  batchId?: string;
}

const ITEM_COMPARISONS: Record<string, ComparisonSpec> = {
  a: {
    title: 'Cómo distinguir あ (a) de お (o)',
    left: {
      jp: 'あ',
      reading: 'a (1 pulso)',
      roleLabel: 'VOCAL «A» · SIN PUNTO SUELTO',
      meaningEs: 'Sonido «a» como en «agua»',
      howToUseEs: 'Barra horizontal arriba, vertical que baja y tercer trazo que cruza por dentro formando un lazo.'
    },
    right: {
      jp: 'お',
      reading: 'o (1 pulso)',
      roleLabel: 'VOCAL «O» · CON PUNTO A LA DERECHA',
      meaningEs: 'Sonido «o» (la verás en la Ficha 5)',
      howToUseEs: 'El trazo vertical no se levanta al hacer el lazo y siempre lleva un punto flotante a la derecha.'
    },
    learnNowEs: 'En cuanto avances a la Ficha 2 (い), podrás unir あ + い para leer tu primera palabra japonesa real: あい («amor»).'
  },
  i: {
    title: '¡Tu primera palabra real ahora mismo!: あ (a) + い (i) = あい',
    left: {
      jp: 'い',
      reading: 'i (1 pulso)',
      roleLabel: 'VOCAL «I» · 2 TRAZOS',
      meaningEs: 'Sonido «i» corto y claro',
      howToUseEs: 'Dos trazos verticales que se miran dejando espacio en el centro (el izquierdo con gancho, el derecho más corto).'
    },
    right: {
      jp: 'あい',
      reading: 'ai (あ + い)',
      roleLabel: '¡PALABRA QUE YA PUEDES LEER!',
      meaningEs: '«Amor / afecto»',
      howToUseEs: 'Uniendo la Ficha 1 (あ) + esta Ficha 2 (い) ya sabes leer y escribir あい («amor»).'
    },
    learnNowEs: 'Si puedes aprenderlo ahora, lo aprendes: あ (a) + い (i) = あい («amor»). Además, poner -い al final de una palabra sirve para crear adjetivos descriptivos.',
    laterRouteEs: 'En el Paso 2 verás cómo esta -い final convierte あお («el color azul») en el adjetivo あおい («azul»).'
  },
  u: {
    title: 'Cómo reconocer う (u) al instante',
    left: {
      jp: 'う',
      reading: 'u (1 pulso)',
      roleLabel: 'VOCAL «U» · 2 TRAZOS',
      meaningEs: 'Sonido «u» suave sin redondear labios',
      howToUseEs: 'Tilde corta inclinada arriba y un arco curvo que baja hacia la izquierda.'
    },
    right: {
      jp: 'あ・い・う',
      reading: 'a · i · u',
      roleLabel: 'TUS PRIMERAS 3 VOCALES',
      meaningEs: 'Cada letra = 1 pulso exacto',
      howToUseEs: 'En japonés todas las letras duran exactamente el mismo tiempo rítmico.'
    },
    learnNowEs: 'En la siguiente ficha (え) unirás う + え para formar la palabra real うえ («arriba / encima»).',
    laterRouteEs: 'En el Paso 6 verás que う detrás de un sonido «o» también sirve para alargarlo (como en ありがとう, arigatou = «gracias»).'
  },
  e: {
    title: '¡Tres palabras reales que desbloqueas ahora mismo con え (e)!',
    left: {
      jp: 'いえ / うえ',
      reading: 'ie («casa») / ue («arriba»)',
      roleLabel: 'UNIENDO CON い Y CON う',
      meaningEs: 'いえ = casa · うえ = arriba',
      howToUseEs: 'Como ya viste い (Ficha 2) y う (Ficha 3), al sumar え ya puedes leer いえ («casa») y うえ («arriba»).'
    },
    right: {
      jp: 'いいえ',
      reading: 'iie (い + い + え)',
      roleLabel: 'DOBLE «I» SEGUIDA',
      meaningEs: '«No» (respuesta negativa)',
      howToUseEs: 'Si repites la い dos veces antes de え, cambia de いえ («casa») a いいえ («no»).'
    },
    learnNowEs: '¡Con solo 4 vocales (あ, い, う, え) ya sabes leer 4 palabras japonesas reales: あい (amor), いえ (casa), うえ (arriba) e いいえ (no)!'
  },
  o: {
    title: 'Diferencia visual お (o) vs あ (a) y desbloqueo de «azul»',
    left: {
      jp: 'お',
      reading: 'o (con tilde lateral)',
      roleLabel: 'VOCAL «O» · FICHA 5',
      meaningEs: 'Lleva punto flotante a la derecha',
      howToUseEs: 'Trazo horizontal corto, vertical que gira en lazo continuo y tilde lateral derecha.'
    },
    right: {
      jp: 'あお / あおい',
      reading: 'ao / aoi',
      roleLabel: '¡PALABRAS QUE DESBLOQUEAS AHORA!',
      meaningEs: 'あお (el color azul) · あおい (azul)',
      howToUseEs: 'Uniendo あ + お tienes あお, y sumando い tienes あおい → あおい いえ («casa azul»).'
    },
    learnNowEs: '¡Ya viste las 5 vocales! Al pulsar Enter ↵ responderás preguntas rápidas sobre あ, い, う, え, お y pasarás al Paso 2 para dominar estas palabras.'
  },
  ao: {
    title: 'Diferencia clave: ¿Por qué existe あお (ao) y también あおい (aoi)?',
    left: {
      jp: 'あお',
      reading: 'ao (2 sílabas: あ + お)',
      roleLabel: 'SUSTANTIVO (NOMBRE DEL COLOR)',
      meaningEs: '«El color azul»',
      howToUseEs: 'Nombra el color como cosa independiente (ej. «el azul»). NO se puede pegar directamente delante de otro sustantivo.'
    },
    right: {
      jp: 'あおい',
      reading: 'aoi (3 sílabas: あ + お + い)',
      roleLabel: 'ADJETIVO EN -い (PARA DESCRIBIR)',
      meaningEs: '«Azul» (descriptivo)',
      howToUseEs: 'Al añadir -い al final se vuelve adjetivo y se coloca DIRECTAMENTE delante del sustantivo: あおい いえ («casa azul»).'
    },
    learnNowEs: '¡Aplícalo en este mismo instante!: Cuando nombras el color solo, dices あお («el azul»). Cuando describes una cosa (como いえ, «casa»), añades -い y dices あおい いえ («casa azul»).',
    laterRouteEs: 'Nota rápida de lo que verás en el Paso 5: Para unir un sustantivo como あお a otro nombre hace falta la partícula の (あお の ...). Por eso ahora usamos el adjetivo あおい.'
  },
  aoi: {
    title: 'Comparación directa: あおい (adjetivo) frente a あお (sustantivo)',
    left: {
      jp: 'あおい',
      reading: 'aoi (termina en -い)',
      roleLabel: 'ADJETIVO EN -い («AZUL»)',
      meaningEs: '«Azul» (modifica directamente)',
      howToUseEs: 'Se pega delante de cualquier sustantivo sin ninguna partícula en medio: あおい + いえ = あおい いえ («casa azul»).'
    },
    right: {
      jp: 'あお',
      reading: 'ao (sin -い final)',
      roleLabel: 'SUSTANTIVO («EL COLOR AZUL»)',
      meaningEs: '«El azul» (nombre del color)',
      howToUseEs: 'Es la raíz nominal sin la -い de adjetivo. Nombra el color por sí solo.'
    },
    learnNowEs: '¡Regla que ya dominas desde hoy!: En japonés hay una familia de adjetivos que terminan en -い (como あおい). Todos ellos se ponen directamente delante del nombre: あおい いえ («casa azul»).',
    laterRouteEs: 'En el Paso 4 aprenderás otro adjetivo en -い: おおきい («grande»), y funcionará exactamente igual: おおきい いえ («casa grande»).'
  },
  ie: {
    title: 'Diferencia por duración de la «i»: いえ (casa) vs いいえ (no)',
    left: {
      jp: 'いえ',
      reading: 'ie (1 sola い · 2 tiempos)',
      roleLabel: 'SUSTANTIVO («CASA»)',
      meaningEs: '«Casa / vivienda»',
      howToUseEs: 'Con una sola い breve significa «casa». Puedes describirla con あおい: あおい いえ («casa azul»).'
    },
    right: {
      jp: 'いいえ',
      reading: 'iie (2 letras い · 3 tiempos)',
      roleLabel: 'RESPUESTA («NO»)',
      meaningEs: '«No / de nada»',
      howToUseEs: 'Con dos い seguidas el sonido «i» dura el doble y significa «no»: いいえ、あおい いえ («No, casa azul»).'
    },
    learnNowEs: '¡Aplícalo ahora mismo!: Une el adjetivo de la Ficha 2 (あおい) + esta Ficha 3 (いえ) = あおい いえ («casa azul»).'
  },
  iie: {
    title: 'Cuidado con la doble い: いいえ (no) vs いえ (casa)',
    left: {
      jp: 'いいえ',
      reading: 'i-i-e (3 sílabas · doble い)',
      roleLabel: 'EXPRESIÓN («NO»)',
      meaningEs: '«No» (en teclado escribe "iie")',
      howToUseEs: 'Mantén la «i» durante dos pulsos antes de pronunciar «e».'
    },
    right: {
      jp: 'いえ',
      reading: 'i-e (2 sílabas · una い)',
      roleLabel: 'SUSTANTIVO («CASA»)',
      meaningEs: '«Casa» (en teclado escribe "ie")',
      howToUseEs: 'Si olvidas la segunda い, en vez de decir «no» estarás diciendo «casa».'
    },
    learnNowEs: '¡Frase completa 100 % con tus 5 vocales!: «いいえ、あおい いえ。» = «No, [es una] casa azul.»'
  },
  ue: {
    title: 'Diferencia por primera vocal: うえ (arriba) vs いえ (casa)',
    left: {
      jp: 'うえ',
      reading: 'ue (empieza con う)',
      roleLabel: 'UBICACIÓN («ARRIBA»)',
      meaningEs: '«Arriba / encima»',
      howToUseEs: 'う (u) + え (e) = うえ («arriba»).'
    },
    right: {
      jp: 'いえ',
      reading: 'ie (empieza con い)',
      roleLabel: 'SUSTANTIVO («CASA»)',
      meaningEs: '«Casa / hogar»',
      howToUseEs: 'い (i) + え (e) = いえ («casa»).'
    },
    learnNowEs: '¡Aplícalo ahora mismo!: Ya puedes leer «いえ、うえ» («la casa, arriba»).',
    laterRouteEs: 'Nota rápida (Paso 5): Con la partícula の del Paso 5 podrás unir ambos sustantivos diciendo «いえ の うえ» («encima de la casa»).'
  },
  ai: {
    title: 'Contraste de combinación vocálica: あい (amor) vs あおい (azul)',
    left: {
      jp: 'あい',
      reading: 'ai (あ + い · 2 sílabas)',
      roleLabel: 'SUSTANTIVO («AMOR»)',
      meaningEs: '«Amor / afecto»',
      howToUseEs: 'Une directamente la primera vocal (あ) y la segunda (い), sin お en medio.'
    },
    right: {
      jp: 'あおい',
      reading: 'aoi (あ + お + い · 3 sílabas)',
      roleLabel: 'ADJETIVO EN -い («AZUL»)',
      meaningEs: '«Azul»',
      howToUseEs: 'Lleva お en medio y termina en la -い de adjetivo.'
    },
    learnNowEs: '¡Ya viste las 6 palabras vocálicas una por una! Pulsa Enter ↵ para pasar a las preguntas escritas y demostrar que las dominas.'
  },
  ka: {
    title: 'Memoriza か (ka) y descubre qué palabra desbloqueas ahora mismo',
    left: {
      jp: 'か',
      reading: 'ka (k + a · 3 trazos)',
      roleLabel: 'LETRA DE LA FILA K',
      meaningEs: 'Sonido «ka»',
      howToUseEs: 'Giro en ángulo con gancho inferior, trazo que lo cruza y tilde corta a la derecha.'
    },
    right: {
      jp: 'あかい',
      reading: 'akai (あ + か + い)',
      roleLabel: '¡PALABRA QUE YA PUEDES LEER HOY!',
      meaningEs: '«Rojo» (adjetivo en -い igual que あおい)',
      howToUseEs: 'Como ya sabes あ e い (Paso 1) y la regla de adjetivos en -い (Paso 2), ya entiendes: あかい いえ («casa roja»).'
    },
    learnNowEs: '¡Si puedes aprenderlo ahora, lo aprendes!: あ + か + い = あかい («rojo»). Igual que あおい いえ es «casa azul», あかい いえ es «casa roja».',
    laterRouteEs: 'Nota rápida (Paso 6): Poner か al final de una oración la convierte automáticamente en pregunta (¿...?).'
  },
  ki: {
    title: 'Memoriza き (ki) y forma 2 palabras reales en este instante',
    left: {
      jp: 'き',
      reading: 'ki (k + i · 4 trazos)',
      roleLabel: 'LETRA DE LA FILA K',
      meaningEs: 'Sonido «ki» (parece una llave «key»)',
      howToUseEs: 'Dos barras horizontales cruzadas por una diagonal y un arco curvo abajo.'
    },
    right: {
      jp: 'えき / あき',
      reading: 'eki («estación») / aki («otoño»)',
      roleLabel: '¡2 PALABRAS DESBLOQUEADAS HOY!',
      meaningEs: 'え + き = estación · あ + き = otoño',
      howToUseEs: 'Combinando え y あ del Paso 1 con き ya lees えき («estación») y あき («otoño»).'
    },
    learnNowEs: '¡Aplícalo ahora mismo con lo que viste en el Paso 2!: あおい («azul») + えき («estación») = あおい えき («estación azul»).'
  },
  ku: {
    title: 'Memoriza く (ku): 1 solo trazo que desbloquea tus primeros 3 verbos',
    left: {
      jp: 'く',
      reading: 'ku (k + u · 1 trazo)',
      roleLabel: 'LETRA DE LA FILA K',
      meaningEs: 'Sonido «ku» (forma de pico de ave)',
      howToUseEs: 'Un único trazo en ángulo abierto hacia la derecha.'
    },
    right: {
      jp: 'いく・かく・きく',
      reading: 'iku (ir) · kaku (escribir) · kiku (escuchar)',
      roleLabel: '¡3 VERBOS QUE YA PUEDES LEER!',
      meaningEs: 'い+く (ir) · か+く (escribir) · き+く (escuchar)',
      howToUseEs: 'Uniendo い, か y き con く obtienes de golpe tres verbos esenciales del japonés.'
    },
    learnNowEs: '¡Aplícalo ahora mismo!: En japonés los verbos van al final. Ya puedes leer «えき、いく» («ir a la estación»).'
  },
  ke: {
    title: 'Cómo no confundir け (ke) con い (i)',
    left: {
      jp: 'け',
      reading: 'ke (k + e · 3 trazos)',
      roleLabel: 'CON BARRA HORIZONTAL A LA DERECHA',
      meaningEs: 'Sonido «ke»',
      howToUseEs: 'Trazo vertical izquierdo + barra horizontal derecha cruzada por un trazo largo.'
    },
    right: {
      jp: 'い',
      reading: 'i (vocal · 2 trazos)',
      roleLabel: 'SIN BARRA HORIZONTAL',
      meaningEs: 'Sonido «i» (Paso 1)',
      howToUseEs: 'Solo dos trazos verticales sin ningún cruce horizontal.'
    },
    learnNowEs: '¡Palabra real que ya puedes leer hoy!: い (del Paso 1) + け = いけ (ike, «estanque»).'
  },
  ko: {
    title: 'Cómo distinguir こ (ko · horizontal) de い (i · vertical)',
    left: {
      jp: 'こ',
      reading: 'ko (k + o · 2 trazos horizontales)',
      roleLabel: 'ARRIBA Y ABAJO (HORIZONTAL)',
      meaningEs: 'Sonido «ko»',
      howToUseEs: 'Dos líneas horizontales redondeadas una sobre otra.'
    },
    right: {
      jp: 'ここ / こえ',
      reading: 'koko («aquí») / koe («voz»)',
      roleLabel: '¡2 PALABRAS DESBLOQUEADAS HOY!',
      meaningEs: 'ここ = aquí · こえ = voz',
      howToUseEs: 'Repite こ dos veces → ここ («aquí»). Une こ + え (Paso 1) → こえ («voz»).'
    },
    learnNowEs: '¡Ya viste las 5 letras de la fila K (か, き, く, け, こ)! Pulsa Enter ↵ para hacer las preguntas rápidas de estas 5 letras antes de pasar al Paso 4.'
  },
  eki: {
    title: 'Diferencia por primera vocal: えき (estación) vs あき (otoño)',
    left: {
      jp: 'えき',
      reading: 'eki (え + き)',
      roleLabel: 'LUGAR («ESTACIÓN»)',
      meaningEs: '«Estación de tren»',
      howToUseEs: 'Empieza con え (e). Ejemplo inmediato: あおい えき («estación azul»).'
    },
    right: {
      jp: 'あき',
      reading: 'aki (あ + き)',
      roleLabel: 'ESTACIÓN DEL AÑO («OTOÑO»)',
      meaningEs: '«Otoño»',
      howToUseEs: 'Empieza con あ (a).'
    },
    learnNowEs: '¡Aplícalo ahora mismo!: あおい えき («estación azul») y えき、いく («ir a la estación»).'
  },
  koko: {
    title: 'Diferencia clave: ここ (aquí) vs こえ (voz)',
    left: {
      jp: 'ここ',
      reading: 'koko (こ + こ)',
      roleLabel: 'LUGAR CERCANO («AQUÍ»)',
      meaningEs: '«Aquí / este lugar»',
      howToUseEs: 'Duplica la letra こ. Ejemplo: ここ、えき («Aquí, la estación»).'
    },
    right: {
      jp: 'こえ',
      reading: 'koe (こ + え)',
      roleLabel: 'SUSTANTIVO («VOZ»)',
      meaningEs: '«Voz»',
      howToUseEs: 'Termina con la vocal え. Ejemplo: こえ、きく («Escuchar la voz»).'
    },
    learnNowEs: '¡Aplícalo ahora mismo!: ここ、いえ («Aquí, la casa») · ここ、えき («Aquí, la estación»).',
    laterRouteEs: 'Nota rápida (Paso 8): En japonés todas las palabras que empiezan con こ- indican cercanía a ti (ここ = aquí, これ = esto).'
  },
  iku: {
    title: 'Tus primeros 3 verbos terminados en -く: いく vs かく vs きく',
    left: {
      jp: 'いく',
      reading: 'iku (い + く)',
      roleLabel: 'VERBO («IR»)',
      meaningEs: '«Ir»',
      howToUseEs: 'Empieza con い. El destino va antes y いく cierra la frase: えき、いく («Ir a la estación»).'
    },
    right: {
      jp: 'かく / きく',
      reading: 'kaku (escribir) / kiku (escuchar)',
      roleLabel: 'OTROS VERBOS EN -く',
      meaningEs: 'かく = escribir · きく = escuchar',
      howToUseEs: 'Todos terminan en く (forma de diccionario).'
    },
    learnNowEs: '¡Orden japonés que ya aplicas hoy!: Primero dices el lugar y al final pones el verbo: えき、いく («Ir a la estación») · いえ、いく («Ir a casa»).',
    laterRouteEs: 'Nota rápida (Paso 5): En el siguiente paso añadirás la partícula へ (e) para unir destino y verbo: えき へ いく.'
  },
  kaku: {
    title: 'No confundir: かく (kaku · escribir) vs きく (kiku · escuchar)',
    left: {
      jp: 'かく',
      reading: 'kaku (か + く)',
      roleLabel: 'EMPIEZA CON か (KA)',
      meaningEs: '«Escribir»',
      howToUseEs: 'か (ka) + く (ku). Ejemplo: ここ、かく («Escribir aquí»).'
    },
    right: {
      jp: 'きく',
      reading: 'kiku (き + く)',
      roleLabel: 'EMPIEZA CON き (KI)',
      meaningEs: '«Escuchar / preguntar»',
      howToUseEs: 'き (ki) + く (ku). Ejemplo: こえ、きく («Escuchar la voz»).'
    },
    learnNowEs: '¡Aplícalo ahora mismo!: ここ、かく («Escribir aquí») · あい、かく («Escribir amor»).'
  },
  kiku: {
    title: 'Pareja natural: こえ (voz) + きく (escuchar)',
    left: {
      jp: 'きく',
      reading: 'kiku (き + く)',
      roleLabel: 'VERBO («ESCUCHAR»)',
      meaningEs: '«Escuchar / oír / preguntar»',
      howToUseEs: 'Se coloca al final de la frase después de lo que escuchas.'
    },
    right: {
      jp: 'こえ、きく',
      reading: 'koe, kiku',
      roleLabel: 'COMBINACIÓN INMEDIATA',
      meaningEs: '«Escuchar la voz»',
      howToUseEs: '100 % construido con letras de los Pasos 1 y 3.'
    },
    learnNowEs: '¡Aplícalo ahora mismo!: こえ、きく («Escuchar la voz»). En el Paso 5 añadirás la partícula を: こえ を きく.'
  },
  ookii: {
    title: 'Tus dos primeros adjetivos en -い: おおきい (grande) y あおい (azul)',
    left: {
      jp: 'おおきい',
      reading: 'ookii (con doble お inicial)',
      roleLabel: 'ADJETIVO EN -い («GRANDE»)',
      meaningEs: '«Grande / amplio / fuerte (voz)»',
      howToUseEs: 'Se pone directamente delante del sustantivo: おおきい いえ («casa grande»), おおきい えき («estación grande»).'
    },
    right: {
      jp: 'あおい',
      reading: 'aoi (aprendido en el Paso 2)',
      roleLabel: 'ADJETIVO EN -い («AZUL»)',
      meaningEs: '«Azul»',
      howToUseEs: 'Sigue exactamente la misma regla: あおい いえ («casa azul»), あおい えき («estación azul»).'
    },
    learnNowEs: '¡Mira todo lo que ya puedes decir combinando tus palabras!: おおきい いえ («casa grande»), おおきい えき («estación grande»), おおきい こえ («voz fuerte»).'
  },
  'no-particle': {
    title: '¡Conexión con el Paso 2!: Cómo の une dos sustantivos (いえ の うえ / あお の いえ)',
    left: {
      jp: 'A の B',
      reading: 'sustantivo + の + sustantivo',
      roleLabel: 'CONECTOR DE SUSTANTIVOS («DE»)',
      meaningEs: 'Une dos nombres (como «de» en español, en orden inverso)',
      howToUseEs: 'いえ (casa) + の + うえ (arriba) = いえ の うえ («encima de la casa»).'
    },
    right: {
      jp: 'あおい いえ',
      reading: 'adjetivo en -い + sustantivo',
      roleLabel: 'SIN PARTÍCULA の (PASO 2)',
      meaningEs: 'Los adjetivos en -い NO llevan の',
      howToUseEs: 'Como あおい ya termina en -い (adjetivo), va directo: あおい いえ. En cambio, el sustantivo あお sí requeriría の.'
    },
    learnNowEs: '¡Ahora todo encaja!: Por eso en el Paso 2 te explicamos que あお es sustantivo (necesita の) y あおい es adjetivo en -い (se pega directo sin の).'
  }
};

function humanizeCatalogText(value?: string): string | undefined {
  if (!value) return value;
  return value
    .replace(/F01·A/g, 'el Paso 1')
    .replace(/F01·B/g, 'el Paso 2')
    .replace(/F02·A/g, 'el Paso 3')
    .replace(/F02·B/g, 'el Paso 4')
    .replace(/F03·A/g, 'el Paso 5')
    .replace(/N5·01·A/g, 'el Paso 6')
    .replace(/N5·01·B/g, 'el Paso 7')
    .replace(/N5·02·A/g, 'el Paso 8')
    .replace(/N5·03·A/g, 'el Paso 9')
    .replace(/N4·01·A/g, 'el Paso 10')
    .replace(/N4·02·A/g, 'el Paso 11')
    .replace(/N3·01·A/g, 'el Paso 12')
    .replace(/N2·01·A/g, 'el Paso 13')
    .replace(/N1·01·A/g, 'el Paso 14')
    .replace(/F01\s*\+\s*F02/g, 'Pasos 1 y 3')
    .replace(/F01\/F02/g, 'Pasos 1–4')
    .replace(/de F01 y F02/g, 'de los Pasos 1 y 3')
    .replace(/de F01/g, 'del Paso 1')
    .replace(/de F02/g, 'del Paso 3')
    .replace(/· F01/g, '· Paso 1')
    .replace(/· F02/g, '· Paso 3')
    .replace(/\(F01\)/g, '(Paso 1)')
    .replace(/\(F02\)/g, '(Paso 3)')
    .replace(/el el Paso/g, 'el Paso')
    .replace(/\bde el Paso\b/g, 'del Paso')
    .replace(/\ba el Paso\b/g, 'al Paso');
}

type RawItem = Omit<Item, 'form'> & { form?: string };

const BASE_KANA_MEANINGS: Record<string, string> = {
  a: 'Vocal a (como en "ala")',
  i: 'Vocal i (como en "isla")',
  u: 'Vocal u (labios relajados, sin redondeo)',
  e: 'Vocal e (como en "eco")',
  o: 'Vocal o (como en "ola")',
  ka: 'Fila K: ka',
  ki: 'Fila K: ki',
  ku: 'Fila K: ku',
  ke: 'Fila K: ke',
  ko: 'Fila K: ko'
};

export interface StageShardSummary {
  lessonsCount: number;
  itemsWithLessonCount: number;
  sentencesCount: number;
  kanjiWithLessonCount: number;
  wordsWithLessonCount: number;
  totalItemsCount: number;
  acceptedMeaningsCount: number;
  audioEntriesCount: number;
}

export interface CatalogFrequencyCounts {
  totalCommonWords: number;
  nf01Count: number;
  nf02Count: number;
  wordsWithOfficialSpanishGloss: number;
  wordsWithUnreviewedSpanishGloss: number;
  totalRankedKanji: number;
  kanjiFreq1to500: number;
  kanjiFreq501to1000: number;
  kanjiFreq1001to2500: number;
  deterministicLessonBatchesOf6: number;
}

interface CatalogStageIndex {
  version: string;
  baseItemMetadata: Record<
    string,
    {
      audioAssetId?: string;
      glossOrigin?: GlossOrigin;
      glossReviewStatus?: ContentReviewStatus;
      kanaCategory?: KanaCategory;
      acceptedRomaji?: string[];
    }
  >;
  itemIdsByStage: Record<StageId, string[]>;
  lessonIdsByStage: Record<StageId, string[]>;
  stageSummary: Record<StageId, StageShardSummary>;
  totalSentencesByStage: Record<StageId, number>;
  frequencyCounts?: CatalogFrequencyCounts;
  totals: {
    completenessItems: number;
    promotedItems: number;
    completenessLessons: number;
    promotedLessons: number;
    acceptedMeanings: number;
    audioEntries: number;
  };
}

export const ALL_STAGES: readonly StageId[] = [
  'Fundamentos',
  'N5',
  'N4',
  'N3',
  'N2',
  'N1'
];

const CATALOG_STAGE_INDEX = catalogIndexData as unknown as CatalogStageIndex;

const BASE_META_MAP = CATALOG_STAGE_INDEX.baseItemMetadata;

function withForm(list: RawItem[]): Item[] {
  return list.map((item) => {
    const meta = BASE_META_MAP[item.id];
    const audioAssetId =
      item.audioAssetId ??
      meta?.audioAssetId ??
      (hasAudioAsset(item.id) ? item.id : undefined);
    const isOriginalVowel =
      item.id === 'a' ||
      item.id === 'i' ||
      item.id === 'u' ||
      item.id === 'e' ||
      item.id === 'o';
    const hasSentence = Boolean(item.contextSentence && item.contextSentence.trim().length > 0);

    const normalizedKanjiExposure = item.kanjiExposure
      ? {
          ...item.kanjiExposure,
          char:
            [...item.kanjiExposure.char].find((c) => /[一-龯]/.test(c)) ??
            [...item.kanjiExposure.char][0] ??
            item.kanjiExposure.char
        }
      : undefined;

    return {
      ...item,
      form: item.form ?? item.jp,
      meaning: item.meaning ?? BASE_KANA_MEANINGS[item.id],
      kanjiExposure: normalizedKanjiExposure,
      audioAssetId,
      kanaCategory: item.kanaCategory ?? meta?.kanaCategory,
      acceptedRomaji: item.acceptedRomaji ?? meta?.acceptedRomaji,
      glossOrigin: item.glossOrigin ?? meta?.glossOrigin ?? 'jmdict-spa',
      glossReviewStatus:
        item.glossReviewStatus ?? meta?.glossReviewStatus ?? 'revisado-fuente',
      sentenceOrigin: item.sentenceOrigin ?? (hasSentence ? 'redactada' : 'ninguna'),
      sentenceReviewStatus:
        item.sentenceReviewStatus ?? (hasSentence ? 'sin revisar' : 'revisado-fuente'),
      audioOrigin: item.audioOrigin ?? (audioAssetId ? 'archivo' : 'ninguno'),
      audioReviewStatus:
        item.audioReviewStatus ??
        (audioAssetId
          ? isOriginalVowel
            ? 'revisado-fuente'
            : 'sin revisar'
          : 'revisado-fuente'),
      batchId: item.batchId ?? (item.stage === 'Fundamentos' || item.stage === 'N5' ? 'lote-2-base-f-n5' : 'lote-6-base-n4-n1'),
      mnemonic: humanizeCatalogText(item.mnemonic),
      grammarNote: humanizeCatalogText(item.grammarNote),
      contrastNote: humanizeCatalogText(item.contrastNote),
      moraBreakdown: humanizeCatalogText(item.moraBreakdown),
      contextTranslation: humanizeCatalogText(item.contextTranslation),
      contextSentenceSource: item.contextSentence
        ? item.contextSentenceSource ?? {
            kind: 'course-authored',
            tatoebaId: null,
            labelEs: 'redactada para el curso, sin fuente externa (sin revisar)'
          }
        : undefined,
      comparison:
        item.comparison ?? ITEM_COMPARISONS[item.id] ?? EXTRA_ITEM_COMPARISONS[item.id],
      writingForms: item.writingForms ?? ITEM_WRITING_FORMS[item.id]
    };
  });
}

export interface Objective {
  id: string;
  title: string;
  summary: string;
  stage: StageId;
  modality: Modality;
  unitId: string;
  subunitId: string;
  lessonId: string;
  itemIds: string[];
  prerequisiteObjectiveIds: string[];
  editorialRefs: string[];
}

export interface Task {
  id: string;
  lessonId: string;
  itemId: string;
  objectiveId: string;
  kind: TaskKind;
  modality: Modality;
  prompt: string;
  supportText?: string;
  contextJp?: string;
  contextEs?: string;
}

export interface DidacticPart {
  id: string;
  unitId: string;
  code: string;
  title: string;
  summary: string;
  editorialRefs: string[];
  coverId: string;
  coverAlt: string;
  coverCaption: string;
  coverTone: 'accent' | 'info' | 'success' | 'warning';
  itemIds: string[];
  objectiveIds: string[];
  lessonId: string;
}

export interface DidacticUnit {
  id: string;
  code: string;
  stage: StageId;
  title: string;
  summary: string;
  realUseGoal: string;
  editorialRefs: string[];
  coverId: string;
  coverAlt: string;
  coverCaption: string;
  coverTone: 'accent' | 'info' | 'success' | 'warning';
  parts: DidacticPart[];
}

export interface Lesson {
  id: string;
  unitId: string;
  subunitId: string;
  stage: StageId;
  code: string;
  title: string;
  subtitle: string;
  goal: string;
  realUse: string;
  editorialRefs: string[];
  coverId: string;
  coverAlt: string;
  coverCaption: string;
  coverTone: 'accent' | 'info' | 'success' | 'warning';
  isReview?: boolean;
  prerequisiteLessonIds: string[];
  unlocksSummary?: string;
  taughtToolkitSummary?: string;
  itemIds: string[];
  objectiveIds: string[];
  tasks: Task[];
  ready?: boolean;
  batchId?: string;
}

export interface TeachingExample {
  jp: string;
  reading: string;
  romaji: string;
  es: string;
  note?: string;
}

export interface TeachingStep {
  id: string;
  lessonId: string;
  itemId: string;
  title: string;
  subtitle: string;
  explanation: string;
  grammarNote?: string;
  contrastNote?: string;
  moraBreakdown?: string;
  kanjiExposure?: KanjiExposure;
  pronunciationTip: string;
  writingTip?: string;
  examples: TeachingExample[];
  practicePrompt: string;
}

export interface TeachingPlan {
  lessonId: string;
  introSummary: string;
  realContextNote: string;
  strictPrerequisiteNote?: string;
  unlocksNote?: string;
  steps: TeachingStep[];
}

export interface HighFrequencyKanjiEntry {
  char: string;
  stage: StageId;
  meaningEs: string;
  onyomi: string;
  kunyomi: string;
  coreWordJp: string;
  coreWordReading: string;
  coreWordEs: string;
  lessonCode: string;
  usageTip: string;
}

export interface SpokenPhraseEntry {
  id: string;
  stage: StageId;
  jp: string;
  reading: string;
  romaji: string;
  meaningEs: string;
  whenToUse: string;
  grammarBreakdown: string;
  contrastTip: string;
  lessonId: string;
}

export interface KnowledgeGraphNode {
  lessonId: string;
  code: string;
  stage: StageId;
  title: string;
  requiresCodes: string[];
  teachesSummary: string;
  permissionGranted: string;
}

export const catalogVersion = '2026.11.05-f-n1-v2';

export const vowels: Item[] = withForm([
  {
    id: 'a',
    jp: 'あ',
    reading: 'あ',
    romaji: 'a',
    kind: 'vowel',
    stage: 'Fundamentos',
    unitId: 'unit-f01-vocales',
    subunitId: 'part-f01-1-sonidos-vocalicos',
    phoneticTipEs: 'Vocal /a/ abierta, breve y limpia con la boca relajada, igual que la «a» de «ala» pero sin alargarla.',
    mnemonic: 'Trazo horizontal superior, eje vertical curvo y lazo amplio inferior que envuelve la base.',
    grammarNote: 'Primera vocal del silabario japonés. Sonido claro y abierto como en español.',
    contrastNote: 'No confundir con お (o): あ tiene el cruce separado del bucle; お une el trazo vertical con el lazo y lleva un punto a la derecha.',
    moraBreakdown: 'あ (a · 1 sonido)',
    contextSentence: 'あ',
    contextTranslation: 'Sonido vocálico «a» abierto y nítido.',
    audioAssetId: 'vowel-a',
    strokes: ['Trazo 1: horizontal de izquierda a derecha', 'Trazo 2: vertical ligeramente curvo', 'Trazo 3: bucle cerrado de derecha a izquierda'],
    strokeHint: 'Cruza limpio arriba y abre el bucle inferior sin aplastarlo.'
  },
  {
    id: 'i',
    jp: 'い',
    reading: 'い',
    romaji: 'i',
    kind: 'vowel',
    stage: 'Fundamentos',
    unitId: 'unit-f01-vocales',
    subunitId: 'part-f01-1-sonidos-vocalicos',
    phoneticTipEs: 'Vocal /i/ alta y tensa hacia adelante, breve y constante; si se duplica (いい) dura exactamente dos pulsos.',
    mnemonic: 'Dos trazos verticales paralelos: el izquierdo más largo con gancho, el derecho más corto.',
    grammarNote: 'Vocal «i» clara. Al final de palabras puede indicar un adjetivo descriptivo (como en あおい).',
    contrastNote: 'Si aparece duplicada (いい) dura el doble y cambia el significado: いえ (casa) frente a いいえ (no).',
    moraBreakdown: 'い (i · 1 sonido) · あ + い = あい',
    contextSentence: 'あ・い',
    contextTranslation: 'Secuencia de vocales ya vistas: a · i.',
    audioAssetId: 'vowel-i',
    strokes: ['Trazo 1: vertical izquierdo con gancho final', 'Trazo 2: trazo derecho más corto y ligeramente inclinado'],
    strokeHint: 'Deja aire en el centro entre ambos trazos.'
  },
  {
    id: 'u',
    jp: 'う',
    reading: 'う',
    romaji: 'u',
    kind: 'vowel',
    stage: 'Fundamentos',
    unitId: 'unit-f01-vocales',
    subunitId: 'part-f01-1-sonidos-vocalicos',
    phoneticTipEs: 'Vocal /ɯ/ cerrada pero con labios planos y relajados, sin redondear ni proyectar la boca hacia adelante.',
    mnemonic: 'Tilde superior inclinada y arco envolvente que desciende hacia la izquierda.',
    grammarNote: 'Vocal «u» relajada: pronúnciala suave sin redondear ni proyectar los labios hacia afuera.',
    contrastNote: 'Labios suaves y relajados, no fruncidos como en español.',
    moraBreakdown: 'う (u · 1 sonido)',
    contextSentence: 'あ・い・う',
    contextTranslation: 'Secuencia de vocales ya vistas: a · i · u.',
    audioAssetId: 'vowel-u',
    strokes: ['Trazo 1: tilde superior corta', 'Trazo 2: arco redondeado que desciende'],
    strokeHint: 'La tilde superior va centrada sobre el arco.'
  },
  {
    id: 'e',
    jp: 'え',
    reading: 'え',
    romaji: 'e',
    kind: 'vowel',
    stage: 'Fundamentos',
    unitId: 'unit-f01-vocales',
    subunitId: 'part-f01-1-sonidos-vocalicos',
    phoneticTipEs: 'Vocal /e/ media y nítida, similar a la «e» de «mesa», sin deslizar el sonido al terminar.',
    mnemonic: 'Tilde superior y un solo trazo continuo en zigzag suave que reposa en una base horizontal.',
    grammarNote: 'Vocal «e» nítida. Forma palabras esenciales como いえ (casa) y うえ (arriba).',
    contrastNote: 'Solo tiene 2 trazos: la tilde superior y toda la figura inferior de una sola vez sin levantar el lápiz.',
    moraBreakdown: 'え (e · 1 sonido) · い + え = いえ · う + え = うえ',
    contextSentence: 'あ・い・う・え',
    contextTranslation: 'Cuatro primeras vocales: a · i · u · e.',
    audioAssetId: 'vowel-e',
    strokes: ['Trazo 1: tilde corta arriba', 'Trazo 2: línea horizontal, diagonal, subida central y base hacia la derecha'],
    strokeHint: 'El segundo trazo no se levanta hasta terminar la base.'
  },
  {
    id: 'o',
    jp: 'お',
    reading: 'お',
    romaji: 'o',
    kind: 'vowel',
    stage: 'Fundamentos',
    unitId: 'unit-f01-vocales',
    subunitId: 'part-f01-1-sonidos-vocalicos',
    phoneticTipEs: 'Vocal /o/ limpia con labios suavemente redondeados desde el principio y timbre estable sin cerrarse en «u».',
    mnemonic: 'Cruz superior, descenso vertical que gira en un gran lazo continuo y tilde lateral a la derecha.',
    grammarNote: 'Vocal «o» redonda. Cierra las 5 vocales base (あ・い・う・え・お). Con ellas ya formas palabras completas.',
    contrastNote: 'Distingue お (o) de あ (a): お tiene un punto flotante a la derecha y su vertical no se separa del bucle.',
    moraBreakdown: 'お (o · 1 sonido) · あ・い・う・え・お completas',
    contextSentence: 'あ・い・う・え・お',
    contextTranslation: 'Las cinco vocales completas en orden canónico.',
    audioAssetId: 'vowel-o',
    strokes: ['Trazo 1: horizontal corto', 'Trazo 2: vertical que gira en lazo amplio', 'Trazo 3: tilde lateral derecha'],
    strokeHint: 'No olvides el tercer trazo lateral; distingue お de あ.'
  }
]);

export const vowelWords: Item[] = withForm([
  {
    id: 'ao',
    jp: 'あお',
    reading: 'あお',
    romaji: 'ao',
    meaning: 'el color azul',
    acceptedMeanings: ['el color azul', 'color azul', 'azul'],
    kind: 'word',
    stage: 'Fundamentos',
    unitId: 'unit-f01-vocales',
    subunitId: 'part-f01-2-palabras-vocalicas',
    phoneticTipEs: 'Dos moras claras a-o: mantén cada vocal con igual duración sin fundirlas en un diptongo apretado.',
    mnemonic: 'Une あ (a) + お (o) = あお (ao): sustantivo que nombra el color azul.',
    strokeHint: 'Enlace horizontal: traza あ (3 trazos) seguido de お con su punto lateral a la derecha.',
    grammarNote: 'Sustantivo: nombra el color azul en sí mismo.',
    contrastNote: 'Contraste: あお es el sustantivo («el azul»). Para describir un objeto se usa el adjetivo あおい («azul», como en あおい いえ = casa azul).',
    moraBreakdown: 'あ (a) + お (o) = 2 sonidos · 100 % vocales ya vistas',
    contextSentence: 'あお。 あおい いえ。',
    contextTranslation: 'El color azul. Una casa azul. (Escrito 100 % con las 5 vocales ya aprendidas).'
  },
  {
    id: 'aoi',
    jp: 'あおい',
    reading: 'あおい',
    romaji: 'aoi',
    meaning: 'azul',
    acceptedMeanings: ['azul'],
    kind: 'word',
    stage: 'Fundamentos',
    unitId: 'unit-f01-vocales',
    subunitId: 'part-f01-2-palabras-vocalicas',
    phoneticTipEs: 'Tres moras a-o-i: articula la «i» final limpia y firme con tono descendente tras お.',
    mnemonic: 'Al sustantivo あお (ao) le añades -い al final para convertirlo en adjetivo: あおい (azul).',
    strokeHint: 'Igual que あお añadiendo い al final (deja aire entre sus dos trazos).',
    grammarNote: 'Adjetivo en -い: se coloca directamente delante de un sustantivo para describirlo (ej. あおい いえ = casa azul).',
    contrastNote: 'Contraste directo: あお (sustantivo «el color azul») frente a あおい (adjetivo «azul» para describir algo, como あおい いえ).',
    moraBreakdown: 'あ (a) + お (o) + い (i) = 3 sonidos · 100 % vocales ya vistas',
    contextSentence: 'あおい いえ。',
    contextTranslation: 'Casa azul. (Solo usa あ・お・い + い・え, 100 % material ya enseñado).'
  },
  {
    id: 'ie',
    jp: 'いえ',
    reading: 'いえ',
    romaji: 'ie',
    meaning: 'casa',
    acceptedMeanings: ['casa', 'hogar', 'vivienda'],
    kind: 'word',
    stage: 'Fundamentos',
    unitId: 'unit-f01-vocales',
    subunitId: 'part-f01-2-palabras-vocalicas',
    phoneticTipEs: 'Dos moras i-e: solo 1 pulso para la «i» inicial, seguida de «e» clara.',
    mnemonic: 'い (i) + え (e) = いえ (ie): casa o vivienda.',
    strokeHint: 'Traza い con ambos trazos equilibrados y え con su tilde superior centrada.',
    grammarNote: 'Sustantivo: significa «casa» u «hogar». Puedes describirla colocando delante un adjetivo: あおい いえ (casa azul).',
    contrastNote: 'Duración de la «i»: con una sola es いえ (casa, corta); con dos es いいえ (no, larga).',
    moraBreakdown: 'い (i) + え (e) = 2 sonidos · 100 % vocales ya vistas',
    contextSentence: 'あおい いえ。',
    contextTranslation: 'Casa azul. (Combinación directa de あおい + いえ).'
  },
  {
    id: 'iie',
    jp: 'いいえ',
    reading: 'いいえ',
    romaji: 'iie',
    meaning: 'no',
    acceptedMeanings: ['no', 'de nada'],
    kind: 'word',
    stage: 'Fundamentos',
    unitId: 'unit-f01-vocales',
    subunitId: 'part-f01-2-palabras-vocalicas',
    phoneticTipEs: 'Tres moras i-i-e: sostén la «i» exactamente el doble de tiempo que en いえ antes de pasar a «e».',
    mnemonic: 'い (i) + い (i) + え (e) = いいえ (iie): «no» o respuesta cortés.',
    strokeHint: 'Dos い completas e idénticas en altura antes de え.',
    grammarNote: 'Significa «no». La «i» se pronuncia con doble duración antes de «e».',
    contrastNote: 'Contraste claro: いえ (ie = casa) vs いいえ (i-i-e = no). En teclado escribe "iie".',
    moraBreakdown: 'い (i) + い (i) + え (e) = 3 sonidos (vocal larga)',
    contextSentence: 'いいえ、あおい いえ。',
    contextTranslation: 'No, una casa azul. (Contrasta en la misma frase いいえ «no» con いえ «casa»).'
  },
  {
    id: 'ue',
    jp: 'うえ',
    reading: 'うえ',
    romaji: 'ue',
    meaning: 'arriba',
    acceptedMeanings: ['arriba', 'encima', 'parte superior'],
    kind: 'word',
    stage: 'Fundamentos',
    unitId: 'unit-f01-vocales',
    subunitId: 'part-f01-2-palabras-vocalicas',
    phoneticTipEs: 'Dos moras u-e: labios planos en う pasando sin fricción hacia la «e» media.',
    mnemonic: 'う (u) + え (e) = うえ (ue): «arriba» o «encima».',
    strokeHint: 'う primero (tilde + arco envolvente) seguido de え.',
    grammarNote: 'Sustantivo de ubicación: significa «la parte de arriba» o «encima».',
    contrastNote: 'Comienza con う: うえ (arriba) frente a いえ (casa).',
    moraBreakdown: 'う (u) + え (e) = 2 sonidos · 100 % vocales ya vistas',
    contextSentence: 'いえ、うえ。',
    contextTranslation: 'La casa, arriba. (100 % vocales ya dominadas).'
  },
  {
    id: 'ai',
    jp: 'あい',
    reading: 'あい',
    romaji: 'ai',
    meaning: 'amor',
    acceptedMeanings: ['amor', 'afecto'],
    kind: 'word',
    stage: 'Fundamentos',
    unitId: 'unit-f01-vocales',
    subunitId: 'part-f01-2-palabras-vocalicas',
    phoneticTipEs: 'Dos moras a-i con descenso tonal inicial (A-i) y un pulso por cada vocal.',
    mnemonic: 'Une las dos primeras vocales del japonés: あ (a) + い (i) = あい (ai, «amor / afecto»).',
    strokeHint: 'Traza あ equilibrando su bucle y remata con los dos trazos curvos de い.',
    grammarNote: 'Sustantivo de 2 moras. Aunque suena parecido a un diptongo español, en japonés あ e い conservan cada una su pulso completo.',
    contrastNote: 'No confundir con あおい (aoi, 3 moras = «azul»): あい no lleva お en medio.',
    moraBreakdown: 'あ (a) + い (i) = 2 moras · 100 % vocales de F01·A',
    kanjiExposure: {
      char: '愛',
      meaningEs: 'amor / afecto',
      readingUsed: 'あい',
      noteEs: 'Incluye en el centro el radical de corazón (心).'
    },
    contextSentence: 'あい。',
    contextTranslation: 'Amor / afecto.'
  }
]);

export const kRow: Item[] = withForm([
  {
    id: 'ka',
    jp: 'か',
    reading: 'か',
    romaji: 'ka',
    kind: 'k',
    stage: 'Fundamentos',
    unitId: 'unit-f02-fila-k',
    subunitId: 'part-f02-1-sonidos-k',
    phoneticTipEs: 'Consonante oclusiva sorda /k/ limpia más vocal abierta /a/: golpe seco de lengua atrás del paladar.',
    mnemonic: 'Ángulo firme con trazo vertical que cruza y tilde corta a la derecha.',
    grammarNote: 'Mora «ka». Además de formar palabras como かく (escribir), al final de una oración funciona como el signo de interrogación hablado del japonés (〜か).',
    contrastNote: 'Se parece a 力 (fuerza), pero en hiragana か siempre lleva el tercer trazo corto a la derecha.',
    moraBreakdown: 'k + あ (a) = か (ka)',
    contextSentence: 'あ・か',
    contextTranslation: 'Vocal あ → sílaba か (ka).',
    strokes: ['Trazo 1: horizontal que gira hacia abajo con gancho', 'Trazo 2: diagonal que cruza el primer trazo', 'Trazo 3: tilde lateral derecha'],
    strokeHint: 'Equilibra la tilde derecha para que no toque el cruce.'
  },
  {
    id: 'ki',
    jp: 'き',
    reading: 'き',
    romaji: 'ki',
    kind: 'k',
    stage: 'Fundamentos',
    unitId: 'unit-f02-fila-k',
    subunitId: 'part-f02-1-sonidos-k',
    phoneticTipEs: 'Combina /k/ + /i/ manteniendo contacto suave en el paladar; no suena como «qui» aspirado.',
    mnemonic: 'Dos barras horizontales cruzadas por una diagonal y base curva como una llave («key»).',
    grammarNote: 'Aparece en sustantivos clave como えき (estación) y あき (otoño), en el verbo きく (escuchar) y en el adjetivo おおきい (grande).',
    contrastNote: 'En fuentes impresas la curva inferior a veces se une, pero al escribir a mano son 4 trazos con la base separada.',
    moraBreakdown: 'k + い (i) = き (ki)',
    contextSentence: 'い・き',
    contextTranslation: 'Vocal い → sílaba き (ki).',
    strokes: ['Trazo 1: primera barra horizontal', 'Trazo 2: segunda barra horizontal', 'Trazo 3: diagonal descendente', 'Trazo 4: curva inferior izquierda'],
    strokeHint: 'En escritura a mano la curva inferior suele ir separada.'
  },
  {
    id: 'ku',
    jp: 'く',
    reading: 'く',
    romaji: 'ku',
    kind: 'k',
    stage: 'Fundamentos',
    unitId: 'unit-f02-fila-k',
    subunitId: 'part-f02-1-sonidos-k',
    phoneticTipEs: 'Combina /k/ + /ɯ/ con labios planos; entre consonantes sordas a veces la vocal queda muy susurrada.',
    mnemonic: 'Un único trazo en ángulo abierto hacia la derecha, como el pico de un ave que canta «ku».',
    grammarNote: 'Terminación de numerosos verbos en forma de diccionario: いく (ir), かく (escribir), きく (escuchar).',
    contrastNote: 'Es el carácter más rápido de trazar: un solo movimiento con vértice limpio a la izquierda.',
    moraBreakdown: 'k + う (u) = く (ku)',
    contextSentence: 'う・く',
    contextTranslation: 'Vocal う → sílaba く (ku).',
    strokes: ['Trazo 1: diagonal hacia la izquierda y quiebre hacia abajo a la derecha'],
    strokeHint: 'Un solo trazo continuo con vértice suave.'
  },
  {
    id: 'ke',
    jp: 'け',
    reading: 'け',
    romaji: 'ke',
    kind: 'k',
    stage: 'Fundamentos',
    unitId: 'unit-f02-fila-k',
    subunitId: 'part-f02-1-sonidos-k',
    phoneticTipEs: 'Combina /k/ + /e/ limpia y constante, exactamente un pulso de duración.',
    mnemonic: 'Vertical izquierdo con gancho y cruz derecha que desciende curvándose hacia la izquierda.',
    grammarNote: 'Mora «ke», esencial en palabras cotidianas y expresiones de tiempo.',
    contrastNote: 'No confundir con い (i): け añade la barra horizontal que es cruzada por el tercer trazo.',
    moraBreakdown: 'k + え (e) = け (ke)',
    contextSentence: 'え・け',
    contextTranslation: 'Vocal え → sílaba け (ke).',
    strokes: ['Trazo 1: vertical izquierdo con gancho', 'Trazo 2: horizontal corto a la derecha', 'Trazo 3: vertical derecho que baja y gira levemente a la izquierda'],
    strokeHint: 'El tercer trazo baja un poco más que el primero.'
  },
  {
    id: 'ko',
    jp: 'こ',
    reading: 'こ',
    romaji: 'ko',
    kind: 'k',
    stage: 'Fundamentos',
    unitId: 'unit-f02-fila-k',
    subunitId: 'part-f02-1-sonidos-k',
    phoneticTipEs: 'Combina /k/ + /o/ breve y redondeada sin estirar la vocal final.',
    mnemonic: 'Dos trazos horizontales redondeados que enmarcan un espacio central.',
    grammarNote: 'Raíz de la serie demostrativa de cercanía («cerca de mí»): ここ (aquí) y これ (esto).',
    contrastNote: 'Mantén los dos trazos horizontales; si los inclinas verticalmente parecerá い (i).',
    moraBreakdown: 'k + お (o) = こ (ko)',
    contextSentence: 'お・こ',
    contextTranslation: 'Vocal お → sílaba こ (ko).',
    strokes: ['Trazo 1: horizontal superior con leve gancho inferior', 'Trazo 2: arco inferior horizontal'],
    strokeHint: 'Mantén ambos trazos alineados horizontalmente.'
  }
]);

export const kWords: Item[] = withForm([
  {
    id: 'eki',
    jp: 'えき',
    reading: 'えき',
    romaji: 'eki',
    meaning: 'estación',
    acceptedMeanings: ['estación', 'estacion', 'estación de tren'],
    kind: 'kword',
    stage: 'Fundamentos',
    unitId: 'unit-f02-fila-k',
    subunitId: 'part-f02-2-palabras-k',
    phoneticTipEs: 'Dos moras e-ki con acento descendente inicial (E-ki): «k» limpia sin aspereza.',
    mnemonic: 'え (e, de F01) + き (ki, de F02) = えき (eki, «estación de tren»).',
    strokeHint: 'Traza え en 2 movimientos y き con sus dos barras superiores más curva inferior.',
    grammarNote: 'Sustantivo de lugar de altísima frecuencia en Japón. Con lo que ya sabes puedes describirla: あおい えき («estación azul»).',
    contrastNote: 'No confundir えき (eki = «estación», empieza con え) con あき (aki = «otoño», empieza con あ).',
    moraBreakdown: 'え (e · F01) + き (ki · F02) = 2 moras',
    kanjiExposure: {
      char: '駅',
      meaningEs: 'estación de tren',
      readingUsed: 'えき',
      noteEs: 'Kanji omnipresente en señalética ferroviaria japonesa.'
    },
    contextSentence: 'あおい えき。 ここ、えき。',
    contextTranslation: 'Estación azul. Aquí, la estación. (100 % con vocales F01 + fila K F02).'
  },
  {
    id: 'koko',
    jp: 'ここ',
    reading: 'ここ',
    romaji: 'koko',
    meaning: 'aquí',
    acceptedMeanings: ['aqui', 'aquí', 'este lugar'],
    kind: 'kword',
    stage: 'Fundamentos',
    unitId: 'unit-f02-fila-k',
    subunitId: 'part-f02-2-palabras-k',
    phoneticTipEs: 'Dos moras ko-ko breves y parejas, sin estirar la segunda «o».',
    mnemonic: 'Duplica こ (ko): ここ (koko = «aquí, este lugar donde estoy»).',
    strokeHint: 'Dos こ horizontales equilibradas de igual anchura.',
    grammarNote: 'Demostrativo de lugar cercano al hablante (serie こ-).',
    contrastNote: 'En japonés la raíz こ- siempre indica cercanía a quien habla: ここ (aquí), これ (esto).',
    moraBreakdown: 'こ (ko · F02) + こ (ko · F02) = 2 moras',
    contextSentence: 'ここ、いえ。 ここ、えき。',
    contextTranslation: 'Aquí, la casa. Aquí, la estación. (100 % material ya visto).'
  },
  {
    id: 'iku',
    jp: 'いく',
    reading: 'いく',
    romaji: 'iku',
    meaning: 'ir',
    acceptedMeanings: ['ir', 'marchar'],
    kind: 'kword',
    stage: 'Fundamentos',
    unitId: 'unit-f02-fila-k',
    subunitId: 'part-f02-2-palabras-k',
    phoneticTipEs: 'Dos moras i-ku con «u» breve y labios planos al final.',
    mnemonic: 'い (i, de F01) + く (ku, de F02) = いく (iku, «ir»).',
    strokeHint: 'Traza い con aire central y remata con un solo trazo angular en く.',
    grammarNote: 'Verbo en forma de diccionario (termina en sonido -u, en este caso く). En japonés el verbo SIEMPRE cierra la frase al final: ここ、いく («ir aquí»).',
    contrastNote: 'Trío verbal de la fila K: いく (iku = «ir»), かく (kaku = «escribir»), きく (kiku = «escuchar»).',
    moraBreakdown: 'い (i · F01) + く (ku · F02) = 2 moras',
    kanjiExposure: {
      char: '行く',
      meaningEs: 'ir / dirigirse',
      readingUsed: 'い・く',
      noteEs: 'Kanji N5 fundamental de cruce de caminos (行).'
    },
    contextSentence: 'えき、いく。 ここ、いく。',
    contextTranslation: 'Ir a la estación. Ir aquí. (Orden japonés: destino primero, verbo いく al final).'
  },
  {
    id: 'kaku',
    jp: 'かく',
    reading: 'かく',
    romaji: 'kaku',
    meaning: 'escribir',
    acceptedMeanings: ['escribir', 'redactar'],
    kind: 'kword',
    stage: 'Fundamentos',
    unitId: 'unit-f02-fila-k',
    subunitId: 'part-f02-2-palabras-k',
    phoneticTipEs: 'Dos moras ka-ku claras y nítidas, sin aspirar en exceso la k.',
    mnemonic: 'か (ka) + く (ku) = かく (kaku, «escribir»).',
    strokeHint: 'Equilibra los 3 trazos de か con el vértice izquierdo de く.',
    grammarNote: 'Verbo de acción en forma de diccionario (-く).',
    contrastNote: 'Compara かく (kaku = «escribir», empieza con か) con きく (kiku = «escuchar», empieza con き).',
    moraBreakdown: 'か (ka · F02) + く (ku · F02) = 2 moras',
    kanjiExposure: {
      char: '書く',
      meaningEs: 'escribir',
      readingUsed: 'か・く',
      noteEs: 'Representa un pincel trazando signos.'
    },
    contextSentence: 'ここ、かく。 あい、かく。',
    contextTranslation: 'Escribir aquí. Escribir «amor». (100 % signos de F01 y F02).'
  },
  {
    id: 'kiku',
    jp: 'きく',
    reading: 'きく',
    romaji: 'kiku',
    meaning: 'escuchar',
    acceptedMeanings: ['escuchar', 'oír', 'oir', 'preguntar'],
    kind: 'kword',
    stage: 'Fundamentos',
    unitId: 'unit-f02-fila-k',
    subunitId: 'part-f02-2-palabras-k',
    phoneticTipEs: 'Dos moras ki-ku con «i» breve entre dos consonantes sordas /k/.',
    mnemonic: 'き (ki) + く (ku) = きく (kiku, «escuchar / preguntar»).',
    strokeHint: 'き completo (4 trazos manuscritos) seguido de く simple.',
    grammarNote: 'Verbo polivalente: significa tanto «escuchar» (p. ej. こえ、きく «escuchar una voz») como «preguntar».',
    contrastNote: 'No confundir きく (kiku = «escuchar») con かく (kaku = «escribir») ni いく (iku = «ir»).',
    moraBreakdown: 'き (ki · F02) + く (ku · F02) = 2 moras',
    kanjiExposure: {
      char: '聞く',
      meaningEs: 'escuchar / preguntar',
      readingUsed: 'き・く',
      noteEs: 'Muestra una oreja (耳) dentro de un portón (門).'
    },
    contextSentence: 'こえ、きく。',
    contextTranslation: 'Escuchar la voz. (こえ + きく, solo vocales y fila K).'
  },
  {
    id: 'koe',
    jp: 'こえ',
    reading: 'こえ',
    romaji: 'koe',
    meaning: 'voz',
    acceptedMeanings: ['voz'],
    kind: 'kword',
    stage: 'Fundamentos',
    unitId: 'unit-f02-fila-k',
    subunitId: 'part-f02-2-palabras-k',
    phoneticTipEs: 'Dos moras ko-e con descenso suave en え (KO-e).',
    mnemonic: 'こ (ko, de F02) + え (e, de F01) = こえ (koe, «voz»).',
    strokeHint: 'Dos arcos horizontales de こ y la forma en Z con base de え.',
    grammarNote: 'Sustantivo que designa la voz humana. Se combina naturalmente con el verbo きく (escuchar) y el adjetivo おおきい (grande/fuerte).',
    contrastNote: 'No confundir こえ (koe = «voz») con ここ (koko = «aquí»).',
    moraBreakdown: 'こ (ko · F02) + え (e · F01) = 2 moras',
    kanjiExposure: {
      char: '声',
      meaningEs: 'voz',
      readingUsed: 'こえ',
      noteEs: 'Kanji N4 muy frecuente en conversación.'
    },
    contextSentence: 'おおきい こえ。 こえ、きく。',
    contextTranslation: 'Voz fuerte (grande). Escuchar la voz. (100 % material F01 + F02).'
  },
  {
    id: 'aki',
    jp: 'あき',
    reading: 'あき',
    romaji: 'aki',
    meaning: 'otoño',
    acceptedMeanings: ['otoño', 'otono'],
    kind: 'kword',
    stage: 'Fundamentos',
    unitId: 'unit-f02-fila-k',
    subunitId: 'part-f02-2-palabras-k',
    phoneticTipEs: 'Dos moras a-ki con acento alto inicial (A-ki).',
    mnemonic: 'あ (a, de F01) + き (ki, de F02) = あき (aki, «otoño»).',
    strokeHint: 'あ amplio a la izquierda y き con sus barras cruzadas.',
    grammarNote: 'Sustantivo estacional de 2 moras.',
    contrastNote: 'Distingue la vocal inicial: あき (aki = «otoño») frente a えき (eki = «estación de tren»).',
    moraBreakdown: 'あ (a · F01) + き (ki · F02) = 2 moras',
    kanjiExposure: {
      char: '秋',
      meaningEs: 'otoño',
      readingUsed: 'あき',
      noteEs: 'Combina espiga de cereal (禾) y fuego (火).'
    },
    contextSentence: 'あき。',
    contextTranslation: 'El otoño.'
  },
  {
    id: 'ookii',
    jp: 'おおきい',
    reading: 'おおきい',
    romaji: 'ookii',
    meaning: 'grande',
    acceptedMeanings: ['grande', 'amplio'],
    kind: 'kword',
    stage: 'Fundamentos',
    unitId: 'unit-f02-fila-k',
    subunitId: 'part-f02-2-palabras-k',
    phoneticTipEs: 'Cuatro moras o-o-ki-i: alarga la «o» inicial dos pulsos completos antes de subír a き y rematar en い.',
    mnemonic: 'おお (oo, vocal larga de 2 moras) + き (ki) + い (i, marca de adjetivo) = おおきい (ookii, «grande»).',
    strokeHint: 'Escribe DOS お idénticas con su punto derecho, más き e い.',
    grammarNote: 'Segundo adjetivo en -い que aprendes (junto con あおい). Igual que あおい, se coloca directamente delante del sustantivo: おおきい いえ («casa grande»), おおきい えき («estación grande»), おおきい こえ («voz fuerte»).',
    contrastNote: 'Empieza con DOS お seguidas (おおきい, 4 moras en total). En teclado escribe "ookii".',
    moraBreakdown: 'お (o) + お (o) + き (ki) + い (i) = 4 moras · 100 % F01 + F02',
    kanjiExposure: {
      char: '大きい',
      meaningEs: 'grande',
      readingUsed: 'おお・きい',
      noteEs: 'El kanji 大 representa a una persona con brazos y piernas extendidos.'
    },
    contextSentence: 'おおきい いえ。 おおきい えき。',
    contextTranslation: 'Casa grande. Estación grande. (100 % con las 10 letras de F01 y F02).'
  }
]);

export const f03ParticleBridgeItems: Item[] = withForm([
  {
    id: 'wa-particle',
    jp: 'は',
    reading: 'わ',
    romaji: 'wa',
    meaning: 'tema de la frase (partícula wa)',
    acceptedMeanings: ['tema', 'partícula wa', 'particula wa', 'en cuanto a', 'wa'],
    kind: 'grammar',
    stage: 'Fundamentos',
    unitId: 'unit-f03-particulas-y-puente',
    subunitId: 'part-f03-1-particulas-nucleares',
    phoneticTipEs: 'Como partícula se pronuncia siempre «wa» suave (como わ), enlazada al sustantivo anterior sin pausa larga.',
    mnemonic: 'Se escribe con el kana は (ha), pero cuando funciona como partícula de tema SIEMPRE se pronuncia «wa».',
    strokeHint: 'Igual que la sílaba は: poste izquierdo + barra + caída vertical con lazo cerrado.',
    grammarNote: 'Partícula de tema: señala de qué estás hablando («En cuanto a X...»). Ejemplo con palabras de F02: ここは えき («En cuanto a aquí, [es] la estación»).',
    contrastNote: 'Como sílaba dentro de una palabra suena «ha» (como en はい hai), pero como partícula pegada detrás de un sustantivo suena «wa». En teclado japonés siempre se escribe "ha".',
    moraBreakdown: 'は (escrito ha · pronunciado wa como partícula)',
    orthographyWarnings: [
      {
        wrongCandidate: 'わ',
        messageEs:
          'Suena «wa», pero como partícula de tema se escribe siempre は (en teclado: "ha"). わ se reserva para palabras como わたし.'
      }
    ],
    contextSentence: 'ここは えき。',
    contextTranslation: 'Aquí [es] la estación.'
  },
  {
    id: 'wo-particle',
    jp: 'を',
    reading: 'お',
    romaji: 'o',
    meaning: 'objeto directo (partícula o)',
    acceptedMeanings: ['objeto directo', 'partícula o', 'particula o', 'wo', 'o'],
    kind: 'grammar',
    stage: 'Fundamentos',
    unitId: 'unit-f03-particulas-y-puente',
    subunitId: 'part-f03-1-particulas-nucleares',
    phoneticTipEs: 'Se pronuncia prácticamente como una vocal «o» limpia tras el sustantivo; conserva 1 mora rítmica completa.',
    mnemonic: 'Carácter exclusivo para marcar el objeto directo sobre el que recae la acción del verbo.',
    strokeHint: 'Barra horizontal superior, línea en «h» con caída y gran arco inferior envolvente (3 trazos).',
    grammarNote: 'Se coloca justo detrás de lo que escuchas o escribes, y antes del verbo: こえを きく («escuchar la voz»), あいを かく («escribir amor»).',
    contrastNote: 'Suena exactamente igual que la vocal お («o»), pero en el teclado se escribe "wo" para obtener を.',
    moraBreakdown: 'Sustantivo + を + Verbo (こえを きく)',
    orthographyWarnings: [
      {
        wrongCandidate: 'お',
        messageEs:
          'Suena «o», pero como partícula de objeto directo se escribe siempre を (en teclado: "wo"). お es la vocal común.'
      }
    ],
    contextSentence: 'こえを きく。',
    contextTranslation: 'Escuchar la voz. (Une こえ + を + きく, ya aprendidos en F02).'
  },
  {
    id: 'he-particle',
    jp: 'へ',
    reading: 'え',
    romaji: 'e',
    meaning: 'hacia / dirección (partícula e)',
    acceptedMeanings: ['hacia', 'dirección', 'direccion', 'a', 'partícula e'],
    kind: 'grammar',
    stage: 'Fundamentos',
    unitId: 'unit-f03-particulas-y-puente',
    subunitId: 'part-f03-1-particulas-nucleares',
    phoneticTipEs: 'Como partícula de dirección se pronuncia siempre «e» pura (igual que え), aunque se escriba へ.',
    mnemonic: 'Un solo trazo en forma de flecha o colina que apunta hacia tu destino.',
    strokeHint: '1 solo trazo inclinado ascendente breve y caída larga hacia la derecha.',
    grammarNote: 'Marca la dirección hacia donde vas con el verbo いく (ir): えきへ いく («ir hacia la estación»), いえへ いく («ir a casa»).',
    contrastNote: 'Como sílaba es «he», pero como partícula de dirección se pronuncia «e». En teclado escribe "he".',
    moraBreakdown: 'Destino + へ + いく (えきへ いく)',
    orthographyWarnings: [
      {
        wrongCandidate: 'え',
        messageEs:
          'Suena «e», pero como partícula de dirección se escribe siempre へ (en teclado: "he"). え es la vocal común.'
      }
    ],
    contextSentence: 'えきへ いく。 いえへ いく。',
    contextTranslation: 'Ir a la estación. Ir a casa. (Conecta いえ y えき con いく mediante へ).'
  },
  {
    id: 'no-particle',
    jp: 'の',
    reading: 'の',
    romaji: 'no',
    meaning: 'de / conexión entre sustantivos (no)',
    acceptedMeanings: ['de', 'pertenencia', 'conexión', 'no'],
    kind: 'grammar',
    stage: 'Fundamentos',
    unitId: 'unit-f03-particulas-y-puente',
    subunitId: 'part-f03-1-particulas-nucleares',
    phoneticTipEs: 'Una mora /no/ breve y nasalizada suave, formando bloque rítmico con el sustantivo precedente.',
    mnemonic: 'Un lazo redondo continuo que enlaza dos sustantivos.',
    strokeHint: '1 único trazo continuo que baja en diagonal y cierra en curva circular.',
    grammarNote: 'Conecta dos sustantivos (N1 の N2): いえの うえ («encima de la casa»), えきの ここ («aquí en la estación»). ¡Por eso el sustantivo あお necesita の (あおの いえ), mientras que el adjetivo あおい NO lleva の (あおい いえ)!',
    contrastNote: 'Regla de oro: Adjetivo -い + Sustantivo va SIN の (あおい いえ). Sustantivo + Sustantivo va CON の (いえの うえ).',
    moraBreakdown: 'Sustantivo 1 + の + Sustantivo 2 (いえの うえ)',
    contextSentence: 'いえの うえ。',
    contextTranslation: 'Encima de la casa / la parte superior de la casa.'
  },
  {
    id: 'desu-copula',
    jp: 'です',
    reading: 'です',
    romaji: 'desu',
    meaning: 'es / soy / está (cópula cortés)',
    acceptedMeanings: ['es', 'soy', 'está', 'esta', 'son'],
    kind: 'grammar',
    stage: 'Fundamentos',
    unitId: 'unit-f03-particulas-y-puente',
    subunitId: 'part-f03-1-particulas-nucleares',
    phoneticTipEs: 'La «u» de す final suele ensordecerse en habla natural («des»), manteniendo el cierre suave.',
    mnemonic: 'で (de) + す (su) = です (desu, pronunciado «des» suave): cierra cualquier oración afirmativa con cortesía.',
    strokeHint: 'で (trazo curvo único de て + dakuten) seguido de す con su bucle vertical.',
    grammarNote: 'Colocado al final de una oración nominal o de adjetivo en -い afirma con cortesía: ここは えきです («Aquí es la estación»), あおい いえです («Es una casa azul»).',
    contrastNote: 'Si añades か al final (ですか) conviertes la afirmación en pregunta cortés: ここは えきですか («¿Aquí es la estación?»).',
    moraBreakdown: 'A は B です (ここは えきです)',
    contextSentence: 'ここは えきです。 あおい いえです。',
    contextTranslation: 'Aquí es la estación. Es una casa azul.'
  }
]);

export const n5CommunicationItems: Item[] = withForm([
  {
    id: 'hai',
    jp: 'はい',
    reading: 'はい',
    romaji: 'hai',
    meaning: 'sí',
    acceptedMeanings: ['sí', 'si', 'claro', 'de acuerdo', 'presente'],
    kind: 'phrase',
    stage: 'N5',
    unitId: 'unit-n5-01-comunicacion-inicial',
    subunitId: 'part-n5-01-1-cortesia-y-aula',
    mnemonic: 'は (ha) + い (i) = はい (hai): «sí / le escucho».',
    grammarNote: 'Afirma una pregunta o confirma al interlocutor que estás prestando atención.',
    contrastNote: 'Opuesto directo de いいえ (iie, «no», aprendido en F01·B).',
    contextSentence: 'はい、ここは えきです。',
    contextTranslation: 'Sí, aquí es la estación.'
  },
  {
    id: 'arigatou',
    jp: 'ありがとう',
    reading: 'ありがとう',
    romaji: 'arigatou',
    meaning: 'gracias',
    acceptedMeanings: ['gracias', 'muchas gracias'],
    kind: 'phrase',
    stage: 'N5',
    unitId: 'unit-n5-01-comunicacion-inicial',
    subunitId: 'part-n5-01-1-cortesia-y-aula',
    mnemonic: 'あ・り・が・と・う (5 moras; la う final alarga la «o» de と → arigatō).',
    grammarNote: 'Agradecimiento cotidiano. En situaciones formales se completa con ございます (ありがとうございます).',
    contrastNote: 'No olvides la う final al escribirlo en hiragana: el sonido largo «tō» se escribe とう.',
    contextSentence: 'はい、ありがとう。',
    contextTranslation: 'Sí, gracias.'
  },
  {
    id: 'sumimasen',
    jp: 'すみません',
    reading: 'すみません',
    romaji: 'sumimasen',
    meaning: 'disculpe',
    acceptedMeanings: ['disculpe', 'perdón', 'perdon', 'con permiso'],
    kind: 'phrase',
    stage: 'N5',
    unitId: 'unit-n5-01-comunicacion-inicial',
    subunitId: 'part-n5-01-1-cortesia-y-aula',
    mnemonic: 'す・み・ま・せ・ん (sumimasen): la expresión comodín para llamar la atención, pedir disculpas o dar las gracias por una molestia.',
    grammarNote: 'Imprescindible antes de hacer una pregunta en la calle o en una tienda: すみません、ここは えきですか。',
    contrastNote: 'Termina con la mora nasal ん (n). En teclado escribe "sumimasen" (o "sumimasenn").',
    contextSentence: 'すみません、ここは えきですか。',
    contextTranslation: 'Disculpe, ¿aquí es la estación?'
  },
  {
    id: 'onegaishimasu',
    jp: 'おねがいします',
    reading: 'おねがいします',
    romaji: 'onegaishimasu',
    meaning: 'por favor',
    acceptedMeanings: ['por favor', 'se lo encargo'],
    kind: 'phrase',
    stage: 'N5',
    unitId: 'unit-n5-01-comunicacion-inicial',
    subunitId: 'part-n5-01-1-cortesia-y-aula',
    mnemonic: 'お・ね・が・い・し・ま・す: petición cortés («por favor / se lo encargo»).',
    grammarNote: 'Se usa al pedir un objeto o favor: みずを おねがいします («Agua, por favor»).',
    contrastNote: 'A diferencia de ください (que pide una acción u objeto directo), おねがいします encomienda cortésmente una solicitud.',
    contextSentence: 'ここ、おねがいします。',
    contextTranslation: 'Aquí, por favor.'
  },
  {
    id: 'mou-ichido',
    jp: 'もういちど',
    reading: 'もういちど',
    romaji: 'mouichido',
    meaning: 'otra vez',
    acceptedMeanings: ['otra vez', 'una vez más', 'una vez mas', 'de nuevo'],
    kind: 'phrase',
    stage: 'N5',
    unitId: 'unit-n5-01-comunicacion-inicial',
    subunitId: 'part-n5-01-1-cortesia-y-aula',
    mnemonic: 'もう (mō, «más») + いちど (ichido, «una vez») = «una vez más / otra vez».',
    grammarNote: 'Combinada con おねがいします forma la frase de supervivencia número uno del estudiante: もういちど おねがいします («Una vez más, por favor»).',
    contrastNote: 'もう lleva vocal larga おう (mō).',
    contextSentence: 'もういちど おねがいします。',
    contextTranslation: 'Una vez más, por favor.'
  },
  {
    id: 'namae',
    jp: 'なまえ',
    reading: 'なまえ',
    romaji: 'namae',
    meaning: 'nombre',
    acceptedMeanings: ['nombre'],
    kind: 'word',
    stage: 'N5',
    unitId: 'unit-n5-01-comunicacion-inicial',
    subunitId: 'part-n5-01-2-presentacion-personal',
    mnemonic: 'な (na) + ま (ma) + え (e) = なまえ (namae, «nombre»).',
    grammarNote: 'Al hablar del nombre de otra persona se antepone el prefijo de respeto お-: おなまえ («su nombre»).',
    contrastNote: 'Termina con las vocales あ + え (まえ), no «mai».',
    kanjiExposure: {
      char: '名前',
      meaningEs: 'nombre',
      readingUsed: 'な・まえ',
      noteEs: 'Dos kanji N5 de altísima frecuencia: 名 (nombre) + 前 (delante).'
    },
    contextSentence: 'なまえを かく。',
    contextTranslation: 'Escribir el nombre.'
  },
  {
    id: 'watashi',
    jp: 'わたし',
    reading: 'わたし',
    romaji: 'watashi',
    meaning: 'yo',
    acceptedMeanings: ['yo'],
    kind: 'word',
    stage: 'N5',
    unitId: 'unit-n5-01-comunicacion-inicial',
    subunitId: 'part-n5-01-2-presentacion-personal',
    mnemonic: 'わ・た・し (watashi): pronombre estándar para «yo» en cualquier contexto cortés.',
    grammarNote: 'Seguido de la partícula は plantea tu presentación: わたしは がくせいです («Yo soy estudiante»). Cuando el contexto ya está claro, en japonés suele omitirse.',
    contrastNote: 'Usa el kana わ (wa), mientras que la partícula que le sigue se escribe は (wa): わたしは.',
    kanjiExposure: {
      char: '私',
      meaningEs: 'yo / privado',
      readingUsed: 'わたし',
      noteEs: 'Kanji estándar para «yo».'
    },
    contextSentence: 'わたしは がくせいです。',
    contextTranslation: 'Yo soy estudiante.'
  },
  {
    id: 'gakusei',
    jp: 'がくせい',
    reading: 'がくせい',
    romaji: 'gakusei',
    meaning: 'estudiante',
    acceptedMeanings: ['estudiante', 'alumno', 'alumna'],
    kind: 'word',
    stage: 'N5',
    unitId: 'unit-n5-01-comunicacion-inicial',
    subunitId: 'part-n5-01-2-presentacion-personal',
    mnemonic: 'がく (gaku, estudio) + せい (sei, vida/persona) = がくせい («estudiante»).',
    grammarNote: 'Sustantivo de rol. Con です forma predicado nominal completo: がくせいです («Soy estudiante»).',
    contrastNote: 'Termina en せい (sei), igual que せんせい (sensei, «profesor»).',
    kanjiExposure: {
      char: '学生',
      meaningEs: 'estudiante',
      readingUsed: 'がく・せい',
      noteEs: 'Compuesto sino-japonés (on’yomi): 学 (aprender) + 生 (vida/nacido).'
    },
    contextSentence: 'わたしは がくせいです。',
    contextTranslation: 'Soy estudiante.'
  },
  {
    id: 'sensei',
    jp: 'せんせい',
    reading: 'せんせい',
    romaji: 'sensei',
    meaning: 'profesor',
    acceptedMeanings: ['profesor', 'profesora', 'maestro', 'maestra'],
    kind: 'word',
    stage: 'N5',
    unitId: 'unit-n5-01-comunicacion-inicial',
    subunitId: 'part-n5-01-2-presentacion-personal',
    mnemonic: 'せん (sen, antes) + せい (sei, nacido) = せんせい («profesor / maestro»).',
    grammarNote: 'Se usa tanto como sustantivo («el profesor») como título honorífico detrás del apellido.',
    contrastNote: 'Lleva ん en la primera sílaba (せん) y termina en せい (sei).',
    kanjiExposure: {
      char: '先生',
      meaningEs: 'profesor / maestro',
      readingUsed: 'せん・せい',
      noteEs: 'Kanji N5 esenciales: 先 (anterior/primero) + 生 (vida).'
    },
    contextSentence: 'せんせいの こえを きく。',
    contextTranslation: 'Escuchar la voz del profesor.'
  },
  {
    id: 'nihongo',
    jp: 'にほんご',
    reading: 'にほんご',
    romaji: 'nihongo',
    meaning: 'idioma japonés',
    acceptedMeanings: ['idioma japonés', 'idioma japones', 'japonés', 'japones'],
    kind: 'word',
    stage: 'N5',
    unitId: 'unit-n5-01-comunicacion-inicial',
    subunitId: 'part-n5-01-2-presentacion-personal',
    mnemonic: 'にほん (Nihon, Japón) + ご (go, idioma) = にほんご («idioma japonés»).',
    grammarNote: 'El sufijo -ご (語) designa el idioma de un país.',
    contrastNote: 'にほん es «Japón»; にほんご es específicamente el «idioma japonés».',
    kanjiExposure: {
      char: '日本語',
      meaningEs: 'idioma japonés',
      readingUsed: 'に・ほん・ご',
      noteEs: '日 (sol/día) + 本 (origen/libro) + 語 (lengua).'
    },
    contextSentence: 'にほんごを かく。',
    contextTranslation: 'Escribir idioma japonés.'
  },
  {
    id: 'kore',
    jp: 'これ',
    reading: 'これ',
    romaji: 'kore',
    meaning: 'esto',
    acceptedMeanings: ['esto', 'este'],
    kind: 'word',
    stage: 'N5',
    unitId: 'unit-n5-02-oracion-nominal',
    subunitId: 'part-n5-02-1-demostrativos-y-objetos',
    mnemonic: 'こ (cerca de mí) + れ = これ («esto» que tengo en la mano o junto a mí).',
    grammarNote: 'Pronombre demostrativo independiente: funciona como sustantivo propio (これは ほんです «Esto es un libro»).',
    contrastNote: 'Sistema こ・そ・あ・ど: これ (esto, cerca de mí), それ (eso, cerca de ti), あれ (aquello, lejos de ambos), どこ (¿dónde?).',
    contextSentence: 'これは ほんです。',
    contextTranslation: 'Esto es un libro.'
  },
  {
    id: 'sore',
    jp: 'それ',
    reading: 'それ',
    romaji: 'sore',
    meaning: 'eso',
    acceptedMeanings: ['eso', 'ese'],
    kind: 'word',
    stage: 'N5',
    unitId: 'unit-n5-02-oracion-nominal',
    subunitId: 'part-n5-02-1-demostrativos-y-objetos',
    mnemonic: 'そ (cerca de ti) + れ = それ («eso» que tienes tú).',
    grammarNote: 'Señala un objeto cercano al oyente o algo que acaba de mencionarse.',
    contrastNote: 'これ = cerca de quien habla; それ = cerca de quien escucha.',
    contextSentence: 'それは みずです。',
    contextTranslation: 'Eso es agua.'
  },
  {
    id: 'are',
    jp: 'あれ',
    reading: 'あれ',
    romaji: 'are',
    meaning: 'aquello',
    acceptedMeanings: ['aquello', 'aquel'],
    kind: 'word',
    stage: 'N5',
    unitId: 'unit-n5-02-oracion-nominal',
    subunitId: 'part-n5-02-1-demostrativos-y-objetos',
    mnemonic: 'あ (allá lejos) + れ = あれ («aquello» alejado de los dos).',
    grammarNote: 'Señala edificios o referentes visibles a distancia: あれは えきです («Aquello es la estación»).',
    contrastNote: 'Completa la tríada espacial: これ (aquí conmigo) → それ (ahí contigo) → あれ (allá lejos).',
    contextSentence: 'あれは えきです。',
    contextTranslation: 'Aquello es la estación.'
  },
  {
    id: 'doko',
    jp: 'どこ',
    reading: 'どこ',
    romaji: 'doko',
    meaning: 'dónde',
    acceptedMeanings: ['dónde', 'donde', 'en qué lugar'],
    kind: 'word',
    stage: 'N5',
    unitId: 'unit-n5-02-oracion-nominal',
    subunitId: 'part-n5-02-1-demostrativos-y-objetos',
    mnemonic: 'ど (raíz interrogativa) + こ (lugar, como en ここ) = どこ («¿dónde?»).',
    grammarNote: 'En japonés la palabra interrogativa NO se mueve al principio de la frase: va exactamente donde iría la respuesta (えきは どこですか → えきは ここです).',
    contrastNote: 'ここ (aquí) responde directamente a la pregunta どこ (¿dónde?).',
    contextSentence: 'えきは どこですか。',
    contextTranslation: '¿Dónde está la estación?'
  },
  {
    id: 'mizu',
    jp: 'みず',
    reading: 'みず',
    romaji: 'mizu',
    meaning: 'agua',
    acceptedMeanings: ['agua'],
    kind: 'word',
    stage: 'N5',
    unitId: 'unit-n5-02-oracion-nominal',
    subunitId: 'part-n5-02-1-demostrativos-y-objetos',
    mnemonic: 'み (mi) + ず (zu, す con dakuten) = みず («agua fría / natural»).',
    grammarNote: 'Sustantivo esencial de restaurante y vida diaria: みずを おねがいします («Agua, por favor»).',
    contrastNote: 'Se escribe con ず (su + dakuten), nunca con づ.',
    kanjiExposure: {
      char: '水',
      meaningEs: 'agua',
      readingUsed: 'みず',
      noteEs: 'Kanji N5 que dibuja una corriente central con gotas laterales.'
    },
    contextSentence: 'みずを おねがいします。',
    contextTranslation: 'Agua, por favor.'
  },
  {
    id: 'hon',
    jp: 'ほん',
    reading: 'ほん',
    romaji: 'hon',
    meaning: 'libro',
    acceptedMeanings: ['libro'],
    kind: 'word',
    stage: 'N5',
    unitId: 'unit-n5-02-oracion-nominal',
    subunitId: 'part-n5-02-1-demostrativos-y-objetos',
    mnemonic: 'ほ (ho) + ん (n) = ほん («libro»).',
    grammarNote: 'Con la partícula の especificas de qué trata el libro: にほんごの ほん («libro de japonés»).',
    contrastNote: 'Comparte el mismo kanji 本 con にほん (Japón).',
    kanjiExposure: {
      char: '本',
      meaningEs: 'libro / origen',
      readingUsed: 'ほん',
      noteEs: 'Un árbol (木) con una marca en su raíz.'
    },
    contextSentence: 'にほんごの ほんです。',
    contextTranslation: 'Es un libro de japonés.'
  }
]);

export const n5DailyActionItems: Item[] = withForm([
  {
    id: 'kyou',
    jp: 'きょう',
    reading: 'きょう',
    romaji: 'kyou',
    meaning: 'hoy',
    acceptedMeanings: ['hoy', 'el día de hoy'],
    kind: 'word',
    stage: 'N5',
    unitId: 'unit-n5-03-tiempo-y-acciones',
    subunitId: 'part-n5-03-1-agenda-y-verbos-masu',
    mnemonic: 'き + ょ (yo pequeño, yōon) + う (vocal larga) = きょう (kyō, «hoy»).',
    grammarNote: 'Los sustantivos temporales relativos como きょう (hoy) o あした (mañana) se colocan al inicio de la oración sin necesitar la partícula に.',
    contrastNote: 'Usa ょ pequeño (きょう, 2 moras: kyo-u), no きよう (3 moras).',
    kanjiExposure: {
      char: '今日',
      meaningEs: 'hoy',
      readingUsed: 'きょう',
      noteEs: 'Lectura especial madura (jukujikun) de 今 (ahora) + 日 (día).'
    },
    contextSentence: 'きょうは えきへ いきます。',
    contextTranslation: 'Hoy voy a la estación.'
  },
  {
    id: 'ikimasu',
    jp: 'いきます',
    reading: 'いきます',
    romaji: 'ikimasu',
    meaning: 'ir (forma cortés -masu)',
    acceptedMeanings: ['ir', 'voy', 'va', 'vamos'],
    kind: 'word',
    stage: 'N5',
    unitId: 'unit-n5-03-tiempo-y-acciones',
    subunitId: 'part-n5-03-1-agenda-y-verbos-masu',
    mnemonic: 'De いく (ir, visto en F02) cambia -く por -き y añade -ます → いきます («voy / iré» con cortesía).',
    grammarNote: 'En conversación cortés los verbos en -u pasan su última sílaba a la columna -i + ます: いく → いきます, かく → かきます, きく → ききます.',
    contrastNote: 'いく (forma diccionario/llana) frente a いきます (forma cortés para hablar con cualquier adulto o desconocido).',
    kanjiExposure: {
      char: '行きます',
      meaningEs: 'ir (cortés)',
      readingUsed: 'い・きます',
      noteEs: 'La raíz permanece en el kanji 行 y la flexión きます se escribe en hiragana.'
    },
    contextSentence: 'きょう、えきへ いきます。',
    contextTranslation: 'Hoy voy a la estación.'
  },
  {
    id: 'tabemasu',
    jp: 'たべます',
    form: 'たべます',
    reading: 'たべます',
    romaji: 'tabemasu',
    meaning: 'comer',
    acceptedMeanings: ['comer', 'como', 'comeré'],
    kind: 'word',
    stage: 'N5',
    unitId: 'unit-n5-03-tiempo-y-acciones',
    subunitId: 'part-n5-03-1-agenda-y-verbos-masu',
    mnemonic: 'たべ (raíz de たべる, comer) + ます = たべます («comer» en registro cortés).',
    grammarNote: 'Verbo ichidan (raíz en -e): basta quitar -る del diccionario (たべる) y añadir -ます (たべます).',
    contrastNote: 'Negativo cortés: たべません («no como»). Invitación: たべませんか («¿comemos?»).',
    kanjiExposure: {
      char: '食べます',
      meaningEs: 'comer',
      readingUsed: 'た・べます',
      noteEs: 'Kanji 食 (alimento/comer), indispensable en menús y restaurantes.'
    },
    contextSentence: 'いえで たべます。',
    contextTranslation: 'Como en casa.'
  },
  {
    id: 'mimasu',
    jp: 'みます',
    reading: 'みます',
    romaji: 'mimasu',
    meaning: 'ver / mirar',
    acceptedMeanings: ['ver', 'mirar', 'veo'],
    kind: 'word',
    stage: 'N5',
    unitId: 'unit-n5-03-tiempo-y-acciones',
    subunitId: 'part-n5-03-1-agenda-y-verbos-masu',
    mnemonic: 'み (raíz de みる, ver) + ます = みます («ver / mirar»).',
    grammarNote: 'Toma objeto directo con を: ほんを みます («mirar el libro»).',
    contrastNote: 'No confundir みず (mizu = «agua») con みます (mimasu = «ver/mirar»).',
    kanjiExposure: {
      char: '見ます',
      meaningEs: 'ver / mirar',
      readingUsed: 'み・ます',
      noteEs: 'Un ojo (目) sobre dos piernas.'
    },
    contextSentence: 'にほんごの ほんを みます。',
    contextTranslation: 'Miro el libro de japonés.'
  },
  {
    id: 'kudasai',
    jp: 'ください',
    reading: 'ください',
    romaji: 'kudasai',
    meaning: 'deme / por favor (con objeto o acción)',
    acceptedMeanings: ['deme', 'por favor', 'dame'],
    kind: 'phrase',
    stage: 'N5',
    unitId: 'unit-n5-03-tiempo-y-acciones',
    subunitId: 'part-n5-03-1-agenda-y-verbos-masu',
    mnemonic: 'く・だ・さ・い (kudasai): después de Objeto + を pide que te entreguen algo; después de verbo en -て pide una acción.',
    grammarNote: 'Estructura de mostrador: [Objeto] + を + ください → みずを ください («Deme agua, por favor»), ほんを ください («Deme el libro, por favor»).',
    contrastNote: 'みずを ください pide directamente el objeto; みずを おねがいします encarga el pedido de forma aún más suave.',
    contextSentence: 'すみません、みずを ください。',
    contextTranslation: 'Disculpe, deme agua, por favor.'
  }
]);

export const n4CoreItems: Item[] = withForm([
  {
    id: 'ikitai',
    jp: 'いきたい',
    reading: 'いきたい',
    romaji: 'ikitai',
    meaning: 'querer ir',
    acceptedMeanings: ['querer ir', 'quiero ir'],
    kind: 'grammar',
    stage: 'N4',
    unitId: 'unit-n4-01-planes-y-razones',
    subunitId: 'part-n4-01-1-deseos-y-secuencia',
    mnemonic: 'Raíz de いきます (いき-) + -たい (-tai) = いきたい («quiero ir»).',
    grammarNote: 'Al sustituir -ます por -たい conviertes cualquier verbo en deseo propio, y la palabra resultante funciona exactamente como un adjetivo en -い (como あおい): いきたいです («quiero ir»).',
    contrastNote: 'いきます = «voy» (hecho/futuro); いきたい = «quiero ir» (deseo personal).',
    kanjiExposure: {
      char: '行きたい',
      meaningEs: 'querer ir',
      readingUsed: 'い・きたい',
      noteEs: 'Misma raíz 行 de いく/いきます.'
    },
    contextSentence: 'きょう、えきへ いきたいです。',
    contextTranslation: 'Hoy quiero ir a la estación.'
  },
  {
    id: 'node',
    jp: 'ので',
    reading: 'ので',
    romaji: 'node',
    meaning: 'porque / dado que (causa suave)',
    acceptedMeanings: ['porque', 'dado que', 'ya que', 'como'],
    kind: 'grammar',
    stage: 'N4',
    unitId: 'unit-n4-01-planes-y-razones',
    subunitId: 'part-n4-01-1-deseos-y-secuencia',
    mnemonic: 'の + で = ので: conector causal cortés y objetivo («dado que... / como...»).',
    grammarNote: 'Une la causa con la consecuencia sin sonar brusco; muy usado al explicar motivos o pedir permiso.',
    contrastNote: 'から marca una razón subjetiva o enfática; ので presenta la causa de manera suave y educada.',
    contextSentence: 'にほんごが すきなので、まいにち かきます。',
    contextTranslation: 'Como me gusta el japonés, escribo todos los días.'
  },
  {
    id: 'tekara',
    jp: 'てから',
    reading: 'てから',
    romaji: 'tekara',
    meaning: 'después de hacer',
    acceptedMeanings: ['después de', 'despues de', 'luego de', 'tras'],
    kind: 'grammar',
    stage: 'N4',
    unitId: 'unit-n4-01-planes-y-razones',
    subunitId: 'part-n4-01-1-deseos-y-secuencia',
    mnemonic: 'Forma -て del verbo + から = «después de terminar la primera acción, ocurre la segunda».',
    grammarNote: 'Ordena dos acciones cronológicamente: こえを きいてから、かきます («Después de escuchar la voz, escribo»).',
    contrastNote: 'No confundir [Oración + から = «porque»] con [Verbo-て + から = «después de»].',
    contextSentence: 'こえを きいてから、かきます。',
    contextTranslation: 'Después de escuchar la voz, escribo.'
  },
  {
    id: 'yoyaku',
    jp: 'よやく',
    reading: 'よやく',
    romaji: 'yoyaku',
    meaning: 'reserva / cita',
    acceptedMeanings: ['reserva', 'cita', 'reservación', 'reservacion'],
    kind: 'word',
    stage: 'N4',
    unitId: 'unit-n4-01-planes-y-razones',
    subunitId: 'part-n4-01-1-deseos-y-secuencia',
    mnemonic: 'よ (yo, de antemano) + やく (yaku, promesa) = よやく («reserva»).',
    grammarNote: 'Con します se convierte en verbo: よやくします («reservar»).',
    contrastNote: 'よやく (reserva previa) frente a やくそく (promesa/compromiso personal).',
    kanjiExposure: {
      char: '予約',
      meaningEs: 'reserva',
      readingUsed: 'よ・やく',
      noteEs: 'Kanji clave en hoteles, trenes y restaurantes.'
    },
    contextSentence: 'よやくを おねがいします。',
    contextTranslation: 'Una reserva, por favor.'
  },
  {
    id: 'to-omoimasu',
    jp: 'とおもいます',
    reading: 'とおもいます',
    romaji: 'toomoimasu',
    meaning: 'creo que / pienso que',
    acceptedMeanings: ['creo que', 'pienso que', 'opino que'],
    kind: 'grammar',
    stage: 'N4',
    unitId: 'unit-n4-02-opinion-y-forma-corta',
    subunitId: 'part-n4-02-1-citas-y-pensamiento',
    mnemonic: 'Partícula de cita と + おもいます (pensar) = «pienso que... / creo que...».',
    grammarNote: 'Delante de と va la oración en FORMA CORTA (diccionario), como los verbos いく, かく y adjetivos あおい, おおきい que ya dominas desde Fundamentos: おおきいと おもいます («Creo que es grande»).',
    contrastNote: '¡Aquí ves por qué aprendiste いく y あおい en Fundamentos! La forma de diccionario sirve directamente para construir oraciones subordinadas en N4.',
    kanjiExposure: {
      char: 'と思います',
      meaningEs: 'pienso que / creo que',
      readingUsed: 'とおも・います',
      noteEs: '思 combina un campo (田) sobre un corazón/mente (心).'
    },
    contextSentence: 'あおい いえだと おもいます。',
    contextTranslation: 'Creo que es una casa azul.'
  },
  {
    id: 'densha',
    jp: 'でんしゃ',
    reading: 'でんしゃ',
    romaji: 'densha',
    meaning: 'tren',
    acceptedMeanings: ['tren', 'tren eléctrico'],
    kind: 'word',
    stage: 'N4',
    unitId: 'unit-n4-02-opinion-y-forma-corta',
    subunitId: 'part-n4-02-1-citas-y-pensamiento',
    mnemonic: 'でん (electricidad) + しゃ (vehículo) = でんしゃ («tren»).',
    grammarNote: 'Se combina con えき (estación) y la partícula で (medio de transporte): でんしゃで いきます («voy en tren»).',
    contrastNote: 'えき (estación) es el lugar; でんしゃ (tren) es el transporte.',
    kanjiExposure: {
      char: '電車',
      meaningEs: 'tren eléctrico',
      readingUsed: 'でん・しゃ',
      noteEs: '電 (electricidad) + 車 (vehículo/coche).'
    },
    contextSentence: 'でんしゃで えきへ いきます。',
    contextTranslation: 'Voy a la estación en tren.'
  },
  {
    id: 'benri',
    jp: 'べんり',
    reading: 'べんり',
    romaji: 'benri',
    meaning: 'práctico / conveniente',
    acceptedMeanings: ['práctico', 'practico', 'conveniente', 'útil', 'util'],
    kind: 'word',
    stage: 'N4',
    unitId: 'unit-n4-02-opinion-y-forma-corta',
    subunitId: 'part-n4-02-1-citas-y-pensamiento',
    mnemonic: 'べん・り (benri): conveniente, bien comunicado o práctico.',
    grammarNote: 'Adjetivo en -な (keiyōdōshi): a diferencia de あおい u おおきい (adjetivos en -い), cuando modifica a un sustantivo necesita añadir な en medio: べんりな えき («estación práctica / bien comunicada»).',
    contrastNote: 'Contraste fundamental de adjetivos japoneses: Adjetivo -い → あおい いえ (sin な). Adjetivo -な → べんりな えき (con な).',
    kanjiExposure: {
      char: '便利',
      meaningEs: 'práctico / conveniente',
      readingUsed: 'べん・り',
      noteEs: '便 (comodidad/correo) + 利 (beneficio/filo).'
    },
    contextSentence: 'ここは べんりな えきです。',
    contextTranslation: 'Esta es una estación práctica / bien comunicada.'
  },
  {
    id: 'maniaimasu',
    jp: 'まにあいます',
    reading: 'まにあいます',
    romaji: 'maniaimasu',
    meaning: 'llegar a tiempo',
    acceptedMeanings: ['llegar a tiempo', 'estar a tiempo', 'alcanzar a tiempo'],
    kind: 'word',
    stage: 'N4',
    unitId: 'unit-n4-02-opinion-y-forma-corta',
    subunitId: 'part-n4-02-1-citas-y-pensamiento',
    mnemonic: 'ま (intervalo/tiempo) + に + あいます (encajar) = «llegar a tiempo».',
    grammarNote: 'Se construye con la partícula に: でんしゃに まにあいます («llego a tiempo al tren»).',
    contrastNote: 'Opuesto práctico de おくれます (llegar tarde / retrasarse).',
    kanjiExposure: {
      char: '間に合います',
      meaningEs: 'llegar a tiempo',
      readingUsed: 'ま・に・あ・います',
      noteEs: '間 (intervalo/espacio) + 合 (unir/encajar).'
    },
    contextSentence: 'でんしゃに まにあいます。',
    contextTranslation: 'Llego a tiempo al tren.'
  }
]);

export const n3CoreItems: Item[] = withForm([
  {
    id: 'kakunin',
    jp: 'かくにん',
    reading: 'かくにん',
    romaji: 'kakunin',
    meaning: 'confirmación / verificación',
    acceptedMeanings: ['confirmación', 'confirmacion', 'verificación', 'verificacion', 'comprobar', 'confirmar'],
    kind: 'word',
    stage: 'N3',
    unitId: 'unit-n3-01-coordinacion-y-registro',
    subunitId: 'part-n3-01-1-matices-y-conectores',
    mnemonic: 'かく (firme/seguro) + にん (reconocer) = かくにん («confirmación / comprobación»).',
    grammarNote: 'Palabra puente del japonés cotidiano y laboral: かくにんします («confirmar / verificar»).',
    contrastNote: 'En avisos, correos y estaciones escucharás constantemente ごかくにんください («Por favor, verifíquelo»).',
    kanjiExposure: {
      char: '確認',
      meaningEs: 'confirmación / verificación',
      readingUsed: 'かく・にん',
      noteEs: '確 (certeza) + 認 (reconocer).'
    },
    contextSentence: 'よやくを かくにんします。',
    contextTranslation: 'Confirmo la reserva.'
  },
  {
    id: 'yotei',
    jp: 'よてい',
    reading: 'よてい',
    romaji: 'yotei',
    meaning: 'plan / agenda prevista',
    acceptedMeanings: ['plan', 'planes', 'agenda', 'programa', 'previsto'],
    kind: 'word',
    stage: 'N3',
    unitId: 'unit-n3-01-coordinacion-y-registro',
    subunitId: 'part-n3-01-1-matices-y-conectores',
    mnemonic: 'よ (de antemano, igual que en よやく) + てい (fijar) = よてい («plan previsto»).',
    grammarNote: 'Permite expresar planes estructurados: いく よていです («Tengo previsto ir»).',
    contrastNote: 'Compáralo con よやく (reserva): ambos comparten el primer kanji 予 (よ, «de antemano»).',
    kanjiExposure: {
      char: '予定',
      meaningEs: 'plan / agenda prevista',
      readingUsed: 'よ・てい',
      noteEs: '予 (de antemano) + 定 (fijar/decidir).'
    },
    contextSentence: 'きょうの よていを かくにんします。',
    contextTranslation: 'Verifico el plan de hoy.'
  },
  {
    id: 'okagede',
    jp: 'おかげで',
    reading: 'おかげで',
    romaji: 'okagede',
    meaning: 'gracias a',
    acceptedMeanings: ['gracias a', 'por mérito de'],
    kind: 'grammar',
    stage: 'N3',
    unitId: 'unit-n3-01-coordinacion-y-registro',
    subunitId: 'part-n3-01-1-matices-y-conectores',
    mnemonic: 'おかげ (sombra protectora / favor) + で = «gracias a [algo positivo]».',
    grammarNote: 'Se une a sustantivos con の: せんせいの おかげで («gracias al profesor»). Expresa gratitud explícita por una causa favorable.',
    contrastNote: 'Contraste crucial N3: おかげで («gracias a», resultado positivo) frente a せいで («por culpa de», resultado negativo).',
    kanjiExposure: {
      char: 'お陰で',
      meaningEs: 'gracias a',
      readingUsed: 'おかげで',
      noteEs: 'En uso real suele escribirse íntegramente en hiragana: おかげで.'
    },
    contextSentence: 'せんせいの おかげで、にほんごが わかります。',
    contextTranslation: 'Gracias al profesor, entiendo japonés.'
  },
  {
    id: 'nikanshite',
    jp: 'にかんして',
    reading: 'にかんして',
    romaji: 'nikanshite',
    meaning: 'con respecto a / acerca de',
    acceptedMeanings: ['con respecto a', 'acerca de', 'sobre', 'en relación con'],
    kind: 'grammar',
    stage: 'N3',
    unitId: 'unit-n3-01-coordinacion-y-registro',
    subunitId: 'part-n3-01-1-matices-y-conectores',
    mnemonic: 'に + かんして (relativo a) = «con respecto a / en relación con».',
    grammarNote: 'Eleva el registro de について (sobre) a un tono más preciso y profesional: よやくに かんして («con respecto a la reserva»).',
    contrastNote: 'について se usa en conversación diaria; にかんして abarca todo lo relacionado con el tema en contextos formales o escritos.',
    kanjiExposure: {
      char: 'に関して',
      meaningEs: 'con respecto a',
      readingUsed: 'にかん・して',
      noteEs: '関 (barrera/conexión), el mismo kanji de 関西 (Kansai).'
    },
    contextSentence: 'よていに かんして ききます。',
    contextTranslation: 'Pregunto con respecto al plan.'
  }
]);

export const n2CoreItems: Item[] = withForm([
  {
    id: 'minaosu',
    jp: 'みなおす',
    reading: 'みなおす',
    romaji: 'minaosu',
    meaning: 'revisar / replantear',
    acceptedMeanings: ['revisar', 'replantear', 'volver a mirar', 'reevaluar'],
    kind: 'word',
    stage: 'N2',
    unitId: 'unit-n2-01-argumentacion-e-inferencia',
    subunitId: 'part-n2-01-1-inferencia-y-compuestos',
    mnemonic: 'み (raíz de みる, ver, aprendido en N5) + なおす (corregir/rehacer) = みなおす («volver a mirar para mejorar / revisar»).',
    grammarNote: 'Verbo compuesto productivo en -なおす: cualquier verbo en raíz -i + なおす significa «volver a hacer mejor» (かきなおす «reescribir», みなおす «revisar»).',
    contrastNote: 'Observa cómo el grafo conecta N5 (みます) con N2 (みなおす) sin saltos arbitrarios.',
    kanjiExposure: {
      char: '見直す',
      meaningEs: 'revisar / replantear',
      readingUsed: 'み・なお・す',
      noteEs: '見 (ver) + 直 (recto/corregir).'
    },
    contextSentence: 'きょうの よていを みなおします。',
    contextTranslation: 'Reviso / replanteo el plan de hoy.'
  },
  {
    id: 'nichigainai',
    jp: 'にちがいない',
    reading: 'にちがいない',
    romaji: 'nichigainai',
    meaning: 'sin duda / seguro que',
    acceptedMeanings: ['sin duda', 'seguro que', 'no cabe duda de que', 'debe de ser'],
    kind: 'grammar',
    stage: 'N2',
    unitId: 'unit-n2-01-argumentacion-e-inferencia',
    subunitId: 'part-n2-01-1-inferencia-y-compuestos',
    mnemonic: 'に + ちがい (diferencia/error) + ない (no hay) = «no hay margen de error: seguro que...».',
    grammarNote: 'Expresa una deducción lógica firme del hablante basada en indicios.',
    contrastNote: 'とおもう (N4) expresa una opinión personal («creo que»); にちがいない (N2) afirma una convicción («sin duda es así»).',
    kanjiExposure: {
      char: 'に違いない',
      meaningEs: 'sin duda / seguro que',
      readingUsed: 'にちが・いない',
      noteEs: '違 (diferir/equivocarse).'
    },
    contextSentence: 'ここは べんりにちがいない。',
    contextTranslation: 'Sin duda este lugar es muy práctico.'
  },
  {
    id: 'zaruwoenai',
    jp: 'ざるをえない',
    reading: 'ざるをえない',
    romaji: 'zaruwoenai',
    meaning: 'no tener más remedio que',
    acceptedMeanings: ['no tener más remedio que', 'no tener mas remedio que', 'verse obligado a', 'no queda otra que'],
    kind: 'grammar',
    stage: 'N2',
    unitId: 'unit-n2-01-argumentacion-e-inferencia',
    subunitId: 'part-n2-01-1-inferencia-y-compuestos',
    mnemonic: 'ざる (negación clásica) + を + えない (no poder obtener alternativa) = «no tener más remedio que hacer X».',
    grammarNote: 'Expresa que, aunque no se desea, las circunstancias obligan a tomar esa acción: いかざるをえない («no tengo más remedio que ir»).',
    contrastNote: 'Más formal y matizado que なければならない («tener que»): subraya que la decisión es inevitable por las circunstancias.',
    kanjiExposure: {
      char: 'ざるを得ない',
      meaningEs: 'no tener más remedio que',
      readingUsed: 'ざるをえ・ない',
      noteEs: '得 (obtener/poder).'
    },
    contextSentence: 'よていを みなおさざるをえない。',
    contextTranslation: 'No queda más remedio que revisar el plan.'
  },
  {
    id: 'eikyou',
    jp: 'えいきょう',
    reading: 'えいきょう',
    romaji: 'eikyou',
    meaning: 'influencia / impacto',
    acceptedMeanings: ['influencia', 'impacto', 'efecto', 'repercusión'],
    kind: 'word',
    stage: 'N2',
    unitId: 'unit-n2-01-argumentacion-e-inferencia',
    subunitId: 'part-n2-01-1-inferencia-y-compuestos',
    mnemonic: 'えい (sombra/reflejo) + きょう (eco/resonancia) = えいきょう («influencia / impacto»).',
    grammarNote: 'Crucial en noticias, avisos de transporte (でんしゃの えいきょう) y ensayos.',
    contrastNote: 'Colocaciones fijas: えいきょうを あたえる (causar impacto) y えいきょうを うける (recibir impacto).',
    kanjiExposure: {
      char: '影響',
      meaningEs: 'influencia / impacto',
      readingUsed: 'えい・きょう',
      noteEs: '影 (sombra) + 響 (eco).'
    },
    contextSentence: 'でんしゃに えいきょうが あります。',
    contextTranslation: 'Hay impacto / afectación en los trenes.'
  }
]);

export const n1CoreItems: Item[] = withForm([
  {
    id: 'konkyo',
    jp: 'こんきょ',
    reading: 'こんきょ',
    romaji: 'konkyo',
    meaning: 'fundamento / base / evidencia',
    acceptedMeanings: ['fundamento', 'base', 'evidencia', 'argumento sólido'],
    kind: 'word',
    stage: 'N1',
    unitId: 'unit-n1-01-sintesis-y-registro-editorial',
    subunitId: 'part-n1-01-1-precision-y-estructuras-n1',
    mnemonic: 'こん (raíz) + きょ (apoyo) = こんきょ («fundamento / base probatoria»).',
    grammarNote: 'Vocabulario nuclear de debate, ciencia y artículos de opinión: こんきょが ある («tener fundamento sólido»).',
    contrastNote: 'りゆう (razón general, N4) explica por qué ocurre algo; こんきょ (N1) exige la base objetiva que demuestra una afirmación.',
    kanjiExposure: {
      char: '根拠',
      meaningEs: 'fundamento / evidencia',
      readingUsed: 'こん・きょ',
      noteEs: '根 (raíz de árbol) + 拠 (punto de apoyo).'
    },
    contextSentence: 'たしかな こんきょを かくにんします。',
    contextTranslation: 'Verifico el fundamento sólido.'
  },
  {
    id: 'dakyou',
    jp: 'だきょう',
    reading: 'だきょう',
    romaji: 'dakyou',
    meaning: 'compromiso / concesión mutua',
    acceptedMeanings: ['compromiso', 'concesión', 'concesion', 'acuerdo intermedio', 'ceder'],
    kind: 'word',
    stage: 'N1',
    unitId: 'unit-n1-01-sintesis-y-registro-editorial',
    subunitId: 'part-n1-01-1-precision-y-estructuras-n1',
    mnemonic: 'だ (asentarse) + きょう (cooperar) = だきょう («concesión / llegar a un término medio»).',
    grammarNote: 'Verbo con する: だきょうする («ceder / pactar un punto intermedio»). Muy común también en negativo: だきょうしない («no transigir con la calidad»).',
    contrastNote: 'No confundir con やくそく (promesa/cita); だきょう implica ceder parcialmente en una negociación.',
    kanjiExposure: {
      char: '妥協',
      meaningEs: 'compromiso / concesión',
      readingUsed: 'だ・きょう',
      noteEs: '妥 (apaciguar) + 協 (cooperar).'
    },
    contextSentence: 'だきょうせずに みなおします。',
    contextTranslation: 'Lo reviso sin hacer concesiones.'
  },
  {
    id: 'yoginakusareru',
    jp: 'よぎなくされる',
    reading: 'よぎなくされる',
    romaji: 'yoginakusareru',
    meaning: 'verse forzado a',
    acceptedMeanings: ['verse forzado a', 'verse obligado a', 'forzado a'],
    kind: 'grammar',
    stage: 'N1',
    unitId: 'unit-n1-01-sintesis-y-registro-editorial',
    subunitId: 'part-n1-01-1-precision-y-estructuras-n1',
    mnemonic: 'よぎなく (sin otra vía honorable) + される (pasiva) = «verse forzado por las circunstancias a [un cambio/cancelación]».',
    grammarNote: 'Estructura de registro periodístico y formal N1. Se construye con [Sustantivo de acción + を + よぎなくされる].',
    contrastNote: 'Culmina la familia de obligación: なければならない (N4, deber general) → ざるをえない (N2, verbo: no tener más remedio) → をよぎなくされる (N1, sustantivo: verse forzado por causas externas).',
    kanjiExposure: {
      char: '余儀なくされる',
      meaningEs: 'verse forzado a',
      readingUsed: 'よ・ぎ・なくされる',
      noteEs: 'Frecuente en comunicados oficiales y prensa.'
    },
    contextSentence: 'よていの へんこうを よぎなくされる。',
    contextTranslation: 'Verse forzado a un cambio de planes.'
  },
  {
    id: 'kiwamarinai',
    jp: 'きわまりない',
    reading: 'きわまりない',
    romaji: 'kiwamarinai',
    meaning: 'extremadamente / sin límite',
    acceptedMeanings: ['extremadamente', 'sumamente', 'sin límite', 'sin limite'],
    kind: 'grammar',
    stage: 'N1',
    unitId: 'unit-n1-01-sintesis-y-registro-editorial',
    subunitId: 'part-n1-01-1-precision-y-estructuras-n1',
    mnemonic: 'きわまり (límite extremo) + ない (no hay) = «no tiene límite: sumamente / en grado sumo».',
    grammarNote: 'Se pospone a adjetivos para expresar un grado máximo en registro culto o literario.',
    contrastNote: 'Versión editorial de とても (N5) y ひじょうに (N3).',
    kanjiExposure: {
      char: '極まりない',
      meaningEs: 'extremadamente / sin límite',
      readingUsed: 'きわ・まりない',
      noteEs: '極 (polo/extremo).'
    },
    contextSentence: 'こんきょが なく、きけんきわまりない。',
    contextTranslation: 'Carece de fundamento y es sumamente peligroso.'
  }
]);

type RawGeneratedItem = Omit<Item, 'form'> & {
  form?: string;
  kanjiExposure?: { char: string; meaningEs: string; readingUsed: string; noteEs?: string };
};

type RawGeneratedLesson = {
  id: string;
  title: string;
  stage: StageId;
  chapterId: string;
  editorialRefs?: string[] | null;
  summary: string;
  itemIds: string[];
  prerequisites: string[];
  ready: boolean;
  batchId: string;
};

interface CatalogStageShardPayload {
  stage: StageId;
  completenessItems: RawGeneratedItem[];
  promotedItems: RawGeneratedItem[];
  completenessLessons: RawGeneratedLesson[];
  promotedLessons: RawGeneratedLesson[];
}

export const baseCatalogItems: Item[] = [
  ...vowels,
  ...vowelWords,
  ...kRow,
  ...kWords,
  ...f03ParticleBridgeItems,
  ...n5CommunicationItems,
  ...n5DailyActionItems,
  ...n4CoreItems,
  ...n3CoreItems,
  ...n2CoreItems,
  ...n1CoreItems
];

const cleanPhoneticTip = (value?: string): string | undefined =>
  value ? value.replace(/\/([a-zɯāīūēō]+)\//gi, '$1') : value;

export const items: Item[] = baseCatalogItems.map((item) =>
  item.phoneticTipEs
    ? { ...item, phoneticTipEs: cleanPhoneticTip(item.phoneticTipEs) }
    : item
);

export const objectives: Objective[] = [
  {
    id: 'obj-f01-vocales-lectura',
    title: 'Reconocer y pronunciar あ・い・う・え・お',
    summary: 'Identificar las cinco vocales puras en hiragana sin apoyo visual.',
    stage: 'Fundamentos',
    modality: 'reading',
    unitId: 'unit-f01-vocales',
    subunitId: 'part-f01-1-sonidos-vocalicos',
    lessonId: 'lesson-f01-vocales',
    itemIds: ['a', 'i', 'u', 'e', 'o'],
    prerequisiteObjectiveIds: [],
    editorialRefs: ['F01.1', 'F01.2', 'F02.1']
  },
  {
    id: 'obj-f01-vocales-escucha',
    title: 'Distinguir al oído las cinco vocales japonesas',
    summary: 'Asociar el audio de cada vocal con su kana correspondiente.',
    stage: 'Fundamentos',
    modality: 'listening',
    unitId: 'unit-f01-vocales',
    subunitId: 'part-f01-1-sonidos-vocalicos',
    lessonId: 'lesson-f01-vocales',
    itemIds: ['a', 'i', 'u', 'e', 'o'],
    prerequisiteObjectiveIds: ['obj-f01-vocales-lectura'],
    editorialRefs: ['F01.1', 'F07.1']
  },
  {
    id: 'obj-f01-vocales-teclado',
    title: 'Escribir en hiragana las vocales con teclado',
    summary: 'Producir あ・い・う・え・お directamente en japonés.',
    stage: 'Fundamentos',
    modality: 'keyboard',
    unitId: 'unit-f01-vocales',
    subunitId: 'part-f01-1-sonidos-vocalicos',
    lessonId: 'lesson-f01-vocales',
    itemIds: ['a', 'i', 'u', 'e', 'o'],
    prerequisiteObjectiveIds: ['obj-f01-vocales-lectura'],
    editorialRefs: ['F02.1', 'F11.1']
  },
  {
    id: 'obj-f01-palabras-vocalicas',
    title: 'Dominar palabras 100 % vocálicas y el contraste あお vs あおい / いえ vs いいえ',
    summary: 'Comprender y escribir あお, あおい, いえ, いいえ, うえ y あい usando exclusivamente las 5 vocales.',
    stage: 'Fundamentos',
    modality: 'production',
    unitId: 'unit-f01-vocales',
    subunitId: 'part-f01-2-palabras-vocalicas',
    lessonId: 'lesson-f01-palabras',
    itemIds: ['ao', 'aoi', 'ie', 'iie', 'ue', 'ai'],
    prerequisiteObjectiveIds: ['obj-f01-vocales-lectura', 'obj-f01-vocales-teclado'],
    editorialRefs: ['F02.1', 'F05.2', 'F07.1']
  },
  {
    id: 'obj-f02-fila-k-lectura',
    title: 'Reconocer y escribir la fila か・き・く・け・こ',
    summary: 'Dominar la lectura y entrada por teclado de la serie K en hiragana.',
    stage: 'Fundamentos',
    modality: 'reading',
    unitId: 'unit-f02-fila-k',
    subunitId: 'part-f02-1-sonidos-k',
    lessonId: 'lesson-f02-fila-k',
    itemIds: ['ka', 'ki', 'ku', 'ke', 'ko'],
    prerequisiteObjectiveIds: ['obj-f01-palabras-vocalicas'],
    editorialRefs: ['F02.2']
  },
  {
    id: 'obj-f02-palabras-k',
    title: 'Usar vocabulario real con vocales y fila K sin material no enseñado',
    summary: 'Comprender y escribir えき, ここ, いく, かく, きく, こえ, あき y おおきい.',
    stage: 'Fundamentos',
    modality: 'production',
    unitId: 'unit-f02-fila-k',
    subunitId: 'part-f02-2-palabras-k',
    lessonId: 'lesson-f02-palabras-k',
    itemIds: ['eki', 'koko', 'iku', 'kaku', 'kiku', 'koe', 'aki', 'ookii'],
    prerequisiteObjectiveIds: ['obj-f02-fila-k-lectura'],
    editorialRefs: ['F02.2', 'F05.2', 'N5.07.1']
  },
  {
    id: 'obj-f03-particulas-nucleares',
    title: 'Conectar palabras con partículas は・を・へ・の y cópula です',
    summary: 'Pasar de palabras sueltas a oraciones completas (えきへ いく, こえを きく, ここは えきです).',
    stage: 'Fundamentos',
    modality: 'production',
    unitId: 'unit-f03-particulas-y-puente',
    subunitId: 'part-f03-1-particulas-nucleares',
    lessonId: 'lesson-f03-particulas',
    itemIds: ['wa-particle', 'wo-particle', 'he-particle', 'no-particle', 'desu-copula'],
    prerequisiteObjectiveIds: ['obj-f02-palabras-k'],
    editorialRefs: ['F12.1', 'F12.2', 'F12.3']
  },
  {
    id: 'obj-n5-01-cortesia',
    title: 'Saludar, agradecer y pedir repetición en japonés',
    summary: 'Responder con はい, ありがとう, すみません, おねがいします y もういちど.',
    stage: 'N5',
    modality: 'production',
    unitId: 'unit-n5-01-comunicacion-inicial',
    subunitId: 'part-n5-01-1-cortesia-y-aula',
    lessonId: 'lesson-n5-01-cortesia',
    itemIds: ['hai', 'arigatou', 'sumimasen', 'onegaishimasu', 'mou-ichido'],
    prerequisiteObjectiveIds: ['obj-f03-particulas-nucleares'],
    editorialRefs: ['F09.1', 'F09.3', 'N5.01.1']
  },
  {
    id: 'obj-n5-01-presentacion',
    title: 'Presentarse e identificar roles básicos (わたし, がくせい, せんせい)',
    summary: 'Expresar identidad, nombre e idioma de estudio en oraciones completas.',
    stage: 'N5',
    modality: 'production',
    unitId: 'unit-n5-01-comunicacion-inicial',
    subunitId: 'part-n5-01-2-presentacion-personal',
    lessonId: 'lesson-n5-01-presentacion',
    itemIds: ['namae', 'watashi', 'gakusei', 'sensei', 'nihongo'],
    prerequisiteObjectiveIds: ['obj-n5-01-cortesia'],
    editorialRefs: ['N5.01.1', 'N5.01.2', 'F12.1']
  },
  {
    id: 'obj-n5-02-nominal',
    title: 'Señalar objetos y preguntar ubicación con これ・それ・あれ・どこ',
    summary: 'Usar demostrativos y sustantivos cotidianos (みず, ほん, えき) en contexto.',
    stage: 'N5',
    modality: 'production',
    unitId: 'unit-n5-02-oracion-nominal',
    subunitId: 'part-n5-02-1-demostrativos-y-objetos',
    lessonId: 'lesson-n5-02-nominal',
    itemIds: ['kore', 'sore', 'are', 'doko', 'mizu', 'hon'],
    prerequisiteObjectiveIds: ['obj-n5-01-presentacion'],
    editorialRefs: ['N5.02.1', 'N5.02.3', 'N5.03.2']
  },
  {
    id: 'obj-n5-03-acciones-masu',
    title: 'Expresar acciones cotidianas en forma cortés 〜ます y hacer pedidos con ください',
    summary: 'Usar きょう, いきます, たべます, みます y ください en situaciones reales.',
    stage: 'N5',
    modality: 'production',
    unitId: 'unit-n5-03-tiempo-y-acciones',
    subunitId: 'part-n5-03-1-agenda-y-verbos-masu',
    lessonId: 'lesson-n5-03-acciones',
    itemIds: ['kyou', 'ikimasu', 'tabemasu', 'mimasu', 'kudasai'],
    prerequisiteObjectiveIds: ['obj-n5-02-nominal'],
    editorialRefs: ['N5.05.1', 'N5.06.1', 'N5.07.1']
  },
  {
    id: 'obj-n4-01-deseos-y-razones',
    title: 'Expresar deseos (〜たい), razones suaves (〜ので) y secuencia (〜てから)',
    summary: 'Conectar planes, reservas (よやく) y causas en nivel N4.',
    stage: 'N4',
    modality: 'production',
    unitId: 'unit-n4-01-planes-y-razones',
    subunitId: 'part-n4-01-1-deseos-y-secuencia',
    lessonId: 'lesson-n4-01-planes',
    itemIds: ['ikitai', 'node', 'tekara', 'yoyaku'],
    prerequisiteObjectiveIds: ['obj-n5-03-acciones-masu'],
    editorialRefs: ['N4.01.1', 'N4.03.2', 'N4.05.1']
  },
  {
    id: 'obj-n4-02-opinion-y-transporte',
    title: 'Expresar opiniones con とおもいます y desplazarse en tren (でんしゃ, べんり, まにあいます)',
    summary: 'Integrar la forma corta con citas de pensamiento y adjetivos en -な.',
    stage: 'N4',
    modality: 'production',
    unitId: 'unit-n4-02-opinion-y-forma-corta',
    subunitId: 'part-n4-02-1-citas-y-pensamiento',
    lessonId: 'lesson-n4-02-opinion',
    itemIds: ['to-omoimasu', 'densha', 'benri', 'maniaimasu'],
    prerequisiteObjectiveIds: ['obj-n4-01-deseos-y-razones'],
    editorialRefs: ['N4.06.1', 'N4.08.1']
  },
  {
    id: 'obj-n3-01-coordinacion',
    title: 'Coordinar planes (よてい, かくにん) y usar conectores N3 (おかげで, にかんして)',
    summary: 'Distinguir registro conversacional y formal intermedio en N3.',
    stage: 'N3',
    modality: 'production',
    unitId: 'unit-n3-01-coordinacion-y-registro',
    subunitId: 'part-n3-01-1-matices-y-conectores',
    lessonId: 'lesson-n3-01-coordinacion',
    itemIds: ['kakunin', 'yotei', 'okagede', 'nikanshite'],
    prerequisiteObjectiveIds: ['obj-n4-02-opinion-y-transporte'],
    editorialRefs: ['N3.01.1', 'N3.04.1', 'N3.07.2']
  },
  {
    id: 'obj-n2-01-inferencia',
    title: 'Formular inferencias (にちがいない), inevitabilidad (ざるをえない) y análisis (みなおす, えいきょう)',
    summary: 'Dominar estructuras argumentativas y verbos compuestos de nivel N2.',
    stage: 'N2',
    modality: 'production',
    unitId: 'unit-n2-01-argumentacion-e-inferencia',
    subunitId: 'part-n2-01-1-inferencia-y-compuestos',
    lessonId: 'lesson-n2-01-inferencia',
    itemIds: ['minaosu', 'nichigainai', 'zaruwoenai', 'eikyou'],
    prerequisiteObjectiveIds: ['obj-n3-01-coordinacion'],
    editorialRefs: ['N2.01.1', 'N2.03.1', 'N2.06.2']
  },
  {
    id: 'obj-n1-01-editorial',
    title: 'Dominar registro editorial y crítico N1 (こんきょ, だきょう, よぎなくされる, きわまりない)',
    summary: 'Comprender y producir léxico abstracto y estructuras formales de nivel N1.',
    stage: 'N1',
    modality: 'production',
    unitId: 'unit-n1-01-sintesis-y-registro-editorial',
    subunitId: 'part-n1-01-1-precision-y-estructuras-n1',
    lessonId: 'lesson-n1-01-editorial',
    itemIds: ['konkyo', 'dakyou', 'yoginakusareru', 'kiwamarinai'],
    prerequisiteObjectiveIds: ['obj-n2-01-inferencia'],
    editorialRefs: ['N1.01.1', 'N1.04.1', 'N1.08.1']
  }
];

const RAW_BASE_LESSONS: Omit<Lesson, 'ready' | 'batchId'>[] = [
  {
    id: 'lesson-f01-vocales',
    unitId: 'unit-f01-vocales',
    subunitId: 'part-f01-1-sonidos-vocalicos',
    stage: 'Fundamentos',
    code: 'F01·A',
    title: 'Las cinco vocales en hiragana (あ・い・う・え・お)',
    subtitle: 'Reconocimiento visual y producción escrita de las cinco moras base',
    goal: 'Identificar la lectura de あ, い, う, え, お y escribir cada vocal en hiragana de memoria.',
    realUse: 'Base fonética y gráfica de toda sílaba japonesa; desbloquea de inmediato las 6 palabras reales 100 % vocálicas de F01·B.',
    editorialRefs: ['F.01.1', 'F.01.2', 'F.02.1', 'F.03.1'],
    coverId: 'thematic.demo.vowels',
    coverAlt: 'Lámina caligráfica de las cinco vocales japonesas あ い う え お con trazos KanjiVG',
    coverCaption: 'Las cinco vocales puras en hiragana: cada carácter representa exactamente una mora.',
    coverTone: 'accent',
    prerequisiteLessonIds: [],
    taughtToolkitSummary: 'Punto cero: aquí aprendes tus primeros 5 signos (あ・い・う・え・お). Ningún ejemplo usa signos externos.',
    unlocksSummary: 'Desbloquea F01·B: 6 palabras reales formadas 100 % con estas 5 vocales (あお, あおい, いえ, いいえ, うえ, あい).',
    itemIds: ['a', 'i', 'u', 'e', 'o'],
    objectiveIds: ['obj-f01-vocales-lectura', 'obj-f01-vocales-escucha', 'obj-f01-vocales-teclado'],
    tasks: [
      { id: 't-f01-a-romaji', lessonId: 'lesson-f01-vocales', itemId: 'a', objectiveId: 'obj-f01-vocales-lectura', kind: 'romaji', modality: 'reading', prompt: 'Escribe la lectura con letras latinas' },
      { id: 't-f01-i-romaji', lessonId: 'lesson-f01-vocales', itemId: 'i', objectiveId: 'obj-f01-vocales-lectura', kind: 'romaji', modality: 'reading', prompt: 'Escribe la lectura con letras latinas' },
      { id: 't-f01-u-romaji', lessonId: 'lesson-f01-vocales', itemId: 'u', objectiveId: 'obj-f01-vocales-lectura', kind: 'romaji', modality: 'reading', prompt: 'Escribe la lectura con letras latinas' },
      { id: 't-f01-e-romaji', lessonId: 'lesson-f01-vocales', itemId: 'e', objectiveId: 'obj-f01-vocales-lectura', kind: 'romaji', modality: 'reading', prompt: 'Escribe la lectura con letras latinas' },
      { id: 't-f01-o-romaji', lessonId: 'lesson-f01-vocales', itemId: 'o', objectiveId: 'obj-f01-vocales-lectura', kind: 'romaji', modality: 'reading', prompt: 'Escribe la lectura con letras latinas' },
      { id: 't-f01-i-kana', lessonId: 'lesson-f01-vocales', itemId: 'i', objectiveId: 'obj-f01-vocales-teclado', kind: 'kana', modality: 'keyboard', prompt: 'Escribe en hiragana la vocal correspondiente' },
      { id: 't-f01-o-kana', lessonId: 'lesson-f01-vocales', itemId: 'o', objectiveId: 'obj-f01-vocales-teclado', kind: 'kana', modality: 'keyboard', prompt: 'Escribe en hiragana la vocal correspondiente' },
      { id: 't-f01-a-kana', lessonId: 'lesson-f01-vocales', itemId: 'a', objectiveId: 'obj-f01-vocales-teclado', kind: 'kana', modality: 'keyboard', prompt: 'Escribe en hiragana la vocal correspondiente' },
      { id: 't-f01-e-kana', lessonId: 'lesson-f01-vocales', itemId: 'e', objectiveId: 'obj-f01-vocales-teclado', kind: 'kana', modality: 'keyboard', prompt: 'Escribe en hiragana la vocal correspondiente' },
      { id: 't-f01-u-kana', lessonId: 'lesson-f01-vocales', itemId: 'u', objectiveId: 'obj-f01-vocales-teclado', kind: 'kana', modality: 'keyboard', prompt: 'Escribe en hiragana la vocal correspondiente' }
    ]
  },
  {
    id: 'lesson-f01-palabras',
    unitId: 'unit-f01-vocales',
    subunitId: 'part-f01-2-palabras-vocalicas',
    stage: 'Fundamentos',
    code: 'F01·B',
    title: 'Palabras 100 % vocálicas y contraste あお (sustantivo) vs あおい (adjetivo -い)',
    subtitle: 'Todo escrito exclusivamente con あ・い・う・え・お: nada que no hayas aprendido ya',
    goal: 'Comprender la diferencia entre あお (el color azul) y あおい (azul, adjetivo -い), distinguir いえ (casa) de いいえ (no) y construir «あおい いえ» (casa azul).',
    realUse: 'Con solo las 5 vocales ya puedes nombrar el color azul (あお), describir una casa azul (あおい いえ), decir arriba (うえ), amor (あい) y responder no (いいえ).',
    editorialRefs: ['F.02.1', 'F.02.3', 'F.02.4', 'F.07.3'],
    coverId: 'thematic.demo.vowel-words',
    coverAlt: 'Lámina tipográfica y caligráfica: あお vs あおい, いえ vs いいえ, うえ y あい',
    coverCaption: 'Lámina tipográfica D8: contraste entre あお (sustantivo) y あおい (adjetivo -い), e いえ (casa) frente a いいえ (no).',
    coverTone: 'info',
    prerequisiteLessonIds: ['lesson-f01-vocales'],
    taughtToolkitSummary: 'Material permitido en este bloque: únicamente las 5 vocales あ・い・う・え・お aprendidas en F01·A. Cero consonantes o partículas aún no vistas.',
    unlocksSummary: 'Desbloquea F02·A (Fila K: か・き・く・け・こ) y te da el patrón de adjetivo -い + sustantivo (あおい いえ).',
    itemIds: ['ao', 'aoi', 'ie', 'iie', 'ue', 'ai'],
    objectiveIds: ['obj-f01-palabras-vocalicas'],
    tasks: [
      { id: 't-f01b-ao-meaning', lessonId: 'lesson-f01-palabras', itemId: 'ao', objectiveId: 'obj-f01-palabras-vocalicas', kind: 'meaning', modality: 'reading', prompt: 'Escribe el significado en español (sustantivo: el color azul)', contextJp: 'あお (sustantivo) → あおい いえ (adjetivo + sustantivo)' },
      { id: 't-f01b-aoi-meaning', lessonId: 'lesson-f01-palabras', itemId: 'aoi', objectiveId: 'obj-f01-palabras-vocalicas', kind: 'meaning', modality: 'reading', prompt: 'Escribe el significado en español (adjetivo en -い)', contextJp: 'あおい いえ。 (Casa azul — 100 % vocales)' },
      { id: 't-f01b-ie-meaning', lessonId: 'lesson-f01-palabras', itemId: 'ie', objectiveId: 'obj-f01-palabras-vocalicas', kind: 'meaning', modality: 'reading', prompt: 'Escribe el significado en español', contextJp: 'あおい いえ。 (Casa azul)' },
      { id: 't-f01b-iie-meaning', lessonId: 'lesson-f01-palabras', itemId: 'iie', objectiveId: 'obj-f01-palabras-vocalicas', kind: 'meaning', modality: 'reading', prompt: 'Escribe el significado en español (nota la doble い)', contextJp: 'いいえ、あおい いえ。 (No, una casa azul)' },
      { id: 't-f01b-ue-meaning', lessonId: 'lesson-f01-palabras', itemId: 'ue', objectiveId: 'obj-f01-palabras-vocalicas', kind: 'meaning', modality: 'reading', prompt: 'Escribe el significado en español', contextJp: 'いえ、うえ。 (La casa, arriba)' },
      { id: 't-f01b-ai-meaning', lessonId: 'lesson-f01-palabras', itemId: 'ai', objectiveId: 'obj-f01-palabras-vocalicas', kind: 'meaning', modality: 'reading', prompt: 'Escribe el significado en español', contextJp: 'あい。 (Amor / afecto)' },
      { id: 't-f01b-ao-kana', lessonId: 'lesson-f01-palabras', itemId: 'ao', objectiveId: 'obj-f01-palabras-vocalicas', kind: 'kana', modality: 'production', prompt: 'Escribe en hiragana el SUSTANTIVO «el color azul» (2 moras: ao)', contextEs: 'Sustantivo de 2 moras sin la -い final de adjetivo.' },
      { id: 't-f01b-aoi-kana', lessonId: 'lesson-f01-palabras', itemId: 'aoi', objectiveId: 'obj-f01-palabras-vocalicas', kind: 'kana', modality: 'production', prompt: 'Escribe en hiragana el ADJETIVO «azul» (3 moras con -い: aoi)', contextEs: 'Adjetivo en -い que modifica directamente a いえ: あおい いえ.' },
      { id: 't-f01b-ie-kana', lessonId: 'lesson-f01-palabras', itemId: 'ie', objectiveId: 'obj-f01-palabras-vocalicas', kind: 'kana', modality: 'production', prompt: 'Escribe en hiragana «casa» (2 moras: ie)', contextEs: 'Con una sola い: いえ (casa).' },
      { id: 't-f01b-iie-kana', lessonId: 'lesson-f01-palabras', itemId: 'iie', objectiveId: 'obj-f01-palabras-vocalicas', kind: 'kana', modality: 'production', prompt: 'Escribe en hiragana «no» (3 moras con vocal larga い: iie)', contextEs: 'Al duplicar la い pasa de いえ (casa) a いいえ (no).' },
      { id: 't-f01b-ue-kana', lessonId: 'lesson-f01-palabras', itemId: 'ue', objectiveId: 'obj-f01-palabras-vocalicas', kind: 'kana', modality: 'production', prompt: 'Escribe en hiragana «arriba» (2 moras: ue)', contextEs: 'う + え = うえ.' },
      { id: 't-f01b-ai-kana', lessonId: 'lesson-f01-palabras', itemId: 'ai', objectiveId: 'obj-f01-palabras-vocalicas', kind: 'kana', modality: 'production', prompt: 'Escribe en hiragana «amor» (2 moras: ai)', contextEs: 'あ + い = あい.' }
    ]
  },
  {
    id: 'lesson-f02-fila-k',
    unitId: 'unit-f02-fila-k',
    subunitId: 'part-f02-1-sonidos-k',
    stage: 'Fundamentos',
    code: 'F02·A',
    title: 'La fila K en hiragana (か・き・く・け・こ)',
    subtitle: 'Consonante [k] combinada con las cinco vocales que ya dominas',
    goal: 'Reconocer al instante y escribir か, き, く, け y こ sin depender del orden de la fila.',
    realUse: 'Habilita la partícula interrogativa か y verbos esenciales de movimiento y comunicación.',
    editorialRefs: ['F.02.2', 'F.03.2'],
    coverId: 'thematic.demo.k-row',
    coverAlt: 'Lámina caligráfica de la serie hiragana か き く け こ',
    coverCaption: 'Fila K en hiragana: か (ka), き (ki), く (ku), け (ke), こ (ko).',
    coverTone: 'success',
    prerequisiteLessonIds: ['lesson-f01-palabras'],
    taughtToolkitSummary: 'Material acumulado: あ・い・う・え・お (F01) + か・き・く・け・こ (F02·A).',
    unlocksSummary: 'Desbloquea F02·B: lugares (えき, ここ), verbos (いく, かく, きく) y el adjetivo おおきい.',
    itemIds: ['ka', 'ki', 'ku', 'ke', 'ko'],
    objectiveIds: ['obj-f02-fila-k-lectura'],
    tasks: [
      { id: 't-f02a-ka-romaji', lessonId: 'lesson-f02-fila-k', itemId: 'ka', objectiveId: 'obj-f02-fila-k-lectura', kind: 'romaji', modality: 'reading', prompt: 'Escribe la lectura con letras latinas' },
      { id: 't-f02a-ki-romaji', lessonId: 'lesson-f02-fila-k', itemId: 'ki', objectiveId: 'obj-f02-fila-k-lectura', kind: 'romaji', modality: 'reading', prompt: 'Escribe la lectura con letras latinas' },
      { id: 't-f02a-ku-romaji', lessonId: 'lesson-f02-fila-k', itemId: 'ku', objectiveId: 'obj-f02-fila-k-lectura', kind: 'romaji', modality: 'reading', prompt: 'Escribe la lectura con letras latinas' },
      { id: 't-f02a-ke-romaji', lessonId: 'lesson-f02-fila-k', itemId: 'ke', objectiveId: 'obj-f02-fila-k-lectura', kind: 'romaji', modality: 'reading', prompt: 'Escribe la lectura con letras latinas' },
      { id: 't-f02a-ko-romaji', lessonId: 'lesson-f02-fila-k', itemId: 'ko', objectiveId: 'obj-f02-fila-k-lectura', kind: 'romaji', modality: 'reading', prompt: 'Escribe la lectura con letras latinas' },
      { id: 't-f02a-ki-kana', lessonId: 'lesson-f02-fila-k', itemId: 'ki', objectiveId: 'obj-f02-fila-k-lectura', kind: 'kana', modality: 'keyboard', prompt: 'Escribe en hiragana la mora indicada' },
      { id: 't-f02a-ko-kana', lessonId: 'lesson-f02-fila-k', itemId: 'ko', objectiveId: 'obj-f02-fila-k-lectura', kind: 'kana', modality: 'keyboard', prompt: 'Escribe en hiragana la mora indicada' },
      { id: 't-f02a-ka-kana', lessonId: 'lesson-f02-fila-k', itemId: 'ka', objectiveId: 'obj-f02-fila-k-lectura', kind: 'kana', modality: 'keyboard', prompt: 'Escribe en hiragana la mora indicada' },
      { id: 't-f02a-ke-kana', lessonId: 'lesson-f02-fila-k', itemId: 'ke', objectiveId: 'obj-f02-fila-k-lectura', kind: 'kana', modality: 'keyboard', prompt: 'Escribe en hiragana la mora indicada' },
      { id: 't-f02a-ku-kana', lessonId: 'lesson-f02-fila-k', itemId: 'ku', objectiveId: 'obj-f02-fila-k-lectura', kind: 'kana', modality: 'keyboard', prompt: 'Escribe en hiragana la mora indicada' }
    ]
  },
  {
    id: 'lesson-f02-palabras-k',
    unitId: 'unit-f02-fila-k',
    subunitId: 'part-f02-2-palabras-k',
    stage: 'Fundamentos',
    code: 'F02·B',
    title: 'Aplicación: lugares y acciones con fila K (えき・ここ・いく・かく・きく・おおきい)',
    subtitle: 'Todos los ejemplos usan exclusivamente las 10 letras que ya sabes (あ..お + か..こ)',
    goal: 'Comprender y escribir de memoria えき, ここ, いく, かく, きく, こえ, あき y おおきい.',
    realUse: 'Permite referirse a la estación (えき), a este lugar (ここ), describir cosas grandes (おおきい いえ) y expresar acciones como ir (いく), escribir (かく) y escuchar (きく).',
    editorialRefs: ['F.02.2', 'F.03.2', 'F.07.3', 'N5.07.1'],
    coverId: 'thematic.demo.k-words',
    coverAlt: 'Lámina tipográfica de vocabulario con vocales y fila K: えき, ここ, いく, かく, きく, おおきい',
    coverCaption: 'Acciones y lugares reales 100 % decodificables con vocales + fila K.',
    coverTone: 'warning',
    prerequisiteLessonIds: ['lesson-f02-fila-k'],
    taughtToolkitSummary: 'Material permitido: únicamente あ・い・う・え・お (F01) + か・き・く・け・こ (F02). Ejemplos 100 % limpios sin signos futuros.',
    unlocksSummary: 'Desbloquea F03·A (Partículas は・を・へ・の y cópula です) para unir estas palabras en oraciones completas.',
    itemIds: ['eki', 'koko', 'iku', 'kaku', 'kiku', 'koe', 'aki', 'ookii'],
    objectiveIds: ['obj-f02-palabras-k'],
    tasks: [
      { id: 't-f02b-eki-meaning', lessonId: 'lesson-f02-palabras-k', itemId: 'eki', objectiveId: 'obj-f02-palabras-k', kind: 'meaning', modality: 'reading', prompt: 'Escribe el significado en español', contextJp: 'あおい えき。 おおきい えき。' },
      { id: 't-f02b-koko-meaning', lessonId: 'lesson-f02-palabras-k', itemId: 'koko', objectiveId: 'obj-f02-palabras-k', kind: 'meaning', modality: 'reading', prompt: 'Escribe el significado en español', contextJp: 'ここ、えき。 ここ、いえ。' },
      { id: 't-f02b-iku-meaning', lessonId: 'lesson-f02-palabras-k', itemId: 'iku', objectiveId: 'obj-f02-palabras-k', kind: 'meaning', modality: 'reading', prompt: 'Escribe el significado del verbo en español', contextJp: 'えき、いく。 ここ、いく。' },
      { id: 't-f02b-kaku-meaning', lessonId: 'lesson-f02-palabras-k', itemId: 'kaku', objectiveId: 'obj-f02-palabras-k', kind: 'meaning', modality: 'reading', prompt: 'Escribe el significado del verbo en español', contextJp: 'ここ、かく。' },
      { id: 't-f02b-kiku-meaning', lessonId: 'lesson-f02-palabras-k', itemId: 'kiku', objectiveId: 'obj-f02-palabras-k', kind: 'meaning', modality: 'reading', prompt: 'Escribe el significado del verbo en español', contextJp: 'こえ、きく。' },
      { id: 't-f02b-koe-meaning', lessonId: 'lesson-f02-palabras-k', itemId: 'koe', objectiveId: 'obj-f02-palabras-k', kind: 'meaning', modality: 'reading', prompt: 'Escribe el significado en español', contextJp: 'おおきい こえ。' },
      { id: 't-f02b-aki-meaning', lessonId: 'lesson-f02-palabras-k', itemId: 'aki', objectiveId: 'obj-f02-palabras-k', kind: 'meaning', modality: 'reading', prompt: 'Escribe el significado en español', contextJp: 'あき。' },
      { id: 't-f02b-ookii-meaning', lessonId: 'lesson-f02-palabras-k', itemId: 'ookii', objectiveId: 'obj-f02-palabras-k', kind: 'meaning', modality: 'reading', prompt: 'Escribe el significado en español (adjetivo en -い)', contextJp: 'おおきい いえ。 おおきい えき。' },
      { id: 't-f02b-koko-kana', lessonId: 'lesson-f02-palabras-k', itemId: 'koko', objectiveId: 'obj-f02-palabras-k', kind: 'kana', modality: 'production', prompt: 'Escribe la palabra en hiragana («aquí»)', contextEs: 'ここ、えき。 (Aquí, la estación).' },
      { id: 't-f02b-eki-kana', lessonId: 'lesson-f02-palabras-k', itemId: 'eki', objectiveId: 'obj-f02-palabras-k', kind: 'kana', modality: 'production', prompt: 'Escribe la palabra en hiragana («estación»)', contextEs: 'おおきい えき。 (Estación grande).' },
      { id: 't-f02b-kaku-kana', lessonId: 'lesson-f02-palabras-k', itemId: 'kaku', objectiveId: 'obj-f02-palabras-k', kind: 'kana', modality: 'production', prompt: 'Escribe el verbo en hiragana («escribir»)', contextEs: 'ここ、かく。 (Escribir aquí).' },
      { id: 't-f02b-iku-kana', lessonId: 'lesson-f02-palabras-k', itemId: 'iku', objectiveId: 'obj-f02-palabras-k', kind: 'kana', modality: 'production', prompt: 'Escribe el verbo en hiragana («ir»)', contextEs: 'えき、いく。 (Ir a la estación).' },
      { id: 't-f02b-kiku-kana', lessonId: 'lesson-f02-palabras-k', itemId: 'kiku', objectiveId: 'obj-f02-palabras-k', kind: 'kana', modality: 'production', prompt: 'Escribe el verbo en hiragana («escuchar»)', contextEs: 'こえ、きく。 (Escuchar la voz).' },
      { id: 't-f02b-koe-kana', lessonId: 'lesson-f02-palabras-k', itemId: 'koe', objectiveId: 'obj-f02-palabras-k', kind: 'kana', modality: 'production', prompt: 'Escribe la palabra en hiragana («voz»)', contextEs: 'おおきい こえ。 (Voz fuerte).' },
      { id: 't-f02b-aki-kana', lessonId: 'lesson-f02-palabras-k', itemId: 'aki', objectiveId: 'obj-f02-palabras-k', kind: 'kana', modality: 'production', prompt: 'Escribe la palabra en hiragana («otoño»)', contextEs: 'Empieza con あ (no え): あき.' },
      { id: 't-f02b-ookii-kana', lessonId: 'lesson-f02-palabras-k', itemId: 'ookii', objectiveId: 'obj-f02-palabras-k', kind: 'kana', modality: 'production', prompt: 'Escribe el adjetivo en hiragana (con vocal larga おお: ookii)', contextEs: 'おおきい いえ。 (Casa grande).' }
    ]
  },
  {
    id: 'lesson-f03-particulas',
    unitId: 'unit-f03-particulas-y-puente',
    subunitId: 'part-f03-1-particulas-nucleares',
    stage: 'Fundamentos',
    code: 'F03·A',
    title: 'Puente gramatical: partículas は・を・へ・の y cópula です',
    subtitle: 'Cómo ensamblar tus palabras de F01 y F02 en oraciones japonesas completas',
    goal: 'Comprender la función exacta de は (wa), を (o), へ (e), の (no) y です (desu) aplicándolas únicamente al vocabulario que ya dominas.',
    realUse: 'Te da el permiso gramatical para construir oraciones reales como «えきへ いく» (ir a la estación), «こえを きく» (escuchar la voz), «いえの うえ» (encima de la casa) y «ここは えきです» (aquí es la estación).',
    editorialRefs: ['F.03.7', 'F.12.1', 'F.12.2', 'F.12.3'],
    coverId: 'thematic.batch.f12.f12-1',
    coverAlt: 'Lámina de partículas japonesas は を へ の y cópula です',
    coverCaption: 'Partículas nucleares que conectan sustantivos y verbos: は (tema), を (objeto), へ (dirección), の (conexión), です (cópula).',
    coverTone: 'accent',
    prerequisiteLessonIds: ['lesson-f02-palabras-k'],
    taughtToolkitSummary: 'Usa exclusivamente tus palabras de F01 (いえ, うえ, あおい) y F02 (えき, ここ, こえ, いく, かく, きく) + las 4 partículas nuevas.',
    unlocksSummary: 'Desbloquea toda la etapa N5: ya sabes cómo funcionan las partículas cuando aparezcan en frases completas.',
    itemIds: ['wa-particle', 'wo-particle', 'he-particle', 'no-particle', 'desu-copula'],
    objectiveIds: ['obj-f03-particulas-nucleares'],
    tasks: [
      { id: 't-f03-wa-meaning', lessonId: 'lesson-f03-particulas', itemId: 'wa-particle', objectiveId: 'obj-f03-particulas-nucleares', kind: 'meaning', modality: 'reading', prompt: '¿Qué marca la partícula は (pronunciada wa)?', contextJp: 'ここは えきです。' },
      { id: 't-f03-wo-meaning', lessonId: 'lesson-f03-particulas', itemId: 'wo-particle', objectiveId: 'obj-f03-particulas-nucleares', kind: 'meaning', modality: 'reading', prompt: '¿Qué función cumple la partícula を (o)?', contextJp: 'こえを きく。' },
      { id: 't-f03-he-meaning', lessonId: 'lesson-f03-particulas', itemId: 'he-particle', objectiveId: 'obj-f03-particulas-nucleares', kind: 'meaning', modality: 'reading', prompt: '¿Qué indica la partícula へ (pronunciada e)?', contextJp: 'えきへ いく。 いえへ いく。' },
      { id: 't-f03-no-meaning', lessonId: 'lesson-f03-particulas', itemId: 'no-particle', objectiveId: 'obj-f03-particulas-nucleares', kind: 'meaning', modality: 'reading', prompt: 'Escribe el significado/función de la partícula の', contextJp: 'いえの うえ。 (Encima de la casa)' },
      { id: 't-f03-desu-meaning', lessonId: 'lesson-f03-particulas', itemId: 'desu-copula', objectiveId: 'obj-f03-particulas-nucleares', kind: 'meaning', modality: 'reading', prompt: 'Escribe el significado en español de です', contextJp: 'ここは えきです。' },
      { id: 't-f03-wa-kana', lessonId: 'lesson-f03-particulas', itemId: 'wa-particle', objectiveId: 'obj-f03-particulas-nucleares', kind: 'kana', modality: 'production', prompt: 'Escribe en hiragana la partícula de tema (en teclado: ha)', contextEs: 'ここ [ ] えきです (Aquí es la estación).' },
      { id: 't-f03-he-kana', lessonId: 'lesson-f03-particulas', itemId: 'he-particle', objectiveId: 'obj-f03-particulas-nucleares', kind: 'kana', modality: 'production', prompt: 'Escribe en hiragana la partícula de dirección (en teclado: he)', contextEs: 'えき [ ] いく (Ir hacia la estación).' },
      { id: 't-f03-wo-kana', lessonId: 'lesson-f03-particulas', itemId: 'wo-particle', objectiveId: 'obj-f03-particulas-nucleares', kind: 'kana', modality: 'production', prompt: 'Escribe en hiragana la partícula de objeto directo (en teclado: wo)', contextEs: 'こえ [ ] きく (Escuchar la voz).' },
      { id: 't-f03-no-kana', lessonId: 'lesson-f03-particulas', itemId: 'no-particle', objectiveId: 'obj-f03-particulas-nucleares', kind: 'kana', modality: 'production', prompt: 'Escribe en hiragana la partícula que une dos sustantivos (no)', contextEs: 'いえ [ ] うえ (Encima de la casa).' },
      { id: 't-f03-desu-kana', lessonId: 'lesson-f03-particulas', itemId: 'desu-copula', objectiveId: 'obj-f03-particulas-nucleares', kind: 'kana', modality: 'production', prompt: 'Escribe en hiragana la cópula cortés «es / está» (desu)', contextEs: 'ここは えき [ ]。 (Aquí es la estación).' }
    ]
  },
  {
    id: 'lesson-n5-01-cortesia',
    unitId: 'unit-n5-01-comunicacion-inicial',
    subunitId: 'part-n5-01-1-cortesia-y-aula',
    stage: 'N5',
    code: 'N5·01·A',
    title: 'Cortesía cotidiana y supervivencia conversacional',
    subtitle: 'Afirmar, agradecer, disculparse y pedir que repitan algo',
    goal: 'Comprender y escribir はい, ありがとう, すみません, おねがいします y もういちど en intercambios reales.',
    realUse: 'Permite mantener una interacción educada desde el primer encuentro y pedir aclaraciones sin cambiar al español.',
    editorialRefs: ['F09.1', 'F09.3', 'N5.01.1'],
    coverId: 'thematic.batch.n5.communication.courtesy',
    coverAlt: 'Lámina tipográfica de expresiones de cortesía はい, ありがとう, すみません, おねがいします',
    coverCaption: 'Expresiones esenciales de cortesía e interacción: ありがとう, すみません, おねがいします.',
    coverTone: 'accent',
    prerequisiteLessonIds: ['lesson-f03-particulas'],
    taughtToolkitSummary: 'Base F01–F03 + expresiones completas de cortesía N5.',
    unlocksSummary: 'Desbloquea N5·01·B (Presentación personal: わたし, なまえ, がくせい, せんせい, にほんご).',
    itemIds: ['hai', 'arigatou', 'sumimasen', 'onegaishimasu', 'mou-ichido'],
    objectiveIds: ['obj-n5-01-cortesia'],
    tasks: [
      { id: 't-n501a-hai-meaning', lessonId: 'lesson-n5-01-cortesia', itemId: 'hai', objectiveId: 'obj-n5-01-cortesia', kind: 'meaning', modality: 'reading', prompt: 'Escribe el significado en español', contextJp: 'はい、ここは えきです。' },
      { id: 't-n501a-arigatou-meaning', lessonId: 'lesson-n5-01-cortesia', itemId: 'arigatou', objectiveId: 'obj-n5-01-cortesia', kind: 'meaning', modality: 'reading', prompt: 'Escribe el significado en español', contextJp: 'ありがとう。' },
      { id: 't-n501a-sumimasen-meaning', lessonId: 'lesson-n5-01-cortesia', itemId: 'sumimasen', objectiveId: 'obj-n5-01-cortesia', kind: 'meaning', modality: 'reading', prompt: 'Escribe el significado en español', contextJp: 'すみません、ここは えきですか。' },
      { id: 't-n501a-onegaishimasu-meaning', lessonId: 'lesson-n5-01-cortesia', itemId: 'onegaishimasu', objectiveId: 'obj-n5-01-cortesia', kind: 'meaning', modality: 'reading', prompt: 'Escribe el significado en español', contextJp: 'おねがいします。' },
      { id: 't-n501a-mouichido-meaning', lessonId: 'lesson-n5-01-cortesia', itemId: 'mou-ichido', objectiveId: 'obj-n5-01-cortesia', kind: 'meaning', modality: 'reading', prompt: 'Escribe el significado en español', contextJp: 'もういちど おねがいします。' },
      { id: 't-n501a-arigatou-kana', lessonId: 'lesson-n5-01-cortesia', itemId: 'arigatou', objectiveId: 'obj-n5-01-cortesia', kind: 'kana', modality: 'production', prompt: 'Escribe la expresión en hiragana («gracias»)', contextEs: 'Recuerda la う final que alarga la o: arigatou.' },
      { id: 't-n501a-hai-kana', lessonId: 'lesson-n5-01-cortesia', itemId: 'hai', objectiveId: 'obj-n5-01-cortesia', kind: 'kana', modality: 'production', prompt: 'Escribe la expresión en hiragana («sí»)', contextEs: 'はい、ここは えきです。' },
      { id: 't-n501a-sumimasen-kana', lessonId: 'lesson-n5-01-cortesia', itemId: 'sumimasen', objectiveId: 'obj-n5-01-cortesia', kind: 'kana', modality: 'production', prompt: 'Escribe la expresión en hiragana («disculpe»)', contextEs: 'すみません、ここは えきですか。' },
      { id: 't-n501a-mouichido-kana', lessonId: 'lesson-n5-01-cortesia', itemId: 'mou-ichido', objectiveId: 'obj-n5-01-cortesia', kind: 'kana', modality: 'production', prompt: 'Escribe la expresión en hiragana («otra vez / una vez más»)', contextEs: 'もういちど おねがいします。' },
      { id: 't-n501a-onegaishimasu-kana', lessonId: 'lesson-n5-01-cortesia', itemId: 'onegaishimasu', objectiveId: 'obj-n5-01-cortesia', kind: 'kana', modality: 'production', prompt: 'Escribe la expresión en hiragana («por favor»)', contextEs: 'もういちど おねがいします。' }
    ]
  },
  {
    id: 'lesson-n5-01-presentacion',
    unitId: 'unit-n5-01-comunicacion-inicial',
    subunitId: 'part-n5-01-2-presentacion-personal',
    stage: 'N5',
    code: 'N5·01·B',
    title: 'Presentación personal y roles (わたし・なまえ・がくせい・せんせい・にほんご)',
    subtitle: 'Decir quién eres, preguntar el nombre y nombrar el idioma japonés',
    goal: 'Producir e interpretar わたし, なまえ, がくせい, せんせい y にほんご en presentaciones reales.',
    realUse: 'Permite presentarte («わたしは がくせいです»), escribir tu nombre («なまえを かく») y hablar del idioma japonés («にほんご»).',
    editorialRefs: ['N5.01.1', 'N5.01.2', 'F12.1'],
    coverId: 'thematic.batch.n5.communication.identity',
    coverAlt: 'Lámina tipográfica de identidad personal: わたし, がくせい, せんせい, にほんご',
    coverCaption: 'Identidad y estudio en N5: わたし (yo), がくせい (estudiante), せんせい (profesor), にほんご (idioma japonés).',
    coverTone: 'info',
    prerequisiteLessonIds: ['lesson-n5-01-cortesia'],
    taughtToolkitSummary: 'Une el esquema [A は B です] de F03 con tu identidad personal y Kanji N5 informativos (私, 学生, 先生, 日本語).',
    unlocksSummary: 'Desbloquea N5·02·A (Demostrativos これ・それ・あれ, preguntas con どこ y sustantivos みず, ほん).',
    itemIds: ['namae', 'watashi', 'gakusei', 'sensei', 'nihongo'],
    objectiveIds: ['obj-n5-01-presentacion'],
    tasks: [
      { id: 't-n501b-watashi-meaning', lessonId: 'lesson-n5-01-presentacion', itemId: 'watashi', objectiveId: 'obj-n5-01-presentacion', kind: 'meaning', modality: 'reading', prompt: 'Escribe el significado en español', contextJp: 'わたしは がくせいです。' },
      { id: 't-n501b-namae-meaning', lessonId: 'lesson-n5-01-presentacion', itemId: 'namae', objectiveId: 'obj-n5-01-presentacion', kind: 'meaning', modality: 'reading', prompt: 'Escribe el significado en español', contextJp: 'なまえを かく。' },
      { id: 't-n501b-gakusei-meaning', lessonId: 'lesson-n5-01-presentacion', itemId: 'gakusei', objectiveId: 'obj-n5-01-presentacion', kind: 'meaning', modality: 'reading', prompt: 'Escribe el significado en español', contextJp: 'わたしは がくせいです。' },
      { id: 't-n501b-sensei-meaning', lessonId: 'lesson-n5-01-presentacion', itemId: 'sensei', objectiveId: 'obj-n5-01-presentacion', kind: 'meaning', modality: 'reading', prompt: 'Escribe el significado en español', contextJp: 'せんせいの こえを きく。' },
      { id: 't-n501b-nihongo-meaning', lessonId: 'lesson-n5-01-presentacion', itemId: 'nihongo', objectiveId: 'obj-n5-01-presentacion', kind: 'meaning', modality: 'reading', prompt: 'Escribe el significado en español', contextJp: 'にほんごを かく。' },
      { id: 't-n501b-gakusei-kana', lessonId: 'lesson-n5-01-presentacion', itemId: 'gakusei', objectiveId: 'obj-n5-01-presentacion', kind: 'kana', modality: 'production', prompt: 'Escribe la palabra en hiragana («estudiante»)', contextEs: 'わたしは がくせいです。' },
      { id: 't-n501b-watashi-kana', lessonId: 'lesson-n5-01-presentacion', itemId: 'watashi', objectiveId: 'obj-n5-01-presentacion', kind: 'kana', modality: 'production', prompt: 'Escribe el pronombre en hiragana («yo»)', contextEs: 'わたしは がくせいです。' },
      { id: 't-n501b-namae-kana', lessonId: 'lesson-n5-01-presentacion', itemId: 'namae', objectiveId: 'obj-n5-01-presentacion', kind: 'kana', modality: 'production', prompt: 'Escribe la palabra en hiragana («nombre»)', contextEs: 'なまえを かく。' },
      { id: 't-n501b-sensei-kana', lessonId: 'lesson-n5-01-presentacion', itemId: 'sensei', objectiveId: 'obj-n5-01-presentacion', kind: 'kana', modality: 'production', prompt: 'Escribe la palabra en hiragana («profesor»)', contextEs: 'せんせいの こえを きく。' },
      { id: 't-n501b-nihongo-kana', lessonId: 'lesson-n5-01-presentacion', itemId: 'nihongo', objectiveId: 'obj-n5-01-presentacion', kind: 'kana', modality: 'production', prompt: 'Escribe la palabra en hiragana («idioma japonés»)', contextEs: 'にほんごを かく。' }
    ]
  },
  {
    id: 'lesson-n5-02-nominal',
    unitId: 'unit-n5-02-oracion-nominal',
    subunitId: 'part-n5-02-1-demostrativos-y-objetos',
    stage: 'N5',
    code: 'N5·02·A',
    title: 'Demostrativos, objetos cercanos y ubicación (これ・それ・あれ・どこ)',
    subtitle: 'Identificar objetos cotidianos (ほん, みず) y preguntar dónde está un lugar',
    goal: 'Distinguir これ, それ y あれ, pedir objetos cotidianos y formular preguntas con どこ.',
    realUse: 'Permite señalar objetos («これは ほんです»), pedir agua («みずを おねがいします») y preguntar «¿dónde está la estación?» («えきは どこですか»).',
    editorialRefs: ['N5.02.1', 'N5.02.3', 'N5.03.2'],
    coverId: 'thematic.batch.n5.nominal.lexicon',
    coverAlt: 'Lámina tipográfica de demostrativos これ それ あれ どこ junto a ほん y みず',
    coverCaption: 'Demostrativos y referentes cotidianos N5: これ (esto), それ (eso), あれ (aquello), どこ (dónde), ほん (libro), みず (agua).',
    coverTone: 'success',
    prerequisiteLessonIds: ['lesson-n5-01-presentacion'],
    taughtToolkitSummary: 'Sistema completo こ・そ・あ・ど + sustantivos con Kanji N5 (水, 本).',
    unlocksSummary: 'Desbloquea N5·03·A (Tiempo, verbos en forma cortés 〜ます y peticiones con ください).',
    itemIds: ['kore', 'sore', 'are', 'doko', 'mizu', 'hon'],
    objectiveIds: ['obj-n5-02-nominal'],
    tasks: [
      { id: 't-n502a-kore-meaning', lessonId: 'lesson-n5-02-nominal', itemId: 'kore', objectiveId: 'obj-n5-02-nominal', kind: 'meaning', modality: 'reading', prompt: 'Escribe el significado en español', contextJp: 'これは ほんです。' },
      { id: 't-n502a-sore-meaning', lessonId: 'lesson-n5-02-nominal', itemId: 'sore', objectiveId: 'obj-n5-02-nominal', kind: 'meaning', modality: 'reading', prompt: 'Escribe el significado en español', contextJp: 'それは みずです。' },
      { id: 't-n502a-are-meaning', lessonId: 'lesson-n5-02-nominal', itemId: 'are', objectiveId: 'obj-n5-02-nominal', kind: 'meaning', modality: 'reading', prompt: 'Escribe el significado en español', contextJp: 'あれは えきです。' },
      { id: 't-n502a-doko-meaning', lessonId: 'lesson-n5-02-nominal', itemId: 'doko', objectiveId: 'obj-n5-02-nominal', kind: 'meaning', modality: 'reading', prompt: 'Escribe el significado en español', contextJp: 'えきは どこですか。' },
      { id: 't-n502a-mizu-meaning', lessonId: 'lesson-n5-02-nominal', itemId: 'mizu', objectiveId: 'obj-n5-02-nominal', kind: 'meaning', modality: 'reading', prompt: 'Escribe el significado en español', contextJp: 'みずを おねがいします。' },
      { id: 't-n502a-hon-meaning', lessonId: 'lesson-n5-02-nominal', itemId: 'hon', objectiveId: 'obj-n5-02-nominal', kind: 'meaning', modality: 'reading', prompt: 'Escribe el significado en español', contextJp: 'にほんごの ほんです。' },
      { id: 't-n502a-kore-kana', lessonId: 'lesson-n5-02-nominal', itemId: 'kore', objectiveId: 'obj-n5-02-nominal', kind: 'kana', modality: 'production', prompt: 'Escribe el demostrativo en hiragana («esto»)', contextEs: 'これは ほんです。' },
      { id: 't-n502a-mizu-kana', lessonId: 'lesson-n5-02-nominal', itemId: 'mizu', objectiveId: 'obj-n5-02-nominal', kind: 'kana', modality: 'production', prompt: 'Escribe la palabra en hiragana («agua»)', contextEs: 'みずを おねがいします。' },
      { id: 't-n502a-sore-kana', lessonId: 'lesson-n5-02-nominal', itemId: 'sore', objectiveId: 'obj-n5-02-nominal', kind: 'kana', modality: 'production', prompt: 'Escribe el demostrativo en hiragana («eso»)', contextEs: 'それは みずです。' },
      { id: 't-n502a-doko-kana', lessonId: 'lesson-n5-02-nominal', itemId: 'doko', objectiveId: 'obj-n5-02-nominal', kind: 'kana', modality: 'production', prompt: 'Escribe la palabra interrogativa en hiragana («dónde»)', contextEs: 'えきは どこですか。' },
      { id: 't-n502a-hon-kana', lessonId: 'lesson-n5-02-nominal', itemId: 'hon', objectiveId: 'obj-n5-02-nominal', kind: 'kana', modality: 'production', prompt: 'Escribe la palabra en hiragana («libro»)', contextEs: 'にほんごの ほんです。' },
      { id: 't-n502a-are-kana', lessonId: 'lesson-n5-02-nominal', itemId: 'are', objectiveId: 'obj-n5-02-nominal', kind: 'kana', modality: 'production', prompt: 'Escribe el demostrativo en hiragana («aquello»)', contextEs: 'あれは えきです。' }
    ]
  },
  {
    id: 'lesson-n5-03-acciones',
    unitId: 'unit-n5-03-tiempo-y-acciones',
    subunitId: 'part-n5-03-1-agenda-y-verbos-masu',
    stage: 'N5',
    code: 'N5·03·A',
    title: 'Agenda diaria, verbos en 〜ます y peticiones con ください',
    subtitle: 'Hablar de hoy (きょう), ir (いきます), comer (たべます), ver (みます) y pedir con ください',
    goal: 'Dominar la flexión cortés 〜ます y realizar pedidos completos en tiendas y restaurantes.',
    realUse: 'Permite decir qué haces hoy («きょうは えきへ いきます») y pedir en un local («すみません、みずを ください»).',
    editorialRefs: ['N5.05.1', 'N5.06.1', 'N5.07.1'],
    coverId: 'thematic.ud.n5.d06.daily-routine-time',
    coverAlt: 'Lámina tipográfica N5 de tiempo y acciones: きょう, いきます, たべます, みます, ください',
    coverCaption: 'Verbos corteses en 〜ます y uso real de ください.',
    coverTone: 'warning',
    prerequisiteLessonIds: ['lesson-n5-02-nominal'],
    taughtToolkitSummary: 'Conecta いく (F02) con su forma cortés いきます y añade 今日, 食, 見.',
    unlocksSummary: 'Completa el núcleo N5 y desbloquea N4·01·A (Deseos en 〜たい, causas con 〜ので y secuencia 〜てから).',
    itemIds: ['kyou', 'ikimasu', 'tabemasu', 'mimasu', 'kudasai'],
    objectiveIds: ['obj-n5-03-acciones-masu'],
    tasks: [
      { id: 't-n503-kyou-meaning', lessonId: 'lesson-n5-03-acciones', itemId: 'kyou', objectiveId: 'obj-n5-03-acciones-masu', kind: 'meaning', modality: 'reading', prompt: 'Escribe el significado en español', contextJp: 'きょうは えきへ いきます。' },
      { id: 't-n503-ikimasu-meaning', lessonId: 'lesson-n5-03-acciones', itemId: 'ikimasu', objectiveId: 'obj-n5-03-acciones-masu', kind: 'meaning', modality: 'reading', prompt: 'Escribe el significado en español', contextJp: 'きょう、えきへ いきます。' },
      { id: 't-n503-tabemasu-meaning', lessonId: 'lesson-n5-03-acciones', itemId: 'tabemasu', objectiveId: 'obj-n5-03-acciones-masu', kind: 'meaning', modality: 'reading', prompt: 'Escribe el significado en español', contextJp: 'いえで たべます。' },
      { id: 't-n503-mimasu-meaning', lessonId: 'lesson-n5-03-acciones', itemId: 'mimasu', objectiveId: 'obj-n5-03-acciones-masu', kind: 'meaning', modality: 'reading', prompt: 'Escribe el significado en español', contextJp: 'にほんごの ほんを みます。' },
      { id: 't-n503-kudasai-meaning', lessonId: 'lesson-n5-03-acciones', itemId: 'kudasai', objectiveId: 'obj-n5-03-acciones-masu', kind: 'meaning', modality: 'reading', prompt: 'Escribe el significado en español', contextJp: 'すみません、みずを ください。' },
      { id: 't-n503-kyou-kana', lessonId: 'lesson-n5-03-acciones', itemId: 'kyou', objectiveId: 'obj-n5-03-acciones-masu', kind: 'kana', modality: 'production', prompt: 'Escribe en hiragana «hoy» (con ょ pequeño y う larga: kyou)', contextEs: 'きょうは えきへ いきます。' },
      { id: 't-n503-ikimasu-kana', lessonId: 'lesson-n5-03-acciones', itemId: 'ikimasu', objectiveId: 'obj-n5-03-acciones-masu', kind: 'kana', modality: 'production', prompt: 'Escribe en hiragana «ir» en forma cortés (ikimasu)', contextEs: 'De いく → いきます.' },
      { id: 't-n503-tabemasu-kana', lessonId: 'lesson-n5-03-acciones', itemId: 'tabemasu', objectiveId: 'obj-n5-03-acciones-masu', kind: 'kana', modality: 'production', prompt: 'Escribe en hiragana «comer» en forma cortés (tabemasu)', contextEs: 'いえで たべます。' },
      { id: 't-n503-mimasu-kana', lessonId: 'lesson-n5-03-acciones', itemId: 'mimasu', objectiveId: 'obj-n5-03-acciones-masu', kind: 'kana', modality: 'production', prompt: 'Escribe en hiragana «ver / mirar» en forma cortés (mimasu)', contextEs: 'にほんごの ほんを みます。' },
      { id: 't-n503-kudasai-kana', lessonId: 'lesson-n5-03-acciones', itemId: 'kudasai', objectiveId: 'obj-n5-03-acciones-masu', kind: 'kana', modality: 'production', prompt: 'Escribe en hiragana «deme / por favor» (kudasai)', contextEs: 'みずを ください。' }
    ]
  },
  {
    id: 'lesson-n4-01-planes',
    unitId: 'unit-n4-01-planes-y-razones',
    subunitId: 'part-n4-01-1-deseos-y-secuencia',
    stage: 'N4',
    code: 'N4·01·A',
    title: 'Deseos (〜たい), causas suaves (〜ので), secuencia (〜てから) y reservas',
    subtitle: 'Expresar qué quieres hacer, por qué y en qué orden',
    goal: 'Construir deseos propios a partir de la raíz de 〜ます (いきたい), explicar causas corteses con ので y ordenar acciones con てから.',
    realUse: 'Permite explicar planes y motivos con naturalidad («いきたいです», «こえを きいてから かきます», «よやくを おねがいします»).',
    editorialRefs: ['N4.01.1', 'N4.03.2', 'N4.05.1'],
    coverId: 'thematic.ud.n5.d11.invites-reasons',
    coverAlt: 'Lámina tipográfica N4: いきたい, ので, てから, よやく',
    coverCaption: 'Gramática funcional N4: deseos con -たい, causa suave con ので y secuencia con -てから.',
    coverTone: 'accent',
    prerequisiteLessonIds: ['lesson-n5-03-acciones'],
    taughtToolkitSummary: 'Toma la raíz いき- de いきます (N5·03) y la convierte en el adjetivo en -い いきたい.',
    unlocksSummary: 'Desbloquea N4·02·A (Citas de opinión con とおもいます, adjetivos en -な como べんり y transporte en でんしゃ).',
    itemIds: ['ikitai', 'node', 'tekara', 'yoyaku'],
    objectiveIds: ['obj-n4-01-deseos-y-razones'],
    tasks: [
      { id: 't-n401-ikitai-meaning', lessonId: 'lesson-n4-01-planes', itemId: 'ikitai', objectiveId: 'obj-n4-01-deseos-y-razones', kind: 'meaning', modality: 'reading', prompt: 'Escribe el significado en español', contextJp: 'きょう、えきへ いきたいです。' },
      { id: 't-n401-node-meaning', lessonId: 'lesson-n4-01-planes', itemId: 'node', objectiveId: 'obj-n4-01-deseos-y-razones', kind: 'meaning', modality: 'reading', prompt: 'Escribe el significado del conector causal', contextJp: 'にほんごが すきなので、かきます。' },
      { id: 't-n401-tekara-meaning', lessonId: 'lesson-n4-01-planes', itemId: 'tekara', objectiveId: 'obj-n4-01-deseos-y-razones', kind: 'meaning', modality: 'reading', prompt: 'Escribe el significado de la estructura temporal', contextJp: 'こえを きいてから、かきます。' },
      { id: 't-n401-yoyaku-meaning', lessonId: 'lesson-n4-01-planes', itemId: 'yoyaku', objectiveId: 'obj-n4-01-deseos-y-razones', kind: 'meaning', modality: 'reading', prompt: 'Escribe el significado en español', contextJp: 'よやくを おねがいします。' },
      { id: 't-n401-ikitai-kana', lessonId: 'lesson-n4-01-planes', itemId: 'ikitai', objectiveId: 'obj-n4-01-deseos-y-razones', kind: 'kana', modality: 'production', prompt: 'Escribe en hiragana «querer ir» (ikitai)', contextEs: 'Raíz いき + たい.' },
      { id: 't-n401-node-kana', lessonId: 'lesson-n4-01-planes', itemId: 'node', objectiveId: 'obj-n4-01-deseos-y-razones', kind: 'kana', modality: 'production', prompt: 'Escribe en hiragana el conector causal «porque / dado que» (node)', contextEs: 'Causa suave y cortés.' },
      { id: 't-n401-tekara-kana', lessonId: 'lesson-n4-01-planes', itemId: 'tekara', objectiveId: 'obj-n4-01-deseos-y-razones', kind: 'kana', modality: 'production', prompt: 'Escribe en hiragana «después de» (tekara)', contextEs: 'きいてから かきます。' },
      { id: 't-n401-yoyaku-kana', lessonId: 'lesson-n4-01-planes', itemId: 'yoyaku', objectiveId: 'obj-n4-01-deseos-y-razones', kind: 'kana', modality: 'production', prompt: 'Escribe en hiragana «reserva» (yoyaku)', contextEs: 'よやくを おねがいします。' }
    ]
  },
  {
    id: 'lesson-n4-02-opinion',
    unitId: 'unit-n4-02-opinion-y-forma-corta',
    subunitId: 'part-n4-02-1-citas-y-pensamiento',
    stage: 'N4',
    code: 'N4·02·A',
    title: 'Opiniones con とおもいます, adjetivos en -な (べんり) y desplazamientos (でんしゃ)',
    subtitle: 'Cómo usar la forma corta dentro de oraciones compuestas y contrastar adjetivos -い vs -な',
    goal: 'Expresar opiniones con とおもいます, contrastar べんりな えき con あおい いえ y usar でんしゃ y まにあいます.',
    realUse: 'Permite dar tu opinión («おおきいと おもいます») y desenvolverte en el transporte japonés («でんしゃに まにあいます»).',
    editorialRefs: ['N4.06.1', 'N4.08.1'],
    coverId: 'thematic.ud.n5.d07.movement-stations',
    coverAlt: 'Lámina tipográfica N4: とおもいます, でんしゃ, べんり, まにあいます',
    coverCaption: 'Subordinación con とおもいます y contraste entre adjetivos en -い y adjetivos en -な.',
    coverTone: 'info',
    prerequisiteLessonIds: ['lesson-n4-01-planes'],
    taughtToolkitSummary: 'Reutiliza las formas cortas de F01/F02 (あおい, おおきい, いく) delante de とおもいます.',
    unlocksSummary: 'Desbloquea N3·01·A (Coordinación de planes, verificación かくにん y conectores intermedios).',
    itemIds: ['to-omoimasu', 'densha', 'benri', 'maniaimasu'],
    objectiveIds: ['obj-n4-02-opinion-y-transporte'],
    tasks: [
      { id: 't-n402-omoimasu-meaning', lessonId: 'lesson-n4-02-opinion', itemId: 'to-omoimasu', objectiveId: 'obj-n4-02-opinion-y-transporte', kind: 'meaning', modality: 'reading', prompt: 'Escribe el significado en español', contextJp: 'おおきいと おもいます。' },
      { id: 't-n402-densha-meaning', lessonId: 'lesson-n4-02-opinion', itemId: 'densha', objectiveId: 'obj-n4-02-opinion-y-transporte', kind: 'meaning', modality: 'reading', prompt: 'Escribe el significado en español', contextJp: 'でんしゃで えきへ いきます。' },
      { id: 't-n402-benri-meaning', lessonId: 'lesson-n4-02-opinion', itemId: 'benri', objectiveId: 'obj-n4-02-opinion-y-transporte', kind: 'meaning', modality: 'reading', prompt: 'Escribe el significado del adjetivo en -な', contextJp: 'ここは べんりな えきです。' },
      { id: 't-n402-maniaimasu-meaning', lessonId: 'lesson-n4-02-opinion', itemId: 'maniaimasu', objectiveId: 'obj-n4-02-opinion-y-transporte', kind: 'meaning', modality: 'reading', prompt: 'Escribe el significado del verbo en español', contextJp: 'でんしゃに まにあいます。' },
      { id: 't-n402-omoimasu-kana', lessonId: 'lesson-n4-02-opinion', itemId: 'to-omoimasu', objectiveId: 'obj-n4-02-opinion-y-transporte', kind: 'kana', modality: 'production', prompt: 'Escribe en hiragana «creo que / pienso que» (toomoimasu)', contextEs: 'Partícula と + おもいます.' },
      { id: 't-n402-densha-kana', lessonId: 'lesson-n4-02-opinion', itemId: 'densha', objectiveId: 'obj-n4-02-opinion-y-transporte', kind: 'kana', modality: 'production', prompt: 'Escribe en hiragana «tren» (densha)', contextEs: 'でんしゃで えきへ いきます。' },
      { id: 't-n402-benri-kana', lessonId: 'lesson-n4-02-opinion', itemId: 'benri', objectiveId: 'obj-n4-02-opinion-y-transporte', kind: 'kana', modality: 'production', prompt: 'Escribe en hiragana «práctico / conveniente» (benri)', contextEs: 'Adjetivo en -な: べんりな えき.' },
      { id: 't-n402-maniaimasu-kana', lessonId: 'lesson-n4-02-opinion', itemId: 'maniaimasu', objectiveId: 'obj-n4-02-opinion-y-transporte', kind: 'kana', modality: 'production', prompt: 'Escribe en hiragana «llegar a tiempo» (maniaimasu)', contextEs: 'でんしゃに まにあいます。' }
    ]
  },
  {
    id: 'lesson-n3-01-coordinacion',
    unitId: 'unit-n3-01-coordinacion-y-registro',
    subunitId: 'part-n3-01-1-matices-y-conectores',
    stage: 'N3',
    code: 'N3·01·A',
    title: 'Coordinación cotidiana, verificación (かくにん・よてい) y conectores N3 (おかげで・にかんして)',
    subtitle: 'Puente al japonés autónomo: confirmar agendas, agradecer causas favorables y precisar temas',
    goal: 'Dominar かくにん (confirmación), よてい (plan previsto), おかげで (gracias a) y にかんして (con respecto a).',
    realUse: 'Permite gestionar planes de trabajo o viaje y distinguir el registro oral del escrito.',
    editorialRefs: ['N3.01.1', 'N3.04.1', 'N3.07.2'],
    coverId: 'thematic.ud.n5.d12.comparison-reading',
    coverAlt: 'Lámina tipográfica N3: かくにん, よてい, おかげで, にかんして',
    coverCaption: 'Léxico y conectores nucleares N3: 確認 (かくにん), 予定 (よてい), おかげで, に関して.',
    coverTone: 'success',
    prerequisiteLessonIds: ['lesson-n4-02-opinion'],
    taughtToolkitSummary: 'Conecta よやく (N4) con よてい y かくにん, y amplía las partículas con にかんして y おかげで.',
    unlocksSummary: 'Desbloquea N2·01·A (Argumentación, verbos compuestos con -なおす e inferencia lógica).',
    itemIds: ['kakunin', 'yotei', 'okagede', 'nikanshite'],
    objectiveIds: ['obj-n3-01-coordinacion'],
    tasks: [
      { id: 't-n301-kakunin-meaning', lessonId: 'lesson-n3-01-coordinacion', itemId: 'kakunin', objectiveId: 'obj-n3-01-coordinacion', kind: 'meaning', modality: 'reading', prompt: 'Escribe el significado en español', contextJp: 'よやくを かくにんします。' },
      { id: 't-n301-yotei-meaning', lessonId: 'lesson-n3-01-coordinacion', itemId: 'yotei', objectiveId: 'obj-n3-01-coordinacion', kind: 'meaning', modality: 'reading', prompt: 'Escribe el significado en español', contextJp: 'きょうの よていを かくにんします。' },
      { id: 't-n301-okagede-meaning', lessonId: 'lesson-n3-01-coordinacion', itemId: 'okagede', objectiveId: 'obj-n3-01-coordinacion', kind: 'meaning', modality: 'reading', prompt: 'Escribe el significado del conector en español', contextJp: 'せんせいの おかげで、わかります。' },
      { id: 't-n301-nikanshite-meaning', lessonId: 'lesson-n3-01-coordinacion', itemId: 'nikanshite', objectiveId: 'obj-n3-01-coordinacion', kind: 'meaning', modality: 'reading', prompt: 'Escribe el significado en español', contextJp: 'よていに かんして ききます。' },
      { id: 't-n301-kakunin-kana', lessonId: 'lesson-n3-01-coordinacion', itemId: 'kakunin', objectiveId: 'obj-n3-01-coordinacion', kind: 'kana', modality: 'production', prompt: 'Escribe en hiragana «confirmación / verificación» (kakunin)', contextEs: '確認 (かくにん).' },
      { id: 't-n301-yotei-kana', lessonId: 'lesson-n3-01-coordinacion', itemId: 'yotei', objectiveId: 'obj-n3-01-coordinacion', kind: 'kana', modality: 'production', prompt: 'Escribe en hiragana «plan / agenda prevista» (yotei)', contextEs: '予定 (よてい).' },
      { id: 't-n301-okagede-kana', lessonId: 'lesson-n3-01-coordinacion', itemId: 'okagede', objectiveId: 'obj-n3-01-coordinacion', kind: 'kana', modality: 'production', prompt: 'Escribe en hiragana «gracias a» (okagede)', contextEs: 'Causa favorable: せんせいの おかげで.' },
      { id: 't-n301-nikanshite-kana', lessonId: 'lesson-n3-01-coordinacion', itemId: 'nikanshite', objectiveId: 'obj-n3-01-coordinacion', kind: 'kana', modality: 'production', prompt: 'Escribe en hiragana «con respecto a» (nikanshite)', contextEs: 'に関して (にかんして).' }
    ]
  },
  {
    id: 'lesson-n2-01-inferencia',
    unitId: 'unit-n2-01-argumentacion-e-inferencia',
    subunitId: 'part-n2-01-1-inferencia-y-compuestos',
    stage: 'N2',
    code: 'N2·01·A',
    title: 'Argumentación, verbos compuestos (みなおす), inferencia (にちがいない) e inevitabilidad (ざるをえない)',
    subtitle: 'Japonés profesional y periodístico: revisar planes, deducir con certeza y expresar impacto (えいきょう)',
    goal: 'Producir e interpretar みなおす, にちがいない, ざるをえない y えいきょう.',
    realUse: 'Permite comprender noticias sobre transporte o economía y argumentar decisiones en entornos profesionales.',
    editorialRefs: ['N2.01.1', 'N2.03.1', 'N2.06.2'],
    coverId: 'thematic.ud.n5.d09.te-form',
    coverAlt: 'Lámina tipográfica N2: 見直す (みなおす), に違いない, ざるを得ない, 影響 (えいきょう)',
    coverCaption: 'Estructuras y léxico nuclear N2: 見直す, に違いない, ざるを得ない, 影響.',
    coverTone: 'warning',
    prerequisiteLessonIds: ['lesson-n3-01-coordinacion'],
    taughtToolkitSummary: 'Expande みます (N5) al compuesto みなおす (revisar) y eleva とおもう (N4) a la certeza lógica にちがいない.',
    unlocksSummary: 'Desbloquea N1·01·A (Síntesis crítica, registro editorial y precisión léxica superior).',
    itemIds: ['minaosu', 'nichigainai', 'zaruwoenai', 'eikyou'],
    objectiveIds: ['obj-n2-01-inferencia'],
    tasks: [
      { id: 't-n201-minaosu-meaning', lessonId: 'lesson-n2-01-inferencia', itemId: 'minaosu', objectiveId: 'obj-n2-01-inferencia', kind: 'meaning', modality: 'reading', prompt: 'Escribe el significado del verbo compuesto en español', contextJp: 'きょうの よていを みなおします。' },
      { id: 't-n201-nichigainai-meaning', lessonId: 'lesson-n2-01-inferencia', itemId: 'nichigainai', objectiveId: 'obj-n2-01-inferencia', kind: 'meaning', modality: 'reading', prompt: 'Escribe el significado de la inferencia en español', contextJp: 'ここは べんりにちがいない。' },
      { id: 't-n201-zaruwoenai-meaning', lessonId: 'lesson-n2-01-inferencia', itemId: 'zaruwoenai', objectiveId: 'obj-n2-01-inferencia', kind: 'meaning', modality: 'reading', prompt: 'Escribe el significado en español', contextJp: 'よていを みなおさざるをえない。' },
      { id: 't-n201-eikyou-meaning', lessonId: 'lesson-n2-01-inferencia', itemId: 'eikyou', objectiveId: 'obj-n2-01-inferencia', kind: 'meaning', modality: 'reading', prompt: 'Escribe el significado en español', contextJp: 'でんしゃに えいきょうが あります。' },
      { id: 't-n201-minaosu-kana', lessonId: 'lesson-n2-01-inferencia', itemId: 'minaosu', objectiveId: 'obj-n2-01-inferencia', kind: 'kana', modality: 'production', prompt: 'Escribe en hiragana «revisar / replantear» (minaosu)', contextEs: '見直す (み + なおす).' },
      { id: 't-n201-nichigainai-kana', lessonId: 'lesson-n2-01-inferencia', itemId: 'nichigainai', objectiveId: 'obj-n2-01-inferencia', kind: 'kana', modality: 'production', prompt: 'Escribe en hiragana «sin duda / seguro que» (nichigainai)', contextEs: 'に違いない.' },
      { id: 't-n201-zaruwoenai-kana', lessonId: 'lesson-n2-01-inferencia', itemId: 'zaruwoenai', objectiveId: 'obj-n2-01-inferencia', kind: 'kana', modality: 'production', prompt: 'Escribe en hiragana «no tener más remedio que» (zaruwoenai)', contextEs: 'ざるを得ない (usa を).' },
      { id: 't-n201-eikyou-kana', lessonId: 'lesson-n2-01-inferencia', itemId: 'eikyou', objectiveId: 'obj-n2-01-inferencia', kind: 'kana', modality: 'production', prompt: 'Escribe en hiragana «influencia / impacto» (eikyou)', contextEs: '影響 (えいきょう).' }
    ]
  },
  {
    id: 'lesson-n1-01-editorial',
    unitId: 'unit-n1-01-sintesis-y-registro-editorial',
    subunitId: 'part-n1-01-1-precision-y-estructuras-n1',
    stage: 'N1',
    code: 'N1·01·A',
    title: 'Síntesis crítica y registro editorial N1 (こんきょ・だきょう・よぎなくされる・きわまりない)',
    subtitle: 'Precisión léxica superior, argumentación con evidencia y estructuras de prensa y ensayo',
    goal: 'Dominar こんきょ (fundamento), だきょう (concesión), よぎなくされる (verse forzado a) y きわまりない (en grado sumo).',
    realUse: 'Permite leer y producir textos de nivel editorial, jurídico, académico y profesional avanzado.',
    editorialRefs: ['N1.01.1', 'N1.04.1', 'N1.08.1'],
    coverId: 'thematic.ud.n5.d08.coordination-nature',
    coverAlt: 'Lámina tipográfica N1: 根拠 (こんきょ), 妥協 (だきょう), 余儀なくされる, 極まりない',
    coverCaption: 'Dominio superior N1: 根拠 (evidencia), 妥協 (concesión), 余儀なくされる y 極まりない.',
    coverTone: 'accent',
    prerequisiteLessonIds: ['lesson-n2-01-inferencia'],
    taughtToolkitSummary: 'Culmina la cadena de razonamiento y obligación desde F01 hasta N1.',
    unlocksSummary: 'Completa el recorrido troncal interactivo F → N5 → N4 → N3 → N2 → N1.',
    itemIds: ['konkyo', 'dakyou', 'yoginakusareru', 'kiwamarinai'],
    objectiveIds: ['obj-n1-01-editorial'],
    tasks: [
      { id: 't-n101-konkyo-meaning', lessonId: 'lesson-n1-01-editorial', itemId: 'konkyo', objectiveId: 'obj-n1-01-editorial', kind: 'meaning', modality: 'reading', prompt: 'Escribe el significado en español', contextJp: 'たしかな こんきょを かくにんします。' },
      { id: 't-n101-dakyou-meaning', lessonId: 'lesson-n1-01-editorial', itemId: 'dakyou', objectiveId: 'obj-n1-01-editorial', kind: 'meaning', modality: 'reading', prompt: 'Escribe el significado en español', contextJp: 'だきょうせずに みなおします。' },
      { id: 't-n101-yoginaku-meaning', lessonId: 'lesson-n1-01-editorial', itemId: 'yoginakusareru', objectiveId: 'obj-n1-01-editorial', kind: 'meaning', modality: 'reading', prompt: 'Escribe el significado de la estructura N1 en español', contextJp: 'よていの へんこうを よぎなくされる。' },
      { id: 't-n101-kiwamarinai-meaning', lessonId: 'lesson-n1-01-editorial', itemId: 'kiwamarinai', objectiveId: 'obj-n1-01-editorial', kind: 'meaning', modality: 'reading', prompt: 'Escribe el significado en español', contextJp: 'きけんきわまりない。' },
      { id: 't-n101-konkyo-kana', lessonId: 'lesson-n1-01-editorial', itemId: 'konkyo', objectiveId: 'obj-n1-01-editorial', kind: 'kana', modality: 'production', prompt: 'Escribe en hiragana «fundamento / evidencia» (konkyo)', contextEs: '根拠 (こんきょ).' },
      { id: 't-n101-dakyou-kana', lessonId: 'lesson-n1-01-editorial', itemId: 'dakyou', objectiveId: 'obj-n1-01-editorial', kind: 'kana', modality: 'production', prompt: 'Escribe en hiragana «compromiso / concesión» (dakyou)', contextEs: '妥協 (だきょう).' },
      { id: 't-n101-yoginaku-kana', lessonId: 'lesson-n1-01-editorial', itemId: 'yoginakusareru', objectiveId: 'obj-n1-01-editorial', kind: 'kana', modality: 'production', prompt: 'Escribe en hiragana «verse forzado a» (yoginakusareru)', contextEs: '余儀なくされる.' },
      { id: 't-n101-kiwamarinai-kana', lessonId: 'lesson-n1-01-editorial', itemId: 'kiwamarinai', objectiveId: 'obj-n1-01-editorial', kind: 'kana', modality: 'production', prompt: 'Escribe en hiragana «extremadamente / sin límite» (kiwamarinai)', contextEs: '極まりない.' }
    ]
  }
];

export const baseCatalogLessons: Lesson[] = RAW_BASE_LESSONS.map((lesson) => ({
  ...lesson,
  ready: true,
  batchId:
    lesson.stage === 'Fundamentos' || lesson.stage === 'N5'
      ? 'lote-2-base-f-n5'
      : 'lote-6-base-n4-n1'
}));

// `ITEMS_BY_ID` se declara más abajo con hoist o mediante un Map compartido antes de construir tareas.
const ITEM_STAGE_FROM_INDEX = new Map<string, StageId>();
const LESSON_STAGE_FROM_INDEX = new Map<string, StageId>();
for (const stage of ALL_STAGES) {
  for (const id of CATALOG_STAGE_INDEX.itemIdsByStage[stage] ?? []) {
    ITEM_STAGE_FROM_INDEX.set(id, stage);
  }
  for (const id of CATALOG_STAGE_INDEX.lessonIdsByStage[stage] ?? []) {
    LESSON_STAGE_FROM_INDEX.set(id, stage);
  }
}
for (const baseItem of baseCatalogItems) {
  ITEM_STAGE_FROM_INDEX.set(baseItem.id, baseItem.stage ?? 'Fundamentos');
}
for (const baseLesson of baseCatalogLessons) {
  LESSON_STAGE_FROM_INDEX.set(baseLesson.id, baseLesson.stage);
}

const FUNDAMENTOS_LESSON_COVER_MAP: Record<string, string> = {
  'lesson-f01-kana-hira-s-t': 'thematic.batch.hiragana.s-row',
  'lesson-f01-kana-hira-t': 'thematic.batch.hiragana.t-row',
  'lesson-f01-kana-hira-n': 'thematic.batch.hiragana.n-row',
  'lesson-f01-kana-hira-h': 'thematic.batch.hiragana.h-row',
  'lesson-f01-kana-hira-m': 'thematic.batch.hiragana.m-row',
  'lesson-f01-kana-hira-r': 'thematic.batch.hiragana.r-row',
  'lesson-f01-kana-hira-y-w-n': 'thematic.batch.hiragana.y-row',
  'lesson-f03-kana-hira-g': 'thematic.batch.hiragana.g-row',
  'lesson-f03-kana-hira-z': 'thematic.batch.hiragana.z-row',
  'lesson-f03-kana-hira-d': 'thematic.batch.hiragana.d-row',
  'lesson-f03-kana-hira-b': 'thematic.batch.hiragana.b-row',
  'lesson-f03-kana-hira-p': 'thematic.batch.hiragana.p-row',
  'lesson-f04-kana-hira-yoon-1': 'thematic.batch.yoon.f06-1',
  'lesson-f04-kana-hira-yoon-2': 'thematic.batch.yoon.f06-2',
  'lesson-f04-kana-hira-yoon-3': 'thematic.batch.yoon.f06-3',
  'lesson-f04-kana-hira-yoon-4': 'thematic.batch.yoon.f06-4',
  'lesson-f04-kana-hira-yoon-5': 'thematic.batch.yoon.f06-5',
  'lesson-f04-kana-hira-yoon-6': 'thematic.batch.yoon.f06-6',
  'lesson-f02-kana-kata-vocales': 'thematic.batch.katakana.vowels-row',
  'lesson-f02-kana-kata-k': 'thematic.batch.katakana.k-row',
  'lesson-f02-kana-kata-s': 'thematic.batch.katakana.s-row',
  'lesson-f02-kana-kata-t': 'thematic.batch.katakana.t-row',
  'lesson-f02-kana-kata-n': 'thematic.batch.katakana.n-row',
  'lesson-f02-kana-kata-h': 'thematic.batch.katakana.h-row',
  'lesson-f02-kana-kata-m': 'thematic.batch.katakana.m-row',
  'lesson-f02-kana-kata-r': 'thematic.batch.katakana.r-row',
  'lesson-f02-kana-kata-y-w-n': 'thematic.batch.katakana.w-n-row',
  'lesson-f03-kana-kata-g': 'thematic.batch.katakana.k-application',
  'lesson-f03-kana-kata-z': 'thematic.batch.katakana.z-row',
  'lesson-f03-kana-kata-d': 'thematic.batch.katakana.t-application',
  'lesson-f03-kana-kata-b': 'thematic.batch.katakana.h-application',
  'lesson-f03-kana-kata-p': 'thematic.batch.katakana.y-row',
  'lesson-f04-kana-kata-yoon-1': 'thematic.batch.katakana.yoon-1',
  'lesson-f04-kana-kata-yoon-2': 'thematic.batch.katakana.yoon-2',
  'lesson-f04-kana-kata-yoon-3': 'thematic.batch.katakana.yoon-3',
  'lesson-f04-kana-kata-yoon-4': 'thematic.batch.katakana.yoon-4',
  'lesson-f04-kana-kata-yoon-5': 'thematic.batch.katakana.yoon-5',
  'lesson-f04-kana-kata-yoon-6': 'thematic.batch.katakana.yoon-6',
  'lesson-f05-numeros-1-5': 'thematic.batch.fund.f05-numeros-1-5',
  'lesson-f05-numeros-6-10': 'thematic.batch.fund.f05-numeros-6-10',
  'lesson-f06-contadores-tsu': 'thematic.batch.fund.f06-contadores-tsu',
  'lesson-f07-katakana-viaje': 'thematic.batch.fund.f07-katakana-viaje',
  'lesson-f08-vocales-largas-sokuon': 'thematic.batch.fund.f08-vocales-largas-sokuon',
  'lesson-f09-saludos-diarios': 'thematic.batch.fund.f09-saludos-diarios',
  'lesson-f10-dialogos-casos-fundamentos': 'thematic.batch.fund.f10-dialogos-casos',
  'lesson-f01-tres-escrituras': 'thematic.batch.fund.f01-tres-escrituras',
  'lesson-f04-contraste-katakana': 'thematic.batch.fund.f04-contraste-katakana',
  'lesson-f13-katakana-extendido': 'thematic.batch.fund.f13-katakana-extendido',
  'lesson-f11-puntuacion-ortografia': 'thematic.batch.fund.f11-puntuacion',
  'lesson-f12-homofonia-particulas': 'thematic.batch.fund.f12-homofonia',
  'lesson-f15-kanji-estructura-rendaku': 'thematic.batch.fund.f15-kanji-estructura',
  'lesson-f16-lecturas-okurigana': 'thematic.batch.fund.f16-lecturas-okurigana',
  'lesson-f17-compuestos-rendaku': 'thematic.batch.fund.f17-compuestos-rendaku',
  'lesson-f08-fonologia-ensordecimiento-r-n': 'thematic.batch.fund.f08-fonologia',
  'lesson-f10-acento-tonal-pares': 'thematic.batch.fund.f10-acento-tonal',
  'lesson-f14-romanizacion-ime': 'thematic.batch.fund.f14-romanizacion-ime',
  'lesson-f18-orden-diccionario-busqueda': 'thematic.batch.fund.f18-orden-diccionario',
  'lesson-f19-trazos-y-disposicion': 'thematic.batch.fund.f19-trazos-disposicion',
  'lesson-f20-prosodia-y-variacion': 'thematic.batch.fund.f20-prosodia-variacion'
};

const GENERATED_UNIT_COVER_MAP: Record<string, string> = {
  'Fundamentos:kana-hira-basico': 'thematic.ud.fund.hiragana.s',
  'Fundamentos:kana-hira-dakuten-yoon': 'thematic.ud.fund.hiragana.dakuten-yoon',
  'Fundamentos:kana-kata-basico': 'thematic.ud.fund.katakana.vowels',
  'Fundamentos:kana-kata-dakuten-yoon': 'thematic.ud.fund.katakana.w-n',
  'Fundamentos:lote-6-gramatica-y-uso': 'thematic.ud.fund.lote-6',
  'Fundamentos:ortografia-fonologia-referencia': 'thematic.ud.fund.gramatica-avanzada',
  'Fundamentos:dialogos-y-casos': 'thematic.ud.fund.dialogos-casos'
};

const GENERATED_BATCH_LESSONS: Lesson[] = [];

function buildGeneratedLesson(raw: RawGeneratedLesson, idx: number): Lesson {
  const objectiveId = `obj-gen-${raw.id}`;
  const tasks: Task[] = raw.itemIds.flatMap((itemId): Task[] => {
    const item = ITEMS_BY_ID.get(itemId);
    const isKana =
      item?.kind === 'vowel' ||
      item?.kind === 'k' ||
      item?.kind === 'katakana' ||
      Boolean(item?.kanaCategory);
    if (isKana) {
      return [
        {
          id: `t-${raw.id}-${itemId}-romaji`,
          lessonId: raw.id,
          itemId,
          objectiveId,
          kind: 'romaji',
          modality: 'reading',
          prompt: 'Escribe la lectura en romaji'
        },
        {
          id: `t-${raw.id}-${itemId}-kana`,
          lessonId: raw.id,
          itemId,
          objectiveId,
          kind: 'kana',
          modality: 'listening',
          prompt: 'Escucha y escribe el carácter en kana'
        }
      ];
    }
    return [
      {
        id: `t-${raw.id}-${itemId}-meaning`,
        lessonId: raw.id,
        itemId,
        objectiveId,
        kind: 'meaning',
        modality: 'reading',
        prompt: 'Escribe el significado en español'
      },
      {
        id: `t-${raw.id}-${itemId}-kana`,
        lessonId: raw.id,
        itemId,
        objectiveId,
        kind: 'kana',
        modality: 'production',
        prompt: 'Escribe la lectura o palabra en japonés (kana)'
      }
    ];
  });

  return {
    id: raw.id,
    unitId: `unit-gen-${raw.stage}-${raw.batchId}`,
    subunitId: `part-gen-${raw.id}`,
    stage: raw.stage,
    code: `${raw.chapterId}·G${String(idx + 1).padStart(3, '0')}`,
    title: raw.title,
    subtitle: raw.summary,
    goal: raw.summary,
    realUse: raw.summary,
    editorialRefs: Array.from(new Set([raw.chapterId, ...(raw.editorialRefs ?? [])])),
    coverId: FUNDAMENTOS_LESSON_COVER_MAP[raw.id] ?? 'thematic.demo.vowels',
    coverAlt: raw.title,
    coverCaption: raw.summary,
    coverTone: 'accent' as const,
    prerequisiteLessonIds: raw.prerequisites,
    taughtToolkitSummary: raw.summary,
    unlocksSummary: raw.summary,
    itemIds: raw.itemIds,
    objectiveIds: [objectiveId],
    tasks,
    ready: raw.ready,
    batchId: raw.batchId
  };
}

const STAGE_SORT_ORDER: Record<StageId, number> = {
  Fundamentos: 0,
  N5: 1,
  N4: 2,
  N3: 3,
  N2: 4,
  N1: 5
};

function lessonTrackWeight(lesson: Lesson): number {
  const b = lesson.batchId ?? '';
  if (b === 'lote-2-base-f-n5' || b === 'lote-6-base-n4-n1') return 0;
  if (b === 'lote-1-kana') return 1;
  if (b === 'lote-6-gramatica-y-uso') return 2;
  if (b === 'lote-3-nf01' || (b === 'lote-5-nf02-kanji1000' && lesson.id.startsWith('lesson-nf02-'))) {
    return 3;
  }
  return 4;
}

export const allCatalogLessons: Lesson[] = [
  ...baseCatalogLessons,
  ...GENERATED_BATCH_LESSONS
].sort((a, b) => {
  const stageDiff = STAGE_SORT_ORDER[a.stage] - STAGE_SORT_ORDER[b.stage];
  if (stageDiff !== 0) return stageDiff;
  return lessonTrackWeight(a) - lessonTrackWeight(b);
});

// Parte 2.2: La app solo programa lecciones ready
export const lessons: Lesson[] = allCatalogLessons.filter(
  (lesson) => lesson.ready !== false
);

export const didacticUnits: DidacticUnit[] = [
  {
    id: 'unit-f01-vocales',
    code: 'U01 · Fundamentos',
    stage: 'Fundamentos',
    title: 'Vocales japonesas y palabras 100 % vocálicas (contraste あお vs あおい)',
    summary: 'Domina las cinco moras vocálicas あ・い・う・え・お y aplícalas de inmediato en palabras reales construidas exclusivamente con esas 5 letras, entendiendo por qué あお es sustantivo y あおい es adjetivo en -い.',
    realUseGoal: 'Leer y escribir sin ayuda las 5 vocales, distinguir あお (el color azul) de あおい (azul, adjetivo -い) e いえ (casa) de いいえ (no), y formar «あおい いえ» (casa azul).',
    editorialRefs: ['F.01.1', 'F.01.2', 'F.02.1', 'F.05.2', 'F.07.1'],
    coverId: 'thematic.ud.fund.hiragana.vocales',
    coverAlt: 'Unidad 1: Vocales japonesas あ い う え お y palabras 100 % vocálicas',
    coverCaption: 'De las cinco vocales puras a tus primeras palabras y combinaciones reales sin signos desconocidos.',
    coverTone: 'accent',
    parts: [
      {
        id: 'part-f01-1-sonidos-vocalicos',
        unitId: 'unit-f01-vocales',
        code: 'Parte 1.1 · F01·A',
        title: 'Moras vocálicas あ・い・う・え・お',
        summary: 'Sonido puro, trazo KanjiVG y reconocimiento auditivo y escrito de las cinco vocales.',
        editorialRefs: ['F.01.1', 'F.01.2', 'F.02.1', 'F.03.1'],
        coverId: 'thematic.demo.vowels',
        coverAlt: 'Cinco vocales en hiragana あ い う え お',
        coverCaption: 'Lectura, audio y escritura de あ・い・う・え・お.',
        coverTone: 'accent',
        itemIds: ['a', 'i', 'u', 'e', 'o'],
        objectiveIds: ['obj-f01-vocales-lectura', 'obj-f01-vocales-escucha', 'obj-f01-vocales-teclado'],
        lessonId: 'lesson-f01-vocales'
      },
      {
        id: 'part-f01-2-palabras-vocalicas',
        unitId: 'unit-f01-vocales',
        code: 'Parte 1.2 · F01·B',
        title: 'Palabras 100 % vocálicas (あお・あおい・いえ・いいえ・うえ・あい)',
        summary: 'Diferencia estructural entre あお (sustantivo) y あおい (adjetivo -い), vocal larga en いいえ y frases 100 % decodificables.',
        editorialRefs: ['F.02.1', 'F.02.3', 'F.05.2', 'F.07.1'],
        coverId: 'thematic.demo.vowel-words',
        coverAlt: 'Lámina tipográfica D8: あお, あおい, いえ, いいえ, うえ, あい',
        coverCaption: 'Cero material no enseñado: todo construido solo con あ・い・う・え・お.',
        coverTone: 'info',
        itemIds: ['ao', 'aoi', 'ie', 'iie', 'ue', 'ai'],
        objectiveIds: ['obj-f01-palabras-vocalicas'],
        lessonId: 'lesson-f01-palabras'
      }
    ]
  },
  {
    id: 'unit-f02-fila-k',
    code: 'U02 · Fundamentos',
    stage: 'Fundamentos',
    title: 'Fila K en hiragana y primeros lugares, verbos y adjetivos',
    summary: 'Incorpora か・き・く・け・こ y multiplica tus combinaciones usando solo las 10 letras aprendidas (えき, ここ, いく, かく, きく, こえ, あき, おおきい).',
    realUseGoal: 'Escribir la serie K y construir combinaciones como «あおい えき» (estación azul), «おおきい いえ» (casa grande) y «こえ、きく» (escuchar la voz).',
    editorialRefs: ['F.02.2', 'F.03.2', 'F.05.2', 'N5.07.1'],
    coverId: 'thematic.ud.fund.hiragana.k-y-aplicacion',
    coverAlt: 'Unidad 2: Fila K か き く け こ y vocabulario de estación y acciones',
    coverCaption: 'Con diez caracteres de hiragana ya lees y escribes verbos, lugares y adjetivos.',
    coverTone: 'success',
    parts: [
      {
        id: 'part-f02-1-sonidos-k',
        unitId: 'unit-f02-fila-k',
        code: 'Parte 2.1 · F02·A',
        title: 'Moras de la fila K (か・き・く・け・こ)',
        summary: 'Lectura, trazo y entrada por teclado de la serie K.',
        editorialRefs: ['F.02.2', 'F.03.2'],
        coverId: 'thematic.demo.k-row',
        coverAlt: 'Kana de la fila K: か き く け こ',
        coverCaption: 'Dominio visual y de teclado de か・き・く・け・こ.',
        coverTone: 'success',
        itemIds: ['ka', 'ki', 'ku', 'ke', 'ko'],
        objectiveIds: ['obj-f02-fila-k-lectura'],
        lessonId: 'lesson-f02-fila-k'
      },
      {
        id: 'part-f02-2-palabras-k',
        unitId: 'unit-f02-fila-k',
        code: 'Parte 2.2 · F02·B',
        title: 'Lugares, verbos en -く y adjetivo おおきい (えき・ここ・いく・かく・きく)',
        summary: 'Sustantivos, verbos en forma de diccionario y el adjetivo おおきい con ejemplos 100 % de F01+F02.',
        editorialRefs: ['F.02.2', 'F.05.2', 'N5.07.1'],
        coverId: 'thematic.demo.k-words',
        coverAlt: 'Estación えき y acciones いく, かく, きく',
        coverCaption: 'Aplicación en palabras reales sin letras desconocidas.',
        coverTone: 'warning',
        itemIds: ['eki', 'koko', 'iku', 'kaku', 'kiku', 'koe', 'aki', 'ookii'],
        objectiveIds: ['obj-f02-palabras-k'],
        lessonId: 'lesson-f02-palabras-k'
      }
    ]
  },
  {
    id: 'unit-f03-particulas-y-puente',
    code: 'U03 · Fundamentos',
    stage: 'Fundamentos',
    title: 'Arquitectura de la oración: partículas は・を・へ・の y cópula です',
    summary: 'Descubre cómo el japonés marca el tema (は), el objeto directo (を), la dirección (へ) y la conexión entre sustantivos (の) sobre las palabras que ya dominas.',
    realUseGoal: 'Pasar de palabras sueltas a oraciones completas como «えきへ いく», «こえを きく», «いえの うえ» y «ここは えきです».',
    editorialRefs: ['F.12.1', 'F.12.2', 'F.12.3'],
    coverId: 'thematic.ud.fund.particulas',
    coverAlt: 'Unidad 3: Partículas nucleares は を へ の y cópula です',
    coverCaption: 'El pegamento lógico del japonés explicado sobre tu propio vocabulario.',
    coverTone: 'accent',
    parts: [
      {
        id: 'part-f03-1-particulas-nucleares',
        unitId: 'unit-f03-particulas-y-puente',
        code: 'Parte 3.1 · F03·A',
        title: 'Partículas は [wa]・を [o]・へ [e]・の [no] y cópula です',
        summary: 'Por qué は se lee «wa», を se lee «o» y へ se lee «e», y cómo arman tus primeras frases.',
        editorialRefs: ['F.12.1', 'F.12.2', 'F.12.3'],
        coverId: 'thematic.batch.f12.f12-1',
        coverAlt: 'Lámina de partículas は を へ の です',
        coverCaption: 'Puente gramatical entre Fundamentos y N5.',
        coverTone: 'accent',
        itemIds: ['wa-particle', 'wo-particle', 'he-particle', 'no-particle', 'desu-copula'],
        objectiveIds: ['obj-f03-particulas-nucleares'],
        lessonId: 'lesson-f03-particulas'
      }
    ]
  },
  {
    id: 'unit-n5-01-comunicacion-inicial',
    code: 'U04 · N5 Inicial',
    stage: 'N5',
    title: 'Cortesía cotidiana y presentación personal N5',
    summary: 'Expresiones indispensables de cortesía, peticiones en el aula y vocabulario de identidad personal con exposición de Kanji reales.',
    realUseGoal: 'Agradecer, disculparte, pedir que repitan en japonés y presentarte diciendo quién eres.',
    editorialRefs: ['F09.1', 'F09.3', 'N5.01.1', 'N5.01.2'],
    coverId: 'thematic.ud.n5.communication',
    coverAlt: 'Unidad 4: Saludos, cortesía y presentación personal en japonés',
    coverCaption: 'Comunicación real desde la primera conversación en japonés.',
    coverTone: 'accent',
    parts: [
      {
        id: 'part-n5-01-1-cortesia-y-aula',
        unitId: 'unit-n5-01-comunicacion-inicial',
        code: 'Parte 4.1 · N5·01·A',
        title: 'Cortesía y peticiones (はい・ありがとう・すみません・おねがいします)',
        summary: 'Intercambios corteses y control de la conversación con もういちど y おねがいします.',
        editorialRefs: ['F09.1', 'F09.3'],
        coverId: 'thematic.batch.n5.communication.courtesy',
        coverAlt: 'Cortesía cotidiana: ありがとう y すみません',
        coverCaption: 'Frases completas para agradecer, pedir permiso y solicitar repetición.',
        coverTone: 'accent',
        itemIds: ['hai', 'arigatou', 'sumimasen', 'onegaishimasu', 'mou-ichido'],
        objectiveIds: ['obj-n5-01-cortesia'],
        lessonId: 'lesson-n5-01-cortesia'
      },
      {
        id: 'part-n5-01-2-presentacion-personal',
        unitId: 'unit-n5-01-comunicacion-inicial',
        code: 'Parte 4.2 · N5·01·B',
        title: 'Identidad y presentación (わたし・なまえ・がくせい・せんせい・にほんご)',
        summary: 'Pronombre personal, roles académicos y el nombre del idioma (にほんご).',
        editorialRefs: ['N5.01.1', 'N5.01.2', 'F12.1'],
        coverId: 'thematic.batch.n5.communication.identity',
        coverAlt: 'Presentación con わたし, がくせい y せんせい',
        coverCaption: 'Vocabulario nuclear para presentarte y hablar de tu estudio de japonés.',
        coverTone: 'info',
        itemIds: ['namae', 'watashi', 'gakusei', 'sensei', 'nihongo'],
        objectiveIds: ['obj-n5-01-presentacion'],
        lessonId: 'lesson-n5-01-presentacion'
      }
    ]
  },
  {
    id: 'unit-n5-02-oracion-nominal',
    code: 'U05 · N5 Nominal',
    stage: 'N5',
    title: 'Demostrativos (これ・それ・あれ), objetos cotidianos y preguntas con どこ',
    summary: 'Señala objetos según su cercanía, pide cosas básicas (みず, ほん) y pregunta ubicaciones con どこ.',
    realUseGoal: 'Preguntar qué es un objeto o dónde está un lugar usando demostrativos reales.',
    editorialRefs: ['N5.02.1', 'N5.02.3', 'N5.03.2'],
    coverId: 'thematic.ud.n5.nominal.identity',
    coverAlt: 'Unidad 5: Demostrativos これ それ あれ y objetos cotidianos',
    coverCaption: 'Señalar objetos reales y orientarse preguntando どこ (dónde).',
    coverTone: 'success',
    parts: [
      {
        id: 'part-n5-02-1-demostrativos-y-objetos',
        unitId: 'unit-n5-02-oracion-nominal',
        code: 'Parte 5.1 · N5·02·A',
        title: 'Esto, eso, aquello, dónde y referentes básicos (これ・それ・あれ・どこ・みず・ほん)',
        summary: 'Sistema こ・そ・あ・ど y primeros sustantivos con Kanji N5 (水, 本).',
        editorialRefs: ['N5.02.1', 'N5.02.3', 'N5.03.2'],
        coverId: 'thematic.batch.n5.nominal.lexicon',
        coverAlt: 'Demostrativos これ それ あれ con ほん y みず',
        coverCaption: 'Uso práctico en mostrador, aula y estación.',
        coverTone: 'success',
        itemIds: ['kore', 'sore', 'are', 'doko', 'mizu', 'hon'],
        objectiveIds: ['obj-n5-02-nominal'],
        lessonId: 'lesson-n5-02-nominal'
      }
    ]
  },
  {
    id: 'unit-n5-03-tiempo-y-acciones',
    code: 'U06 · N5 Verbal',
    stage: 'N5',
    title: 'Tiempo, verbos corteses en 〜ます y peticiones directas con ください',
    summary: 'Transforma verbos a su forma cortés (いきます, たべます, みます), sitúa acciones en el día de hoy (きょう) y realiza pedidos con ください.',
    realUseGoal: 'Expresar tu rutina diaria con cortesía y pedir comida o bebida en cualquier local de Japón.',
    editorialRefs: ['N5.05.1', 'N5.06.1', 'N5.07.1'],
    coverId: 'thematic.ud.n5.d06.daily-routine-time',
    coverAlt: 'Unidad 6: Rutina diaria, verbos en -masu y peticiones con kudasai',
    coverCaption: 'Puente verbal de N5: de いく a いきます, たべます, みます y ください.',
    coverTone: 'warning',
    parts: [
      {
        id: 'part-n5-03-1-agenda-y-verbos-masu',
        unitId: 'unit-n5-03-tiempo-y-acciones',
        code: 'Parte 6.1 · N5·03·A',
        title: 'Hoy y acciones corteses (きょう・いきます・たべます・みます・ください)',
        summary: 'Cómo pasar de la forma de diccionario a 〜ます y pedir objetos con を ください.',
        editorialRefs: ['N5.05.1', 'N5.06.1', 'N5.07.1'],
        coverId: 'thematic.ud.n5.d06.daily-routine-time',
        coverAlt: 'Lámina de verbos N5 en -masu',
        coverCaption: 'Acciones reales con Kanji N5: 今日, 行, 食, 見.',
        coverTone: 'warning',
        itemIds: ['kyou', 'ikimasu', 'tabemasu', 'mimasu', 'kudasai'],
        objectiveIds: ['obj-n5-03-acciones-masu'],
        lessonId: 'lesson-n5-03-acciones'
      }
    ]
  },
  {
    id: 'unit-n4-01-planes-y-razones',
    code: 'U07 · N4 Planes',
    stage: 'N4',
    title: 'Deseos (〜たい), causas corteses (〜ので), secuencia (〜てから) y reservas',
    summary: 'Expresa lo que deseas hacer convirtiendo el verbo en adjetivo -い (-たい), explica razones con suavidad (ので) y encadena acciones en orden (てから).',
    realUseGoal: 'Explicar tus planes, justificar un motivo con educación y gestionar una reserva (よやく).',
    editorialRefs: ['N4.01.1', 'N4.03.2', 'N4.05.1'],
    coverId: 'thematic.ud.n5.d11.invites-reasons',
    coverAlt: 'Unidad 7 N4: Deseos con -tai, causas con node y secuencia con -tekara',
    coverCaption: 'Expansión oracional N4: unir deseos, razones y secuencias temporales.',
    coverTone: 'accent',
    parts: [
      {
        id: 'part-n4-01-1-deseos-y-secuencia',
        unitId: 'unit-n4-01-planes-y-razones',
        code: 'Parte 7.1 · N4·01·A',
        title: 'Deseos, motivos y orden (いきたい・ので・てから・よやく)',
        summary: 'Conexión directa entre la raíz de いきます y el deseo いきたい.',
        editorialRefs: ['N4.01.1', 'N4.03.2', 'N4.05.1'],
        coverId: 'thematic.ud.n5.d11.invites-reasons',
        coverAlt: 'Lámina N4 de deseos y razones',
        coverCaption: 'Gramática conectiva N4 con Kanji de reserva (予約).',
        coverTone: 'accent',
        itemIds: ['ikitai', 'node', 'tekara', 'yoyaku'],
        objectiveIds: ['obj-n4-01-deseos-y-razones'],
        lessonId: 'lesson-n4-01-planes'
      }
    ]
  },
  {
    id: 'unit-n4-02-opinion-y-forma-corta',
    code: 'U08 · N4 Opinión',
    stage: 'N4',
    title: 'Citas de opinión (とおもいます), adjetivos en -な (べんり) y transporte (でんしゃ)',
    summary: 'Usa las formas cortas que aprendiste en Fundamentos dentro de subordinadas con とおもいます y contrasta los adjetivos en -い con los adjetivos en -な.',
    realUseGoal: 'Dar opiniones fundamentadas y moverte en tren llegando a tiempo (でんしゃに まにあいます).',
    editorialRefs: ['N4.06.1', 'N4.08.1'],
    coverId: 'thematic.ud.n5.d07.movement-stations',
    coverAlt: 'Unidad 8 N4: Opiniones con to omoimasu, tren densha y adjetivos -na',
    coverCaption: 'Por qué las formas de diccionario de F01/F02 desbloquean la subordinación en N4.',
    coverTone: 'info',
    parts: [
      {
        id: 'part-n4-02-1-citas-y-pensamiento',
        unitId: 'unit-n4-02-opinion-y-forma-corta',
        code: 'Parte 8.1 · N4·02·A',
        title: 'Pensamiento y movilidad (とおもいます・でんしゃ・べんり・まにあいます)',
        summary: 'Contraste entre あおい いえ (adj. -い) y べんりな えき (adj. -な).',
        editorialRefs: ['N4.06.1', 'N4.08.1'],
        coverId: 'thematic.ud.n5.d07.movement-stations',
        coverAlt: 'Lámina N4 de opinión y transporte',
        coverCaption: 'Subordinación y desplazamientos reales en N4.',
        coverTone: 'info',
        itemIds: ['to-omoimasu', 'densha', 'benri', 'maniaimasu'],
        objectiveIds: ['obj-n4-02-opinion-y-transporte'],
        lessonId: 'lesson-n4-02-opinion'
      }
    ]
  },
  {
    id: 'unit-n3-01-coordinacion-y-registro',
    code: 'U09 · N3 Intermedio',
    stage: 'N3',
    title: 'Coordinación de agendas (よてい・かくにん) y conectores de matiz (おかげで・にかんして)',
    summary: 'Domina el vocabulario sino-japonés de verificación y planificación junto con conectores que distinguen causas positivas y temas formales.',
    realUseGoal: 'Confirmar planes (よていを かくにんします), expresar gratitud por resultados (おかげで) e introducir asuntos formales (にかんして).',
    editorialRefs: ['N3.01.1', 'N3.04.1', 'N3.07.2'],
    coverId: 'thematic.ud.n5.d12.comparison-reading',
    coverAlt: 'Unidad 9 N3: Confirmación kakunin, planes yotei y conectores okagede / ni kanshite',
    coverCaption: 'Transición al japonés autónomo N3: compuestos de 2 kanji y conectores de registro.',
    coverTone: 'success',
    parts: [
      {
        id: 'part-n3-01-1-matices-y-conectores',
        unitId: 'unit-n3-01-coordinacion-y-registro',
        code: 'Parte 9.1 · N3·01·A',
        title: 'Verificación y matiz (かくにん・よてい・おかげで・にかんして)',
        summary: 'Compuestos 確認 y 予定 y diferencia entre おかげで (positivo) y せいで (negativo).',
        editorialRefs: ['N3.01.1', 'N3.04.1', 'N3.07.2'],
        coverId: 'thematic.ud.n5.d12.comparison-reading',
        coverAlt: 'Lámina N3 de coordinación y registro',
        coverCaption: 'Puente intermedio N3 hacia textos reales y ámbito laboral.',
        coverTone: 'success',
        itemIds: ['kakunin', 'yotei', 'okagede', 'nikanshite'],
        objectiveIds: ['obj-n3-01-coordinacion'],
        lessonId: 'lesson-n3-01-coordinacion'
      }
    ]
  },
  {
    id: 'unit-n2-01-argumentacion-e-inferencia',
    code: 'U10 · N2 Avanzado',
    stage: 'N2',
    title: 'Revisión crítica (みなおす), inferencia firme (にちがいない) e inevitabilidad (ざるをえない)',
    summary: 'Conecta verbos compuestos productivos con estructuras de certeza lógica, obligación circunstancial y vocabulario de noticias (えいきょう).',
    realUseGoal: 'Comprender avisos complejos, argumentar por qué hay que replantear un plan y expresar certezas con precisión N2.',
    editorialRefs: ['N2.01.1', 'N2.03.1', 'N2.06.2'],
    coverId: 'thematic.ud.n5.d09.te-form',
    coverAlt: 'Unidad 10 N2: minaosu, ni chigainai, zaru wo enai, eikyou',
    coverCaption: 'Dominio argumentativo y periodístico de nivel N2.',
    coverTone: 'warning',
    parts: [
      {
        id: 'part-n2-01-1-inferencia-y-compuestos',
        unitId: 'unit-n2-01-argumentacion-e-inferencia',
        code: 'Parte 10.1 · N2·01·A',
        title: 'Inferencia, compuestos e impacto (みなおす・にちがいない・ざるをえない・えいきょう)',
        summary: 'Cómo 見直す nace de 見る (N5) y cómo ざるを得ない expresa inevitabilidad formal.',
        editorialRefs: ['N2.01.1', 'N2.03.1', 'N2.06.2'],
        coverId: 'thematic.ud.n5.d09.te-form',
        coverAlt: 'Lámina N2 de inferencia y verbos compuestos',
        coverCaption: 'Japonés profesional y de prensa N2.',
        coverTone: 'warning',
        itemIds: ['minaosu', 'nichigainai', 'zaruwoenai', 'eikyou'],
        objectiveIds: ['obj-n2-01-inferencia'],
        lessonId: 'lesson-n2-01-inferencia'
      }
    ]
  },
  {
    id: 'unit-n1-01-sintesis-y-registro-editorial',
    code: 'U11 · N1 Superior',
    stage: 'N1',
    title: 'Registro editorial, evidencia (こんきょ), negociación (だきょう) y estructuras N1',
    summary: 'Alcanza el registro culto y editorial del japonés con léxico de argumentación rigurosa y construcciones formales de prensa y ensayo.',
    realUseGoal: 'Analizar y producir discursos complejos con precisión léxica de nivel N1.',
    editorialRefs: ['N1.01.1', 'N1.04.1', 'N1.08.1'],
    coverId: 'thematic.ud.n5.d08.coordination-nature',
    coverAlt: 'Unidad 11 N1: konkyo, dakyou, yoginaku sareru, kiwamarinai',
    coverCaption: 'Cierre de la arquitectura F → N1: precisión léxica y sintaxis editorial.',
    coverTone: 'accent',
    parts: [
      {
        id: 'part-n1-01-1-precision-y-estructuras-n1',
        unitId: 'unit-n1-01-sintesis-y-registro-editorial',
        code: 'Parte 11.1 · N1·01·A',
        title: 'Evidencia y sintaxis culta (こんきょ・だきょう・よぎなくされる・きわまりない)',
        summary: 'Contraste entre りゆう (N4) y こんきょ (N1), y entre ざるをえない (N2) y をよぎなくされる (N1).',
        editorialRefs: ['N1.01.1', 'N1.04.1', 'N1.08.1'],
        coverId: 'thematic.ud.n5.d08.coordination-nature',
        coverAlt: 'Lámina N1 de registro editorial y síntesis',
        coverCaption: 'Cúspide del grafo curricular Shirube (N1).',
        coverTone: 'accent',
        itemIds: ['konkyo', 'dakyou', 'yoginakusareru', 'kiwamarinai'],
        objectiveIds: ['obj-n1-01-editorial'],
        lessonId: 'lesson-n1-01-editorial'
      }
    ]
  }
];

// Añadir unidades didácticas agrupadas por nivel y sub-bloque temático para cubrir todas las lecciones generadas
const GENERATED_UNIT_TITLES: Record<string, string> = {
  'Fundamentos:kana-hira-basico': 'Silabario Hiragana básico completo (filas S, T, N, H, M, R, Y, W y ん)',
  'Fundamentos:kana-hira-dakuten-yoon': 'Hiragana sonorizado (dakuten / handakuten) y sílabas contraídas (yōon)',
  'Fundamentos:kana-kata-basico': 'Silabario Katakana básico completo (46 moras gojūon de ア a ン)',
  'Fundamentos:kana-kata-dakuten-yoon': 'Katakana sonorizado (dakuten / handakuten) y combinaciones yōon',
  'Fundamentos:lote-6-gramatica-y-uso': 'Números (1–10), contadores (-tsu), préstamos en katakana, vocales largas/sokuon y saludos',
  'Fundamentos:ortografia-fonologia-referencia': 'Tres escrituras, fonología, acento tonal, katakana extendido, IME y diccionarios (F.01–F.20)',
  'Fundamentos:dialogos-y-casos': 'Diálogos iniciales y casos de lectura contextual (Fundamentos)',
  'N5:lote-6-gramatica-y-uso': 'Gramática, partículas, existencia, adjetivos, conjugaciones (-masu/-te), tiempo y diálogos N5',
  'N5:dialogos-y-casos': 'Lectura comprensiva de avisos, horarios y casos cotidianos (N5)',
  'N5:lote-3-nf01': 'Vocabulario frecuente N5 (corpus JMdict nf01 · bloques 01–36)',
  'N5:lote-4-kanji-500': 'Kanji frecuentes N5 (rango 1–200 de KANJIDIC2)',
  'N4:lote-6-gramatica-y-uso': 'Gramática N4: experiencias, condicionales, potencial, favores, pasiva/causativa y diálogos de reserva',
  'N4:dialogos-y-casos': 'Comprensión lectora, condicionales, citas y resolución de reservas (N4)',
  'N4:lote-3-nf01': 'Vocabulario frecuente N4 (corpus JMdict nf01 · bloques 37–71)',
  'N4:lote-4-kanji-500': 'Kanji frecuentes N4 (rango 201–500 de KANJIDIC2)',
  'N3:lote-6-gramatica-y-uso': 'Gramática N3: apariencia, contraste (のに), normas, juicio (べきだ・はずだ), causa y diálogos laborales',
  'N3:dialogos-y-casos': 'Comprensión de comunicados internos, avisos de servicio y coordinación (N3)',
  'N3:nf02-vocab': 'Vocabulario frecuente N3 (corpus JMdict nf02 · bloques 01–36)',
  'N3:kanji-501-750': 'Kanji frecuentes N3 (rango 501–750 de KANJIDIC2)',
  'N2:lote-6-gramatica-y-uso': 'Gramática N2: reserva argumentativa, riesgo (かねない), conectores formales y negociación técnica',
  'N2:dialogos-y-casos': 'Lectura argumentativa, cláusulas normativas y evaluación de riesgos (N2)',
  'N2:nf02-vocab': 'Vocabulario frecuente N2 (corpus JMdict nf02 · bloques 37–71)',
  'N2:kanji-751-900': 'Kanji frecuentes N2 · Tramo I (rango 751–900 de KANJIDIC2)',
  'N2:lote-7-kanji-1001-2500': 'Kanji frecuentes N2 · Tramo II (rango 1001–1750 de KANJIDIC2)',
  'N1:lote-6-gramatica-y-uso': 'Registro crítico y editorial N1: síntesis formal, sintaxis culta y evaluación de evidencia',
  'N1:dialogos-y-casos': 'Síntesis crítica, dictámenes institucionales y registro editorial (N1)',
  'N1:kanji-901-1000': 'Kanji frecuentes N1 · Tramo I (rango 901–1000 de KANJIDIC2)',
  'N1:lote-7-kanji-1001-2500': 'Kanji frecuentes N1 · Tramo II (rango 1751–2501 de KANJIDIC2)',
  'N5:lote-10-lexico-promovido': 'Léxico promovido de uso cotidiano (N5)',
  'N4:lote-10-lexico-promovido': 'Léxico promovido por frecuencia y dominios (N4)',
  'N3:lote-10-lexico-promovido': 'Léxico promovido intermedio (N3)',
  'N2:lote-10-lexico-promovido': 'Léxico promovido intermedio-alto (N2)',
  'N1:lote-10-lexico-promovido': 'Léxico promovido avanzado (N1)'
};

function classifyGeneratedUnitSubkey(lesson: Lesson): string {
  if (
    lesson.id === 'lesson-f10-dialogos-casos-fundamentos' ||
    lesson.id === 'lesson-n5-13-lectura-casos-cotidianos' ||
    lesson.id === 'lesson-n4-08-lectura-condicional-citas' ||
    lesson.id === 'lesson-n3-06-lectura-avisos-incidencias' ||
    lesson.id === 'lesson-n2-05-lectura-argumentacion-casos' ||
    lesson.id === 'lesson-n1-05-lectura-sintesis-registro'
  ) {
    return `${lesson.stage}:dialogos-y-casos`;
  }
  if (
    lesson.stage === 'Fundamentos' &&
    lesson.batchId === 'lote-6-gramatica-y-uso' &&
    [
      'lesson-f01-tres-escrituras',
      'lesson-f04-contraste-katakana',
      'lesson-f13-katakana-extendido',
      'lesson-f11-puntuacion-ortografia',
      'lesson-f12-homofonia-particulas',
      'lesson-f15-kanji-estructura-rendaku',
      'lesson-f16-lecturas-okurigana',
      'lesson-f17-compuestos-rendaku',
      'lesson-f08-fonologia-ensordecimiento-r-n',
      'lesson-f10-acento-tonal-pares',
      'lesson-f14-romanizacion-ime',
      'lesson-f18-orden-diccionario-busqueda',
      'lesson-f19-trazos-y-disposicion',
      'lesson-f20-prosodia-y-variacion'
    ].includes(lesson.id)
  ) {
    return 'Fundamentos:ortografia-fonologia-referencia';
  }
  if (lesson.batchId === 'lote-1-kana') {
    if (lesson.id.includes('kana-hira-yoon') || lesson.id.includes('lesson-f03-kana-hira')) {
      return 'Fundamentos:kana-hira-dakuten-yoon';
    }
    if (lesson.id.includes('kana-hira')) {
      return 'Fundamentos:kana-hira-basico';
    }
    if (lesson.id.includes('kana-kata-yoon') || lesson.id.includes('lesson-f03-kana-kata')) {
      return 'Fundamentos:kana-kata-dakuten-yoon';
    }
    return 'Fundamentos:kana-kata-basico';
  }
  if (lesson.batchId === 'lote-5-nf02-kanji1000') {
    if (lesson.id.startsWith('lesson-nf02-')) {
      return `${lesson.stage}:nf02-vocab`;
    }
    if (lesson.stage === 'N3') return 'N3:kanji-501-750';
    if (lesson.stage === 'N2') return 'N2:kanji-751-900';
    return 'N1:kanji-901-1000';
  }
  return `${lesson.stage}:${lesson.batchId ?? 'lote'}`;
}

const BASE_DIDACTIC_UNITS: DidacticUnit[] = didacticUnits.map((unit) => ({
  ...unit,
  parts: [...unit.parts]
}));

const ITEMS_BY_ID = new Map<string, Item>(items.map((item) => [item.id, item]));
const LESSONS_BY_ID = new Map<string, Lesson>(
  allCatalogLessons.map((lesson) => [lesson.id, lesson])
);
const OBJECTIVES_BY_ID = new Map<string, Objective>(
  objectives.map((obj) => [obj.id, obj])
);
const UNITS_BY_ID = new Map<string, DidacticUnit>(
  didacticUnits.map((unit) => [unit.id, unit])
);

const generatedUnitGroups = new Map<string, Lesson[]>();
const generatedUnitByKey = new Map<string, DidacticUnit>();
let generatedLessonSeq = 0;

function ensureItemComparison(item: Item): void {
  if (item.comparison) return;
  item.comparison = {
    title: `Cómo funciona «${item.jp}» (${item.romaji}) y qué no confundir`,
    left: {
      jp: item.jp,
      reading: `${item.reading} (${item.romaji})`,
      roleLabel: 'PIEZA ACTUAL',
      meaningEs: item.meaning ? `«${item.meaning}»` : `Sonido «${item.romaji}»`,
      howToUseEs: item.grammarNote ?? item.mnemonic ?? `Se lee «${item.romaji}».`
    },
    right: {
      jp: item.contextSentence ?? item.jp,
      reading: item.moraBreakdown ?? item.romaji,
      roleLabel: 'CONTRASTE Y ENCAJE',
      meaningEs: item.contextTranslation ?? item.meaning ?? item.romaji,
      howToUseEs:
        item.contrastNote ??
        'Fíjate en cómo encaja dentro de una frase real sin elementos desconocidos.'
    },
    learnNowEs: item.contextSentence
      ? `¡Aplícalo en este mismo instante!: «${item.contextSentence}» — ${item.contextTranslation ?? ''}`
      : `Memoriza la forma y lectura de «${item.jp}» (${item.romaji}) antes de pulsar Enter ↵.`
  };
}

function buildTeachingPlanForLesson(lesson: Lesson): TeachingPlan {
  const lessonItems = lesson.itemIds
    .map((id) => ITEMS_BY_ID.get(id))
    .filter((item): item is Item => Boolean(item));
  return {
    lessonId: lesson.id,
    introSummary: lesson.goal,
    realContextNote: lesson.realUse,
    strictPrerequisiteNote: lesson.taughtToolkitSummary,
    unlocksNote: lesson.unlocksSummary,
    steps: lessonItems.map((item, idx) => ({
      id: `${lesson.id}-step-${idx + 1}`,
      lessonId: lesson.id,
      itemId: item.id,
      title: item.meaning ? `${item.jp} — ${item.meaning}` : `${item.jp} (${item.romaji})`,
      subtitle: item.meaning
        ? `Lectura: ${item.reading} (${item.romaji})`
        : `Mora japonesa «${item.romaji}» en hiragana`,
      explanation:
        item.mnemonic ??
        (item.meaning
          ? `«${item.jp}» se lee «${item.romaji}» y significa «${item.meaning}».`
          : `El carácter «${item.jp}» representa siempre la mora «${item.romaji}» con duración constante.`),
      grammarNote: item.grammarNote,
      contrastNote: item.contrastNote,
      moraBreakdown: item.moraBreakdown,
      kanjiExposure: item.kanjiExposure,
      pronunciationTip:
        item.kind === 'vowel'
          ? `Pronuncia «${item.romaji}» breve y clara, sin diptongar al final.`
          : `Mantén cada mora de «${item.jp}» (${item.romaji}) con el mismo pulso rítmico.`,
      writingTip:
        item.strokeHint ??
        'Observa el equilibrio del carácter antes de pasar a la práctica sin modelo.',
      examples: [
        {
          jp: item.contextSentence ?? item.jp,
          reading: item.reading,
          romaji: item.romaji,
          es: item.contextTranslation ?? item.meaning ?? `Sonido ${item.romaji}`,
          note: item.moraBreakdown
        }
      ],
      practicePrompt: item.meaning
        ? `Cuando pases a la práctica, escribirás «${item.jp}» o su significado («${item.meaning}») sin ver la tarjeta de apoyo.`
        : `En la práctica escribirás «${item.jp}» o su lectura «${item.romaji}» de memoria.`
    }))
  };
}

export const learningPathLessonIds: string[] = [];
export const reviewLessonIds: string[] = [
  'lesson-f01-palabras',
  'lesson-f02-palabras-k',
  'lesson-f03-particulas',
  'lesson-n5-01-presentacion',
  'lesson-n5-03-acciones',
  'lesson-n4-02-opinion',
  'lesson-n3-01-coordinacion',
  'lesson-n2-01-inferencia',
  'lesson-n1-01-editorial'
];

export const teachingPlans: Record<string, TeachingPlan> = {};
export const knowledgeGraphNodes: KnowledgeGraphNode[] = [];

function normalizeGeneratedLessonCopy(lesson: Lesson): void {
  lesson.title = humanizeCatalogText(lesson.title) ?? lesson.title;
  lesson.subtitle = humanizeCatalogText(lesson.subtitle) ?? lesson.subtitle;
  lesson.goal = humanizeCatalogText(lesson.goal) ?? lesson.goal;
  lesson.realUse = humanizeCatalogText(lesson.realUse) ?? lesson.realUse;
  lesson.taughtToolkitSummary = humanizeCatalogText(lesson.taughtToolkitSummary);
  lesson.unlocksSummary = humanizeCatalogText(lesson.unlocksSummary);
}

function rebuildCatalogIndexesAndOrder(): void {
  allCatalogLessons.sort((a, b) => {
    const stageDiff = STAGE_SORT_ORDER[a.stage] - STAGE_SORT_ORDER[b.stage];
    if (stageDiff !== 0) return stageDiff;
    return lessonTrackWeight(a) - lessonTrackWeight(b);
  });

  const nextLessons = allCatalogLessons.filter((lesson) => lesson.ready !== false);
  lessons.length = 0;
  lessons.push(...nextLessons);

  didacticUnits.sort((a, b) => STAGE_SORT_ORDER[a.stage] - STAGE_SORT_ORDER[b.stage]);

  LESSONS_BY_ID.clear();
  for (const l of allCatalogLessons) {
    LESSONS_BY_ID.set(l.id, l);
  }

  UNITS_BY_ID.clear();
  for (const u of didacticUnits) {
    UNITS_BY_ID.set(u.id, u);
  }

  lessons.forEach((lesson, idx) => {
    lesson.code = `Paso ${idx + 1}`;
  });

  didacticUnits.forEach((unit, uIdx) => {
    unit.code = `Unidad ${uIdx + 1}`;
    unit.title = humanizeCatalogText(unit.title) ?? unit.title;
    unit.summary = humanizeCatalogText(unit.summary) ?? unit.summary;
    unit.realUseGoal = humanizeCatalogText(unit.realUseGoal) ?? unit.realUseGoal;
    unit.parts.forEach((part) => {
      const matchingLesson = LESSONS_BY_ID.get(part.lessonId);
      part.code = matchingLesson
        ? matchingLesson.code
        : humanizeCatalogText(part.code) ?? part.code;
      part.title = humanizeCatalogText(part.title) ?? part.title;
      part.summary = humanizeCatalogText(part.summary) ?? part.summary;
    });
  });

  learningPathLessonIds.length = 0;
  learningPathLessonIds.push(...lessons.map((l) => l.id));

  knowledgeGraphNodes.length = 0;
  for (const lesson of lessons) {
    knowledgeGraphNodes.push({
      lessonId: lesson.id,
      code: lesson.code,
      stage: lesson.stage,
      title: lesson.title,
      requiresCodes: lesson.prerequisiteLessonIds.map(
        (pid) => LESSONS_BY_ID.get(pid)?.code ?? pid
      ),
      teachesSummary: lesson.taughtToolkitSummary ?? lesson.goal,
      permissionGranted: lesson.unlocksSummary ?? lesson.realUse
    });
  }
}

for (const item of items) {
  ensureItemComparison(item);
}
for (const lesson of lessons) {
  normalizeGeneratedLessonCopy(lesson);
}
rebuildCatalogIndexesAndOrder();
for (const lesson of lessons) {
  teachingPlans[lesson.id] = buildTeachingPlanForLesson(lesson);
}

const loadedCatalogStages = new Set<StageId>();
const catalogStagePromises = new Map<StageId, Promise<void>>();
const catalogHydratedListeners = new Set<(stage: StageId) => void>();
let catalogVersionCounter = 0;

function importCatalogStageShard(
  stage: StageId
): Promise<{ default?: CatalogStageShardPayload } & Partial<CatalogStageShardPayload>> {
  switch (stage) {
    case 'Fundamentos':
      return import('../generated/stage-shards/catalog-Fundamentos.json') as Promise<
        { default?: CatalogStageShardPayload } & Partial<CatalogStageShardPayload>
      >;
    case 'N5':
      return import('../generated/stage-shards/catalog-N5.json') as Promise<
        { default?: CatalogStageShardPayload } & Partial<CatalogStageShardPayload>
      >;
    case 'N4':
      return import('../generated/stage-shards/catalog-N4.json') as Promise<
        { default?: CatalogStageShardPayload } & Partial<CatalogStageShardPayload>
      >;
    case 'N3':
      return import('../generated/stage-shards/catalog-N3.json') as Promise<
        { default?: CatalogStageShardPayload } & Partial<CatalogStageShardPayload>
      >;
    case 'N2':
      return import('../generated/stage-shards/catalog-N2.json') as Promise<
        { default?: CatalogStageShardPayload } & Partial<CatalogStageShardPayload>
      >;
    case 'N1':
      return import('../generated/stage-shards/catalog-N1.json') as Promise<
        { default?: CatalogStageShardPayload } & Partial<CatalogStageShardPayload>
      >;
  }
}

function normalizeRawShardItem(raw: RawGeneratedItem, allowAudioLookup: boolean): Item {
  const item: Item = {
    ...raw,
    form: raw.form ?? raw.jp,
    audioAssetId: allowAudioLookup
      ? raw.audioAssetId ?? (hasAudioAsset(raw.id) ? raw.id : undefined)
      : undefined,
    kanjiExposure: raw.kanjiExposure
      ? {
          char: raw.kanjiExposure.char,
          meaningEs: raw.kanjiExposure.meaningEs,
          readingUsed: raw.kanjiExposure.readingUsed,
          noteEs:
            raw.kanjiExposure.noteEs ??
            `Lectura principal en kana: ${raw.kanjiExposure.readingUsed}`
        }
      : undefined
  };
  if (item.phoneticTipEs) {
    item.phoneticTipEs = cleanPhoneticTip(item.phoneticTipEs);
  }
  ensureItemComparison(item);
  return item;
}

function hydrateCatalogStagePayload(stage: StageId, payload: CatalogStageShardPayload): void {
  // Completar audioAssetId de ítems base de este nivel ahora que el audio del nivel está cargado
  for (const baseItem of baseCatalogItems) {
    if ((baseItem.stage ?? 'Fundamentos') === stage && !baseItem.audioAssetId && hasAudioAsset(baseItem.id)) {
      baseItem.audioAssetId = baseItem.id;
      const existing = ITEMS_BY_ID.get(baseItem.id);
      if (existing) existing.audioAssetId = baseItem.id;
    }
  }

  const newItems: Item[] = [];
  for (const raw of payload.completenessItems ?? []) {
    if (ITEMS_BY_ID.has(raw.id)) continue;
    const item = normalizeRawShardItem(raw, true);
    items.push(item);
    ITEMS_BY_ID.set(item.id, item);
    ITEM_STAGE_FROM_INDEX.set(item.id, stage);
    newItems.push(item);
  }
  for (const raw of payload.promotedItems ?? []) {
    if (ITEMS_BY_ID.has(raw.id)) continue;
    const item = normalizeRawShardItem(raw, false);
    items.push(item);
    ITEMS_BY_ID.set(item.id, item);
    ITEM_STAGE_FROM_INDEX.set(item.id, stage);
    newItems.push(item);
  }

  const rawLessons = [
    ...(payload.completenessLessons ?? []),
    ...(payload.promotedLessons ?? [])
  ];
  const touchedUnitKeys = new Set<string>();
  const addedLessons: Lesson[] = [];

  for (const raw of rawLessons) {
    if (LESSONS_BY_ID.has(raw.id)) continue;
    const obj: Objective = {
      id: `obj-gen-${raw.id}`,
      title: raw.title,
      summary: raw.summary,
      stage: raw.stage,
      modality: 'production',
      unitId: `unit-gen-${raw.stage}-${raw.batchId}`,
      subunitId: `part-gen-${raw.id}`,
      lessonId: raw.id,
      itemIds: raw.itemIds,
      prerequisiteObjectiveIds: [],
      editorialRefs: Array.from(new Set([raw.chapterId, ...(raw.editorialRefs ?? [])]))
    };
    if (!OBJECTIVES_BY_ID.has(obj.id)) {
      objectives.push(obj);
      OBJECTIVES_BY_ID.set(obj.id, obj);
    }

    const genLesson = buildGeneratedLesson(raw, generatedLessonSeq++);
    normalizeGeneratedLessonCopy(genLesson);
    GENERATED_BATCH_LESSONS.push(genLesson);
    allCatalogLessons.push(genLesson);
    LESSONS_BY_ID.set(genLesson.id, genLesson);
    LESSON_STAGE_FROM_INDEX.set(genLesson.id, stage);
    addedLessons.push(genLesson);

    const key = classifyGeneratedUnitSubkey(genLesson);
    const group = generatedUnitGroups.get(key) ?? [];
    group.push(genLesson);
    generatedUnitGroups.set(key, group);
    touchedUnitKeys.add(key);
  }

  for (const key of touchedUnitKeys) {
    const groupLessons = generatedUnitGroups.get(key);
    const first = groupLessons?.[0];
    if (!groupLessons || !first) continue;
    const safeKey = key.replace(/[^a-zA-Z0-9_-]/g, '-').toLowerCase();
    const unitId = `unit-gen-${safeKey}`;
    const unitTitle =
      GENERATED_UNIT_TITLES[key] ??
      `Bloques curriculares de ${first.stage} (${first.batchId ?? 'general'})`;
    for (const l of groupLessons) {
      l.unitId = unitId;
    }
    const existingUnit = generatedUnitByKey.get(key);
    const nextParts = groupLessons.map((l, pIdx) => ({
      id: l.subunitId,
      unitId,
      code: `Parte ${pIdx + 1}`,
      title: l.title,
      summary: l.subtitle,
      editorialRefs: l.editorialRefs,
      coverId: l.coverId,
      coverAlt: l.coverAlt,
      coverCaption: l.coverCaption,
      coverTone: l.coverTone,
      itemIds: l.itemIds,
      objectiveIds: l.objectiveIds,
      lessonId: l.id
    }));
    if (existingUnit) {
      existingUnit.summary = `${groupLessons.length} pasos progresivos de ${first.stage} (${groupLessons.reduce((acc, l) => acc + l.itemIds.length, 0)} piezas curriculares) con práctica escrita verificada.`;
      existingUnit.editorialRefs = Array.from(new Set(groupLessons.flatMap((l) => l.editorialRefs)));
      existingUnit.parts = nextParts;
    } else {
      const unit: DidacticUnit = {
        id: unitId,
        code: `U·${first.stage}`,
        stage: first.stage,
        title: unitTitle,
        summary: `${groupLessons.length} pasos progresivos de ${first.stage} (${groupLessons.reduce((acc, l) => acc + l.itemIds.length, 0)} piezas curriculares) con práctica escrita verificada.`,
        realUseGoal: first.subtitle || first.goal || unitTitle,
        editorialRefs: Array.from(new Set(groupLessons.flatMap((l) => l.editorialRefs))),
        coverId:
          GENERATED_UNIT_COVER_MAP[key] ?? groupLessons[0]?.coverId ?? 'thematic.demo.vowels',
        coverAlt: unitTitle,
        coverCaption: unitTitle,
        coverTone: 'accent',
        parts: nextParts
      };
      generatedUnitByKey.set(key, unit);
      didacticUnits.push(unit);
    }
  }

  rebuildCatalogIndexesAndOrder();

  for (const lesson of addedLessons) {
    if (lesson.ready !== false) {
      teachingPlans[lesson.id] = buildTeachingPlanForLesson(lesson);
    }
  }
  // Refrescar planes de lecciones base del nivel que hayan ganado audioAssetId
  for (const lesson of baseCatalogLessons) {
    if (lesson.stage === stage) {
      teachingPlans[lesson.id] = buildTeachingPlanForLesson(lesson);
    }
  }

  if (newItems.length > 0 || addedLessons.length > 0) {
    catalogVersionCounter += 1;
  }
}

export function isCatalogStageLoaded(stage: StageId): boolean {
  return loadedCatalogStages.has(stage);
}

export function getCatalogVersionCounter(): number {
  return catalogVersionCounter;
}

export function getNextStage(stage: StageId): StageId | null {
  const idx = ALL_STAGES.indexOf(stage);
  if (idx < 0 || idx + 1 >= ALL_STAGES.length) return null;
  return ALL_STAGES[idx + 1] ?? null;
}

export function getStageForLessonId(lessonId: string): StageId | undefined {
  return LESSON_STAGE_FROM_INDEX.get(lessonId);
}

export function getStageForItemId(itemId: string): StageId | undefined {
  return ITEM_STAGE_FROM_INDEX.get(itemId);
}

export function getCatalogStageSummary(): Readonly<Record<StageId, StageShardSummary>> {
  return CATALOG_STAGE_INDEX.stageSummary;
}

export function getCatalogFrequencyCounts(): CatalogFrequencyCounts {
  return (
    CATALOG_STAGE_INDEX.frequencyCounts ?? {
      totalCommonWords: 993,
      nf01Count: 498,
      nf02Count: 495,
      wordsWithOfficialSpanishGloss: 916,
      wordsWithUnreviewedSpanishGloss: 77,
      totalRankedKanji: 2501,
      kanjiFreq1to500: 500,
      kanjiFreq501to1000: 500,
      kanjiFreq1001to2500: 1501,
      deterministicLessonBatchesOf6: 20
    }
  );
}

export function getBaseDidacticUnits(): readonly DidacticUnit[] {
  return BASE_DIDACTIC_UNITS;
}

export function onCatalogHydrated(listener: (stage: StageId) => void): () => void {
  catalogHydratedListeners.add(listener);
  return () => {
    catalogHydratedListeners.delete(listener);
  };
}

/**
 * Carga diferida y cacheada del catálogo y el manifiesto de audio de un nivel.
 * Limpia la promesa en `.catch()` para permitir reintento tras un corte de red.
 */
export function ensureCatalogStageLoaded(stage: StageId): Promise<void> {
  if (loadedCatalogStages.has(stage)) {
    return Promise.resolve();
  }
  const existing = catalogStagePromises.get(stage);
  if (existing) {
    return existing;
  }
  const promise = Promise.all([ensureAudioStageLoaded(stage), importCatalogStageShard(stage)])
    .then(([, mod]) => {
      const payload = (mod.default ?? mod) as CatalogStageShardPayload;
      hydrateCatalogStagePayload(stage, payload);
      loadedCatalogStages.add(stage);
      catalogVersionCounter += 1;
      for (const listener of catalogHydratedListeners) {
        listener(stage);
      }
    })
    .catch((err) => {
      catalogStagePromises.delete(stage);
      throw err;
    });
  catalogStagePromises.set(stage, promise);
  return promise;
}

export async function ensureAllCatalogStagesLoaded(): Promise<void> {
  await Promise.all(ALL_STAGES.map((stage) => ensureCatalogStageLoaded(stage)));
}

export const highFrequencyKanji: HighFrequencyKanjiEntry[] = [
  {
    char: '青',
    stage: 'Fundamentos',
    meaningEs: 'azul / verde fresco',
    onyomi: 'セイ・ショウ',
    kunyomi: 'あお・あおい',
    coreWordJp: 'あお / あおい',
    coreWordReading: 'あお / あおい',
    coreWordEs: 'el color azul (sust.) / azul (adj. -い)',
    lessonCode: 'F01·B',
    usageTip: 'Sin -い final es el sustantivo あお (青); con -い en hiragana fuera del kanji es el adjetivo 青い (あおい) que modifica directamente a un sustantivo (青い家 · あおい いえ).'
  },
  {
    char: '家',
    stage: 'Fundamentos',
    meaningEs: 'casa / hogar',
    onyomi: 'カ・ケ',
    kunyomi: 'いえ・うち',
    coreWordJp: 'いえ',
    coreWordReading: 'いえ',
    coreWordEs: 'casa / vivienda',
    lessonCode: 'F01·B',
    usageTip: 'Se lee いえ para la vivienda física y うち para «mi hogar / mi entorno».'
  },
  {
    char: '上',
    stage: 'Fundamentos',
    meaningEs: 'arriba / encima / subir',
    onyomi: 'ジョウ',
    kunyomi: 'うえ・あがる',
    coreWordJp: 'うえ',
    coreWordReading: 'うえ',
    coreWordEs: 'arriba / encima',
    lessonCode: 'F01·B',
    usageTip: 'Ideograma transparente: un trazo sobre la línea base horizontal. Con の indica «encima de»: いえの うえ (家のうえ).'
  },
  {
    char: '駅',
    stage: 'Fundamentos',
    meaningEs: 'estación de tren',
    onyomi: 'エキ',
    kunyomi: '—',
    coreWordJp: 'えき',
    coreWordReading: 'えき',
    coreWordEs: 'estación',
    lessonCode: 'F02·B',
    usageTip: 'Uno de los kanji más útiles para orientarte en Japón; aparece en todos los mapas y carteles ferroviarios.'
  },
  {
    char: '行',
    stage: 'N5',
    meaningEs: 'ir / realizar / línea',
    onyomi: 'コウ・ギョウ',
    kunyomi: 'いく・おこなう',
    coreWordJp: 'いく / いきます',
    coreWordReading: 'いく / いきます',
    coreWordEs: 'ir (diccionario / cortés)',
    lessonCode: 'F02·B / N5·03·A',
    usageTip: 'Conecta tres niveles: いく (F02) → いきます (N5) → いきたい (N4).'
  },
  {
    char: '大',
    stage: 'Fundamentos',
    meaningEs: 'grande / amplio',
    onyomi: 'ダイ・タイ',
    kunyomi: 'おおきい',
    coreWordJp: 'おおきい',
    coreWordReading: 'おおきい',
    coreWordEs: 'grande',
    lessonCode: 'F02·B',
    usageTip: 'Adjetivo en -い: 大きい (おおきい). En compuestos se lee ダイ/タイ como en 大学 (だいがく, universidad).'
  },
  {
    char: '日',
    stage: 'N5',
    meaningEs: 'día / sol / Japón',
    onyomi: 'ニチ・ジツ',
    kunyomi: 'ひ・か',
    coreWordJp: 'にほんご / きょう',
    coreWordReading: 'にほんご / きょう',
    coreWordEs: 'idioma japonés (日本語) / hoy (今日)',
    lessonCode: 'N5·01·B / N5·03·A',
    usageTip: 'Kanji de máxima frecuencia absoluta en japonés escrito.'
  },
  {
    char: '本',
    stage: 'N5',
    meaningEs: 'libro / origen / contador de objetos cilíndricos',
    onyomi: 'ホン',
    kunyomi: 'もと',
    coreWordJp: 'ほん / にほん',
    coreWordReading: 'ほん / にほん',
    coreWordEs: 'libro (本) / Japón (日本)',
    lessonCode: 'N5·02·A',
    usageTip: 'Añade un trazo en la raíz del árbol (木) para indicar «origen» o «libro».'
  },
  {
    char: '水',
    stage: 'N5',
    meaningEs: 'agua / miércoles',
    onyomi: 'スイ',
    kunyomi: 'みず',
    coreWordJp: 'みず',
    coreWordReading: 'みず',
    coreWordEs: 'agua fría',
    lessonCode: 'N5·02·A',
    usageTip: 'Se lee みず cuando va solo (みずを ください) y スイ en compuestos como 水曜日 (すいようび, miércoles).'
  },
  {
    char: '食',
    stage: 'N5',
    meaningEs: 'comer / alimento',
    onyomi: 'ショク',
    kunyomi: 'たべる',
    coreWordJp: 'たべます',
    coreWordReading: 'たべます',
    coreWordEs: 'comer',
    lessonCode: 'N5·03·A',
    usageTip: 'Clave en restaurantes: 食べます (たべます) y 食事 (しょくじ, comida).'
  },
  {
    char: '見',
    stage: 'N5',
    meaningEs: 'ver / mirar / mostrar',
    onyomi: 'ケン',
    kunyomi: 'みる',
    coreWordJp: 'みます / みなおす',
    coreWordReading: 'みます / みなおす',
    coreWordEs: 'ver (N5) / revisar (N2)',
    lessonCode: 'N5·03·A / N2·01·A',
    usageTip: 'Base de 見ます (みます, N5) y del compuesto avanzado 見直す (みなおす, revisar en N2).'
  },
  {
    char: '電',
    stage: 'N4',
    meaningEs: 'electricidad / tren eléctrico',
    onyomi: 'デン',
    kunyomi: '—',
    coreWordJp: 'でんしゃ',
    coreWordReading: 'でんしゃ',
    coreWordEs: 'tren (電車)',
    lessonCode: 'N4·02·A',
    usageTip: 'Combina lluvia (雨) con relámpago inferior; forma 電車 (tren) y 電話 (teléfono).'
  },
  {
    char: '予',
    stage: 'N4',
    meaningEs: 'de antemano / previo',
    onyomi: 'ヨ',
    kunyomi: 'あらかじ(め)',
    coreWordJp: 'よやく / よてい',
    coreWordReading: 'よやく / よてい',
    coreWordEs: 'reserva (予約, N4) / plan (予定, N3)',
    lessonCode: 'N4·01·A / N3·01·A',
    usageTip: 'Dominar el significado «de antemano» te desbloquea de golpe 予約 (reserva), 予定 (plan) y 予報 (pronóstico).'
  },
  {
    char: '確',
    stage: 'N3',
    meaningEs: 'seguro / certero / confirmar',
    onyomi: 'カク',
    kunyomi: 'たしか',
    coreWordJp: 'かくにん',
    coreWordReading: 'かくにん',
    coreWordEs: 'confirmación / verificación (確認)',
    lessonCode: 'N3·01·A',
    usageTip: 'Tanto en el adverbio たしかに («ciertamente») como en el verbo 確認する («verificar»).'
  },
  {
    char: '影',
    stage: 'N2',
    meaningEs: 'sombra / reflejo / influencia',
    onyomi: 'エイ',
    kunyomi: 'かげ',
    coreWordJp: 'えいきょう',
    coreWordReading: 'えいきょう',
    coreWordEs: 'influencia / impacto (影響)',
    lessonCode: 'N2·01·A',
    usageTip: 'Indispensable en noticias y análisis de causas y efectos.'
  },
  {
    char: '根',
    stage: 'N1',
    meaningEs: 'raíz / fundamento',
    onyomi: 'コン',
    kunyomi: 'ね',
    coreWordJp: 'こんきょ',
    coreWordReading: 'こんきょ',
    coreWordEs: 'fundamento / evidencia (根拠)',
    lessonCode: 'N1·01·A',
    usageTip: 'Une el radical de árbol (木) con firmeza para expresar la raíz o base probatoria de un argumento.'
  }
];

export const mostSpokenPhrases: SpokenPhraseEntry[] = [
  {
    id: 'phrase-f01-aoi-ie',
    stage: 'Fundamentos',
    jp: 'あおい いえ。',
    reading: 'あおい いえ。',
    romaji: 'aoi ie.',
    meaningEs: 'Una casa azul.',
    whenToUse: 'Primera combinación real usando exclusivamente las 5 vocales de F01.',
    grammarBreakdown: 'あおい (adjetivo en -い: «azul») + いえ (sustantivo: «casa»). Los adjetivos en -い modifican directamente al sustantivo sin partícula intermedia.',
    contrastTip: 'Si usas el sustantivo あお («el color azul») no puedes pegarlo directo; al añadir -い (あおい) se vuelve adjetivo y se une directamente a いえ.',
    lessonId: 'lesson-f01-palabras'
  },
  {
    id: 'phrase-f02-ookii-koe',
    stage: 'Fundamentos',
    jp: 'おおきい こえ。',
    reading: 'おおきい こえ。',
    romaji: 'ookii koe.',
    meaningEs: 'Voz fuerte / voz grande.',
    whenToUse: 'Para pedir o describir que alguien hable en voz alta y clara.',
    grammarBreakdown: 'おおきい (adjetivo en -い: «grande», con vocal larga おお) + こえ (sustantivo: «voz»). 100 % construido con F01 + F02.',
    contrastTip: 'En japonés una voz alta se describe como «grande» (おおきい こえ), no «alta».',
    lessonId: 'lesson-f02-palabras-k'
  },
  {
    id: 'phrase-f03-eki-e-iku',
    stage: 'Fundamentos',
    jp: 'えきへ いく。',
    reading: 'えきへ いく。',
    romaji: 'eki e iku.',
    meaningEs: 'Ir a la estación.',
    whenToUse: 'Estructura base de desplazamiento en japonés.',
    grammarBreakdown: 'えき (destino: estación) + へ (partícula de dirección, leída «e») + いく (verbo «ir» al final de la frase).',
    contrastTip: 'En español el verbo va antes («ir a la estación»); en japonés el destino SIEMPRE precede al verbo final.',
    lessonId: 'lesson-f03-particulas'
  },
  {
    id: 'phrase-n5-mou-ichido',
    stage: 'N5',
    jp: 'すみません、もういちど おねがいします。',
    reading: 'すみません、もういちど おねがいします。',
    romaji: 'sumimasen, mou ichido onegaishimasu.',
    meaningEs: 'Disculpe, una vez más, por favor.',
    whenToUse: 'Cuando un hablante nativo habla rápido y necesitas que repita sin cambiar de idioma.',
    grammarBreakdown: 'すみません (disculpe) + もういちど (una vez más) + おねがいします (por favor).',
    contrastTip: 'Mucho más natural y educado que decir simplemente «¿qué?».',
    lessonId: 'lesson-n5-01-cortesia'
  },
  {
    id: 'phrase-n5-eki-wa-doko',
    stage: 'N5',
    jp: 'すみません、えきは どこですか。',
    reading: 'すみません、えきは どこですか。',
    romaji: 'sumimasen, eki wa doko desu ka.',
    meaningEs: 'Disculpe, ¿dónde está la estación?',
    whenToUse: 'Para orientarte en cualquier ciudad japonesa preguntando por un lugar.',
    grammarBreakdown: 'えきは (en cuanto a la estación) + どこ (¿dónde?) + ですか (¿es/está?).',
    contrastTip: 'Para preguntar por cualquier otro sitio basta cambiar えき por el lugar buscado delante de は どこですか.',
    lessonId: 'lesson-n5-02-nominal'
  },
  {
    id: 'phrase-n5-mizu-kudasai',
    stage: 'N5',
    jp: 'すみません、みずを ください。',
    reading: 'すみません、みずを ください。',
    romaji: 'sumimasen, mizu o kudasai.',
    meaningEs: 'Disculpe, deme agua, por favor.',
    whenToUse: 'En cafeterías, restaurantes y mostradores para pedir cualquier producto.',
    grammarBreakdown: 'みず (agua) + を (partícula de objeto directo) + ください (deme, por favor).',
    contrastTip: 'Si señalas un plato del menú puedes decir: これを ください («Deme esto, por favor»).',
    lessonId: 'lesson-n5-03-acciones'
  },
  {
    id: 'phrase-n4-ikitai-omoimasu',
    stage: 'N4',
    jp: 'きょうは でんしゃで えきへ いきたいと おもいます。',
    reading: 'きょうは でんしゃで えきへ いきたいと おもいます。',
    romaji: 'kyou wa densha de eki e ikitai to omoimasu.',
    meaningEs: 'Hoy pienso que quiero ir a la estación en tren.',
    whenToUse: 'Para expresar tus intenciones o planes de forma suave y considerada.',
    grammarBreakdown: 'でんしゃで (en tren) + えきへ (a la estación) + いきたい (quiero ir, forma corta) + とおもいます (pienso/creo).',
    contrastTip: 'Añadir とおもいます suaviza いきたいです para que no suene impositivo en grupo.',
    lessonId: 'lesson-n4-02-opinion'
  },
  {
    id: 'phrase-n3-yotei-kakunin',
    stage: 'N3',
    jp: 'きょうの よていに かんして かくにんします。',
    reading: 'きょうの よていに かんして かくにんします。',
    romaji: 'kyou no yotei ni kanshite kakunin shimasu.',
    meaningEs: 'Voy a confirmar con respecto al plan de hoy.',
    whenToUse: 'En coordinación de estudio, viajes o trabajo.',
    grammarBreakdown: 'きょうの よてい (el plan de hoy) + にかんして (con respecto a) + かくにんします (confirmo).',
    contrastTip: 'にかんして aporta un tono más profesional y estructurado que について.',
    lessonId: 'lesson-n3-01-coordinacion'
  },
  {
    id: 'phrase-n2-minaosu-zaru',
    stage: 'N2',
    jp: 'でんしゃの えいきょうで、よていを みなおさざるをえない。',
    reading: 'でんしゃの えいきょうで、よていを みなおさざるをえない。',
    romaji: 'densha no eikyou de, yotei o minaosazaru o enai.',
    meaningEs: 'Por la afectación de los trenes, no queda más remedio que replantear el plan.',
    whenToUse: 'Para explicar con madurez por qué las circunstancias obligan a modificar una decisión.',
    grammarBreakdown: 'えいきょうで (por el impacto) + よていを (el plan) + みなおさざるをえない (no tener más remedio que revisar).',
    contrastTip: 'ざるをえない indica que el cambio no es por capricho, sino inevitable ante la situación.',
    lessonId: 'lesson-n2-01-inferencia'
  },
  {
    id: 'phrase-n1-konkyo-dakyou',
    stage: 'N1',
    jp: 'たしかな こんきょを もとに、だきょうせずに みなおします。',
    reading: 'たしかな こんきょを もとに、だきょうせずに みなおします。',
    romaji: 'tashika na konkyo o moto ni, dakyou sezu ni minaosimasu.',
    meaningEs: 'Con base en evidencia sólida, lo revisamos sin hacer concesiones.',
    whenToUse: 'En exposiciones críticas, informes profesionales y ensayos de nivel N1.',
    grammarBreakdown: 'たしかな こんきょ (fundamento cierto) + をもとに (con base en) + だきょうせずに (sin ceder/transigir) + みなおします (revisamos).',
    contrastTip: 'せずに es la forma culta y escrita de ないで («sin hacer X»).',
    lessonId: 'lesson-n1-01-editorial'
  }
];

highFrequencyKanji.forEach((entry) => {
  entry.lessonCode = (humanizeCatalogText(entry.lessonCode) ?? entry.lessonCode).replace(/^el\s+/i, '');
  entry.usageTip = humanizeCatalogText(entry.usageTip) ?? entry.usageTip;
});

mostSpokenPhrases.forEach((phrase) => {
  phrase.whenToUse = humanizeCatalogText(phrase.whenToUse) ?? phrase.whenToUse;
  phrase.grammarBreakdown = humanizeCatalogText(phrase.grammarBreakdown) ?? phrase.grammarBreakdown;
  phrase.contrastTip = humanizeCatalogText(phrase.contrastTip) ?? phrase.contrastTip;
});

export function itemFor(itemId: string): Item | undefined {
  return ITEMS_BY_ID.get(itemId);
}

export function objectiveFor(objectiveId: string): Objective | undefined {
  return OBJECTIVES_BY_ID.get(objectiveId);
}

export function lessonFor(lessonId: string): Lesson | undefined {
  return LESSONS_BY_ID.get(lessonId);
}

export function unitFor(unitId: string): DidacticUnit | undefined {
  return UNITS_BY_ID.get(unitId);
}

export function teachingForLesson(lessonId: string): TeachingPlan | undefined {
  return teachingPlans[lessonId];
}

export interface CourseDialogueTurn {
  speaker: string;
  jp: string;
  es: string;
}

export interface CourseDialogueEntry {
  id: string;
  stage: StageId;
  titleEs: string;
  settingEs: string;
  registerEs: string;
  pragmaticNoteEs: string;
  lessonId: string;
  turns: CourseDialogueTurn[];
}

export interface CourseReadingCaseEntry {
  id: string;
  stage: StageId;
  titleEs: string;
  activityEs: string;
  noveltyEs: string;
  evidenceEs: string;
  lessonId: string;
  promptEs: string;
  acceptedAnswers: string[];
}

const DIALOGUE_LESSON_BY_STAGE: Record<StageId, string> = {
  Fundamentos: 'lesson-f10-dialogos-casos-fundamentos',
  N5: 'lesson-n5-13-lectura-casos-cotidianos',
  N4: 'lesson-n4-08-lectura-condicional-citas',
  N3: 'lesson-n3-06-lectura-avisos-incidencias',
  N2: 'lesson-n2-05-lectura-argumentacion-casos',
  N1: 'lesson-n1-05-lectura-sintesis-registro'
};

function mapBandToStage(banda?: string, nivel?: StageId): StageId {
  if (nivel) return nivel;
  if (!banda || banda === 'F' || banda === 'Fundamentos') return 'Fundamentos';
  if (banda === 'N5' || banda === 'N4' || banda === 'N3' || banda === 'N2' || banda === 'N1') {
    return banda;
  }
  return 'Fundamentos';
}

const READING_CASE_INTERACTIVE_PROMPTS: Record<
  string,
  { promptEs: string; acceptedAnswers: string[] }
> = {
  'caso.F.01': {
    promptEs: 'Escribe en hiragana o romaji la palabra japonesa para «casa»:',
    acceptedAnswers: ['いえ', 'ie', '家']
  },
  'caso.F.02': {
    promptEs: '¿Qué bebida ofrece la etiqueta コーヒー? (escribe en español o katakana):',
    acceptedAnswers: ['café', 'cafe', 'コーヒー', 'こーひー', 'koohii']
  },
  'caso.F.03': {
    promptEs: 'Escribe en japonés (kana o romaji) la fórmula para pedir que repitan («otra vez, por favor»):',
    acceptedAnswers: [
      'もういちどおねがいします',
      'もう一度お願いします',
      'mouichidoonegaishimasu',
      'mou ichido onegaishimasu'
    ]
  },
  'caso.N5.01': {
    promptEs: 'Escribe en japonés la pregunta cortés «¿de dónde viene usted?»:',
    acceptedAnswers: ['どちらからですか', 'dochirakaradesuka', 'dochira kara desu ka']
  },
  'caso.N5.02': {
    promptEs: 'Escribe en japonés «deme dos manzanas, por favor»:',
    acceptedAnswers: [
      'りんごを二つください',
      'りんごをふたつください',
      'ringowofutatsukudasai',
      'ringo o futatsu kudasai',
      'ringo wo futatsu kudasai'
    ]
  },
  'caso.N5.03': {
    promptEs: 'Escribe en japonés «lado derecho» o «derecha» para orientar en un plano:',
    acceptedAnswers: ['右側', 'みぎがわ', 'migigawa', '右', 'みぎ', 'migi', '右です', 'みぎです']
  },
  'caso.N4.01': {
    promptEs: 'Escribe en japonés la expresión N4 para «solo una vez» o «haber hecho alguna vez»:',
    acceptedAnswers: ['一度だけ', 'いちどだけ', 'ichidodake', 'たことがある', 'たことがあります', 'takotogaaru']
  },
  'caso.N4.02': {
    promptEs: 'Escribe en japonés la cláusula condicional «si llueve» (con 〜たら):',
    acceptedAnswers: ['雨が降ったら', 'あめがふったら', 'amegafuttara', 'ame ga futtara']
  },
  'caso.N4.03': {
    promptEs: 'Escribe en japonés la colocación para «modificar / cambiar una reserva»:',
    acceptedAnswers: [
      '予約を変更する',
      'よやくをへんこうする',
      'yoyakuhenkousuru',
      'yoyaku o henkou suru',
      '予約を変更したいんですが'
    ]
  },
  'caso.N3.01': {
    promptEs: 'Escribe en japonés el sustantivo N3 para «síntoma» o la inferencia «parece que»:',
    acceptedAnswers: ['症状', 'しょうじょう', 'shoujou', 'ようです', 'youdesu']
  },
  'caso.N3.02': {
    promptEs: 'Del aviso de biblioteca, escribe en japonés «devolución» (返却) o «ventanilla» (窓口):',
    acceptedAnswers: ['返却', 'へんきゃく', 'henkyaku', '窓口', 'まどぐち', 'madoguchi']
  },
  'caso.N3.03': {
    promptEs: 'Escribe en japonés la colocación para «coordinar agendas / cuadrar horarios»:',
    acceptedAnswers: ['予定を合わせる', 'よていをあわせる', 'yoteiwoawaseru', 'yotei o awaseru']
  },
  'caso.N2.01': {
    promptEs: 'Escribe la estructura N2 para «no necesariamente» que matiza una generalización:',
    acceptedAnswers: ['とは限らない', 'とはかぎらない', 'とは限りません', 'とはかぎりません', 'towakagiranai']
  },
  'caso.N2.02': {
    promptEs: 'Escribe en japonés la expresión para «revisar / replantear el presupuesto»:',
    acceptedAnswers: ['予算を見直す', 'よさんをみなおす', 'yosanwominaosu', 'yosan o minaosu']
  },
  'caso.N2.03': {
    promptEs: 'Escribe en japonés el término N2 para «reparación» o «sustituto / reemplazo»:',
    acceptedAnswers: ['修理', 'しゅうり', 'shuuri', '代わり', 'かわり', 'kawari']
  },
  'caso.N1.01': {
    promptEs: 'Escribe la expresión N1 para «desear muchísimo hacer algo pero verse impedido»:',
    acceptedAnswers: ['やまやまだ', '山々だ', 'yamayamada', '山々なんだけど']
  },
  'caso.N1.02': {
    promptEs: 'En «今回は見送ることになりました», escribe el verbo en diccionario que indica «posponer / dejar pasar»:',
    acceptedAnswers: ['見送る', 'みおくる', 'miokuru']
  },
  'caso.N1.03': {
    promptEs: 'Escribe en japonés el verbo N1 para «señalar una objeción» o el sustantivo «validez»:',
    acceptedAnswers: ['指摘する', 'してきする', 'shitekisuru', '妥当性', 'だとうせい', 'datousei']
  }
};

let cachedCourseDialogues: CourseDialogueEntry[] | null = null;
let courseDialoguesPromise: Promise<CourseDialogueEntry[]> | null = null;

export function loadCourseDialogues(): Promise<CourseDialogueEntry[]> {
  if (cachedCourseDialogues !== null) {
    return Promise.resolve(cachedCourseDialogues);
  }
  if (!courseDialoguesPromise) {
    courseDialoguesPromise = import('../../docs/material/dialogos.json')
      .then((mod) => {
        const dialogosRaw = (mod as { default?: unknown }).default ?? mod;
        const parsed = dialogosRaw as {
          microinteracciones?: Array<{
            id: string;
            banda?: string;
            ja?: string[];
            es?: string;
            novedad?: string;
            cortesia?: string;
          }>;
          dialogos?: Array<{
            id: string;
            banda?: string;
            nivel?: StageId;
            titulo?: string;
            situacion?: string;
            proposito?: string;
            cortesia?: string;
            registro?: string;
            turnos: Array<{ hablante: string; ja?: string; jp?: string; es: string }>;
            elipsisYTurnos?: string;
            notaPragmatica?: string;
          }>;
        };
        const entries: CourseDialogueEntry[] = [
          ...(parsed.microinteracciones ?? []).map((m) => ({
            id: m.id,
            stage: mapBandToStage(m.banda),
            titleEs: m.es ?? m.id,
            settingEs: m.es ?? '',
            registerEs: m.cortesia ?? 'Cortés cotidiano (です・ます)',
            pragmaticNoteEs: m.novedad ?? '',
            lessonId: DIALOGUE_LESSON_BY_STAGE.Fundamentos,
            turns: (m.ja ?? []).map((lineJp, idx) => ({
              speaker: idx % 2 === 0 ? 'A' : 'B',
              jp: lineJp,
              es: idx === 0 ? (m.es ?? '') : ''
            }))
          })),
          ...(parsed.dialogos ?? []).map((d) => {
            const stage = mapBandToStage(d.banda, d.nivel);
            return {
              id: d.id,
              stage,
              titleEs: d.titulo ?? d.situacion ?? d.id,
              settingEs: d.proposito ?? d.situacion ?? '',
              registerEs: d.cortesia ?? d.registro ?? '',
              pragmaticNoteEs: d.elipsisYTurnos ?? d.notaPragmatica ?? '',
              lessonId: DIALOGUE_LESSON_BY_STAGE[stage] ?? 'lesson-n5-12-frases-pedido-dialogo',
              turns: d.turnos.map((t) => ({
                speaker: t.hablante,
                jp: t.ja ?? t.jp ?? '',
                es: t.es
              }))
            };
          })
        ];
        cachedCourseDialogues = entries;
        return entries;
      })
      .catch((err) => {
        courseDialoguesPromise = null;
        throw err;
      });
  }
  return courseDialoguesPromise;
}

let cachedCourseReadingCases: CourseReadingCaseEntry[] | null = null;
let courseReadingCasesPromise: Promise<CourseReadingCaseEntry[]> | null = null;

export function loadCourseReadingCases(): Promise<CourseReadingCaseEntry[]> {
  if (cachedCourseReadingCases !== null) {
    return Promise.resolve(cachedCourseReadingCases);
  }
  if (!courseReadingCasesPromise) {
    courseReadingCasesPromise = import('../../docs/material/casos.json')
      .then((mod) => {
        const casosRaw = (mod as { default?: unknown }).default ?? mod;
        const parsed = casosRaw as {
          casos?: Array<{
            id: string;
            banda?: string;
            nivel?: StageId;
            titulo: string;
            actividad: string;
            novedad: string;
            evidencia: string;
          }>;
        };
        const entries: CourseReadingCaseEntry[] = (parsed.casos ?? []).map((c) => {
          const stage = mapBandToStage(c.banda, c.nivel);
          const interactive = READING_CASE_INTERACTIVE_PROMPTS[c.id] ?? {
            promptEs: 'Escribe en japonés la expresión objetivo de este caso:',
            acceptedAnswers: [c.novedad]
          };
          return {
            id: c.id,
            stage,
            titleEs: c.titulo,
            activityEs: c.actividad,
            noveltyEs: c.novedad,
            evidenceEs: c.evidencia,
            lessonId: DIALOGUE_LESSON_BY_STAGE[stage] ?? 'lesson-f10-dialogos-casos-fundamentos',
            promptEs: interactive.promptEs,
            acceptedAnswers: interactive.acceptedAnswers
          };
        });
        cachedCourseReadingCases = entries;
        return entries;
      })
      .catch((err) => {
        courseReadingCasesPromise = null;
        throw err;
      });
  }
  return courseReadingCasesPromise;
}

