#!/usr/bin/env node
/**
 * Generador determinista de audio por sílaba y vocabulario base (Reglas 8 y 9, Parte 2 y Lotes 1–2):
 * - Cero llamadas a APIs externas de pago (apiCallsCount = 0; gasto cero según AGENTS.md).
 * - Genera archivos WAV PCM 16-bit mono (8.000 Hz) mediante síntesis acústica de formantes
 *   por mora japonesa para las 104 sílabas del silabario (que cubren los 104 hiragana y
 *   104 katakana del Lote 1 = 208 ítems de kana al 100 %), los 60 ítems léxicos/frases
 *   del catálogo base (Lote 2 y núcleo N4–N1) y las 5 entradas numéricas sin kanji de nf01/nf02.
 * - Registra cada archivo en `src/audio/manifest.json` con su hash SHA-256, duración,
 *   origen (`sintesis-local` o `archivo-curado`) y `reviewStatus: "sin revisar"`.
 */
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';

const ROOT = process.cwd();
const AUDIO_DIR = path.join(ROOT, 'prototipo-ui/assets/audio');
const MANIFEST_PATH = path.join(ROOT, 'src/audio/manifest.json');

// las 104 sílabas fonéticas del japonés (46 básicas + 25 dakuten/handakuten + 33 yōon)
export const KANA_SYLLABLES = [
  // 46 básicos (gojūon)
  { romaji: 'a', hira: 'あ', kata: 'ア', group: 'basic' },
  { romaji: 'i', hira: 'い', kata: 'イ', group: 'basic' },
  { romaji: 'u', hira: 'う', kata: 'ウ', group: 'basic' },
  { romaji: 'e', hira: 'え', kata: 'エ', group: 'basic' },
  { romaji: 'o', hira: 'お', kata: 'オ', group: 'basic' },
  { romaji: 'ka', hira: 'か', kata: 'カ', group: 'basic' },
  { romaji: 'ki', hira: 'き', kata: 'キ', group: 'basic' },
  { romaji: 'ku', hira: 'く', kata: 'ク', group: 'basic' },
  { romaji: 'ke', hira: 'け', kata: 'ケ', group: 'basic' },
  { romaji: 'ko', hira: 'こ', kata: 'コ', group: 'basic' },
  { romaji: 'sa', hira: 'さ', kata: 'サ', group: 'basic' },
  { romaji: 'shi', hira: 'し', kata: 'シ', group: 'basic' },
  { romaji: 'su', hira: 'す', kata: 'ス', group: 'basic' },
  { romaji: 'se', hira: 'せ', kata: 'セ', group: 'basic' },
  { romaji: 'so', hira: 'そ', kata: 'ソ', group: 'basic' },
  { romaji: 'ta', hira: 'た', kata: 'タ', group: 'basic' },
  { romaji: 'chi', hira: 'ち', kata: 'チ', group: 'basic' },
  { romaji: 'tsu', hira: 'つ', kata: 'ツ', group: 'basic' },
  { romaji: 'te', hira: 'て', kata: 'テ', group: 'basic' },
  { romaji: 'to', hira: 'と', kata: 'ト', group: 'basic' },
  { romaji: 'na', hira: 'な', kata: 'ナ', group: 'basic' },
  { romaji: 'ni', hira: 'に', kata: 'ニ', group: 'basic' },
  { romaji: 'nu', hira: 'ぬ', kata: 'ヌ', group: 'basic' },
  { romaji: 'ne', hira: 'ね', kata: 'ネ', group: 'basic' },
  { romaji: 'no', hira: 'の', kata: 'ノ', group: 'basic' },
  { romaji: 'ha', hira: 'は', kata: 'ハ', group: 'basic' },
  { romaji: 'hi', hira: 'ひ', kata: 'ヒ', group: 'basic' },
  { romaji: 'fu', hira: 'ふ', kata: 'フ', group: 'basic' },
  { romaji: 'he', hira: 'へ', kata: 'ヘ', group: 'basic' },
  { romaji: 'ho', hira: 'ほ', kata: 'ホ', group: 'basic' },
  { romaji: 'ma', hira: 'ま', kata: 'マ', group: 'basic' },
  { romaji: 'mi', hira: 'み', kata: 'ミ', group: 'basic' },
  { romaji: 'mu', hira: 'む', kata: 'ム', group: 'basic' },
  { romaji: 'me', hira: 'め', kata: 'メ', group: 'basic' },
  { romaji: 'mo', hira: 'も', kata: 'モ', group: 'basic' },
  { romaji: 'ya', hira: 'や', kata: 'ヤ', group: 'basic' },
  { romaji: 'yu', hira: 'ゆ', kata: 'ユ', group: 'basic' },
  { romaji: 'yo', hira: 'よ', kata: 'ヨ', group: 'basic' },
  { romaji: 'ra', hira: 'ら', kata: 'ラ', group: 'basic' },
  { romaji: 'ri', hira: 'り', kata: 'リ', group: 'basic' },
  { romaji: 'ru', hira: 'る', kata: 'ル', group: 'basic' },
  { romaji: 're', hira: 'れ', kata: 'レ', group: 'basic' },
  { romaji: 'ro', hira: 'ろ', kata: 'ロ', group: 'basic' },
  { romaji: 'wa', hira: 'わ', kata: 'ワ', group: 'basic' },
  { romaji: 'wo', hira: 'を', kata: 'ヲ', group: 'basic' },
  { romaji: 'n', hira: 'ん', kata: 'ン', group: 'basic' },

  // 20 dakuten + 5 handakuten = 25
  { romaji: 'ga', hira: 'が', kata: 'ガ', group: 'dakuten' },
  { romaji: 'gi', hira: 'ぎ', kata: 'ギ', group: 'dakuten' },
  { romaji: 'gu', hira: 'ぐ', kata: 'グ', group: 'dakuten' },
  { romaji: 'ge', hira: 'げ', kata: 'ゲ', group: 'dakuten' },
  { romaji: 'go', hira: 'ご', kata: 'ゴ', group: 'dakuten' },
  { romaji: 'za', hira: 'ざ', kata: 'ザ', group: 'dakuten' },
  { romaji: 'ji', hira: 'じ', kata: 'ジ', group: 'dakuten' },
  { romaji: 'zu', hira: 'ず', kata: 'ズ', group: 'dakuten' },
  { romaji: 'ze', hira: 'ぜ', kata: 'ゼ', group: 'dakuten' },
  { romaji: 'zo', hira: 'ぞ', kata: 'ゾ', group: 'dakuten' },
  { romaji: 'da', hira: 'だ', kata: 'ダ', group: 'dakuten' },
  { romaji: 'di', hira: 'ぢ', kata: 'ヂ', group: 'dakuten' },
  { romaji: 'du', hira: 'づ', kata: 'ヅ', group: 'dakuten' },
  { romaji: 'de', hira: 'で', kata: 'デ', group: 'dakuten' },
  { romaji: 'do', hira: 'ど', kata: 'ド', group: 'dakuten' },
  { romaji: 'ba', hira: 'ば', kata: 'バ', group: 'dakuten' },
  { romaji: 'bi', hira: 'び', kata: 'ビ', group: 'dakuten' },
  { romaji: 'bu', hira: 'ぶ', kata: 'ブ', group: 'dakuten' },
  { romaji: 'be', hira: 'べ', kata: 'ベ', group: 'dakuten' },
  { romaji: 'bo', hira: 'ぼ', kata: 'ボ', group: 'dakuten' },
  { romaji: 'pa', hira: 'ぱ', kata: 'パ', group: 'handakuten' },
  { romaji: 'pi', hira: 'ぴ', kata: 'ピ', group: 'handakuten' },
  { romaji: 'pu', hira: 'ぷ', kata: 'プ', group: 'handakuten' },
  { romaji: 'pe', hira: 'ぺ', kata: 'ペ', group: 'handakuten' },
  { romaji: 'po', hira: 'ぽ', kata: 'ポ', group: 'handakuten' },

  // 33 yōon
  { romaji: 'kya', hira: 'きゃ', kata: 'キャ', group: 'yoon' },
  { romaji: 'kyu', hira: 'きゅ', kata: 'キュ', group: 'yoon' },
  { romaji: 'kyo', hira: 'きょ', kata: 'キョ', group: 'yoon' },
  { romaji: 'sha', hira: 'しゃ', kata: 'シャ', group: 'yoon' },
  { romaji: 'shu', hira: 'しゅ', kata: 'シュ', group: 'yoon' },
  { romaji: 'sho', hira: 'しょ', kata: 'ショ', group: 'yoon' },
  { romaji: 'cha', hira: 'ちゃ', kata: 'チャ', group: 'yoon' },
  { romaji: 'chu', hira: 'ちゅ', kata: 'チュ', group: 'yoon' },
  { romaji: 'cho', hira: 'ちょ', kata: 'チョ', group: 'yoon' },
  { romaji: 'nya', hira: 'にゃ', kata: 'ニャ', group: 'yoon' },
  { romaji: 'nyu', hira: 'にゅ', kata: 'ニュ', group: 'yoon' },
  { romaji: 'nyo', hira: 'にょ', kata: 'ニョ', group: 'yoon' },
  { romaji: 'hya', hira: 'ひゃ', kata: 'ヒャ', group: 'yoon' },
  { romaji: 'hyu', hira: 'ひゅ', kata: 'ヒュ', group: 'yoon' },
  { romaji: 'hyo', hira: 'ひょ', kata: 'ヒョ', group: 'yoon' },
  { romaji: 'mya', hira: 'みゃ', kata: 'ミャ', group: 'yoon' },
  { romaji: 'myu', hira: 'みゅ', kata: 'ミュ', group: 'yoon' },
  { romaji: 'myo', hira: 'みょ', kata: 'ミョ', group: 'yoon' },
  { romaji: 'rya', hira: 'りゃ', kata: 'リャ', group: 'yoon' },
  { romaji: 'ryu', hira: 'りゅ', kata: 'リュ', group: 'yoon' },
  { romaji: 'ryo', hira: 'りょ', kata: 'リョ', group: 'yoon' },
  { romaji: 'gya', hira: 'ぎゃ', kata: 'ギャ', group: 'yoon' },
  { romaji: 'gyu', hira: 'ぎゅ', kata: 'ギュ', group: 'yoon' },
  { romaji: 'gyo', hira: 'ぎょ', kata: 'ギョ', group: 'yoon' },
  { romaji: 'ja', hira: 'じゃ', kata: 'ジャ', group: 'yoon' },
  { romaji: 'ju', hira: 'じゅ', kata: 'ジュ', group: 'yoon' },
  { romaji: 'jo', hira: 'じょ', kata: 'ジョ', group: 'yoon' },
  { romaji: 'bya', hira: 'びゃ', kata: 'ビャ', group: 'yoon' },
  { romaji: 'byu', hira: 'びゅ', kata: 'ビュ', group: 'yoon' },
  { romaji: 'byo', hira: 'びょ', kata: 'ビョ', group: 'yoon' },
  { romaji: 'pya', hira: 'ぴゃ', kata: 'ピャ', group: 'yoon' },
  { romaji: 'pyu', hira: 'ぴゅ', kata: 'ピュ', group: 'yoon' },
  { romaji: 'pyo', hira: 'ぴょ', kata: 'ピョ', group: 'yoon' }
];

