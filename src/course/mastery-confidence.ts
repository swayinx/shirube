import {
  highFrequencyKanji,
  itemFor,
  lessons,
  type HighFrequencyKanjiEntry,
  type Lesson,
  type StageId
} from './catalog';
import {
  evaluateLessonEligibility,
  itemMasterySummary,
  MIN_MASTERY_DISTINCT_DAYS,
  MIN_MASTERY_INDEPENDENT_HITS,
  MIN_MASTERY_STABILITY_DAYS
} from './eligibility';
import { reviewSummaryForItem } from './reviews';
import { independent, type Session } from './session';

export {
  MIN_MASTERY_DISTINCT_DAYS,
  MIN_MASTERY_INDEPENDENT_HITS,
  MIN_MASTERY_STABILITY_DAYS
};

export type ConfidenceTier = 'mastered' | 'learning' | 'introduced' | 'unseen';

export interface ConfidenceMetric {
  percentage: number;
  tier: ConfidenceTier;
  tierLabelEs: string;
  independentHits: number;
  distinctDays: number;
  assistedHits: number;
  totalAttempts: number;
  stabilityDays: number;
  detailEs: string;
}

export interface KanaMatrixCell {
  id: string;
  romaji: string;
  hiragana: string;
  katakana: string;
  vowelCol: 'a' | 'i' | 'u' | 'e' | 'o';
  rowId: string;
  hiraganaTipEs: string;
  katakanaTipEs: string;
  exampleJp: string;
  exampleKatakana: string;
  exampleRomaji: string;
  exampleEs: string;
  linkedItemIds: string[];
  lessonId: string;
}

export interface KanaMatrixRow {
  id: string;
  group: 'gojuon' | 'dakuten' | 'yoon';
  rowCode: string;
  titleEs: string;
  consonantRuleEs: string;
  cells: Array<KanaMatrixCell | null>;
}

export interface EnhancedKanjiEntry extends HighFrequencyKanjiEntry {
  strokesCount: number;
  radicalEs: string;
  writingFormsNoteEs: string;
  linkedItemIds: string[];
  lessonId: string;
}

const itemConfidenceCache = new WeakMap<Session, Map<string, ConfidenceMetric>>();

/**
 * Calcula el porcentaje de confiabilidad real (0% a 100%) de un ítem del catálogo
 * combinando evidencia independiente (sin pistas), precisión histórica y estabilidad FSRS.
 */
export function computeItemConfidence(session: Session, itemId: string): ConfidenceMetric {
  let sessionMap = itemConfidenceCache.get(session);
  if (!sessionMap) {
    sessionMap = new Map<string, ConfidenceMetric>();
    itemConfidenceCache.set(session, sessionMap);
  }
  const cached = sessionMap.get(itemId);
  if (cached) return cached;

  const summary = itemMasterySummary(session, itemId);
  const reviewState = reviewSummaryForItem(session, itemId);
  const stabilityDays = reviewState?.stabilityDays ?? 0;

  let result: ConfidenceMetric;

  if (!summary.presented && summary.attempts === 0) {
    result = {
      percentage: 0,
      tier: 'unseen',
      tierLabelEs: 'Pendiente (0%)',
      independentHits: 0,
      distinctDays: 0,
      assistedHits: 0,
      totalAttempts: 0,
      stabilityDays: 0,
      detailEs: 'Aún no estudiado en esta sesión.'
    };
    sessionMap.set(itemId, result);
    return result;
  }

  if (summary.attempts === 0 && summary.presented) {
    result = {
      percentage: 25,
      tier: 'introduced',
      tierLabelEs: 'Ficha vista (25%)',
      independentHits: 0,
      distinctDays: 0,
      assistedHits: 0,
      totalAttempts: 0,
      stabilityDays: 0,
      detailEs: 'Tarjeta estudiada; falta verificar por escrito sin pistas.'
    };
    sessionMap.set(itemId, result);
    return result;
  }

  const accuracyRatio =
    summary.attempts > 0
      ? (summary.independentHits + summary.assistedHits * 0.45) / summary.attempts
      : 0;

  const stabilityBonus = Math.min(12, Math.round(stabilityDays * 2));
  const extraIndependentHits = Math.max(0, summary.independentHits - 2);
  const continuousPracticeBonus = Math.min(10, Math.round(extraIndependentHits * 2.5));

  let rawPct = 35;
  if (summary.independentHits === 0) {
    rawPct = Math.round(32 + accuracyRatio * 18);
  } else if (summary.independentHits === 1) {
    rawPct = Math.round(62 + accuracyRatio * 16 + stabilityBonus * 0.5);
  } else {
    rawPct = Math.round(
      80 + accuracyRatio * 12 + stabilityBonus + continuousPracticeBonus
    );
  }

  const percentage = Math.max(10, Math.min(100, rawPct));

  let tier: ConfidenceTier = 'introduced';
  let tierLabelEs = `Iniciado (${percentage}%)`;
  if (
    percentage >= 80 &&
    summary.independentHits >= MIN_MASTERY_INDEPENDENT_HITS &&
    summary.distinctDays >= MIN_MASTERY_DISTINCT_DAYS &&
    stabilityDays >= MIN_MASTERY_STABILITY_DAYS
  ) {
    tier = 'mastered';
    tierLabelEs = `Confiable (${percentage}%)`;
  } else if (percentage >= 45) {
    tier = 'learning';
    tierLabelEs = `En práctica (${percentage}%)`;
  }

  const detailEs =
    summary.independentHits > 0
      ? `${summary.independentHits} acierto(s) sin pistas en ${summary.distinctDays} día(s) de ${summary.attempts} intento(s)${
          stabilityDays > 0 ? ` · FSRS ${stabilityDays}d` : ''
        }`
      : `${summary.assistedHits} con apoyo de ${summary.attempts} intento(s) · requiere recuerdo sin pista`;

  result = {
    percentage,
    tier,
    tierLabelEs,
    independentHits: summary.independentHits,
    distinctDays: summary.distinctDays,
    assistedHits: summary.assistedHits,
    totalAttempts: summary.attempts,
    stabilityDays,
    detailEs
  };
  sessionMap.set(itemId, result);
  return result;
}

/**
 * Calcula la confiabilidad agregada de cualquier conjunto de IDs de ítems.
 */
export function computeGroupConfidence(
  session: Session,
  itemIds: string[]
): ConfidenceMetric {
  const uniqueIds = Array.from(new Set(itemIds.filter(Boolean)));
  if (uniqueIds.length === 0) {
    return {
      percentage: 0,
      tier: 'unseen',
      tierLabelEs: 'Pendiente (0%)',
      independentHits: 0,
      distinctDays: 0,
      assistedHits: 0,
      totalAttempts: 0,
      stabilityDays: 0,
      detailEs: 'Sin elementos asociados.'
    };
  }

  const metrics = uniqueIds.map((id) => computeItemConfidence(session, id));
  const totalPct = metrics.reduce((acc, m) => acc + m.percentage, 0);
  const percentage = Math.round(totalPct / metrics.length);
  const independentHits = metrics.reduce((acc, m) => acc + m.independentHits, 0);
  const assistedHits = metrics.reduce((acc, m) => acc + m.assistedHits, 0);
  const totalAttempts = metrics.reduce((acc, m) => acc + m.totalAttempts, 0);
  // Criterio conservador de grupo: estabilidad mínima y días distintos mínimos (nunca Math.max)
  const minStability = Math.min(...metrics.map((m) => m.stabilityDays));
  const minDistinctDays = Math.min(...metrics.map((m) => m.distinctDays));
  const masteredCount = metrics.filter((m) => m.tier === 'mastered').length;

  let tier: ConfidenceTier = 'unseen';
  let tierLabelEs = `Pendiente (0%)`;

  if (
    masteredCount === uniqueIds.length &&
    minStability >= MIN_MASTERY_STABILITY_DAYS &&
    minDistinctDays >= MIN_MASTERY_DISTINCT_DAYS
  ) {
    tier = 'mastered';
    tierLabelEs = `Confiable (${percentage}%)`;
  } else if (percentage >= 45) {
    tier = 'learning';
    tierLabelEs = `En práctica (${percentage}%)`;
  } else if (percentage > 0) {
    tier = 'introduced';
    tierLabelEs = `Iniciado (${percentage}%)`;
  }

  const practicedCount = metrics.filter((m) => m.percentage > 0).length;

  return {
    percentage,
    tier,
    tierLabelEs,
    independentHits,
    distinctDays: minDistinctDays,
    assistedHits,
    totalAttempts,
    stabilityDays: minStability,
    detailEs: `${masteredCount}/${uniqueIds.length} dominadas · ${practicedCount}/${uniqueIds.length} piezas activas · ${independentHits} aciertos sin pistas`
  };
}

/**
 * Tabla completa Gojūon (Hiragana + Katakana) + Dakuten + Yōon vinculada a las lecciones del curso.
 */
