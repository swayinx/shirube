import { hasAudioAsset } from '../audio';
import { cleanDisplayEs } from '../learning/exercise-engine';
import type { Item } from './catalog';

export type SyntaxRole = 'noun' | 'connector' | 'verb' | 'modifier' | 'context';

export interface InterlinearToken {
  jp: string;
  reading: string;
  keyboardHint?: string;
  glossEs: string;
  roleTagEs: string;
  role: SyntaxRole;
  audioAssetId?: string;
}

export interface InterlinearExample {
  tokens: InterlinearToken[];
  translationEs: string;
  sentenceAudioAssetId?: string;
  noteEs?: string;
}

export interface FormulaSegment {
  labelEs: string;
  role: SyntaxRole;
  sampleJp?: string;
  sampleReading?: string;
}

export interface OrthographyContrastSpec {
  titleEs: string;
  asSyllable: {
    labelEs: string;
    wordJp: string;
    reading: string;
    meaningEs: string;
    noteEs: string;
    audioAssetId?: string;
  };
  asConnector: {
    labelEs: string;
    tokens: InterlinearToken[];
    pronunciationEs: string;
    keyboardKey: string;
    audioAssetId?: string;
    noteEs: string;
  };
}

export interface WordTransformSpec {
  anchorJp: string;
  anchorReading: string;
  anchorMeaningEs: string;
  transformedExample: InterlinearExample;
  roleShiftEs: string;
  contrastWithPrevious?: {
    previousConnectorJp: string;
    previousSentenceJp: string;
    previousMeaningEs: string;
    differenceEs: string;
  };
}

export interface GrammarTeachingSchema {
  itemId: string;
  badgeTypeEs: 'Partícula' | 'Conector';
  categoryLabelEs: string;
  pronunciationBadgeEs?: string;
  keyboardKeyHint?: string;
  oneLineCoreEs: string;
  formulaSegments: FormulaSegment[];
  orthographyContrast?: OrthographyContrastSpec;
  wordTransform?: WordTransformSpec;
  examples: InterlinearExample[];
}

export interface GrammarBlockIntroData {
  eyebrowEs: string;
  titleEs: string;
  leadEs: string;
  spanishOrderHintEs: string;
  demoSentence: InterlinearExample;
  demoExamples: InterlinearExample[];
  disguises: Array<{
    jp: string;
    spokenEs: string;
    keyboardKey: string;
    roleEs: string;
    exampleJp: string;
    exampleEs: string;
    particleAudioAssetId: string;
    exampleAudioAssetId: string;
  }>;
  ctaLabelEs: string;
}

const TOKEN_AUDIO_ASSET_MAP: Record<string, string> = {
  は: 'word-wa-particle',
  を: 'word-wo-particle',
  へ: 'word-he-particle',
  の: 'word-no-particle',
  です: 'word-desu-copula',
  えき: 'word-eki',
  いく: 'word-iku',
  いえ: 'word-ie',
  ここ: 'word-koko',
  こえ: 'word-koe',
  きく: 'word-kiku',
  あい: 'word-ai',
  かく: 'word-kaku',
  おおきい: 'word-ookii',
  あおい: 'word-aoi',
  うえ: 'word-ue',
  あお: 'word-ao',
  はい: 'word-hai',
  へや: 'fund-f12-heya-kana',
  いきたい: 'word-ikitai',
  ので: 'word-node',
  てから: 'word-tekara',
  とおもいます: 'word-to-omoimasu',
  おかげで: 'word-okagede',
  にかんして: 'word-nikanshite',
  にちがいない: 'word-nichigainai',
  ざるをえない: 'word-zaruwoenai',
  よぎなくされる: 'word-yoginakusareru',
  きわまりない: 'word-kiwamarinai'
};

export function resolveTokenAudioAssetId(jp: string): string | undefined {
  const clean = jp.trim();
  const mapped = TOKEN_AUDIO_ASSET_MAP[clean];
  if (mapped && hasAudioAsset(mapped)) return mapped;
  return undefined;
}

export function resolveExampleAudioAssetIds(tokens: InterlinearToken[]): string[] {
  return tokens
    .map((tok) => tok.audioAssetId ?? resolveTokenAudioAssetId(tok.jp))
    .filter((id): id is string => Boolean(id));
}

const INTRO_DEMO_EXAMPLES: InterlinearExample[] = [
  {
    tokens: [
      {
        jp: 'えき',
        reading: 'eki',
        glossEs: 'estación',
        roleTagEs: 'lugar',
        role: 'noun',
        audioAssetId: 'word-eki'
      },
      {
        jp: 'へ',
        reading: 'e',
        keyboardHint: 'he',
        glossEs: 'hacia',
        roleTagEs: 'conector',
        role: 'connector',
        audioAssetId: 'word-he-particle'
      },
      {
        jp: 'いく',
        reading: 'iku',
        glossEs: 'ir',
        roleTagEs: 'acción',
        role: 'verb',
        audioAssetId: 'word-iku'
      }
    ],
    translationEs: 'Ir hacia la estación.',
    sentenceAudioAssetId: 'gram-sent-eki-e-iku'
  },
  {
    tokens: [
      {
        jp: 'ここ',
        reading: 'koko',
        glossEs: 'aquí',
        roleTagEs: 'tema',
        role: 'noun',
        audioAssetId: 'word-koko'
      },
      {
        jp: 'は',
        reading: 'wa',
        keyboardHint: 'ha',
        glossEs: 'en cuanto a',
        roleTagEs: 'conector',
        role: 'connector',
        audioAssetId: 'word-wa-particle'
      },
      {
        jp: 'えき',
        reading: 'eki',
        glossEs: 'estación',
        roleTagEs: 'lugar',
        role: 'noun',
        audioAssetId: 'word-eki'
      }
    ],
    translationEs: 'Aquí es la estación.',
    sentenceAudioAssetId: 'gram-sent-koko-wa-eki'
  },
  {
    tokens: [
      {
        jp: 'こえ',
        reading: 'koe',
        glossEs: 'voz',
        roleTagEs: 'objeto',
        role: 'noun',
        audioAssetId: 'word-koe'
      },
      {
        jp: 'を',
        reading: 'o',
        keyboardHint: 'wo',
        glossEs: 'marca objeto',
        roleTagEs: 'conector',
        role: 'connector',
        audioAssetId: 'word-wo-particle'
      },
      {
        jp: 'きく',
        reading: 'kiku',
        glossEs: 'escuchar',
        roleTagEs: 'acción',
        role: 'verb',
        audioAssetId: 'word-kiku'
      }
    ],
    translationEs: 'Escuchar la voz.',
    sentenceAudioAssetId: 'gram-sent-koe-o-kiku'
  },
  {
    tokens: [
      {
        jp: 'いえ',
        reading: 'ie',
        glossEs: 'casa',
        roleTagEs: 'base',
        role: 'noun',
        audioAssetId: 'word-ie'
      },
      {
        jp: 'の',
        reading: 'no',
        glossEs: 'de',
        roleTagEs: 'conector',
        role: 'connector',
        audioAssetId: 'word-no-particle'
      },
      {
        jp: 'うえ',
        reading: 'ue',
        glossEs: 'arriba',
        roleTagEs: 'núcleo',
        role: 'noun',
        audioAssetId: 'word-ue'
      }
    ],
    translationEs: 'Encima de la casa.',
    sentenceAudioAssetId: 'gram-sent-ie-no-ue'
  }
];

