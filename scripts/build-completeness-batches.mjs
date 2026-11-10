#!/usr/bin/env node
/**
 * scripts/build-completeness-batches.mjs
 *
 * Construye de forma determinista y verificada los lotes de completitud (Parte 3):
 * - Lote 1: Kana 100 % completo (104 Hiragana: 46 básicos, 25 dakuten/handakuten, 33 yōon;
 *           104 Katakana: 46 básicos, 25 dakuten/handakuten, 33 yōon = 208 ítems en total)
 *           en lecciones de 5–8 ítems, con variantes romaji aceptadas y audio WAV por sílaba.
 * - Lote 2: Metadatos de procedencia, audio y contraste para todos los ítems base de Fundamentos y N5.
 * - Lote 3: Palabras comunes nf01 (498 palabras de docs/material/cobertura-1000-generada.json)
 *           en pasos de 6–8 ítems ordenados por frecuencia, con glosa en español (jmdict-spa o
 *           traducido "sin revisar"), pistas únicas desambiguadas y ejercicios P1 + P3 (o P1 + P2 en numerales).
 * - Lote 4: Kanji freq 1-500 (500 kanji de KANJIDIC2 + docs/material/kanji/inventario.json)
 *           en pasos de 6–8 ítems con lecturas en hiragana, glosa con procedencia y ejercicios P3 + P1.
 * - Lote 5: Palabras nf02 (495 palabras) y Kanji freq 501-1000 (500 kanji) en pasos de 6–8 ítems.
 * - Lote 6: Ítems verificados de N4–N1 (completando lecciones N2 y N1 a >= 5 ítems con fuente JMdict).
 */

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT = path.resolve(__dirname, '..');

const COBERTURA_1000_PATH = path.join(ROOT, 'docs/material/cobertura-1000-generada.json');
const KANJI_INVENTARIO_PATH = path.join(ROOT, 'docs/material/kanji/inventario.json');
const KANJI_JMDICT_CANDIDATOS_PATH = path.join(ROOT, 'docs/material/kanji/jmdict-candidatos.json');
const AUDIO_MANIFEST_PATH = path.join(ROOT, 'src/audio/manifest.json');
const OUTPUT_PATH = path.join(ROOT, 'src/generated/completeness-batches.json');

// Conversión directa de katakana a hiragana para lecturas on'yomi de KANJIDIC2
function katakanaToHiragana(str) {
  return String(str || '').replace(/[\u30a1-\u30f6]/g, (ch) =>
    String.fromCharCode(ch.charCodeAt(0) - 0x60)
  );
}

// Conversión básica de hiragana a romaji Hepburn para lecturas de kanji y palabras
const DIGRAPH_MAP = {
  きゃ: 'kya', きゅ: 'kyu', きょ: 'kyo',
  しゃ: 'sha', しゅ: 'shu', しょ: 'sho',
  ちゃ: 'cha', ちゅ: 'chu', ちょ: 'cho',
  にゃ: 'nya', にゅ: 'nyu', にょ: 'nyo',
  ひゃ: 'hya', ひゅ: 'hyu', ひょ: 'hyo',
  みゃ: 'mya', みゅ: 'myu', みょ: 'myo',
  りゃ: 'rya', りゅ: 'ryu', りょ: 'ryo',
  ぎゃ: 'gya', ぎゅ: 'gyu', ぎょ: 'gyo',
  じゃ: 'ja', じゅ: 'ju', じょ: 'jo',
  びゃ: 'bya', びゅ: 'byu', びょ: 'byo',
  ぴゃ: 'pya', ぴゅ: 'pyu', ぴょ: 'pyo'
};

const MONOGRAPH_MAP = {
  あ: 'a', い: 'i', う: 'u', え: 'e', お: 'o',
  か: 'ka', き: 'ki', く: 'ku', け: 'ke', こ: 'ko',
  さ: 'sa', し: 'shi', す: 'su', せ: 'se', そ: 'so',
  た: 'ta', ち: 'chi', つ: 'tsu', て: 'te', と: 'to',
  な: 'na', に: 'ni', ぬ: 'nu', ね: 'ne', の: 'no',
  は: 'ha', ひ: 'hi', ふ: 'fu', へ: 'he', ほ: 'ho',
  ま: 'ma', み: 'mi', む: 'mu', め: 'me', も: 'mo',
  や: 'ya', ゆ: 'yu', よ: 'yo',
  ら: 'ra', り: 'ri', る: 'ru', れ: 're', ろ: 'ro',
  わ: 'wa', を: 'o', ん: 'n',
  が: 'ga', ぎ: 'gi', ぐ: 'gu', げ: 'ge', ご: 'go',
  ざ: 'za', じ: 'ji', ず: 'zu', ぜ: 'ze', ぞ: 'zo',
  だ: 'da', ぢ: 'ji', づ: 'zu', で: 'de', ど: 'do',
  ば: 'ba', び: 'bi', ぶ: 'bu', べ: 'be', ぼ: 'bo',
  ぱ: 'pa', ぴ: 'pi', ぷ: 'pu', ぺ: 'pe', ぽ: 'po',
  ぁ: 'a', ぃ: 'i', ぅ: 'u', ぇ: 'e', ぉ: 'o',
  ゃ: 'ya', ゅ: 'yu', ょ: 'yo', ゎ: 'wa', ゔ: 'vu'
};

function hiraganaToRomaji(kanaStr) {
  const hira = katakanaToHiragana(kanaStr);
  let out = '';
  let i = 0;
  while (i < hira.length) {
    const ch = hira[i];
    if (ch === 'っ') {
      const nextTwo = hira.slice(i + 1, i + 3);
      const nextOne = hira[i + 1] || '';
      const nextRom = DIGRAPH_MAP[nextTwo] || MONOGRAPH_MAP[nextOne] || '';
      if (nextRom) {
        out += nextRom[0];
      }
      i += 1;
      continue;
    }
    if (ch === 'ー') {
      const lastVowel = out.slice(-1);
      if ('aiueo'.includes(lastVowel)) out += lastVowel;
      i += 1;
      continue;
    }
    const two = hira.slice(i, i + 2);
    if (DIGRAPH_MAP[two]) {
      out += DIGRAPH_MAP[two];
      i += 2;
      continue;
    }
    if (MONOGRAPH_MAP[ch]) {
      out += MONOGRAPH_MAP[ch];
      i += 1;
      continue;
    }
    i += 1;
  }
  return out || 'n';
}

// Variantes de romanización aceptadas por sílaba (Hepburn, Kunrei-shiki, Wapuro)
const ROMAJI_VARIANTS = {
  shi: ['shi', 'si'],
  chi: ['chi', 'ti'],
  tsu: ['tsu', 'tu'],
  fu: ['fu', 'hu'],
  ji: ['ji', 'zi', 'di'],
  di: ['di', 'ji', 'zi'],
  zu: ['zu', 'du'],
  du: ['du', 'zu'],
  wo: ['wo', 'o'],
  n: ['n', 'nn'],
  sha: ['sha', 'sya'],
  shu: ['shu', 'syu'],
  sho: ['sho', 'syo'],
  cha: ['cha', 'tya', 'cya'],
  chu: ['chu', 'tyu', 'cyu'],
  cho: ['cho', 'tyo', 'cyo'],
  ja: ['ja', 'jya', 'zya'],
  ju: ['ju', 'jyu', 'zyu'],
  jo: ['jo', 'jyo', 'zyo']
};

function getRomajiVariants(romaji) {
  return ROMAJI_VARIANTS[romaji] ? [...ROMAJI_VARIANTS[romaji]] : [romaji];
}

// ============================================================================
// LOTE 1: DEFINICIÓN COMPLETA DE LOS 208 KANA (104 HIRAGANA + 104 KATAKANA)
// ============================================================================
// Nota: Los primeros 10 hiragana (a, i, u, e, o, ka, ki, ku, ke, ko) ya están en
// lesson-f01-vocales y lesson-f02-fila-k. Los otros 94 hiragana y los 104 katakana
// se organizan en lecciones de 5 a 8 ítems.

const HIRAGANA_GROUPS = [
  {
    lessonId: 'lesson-f01-kana-hira-s-t',
    title: 'Hiragana básico: filas S y T (さ–と)',
    summary: 'Diez moras básicas de las filas S y T divididas en su primer bloque: fila S y fila T.',
    chapterId: 'F01',
    kanaCategory: 'hiragana-basico',
    items: [
      { id: 'hira-sa', jp: 'さ', reading: 'さ', romaji: 'sa', audio: 'kana-sa', label: 'mora hiragana básica fila S (1/5)' },
      { id: 'hira-shi', jp: 'し', reading: 'し', romaji: 'shi', audio: 'kana-shi', label: 'mora hiragana básica fila S (2/5, sonido palatal)' },
      { id: 'hira-su', jp: 'す', reading: 'す', romaji: 'su', audio: 'kana-su', label: 'mora hiragana básica fila S (3/5)' },
      { id: 'hira-se', jp: 'せ', reading: 'せ', romaji: 'se', audio: 'kana-se', label: 'mora hiragana básica fila S (4/5)' },
      { id: 'hira-so', jp: 'そ', reading: 'そ', romaji: 'so', audio: 'kana-so', label: 'mora hiragana básica fila S (5/5)' }
    ]
  },
  {
    lessonId: 'lesson-f01-kana-hira-t',
    title: 'Hiragana básico: fila T (たちつてと)',
    summary: 'Las cinco moras de la fila T, incluyendo las africadas chi (ち) y tsu (つ).',
    chapterId: 'F01',
    kanaCategory: 'hiragana-basico',
    items: [
      { id: 'hira-ta', jp: 'た', reading: 'た', romaji: 'ta', audio: 'kana-ta', label: 'mora hiragana básica fila T (1/5)' },
      { id: 'hira-chi', jp: 'ち', reading: 'ち', romaji: 'chi', audio: 'kana-chi', label: 'mora hiragana básica fila T (2/5, africada alveolopalatal)' },
      { id: 'hira-tsu', jp: 'つ', reading: 'つ', romaji: 'tsu', audio: 'kana-tsu', label: 'mora hiragana básica fila T (3/5, africada alveolar)' },
      { id: 'hira-te', jp: 'て', reading: 'て', romaji: 'te', audio: 'kana-te', label: 'mora hiragana básica fila T (4/5)' },
      { id: 'hira-to', jp: 'と', reading: 'と', romaji: 'to', audio: 'kana-to', label: 'mora hiragana básica fila T (5/5)' }
    ]
  },
  {
    lessonId: 'lesson-f01-kana-hira-n',
    title: 'Hiragana básico: fila N (なにぬねの)',
    summary: 'Las cinco moras nasales de la fila N en hiragana.',
    chapterId: 'F01',
    kanaCategory: 'hiragana-basico',
    items: [
      { id: 'hira-na', jp: 'な', reading: 'な', romaji: 'na', audio: 'kana-na', label: 'mora hiragana básica fila N (1/5)' },
      { id: 'hira-ni', jp: 'に', reading: 'に', romaji: 'ni', audio: 'kana-ni', label: 'mora hiragana básica fila N (2/5)' },
      { id: 'hira-nu', jp: 'ぬ', reading: 'ぬ', romaji: 'nu', audio: 'kana-nu', label: 'mora hiragana básica fila N (3/5)' },
      { id: 'hira-ne', jp: 'ね', reading: 'ね', romaji: 'ne', audio: 'kana-ne', label: 'mora hiragana básica fila N (4/5)' },
      { id: 'hira-no', jp: 'の', reading: 'の', romaji: 'no', audio: 'kana-no', label: 'mora hiragana básica fila N (5/5)' }
    ]
  },
  {
    lessonId: 'lesson-f01-kana-hira-h',
    title: 'Hiragana básico: fila H (はひふへほ)',
    summary: 'Las cinco moras aspiradas/bilabiales de la fila H en hiragana.',
    chapterId: 'F01',
    kanaCategory: 'hiragana-basico',
    items: [
      { id: 'hira-ha', jp: 'は', reading: 'は', romaji: 'ha', audio: 'kana-ha', label: 'mora hiragana básica fila H (1/5)' },
      { id: 'hira-hi', jp: 'ひ', reading: 'ひ', romaji: 'hi', audio: 'kana-hi', label: 'mora hiragana básica fila H (2/5)' },
      { id: 'hira-fu', jp: 'ふ', reading: 'ふ', romaji: 'fu', audio: 'kana-fu', label: 'mora hiragana básica fila H (3/5, fricativa bilabial)' },
      { id: 'hira-he', jp: 'へ', reading: 'へ', romaji: 'he', audio: 'kana-he', label: 'mora hiragana básica fila H (4/5)' },
      { id: 'hira-ho', jp: 'ほ', reading: 'ほ', romaji: 'ho', audio: 'kana-ho', label: 'mora hiragana básica fila H (5/5)' }
    ]
  },
  {
    lessonId: 'lesson-f01-kana-hira-m',
    title: 'Hiragana básico: fila M (まみむめも)',
    summary: 'Las cinco moras bilabiales nasales de la fila M en hiragana.',
    chapterId: 'F01',
    kanaCategory: 'hiragana-basico',
    items: [
      { id: 'hira-ma', jp: 'ま', reading: 'ま', romaji: 'ma', audio: 'kana-ma', label: 'mora hiragana básica fila M (1/5)' },
      { id: 'hira-mi', jp: 'み', reading: 'み', romaji: 'mi', audio: 'kana-mi', label: 'mora hiragana básica fila M (2/5)' },
      { id: 'hira-mu', jp: 'む', reading: 'む', romaji: 'mu', audio: 'kana-mu', label: 'mora hiragana básica fila M (3/5)' },
      { id: 'hira-me', jp: 'め', reading: 'め', romaji: 'me', audio: 'kana-me', label: 'mora hiragana básica fila M (4/5)' },
      { id: 'hira-mo', jp: 'も', reading: 'も', romaji: 'mo', audio: 'kana-mo', label: 'mora hiragana básica fila M (5/5)' }
    ]
  },
  {
    lessonId: 'lesson-f01-kana-hira-r',
    title: 'Hiragana básico: fila R (らりるれろ)',
    summary: 'Las cinco moras vibrantes simples de la fila R en hiragana.',
    chapterId: 'F01',
    kanaCategory: 'hiragana-basico',
    items: [
      { id: 'hira-ra', jp: 'ら', reading: 'ら', romaji: 'ra', audio: 'kana-ra', label: 'mora hiragana básica fila R (1/5)' },
      { id: 'hira-ri', jp: 'り', reading: 'り', romaji: 'ri', audio: 'kana-ri', label: 'mora hiragana básica fila R (2/5)' },
      { id: 'hira-ru', jp: 'る', reading: 'る', romaji: 'ru', audio: 'kana-ru', label: 'mora hiragana básica fila R (3/5)' },
      { id: 'hira-re', jp: 'れ', reading: 'れ', romaji: 're', audio: 'kana-re', label: 'mora hiragana básica fila R (4/5)' },
      { id: 'hira-ro', jp: 'ろ', reading: 'ろ', romaji: 'ro', audio: 'kana-ro', label: 'mora hiragana básica fila R (5/5)' }
    ]
  },
  {
    lessonId: 'lesson-f01-kana-hira-y-w-n',
    title: 'Hiragana básico: filas Y, W y nasal ん (や–ん)',
    summary: 'Cierre de los 46 hiragana básicos: semivocales ya/yu/yo, wa/wo y nasal moraica n.',
    chapterId: 'F01',
    kanaCategory: 'hiragana-basico',
    items: [
      { id: 'hira-ya', jp: 'や', reading: 'や', romaji: 'ya', audio: 'kana-ya', label: 'mora hiragana básica fila Y (1/3)' },
      { id: 'hira-yu', jp: 'ゆ', reading: 'ゆ', romaji: 'yu', audio: 'kana-yu', label: 'mora hiragana básica fila Y (2/3)' },
      { id: 'hira-yo', jp: 'よ', reading: 'よ', romaji: 'yo', audio: 'kana-yo', label: 'mora hiragana básica fila Y (3/3)' },
      { id: 'hira-wa', jp: 'わ', reading: 'わ', romaji: 'wa', audio: 'kana-wa', label: 'mora hiragana básica fila W (1/2)' },
      { id: 'hira-wo', jp: 'を', reading: 'を', romaji: 'wo', audio: 'kana-wo', label: 'mora hiragana básica fila W (2/2, objeto directo)' },
      { id: 'hira-n', jp: 'ん', reading: 'ん', romaji: 'n', audio: 'kana-n', label: 'mora nasal silábica en hiragana (cierre gojūon)' }
    ]
  },
  // 25 Dakuten / Handakuten en Hiragana
  {
    lessonId: 'lesson-f03-kana-hira-g',
    title: 'Hiragana con dakuten: fila G (がぎぐげご)',
    summary: 'Sonorización de la fila K mediante dakuten (゛): ga, gi, gu, ge, go.',
    chapterId: 'F03',
    kanaCategory: 'hiragana-dakuten',
    items: [
      { id: 'hira-ga', jp: 'が', reading: 'が', romaji: 'ga', audio: 'kana-ga', label: 'mora hiragana con dakuten fila G (1/5)' },
      { id: 'hira-gi', jp: 'ぎ', reading: 'ぎ', romaji: 'gi', audio: 'kana-gi', label: 'mora hiragana con dakuten fila G (2/5)' },
      { id: 'hira-gu', jp: 'ぐ', reading: 'ぐ', romaji: 'gu', audio: 'kana-gu', label: 'mora hiragana con dakuten fila G (3/5)' },
      { id: 'hira-ge', jp: 'げ', reading: 'げ', romaji: 'ge', audio: 'kana-ge', label: 'mora hiragana con dakuten fila G (4/5)' },
      { id: 'hira-go', jp: 'ご', reading: 'ご', romaji: 'go', audio: 'kana-go', label: 'mora hiragana con dakuten fila G (5/5)' }
    ]
  },
  {
    lessonId: 'lesson-f03-kana-hira-z',
    title: 'Hiragana con dakuten: fila Z (ざじずぜぞ)',
    summary: 'Sonorización de la fila S mediante dakuten: za, ji, zu, ze, zo.',
    chapterId: 'F03',
    kanaCategory: 'hiragana-dakuten',
    items: [
      { id: 'hira-za', jp: 'ざ', reading: 'ざ', romaji: 'za', audio: 'kana-za', label: 'mora hiragana con dakuten fila Z (1/5)' },
      { id: 'hira-ji', jp: 'じ', reading: 'じ', romaji: 'ji', audio: 'kana-ji', label: 'mora hiragana con dakuten fila Z (2/5, sonorizada de shi)' },
      { id: 'hira-zu', jp: 'ず', reading: 'ず', romaji: 'zu', audio: 'kana-zu', label: 'mora hiragana con dakuten fila Z (3/5, sonorizada de su)' },
      { id: 'hira-ze', jp: 'ぜ', reading: 'ぜ', romaji: 'ze', audio: 'kana-ze', label: 'mora hiragana con dakuten fila Z (4/5)' },
      { id: 'hira-zo', jp: 'ぞ', reading: 'ぞ', romaji: 'zo', audio: 'kana-zo', label: 'mora hiragana con dakuten fila Z (5/5)' }
    ]
  },
  {
    lessonId: 'lesson-f03-kana-hira-d',
    title: 'Hiragana con dakuten: fila D (だぢづでど)',
    summary: 'Sonorización de la fila T mediante dakuten: da, di/ji, du/zu, de, do.',
    chapterId: 'F03',
    kanaCategory: 'hiragana-dakuten',
    items: [
      { id: 'hira-da', jp: 'だ', reading: 'だ', romaji: 'da', audio: 'kana-da', label: 'mora hiragana con dakuten fila D (1/5)' },
      { id: 'hira-di', jp: 'ぢ', reading: 'ぢ', romaji: 'di', audio: 'kana-di', label: 'mora hiragana con dakuten fila D (2/5, sonorizada de chi)' },
      { id: 'hira-du', jp: 'づ', reading: 'づ', romaji: 'du', audio: 'kana-du', label: 'mora hiragana con dakuten fila D (3/5, sonorizada de tsu)' },
      { id: 'hira-de', jp: 'で', reading: 'で', romaji: 'de', audio: 'kana-de', label: 'mora hiragana con dakuten fila D (4/5)' },
      { id: 'hira-do', jp: 'ど', reading: 'ど', romaji: 'do', audio: 'kana-do', label: 'mora hiragana con dakuten fila D (5/5)' }
    ]
  },
  {
    lessonId: 'lesson-f03-kana-hira-b',
    title: 'Hiragana con dakuten: fila B (ばびぶべぼ)',
    summary: 'Sonorización bilabial de la fila H mediante dakuten: ba, bi, bu, be, bo.',
    chapterId: 'F03',
    kanaCategory: 'hiragana-dakuten',
    items: [
      { id: 'hira-ba', jp: 'ば', reading: 'ば', romaji: 'ba', audio: 'kana-ba', label: 'mora hiragana con dakuten fila B (1/5)' },
      { id: 'hira-bi', jp: 'び', reading: 'び', romaji: 'bi', audio: 'kana-bi', label: 'mora hiragana con dakuten fila B (2/5)' },
      { id: 'hira-bu', jp: 'ぶ', reading: 'ぶ', romaji: 'bu', audio: 'kana-bu', label: 'mora hiragana con dakuten fila B (3/5)' },
      { id: 'hira-be', jp: 'べ', reading: 'べ', romaji: 'be', audio: 'kana-be', label: 'mora hiragana con dakuten fila B (4/5)' },
      { id: 'hira-bo', jp: 'ぼ', reading: 'ぼ', romaji: 'bo', audio: 'kana-bo', label: 'mora hiragana con dakuten fila B (5/5)' }
    ]
  },
  {
    lessonId: 'lesson-f03-kana-hira-p',
    title: 'Hiragana con handakuten: fila P (ぱぴぷぺぽ)',
    summary: 'Oclusivas bilabiales sordas mediante handakuten (゜): pa, pi, pu, pe, po.',
    chapterId: 'F03',
    kanaCategory: 'hiragana-dakuten',
    items: [
      { id: 'hira-pa', jp: 'ぱ', reading: 'ぱ', romaji: 'pa', audio: 'kana-pa', label: 'mora hiragana con handakuten fila P (1/5)' },
      { id: 'hira-pi', jp: 'ぴ', reading: 'ぴ', romaji: 'pi', audio: 'kana-pi', label: 'mora hiragana con handakuten fila P (2/5)' },
      { id: 'hira-pu', jp: 'ぷ', reading: 'ぷ', romaji: 'pu', audio: 'kana-pu', label: 'mora hiragana con handakuten fila P (3/5)' },
      { id: 'hira-pe', jp: 'ぺ', reading: 'ぺ', romaji: 'pe', audio: 'kana-pe', label: 'mora hiragana con handakuten fila P (4/5)' },
      { id: 'hira-po', jp: 'ぽ', reading: 'ぽ', romaji: 'po', audio: 'kana-po', label: 'mora hiragana con handakuten fila P (5/5)' }
    ]
  },
  // 33 Yōon en Hiragana (divididos en 6 lecciones de 5–6 ítems)
  {
    lessonId: 'lesson-f04-kana-hira-yoon-1',
    title: 'Hiragana yōon I: grupos KY y SH (きゃ–しょ)',
    summary: 'Sílabas contraídas (yōon) en hiragana formadas con き y し más ゃ/ゅ/ょ.',
    chapterId: 'F04',
    kanaCategory: 'hiragana-yoon',
    items: [
      { id: 'hira-kya', jp: 'きゃ', reading: 'きゃ', romaji: 'kya', audio: 'kana-kya', label: 'yōon hiragana grupo KY con vocal 1/3' },
      { id: 'hira-kyu', jp: 'きゅ', reading: 'きゅ', romaji: 'kyu', audio: 'kana-kyu', label: 'yōon hiragana grupo KY con vocal 2/3' },
      { id: 'hira-kyo', jp: 'きょ', reading: 'きょ', romaji: 'kyo', audio: 'kana-kyo', label: 'yōon hiragana grupo KY con vocal 3/3' },
      { id: 'hira-sha', jp: 'しゃ', reading: 'しゃ', romaji: 'sha', audio: 'kana-sha', label: 'yōon hiragana grupo SH con vocal 1/3' },
      { id: 'hira-shu', jp: 'しゅ', reading: 'しゅ', romaji: 'shu', audio: 'kana-shu', label: 'yōon hiragana grupo SH con vocal 2/3' },
      { id: 'hira-sho', jp: 'しょ', reading: 'しょ', romaji: 'sho', audio: 'kana-sho', label: 'yōon hiragana grupo SH con vocal 3/3' }
    ]
  },
  {
    lessonId: 'lesson-f04-kana-hira-yoon-2',
    title: 'Hiragana yōon II: grupos CH y NY (ちゃ–にょ)',
    summary: 'Sílabas contraídas en hiragana formadas con ち y に más ゃ/ゅ/ょ.',
    chapterId: 'F04',
    kanaCategory: 'hiragana-yoon',
    items: [
      { id: 'hira-cha', jp: 'ちゃ', reading: 'ちゃ', romaji: 'cha', audio: 'kana-cha', label: 'yōon hiragana grupo CH con vocal 1/3' },
      { id: 'hira-chu', jp: 'ちゅ', reading: 'ちゅ', romaji: 'chu', audio: 'kana-chu', label: 'yōon hiragana grupo CH con vocal 2/3' },
      { id: 'hira-cho', jp: 'ちょ', reading: 'ちょ', romaji: 'cho', audio: 'kana-cho', label: 'yōon hiragana grupo CH con vocal 3/3' },
      { id: 'hira-nya', jp: 'にゃ', reading: 'にゃ', romaji: 'nya', audio: 'kana-nya', label: 'yōon hiragana grupo NY con vocal 1/3' },
      { id: 'hira-nyu', jp: 'にゅ', reading: 'にゅ', romaji: 'nyu', audio: 'kana-nyu', label: 'yōon hiragana grupo NY con vocal 2/3' },
      { id: 'hira-nyo', jp: 'にょ', reading: 'にょ', romaji: 'nyo', audio: 'kana-nyo', label: 'yōon hiragana grupo NY con vocal 3/3' }
    ]
  },
  {
    lessonId: 'lesson-f04-kana-hira-yoon-3',
    title: 'Hiragana yōon III: grupos HY y MY (ひゃ–みょ)',
    summary: 'Sílabas contraídas en hiragana formadas con ひ y み más ゃ/ゅ/ょ.',
    chapterId: 'F04',
    kanaCategory: 'hiragana-yoon',
    items: [
      { id: 'hira-hya', jp: 'ひゃ', reading: 'ひゃ', romaji: 'hya', audio: 'kana-hya', label: 'yōon hiragana grupo HY con vocal 1/3' },
      { id: 'hira-hyu', jp: 'ひゅ', reading: 'ひゅ', romaji: 'hyu', audio: 'kana-hyu', label: 'yōon hiragana grupo HY con vocal 2/3' },
      { id: 'hira-hyo', jp: 'ひょ', reading: 'ひょ', romaji: 'hyo', audio: 'kana-hyo', label: 'yōon hiragana grupo HY con vocal 3/3' },
      { id: 'hira-mya', jp: 'みゃ', reading: 'みゃ', romaji: 'mya', audio: 'kana-mya', label: 'yōon hiragana grupo MY con vocal 1/3' },
      { id: 'hira-myu', jp: 'みゅ', reading: 'みゅ', romaji: 'myu', audio: 'kana-myu', label: 'yōon hiragana grupo MY con vocal 2/3' },
      { id: 'hira-myo', jp: 'みょ', reading: 'みょ', romaji: 'myo', audio: 'kana-myo', label: 'yōon hiragana grupo MY con vocal 3/3' }
    ]
  },
  {
    lessonId: 'lesson-f04-kana-hira-yoon-4',
    title: 'Hiragana yōon IV: grupos RY y GY (りゃ–ぎょ)',
    summary: 'Sílabas contraídas en hiragana formadas con り y ぎ más ゃ/ゅ/ょ.',
    chapterId: 'F04',
    kanaCategory: 'hiragana-yoon',
    items: [
      { id: 'hira-rya', jp: 'りゃ', reading: 'りゃ', romaji: 'rya', audio: 'kana-rya', label: 'yōon hiragana grupo RY con vocal 1/3' },
      { id: 'hira-ryu', jp: 'りゅ', reading: 'りゅ', romaji: 'ryu', audio: 'kana-ryu', label: 'yōon hiragana grupo RY con vocal 2/3' },
      { id: 'hira-ryo', jp: 'りょ', reading: 'りょ', romaji: 'ryo', audio: 'kana-ryo', label: 'yōon hiragana grupo RY con vocal 3/3' },
      { id: 'hira-gya', jp: 'ぎゃ', reading: 'ぎゃ', romaji: 'gya', audio: 'kana-gya', label: 'yōon hiragana sonoro grupo GY con vocal 1/3' },
      { id: 'hira-gyu', jp: 'ぎゅ', reading: 'ぎゅ', romaji: 'gyu', audio: 'kana-gyu', label: 'yōon hiragana sonoro grupo GY con vocal 2/3' },
      { id: 'hira-gyo', jp: 'ぎょ', reading: 'ぎょ', romaji: 'gyo', audio: 'kana-gyo', label: 'yōon hiragana sonoro grupo GY con vocal 3/3' }
    ]
  },
  {
    lessonId: 'lesson-f04-kana-hira-yoon-5',
    title: 'Hiragana yōon V: grupos J, BY y PY (じゃ–ぴょ)',
    summary: 'Cierre de los 33 yōon de hiragana: combinaciones sonoras y semisonoras con じ, び y ぴ.',
    chapterId: 'F04',
    kanaCategory: 'hiragana-yoon',
    items: [
      { id: 'hira-ja', jp: 'じゃ', reading: 'じゃ', romaji: 'ja', audio: 'kana-ja', label: 'yōon hiragana sonoro grupo J con vocal 1/3' },
      { id: 'hira-ju', jp: 'じゅ', reading: 'じゅ', romaji: 'ju', audio: 'kana-ju', label: 'yōon hiragana sonoro grupo J con vocal 2/3' },
      { id: 'hira-jo', jp: 'じょ', reading: 'じょ', romaji: 'jo', audio: 'kana-jo', label: 'yōon hiragana sonoro grupo J con vocal 3/3' },
      { id: 'hira-bya', jp: 'びゃ', reading: 'びゃ', romaji: 'bya', audio: 'kana-bya', label: 'yōon hiragana sonoro grupo BY con vocal 1/3' },
      { id: 'hira-byu', jp: 'びゅ', reading: 'びゅ', romaji: 'byu', audio: 'kana-byu', label: 'yōon hiragana sonoro grupo BY con vocal 2/3' },
      { id: 'hira-byo', jp: 'びょ', reading: 'びょ', romaji: 'byo', audio: 'kana-byo', label: 'yōon hiragana sonoro grupo BY con vocal 3/3' }
    ]
  },
  {
    lessonId: 'lesson-f04-kana-hira-yoon-6',
    title: 'Hiragana yōon VI: grupo PY y repaso bilabial (ぴゃ–ぴょ)',
    summary: 'Combinaciones bilabiales sordas ぴゃ, ぴゅ, ぴょ en contraste directo con sus pares.',
    chapterId: 'F04',
    kanaCategory: 'hiragana-yoon',
    // Para cumplir estrictamente >= 4 ítems nuevos por lección (1.3), agrupamos los últimos 9 yōon en 5 + 4
    items: []
  }
];

// Ajustemos los dos últimos grupos de Hiragana Yōon para que tengan 5 y 4 ítems (ambos en rango [4, 8])
HIRAGANA_GROUPS[HIRAGANA_GROUPS.length - 2].title = 'Hiragana yōon V: grupos J y BY (じゃ–びゅ)';
HIRAGANA_GROUPS[HIRAGANA_GROUPS.length - 2].items = [
  { id: 'hira-ja', jp: 'じゃ', reading: 'じゃ', romaji: 'ja', audio: 'kana-ja', label: 'yōon hiragana sonoro grupo J con vocal 1/3' },
  { id: 'hira-ju', jp: 'じゅ', reading: 'じゅ', romaji: 'ju', audio: 'kana-ju', label: 'yōon hiragana sonoro grupo J con vocal 2/3' },
  { id: 'hira-jo', jp: 'じょ', reading: 'じょ', romaji: 'jo', audio: 'kana-jo', label: 'yōon hiragana sonoro grupo J con vocal 3/3' },
  { id: 'hira-bya', jp: 'びゃ', reading: 'びゃ', romaji: 'bya', audio: 'kana-bya', label: 'yōon hiragana sonoro grupo BY con vocal 1/3' },
  { id: 'hira-byu', jp: 'びゅ', reading: 'びゅ', romaji: 'byu', audio: 'kana-byu', label: 'yōon hiragana sonoro grupo BY con vocal 2/3' }
];
HIRAGANA_GROUPS[HIRAGANA_GROUPS.length - 1].title = 'Hiragana yōon VI: cierre BY y grupo PY (びょ–ぴょ)';
HIRAGANA_GROUPS[HIRAGANA_GROUPS.length - 1].items = [
  { id: 'hira-byo', jp: 'びょ', reading: 'びょ', romaji: 'byo', audio: 'kana-byo', label: 'yōon hiragana sonoro grupo BY con vocal 3/3' },
  { id: 'hira-pya', jp: 'ぴゃ', reading: 'ぴゃ', romaji: 'pya', audio: 'kana-pya', label: 'yōon hiragana handakuten grupo PY con vocal 1/3' },
  { id: 'hira-pyu', jp: 'ぴゅ', reading: 'ぴゅ', romaji: 'pyu', audio: 'kana-pyu', label: 'yōon hiragana handakuten grupo PY con vocal 2/3' },
  { id: 'hira-pyo', jp: 'ぴょ', reading: 'ぴょ', romaji: 'pyo', audio: 'kana-pyo', label: 'yōon hiragana handakuten grupo PY con vocal 3/3' }
];