export const KANA_MATRIX_ROWS: KanaMatrixRow[] = [
  {
    id: 'row-vowels',
    group: 'gojuon',
    rowCode: 'Vocales (あ / ア)',
    titleEs: 'Fila 1 · Las 5 vocales puras (Base de todo el japonés)',
    consonantRuleEs: 'Cada vocal dura exactamente 1 pulso (mora). Todas las demás filas del japonés se forman uniendo una consonante a estas 5 vocales.',
    cells: [
      {
        id: 'kana-a',
        romaji: 'a',
        hiragana: 'あ',
        katakana: 'ア',
        vowelCol: 'a',
        rowId: 'row-vowels',
        hiraganaTipEs: '3 trazos: cruz superior y lazo curvo amplio (sin punto suelto).',
        katakanaTipEs: '2 trazos angulares: gancho horizontal superior y trazo descendente curvo (como en アメリカ Amerika).',
        exampleJp: 'あお / あおい',
        exampleKatakana: 'アジア (Asia)',
        exampleRomaji: 'ao / aoi',
        exampleEs: 'el color azul / azul (adj.)',
        linkedItemIds: ['a', 'ao', 'aoi', 'ai'],
        lessonId: 'lesson-f01-vocales'
      },
      {
        id: 'kana-i',
        romaji: 'i',
        hiragana: 'い',
        katakana: 'イ',
        vowelCol: 'i',
        rowId: 'row-vowels',
        hiraganaTipEs: '2 trazos verticales paralelos que se miran entre sí.',
        katakanaTipEs: '2 trazos rectos en forma de T inclinada (diagonal superior + vertical firme).',
        exampleJp: 'いえ / いいえ',
        exampleKatakana: 'インク (tinta)',
        exampleRomaji: 'ie / iie',
        exampleEs: 'casa (2 moras) / no (3 moras)',
        linkedItemIds: ['i', 'ie', 'iie', 'aoi'],
        lessonId: 'lesson-f01-vocales'
      },
      {
        id: 'kana-u',
        romaji: 'u',
        hiragana: 'う',
        katakana: 'ウ',
        vowelCol: 'u',
        rowId: 'row-vowels',
        hiraganaTipEs: '2 trazos: tilde corta arriba y arco redondeado debajo.',
        katakanaTipEs: '3 trazos: techo recto con poste corto arriba y lateral que baja.',
        exampleJp: 'うえ',
        exampleKatakana: 'ウェブ (web)',
        exampleRomaji: 'ue',
        exampleEs: 'arriba / encima',
        linkedItemIds: ['u', 'ue'],
        lessonId: 'lesson-f01-vocales'
      },
      {
        id: 'kana-e',
        romaji: 'e',
        hiragana: 'え',
        katakana: 'エ',
        vowelCol: 'e',
        rowId: 'row-vowels',
        hiraganaTipEs: '2 trazos: tilde superior y figura en Z continua con base ondulada.',
        katakanaTipEs: '3 trazos rectos idénticos a una viga o letra I mayúscula ancha (エ).',
        exampleJp: 'えき / いえ',
        exampleKatakana: 'エアコン (aire acond.)',
        exampleRomaji: 'eki / ie',
        exampleEs: 'estación / casa',
        linkedItemIds: ['e', 'ie', 'ue', 'eki'],
        lessonId: 'lesson-f01-vocales'
      },
      {
        id: 'kana-o',
        romaji: 'o',
        hiragana: 'お',
        katakana: 'オ',
        vowelCol: 'o',
        rowId: 'row-vowels',
        hiraganaTipEs: '3 trazos: lazo continuo en un solo trazo vertical y punto flotante a la derecha.',
        katakanaTipEs: '3 trazos rectos: cruz firme con diagonal que se abre a la izquierda.',
        exampleJp: 'あお / おおきい',
        exampleKatakana: 'オフィス (oficina)',
        exampleRomaji: 'ao / ookii',
        exampleEs: 'azul / grande',
        linkedItemIds: ['o', 'ao', 'aoi', 'ookii'],
        lessonId: 'lesson-f01-vocales'
      }
    ]
  },
  {
    id: 'row-k',
    group: 'gojuon',
    rowCode: 'Fila K (か / カ)',
    titleEs: 'Fila 2 · Consonante K + vocal (ka · ki · ku · ke · ko)',
    consonantRuleEs: 'Sonido /k/ limpio + las 5 vocales. Al añadir comillas dakuten (゛) se sonoriza en la fila G (が・ぎ・ぐ・げ・ご).',
    cells: [
      {
        id: 'kana-ka',
        romaji: 'ka',
        hiragana: 'か',
        katakana: 'カ',
        vowelCol: 'a',
        rowId: 'row-k',
        hiraganaTipEs: '3 trazos: esquina curva, vertical que la cruza y tilde exterior derecha.',
        katakanaTipEs: '2 trazos idénticos a か pero angulares y sin la tilde exterior derecha (カ).',
        exampleJp: 'あかい / たかい',
        exampleKatakana: 'カメラ (cámara)',
        exampleRomaji: 'akai / takai',
        exampleEs: 'rojo / alto o caro',
        linkedItemIds: ['ka', 'akai', 'takai'],
        lessonId: 'lesson-f02-fila-k'
      },
      {
        id: 'kana-ki',
        romaji: 'ki',
        hiragana: 'き',
        katakana: 'キ',
        vowelCol: 'i',
        rowId: 'row-k',
        hiraganaTipEs: '4 trazos: dos barras paralelas, eje inclinado y base curva como una llave.',
        katakanaTipEs: '3 trazos: son los 3 trazos superiores de き sin la base redondeada (キ).',
        exampleJp: 'えき / おおきい',
        exampleKatakana: 'キー (llave / tecla)',
        exampleRomaji: 'eki / ookii',
        exampleEs: 'estación / grande',
        linkedItemIds: ['ki', 'eki', 'ookii', 'kiku'],
        lessonId: 'lesson-f02-fila-k'
      },
      {
        id: 'kana-ku',
        romaji: 'ku',
        hiragana: 'く',
        katakana: 'ク',
        vowelCol: 'u',
        rowId: 'row-k',
        hiraganaTipEs: '1 solo trazo en ángulo abierto hacia la derecha (como el pico de un ave <).',
        katakanaTipEs: '2 trazos: esquina superior y diagonal descendente (como la parte alta de タ sin el punto).',
        exampleJp: 'いく / きく',
        exampleKatakana: 'クラス (clase)',
        exampleRomaji: 'iku / kiku',
        exampleEs: 'ir / escuchar o preguntar',
        linkedItemIds: ['ku', 'iku', 'kiku'],
        lessonId: 'lesson-f02-fila-k'
      },
      {
        id: 'kana-ke',
        romaji: 'ke',
        hiragana: 'け',
        katakana: 'ケ',
        vowelCol: 'e',
        rowId: 'row-k',
        hiraganaTipEs: '3 trazos: soporte vertical izquierdo con gancho y cruz derecha que desciende.',
        katakanaTipEs: '3 trazos angulares: diagonal corta, barra horizontal y curva central descendente.',
        exampleJp: 'け / いけ',
        exampleKatakana: 'ケーキ (pastel)',
        exampleRomaji: 'ke / ike',
        exampleEs: 'mora ke / estanque',
        linkedItemIds: ['ke'],
        lessonId: 'lesson-f02-fila-k'
      },
      {
        id: 'kana-ko',
        romaji: 'ko',
        hiragana: 'こ',
        katakana: 'コ',
        vowelCol: 'o',
        rowId: 'row-k',
        hiraganaTipEs: '2 trazos horizontales paralelos que se miran verticalmente.',
        katakanaTipEs: '2 trazos en escuadra cuadrada abierta hacia la izquierda (コ).',
        exampleJp: 'ここ / こえ',
        exampleKatakana: 'コーヒー (café)',
        exampleRomaji: 'koko / koe',
        exampleEs: 'aquí / voz',
        linkedItemIds: ['ko', 'koko', 'koe', 'kore'],
        lessonId: 'lesson-f02-fila-k'
      }
    ]
  },
  {
    id: 'row-s',
    group: 'gojuon',
    rowCode: 'Fila S (さ / サ)',
    titleEs: 'Fila 3 · Consonante S (sa · shi · su · se · so)',
    consonantRuleEs: 'Nota clave: し se pronuncia «shi» suave (no existe «si» puro). Con dakuten (゛) forma ざ・じ (ji)・ず・ぜ・ぞ.',
    cells: [
      {
        id: 'kana-sa',
        romaji: 'sa',
        hiragana: 'さ',
        katakana: 'サ',
        vowelCol: 'a',
        rowId: 'row-s',
        hiraganaTipEs: '3 trazos: una sola barra horizontal arriba (a diferencia de き que lleva dos).',
        katakanaTipEs: '3 trazos: barra horizontal cruzada por dos postes verticales.',
        exampleJp: 'ください',
        exampleKatakana: 'サラダ (ensalada)',
        exampleRomaji: 'kudasai',
        exampleEs: 'deme, por favor',
        linkedItemIds: ['kudasai'],
        lessonId: 'lesson-n5-03-acciones'
      },
      {
        id: 'kana-shi',
        romaji: 'shi',
        hiragana: 'し',
        katakana: 'シ',
        vowelCol: 'i',
        rowId: 'row-s',
        hiraganaTipEs: '1 trazo vertical que gira hacia arriba a la derecha como un anzuelo.',
        katakanaTipEs: '3 trazos: dos puntos alineados verticalmente a la izquierda y barrido que sube de abajo arriba.',
        exampleJp: 'しろい / します',
        exampleKatakana: 'シャツ (camisa)',
        exampleRomaji: 'shiroi / shimasu',
        exampleEs: 'blanco (adj.) / hacer',
        linkedItemIds: ['watashi', 'densha', 'kakunin'],
        lessonId: 'lesson-n5-02-nominal'
      },
      {
        id: 'kana-su',
        romaji: 'su',
        hiragana: 'す',
        katakana: 'ス',
        vowelCol: 'u',
        rowId: 'row-s',
        hiraganaTipEs: '2 trazos: barra horizontal y eje vertical con bucle redondo al centro.',
        katakanaTipEs: '2 trazos: ángulo horizontal-diagonal y patilla de apoyo a la derecha.',
        exampleJp: 'すみません / です',
        exampleKatakana: 'スマホ (smartphone)',
        exampleRomaji: 'sumimasen / desu',
        exampleEs: 'disculpe / es (cortés)',
        linkedItemIds: ['sumimasen', 'desu', 'ikimasu'],
        lessonId: 'lesson-n5-01-cortesia'
      },
      {
        id: 'kana-se',
        romaji: 'se',
        hiragana: 'せ',
        katakana: 'セ',
        vowelCol: 'e',
        rowId: 'row-s',
        hiraganaTipEs: '3 trazos: barra horizontal cruzada por dos verticales (la izquierda gira en L).',
        katakanaTipEs: '2 trazos: versión simplificada y angular de せ.',
        exampleJp: 'すみません',
        exampleKatakana: 'センター (centro)',
        exampleRomaji: 'sumimasen',
        exampleEs: 'disculpe / perdón',
        linkedItemIds: ['sumimasen'],
        lessonId: 'lesson-n5-01-cortesia'
      },
      {
        id: 'kana-so',
        romaji: 'so',
        hiragana: 'そ',
        katakana: 'ソ',
        vowelCol: 'o',
        rowId: 'row-s',
        hiraganaTipEs: '1 trazo en zigzag superior seguido de una curva en C debajo.',
        katakanaTipEs: '2 trazos que bajan de arriba hacia abajo (a diferencia de ン que sube).',
        exampleJp: 'それ / そこ',
        exampleKatakana: 'ソース (salsa / código)',
        exampleRomaji: 'sore / soko',
        exampleEs: 'eso / ahí',
        linkedItemIds: ['kore'],
        lessonId: 'lesson-n5-02-nominal'
      }
    ]
  },
  {
    id: 'row-t',
    group: 'gojuon',
    rowCode: 'Fila T (た / タ)',
    titleEs: 'Fila 4 · Consonante T (ta · chi · tsu · te · to)',
    consonantRuleEs: 'ち se lee «chi» y つ se lee «tsu». Además, un っ pequeño (sokuon) duplica la consonante siguiente.',
    cells: [
      {
        id: 'kana-ta',
        romaji: 'ta',
        hiragana: 'た',
        katakana: 'タ',
        vowelCol: 'a',
        rowId: 'row-t',
        hiraganaTipEs: '4 trazos: cruz izquierda y dos trazos cortos a la derecha (como こ).',
        katakanaTipEs: '3 trazos: igual que ク pero con un trazo interior central (タ).',
        exampleJp: 'たかい / たべます',
        exampleKatakana: 'タクシー (taxi)',
        exampleRomaji: 'takai / tabemasu',
        exampleEs: 'alto o caro / comer',
        linkedItemIds: ['takai', 'tabemasu', 'watashi', 'ikitai'],
        lessonId: 'lesson-n5-02-nominal'
      },
      {
        id: 'kana-chi',
        romaji: 'chi',
        hiragana: 'ち',
        katakana: 'チ',
        vowelCol: 'i',
        rowId: 'row-t',
        hiraganaTipEs: '2 trazos: barra horizontal y curva hacia la derecha (parece el número 5).',
        katakanaTipEs: '3 trazos: trazo inclinado superior, barra horizontal y eje vertical curvo.',
        exampleJp: 'うち / いち',
        exampleKatakana: 'チケット (boleto)',
        exampleRomaji: 'uchi / ichi',
        exampleEs: 'hogar propio / uno',
        linkedItemIds: ['mou-ichido'],
        lessonId: 'lesson-n5-01-cortesia'
      },
      {
        id: 'kana-tsu',
        romaji: 'tsu',
        hiragana: 'つ',
        katakana: 'ツ',
        vowelCol: 'u',
        rowId: 'row-t',
        hiraganaTipEs: '1 trazo curvo amplio que avanza y baja como una ola.',
        katakanaTipEs: '3 trazos: dos gotas verticales arriba y barrido descendente de arriba abajo.',
        exampleJp: 'ひとつ / いつ',
        exampleKatakana: 'ツアー (tour)',
        exampleRomaji: 'hitotsu / itsu',
        exampleEs: 'uno (contador) / cuándo',
        linkedItemIds: ['mou-ichido'],
        lessonId: 'lesson-n5-01-cortesia'
      },
      {
        id: 'kana-te',
        romaji: 'te',
        hiragana: 'て',
        katakana: 'テ',
        vowelCol: 'e',
        rowId: 'row-t',
        hiraganaTipEs: '1 trazo continuo: techo horizontal que gira hacia adentro en curva.',
        katakanaTipEs: '3 trazos: dos barras horizontales arriba y eje que baja hacia la izquierda.',
        exampleJp: 'よてい / にかんして',
        exampleKatakana: 'テレビ (televisión)',
        exampleRomaji: 'yotei / ni-kanshite',
        exampleEs: 'plan / con respecto a',
        linkedItemIds: ['yotei', 'ni-kanshite'],
        lessonId: 'lesson-n3-01-coordinacion'
      },
      {
        id: 'kana-to',
        romaji: 'to',
        hiragana: 'と',
        katakana: 'ト',
        vowelCol: 'o',
        rowId: 'row-t',
        hiraganaTipEs: '2 trazos: espina corta diagonal y curva en C que la abraza.',
        katakanaTipEs: '2 trazos rectos: poste vertical y rama corta hacia la derecha.',
        exampleJp: 'ありがとう / とおもいます',
        exampleKatakana: 'トイレ (baño)',
        exampleRomaji: 'arigatou / to-omoimasu',
        exampleEs: 'gracias / pienso que',
        linkedItemIds: ['arigatou', 'to-omoimasu', 'moto-ni'],
        lessonId: 'lesson-n5-01-cortesia'
      }
    ]
  },
  {
    id: 'row-n',
    group: 'gojuon',
    rowCode: 'Fila N (な / ナ)',
    titleEs: 'Fila 5 · Consonante N (na · ni · nu · ne · no)',
    consonantRuleEs: 'Incluye las partículas clave に (destino/tiempo) y の (posesión/conexión entre dos sustantivos: あお の いえ).',
    cells: [
      {
        id: 'kana-na',
        romaji: 'na',
        hiragana: 'な',
        katakana: 'ナ',
        vowelCol: 'a',
        rowId: 'row-n',
        hiraganaTipEs: '4 trazos: cruz superior izquierda, tilde derecha y lazo inferior.',
        katakanaTipEs: '2 trazos simples: cruz con el eje vertical curvándose hacia la izquierda.',
        exampleJp: 'べんりな / みなおす',
        exampleKatakana: 'ナイフ (cuchillo)',
        exampleRomaji: 'benri na / minaosu',
        exampleEs: 'práctico (adj. -な) / revisar',
        linkedItemIds: ['benri', 'minaosu', 'yarinaosu', 'tashika-ni'],
        lessonId: 'lesson-n4-01-planes'
      },
      {
        id: 'kana-ni',
        romaji: 'ni',
        hiragana: 'に',
        katakana: 'ニ',
        vowelCol: 'i',
        rowId: 'row-n',
        hiraganaTipEs: '3 trazos: poste vertical izquierdo y dos trazos horizontales como こ a la derecha.',
        katakanaTipEs: '2 trazos horizontales paralelos (idéntico al kanji 二 «dos»).',
        exampleJp: 'にほんご / かくにん',
        exampleKatakana: 'ニュース (noticias)',
        exampleRomaji: 'nihongo / kakunin',
        exampleEs: 'idioma japonés / confirmación',
        linkedItemIds: ['nihongo', 'kakunin', 'ni-kanshite', 'moto-ni', 'sezu-ni'],
        lessonId: 'lesson-n5-03-acciones'
      },
      {
        id: 'kana-nu',
        romaji: 'nu',
        hiragana: 'ぬ',
        katakana: 'ヌ',
        vowelCol: 'u',
        rowId: 'row-n',
        hiraganaTipEs: '2 trazos: como め pero termina con un bucle extra en la cola derecha.',
        katakanaTipEs: '2 trazos: esquina superior que baja en diagonal cruzada por un trazo corto.',
        exampleJp: 'いぬ',
        exampleKatakana: 'ヌードル (fideos)',
        exampleRomaji: 'inu',
        exampleEs: 'perro',
        linkedItemIds: ['no'],
        lessonId: 'lesson-f03-particulas'
      },
      {
        id: 'kana-ne',
        romaji: 'ne',
        hiragana: 'ね',
        katakana: 'ネ',
        vowelCol: 'e',
        rowId: 'row-n',
        hiraganaTipEs: '2 trazos: poste vertical izquierdo y trazo en Z que termina en bucle.',
        katakanaTipEs: '4 trazos: tilde superior, esquina que baja, poste central y patilla derecha.',
        exampleJp: 'おねがいします',
        exampleKatakana: 'ネット (internet)',
        exampleRomaji: 'onegaishimasu',
        exampleEs: 'por favor (al pedir algo)',
        linkedItemIds: ['onegaishimasu'],
        lessonId: 'lesson-n5-01-cortesia'
      },
      {
        id: 'kana-no',
        romaji: 'no',
        hiragana: 'の',
        katakana: 'ノ',
        vowelCol: 'o',
        rowId: 'row-n',
        hiraganaTipEs: '1 trazo: baja por el centro, sube hacia la izquierda y envuelve en arco redondo.',
        katakanaTipEs: '1 solo trazo diagonal limpio de arriba a la derecha hacia abajo a la izquierda (ノ).',
        exampleJp: 'いえの うえ / あおの ペン',
        exampleKatakana: 'ノート (cuaderno)',
        exampleRomaji: 'ie no ue / ao no pen',
        exampleEs: 'encima de la casa / bolígrafo azul',
        linkedItemIds: ['no', 'ie-no-ue'],
        lessonId: 'lesson-f03-particulas'
      }
    ]
  },
  {
    id: 'row-h',
    group: 'gojuon',
    rowCode: 'Fila H (は / ハ)',
    titleEs: 'Fila 6 · Consonante H (ha · hi · fu · he · ho)',
    consonantRuleEs: 'Regla vital de doble lectura: は se lee «ha» en palabras pero «wa» como partícula de tema; へ se lee «he» en palabras pero «e» como partícula de dirección.',
    cells: [
      {
        id: 'kana-ha',
        romaji: 'ha / wa',
        hiragana: 'は',
        katakana: 'ハ',
        vowelCol: 'a',
        rowId: 'row-h',
        hiraganaTipEs: '3 trazos: poste izquierdo, barra horizontal y vertical derecha con bucle inferior.',
        katakanaTipEs: '2 trazos que se abren hacia los lados como un tejado (/ \\).',
        exampleJp: 'おはよう / わたしは',
        exampleKatakana: 'ハワイ (Hawái)',
        exampleRomaji: 'ohayou / watashi wa',
        exampleEs: 'buenos días (ha) / en cuanto a mí (wa)',
        linkedItemIds: ['wa', 'ohayou', 'konnichiwa', 'hayai'],
        lessonId: 'lesson-f03-particulas'
      },
      {
        id: 'kana-hi',
        romaji: 'hi',
        hiragana: 'ひ',
        katakana: 'ヒ',
        vowelCol: 'i',
        rowId: 'row-h',
        hiraganaTipEs: '1 trazo continuo en forma de sonrisa o herradura redondeada.',
        katakanaTipEs: '2 trazos: barra corta que apunta al poste vertical curvo en L.',
        exampleJp: 'ひと / ひる',
        exampleKatakana: 'ヒント (pista)',
        exampleRomaji: 'hito / hiru',
        exampleEs: 'persona / mediodía',
        linkedItemIds: ['wa'],
        lessonId: 'lesson-f03-particulas'
      },
      {
        id: 'kana-fu',
        romaji: 'fu',
        hiragana: 'ふ',
        katakana: 'フ',
        vowelCol: 'u',
        rowId: 'row-h',
        hiraganaTipEs: '4 trazos suaves que dibujan la silueta del monte Fuji.',
        katakanaTipEs: '1 solo trazo en ángulo superior que desciende en curva hacia la izquierda (フ).',
        exampleJp: 'ふたつ',
        exampleKatakana: 'フランス (Francia)',
        exampleRomaji: 'futatsu',
        exampleEs: 'dos (objetos)',
        linkedItemIds: ['wa'],
        lessonId: 'lesson-f03-particulas'
      },
      {
        id: 'kana-he',
        romaji: 'he / e',
        hiragana: 'へ',
        katakana: 'ヘ',
        vowelCol: 'e',
        rowId: 'row-h',
        hiraganaTipEs: '1 trazo en pico de montaña asimétrico (sube corto, baja largo).',
        katakanaTipEs: 'Prácticamente idéntico a へ en hiragana, con vértice más recto (ヘ).',
        exampleJp: 'えきへ いく',
        exampleKatakana: 'ヘルメット (casco)',
        exampleRomaji: 'eki e iku',
        exampleEs: 'ir hacia la estación (partícula leída e)',
        linkedItemIds: ['he-part', 'eki-e-iku'],
        lessonId: 'lesson-f03-particulas'
      },
      {
        id: 'kana-ho',
        romaji: 'ho',
        hiragana: 'ほ',
        katakana: 'ホ',
        vowelCol: 'o',
        rowId: 'row-h',
        hiraganaTipEs: '4 trazos: como は pero con DOS barras horizontales a la derecha (la vertical no sobresale arriba).',
        katakanaTipEs: '4 trazos: cruz firme con dos apoyos laterales inferiores (parece un árbol 木).',
        exampleJp: 'ほん / にほんご',
        exampleKatakana: 'ホテル (hotel)',
        exampleRomaji: 'hon / nihongo',
        exampleEs: 'libro / idioma japonés',
        linkedItemIds: ['hon', 'nihongo'],
        lessonId: 'lesson-n5-02-nominal'
      }
    ]
  },
  {
    id: 'row-m',
    group: 'gojuon',
    rowCode: 'Fila M (ま / マ)',
    titleEs: 'Fila 7 · Consonante M (ma · mi · mu · me · mo)',
    consonantRuleEs: 'Esencial para la conjugación verbal cortés (-ます masu) y vocabulario básico como みず (agua) y みます (ver).',
    cells: [
      {
        id: 'kana-ma',
        romaji: 'ma',
        hiragana: 'ま',
        katakana: 'マ',
        vowelCol: 'a',
        rowId: 'row-m',
        hiraganaTipEs: '3 trazos: dos barras horizontales cruzadas por un eje vertical con bucle inferior.',
        katakanaTipEs: '2 trazos: esquina horizontal-diagonal que termina en un punto corto inferior.',
        exampleJp: 'すみません / いきます',
        exampleKatakana: 'マップ (mapa)',
        exampleRomaji: 'sumimasen / ikimasu',
        exampleEs: 'disculpe / ir (cortés)',
        linkedItemIds: ['sumimasen', 'ikimasu', 'tabemasu', 'yomimasu', 'mimasu'],
        lessonId: 'lesson-n5-01-cortesia'
      },
      {
        id: 'kana-mi',
        romaji: 'mi',
        hiragana: 'み',
        katakana: 'ミ',
        vowelCol: 'i',
        rowId: 'row-m',
        hiraganaTipEs: '2 trazos: trazo continuo con lazo izquierdo cruzado por una diagonal corta.',
        katakanaTipEs: '3 trazos inclinados paralelos descendentes (ミ).',
        exampleJp: 'みず / みます / みなおす',
        exampleKatakana: 'ミルク (leche)',
        exampleRomaji: 'mizu / mimasu / minaosu',
        exampleEs: 'agua / ver / revisar',
        linkedItemIds: ['mizu', 'mimasu', 'minaosu', 'sumimasen', 'yomimasu'],
        lessonId: 'lesson-n5-02-nominal'
      },
      {
        id: 'kana-mu',
        romaji: 'mu',
        hiragana: 'む',
        katakana: 'ム',
        vowelCol: 'u',
        rowId: 'row-m',
        hiraganaTipEs: '3 trazos: cruz con lazo circular que se extiende en base horizontal y tilde.',
        katakanaTipEs: '2 trazos en triángulo abierto con punto derecho (ム).',
        exampleJp: 'よむ',
        exampleKatakana: 'ゲーム (juego)',
        exampleRomaji: 'yomu',
        exampleEs: 'leer (forma diccionario)',
        linkedItemIds: ['yomimasu'],
        lessonId: 'lesson-n5-03-acciones'
      },
      {
        id: 'kana-me',
        romaji: 'me',
        hiragana: 'め',
        katakana: 'メ',
        vowelCol: 'e',
        rowId: 'row-m',
        hiraganaTipEs: '2 trazos: diagonal curva y arco amplio que la cruza sin bucle final.',
        katakanaTipEs: '2 trazos en X asimétrica (diagonal larga y cruce corto).',
        exampleJp: 'たべます / め',
        exampleKatakana: 'メニュー (menú)',
        exampleRomaji: 'tabemasu / me',
        exampleEs: 'comer / ojo',
        linkedItemIds: ['tabemasu'],
        lessonId: 'lesson-n5-03-acciones'
      },
      {
        id: 'kana-mo',
        romaji: 'mo',
        hiragana: 'も',
        katakana: 'モ',
        vowelCol: 'o',
        rowId: 'row-m',
        hiraganaTipEs: '3 trazos: gancho vertical en J cruzado por dos trazos horizontales.',
        katakanaTipEs: '3 trazos: versión recta y angular de も sin curvar la parte superior.',
        exampleJp: 'もういちど / とおもいます',
        exampleKatakana: 'メモ (nota)',
        exampleRomaji: 'mou ichido / to-omoimasu',
        exampleEs: 'una vez más / pienso que',
        linkedItemIds: ['mou-ichido', 'to-omoimasu', 'tsumori', 'moto-ni'],
        lessonId: 'lesson-n5-01-cortesia'
      }
    ]
  },
  {
    id: 'row-y',
    group: 'gojuon',
    rowCode: 'Fila Y (や / ヤ)',
    titleEs: 'Fila 8 · Semiconsonante Y (ya · yu · yo)',
    consonantRuleEs: 'Solo tiene 3 sonidos (ya, yu, yo). Escritos en tamaño pequeño (ゃ・ゅ・ょ) se unen a sílabas en -i para formar Yōon (きょう, でんしゃ).',
    cells: [
      {
        id: 'kana-ya',
        romaji: 'ya',
        hiragana: 'や',
        katakana: 'ヤ',
        vowelCol: 'a',
        rowId: 'row-y',
        hiraganaTipEs: '3 trazos: arco hacia la derecha, tilde superior y eje diagonal que cruza.',
        katakanaTipEs: '2 trazos: ángulo horizontal-curvo cruzado por el eje diagonal (sin tilde).',
        exampleJp: 'はやい / やりなおす',
        exampleKatakana: 'タイヤ (neumático)',
        exampleRomaji: 'hayai / yarinaosu',
        exampleEs: 'rápido o temprano / rehacer',
        linkedItemIds: ['hayai', 'yoyaku', 'yarinaosu'],
        lessonId: 'lesson-n4-01-planes'
      },
      null,
      {
        id: 'kana-yu',
        romaji: 'yu',
        hiragana: 'ゆ',
        katakana: 'ユ',
        vowelCol: 'u',
        rowId: 'row-y',
        hiraganaTipEs: '2 trazos: arco envolvente atravesado por un eje vertical curvo.',
        katakanaTipEs: '2 trazos: esquina superior que baja y base horizontal ancha.',
        exampleJp: 'りゆう',
        exampleKatakana: 'ユニーク (único)',
        exampleRomaji: 'riyuu',
        exampleEs: 'razón / motivo',
        linkedItemIds: ['riyuu'],
        lessonId: 'lesson-n4-02-opinion'
      },
      null,
      {
        id: 'kana-yo',
        romaji: 'yo',
        hiragana: 'よ',
        katakana: 'ヨ',
        vowelCol: 'o',
        rowId: 'row-y',
        hiraganaTipEs: '2 trazos: brazo corto horizontal a la derecha y eje vertical con bucle inferior.',
        katakanaTipEs: '3 trazos en forma de E invertida mirando a la izquierda (ヨ).',
        exampleJp: 'よみます / よやく / よてい',
        exampleKatakana: 'ヨーロッパ (Europa)',
        exampleRomaji: 'yomimasu / yoyaku / yotei',
        exampleEs: 'leer / reserva / plan',
        linkedItemIds: ['yomimasu', 'yoyaku', 'yotei', 'ohayou', 'kyou'],
        lessonId: 'lesson-n5-03-acciones'
      }
    ]
  },
  {
    id: 'row-r',
    group: 'gojuon',
    rowCode: 'Fila R (ら / ラ)',
    titleEs: 'Fila 9 · Consonante R suave (ra · ri · ru · re · ro)',
    consonantRuleEs: 'Siempre suena como la «r» simple española de «cara» o «pero» (nunca como la «rr» fuerte de «perro»).',
    cells: [
      {
        id: 'kana-ra',
        romaji: 'ra',
        hiragana: 'ら',
        katakana: 'ラ',
        vowelCol: 'a',
        rowId: 'row-r',
        hiraganaTipEs: '2 trazos: tilde superior y vertical que gira en curva redondeada (como un 5 suave).',
        katakanaTipEs: '2 trazos: barra superior corta y esquina inferior que cae en curva (ラ).',
        exampleJp: 'から (desde / porque)',
        exampleKatakana: 'ラーメン (ramen)',
        exampleRomaji: 'kara',
        exampleEs: 'desde / porque',
        linkedItemIds: ['kore'],
        lessonId: 'lesson-n5-02-nominal'
      },
      {
        id: 'kana-ri',
        romaji: 'ri',
        hiragana: 'り',
        katakana: 'リ',
        vowelCol: 'i',
        rowId: 'row-r',
        hiraganaTipEs: '2 trazos verticales: izquierdo corto con gancho, derecho largo que baja en curva.',
        katakanaTipEs: '2 trazos casi idénticos a り pero más rectos y sin gancho inicial (リ).',
        exampleJp: 'ありがとう / べんり / りゆう',
        exampleKatakana: 'リスト (lista)',
        exampleRomaji: 'arigatou / benri / riyuu',
        exampleEs: 'gracias / práctico / motivo',
        linkedItemIds: ['arigatou', 'benri', 'riyuu', 'tsumori', 'yarinaosu'],
        lessonId: 'lesson-n5-01-cortesia'
      },
      {
        id: 'kana-ru',
        romaji: 'ru',
        hiragana: 'る',
        katakana: 'ル',
        vowelCol: 'u',
        rowId: 'row-r',
        hiraganaTipEs: '1 trazo en Z redondeada que termina en un bucle cerrado (a diferencia de ろ).',
        katakanaTipEs: '2 trazos verticales separados: el izquierdo se curva y el derecho sube en gancho (ル).',
        exampleJp: 'たべる / みる / ざるをえない',
        exampleKatakana: 'ルール (regla)',
        exampleRomaji: 'taberu / miru / zaru-o-enai',
        exampleEs: 'comer / ver / no quedar más remedio',
        linkedItemIds: ['zaru-o-enai'],
        lessonId: 'lesson-n2-01-inferencia'
      },
      {
        id: 'kana-re',
        romaji: 're',
        hiragana: 'れ',
        katakana: 'レ',
        vowelCol: 'e',
        rowId: 'row-r',
        hiraganaTipEs: '2 trazos: poste izquierdo y trazo en Z cuya cola se abre hacia afuera (sin bucle).',
        katakanaTipEs: '1 solo trazo vertical que sube en diagonal aguda a la derecha (レ).',
        exampleJp: 'これ / それ',
        exampleKatakana: 'レストラン (restaurante)',
        exampleRomaji: 'kore / sore',
        exampleEs: 'esto / eso',
        linkedItemIds: ['kore'],
        lessonId: 'lesson-n5-02-nominal'
      },
      {
        id: 'kana-ro',
        romaji: 'ro',
        hiragana: 'ろ',
        katakana: 'ロ',
        vowelCol: 'o',
        rowId: 'row-r',
        hiraganaTipEs: '1 trazo idéntico a る pero SIN bucle final (como el número 3).',
        katakanaTipEs: '3 trazos que forman un cuadrado perfecto (ロ).',
        exampleJp: 'しろい / くろい',
        exampleKatakana: 'ロビー (vestíbulo)',
        exampleRomaji: 'shiroi / kuroi',
        exampleEs: 'blanco / negro',
        linkedItemIds: ['doko'],
        lessonId: 'lesson-n5-02-nominal'
      }
    ]
  },
  {
    id: 'row-w-n',
    group: 'gojuon',
    rowCode: 'Fila W / N (わ・を・ん)',
    titleEs: 'Fila 10 · Cierre del Gojūon: わ (wa), を (partícula o) y ん (n)',
    consonantRuleEs: 'わ es «wa» en palabras (わたし); を solo se usa como partícula de objeto directo; ん es la única consonante con pulso propio al final de sílaba.',
    cells: [
      {
        id: 'kana-wa',
        romaji: 'wa',
        hiragana: 'わ',
        katakana: 'ワ',
        vowelCol: 'a',
        rowId: 'row-w-n',
        hiraganaTipEs: '2 trazos: poste izquierdo y arco redondeado amplio (sin bucle ni cola hacia afuera).',
        katakanaTipEs: '2 trazos: poste corto izquierdo y esquina superior que cae en curva (ワ).',
        exampleJp: 'わたし',
        exampleKatakana: 'ワイン (vino)',
        exampleRomaji: 'watashi',
        exampleEs: 'yo',
        linkedItemIds: ['watashi'],
        lessonId: 'lesson-n5-02-nominal'
      },
      null,
      {
        id: 'kana-n',
        romaji: 'n',
        hiragana: 'ん',
        katakana: 'ン',
        vowelCol: 'u',
        rowId: 'row-w-n',
        hiraganaTipEs: '1 trazo continuo parecido a una letra h o n cursiva con pulso propio.',
        katakanaTipEs: '2 trazos: punto izquierdo y barrido que sube de abajo hacia arriba (ン).',
        exampleJp: 'ほん / でんしゃ / かくにん',
        exampleKatakana: 'ペン (bolígrafo)',
        exampleRomaji: 'hon / densha / kakunin',
        exampleEs: 'libro / tren / confirmación',
        linkedItemIds: ['hon', 'nihongo', 'benri', 'densha', 'kakunin', 'ni-kanshite', 'konkyo'],
        lessonId: 'lesson-n5-02-nominal'
      },
      null,
      {
        id: 'kana-wo',
        romaji: 'wo (o)',
        hiragana: 'を',
        katakana: 'ヲ',
        vowelCol: 'o',
        rowId: 'row-w-n',
        hiraganaTipEs: '3 trazos: marca exclusivamente el objeto directo que recibe la acción del verbo (se pronuncia «o», se teclea «wo»).',
        katakanaTipEs: '3 trazos rectos: barra doble superior y curva descendente.',
        exampleJp: 'みずを ください / ほんを よみます',
        exampleKatakana: 'ヲ (uso estilístico)',
        exampleRomaji: 'mizu o kudasai / hon o yomimasu',
        exampleEs: 'deme agua / leo un libro',
        linkedItemIds: ['wo', 'mizu', 'yomimasu', 'zaru-o-enai', 'moto-ni'],
        lessonId: 'lesson-n5-03-acciones'
      }
    ]
  },
  {
    id: 'row-dakuten',
    group: 'dakuten',
    rowCode: 'Dakuten (゛) y Handakuten (゜)',
    titleEs: 'Sonorización con comillas (゛) y círculo (゜): K→G, S→Z, T→D, H→B/P',
    consonantRuleEs: 'Las dos comillas (dakuten ゛) activan las cuerdas vocales: か→が (ga), さ→ざ (za), た→だ (da), は→ば (ba). El circulito (handakuten ゜) convierte は→ぱ (pa).',
    cells: [
      {
        id: 'kana-ga',
        romaji: 'ga / go',
        hiragana: 'が・ご',
        katakana: 'ガ・ゴ',
        vowelCol: 'a',
        rowId: 'row-dakuten',
        hiraganaTipEs: 'Fila K + ゛ = fila G (が ga, ぎ gi, ぐ gu, げ ge, ご go).',
        katakanaTipEs: 'カ・キ・ク・ケ・コ + ゛ = ガ・ギ・グ・ゲ・ゴ.',
        exampleJp: 'ありがとう / にほんご',
        exampleKatakana: 'ガラス (vidrio)',
        exampleRomaji: 'arigatou / nihongo',
        exampleEs: 'gracias / idioma japonés',
        linkedItemIds: ['arigatou', 'onegaishimasu', 'nihongo'],
        lessonId: 'lesson-n5-01-cortesia'
      },
      {
        id: 'kana-za',
        romaji: 'za / zu',
        hiragana: 'ざ・ず',
        katakana: 'ザ・ズ',
        vowelCol: 'i',
        rowId: 'row-dakuten',
        hiraganaTipEs: 'Fila S + ゛ = fila Z (ざ za, じ ji, ず zu, ぜ ze, ぞ zo).',
        katakanaTipEs: 'サ・シ・ス・セ・ソ + ゛ = ザ・ジ・ズ・ゼ・ゾ.',
        exampleJp: 'みず / ざるをえない / せずに',
        exampleKatakana: 'サイズ (talla)',
        exampleRomaji: 'mizu / zaru-o-enai / sezu-ni',
        exampleEs: 'agua / inevitable / sin hacer',
        linkedItemIds: ['mizu', 'zaru-o-enai', 'sezu-ni'],
        lessonId: 'lesson-n5-02-nominal'
      },
      {
        id: 'kana-da',
        romaji: 'da / de / do',
        hiragana: 'だ・で・ど',
        katakana: 'ダ・デ・ド',
        vowelCol: 'u',
        rowId: 'row-dakuten',
        hiraganaTipEs: 'Fila T + ゛ = fila D (だ da, ぢ ji, づ zu, で de, ど do).',
        katakanaTipEs: 'タ・チ・ツ・テ・ト + ゛ = ダ・ヂ・ヅ・デ・ド.',
        exampleJp: 'です / どこ / でんしゃ / だきょう',
        exampleKatakana: 'ドア (puerta)',
        exampleRomaji: 'desu / doko / densha / dakyou',
        exampleEs: 'es / dónde / tren / concesión',
        linkedItemIds: ['desu', 'doko', 'kudasai', 'mou-ichido', 'densha', 'dakyou'],
        lessonId: 'lesson-n5-01-cortesia'
      },
      {
        id: 'kana-ba',
        romaji: 'ba / be',
        hiragana: 'ば・べ',
        katakana: 'バ・ベ',
        vowelCol: 'e',
        rowId: 'row-dakuten',
        hiraganaTipEs: 'Fila H + ゛ = fila B (ば ba, び bi, ぶ bu, べ be, ぼ bo).',
        katakanaTipEs: 'ハ・ヒ・フ・ヘ・ホ + ゛ = バ・ビ・ブ・ベ・ボ.',
        exampleJp: 'たべます / べんり',
        exampleKatakana: 'バス (autobús)',
        exampleRomaji: 'tabemasu / benri',
        exampleEs: 'comer / práctico o cómodo',
        linkedItemIds: ['tabemasu', 'benri'],
        lessonId: 'lesson-n5-03-acciones'
      },
      {
        id: 'kana-pa',
        romaji: 'pa / pe / po',
        hiragana: 'ぱ・ぺ・ぽ',
        katakana: 'パ・ペ・ポ',
        vowelCol: 'o',
        rowId: 'row-dakuten',
        hiraganaTipEs: 'Fila H + ゜ = fila P (ぱ pa, ぴ pi, ぷ pu, ぺ pe, ぽ po).',
        katakanaTipEs: 'ハ・ヒ・フ・ヘ・ホ + ゜ = パ・ピ・プ・ペ・ポ.',
        exampleJp: 'きっぷ (boleto)',
        exampleKatakana: 'パン (pan) / ペン (pluma)',
        exampleRomaji: 'pan / pen',
        exampleEs: 'pan / bolígrafo',
        linkedItemIds: ['ao', 'no'],
        lessonId: 'lesson-f03-particulas'
      }
    ]
  },
  {
    id: 'row-yoon',
    group: 'yoon',
    rowCode: 'Yōon (きゃ・しゃ・きょう)',
    titleEs: 'Sílabas combinadas (Yōon): consonante en -i + ゃ / ゅ / ょ pequeñas',
    consonantRuleEs: 'Una sílaba terminada en -i (き, し, ち, に...) seguida de ゃ, ゅ o ょ pequeña se fusiona en UN solo pulso: き + ょ + う = きょう (kyou, «hoy»).',
    cells: [
      {
        id: 'kana-kyou',
        romaji: 'kyou / kyo',
        hiragana: 'きょ・きょう',
        katakana: 'キョ・キョウ',
        vowelCol: 'a',
        rowId: 'row-yoon',
        hiraganaTipEs: 'き (ki) + ょ pequeña = きょ (kyo, 1 mora). Con う larga forma きょう («hoy»).',
        katakanaTipEs: 'キ + ョ pequeña = キョ.',
        exampleJp: 'きょう / えいきょう / こんきょ / だきょう',
        exampleKatakana: 'キャッシュ (efectivo)',
        exampleRomaji: 'kyou / eikyou / konkyo / dakyou',
        exampleEs: 'hoy / influencia / fundamento / concesión',
        linkedItemIds: ['kyou', 'eikyou', 'konkyo', 'dakyou'],
        lessonId: 'lesson-n5-03-acciones'
      },
      {
        id: 'kana-sha',
        romaji: 'sha / shu / sho',
        hiragana: 'しゃ・しゅ・しょ',
        katakana: 'シャ・シュ・ショ',
        vowelCol: 'i',
        rowId: 'row-yoon',
        hiraganaTipEs: 'し (shi) + ゃ/ゅ/ょ pequeñas = しゃ (sha), しゅ (shu), しょ (sho).',
        katakanaTipEs: 'シ + ャ/ュ/ョ pequeñas = シャ・シュ・ショ.',
        exampleJp: 'でんしゃ (tren)',
        exampleKatakana: 'シャツ (camisa)',
        exampleRomaji: 'densha',
        exampleEs: 'tren eléctrico',
        linkedItemIds: ['densha'],
        lessonId: 'lesson-n4-02-opinion'
      },
      {
        id: 'kana-cha',
        romaji: 'cha / chu / cho',
        hiragana: 'ちゃ・ちゅ・ちょ',
        katakana: 'チャ・チュ・チョ',
        vowelCol: 'u',
        rowId: 'row-yoon',
        hiraganaTipEs: 'ち (chi) + ゃ/ゅ/ょ pequeñas = ちゃ (cha), ちゅ (chu), ちょ (cho).',
        katakanaTipEs: 'チ + ャ/ュ/ョ pequeñas = チャ・チュ・チョ.',
        exampleJp: 'おちゃ (té verde)',
        exampleKatakana: 'チャンス (oportunidad)',
        exampleRomaji: 'ocha',
        exampleEs: 'té verde',
        linkedItemIds: ['mizu'],
        lessonId: 'lesson-n5-02-nominal'
      },
      {
        id: 'kana-ryu',
        romaji: 'rya / ryu / ryo',
        hiragana: 'りゃ・りゅ・りょ',
        katakana: 'リャ・リュ・リョ',
        vowelCol: 'e',
        rowId: 'row-yoon',
        hiraganaTipEs: 'り (ri) + ゃ/ゅ/ょ pequeñas = りゃ (rya), りゅ (ryu), りょ (ryo).',
        katakanaTipEs: 'リ + ャ/ュ/ョ = リャ・リュ・リョ.',
        exampleJp: 'りゆう / りょこう',
        exampleKatakana: 'リュック (mochila)',
        exampleRomaji: 'riyuu / ryokou',
        exampleEs: 'motivo / viaje',
        linkedItemIds: ['riyuu'],
        lessonId: 'lesson-n4-02-opinion'
      },
      {
        id: 'kana-long-o',
        romaji: 'ou (ō larga)',
        hiragana: 'おう・こう・よう',
        katakana: 'オー・コー・ヨー',
        vowelCol: 'o',
        rowId: 'row-yoon',
        hiraganaTipEs: 'En hiragana el sonido «o» se alarga añadiendo う (ありがとう, きょう).',
        katakanaTipEs: 'En katakana cualquier vocal larga se escribe con el guion largo ー (コーヒー kōhī).',
        exampleJp: 'ありがとう / おはよう / きょう',
        exampleKatakana: 'コーヒー (café)',
        exampleRomaji: 'arigatou / ohayou / kyou',
        exampleEs: 'gracias / buenos días / hoy',
        linkedItemIds: ['arigatou', 'ohayou', 'mou-ichido', 'kyou'],
        lessonId: 'lesson-n5-01-cortesia'
      }
    ]
  }
];