export const GRAMMAR_BLOCK_INTRO: GrammarBlockIntroData = {
  eyebrowEs: 'Nuevo bloque · Conectores',
  titleEs: 'Cómo se unen las palabras que ya sabes',
  leadEs:
    'En japonés el conector va detrás de la palabra para cambiar su papel en la frase. Verás los 5 uno por uno, empezando por el primero.',
  spanishOrderHintEs: 'Ir a la estación',
  demoSentence: INTRO_DEMO_EXAMPLES[0]!,
  demoExamples: INTRO_DEMO_EXAMPLES,
  disguises: [
    {
      jp: 'は',
      spokenEs: 'wa',
      keyboardKey: 'ha',
      roleEs: 'Tema de la frase',
      exampleJp: 'いえは おおきい',
      exampleEs: 'la casa es grande',
      particleAudioAssetId: 'word-wa-particle',
      exampleAudioAssetId: 'gram-sent-ie-wa-ookii'
    },
    {
      jp: 'を',
      spokenEs: 'o',
      keyboardKey: 'wo',
      roleEs: 'Objeto directo',
      exampleJp: 'あいを かく',
      exampleEs: 'escribir amor',
      particleAudioAssetId: 'word-wo-particle',
      exampleAudioAssetId: 'gram-sent-ai-o-kaku'
    },
    {
      jp: 'へ',
      spokenEs: 'e',
      keyboardKey: 'he',
      roleEs: 'Dirección o destino',
      exampleJp: 'いえへ いく',
      exampleEs: 'ir a casa',
      particleAudioAssetId: 'word-he-particle',
      exampleAudioAssetId: 'gram-sent-ie-e-iku'
    }
  ],
  ctaLabelEs: 'Empezar con は'
};