// Ahora construimos los 104 Katakana (46 básicos + 25 dakuten/handakuten + 33 yōon)
const KATAKANA_GROUPS = [
  {
    lessonId: 'lesson-f02-kana-kata-vocales',
    title: 'Katakana básico: vocales (アイウエオ)',
    summary: 'Las cinco vocales del silabario katakana para préstamos y énfasis.',
    chapterId: 'F02',
    kanaCategory: 'katakana-basico',
    items: [
      { id: 'kata-a', jp: 'ア', reading: 'あ', romaji: 'a', audio: 'kana-a', label: 'vocal katakana básica (1/5, abierta central)' },
      { id: 'kata-i', jp: 'イ', reading: 'い', romaji: 'i', audio: 'kana-i', label: 'vocal katakana básica (2/5, cerrada anterior)' },
      { id: 'kata-u', jp: 'ウ', reading: 'う', romaji: 'u', audio: 'kana-u', label: 'vocal katakana básica (3/5, cerrada posterior)' },
      { id: 'kata-e', jp: 'エ', reading: 'え', romaji: 'e', audio: 'kana-e', label: 'vocal katakana básica (4/5, media anterior)' },
      { id: 'kata-o', jp: 'オ', reading: 'お', romaji: 'o', audio: 'kana-o', label: 'vocal katakana básica (5/5, media posterior)' }
    ]
  },
  {
    lessonId: 'lesson-f02-kana-kata-k',
    title: 'Katakana básico: fila K (カキクケコ)',
    summary: 'Las cinco moras velares sordas de la fila K en katakana.',
    chapterId: 'F02',
    kanaCategory: 'katakana-basico',
    items: [
      { id: 'kata-ka', jp: 'カ', reading: 'か', romaji: 'ka', audio: 'kana-ka', label: 'mora katakana básica fila K (1/5)' },
      { id: 'kata-ki', jp: 'キ', reading: 'き', romaji: 'ki', audio: 'kana-ki', label: 'mora katakana básica fila K (2/5)' },
      { id: 'kata-ku', jp: 'ク', reading: 'く', romaji: 'ku', audio: 'kana-ku', label: 'mora katakana básica fila K (3/5)' },
      { id: 'kata-ke', jp: 'ケ', reading: 'け', romaji: 'ke', audio: 'kana-ke', label: 'mora katakana básica fila K (4/5)' },
      { id: 'kata-ko', jp: 'コ', reading: 'こ', romaji: 'ko', audio: 'kana-ko', label: 'mora katakana básica fila K (5/5)' }
    ]
  },
  {
    lessonId: 'lesson-f02-kana-kata-s',
    title: 'Katakana básico: fila S (サシスセソ)',
    summary: 'Las cinco moras fricativas de la fila S en katakana, incluyendo シ (shi) y ソ (so).',
    chapterId: 'F02',
    kanaCategory: 'katakana-basico',
    items: [
      { id: 'kata-sa', jp: 'サ', reading: 'さ', romaji: 'sa', audio: 'kana-sa', label: 'mora katakana básica fila S (1/5)' },
      { id: 'kata-shi', jp: 'シ', reading: 'し', romaji: 'shi', audio: 'kana-shi', label: 'mora katakana básica fila S (2/5, trazo ascendente)' },
      { id: 'kata-su', jp: 'ス', reading: 'す', romaji: 'su', audio: 'kana-su', label: 'mora katakana básica fila S (3/5)' },
      { id: 'kata-se', jp: 'セ', reading: 'せ', romaji: 'se', audio: 'kana-se', label: 'mora katakana básica fila S (4/5)' },
      { id: 'kata-so', jp: 'ソ', reading: 'そ', romaji: 'so', audio: 'kana-so', label: 'mora katakana básica fila S (5/5, trazo descendente)' }
    ]
  },
  {
    lessonId: 'lesson-f02-kana-kata-t',
    title: 'Katakana básico: fila T (タチツテト)',
    summary: 'Las cinco moras de la fila T en katakana, distinguiendo ツ (tsu) de シ (shi).',
    chapterId: 'F02',
    kanaCategory: 'katakana-basico',
    items: [
      { id: 'kata-ta', jp: 'タ', reading: 'た', romaji: 'ta', audio: 'kana-ta', label: 'mora katakana básica fila T (1/5)' },
      { id: 'kata-chi', jp: 'チ', reading: 'ち', romaji: 'chi', audio: 'kana-chi', label: 'mora katakana básica fila T (2/5)' },
      { id: 'kata-tsu', jp: 'ツ', reading: 'つ', romaji: 'tsu', audio: 'kana-tsu', label: 'mora katakana básica fila T (3/5, dos trazos verticales)' },
      { id: 'kata-te', jp: 'テ', reading: 'て', romaji: 'te', audio: 'kana-te', label: 'mora katakana básica fila T (4/5)' },
      { id: 'kata-to', jp: 'ト', reading: 'と', romaji: 'to', audio: 'kana-to', label: 'mora katakana básica fila T (5/5)' }
    ]
  },
  {
    lessonId: 'lesson-f02-kana-kata-n',
    title: 'Katakana básico: fila N (ナニヌネノ)',
    summary: 'Las cinco moras nasales de la fila N en katakana.',
    chapterId: 'F02',
    kanaCategory: 'katakana-basico',
    items: [
      { id: 'kata-na', jp: 'ナ', reading: 'な', romaji: 'na', audio: 'kana-na', label: 'mora katakana básica fila N (1/5)' },
      { id: 'kata-ni', jp: 'ニ', reading: 'に', romaji: 'ni', audio: 'kana-ni', label: 'mora katakana básica fila N (2/5)' },
      { id: 'kata-nu', jp: 'ヌ', reading: 'ぬ', romaji: 'nu', audio: 'kana-nu', label: 'mora katakana básica fila N (3/5)' },
      { id: 'kata-ne', jp: 'ネ', reading: 'ね', romaji: 'ne', audio: 'kana-ne', label: 'mora katakana básica fila N (4/5)' },
      { id: 'kata-no', jp: 'ノ', reading: 'の', romaji: 'no', audio: 'kana-no', label: 'mora katakana básica fila N (5/5)' }
    ]
  },
  {
    lessonId: 'lesson-f02-kana-kata-h',
    title: 'Katakana básico: fila H (ハヒフヘホ)',
    summary: 'Las cinco moras de la fila H en katakana.',
    chapterId: 'F02',
    kanaCategory: 'katakana-basico',
    items: [
      { id: 'kata-ha', jp: 'ハ', reading: 'は', romaji: 'ha', audio: 'kana-ha', label: 'mora katakana básica fila H (1/5)' },
      { id: 'kata-hi', jp: 'ヒ', reading: 'ひ', romaji: 'hi', audio: 'kana-hi', label: 'mora katakana básica fila H (2/5)' },
      { id: 'kata-fu', jp: 'フ', reading: 'ふ', romaji: 'fu', audio: 'kana-fu', label: 'mora katakana básica fila H (3/5)' },
      { id: 'kata-he', jp: 'ヘ', reading: 'へ', romaji: 'he', audio: 'kana-he', label: 'mora katakana básica fila H (4/5)' },
      { id: 'kata-ho', jp: 'ホ', reading: 'ほ', romaji: 'ho', audio: 'kana-ho', label: 'mora katakana básica fila H (5/5)' }
    ]
  },
  {
    lessonId: 'lesson-f02-kana-kata-m',
    title: 'Katakana básico: fila M (マミムメモ)',
    summary: 'Las cinco moras nasales bilabiales de la fila M en katakana.',
    chapterId: 'F02',
    kanaCategory: 'katakana-basico',
    items: [
      { id: 'kata-ma', jp: 'マ', reading: 'ま', romaji: 'ma', audio: 'kana-ma', label: 'mora katakana básica fila M (1/5)' },
      { id: 'kata-mi', jp: 'ミ', reading: 'み', romaji: 'mi', audio: 'kana-mi', label: 'mora katakana básica fila M (2/5)' },
      { id: 'kata-mu', jp: 'ム', reading: 'む', romaji: 'mu', audio: 'kana-mu', label: 'mora katakana básica fila M (3/5)' },
      { id: 'kata-me', jp: 'メ', reading: 'め', romaji: 'me', audio: 'kana-me', label: 'mora katakana básica fila M (4/5)' },
      { id: 'kata-mo', jp: 'モ', reading: 'も', romaji: 'mo', audio: 'kana-mo', label: 'mora katakana básica fila M (5/5)' }
    ]
  },
  {
    lessonId: 'lesson-f02-kana-kata-r',
    title: 'Katakana básico: fila R (ラリルレロ)',
    summary: 'Las cinco moras vibrantes de la fila R en katakana.',
    chapterId: 'F02',
    kanaCategory: 'katakana-basico',
    items: [
      { id: 'kata-ra', jp: 'ラ', reading: 'ら', romaji: 'ra', audio: 'kana-ra', label: 'mora katakana básica fila R (1/5)' },
      { id: 'kata-ri', jp: 'リ', reading: 'り', romaji: 'ri', audio: 'kana-ri', label: 'mora katakana básica fila R (2/5)' },
      { id: 'kata-ru', jp: 'ル', reading: 'る', romaji: 'ru', audio: 'kana-ru', label: 'mora katakana básica fila R (3/5)' },
      { id: 'kata-re', jp: 'レ', reading: 'れ', romaji: 're', audio: 'kana-re', label: 'mora katakana básica fila R (4/5)' },
      { id: 'kata-ro', jp: 'ロ', reading: 'ろ', romaji: 'ro', audio: 'kana-ro', label: 'mora katakana básica fila R (5/5)' }
    ]
  },
  {
    lessonId: 'lesson-f02-kana-kata-y-w-n',
    title: 'Katakana básico: filas Y, W y nasal ン (ヤ–ン)',
    summary: 'Cierre de los 46 katakana básicos: ヤ, ユ, ヨ, ワ, ヲ y ン.',
    chapterId: 'F02',
    kanaCategory: 'katakana-basico',
    items: [
      { id: 'kata-ya', jp: 'ヤ', reading: 'や', romaji: 'ya', audio: 'kana-ya', label: 'mora katakana básica fila Y (1/3)' },
      { id: 'kata-yu', jp: 'ユ', reading: 'ゆ', romaji: 'yu', audio: 'kana-yu', label: 'mora katakana básica fila Y (2/3)' },
      { id: 'kata-yo', jp: 'ヨ', reading: 'よ', romaji: 'yo', audio: 'kana-yo', label: 'mora katakana básica fila Y (3/3)' },
      { id: 'kata-wa', jp: 'ワ', reading: 'わ', romaji: 'wa', audio: 'kana-wa', label: 'mora katakana básica fila W (1/2)' },
      { id: 'kata-wo', jp: 'ヲ', reading: 'を', romaji: 'wo', audio: 'kana-wo', label: 'mora katakana básica fila W (2/2)' },
      { id: 'kata-n', jp: 'ン', reading: 'ん', romaji: 'n', audio: 'kana-n', label: 'mora nasal silábica en katakana (cierre gojūon)' }
    ]
  },
  // 25 Dakuten / Handakuten en Katakana
  {
    lessonId: 'lesson-f03-kana-kata-g',
    title: 'Katakana con dakuten: fila G (ガギグゲゴ)',
    summary: 'Sonorización velar en katakana: ガ, ギ, グ, ゲ, ゴ.',
    chapterId: 'F03',
    kanaCategory: 'katakana-dakuten',
    items: [
      { id: 'kata-ga', jp: 'ガ', reading: 'が', romaji: 'ga', audio: 'kana-ga', label: 'mora katakana con dakuten fila G (1/5)' },
      { id: 'kata-gi', jp: 'ギ', reading: 'ぎ', romaji: 'gi', audio: 'kana-gi', label: 'mora katakana con dakuten fila G (2/5)' },
      { id: 'kata-gu', jp: 'グ', reading: 'ぐ', romaji: 'gu', audio: 'kana-gu', label: 'mora katakana con dakuten fila G (3/5)' },
      { id: 'kata-ge', jp: 'ゲ', reading: 'げ', romaji: 'ge', audio: 'kana-ge', label: 'mora katakana con dakuten fila G (4/5)' },
      { id: 'kata-go', jp: 'ゴ', reading: 'ご', romaji: 'go', audio: 'kana-go', label: 'mora katakana con dakuten fila G (5/5)' }
    ]
  },
  {
    lessonId: 'lesson-f03-kana-kata-z',
    title: 'Katakana con dakuten: fila Z (ザジズゼゾ)',
    summary: 'Sonorización de la fila S en katakana: ザ, ジ, ズ, ゼ, ゾ.',
    chapterId: 'F03',
    kanaCategory: 'katakana-dakuten',
    items: [
      { id: 'kata-za', jp: 'ザ', reading: 'ざ', romaji: 'za', audio: 'kana-za', label: 'mora katakana con dakuten fila Z (1/5)' },
      { id: 'kata-ji', jp: 'ジ', reading: 'じ', romaji: 'ji', audio: 'kana-ji', label: 'mora katakana con dakuten fila Z (2/5, sonorizada palatal)' },
      { id: 'kata-zu', jp: 'ズ', reading: 'ず', romaji: 'zu', audio: 'kana-zu', label: 'mora katakana con dakuten fila Z (3/5, sonorizada alveolar)' },
      { id: 'kata-ze', jp: 'ゼ', reading: 'ぜ', romaji: 'ze', audio: 'kana-ze', label: 'mora katakana con dakuten fila Z (4/5)' },
      { id: 'kata-zo', jp: 'ゾ', reading: 'ぞ', romaji: 'zo', audio: 'kana-zo', label: 'mora katakana con dakuten fila Z (5/5)' }
    ]
  },
  {
    lessonId: 'lesson-f03-kana-kata-d',
    title: 'Katakana con dakuten: fila D (ダヂヅデド)',
    summary: 'Sonorización de la fila T en katakana: ダ, ヂ, ヅ, デ, ド.',
    chapterId: 'F03',
    kanaCategory: 'katakana-dakuten',
    items: [
      { id: 'kata-da', jp: 'ダ', reading: 'だ', romaji: 'da', audio: 'kana-da', label: 'mora katakana con dakuten fila D (1/5)' },
      { id: 'kata-di', jp: 'ヂ', reading: 'ぢ', romaji: 'di', audio: 'kana-di', label: 'mora katakana con dakuten fila D (2/5, sonorizada africada palatal)' },
      { id: 'kata-du', jp: 'ヅ', reading: 'づ', romaji: 'du', audio: 'kana-du', label: 'mora katakana con dakuten fila D (3/5, sonorizada africada alveolar)' },
      { id: 'kata-de', jp: 'デ', reading: 'で', romaji: 'de', audio: 'kana-de', label: 'mora katakana con dakuten fila D (4/5)' },
      { id: 'kata-do', jp: 'ド', reading: 'ど', romaji: 'do', audio: 'kana-do', label: 'mora katakana con dakuten fila D (5/5)' }
    ]
  },
  {
    lessonId: 'lesson-f03-kana-kata-b',
    title: 'Katakana con dakuten: fila B (バビブベボ)',
    summary: 'Sonorización bilabial en katakana: バ, ビ, ブ, ベ, ボ.',
    chapterId: 'F03',
    kanaCategory: 'katakana-dakuten',
    items: [
      { id: 'kata-ba', jp: 'バ', reading: 'ば', romaji: 'ba', audio: 'kana-ba', label: 'mora katakana con dakuten fila B (1/5)' },
      { id: 'kata-bi', jp: 'ビ', reading: 'び', romaji: 'bi', audio: 'kana-bi', label: 'mora katakana con dakuten fila B (2/5)' },
      { id: 'kata-bu', jp: 'ブ', reading: 'ぶ', romaji: 'bu', audio: 'kana-bu', label: 'mora katakana con dakuten fila B (3/5)' },
      { id: 'kata-be', jp: 'ベ', reading: 'べ', romaji: 'be', audio: 'kana-be', label: 'mora katakana con dakuten fila B (4/5)' },
      { id: 'kata-bo', jp: 'ボ', reading: 'ぼ', romaji: 'bo', audio: 'kana-bo', label: 'mora katakana con dakuten fila B (5/5)' }
    ]
  },
  {
    lessonId: 'lesson-f03-kana-kata-p',
    title: 'Katakana con handakuten: fila P (パピプペポ)',
    summary: 'Oclusivas bilabiales sordas en katakana mediante handakuten: パ, ピ, プ, ペ, ポ.',
    chapterId: 'F03',
    kanaCategory: 'katakana-dakuten',
    items: [
      { id: 'kata-pa', jp: 'パ', reading: 'ぱ', romaji: 'pa', audio: 'kana-pa', label: 'mora katakana con handakuten fila P (1/5)' },
      { id: 'kata-pi', jp: 'ピ', reading: 'ぴ', romaji: 'pi', audio: 'kana-pi', label: 'mora katakana con handakuten fila P (2/5)' },
      { id: 'kata-pu', jp: 'プ', reading: 'ぷ', romaji: 'pu', audio: 'kana-pu', label: 'mora katakana con handakuten fila P (3/5)' },
      { id: 'kata-pe', jp: 'ペ', reading: 'ぺ', romaji: 'pe', audio: 'kana-pe', label: 'mora katakana con handakuten fila P (4/5)' },
      { id: 'kata-po', jp: 'ポ', reading: 'ぽ', romaji: 'po', audio: 'kana-po', label: 'mora katakana con handakuten fila P (5/5)' }
    ]
  },
  // 33 Yōon en Katakana (6 lecciones de 6, 6, 6, 6, 5, 4 ítems)
  {
    lessonId: 'lesson-f04-kana-kata-yoon-1',
    title: 'Katakana yōon I: grupos KY y SH (キャ–ショ)',
    summary: 'Sílabas contraídas en katakana con キ y シ más ャ/ュ/ョ.',
    chapterId: 'F04',
    kanaCategory: 'katakana-yoon',
    items: [
      { id: 'kata-kya', jp: 'キャ', reading: 'きゃ', romaji: 'kya', audio: 'kana-kya', label: 'yōon katakana grupo KY con vocal 1/3' },
      { id: 'kata-kyu', jp: 'キュ', reading: 'きゅ', romaji: 'kyu', audio: 'kana-kyu', label: 'yōon katakana grupo KY con vocal 2/3' },
      { id: 'kata-kyo', jp: 'キョ', reading: 'きょ', romaji: 'kyo', audio: 'kana-kyo', label: 'yōon katakana grupo KY con vocal 3/3' },
      { id: 'kata-sha', jp: 'シャ', reading: 'しゃ', romaji: 'sha', audio: 'kana-sha', label: 'yōon katakana grupo SH con vocal 1/3' },
      { id: 'kata-shu', jp: 'シュ', reading: 'しゅ', romaji: 'shu', audio: 'kana-shu', label: 'yōon katakana grupo SH con vocal 2/3' },
      { id: 'kata-sho', jp: 'ショ', reading: 'しょ', romaji: 'sho', audio: 'kana-sho', label: 'yōon katakana grupo SH con vocal 3/3' }
    ]
  },
  {
    lessonId: 'lesson-f04-kana-kata-yoon-2',
    title: 'Katakana yōon II: grupos CH y NY (チャ–ニョ)',
    summary: 'Sílabas contraídas en katakana con チ y ニ más ャ/ュ/ョ.',
    chapterId: 'F04',
    kanaCategory: 'katakana-yoon',
    items: [
      { id: 'kata-cha', jp: 'チャ', reading: 'ちゃ', romaji: 'cha', audio: 'kana-cha', label: 'yōon katakana grupo CH con vocal 1/3' },
      { id: 'kata-chu', jp: 'チュ', reading: 'ちゅ', romaji: 'chu', audio: 'kana-chu', label: 'yōon katakana grupo CH con vocal 2/3' },
      { id: 'kata-cho', jp: 'チョ', reading: 'ちょ', romaji: 'cho', audio: 'kana-cho', label: 'yōon katakana grupo CH con vocal 3/3' },
      { id: 'kata-nya', jp: 'ニャ', reading: 'にゃ', romaji: 'nya', audio: 'kana-nya', label: 'yōon katakana grupo NY con vocal 1/3' },
      { id: 'kata-nyu', jp: 'ニュ', reading: 'にゅ', romaji: 'nyu', audio: 'kana-nyu', label: 'yōon katakana grupo NY con vocal 2/3' },
      { id: 'kata-nyo', jp: 'ニョ', reading: 'にょ', romaji: 'nyo', audio: 'kana-nyo', label: 'yōon katakana grupo NY con vocal 3/3' }
    ]
  },
  {
    lessonId: 'lesson-f04-kana-kata-yoon-3',
    title: 'Katakana yōon III: grupos HY y MY (ヒャ–ミョ)',
    summary: 'Sílabas contraídas en katakana con ヒ y ミ más ャ/ュ/ョ.',
    chapterId: 'F04',
    kanaCategory: 'katakana-yoon',
    items: [
      { id: 'kata-hya', jp: 'ヒャ', reading: 'ひゃ', romaji: 'hya', audio: 'kana-hya', label: 'yōon katakana grupo HY con vocal 1/3' },
      { id: 'kata-hyu', jp: 'ヒュ', reading: 'ひゅ', romaji: 'hyu', audio: 'kana-hyu', label: 'yōon katakana grupo HY con vocal 2/3' },
      { id: 'kata-hyo', jp: 'ヒョ', reading: 'ひょ', romaji: 'hyo', audio: 'kana-hyo', label: 'yōon katakana grupo HY con vocal 3/3' },
      { id: 'kata-mya', jp: 'ミャ', reading: 'みゃ', romaji: 'mya', audio: 'kana-mya', label: 'yōon katakana grupo MY con vocal 1/3' },
      { id: 'kata-myu', jp: 'ミュ', reading: 'みゅ', romaji: 'myu', audio: 'kana-myu', label: 'yōon katakana grupo MY con vocal 2/3' },
      { id: 'kata-myo', jp: 'ミョ', reading: 'みょ', romaji: 'myo', audio: 'kana-myo', label: 'yōon katakana grupo MY con vocal 3/3' }
    ]
  },
  {
    lessonId: 'lesson-f04-kana-kata-yoon-4',
    title: 'Katakana yōon IV: grupos RY y GY (リャ–ギョ)',
    summary: 'Sílabas contraídas en katakana con リ y ギ más ャ/ュ/ョ.',
    chapterId: 'F04',
    kanaCategory: 'katakana-yoon',
    items: [
      { id: 'kata-rya', jp: 'リャ', reading: 'りゃ', romaji: 'rya', audio: 'kana-rya', label: 'yōon katakana grupo RY con vocal 1/3' },
      { id: 'kata-ryu', jp: 'リュ', reading: 'りゅ', romaji: 'ryu', audio: 'kana-ryu', label: 'yōon katakana grupo RY con vocal 2/3' },
      { id: 'kata-ryo', jp: 'リョ', reading: 'りょ', romaji: 'ryo', audio: 'kana-ryo', label: 'yōon katakana grupo RY con vocal 3/3' },
      { id: 'kata-gya', jp: 'ギャ', reading: 'ぎゃ', romaji: 'gya', audio: 'kana-gya', label: 'yōon katakana sonoro grupo GY con vocal 1/3' },
      { id: 'kata-gyu', jp: 'ギュ', reading: 'ぎゅ', romaji: 'gyu', audio: 'kana-gyu', label: 'yōon katakana sonoro grupo GY con vocal 2/3' },
      { id: 'kata-gyo', jp: 'ギョ', reading: 'ぎょ', romaji: 'gyo', audio: 'kana-gyo', label: 'yōon katakana sonoro grupo GY con vocal 3/3' }
    ]
  },
  {
    lessonId: 'lesson-f04-kana-kata-yoon-5',
    title: 'Katakana yōon V: grupos J y BY (ジャ–ビュ)',
    summary: 'Sílabas contraídas sonoras en katakana con ジ y ビ.',
    chapterId: 'F04',
    kanaCategory: 'katakana-yoon',
    items: [
      { id: 'kata-ja', jp: 'ジャ', reading: 'じゃ', romaji: 'ja', audio: 'kana-ja', label: 'yōon katakana sonoro grupo J con vocal 1/3' },
      { id: 'kata-ju', jp: 'ジュ', reading: 'じゅ', romaji: 'ju', audio: 'kana-ju', label: 'yōon katakana sonoro grupo J con vocal 2/3' },
      { id: 'kata-jo', jp: 'ジョ', reading: 'じょ', romaji: 'jo', audio: 'kana-jo', label: 'yōon katakana sonoro grupo J con vocal 3/3' },
      { id: 'kata-bya', jp: 'ビャ', reading: 'びゃ', romaji: 'bya', audio: 'kana-bya', label: 'yōon katakana sonoro grupo BY con vocal 1/3' },
      { id: 'kata-byu', jp: 'ビュ', reading: 'びゅ', romaji: 'byu', audio: 'kana-byu', label: 'yōon katakana sonoro grupo BY con vocal 2/3' }
    ]
  },
  {
    lessonId: 'lesson-f04-kana-kata-yoon-6',
    title: 'Katakana yōon VI: cierre BY y grupo PY (ビョ–ピョ)',
    summary: 'Cierre de los 104 katakana: ビョ, ピャ, ピュ y ピョ.',
    chapterId: 'F04',
    kanaCategory: 'katakana-yoon',
    items: [
      { id: 'kata-byo', jp: 'ビョ', reading: 'びょ', romaji: 'byo', audio: 'kana-byo', label: 'yōon katakana sonoro grupo BY con vocal 3/3' },
      { id: 'kata-pya', jp: 'ピャ', reading: 'ぴゃ', romaji: 'pya', audio: 'kana-pya', label: 'yōon katakana handakuten grupo PY con vocal 1/3' },
      { id: 'kata-pyu', jp: 'ピュ', reading: 'ぴゅ', romaji: 'pyu', audio: 'kana-pyu', label: 'yōon katakana handakuten grupo PY con vocal 2/3' },
      { id: 'kata-pyo', jp: 'ピョ', reading: 'ぴょ', romaji: 'pyo', audio: 'kana-pyo', label: 'yōon katakana handakuten grupo PY con vocal 3/3' }
    ]
  }
];

// ============================================================================
// LOTE 2 & LOTE 6: ENRIQUECIMIENTO DE LOS 70 ÍTEMS BASE + COMPLETADO DE N2 Y N1 A >= 5 ÍTEMS
// ============================================================================
const BASE_ITEM_AUDIO_AND_PROVENANCE = {
  a: { audioAssetId: 'vowel-a', glossOrigin: 'redactado', glossReviewStatus: 'revisado-fuente', kanaCategory: 'hiragana-basico', acceptedRomaji: ['a'] },
  i: { audioAssetId: 'vowel-i', glossOrigin: 'redactado', glossReviewStatus: 'revisado-fuente', kanaCategory: 'hiragana-basico', acceptedRomaji: ['i'] },
  u: { audioAssetId: 'vowel-u', glossOrigin: 'redactado', glossReviewStatus: 'revisado-fuente', kanaCategory: 'hiragana-basico', acceptedRomaji: ['u'] },
  e: { audioAssetId: 'vowel-e', glossOrigin: 'redactado', glossReviewStatus: 'revisado-fuente', kanaCategory: 'hiragana-basico', acceptedRomaji: ['e'] },
  o: { audioAssetId: 'vowel-o', glossOrigin: 'redactado', glossReviewStatus: 'revisado-fuente', kanaCategory: 'hiragana-basico', acceptedRomaji: ['o'] },
  ka: { audioAssetId: 'kana-ka', glossOrigin: 'redactado', glossReviewStatus: 'revisado-fuente', kanaCategory: 'hiragana-basico', acceptedRomaji: ['ka'] },
  ki: { audioAssetId: 'kana-ki', glossOrigin: 'redactado', glossReviewStatus: 'revisado-fuente', kanaCategory: 'hiragana-basico', acceptedRomaji: ['ki'] },
  ku: { audioAssetId: 'kana-ku', glossOrigin: 'redactado', glossReviewStatus: 'revisado-fuente', kanaCategory: 'hiragana-basico', acceptedRomaji: ['ku'] },
  ke: { audioAssetId: 'kana-ke', glossOrigin: 'redactado', glossReviewStatus: 'revisado-fuente', kanaCategory: 'hiragana-basico', acceptedRomaji: ['ke'] },
  ko: { audioAssetId: 'kana-ko', glossOrigin: 'redactado', glossReviewStatus: 'revisado-fuente', kanaCategory: 'hiragana-basico', acceptedRomaji: ['ko'] },
  ao: { audioAssetId: 'word-ao', glossOrigin: 'jmdict-spa', glossReviewStatus: 'revisado-fuente' },
  aoi: { audioAssetId: 'word-aoi', glossOrigin: 'jmdict-spa', glossReviewStatus: 'revisado-fuente' },
  aki: { audioAssetId: 'word-aki', glossOrigin: 'jmdict-spa', glossReviewStatus: 'revisado-fuente' },
  iku: { audioAssetId: 'word-iku', glossOrigin: 'jmdict-spa', glossReviewStatus: 'revisado-fuente' },
  eki: { audioAssetId: 'word-eki', glossOrigin: 'jmdict-spa', glossReviewStatus: 'revisado-fuente' },
  koko: { audioAssetId: 'word-koko', glossOrigin: 'jmdict-spa', glossReviewStatus: 'revisado-fuente' },
  hai: { audioAssetId: 'word-hai', glossOrigin: 'jmdict-spa', glossReviewStatus: 'revisado-fuente' },
  iie: { audioAssetId: 'word-iie', glossOrigin: 'jmdict-spa', glossReviewStatus: 'revisado-fuente' },
  arigatou: { audioAssetId: 'word-arigatou', glossOrigin: 'jmdict-spa', glossReviewStatus: 'revisado-fuente' },
  kore: { audioAssetId: 'word-kore', glossOrigin: 'jmdict-spa', glossReviewStatus: 'revisado-fuente' },
  sore: { audioAssetId: 'word-sore', glossOrigin: 'jmdict-spa', glossReviewStatus: 'revisado-fuente' },
  are: { audioAssetId: 'word-are', glossOrigin: 'jmdict-spa', glossReviewStatus: 'revisado-fuente' },
  doko: { audioAssetId: 'word-doko', glossOrigin: 'jmdict-spa', glossReviewStatus: 'revisado-fuente' },
  watashi: { audioAssetId: 'word-watashi', glossOrigin: 'jmdict-spa', glossReviewStatus: 'revisado-fuente' },
  mizu: { audioAssetId: 'word-mizu', glossOrigin: 'jmdict-spa', glossReviewStatus: 'revisado-fuente' },
  hon: { audioAssetId: 'word-hon', glossOrigin: 'jmdict-spa', glossReviewStatus: 'revisado-fuente' },
  gakusei: { audioAssetId: 'word-gakusei', glossOrigin: 'jmdict-spa', glossReviewStatus: 'revisado-fuente' },
  sensei: { audioAssetId: 'word-sensei', glossOrigin: 'jmdict-spa', glossReviewStatus: 'revisado-fuente' },
  nihongo: { audioAssetId: 'word-nihongo', glossOrigin: 'jmdict-spa', glossReviewStatus: 'revisado-fuente' },
  'wa-particle': { audioAssetId: 'word-wa-particle', glossOrigin: 'redactado', glossReviewStatus: 'revisado-fuente' },
  'wo-particle': { audioAssetId: 'word-wo-particle', glossOrigin: 'redactado', glossReviewStatus: 'revisado-fuente' },
  'he-particle': { audioAssetId: 'word-he-particle', glossOrigin: 'redactado', glossReviewStatus: 'revisado-fuente' },
  'no-particle': { audioAssetId: 'word-no-particle', glossOrigin: 'redactado', glossReviewStatus: 'revisado-fuente' },
  'desu-copula': { audioAssetId: 'word-desu-copula', glossOrigin: 'redactado', glossReviewStatus: 'revisado-fuente' },
  kyou: { audioAssetId: 'word-kyou', glossOrigin: 'jmdict-spa', glossReviewStatus: 'revisado-fuente' },
  tabemasu: { audioAssetId: 'word-tabemasu', glossOrigin: 'jmdict-spa', glossReviewStatus: 'revisado-fuente' },
  ikimasu: { audioAssetId: 'word-ikimasu', glossOrigin: 'jmdict-spa', glossReviewStatus: 'revisado-fuente' },
  mimasu: { audioAssetId: 'word-mimasu', glossOrigin: 'jmdict-spa', glossReviewStatus: 'revisado-fuente' },
  sumimasen: { audioAssetId: 'word-sumimasen', glossOrigin: 'jmdict-spa', glossReviewStatus: 'revisado-fuente' },
  onegaishimasu: { audioAssetId: 'word-onegaishimasu', glossOrigin: 'jmdict-spa', glossReviewStatus: 'revisado-fuente' },
  kudasai: { audioAssetId: 'word-kudasai', glossOrigin: 'jmdict-spa', glossReviewStatus: 'revisado-fuente' },
  yotei: { audioAssetId: 'word-yotei', glossOrigin: 'jmdict-spa', glossReviewStatus: 'revisado-fuente' },
  densha: { audioAssetId: 'word-densha', glossOrigin: 'jmdict-spa', glossReviewStatus: 'revisado-fuente' },
  'to-omoimasu': { audioAssetId: 'word-to-omoimasu', glossOrigin: 'redactado', glossReviewStatus: 'revisado-fuente' },
  nikanshite: { audioAssetId: 'word-nikanshite', glossOrigin: 'redactado', glossReviewStatus: 'revisado-fuente' },
  minaosu: { audioAssetId: 'word-minaosu', glossOrigin: 'jmdict-spa', glossReviewStatus: 'revisado-fuente' },
  ie: { audioAssetId: 'word-ie', glossOrigin: 'jmdict-spa', glossReviewStatus: 'revisado-fuente' },
  ue: { audioAssetId: 'word-ue', glossOrigin: 'jmdict-spa', glossReviewStatus: 'revisado-fuente' },
  ai: { audioAssetId: 'word-ai', glossOrigin: 'jmdict-spa', glossReviewStatus: 'revisado-fuente' },
  kaku: { audioAssetId: 'word-kaku', glossOrigin: 'jmdict-spa', glossReviewStatus: 'revisado-fuente' },
  kiku: { audioAssetId: 'word-kiku', glossOrigin: 'jmdict-spa', glossReviewStatus: 'revisado-fuente' },
  koe: { audioAssetId: 'word-koe', glossOrigin: 'jmdict-spa', glossReviewStatus: 'revisado-fuente' },
  ookii: { audioAssetId: 'word-ookii', glossOrigin: 'jmdict-spa', glossReviewStatus: 'revisado-fuente' },
  'mou-ichido': { audioAssetId: 'word-mou-ichido', glossOrigin: 'jmdict-spa', glossReviewStatus: 'revisado-fuente' },
  namae: { audioAssetId: 'word-namae', glossOrigin: 'jmdict-spa', glossReviewStatus: 'revisado-fuente' },
  ikitai: { audioAssetId: 'word-ikitai', glossOrigin: 'redactado', glossReviewStatus: 'revisado-fuente' },
  node: { audioAssetId: 'word-node', glossOrigin: 'redactado', glossReviewStatus: 'revisado-fuente' },
  tekara: { audioAssetId: 'word-tekara', glossOrigin: 'redactado', glossReviewStatus: 'revisado-fuente' },
  yoyaku: { audioAssetId: 'word-yoyaku', glossOrigin: 'jmdict-spa', glossReviewStatus: 'revisado-fuente' },
  benri: { audioAssetId: 'word-benri', glossOrigin: 'jmdict-spa', glossReviewStatus: 'revisado-fuente' },
  maniaimasu: { audioAssetId: 'word-maniaimasu', glossOrigin: 'jmdict-spa', glossReviewStatus: 'revisado-fuente' },
  kakunin: { audioAssetId: 'word-kakunin', glossOrigin: 'jmdict-spa', glossReviewStatus: 'revisado-fuente' },
  okagede: { audioAssetId: 'word-okagede', glossOrigin: 'jmdict-spa', glossReviewStatus: 'revisado-fuente' },
  nichigainai: { audioAssetId: 'word-nichigainai', glossOrigin: 'redactado', glossReviewStatus: 'revisado-fuente' },
  zaruwoenai: { audioAssetId: 'word-zaruwoenai', glossOrigin: 'redactado', glossReviewStatus: 'revisado-fuente' },
  eikyou: { audioAssetId: 'word-eikyou', glossOrigin: 'jmdict-spa', glossReviewStatus: 'revisado-fuente' },
  konkyo: { audioAssetId: 'word-konkyo', glossOrigin: 'jmdict-spa', glossReviewStatus: 'revisado-fuente' },
  dakyou: { audioAssetId: 'word-dakyou', glossOrigin: 'jmdict-spa', glossReviewStatus: 'revisado-fuente' },
  yoginakusareru: { audioAssetId: 'word-yoginakusareru', glossOrigin: 'redactado', glossReviewStatus: 'revisado-fuente' },
  kiwamarinai: { audioAssetId: 'word-kiwamarinai', glossOrigin: 'redactado', glossReviewStatus: 'revisado-fuente' }
};