const KANJI_EXTRA_METADATA: Record<
  string,
  {
    strokesCount: number;
    radicalEs: string;
    writingFormsNoteEs: string;
    linkedItemIds: string[];
    lessonId: string;
  }
> = {
  青: {
    strokesCount: 8,
    radicalEs: '青 (azul/verde germinando sobre月)',
    writingFormsNoteEs: 'Sustantivo: 青 (あお, requiere の) · Adjetivo -い: 青い (あおい, directo) · Compuesto: 青空 (あおぞら).',
    linkedItemIds: ['ao', 'aoi'],
    lessonId: 'lesson-f01-palabras'
  },
  家: {
    strokesCount: 10,
    radicalEs: '宀 (techo de vivienda)',
    writingFormsNoteEs: 'Lectura física: 家 (いえ, 2 moras) · Entorno propio: 家 (うち) · No confundir con いいえ (no, 3 moras).',
    linkedItemIds: ['ie', 'iie', 'ie-no-ue'],
    lessonId: 'lesson-f01-palabras'
  },
  上: {
    strokesCount: 3,
    radicalEs: '一 (trazo sobre la línea base)',
    writingFormsNoteEs: 'Sustantivo espacial: 上 (うえ, arriba) · Con の: 家のうえ (いえの うえ, encima de la casa).',
    linkedItemIds: ['ue', 'ie-no-ue'],
    lessonId: 'lesson-f01-palabras'
  },
  駅: {
    strokesCount: 14,
    radicalEs: '馬 (caballo de posta) + 尺',
    writingFormsNoteEs: 'Sustantivo: 駅 (えき, estación) · Con dirección: 駅へ 行く (えきへ いく) · Con tema: 駅は どこですか.',
    linkedItemIds: ['eki', 'eki-e-iku'],
    lessonId: 'lesson-f02-palabras-k'
  },
  大: {
    strokesCount: 3,
    radicalEs: '大 (persona con brazos abiertos)',
    writingFormsNoteEs: 'Adjetivo -い: 大きい (おおきい, modifica directo: 大きい声) · Compuesto On: 大学 (だいがく).',
    linkedItemIds: ['ookii', 'koe'],
    lessonId: 'lesson-f02-palabras-k'
  },
  行: {
    strokesCount: 6,
    radicalEs: '彳 (cruce de caminos / paso)',
    writingFormsNoteEs: 'Diccionario: 行く (いく) · Cortés: 行きます (いきます) · Deseo: 行きたい (いきたい).',
    linkedItemIds: ['iku', 'eki-e-iku', 'ikimasu', 'ikitai'],
    lessonId: 'lesson-f02-palabras-k'
  },
  日: {
    strokesCount: 4,
    radicalEs: '日 (sol / día)',
    writingFormsNoteEs: 'Compuesto: 日本語 (にほんご, idioma japonés) · Lectura especial temporal: 今日 (きょう, hoy).',
    linkedItemIds: ['nihongo', 'kyou'],
    lessonId: 'lesson-n5-03-acciones'
  },
  本: {
    strokesCount: 5,
    radicalEs: '木 (árbol con marca en la raíz)',
    writingFormsNoteEs: 'Sustantivo: 本 (ほん, libro) · Con objeto directo: 本を 読みます · País: 日本 (にほん).',
    linkedItemIds: ['hon', 'nihongo', 'yomimasu'],
    lessonId: 'lesson-n5-02-nominal'
  },
  水: {
    strokesCount: 4,
    radicalEs: '水 (corriente de agua)',
    writingFormsNoteEs: 'Sustantivo independiente: 水 (みず, agua fría) · Petición: 水を ください (みずを ください).',
    linkedItemIds: ['mizu', 'wo', 'kudasai'],
    lessonId: 'lesson-n5-02-nominal'
  },
  食: {
    strokesCount: 9,
    radicalEs: '食 (techo sobre recipiente de arroz)',
    writingFormsNoteEs: 'Diccionario: 食べる (たべる) · Cortés: 食べます (たべます) · Deseo: 食べたい (たべたい).',
    linkedItemIds: ['tabemasu'],
    lessonId: 'lesson-n5-03-acciones'
  },
  見: {
    strokesCount: 7,
    radicalEs: '目 (ojo sobre dos piernas)',
    writingFormsNoteEs: 'Cortés N5: 見ます (みます, ver) · Compuesto N2: 見直す (みなおす, volver a mirar / revisar).',
    linkedItemIds: ['mimasu', 'minaosu'],
    lessonId: 'lesson-n5-03-acciones'
  },
  電: {
    strokesCount: 13,
    radicalEs: '雨 (lluvia) + relámpago inferior',
    writingFormsNoteEs: 'Compuesto: 電車 (でんしゃ, tren eléctrico) · Con medio de transporte: 電車で 行く.',
    linkedItemIds: ['densha'],
    lessonId: 'lesson-n4-02-opinion'
  },
  予: {
    strokesCount: 4,
    radicalEs: '予 (preparar de antemano)',
    writingFormsNoteEs: 'Sustantivo/verbo N4: 予約 (よやく / よやくします, reserva) · N3: 予定 (よてい, plan).',
    linkedItemIds: ['yoyaku', 'yotei'],
    lessonId: 'lesson-n4-01-planes'
  },
  確: {
    strokesCount: 15,
    radicalEs: '石 (piedra firme) + 隹',
    writingFormsNoteEs: 'Sustantivo/verbo N3: 確認 (かくにん / かくにんします) · Adverbio N2: 確かに (たしかに).',
    linkedItemIds: ['kakunin', 'tashika-ni'],
    lessonId: 'lesson-n3-01-coordinacion'
  },
  影: {
    strokesCount: 15,
    radicalEs: '景 (luz/paisaje) + 彡 (tres trazos de sombra)',
    writingFormsNoteEs: 'Sustantivo/verbo N2: 影響 (えいきょう, influencia/impacto) · Causa: 電車ので 影響で.',
    linkedItemIds: ['eikyou'],
    lessonId: 'lesson-n2-01-inferencia'
  },
  根: {
    strokesCount: 10,
    radicalEs: '木 (árbol) + 艮 (firmeza)',
    writingFormsNoteEs: 'Sustantivo N1: 根拠 (こんきょ, fundamento/evidencia) · Patrón: 根拠を もとに (con base en evidencia).',
    linkedItemIds: ['konkyo', 'moto-ni'],
    lessonId: 'lesson-n1-01-editorial'
  }
};