export const GRAMMAR_SCHEMAS: Record<string, GrammarTeachingSchema> = {
  'wa-particle': {
    itemId: 'wa-particle',
    badgeTypeEs: 'Partícula',
    categoryLabelEs: 'Partícula de tema',
    pronunciationBadgeEs: 'Suena wa',
    keyboardKeyHint: 'ha',
    oneLineCoreEs:
      'Se pega detrás de un sustantivo para marcar de qué o quién trata la frase.',
    formulaSegments: [
      { labelEs: 'Tema', role: 'noun' },
      { labelEs: 'Conector tema', role: 'connector', sampleJp: 'は', sampleReading: 'wa' },
      { labelEs: 'Comentario', role: 'context' }
    ],
    orthographyContrast: {
      titleEs: 'Sonido en palabra vs como conector',
      asSyllable: {
        labelEs: 'En palabra suena ha',
        wordJp: 'はい',
        reading: 'hai',
        meaningEs: 'sí',
        noteEs: 'Sílaba normal al formar palabras futuras.',
        audioAssetId: 'word-hai'
      },
      asConnector: {
        labelEs: 'Como conector suena wa',
        tokens: [
          { jp: 'いえ', reading: 'ie', glossEs: 'casa', roleTagEs: 'tema', role: 'noun', audioAssetId: 'word-ie' },
          { jp: 'は', reading: 'wa', glossEs: 'en cuanto a', roleTagEs: 'conector', role: 'connector', audioAssetId: 'word-wa-particle' }
        ],
        pronunciationEs: 'wa',
        keyboardKey: 'ha',
        audioAssetId: 'gram-frag-ie-wa',
        noteEs: 'Escrito siempre con は, nunca con わ.'
      }
    },
    wordTransform: {
      anchorJp: 'いえ',
      anchorReading: 'ie',
      anchorMeaningEs: 'casa (palabra suelta)',
      transformedExample: {
        tokens: [
          { jp: 'いえ', reading: 'ie', glossEs: 'casa', roleTagEs: 'tema', role: 'noun', audioAssetId: 'word-ie' },
          { jp: 'は', reading: 'wa', keyboardHint: 'ha', glossEs: 'en cuanto a', roleTagEs: 'conector', role: 'connector', audioAssetId: 'word-wa-particle' },
          { jp: 'おおきい', reading: 'ookii', glossEs: 'grande', roleTagEs: 'adjetivo', role: 'modifier', audioAssetId: 'word-ookii' }
        ],
        translationEs: 'En cuanto a la casa, es grande.',
        sentenceAudioAssetId: 'gram-sent-ie-wa-ookii'
      },
      roleShiftEs: 'Con は detrás, いえ deja de ser una palabra suelta y pasa a ser el tema del que hablas.'
    },
    examples: [
      {
        tokens: [
          { jp: 'ここ', reading: 'koko', glossEs: 'aquí', roleTagEs: 'lugar', role: 'noun', audioAssetId: 'word-koko' },
          { jp: 'は', reading: 'wa', keyboardHint: 'ha', glossEs: 'en cuanto a', roleTagEs: 'conector', role: 'connector', audioAssetId: 'word-wa-particle' },
          { jp: 'えき', reading: 'eki', glossEs: 'estación', roleTagEs: 'atributo', role: 'noun', audioAssetId: 'word-eki' }
        ],
        translationEs: 'Aquí es la estación.',
        sentenceAudioAssetId: 'gram-sent-koko-wa-eki'
      },
      {
        tokens: [
          { jp: 'いえ', reading: 'ie', glossEs: 'casa', roleTagEs: 'tema', role: 'noun', audioAssetId: 'word-ie' },
          { jp: 'は', reading: 'wa', keyboardHint: 'ha', glossEs: 'en cuanto a', roleTagEs: 'conector', role: 'connector', audioAssetId: 'word-wa-particle' },
          { jp: 'おおきい', reading: 'ookii', glossEs: 'grande', roleTagEs: 'adjetivo', role: 'modifier', audioAssetId: 'word-ookii' }
        ],
        translationEs: 'La casa es grande.',
        sentenceAudioAssetId: 'gram-sent-ie-wa-ookii'
      },
      {
        tokens: [
          { jp: 'こえ', reading: 'koe', glossEs: 'voz', roleTagEs: 'tema', role: 'noun', audioAssetId: 'word-koe' },
          { jp: 'は', reading: 'wa', keyboardHint: 'ha', glossEs: 'en cuanto a', roleTagEs: 'conector', role: 'connector', audioAssetId: 'word-wa-particle' },
          { jp: 'おおきい', reading: 'ookii', glossEs: 'fuerte / grande', roleTagEs: 'adjetivo', role: 'modifier', audioAssetId: 'word-ookii' }
        ],
        translationEs: 'La voz es fuerte.',
        sentenceAudioAssetId: 'gram-sent-koe-wa-ookii'
      }
    ]
  },

  'wo-particle': {
    itemId: 'wo-particle',
    badgeTypeEs: 'Partícula',
    categoryLabelEs: 'Partícula de objeto directo',
    pronunciationBadgeEs: 'Suena o',
    keyboardKeyHint: 'wo',
    oneLineCoreEs:
      'Va detrás del objeto sobre el que recae directamente la acción del verbo.',
    formulaSegments: [
      { labelEs: 'Objeto', role: 'noun' },
      { labelEs: 'Conector objeto', role: 'connector', sampleJp: 'を', sampleReading: 'o' },
      { labelEs: 'Verbo de acción', role: 'verb' }
    ],
    orthographyContrast: {
      titleEs: 'Diferencia frente a la vocal お',
      asSyllable: {
        labelEs: 'Vocal normal en palabras',
        wordJp: 'おおきい',
        reading: 'ookii',
        meaningEs: 'grande',
        noteEs: 'Dentro de palabras se usa siempre お.',
        audioAssetId: 'word-ookii'
      },
      asConnector: {
        labelEs: 'Exclusiva para objeto directo',
        tokens: [
          { jp: 'あい', reading: 'ai', glossEs: 'amor', roleTagEs: 'objeto', role: 'noun', audioAssetId: 'word-ai' },
          { jp: 'を', reading: 'o', glossEs: 'marca objeto', roleTagEs: 'conector', role: 'connector', audioAssetId: 'word-wo-particle' },
          { jp: 'かく', reading: 'kaku', glossEs: 'escribir', roleTagEs: 'acción', role: 'verb', audioAssetId: 'word-kaku' }
        ],
        pronunciationEs: 'o',
        keyboardKey: 'wo',
        audioAssetId: 'gram-sent-ai-o-kaku',
        noteEs: 'を no forma palabras; solo marca el objeto.'
      }
    },
    wordTransform: {
      anchorJp: 'いえ',
      anchorReading: 'ie',
      anchorMeaningEs: 'casa (palabra suelta)',
      transformedExample: {
        tokens: [
          { jp: 'いえ', reading: 'ie', glossEs: 'casa', roleTagEs: 'objeto', role: 'noun', audioAssetId: 'word-ie' },
          { jp: 'を', reading: 'o', keyboardHint: 'wo', glossEs: 'objeto', roleTagEs: 'conector', role: 'connector', audioAssetId: 'word-wo-particle' },
          { jp: 'かく', reading: 'kaku', glossEs: 'dibujar', roleTagEs: 'acción', role: 'verb', audioAssetId: 'word-kaku' }
        ],
        translationEs: 'Dibujar una casa.',
        sentenceAudioAssetId: 'gram-sent-ie-o-kaku'
      },
      roleShiftEs: 'Con を detrás, いえ pasa a ser lo que recibe directamente la acción del verbo.',
      contrastWithPrevious: {
        previousConnectorJp: 'は',
        previousSentenceJp: 'いえは おおきい',
        previousMeaningEs: 'la casa es grande',
        differenceEs: 'Con は era el tema del que hablas; con を es el objeto sobre el que actúas.'
      }
    },
    examples: [
      {
        tokens: [
          { jp: 'こえ', reading: 'koe', glossEs: 'voz', roleTagEs: 'objeto', role: 'noun', audioAssetId: 'word-koe' },
          { jp: 'を', reading: 'o', keyboardHint: 'wo', glossEs: 'objeto', roleTagEs: 'conector', role: 'connector', audioAssetId: 'word-wo-particle' },
          { jp: 'きく', reading: 'kiku', glossEs: 'escuchar', roleTagEs: 'acción', role: 'verb', audioAssetId: 'word-kiku' }
        ],
        translationEs: 'Escuchar la voz.',
        sentenceAudioAssetId: 'gram-sent-koe-o-kiku'
      },
      {
        tokens: [
          { jp: 'あい', reading: 'ai', glossEs: 'amor', roleTagEs: 'objeto', role: 'noun', audioAssetId: 'word-ai' },
          { jp: 'を', reading: 'o', keyboardHint: 'wo', glossEs: 'objeto', roleTagEs: 'conector', role: 'connector', audioAssetId: 'word-wo-particle' },
          { jp: 'かく', reading: 'kaku', glossEs: 'escribir', roleTagEs: 'acción', role: 'verb', audioAssetId: 'word-kaku' }
        ],
        translationEs: 'Escribir amor.',
        sentenceAudioAssetId: 'gram-sent-ai-o-kaku'
      },
      {
        tokens: [
          { jp: 'いえ', reading: 'ie', glossEs: 'casa', roleTagEs: 'objeto', role: 'noun', audioAssetId: 'word-ie' },
          { jp: 'を', reading: 'o', keyboardHint: 'wo', glossEs: 'objeto', roleTagEs: 'conector', role: 'connector', audioAssetId: 'word-wo-particle' },
          { jp: 'かく', reading: 'kaku', glossEs: 'dibujar / escribir', roleTagEs: 'acción', role: 'verb', audioAssetId: 'word-kaku' }
        ],
        translationEs: 'Dibujar una casa.',
        sentenceAudioAssetId: 'gram-sent-ie-o-kaku'
      }
    ]
  },

  'he-particle': {
    itemId: 'he-particle',
    badgeTypeEs: 'Partícula',
    categoryLabelEs: 'Partícula de dirección',
    pronunciationBadgeEs: 'Suena e',
    keyboardKeyHint: 'he',
    oneLineCoreEs:
      'No es la vocal え. Va detrás de un lugar para marcar el destino hacia donde vas.',
    formulaSegments: [
      { labelEs: 'Destino', role: 'noun' },
      { labelEs: 'Dirección', role: 'connector', sampleJp: 'へ', sampleReading: 'e' },
      { labelEs: 'Verbo de movimiento', role: 'verb' }
    ],
    orthographyContrast: {
      titleEs: 'Se escribe he pero como conector suena e',
      asSyllable: {
        labelEs: 'En palabra suena he',
        wordJp: 'へや',
        reading: 'heya',
        meaningEs: 'habitación',
        noteEs: 'Dentro de palabras futuras conserva el sonido he.',
        audioAssetId: 'fund-f12-heya-kana'
      },
      asConnector: {
        labelEs: 'Como conector suena e',
        tokens: [
          { jp: 'ここ', reading: 'koko', glossEs: 'aquí', roleTagEs: 'destino', role: 'noun', audioAssetId: 'word-koko' },
          { jp: 'へ', reading: 'e', glossEs: 'hacia', roleTagEs: 'conector', role: 'connector', audioAssetId: 'word-he-particle' },
          { jp: 'いく', reading: 'iku', glossEs: 'ir', roleTagEs: 'acción', role: 'verb', audioAssetId: 'word-iku' }
        ],
        pronunciationEs: 'e',
        keyboardKey: 'he',
        audioAssetId: 'gram-sent-koko-e-iku',
        noteEs: 'Se pronuncia e, pero en teclado escribes he.'
      }
    },
    wordTransform: {
      anchorJp: 'いえ',
      anchorReading: 'ie',
      anchorMeaningEs: 'casa (palabra suelta)',
      transformedExample: {
        tokens: [
          { jp: 'いえ', reading: 'ie', glossEs: 'casa', roleTagEs: 'destino', role: 'noun', audioAssetId: 'word-ie' },
          { jp: 'へ', reading: 'e', keyboardHint: 'he', glossEs: 'hacia', roleTagEs: 'conector', role: 'connector', audioAssetId: 'word-he-particle' },
          { jp: 'いく', reading: 'iku', glossEs: 'ir', roleTagEs: 'acción', role: 'verb', audioAssetId: 'word-iku' }
        ],
        translationEs: 'Ir a casa.',
        sentenceAudioAssetId: 'gram-sent-ie-e-iku'
      },
      roleShiftEs: 'Con へ detrás, いえ pasa a ser el destino hacia el que te mueves.',
      contrastWithPrevious: {
        previousConnectorJp: 'を',
        previousSentenceJp: 'いえを かく',
        previousMeaningEs: 'dibujar una casa',
        differenceEs: 'Con を era lo que dibujas; con へ es el lugar hacia donde vas.'
      }
    },
    examples: [
      {
        tokens: [
          { jp: 'えき', reading: 'eki', glossEs: 'estación', roleTagEs: 'destino', role: 'noun', audioAssetId: 'word-eki' },
          { jp: 'へ', reading: 'e', keyboardHint: 'he', glossEs: 'hacia', roleTagEs: 'conector', role: 'connector', audioAssetId: 'word-he-particle' },
          { jp: 'いく', reading: 'iku', glossEs: 'ir', roleTagEs: 'acción', role: 'verb', audioAssetId: 'word-iku' }
        ],
        translationEs: 'Ir hacia la estación.',
        sentenceAudioAssetId: 'gram-sent-eki-e-iku'
      },
      {
        tokens: [
          { jp: 'いえ', reading: 'ie', glossEs: 'casa', roleTagEs: 'destino', role: 'noun', audioAssetId: 'word-ie' },
          { jp: 'へ', reading: 'e', keyboardHint: 'he', glossEs: 'hacia', roleTagEs: 'conector', role: 'connector', audioAssetId: 'word-he-particle' },
          { jp: 'いく', reading: 'iku', glossEs: 'ir', roleTagEs: 'acción', role: 'verb', audioAssetId: 'word-iku' }
        ],
        translationEs: 'Ir a casa.',
        sentenceAudioAssetId: 'gram-sent-ie-e-iku'
      },
      {
        tokens: [
          { jp: 'うえ', reading: 'ue', glossEs: 'arriba', roleTagEs: 'destino', role: 'noun', audioAssetId: 'word-ue' },
          { jp: 'へ', reading: 'e', keyboardHint: 'he', glossEs: 'hacia', roleTagEs: 'conector', role: 'connector', audioAssetId: 'word-he-particle' },
          { jp: 'いく', reading: 'iku', glossEs: 'ir', roleTagEs: 'acción', role: 'verb', audioAssetId: 'word-iku' }
        ],
        translationEs: 'Ir hacia arriba.',
        sentenceAudioAssetId: 'gram-sent-ue-e-iku'
      }
    ]
  },

  'no-particle': {
    itemId: 'no-particle',
    badgeTypeEs: 'Partícula',
    categoryLabelEs: 'Partícula de conexión entre sustantivos',
    pronunciationBadgeEs: 'Suena no',
    keyboardKeyHint: 'no',
    oneLineCoreEs:
      'Enlaza dos sustantivos (X de Y): el segundo es el elemento principal y el primero lo concreta.',
    formulaSegments: [
      { labelEs: 'Base', role: 'noun' },
      { labelEs: 'Conector de', role: 'connector', sampleJp: 'の', sampleReading: 'no' },
      { labelEs: 'Núcleo', role: 'noun' }
    ],
    orthographyContrast: {
      titleEs: 'Cuándo no usar の y cuándo sí',
      asSyllable: {
        labelEs: 'Adjetivo -い + sustantivo (sin の)',
        wordJp: 'あおい',
        reading: 'aoi',
        meaningEs: 'azul (+ いえ = casa azul)',
        noteEs: 'Los adjetivos en -い unen directo sin の.',
        audioAssetId: 'word-aoi'
      },
      asConnector: {
        labelEs: 'Sustantivo + の + sustantivo',
        tokens: [
          { jp: 'あお', reading: 'ao', glossEs: 'azul', roleTagEs: 'base', role: 'noun', audioAssetId: 'word-ao' },
          { jp: 'の', reading: 'no', glossEs: 'de', roleTagEs: 'conector', role: 'connector', audioAssetId: 'word-no-particle' },
          { jp: 'いえ', reading: 'ie', glossEs: 'casa', roleTagEs: 'núcleo', role: 'noun', audioAssetId: 'word-ie' }
        ],
        pronunciationEs: 'no',
        keyboardKey: 'no',
        audioAssetId: 'gram-sent-ao-no-ie',
        noteEs: 'Dos sustantivos siempre se enlazan con の.'
      }
    },
    wordTransform: {
      anchorJp: 'いえ',
      anchorReading: 'ie',
      anchorMeaningEs: 'casa (palabra suelta)',
      transformedExample: {
        tokens: [
          { jp: 'いえ', reading: 'ie', glossEs: 'casa', roleTagEs: 'base', role: 'noun', audioAssetId: 'word-ie' },
          { jp: 'の', reading: 'no', keyboardHint: 'no', glossEs: 'de', roleTagEs: 'conector', role: 'connector', audioAssetId: 'word-no-particle' },
          { jp: 'うえ', reading: 'ue', glossEs: 'arriba', roleTagEs: 'núcleo', role: 'noun', audioAssetId: 'word-ue' }
        ],
        translationEs: 'Encima de la casa.',
        sentenceAudioAssetId: 'gram-sent-ie-no-ue'
      },
      roleShiftEs: 'Con の detrás, いえ concreta o ubica al sustantivo siguiente (la parte de arriba, de la casa).',
      contrastWithPrevious: {
        previousConnectorJp: 'へ',
        previousSentenceJp: 'いえへ いく',
        previousMeaningEs: 'ir a casa',
        differenceEs: 'へ une un lugar con un verbo; の une dos sustantivos entre sí (adjetivos en -い van sin の).'
      }
    },
    examples: [
      {
        tokens: [
          { jp: 'いえ', reading: 'ie', glossEs: 'casa', roleTagEs: 'base', role: 'noun', audioAssetId: 'word-ie' },
          { jp: 'の', reading: 'no', keyboardHint: 'no', glossEs: 'de', roleTagEs: 'conector', role: 'connector', audioAssetId: 'word-no-particle' },
          { jp: 'うえ', reading: 'ue', glossEs: 'arriba', roleTagEs: 'núcleo', role: 'noun', audioAssetId: 'word-ue' }
        ],
        translationEs: 'Encima de la casa.',
        sentenceAudioAssetId: 'gram-sent-ie-no-ue'
      },
      {
        tokens: [
          { jp: 'えき', reading: 'eki', glossEs: 'estación', roleTagEs: 'base', role: 'noun', audioAssetId: 'word-eki' },
          { jp: 'の', reading: 'no', keyboardHint: 'no', glossEs: 'de', roleTagEs: 'conector', role: 'connector', audioAssetId: 'word-no-particle' },
          { jp: 'ここ', reading: 'koko', glossEs: 'aquí', roleTagEs: 'núcleo', role: 'noun', audioAssetId: 'word-koko' }
        ],
        translationEs: 'Esta zona de la estación.',
        sentenceAudioAssetId: 'gram-sent-eki-no-koko'
      },
      {
        tokens: [
          { jp: 'あお', reading: 'ao', glossEs: 'color azul', roleTagEs: 'base', role: 'noun', audioAssetId: 'word-ao' },
          { jp: 'の', reading: 'no', keyboardHint: 'no', glossEs: 'de', roleTagEs: 'conector', role: 'connector', audioAssetId: 'word-no-particle' },
          { jp: 'いえ', reading: 'ie', glossEs: 'casa', roleTagEs: 'núcleo', role: 'noun', audioAssetId: 'word-ie' }
        ],
        translationEs: 'Una casa de color azul.',
        sentenceAudioAssetId: 'gram-sent-ao-no-ie'
      }
    ]
  },

  'desu-copula': {
    itemId: 'desu-copula',
    badgeTypeEs: 'Partícula',
    categoryLabelEs: 'Cópula de cierre cortés',
    pronunciationBadgeEs: 'Suena desu',
    keyboardKeyHint: 'desu',
    oneLineCoreEs:
      'Cierra afirmaciones de sustantivo o adjetivo con cortesía (es / está). Con か pregunta.',
    formulaSegments: [
      { labelEs: 'Tema + は', role: 'noun' },
      { labelEs: 'Atributo', role: 'noun' },
      { labelEs: 'Cierre cortés', role: 'connector', sampleJp: 'です', sampleReading: 'desu' }
    ],
    wordTransform: {
      anchorJp: 'ここは えき',
      anchorReading: 'koko wa eki',
      anchorMeaningEs: 'aquí, la estación (sin cierre)',
      transformedExample: {
        tokens: [
          { jp: 'ここ', reading: 'koko', glossEs: 'aquí', roleTagEs: 'tema', role: 'noun', audioAssetId: 'word-koko' },
          { jp: 'は', reading: 'wa', keyboardHint: 'ha', glossEs: 'en cuanto a', roleTagEs: 'conector', role: 'connector', audioAssetId: 'word-wa-particle' },
          { jp: 'えき', reading: 'eki', glossEs: 'estación', roleTagEs: 'atributo', role: 'noun', audioAssetId: 'word-eki' },
          { jp: 'です', reading: 'desu', glossEs: 'es', roleTagEs: 'cierre', role: 'connector', audioAssetId: 'word-desu-copula' }
        ],
        translationEs: 'Aquí es la estación.',
        sentenceAudioAssetId: 'gram-sent-koko-wa-eki-desu'
      },
      roleShiftEs: 'Al poner です al final, el enunciado se convierte en una afirmación cortés completa (es o está).',
      contrastWithPrevious: {
        previousConnectorJp: 'の',
        previousSentenceJp: 'いえの うえ',
        previousMeaningEs: 'encima de la casa',
        differenceEs: 'の conecta dos sustantivos en medio; です cierra toda la oración al final.'
      }
    },
    examples: [
      {
        tokens: [
          { jp: 'ここ', reading: 'koko', glossEs: 'aquí', roleTagEs: 'tema', role: 'noun', audioAssetId: 'word-koko' },
          { jp: 'は', reading: 'wa', keyboardHint: 'ha', glossEs: 'en cuanto a', roleTagEs: 'conector', role: 'connector', audioAssetId: 'word-wa-particle' },
          { jp: 'えき', reading: 'eki', glossEs: 'estación', roleTagEs: 'atributo', role: 'noun', audioAssetId: 'word-eki' },
          { jp: 'です', reading: 'desu', glossEs: 'es', roleTagEs: 'cierre', role: 'connector', audioAssetId: 'word-desu-copula' }
        ],
        translationEs: 'Aquí es la estación.',
        sentenceAudioAssetId: 'gram-sent-koko-wa-eki-desu'
      },
      {
        tokens: [
          { jp: 'あおい', reading: 'aoi', glossEs: 'azul', roleTagEs: 'adjetivo', role: 'modifier', audioAssetId: 'word-aoi' },
          { jp: 'いえ', reading: 'ie', glossEs: 'casa', roleTagEs: 'núcleo', role: 'noun', audioAssetId: 'word-ie' },
          { jp: 'です', reading: 'desu', glossEs: 'es', roleTagEs: 'cierre', role: 'connector', audioAssetId: 'word-desu-copula' }
        ],
        translationEs: 'Es una casa azul.',
        sentenceAudioAssetId: 'gram-sent-aoi-ie-desu'
      },
      {
        tokens: [
          { jp: 'おおきい', reading: 'ookii', glossEs: 'grande', roleTagEs: 'adjetivo', role: 'modifier', audioAssetId: 'word-ookii' },
          { jp: 'えき', reading: 'eki', glossEs: 'estación', roleTagEs: 'núcleo', role: 'noun', audioAssetId: 'word-eki' },
          { jp: 'です', reading: 'desu', glossEs: 'es', roleTagEs: 'cierre', role: 'connector', audioAssetId: 'word-desu-copula' }
        ],
        translationEs: 'Es una estación grande.',
        sentenceAudioAssetId: 'gram-sent-ookii-eki-desu'
      }
    ]
  },

  ikitai: {
    itemId: 'ikitai',
    badgeTypeEs: 'Conector',
    categoryLabelEs: 'Desiderativo verbal (-たい)',
    pronunciationBadgeEs: 'Raíz いき + たい',
    oneLineCoreEs:
      'Cambia ます por たい para expresar deseo propio (quiero ir). Funciona como adjetivo -い.',
    formulaSegments: [
      { labelEs: 'Raíz verbal', role: 'verb' },
      { labelEs: 'Deseo', role: 'connector', sampleJp: 'たい', sampleReading: 'tai' },
      { labelEs: 'Cierre cortés', role: 'context' }
    ],
    examples: [
      {
        tokens: [
          { jp: 'えき', reading: 'eki', glossEs: 'estación', roleTagEs: 'DESTINO', role: 'noun', audioAssetId: 'word-eki' },
          { jp: 'へ', reading: 'e', keyboardHint: 'he', glossEs: 'hacia', roleTagEs: 'CONECTOR', role: 'connector', audioAssetId: 'word-he-particle' },
          { jp: 'いき', reading: 'iki', glossEs: 'ir (raíz)', roleTagEs: 'VERBO', role: 'verb' },
          { jp: 'たいです', reading: 'tai desu', glossEs: 'quiero', roleTagEs: 'DESEO', role: 'connector' }
        ],
        translationEs: 'Quiero ir a la estación.',
        sentenceAudioAssetId: 'gram-sent-eki-e-ikitai-desu'
      }
    ]
  },

  node: {
    itemId: 'node',
    badgeTypeEs: 'Conector',
    categoryLabelEs: 'Conector causal suave',
    oneLineCoreEs:
      'Une una causa objetiva con su resultado sin sonar brusco (como / dado que).',
    formulaSegments: [
      { labelEs: 'Causa', role: 'context' },
      { labelEs: 'Dado que', role: 'connector', sampleJp: 'ので', sampleReading: 'node' },
      { labelEs: 'Resultado', role: 'verb' }
    ],
    examples: [
      {
        tokens: [
          { jp: 'にほんごが', reading: 'nihongo ga', glossEs: 'el japonés', roleTagEs: 'SUJETO', role: 'noun' },
          { jp: 'すきな', reading: 'suki na', glossEs: 'me gusta', roleTagEs: 'ESTADO', role: 'modifier' },
          { jp: 'ので', reading: 'node', glossEs: 'como', roleTagEs: 'CONECTOR', role: 'connector', audioAssetId: 'word-node' },
          { jp: 'かきます', reading: 'kakimasu', glossEs: 'escribo', roleTagEs: 'ACCIÓN', role: 'verb' }
        ],
        translationEs: 'Como me gusta el japonés, escribo.',
        sentenceAudioAssetId: 'gram-sent-nihongo-suki-node'
      }
    ]
  },

  tekara: {
    itemId: 'tekara',
    badgeTypeEs: 'Conector',
    categoryLabelEs: 'Conector de secuencia temporal',
    oneLineCoreEs:
      'Marca orden estricto entre acciones: tras completar la primera ocurre la segunda (después de).',
    formulaSegments: [
      { labelEs: 'Verbo en forma -て', role: 'verb' },
      { labelEs: 'Después de', role: 'connector', sampleJp: 'から', sampleReading: 'kara' },
      { labelEs: 'Acción siguiente', role: 'verb' }
    ],
    examples: [
      {
        tokens: [
          { jp: 'こえを', reading: 'koe o', glossEs: 'la voz', roleTagEs: 'OBJETO', role: 'noun' },
          { jp: 'きいて', reading: 'kiite', glossEs: 'escuchar (-te)', roleTagEs: 'ACCIÓN 1', role: 'verb' },
          { jp: 'から', reading: 'kara', glossEs: 'después de', roleTagEs: 'CONECTOR', role: 'connector' },
          { jp: 'かきます', reading: 'kakimasu', glossEs: 'escribo', roleTagEs: 'ACCIÓN 2', role: 'verb' }
        ],
        translationEs: 'Después de escuchar la voz, escribo.',
        sentenceAudioAssetId: 'gram-sent-koe-kiite-kara'
      }
    ]
  },

  'to-omoimasu': {
    itemId: 'to-omoimasu',
    badgeTypeEs: 'Conector',
    categoryLabelEs: 'Conector de opinión / cita',
    oneLineCoreEs:
      'Envuelve una idea en forma corta mediante la partícula de cita と + おもいます (creo que).',
    formulaSegments: [
      { labelEs: 'Idea en forma corta', role: 'modifier' },
      { labelEs: 'Creo que', role: 'connector', sampleJp: 'とおもいます', sampleReading: 'to omoimasu' }
    ],
    examples: [
      {
        tokens: [
          { jp: 'あおい', reading: 'aoi', glossEs: 'azul', roleTagEs: 'ADJETIVO', role: 'modifier', audioAssetId: 'word-aoi' },
          { jp: 'いえだ', reading: 'ie da', glossEs: 'es casa', roleTagEs: 'NÚCLEO', role: 'noun' },
          { jp: 'とおもいます', reading: 'to omoimasu', glossEs: 'creo que', roleTagEs: 'CONECTOR', role: 'connector', audioAssetId: 'word-to-omoimasu' }
        ],
        translationEs: 'Creo que es una casa azul.',
        sentenceAudioAssetId: 'gram-sent-aoi-ie-to-omoimasu'
      }
    ]
  },

  okagede: {
    itemId: 'okagede',
    badgeTypeEs: 'Conector',
    categoryLabelEs: 'Conector de causa favorable',
    oneLineCoreEs:
      'Atribuye un resultado positivo con gratitud (gracias a). Solo se usa con desenlaces buenos.',
    formulaSegments: [
      { labelEs: 'Sustantivo + の', role: 'noun' },
      { labelEs: 'Gracias a', role: 'connector', sampleJp: 'おかげで', sampleReading: 'okage de' },
      { labelEs: 'Resultado bueno', role: 'verb' }
    ],
    examples: [
      {
        tokens: [
          { jp: 'せんせいの', reading: 'sensei no', glossEs: 'del profesor', roleTagEs: 'CAUSA', role: 'noun' },
          { jp: 'おかげで', reading: 'okage de', glossEs: 'gracias a', roleTagEs: 'CONECTOR', role: 'connector', audioAssetId: 'word-okagede' },
          { jp: 'わかります', reading: 'wakarimasu', glossEs: 'entiendo', roleTagEs: 'RESULTADO', role: 'verb' }
        ],
        translationEs: 'Gracias al profesor, entiendo.',
        sentenceAudioAssetId: 'gram-sent-sensei-okagede'
      }
    ]
  },

  nikanshite: {
    itemId: 'nikanshite',
    badgeTypeEs: 'Conector',
    categoryLabelEs: 'Conector temático formal',
    oneLineCoreEs:
      'Introduce el ámbito o tema tratado en registro formal (con respecto a / acerca de).',
    formulaSegments: [
      { labelEs: 'Asunto', role: 'noun' },
      { labelEs: 'Respecto a', role: 'connector', sampleJp: 'にかんして', sampleReading: 'ni kanshite' },
      { labelEs: 'Predicado', role: 'verb' }
    ],
    examples: [
      {
        tokens: [
          { jp: 'よてい', reading: 'yotei', glossEs: 'el plan', roleTagEs: 'TEMA', role: 'noun' },
          { jp: 'にかんして', reading: 'ni kanshite', glossEs: 'con respecto a', roleTagEs: 'CONECTOR', role: 'connector', audioAssetId: 'word-nikanshite' },
          { jp: 'ききます', reading: 'kikimasu', glossEs: 'pregunto', roleTagEs: 'ACCIÓN', role: 'verb' }
        ],
        translationEs: 'Pregunto con respecto al plan.',
        sentenceAudioAssetId: 'gram-sent-yotei-nikanshite'
      }
    ]
  },

  nichigainai: {
    itemId: 'nichigainai',
    badgeTypeEs: 'Conector',
    categoryLabelEs: 'Conector de deducción firme',
    oneLineCoreEs:
      'Expresa convicción basada en indicios claros (sin duda / seguro que).',
    formulaSegments: [
      { labelEs: 'Afirmación base', role: 'modifier' },
      { labelEs: 'Sin duda', role: 'connector', sampleJp: 'にちがいない', sampleReading: 'ni chigai nai' }
    ],
    examples: [
      {
        tokens: [
          { jp: 'ここは', reading: 'koko wa', glossEs: 'este lugar', roleTagEs: 'TEMA', role: 'noun' },
          { jp: 'べんり', reading: 'benri', glossEs: 'práctico', roleTagEs: 'ATRIBUTO', role: 'modifier' },
          { jp: 'にちがいない', reading: 'ni chigai nai', glossEs: 'sin duda es', roleTagEs: 'CONECTOR', role: 'connector', audioAssetId: 'word-nichigainai' }
        ],
        translationEs: 'Sin duda este lugar es práctico.',
        sentenceAudioAssetId: 'gram-sent-koko-benri-nichigainai'
      }
    ]
  },

  zaruwoenai: {
    itemId: 'zaruwoenai',
    badgeTypeEs: 'Conector',
    categoryLabelEs: 'Conector de obligación inevitable',
    oneLineCoreEs:
      'Indica que las circunstancias no dejan otra opción (no tener más remedio que).',
    formulaSegments: [
      { labelEs: 'Raíz negativa', role: 'verb' },
      { labelEs: 'Inevitable', role: 'connector', sampleJp: 'ざるをえない', sampleReading: 'zaru o enai' }
    ],
    examples: [
      {
        tokens: [
          { jp: 'よていを', reading: 'yotei o', glossEs: 'el plan', roleTagEs: 'OBJETO', role: 'noun' },
          { jp: 'みなおさ', reading: 'minaosa', glossEs: 'revisar', roleTagEs: 'VERBO', role: 'verb' },
          { jp: 'ざるをえない', reading: 'zaru o enai', glossEs: 'no queda otra que', roleTagEs: 'CONECTOR', role: 'connector', audioAssetId: 'word-zaruwoenai' }
        ],
        translationEs: 'No queda más remedio que revisar el plan.',
        sentenceAudioAssetId: 'gram-sent-yotei-zaruwoenai'
      }
    ]
  },

  yoginakusareru: {
    itemId: 'yoginakusareru',
    badgeTypeEs: 'Conector',
    categoryLabelEs: 'Construcción formal de coacción',
    oneLineCoreEs:
      'Registro culto/periodístico para indicar que causas externas fuerzan un cambio.',
    formulaSegments: [
      { labelEs: 'Sustantivo + を', role: 'noun' },
      { labelEs: 'Forzado a', role: 'connector', sampleJp: 'よぎなくされる', sampleReading: 'yoginaku sareru' }
    ],
    examples: [
      {
        tokens: [
          { jp: 'よていの', reading: 'yotei no', glossEs: 'del plan', roleTagEs: 'BASE', role: 'noun' },
          { jp: 'へんこうを', reading: 'henkou o', glossEs: 'el cambio', roleTagEs: 'OBJETO', role: 'noun' },
          { jp: 'よぎなくされる', reading: 'yoginaku sareru', glossEs: 'verse forzado a', roleTagEs: 'CONECTOR', role: 'connector', audioAssetId: 'word-yoginakusareru' }
        ],
        translationEs: 'Verse forzado a cambiar el plan.',
        sentenceAudioAssetId: 'gram-sent-yotei-yoginakusareru'
      }
    ]
  },

  kiwamarinai: {
    itemId: 'kiwamarinai',
    badgeTypeEs: 'Conector',
    categoryLabelEs: 'Sufijo intensificador extremo',
    oneLineCoreEs:
      'Se pospone a adjetivos en registro culto para llevar la cualidad al extremo.',
    formulaSegments: [
      { labelEs: 'Adjetivo base', role: 'modifier' },
      { labelEs: 'En grado sumo', role: 'connector', sampleJp: 'きわまりない', sampleReading: 'kiwamarinai' }
    ],
    examples: [
      {
        tokens: [
          { jp: 'こんきょが なく、', reading: 'konkyo ga naku,', glossEs: 'sin fundamento,', roleTagEs: 'CONTEXTO', role: 'noun' },
          { jp: 'きけん', reading: 'kiken', glossEs: 'peligroso', roleTagEs: 'ADJETIVO', role: 'modifier' },
          { jp: 'きわまりない', reading: 'kiwamarinai', glossEs: 'en grado sumo', roleTagEs: 'CONECTOR', role: 'connector', audioAssetId: 'word-kiwamarinai' }
        ],
        translationEs: 'Carece de fundamento y es sumamente peligroso.',
        sentenceAudioAssetId: 'gram-sent-konkyo-kiwamarinai'
      }
    ]
  }
};