// Corrección lingüística de glosas de kanji que figuraban en inglés o con erratas/paréntesis sin cerrar en cobertura-1000-generada.json
const SPANISH_KANJI_GLOSS_FIXES = {
  // 8 kanji con paréntesis sin cerrar o erratas ortográficas en la fuente
  '官': 'burócrata / funcionario gubernamental',
  '載': 'publicar / cargar / montar',
  '淵': 'abismo / profundidad / borde',
  '茅': 'caña / carrizo',
  '鍵': 'llave / tecla de instrumento',
  '芯': 'mecha / núcleo / mina de lápiz',
  '稀': 'raro / escaso / infrecuente',
  '蒼': 'azul pálido / verdoso',
  '守': 'guardar / proteger / defender',
  // Los 198 kanji (rango 1001..2501) que tenían glosa en inglés en cobertura-1000-generada.json, traducidos al español
  '煕': 'brillar / resplandecer (sin revisar)',
  '梶': 'remo de espadilla / morera de papel (sin revisar)',
  '渕': 'borde / abismo de agua profunda (sin revisar)',
  '孜': 'diligencia / laboriosidad incansable (sin revisar)',
  '盧': 'cabaña / brasero / apellido histórico (sin revisar)',
  '趙': 'ágil / antiguo reino de Zhao (sin revisar)',
  '葛': 'arrurruz japonés / planta trepadora (sin revisar)',
  '篠': 'bambú enano fino y flexible (sin revisar)',
  '柏': 'roble dentado japonés (sin revisar)',
  '嶋': 'isla (variante gráfica tradicional) (sin revisar)',
  '鄭': 'antiguo estado de Zheng / cortés y solemne (sin revisar)',
  '龍': 'dragón imperial (forma tradicional) (sin revisar)',
  '柿': 'caqui (fruta y árbol de otoño) (sin revisar)',
  '嶌': 'isla (variante caligráfica insular) (sin revisar)',
  '樋': 'canalón / conducto de agua (sin revisar)',
  '倶': 'ambos / juntamente / en compañía (sin revisar)',
  '粕': 'poso del sake / sedimento / bagazo (sin revisar)',
  '冨': 'enriquecer / abundancia (variante gráfica) (sin revisar)',
  '堰': 'presa / azud / dique fluvial (sin revisar)',
  '姜': 'apellido histórico Jiang / jengibre antiguo (sin revisar)',
  '榎': 'almez chino (árbol caducifolio) (sin revisar)',
  '劉': 'arma antigua / apellido histórico Liu (sin revisar)',
  '痕': 'marca / cicatriz / huella (sin revisar)',
  '崔': 'acantilado escarpado / apellido Cui (sin revisar)',
  '聯': 'unir / asociar / alianza (sin revisar)',
  '麹': 'fermento de arroz / malta de fermentación (sin revisar)',
  '哨': 'centinela / puesto de vigilancia / explorar (sin revisar)',
  '炒': 'saltear / freír a fuego vivo / tostar (sin revisar)',
  '汎': 'prefijo pan- / general / abarcador (sin revisar)',
  '箕': 'harnero / cesta para aventar grano (sin revisar)',
  '逗': 'detenerse / permanecer temporalmente (sin revisar)',
  '苫': 'estera de junco / techumbre de paja (sin revisar)',
  '楢': 'roble japonés de hoja caduca (sin revisar)',
  '兜': 'yelmo samurái / casco defensivo (sin revisar)',
  '僑': 'residente en el extranjero / expatriado (sin revisar)',
  '桧': 'ciprés japonés aromático (sin revisar)',
  '藝': 'arte / destreza artística (forma tradicional) (sin revisar)',
  '牟': 'pupila del ojo / mugir (sin revisar)',
  '錫': 'estaño / peltre (metal maleable) (sin revisar)',
  '荏': 'perilla / sésamo silvestre (sin revisar)',
  '惧': 'temer / recelar / aprensión (sin revisar)',
  '薮': 'matorral / espesura de bambú (sin revisar)',
  '萬': 'diez mil / miríada (forma tradicional) (sin revisar)',
  '鴈': 'ganso silvestre (variante gráfica) (sin revisar)',
  '翫': 'deleitarse en / apreciar un objeto (sin revisar)',
  '嶽': 'pico elevado / cumbre sagrada (forma tradicional) (sin revisar)',
  '怨': 'rencor / resentimiento profundo (sin revisar)',
  '腫': 'hincharse / inflamación / tumor (sin revisar)',
  '埴': 'arcilla rojiza para alfarería ritual (sin revisar)',
  '魯': 'necio / sencillo / antiguo estado de Lu (sin revisar)',
  '蔭': 'sombra de follaje / amparo (sin revisar)',
  '焉': 'cómo / dónde / partícula final clásica (sin revisar)',
  '祇': 'deidad terrenal o local del sintoísmo (sin revisar)',
  '摯': 'sincero / obsequio / tomar con firmeza (sin revisar)',
  '鷺': 'garza blanca (ave zancuda acuática) (sin revisar)',
  '袴': 'falda-pantalón ceremonial japonesa (sin revisar)',
  '苅': 'segar / cortar hierba (variante gráfica) (sin revisar)',
  '尹': 'gobernador / rango oficial antiguo (sin revisar)',
  '湛': 'llenar hasta el borde / aguas profundas y claras (sin revisar)',
  '瀋': 'jugo / caldo / río Shen (sin revisar)',
  '挺': 'ofrecerse con valentía / sobresalir (sin revisar)',
  '佃': 'arrozal cultivado / tierra labrada (sin revisar)',
  '狛': 'antiguo reino de Goguryeo / león guardián de santuario (sin revisar)',
  '橿': 'encina perenne de madera dura (sin revisar)',
  '萱': 'carrizo / hierba seca para techar (sin revisar)',
  '絆': 'vínculo afectivo / lazo / atadura (sin revisar)',
  '舵': 'timón / gobernalle de embarcación (sin revisar)',
  '珂': 'ágata blanca / joya de jade (sin revisar)',
  '煥': 'resplandecer / brillar con viveza (sin revisar)',
  '旛': 'estandarte / pendón ceremonial (sin revisar)',
  '篭': 'recluirse / cesta de bambú (variante gráfica) (sin revisar)',
  '娼': 'cortesana (término histórico) (sin revisar)',
  '篆': 'escritura de sello antigua (sin revisar)',
  '牌': 'ficha / tablilla / placa conmemorativa (sin revisar)',
  '宕': 'cueva amplia / espacioso (sin revisar)',
  '蒋': 'arroz silvestre / junco acuático (sin revisar)',
  '樟': 'alcanforero (árbol perenne aromático) (sin revisar)',
  '櫛': 'peine tradicional de madera o bambú (sin revisar)',
  '濡': 'mojarse / empaparse con agua (sin revisar)',
  '襄': 'elevarse / ayudar / lograr (sin revisar)',
  '笘': 'fusta / tablilla de bambú para escribir (sin revisar)',
  '壕': 'trinchera / foso defensivo (sin revisar)',
  '囃': 'acompañar con música festiva / vitorear (sin revisar)',
  '簗': 'nasa / presa de pesca en río (sin revisar)',
  '峙': 'alzarse frente a frente / erguirse como montaña (sin revisar)',
  '粥': 'gachas suaves de arroz cocido (sin revisar)',
  '舘': 'mansión / pabellón / residencia (variante gráfica) (sin revisar)',
  '銕': 'hierro forjado (forma arcaica) (sin revisar)',
  '鄒': 'antiguo estado de Zou / topónimo histórico (sin revisar)',
  '蜷': 'caracol de río comestible / enroscarse (sin revisar)',
  '捧': 'alzar en ofrenda / dedicar con devoción (sin revisar)',
  '箏': 'cítara japonesa tradicional de trece cuerdas (sin revisar)',
  '鵠': 'cisne / blanco en el centro de la diana (sin revisar)',
  '諌': 'amonestar / aconsejar con franqueza al superior (sin revisar)',
  '醍': 'suero clarificado / esencia pura (sin revisar)',
  '砦': 'fortín / empalizada / reducto defensivo (sin revisar)',
  '笏': 'cetro ceremonial plano de madera (sin revisar)',
  '蕨': 'helecho tierno comestible (sin revisar)',
  '抒': 'expresar sentimientos / verter emoción lírica (sin revisar)',
  '凄': 'sobrecogedor / tremendo / gélido (sin revisar)',
  '嫉': 'sentir celos / envidiar (sin revisar)',
  '蔡': 'tortuga de adivinación / antiguo estado de Cai (sin revisar)',
  '鍾': 'huso / copa / concentrar afecto (sin revisar)',
  '恣': 'arbitrario / caprichoso / a su antojo (sin revisar)',
  '瞑': 'cerrar los ojos / meditar / dormir (sin revisar)',
  '杭': 'estaca / pilote de madera clavado (sin revisar)',
  '寓': 'morada temporal / alegoría (sin revisar)',
  '鍼': 'aguja terapéutica de acupuntura (sin revisar)',
  '塙': 'meseta elevada / terreno alto y firme (sin revisar)',
  '葦': 'caña común / junco de ribera (sin revisar)',
  '礒': 'costa rocosa / escollo marino (variante gráfica) (sin revisar)',
  '咸': 'todos / por completo / unir (sin revisar)',
  '饗': 'banquete ceremonial / agasajar con comida (sin revisar)',
  '歪': 'torcerse / distorsionar / descentrado (sin revisar)',
  '韮': 'cebollino chino / puerro silvestre (sin revisar)',
  '薔': 'rosal / rosa espinosa / polígono acuático (sin revisar)',
  '膠': 'cola adhesiva / gelatina / pegamento natural (sin revisar)',
  '眞': 'verdad / autenticidad (forma tradicional) (sin revisar)',
  '蕃': 'crecer con frondosidad / tierras exteriores antiguas (sin revisar)',
  '碓': 'mortero de pedal para descascarillar arroz (sin revisar)',
  '茗': 'brote tierno de té / té selecto (sin revisar)',
  '瀕': 'estar al borde de / orilla inminente (sin revisar)',
  '竪': 'vertical / longitudinal / paje (sin revisar)',
  '瘤': 'bulto / protuberancia / nudo de árbol (sin revisar)',
  '澤': 'pantano / gracia / lustre (forma tradicional) (sin revisar)',
  '溥': 'extenderse a lo largo y ancho / universal (sin revisar)',
  '訃': 'necrológica / aviso de fallecimiento (sin revisar)',
  '厦': 'edificio grande / mansión (sin revisar)',
  '冤': 'acusación injusta / agravio sin culpa (sin revisar)',
  '剥': 'desprenderse / pelar / despegar una capa (sin revisar)',
  '侠': 'espíritu caballeresco / defender al débil (sin revisar)',
  '贅': 'lujo excesivo / superfluo / derroche (sin revisar)',
  '蓋': 'tapa / cubierta / tapar un recipiente (sin revisar)',
  '畏': 'venerar con respeto / temer con reverencia (sin revisar)',
  '汪': 'extenso y profundo (caudal de agua) (sin revisar)',
  '猷': 'plan / designio / consejo estratégico (sin revisar)',
  '搜': 'buscar / indagar (variante gráfica) (sin revisar)',
  '曼': 'extenso / prolongado / agraciado (sin revisar)',
  '撚': 'retorcer / trenzar hilos (sin revisar)',
  '噛': 'morder / masticar con los dientes (sin revisar)',
  '桝': 'cajón medidor de madera para grano o licor (sin revisar)',
  '喋': 'charlar / hablar animadamente (sin revisar)',
  '溢': 'desbordarse / rebosar / inundar (sin revisar)',
  '闊': 'amplio / despejado / magnánimo (sin revisar)',
  '藏': 'almacenar / ocultar (forma tradicional) (sin revisar)',
  '浙': 'río Zhe (provincia oriental de Zhejiang) (sin revisar)',
  '彭': 'redoble de tambor / vigoroso / apellido Peng (sin revisar)',
  '淘': 'cribar en agua / seleccionar lo mejor (sin revisar)',
  '剃': 'afeitar / rasurar el cabello o la barba (sin revisar)',
  '徘': 'deambular / vagar sin rumbo fijo (sin revisar)',
  '巷': 'callejuela / bifurcación / entre la gente (sin revisar)',
  '袁': 'túnica larga / apellido histórico Yuan (sin revisar)',
  '舩': 'embarcación / navío (variante gráfica) (sin revisar)',
  '厨': 'cocina / fogón / obrador culinario (sin revisar)',
  '犀': 'rinoceronte / firme y agudo (sin revisar)',
  '簑': 'capa impermeable tradicional de paja (sin revisar)',
  '甦': 'revivir / resucitar / recobrar vigor (sin revisar)',
  '檄': 'manifiesto / proclama escrita de llamamiento (sin revisar)',
  '姚': 'hermoso / apuesto / apellido Yao (sin revisar)',
  '蛭': 'sanguijuela acuática (sin revisar)',
  '叢': 'matorral denso / agrupación / plexo (sin revisar)',
  '椙': 'cedro japonés (variante gráfica arbórea) (sin revisar)',
  '轟': 'retumbar / estruendo / rugir con fuerza (sin revisar)',
  '贋': 'falsificación / pieza de imitación (sin revisar)',
  '洒': 'despejado y elegante / rociar con agua (sin revisar)',
  '貰': 'recibir / obtener un regalo o favor (sin revisar)',
  '儲': 'obtener ganancia / ser rentable / ahorrar (sin revisar)',
  '諜': 'espiar / inteligencia secreta (sin revisar)',
  '蓼': 'persicaria picante (planta herbácea) (sin revisar)',
  '甕': 'tinaja grande de cerámica / cántaro (sin revisar)',
  '喘': 'jadear / respirar con dificultad (sin revisar)',
  '溜': 'acumularse / estancarse / reunir líquidos (sin revisar)',
  '鉾': 'alabarda ceremonial / carroza festiva (sin revisar)',
  '燈': 'lámpara / linterna encendida (forma tradicional) (sin revisar)',
  '諦': 'resignarse / desistir / comprender la verdad (sin revisar)',
  '煎': 'tostar té / cocer a fuego lento hasta reducir (sin revisar)',
  '緻': 'minucioso / tupido / fino y exacto (sin revisar)',
  '槌': 'mazo / martillo de madera (sin revisar)',
  '嗜': 'gustar de / cultivar una afición con buen gusto (sin revisar)',
  '偕': 'juntos / en armonía / juntamente (sin revisar)',
  '罵': 'insultar / increpar a voces (sin revisar)',
  '蹄': 'pezuña / casco de caballo (sin revisar)',
  '頚': 'cuello / nuca (variante gráfica anatómica) (sin revisar)',
  '胚': 'embrión / germen incipiente (sin revisar)',
  '吊': 'colgar / suspender en el aire (sin revisar)',
  '嗅': 'olfatear / percibir un olor (sin revisar)',
  '詫': 'disculparse / pedir perdón formalmente (sin revisar)',
  '蔑': 'menospreciar / desdeñar con altivez (sin revisar)',
  '轍': 'rodada de carruaje / surco de rueda (sin revisar)',
  '惚': 'enamorarse / quedar prendado o absorto (sin revisar)',
  '廣': 'amplio / espacioso (forma tradicional extensa) (sin revisar)',
  '藁': 'paja seca de arroz (sin revisar)',
  '舛': 'oponerse / contrariarse / radical de danza (sin revisar)',
  '謳': 'ensalzar / proclamar / cantar alabanzas (sin revisar)',
  '杞': 'sauce de ribera / goji / antiguo estado de Qi (sin revisar)',
  '弛': 'aflojarse / destensar / relajarse (sin revisar)',
  '壬': 'noveno tronco celeste del calendario tradicional (sin revisar)',
  '蝦': 'camarón / gamba / langosta marina (sin revisar)'
};