export const ENHANCED_KANJI_CATALOG: EnhancedKanjiEntry[] = highFrequencyKanji.map((k) => {
  const extra = KANJI_EXTRA_METADATA[k.char] ?? {
    strokesCount: 6,
    radicalEs: k.char,
    writingFormsNoteEs: k.usageTip,
    linkedItemIds: ['ao'],
    lessonId: 'lesson-f01-palabras'
  };
  return {
    ...k,
    ...extra
  };
});

export interface CleanSyllabusStageSummary {
  stage: StageId;
  stageTitleEs: string;
  stageSubtitleEs: string;
  confidence: ConfidenceMetric;
  lessons: Array<{
    lesson: Lesson;
    lessonNumber: number;
    confidence: ConfidenceMetric;
    status: 'mastered' | 'ready' | 'in_progress' | 'locked';
    items: Array<{
      id: string;
      jp: string;
      romaji: string;
      meaningEs: string;
      confidence: ConfidenceMetric;
    }>;
  }>;
}

const STAGE_DESCRIPTIONS: Record<StageId, { title: string; subtitle: string }> = {
  Fundamentos: {
    title: 'Etapa 0 · Fundamentos (Hiragana, Contraste あお vs あおい y Primeras Frases)',
    subtitle: 'Dominas las vocales, la fila K, los adjetivos en -い y las primeras partículas (は・の・へ) con 100 % material enseñado.'
  },
  N5: {
    title: 'Etapa 1 · JLPT N5 (Supervivencia, Cortesía, Lugares y Verbos en -ます)',
    subtitle: 'Pides cosas con を ください, preguntas direcciones con は どこですか y conjugas acciones cotidianas.'
  },
  N4: {
    title: 'Etapa 2 · JLPT N4 (Planes con つもり, Deseos en -たい y Opiniones con とおもいます)',
    subtitle: 'Conectas adjetivos -い vs -な (べんりな), expresas intenciones y justificas motivos.'
  },
  N3: {
    title: 'Etapa 3 · JLPT N3 (Coordinación Profesional, 予定, 確認 y にかんして)',
    subtitle: 'Confirmas planes y agendas con registro formal intermedio.'
  },
  N2: {
    title: 'Etapa 4 · JLPT N2 (Verbos Compuestos en -なおす e Inevitabilidad ざるをえない)',
    subtitle: 'Analizas causas e impactos (影響) y replanteas decisiones (見直す / やり直す).'
  },
  N1: {
    title: 'Etapa 5 · JLPT N1 (Argumentación Crítica: 根拠, をもとに y 妥協せずに)',
    subtitle: 'Sostienes posturas con base en evidencia verificable y negación formal culta (-せずに).'
  }
};