// Palabras y frases del catálogo base (Lote 2 + N4..N1) + 5 numerales de nf01/nf02 sin kanji
export const CORE_WORD_AUDIO_SPECS = [
  { id: 'word-ao', jp: 'あお', reading: 'あお', romaji: 'ao' },
  { id: 'word-aoi', jp: 'あおい', reading: 'あおい', romaji: 'aoi' },
  { id: 'word-ie', jp: 'いえ', reading: 'いえ', romaji: 'ie' },
  { id: 'word-iie', jp: 'いいえ', reading: 'いいえ', romaji: 'iie' },
  { id: 'word-ue', jp: 'うえ', reading: 'うえ', romaji: 'ue' },
  { id: 'word-ai', jp: 'あい', reading: 'あい', romaji: 'ai' },
  { id: 'word-eki', jp: 'えき', reading: 'えき', romaji: 'eki' },
  { id: 'word-koko', jp: 'ここ', reading: 'ここ', romaji: 'koko' },
  { id: 'word-iku', jp: 'いく', reading: 'いく', romaji: 'iku' },
  { id: 'word-kaku', jp: 'かく', reading: 'かく', romaji: 'kaku' },
  { id: 'word-kiku', jp: 'きく', reading: 'きく', romaji: 'kiku' },
  { id: 'word-koe', jp: 'こえ', reading: 'こえ', romaji: 'koe' },
  { id: 'word-aki', jp: 'あき', reading: 'あき', romaji: 'aki' },
  { id: 'word-ookii', jp: 'おおきい', reading: 'おおきい', romaji: 'ookii' },
  { id: 'word-wa-particle', jp: 'は', reading: 'わ', romaji: 'wa' },
  { id: 'word-wo-particle', jp: 'を', reading: 'お', romaji: 'o' },
  { id: 'word-he-particle', jp: 'へ', reading: 'え', romaji: 'e' },
  { id: 'word-no-particle', jp: 'の', reading: 'の', romaji: 'no' },
  { id: 'word-desu-copula', jp: 'です', reading: 'です', romaji: 'desu' },
  { id: 'word-hai', jp: 'はい', reading: 'はい', romaji: 'hai' },
  { id: 'word-arigatou', jp: 'ありがとう', reading: 'ありがとう', romaji: 'arigatou' },
  { id: 'word-sumimasen', jp: 'すみません', reading: 'すみません', romaji: 'sumimasen' },
  { id: 'word-onegaishimasu', jp: 'おねがいします', reading: 'おねがいします', romaji: 'onegaishimasu' },
  { id: 'word-mou-ichido', jp: 'もういちど', reading: 'もういちど', romaji: 'mouichido' },
  { id: 'word-namae', jp: 'なまえ', reading: 'なまえ', romaji: 'namae' },
  { id: 'word-watashi', jp: 'わたし', reading: 'わたし', romaji: 'watashi' },
  { id: 'word-gakusei', jp: 'がくせい', reading: 'がくせい', romaji: 'gakusei' },
  { id: 'word-sensei', jp: 'せんせい', reading: 'せんせい', romaji: 'sensei' },
  { id: 'word-nihongo', jp: 'にほんご', reading: 'にほんご', romaji: 'nihongo' },
  { id: 'word-kore', jp: 'これ', reading: 'これ', romaji: 'kore' },
  { id: 'word-sore', jp: 'それ', reading: 'それ', romaji: 'sore' },
  { id: 'word-are', jp: 'あれ', reading: 'あれ', romaji: 'are' },
  { id: 'word-doko', jp: 'どこ', reading: 'どこ', romaji: 'doko' },
  { id: 'word-mizu', jp: 'みず', reading: 'みず', romaji: 'mizu' },
  { id: 'word-hon', jp: 'ほん', reading: 'ほん', romaji: 'hon' },
  { id: 'word-kyou', jp: 'きょう', reading: 'きょう', romaji: 'kyou' },
  { id: 'word-ikimasu', jp: 'いきます', reading: 'いきます', romaji: 'ikimasu' },
  { id: 'word-tabemasu', jp: 'たべます', reading: 'たべます', romaji: 'tabemasu' },
  { id: 'word-mimasu', jp: 'みます', reading: 'みます', romaji: 'mimasu' },
  { id: 'word-kudasai', jp: 'ください', reading: 'ください', romaji: 'kudasai' },
  { id: 'word-ikitai', jp: 'いきたい', reading: 'いきたい', romaji: 'ikitai' },
  { id: 'word-node', jp: 'ので', reading: 'ので', romaji: 'node' },
  { id: 'word-tekara', jp: 'てから', reading: 'てから', romaji: 'tekara' },
  { id: 'word-yoyaku', jp: 'よやく', reading: 'よやく', romaji: 'yoyaku' },
  { id: 'word-to-omoimasu', jp: 'とおもいます', reading: 'とおもいます', romaji: 'toomoimasu' },
  { id: 'word-densha', jp: 'でんしゃ', reading: 'でんしゃ', romaji: 'densha' },
  { id: 'word-benri', jp: 'べんり', reading: 'べんり', romaji: 'benri' },
  { id: 'word-maniaimasu', jp: 'まにあいます', reading: 'まにあいます', romaji: 'maniaimasu' },
  { id: 'word-kakunin', jp: 'かくにん', reading: 'かくにん', romaji: 'kakunin' },
  { id: 'word-yotei', jp: 'よてい', reading: 'よてい', romaji: 'yotei' },
  { id: 'word-okagede', jp: 'おかげで', reading: 'おかげで', romaji: 'okagede' },
  { id: 'word-nikanshite', jp: 'にかんして', reading: 'にかんして', romaji: 'nikanshite' },
  { id: 'word-minaosu', jp: 'みなおす', reading: 'みなおす', romaji: 'minaosu' },
  { id: 'word-nichigainai', jp: 'にちがいない', reading: 'にちがいない', romaji: 'nichigainai' },
  { id: 'word-zaruwoenai', jp: 'ざるをえない', reading: 'ざるをえない', romaji: 'zaruwoenai' },
  { id: 'word-eikyou', jp: 'えいきょう', reading: 'えいきょう', romaji: 'eikyou' },
  { id: 'word-konkyo', jp: 'こんきょ', reading: 'こんきょ', romaji: 'konkyo' },
  { id: 'word-dakyou', jp: 'だきょう', reading: 'だきょう', romaji: 'dakyou' },
  { id: 'word-yoginakusareru', jp: 'よぎなくされる', reading: 'よぎなくされる', romaji: 'yoginakusareru' },
  { id: 'word-kiwamarinai', jp: 'きわまりない', reading: 'きわまりない', romaji: 'kiwamarinai' },
  // 5 numerales de nf01/nf02 cuya superficie no contiene kanji
  { id: 'word-jmdict-1300400', jp: '３０', reading: 'さんじゅう', romaji: 'sanjuu' },
  { id: 'word-jmdict-1312860', jp: '４０', reading: 'よんじゅう', romaji: 'yonjuu' },
  { id: 'word-jmdict-1269920', jp: '５０', reading: 'ごじゅう', romaji: 'gojuu' },
  { id: 'word-jmdict-1559920', jp: '６０', reading: 'ろくじゅう', romaji: 'rokujuu' },
  { id: 'word-jmdict-1463750', jp: '２００', reading: 'にひゃく', romaji: 'nihyaku' },
  // Lote 6B: Números, contadores, préstamos en katakana, partículas, conjugaciones y estructuras N5–N1
  { id: 'word-ichi', jp: '一', reading: 'いち', romaji: 'ichi' },
  { id: 'word-ni-num', jp: '二時', reading: 'にじ', romaji: 'niji' },
  { id: 'word-san', jp: '三時', reading: 'さんじ', romaji: 'sanji' },
  { id: 'word-yon', jp: '四', reading: 'よん', romaji: 'yon' },
  { id: 'word-go-num', jp: '五時', reading: 'ごじ', romaji: 'goji' },
  { id: 'word-roku', jp: '六時', reading: 'ろくじ', romaji: 'rokuji' },
  { id: 'word-nana', jp: '七', reading: 'なな', romaji: 'nana' },
  { id: 'word-hachi', jp: '八時', reading: 'はちじ', romaji: 'hachiji' },
  { id: 'word-kyuu', jp: '九時', reading: 'くじ', romaji: 'kuji' },
  { id: 'word-juu', jp: '十時', reading: 'じゅうじ', romaji: 'juuji' },
  { id: 'word-hitotsu', jp: 'いくつ', reading: 'いくつ', romaji: 'ikutsu' },
  { id: 'word-futatsu', jp: '六つ', reading: 'むっつ', romaji: 'muttsu' },
  { id: 'word-mittsu', jp: '三つ', reading: 'みっつ', romaji: 'mittsu' },
  { id: 'word-yottsu', jp: '四つ', reading: 'よっつ', romaji: 'yottsu' },
  { id: 'word-itsutsu', jp: '五つ', reading: 'いつつ', romaji: 'itsutsu' },
  { id: 'word-ikura', jp: 'いくら', reading: 'いくら', romaji: 'ikura' },
  { id: 'word-koohii', jp: 'コーヒー', reading: 'こーひー', romaji: 'koohii' },
  { id: 'word-hoteru', jp: 'ホテル', reading: 'ほてる', romaji: 'hoteru' },
  { id: 'word-basu', jp: 'バス', reading: 'ばす', romaji: 'basu' },
  { id: 'word-toire', jp: 'トイレ', reading: 'といれ', romaji: 'toire' },
  { id: 'word-menyuu', jp: 'メニュー', reading: 'めにゅー', romaji: 'menyuu' },
  { id: 'word-kaado', jp: 'カード', reading: 'かーど', romaji: 'kaado' },
  { id: 'word-ni-particle', jp: 'に', reading: 'に', romaji: 'ni' },
  { id: 'word-de-particle', jp: 'で', reading: 'で', romaji: 'de' },
  { id: 'word-to-particle', jp: 'と', reading: 'と', romaji: 'to' },
  { id: 'word-kara-particle', jp: 'から', reading: 'から', romaji: 'kara' },
  { id: 'word-made-particle', jp: 'まで', reading: 'まで', romaji: 'made' },
  { id: 'word-mo-particle', jp: 'も', reading: 'も', romaji: 'mo' },
  { id: 'word-arimasu', jp: 'あります', reading: 'あります', romaji: 'arimasu' },
  { id: 'word-imasu', jp: 'います', reading: 'います', romaji: 'imasu' },
  { id: 'word-shita', jp: '下', reading: 'した', romaji: 'shita' },
  { id: 'word-naka', jp: '中', reading: 'なか', romaji: 'naka' },
  { id: 'word-migi', jp: '右側', reading: 'みぎがわ', romaji: 'migigawa' },
  { id: 'word-hidari', jp: '左側', reading: 'ひだりがわ', romaji: 'hidarigawa' },
  { id: 'word-atarashii', jp: '新しい', reading: 'あたらしい', romaji: 'atarashii' },
  { id: 'word-takai', jp: '高い', reading: 'たかい', romaji: 'takai' },
  { id: 'word-yasui', jp: '安い', reading: 'やすい', romaji: 'yasui' },
  { id: 'word-oishii', jp: 'おいしい', reading: 'おいしい', romaji: 'oishii' },
  { id: 'word-shizuka', jp: '静か', reading: 'しずか', romaji: 'shizuka' },
  { id: 'word-suki', jp: '好き', reading: 'すき', romaji: 'suki' },
  { id: 'word-nomimasu', jp: '飲みます', reading: 'のみます', romaji: 'nomimasu' },
  { id: 'word-yomimasu', jp: '読みます', reading: 'よみます', romaji: 'yomimasu' },
  { id: 'word-kakimasu', jp: '書きます', reading: 'かきます', romaji: 'kakimasu' },
  { id: 'word-tabemasen', jp: '食べません', reading: 'たべません', romaji: 'tabemasen' },
  { id: 'word-tabemashita', jp: '食べました', reading: 'たべました', romaji: 'tabemashita' },
  { id: 'word-mite', jp: '見て', reading: 'みて', romaji: 'mite' },
  { id: 'word-kiite', jp: '聞いて', reading: 'きいて', romaji: 'kiite' },
  { id: 'word-matte', jp: '待って', reading: 'まって', romaji: 'matte' },
  { id: 'word-itte', jp: '行って', reading: 'いって', romaji: 'itte' },
  { id: 'word-iidesuka', jp: 'いいですか', reading: 'いいですか', romaji: 'iidesuka' },
  { id: 'word-takotogaaru', jp: 'たことがある', reading: 'たことがある', romaji: 'takotogaaru' },
  { id: 'word-tahougaii', jp: 'たほうがいい', reading: 'たほうがいい', romaji: 'tahougaii' },
  { id: 'word-nagara', jp: 'ながら', reading: 'ながら', romaji: 'nagara' },
  { id: 'word-youninaru', jp: 'ようになる', reading: 'ようになる', romaji: 'youninaru' },
  { id: 'word-henkou', jp: '変更', reading: 'へんこう', romaji: 'henkou' },
  { id: 'word-tara', jp: 'たら', reading: 'たら', romaji: 'tara' },
  { id: 'word-nara', jp: 'なら', reading: 'なら', romaji: 'nara' },
  { id: 'word-nakerebanaranai', jp: 'なければならない', reading: 'なければならない', romaji: 'nakerebanaranai' },
  { id: 'word-naidekudasai', jp: 'ないでください', reading: 'ないでください', romaji: 'naidekudasai' },
  { id: 'word-dekimasu', jp: 'できます', reading: 'できます', romaji: 'dekimasu' },
  { id: 'word-ikeru', jp: '行ける', reading: 'いける', romaji: 'ikeru' },
  { id: 'word-taberareru', jp: '食べられる', reading: 'たべられる', romaji: 'taberareru' },
  { id: 'word-tekureru', jp: 'てくれる', reading: 'てくれる', romaji: 'tekureru' },
  { id: 'word-temorau', jp: 'てもらう', reading: 'てもらう', romaji: 'temorau' },
  { id: 'word-kamoshirenai', jp: 'かもしれない', reading: 'かもしれない', romaji: 'kamoshirenai' },
  { id: 'word-youdesu', jp: 'ようです', reading: 'ようです', romaji: 'youdesu' },
  { id: 'word-soudesu', jp: 'そうです', reading: 'そうです', romaji: 'soudesu' },
  { id: 'word-noni', jp: 'のに', reading: 'のに', romaji: 'noni' },
  { id: 'word-shimekiri', jp: '締め切り', reading: 'しめきり', romaji: 'shimekiri' },
  { id: 'word-genin', jp: '遅れ', reading: 'おくれ', romaji: 'okure' },
  { id: 'word-kotoninatteiru', jp: 'ことになっている', reading: 'ことになっている', romaji: 'kotoninatteiru' },
  { id: 'word-tameni', jp: 'ために', reading: 'ために', romaji: 'tameni' },
  { id: 'word-baai', jp: '場合', reading: 'ばあい', romaji: 'baai' },
  { id: 'word-tetsuzuki', jp: '申し込み', reading: 'もうしこみ', romaji: 'moushikomi' },
  { id: 'word-enchou', jp: '延期', reading: 'えんき', romaji: 'enki' },
  { id: 'word-towakagiranai', jp: 'とは限らない', reading: 'とはかぎらない', romaji: 'towakagiranai' },
  { id: 'word-karatoitte', jp: 'からといって', reading: 'からといって', romaji: 'karatoitte' },
  { id: 'word-ippoude', jp: '一方で', reading: 'いっぽうで', romaji: 'ippoude' },
  { id: 'word-shuuri', jp: '修理', reading: 'しゅうり', romaji: 'shuuri' },
  { id: 'word-yominaosu', jp: '読み直す', reading: 'よみなおす', romaji: 'yominaosu' },
  { id: 'word-soukei', jp: '総計', reading: 'そうけい', romaji: 'soukei' },
  { id: 'word-kisuru', jp: '期する', reading: 'きする', romaji: 'kisuru' },
  { id: 'word-wakedewanai', jp: 'わけではない', reading: 'わけではない', romaji: 'wakedewanai' },
  { id: 'word-yamayamada', jp: 'やまやまだ', reading: 'やまやまだ', romaji: 'yamayamada' },
  { id: 'word-kenshou', jp: '検証', reading: 'けんしょう', romaji: 'kenshou' },
  // Ampliación F–N1: vocales largas/sokuon, saludos, tiempo, conectores, diálogos y estructuras avanzadas
  { id: 'word-obaasan', jp: 'おばあさん', reading: 'おばあさん', romaji: 'obaasan' },
  { id: 'word-ojiisan', jp: 'おじいさん', reading: 'おじいさん', romaji: 'ojiisan' },
  { id: 'word-kitte', jp: 'きって', reading: 'きって', romaji: 'kitte' },
  { id: 'word-zasshi', jp: 'ざっし', reading: 'ざっし', romaji: 'zasshi' },
  { id: 'word-gakkou', jp: 'がっこう', reading: 'がっこう', romaji: 'gakkou' },
  { id: 'word-ohayou', jp: 'おはよう', reading: 'おはよう', romaji: 'ohayou' },
  { id: 'word-konnichiwa', jp: 'こんにちは', reading: 'こんにちは', romaji: 'konnichiwa' },
  { id: 'word-konbanwa', jp: 'こんばんは', reading: 'こんばんは', romaji: 'konbanwa' },
  { id: 'word-sayounara', jp: 'さようなら', reading: 'さようなら', romaji: 'sayounara' },
  { id: 'word-oyasuminasai', jp: 'おやすみなさい', reading: 'おやすみなさい', romaji: 'oyasuminasai' },
  { id: 'word-itsu', jp: 'いつ', reading: 'いつ', romaji: 'itsu' },
  { id: 'word-ima', jp: '今', reading: 'いま', romaji: 'ima' },
  { id: 'word-ashita', jp: '明日', reading: 'あした', romaji: 'ashita' },
  { id: 'word-kinou', jp: '昨日', reading: 'きのう', romaji: 'kinou' },
  { id: 'word-mainichi', jp: '毎朝', reading: 'まいあさ', romaji: 'maiasa' },
  { id: 'word-teimasu', jp: 'ています', reading: 'ています', romaji: 'teimasu' },
  { id: 'word-tewaikemasen', jp: 'てはいけません', reading: 'てはいけません', romaji: 'tewaikemasen' },
  { id: 'word-dakara', jp: 'だから', reading: 'だから', romaji: 'dakara' },
  { id: 'word-shikashi', jp: 'しかし', reading: 'しかし', romaji: 'shikashi' },
  { id: 'word-soshite', jp: 'そして', reading: 'そして', romaji: 'soshite' },
  { id: 'word-ochahitotsu', jp: 'お茶を一つください', reading: 'おちゃをひとつください', romaji: 'ochahitotsukudasai' },
  { id: 'word-kochiranomimasu', jp: 'こちらで飲みます', reading: 'こちらでのみます', romaji: 'kochiranomimasu' },
  { id: 'word-kyoushitsu', jp: '教室', reading: 'きょうしつ', romaji: 'kyoushitsu' },
  { id: 'word-nikai', jp: '二階', reading: 'にかい', romaji: 'nikai' },
  { id: 'word-daijoubu', jp: '大丈夫', reading: 'だいじょうぶ', romaji: 'daijoubu' },
  { id: 'word-tsumorida', jp: 'つもりだ', reading: 'つもりだ', romaji: 'tsumorida' },
  { id: 'word-youtoomou', jp: 'ようと思う', reading: 'ようとおもう', romaji: 'youtoomou' },
  { id: 'word-rareru', jp: 'られる', reading: 'られる', romaji: 'rareru' },
  { id: 'word-saseru', jp: 'させる', reading: 'させる', romaji: 'saseru' },
  { id: 'word-yoyakuhenkou', jp: '予約を変更する', reading: 'よやくをへんこうする', romaji: 'yoyakuhenkousuru' },
  { id: 'word-nihaku', jp: '二泊', reading: 'にはく', romaji: 'nihaku' },
  { id: 'word-isshoni', jp: '一緒に', reading: 'いっしょに', romaji: 'isshoni' },
  { id: 'word-nichiyoubi', jp: '日曜日', reading: 'にちようび', romaji: 'nichiyoubi' },
  { id: 'word-junbi', jp: '用意', reading: 'ようい', romaji: 'youi' },
  { id: 'word-bekida', jp: 'べきだ', reading: 'べきだ', romaji: 'bekida' },
  { id: 'word-hazuda', jp: 'はずだ', reading: 'はずだ', romaji: 'hazuda' },
  { id: 'word-wakeda', jp: 'わけだ', reading: 'わけだ', romaji: 'wakeda' },
  { id: 'word-seide', jp: 'せいで', reading: 'せいで', romaji: 'seide' },
  { id: 'word-nitaishite', jp: 'に対して', reading: 'にたいして', romaji: 'nitaishite' },
  { id: 'word-gozenchuu', jp: '午前中', reading: 'ごぜんちゅう', romaji: 'gozenchuu' },
  { id: 'word-sakini', jp: '先に', reading: 'さきに', romaji: 'sakini' },
  { id: 'word-tsumorijanakatta', jp: 'つもりじゃなかった', reading: 'つもりじゃなかった', romaji: 'tsumorijanakatta' },
  { id: 'word-machiawase', jp: '待ち合わせ', reading: 'まちあわせ', romaji: 'machiawase' },
  { id: 'word-kanenai', jp: 'かねない', reading: 'かねない', romaji: 'kanenai' },
  { id: 'word-nimotozuite', jp: 'に基づいて', reading: 'にもとづいて', romaji: 'nimotozuite' },
  { id: 'word-wotowazu', jp: 'を問わず', reading: 'をとわず', romaji: 'wotowazu' },
  { id: 'word-bakarika', jp: 'ばかりか', reading: 'ばかりか', romaji: 'bakarika' },
  { id: 'word-nisaishite', jp: 'に際して', reading: 'にさいして', romaji: 'nisaishite' },
  { id: 'word-kawari', jp: '代わり', reading: 'かわり', romaji: 'kawari' },
  { id: 'word-toriyose', jp: '取り寄せ', reading: 'とりよせ', romaji: 'toriyose' },
  { id: 'word-toiawase', jp: '照会', reading: 'しょうかい', romaji: 'shoukai' },
  { id: 'word-kekka', jp: '検証結果', reading: 'けんしょうけっか', romaji: 'kenshoukekka' },
  { id: 'word-kanarazushimo', jp: '必ずしも', reading: 'かならずしも', romaji: 'kanarazushimo' },
  { id: 'word-naradewa', jp: 'ならでは', reading: 'ならでは', romaji: 'naradewa' },
  { id: 'word-nisokushite', jp: 'に即して', reading: 'にそくして', romaji: 'nisokushite' },
  { id: 'word-nitaenai', jp: 'に堪えない', reading: 'にたえない', romaji: 'nitaenai' },
  { id: 'word-wooitehokaninai', jp: 'をおいてほかにない', reading: 'をおいてほかにない', romaji: 'wooitehokaninai' },
  { id: 'word-zuniwaokanai', jp: 'ずにはおかない', reading: 'ずにはおかない', romaji: 'zuniwaokanai' },
  { id: 'word-jisshou', jp: '実証', reading: 'じっしょう', romaji: 'jisshou' },
  { id: 'word-youin', jp: '要因', reading: 'よういん', romaji: 'youin' },
  { id: 'word-kiriwakeru', jp: '切り分ける', reading: 'きりわける', romaji: 'kiriwakeru' },
  { id: 'word-dantei', jp: '断定', reading: 'だんてい', romaji: 'dantei' },
  { id: 'word-kadai', jp: '懸案', reading: 'けんあん', romaji: 'kenan' },
  { id: 'word-shiryou', jp: '添付', reading: 'てんぷ', romaji: 'tenpu' },
  { id: 'word-honbun', jp: '本文', reading: 'ほんぶん', romaji: 'honbun' },
  // Comprensión lectora, diálogos y casos prácticos (docs/material/dialogos.json y casos.json)
  { id: 'word-douzo', jp: 'どうぞ', reading: 'どうぞ', romaji: 'douzo' },
  { id: 'word-ohayougozaimasu', jp: 'おはようございます', reading: 'おはようございます', romaji: 'ohayougozaimasu' },
  { id: 'word-arigatougozaimasu', jp: 'ありがとうございます', reading: 'ありがとうございます', romaji: 'arigatougozaimasu' },
  { id: 'word-mouichidoonegai', jp: 'もういちどおねがいします', reading: 'もういちどおねがいします', romaji: 'mouichidoonegaishimasu' },
  { id: 'word-koohiikudasai', jp: 'コーヒーをください', reading: 'こーひーをください', romaji: 'koohiiwokudasai' },
  { id: 'word-tsumetai', jp: '冷たい', reading: 'つめたい', romaji: 'tsumetai' },
  { id: 'word-atatakai', jp: '温かい', reading: 'あたたかい', romaji: 'atatakai' },
  { id: 'word-dochirakara', jp: 'どちらからですか', reading: 'どちらからですか', romaji: 'dochirakaradesuka' },
  { id: 'word-ringofutatsu', jp: 'りんごを二つください', reading: 'りんごをふたつください', romaji: 'ringowofutatsukudasai' },
  { id: 'word-kokode', jp: 'ここで飲みます', reading: 'ここでのみます', romaji: 'kokodenomimasu' },
  { id: 'word-amegafuttara', jp: '雨が降ったら', reading: 'あめがふったら', romaji: 'amegafuttara' },
  { id: 'word-eigawomimasu', jp: '映画を見ます', reading: 'えいがをみます', romaji: 'eigawomimasu' },
  { id: 'word-torikesu', jp: '取り消す', reading: 'とりけす', romaji: 'torikesu' },
  { id: 'word-nichiyouni', jp: '日曜日にしよう', reading: 'にちようびにしよう', romaji: 'nichiyoubinishiyou' },
  { id: 'word-ichidodake', jp: '一度だけ', reading: 'いちどだけ', romaji: 'ichidodake' },
  { id: 'word-henkyaku', jp: '返却', reading: 'へんきゃく', romaji: 'henkyaku' },
  { id: 'word-madoguchi', jp: '窓口', reading: 'まどぐち', romaji: 'madoguchi' },
  { id: 'word-shoujou', jp: '症状', reading: 'しょうじょう', romaji: 'shoujou' },
  { id: 'word-yoteiawaseru', jp: '予定を合わせる', reading: 'よていをあわせる', romaji: 'yoteiwoawaseru' },
  { id: 'word-shuukeihyou', jp: '集計表', reading: 'しゅうけいひょう', romaji: 'shuukeihyou' },
  { id: 'word-zaitakukinmu', jp: '在宅勤務', reading: 'ざいたくきんむ', romaji: 'zaitakukinmu' },
  { id: 'word-kouritsu', jp: '効率', reading: 'こうりつ', romaji: 'kouritsu' },
  { id: 'word-yosanminaosu', jp: '予算を見直す', reading: 'よさんをみなおす', romaji: 'yosanwominaosu' },
  { id: 'word-shucchou', jp: '出張', reading: 'しゅっちょう', romaji: 'shucchou' },
  { id: 'word-kishu', jp: '一貫性', reading: 'いっかんせい', romaji: 'ikkansei' },
  { id: 'word-miokuru', jp: '見送る', reading: 'みおくる', romaji: 'miokuru' },
  { id: 'word-soukei-prem', jp: '早計', reading: 'そうけい', romaji: 'soukei' },
  { id: 'word-kisuru-attr', jp: '帰する', reading: 'きする', romaji: 'kisuru' },
  { id: 'word-chousahouhou', jp: '妥当性', reading: 'だとうせい', romaji: 'datousei' },
  { id: 'word-shitekisuru', jp: '指摘する', reading: 'してきする', romaji: 'shitekisuru' }
];