export function getGrammarTeachingSchema(item: Item | undefined): GrammarTeachingSchema | null {
  if (!item || item.kind !== 'grammar') return null;
  const preset = GRAMMAR_SCHEMAS[item.id];
  if (preset) return preset;

  const isParticle = item.id.includes('particle') || item.id === 'desu-copula';
  const cleanMeaning = cleanDisplayEs(item.meaning ?? item.romaji);
  return {
    itemId: item.id,
    badgeTypeEs: isParticle ? 'Partícula' : 'Conector',
    categoryLabelEs: isParticle ? 'Partícula gramatical' : 'Conector gramatical',
    pronunciationBadgeEs:
      item.reading && item.reading !== item.jp
        ? `Se lee ${item.romaji} al conectar`
        : undefined,
    oneLineCoreEs: cleanDisplayEs(item.grammarNote ?? item.mnemonic ?? cleanMeaning),
    formulaSegments: [
      { labelEs: 'Pieza previa', role: 'noun' },
      { labelEs: cleanMeaning, role: 'connector', sampleJp: item.jp, sampleReading: item.romaji }
    ],
    examples: item.contextSentence
      ? (() => {
          const sent = item.contextSentence;
          const needle = item.reading && sent.includes(item.reading) ? item.reading : sent.includes(item.jp) ? item.jp : '';
          let tokens: InterlinearToken[];
          if (needle && sent.length > needle.length) {
            const idx = sent.indexOf(needle);
            const pre = sent.slice(0, idx).trim();
            const post = sent.slice(idx + needle.length).trim();
            tokens = [];
            if (pre) {
              tokens.push({ jp: pre, reading: pre, glossEs: 'Contexto previo', roleTagEs: 'CONTEXTO', role: 'noun' });
            }
            tokens.push({ jp: needle, reading: item.romaji, glossEs: cleanMeaning, roleTagEs: 'PATRÓN', role: 'connector', audioAssetId: item.audioAssetId });
            if (post) {
              tokens.push({ jp: post, reading: post, glossEs: 'Cierre', roleTagEs: 'CONTEXTO', role: 'verb' });
            }
            if (tokens.length < 2) {
              tokens.push({ jp: sent, reading: item.romaji, glossEs: cleanMeaning, roleTagEs: 'ORACIÓN', role: 'context' });
            }
          } else {
            const mid = Math.max(1, Math.floor(sent.length / 2));
            tokens = [
              { jp: sent.slice(0, mid), reading: sent.slice(0, mid), glossEs: 'Contexto', roleTagEs: 'CONTEXTO', role: 'noun' },
              { jp: sent.slice(mid), reading: item.romaji, glossEs: cleanMeaning, roleTagEs: 'PATRÓN', role: 'connector', audioAssetId: item.audioAssetId }
            ];
          }
          return [
            {
              tokens,
              translationEs: cleanDisplayEs(item.contextTranslation ?? cleanMeaning),
              sentenceAudioAssetId: item.audioAssetId
            }
          ];
        })()
      : []
  };
}