export function buildCleanSyllabusSummary(session: Session): CleanSyllabusStageSummary[] {
  const stageOrder: StageId[] = ['Fundamentos', 'N5', 'N4', 'N3', 'N2', 'N1'];

  return stageOrder.map((stage) => {
    const stageLessons = lessons.filter((l) => l.stage === stage);
    const stageItemIds = stageLessons.flatMap((l) => l.itemIds);
    const stageConfidence = computeGroupConfidence(session, stageItemIds);
    const desc = STAGE_DESCRIPTIONS[stage];

    return {
      stage,
      stageTitleEs: desc.title,
      stageSubtitleEs: desc.subtitle,
      confidence: stageConfidence,
      lessons: stageLessons.map((lesson) => {
        const lessonNumber = lessons.findIndex((l) => l.id === lesson.id) + 1;
        const elig = evaluateLessonEligibility(session, lesson);
        const lessonConfidence = computeGroupConfidence(session, lesson.itemIds);

        return {
          lesson,
          lessonNumber,
          confidence: lessonConfidence,
          status: elig.status,
          items: lesson.itemIds.map((itemId) => {
            const it = itemFor(itemId);
            return {
              id: itemId,
              jp: it?.jp ?? itemId,
              romaji: it?.romaji ?? itemId,
              meaningEs: it?.meaning ?? `sonido «${it?.romaji ?? itemId}»`,
              confidence: computeItemConfidence(session, itemId)
            };
          })
        };
      })
    };
  });
}

export function computeGlobalMasterySnapshot(session: Session): {
  hiraganaKatakanaConfidence: ConfidenceMetric;
  kanjiConfidence: ConfidenceMetric;
  vocabAndFormsConfidence: ConfidenceMetric;
  overallCourseConfidence: ConfidenceMetric;
  independentAttemptsTotal: number;
} {
  const allKanaLinkedIds = KANA_MATRIX_ROWS.flatMap((r) =>
    r.cells.filter((c): c is KanaMatrixCell => Boolean(c)).flatMap((c) => c.linkedItemIds)
  );
  const allKanjiLinkedIds = ENHANCED_KANJI_CATALOG.flatMap((k) => k.linkedItemIds);
  const allCourseItemIds = lessons.flatMap((l) => l.itemIds);

  return {
    hiraganaKatakanaConfidence: computeGroupConfidence(session, allKanaLinkedIds),
    kanjiConfidence: computeGroupConfidence(session, allKanjiLinkedIds),
    vocabAndFormsConfidence: computeGroupConfidence(
      session,
      [
        'ao',
        'aoi',
        'akai',
        'ookii',
        'benri',
        'iku',
        'ikimasu',
        'ikitai',
        'wa',
        'no',
        'he-part',
        'wo',
        'yoyaku',
        'kakunin',
        'minaosu',
        'dakyou'
      ]
    ),
    overallCourseConfidence: computeGroupConfidence(session, allCourseItemIds),
    independentAttemptsTotal: session.attempts.filter(independent).length
  };
}

/**
 * Estado de memoria autoexplicativo basado en aciertos escritos sin pistas (0/3 a 3/3)
 * para reemplazar etiquetas ambiguas de porcentaje.
 */
export interface ClearMemoryStatus {
  hits: number;
  targetHits: number;
  stageCode: 'new' | 'step1' | 'step2' | 'mastered';
  labelEs: string;
  shortBadgeEs: string;
  badgeEs: string;
  actionHintEs: string;
}

export function getClearMemoryStatus(conf: ConfidenceMetric): ClearMemoryStatus {
  if (
    conf.independentHits >= MIN_MASTERY_INDEPENDENT_HITS &&
    conf.distinctDays >= MIN_MASTERY_DISTINCT_DAYS &&
    conf.stabilityDays >= MIN_MASTERY_STABILITY_DAYS
  ) {
    return {
      hits: 3,
      targetHits: 3,
      stageCode: 'mastered',
      labelEs: 'Dominada (sabida de memoria)',
      shortBadgeEs: 'Dominada · 3/3',
      badgeEs: '3/3 · Dominada',
      actionHintEs: `Retención espaciada ≥${MIN_MASTERY_STABILITY_DAYS}d en ≥${MIN_MASTERY_DISTINCT_DAYS} días`
    };
  }
  if (conf.independentHits >= MIN_MASTERY_INDEPENDENT_HITS) {
    return {
      hits: 2,
      targetHits: 3,
      stageCode: 'step2',
      labelEs: 'Fijada (falta espaciado)',
      shortBadgeEs: 'Fijada · falta espaciado',
      badgeEs: '2/3 · Fijada',
      actionHintEs: `Repasar en días distintos (${conf.distinctDays}/${MIN_MASTERY_DISTINCT_DAYS} días · estabilidad ${conf.stabilityDays.toFixed(1)}/${MIN_MASTERY_STABILITY_DAYS}d)`
    };
  }
  if (conf.independentHits === 2 || (conf.independentHits === 0 && conf.percentage >= 80)) {
    return {
      hits: 2,
      targetHits: 3,
      stageCode: 'step2',
      labelEs: 'Fijada en memoria (2/3 aciertos)',
      shortBadgeEs: 'Fijada · 2/3',
      badgeEs: '2/3 · Fijada',
      actionHintEs: 'Falta 1 repaso para 3/3'
    };
  }
  if (conf.independentHits === 1 || (conf.independentHits === 0 && conf.percentage >= 50)) {
    return {
      hits: 1,
      targetHits: 3,
      stageCode: 'step1',
      labelEs: 'En práctica (1/3 aciertos escritos)',
      shortBadgeEs: 'En práctica · 1/3',
      badgeEs: '1/3 · En práctica',
      actionHintEs: '1 acierto escrito registrado'
    };
  }
  if (conf.percentage > 0) {
    return {
      hits: 0,
      targetHits: 3,
      stageCode: 'new',
      labelEs: 'Vista en ficha (falta escribirla)',
      shortBadgeEs: 'Vista · 0/3',
      badgeEs: '0/3 · Vista',
      actionHintEs: 'Falta responderla de memoria'
    };
  }
  return {
    hits: 0,
    targetHits: 3,
    stageCode: 'new',
    labelEs: 'Nueva (0/3 aciertos)',
    shortBadgeEs: 'Nueva · 0/3',
    badgeEs: '0/3 · Nueva',
    actionHintEs: 'Aún no estudiada'
  };
}

/**
 * Rango en el Top 1000 de palabras más frecuentes del japonés (Corpus BCCWJ / Core 1000)
 * y métricas de cobertura real por etapa.
 */