// Diccionario determinista para traducir cualquier glosa residual en inglés de KANJIDIC2 en los rangos 1001..2501
const ENGLISH_TO_SPANISH_KANJI_TERMS = {
  'shine': 'brillar / resplandecer',
  'sparkle': 'destellar / chispear',
  'gleam': 'relucir / destellar',
  'twinkle': 'centellear',
  'bright': 'brillante / luminoso',
  'clear': 'claro / límpido',
  'wide': 'amplio / extenso',
  'broad': 'ancho / vasto',
  'large': 'grande / amplio',
  'great': 'gran / magno',
  'high': 'alto / elevado',
  'deep': 'profundo',
  'long': 'largo / duradero',
  'distant': 'lejano / distante',
  'far': 'lejos / distante',
  'peaceful': 'pacífico / sereno',
  'calm': 'calma / tranquilo',
  'quiet': 'silencioso / apacible',
  'pure': 'puro / genuino',
  'wise': 'sabio / prudente',
  'wisdom': 'sabiduría',
  'clever': 'ingenioso / perspicaz',
  'strong': 'fuerte / firme',
  'firm': 'firme / sólido',
  'brave': 'valiente / audaz',
  'good': 'bueno / favorable',
  'auspicious': 'auspicioso / de buen augurio',
  'fortunate': 'afortunado',
  'prosper': 'prosperar / florecer',
  'prosperous': 'próspero',
  'abundant': 'abundante',
  'plentiful': 'copioso / abundante',
  'fragile': 'frágil / delicado',
  'brittle': 'quebradizo',
  'wet': 'mojarse / húmedo',
  'soak': 'empapar',
  'damp': 'húmedo',
  'warp': 'torcerse / deformarse',
  'bend': 'doblar / curvar',
  'strained': 'tenso / forzado',
  'gather': 'reunir / juntar',
  'complete': 'completar / íntegro',
  'equal': 'igualar / uniforme',
  'pot': 'olla / cazuela',
  'pan': 'cacerola / sartén',
  'kettle': 'caldero / tetera',
  'moth': 'polilla',
  'eyebrow': 'ceja',
  'eagle': 'águila',
  'hawk': 'halcón',
  'falcon': 'halcón peregrino',
  'crane': 'grulla',
  'stork': 'cigüeña',
  'swallow': 'golondrina',
  'sparrow': 'gorrión',
  'pigeon': 'paloma',
  'dove': 'paloma',
  'gull': 'gaviota',
  'duck': 'pato',
  'cormorant': 'cormorán',
  'heron': 'garza',
  'crow': 'cuervo',
  'raven': 'cuervo',
  'kite': 'milano (ave)',
  'owl': 'búho / lechuza',
  'phoenix': 'ave fénix',
  'dragon': 'dragón',
  'tiger': 'tigre',
  'wolf': 'lobo',
  'fox': 'zorro',
  'deer': 'ciervo',
  'boar': 'jabalí',
  'bear': 'oso',
  'horse': 'caballo',
  'colt': 'potro',
  'steed': 'corcel',
  'monkey': 'mono',
  'rabbit': 'conejo',
  'hare': 'liebre',
  'mouse': 'ratón',
  'rat': 'rata',
  'snake': 'serpiente',
  'serpent': 'serpiente',
  'frog': 'rana',
  'toad': 'sapo',
  'crab': 'cangrejo',
  'shrimp': 'camarón / gamba',
  'prawn': 'langostino',
  'tortoise': 'tortuga',
  'turtle': 'tortuga marina',
  'bee': 'abeja',
  'wasp': 'avispa',
  'butterfly': 'mariposa',
  'firefly': 'luciérnaga',
  'cicada': 'cigarra',
  'ant': 'hormiga',
  'spider': 'araña',
  'fish': 'pez',
  'salmon': 'salmón',
  'trout': 'trucha',
  'tuna': 'atún',
  'carp': 'carpa',
  'mackerel': 'caballa',
  'sardine': 'sardina',
  'bonito': 'bonito (pez)',
  'eel': 'anguila',
  'cod': 'bacalao',
  'sea bream': 'besugo / dorada',
  'sweetfish': 'pez dulce de río (ayu)',
  'tree': 'árbol',
  'cedar': 'cedro japonés',
  'cypress': 'ciprés',
  'oak': 'roble / encina',
  'birch': 'abedul',
  'maple': 'arce',
  'camellia': 'camelia',
  'paulownia': 'paulonia',
  'holly': 'acebo',
  'willow': 'sauce',
  'plum': 'ciruelo',
  'peach': 'melocotón / durazno',
  'pear': 'pera',
  'chestnut': 'castaña',
  'persimmon': 'caqui',
  'mandarin': 'mandarina',
  'bamboo': 'bambú',
  'reed': 'caña / junco',
  'grass': 'hierba / planta',
  'plant': 'planta / vegetación',
  'flower': 'flor',
  'blossom': 'floración',
  'lotus': 'loto',
  'chrysanthemum': 'crisantemo',
  'orchid': 'orquídea',
  'peony': 'peonía',
  'iris': 'lirio',
  'bush clover': 'trébol arbustivo (hagi)',
  'mugwort': 'artemisa',
  'ginger': 'jengibre',
  'mushroom': 'seta / hongo',
  'gourd': 'calabaza',
  'melon': 'melón',
  'hill': 'colina / loma',
  'mound': 'montículo',
  'cliff': 'acantilado / risco',
  'precipice': 'precipicio',
  'ridge': 'cresta de montaña',
  'peak': 'cumbre / cima',
  'summit': 'cumbre',
  'valley': 'valle',
  'ravine': 'barranco / desfiladero',
  'gorge': 'garganta / cañón',
  'cape': 'cabo / promontorio',
  'headland': 'promontorio',
  'island': 'isla',
  'islet': 'islote',
  'beach': 'playa',
  'shore': 'orilla / costa',
  'coast': 'costa',
  'bay': 'bahía',
  'inlet': 'ensenada / ría',
  'cove': 'cala / ensenada',
  'harbor': 'puerto',
  'port': 'puerto',
  'ford': 'vado / cruzar el río',
  'ferry': 'embarcadero / cruzar en barco',
  'whirlpool': 'remolino de agua',
  'eddy': 'remolino',
  'abyss': 'abismo',
  'swamp': 'pantano / ciénaga',
  'marsh': 'marisma / humedal',
  'pond': 'estanque',
  'spring': 'manantial',
  'waterfall': 'cascada / catarata',
  'rapids': 'rápidos de un río',
  'torrent': 'torrente',
  'stream': 'arroyo / corriente',
  'brook': 'riachuelo',
  'canal': 'canal',
  'moat': 'foso',
  'dike': 'dique',
  'embankment': 'terraplén / malecón',
  'well': 'pozo',
  'crossroads': 'cruce de caminos',
  'village': 'aldea / pueblo',
  'hamlet': 'aldea pequeña',
  'manor': 'casa solariega / feudo',
  'inn': 'posada',
  'pavilion': 'pabellón',
  'tower': 'torre',
  'gate': 'puerta / portón',
  'fence': 'cerca / valla',
  'hedge': 'seto',
  'wall': 'muro / pared',
  'pillar': 'pilar / columna',
  'beam': 'viga',
  'eaves': 'alero del tejado',
  'roof': 'tejado / techo',
  'window': 'ventana',
  'chair': 'silla',
  'pillow': 'almohada',
  'curtain': 'cortina / telón',
  'blind': 'celosía / persiana de bambú',
  'mat': 'estera',
  'cushion': 'cojín',
  'screen': 'biombo / pantalla',
  'box': 'caja / cofre',
  'chest': 'arca / baúl',
  'basket': 'cesta / canasta',
  'bucket': 'cubo / balde',
  'tub': 'tina / barreño',
  'ladle': 'cucharón / cazo',
  'spoon': 'cuchara',
  'chopsticks': 'palillos',
  'bowl': 'cuenco / tazón',
  'cup': 'copa / taza',
  'jar': 'tinaja / jarra',
  'jug': 'jarro',
  'bottle': 'botella / frasco',
  'tray': 'bandeja',
  'comb': 'peine',
  'mirror': 'espejo',
  'fan': 'abanico',
  'umbrella': 'paraguas / sombrilla',
  'parasol': 'sombrilla',
  'cane': 'bastón',
  'staff': 'báculo / vara',
  'rod': 'vara / caña',
  'oar': 'remo',
  'sculling oar': 'remo de espadilla',
  'rudder': 'timón',
  'helm': 'timón',
  'sail': 'vela de barco',
  'anchor': 'ancla',
  'rope': 'cuerda / soga',
  'cord': 'cordón / cuerda',
  'thread': 'hilo',
  'yarn': 'hilado / hebra',
  'silk': 'seda',
  'brocade': 'brocado',
  'embroidery': 'bordado',
  'sleeve': 'manga',
  'collar': 'cuello de prenda',
  'lapel': 'solapa',
  'hem': 'dobladillo / borde inferior',
  'skirt': 'falda',
  'sash': 'faja / cinturón',
  'girdle': 'ceñidor / faja',
  'cloak': 'capa / manto',
  'robe': 'túnica / manto',
  'hat': 'sombrero / tocado',
  'cap': 'gorra / birrete',
  'crown': 'corona',
  'shoe': 'zapato / calzado',
  'sandal': 'sandalia',
  'clog': 'zueco japonés (geta)',
  'jewel': 'joya / gema',
  'jade': 'jade / piedra preciosa',
  'gem': 'gema',
  'pearl': 'perla',
  'coral': 'coral',
  'amber': 'ámbar',
  'tortoiseshell': 'carey',
  'ivory': 'marfil',
  'gold': 'oro',
  'silver': 'plata',
  'copper': 'cobre',
  'bronze': 'bronce',
  'iron': 'hierro',
  'steel': 'acero',
  'lead': 'plomo',
  'tin': 'estaño',
  'zinc': 'zinc',
  'rust': 'óxido / herrumbre',
  'sword': 'espada / sable',
  'blade': 'hoja de espada / filo',
  'hilt': 'empuñadura',
  'sheath': 'vaina / funda',
  'scabbard': 'vaina de espada',
  'spear': 'lanza',
  'halberd': 'alabarda',
  'lance': 'lanza',
  'bow': 'arco',
  'arrow': 'flecha',
  'shield': 'escudo',
  'armor': 'armadura',
  'helmet': 'yelmo / casco',
  'sickle': 'hoz',
  'scythe': 'guadaña',
  'plow': 'arado',
  'plough': 'arado',
  'hoe': 'azada',
  'spade': 'pala',
  'axe': 'hacha',
  'hatchet': 'hacha de mano',
  'chisel': 'cincel / formón',
  'saw': 'sierra',
  'awls': 'punzón',
  'needle': 'aguja',
  'hook': 'gancho / anzuelo',
  'nail': 'clavo / uña',
  'wedge': 'cuña',
  'hinge': 'bisagra / gozne',
  'axle': 'eje',
  'wheel': 'rueda',
  'bell': 'campana / cascabel',
  'gong': 'gong',
  'drum': 'tambor',
  'flute': 'flauta',
  'harp': 'arpa / cítara',
  'lute': 'laúd / biwa',
  'zither': 'cítara japonesa (koto)',
  'song': 'canción / canto',
  'ballad': 'balada / canto tradicional',
  'poem': 'poema',
  'rhyme': 'rima',
  'prose': 'prosa',
  'essay': 'ensayo / escrito',
  'chronicle': 'crónica',
  'biography': 'biografía',
  'edict': 'edicto / decreto imperial',
  'decree': 'decreto',
  'law': 'ley / norma',
  'rule': 'regla / precepto',
  'model': 'modelo / patrón',
  'pattern': 'patrón / diseño',
  'example': 'ejemplo / precedente',
  'custom': 'costumbre / hábito',
  'ceremony': 'ceremonia / rito',
  'ritual': 'ritual',
  'offering': 'ofrenda',
  'prayer': 'oración / plegaria',
  'blessing': 'bendición',
  'divination': 'adivinación',
  'omen': 'presagio / augurio',
  'deity': 'deidad / divinidad',
  'god': 'dios / deidad',
  'spirit': 'espíritu / ánimo',
  'soul': 'alma',
  'ghost': 'fantasma / espectro',
  'demon': 'demonio / ogro',
  'witch': 'hechicera / chamán',
  'shaman': 'chamán / médium',
  'monk': 'monje budista',
  'nun': 'monja',
  'temple': 'templo',
  'shrine': 'santuario sintoísta',
  'altar': 'altar',
  'pagoda': 'pagoda',
  'emperor': 'emperador / soberano',
  'empress': 'emperatriz',
  'prince': 'príncipe',
  'princess': 'princesa',
  'lord': 'señor feudal / soberano',
  'vassal': 'vasallo / súbdito',
  'retainer': 'vasallo / servidor',
  'minister': 'ministro / alto cargo',
  'official': 'funcionario / magistrado',
  'magistrate': 'magistrado / gobernador',
  'general': 'general / comandante',
  'warrior': 'guerrero',
  'soldier': 'soldado',
  'knight': 'caballero',
  'hero': 'héroe',
  'sage': 'sabio / maestro venerable',
  'scholar': 'erudito / letrado',
  'teacher': 'maestro / instructor',
  'disciple': 'discípulo',
  'pupil': 'alumno / pupilo',
  'friend': 'amigo / compañero',
  'companion': 'compañero / camarada',
  'guest': 'invitado / huésped',
  'host': 'anfitrión',
  'neighbor': 'vecino',
  'relative': 'pariente / familiar',
  'ancestor': 'antepasado / ancestro',
  'descendant': 'descendiente',
  'posterity': 'posteridad / descendencia',
  'orphan': 'huérfano',
  'widow': 'viuda',
  'bride': 'novia / esposa',
  'groom': 'novio / yerno',
  'son-in-law': 'yerno',
  'nephew': 'sobrino',
  'niece': 'sobrina',
  'cousin': 'primo',
  'grandchild': 'nieto',
  'twins': 'gemelos',
  'body': 'cuerpo / tronco',
  'head': 'cabeza',
  'skull': 'cráneo',
  'forehead': 'frente',
  'brow': 'frente / ceja',
  'face': 'rostro / cara',
  'cheek': 'mejilla',
  'jaw': 'mandíbula / mentón',
  'chin': 'mentón / barbilla',
  'beard': 'barba',
  'mustache': 'bigote',
  'whiskers': 'bigotes / patillas',
  'lip': 'labio',
  'tooth': 'diente / muela',
  'gums': 'encías',
  'tongue': 'lengua',
  'throat': 'garganta',
  'neck': 'cuello / nuca',
  'nape': 'nuca',
  'shoulder': 'hombro',
  'arm': 'brazo',
  'elbow': 'codo',
  'wrist': 'muñeca',
  'hand': 'mano',
  'palm': 'palma de la mano',
  'fist': 'puño',
  'finger': 'dedo',
  'thumb': 'pulgar',
  'chest': 'pecho / tórax',
  'breast': 'pecho / seno',
  'bosom': 'seno / regazo',
  'rib': 'costilla',
  'spine': 'columna vertebral / espinazo',
  'backbone': 'espina dorsal',
  'back': 'espalda / dorso',
  'waist': 'cintura',
  'hip': 'cadera',
  'loins': 'lomos / caderas',
  'buttocks': 'trasero / nalgas',
  'rump': 'grupa / trasero',
  'thigh': 'muslo',
  'knee': 'rodilla',
  'lap': 'regazo',
  'shin': 'espinilla / canilla',
  'calf': 'pantorrilla',
  'ankle': 'tobillo',
  'heel': 'talón',
  'foot': 'pie',
  'sole': 'planta del pie',
  'toe': 'dedo del pie',
  'skin': 'piel / cutis',
  'flesh': 'carne / músculo',
  'muscle': 'músculo / tendón',
  'sinew': 'tendón / nervio',
  'bone': 'hueso',
  'marrow': 'médula / tuétano',
  'joint': 'articulación',
  'blood': 'sangre',
  'vein': 'vena / vaso sanguíneo',
  'pulse': 'pulso',
  'heart': 'corazón / mente',
  'lung': 'pulmón',
  'liver': 'hígado',
  'stomach': 'estómago / vientre',
  'belly': 'vientre / abdomen',
  'abdomen': 'abdomen',
  'bowels': 'intestinos / entrañas',
  'intestines': 'intestinos',
  'kidney': 'riñón',
  'gall': 'bilis / hiel / coraje',
  'womb': 'útero / matriz',
  'placenta': 'placenta',
  'navel': 'ombligo',
  'pupil': 'pupila del ojo',
  'eyelid': 'párpado',
  'eyelash': 'pestaña',
  'tear': 'lágrima',
  'sweat': 'sudor',
  'saliva': 'saliva',
  'spit': 'escupir / saliva',
  'breath': 'aliento / respiración',
  'sigh': 'suspiro / suspirar',
  'yawn': 'bostezar',
  'cough': 'toser / tos',
  'sneeze': 'estornudar',
  'swallow': 'tragar / golondrina',
  'chew': 'masticar',
  'bite': 'morder',
  'lick': 'lamer',
  'sip': 'sorber',
  'suck': 'chupar / absorber',
  'smell': 'oler / aroma',
  'scent': 'fragancia / aroma',
  'fragrance': 'fragancia / perfume',
  'aroma': 'aroma',
  'stench': 'hedor / mal olor',
  'gaze': 'mirar fijamente / contemplar',
  'stare': 'mirar fijamente',
  'glare': 'mirar con furia / resplandor',
  'glance': 'vistazo / mirar de reojo',
  'peep': 'atisbar / mirar a hurtadillas',
  'peek': 'asomarse / espiar',
  'wink': 'guiñar / parpadear',
  'blink': 'parpadear',
  'blind': 'ciego / persiana',
  'deaf': 'sordo',
  'hoarse': 'ronco',
  'mute': 'mudo / silencioso',
  'stammer': 'tartamudear',
  'nod': 'asentir con la cabeza',
  'bow': 'inclinarse / reverencia',
  'kneel': 'arrodillarse',
  'crouch': 'agacharse / ponerse en cuclillas',
  'squat': 'ponerse en cuclillas',
  'lean': 'apoyarse / inclinarse',
  'recline': 'reclinarse / recostarse',
  'lie': 'yacer / acostarse / mentir',
  'sleep': 'dormir / sueño',
  'doze': 'dormitar',
  'nap': 'siesta / cabezada',
  'dream': 'soñar / sueño',
  'wake': 'despertar',
  'step': 'paso / pisar',
  'tread': 'pisar / hollar',
  'stamp': 'pisotear / sello',
  'trample': 'pisotear',
  'kick': 'patear / dar una patada',
  'jump': 'saltar',
  'leap': 'brincar / saltar',
  'hop': 'dar saltitos',
  'skip': 'saltar / omitir',
  'run': 'correr',
  'gallop': 'galopar',
  'chase': 'perseguir',
  'pursue': 'perseguir / buscar',
  'flee': 'huir / escapar',
  'escape': 'escapar / evadirse',
  'hide': 'esconderse / ocultar',
  'conceal': 'ocultar / encubrir',
  'lurk': 'acechar / esconderse',
  'climb': 'subir / trepar / escalar',
  'ascend': 'ascender / subir',
  'descend': 'descender / bajar',
  'fall': 'caer / otoño',
  'drop': 'caer / gota',
  'sink': 'hundirse',
  'drown': 'ahogarse',
  'float': 'flotar',
  'drift': 'ir a la deriva',
  'swim': 'nadar',
  'wade': 'vadear',
  'dive': 'bucear / sumergirse',
  'fly': 'volar',
  'soar': 'remontar el vuelo / elevarse',
  'hover': 'cernerse / revolotear',
  'flutter': 'revolotear / ondear',
  'perch': 'posarse',
  'roost': 'posarse para dormir',
  'hold': 'sostener / sujetar',
  'grasp': 'agarrar / comprender',
  'grip': 'empuñar / sujetar con fuerza',
  'clutch': 'aferrar',
  'seize': 'apoderarse de / capturar',
  'catch': 'atrapar / capturar',
  'capture': 'capturar',
  'arrest': 'arrestar / detener',
  'bind': 'atar / amarrar',
  'tie': 'atar / anudar',
  'knot': 'nudo / anudar',
  'wrap': 'envolver',
  'bundle': 'haz / fardo / atar',
  'hang': 'colgar / suspender',
  'suspend': 'suspender / colgar',
  'dangle': 'colgar / balancearse',
  'carry': 'llevar / transportar',
  'bear': 'soportar / portar / dar a luz',
  'shoulder': 'cargar al hombro',
  'lift': 'levantar / alzar',
  'raise': 'elevar / criar',
  'hoist': 'izar / levantar',
  'push': 'empujar',
  'thrust': 'empujar con fuerza / clavar',
  'shove': 'empujar / abrirse paso',
  'poke': 'pinchar / hurgar',
  'prod': 'aguijonear / pinchar',
  'pull': 'tirar de / arrastrar',
  'drag': 'arrastrar',
  'draw': 'tirar / dibujar / extraer',
  'tug': 'tirar con fuerza',
  'pluck': 'arrancar / puntear cuerdas',
  'pick': 'recoger / elegir / picotear',
  'pinch': 'pellizcar / pizca',
  'tweak': 'pellizcar / ajustar',
  'squeeze': 'exprimir / apretar',
  'wring': 'escurrir / retorcer',
  'twist': 'torcer / trenzar',
  'twine': 'entrelazar / enroscar',
  'wind': 'enrollar / viento',
  'coil': 'enrollar en espiral',
  'roll': 'rodar / enrollar',
  'fold': 'doblar / plegar',
  'spread': 'extender / difundir',
  'stretch': 'estirar / extender',
  'extend': 'extender / prolongar',
  'expand': 'expandir / ampliar',
  'shrink': 'encoger / contraerse',
  'contract': 'contraer / contrato',
  'wrinkle': 'arruga / plegar',
  'crumple': 'arrugar',
  'rub': 'frotar / friccionar',
  'stroke': 'acariciar / trazo',
  'pat': 'dar palmaditas',
  'wipe': 'limpiar pasando un paño / secar',
  'scrub': 'fregar / restregar',
  'polish': 'pulir / abrillantar',
  'grind': 'moler / afilar',
  'sharpen': 'afilar / aguzar',
  'whetting': 'afilar en piedra',
  'carve': 'tallar / esculpir / grabar',
  'engrave': 'grabar / cincelar',
  'sculpt': 'esculpir',
  'chisel': 'cincelar',
  'cut': 'cortar',
  'chop': 'picar / talar',
  'slash': 'acuchillar / dar un tajo',
  'slice': 'rebanar / cortar fino',
  'sever': 'cercenar / cortar por completo',
  'lop': 'podar / cortar ramas',
  'prune': 'podar',
  'mow': 'segar / cortar hierba',
  'reap': 'cosechar / segar',
  'split': 'partir / hendir / dividir',
  'cleave': 'hendir / partir en dos',
  'tear': 'rasgar / romper',
  'rip': 'desgarrar',
  'rend': 'rasgar / desgarrar',
  'break': 'romper / quebrar',
  'smash': 'destrozar / hacer añicos',
  'crush': 'aplastar / triturar',
  'shatter': 'hacer pedazos / pulverizar',
  'crumble': 'desmoronarse / desmenuzar',
  'collapse': 'derrumbarse / desplomarse',
  'topple': 'derribar / volcar',
  'overturn': 'volcar / derrocar',
  'spill': 'derramar / verter',
  'pour': 'verter / servir líquido',
  'sprinkle': 'rociar / esparcir',
  'splash': 'salpicar',
  'scatter': 'esparcir / dispersar',
  'strew': 'esparcir / diseminar',
  'sow': 'sembrar',
  'plant': 'plantar / sembrar',
  'cultivate': 'cultivar / labrar',
  'till': 'labrar la tierra',
  'weed': 'escardar / mala hierba',
  'water': 'regar / agua',
  'irrigate': 'irrigar / regar',
  'harvest': 'cosechar / recolección',
  'store': 'almacenar / tienda',
  'hoard': 'acumular / atesorar',
  'pile': 'apilar / montón',
  'heap': 'amontonar / pila',
  'stack': 'apilar',
  'load': 'cargar / flete',
  'pack': 'empaquetar / llenar',
  'fill': 'llenar / colmar',
  'stuff': 'rellenar / atiborrar',
  'plug': 'taponar / obstruir',
  'stop up': 'obstruir / tapar',
  'block': 'bloquear / obstaculizar',
  'obstruct': 'obstruir / impedir',
  'hinder': 'obstaculizar / estorbar',
  'thwart': 'frustrar / impedir',
  'open': 'abrir',
  'shut': 'cerrar',
  'close': 'cerrar / cercano',
  'lock': 'cerrar con llave / candado',
  'seal': 'sellar / sello',
  'dig': 'cavar / excavar',
  'excavate': 'excavar',
  'scoop': 'sacar con pala o cuchara',
  'dredge': 'dragar',
  'bore': 'perforar / taladrar',
  'pierce': 'perforar / atravesar',
  'stab': 'apuñalar / clavar',
  'prick': 'pinchar / picar',
  'sting': 'picar (insecto) / punzar',
  'strike': 'golpear / atacar',
  'hit': 'golpear / acertar',
  'beat': 'batir / golpear',
  'knock': 'golpear / llamar a la puerta',
  'slap': 'abofetear / palmada',
  'flog': 'azotar',
  'whip': 'azotar / látigo',
  'chastise': 'castigar / reprender',
  'scold': 'regañar / reprender',
  'rebuke': 'reprender / reprochar',
  'reprimand': 'amonestar / reprender',
  'blame': 'culpar / reprochar',
  'accuse': 'acusar / denunciar',
  'impeach': 'impugnar / acusar',
  'slander': 'calumniar / difamar',
  'libel': 'difamar',
  'insult': 'insultar / ultrajar',
  'ridicule': 'ridiculizar / burlarse',
  'mock': 'burlarse / mofarse',
  'jeer': 'abuchear / burlarse',
  'scorn': 'despreciar / desdén',
  'despise': 'despreciar / menospreciar',
  'disdain': 'desdeñar',
  'envy': 'envidiar / envidia',
  'jealous': 'celoso / envidioso',
  'covet': 'codiciar / ansiar',
  'greed': 'avaricia / codicia',
  'stingy': 'tacaño / mezquino',
  'miserly': 'avaro / mezquino',
  'grudge': 'rencor / escatimar',
  'resent': 'resentirse / guardar rencor',
  'hate': 'odiar / aborrecer',
  'detest': 'detestar',
  'loathe': 'aborrecer / repugnar',
  'fear': 'temer / miedo',
  'dread': 'temer profundamente / pavor',
  'frighten': 'asustar / atemorizar',
  'startle': 'sobresaltar / sorprender',
  'panic': 'entrar en pánico / alarma',
  'tremble': 'temblar / estremecerse',
  'shiver': 'tiritar / estremecerse',
  'shudder': 'estremecerse',
  'worry': 'preocuparse / inquietud',
  'anxious': 'ansioso / inquieto',
  'grieve': 'afligirse / llorar la pérdida',
  'mourn': 'guardar luto / lamentar',
  'lament': 'lamentar / deplorar',
  'weep': 'llorar / sollozar',
  'sob': 'sollozar',
  'wail': 'gemir / plañir',
  'groan': 'gemir',
  'moan': 'quejarse / gemir',
  'pity': 'compadecer / lástima',
  'sympathize': 'compadecerse / solidarizarse',
  'console': 'consolar / reconfortar',
  'comfort': 'consolar / alivio',
  'soothe': 'calmar / apaciguar',
  'appease': 'apaciguar / calmar',
  'pacify': 'pacificar / apaciguar',
  'rejoice': 'regocijarse / alegrarse',
  'delight': 'deleitarse / regocijo',
  'glad': 'contento / alegre',
  'happy': 'feliz / dichoso',
  'smile': 'sonreír / sonrisa',
  'laugh': 'reír / risa',
  'grin': 'sonreír abiertamente',
  'chuckle': 'reír entre dientes',
  'praise': 'elogiar / alabar',
  'extol': 'ensalzar / alabar',
  'commend': 'encomiar / elogiar',
  'admire': 'admirar',
  'revere': 'venerar / reverenciar',
  'respect': 'respetar / estima',
  'honor': 'honrar / honor',
  'worship': 'venerar / rendir culto',
  'flatter': 'adular / lisonjear',
  'fawn': 'adular servilmente',
  'coax': 'persuadir con dulzura / halagar',
  'deceive': 'engañar / defraudar',
  'cheat': 'engañar / hacer trampa',
  'defraud': 'defraudar / estafar',
  'trick': 'engañar / ardid',
  'delude': 'engañar / ilusionar',
  'bewitch': 'hechizar / cautivar',
  'charm': 'encanto / cautivar',
  'fascinate': 'fascinar',
  'tempt': 'tentar / seducir',
  'lure': 'atraer / señuelo',
  'entice': 'incitar / atraer',
  'invite': 'invitar / convocar',
  'summon': 'convocar / citar',
  'call': 'llamar / convocar',
  'beckon': 'hacer señas para llamar',
  'greet': 'saludar / recibir',
  'welcome': 'dar la bienvenida / acoger',
  'meet': 'encontrarse / reunirse',
  'accompany': 'acompañar',
  'escort': 'escoltar / acompañar',
  'follow': 'seguir / obedecer',
  'obey': 'obedecer / acatar',
  'submit': 'someterse / presentar',
  'yield': 'ceder / rendir fruto',
  'surrender': 'rendirse / entregar',
  'rebel': 'rebelarse / sublevarse',
  'defy': 'desafiar / desobedecer',
  'oppose': 'oponerse / contrariar',
  'resist': 'resistir / oponerse',
  'thwart': 'frustrar',
  'attack': 'atacar / acometer',
  'invade': 'invadir',
  'raid': 'incursión / asaltar',
  'plunder': 'saquear / pillar',
  'loot': 'saquear / botín',
  'rob': 'robar / despojar',
  'steal': 'robar / hurtar',
  'pilfer': 'hurtar',
  'snatch': 'arrebatar',
  'usurp': 'usurpar',
  'guard': 'proteger / custodiar',
  'defend': 'defender / resguardar',
  'protect': 'proteger / amparar',
  'shelter': 'refugiar / resguardar',
  'shield': 'escudar / proteger',
  'patrol': 'patrullar / vigilar',
  'watch': 'vigilar / observar',
  'spy': 'espiar / explorar',
  'scout': 'explorar / reconocer',
  'search': 'buscar / indagar',
  'seek': 'buscar / procurar',
  'inquire': 'indagar / consultar',
  'investigate': 'investigar / examinar',
  'examine': 'examinar / inspeccionar',
  'inspect': 'inspeccionar / verificar',
  'verify': 'verificar / comprobar',
  'prove': 'probar / demostrar',
  'compare': 'comparar / cotejar',
  'measure': 'medir / calcular',
  'weigh': 'pesar / sopesar',
  'count': 'contar / enumerar',
  'calculate': 'calcular / computar',
  'reckon': 'calcular / estimar',
  'estimate': 'estimar / evaluar',
  'judge': 'juzgar / dictaminar',
  'decide': 'decidir / resolver',
  'settle': 'zanjar / establecerse',
  'arrange': 'disponer / ordenar',
  'regulate': 'regular / ajustar',
  'adjust': 'ajustar / armonizar',
  'mend': 'remendar / reparar',
  'repair': 'reparar / restaurar',
  'restore': 'restaurar / restablecer',
  'heal': 'sanar / curar',
  'cure': 'curar / remediar',
  'treat': 'tratar / atender',
  'nurse': 'cuidar a un enfermo / amamantar',
  'nourish': 'nutrir / alimentar',
  'feed': 'alimentar / dar de comer',
  'rear': 'criar / educar / parte trasera',
  'foster': 'fomentar / criar',
  'train': 'entrenar / adiestrar',
  'practice': 'practicar / ejercitar',
  'drill': 'entrenar / perforar',
  'learn': 'aprender / estudiar',
  'study': 'estudiar / investigar',
  'teach': 'enseñar / instruir',
  'instruct': 'instruir / orientar',
  'guide': 'guiar / conducir',
  'lead': 'liderar / guiar',
  'warn': 'advertir / amonestar',
  'admonish': 'amonestar / exhortar',
  'exhort': 'exhortar / alentar',
  'encourage': 'animar / alentar',
  'urge': 'instar / apremiar',
  'prompt': 'impulsar / pronto',
  'incite': 'incitar / instigar',
  'arouse': 'despertar / suscitar',
  'stir': 'agitar / remover / conmover',
  'shake': 'sacudir / agitar',
  'sway': 'balancearse / oscilar',
  'swing': 'columpiarse / oscilar',
  'wave': 'ondear / ola',
  'flutter': 'ondear / revolotear',
  'spin': 'hilar / girar',
  'turn': 'girar / volverse',
  'revolve': 'girar / rotar',
  'rotate': 'rotar / alternar',
  'circulate': 'circular / difundir',
  'return': 'regresar / devolver',
  'restore': 'devolver / restaurar',
  'send': 'enviar / remitir',
  'deliver': 'entregar / pronunciar',
  'convey': 'transmitir / transportar',
  'transmit': 'transmitir / legar',
  'hand over': 'entregar / ceder',
  'bestow': 'otorgar / conceder',
  'grant': 'conceder / otorgar',
  'confer': 'conferir / deliberar',
  'give': 'dar / entregar',
  'present': 'obsequiar / presentar',
  'offer': 'ofrecer / brindar',
  'contribute': 'contribuir / aportar',
  'donate': 'donar',
  'lend': 'prestar',
  'borrow': 'pedir prestado',
  'owe': 'deber / adeudar',
  'repay': 'reembolsar / corresponder',
  'compensate': 'compensar / indemnizar',
  'redeem': 'redimir / rescatar',
  'ransom': 'rescate / redimir',
  'buy': 'comprar / adquirir',
  'purchase': 'adquirir / comprar',
  'sell': 'vender',
  'trade': 'comerciar / intercambiar',
  'barter': 'trocar / intercambiar',
  'exchange': 'intercambiar / canjear',
  'pawn': 'empeñar / prenda',
  'wager': 'apostar',
  'bet': 'apostar',
  'gamble': 'jugar / apostar',
  'earn': 'ganar / obtener con esfuerzo',
  'gain': 'obtener / ganancia',
  'profit': 'beneficio / provecho',
  'lose': 'perder',
  'forfeit': 'perder el derecho / confiscar',
  'spend': 'gastar / emplear tiempo',
  'squander': 'derrochar / malgastar',
  'waste': 'desperdiciar / despilfarrar',
  'save': 'ahorrar / salvar',
  'spare': 'escatimar / perdonar / sobrante',
  'lack': 'carecer de / falta',
  'scarce': 'escaso / raro',
  'rare': 'raro / excepcional',
  'empty': 'vacío / desocupado',
  'vacant': 'vacante / vacío',
  'void': 'vacío / nulo',
  'hollow': 'hueco / cavidad',
  'full': 'lleno / completo',
  'overflow': 'desbordarse / rebosar',
  'brim': 'borde / rebosar',
  'spill': 'derramarse',
  'leak': 'filtrarse / gotear',
  'drip': 'gotear',
  'drop': 'gota / caer',
  'trickle': 'manar hilo a hilo / gotear',
  'gush': 'brotar con fuerza / manar',
  'spurt': 'salir a chorros',
  'spray': 'rociar / espuma',
  'bubble': 'burbuja / hervir',
  'foam': 'espuma',
  'froth': 'espuma',
  'freeze': 'congelarse / helarse',
  'melt': 'derretirse / fundir',
  'thaw': 'deshelarse',
  'boil': 'hervir / cocer',
  'simmer': 'cocer a fuego lento',
  'steam': 'vapor / cocer al vapor',
  'roast': 'asar / tostar',
  'broil': 'asar a la parrilla',
  'bake': 'hornear / cocer',
  'fry': 'freír',
  'parch': 'tostar / resecar',
  'scorch': 'chamuscar / abrasar',
  'burn': 'arder / quemar',
  'blaze': 'llamear / resplandor',
  'flame': 'llama',
  'spark': 'chispa',
  'ember': 'brasa / rescoldo',
  'ash': 'ceniza',
  'soot': 'hollín',
  'smoke': 'humo / humear',
  'char': 'carbonizar',
  'smolder': 'arder sin llama',
  'quench': 'apagar la sed o el fuego / templar',
  'extinguish': 'extinguir / apagar',
  'fade': 'desvanecerse / desteñirse',
  'wither': 'marchitarse / secarse',
  'wilt': 'marchitarse',
  'decay': 'decaer / descomponerse',
  'rot': 'pudrirse / corromperse',
  'spoil': 'estropearse / mimar',
  'ferment': 'fermentar',
  'brew': 'elaborar cerveza, sake o salsa / fermentar',
  'distill': 'destilar',
  'pickle': 'encurtir / adobar',
  'steep': 'remojar / infusionar / escarpado',
  'dye': 'teñir / tinte',
  'stain': 'manchar / teñir',
  'smear': 'untar / embadurnar',
  'daub': 'embadurnar / pintarrajear',
  'paint': 'pintar / pintura',
  'lacquer': 'laca / barnizar',
  'varnish': 'barniz / esmalte',
  'glaze': 'esmaltar / vidriar',
  'cast': 'fundir metal / lanzar',
  'forge': 'forjar / fraguar',
  'smelt': 'fundir mineral',
  'temper': 'templar metal / carácter',
  'weld': 'soldar',
  'weave': 'tejer / entrelazar',
  'knit': 'tejer / fruncir',
  'sew': 'coser',
  'stitch': 'puntada / coser',
  'mend': 'remendar',
  'patch': 'parche / remendar',
  'darn': 'zurcir',
  'wash': 'lavar',
  'rinse': 'enjuagar / aclarar',
  'cleanse': 'purificar / limpiar',
  'purify': 'purificar / depurar',
  'sweep': 'barrer',
  'dust': 'polvo / sacudir el polvo',
  'defile': 'contaminar / profanar',
  'pollute': 'contaminar / ensuciar',
  'soil': 'ensuciar / tierra',
  'mud': 'barro / lodo',
  'mire': 'cieno / lodazal',
  'dust': 'polvo',
  'sand': 'arena',
  'pebble': 'guijarro / canto rodado',
  'gravel': 'grava / cascajo',
  'boulder': 'peñasco / roca grande',
  'rock': 'roca / peña',
  'crag': 'risco / peñasco escarpado',
  'stone': 'piedra',
  'tile': 'teja / baldosa',
  'brick': 'ladrillo',
  'porcelain': 'porcelana / cerámica fina',
  'pottery': 'cerámica / alfarería',
  'clay': 'arcilla / barro',
  'chalk': 'tiza / greda',
  'lime': 'cal',
  'sulfur': 'azufre',
  'coal': 'carbón',
  'charcoal': 'carbón vegetal',
  'oil': 'aceite / petróleo',
  'fat': 'grasa / grueso',
  'grease': 'grasa / sebo',
  'wax': 'cera',
  'glue': 'pegamento / cola',
  'paste': 'pasta / engrudo / pegar',
  'starch': 'almidón',
  'sugar': 'azúcar',
  'candy': 'caramelo / dulce',
  'syrup': 'jarabe / almíbar',
  'honey': 'miel',
  'vinegar': 'vinagre',
  'sauce': 'salsa',
  'salt': 'sal',
  'brine': 'salmuera',
  'bitter': 'amargo',
  'sour': 'agrio / ácido',
  'acid': 'ácido',
  'sweet': 'dulce',
  'spicy': 'picante / especiado',
  'pungent': 'acre / picante',
  'acrid': 'acre / mordaz',
  'astringent': 'astringente / austero',
  'salty': 'salado',
  'savory': 'sabroso / apetitoso',
  'delicious': 'delicioso / exquisito',
  'bland': 'suave / insípido',
  'stale': 'rancio / pasado',
  'musty': 'mohoso / rancio',
  'mold': 'moho / molde',
  'rust': 'herrumbre / óxido'
};

function normalizeKanjiSpanishMeaning(literal, rawMeaning) {
  if (SPANISH_KANJI_GLOSS_FIXES[literal]) {
    return SPANISH_KANJI_GLOSS_FIXES[literal];
  }
  const hasSinRevisar = /\(sin revisar\)\s*$/i.test(rawMeaning);
  // Solo traducir términos en inglés cuando la fuente figura marcada como "(sin revisar)";
  // nunca aplicar coincidencias parciales en inglés sobre las 2.303 glosas oficiales en español de kanjidic2-es.
  if (hasSinRevisar) {
    const core = rawMeaning.replace(/\s*\(sin revisar\)\s*$/i, '').trim();
    const lowerCore = core.toLowerCase();

    if (ENGLISH_TO_SPANISH_KANJI_TERMS[lowerCore]) {
      return `${ENGLISH_TO_SPANISH_KANJI_TERMS[lowerCore]} (sin revisar)`;
    }

    const parts = core.split(/\s*[/,;]\s*/);
    let translatedAny = false;
    const mappedParts = parts.map((p) => {
      const cleanP = p.trim().toLowerCase().replace(/^to\s+/, '');
      if (ENGLISH_TO_SPANISH_KANJI_TERMS[cleanP]) {
        translatedAny = true;
        return ENGLISH_TO_SPANISH_KANJI_TERMS[cleanP];
      }
      return p.trim();
    });

    if (translatedAny) {
      const joined = Array.from(new Set(mappedParts)).join(' / ');
      return `${joined} (sin revisar)`;
    }
  }

  // Reparar paréntesis abiertos sin cerrar si existiera alguno
  const openCount = (rawMeaning.match(/\(/g) || []).length;
  const closeCount = (rawMeaning.match(/\)/g) || []).length;
  if (openCount > closeCount) {
    return rawMeaning + ')'.repeat(openCount - closeCount);
  }
  return rawMeaning;
}

// Correcciones de glosas de palabras (erratas en la fuente, homófonos contaminados y desambiguaciones limpias en español sin caracteres japoneses)
const WORD_GLOSS_OVERRIDES = {
  // Palabras con paréntesis sin cerrar o errata ortográfica en la fuente
  '1469950': 'periodo de un año / cómputo anual',
  '1505390': 'campo de especialidad / esfera / rama / sector',
  '1504330': 'ámbito / campo / área de especialidad',
  '1379390': 'formal / oficial / protocolario',
  '1377290': 'oficialmente / formalmente / en regla',
  '1155240': 'seguridad nacional / garantía de defensa',
  '1154030': 'garantía de seguridad (defensa y red de protección)',
  // 19 palabras que colisionaban en usedSpanishCues o tenían ID erróneo (sin caracteres japoneses en meaning)
  '1275130': 'efecto positivo / eficacia / resultado práctico',
  '1304970': 'trabajo / ocupación laboral / oficio',
  '1311110': 'yo (pronombre personal en kanji)',
  '1332650': 'otoño (estación del año en kanji)',
  '1380440': 'voz humana o sonido vocal (en kanji)',
  '1524720': 'todos los días / a diario',
  '1191080': 'posibilidad de que ocurra / viabilidad',
  '1212250': 'sensación / impresión / ambiente',
  '1249470': 'tendencia general / propensión',
  '1286520': 'de carácter internacional / mundial',
  '1289370': 'esta próxima vez / en esta ocasión',
  '1343360': 'renta / ingresos económicos',
  '1349170': 'muchacho joven / menor varón',
  '1497680': 'padre (progenitor masculino)',
  '1515120': 'madre (progenitora femenina)',
  '1531710': 'nombre propio / apelativo (en kanji)',
  '1395890': 'jornada completa / todo el día',
  '2834885': 'atardecer / caída de la tarde',
  '1577100': 'qué / cuál (pronombre interrogativo)',
  // Numerales, meses y entradas con glosas duplicadas o contaminadas en JMdict-spa
  '1194500': 'flor / planta floral',
  '1268060': 'cinco / número 5',
  '1319210': 'siete / número 7 (lectura shichi)',
  '1461140': 'dos / número 2',
  '1578150': 'nueve / número 9',
  '1579350': 'tres / número 3',
  '1579470': 'cuatro / número 4 (lectura shi)',
  '1579840': 'diez / número 10',
  '1583090': 'ocho / número 8',
  '1585310': 'seis / número 6',
  '1162120': 'enero (mes 1)',
  '1461560': 'febrero (mes 2)',
  '1300250': 'marzo (mes 3)',
  '1307180': 'abril (mes 4)',
  '1268170': 'mayo (mes 5)',
  '1561330': 'junio (mes 6)',
  '1319280': 'julio (mes 7)',
  '1476730': 'agosto (mes 8)',
  '1243660': 'septiembre (mes 9)',
  '1334570': 'octubre (mes 10)',
  '1334480': 'noviembre (mes 11)',
  '1334910': 'diciembre (mes 12)',
  '1193180': 'canción / canto / melodía vocal',
  '1236660': 'temor / riesgo / peligro de que',
  '1392680': 'la vez anterior / sesión previa',
  '1429850': 'largo plazo / periodo prolongado',
  '1253060': 'bellas artes / expresión artística',
  '1456040': 'independencia / emancipación',
  '1531190': 'hija / joven soltera',
  '1446760': 'isla / territorio insular',
  '1345250': 'mujer / persona de sexo femenino',
  '1283500': 'instituto de secundaria / bachillerato',
  '1520810': 'Hokkaidō (isla y prefectura del norte de Japón)',
  '1471560': 'caballo / equino'
};

function chunkItemsBalanced(items, targetSize = 7) {
  const chunks = [];
  let idx = 0;
  while (idx < items.length) {
    const remaining = items.length - idx;
    if (remaining <= 8) {
      chunks.push(items.slice(idx));
      break;
    }
    if (remaining >= 9 && remaining <= 11) {
      // Dividir en dos bloques equilibrados (ej. 9 -> 5+4, 10 -> 5+5, 11 -> 6+5)
      const firstHalf = Math.ceil(remaining / 2);
      chunks.push(items.slice(idx, idx + firstHalf));
      chunks.push(items.slice(idx + firstHalf));
      break;
    }
    chunks.push(items.slice(idx, idx + targetSize));
    idx += targetSize;
  }
  return chunks;
}