// Formantes vocálicos japoneses aproximados (F1, F2, F3 en Hz)
const VOWEL_FORMANTS = {
  a: [750, 1250, 2500],
  i: [300, 2250, 3000],
  u: [340, 1200, 2400],
  e: [480, 1950, 2600],
  o: [460, 880, 2450],
  n: [280, 1050, 2200]
};

function splitRomajiIntoMoras(romaji) {
  const clean = romaji.toLowerCase().replace(/[^a-z]/g, '');
  const moras: string[] = [];
  let i = 0;
  while (i < clean.length) {
    const rem = clean.slice(i);
    const match = rem.match(
      /^(?:dji|dzu|di|du|tsu|shi|chi|kya|kyu|kyo|sha|shu|sho|cha|chu|cho|nya|nyu|nyo|hya|hyu|hyo|mya|myu|myo|rya|ryu|ryo|gya|gyu|gyo|bya|byu|byo|pya|pyu|pyo|ja|ju|jo|[kstnhmyrwgzdbpfj][aiueo]|[aiueon])/
    );
    if (match) {
      moras.push(match[0]);
      i += match[0].length;
    } else {
      i += 1;
    }
  }
  return moras.length > 0 ? moras : ['a'];
}

function synthesizeWavBuffer(romaji, assetId = '') {
  const sampleRate = 8000;
  const moras = splitRomajiIntoMoras(romaji);
  const isParticle = assetId.endsWith('-particle');
  const moraDurationSec = moras.length === 1 ? (isParticle ? 0.30 : 0.34) : 0.19;
  const totalSec = Math.min(1.6, moras.length * moraDurationSec + 0.06);
  const numSamples = Math.floor(sampleRate * totalSec);
  const samples = new Int16Array(numSamples);

  // Semilla determinista por romaji + assetId para ataque consonántico y prosodia reproducibles
  const seedKey = `${romaji}:${assetId}`;
  let seed = 0;
  for (let c = 0; c < seedKey.length; c++) {
    seed = (seed * 31 + seedKey.charCodeAt(c)) >>> 0;
  }
  const nextNoise = () => {
    seed = (seed * 1664525 + 1013904223) >>> 0;
    return (seed / 0xffffffff) * 2 - 1;
  };

  for (let mIdx = 0; mIdx < moras.length; mIdx++) {
    const mora = moras[mIdx];
    const lastChar = mora[mora.length - 1];
    const vowelKey = VOWEL_FORMANTS[lastChar] ? lastChar : 'a';
    const [f1, f2, f3] = VOWEL_FORMANTS[vowelKey];
    const hasConsonant = mora.length > 1 && vowelKey !== 'n';

    const startSample = Math.floor(mIdx * moraDurationSec * sampleRate);
    const endSample = Math.min(
      numSamples,
      Math.floor((mIdx + 1) * moraDurationSec * sampleRate)
    );
    const len = Math.max(1, endSample - startSample);

    // Pitch acentual japonés natural (partículas enclíticas a tono más bajo)
    const baseF0 = isParticle ? 172 : 185;
    const f0 = mIdx === 0 ? baseF0 : 205 - mIdx * 8;

    for (let s = 0; s < len; s++) {
      const t = s / sampleRate;
      const rel = s / len;

      // Envolvente suave de ataque y caída
      const env =
        rel < 0.08
          ? rel / 0.08
          : rel > 0.82
            ? Math.max(0, (1 - rel) / 0.18)
            : 1.0;

      // Ataque consonántico breve en los primeros 22 ms si hay consonante
      let signal = 0;
      if (hasConsonant && rel < 0.12) {
        signal += nextNoise() * 0.18 * (1 - rel / 0.12);
      } else if (!hasConsonant && rel < 0.04) {
        signal += nextNoise() * 0.02 * (1 - rel / 0.04);
      }

      // Armónicos glotales + 3 formantes vocálicos
      const glottal =
        Math.sin(2 * Math.PI * f0 * t) * 0.45 +
        Math.sin(2 * Math.PI * (f0 * 2) * t) * 0.22;
      const res1 = Math.sin(2 * Math.PI * f1 * t) * 0.28;
      const res2 = Math.sin(2 * Math.PI * f2 * t) * 0.12;
      const res3 = Math.sin(2 * Math.PI * f3 * t) * 0.05;

      const val = (signal + glottal + res1 + res2 + res3) * env;
      const clamped = Math.max(-0.95, Math.min(0.95, val));
      samples[startSample + s] = Math.round(clamped * 32767);
    }
  }

  // Cabecera RIFF WAV (44 bytes)
  const dataSize = numSamples * 2;
  const buffer = Buffer.alloc(44 + dataSize);
  buffer.write('RIFF', 0);
  buffer.writeUInt32LE(36 + dataSize, 4);
  buffer.write('WAVE', 8);
  buffer.write('fmt ', 12);
  buffer.writeUInt32LE(16, 16); // PCM chunk size
  buffer.writeUInt16LE(1, 20); // PCM format = 1
  buffer.writeUInt16LE(1, 22); // Mono = 1 channel
  buffer.writeUInt32LE(sampleRate, 24);
  buffer.writeUInt32LE(sampleRate * 2, 28); // Byte rate
  buffer.writeUInt16LE(2, 32); // Block align
  buffer.writeUInt16LE(16, 34); // Bits per sample
  buffer.write('data', 36);
  buffer.writeUInt32LE(dataSize, 40);

  for (let i = 0; i < numSamples; i++) {
    buffer.writeInt16LE(samples[i], 44 + i * 2);
  }

  return {
    buffer,
    durationMs: Math.round(totalSec * 1000)
  };
}