export const CORE_1000_RANKS: Record<string, { rank: number; groupEs: string }> = {
  wa: { rank: 1, groupEs: 'Partícula #1 del idioma' },
  no: { rank: 2, groupEs: 'Conector nominal #2' },
  wo: { rank: 3, groupEs: 'Objeto directo #3' },
  desu: { rank: 4, groupEs: 'Cópula cortés #4' },
  'he-part': { rank: 14, groupEs: 'Dirección espacial' },
  iku: { rank: 18, groupEs: 'Verbo esencial N5' },
  ikimasu: { rank: 19, groupEs: 'Verbo cortés N5' },
  kore: { rank: 22, groupEs: 'Demostrativo clave' },
  watashi: { rank: 27, groupEs: 'Pronombre personal' },
  sore: { rank: 31, groupEs: 'Demostrativo clave' },
  mimasu: { rank: 38, groupEs: 'Verbo esencial N5' },
  hai: { rank: 42, groupEs: 'Respuesta básica' },
  iie: { rank: 48, groupEs: 'Negación básica' },
  koko: { rank: 54, groupEs: 'Ubicación básica' },
  doko: { rank: 63, groupEs: 'Pregunta espacial' },
  kyou: { rank: 71, groupEs: 'Tiempo cotidiano' },
  'to-omoimasu': { rank: 79, groupEs: 'Opinión frecuente' },
  kudasai: { rank: 85, groupEs: 'Petición cortés' },
  ookii: { rank: 94, groupEs: 'Adjetivo -い clave' },
  ue: { rank: 98, groupEs: 'Posición espacial' },
  ie: { rank: 112, groupEs: 'Sustantivo básico' },
  tabemasu: { rank: 118, groupEs: 'Verbo cotidiano' },
  arigatou: { rank: 125, groupEs: 'Cortesía esencial' },
  sumimasen: { rank: 132, groupEs: 'Supervivencia diaria' },
  eki: { rank: 145, groupEs: 'Transporte / ciudad' },
  hon: { rank: 156, groupEs: 'Objeto cotidiano' },
  mizu: { rank: 164, groupEs: 'Supervivencia diaria' },
  sensei: { rank: 178, groupEs: 'Rol / trato' },
  gakusei: { rank: 192, groupEs: 'Presentación personal' },
  aoi: { rank: 210, groupEs: 'Adjetivo -い de color' },
  ao: { rank: 245, groupEs: 'Sustantivo de color' },
  kaku: { rank: 260, groupEs: 'Acción básica' },
  kiku: { rank: 268, groupEs: 'Acción básica' },
  densha: { rank: 284, groupEs: 'Transporte diario' },
  namae: { rank: 295, groupEs: 'Identidad personal' },
  nihongo: { rank: 310, groupEs: 'Idioma' },
  koe: { rank: 340, groupEs: 'Comunicación' },
  ikitai: { rank: 355, groupEs: 'Deseo verbal (-たい)' },
  node: { rank: 370, groupEs: 'Conector causal' },
  benri: { rank: 412, groupEs: 'Adjetivo -な clave' },
  tekara: { rank: 430, groupEs: 'Secuencia temporal' },
  onegaishimasu: { rank: 445, groupEs: 'Petición formal' },
  kakunin: { rank: 490, groupEs: 'Trabajo / gestión' },
  yotei: { rank: 515, groupEs: 'Agenda / planes' },
  'mou-ichido': { rank: 540, groupEs: 'Control conversacional' },
  ai: { rank: 580, groupEs: 'Vocabulario vocálico' },
  aki: { rank: 610, groupEs: 'Estación del año' },
  maniaimasu: { rank: 645, groupEs: 'Puntualidad / trenes' },
  yoyaku: { rank: 680, groupEs: 'Viajes / reservas' },
  okagede: { rank: 720, groupEs: 'Agradecimiento causal' },
  eikyou: { rank: 760, groupEs: 'Noticias / análisis' },
  'ni-kanshite': { rank: 810, groupEs: 'Registro formal N3' },
  minaosu: { rank: 860, groupEs: 'Verbo compuesto N2' },
  'nichigainai': { rank: 890, groupEs: 'Certeza lógica N2' },
  konkyo: { rank: 930, groupEs: 'Argumentación N1' },
  'zaru-o-enai': { rank: 960, groupEs: 'Inevitabilidad N2/N1' },
  dakyou: { rank: 985, groupEs: 'Negociación N1' }
};

export interface StageCorpusMetrics {
  stage: StageId;
  kanjiInCourse: number;
  kanjiMastered: number;
  kanjiInPractice: number;
  joyoReferenceKanji: string;
  core1000InCourse: number;
  core1000Mastered: number;
  core1000InPractice: number;
  corpusReferenceNoteEs: string;
}

const STAGE_CORPUS_REFERENCES: Record<
  StageId,
  { joyoReferenceKanji: string; corpusReferenceNoteEs: string }
> = {
  Fundamentos: {
    joyoReferenceKanji: 'Etapa 100 % en Hiragana (sin exigir Kanji previos)',
    corpusReferenceNoteEs: 'Enseña las vocales, consonantes y conectores básicos del idioma'
  },
  N5: {
    joyoReferenceKanji: '5 Kanji N5 en curso (~100 ref. JLPT N5)',
    corpusReferenceNoteEs: 'Vocabulario de supervivencia del Top 300 más hablado'
  },
  N4: {
    joyoReferenceKanji: '2 Kanji N4 en curso (~300 ref. acumulada N4)',
    corpusReferenceNoteEs: 'Completa la base estructural de las 1.000 palabras cotidianas'
  },
  N3: {
    joyoReferenceKanji: '1 Kanji N3 en curso (~650 ref. acumulada N3)',
    corpusReferenceNoteEs: 'Puente hacia lectura de noticias y coordinación laboral'
  },
  N2: {
    joyoReferenceKanji: '1 Kanji N2 en curso (~1.000 ref. acumulada N2)',
    corpusReferenceNoteEs: 'Cobertura de prensa, ensayos y verbos compuestos'
  },
  N1: {
    joyoReferenceKanji: '1 Kanji N1 en curso (2.136 Jōyō Kanji ref. total)',
    corpusReferenceNoteEs: 'Registro editorial, académico y argumentación crítica'
  }
};

export function computeStageCorpusMetrics(
  session: Session,
  stage: StageId
): StageCorpusMetrics {
  const stageKanji = ENHANCED_KANJI_CATALOG.filter((k) => k.stage === stage);
  let kanjiMastered = 0;
  let kanjiInPractice = 0;
  for (const k of stageKanji) {
    const c = computeGroupConfidence(session, k.linkedItemIds);
    if (c.tier === 'mastered') kanjiMastered += 1;
    else if (c.percentage > 0) kanjiInPractice += 1;
  }

  const stageLessons = lessons.filter((l) => l.stage === stage);
  const stageWordIds = Array.from(
    new Set(
      stageLessons
        .flatMap((l) => l.itemIds)
        .filter((id) => Boolean(CORE_1000_RANKS[id]))
    )
  );

  let core1000Mastered = 0;
  let core1000InPractice = 0;
  for (const id of stageWordIds) {
    const c = computeItemConfidence(session, id);
    if (c.tier === 'mastered') core1000Mastered += 1;
    else if (c.percentage > 0) core1000InPractice += 1;
  }

  const ref = STAGE_CORPUS_REFERENCES[stage];
  return {
    stage,
    kanjiInCourse: stageKanji.length,
    kanjiMastered,
    kanjiInPractice,
    joyoReferenceKanji: ref.joyoReferenceKanji,
    core1000InCourse: stageWordIds.length,
    core1000Mastered,
    core1000InPractice,
    corpusReferenceNoteEs: ref.corpusReferenceNoteEs
  };
}

export function computeGlobalCorpusSummary(session: Session): {
  totalCore1000Words: number;
  masteredCore1000Words: number;
  practicedCore1000Words: number;
  totalKanji: number;
  masteredKanji: number;
  practicedKanji: number;
} {
  const allCoreIds = Object.keys(CORE_1000_RANKS);
  let masteredCore1000Words = 0;
  let practicedCore1000Words = 0;
  for (const id of allCoreIds) {
    const c = computeItemConfidence(session, id);
    if (c.tier === 'mastered') masteredCore1000Words += 1;
    else if (c.percentage > 0) practicedCore1000Words += 1;
  }

  let masteredKanji = 0;
  let practicedKanji = 0;
  for (const k of ENHANCED_KANJI_CATALOG) {
    const c = computeGroupConfidence(session, k.linkedItemIds);
    if (c.tier === 'mastered') masteredKanji += 1;
    else if (c.percentage > 0) practicedKanji += 1;
  }

  return {
    totalCore1000Words: allCoreIds.length,
    masteredCore1000Words,
    practicedCore1000Words,
    totalKanji: ENHANCED_KANJI_CATALOG.length,
    masteredKanji,
    practicedKanji
  };
}

/**
 * Notación estructural tipo LaTeX (bloques morfológicos, ecuaciones de construcción y reglas ✓/✗)
 * para explicar cada pieza sin párrafos largos de texto.
 */
export interface FormulaicCardSpec {
  roleTag: string;
  terms: Array<{
    jp: string;
    sub: string;
    meaning: string;
    accent?: boolean;
  }>;
  result: {
    jp: string;
    kanji?: string;
    meaning: string;
  };
  contrastPair?: {
    title: string;
    leftFormula: {
      tag: string;
      jp: string;
      kanji?: string;
      meaning: string;
      ruleFormula: string;
      validExample: string;
      invalidExample?: string;
    };
    rightFormula: {
      tag: string;
      jp: string;
      kanji?: string;
      meaning: string;
      ruleFormula: string;
      validExample: string;
    };
  };
}

export function buildFormulaForItem(itemId: string): FormulaicCardSpec | null {
  const it = itemFor(itemId);
  if (!it) return null;

  if (itemId === 'ao' || itemId === 'aoi') {
    return {
      roleTag: itemId === 'ao' ? 'Sustantivo de Color (Nombre)' : 'Adjetivo en -い (Descriptivo)',
      terms:
        itemId === 'ao'
          ? [
              { jp: 'あ', sub: 'sonido a', meaning: 'vocal 1' },
              { jp: 'お', sub: 'sonido o', meaning: 'vocal 2' }
            ]
          : [
              { jp: 'あお', sub: 'raíz ao', meaning: 'azul' },
              { jp: '+ い', sub: 'terminación -i', meaning: 'lo vuelve adjetivo', accent: true }
            ],
      result:
        itemId === 'ao'
          ? { jp: 'あお', kanji: '青', meaning: 'el color azul (como nombre)' }
          : { jp: 'あおい', kanji: '青い', meaning: 'azul (para describir cosas)' },
      contrastPair: {
        title: 'Diferencia clave en este paso: あお vs あおい',
        leftFormula: {
          tag: 'Sustantivo (Nombre)',
          jp: 'あお',
          kanji: '青',
          meaning: 'el azul',
          ruleFormula: 'No va directo ante otro nombre (requiere の en el Paso 5)',
          validExample: 'あお の いえ ✓ (Paso 5)',
          invalidExample: 'あお いえ ✗ (incorrecto sin の)'
        },
        rightFormula: {
          tag: 'Adjetivo terminado en -い',
          jp: 'あおい',
          kanji: '青い',
          meaning: 'azul',
          ruleFormula: 'Se une directamente delante del sustantivo',
          validExample: 'あおい いえ = casa azul ✓'
        }
      }
    };
  }

  if (itemId === 'ie' || itemId === 'iie') {
    return {
      roleTag: itemId === 'ie' ? 'Sustantivo (2 tiempos)' : 'Expresión (3 tiempos)',
      terms:
        itemId === 'ie'
          ? [
              { jp: 'い', sub: 'i (1)', meaning: 'sílaba 1' },
              { jp: 'え', sub: 'e (2)', meaning: 'sílaba 2' }
            ]
          : [
              { jp: 'い・い', sub: 'ii (2 tiempos)', meaning: 'vocal larga', accent: true },
              { jp: 'え', sub: 'e (3)', meaning: 'sílaba 3' }
            ],
      result:
        itemId === 'ie'
          ? { jp: 'いえ', kanji: '家', meaning: 'casa / hogar' }
          : { jp: 'いいえ', meaning: 'no / de nada' },
      contrastPair: {
        title: 'Diferencia de duración: いえ (2 tiempos) vs いいえ (3 tiempos)',
        leftFormula: {
          tag: '2 Tiempos [い + え]',
          jp: 'いえ',
          kanji: '家',
          meaning: 'casa',
          ruleFormula: 'Vocal い corta + え',
          validExample: 'あおい いえ = casa azul ✓'
        },
        rightFormula: {
          tag: '3 Tiempos [い + い + え]',
          jp: 'いいえ',
          meaning: 'no',
          ruleFormula: 'Vocal い doble (alargada) + え',
          validExample: 'いいえ = no (respuesta) ✓'
        }
      }
    };
  }

  if (itemId === 'a' || itemId === 'o') {
    return {
      roleTag: 'Vocal Básica Hiragana (1 tiempo)',
      terms: [
        {
          jp: it.jp,
          sub: `sonido ${it.romaji}`,
          meaning: itemId === 'a' ? 'cruz superior + lazo sin punto' : 'lazo continuo + punto lateral',
          accent: true
        }
      ],
      result: {
        jp: it.jp,
        meaning: `Sonido vocal ${it.romaji.toUpperCase()} (1 pulso)`
      },
      contrastPair: {
        title: 'Cómo distinguir visualmente あ (a) de お (o)',
        leftFormula: {
          tag: 'Sin punto lateral',
          jp: 'あ',
          meaning: 'sonido a',
          ruleFormula: '3 trazos: barra horizontal, eje vertical y lazo',
          validExample: 'あ + い = あい (amor) ✓'
        },
        rightFormula: {
          tag: 'Con punto flotante a la derecha',
          jp: 'お',
          meaning: 'sonido o',
          ruleFormula: 'Lazo en un solo trazo continuo + punto derecho',
          validExample: 'あ + お = あお (el color azul) ✓'
        }
      }
    };
  }

  // Generic concise formula for any other item
  return {
    roleTag: !it.meaning ? 'Sílaba Fonética (1 tiempo)' : 'Estructura de la Palabra',
    terms: [
      {
        jp: it.jp,
        sub: it.romaji,
        meaning: it.moraBreakdown ?? `lectura ${it.romaji}`,
        accent: true
      }
    ],
    result: {
      jp: it.jp,
      meaning: it.meaning ? it.meaning : `Sonido ${it.romaji}`
    },
    contrastPair: it.comparison
      ? {
          title: it.comparison.title,
          leftFormula: {
            tag: it.comparison.left.roleLabel,
            jp: it.comparison.left.jp,
            meaning: it.comparison.left.meaningEs,
            ruleFormula: it.comparison.left.reading,
            validExample: `${it.comparison.left.jp} → ${it.comparison.left.meaningEs} ✓`
          },
          rightFormula: {
            tag: it.comparison.right.roleLabel,
            jp: it.comparison.right.jp,
            meaning: it.comparison.right.meaningEs,
            ruleFormula: it.comparison.right.reading,
            validExample: `${it.comparison.right.jp} → ${it.comparison.right.meaningEs} ✓`
          }
        }
      : undefined
  };
}

/**
 * Arquitectura completa del temario oficial del idioma japonés (258 capítulos, 1.604 subtemas,
 * 6 etapas de Fundamentos a N1 + 20 campos transversales).
 */
export interface CurriculumGrammarPillar {
  code: string;
  titleEs: string;
  examplesJp: string;
  explanationEs: string;
}

export interface CurriculumSituationalUnit {
  code: string;
  titleEs: string;
  scopeEs: string;
  outcomeEs: string;
}