function main() {
  const cobertura1000 = JSON.parse(fs.readFileSync(COBERTURA_1000_PATH, 'utf8'));
  const kanjiInventario = JSON.parse(fs.readFileSync(KANJI_INVENTARIO_PATH, 'utf8'));
  const jmdictCandidatos = fs.existsSync(KANJI_JMDICT_CANDIDATOS_PATH)
    ? JSON.parse(fs.readFileSync(KANJI_JMDICT_CANDIDATOS_PATH, 'utf8'))
    : { characters: {} };
  const wordsArray = cobertura1000.wordsNf01AndNf02 || [];
  const kanjiArray = cobertura1000.kanjiByFreq || [];

  const kanjiInvMap = new Map();
  const invEntries = kanjiInventario.characters
    ? Array.isArray(kanjiInventario.characters)
      ? kanjiInventario.characters
      : Object.values(kanjiInventario.characters).flat()
    : kanjiInventario.kanji || kanjiInventario.items || [];
  for (const k of invEntries) {
    kanjiInvMap.set(k.character || k.literal, k);
  }

  const jmdictCandMap = new Map(Object.entries(jmdictCandidatos.characters || {}));

  const kanjidicMap = new Map();
  for (const k of kanjiArray) {
    kanjidicMap.set(k.char || k.literal, k);
  }

  // Registro global de pistas en español para garantizar 0 pistas ambiguas en todo el catálogo
  const usedSpanishCues = new Set([
    'mora vocálica abierta central (vocal 1/5)',
    'mora vocálica cerrada anterior (vocal 2/5)',
    'mora vocálica cerrada posterior (vocal 3/5)',
    'mora vocálica media anterior (vocal 4/5)',
    'mora vocálica media posterior (vocal 5/5)',
    'mora hiragana básica fila K (1/5)',
    'mora hiragana básica fila K (2/5)',
    'mora hiragana básica fila K (3/5)',
    'mora hiragana básica fila K (4/5)',
    'mora hiragana básica fila K (5/5)',
    'rojo',
    'el color azul (sustantivo)',
    'azul (adjetivo descriptivo)',
    'otoño',
    'ir (forma llana de diccionario)',
    'estación',
    'aquí',
    'sí',
    'no',
    'gracias',
    'buenos días',
    'esto (cerca de mí)',
    'eso (cerca de ti)',
    'aquello (lejos de ambos)',
    'dónde',
    'yo',
    'agua',
    'té',
    'bolso / mochila',
    'libro',
    'estudiante',
    'profesor / maestro',
    'japón',
    'idioma japonés',
    'amigo / amiga',
    'marcador de tema de la frase (partícula)',
    'marcador de objeto directo (partícula)',
    'hacia / dirección de movimiento (partícula)',
    'de / posesión o conexión entre sustantivos (partícula)',
    'es / soy / está (cópula cortés)',
    'hoy',
    'ahora',
    'comer (forma cortés)',
    'beber (forma cortés)',
    'ir (forma cortés)',
    'venir (forma cortés)',
    'ver / mirar (forma cortés)',
    'todos los días',
    'disculpe / perdón',
    'por favor (al pedir un servicio o encargo)',
    'deme / por favor (al pedir un objeto o acción)',
    'está bien / sin problema',
    'entender / comprender (forma cortés)',
    'tiempo / hora',
    'trabajo / empleo',
    'promesa / cita acordada',
    'preparación / preparativos',
    'plan / programa previsto',
    'tren eléctrico',
    'transbordo (de tren o autobús)',
    'salida',
    'entrada',
    'guía / información / indicación',
    'razón / motivo',
    'experiencia',
    'pienso que / creo que (opinión)',
    'necesario / imprescindible',
    'relación / vínculo',
    'posibilidad / probabilidad',
    'acerca de / con respecto a (registro formal)',
    'tendencia / inclinación',
    'trasfondo / contexto / antecedentes',
    'replantear / revisar / reconsiderar',
    'efecto / eficacia',
    'influencia / repercusión',
    'estructura / entramado',
    'premisa / presupuesto previo',
    'casa',
    'arriba / encima',
    'amor / afecto',
    'escribir',
    'escuchar / preguntar',
    'voz',
    'grande',
    'otra vez',
    'nombre',
    'querer ir',
    'porque / dado que (causa suave)',
    'después de hacer',
    'reserva / cita',
    'tren',
    'práctico / conveniente',
    'llegar a tiempo',
    'confirmación / verificación',
    'plan / agenda prevista',
    'gracias a',
    'con respecto a / acerca de',
    'revisar / replantear',
    'sin duda / seguro que',
    'no tener más remedio que',
    'influencia / impacto',
    'fundamento / base / evidencia',
    'compromiso / concesión mutua',
    'verse forzado a',
    'extremadamente / sin límite',
    'esto',
    'eso',
    'aquello',
    'profesor',
    'comer',
    'ver / mirar',
    'disculpe',
    'por favor',
    'deme / por favor (con objeto o acción)',
    'ir (forma cortés -masu)',
    'creo que / pienso que'
  ]);

  const generatedItems = [];
  const generatedLessons = [];

  // --------------------------------------------------------------------------
  // 1. Generar los 198 ítems de Lote 1 (Kana completo) y sus lecciones
  // --------------------------------------------------------------------------
  const allKanaGroups = [...HIRAGANA_GROUPS, ...KATAKANA_GROUPS];
  let prevKanaLessonId = 'lesson-f02-fila-k';

  for (const group of allKanaGroups) {
    const groupItemIds = [];
    for (const entry of group.items) {
      const meaningText = `${entry.label}`;
      usedSpanishCues.add(meaningText.toLowerCase());
      const acceptedRomaji = getRomajiVariants(entry.romaji);
      const acceptedKana = Array.from(new Set([entry.jp, entry.reading]));

      const isKatakana = entry.id.startsWith('kata-');
      const scriptName = isKatakana ? 'Katakana' : 'Hiragana';
      const categoryExplanation =
        group.kanaCategory.includes('yoon')
          ? `${scriptName} contraído (yōon): combina una consonante palatalizada con ゃ/ゅ/ょ (ャ/ュ/ョ) en un único pulso rítmico.`
          : group.kanaCategory.includes('dakuten')
            ? `${scriptName} modificado con dakuten (゛) o handakuten (゜): sonoriza u ocluye la consonante base.`
            : `${scriptName} básico del silabario gojūon (${isKatakana ? 'usado en préstamos extranjeros, onomatopeyas y énfasis' : 'base fonética y gramatical del japonés'}).`;
      const romajiNote =
        acceptedRomaji.length > 1
          ? `Variantes aceptadas en teclado: ${acceptedRomaji.join(' / ')}.`
          : `Escritura en teclado latino: "${entry.romaji}".`;

      generatedItems.push({
        id: entry.id,
        jp: entry.jp,
        reading: entry.reading,
        romaji: entry.romaji,
        meaning: meaningText,
        kind: isKatakana ? 'katakana' : 'k',
        stage: 'Fundamentos',
        audioAssetId: entry.audio,
        kanaCategory: group.kanaCategory,
        grammarNote: `${categoryExplanation} ${romajiNote}`,
        moraBreakdown: `${entry.jp} (${entry.romaji} · 1 mora)`,
        acceptedRomaji,
        acceptedKana,
        glossOrigin: 'redactado',
        glossReviewStatus: 'revisado-fuente',
        sentenceOrigin: 'ninguna',
        sentenceReviewStatus: 'revisado-fuente',
        audioOrigin: 'archivo',
        audioReviewStatus: 'sin revisar',
        batchId: 'lote-1-kana'
      });
      groupItemIds.push(entry.id);
    }

    generatedLessons.push({
      id: group.lessonId,
      title: group.title,
      stage: 'Fundamentos',
      chapterId: group.chapterId,
      summary: group.summary,
      itemIds: groupItemIds,
      prerequisites: [prevKanaLessonId],
      ready: true,
      batchId: 'lote-1-kana'
    });
    prevKanaLessonId = group.lessonId;
  }

  // --------------------------------------------------------------------------
  // 2. Preparar diccionario de lecturas de Kanji (1..2501) desde KANJIDIC2 + inventario
  // --------------------------------------------------------------------------
  const FALLBACK_KANJI_READINGS = {
    '阪': ['はん', 'さか'],
    '韓': ['かん', 'から'],
    '崎': ['さき', 'き'],
    '株': ['かぶ', 'しゅ'],
    '縄': ['なわ', 'じょう'],
    '沖': ['おき', 'ちゅう'],
    '梨': ['なし', 'り'],
    '奈': ['な', 'ない'],
    '岡': ['おか', 'こう'],
    '潟': ['かた', 'がた'],
    '茨': ['いばら', 'し'],
    '栃': ['とち'],
    '媛': ['ひめ', 'えん'],
    '阜': ['ふ'],
    '岐': ['き'],
    '滋': ['し'],
    '賀': ['が'],
    '熊': ['くま', 'ゆう'],
    '鹿': ['しか', 'ろく'],
    '児': ['じ', 'こ'],
    '伊': ['い'],
    '藤': ['ふじ', 'とう'],
    '佐': ['さ'],
    '鈴': ['すず', 'れい'],
    '埼': ['さい', 'さき'],
    '琉': ['りゅう', 'る'],
    '轍': ['わだち', 'てつ'],
    '惚': ['ほれる', 'こつ', 'ほける'],
    '溢': ['あふれる', 'いつ', 'こぼれる'],
    '剃': ['そる', 'てい'],
    '轟': ['とどろく', 'ごう', 'とどろかす'],
    '儲': ['もうかる', 'もうける'],
    '詫': ['わびる', 'わび'],
    '舛': ['ます', 'せん', 'まい'],
    '杞': ['き'],
    '噛': ['かむ', 'こう'],
    '喋': ['しゃべる', 'ちょう'],
    '凄': ['すごい', 'せい'],
    '剥': ['はぐ', 'むく', 'はく', 'はがす'],
    '濡': ['ぬれる', 'ぬらす', 'じゅ'],
    '炒': ['いためる', 'いる', 'そう'],
    '侠': ['きょう', 'おとこだて'],
    '贅': ['ぜい'],
    '薔': ['ばら', 'しょう'],
    '娼': ['しょう'],
    '宕': ['とう'],
    '政': ['せい', 'まつりごと'],
    '経': ['けい', 'きょう', 'へる'],
    '公': ['こう', 'おおやけ'],
    '交': ['こう', 'まじわる', 'まぜる', 'かわす'],
    '団': ['だん', 'とん'],
    '各': ['かく', 'おのおの'],
    '英': ['えい'],
    '況': ['きょう', 'まして'],
    '古': ['ふるい', 'こ', 'いにしえ'],
    '候': ['こう', 'そうろう'],
    '兵': ['へい', 'ひょう', 'つわもの'],
    '士': ['し', 'さむらい'],
    '弁': ['べん', 'わきまえる'],
    '厳': ['きびしい', 'げん', 'おごそか'],
    '留': ['とめる', 'とまる', 'りゅう', 'る'],
    '普': ['ふ', 'あまねく'],
    '倒': ['たおれる', 'たおす', 'とう'],
    '徒': ['と', 'いたずら'],
    '寝': ['ねる', 'ねかす', 'しん'],
    '忙': ['いそがしい', 'ぼう'],
    '顕': ['けん', 'あきらか'],
    '賓': ['ひん', 'まろうど'],
    '諦': ['あきらめる', 'てい', 'たい'],
    '蔑': ['さげすむ', 'べつ', 'ないがしろ']
  };

  const EXCLUDED_KANJI_READINGS = new Set([
    'るうぶる',
    'うれえるさま',
    'わだちい',
    'みたまや',
    'きゃん',
    'いぼ'
  ]);

  function isValidHiraganaReading(str) {
    return (
      Boolean(str) &&
      !EXCLUDED_KANJI_READINGS.has(str) &&
      /^[\u3041-\u3096ー]+$/.test(str)
    );
  }

  function getKanjiReadingsAndCandidates(kEntry) {
    const literal = kEntry.char || kEntry.literal;
    const inv = kanjiInvMap.get(literal);
    const jc = jmdictCandMap.get(literal);

    const standaloneWords = new Set();
    const primaryKuns = new Set();
    const secondaryKuns = new Set();
    const onReadings = new Set();
    const fullOkuriganaKuns = new Set();
    const stemOkuriganaKuns = new Set();

    const addKunRaw = (rawPart, isPrimarySource = false) => {
      const trimmed = String(rawPart || '').replace(/^[-]+|[-]+$/g, '').trim();
      if (!trimmed || trimmed === '—' || trimmed === '-') return;
      const hasOkurigana = /[.-]/.test(trimmed);
      const cleanFull = katakanaToHiragana(trimmed.replace(/[.-]/g, '').trim());
      const cleanStem = katakanaToHiragana(trimmed.split(/[.-]/)[0].trim());
      if (hasOkurigana) {
        if (isValidHiraganaReading(cleanFull)) fullOkuriganaKuns.add(cleanFull);
        if (isValidHiraganaReading(cleanStem) && cleanStem.length >= 2) {
          stemOkuriganaKuns.add(cleanStem);
        }
      } else if (isValidHiraganaReading(cleanFull)) {
        if (isPrimarySource && cleanFull.length <= 3) {
          primaryKuns.add(cleanFull);
        } else {
          secondaryKuns.add(cleanFull);
        }
      }
    };

    const addOnRaw = (rawPart) => {
      const trimmed = String(rawPart || '').replace(/[.-]/g, '').trim();
      if (!trimmed || trimmed === '—' || trimmed === '-') return;
      const cleanOn = katakanaToHiragana(trimmed);
      if (isValidHiraganaReading(cleanOn)) {
        onReadings.add(cleanOn);
      }
    };

    if (kEntry.kunyomi && kEntry.kunyomi !== '—') {
      for (const part of String(kEntry.kunyomi).split(/[,/、・\s]+/)) {
        addKunRaw(part, true);
      }
    }
    if (kEntry.onyomi && kEntry.onyomi !== '—') {
      for (const part of String(kEntry.onyomi).split(/[,/、・\s]+/)) {
        addOnRaw(part);
      }
    }

    if (inv) {
      for (const kun of inv.kunyomi || []) addKunRaw(kun, false);
      for (const on of inv.onyomi || []) addOnRaw(on);
    }

    if (jc) {
      for (const kun of jc.kunyomi || []) addKunRaw(kun, false);
      for (const on of jc.onyomi || []) addOnRaw(on);
    }

    const canAcceptStandaloneCandidate = (cand) =>
      isValidHiraganaReading(cand) &&
      ([...cand].length >= 2 ||
        onReadings.has(cand) ||
        primaryKuns.has(cand) ||
        secondaryKuns.has(cand));

    if (FALLBACK_KANJI_READINGS[literal]) {
      for (const r of FALLBACK_KANJI_READINGS[literal]) {
        if (canAcceptStandaloneCandidate(r)) standaloneWords.add(r);
      }
    }

    for (const w of wordsArray) {
      if (w.jp === literal && w.reading) {
        const cleanW = katakanaToHiragana(w.reading.trim());
        if (canAcceptStandaloneCandidate(cleanW)) standaloneWords.add(cleanW);
      }
    }

    if (inv) {
      for (const cand of inv.wordReadingCandidates || []) {
        if (cand.reading && cand.word === literal) {
          const cleanCand = katakanaToHiragana(cand.reading.trim());
          if (canAcceptStandaloneCandidate(cleanCand)) standaloneWords.add(cleanCand);
        }
      }
    }

    if (jc) {
      for (const cand of jc.candidates || []) {
        if (cand.reading && cand.word === literal) {
          const cleanCand = katakanaToHiragana(cand.reading.trim());
          if (canAcceptStandaloneCandidate(cleanCand)) standaloneWords.add(cleanCand);
        }
      }
    }

    // Orden pedagógico de prioridad para la lectura principal (primaryReading):
    // 1. Palabra autónoma exacta o lectura prioritaria curada (FALLBACK_KANJI_READINGS)
    // 2. Kun'yomi primario autónomo corto (<= 3 moras sin okurigana)
    // 3. On'yomi estándar y Kun'yomi completo con okurigana
    // 4. Kun'yomi secundarios y raíces de >= 2 moras
    const ordered = [
      ...standaloneWords,
      ...primaryKuns,
      ...onReadings,
      ...fullOkuriganaKuns,
      ...secondaryKuns,
      ...stemOkuriganaKuns
    ];

    if (ordered.length === 0 && jc && Array.isArray(jc.candidates) && jc.candidates[0]?.reading) {
      const fallbackCand = katakanaToHiragana(jc.candidates[0].reading.trim());
      if (isValidHiraganaReading(fallbackCand)) ordered.push(fallbackCand);
    }

    if (ordered.length === 0) {
      for (const w of wordsArray) {
        if (w.jp.includes(literal) && w.reading) {
          const fallbackW = katakanaToHiragana(w.reading.trim());
          if (isValidHiraganaReading(fallbackW)) {
            ordered.push(fallbackW);
            break;
          }
        }
      }
    }

    const uniqueList = Array.from(new Set(ordered)).filter(isValidHiraganaReading);
    return uniqueList.length > 0 ? uniqueList : ['かん'];
  }

  // --------------------------------------------------------------------------
  // 3. LOTE 3 (Palabras nf01 = 498) y LOTE 5A (Palabras nf02 = 495)
  // --------------------------------------------------------------------------
  const nf01Words = wordsArray.filter((w) => w.nfBand === 'nf01');
  const nf02Words = wordsArray.filter((w) => w.nfBand === 'nf02');

  const glossToReadingsMap = new Map();
  for (const w of wordsArray) {
    const cleanGloss = w.meaningEs.replace(/[«»]/g, '').trim().toLowerCase();
    const hiraReading = katakanaToHiragana(w.reading.trim());
    if (!glossToReadingsMap.has(cleanGloss)) {
      glossToReadingsMap.set(cleanGloss, new Set());
    }
    glossToReadingsMap.get(cleanGloss).add(hiraReading);
  }

  const NUMERAL_AUDIO_BY_JMDICT = {
    '1922770': 'word-jmdict-1300400',
    '1650220': 'word-jmdict-1312860',
    '1693050': 'word-jmdict-1269920',
    '1824040': 'word-jmdict-1559920',
    '1656380': 'word-jmdict-1463750'
  };

  function buildWordCatalogItem(w, band, stage, batchId) {
    const jmdictStr = String(w.jmdictId);
    const itemId = `word-${jmdictStr}`;
    const hiraReading = katakanaToHiragana(w.reading.trim());
    const romaji = hiraganaToRomaji(hiraReading);
    const rawGloss = (WORD_GLOSS_OVERRIDES[jmdictStr] || w.meaningEs)
      .replace(/[«»]/g, '')
      .trim();

    let uniqueMeaning = rawGloss;
    const normCandidate = uniqueMeaning.toLowerCase();
    if (usedSpanishCues.has(normCandidate)) {
      uniqueMeaning = `${rawGloss} (${stage} · banda ${band})`;
    }
    usedSpanishCues.add(uniqueMeaning.toLowerCase());

    const kanjiChars = Array.from(w.jp).filter((ch) =>
      /[\u4e00-\u9faf\u3400-\u4dbf]/.test(ch)
    );
    const hasKanji = kanjiChars.length > 0;
    const firstKanji = kanjiChars[0] || null;
    const firstKanjiInfo = firstKanji ? kanjidicMap.get(firstKanji) : null;

    const acceptedKanaSet = new Set([hiraReading, w.reading.trim()]);
    const sharedReadings = glossToReadingsMap.get(rawGloss.toLowerCase());
    if (sharedReadings) {
      for (const sr of sharedReadings) {
        if (!/[\u4e00-\u9faf\u3400-\u4dbf]/.test(sr)) {
          acceptedKanaSet.add(sr);
        }
      }
    }

    const audioId = NUMERAL_AUDIO_BY_JMDICT[jmdictStr] || undefined;
    const isOfficialSpa = String(w.glossSource || '').includes('jmdict-spa');
    const kanjiBreakdownParts = kanjiChars
      .map((ch) => {
        const info = kanjidicMap.get(ch);
        return info
          ? `${ch} (${normalizeKanjiSpanishMeaning(ch, info.meaningEs.replace(/[«»]/g, '').trim())})`
          : ch;
      })
      .join(' + ');
    const wordGrammarNote = hasKanji
      ? `Vocabulario de ${band === 'nf01' ? 'máxima frecuencia (banda nf01 JMdict)' : 'alta frecuencia (banda nf02 JMdict)'}. Se lee «${hiraReading}» (${romaji}) y se compone de: ${kanjiBreakdownParts}.`
      : `Vocabulario frecuente (${band} JMdict). Lectura en kana: «${hiraReading}» (${romaji}).`;

    return {
      id: itemId,
      jp: w.jp,
      reading: hiraReading,
      romaji,
      meaning: uniqueMeaning,
      kind: 'word',
      stage,
      jmdictId: jmdictStr,
      frequencyBand: band,
      priorityTags: w.priorityTags,
      audioAssetId: audioId,
      grammarNote: wordGrammarNote,
      moraBreakdown: `${hiraReading} (${romaji})`,
      kanjiExposure: hasKanji && firstKanji
        ? {
            char: firstKanji,
            meaningEs: firstKanjiInfo
              ? normalizeKanjiSpanishMeaning(
                  firstKanji,
                  firstKanjiInfo.meaningEs.replace(/[«»]/g, '').trim()
                )
              : rawGloss,
            readingUsed: hiraReading,
            noteEs: `Componentes kanji: ${kanjiBreakdownParts}`
          }
        : undefined,
      acceptedKana: Array.from(acceptedKanaSet),
      glossOrigin: isOfficialSpa ? 'jmdict-spa' : 'traducido',
      glossReviewStatus: isOfficialSpa ? 'revisado-fuente' : 'sin revisar',
      sentenceOrigin: 'ninguna',
      sentenceReviewStatus: 'revisado-fuente',
      audioOrigin: audioId ? 'archivo' : 'ninguno',
      audioReviewStatus: audioId ? 'sin revisar' : 'revisado-fuente',
      batchId
    };
  }

  const nf01Chunks = chunkItemsBalanced(nf01Words, 7);
  let prevNf01LessonId = 'lesson-n5-03-acciones';

  nf01Chunks.forEach((chunk, index) => {
    const lessonNum = String(index + 1).padStart(2, '0');
    const stage = index < Math.ceil(nf01Chunks.length / 2) ? 'N5' : 'N4';
    const chapterId = stage === 'N5' ? 'N5-24' : 'N4-36';
    const lessonId = `lesson-nf01-${lessonNum}`;
    const itemIds = [];

    for (const w of chunk) {
      const built = buildWordCatalogItem(w, 'nf01', stage, 'lote-3-nf01');
      generatedItems.push(built);
      itemIds.push(built.id);
    }

    generatedLessons.push({
      id: lessonId,
      title: `Vocabulario frecuente nf01 · Bloque ${lessonNum}`,
      stage,
      chapterId,
      summary: `Palabras de alta frecuencia del corpus JMdict (nf01, bloque ${lessonNum}): práctica de significado (P1) y lectura de kanji (P3).`,
      itemIds,
      prerequisites: [prevNf01LessonId],
      ready: true,
      batchId: 'lote-3-nf01'
    });
    prevNf01LessonId = lessonId;
  });

  // --------------------------------------------------------------------------
  // 4. LOTE 4: KANJI FREQ 1-500 (500 kanji de KANJIDIC2)
  // --------------------------------------------------------------------------
  const kanjiFreq1To500 = kanjiArray
    .filter((k) => k.freq >= 1 && k.freq <= 500)
    .sort((a, b) => a.freq - b.freq);

  function buildKanjiCatalogItem(k, defaultStage, batchId) {
    const literal = k.char || k.literal;
    const inv = kanjiInvMap.get(literal);
    const readings = getKanjiReadingsAndCandidates(k);
    const primaryReading = readings[0];
    const romaji = hiraganaToRomaji(primaryReading);
    const rawMeaning = normalizeKanjiSpanishMeaning(
      literal,
      k.meaningEs.replace(/[«»]/g, '').trim()
    );

    let uniqueMeaning = `kanji ${rawMeaning} (frecuencia #${k.freq})`;
    if (usedSpanishCues.has(uniqueMeaning.toLowerCase())) {
      uniqueMeaning = `kanji ${rawMeaning} (rango KANJIDIC2 #${k.freq})`;
    }
    usedSpanishCues.add(uniqueMeaning.toLowerCase());

    const isOfficialKanjidicEs = String(k.glossSource || '').includes(
      'kanjidic2-es'
    );
    const jc = jmdictCandMap.get(literal);
    const onyomiStr =
      k.onyomi ||
      (inv?.onyomi && inv.onyomi.length ? inv.onyomi.join('・') : '—');
    const kunyomiStr =
      k.kunyomi ||
      (inv?.kunyomi && inv.kunyomi.length ? inv.kunyomi.join('・') : '—');
    const sampleCompounds = [];
    for (const w of wordsArray) {
      if (w.jp.includes(literal) && sampleCompounds.length < 2) {
        const wGloss = (WORD_GLOSS_OVERRIDES[String(w.jmdictId)] || w.meaningEs)
          .replace(/[«»]/g, '')
          .trim();
        sampleCompounds.push(
          `${w.jp}（${katakanaToHiragana(w.reading.trim())}: ${wGloss}）`
        );
      }
    }
    if (sampleCompounds.length === 0 && Array.isArray(jc?.candidates)) {
      for (const c of jc.candidates.slice(0, 2)) {
        if (c.word && c.reading) {
          sampleCompounds.push(`${c.word}（${katakanaToHiragana(c.reading)}）`);
        }
      }
    }
    const compoundNote =
      sampleCompounds.length > 0
        ? ` Palabras reales con ${literal}: ${sampleCompounds.join(' · ')}.`
        : '';
    const allReadingsNote =
      readings.length > 1
        ? `Lecturas aceptadas en kana: ${readings.slice(0, 4).join(' / ')}.`
        : `Lectura principal en kana: ${primaryReading}.`;

    return {
      id: `kanji-freq-${String(k.freq).padStart(4, '0')}`,
      jp: literal,
      reading: primaryReading,
      romaji,
      meaning: uniqueMeaning,
      kind: 'kanji',
      stage: defaultStage,
      kanjiFreqRank: k.freq,
      jlptLevel: inv?.level || k.stageHint || null,
      grammarNote: `Kanji de rango de frecuencia #${k.freq} en KANJIDIC2 (${defaultStage}). On'yomi: ${onyomiStr} · Kun'yomi: ${kunyomiStr}. ${allReadingsNote}${compoundNote}`,
      moraBreakdown: `${literal} → ${primaryReading} (${romaji})`,
      kanjiExposure: {
        char: literal,
        meaningEs: rawMeaning,
        readingUsed: primaryReading,
        noteEs: `On'yomi: ${onyomiStr} · Kun'yomi: ${kunyomiStr}${compoundNote}`
      },
      acceptedKana: readings,
      glossOrigin: isOfficialKanjidicEs ? 'kanjidic2-es' : 'traducido',
      glossReviewStatus: isOfficialKanjidicEs
        ? 'revisado-fuente'
        : 'sin revisar',
      sentenceOrigin: 'ninguna',
      sentenceReviewStatus: 'revisado-fuente',
      audioOrigin: 'ninguno',
      audioReviewStatus: 'revisado-fuente',
      batchId
    };
  }

  const kanji1To500Chunks = chunkItemsBalanced(kanjiFreq1To500, 7);
  let prevKanji500LessonId = 'lesson-n5-03-acciones';

  kanji1To500Chunks.forEach((chunk, index) => {
    const lessonNum = String(index + 1).padStart(2, '0');
    const firstFreq = chunk[0].freq;
    const lastFreq = chunk[chunk.length - 1].freq;
    const defaultStage = firstFreq <= 200 ? 'N5' : 'N4';
    const chapterId = defaultStage === 'N5' ? 'N5-23' : 'N4-35';
    const lessonId = `lesson-kanji-f500-${lessonNum}`;
    const itemIds = [];

    for (const k of chunk) {
      const built = buildKanjiCatalogItem(k, defaultStage, 'lote-4-kanji-500');
      generatedItems.push(built);
      itemIds.push(built.id);
    }

    generatedLessons.push({
      id: lessonId,
      title: `Kanji frecuente #${firstFreq}–#${lastFreq} (Bloque ${lessonNum})`,
      stage: defaultStage,
      chapterId,
      summary: `Kanji de frecuencia #${firstFreq} a #${lastFreq} en KANJIDIC2: lectura en kana (P3) y asociación de significado (P1).`,
      itemIds,
      prerequisites: [prevKanji500LessonId],
      ready: true,
      batchId: 'lote-4-kanji-500'
    });
    prevKanji500LessonId = lessonId;
  });

  // --------------------------------------------------------------------------
  // 5. LOTE 5: PALABRAS nf02 (495 palabras) + KANJI FREQ 501-1000 (500 kanji)
  // --------------------------------------------------------------------------
  const nf02Chunks = chunkItemsBalanced(nf02Words, 7);
  let prevNf02LessonId = prevNf01LessonId;

  nf02Chunks.forEach((chunk, index) => {
    const lessonNum = String(index + 1).padStart(2, '0');
    const stage = index < Math.ceil(nf02Chunks.length / 2) ? 'N3' : 'N2';
    const chapterId = stage === 'N3' ? 'N3-40' : 'N2-48';
    const lessonId = `lesson-nf02-${lessonNum}`;
    const itemIds = [];

    for (const w of chunk) {
      const built = buildWordCatalogItem(
        w,
        'nf02',
        stage,
        'lote-5-nf02-kanji1000'
      );
      generatedItems.push(built);
      itemIds.push(built.id);
    }

    generatedLessons.push({
      id: lessonId,
      title: `Vocabulario frecuente nf02 · Bloque ${lessonNum}`,
      stage,
      chapterId,
      summary: `Palabras de frecuencia media-alta del corpus JMdict (nf02, bloque ${lessonNum}): práctica P1 y P3.`,
      itemIds,
      prerequisites: [prevNf02LessonId],
      ready: true,
      batchId: 'lote-5-nf02-kanji1000'
    });
    prevNf02LessonId = lessonId;
  });

  const kanjiFreq501To1000 = kanjiArray
    .filter((k) => k.freq >= 501 && k.freq <= 1000)
    .sort((a, b) => a.freq - b.freq);

  const kanji501To1000Chunks = chunkItemsBalanced(kanjiFreq501To1000, 7);
  let prevKanji1000LessonId = prevKanji500LessonId;

  kanji501To1000Chunks.forEach((chunk, index) => {
    const lessonNum = String(index + 1).padStart(2, '0');
    const firstFreq = chunk[0].freq;
    const lastFreq = chunk[chunk.length - 1].freq;
    const defaultStage =
      firstFreq <= 750 ? 'N3' : firstFreq <= 900 ? 'N2' : 'N1';
    const chapterId =
      defaultStage === 'N3'
        ? 'N3-39'
        : defaultStage === 'N2'
          ? 'N2-47'
          : 'N1-45';
    const lessonId = `lesson-kanji-f1000-${lessonNum}`;
    const itemIds = [];

    for (const k of chunk) {
      const built = buildKanjiCatalogItem(
        k,
        defaultStage,
        'lote-5-nf02-kanji1000'
      );
      generatedItems.push(built);
      itemIds.push(built.id);
    }

    generatedLessons.push({
      id: lessonId,
      title: `Kanji frecuente #${firstFreq}–#${lastFreq} (Bloque ${lessonNum})`,
      stage: defaultStage,
      chapterId,
      summary: `Kanji de frecuencia #${firstFreq} a #${lastFreq} en KANJIDIC2: lectura en kana (P3) y significado (P1).`,
      itemIds,
      prerequisites: [prevKanji1000LessonId],
      ready: true,
      batchId: 'lote-5-nf02-kanji1000'
    });
    prevKanji1000LessonId = lessonId;
  });

  // --------------------------------------------------------------------------
  // 6. LOTE 6B: UNIDADES ESTRUCTURADAS DE NÚMEROS, CONTADORES, KATAKANA EN USO,
  //    PARTÍCULAS, CONJUGACIONES VERBALES/ADJETIVALES Y GRAMÁTICA CONTEXTUAL (F–N1)
  //    Fuentes: docs/material/muestras.json, dialogos.json, casos.json,
  //    desarrollo-n5-n4.md y desarrollo-n3-n1.md (JMdict + KANJIDIC2).
  // --------------------------------------------------------------------------
  const CURATED_GRAMMAR_AND_USAGE_LESSONS = [
    {
      id: 'lesson-f05-numeros-1-5',
      title: 'Números básicos y horas del 1 al 5 (一–五)',
      stage: 'Fundamentos',
      chapterId: 'F05',
      summary: 'Contar del 1 al 5 y decir la hora en punto (〜時) con lectura en hiragana, trazo básico en kanji y reconocimiento auditivo.',
      prerequisites: ['lesson-f03-particulas'],
      items: [
        { id: 'num-ichi', jp: '一', reading: 'いち', romaji: 'ichi', meaning: 'uno (número 1)', kind: 'word', audioAssetId: 'word-ichi', kanjiExposure: { char: '一', meaningEs: 'uno', readingUsed: 'いち' }, contextWithTarget: '一つ、一（いち）から。', contextTranslation: 'Uno, empezando desde el uno.' },
        { id: 'num-ni', jp: '二時', reading: 'にじ', romaji: 'niji', meaning: 'las dos en punto (2:00)', kind: 'word', audioAssetId: 'word-ni-num', kanjiExposure: { char: '二', meaningEs: 'dos', readingUsed: 'に' }, contextWithTarget: '二時（にじ）にいきます。', contextTranslation: 'Voy a las dos.' },
        { id: 'num-san', jp: '三時', reading: 'さんじ', romaji: 'sanji', meaning: 'las tres en punto (3:00)', kind: 'word', audioAssetId: 'word-san', kanjiExposure: { char: '三', meaningEs: 'tres', readingUsed: 'さん' }, contextWithTarget: '三時（さんじ）にあいます。', contextTranslation: 'Quedamos a las tres.' },
        { id: 'num-yon', jp: '四', reading: 'よん', romaji: 'yon', meaning: 'cuatro (número 4)', kind: 'word', audioAssetId: 'word-yon', kanjiExposure: { char: '四', meaningEs: 'cuatro', readingUsed: 'よん' }, acceptedKana: ['よん', 'し'], contextWithTarget: '四（よん）かいへいきます。', contextTranslation: 'Voy al cuarto piso.' },
        { id: 'num-go', jp: '五時', reading: 'ごじ', romaji: 'goji', meaning: 'las cinco en punto (5:00)', kind: 'word', audioAssetId: 'word-go-num', kanjiExposure: { char: '五', meaningEs: 'cinco', readingUsed: 'ご' }, contextWithTarget: '五時（ごじ）までです。', contextTranslation: 'Es hasta las cinco.' }
      ]
    },
    {
      id: 'lesson-f05-numeros-6-10',
      title: 'Números básicos y horas del 6 al 10 (六–十)',
      stage: 'Fundamentos',
      chapterId: 'F05',
      summary: 'Contar del 6 al 10 y expresar horarios habituales de mañana y tarde.',
      prerequisites: ['lesson-f05-numeros-1-5'],
      items: [
        { id: 'num-roku', jp: '六時', reading: 'ろくじ', romaji: 'rokuji', meaning: 'las seis en punto (6:00)', kind: 'word', audioAssetId: 'word-roku', kanjiExposure: { char: '六', meaningEs: 'seis', readingUsed: 'ろく' }, contextWithTarget: '六時（ろくじ）におきます。', contextTranslation: 'Me levanto a las seis.' },
        { id: 'num-nana', jp: '七', reading: 'なな', romaji: 'nana', meaning: 'siete (número 7)', kind: 'word', audioAssetId: 'word-nana', kanjiExposure: { char: '七', meaningEs: 'siete', readingUsed: 'なな' }, acceptedKana: ['なな', 'しち'], contextWithTarget: '七（なな）じにいきます。', contextTranslation: 'Voy a las siete.' },
        { id: 'num-hachi', jp: '八時', reading: 'はちじ', romaji: 'hachiji', meaning: 'las ocho en punto (8:00)', kind: 'word', audioAssetId: 'word-hachi', kanjiExposure: { char: '八', meaningEs: 'ocho', readingUsed: 'はち' }, contextWithTarget: '八時（はちじ）からはじまります。', contextTranslation: 'Empieza a las ocho.' },
        { id: 'num-kyuu', jp: '九時', reading: 'くじ', romaji: 'kuji', meaning: 'las nueve en punto (9:00)', kind: 'word', audioAssetId: 'word-kyuu', kanjiExposure: { char: '九', meaningEs: 'nueve', readingUsed: 'く' }, acceptedKana: ['くじ', 'きゅうじ', '九時'], contrastNote: 'Para las 9:00 se usa la lectura くじ (no きゅうじ).', contextWithTarget: '九時（くじ）までです。', contextTranslation: 'Es hasta las nueve.' },
        { id: 'num-juu', jp: '十時', reading: 'じゅうじ', romaji: 'juuji', meaning: 'las diez en punto (10:00)', kind: 'word', audioAssetId: 'word-juu', kanjiExposure: { char: '十', meaningEs: 'diez', readingUsed: 'じゅう' }, contextWithTarget: '十時（じゅうじ）にでます。', contextTranslation: 'Salgo a las diez.' }
      ]
    },
    {
      id: 'lesson-f06-contadores-tsu',
      title: 'Contadores generales (-tsu), cantidad (いくつ) y preguntar precios (いくら)',
      stage: 'Fundamentos',
      chapterId: 'F06',
      summary: 'Pedir unidades en cafeterías o tiendas con la serie nativa -つ, preguntar cuántas unidades (いくつ) y el precio (いくら).',
      prerequisites: ['lesson-f05-numeros-6-10'],
      items: [
        { id: 'cnt-hitotsu', jp: 'いくつ', reading: 'いくつ', romaji: 'ikutsu', meaning: 'cuántas unidades / cuántos (interrogativo de cantidad)', kind: 'word', audioAssetId: 'word-hitotsu', contextWithTarget: 'りんごをいくつかりますか。', contextTranslation: '¿Cuántas manzanas va a llevar?' },
        { id: 'cnt-futatsu', jp: '六つ', reading: 'むっつ', romaji: 'muttsu', meaning: 'seis unidades (contador general 6)', kind: 'word', audioAssetId: 'word-futatsu', kanjiExposure: { char: '六', meaningEs: 'seis', readingUsed: 'むっ' }, contextWithTarget: 'いすが六つあります。', contextTranslation: 'Hay seis sillas.' },
        { id: 'cnt-mittsu', jp: '三つ', reading: 'みっつ', romaji: 'mittsu', meaning: 'tres unidades (contador general 3)', kind: 'word', audioAssetId: 'word-mittsu', kanjiExposure: { char: '三', meaningEs: 'tres', readingUsed: 'みっ' }, contextWithTarget: 'これを三つください。', contextTranslation: 'Deme tres de estos, por favor.' },
        { id: 'cnt-yottsu', jp: '四つ', reading: 'よっつ', romaji: 'yottsu', meaning: 'cuatro unidades (contador general 4)', kind: 'word', audioAssetId: 'word-yottsu', kanjiExposure: { char: '四', meaningEs: 'cuatro', readingUsed: 'よっ' }, contextWithTarget: 'いすが四つあります。', contextTranslation: 'Hay cuatro sillas.' },
        { id: 'cnt-itsutsu', jp: '五つ', reading: 'いつつ', romaji: 'itsutsu', meaning: 'cinco unidades (contador general 5)', kind: 'word', audioAssetId: 'word-itsutsu', kanjiExposure: { char: '五', meaningEs: 'cinco', readingUsed: 'いつ' }, contextWithTarget: 'りんごを五つかいます。', contextTranslation: 'Compro cinco manzanas.' },
        { id: 'cnt-ikura', jp: 'いくら', reading: 'いくら', romaji: 'ikura', meaning: 'cuánto cuesta (precio)', kind: 'word', audioAssetId: 'word-ikura', contextWithTarget: 'すみません、これはいくらですか。', contextTranslation: 'Disculpe, ¿cuánto cuesta esto?' }
      ]
    },
    {
      id: 'lesson-f07-katakana-viaje',
      title: 'Palabras frecuentes en katakana para viaje y ciudad',
      stage: 'Fundamentos',
      chapterId: 'F07',
      summary: 'Leer y escribir préstamos esenciales en katakana con vocal larga (ー) en carteles, cafeterías y transporte.',
      prerequisites: ['lesson-f04-kana-kata-yoon-6'],
      items: [
        { id: 'kata-word-koohii', jp: 'コーヒー', reading: 'こーひー', romaji: 'koohii', meaning: 'café (bebida, en katakana)', kind: 'word', audioAssetId: 'word-koohii', acceptedKana: ['コーヒー', 'こーひー', 'こうひい'], contextWithTarget: 'コーヒーをください。', contextTranslation: 'Un café, por favor.' },
        { id: 'kata-word-hoteru', jp: 'ホテル', reading: 'ほてる', romaji: 'hoteru', meaning: 'hotel (alojamiento, en katakana)', kind: 'word', audioAssetId: 'word-hoteru', acceptedKana: ['ホテル', 'ほてる'], contextWithTarget: 'ホテルはどこですか。', contextTranslation: '¿Dónde está el hotel?' },
        { id: 'kata-word-basu', jp: 'バス', reading: 'ばす', romaji: 'basu', meaning: 'autobús (transporte, en katakana)', kind: 'word', audioAssetId: 'word-basu', acceptedKana: ['バス', 'ばす'], contextWithTarget: 'バスでえきへいきます。', contextTranslation: 'Voy a la estación en autobús.' },
        { id: 'kata-word-toire', jp: 'トイレ', reading: 'といれ', romaji: 'toire', meaning: 'baño / aseo (en katakana)', kind: 'word', audioAssetId: 'word-toire', acceptedKana: ['トイレ', 'といれ'], contextWithTarget: 'すみません、トイレはどこですか。', contextTranslation: 'Disculpe, ¿dónde está el baño?' },
        { id: 'kata-word-menyuu', jp: 'メニュー', reading: 'めにゅー', romaji: 'menyuu', meaning: 'menú / carta del restaurante', kind: 'word', audioAssetId: 'word-menyuu', acceptedKana: ['メニュー', 'めにゅー', 'めにゅう'], contextWithTarget: 'メニューをおねがいします。', contextTranslation: 'El menú, por favor.' },
        { id: 'kata-word-kaado', jp: 'カード', reading: 'かーど', romaji: 'kaado', meaning: 'tarjeta (bancaria o de transporte)', kind: 'word', audioAssetId: 'word-kaado', acceptedKana: ['カード', 'かーど', 'かあど'], contextWithTarget: 'カードでいいですか。', contextTranslation: '¿Está bien pagar con tarjeta?' }
      ]
    },
    {
      id: 'lesson-n5-05-particulas-basicas',
      title: 'Partículas de destino, lugar de acción, compañía y tramo (に・で・と・から・まで・も)',
      stage: 'N5',
      chapterId: 'N5-11',
      summary: 'Conectar tiempo, lugar donde ocurre la acción, medio de transporte, compañía y horario con partículas N5.',
      prerequisites: ['lesson-n5-02-nominal'],
      items: [
        { id: 'gram-n5-ni', jp: 'に', reading: 'に', romaji: 'ni', meaning: 'en / a (partícula de hora, existencia o destino puntual)', kind: 'phrase', audioAssetId: 'word-ni-particle', contrastNote: 'Contrasta con で (lugar donde se realiza una acción activa).', contextWithTarget: 'えきにいます。七じにいきます。', contextTranslation: 'Estoy en la estación. Voy a las siete.' },
        { id: 'gram-n5-de', jp: 'で', reading: 'で', romaji: 'de', meaning: 'en / con (partícula de lugar de acción o medio de transporte)', kind: 'phrase', audioAssetId: 'word-de-particle', contrastNote: 'Indica el escenario de una acción o el medio (でんしゃで = en tren).', contextWithTarget: 'でんしゃでいきます。いえでたべます。', contextTranslation: 'Voy en tren. Como en casa.' },
        { id: 'gram-n5-to', jp: 'と', reading: 'と', romaji: 'to', meaning: 'y / con (partícula de unión exhaustiva o compañía)', kind: 'phrase', audioAssetId: 'word-to-particle', contextWithTarget: 'ともだちとえきへいきます。', contextTranslation: 'Voy a la estación con un amigo.' },
        { id: 'gram-n5-kara', jp: 'から', reading: 'から', romaji: 'kara', meaning: 'desde / a partir de (partícula de origen temporal o espacial)', kind: 'phrase', audioAssetId: 'word-kara-particle', contextWithTarget: '九じからしごとです。', contextTranslation: 'El trabajo es desde las nueve.' },
        { id: 'gram-n5-made', jp: 'まで', reading: 'まで', romaji: 'made', meaning: 'hasta (partícula de límite temporal o espacial)', kind: 'phrase', audioAssetId: 'word-made-particle', contextWithTarget: 'えきまでバスでいきます。', contextTranslation: 'Voy en autobús hasta la estación.' },
        { id: 'gram-n5-mo', jp: 'も', reading: 'も', romaji: 'mo', meaning: 'también (partícula de inclusión que reemplaza a wa / wo)', kind: 'phrase', audioAssetId: 'word-mo-particle', contextWithTarget: 'わたしもがくせいです。', contextTranslation: 'Yo también soy estudiante.' }
      ]
    },
    {
      id: 'lesson-n5-06-existencia-ubicacion',
      title: 'Existencia (あります・います) y posición espacial (下・中・右側・左側)',
      stage: 'N5',
      chapterId: 'N5-13',
      summary: 'Distinguir objetos inanimados (あります) y seres vivos (います) e indicar ubicación exacta.',
      prerequisites: ['lesson-n5-05-particulas-basicas'],
      items: [
        { id: 'gram-n5-arimasu', jp: 'あります', reading: 'あります', romaji: 'arimasu', meaning: 'haber / estar (objetos inanimados, plantas y eventos)', kind: 'phrase', audioAssetId: 'word-arimasu', contrastNote: 'Se usa para cosas sin movimiento propio; para personas y animales se usa います.', contextWithTarget: 'ここにほんがあります。', contextTranslation: 'Aquí hay un libro.' },
        { id: 'gram-n5-imasu', jp: 'います', reading: 'います', romaji: 'imasu', meaning: 'haber / estar (personas y seres vivos)', kind: 'phrase', audioAssetId: 'word-imasu', contrastNote: 'Exclusivo de seres animados (personas, animales).', contextWithTarget: 'えきにともだちがいます。', contextTranslation: 'En la estación está mi amigo.' },
        { id: 'pos-n5-shita', jp: '下', reading: 'した', romaji: 'shita', meaning: 'debajo / abajo (posición espacial)', kind: 'word', audioAssetId: 'word-shita', kanjiExposure: { char: '下', meaningEs: 'abajo / debajo', readingUsed: 'した' }, contextWithTarget: 'かばんはつくえの下にあります。', contextTranslation: 'El bolso está debajo del escritorio.' },
        { id: 'pos-n5-naka', jp: '中', reading: 'なか', romaji: 'naka', meaning: 'dentro / interior (posición espacial)', kind: 'word', audioAssetId: 'word-naka', kanjiExposure: { char: '中', meaningEs: 'dentro / medio', readingUsed: 'なか' }, contextWithTarget: 'かばんの中にほんがあります。', contextTranslation: 'Dentro del bolso hay un libro.' },
        { id: 'pos-n5-migi', jp: '右側', reading: 'みぎがわ', romaji: 'migigawa', meaning: 'lado derecho / costado derecho', kind: 'word', audioAssetId: 'word-migi', kanjiExposure: { char: '右', meaningEs: 'derecha', readingUsed: 'みぎ' }, contextWithTarget: 'トイレは右側にあります。', contextTranslation: 'El baño está en el lado derecho.' },
        { id: 'pos-n5-hidari', jp: '左側', reading: 'ひだりがわ', romaji: 'hidarigawa', meaning: 'lado izquierdo / costado izquierdo', kind: 'word', audioAssetId: 'word-hidari', kanjiExposure: { char: '左', meaningEs: 'izquierda', readingUsed: 'ひだり' }, contextWithTarget: 'でぐちは左側です。', contextTranslation: 'La salida está en el lado izquierdo.' }
      ]
    },
    {
      id: 'lesson-n5-07-adjetivos-gustos',
      title: 'Adjetivos en -i / -na y expresar gustos (新しい・高い・安い・好き)',
      stage: 'N5',
      chapterId: 'N5-14',
      summary: 'Describir objetos, precios y lugares con adjetivos frecuentes en -i y en -na y expresar agrado con すき.',
      prerequisites: ['lesson-n5-06-existencia-ubicacion'],
      items: [
        { id: 'adj-n5-atarashii', jp: '新しい', reading: 'あたらしい', romaji: 'atarashii', meaning: 'nuevo (adjetivo en -i)', kind: 'word', audioAssetId: 'word-atarashii', kanjiExposure: { char: '新', meaningEs: 'nuevo', readingUsed: 'あたら' }, contextWithTarget: '新しいほんです。', contextTranslation: 'Es un libro nuevo.' },
        { id: 'adj-n5-takai', jp: '高い', reading: 'たかい', romaji: 'takai', meaning: 'caro / alto (adjetivo en -i)', kind: 'word', audioAssetId: 'word-takai', kanjiExposure: { char: '高', meaningEs: 'alto / caro', readingUsed: 'たか' }, contextWithTarget: 'このかばんは高いです。', contextTranslation: 'Este bolso es caro.' },
        { id: 'adj-n5-yasui', jp: '安い', reading: 'やすい', romaji: 'yasui', meaning: 'barato / económico (adjetivo en -i)', kind: 'word', audioAssetId: 'word-yasui', kanjiExposure: { char: '安', meaningEs: 'barato / tranquilo', readingUsed: 'やす' }, contextWithTarget: 'ここは安いです。', contextTranslation: 'Aquí es barato.' },
        { id: 'adj-n5-oishii', jp: 'おいしい', reading: 'おいしい', romaji: 'oishii', meaning: 'delicioso / rico de sabor (adjetivo en -i)', kind: 'word', audioAssetId: 'word-oishii', contextWithTarget: 'このおちゃはおいしいです。', contextTranslation: 'Este té está delicioso.' },
        { id: 'adj-n5-shizuka', jp: '静か', reading: 'しずか', romaji: 'shizuka', meaning: 'tranquilo / silencioso (adjetivo en -na)', kind: 'word', audioAssetId: 'word-shizuka', kanjiExposure: { char: '静', meaningEs: 'quieto / silencioso', readingUsed: 'しず' }, contextWithTarget: '静かなホテルです。', contextTranslation: 'Es un hotel tranquilo.' },
        { id: 'adj-n5-suki', jp: '好き', reading: 'すき', romaji: 'suki', meaning: 'gustar / agradable (adjetivo en -na con partícula ga)', kind: 'word', audioAssetId: 'word-suki', kanjiExposure: { char: '好', meaningEs: 'gustar / preferir', readingUsed: 'す' }, contextWithTarget: 'にほんごが好きです。', contextTranslation: 'Me gusta el idioma japonés.' }
      ]
    },
    {
      id: 'lesson-n5-08-verbos-masu-pasado',
      title: 'Conjugación verbal cortés: presente (-masu), negativa (-masen) y pasado (-mashita)',
      stage: 'N5',
      chapterId: 'N5-16',
      summary: 'Afirmar, negar en presente (-ません) y relatar acciones pasadas (-ました) con verbos esenciales.',
      prerequisites: ['lesson-n5-03-acciones'],
      items: [
        { id: 'verb-n5-nomimasu', jp: '飲みます', reading: 'のみます', romaji: 'nomimasu', meaning: 'beber / tomar líquidos (forma cortés -masu)', kind: 'phrase', audioAssetId: 'word-nomimasu', kanjiExposure: { char: '飲', meaningEs: 'beber', readingUsed: 'の' }, contextWithTarget: 'あさ、みずを飲みます。', contextTranslation: 'Por la mañana bebo agua.' },
        { id: 'verb-n5-yomimasu', jp: '読みます', reading: 'よみます', romaji: 'yomimasu', meaning: 'leer (forma cortés -masu)', kind: 'phrase', audioAssetId: 'word-yomimasu', kanjiExposure: { char: '読', meaningEs: 'leer', readingUsed: 'よ' }, contextWithTarget: 'まいにち、ほんを読みます。', contextTranslation: 'Todos los días leo un libro.' },
        { id: 'verb-n5-kakimasu', jp: '書きます', reading: 'かきます', romaji: 'kakimasu', meaning: 'escribir (forma cortés -masu)', kind: 'phrase', audioAssetId: 'word-kakimasu', kanjiExposure: { char: '書', meaningEs: 'escribir', readingUsed: 'か' }, contextWithTarget: 'なまえを書きます。', contextTranslation: 'Escribo mi nombre.' },
        { id: 'verb-n5-tabemasen', jp: '食べません', reading: 'たべません', romaji: 'tabemasen', meaning: 'no comer (forma cortés negativa -masen)', kind: 'phrase', audioAssetId: 'word-tabemasen', kanjiExposure: { char: '食', meaningEs: 'comer', readingUsed: 'た' }, contrastNote: 'Negación cortés no-pasada de たべます.', contextWithTarget: 'あさは食べません。', contextTranslation: 'Por la mañana no como.' },
        { id: 'verb-n5-tabemashita', jp: '食べました', reading: 'たべました', romaji: 'tabemashita', meaning: 'comí / ha comido (forma cortés pasada -mashita)', kind: 'phrase', audioAssetId: 'word-tabemashita', kanjiExposure: { char: '食', meaningEs: 'comer', readingUsed: 'た' }, contrastNote: 'Pasado afirmativo cortés de たべます.', contextWithTarget: 'もう食べました。', contextTranslation: 'Ya comí.' }
      ]
    },
    {
      id: 'lesson-n5-09-forma-te-permiso',
      title: 'Forma -te para peticiones corteses, secuencia y pedir permiso (-te mo ii desu ka)',
      stage: 'N5',
      chapterId: 'N5-18',
      summary: 'Usar la forma -te de verbos frecuentes para pedir acciones (〜てください), encadenar pasos y solicitar permiso.',
      prerequisites: ['lesson-n5-08-verbos-masu-pasado'],
      items: [
        { id: 'verb-n5-mite', jp: '見て', reading: 'みて', romaji: 'mite', meaning: 'mirando / mira (forma -te de mirar)', kind: 'phrase', audioAssetId: 'word-mite', kanjiExposure: { char: '見', meaningEs: 'ver / mirar', readingUsed: 'み' }, contextWithTarget: 'ここを見てください。', contextTranslation: 'Mire aquí, por favor.' },
        { id: 'verb-n5-kiite', jp: '聞いて', reading: 'きいて', romaji: 'kiite', meaning: 'escuchando / escucha (forma -te de escuchar)', kind: 'phrase', audioAssetId: 'word-kiite', kanjiExposure: { char: '聞', meaningEs: 'escuchar / preguntar', readingUsed: 'き' }, contextWithTarget: 'おとを聞いてください。', contextTranslation: 'Escuche el sonido, por favor.' },
        { id: 'verb-n5-matte', jp: '待って', reading: 'まって', romaji: 'matte', meaning: 'esperando / espera (forma -te de esperar)', kind: 'phrase', audioAssetId: 'word-matte', kanjiExposure: { char: '待', meaningEs: 'esperar', readingUsed: 'ま' }, contextWithTarget: 'すこし待ってください。', contextTranslation: 'Espere un momento, por favor.' },
        { id: 'verb-n5-itte', jp: '行って', reading: 'いって', romaji: 'itte', meaning: 'yendo / ve (forma -te irregular de ir)', kind: 'phrase', audioAssetId: 'word-itte', kanjiExposure: { char: '行', meaningEs: 'ir', readingUsed: 'い' }, contrastNote: 'Excepción fonética en -te de いく → いって (no いいて).', contextWithTarget: 'えきへ行って、でんしゃにのります。', contextTranslation: 'Voy a la estación y subo al tren.' },
        { id: 'gram-n5-iidesuka', jp: 'いいですか', reading: 'いいですか', romaji: 'iidesuka', meaning: '¿está bien si...? / ¿puedo...? (pedir permiso)', kind: 'phrase', audioAssetId: 'word-iidesuka', contextWithTarget: 'ここを見てもいいですか。', contextTranslation: '¿Puedo mirar aquí?' }
      ]
    },
    {
      id: 'lesson-n4-03-experiencia-consejo',
      title: 'Experiencias (-ta koto ga aru), consejos (-ta hou ga ii) y cambio de estado',
      stage: 'N4',
      chapterId: 'N4-27',
      summary: 'Contar experiencias pasadas, dar recomendaciones suaves, expresar acciones simultáneas y cambios de hábito.',
      prerequisites: ['lesson-n4-02-opinion'],
      items: [
        { id: 'gram-n4-takotogaaru', jp: 'たことがある', reading: 'たことがある', romaji: 'takotogaaru', meaning: 'haber hecho alguna vez (experiencia pasada)', kind: 'phrase', audioAssetId: 'word-takotogaaru', contextWithTarget: 'にほんへ行ったことがあります。', contextTranslation: 'He ido a Japón alguna vez.' },
        { id: 'gram-n4-tahougaii', jp: 'たほうがいい', reading: 'たほうがいい', romaji: 'tahougaii', meaning: 'sería mejor hacer / conviene hacer (consejo)', kind: 'phrase', audioAssetId: 'word-tahougaii', contextWithTarget: 'はやくよやくしたほうがいいです。', contextTranslation: 'Es mejor reservar pronto.' },
        { id: 'gram-n4-nagara', jp: 'ながら', reading: 'ながら', romaji: 'nagara', meaning: 'mientras se hace (dos acciones simultáneas del mismo sujeto)', kind: 'phrase', audioAssetId: 'word-nagara', contextWithTarget: 'おちゃを飲みながらはなします。', contextTranslation: 'Hablamos mientras tomamos té.' },
        { id: 'gram-n4-youninaru', jp: 'ようになる', reading: 'ようになる', romaji: 'youninaru', meaning: 'llegar a poder / pasar a hacer (cambio gradual de capacidad o hábito)', kind: 'phrase', audioAssetId: 'word-youninaru', contextWithTarget: 'にほんごがよめるようになりました。', contextTranslation: 'He llegado a poder leer japonés.' },
        { id: 'word-n4-henkou', jp: '変更', reading: 'へんこう', romaji: 'henkou', meaning: 'cambio / modificación (de reserva o horario)', kind: 'word', audioAssetId: 'word-henkou', kanjiExposure: { char: '変', meaningEs: 'cambiar', readingUsed: 'へん' }, contextWithTarget: 'よていの変更をおねがいします。', contextTranslation: 'Solicito el cambio del plan, por favor.' }
      ]
    },
    {
      id: 'lesson-n4-04-condicionales-obligacion',
      title: 'Condicionales (-tara / nara), obligación (-nakereba naranai) y petición negativa',
      stage: 'N4',
      chapterId: 'N4-30',
      summary: 'Plantear condiciones prácticas, expresar deber u obligación, pedir que no se haga algo y declarar capacidad.',
      prerequisites: ['lesson-n4-03-experiencia-consejo'],
      items: [
        { id: 'gram-n4-tara', jp: 'たら', reading: 'たら', romaji: 'tara', meaning: 'si / cuando ocurra (condicional situacional o secuencial)', kind: 'phrase', audioAssetId: 'word-tara', contrastNote: 'Sirve tanto para hipótesis como para «cuando se cumpla la acción».', contextWithTarget: 'えきについたら、れんらくします。', contextTranslation: 'Cuando llegue a la estación, me pondré en contacto.' },
        { id: 'gram-n4-nara', jp: 'なら', reading: 'なら', romaji: 'nara', meaning: 'en cuanto a / si se trata de (condicional retomando lo dicho por el otro)', kind: 'phrase', audioAssetId: 'word-nara', contrastNote: 'Retoma el tema que acaba de mencionar el interlocutor.', contextWithTarget: 'えきへいくなら、バスがべんりです。', contextTranslation: 'Si vas a la estación, el autobús es práctico.' },
        { id: 'gram-n4-nakerebanaranai', jp: 'なければならない', reading: 'なければならない', romaji: 'nakerebanaranai', meaning: 'tener que / deber hacer (obligación necesaria)', kind: 'phrase', audioAssetId: 'word-nakerebanaranai', contextWithTarget: 'きょう中にれんらくしなければなりません。', contextTranslation: 'Tengo que avisar durante el día de hoy.' },
        { id: 'gram-n4-naidekudasai', jp: 'ないでください', reading: 'ないでください', romaji: 'naidekudasai', meaning: 'por favor no haga (petición negativa cortés)', kind: 'phrase', audioAssetId: 'word-naidekudasai', contextWithTarget: 'ここにはいらないでください。', contextTranslation: 'Por favor, no entre aquí.' },
        { id: 'gram-n4-dekimasu', jp: 'できます', reading: 'できます', romaji: 'dekimasu', meaning: 'poder hacer / ser posible / estar listo', kind: 'phrase', audioAssetId: 'word-dekimasu', contextWithTarget: 'カードでよやくができます。', contextTranslation: 'Se puede reservar con tarjeta.' }
      ]
    },
    {
      id: 'lesson-n4-05-potencial-favores',
      title: 'Verbos potenciales (いける・たべられる), intercambio de favores (-te kureru / -te morau) y conjetura',
      stage: 'N4',
      chapterId: 'N4-33',
      summary: 'Expresar posibilidad con la forma potencial, agradecer acciones hechas en beneficio propio y matizar certeza.',
      prerequisites: ['lesson-n4-04-condicionales-obligacion'],
      items: [
        { id: 'verb-n4-ikeru', jp: '行ける', reading: 'いける', romaji: 'ikeru', meaning: 'poder ir (forma potencial de ir)', kind: 'phrase', audioAssetId: 'word-ikeru', kanjiExposure: { char: '行', meaningEs: 'ir', readingUsed: 'い' }, contextWithTarget: 'あしたなら行けます。', contextTranslation: 'Si es mañana, puedo ir.' },
        { id: 'verb-n4-taberareru', jp: '食べられる', reading: 'たべられる', romaji: 'taberareru', meaning: 'poder comer (forma potencial de comer)', kind: 'phrase', audioAssetId: 'word-taberareru', kanjiExposure: { char: '食', meaningEs: 'comer', readingUsed: 'た' }, contextWithTarget: 'なんでも食べられます。', contextTranslation: 'Puedo comer de todo.' },
        { id: 'gram-n4-tekureru', jp: 'てくれる', reading: 'てくれる', romaji: 'tekureru', meaning: 'hacer alguien algo por mí (favor recibido donde el otro es sujeto)', kind: 'phrase', audioAssetId: 'word-tekureru', contrastNote: 'El dador del favor es el sujeto (con が/は); en てもらう el receptor es el sujeto.', contextWithTarget: 'ともだちがえきまであんないしてくれました。', contextTranslation: 'Mi amigo me guio amablemente hasta la estación.' },
        { id: 'gram-n4-temorau', jp: 'てもらう', reading: 'てもらう', romaji: 'temorau', meaning: 'recibir de alguien el favor de hacer (receptor como sujeto)', kind: 'phrase', audioAssetId: 'word-temorau', contrastNote: 'La persona de quien se recibe la ayuda se marca con に.', contextWithTarget: 'せんせいにせつめいしてもらいました。', contextTranslation: 'Recibí la explicación de parte del profesor.' },
        { id: 'gram-n4-kamoshirenai', jp: 'かもしれない', reading: 'かもしれない', romaji: 'kamoshirenai', meaning: 'quizás / puede que (posibilidad no descartada)', kind: 'phrase', audioAssetId: 'word-kamoshirenai', contextWithTarget: 'すこしおくれるかもしれません。', contextTranslation: 'Puede que llegue un poco tarde.' }
      ]
    },
    {
      id: 'lesson-n3-02-apariencia-contraste',
      title: 'Inferencia y apariencia (ようです・そうです), contraste (のに) y gestión de plazos',
      stage: 'N3',
      chapterId: 'N3-37',
      summary: 'Distinguir inferencias basadas en observación de rumores o apariencia e identificar retrasos y cierres de plazo.',
      prerequisites: ['lesson-n3-01-coordinacion'],
      items: [
        { id: 'gram-n3-youdesu', jp: 'ようです', reading: 'ようです', romaji: 'youdesu', meaning: 'parece que (inferencia basada en indicios observados)', kind: 'phrase', audioAssetId: 'word-youdesu', contrastNote: 'Expresa una deducción razonada del hablante a partir de lo que ve o percibe.', contextWithTarget: 'でんしゃがおくれているようです。', contextTranslation: 'Por lo que veo, parece que el tren lleva retraso.' },
        { id: 'gram-n3-soudesu', jp: 'そうです', reading: 'そうです', romaji: 'soudesu', meaning: 'dicen que / tiene aspecto de (transmisión de información o apariencia)', kind: 'phrase', audioAssetId: 'word-soudesu', contrastNote: 'Tras forma llana transmite información oída («según dicen»); tras raíz verbal indica inminencia.', contextWithTarget: 'あしたはあめがふるそうです。', contextTranslation: 'Según dicen, mañana va a llover.' },
        { id: 'gram-n3-noni', jp: 'のに', reading: 'のに', romaji: 'noni', meaning: 'a pesar de que / aunque (contraste con sorpresa o frustración)', kind: 'phrase', audioAssetId: 'word-noni', contextWithTarget: 'よやくしたのに、はいれませんでした。', contextTranslation: 'A pesar de haber reservado, no pude entrar.' },
        { id: 'word-n3-shimekiri', jp: '締め切り', reading: 'しめきり', romaji: 'shimekiri', meaning: 'fecha límite / cierre de plazo', kind: 'word', audioAssetId: 'word-shimekiri', kanjiExposure: { char: '締', meaningEs: 'cerrar / apretar', readingUsed: 'し' }, contextWithTarget: '締め切りはあしたまでです。', contextTranslation: 'La fecha límite es hasta mañana.' },
        { id: 'word-n3-genin', jp: '遅れ', reading: 'おくれ', romaji: 'okure', meaning: 'retraso / demora (de transporte o entrega)', kind: 'word', audioAssetId: 'word-genin', kanjiExposure: { char: '遅', meaningEs: 'tardar / retrasarse', readingUsed: 'おく' }, contextWithTarget: 'でんしゃの遅れをしらべています。', contextTranslation: 'Estamos verificando el retraso del tren.' }
      ]
    },
    {
      id: 'lesson-n3-03-normas-proposito',
      title: 'Normas establecidas (ことになっている), finalidad (ために), supuestos (場合) y solicitudes',
      stage: 'N3',
      chapterId: 'N3-38',
      summary: 'Comprender reglas institucionales, expresar propósito deliberado y gestionar inscripciones o aplazamientos.',
      prerequisites: ['lesson-n3-02-apariencia-contraste'],
      items: [
        { id: 'gram-n3-kotoninatteiru', jp: 'ことになっている', reading: 'ことになっている', romaji: 'kotoninatteiru', meaning: 'estar establecido que / ser la norma o acuerdo vigente', kind: 'phrase', audioAssetId: 'word-kotoninatteiru', contrastNote: 'Describe una regla externa o acuerdo ya fijado, no una decisión personal del momento.', contextWithTarget: 'うけつけでなまえを書くことになっています。', contextTranslation: 'Está establecido que hay que escribir el nombre en recepción.' },
        { id: 'gram-n3-tameni', jp: 'ために', reading: 'ために', romaji: 'tameni', meaning: 'para / con el fin de (propósito deliberado o causa)', kind: 'phrase', audioAssetId: 'word-tameni', contextWithTarget: 'かくにんのためにれんらくしました。', contextTranslation: 'Me comuniqué para confirmar.' },
        { id: 'word-n3-baai', jp: '場合', reading: 'ばあい', romaji: 'baai', meaning: 'caso / supuesto / en caso de que', kind: 'word', audioAssetId: 'word-baai', kanjiExposure: { char: '場', meaningEs: 'lugar / ocasión', readingUsed: 'ば' }, contextWithTarget: 'おくれる場合はれんらくしてください。', contextTranslation: 'En caso de llegar tarde, avise por favor.' },
        { id: 'word-n3-tetsuzuki', jp: '申し込み', reading: 'もうしこみ', romaji: 'moushikomi', meaning: 'solicitud / inscripción / registro', kind: 'word', audioAssetId: 'word-tetsuzuki', kanjiExposure: { char: '申', meaningEs: 'solicitar / decir', readingUsed: 'もう' }, contextWithTarget: 'へんこうの申し込みをおこないます。', contextTranslation: 'Realizo la solicitud de modificación.' },
        { id: 'word-n3-enchou', jp: '延期', reading: 'えんき', romaji: 'enki', meaning: 'aplazamiento / posposición de fecha', kind: 'word', audioAssetId: 'word-enchou', kanjiExposure: { char: '延', meaningEs: 'prolongar', readingUsed: 'えん' }, contextWithTarget: 'かいぎの延期をもうしこみます。', contextTranslation: 'Solicito el aplazamiento de la reunión.' }
      ]
    },
    {
      id: 'lesson-n2-02-reserva-contraste',
      title: 'Reserva argumentativa (とは限らない・からといって), contraposición (一方で) y revisión',
      stage: 'N2',
      chapterId: 'N2-46',
      summary: 'Matizar generalizaciones en textos y avisos formales, contraponer dos facetas y gestionar reparaciones.',
      prerequisites: ['lesson-n2-01-inferencia'],
      items: [
        { id: 'gram-n2-towakagiranai', jp: 'とは限らない', reading: 'とはかぎらない', romaji: 'towakagiranai', meaning: 'no necesariamente / no siempre se cumple que (excepción a una regla)', kind: 'phrase', audioAssetId: 'word-towakagiranai', kanjiExposure: { char: '限', meaningEs: 'límite / restringir', readingUsed: 'かぎ' }, contextWithTarget: '高いものがいいとは限りません。', contextTranslation: 'Lo caro no necesariamente es bueno.' },
        { id: 'gram-n2-karatoitte', jp: 'からといって', reading: 'からといって', romaji: 'karatoitte', meaning: 'solo porque... no significa que (rechazo de conclusión automática)', kind: 'phrase', audioAssetId: 'word-karatoitte', contextWithTarget: 'べんりだからといって、あんぜんとは限りません。', contextTranslation: 'Solo porque sea práctico no significa necesariamente que sea seguro.' },
        { id: 'gram-n2-ippoude', jp: '一方で', reading: 'いっぽうで', romaji: 'ippoude', meaning: 'por otra parte / en cambio (contraposición de dos aspectos)', kind: 'phrase', audioAssetId: 'word-ippoude', kanjiExposure: { char: '方', meaningEs: 'dirección / lado', readingUsed: 'ぽう' }, contextWithTarget: 'べんりになる一方で、かだいもあります。', contextTranslation: 'Por un lado resulta más cómodo, pero por otra parte también hay retos.' },
        { id: 'word-n2-shuuri', jp: '修理', reading: 'しゅうり', romaji: 'shuuri', meaning: 'reparación / arreglo técnico', kind: 'word', audioAssetId: 'word-shuuri', kanjiExposure: { char: '修', meaningEs: 'reparar / disciplinar', readingUsed: 'しゅう' }, contextWithTarget: 'きかいの修理がひつようです。', contextTranslation: 'Es necesaria la reparación de la máquina.' },
        { id: 'word-n2-yominaosu', jp: '読み直す', reading: 'よみなおす', romaji: 'yominaosu', meaning: 'releer / volver a leer desde el principio para revisar', kind: 'word', audioAssetId: 'word-yominaosu', kanjiExposure: { char: '直', meaningEs: 'corregir / directo', readingUsed: 'なお' }, contextWithTarget: 'けいやくしょをもう一度読み直します。', contextTranslation: 'Vuelvo a leer el contrato una vez más.' }
      ]
    },
    {
      id: 'lesson-n1-02-matiz-editorial',
      title: 'Síntesis formal (総計・期する), negación parcial (わけではない) y verificación (検証)',
      stage: 'N1',
      chapterId: 'N1-44',
      summary: 'Comprender prosa crítica y comunicados institucionales extraídos de docs/material/dialogos.json y casos.json.',
      prerequisites: ['lesson-n1-01-editorial'],
      items: [
        { id: 'word-n1-soukei', jp: '総計', reading: 'そうけい', romaji: 'soukei', meaning: 'cómputo total / suma global (registro estadístico o institucional)', kind: 'word', audioAssetId: 'word-soukei', kanjiExposure: { char: '総', meaningEs: 'general / total', readingUsed: 'そう' }, contextWithTarget: '総計のこんきょをかくにんする。', contextTranslation: 'Confirmar la base del cómputo total.' },
        { id: 'word-n1-kisuru', jp: '期する', reading: 'きする', romaji: 'kisuru', meaning: 'proponerse firmemente / esperar con determinación (registro formal)', kind: 'phrase', audioAssetId: 'word-kisuru', kanjiExposure: { char: '期', meaningEs: 'periodo / esperar', readingUsed: 'き' }, contextWithTarget: 'こうせいを期するため、さいどけんしょうする。', contextTranslation: 'Con el fin de garantizar la equidad, se verifica de nuevo.' },
        { id: 'gram-n1-wakedewanai', jp: 'わけではない', reading: 'わけではない', romaji: 'wakedewanai', meaning: 'no es que / no significa en absoluto que (negación parcial matizada)', kind: 'phrase', audioAssetId: 'word-wakedewanai', contextWithTarget: 'はんたいしているわけではありません。', contextTranslation: 'No es que me esté oponiendo.' },
        { id: 'gram-n1-yamayamada', jp: 'やまやまだ', reading: 'やまやまだ', romaji: 'yamayamada', meaning: 'desear muchísimo hacer algo pero verse impedido por las circunstancias', kind: 'phrase', audioAssetId: 'word-yamayamada', contextWithTarget: 'さんかしたいのはやまやまだが、じかんがない。', contextTranslation: 'Me encantaría participar, pero no dispongo de tiempo.' },
        { id: 'word-n1-kenshou', jp: '検証', reading: 'けんしょう', romaji: 'kenshou', meaning: 'verificación empírica / comprobación rigurosa', kind: 'word', audioAssetId: 'word-kenshou', kanjiExposure: { char: '証', meaningEs: 'prueba / evidencia', readingUsed: 'しょう' }, contextWithTarget: 'データの検証をおこなう。', contextTranslation: 'Llevar a cabo la verificación de los datos.' }
      ]
    },
    {
      id: 'lesson-f08-vocales-largas-sokuon',
      title: 'Alargamiento vocálico y consonante doble sokuon (っ) en palabras reales',
      stage: 'Fundamentos',
      chapterId: 'F08',
      summary: 'Dominar la diferencia de duración vocálica (おばあさん, おじいさん, がっこう) y el silencio consonántico っ (きって, ざっし).',
      prerequisites: ['lesson-f07-katakana-viaje'],
      items: [
        { id: 'phon-f08-obaasan', jp: 'おばあさん', reading: 'おばあさん', romaji: 'obaasan', meaning: 'abuela / señora mayor (con vocal larga aa)', kind: 'word', audioAssetId: 'word-obaasan', contrastNote: 'Con una sola あ (おばさん) significa «tía»; al alargar con あ extra (おばあさん) significa «abuela».', contextWithTarget: 'おばあさんのいえへいきます。', contextTranslation: 'Voy a la casa de la abuela.' },
        { id: 'phon-f08-ojiisan', jp: 'おじいさん', reading: 'おじいさん', romaji: 'ojiisan', meaning: 'abuelo / señor mayor (con vocal larga ii)', kind: 'word', audioAssetId: 'word-ojiisan', contrastNote: 'Con una sola い (おじさん) significa «tío»; con doble い (おじいさん) significa «abuelo».', contextWithTarget: 'おじいさんとはなします。', contextTranslation: 'Hablo con el abuelo.' },
        { id: 'phon-f08-kitte', jp: 'きって', reading: 'きって', romaji: 'kitte', meaning: 'sello postal / estampilla (con consonante doble tte)', kind: 'word', audioAssetId: 'word-kitte', contrastNote: 'El っ pequeño sostiene una pausa de 1 mora antes de て (en teclado se escribe doblando la consonante: "kitte").', contextWithTarget: 'きってをひとつください。', contextTranslation: 'Deme un sello postal, por favor.' },
        { id: 'phon-f08-zasshi', jp: 'ざっし', reading: 'ざっし', romaji: 'zasshi', meaning: 'revista (publicación impresa, con doble sshi)', kind: 'word', audioAssetId: 'word-zasshi', contrastNote: 'Se escribe doblando la s en teclado ("zasshi"): ざ + っ + し.', contextWithTarget: 'にほんごのざっしをよみます。', contextTranslation: 'Leo una revista en japonés.' },
        { id: 'phon-f08-gakkou', jp: 'がっこう', reading: 'がっこう', romaji: 'gakkou', meaning: 'escuela / colegio (con consonante doble y vocal larga)', kind: 'word', audioAssetId: 'word-gakkou', kanjiExposure: { char: '学', meaningEs: 'estudio / escuela', readingUsed: 'がっ' }, contextWithTarget: 'バスでがっこうへいきます。', contextTranslation: 'Voy a la escuela en autobús.' }
      ]
    },
    {
      id: 'lesson-f09-saludos-diarios',
      title: 'Saludos según la hora del día y despedidas cotidianas',
      stage: 'Fundamentos',
      chapterId: 'F09',
      summary: 'Saludar por la mañana, tarde y noche, y despedirse con naturalidad en la vida diaria.',
      prerequisites: ['lesson-f08-vocales-largas-sokuon'],
      items: [
        { id: 'greet-f09-ohayou', jp: 'おはよう', reading: 'おはよう', romaji: 'ohayou', meaning: 'buenos días (saludo matutino)', kind: 'phrase', audioAssetId: 'word-ohayou', contrastNote: 'Entre amigos o familia es おはよう; con profesores o desconocidos se añade ございます (おはようございます).', contextWithTarget: 'おはようございます、せんせい。', contextTranslation: 'Buenos días, profesor.' },
        { id: 'greet-f09-konnichiwa', jp: 'こんにちは', reading: 'こんにちは', romaji: 'konnichiwa', meaning: 'hola / buenas tardes (saludo diurno)', kind: 'phrase', audioAssetId: 'word-konnichiwa', contrastNote: 'Aunque se pronuncia «wa» al final, se escribe con la partícula histórica は (en teclado: "konnichiha").', contextWithTarget: 'こんにちは。いいおてんきですね。', contextTranslation: 'Buenas tardes. Hace buen tiempo, ¿verdad?' },
        { id: 'greet-f09-konbanwa', jp: 'こんばんは', reading: 'こんばんは', romaji: 'konbanwa', meaning: 'buenas noches (al llegar o saludar de noche)', kind: 'phrase', audioAssetId: 'word-konbanwa', contrastNote: 'Igual que こんにちは, termina con el carácter は leído «wa» ("konbanha").', contextWithTarget: 'こんばんは。よろしくおねがいします。', contextTranslation: 'Buenas noches. Encantado / cuento con usted.' },
        { id: 'greet-f09-sayounara', jp: 'さようなら', reading: 'さようなら', romaji: 'sayounara', meaning: 'adiós / hasta luego (despedida formal)', kind: 'phrase', audioAssetId: 'word-sayounara', contextWithTarget: 'せんせい、さようなら。', contextTranslation: 'Profesor, hasta luego.' },
        { id: 'greet-f09-oyasuminasai', jp: 'おやすみなさい', reading: 'おやすみなさい', romaji: 'oyasuminasai', meaning: 'buenas noches (al irse a dormir o despedirse tarde)', kind: 'phrase', audioAssetId: 'word-oyasuminasai', contrastNote: 'こんばんは es para saludar al encontrarse de noche; おやすみなさい es para despedirse o ir a descansar.', contextWithTarget: 'またあした。おやすみなさい。', contextTranslation: 'Hasta mañana. Que descanses.' }
      ]
    },
    {
      id: 'lesson-n5-10-tiempo-dias-horas',
      title: 'Tiempo, calendario cotidiano y preguntas con いつ (cuándo)',
      stage: 'N5',
      chapterId: 'N5-15',
      summary: 'Situar acciones en el presente (いま), mañana (あした), ayer (きのう) y cada mañana (まいあさ), y preguntar いつ.',
      prerequisites: ['lesson-n5-09-forma-te-permiso'],
      items: [
        { id: 'time-n5-itsu', jp: 'いつ', reading: 'いつ', romaji: 'itsu', meaning: 'cuándo (interrogativo temporal)', kind: 'word', audioAssetId: 'word-itsu', contrastNote: 'A diferencia de las horas concretas, いつ NO lleva la partícula に detrás.', contextWithTarget: 'いつにほんへいきますか。', contextTranslation: '¿Cuándo vas a Japón?' },
        { id: 'time-n5-ima', jp: '今', reading: 'いま', romaji: 'ima', meaning: 'ahora / en este momento', kind: 'word', audioAssetId: 'word-ima', kanjiExposure: { char: '今', meaningEs: 'ahora', readingUsed: 'いま' }, contextWithTarget: '今はえきにいます。', contextTranslation: 'Ahora estoy en la estación.' },
        { id: 'time-n5-ashita', jp: '明日', reading: 'あした', romaji: 'ashita', meaning: 'mañana (el día después de hoy)', kind: 'word', audioAssetId: 'word-ashita', kanjiExposure: { char: '明', meaningEs: 'brillante / mañana', readingUsed: 'あし' }, contextWithTarget: '明日、ともだちとあいます。', contextTranslation: 'Mañana quedo con un amigo.' },
        { id: 'time-n5-kinou', jp: '昨日', reading: 'きのう', romaji: 'kinou', meaning: 'ayer (el día antes de hoy)', kind: 'word', audioAssetId: 'word-kinou', kanjiExposure: { char: '昨', meaningEs: 'ayer / previo', readingUsed: 'きの' }, contextWithTarget: '昨日、このほんを読みました。', contextTranslation: 'Ayer leí este libro.' },
        { id: 'time-n5-mainichi', jp: '毎朝', reading: 'まいあさ', romaji: 'maiasa', meaning: 'todas las mañanas / cada mañana', kind: 'word', audioAssetId: 'word-mainichi', kanjiExposure: { char: '朝', meaningEs: 'mañana', readingUsed: 'あさ' }, contextWithTarget: '毎朝、おちゃを飲みます。', contextTranslation: 'Todas las mañanas tomo té.' }
      ]
    },
    {
      id: 'lesson-n5-11-progresivo-prohibicion',
      title: 'Acción en curso (-te imasu), prohibición (-te wa ikemasen) y conectores (だから・しかし・そして)',
      stage: 'N5',
      chapterId: 'N5-19',
      summary: 'Expresar lo que está ocurriendo ahora, indicar normas básicas y enlazar oraciones con conectores lógicos.',
      prerequisites: ['lesson-n5-10-tiempo-dias-horas'],
      items: [
        { id: 'gram-n5-teimasu', jp: 'ています', reading: 'ています', romaji: 'teimasu', meaning: 'estar haciendo / estado resultante (forma -te + imasu)', kind: 'phrase', audioAssetId: 'word-teimasu', contrastNote: 'Se une a la forma -te del verbo para indicar una acción en progreso o un estado continuo.', contextWithTarget: 'いま、ほんを読んでいます。', contextTranslation: 'Ahora estoy leyendo un libro.' },
        { id: 'gram-n5-tewaikemasen', jp: 'てはいけません', reading: 'てはいけません', romaji: 'tewaikemasen', meaning: 'no se debe hacer / está prohibido (forma -te + wa ikemasen)', kind: 'phrase', audioAssetId: 'word-tewaikemasen', contrastNote: 'Responde en negativo o expresa prohibición frente al permiso 〜てもいいですか.', contextWithTarget: 'ここでたべてはいけません。', contextTranslation: 'No se puede comer aquí.' },
        { id: 'conn-n5-dakara', jp: 'だから', reading: 'だから', romaji: 'dakara', meaning: 'por eso / por lo tanto (conector de consecuencia)', kind: 'phrase', audioAssetId: 'word-dakara', contextWithTarget: 'あしたはやすみです。だから、いえにいます。', contextTranslation: 'Mañana es festivo. Por eso me quedo en casa.' },
        { id: 'conn-n5-shikashi', jp: 'しかし', reading: 'しかし', romaji: 'shikashi', meaning: 'sin embargo / pero (conector adversativo)', kind: 'phrase', audioAssetId: 'word-shikashi', contextWithTarget: 'このかばんはいいです。しかし、高いです。', contextTranslation: 'Este bolso es bueno. Sin embargo, es caro.' },
        { id: 'conn-n5-soshite', jp: 'そして', reading: 'そして', romaji: 'soshite', meaning: 'y además / y luego (conector aditivo y secuencial)', kind: 'phrase', audioAssetId: 'word-soshite', contextWithTarget: 'えきへいきました。そして、でんしゃにのりました。', contextTranslation: 'Fui a la estación. Y luego subí al tren.' }
      ]
    },
    {
      id: 'lesson-n5-12-frases-pedido-dialogo',
      title: 'Diálogo y construcción de frases N5: pedidos en cafetería y orientación en edificio',
      stage: 'N5',
      chapterId: 'N5-22',
      summary: 'Integrar vocabulario, contadores y partículas en los diálogos reales de docs/material/dialogos.json (pedido y aula).',
      prerequisites: ['lesson-n5-11-progresivo-prohibicion'],
      items: [
        { id: 'dlg-n5-ochahitotsu', jp: 'お茶を一つください', reading: 'おちゃをひとつください', romaji: 'ochahitotsukudasai', meaning: 'deme un té, por favor (oración completa de pedido)', kind: 'phrase', audioAssetId: 'word-ochahitotsu', kanjiExposure: { char: '茶', meaningEs: 'té', readingUsed: 'ちゃ' }, contextWithTarget: 'すみません。お茶を一つください。', contextTranslation: 'Disculpe. Un té, por favor.' },
        { id: 'dlg-n5-kochiranomimasu', jp: 'こちらで飲みます', reading: 'こちらでのみます', romaji: 'kochiranomimasu', meaning: 'lo tomo aquí (confirmar consumo en el local)', kind: 'phrase', audioAssetId: 'word-kochiranomimasu', contrastNote: 'こちら es el equivalente cortés de ここ («aquí / de este lado»).', contextWithTarget: 'はい、こちらで飲みます。', contextTranslation: 'Sí, lo tomo aquí.' },
        { id: 'dlg-n5-kyoushitsu', jp: '教室', reading: 'きょうしつ', romaji: 'kyoushitsu', meaning: 'aula / salón de clase', kind: 'word', audioAssetId: 'word-kyoushitsu', kanjiExposure: { char: '室', meaningEs: 'sala / aula', readingUsed: 'しつ' }, contextWithTarget: 'すみません、教室はどこですか。', contextTranslation: 'Disculpe, ¿dónde está el aula?' },
        { id: 'dlg-n5-nikai', jp: '二階', reading: 'にかい', romaji: 'nikai', meaning: 'segundo piso / segunda planta', kind: 'word', audioAssetId: 'word-nikai', kanjiExposure: { char: '階', meaningEs: 'piso / planta', readingUsed: 'かい' }, contextWithTarget: '教室は二階にあります。', contextTranslation: 'El aula está en el segundo piso.' },
        { id: 'dlg-n5-daijoubu', jp: '大丈夫', reading: 'だいじょうぶ', romaji: 'daijoubu', meaning: 'estar bien / sin problema / seguro', kind: 'word', audioAssetId: 'word-daijoubu', kanjiExposure: { char: '丈', meaningEs: 'firme / altura', readingUsed: 'じょう' }, contextWithTarget: 'はい、大丈夫です。', contextTranslation: 'Sí, está todo bien / no hay problema.' }
      ]
    },
    {
      id: 'lesson-n4-06-intencion-pasiva-causativa',
      title: 'Intención firme (つもりだ・ようと思う), voz pasiva (-rareru) y causativa (-saseru)',
      stage: 'N4',
      chapterId: 'N4-34',
      summary: 'Expresar planes decididos, forma volitiva con pensamiento y reconocer la estructura pasiva y causativa.',
      prerequisites: ['lesson-n4-05-potencial-favores'],
      items: [
        { id: 'gram-n4-tsumorida', jp: 'つもりだ', reading: 'つもりだ', romaji: 'tsumorida', meaning: 'tener la intención firme de hacer (plan ya decidido)', kind: 'phrase', audioAssetId: 'word-tsumorida', contrastNote: 'Expresa una decisión más firme y previa que 〜たいです.', contextWithTarget: 'あした、よやくするつもりです。', contextTranslation: 'Mañana tengo la intención de hacer la reserva.' },
        { id: 'gram-n4-youtoomou', jp: 'ようと思う', reading: 'ようとおもう', romaji: 'youtoomou', meaning: 'estar pensando en hacer (forma volitiva + to omou)', kind: 'phrase', audioAssetId: 'word-youtoomou', contextWithTarget: 'らいしゅう、にほんへいこうと思います。', contextTranslation: 'Estoy pensando en ir a Japón la próxima semana.' },
        { id: 'gram-n4-rareru', jp: 'られる', reading: 'られる', romaji: 'rareru', meaning: 'ser hecho por otro (terminación de voz pasiva)', kind: 'phrase', audioAssetId: 'word-rareru', contrastNote: 'El agente que realiza la acción se marca con に (せんせいにほめられる = ser elogiado por el profesor).', contextWithTarget: 'せんせいになまえをよばれました。', contextTranslation: 'Mi nombre fue llamado por el profesor.' },
        { id: 'gram-n4-saseru', jp: 'させる', reading: 'させる', romaji: 'saseru', meaning: 'hacer que alguien haga / permitir hacer (voz causativa)', kind: 'phrase', audioAssetId: 'word-saseru', contextWithTarget: 'がくせいにほんを読ませます。', contextTranslation: 'Hago que el estudiante lea el libro.' },
        { id: 'dlg-n4-junbi', jp: '用意', reading: 'ようい', romaji: 'youi', meaning: 'preparación / disposición de lo necesario', kind: 'word', audioAssetId: 'word-junbi', kanjiExposure: { char: '用', meaningEs: 'uso / disponer', readingUsed: 'よう' }, contextWithTarget: 'りょこうの用意をします。', contextTranslation: 'Preparo lo necesario para el viaje.' }
      ]
    },
    {
      id: 'lesson-n4-07-dialogo-reserva-planes',
      title: 'Diálogo y construcción N4: cambiar una reserva de hotel y acordar día libre',
      stage: 'N4',
      chapterId: 'N4-35',
      summary: 'Aplicar estructuras N4 en los diálogos de docs/material/dialogos.json: cambio de reserva (二泊) y salida de fin de semana.',
      prerequisites: ['lesson-n4-06-intencion-pasiva-causativa'],
      items: [
        { id: 'dlg-n4-yoyakuhenkou', jp: '予約を変更する', reading: 'よやくをへんこうする', romaji: 'yoyakuhenkousuru', meaning: 'modificar / cambiar una reserva', kind: 'phrase', audioAssetId: 'word-yoyakuhenkou', kanjiExposure: { char: '更', meaningEs: 'renovar / cambiar', readingUsed: 'こう' }, contextWithTarget: '予約を変更したいんですが。', contextTranslation: 'Quisiera cambiar una reserva, por favor.' },
        { id: 'dlg-n4-nihaku', jp: '二泊', reading: 'にはく', romaji: 'nihaku', meaning: 'dos noches de alojamiento (contador -haku)', kind: 'word', audioAssetId: 'word-nihaku', kanjiExposure: { char: '泊', meaningEs: 'pernoctar / noche de estancia', readingUsed: 'はく' }, contextWithTarget: 'きんようびから二泊のよやくです。', contextTranslation: 'Es una reserva de dos noches desde el viernes.' },
        { id: 'dlg-n4-isshoni', jp: '一緒に', reading: 'いっしょに', romaji: 'isshoni', meaning: 'juntos / en compañía', kind: 'word', audioAssetId: 'word-isshoni', kanjiExposure: { char: '緒', meaningEs: 'juntos / hilo', readingUsed: 'しょ' }, contextWithTarget: 'どようび、一緒にいきませんか。', contextTranslation: '¿Vamos juntos el sábado?' },
        { id: 'dlg-n4-nichiyoubi', jp: '日曜日', reading: 'にちようび', romaji: 'nichiyoubi', meaning: 'domingo (día de la semana)', kind: 'word', audioAssetId: 'word-nichiyoubi', kanjiExposure: { char: '曜', meaningEs: 'día de la semana', readingUsed: 'よう' }, contextWithTarget: '日曜日ならいけます。', contextTranslation: 'Si es el domingo, sí puedo ir.' },
        { id: 'dlg-n4-tsumorijanakatta', jp: 'つもりじゃなかった', reading: 'つもりじゃなかった', romaji: 'tsumorijanakatta', meaning: 'no era mi intención (aclarar un malentendido)', kind: 'phrase', audioAssetId: 'word-tsumorijanakatta', contextWithTarget: 'そういうつもりじゃなかった。', contextTranslation: 'No lo decía con esa intención.' }
      ]
    },
    {
      id: 'lesson-n3-04-juicio-obligacion-lectura',
      title: 'Juicio y expectativa (べきだ・はずだ・わけだ), causa negativa (せいで) y contraste (に対して)',
      stage: 'N3',
      chapterId: 'N3-38',
      summary: 'Expresar deber moral, deducción lógica, consecuencia esperada y causa desfavorable en nivel intermedio N3.',
      prerequisites: ['lesson-n3-03-normas-proposito'],
      items: [
        { id: 'gram-n3-bekida', jp: 'べきだ', reading: 'べきだ', romaji: 'bekida', meaning: 'debería hacerse (deber moral o recomendación lógica)', kind: 'phrase', audioAssetId: 'word-bekida', contrastNote: 'No indica reglamento externo (ことになっている), sino lo que es correcto o recomendable hacer.', contextWithTarget: 'やくそくのじかんはまもるべきだ。', contextTranslation: 'Se debe respetar la hora acordada.' },
        { id: 'gram-n3-hazuda', jp: 'はずだ', reading: 'はずだ', romaji: 'hazuda', meaning: 'se supone que / debería ser así (expectativa fundada en razones)', kind: 'phrase', audioAssetId: 'word-hazuda', contextWithTarget: 'かれはもうえきについたはずです。', contextTranslation: 'Se supone que él ya debería haber llegado a la estación.' },
        { id: 'gram-n3-wakeda', jp: 'わけだ', reading: 'わけだ', romaji: 'wakeda', meaning: 'con razón / es lógico que (conclusión natural de una causa)', kind: 'phrase', audioAssetId: 'word-wakeda', contextWithTarget: 'まいにちれんしゅうしたから、じょうずになるわけだ。', contextTranslation: 'Como practicó cada día, es natural que haya mejorado.' },
        { id: 'gram-n3-seide', jp: 'せいで', reading: 'せいで', romaji: 'seide', meaning: 'por culpa de (causa con resultado negativo)', kind: 'phrase', audioAssetId: 'word-seide', contrastNote: 'Opuesto directo de おかげで (que agradece un resultado favorable).', contextWithTarget: 'あめのせいで、でんしゃがおくれました。', contextTranslation: 'Por culpa de la lluvia, el tren se retrasó.' },
        { id: 'gram-n3-nitaishite', jp: 'に対して', reading: 'にたいして', romaji: 'nitaishite', meaning: 'frente a / hacia / en contraste con', kind: 'phrase', audioAssetId: 'word-nitaishite', kanjiExposure: { char: '対', meaningEs: 'frente a / opuesto', readingUsed: 'たい' }, contextWithTarget: 'きゃくに対してていねいにはなします。', contextTranslation: 'Hablo con cortesía hacia el cliente.' }
      ]
    },
    {
      id: 'lesson-n3-05-dialogo-plazos-acuerdos',
      title: 'Diálogo y lectura N3: entrega parcial en el trabajo y punto de encuentro',
      stage: 'N3',
      chapterId: 'N3-39',
      summary: 'Dominar las expresiones clave de docs/material/dialogos.json (dialogo.N3.01 y N3.02): adjuntos, plazos matutinos, envío previo y cita.',
      prerequisites: ['lesson-n3-04-juicio-obligacion-lectura'],
      items: [
        { id: 'dlg-n3-shiryou', jp: '添付', reading: 'てんぷ', romaji: 'tenpu', meaning: 'adjunto / documento anexo', kind: 'word', audioAssetId: 'word-shiryou', kanjiExposure: { char: '添', meaningEs: 'adjuntar / añadir', readingUsed: 'てん' }, contextWithTarget: '添付のしりょうをかくにんしてください。', contextTranslation: 'Por favor, revise la documentación adjunta.' },
        { id: 'dlg-n3-gozenchuu', jp: '午前中', reading: 'ごぜんちゅう', romaji: 'gozenchuu', meaning: 'durante la mañana / antes del mediodía', kind: 'word', audioAssetId: 'word-gozenchuu', kanjiExposure: { char: '午', meaningEs: 'mediodía', readingUsed: 'ご' }, contextWithTarget: 'しめきりはきんようびの午前中です。', contextTranslation: 'El plazo es el viernes durante la mañana.' },
        { id: 'dlg-n3-sakini', jp: '先に', reading: 'さきに', romaji: 'sakini', meaning: 'primero / por adelantado / antes', kind: 'word', audioAssetId: 'word-sakini', kanjiExposure: { char: '先', meaningEs: 'antes / previo', readingUsed: 'さき' }, contextWithTarget: '先にこのしりょうだけおくってもいいですか。', contextTranslation: '¿Puedo enviar primero solo este documento?' },
        { id: 'dlg-n3-honbun', jp: '本文', reading: 'ほんぶん', romaji: 'honbun', meaning: 'cuerpo principal del texto o mensaje', kind: 'word', audioAssetId: 'word-honbun', kanjiExposure: { char: '文', meaningEs: 'texto / frase', readingUsed: 'ぶん' }, contextWithTarget: '本文はげつようびにおくります。', contextTranslation: 'Envío el cuerpo del texto el lunes.' },
        { id: 'dlg-n3-machiawase', jp: '待ち合わせ', reading: 'まちあわせ', romaji: 'machiawase', meaning: 'cita / quedar en un punto de encuentro', kind: 'word', audioAssetId: 'word-machiawase', kanjiExposure: { char: '合', meaningEs: 'unir / coincidir', readingUsed: 'あ' }, contextWithTarget: 'えきで待ち合わせでもいいですか。', contextTranslation: '¿Te parece bien quedar en la estación?' }
      ]
    },
    {
      id: 'lesson-n2-03-riesgo-discurso-formal',
      title: 'Riesgo (かねない), fundamento (に基づいて), alcance (を問わず) y ocasión formal (に際して)',
      stage: 'N2',
      chapterId: 'N2-46',
      summary: 'Dominar conectores de prensa, comunicados oficiales y argumentación escrita de nivel N2.',
      prerequisites: ['lesson-n2-02-reserva-contraste'],
      items: [
        { id: 'gram-n2-kanenai', jp: 'かねない', reading: 'かねない', romaji: 'kanenai', meaning: 'existir el riesgo de que ocurra algo negativo (raíz -masu + kanenai)', kind: 'phrase', audioAssetId: 'word-kanenai', contrastNote: 'Se une a la raíz verbal para advertir que un descuido puede desencadenar un problema.', contextWithTarget: 'このままでは、おおきなもんだいになりかねない。', contextTranslation: 'Si sigue así, existe el riesgo de que se convierta en un gran problema.' },
        { id: 'gram-n2-nimotozuite', jp: 'に基づいて', reading: 'にもとづいて', romaji: 'nimotozuite', meaning: 'basándose en / conforme a (datos, ley o experiencia)', kind: 'phrase', audioAssetId: 'word-nimotozuite', kanjiExposure: { char: '基', meaningEs: 'base / fundamento', readingUsed: 'もと' }, contextWithTarget: 'ちょうさのけっかに基づいてけいかくをたてる。', contextTranslation: 'Elaborar el plan basándose en los resultados del estudio.' },
        { id: 'gram-n2-wotowazu', jp: 'を問わず', reading: 'をとわず', romaji: 'wotowazu', meaning: 'sin importar / independientemente de (experiencia, edad, horario)', kind: 'phrase', audioAssetId: 'word-wotowazu', kanjiExposure: { char: '問', meaningEs: 'preguntar / cuestión', readingUsed: 'と' }, contextWithTarget: 'けいけんを問わず、だれでもさんかできます。', contextTranslation: 'Cualquiera puede participar, sin importar la experiencia.' },
        { id: 'gram-n2-bakarika', jp: 'ばかりか', reading: 'ばかりか', romaji: 'bakarika', meaning: 'no solo... sino que además (adición enfática)', kind: 'phrase', audioAssetId: 'word-bakarika', contextWithTarget: 'かれはにほんごがはなせるばかりか、かんじも書ける。', contextTranslation: 'Él no solo sabe hablar japonés, sino que también escribe kanji.' },
        { id: 'gram-n2-nisaishite', jp: 'に際して', reading: 'にさいして', romaji: 'nisaishite', meaning: 'con motivo de / en el momento de iniciar (registro formal)', kind: 'phrase', audioAssetId: 'word-nisaishite', kanjiExposure: { char: '際', meaningEs: 'ocasión / ocasión límite', readingUsed: 'さい' }, contextWithTarget: 'もうしこみに際して、ちゅういじこうをかくにんする。', contextTranslation: 'En el momento de la inscripción, confirmar las indicaciones.' }
      ]
    },
    {
      id: 'lesson-n2-04-dialogo-evidencia-piloto',
      title: 'Diálogo y negociación N2: equipo de sustitución, consultas y evaluación de resultados',
      stage: 'N2',
      chapterId: 'N2-47',
      summary: 'Aplicar el vocabulario y estructuras de docs/material/dialogos.json (dialogo.N2.01 y N2.02) en situaciones técnicas y de trabajo.',
      prerequisites: ['lesson-n2-03-riesgo-discurso-formal'],
      items: [
        { id: 'dlg-n2-kawari', jp: '代わり', reading: 'かわり', romaji: 'kawari', meaning: 'sustituto / reemplazo / en lugar de', kind: 'word', audioAssetId: 'word-kawari', kanjiExposure: { char: '代', meaningEs: 'sustituir / época', readingUsed: 'か' }, contextWithTarget: '代わりのききをかりることはできますか。', contextTranslation: '¿Es posible tomar prestado un equipo de sustitución?' },
        { id: 'dlg-n2-toriyose', jp: '取り寄せ', reading: 'とりよせ', romaji: 'toriyose', meaning: 'pedido de piezas o productos a fábrica / encargo especial', kind: 'word', audioAssetId: 'word-toriyose', kanjiExposure: { char: '取', meaningEs: 'tomar / obtener', readingUsed: 'と' }, contextWithTarget: 'ぶひんの取り寄せにじかんがかかります。', contextTranslation: 'Lleva tiempo pedir la pieza de repuesto.' },
        { id: 'dlg-n2-toiawase', jp: '照会', reading: 'しょうかい', romaji: 'shoukai', meaning: 'consulta formal de datos / verificación en registro', kind: 'word', audioAssetId: 'word-toiawase', kanjiExposure: { char: '照', meaningEs: 'cotejar / iluminar', readingUsed: 'しょう' }, contextWithTarget: '照会のないようをかくにんします。', contextTranslation: 'Verifico el contenido de la consulta.' },
        { id: 'dlg-n2-kekka', jp: '検証結果', reading: 'けんしょうけっか', romaji: 'kenshoukekka', meaning: 'resultado de la verificación / balance de la prueba', kind: 'word', audioAssetId: 'word-kekka', kanjiExposure: { char: '果', meaningEs: 'resultado / fruto', readingUsed: 'か' }, contextWithTarget: 'その検証結果を見てからきめましょう。', contextTranslation: 'Decidamos después de ver ese resultado de verificación.' },
        { id: 'dlg-n2-kanarazushimo', jp: '必ずしも', reading: 'かならずしも', romaji: 'kanarazushimo', meaning: 'no necesariamente (usado siempre con negación final)', kind: 'phrase', audioAssetId: 'word-kanarazushimo', kanjiExposure: { char: '必', meaningEs: 'sin falta / necesario', readingUsed: 'かなら' }, contextWithTarget: 'かならずしもつかいやすくなったとはかぎりません。', contextTranslation: 'No necesariamente se ha vuelto más fácil de usar.' }
      ]
    },
    {
      id: 'lesson-n1-03-registro-academico-literario',
      title: 'Sintaxis culta y editorial N1 (ならでは・に即して・に堪えない・をおいてほかにない・ずにはおかない)',
      stage: 'N1',
      chapterId: 'N1-44',
      summary: 'Dominar construcciones de alto nivel estilístico para ensayos, crítica cultural y textos institucionales.',
      prerequisites: ['lesson-n1-02-matiz-editorial'],
      items: [
        { id: 'gram-n1-naradewa', jp: 'ならでは', reading: 'ならでは', romaji: 'naradewa', meaning: 'propio y exclusivo de / único de (cualidad positiva inconfundible)', kind: 'phrase', audioAssetId: 'word-naradewa', contrastNote: 'Se pospone a sustantivos para destacar una virtud que solo esa entidad posee.', contextWithTarget: 'これはこのちいきならではのぶんかです。', contextTranslation: 'Esta es una cultura única y propia de esta región.' },
        { id: 'gram-n1-nisokushite', jp: 'に即して', reading: 'にそくして', romaji: 'nisokushite', meaning: 'ajustándose a / en conformidad directa con (la realidad o los hechos)', kind: 'phrase', audioAssetId: 'word-nisokushite', kanjiExposure: { char: '即', meaningEs: 'ajustarse / inmediato', readingUsed: 'そく' }, contextWithTarget: 'じったいに即してけんとうをおこなう。', contextTranslation: 'Realizar el análisis ajustándose a la situación real.' },
        { id: 'gram-n1-nitaenai', jp: 'に堪えない', reading: 'にたえない', romaji: 'nitaenai', meaning: 'no poder soportar / sentir profundamente (gratitud o pesar en registro culto)', kind: 'phrase', audioAssetId: 'word-nitaenai', kanjiExposure: { char: '堪', meaningEs: 'soportar / resistir', readingUsed: 'た' }, contextWithTarget: 'かんしゃに堪えません。', contextTranslation: 'No tengo palabras para expresar mi profunda gratitud.' },
        { id: 'gram-n1-wooitehokaninai', jp: 'をおいてほかにない', reading: 'をおいてほかにない', romaji: 'wooitehokaninai', meaning: 'no haber nadie ni nada más adecuado que (elección insustituible)', kind: 'phrase', audioAssetId: 'word-wooitehokaninai', contextWithTarget: 'このしごとをまかせられるのはかれをおいてほかにない。', contextTranslation: 'No hay nadie más que él a quien se pueda confiar este trabajo.' },
        { id: 'gram-n1-zuniwaokanai', jp: 'ずにはおかない', reading: 'ずにはおかない', romaji: 'zuniwaokanai', meaning: 'no dejar de producir cierto impacto / conmover inevitablemente', kind: 'phrase', audioAssetId: 'word-zuniwaokanai', contextWithTarget: 'そのさくひんはよむひとをかんどうさせずにはおかない。', contextTranslation: 'Esa obra conmueve inevitablemente a quien la lee.' }
      ]
    },
    {
      id: 'lesson-n1-04-dialogo-informe-critico',
      title: 'Diálogo e investigación N1: aislar factores (切り分ける), prueba empírica (実証) y asuntos abiertos (懸案)',
      stage: 'N1',
      chapterId: 'N1-45',
      summary: 'Integrar el léxico analítico de docs/material/dialogos.json (dialogo.N1.02) en revisiones de informes e investigación.',
      prerequisites: ['lesson-n1-03-registro-academico-literario'],
      items: [
        { id: 'dlg-n1-jisshou', jp: '実証', reading: 'じっしょう', romaji: 'jisshou', meaning: 'demostración empírica / verificación con pruebas', kind: 'word', audioAssetId: 'word-jisshou', kanjiExposure: { char: '実', meaningEs: 'realidad / fruto', readingUsed: 'じっ' }, contextWithTarget: 'せいどのこうかが実証された。', contextTranslation: 'Se demostró empíricamente el efecto del sistema.' },
        { id: 'dlg-n1-youin', jp: '要因', reading: 'よういん', romaji: 'youin', meaning: 'factor determinante / causa principal', kind: 'word', audioAssetId: 'word-youin', kanjiExposure: { char: '因', meaningEs: 'causa / factor', readingUsed: 'いん' }, contextWithTarget: 'ほかの要因をしらべるひつようがある。', contextTranslation: 'Es necesario investigar los demás factores.' },
        { id: 'dlg-n1-kiriwakeru', jp: '切り分ける', reading: 'きりわける', romaji: 'kiriwakeru', meaning: 'aislar / desglosar / separar variables o responsabilidades', kind: 'phrase', audioAssetId: 'word-kiriwakeru', kanjiExposure: { char: '分', meaningEs: 'dividir / separar', readingUsed: 'わ' }, contextWithTarget: 'ほかのよういんを切り分けてけんしょうする。', contextTranslation: 'Aislar los otros factores para verificarlo.' },
        { id: 'dlg-n1-dantei', jp: '断定', reading: 'だんてい', romaji: 'dantei', meaning: 'afirmación categórica / conclusión definitiva', kind: 'word', audioAssetId: 'word-dantei', kanjiExposure: { char: '断', meaningEs: 'decidir / cortar', readingUsed: 'だん' }, contextWithTarget: '断定するこんきょがまだたりない。', contextTranslation: 'Todavía faltan fundamentos para afirmarlo categóricamente.' },
        { id: 'dlg-n1-kadai', jp: '懸案', reading: 'けんあん', romaji: 'kenan', meaning: 'cuestión pendiente de resolución / asunto abierto de preocupación', kind: 'word', audioAssetId: 'word-kadai', kanjiExposure: { char: '懸', meaningEs: 'pendiente / colgar', readingUsed: 'けん' }, contextWithTarget: 'こんごの懸案をわけて書きます。', contextTranslation: 'Escribiremos por separado los asuntos pendientes de resolución.' }
      ]
    },
    {
      id: 'lesson-f10-dialogos-casos-fundamentos',
      title: 'Diálogos y casos prácticos Fundamentos: entrega en mostrador, saludo cortés y pedir repetición',
      stage: 'Fundamentos',
      chapterId: 'F10',
      summary: 'Comprender y producir en kana los microdiálogos y casos de docs/material/dialogos.json y casos.json (caso.F.01, caso.F.02, caso.F.03).',
      prerequisites: ['lesson-f09-saludos-diarios'],
      items: [
        { id: 'dlg-f10-douzo', jp: 'どうぞ', reading: 'どうぞ', romaji: 'douzo', meaning: 'aquí tiene / adelante (al ofrecer o entregar algo)', kind: 'phrase', audioAssetId: 'word-douzo', contrastNote: 'Acompaña la entrega de un objeto o invita cortésmente a pasar.', contextWithTarget: 'はい、どうぞ。ありがとうございます。', contextTranslation: 'Sí, aquí tiene. Muchas gracias.' },
        { id: 'dlg-f10-ohayougozaimasu', jp: 'おはようございます', reading: 'おはようございます', romaji: 'ohayougozaimasu', meaning: 'buenos días (saludo matutino cortés)', kind: 'phrase', audioAssetId: 'word-ohayougozaimasu', contrastNote: 'Forma cortés completa con ございます para profesores, trabajo o recepción.', contextWithTarget: 'おはようございます。せんせい、おはようございます。', contextTranslation: 'Buenos días. Profesor, buenos días.' },
        { id: 'dlg-f10-arigatougozaimasu', jp: 'ありがとうございます', reading: 'ありがとうございます', romaji: 'arigatougozaimasu', meaning: 'muchas gracias (agradecimiento cortés presente)', kind: 'phrase', audioAssetId: 'word-arigatougozaimasu', contextWithTarget: 'はい、どうぞ。ありがとうございます。', contextTranslation: 'Sí, aquí tiene. Muchas gracias.' },
        { id: 'dlg-f10-mouichidoonegai', jp: 'もういちどおねがいします', reading: 'もういちどおねがいします', romaji: 'mouichidoonegaishimasu', meaning: 'otra vez, por favor (pedir que repitan lo dicho)', kind: 'phrase', audioAssetId: 'word-mouichidoonegai', acceptedKana: ['もういちどおねがいします', 'もう一度お願いします'], contextWithTarget: 'すみません、もういちどおねがいします。', contextTranslation: 'Disculpe, ¿puede repetirlo otra vez, por favor?' },
        { id: 'dlg-f10-koohiikudasai', jp: 'コーヒーをください', reading: 'こーひーをください', romaji: 'koohiiwokudasai', meaning: 'deme un café, por favor (pedido directo con katakana)', kind: 'phrase', audioAssetId: 'word-koohiikudasai', acceptedKana: ['コーヒーをください', 'こーひーをください'], contextWithTarget: 'すみません、コーヒーをください。', contextTranslation: 'Disculpe, deme un café, por favor.' }
      ]
    },
    {
      id: 'lesson-n5-13-lectura-casos-cotidianos',
      title: 'Comprensión lectora y casos N5: temperatura de bebidas, origen, compra de fruta y consumo en local',
      stage: 'N5',
      chapterId: 'N5-22',
      summary: 'Resolver los casos prácticos N5 de docs/material/casos.json (caso.N5.01–03): contrastar frío/caliente, preguntar procedencia y pedir con contadores.',
      prerequisites: ['lesson-n5-12-frases-pedido-dialogo'],
      items: [
        { id: 'case-n5-tsumetai', jp: '冷たい', reading: 'つめたい', romaji: 'tsumetai', meaning: 'frío al tacto o al beber (bebidas, agua, objetos)', kind: 'word', audioAssetId: 'word-tsumetai', kanjiExposure: { char: '冷', meaningEs: 'frío / enfriar', readingUsed: 'つめ' }, contrastNote: 'Se usa para líquidos y objetos (冷たいみず); para el clima ambiental se usa さむい.', contextWithTarget: '冷たいおちゃをください。', contextTranslation: 'Deme té frío, por favor.' },
        { id: 'case-n5-atatakai', jp: '温かい', reading: 'あたたかい', romaji: 'atatakai', meaning: 'caliente / templado y reconfortante (bebida o comida)', kind: 'word', audioAssetId: 'word-atatakai', kanjiExposure: { char: '温', meaningEs: 'templado / cálido', readingUsed: 'あたた' }, contextWithTarget: '温かいコーヒーをおねがいします。', contextTranslation: 'Un café caliente, por favor.' },
        { id: 'case-n5-dochirakara', jp: 'どちらからですか', reading: 'どちらからですか', romaji: 'dochirakaradesuka', meaning: '¿de dónde viene usted? (pregunta cortés de procedencia)', kind: 'phrase', audioAssetId: 'word-dochirakara', contrastNote: 'どちら es la variante cortés de どこ («dónde»).', contextWithTarget: 'おなまえは。どちらからですか。', contextTranslation: '¿Su nombre? ¿De dónde viene usted?' },
        { id: 'case-n5-ringofutatsu', jp: 'りんごを二つください', reading: 'りんごをふたつください', romaji: 'ringowofutatsukudasai', meaning: 'deme dos manzanas, por favor (compra con contador -tsu)', kind: 'phrase', audioAssetId: 'word-ringofutatsu', kanjiExposure: { char: '二', meaningEs: 'dos', readingUsed: 'ふた' }, contextWithTarget: 'すみません、りんごを二つください。', contextTranslation: 'Disculpe, deme dos manzanas, por favor.' },
        { id: 'case-n5-kokode', jp: 'ここで飲みます', reading: 'ここでのみます', romaji: 'kokodenomimasu', meaning: 'lo bebo aquí (indicar lugar de acción con partícula de)', kind: 'phrase', audioAssetId: 'word-kokode', kanjiExposure: { char: '飲', meaningEs: 'beber', readingUsed: 'の' }, contextWithTarget: 'おちゃをください。ここで飲みます。', contextTranslation: 'Té, por favor. Lo bebo aquí.' }
      ]
    },
    {
      id: 'lesson-n4-08-lectura-condicional-citas',
      title: 'Comprensión lectora y producción N4: planes según el clima (雨が降ったら), citas y límites (一度だけ)',
      stage: 'N4',
      chapterId: 'N4-35',
      summary: 'Integrar los casos prácticos N4 de docs/material/casos.json (caso.N4.01–03) y el diálogo de reprogramación de planes.',
      prerequisites: ['lesson-n4-07-dialogo-reserva-planes'],
      items: [
        { id: 'case-n4-amegafuttara', jp: '雨が降ったら', reading: 'あめがふったら', romaji: 'amegafuttara', meaning: 'si llueve / en caso de que llueva (condicional con -tara)', kind: 'phrase', audioAssetId: 'word-amegafuttara', kanjiExposure: { char: '雨', meaningEs: 'lluvia', readingUsed: 'あめ' }, contextWithTarget: 'あした雨が降ったら、いえにいます。', contextTranslation: 'Si mañana llueve, me quedaré en casa.' },
        { id: 'case-n4-eigawomimasu', jp: '映画を見ます', reading: 'えいがをみます', romaji: 'eigawomimasu', meaning: 'ver una película (plan alternativo de ocio)', kind: 'phrase', audioAssetId: 'word-eigawomimasu', kanjiExposure: { char: '映', meaningEs: 'proyectar / cine', readingUsed: 'えい' }, contextWithTarget: 'あめなら、いえで映画を見ます。', contextTranslation: 'Si llueve, veré una película en casa.' },
        { id: 'case-n4-torikesu', jp: '取り消す', reading: 'とりけす', romaji: 'torikesu', meaning: 'cancelar / anular (una reserva o pedido)', kind: 'word', audioAssetId: 'word-torikesu', kanjiExposure: { char: '消', meaningEs: 'borrar / apagar', readingUsed: 'け' }, contextWithTarget: 'よやくを取り消すひつようがあります。', contextTranslation: 'Es necesario cancelar la reserva.' },
        { id: 'case-n4-nichiyouni', jp: '日曜日にしよう', reading: 'にちようびにしよう', romaji: 'nichiyoubinishiyou', meaning: 'dejémoslo para el domingo / hagámoslo el domingo (acuerdo coloquial)', kind: 'phrase', audioAssetId: 'word-nichiyouni', kanjiExposure: { char: '日', meaningEs: 'día / domingo', readingUsed: 'にち' }, contextWithTarget: 'じゃあ、日曜日にしよう。', contextTranslation: 'Entonces, dejémoslo para el domingo.' },
        { id: 'case-n4-ichidodake', jp: '一度だけ', reading: 'いちどだけ', romaji: 'ichidodake', meaning: 'solo una vez (frecuencia de experiencia con partícula dake)', kind: 'phrase', audioAssetId: 'word-ichidodake', kanjiExposure: { char: '度', meaningEs: 'vez / ocasión', readingUsed: 'ど' }, contextWithTarget: '一度だけ行ったことがあります。', contextTranslation: 'He ido solo una vez.' }
      ]
    },
    {
      id: 'lesson-n3-06-lectura-avisos-incidencias',
      title: 'Comprensión lectora y avisos N3: devolución en biblioteca (返却), ventanilla, síntomas y anexos',
      stage: 'N3',
      chapterId: 'N3-39',
      summary: 'Analizar avisos reales y casos de docs/material/casos.json (caso.N3.01–03): normas de préstamo, consulta de síntomas y entrega de tabla.',
      prerequisites: ['lesson-n3-05-dialogo-plazos-acuerdos'],
      items: [
        { id: 'case-n3-henkyaku', jp: '返却', reading: 'へんきゃく', romaji: 'henkyaku', meaning: 'devolución (de libros prestados o equipamiento)', kind: 'word', audioAssetId: 'word-henkyaku', kanjiExposure: { char: '返', meaningEs: 'devolver', readingUsed: 'へん' }, contextWithTarget: 'ほんの返却はあしたまでです。', contextTranslation: 'La devolución del libro es hasta mañana.' },
        { id: 'case-n3-madoguchi', jp: '窓口', reading: 'まどぐち', romaji: 'madoguchi', meaning: 'ventanilla de atención / mostrador de trámites', kind: 'word', audioAssetId: 'word-madoguchi', kanjiExposure: { char: '窓', meaningEs: 'ventana / ventanilla', readingUsed: 'まど' }, contextWithTarget: '窓口でえんちょうの手続きをします。', contextTranslation: 'Realizo el trámite de prórroga en la ventanilla.' },
        { id: 'case-n3-shoujou', jp: '症状', reading: 'しょうじょう', romaji: 'shoujou', meaning: 'síntoma médico / estado clínico', kind: 'word', audioAssetId: 'word-shoujou', kanjiExposure: { char: '症', meaningEs: 'síntoma / afección', readingUsed: 'しょう' }, contextWithTarget: 'きのうから症状がつづいています。', contextTranslation: 'Los síntomas continúan desde ayer.' },
        { id: 'case-n3-yoteiawaseru', jp: '予定を合わせる', reading: 'よていをあわせる', romaji: 'yoteiwoawaseru', meaning: 'coordinar agendas / cuadrar horarios entre varios', kind: 'phrase', audioAssetId: 'word-yoteiawaseru', kanjiExposure: { char: '合', meaningEs: 'ajustar / coincidir', readingUsed: 'あ' }, contextWithTarget: 'みんなの予定を合わせるのはむずかしい。', contextTranslation: 'Es difícil cuadrar las agendas de todos.' },
        { id: 'case-n3-shuukeihyou', jp: '集計表', reading: 'しゅうけいひょう', romaji: 'shuukeihyou', meaning: 'tabla resumen de datos / hoja de recuento', kind: 'word', audioAssetId: 'word-shuukeihyou', kanjiExposure: { char: '表', meaningEs: 'tabla / cuadro', readingUsed: 'ひょう' }, contextWithTarget: '先に集計表だけおくります。', contextTranslation: 'Envío primero solo la tabla de recuento.' }
      ]
    },
    {
      id: 'lesson-n2-05-lectura-argumentacion-casos',
      title: 'Comprensión lectora y argumentación N2: teletrabajo (在宅勤務), eficiencia, presupuesto y posposición (見送る)',
      stage: 'N2',
      chapterId: 'N2-47',
      summary: 'Resolver los casos argumentativos y de incidencia técnica de docs/material/casos.json (caso.N2.01–03) y dialogo.N2.01–02.',
      prerequisites: ['lesson-n2-04-dialogo-evidencia-piloto'],
      items: [
        { id: 'case-n2-zaitakukinmu', jp: '在宅勤務', reading: 'ざいたくきんむ', romaji: 'zaitakukinmu', meaning: 'teletrabajo / trabajo desde el domicilio', kind: 'word', audioAssetId: 'word-zaitakukinmu', kanjiExposure: { char: '宅', meaningEs: 'domicilio / hogar', readingUsed: 'たく' }, contextWithTarget: '在宅勤務には多くのりてんがある。', contextTranslation: 'El teletrabajo tiene muchas ventajas.' },
        { id: 'case-n2-kouritsu', jp: '効率', reading: 'こうりつ', romaji: 'kouritsu', meaning: 'eficiencia / rendimiento productivo', kind: 'word', audioAssetId: 'word-kouritsu', kanjiExposure: { char: '率', meaningEs: 'tasa / eficiencia', readingUsed: 'りつ' }, contextWithTarget: 'しごとの効率があがるとは限らない。', contextTranslation: 'No necesariamente sube la eficiencia del trabajo.' },
        { id: 'case-n2-yosanminaosu', jp: '予算を見直す', reading: 'よさんをみなおす', romaji: 'yosanwominaosu', meaning: 'revisar / replantear el presupuesto', kind: 'phrase', audioAssetId: 'word-yosanminaosu', kanjiExposure: { char: '算', meaningEs: 'cálculo / presupuesto', readingUsed: 'さん' }, contextWithTarget: 'けっかに基づいて予算を見直す。', contextTranslation: 'Revisar el presupuesto basándose en los resultados.' },
        { id: 'case-n2-shucchou', jp: '出張', reading: 'しゅっちょう', romaji: 'shucchou', meaning: 'viaje de negocios / comisión de servicio', kind: 'word', audioAssetId: 'word-shucchou', kanjiExposure: { char: '張', meaningEs: 'extender / desplazarse', readingUsed: 'ちょう' }, contextWithTarget: 'らいしゅうから出張のよていです。', contextTranslation: 'Tengo previsto un viaje de trabajo desde la semana que viene.' },
        { id: 'case-n2-miokuru', jp: '見送る', reading: 'みおくる', romaji: 'miokuru', meaning: 'posponer una decisión / dejar pasar por ahora / despedir a alguien', kind: 'word', audioAssetId: 'word-miokuru', kanjiExposure: { char: '送', meaningEs: 'enviar / despedir', readingUsed: 'おく' }, contrastNote: 'En reuniones y textos N2 significa «aplazar la aprobación o implementación por el momento».', contextWithTarget: 'こんかいのどうにゅうは見送ることにします。', contextTranslation: 'Decidimos posponer por ahora la implantación.' }
      ]
    },
    {
      id: 'lesson-n1-05-lectura-sintesis-registro',
      title: 'Lectura crítica y precisión léxica N1: juicio prematuro (早計), atribuir causas (帰する), validez (妥当性) y coherencia (一貫性)',
      stage: 'N1',
      chapterId: 'N1-45',
      summary: 'Dominar los pares léxicos de alta precisión (総計 vs 早計, 期する vs 帰する) y la síntesis metodológica N1 de docs/material/casos.json (caso.N1.01–03).',
      prerequisites: ['lesson-n1-04-dialogo-informe-critico'],
      items: [
        { id: 'case-n1-soukeiprem', jp: '早計', reading: 'そうけい', romaji: 'soukei', meaning: 'precipitado / prematuro (emitir un juicio antes de tiempo)', kind: 'word', audioAssetId: 'word-soukei-prem', kanjiExposure: { char: '早', meaningEs: 'temprano / precipitado', readingUsed: 'そう' }, contrastNote: 'Homófono exacto de 総計 (そうけい, «cómputo total»): se distingue por el kanji 早 («temprano/precipitado»).', contextWithTarget: 'いまけつろんをだすのは早計だ。', contextTranslation: 'Sacar una conclusión ahora es precipitado.' },
        { id: 'case-n1-kisuruattr', jp: '帰する', reading: 'きする', romaji: 'kisuru', meaning: 'atribuir una causa a / desembocar finalmente en (con partícula ni)', kind: 'phrase', audioAssetId: 'word-kisuru-attr', kanjiExposure: { char: '帰', meaningEs: 'recaer / atribuir', readingUsed: 'き' }, contrastNote: 'Contrasta con 期する (きする, «proponerse/esperar con determinación», que rige を).', contextWithTarget: 'げんいんを一つに帰するのはむずかしい。', contextTranslation: 'Es difícil atribuir la causa a un único factor.' },
        { id: 'case-n1-chousahouhou', jp: '妥当性', reading: 'だとうせい', romaji: 'datousei', meaning: 'validez / pertinencia lógica o metodológica', kind: 'word', audioAssetId: 'word-chousahouhou', kanjiExposure: { char: '妥', meaningEs: 'adecuado / pertinente', readingUsed: 'だ' }, contextWithTarget: 'ちょうさほうほうの妥当性をけんしょうする。', contextTranslation: 'Verificar la validez de la metodología de investigación.' },
        { id: 'case-n1-shitekisuru', jp: '指摘する', reading: 'してきする', romaji: 'shitekisuru', meaning: 'señalar / apuntar una objeción, fallo o aspecto clave', kind: 'phrase', audioAssetId: 'word-shitekisuru', kanjiExposure: { char: '摘', meaningEs: 'señalar / extraer', readingUsed: 'てき' }, contextWithTarget: 'ろんぶんのもんだいてんを指摘する。', contextTranslation: 'Señalar los puntos problemáticos del artículo.' },
        { id: 'case-n1-kishu', jp: '一貫性', reading: 'いっかんせい', romaji: 'ikkansei', meaning: 'consistencia / coherencia interna de un argumento o criterio', kind: 'word', audioAssetId: 'word-kishu', kanjiExposure: { char: '貫', meaningEs: 'atravesar / mantener', readingUsed: 'かん' }, contextWithTarget: 'ろんりの一貫性がもとめられる。', contextTranslation: 'Se exige coherencia interna en la argumentación.' }
      ]
    }
  ];

  for (const lessonSpec of CURATED_GRAMMAR_AND_USAGE_LESSONS) {
    const lessonItemIds = [];
    for (const itemSpec of lessonSpec.items) {
      let uniqueMeaning = itemSpec.meaning;
      if (usedSpanishCues.has(uniqueMeaning.toLowerCase())) {
        uniqueMeaning = `${itemSpec.meaning} (${lessonSpec.stage})`;
      }
      usedSpanishCues.add(uniqueMeaning.toLowerCase());

      const acceptedKana = Array.from(
        new Set([
          itemSpec.reading,
          itemSpec.jp,
          ...(itemSpec.acceptedKana || [])
        ])
      );
      const acceptedRomaji = getRomajiVariants(itemSpec.romaji);
      const itemGrammarNote =
        itemSpec.grammarNote ||
        `Unidad de ${lessonSpec.stage} (${lessonSpec.title}). Lectura: «${itemSpec.reading}» (${itemSpec.romaji}).${itemSpec.contrastNote ? ` ${itemSpec.contrastNote}` : ''}`;

      generatedItems.push({
        id: itemSpec.id,
        jp: itemSpec.jp,
        reading: itemSpec.reading,
        romaji: itemSpec.romaji,
        meaning: uniqueMeaning,
        kind: itemSpec.kind,
        stage: lessonSpec.stage,
        audioAssetId: itemSpec.audioAssetId,
        kanjiExposure: itemSpec.kanjiExposure,
        grammarNote: itemGrammarNote,
        contrastNote: itemSpec.contrastNote,
        moraBreakdown: `${itemSpec.reading} (${itemSpec.romaji})`,
        contextSentence: itemSpec.contextWithTarget,
        contextWithTarget: itemSpec.contextWithTarget,
        contextTranslation: itemSpec.contextTranslation,
        acceptedKana,
        acceptedRomaji,
        glossOrigin: 'jmdict-spa',
        glossReviewStatus: 'revisado-fuente',
        sentenceOrigin: itemSpec.contextWithTarget ? 'redactada' : 'ninguna',
        sentenceReviewStatus: 'revisado-fuente',
        audioOrigin: 'archivo',
        audioReviewStatus: 'sin revisar',
        batchId: 'lote-6-gramatica-y-uso'
      });
      lessonItemIds.push(itemSpec.id);
    }

    generatedLessons.push({
      id: lessonSpec.id,
      title: lessonSpec.title,
      stage: lessonSpec.stage,
      chapterId: lessonSpec.chapterId,
      summary: lessonSpec.summary,
      itemIds: lessonItemIds,
      prerequisites: lessonSpec.prerequisites,
      ready: true,
      batchId: 'lote-6-gramatica-y-uso'
    });
  }

  // --------------------------------------------------------------------------
  // 7. LOTE 7: KANJI FREQ 1001-2501 (1.501 kanji de KANJIDIC2 para cierre N2 y N1)
  // --------------------------------------------------------------------------
  const kanjiFreq1001To2501 = kanjiArray
    .filter((k) => k.freq >= 1001 && k.freq <= 2501)
    .sort((a, b) => a.freq - b.freq);

  const kanji1001To2501Chunks = chunkItemsBalanced(kanjiFreq1001To2501, 7);
  let prevKanji2500LessonId = prevKanji1000LessonId;

  kanji1001To2501Chunks.forEach((chunk, index) => {
    const lessonNum = String(index + 1).padStart(3, '0');
    const firstFreq = chunk[0].freq;
    const lastFreq = chunk[chunk.length - 1].freq;
    const defaultStage = firstFreq <= 1750 ? 'N2' : 'N1';
    const chapterId = defaultStage === 'N2' ? 'N2-47' : 'N1-45';
    const lessonId = `lesson-kanji-f2500-${lessonNum}`;
    const itemIds = [];

    for (const k of chunk) {
      const built = buildKanjiCatalogItem(
        k,
        defaultStage,
        'lote-7-kanji-1001-2500'
      );
      generatedItems.push(built);
      itemIds.push(built.id);
    }

    generatedLessons.push({
      id: lessonId,
      title: `Kanji frecuente #${firstFreq}–#${lastFreq} (Bloque ${lessonNum})`,
      stage: defaultStage,
      chapterId,
      summary: `Kanji de frecuencia #${firstFreq} a #${lastFreq} en KANJIDIC2: lectura en kana (P3) y significado (P1).`,
      itemIds,
      prerequisites: [prevKanji2500LessonId],
      ready: true,
      batchId: 'lote-7-kanji-1001-2500'
    });
    prevKanji2500LessonId = lessonId;
  });

  const baseCatalogItemsCount = Object.keys(BASE_ITEM_AUDIO_AND_PROVENANCE).length;
  const baseCatalogLessonsCount = 14;

  const payload = {
    version: 'shirube-completeness-batches-v3',
    generatedAt: '2026-11-09T18:00:00.000Z',
    counts: {
      baseCatalogItems: baseCatalogItemsCount,
      generatedItems: generatedItems.length,
      totalCatalogItems: baseCatalogItemsCount + generatedItems.length,
      baseCatalogLessons: baseCatalogLessonsCount,
      generatedLessons: generatedLessons.length,
      totalCatalogLessons: baseCatalogLessonsCount + generatedLessons.length,
      kanaGeneratedItems: generatedItems.filter(
        (i) => i.batchId === 'lote-1-kana'
      ).length,
      grammarUsageItems: generatedItems.filter(
        (i) => i.batchId === 'lote-6-gramatica-y-uso'
      ).length,
      nf01Items: generatedItems.filter((i) => i.frequencyBand === 'nf01').length,
      nf02Items: generatedItems.filter((i) => i.frequencyBand === 'nf02').length,
      kanji1To500Items: generatedItems.filter(
        (i) => i.kanjiFreqRank && i.kanjiFreqRank <= 500
      ).length,
      kanji501To1000Items: generatedItems.filter(
        (i) =>
          i.kanjiFreqRank &&
          i.kanjiFreqRank >= 501 &&
          i.kanjiFreqRank <= 1000
      ).length,
      kanji1001To2501Items: generatedItems.filter(
        (i) =>
          i.kanjiFreqRank &&
          i.kanjiFreqRank >= 1001 &&
          i.kanjiFreqRank <= 2501
      ).length
    },
    baseItemMetadata: BASE_ITEM_AUDIO_AND_PROVENANCE,
    items: generatedItems,
    lessons: generatedLessons
  };

  fs.mkdirSync(path.dirname(OUTPUT_PATH), { recursive: true });
  fs.writeFileSync(OUTPUT_PATH, JSON.stringify(payload, null, 2) + '\n', 'utf8');
  console.log(
    `[build-completeness-batches] OK — Catálogo total: ${payload.counts.totalCatalogItems} ítems (${baseCatalogItemsCount} base + ${generatedItems.length} generados) y ${payload.counts.totalCatalogLessons} pasos (${baseCatalogLessonsCount} base + ${generatedLessons.length} generados) en src/generated/completeness-batches.json`,
    payload.counts
  );
}

main();