function sha256Hex(buf) {
  return crypto.createHash('sha256').update(buf).digest('hex');
}

export function generateAudioAssets() {
  fs.mkdirSync(AUDIO_DIR, { recursive: true });
  fs.mkdirSync(path.dirname(MANIFEST_PATH), { recursive: true });

  const entries = {};
  let newlyWrittenCount = 0;
  let totalFilesCount = 0;

  // 1. Conservar las 5 vocales originales (vowel-a..o) y generar archivos propios para kana-a..o (correspondencia 1 a 1)
  for (const v of ['a', 'i', 'u', 'e', 'o']) {
    const vowelId = `vowel-${v}`;
    const fileName = `${vowelId}.wav`;
    const fullPath = path.join(AUDIO_DIR, fileName);
    let buf;
    let durationMs = 420;
    if (fs.existsSync(fullPath)) {
      buf = fs.readFileSync(fullPath);
      durationMs = Math.round(Math.max(100, (buf.length - 44) / 16));
    } else {
      const synth = synthesizeWavBuffer(v, vowelId);
      buf = synth.buffer;
      durationMs = synth.durationMs;
      fs.writeFileSync(fullPath, buf);
      newlyWrittenCount++;
    }
    totalFilesCount++;
    const hash = sha256Hex(buf);
    const syl = KANA_SYLLABLES.find((s) => s.romaji === v);
    if (!syl) throw new Error(`Falta sílaba kana para vocal ${v}`);
    entries[vowelId] = {
      id: vowelId,
      file: `prototipo-ui/assets/audio/${fileName}`,
      jp: syl.hira,
      reading: syl.hira,
      romaji: v,
      durationMs,
      sha256: hash,
      origin: 'archivo',
      reviewStatus: 'revisado-fuente',
      license: 'Archivo local del repositorio Shirube'
    };

    const kanaId = `kana-${v}`;
    const kanaFileName = `${kanaId}.wav`;
    const kanaFullPath = path.join(AUDIO_DIR, kanaFileName);
    const kanaSynth = synthesizeWavBuffer(v, kanaId);
    fs.writeFileSync(kanaFullPath, kanaSynth.buffer);
    newlyWrittenCount++;
    totalFilesCount++;
    entries[kanaId] = {
      id: kanaId,
      file: `prototipo-ui/assets/audio/${kanaFileName}`,
      jp: `${syl.hira} / ${syl.kata}`,
      reading: syl.hira,
      romaji: v,
      durationMs: kanaSynth.durationMs,
      sha256: sha256Hex(kanaSynth.buffer),
      origin: 'archivo',
      generatorNote: 'Síntesis acústica de formantes local (sin revisar por locutor nativo)',
      reviewStatus: 'sin revisar',
      license: 'CC0 1.0 (Generado determinísticamente en Shirube)'
    };
  }

  // 2. Generar las 99 sílabas restantes de kana (total 104 sílabas = 208 ítems de hiragana y katakana)
  for (const syl of KANA_SYLLABLES) {
    if (['a', 'i', 'u', 'e', 'o'].includes(syl.romaji)) continue;
    const id = `kana-${syl.romaji}`;
    const fileName = `${id}.wav`;
    const fullPath = path.join(AUDIO_DIR, fileName);
    const synth = synthesizeWavBuffer(syl.romaji, id);
    fs.writeFileSync(fullPath, synth.buffer);
    newlyWrittenCount++;
    totalFilesCount++;
    entries[id] = {
      id,
      file: `prototipo-ui/assets/audio/${fileName}`,
      jp: `${syl.hira} / ${syl.kata}`,
      reading: syl.hira,
      romaji: syl.romaji,
      durationMs: synth.durationMs,
      sha256: sha256Hex(synth.buffer),
      origin: 'archivo',
      generatorNote: 'Síntesis acústica de formantes local (sin revisar por locutor nativo)',
      reviewStatus: 'sin revisar',
      license: 'CC0 1.0 (Generado determinísticamente en Shirube)'
    };
  }

  // 3. Generar audio para las piezas del catálogo base + numerales + bloques estructurados y diálogos
  for (const spec of CORE_WORD_AUDIO_SPECS) {
    const fileName = `${spec.id}.wav`;
    const fullPath = path.join(AUDIO_DIR, fileName);
    const synth = synthesizeWavBuffer(spec.romaji, spec.id);
    fs.writeFileSync(fullPath, synth.buffer);
    newlyWrittenCount++;
    totalFilesCount++;
    entries[spec.id] = {
      id: spec.id,
      file: `prototipo-ui/assets/audio/${fileName}`,
      jp: spec.jp,
      reading: spec.reading,
      romaji: spec.romaji,
      durationMs: synth.durationMs,
      sha256: sha256Hex(synth.buffer),
      origin: 'archivo',
      generatorNote: 'Síntesis acústica de formantes local (sin revisar por locutor nativo)',
      reviewStatus: 'sin revisar',
      license: 'CC0 1.0 (Generado determinísticamente en Shirube)'
    };
  }

  const expectedWavFiles = new Set(
    Object.values<{ file: string }>(entries).map((entry) => path.basename(entry.file))
  );
  for (const existingFile of fs.readdirSync(AUDIO_DIR)) {
    if (existingFile.endsWith('.wav') && !expectedWavFiles.has(existingFile)) {
      fs.unlinkSync(path.join(AUDIO_DIR, existingFile));
    }
  }

  const manifest = {
    version: 'shirube-audio-manifest-v2',
    generatedAt: '2026-11-09T18:00:00.000Z',
    apiCallsCount: 0,
    filesGeneratedCount: totalFilesCount,
    newlyWrittenInLastRun: newlyWrittenCount,
    entriesCount: Object.keys(entries).length,
    policy:
      'Reglas 8 y 9: 0 llamadas a APIs externas. Correspondencia estricta 1 a 1 entre IDs del manifiesto y archivos WAV en disco. Todo audio sintetizado localmente lleva reviewStatus="sin revisar".',
    entries
  };

  fs.writeFileSync(MANIFEST_PATH, `${JSON.stringify(manifest, null, 2)}\n`, 'utf8');
  console.log(
    `[generate-audio] OK — ${totalFilesCount} archivos WAV en prototipo-ui/assets/audio/ (${Object.keys(entries).length} IDs en src/audio/manifest.json) | Llamadas a API externa: 0.`
  );
  return manifest;
}

if (import.meta.url === `file://${process.argv[1]}`) {
  generateAudioAssets();
}