export interface FullStageBlueprint {
  stage: StageId;
  bandRangeCode: string;
  editorialChaptersCount: number;
  editorialSubtopicsCount: number;
  cumulativeVocabTargetEs: string;
  cumulativeKanjiTargetEs: string;
  writingSystemGoalEs: string;
  readingListeningGoalEs: string;
  grammarPillars: CurriculumGrammarPillar[];
  situationalUnits: CurriculumSituationalUnit[];
}

export const FULL_CURRICULUM_BLUEPRINT: Record<StageId, FullStageBlueprint> = {
  Fundamentos: {
    stage: 'Fundamentos',
    bandRangeCode: 'Capítulos F.01–F.20',
    editorialChaptersCount: 20,
    editorialSubtopicsCount: 138,
    cumulativeVocabTargetEs: '~150 palabras base (100 % en Kana)',
    cumulativeKanjiTargetEs: '92 Kana básicos + Dakuten/Yōon · Introducción a radicales',
    writingSystemGoalEs:
      'Dominar las 46 sílabas de Hiragana y 46 de Katakana, sonorización (Dakuten ゛ / Handakuten ゜), combinaciones Yōon (きゃ, しゃ), consonante doble (っ), vocales largas y entrada digital IME.',
    readingListeningGoalEs:
      'Distinguir pulsos rítmicos (moras: いえ vs いいえ), leer palabras reales sin romaji y reconocer saludos e instrucciones básicas.',
    grammarPillars: [
      {
        code: 'F.01–F.04',
        titleEs: 'Sistema vocálico y silabarios completos (Hiragana y Katakana)',
        examplesJp: 'あ・い・う・え・お ／ か・き・く・け・こ ／ ア・イ・ウ・エ・オ',
        explanationEs:
          'Las 5 vocales puras y las 10 filas consonánticas tanto para palabras nativas (Hiragana) como para préstamos internacionales (Katakana).'
      },
      {
        code: 'F.05–F.09',
        titleEs: 'Sonorización, combinaciones Yōon, pausa っ y vocales largas',
        examplesJp: 'が・ぎ ／ きゃ・きゅ・きょ ／ きって ／ おかあさん・せんせい',
        explanationEs:
          'Diferencias fonéticas que cambian el significado de una palabra por un solo pulso de duración.'
      },
      {
        code: 'F.10–F.14',
        titleEs: 'Contraste Sustantivo vs Adjetivo -い y primeras partículas',
        examplesJp: 'あお (sustantivo) vs あおい (adjetivo -い) ／ あおい いえ',
        explanationEs:
          'Cómo calificar nombres directamente con adjetivos en -い frente al uso de nombres de color con la partícula の.'
      },
      {
        code: 'F.15–F.20',
        titleEs: 'Anatomía del Kanji: trazos, radicales, Kun’yomi y On’yomi',
        examplesJp: '日・本・人・水・大・学・生・先',
        explanationEs:
          'Cómo funcionan los componentes visuales del Kanji y por qué un mismo carácter tiene lectura japonesa (palabra suelta) y sino-japonesa (compuestos).'
      }
    ],
    situationalUnits: [
      {
        code: 'F.A',
        titleEs: 'Lectura fonética pura sin depender de romaji',
        scopeEs: 'Vocales, filas か/さ/た/な/は/ま/や/ら/わ y nasal ん.',
        outcomeEs: 'Leer en voz alta cualquier cartel, menú en kana o furigana con ritmo de mora exacto.'
      },
      {
        code: 'F.B',
        titleEs: 'Katakana funcional y préstamos internacionales',
        scopeEs: 'Palabras cotidianas de tecnología, transporte, comida y países en Katakana.',
        outcomeEs: 'Reconocer al instante términos como ホテル, コーヒー, バス, コンビニ y nombres extranjeros.'
      },
      {
        code: 'F.C',
        titleEs: 'Supervivencia auditiva y cortesía inmediata',
        scopeEs: 'Saludos por franja horaria, disculpas, agradecimientos y pedir repetición.',
        outcomeEs: 'Saludar, agradecer (ありがとうございます) y pedir que repitan despacio (もういちど おねがいします).'
      },
      {
        code: 'F.D',
        titleEs: 'Mecanografía japonesa (IME) y estructura de oración',
        scopeEs: 'Conversión romaji → kana → kanji y orden Sujeto–Objeto–Verbo (SOV).',
        outcomeEs: 'Escribir japonés con fluidez en ordenador y móvil distinguiendo partículas de raíces.'
      }
    ]
  },
  N5: {
    stage: 'N5',
    bandRangeCode: 'Capítulos N5.01–N5.27',
    editorialChaptersCount: 27,
    editorialSubtopicsCount: 156,
    cumulativeVocabTargetEs: '~800 palabras frecuentes de vida diaria',
    cumulativeKanjiTargetEs: '~100 Kanji esenciales en contexto',
    writingSystemGoalEs:
      'Automatizar Hiragana/Katakana y leer/escribir los ~100 Kanji más frecuentes de números, fechas, horas, direcciones, personas y verbos cotidianos.',
    readingListeningGoalEs:
      'Comprender conversaciones cortas y pausadas de tienda, estación, restaurante y aula; leer menús, horarios, carteles y mensajes breves.',
    grammarPillars: [
      {
        code: 'N5.01–N5.07',
        titleEs: 'Oración nominal, cópula です/だ y partículas estructurales',
        examplesJp: 'わたし は がくせい です ／ にほんご の ほん ／ えき へ いきます',
        explanationEs:
          'Dominio de は (tema), の (posesión/conexión), を (objeto directo), に (tiempo/destino), へ (dirección), で (lugar de acción/medio) y と (compañía).'
      },
      {
        code: 'N5.08–N5.14',
        titleEs: 'Los 3 grupos verbales y flexión cortés (-ます / -ません / -ました)',
        examplesJp: 'いきます・たべます・します ／ いきません・たべました',
        explanationEs:
          'Verbos Godan (Grupo 1), Ichidan (Grupo 2) e irregulares (する・くる) en presente/futuro, negativo y pasado.'
      },
      {
        code: 'N5.15–N5.20',
        titleEs: 'Adjetivos en -い y adjetivos en -な en presente y pasado',
        examplesJp: 'おおきい → おおきくない・おおきかった ／ べんりな → べんりじゃない',
        explanationEs:
          'Conjugación completa de ambos tipos de adjetivos japoneses para describir objetos, precios, clima y lugares.'
      },
      {
        code: 'N5.21–N5.27',
        titleEs: 'Forma -て, peticiones (〜てください), deseo (〜たい) y contadores',
        examplesJp: 'みて ください ／ にほん へ いきたい です ／ ひとつ・ふたつ・さんまい',
        explanationEs:
          'Conectar acciones en secuencia, pedir cosas con educación, expresar lo que quieres hacer y contar objetos, personas, horas y precios.'
      }
    ],
    situationalUnits: [
      {
        code: 'N5.1',
        titleEs: 'Primer contacto e identidad personal',
        scopeEs: 'Nombre, país, idioma, ocupación, familia y trato inicial.',
        outcomeEs: 'Presentarse, preguntar datos básicos y usar fórmulas de cortesía.'
      },
      {
        code: 'N5.2',
        titleEs: 'Aula, trabajo inicial y reparación conversacional',
        scopeEs: 'Instrucciones, objetos frecuentes, pedir repetición y preguntar cómo se dice algo.',
        outcomeEs: 'Mantener la conversación cuando no entiendes una palabra o necesitas confirmación.'
      },
      {
        code: 'N5.3',
        titleEs: 'Tiempo, horarios y rutina diaria',
        scopeEs: 'Números, fechas, días de la semana, horas y disponibilidad.',
        outcomeEs: 'Explicar tu rutina diaria y preguntar horarios de apertura o salida.'
      },
      {
        code: 'N5.4',
        titleEs: 'Personas, casa y lugares cercanos (あります vs います)',
        scopeEs: 'Habitaciones, mobiliario, existencia de objetos y seres vivos, ubicaciones.',
        outcomeEs: 'Describir dónde están las cosas y orientarse en un edificio o barrio.'
      },
      {
        code: 'N5.5',
        titleEs: 'Comer y pedir en restaurantes',
        scopeEs: 'Alimentos, bebidas, gustos (すき), menús, contadores y cuenta.',
        outcomeEs: 'Pedir comida, preguntar ingredientes básicos y pagar en caja.'
      },
      {
        code: 'N5.6',
        titleEs: 'Compras y necesidades cotidianas',
        scopeEs: 'Tiendas, demostrativos (これ・それ・あれ), precios (いくら) y tallas.',
        outcomeEs: 'Comparar productos en tiendas y preguntar precios o disponibilidad.'
      },
      {
        code: 'N5.7',
        titleEs: 'Moverse por la ciudad y transporte',
        scopeEs: 'Estaciones, líneas de tren, andenes, destinos y trasbordos simples.',
        outcomeEs: 'Preguntar adónde va un tren y llegar a un destino usando indicaciones breves.'
      },
      {
        code: 'N5.8',
        titleEs: 'Ocio, gustos y planes inmediatos',
        scopeEs: 'Aficiones, invitaciones (〜ませんか / 〜ましょう) y citas.',
        outcomeEs: 'Invitar a alguien, aceptar o proponer otra hora de forma cortés.'
      }
    ]
  },
  N4: {
    stage: 'N4',
    bandRangeCode: 'Capítulos N4.01–N4.40',
    editorialChaptersCount: 40,
    editorialSubtopicsCount: 244,
    cumulativeVocabTargetEs: '~1.500 palabras acumuladas de conversación y trámites',
    cumulativeKanjiTargetEs: '~300 Kanji acumulados (salud, viajes, ciudad, trabajo)',
    writingSystemGoalEs:
      'Reconocer y utilizar ~300 Kanji en avisos públicos, horarios, farmacias, vivienda y mensajes laborales; dominar okurigana en verbos y adjetivos.',
    readingListeningGoalEs:
      'Seguir conversaciones cotidianas completas, leer correos breves, avisos de vecindario e instrucciones, y narrar experiencias o justificar decisiones.',
    grammarPillars: [
      {
        code: 'N4.01–N4.10',
        titleEs: 'Registro llano (普通形), citas (〜と おもいます / 〜と いいました) y cláusulas relativas',
        examplesJp: 'あした いく と おもいます ／ きのう かった ほん',
        explanationEs:
          'Pasar del estilo cortés -ます al estilo llano (diccionario, -ない, -た, -なかった) para subordinar oraciones y calificar sustantivos con frases enteras.'
      },
      {
        code: 'N4.11–N4.20',
        titleEs: 'Obligación, permiso, prohibición y consejo (〜てもいい・〜てはいけない・〜なければならない)',
        examplesJp: 'しゃしん を とっても いい ですか ／ くすり を のまなければ なりません',
        explanationEs:
          'Expresar reglas, pedir permiso, entender prohibiciones y dar recomendaciones (〜たほうがいい).'
      },
      {
        code: 'N4.21–N4.30',
        titleEs: 'Potencial (poder hacer), experiencia (〜たことがある) y simultaneidad (〜ながら)',
        examplesJp: 'にほんご が はなせます ／ ふじさん に のぼった こと が あります',
        explanationEs:
          'Hablar de habilidades, capacidades, experiencias pasadas e intenciones (forma volitiva 〜よう).'
      },
      {
        code: 'N4.31–N4.40',
        titleEs: 'Los 4 condicionales (と・ば・たら・なら), dar/recibir favores (あげる・もらう・くれる) y voz pasiva/causativa inicial',
        examplesJp: 'えき に ついたら でんわ して ください ／ ともだち に おしえて もらいました',
        explanationEs:
          'Conectar causas, condiciones e intercambios de favores esenciales en la cultura japonesa.'
      }
    ],
    situationalUnits: [
      {
        code: 'N4.1',
        titleEs: 'Experiencias, recuerdos y cambios personales',
        scopeEs: 'Acontecimientos pasados, cambios de estado (〜ようになる / 〜なくなる) y metas.',
        outcomeEs: 'Contar una experiencia en orden cronológico y explicar cómo ha cambiado tu vida.'
      },
      {
        code: 'N4.2',
        titleEs: 'Vivienda, mudanza y normas de convivencia',
        scopeEs: 'Alquiler, clasificación de residuos, ruidos, averías domésticas y avisos del edificio.',
        outcomeEs: 'Explicar un problema en casa y entender las normas municipales y vecinales.'
      },
      {
        code: 'N4.3',
        titleEs: 'Viajes, reservas y organización de itinerarios',
        scopeEs: 'Alojamiento (りょかん・ホテル), Shinkansen, reservas (よやく) y clima.',
        outcomeEs: 'Planificar un viaje, modificar una reserva y resolver imprevistos en ruta.'
      },
      {
        code: 'N4.4',
        titleEs: 'Salud, síntomas, farmacia y consulta médica',
        scopeEs: 'Partes del cuerpo, dolor, fiebre, alergias, recetas y citas médicas.',
        outcomeEs: 'Describir síntomas al médico y comprender la posología y precauciones de un medicamento.'
      },
      {
        code: 'N4.5',
        titleEs: 'Servicios, compras detalladas, cambios y objetos perdidos',
        scopeEs: 'Devoluciones, garantías, envíos postales, bancos y objetos extraviados en la estación.',
        outcomeEs: 'Explicar qué objeto perdiste o qué fallo tiene un producto y solicitar solución.'
      },
      {
        code: 'N4.6',
        titleEs: 'Relaciones sociales, favores y etiqueta',
        scopeEs: 'Agradecimientos por favores (〜てくれて), disculpas, regalos y eventos.',
        outcomeEs: 'Aceptar o declinar invitaciones dando razones amables sin resultar brusco.'
      },
      {
        code: 'N4.7',
        titleEs: 'Estudio y trabajo básico: turnos, permisos y apoyo',
        scopeEs: 'Horarios laborales, ausencias, retrasos (まにあう / おくれる) y peticiones a superiores.',
        outcomeEs: 'Avisar de un imprevisto laboral, pedir permiso y confirmar instrucciones.'
      },
      {
        code: 'N4.8',
        titleEs: 'Información del entorno, clima y alertas de emergencia',
        scopeEs: 'Pronósticos meteorológicos, tifones, sismos y avisos municipales.',
        outcomeEs: 'Comprender alertas públicas e instrucciones de seguridad.'
      }
    ]
  },
  N3: {
    stage: 'N3',
    bandRangeCode: 'Capítulos N3.01–N3.45',
    editorialChaptersCount: 45,
    editorialSubtopicsCount: 270,
    cumulativeVocabTargetEs: '~3.750 palabras acumuladas (puente a fluidez independiente)',
    cumulativeKanjiTargetEs: '~650 Kanji acumulados en compuestos y lectura conectada',
    writingSystemGoalEs:
      'Leer ~650 Kanji integrados en textos reales, distinguir compuestos de 2 Kanji (Jukugo) por familia semántica y redactar correos y párrafos completos.',
    readingListeningGoalEs:
      'Comprender conversaciones a velocidad cercana a la natural, captar titulares de noticias y artículos breves, y sostener opiniones con argumentos.',
    grammarPillars: [
      {
        code: 'N3.01–N3.12',
        titleEs: 'Conectores lógicos, causa/consecuencia y concesión (おかげで・せいで・にもかかわらず)',
        examplesJp: 'せんせい の おかげで ごうかく しました ／ あめ の せいで おくれました',
        explanationEs:
          'Expresar causas positivas, causas negativas, contrastes formales y consecuencias en discurso conectado.'
      },
      {
        code: 'N3.13–N3.24',
        titleEs: 'Evidencialidad, suposición y transmisión de información (〜らしい・〜そうだ・〜ようだ・〜みたい)',
        examplesJp: 'ニュース に よると、あした は おおあめ だ そうです',
        explanationEs:
          'Distinguir con exactitud entre lo que viste directamente, lo que deduces por indicios y lo que escuchaste de una fuente.'
      },
      {
        code: 'N3.25–N3.35',
        titleEs: 'Posición, tema y alcance (〜に関して・〜について・〜に対して・〜によって)',
        examplesJp: 'この けいかく に かんして ごいけん を おきかせ ください',
        explanationEs:
          'Estructuras preposicionales compuestas indispensables para exposiciones, correos de trabajo y artículos.'
      },
      {
        code: 'N3.36–N3.45',
        titleEs: 'Aspecto verbal, énfasis, restricción (〜だけ vs 〜しか) y lenguaje honorífico Keigo funcional',
        examplesJp: 'かくにん させて いただきます ／ ご覧に なります・おっしゃいます',
        explanationEs:
          'Dominio práctico de Sonkeigo (respeto) y Kenjōgo (humildad) para trato con clientes y superiores.'
      }
    ],
    situationalUnits: [
      {
        code: 'N3.1',
        titleEs: 'Relatos extensos y experiencias significativas',
        scopeEs: 'Narración con contexto, causas, consecuencias y reacciones emocionales.',
        outcomeEs: 'Relatar sucesos complejos sin depender de frases sueltas.'
      },
      {
        code: 'N3.2',
        titleEs: 'Comunicación y coordinación en el lugar de trabajo',
        scopeEs: 'Seguimiento de proyectos, confirmación (かくにん), plazos y reporte de errores.',
        outcomeEs: 'Informar avances, pedir aclaraciones técnicas y proponer el siguiente paso.'
      },
      {
        code: 'N3.3',
        titleEs: 'Trámites administrativos, matrículas y servicios públicos',
        scopeEs: 'Formularios municipales, seguros, certificados, bancos y requisitos.',
        outcomeEs: 'Completar un procedimiento administrativo preguntando las dudas necesarias.'
      },
      {
        code: 'N3.4',
        titleEs: 'Resolución de incidencias y atención al cliente',
        scopeEs: 'Averías, retrasos, cambios de contrato y reclamaciones razonadas.',
        outcomeEs: 'Explicar un problema paso a paso y acordar una solución satisfactoria.'
      },
      {
        code: 'N3.5',
        titleEs: 'Relaciones interpersonales y diferencias culturales',
        scopeEs: 'Reglas implícitas, malentendidos, empatía, disculpas y consejos.',
        outcomeEs: 'Reparar malentendidos explicando tu intención con tacto.'
      },
      {
        code: 'N3.6',
        titleEs: 'Vida digital, mensajería y gestión de información',
        scopeEs: 'Correos, notificaciones, reseñas, búsquedas y avisos en línea.',
        outcomeEs: 'Resumir la información clave de una publicación o aviso digital.'
      },
      {
        code: 'N3.7',
        titleEs: 'Actualidad, sociedad y noticias cotidianas',
        scopeEs: 'Titulares, educación, salud comunitaria, transporte y cultura.',
        outcomeEs: 'Captar la tesis principal y los datos clave de una noticia breve.'
      },
      {
        code: 'N3.8',
        titleEs: 'Opiniones, comparaciones y recomendaciones argumentadas',
        scopeEs: 'Evaluar pros y contras, contrastar opciones y justificar preferencias.',
        outcomeEs: 'Defender una recomendación separando hechos objetivos de valoraciones.'
      }
    ]
  },
  N2: {
    stage: 'N2',
    bandRangeCode: 'Capítulos N2.01–N2.54',
    editorialChaptersCount: 54,
    editorialSubtopicsCount: 324,
    cumulativeVocabTargetEs: '~6.000 palabras acumuladas (ámbito profesional y prensa)',
    cumulativeKanjiTargetEs: '~1.000 Kanji acumulados (compuestos técnicos, negocios y medios)',
    writingSystemGoalEs:
      'Dominar ~1.000 Kanji, verbos compuestos (見直す, 取り組む, 引き受ける), prefijos/sufijos productivos (再〜, 不〜, 〜化, 〜性) y redacción formal.',
    readingListeningGoalEs:
      'Leer artículos de prensa, informes, reglamentos y ensayos; seguir reuniones profesionales y debates a velocidad natural identificando matices e intenciones.',
    grammarPillars: [
      {
        code: 'N2.01–N2.14',
        titleEs: 'Certeza lógica, juicio e inevitabilidad (〜に違いない・〜ざるを得ない・〜かねない)',
        examplesJp: 'けいかく を みなおさざる を えない ／ かのじょ も しっている に ちがいない',
        explanationEs:
          'Expresar deducciones firmes, riesgos potenciales y decisiones inevitables en contextos formales.'
      },
      {
        code: 'N2.15–N2.28',
        titleEs: 'Verbos compuestos, prefijos/sufijos sino-japoneses y cohesión escrita',
        examplesJp: 'みなおす (見直す) ／ とりくむ (取り組む) ／ じつようか (実用化)',
        explanationEs:
          'Multiplicar el vocabulario combinando raíces verbales y morfemas productivos de prensa y empresa.'
      },
      {
        code: 'N2.29–N2.42',
        titleEs: 'Condiciones formales, alcance y progresión correlativa (〜次第・〜に伴って・〜にわたって)',
        examplesJp: 'じゅんび が でき しだい、ごれんらく いたします',
        explanationEs:
          'Fórmulas estándar de correo corporativo, avisos institucionales y contratos.'
      },
      {
        code: 'N2.43–N2.54',
        titleEs: 'Concesión avanzada, contrafactuales y retórica (〜ものの・〜にもかかわらず・〜どころか)',
        examplesJp: 'やすみ と は いう ものの、しごと が のこっている',
        explanationEs:
          'Matizar afirmaciones, contrastar expectativas con la realidad y estructurar ensayos.'
      }
    ],
    situationalUnits: [
      {
        code: 'N2.1',
        titleEs: 'Correos corporativos, llamadas y coordinación formal',
        scopeEs: 'Etiqueta empresarial (ビジネスメール), solicitudes a clientes y cambios de agenda.',
        outcomeEs: 'Redactar correos profesionales adaptando el Keigo al destinatario.'
      },
      {
        code: 'N2.2',
        titleEs: 'Reuniones de equipo, plazos y toma de decisiones',
        scopeEs: 'Propuestas, objeciones constructivas, reparto de responsabilidades y actas.',
        outcomeEs: 'Participar activamente en una reunión de trabajo y confirmar acuerdos.'
      },
      {
        code: 'N2.3',
        titleEs: 'Contratos cotidianos, reglamentos y términos de servicio',
        scopeEs: 'Cláusulas de alquiler, seguros, garantías, excepciones y derechos.',
        outcomeEs: 'Detectar condiciones críticas o penalizaciones en un documento formal.'
      },
      {
        code: 'N2.4',
        titleEs: 'Prensa, reportajes y análisis de asuntos públicos',
        scopeEs: 'Artículos sobre economía, empleo, medio ambiente, demografía y educación.',
        outcomeEs: 'Separar hechos de opiniones y comparar la postura de dos fuentes distintas.'
      },
      {
        code: 'N2.5',
        titleEs: 'Gestión de reclamaciones y negociación práctica',
        scopeEs: 'Incidencias posventa, retrasos de entrega, compensaciones y acuerdos.',
        outcomeEs: 'Negociar una solución justa manteniendo la cortesía profesional.'
      },
      {
        code: 'N2.6',
        titleEs: 'Finanzas personales, vivienda y planificación',
        scopeEs: 'Presupuestos, impuestos municipales, inversiones básicas y contratos.',
        outcomeEs: 'Evaluar riesgos y beneficios de distintas opciones financieras o residenciales.'
      },
      {
        code: 'N2.7',
        titleEs: 'Cultura contemporánea, medios y crítica',
        scopeEs: 'Ensayos culturales, reseñas literarias/audiovisuales y tendencias sociales.',
        outcomeEs: 'Captar la ironía, el tono del autor y los argumentos implícitos.'
      },
      {
        code: 'N2.8',
        titleEs: 'Síntesis de informes y presentación de propuestas',
        scopeEs: 'Gráficos, indicadores, causas de variación y recomendaciones.',
        outcomeEs: 'Exponer un resumen ejecutivo claro basado en datos verificables.'
      }
    ]
  },
  N1: {
    stage: 'N1',
    bandRangeCode: 'Capítulos N1.01–N1.52 + Transversales T.01–T.20',
    editorialChaptersCount: 72,
    editorialSubtopicsCount: 472,
    cumulativeVocabTargetEs: '~10.000+ palabras acumuladas (dominio culto, técnico y editorial)',
    cumulativeKanjiTargetEs: '2.136 Jōyō Kanji completos + compuestos de cuatro caracteres (Yojijukugo)',
    writingSystemGoalEs:
      'Cobertura completa de los 2.136 Jōyō Kanji, distinción de homófonos cultos (根拠・妥協・推移), colocaciones formales y escritura académica/profesional.',
    readingListeningGoalEs:
      'Comprender textos lógicos, editoriales, documentos jurídicos/técnicos y conferencias a velocidad natural; sintetizar múltiples fuentes y negociar con precisión.',
    grammarPillars: [
      {
        code: 'N1.01–N1.15',
        titleEs: 'Gramática clásica fosilizada en el japonés culto (〜ざる・〜ごとし・〜べし・〜なり)',
        examplesJp: 'こんきょ (根拠) なき うわさ に まどわされる べからず',
        explanationEs:
          'Construcciones de origen clásico presentes en editoriales, leyes, literatura moderna y discursos solemnes.'
      },
      {
        code: 'N1.16–N1.30',
        titleEs: 'Exclusión enfática, grado extremo y límite (〜はおろか・〜に堪えない・〜極まりない)',
        examplesJp: 'だきょう (妥協) は おろか、はなしあい すら こばまれた',
        explanationEs:
          'Expresar juicios de alto impacto retórico, evaluación formal y gradación argumentativa.'
      },
      {
        code: 'N1.31–N1.42',
        titleEs: 'Condicionales restrictivos, suficiencia y correlaciones formales (〜をもって・〜たりとも・〜ならではの)',
        examplesJp: 'ほんじつ を もって、うけつけ を しめきらせて いただきます',
        explanationEs:
          'Fórmulas protocolarias de comunicados oficiales, cierres de contratos y ponencias.'
      },
      {
        code: 'N1.43–N1.52',
        titleEs: 'Arquitectura del discurso, presuposición, matiz pragmático y mediación',
        examplesJp: '〜と あって ／ 〜て しかるべき だ ／ 〜に そくして',
        explanationEs:
          'Hilar argumentos complejos, refutar con cortesía diplomática y adaptar un documento técnico a cualquier público.'
      }
    ],
    situationalUnits: [
      {
        code: 'N1.1',
        titleEs: 'Matices pragmáticos, cortesía diplomática e intención implícita',
        scopeEs: 'Comunicación indirecta, desacuerdo elegante, reservas y lectura entre líneas.',
        outcomeEs: 'Captar lo no dicho explícitamente y responder con precisión diplomática.'
      },
      {
        code: 'N1.2',
        titleEs: 'Negociación directiva, liderazgo y gestión de crisis',
        scopeEs: 'Debates rápidos, defensa de presupuestos, objeciones y toma de decisiones.',
        outcomeEs: 'Liderar una negociación compleja y cerrar acuerdos sin ambigüedades.'
      },
      {
        code: 'N1.3',
        titleEs: 'Documentos normativos, políticas institucionales y pliegos',
        scopeEs: 'Estatutos, normativas públicas, exenciones de responsabilidad y auditorías.',
        outcomeEs: 'Analizar implicaciones prácticas y legales de un texto normativo.'
      },
      {
        code: 'N1.4',
        titleEs: 'Editoriales de prensa, ensayos críticos y reconstrucción de tesis',
        scopeEs: 'Columnas de opinión, ensayos filosóficos/sociales, sesgos y contraargumentos.',
        outcomeEs: 'Desglosar la estructura lógica de un ensayo complejo y evaluar sus pruebas.'
      },
      {
        code: 'N1.5',
        titleEs: 'Mediación de conflictos, responsabilidad institucional y disculpas públicas',
        scopeEs: 'Comunicados oficiales, restauración de confianza y gestión de tensiones.',
        outcomeEs: 'Redactar y pronunciar una respuesta institucional rigurosa y empática.'
      },
      {
        code: 'N1.6',
        titleEs: 'Debates socioeconómicos multi-perspectiva',
        scopeEs: 'Transición demográfica, ética tecnológica, sostenibilidad y políticas públicas.',
        outcomeEs: 'Sintetizar posturas contrapuestas con justicia y formular una tesis propia.'
      },
      {
        code: 'N1.7',
        titleEs: 'Divulgación y traducción intralingüística entre expertos y público general',
        scopeEs: 'Reformulación de informes técnicos o médicos a lenguaje accesible sin perder rigor.',
        outcomeEs: 'Explicar conceptos densos a interlocutores de distinto perfil técnico.'
      },
      {
        code: 'N1.8',
        titleEs: 'Actuación autónoma integral e investigación con fuentes originales',
        scopeEs: 'Proyecto completo con contraste de fuentes japonesas, negociación y memoria escrita.',
        outcomeEs: 'Desenvolverse con autonomía plena en entornos profesionales y académicos de Japón.'
      }
    ]
  }
};


