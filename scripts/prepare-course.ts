import { mkdir, readdir, readFile, writeFile } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import path from 'node:path';

function escapeXml(str) {
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

const kvgCache = new Map();

async function loadKanjivgPaths(char) {
  if (!char) return null;
  if (kvgCache.has(char)) return kvgCache.get(char);
  const codeHex = char.codePointAt(0).toString(16).padStart(5, '0');
  const dirs = [
    'prototipo-ui/assets/sources/kanjivg-hiragana',
    'prototipo-ui/assets/sources/kanjivg-katakana',
    'prototipo-ui/assets/sources/kanjivg-kanji'
  ];
  for (const dir of dirs) {
    const filePath = path.join(dir, `${codeHex}.svg`);
    if (existsSync(filePath)) {
      const raw = await readFile(filePath, 'utf8');
      const matches = [...raw.matchAll(/<path[^>]*\bd="([^"]+)"[^>]*\/?>/g)];
      if (matches.length > 0) {
        const result = {
          char,
          codeHex,
          paths: matches.map((m) => m[1])
        };
        kvgCache.set(char, result);
        return result;
      }
    }
  }
  kvgCache.set(char, null);
  return null;
}

/**
 * Renderiza una secuencia de caracteres japoneses usando exclusivamente trazos vectoriales KanjiVG reales.
 */
async function renderKanjivgSequence(charsStr, x, y, boxHeight, colorPrimary = '#1C222D', highlightFirstStroke = false) {
  const cleanChars = [...charsStr].filter((ch) => ch.trim().length > 0 && ch !== '/' && ch !== '・' && ch !== '…');
  const targetChars = cleanChars.slice(0, 5);
  const loaded: Array<{ char: string; codeHex: string; paths: string[] }> = [];
  for (const ch of targetChars) {
    const kvg = await loadKanjivgPaths(ch);
    if (kvg) loaded.push(kvg);
  }
  if (loaded.length === 0) return { markup: '', width: 0 };

  const charSize =
    loaded.length === 1
      ? Math.min(boxHeight, 56)
      : loaded.length === 2
        ? Math.min(boxHeight, 44)
        : loaded.length === 3
          ? Math.min(boxHeight, 36)
          : Math.min(boxHeight, 30);
  const step = charSize - 3;

  const svgs = loaded.map((kvg, idx) => {
    const gx = x + idx * step;
    const gy = y + Math.floor((boxHeight - charSize) / 2);
    const pathsMarkup = kvg.paths
      .map(
        (d, pIdx) =>
          `<path d="${d}" fill="none" stroke="${
            highlightFirstStroke && pIdx === 0 ? '#B83B2B' : colorPrimary
          }" stroke-width="${loaded.length === 1 ? '4.2' : '4.6'}" stroke-linecap="round" stroke-linejoin="round" />`
      )
      .join('');
    return `<svg x="${gx}" y="${gy}" width="${charSize}" height="${charSize}" viewBox="0 0 109 109">${pathsMarkup}</svg>`;
  });

  return {
    markup: svgs.join(''),
    width: loaded.length * step + 4
  };
}

/**
 * Genera una lámina tipográfica/caligráfica D8 limpia (640x440) con trazos vectoriales KanjiVG reales y cero clipart OpenMoji.
 */
async function buildD8SpecimenSvg(spec) {
  const { id, badge, title, subtitle, footerRule, cards } = spec;

  const cols = cards.length <= 4 ? 2 : 3;
  const rows = Math.ceil(cards.length / cols);
  const gridLeft = 24;
  const gridTop = 86;
  const gridWidth = 592;
  const gridHeight = 290;
  const gapX = 12;
  const gapY = 12;
  const cardW = Math.floor((gridWidth - gapX * (cols - 1)) / cols);
  const cardH = Math.floor((gridHeight - gapY * (rows - 1)) / rows);

  const renderedCards: string[] = [];

  for (let idx = 0; idx < cards.length; idx++) {
    const c = cards[idx];
    const col = idx % cols;
    const row = Math.floor(idx / cols);
    const x = gridLeft + col * (cardW + gapX);
    const y = gridTop + row * (cardH + gapY);

    // Sello lateral con el kanji de referencia o primer carácter en cuadrícula de caligrafía (shodo)
    const sealChar = c.kvgChar || [...c.jp][0];
    const sealKvg = await loadKanjivgPaths(sealChar);
    const sealSize = rows === 1 ? 66 : 52;
    const sealX = x + cardW - sealSize - 10;
    const sealY = y + 10;

    let sealMarkup = '';
    if (sealKvg) {
      const isSingleKana = c.jp.length === 1;
      const strokeColor = isSingleKana ? '#1C222D' : '#214E78';
      const sealPaths = sealKvg.paths
        .map(
          (d, pIdx) =>
            `<path d="${d}" fill="none" stroke="${
              isSingleKana && pIdx === 0 ? '#B83B2B' : strokeColor
            }" stroke-width="4.4" stroke-linecap="round" stroke-linejoin="round" />`
        )
        .join('');
      sealMarkup = `
        <rect x="${sealX}" y="${sealY}" width="${sealSize}" height="${sealSize}" rx="10" fill="#F4EFE6" stroke="#D8CEBE" stroke-width="1" />
        <line x1="${sealX + sealSize / 2}" y1="${sealY + 4}" x2="${sealX + sealSize / 2}" y2="${sealY + sealSize - 4}" stroke="#DED4C3" stroke-dasharray="2 2" stroke-width="1" />
        <line x1="${sealX + 4}" y1="${sealY + sealSize / 2}" x2="${sealX + sealSize - 4}" y2="${sealY + sealSize / 2}" stroke="#DED4C3" stroke-dasharray="2 2" stroke-width="1" />
        <svg x="${sealX + 4}" y="${sealY + 4}" width="${sealSize - 8}" height="${sealSize - 8}" viewBox="0 0 109 109">
          ${sealPaths}
        </svg>
      `;
    }

    // Secuencia principal de la palabra en trazos vectoriales KanjiVG puros
    const wordKvg = await renderKanjivgSequence(
      c.jp,
      x + 10,
      y + 10,
      46,
      '#1C222D',
      c.jp.length === 1
    );

    const subY = y + cardH - 32;
    const noteY = y + cardH - 13;

    renderedCards.push(`
      <g>
        <rect x="${x}" y="${y}" width="${cardW}" height="${cardH}" rx="13" fill="#FFFFFF" stroke="#DFD6C7" stroke-width="1.5" />
        ${sealMarkup}
        ${wordKvg.markup}
        <text x="${x + 12}" y="${subY}" font-family="'Atkinson Hyperlegible', 'BIZ UDPGothic', system-ui, -apple-system, sans-serif" font-size="12.5" font-weight="800" fill="#B83B2B">${escapeXml(c.sub)}</text>
        <text x="${x + 12}" y="${noteY}" font-family="'Atkinson Hyperlegible', 'BIZ UDPGothic', system-ui, -apple-system, sans-serif" font-size="11" font-weight="600" fill="#4A5363">${escapeXml(c.note)}</text>
      </g>
    `);
  }

  return `<?xml version="1.0" encoding="utf-8"?>
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 640 440" width="640" height="440" role="img" aria-label="${escapeXml(title)}">
  <title>${escapeXml(title)}</title>
  <rect x="0" y="0" width="640" height="440" rx="20" fill="#FAF6F0" />
  <rect x="10" y="10" width="620" height="420" rx="16" fill="none" stroke="#E4DBCD" stroke-width="1.5" />

  <!-- Cabecera de lámina caligráfica D8 -->
  <rect x="24" y="22" width="116" height="25" rx="6" fill="#B83B2B" />
  <text x="82" y="39" text-anchor="middle" font-family="'Atkinson Hyperlegible', 'BIZ UDPGothic', system-ui, sans-serif" font-size="11" font-weight="800" fill="#FFFFFF" letter-spacing="0.4">${escapeXml(badge)}</text>
  <text x="150" y="40" font-family="'Atkinson Hyperlegible', 'BIZ UDPGothic', system-ui, sans-serif" font-size="16" font-weight="800" fill="#1C222D">${escapeXml(title)}</text>
  <text x="24" y="66" font-family="'Atkinson Hyperlegible', 'BIZ UDPGothic', system-ui, sans-serif" font-size="12" font-weight="600" fill="#525B6C">${escapeXml(subtitle)}</text>

  <!-- Cuadrícula de especímenes vectoriales KanjiVG -->
  ${renderedCards.join('\n')}

  <!-- Pie pedagógico i+1 -->
  <rect x="24" y="388" width="592" height="30" rx="8" fill="#EFE8DC" />
  <text x="38" y="407" font-family="'Atkinson Hyperlegible', 'BIZ UDPGothic', system-ui, sans-serif" font-size="11.5" font-weight="700" fill="#214E78">${escapeXml(footerRule)}</text>
  <metadata>${JSON.stringify({
    planId: id,
    designPolicy: 'D8 pure KanjiVG vector calligraphic specimen plate (Zero OpenMoji clipart)',
    license: 'https://creativecommons.org/licenses/by-sa/4.0/',
    source: 'KanjiVG (CC BY-SA 3.0, Ulrich Apel) + Shirube D8 Calligraphic Layout'
  })}</metadata>
</svg>
`;
}

const COVER_SPECS = [
  {
    id: 'thematic.ud.fund.hiragana.vocales',
    badge: 'UNIDAD 1',
    title: 'Vocales (a·i·u·e·o) y contraste ao vs aoi',
    subtitle: 'De las 5 moras puras en trazos KanjiVG a tus primeras 6 palabras 100 % vocálicas',
    footerRule: 'Todo este bloque usa exclusivamente las 5 vocales. Cero letras no enseñadas.',
    cards: [
      { jp: 'あいう', kvgChar: 'あ', sub: 'a · i · u · e · o', note: '5 moras puras constantes' },
      { jp: 'あお', kvgChar: '青', sub: 'ao · sustantivo', note: '«el color azul» (nombre)' },
      { jp: 'あおい', kvgChar: '青', sub: 'aoi · adjetivo -i', note: '«azul» → aoi ie (casa azul)' },
      { jp: 'いえ', kvgChar: '家', sub: 'ie · 2 moras', note: '«casa / hogar» (1 sola i)' },
      { jp: 'いいえ', kvgChar: 'い', sub: 'iie · 3 moras', note: '«no» (vocal larga ii)' },
      { jp: 'うえ', kvgChar: '上', sub: 'ue · «arriba»', note: 'u + e = arriba / encima' }
    ]
  },
  {
    id: 'thematic.demo.vowels',
    badge: 'PASO 1',
    title: 'Las cinco vocales en hiragana (a · i · u · e · o)',
    subtitle: 'Caligrafía vectorial KanjiVG · En bermellón el primer trazo de cada carácter',
    footerRule: 'Observa el cruce de a vs el punto lateral de o. Pulsa Enter para avanzar ficha por ficha.',
    cards: [
      { jp: 'あ', kvgChar: 'あ', sub: 'a · 3 trazos', note: 'Horizontal, vertical y lazo' },
      { jp: 'い', kvgChar: 'い', sub: 'i · 2 trazos', note: 'Dos trazos con aire central' },
      { jp: 'う', kvgChar: 'う', sub: 'u · 2 trazos', note: 'Tilde superior y arco curvo' },
      { jp: 'え', kvgChar: 'え', sub: 'e · 2 trazos', note: 'Tilde y zigzag continuo' },
      { jp: 'お', kvgChar: 'お', sub: 'o · 3 trazos', note: 'Lazo continuo + punto derecho' },
      { jp: 'あい', kvgChar: 'あ', sub: 'ai · aplicación', note: 'Desbloquea palabras reales' }
    ]
  },
  {
    id: 'thematic.demo.vowel-words',
    badge: 'PASO 2',
    title: 'Palabras 100 % vocálicas: ao vs aoi · ie vs iie',
    subtitle: 'Trazos KanjiVG + sello de Kanji informativo · 100 % construido con las 5 vocales',
    footerRule: 'Contraste clave: ao = sustantivo («el azul») · aoi = adjetivo -i («azul» → aoi ie).',
    cards: [
      { jp: 'あお', kvgChar: '青', sub: 'ao · sustantivo', note: 'El color azul (sustantivo)' },
      { jp: 'あおい', kvgChar: '青', sub: 'aoi · adjetivo -i', note: '«azul» → aoi ie (casa azul)' },
      { jp: 'いえ', kvgChar: '家', sub: 'ie · 2 moras', note: '«casa / vivienda» (una i)' },
      { jp: 'いいえ', kvgChar: 'い', sub: 'iie · 3 moras', note: '«no» (doble ii cambia sentido)' },
      { jp: 'うえ', kvgChar: '上', sub: 'ue · 2 moras', note: '«arriba / encima» (ie, ue)' },
      { jp: 'あい', kvgChar: 'あ', sub: 'ai · 2 moras', note: '«amor / afecto» (a + i)' }
    ]
  },
  {
    id: 'thematic.ud.fund.hiragana.k-y-aplicacion',
    badge: 'UNIDAD 2',
    title: 'Fila K (ka·ki·ku·ke·ko) y primeros verbos y lugares',
    subtitle: 'Con solo 10 letras (vocales + fila K) ya expresas lugares, acciones y tamaño',
    footerRule: 'Ejemplos con tus 10 letras: aoi eki · ookii ie · koko, iku · koe, kiku.',
    cards: [
      { jp: 'かきく', kvgChar: 'か', sub: 'ka · ki · ku · ke · ko', note: 'Consonante [k] + 5 vocales' },
      { jp: 'えき', kvgChar: '駅', sub: 'eki · «estación»', note: 'aoi eki / ookii eki' },
      { jp: 'いく', kvgChar: '行', sub: 'iku · verbo «ir»', note: 'eki, iku (ir a la estación)' },
      { jp: 'かく', kvgChar: '書', sub: 'kaku · «escribir»', note: 'koko, kaku (escribir aquí)' },
      { jp: 'きく', kvgChar: '聞', sub: 'kiku · «escuchar»', note: 'koe, kiku (escuchar la voz)' },
      { jp: 'おおきい', kvgChar: '大', sub: 'ookii · «grande»', note: 'ookii ie (casa grande)' }
    ]
  },
  {
    id: 'thematic.demo.k-row',
    badge: 'PASO 3',
    title: 'Serie K en hiragana (ka · ki · ku · ke · ko)',
    subtitle: 'Caligrafía vectorial KanjiVG · En bermellón el primer trazo de cada carácter',
    footerRule: 'Al final de frase ka marca pregunta; ku cierra verbos como iku, kaku y kiku.',
    cards: [
      { jp: 'か', kvgChar: 'か', sub: 'ka · 3 trazos', note: 'Ángulo, cruce y tilde derecha' },
      { jp: 'き', kvgChar: 'き', sub: 'ki · 4 trazos', note: 'Dos horizontales y base curva' },
      { jp: 'く', kvgChar: 'く', sub: 'ku · 1 trazo', note: 'Un solo trazo en ángulo' },
      { jp: 'け', kvgChar: 'け', sub: 'ke · 3 trazos', note: 'Vertical y cruz descendente' },
      { jp: 'こ', kvgChar: 'こ', sub: 'ko · 2 trazos', note: 'Dos arcos horizontales' },
      { jp: 'ここ', kvgChar: 'こ', sub: 'koko · «aquí»', note: 'Duplicar ko = este lugar' }
    ]
  },
  {
    id: 'thematic.demo.k-words',
    badge: 'PASO 4',
    title: 'Lugares, verbos y adjetivos con vocales + fila K',
    subtitle: '100 % construido con tus 10 letras (vocales + fila K) · Cero letras desconocidas',
    footerRule: 'Contrasta: eki (estación) vs aki (otoño) · iku (ir) vs kaku (escribir) vs kiku (escuchar).',
    cards: [
      { jp: 'えき', kvgChar: '駅', sub: 'eki · «estación»', note: 'aoi eki / ookii eki' },
      { jp: 'ここ', kvgChar: 'こ', sub: 'koko · «aquí»', note: 'koko, eki (Aquí, la estación)' },
      { jp: 'いく', kvgChar: '行', sub: 'iku · «ir»', note: 'eki, iku (Ir a la estación)' },
      { jp: 'かく', kvgChar: '書', sub: 'kaku · «escribir»', note: 'koko, kaku (Escribir aquí)' },
      { jp: 'きく', kvgChar: '聞', sub: 'kiku · «escuchar»', note: 'koe, kiku (Escuchar la voz)' },
      { jp: 'おおきい', kvgChar: '大', sub: 'ookii · «grande»', note: 'ookii ie (Casa grande)' }
    ]
  },
  {
    id: 'thematic.batch.f12.f12-1',
    badge: 'PASO 5',
    title: 'Arquitectura oracional: partículas wa · o · e · no y desu',
    subtitle: 'El pegamento lógico que une tus palabras de los Pasos 1 a 4 en oraciones completas',
    footerRule: 'Regla: Adjetivo -i va directo (aoi ie); Sustantivo + Sustantivo usa no (ie no ue).',
    cards: [
      { jp: 'は', kvgChar: 'は', sub: 'wa · tema de frase', note: 'koko wa eki desu' },
      { jp: 'を', kvgChar: 'を', sub: 'o · objeto directo', note: 'koe o kiku (escuchar la voz)' },
      { jp: 'へ', kvgChar: 'へ', sub: 'e · dirección/destino', note: 'eki e iku (ir a la estación)' },
      { jp: 'の', kvgChar: 'の', sub: 'no · conexión N1 no N2', note: 'ie no ue (encima de la casa)' },
      { jp: 'です', kvgChar: 'で', sub: 'desu · cópula «es»', note: 'aoi ie desu (es casa azul)' },
      { jp: 'ですか', kvgChar: 'か', sub: 'desu ka · pregunta', note: 'koko wa eki desu ka' }
    ]
  },
  {
    id: 'thematic.ud.n5.communication',
    badge: 'UNIDAD 4',
    title: 'Cortesía cotidiana y presentación personal N5',
    subtitle: 'Interactuar con educación, pedir repetición y presentarte en japonés',
    footerRule: 'Desbloqueado tras dominar vocales, fila K y partículas estructurales.',
    cards: [
      { jp: 'はい', kvgChar: 'は', sub: 'hai · «sí / claro»', note: 'Confirmación cortés' },
      { jp: 'ありがとう', kvgChar: 'あ', sub: 'arigatou · «gracias»', note: 'Vocal larga final tou' },
      { jp: 'すみません', kvgChar: 'す', sub: 'sumimasen · «disculpe»', note: 'Para consultar o disculparse' },
      { jp: 'わたし', kvgChar: '私', sub: 'watashi · «yo»', note: 'watashi wa gakusei desu' },
      { jp: 'がくせい', kvgChar: '学', sub: 'gakusei · «estudiante»', note: 'Rol personal con desu' },
      { jp: 'にほんご', kvgChar: '日', sub: 'nihongo · «japonés»', note: 'nihongo o kaku' }
    ]
  },
  {
    id: 'thematic.batch.n5.communication.courtesy',
    badge: 'PASO 6',
    title: 'Cortesía y control de la conversación',
    subtitle: 'Frases completas para agradecer, pedir permiso y solicitar repetición',
    footerRule: 'Frase clave: sumimasen, mou ichido onegaishimasu (Una vez más, por favor).',
    cards: [
      { jp: 'はい', kvgChar: 'は', sub: 'hai · «sí / claro»', note: 'hai, koko wa eki desu' },
      { jp: 'ありがとう', kvgChar: 'あ', sub: 'arigatou · «gracias»', note: 'arigatou gozaimasu' },
      { jp: 'すみません', kvgChar: 'す', sub: 'sumimasen · «disculpe»', note: 'Abre cualquier consulta' },
      { jp: 'おねがい', kvgChar: 'お', sub: 'onegaishimasu', note: '«por favor / se lo encargo»' },
      { jp: 'もういちど', kvgChar: 'も', sub: 'mou ichido · «otra vez»', note: 'mou ichido onegaishimasu' },
      { jp: 'いいえ', kvgChar: 'い', sub: 'iie · «no / de nada»', note: 'Aprendido en el Paso 2' }
    ]
  },
  {
    id: 'thematic.batch.n5.communication.identity',
    badge: 'PASO 7',
    title: 'Presentación personal y roles (watashi · gakusei · sensei)',
    subtitle: 'Oración nominal [A wa B desu] aplicada a tu identidad y estudio',
    footerRule: 'Exposición de Kanji reales: watashi, namae, gakusei, sensei, nihongo.',
    cards: [
      { jp: 'わたし', kvgChar: '私', sub: 'watashi · «yo»', note: 'watashi wa gakusei desu' },
      { jp: 'なまえ', kvgChar: '名', sub: 'namae · «nombre»', note: 'namae o kaku' },
      { jp: 'がくせい', kvgChar: '学', sub: 'gakusei · «estudiante»', note: 'gaku (estudio) + sei' },
      { jp: 'せんせい', kvgChar: '先', sub: 'sensei · «profesor»', note: 'sensei no koe o kiku' },
      { jp: 'にほんご', kvgChar: '日', sub: 'nihongo · «japonés»', note: 'nihongo o kaku' },
      { jp: 'はです', kvgChar: 'は', sub: 'A wa B desu', note: 'Estructura de identidad' }
    ]
  },
  {
    id: 'thematic.ud.n5.nominal.identity',
    badge: 'UNIDAD 5',
    title: 'Sistema ko · so · a · do y referentes cotidianos',
    subtitle: 'Señalar por distancia (kore · sore · are) y preguntar ubicación con doko',
    footerRule: 'En japonés la palabra interrogativa doko ocupa el mismo lugar que la respuesta.',
    cards: [
      { jp: 'これ', kvgChar: 'こ', sub: 'kore · «esto»', note: 'kore wa hon desu' },
      { jp: 'それ', kvgChar: 'そ', sub: 'sore · «eso»', note: 'sore wa mizu desu' },
      { jp: 'あれ', kvgChar: 'あ', sub: 'are · «aquello»', note: 'are wa eki desu' },
      { jp: 'どこ', kvgChar: 'ど', sub: 'doko · «¿dónde?»', note: 'eki wa doko desu ka' },
      { jp: 'みず', kvgChar: '水', sub: 'mizu · «agua»', note: 'mizu o onegaishimasu' },
      { jp: 'ほん', kvgChar: '本', sub: 'hon · «libro»', note: 'nihongo no hon desu' }
    ]
  },
  {
    id: 'thematic.batch.n5.nominal.lexicon',
    badge: 'PASO 8',
    title: 'Demostrativos kore · sore · are · doko y mizu · hon',
    subtitle: 'Lámina caligráfica de distancia espacial y objetos cotidianos',
    footerRule: 'ko (conmigo) → so (contigo) → a (allá) → do (pregunta: doko).',
    cards: [
      { jp: 'これ', kvgChar: 'こ', sub: 'kore · cerca de mí', note: 'kore wa hon desu' },
      { jp: 'それ', kvgChar: 'そ', sub: 'sore · cerca de ti', note: 'sore wa mizu desu' },
      { jp: 'あれ', kvgChar: 'あ', sub: 'are · lejos de ambos', note: 'are wa eki desu' },
      { jp: 'どこ', kvgChar: 'ど', sub: 'doko · ubicación', note: 'eki wa doko desu ka' },
      { jp: 'みず', kvgChar: '水', sub: 'mizu · «agua»', note: 'mizu o kudasai' },
      { jp: 'ほん', kvgChar: '本', sub: 'hon · «libro»', note: 'nihongo no hon' }
    ]
  },
  {
    id: 'thematic.ud.n5.d06.daily-routine-time',
    badge: 'PASO 9',
    title: 'Tiempo (kyou), verbos en -masu y peticiones con kudasai',
    subtitle: 'De la forma de diccionario (iku) a la conversación cortés (ikimasu, tabemasu, mimasu)',
    footerRule: 'Patrón de pedido inmediato: [Objeto] + o + kudasai → mizu o kudasai.',
    cards: [
      { jp: 'きょう', kvgChar: '今', sub: 'kyou · «hoy»', note: 'kyou wa eki e ikimasu' },
      { jp: 'いきます', kvgChar: '行', sub: 'ikimasu · «ir»', note: 'Forma cortés de iku (Paso 4)' },
      { jp: 'たべます', kvgChar: '食', sub: 'tabemasu · «comer»', note: 'ie de tabemasu' },
      { jp: 'みます', kvgChar: '見', sub: 'mimasu · «ver»', note: 'nihongo no hon o mimasu' },
      { jp: 'ください', kvgChar: 'く', sub: 'kudasai · «deme»', note: 'sumimasen, mizu o kudasai' },
      { jp: 'ます', kvgChar: 'ま', sub: '-masu · presente cortés', note: 'Cierra la oración verbal' }
    ]
  },
  {
    id: 'thematic.ud.n5.d11.invites-reasons',
    badge: 'PASO 10',
    title: 'Deseos (-tai), causas suaves (node) y secuencia (-tekara)',
    subtitle: 'Conecta tus planes, motivos y orden de acciones en nivel N4',
    footerRule: 'ikimasu (voy) → quita masu y añade tai → ikitai (quiero ir, se conjuga como aoi).',
    cards: [
      { jp: 'いきたい', kvgChar: '行', sub: 'ikitai · «querer ir»', note: 'kyou, eki e ikitai desu' },
      { jp: 'ので', kvgChar: 'の', sub: 'node · «porque / dado que»', note: 'Causa suave y cortés' },
      { jp: 'てから', kvgChar: 'て', sub: 'tekara · «después de»', note: 'koe o kiite kara kakimasu' },
      { jp: 'よやく', kvgChar: '予', sub: 'yoyaku · «reserva»', note: 'yoyaku o onegaishimasu' }
    ]
  },
  {
    id: 'thematic.ud.n5.d07.movement-stations',
    badge: 'PASO 11',
    title: 'Opiniones (to omoimasu), adjetivos -na (benri) y tren (densha)',
    subtitle: 'Por qué las formas cortas de los Pasos 1–4 sirven dentro de oraciones compuestas',
    footerRule: 'Contraste clave: Adjetivo -i → aoi ie (sin na) · Adjetivo -na → benri na eki (con na).',
    cards: [
      { jp: 'おもう', kvgChar: '思', sub: 'to omoimasu · «creo que»', note: 'ookii to omoimasu' },
      { jp: 'でんしゃ', kvgChar: '電', sub: 'densha · «tren»', note: 'densha de eki e ikimasu' },
      { jp: 'べんり', kvgChar: '便', sub: 'benri · «práctico»', note: 'Adjetivo -na: benri na eki' },
      { jp: 'まにあう', kvgChar: '間', sub: 'maniaimasu · «a tiempo»', note: 'densha ni maniaimasu' }
    ]
  },
  {
    id: 'thematic.ud.n5.d12.comparison-reading',
    badge: 'PASO 12',
    title: 'Coordinación N3: kakunin, yotei, okagede y ni kanshite',
    subtitle: 'Compuestos sino-japoneses de alta frecuencia y conectores de registro intermedio',
    footerRule: 'Contraste N3: okagede («gracias a», causa positiva) vs seide («por culpa de»).',
    cards: [
      { jp: 'かくにん', kvgChar: '確', sub: 'kakunin · «confirmación»', note: 'yoyaku o kakunin shimasu' },
      { jp: 'よてい', kvgChar: '予', sub: 'yotei · «plan previsto»', note: 'kyou no yotei o kakunin' },
      { jp: 'おかげで', kvgChar: 'お', sub: 'okagede · «gracias a»', note: 'sensei no okagede' },
      { jp: 'かんして', kvgChar: '関', sub: 'ni kanshite · «sobre»', note: 'yotei ni kanshite kikimasu' }
    ]
  },
  {
    id: 'thematic.ud.n5.d09.te-form',
    badge: 'PASO 13',
    title: 'Argumentación N2: minaosu, ni chigainai, zaru o enai y eikyou',
    subtitle: 'Verbos compuestos, certeza deductiva e inevitabilidad en registro profesional',
    footerRule: 'Evolución en el grafo: mimasu (N5, ver) → minaosu (N2, volver a mirar / replantear).',
    cards: [
      { jp: 'みなおす', kvgChar: '見', sub: 'minaosu · «revisar»', note: 'kyou no yotei o minaosu' },
      { jp: 'ちがい', kvgChar: '違', sub: 'ni chigainai · «sin duda»', note: 'koko wa benri ni chigainai' },
      { jp: 'ざるを', kvgChar: '得', sub: 'zaru o enai · «inevitable»', note: 'yotei o minaosazaru o enai' },
      { jp: 'えいきょう', kvgChar: '影', sub: 'eikyou · «impacto»', note: 'densha ni eikyou ga arimasu' }
    ]
  },
  {
    id: 'thematic.ud.n5.d08.coordination-nature',
    badge: 'PASO 14',
    title: 'Síntesis crítica N1: konkyo, dakyou, yoginaku sareru, kiwamarinai',
    subtitle: 'Precisión léxica superior y estructuras cultas de ensayo y prensa',
    footerRule: 'Cadena de obligación: nakereba naranai (N4) → zaru o enai (N2) → o yoginaku sareru (N1).',
    cards: [
      { jp: 'こんきょ', kvgChar: '根', sub: 'konkyo · «fundamento»', note: 'tashika na konkyo o kakunin' },
      { jp: 'だきょう', kvgChar: '妥', sub: 'dakyou · «concesión»', note: 'dakyou sezu ni minaosu' },
      { jp: 'よぎなく', kvgChar: '余', sub: 'yoginaku sareru', note: '«verse forzado a» (prensa)' },
      { jp: 'きわまり', kvgChar: '極', sub: 'kiwamarinai · «extremo»', note: '«sumamente / sin límite»' }
    ]
  },
  {
    id: 'thematic.ud.fund.lote-6',
    badge: 'UNIDAD F·USO',
    title: 'Números (1–10), contadores (-tsu), préstamos y saludos',
    subtitle: 'Aplicación práctica de las 104 moras kana en horas, precios y trato diario',
    footerRule: 'Consolida vocales largas, consonante doble sokuon (っ) y partículas en katakana.',
    cards: [
      { jp: '一二三', kvgChar: '一', sub: 'ichi · ni · san', note: 'Horas y numeración' },
      { jp: '三つ', kvgChar: '三', sub: 'mittsu · -tsu', note: 'Contadores generales' },
      { jp: 'ホテル', kvgChar: 'ホ', sub: 'hoteru · «hotel»', note: 'Préstamos en ciudad' },
      { jp: 'きって', kvgChar: 'き', sub: 'kitte · sokuon', note: 'Pausa consonántica っ' }
    ]
  },
  {
    id: 'thematic.ud.fund.gramatica-avanzada',
    badge: 'UNIDAD F·SISTEMA',
    title: 'Escrituras, fonología, acento tonal, IME y diccionarios (F.01–F.20)',
    subtitle: 'Arquitectura completa del sistema de escritura japonés, prosodia y búsqueda',
    footerRule: 'Domina ensordecimiento, pares tonales, lectura on/kun, rendaku e introducción IME.',
    cards: [
      { jp: '漢字仮名', kvgChar: '漢', sub: 'Escritura mixta', note: 'Kanji + Hiragana + Katakana' },
      { jp: '雨と飴', kvgChar: '雨', sub: 'Acento tonal', note: 'Contorno alto-bajo vs bajo-alto' },
      { jp: '部首', kvgChar: '部', sub: 'Radical y orden', note: 'Búsqueda gojūon y trazos' },
      { jp: '変換', kvgChar: '換', sub: 'IME digital', note: 'Conversión romaji → kana → kanji' }
    ]
  },
  {
    id: 'thematic.ud.fund.dialogos-casos',
    badge: 'UNIDAD F·CASOS',
    title: 'Diálogos iniciales y casos prácticos de Fundamentos',
    subtitle: 'Interacciones corteses completas: mostrar, agradecer, pedir café y solicitar repetición',
    footerRule: 'Todo diálogo usa exclusivamente vocabulario y cortesía introducidos en Fundamentos.',
    cards: [
      { jp: 'どうぞ', kvgChar: 'ど', sub: 'douzo · «aquí tiene»', note: 'Entrega cortés en mostrador' },
      { jp: 'おはよう', kvgChar: 'お', sub: 'ohayou gozaimasu', note: 'Saludo matutino formal' },
      { jp: 'もういちど', kvgChar: 'も', sub: 'mou ichido', note: 'Pedir repetición cortés' },
      { jp: 'コーヒー', kvgChar: 'コ', sub: 'koohii o kudasai', note: 'Pedido con katakana' }
    ]
  },
  {
    id: 'thematic.batch.fund.f05-numeros-1-5',
    badge: 'F.05 · 1–5',
    title: 'Números y horas del 1 al 5 (一・二時・三時・四・五時)',
    subtitle: 'Numeración inicial japonesa y sufijo horario 〜時 (ji)',
    footerRule: 'Para las horas se pronuncia 二時 (niji), 四 (yon) y 五時 (goji).',
    cards: [
      { jp: '一', kvgChar: '一', sub: 'ichi · uno', note: '1 trazo horizontal' },
      { jp: '二時', kvgChar: '二', sub: 'niji · 2:00', note: 'Hora en punto' },
      { jp: '四', kvgChar: '四', sub: 'yon · cuatro', note: 'Prefiere yon a shi' },
      { jp: '五時', kvgChar: '五', sub: 'goji · 5:00', note: 'g sonora (dakuten)' }
    ]
  },
  {
    id: 'thematic.batch.fund.f05-numeros-6-10',
    badge: 'F.05 · 6–10',
    title: 'Números y horas del 6 al 10 (六時・七・八時・九時・十時)',
    subtitle: 'Excepción de las 9:00 (くじ) y alargamiento de las 10:00 (じゅうじ)',
    footerRule: 'Distingue 九時 (kuji, corta) frente a 十時 (juuji, vocal larga う).',
    cards: [
      { jp: '六時', kvgChar: '六', sub: 'rokuji · 6:00', note: 'Vibrante simple en ro' },
      { jp: '七', kvgChar: '七', sub: 'nana · siete', note: 'Lectura cotidiana clara' },
      { jp: '九時', kvgChar: '九', sub: 'kuji · 9:00', note: 'Lectura obligatoria ku-ji' },
      { jp: '十時', kvgChar: '十', sub: 'juuji · 10:00', note: 'Vocal larga ju-u-ji' }
    ]
  },
  {
    id: 'thematic.batch.fund.f06-contadores-tsu',
    badge: 'F.06 · -TSU',
    title: 'Contadores generales (-つ), cantidad (いくつ) y precio (いくら)',
    subtitle: 'Serie nativa para objetos generales y preguntas en tienda',
    footerRule: 'Contrasta いくつ («¿cuántos?») con いくら («¿cuánto cuesta?»).',
    cards: [
      { jp: 'いくつ', kvgChar: 'い', sub: 'ikutsu · cantidad', note: 'Pregunta de unidades' },
      { jp: '三つ', kvgChar: '三', sub: 'mittsu · tres', note: 'Pausa sokuon っ' },
      { jp: '四つ', kvgChar: '四', sub: 'yottsu · cuatro', note: 'Sokuon antes de つ' },
      { jp: 'いくら', kvgChar: 'い', sub: 'ikura · precio', note: 'Cuánto cuesta en yenes' }
    ]
  },
  {
    id: 'thematic.batch.fund.f07-katakana-viaje',
    badge: 'F.07 · VIAJE',
    title: 'Katakana en viaje y ciudad (コーヒー・ホテル・バス・トイレ)',
    subtitle: 'Préstamos frecuentes en estaciones, cafeterías y señalética urbana',
    footerRule: 'El signo chōonpu (ー) duplica el tiempo de la vocal previa.',
    cards: [
      { jp: 'コーヒー', kvgChar: 'コ', sub: 'koohii · café', note: 'Doble prolongación ー' },
      { jp: 'ホテル', kvgChar: 'ホ', sub: 'hoteru · hotel', note: 'Alojamiento urbano' },
      { jp: 'バス', kvgChar: 'バ', sub: 'basu · autobús', note: 'Transporte público' },
      { jp: 'カード', kvgChar: 'カ', sub: 'kaado · tarjeta', note: 'Pago electrónico' }
    ]
  },
  {
    id: 'thematic.batch.fund.f08-vocales-largas-sokuon',
    badge: 'F.08 · DURACIÓN',
    title: 'Vocales largas (おばあさん) y consonante doble っ (きって・がっこう)',
    subtitle: 'Cómo la duración exacta de cada mora cambia el significado en japonés',
    footerRule: 'おばさん (tía) ≠ おばあさん (abuela) · きて (ven) ≠ きって (sello postal).',
    cards: [
      { jp: 'おばあ', kvgChar: 'あ', sub: 'obaasan · abuela', note: 'Vocal doble aa (5 moras)' },
      { jp: 'きって', kvgChar: 'き', sub: 'kitte · sello postal', note: 'Silencio っ antes de て' },
      { jp: 'ざっし', kvgChar: 'し', sub: 'zasshi · revista', note: 'Doble s en teclado' },
      { jp: 'がっこう', kvgChar: '学', sub: 'gakkou · escuela', note: 'Sokuon っ + larga おう' }
    ]
  },
  {
    id: 'thematic.batch.fund.f09-saludos-diarios',
    badge: 'F.09 · SALUDOS',
    title: 'Saludos diarios según la hora del día y despedidas',
    subtitle: 'Mañana (おはよう), día (こんにちは) y noche (こんばんは / おやすみなさい)',
    footerRule: 'こんにちは y こんばんは mantienen el carácter histórico は pronunciado «wa».',
    cards: [
      { jp: 'おはよう', kvgChar: 'お', sub: 'ohayou · mañana', note: 'Vocal larga よう' },
      { jp: 'こんにち', kvgChar: 'こ', sub: 'konnichiwa · día', note: 'Se escribe con は final' },
      { jp: 'こんばん', kvgChar: 'こ', sub: 'konbanwa · noche', note: 'Saludo al llegar' },
      { jp: 'おやすみ', kvgChar: 'お', sub: 'oyasuminasai', note: 'Al ir a descansar' }
    ]
  },
  {
    id: 'thematic.batch.fund.f10-dialogos-casos',
    badge: 'F.10 · CASOS',
    title: 'Diálogos y casos prácticos Fundamentos',
    subtitle: 'Mostrador, saludo formal con ございます y solicitud de repetición',
    footerRule: 'Integra cortesía verbal con pedidos reales en cafetería y aula.',
    cards: [
      { jp: 'どうぞ', kvgChar: 'ど', sub: 'douzo · «aquí tiene»', note: 'Ofrecimiento cortés' },
      { jp: 'ありがと', kvgChar: 'あ', sub: 'arigatou gozaimasu', note: 'Agradecimiento completo' },
      { jp: 'もういち', kvgChar: 'も', sub: 'mou ichido onegai', note: 'Pedir que repitan' },
      { jp: 'コーヒー', kvgChar: 'コ', sub: 'koohii o kudasai', note: 'Pedido mixto real' }
    ]
  },
  {
    id: 'thematic.batch.fund.f01-tres-escrituras',
    badge: 'F.01 · ESCRITURA',
    title: 'Las tres escrituras japonesas, escritura mixta, furigana y okurigana',
    subtitle: 'Convivencia funcional de hiragana, katakana y kanji en una misma frase',
    footerRule: 'Los kanji marcan la raíz léxica; el okurigana y partículas en hiragana articulan la frase.',
    cards: [
      { jp: 'ひらがな', kvgChar: 'ひ', sub: 'Hiragana', note: 'Cursivo nativo y gramática' },
      { jp: 'カタカナ', kvgChar: 'カ', sub: 'Katakana', note: 'Angular para préstamos' },
      { jp: '漢字', kvgChar: '漢', sub: 'Kanji', note: 'Núcleo semántico mixto' },
      { jp: '振り仮名', kvgChar: '振', sub: 'Furigana / Okurigana', note: 'Guía y flexión' }
    ]
  },
  {
    id: 'thematic.batch.fund.f04-contraste-katakana',
    badge: 'F.04 · CONTRASTE',
    title: 'Contrastes visuales de katakana (シ/ツ · ソ/ン · ク/ケ · ワ/ウ) y を',
    subtitle: 'Dirección de trazos en pares visualmente próximos del katakana',
    footerRule: 'シ y ン suben desde abajo; ツ y ソ caen desde arriba a la derecha.',
    cards: [
      { jp: 'シーツ', kvgChar: 'シ', sub: 'シ (sube) vs ツ (cae)', note: 'Sábana · shiitsu' },
      { jp: 'マラソン', kvgChar: 'ン', sub: 'ソ (cae) vs ン (sube)', note: 'Maratón · marason' },
      { jp: 'ワイン', kvgChar: 'ワ', sub: 'ワ (sin tilde) vs ウ', note: 'Vino · wain' },
      { jp: '本を読む', kvgChar: '読', sub: 'Partícula を exclusiva', note: 'hon o yomu' }
    ]
  },
  {
    id: 'thematic.batch.fund.f13-katakana-extendido',
    badge: 'F.13 · EXTENDIDO',
    title: 'Katakana extendido y transcripción de préstamos modernos',
    subtitle: 'Combinaciones modernas con vocales pequeñas: ティ・ディ・ファ・ウェ・チェ・ヴァ',
    footerRule: 'Permite aproximar sonidos extranjeros que no existen en el gojūon clásico.',
    cards: [
      { jp: 'パーティ', kvgChar: 'テ', sub: 'ティ = /ti/', note: 'paatii (fiesta)' },
      { jp: 'ファイル', kvgChar: 'フ', sub: 'ファ = /fa/', note: 'fairu (archivo)' },
      { jp: 'チェック', kvgChar: 'チ', sub: 'チェ = /che/', note: 'chekku (revisión)' },
      { jp: 'ヴァイオ', kvgChar: 'ウ', sub: 'ヴァ = /va/', note: 'vaiorin (violín)' }
    ]
  },
  {
    id: 'thematic.batch.fund.f11-puntuacion',
    badge: 'F.11 · SIGNOS',
    title: 'Puntuación japonesa (。 、 「」 々) y disposición del texto (F.11 · F.19)',
    subtitle: 'Signos tipográficos japoneses, comillas angulares y escritura vertical vs horizontal',
    footerRule: 'Punto final «。», coma «、», comillas «「」» y marcador de repetición «々».',
    cards: [
      { jp: '句点', kvgChar: '句', sub: 'kuten · punto 。', note: 'Cierra oración sin espacio' },
      { jp: '読点', kvgChar: '読', sub: 'touten · coma 、', note: 'Pausa sintáctica interna' },
      { jp: '鉤括弧', kvgChar: '括', sub: 'kagikakko · 「」', note: 'Comillas de diálogo/cita' },
      { jp: '縦書き', kvgChar: '縦', sub: 'tategaki · vertical', note: 'De arriba abajo y der. a izq.' }
    ]
  },
  {
    id: 'thematic.batch.fund.f12-homofonia',
    badge: 'F.12 · HOMOFONÍA',
    title: 'Partículas frente a kana interno (は/へ) y homófonos cotidianos',
    subtitle: 'Diferenciar lectura gramatical vs interna y desambiguar palabras homófonas por kanji',
    footerRule: 'はな / へや usan lectura base (ha / he); 橋 (puente) y 箸 (palillos) difieren en kanji y acento.',
    cards: [
      { jp: 'はな', kvgChar: '花', sub: 'は = «ha» en palabra', note: 'hana (flor / nariz)' },
      { jp: 'へや', kvgChar: '部', sub: 'へ = «he» en palabra', note: 'heya (habitación)' },
      { jp: '橋', kvgChar: '橋', sub: '橋 · bajo-ALTO', note: 'hashi (puente)' },
      { jp: '箸', kvgChar: '箸', sub: '箸 · ALTO-bajo', note: 'hashi (palillos)' }
    ]
  },
  {
    id: 'thematic.batch.fund.f15-kanji-estructura',
    badge: 'F.15 · KANJI',
    title: 'Estructura del kanji, radicales y variantes gráficas',
    subtitle: 'Radical clasificador (部首), componentes lateral izquierdo y derecho e itaiji',
    footerRule: 'Los componentes posicionan significado o pista fonética y ordenan la búsqueda.',
    cards: [
      { jp: '部首', kvgChar: '部', sub: 'bushu · radical', note: 'Clave de diccionario' },
      { jp: 'へん', kvgChar: 'へ', sub: 'hen · lado izquierdo', note: 'Bloque lateral semántico' },
      { jp: 'つくり', kvgChar: 'つ', sub: 'tsukuri · lado derecho', note: 'Complemento estructural' },
      { jp: '異体字', kvgChar: '書', sub: 'itaiji · variantes', note: 'Formas impresas y simplificadas' }
    ]
  },
  {
    id: 'thematic.batch.fund.f16-lecturas-okurigana',
    badge: 'F.16 · LECTURAS',
    title: 'Lecturas on/kun, okurigana y nanori',
    subtitle: 'Alternancia de lectura sinojaponesa, nativa y flexión escrita fuera del kanji',
    footerRule: 'El okurigana explicita la conjugación; nanori nombra apellidos y nombres propios.',
    cards: [
      { jp: '音読み', kvgChar: '音', sub: 'onyomi · sinojaponesa', note: 'Usada en compuestos' },
      { jp: '訓読み', kvgChar: '書', sub: 'kunyomi · nativa', note: 'Palabra base y verbo' },
      { jp: '高かった', kvgChar: '高', sub: 'okurigana · pasado', note: 'Cambia fuera del kanji' },
      { jp: '名乗り', kvgChar: '名', sub: 'nanori · nombres', note: 'Lectura especializada' }
    ]
  },
  {
    id: 'thematic.batch.fund.f17-compuestos-rendaku',
    badge: 'F.17 · COMPUESTOS',
    title: 'Compuestos jukugo, rendaku y lecturas globales',
    subtitle: 'Unión de raíces, sonorización condicional, sokuonka y jukujikun o ateji',
    footerRule: 'La lectura del compuesto combina reglas fonéticas y convenciones léxicas fijas.',
    cards: [
      { jp: '熟語', kvgChar: '語', sub: 'jukugo · compuesto', note: 'Dos o más kanji unidos' },
      { jp: '山火事', kvgChar: '山', sub: 'rendaku y bloqueos', note: 'Sonorización condicional' },
      { jp: '促音化', kvgChar: '火', sub: 'sokuonka · pausa っ', note: 'Asimilación en compuestos' },
      { jp: '熟字訓', kvgChar: '大', sub: 'jukujikun · 今日 大人', note: 'Lectura global no literal' }
    ]
  },
  {
    id: 'thematic.batch.fund.f19-trazos-disposicion',
    badge: 'F.19 · TRAZOS',
    title: 'Forma gráfica, orden de trazos y disposición escrita',
    subtitle: 'Remates tome, hane y harai, escritura yokogaki, genkō yōshi y reglas kinsoku',
    footerRule: 'Detener, enganchar o afinar el trazo define proporción; kinsoku protege saltos de línea.',
    cards: [
      { jp: '止め', kvgChar: '止', sub: 'tome · parada firme', note: 'Cierre neto del trazo' },
      { jp: '跳ね', kvgChar: '一', sub: 'hane · gancho', note: 'Impulso ascendente final' },
      { jp: '払い', kvgChar: '十', sub: 'harai · barrido', note: 'Salida afinada en curva' },
      { jp: '横書き', kvgChar: '書', sub: 'yokogaki y genkō yōshi', note: 'Casillas y salto kinsoku' }
    ]
  },
  {
    id: 'thematic.batch.fund.f20-prosodia-variacion',
    badge: 'F.20 · PROSODIA',
    title: 'Patrones acentuales de Tokio y variación regional',
    subtitle: 'Contornos heiban, atamadaka, nakadaka y odaka frente a partículas y habla real',
    footerRule: 'La partícula posterior confirma si existe caída tonal tras la última mora.',
    cards: [
      { jp: '平板型', kvgChar: '低', sub: 'heiban · sin caída', note: 'Sigue alto en partícula' },
      { jp: '頭高型', kvgChar: '高', sub: 'atamadaka · núcleo 1', note: 'Cae tras la 1.ª mora' },
      { jp: '中高型', kvgChar: '中', sub: 'nakadaka · caída media', note: 'Desciende en mora interna' },
      { jp: '標準語', kvgChar: '音', sub: 'odaka y variación real', note: 'Referencia y diversidad' }
    ]
  },
  {
    id: 'thematic.batch.fund.f08-fonologia',
    badge: 'F.08–F.09 · VOZ',
    title: 'Fonología: ensordecimiento de i/u, variantes de ん y vibrante simple',
    subtitle: 'Realización natural del japonés hablado sin perder el pulso rítmico de cada mora',
    footerRule: 'ん adopta [m/n/ŋ] según la consonante que sigue; la fila r siempre es un toque suave.',
    cards: [
      { jp: '学生です', kvgChar: '生', sub: 'Ensordecimiento u', note: 'gakusei desu' },
      { jp: '靴下', kvgChar: '靴', sub: 'Doble ensordecimiento', note: 'kutsushita (4 moras)' },
      { jp: '散歩', kvgChar: '歩', sub: 'ん → [m] ante p/b/m', note: 'sanpo (paseo)' },
      { jp: 'りんご', kvgChar: 'り', sub: 'Vibrante simple r', note: 'ringo (toque suave)' }
    ]
  },
  {
    id: 'thematic.batch.fund.f10-acento-tonal',
    badge: 'F.10 · TONO',
    title: 'Acento tonal japonés en pares mínimos (雨 vs 飴 · 牡蠣 vs 柿)',
    subtitle: 'Contorno de tono alto y bajo (atamadaka vs heiban) entre moras y partículas',
    footerRule: 'El japonés no usa fuerza sino altura musical: 雨 (A-me cae) vs 飴 (a-ME sube).',
    cards: [
      { jp: '飴', kvgChar: '飴', sub: 'a-ME (heiban 0)', note: 'Caramelo · sin caída' },
      { jp: '雨が降る', kvgChar: '雨', sub: 'A-me (atamadaka 1)', note: 'Lluvia · cae en 1.ª mora' },
      { jp: '牡蠣', kvgChar: '牡', sub: 'KA-ki · ostra', note: 'Contorno alto-bajo' },
      { jp: '柿の木', kvgChar: '柿', sub: 'ka-KI · caqui', note: 'Contorno plano ascendente' }
    ]
  },
  {
    id: 'thematic.batch.fund.f14-romanizacion-ime',
    badge: 'F.14 · IME',
    title: 'Romanización (Hepburn vs Kunrei-shiki) y mecanografía IME',
    subtitle: 'Conversión de teclado latino a kana, pequeños kana con «x» y ajuste de cláusulas',
    footerRule: 'F7 convierte directo a katakana; «nn» fija ん ante vocales; «x» genera letras pequeñas.',
    cards: [
      { jp: 'ローマ字', kvgChar: '字', sub: 'Hepburn vs Kunrei', note: 'shi / si → し' },
      { jp: '変換', kvgChar: '換', sub: 'Espacio = henkan', note: 'Kana → Kanji' },
      { jp: '入力', kvgChar: '入', sub: 'nyuuryoku · entrada', note: 'Doble n ante vocal' },
      { jp: '小文字', kvgChar: '小', sub: 'komoji · «x»/«l»', note: 'xtsu → っ · xa → ぁ' }
    ]
  },
  {
    id: 'thematic.batch.fund.f18-orden-diccionario',
    badge: 'F.18 · DICCIONARIO',
    title: 'Orden gojūon, estructura de diccionarios y búsqueda de kanji',
    subtitle: 'Consultar palabras por gojūon y localizar kanji por radical, trazos o trazo manual',
    footerRule: 'Los verbos se buscan siempre por su forma de diccionario (-u/-ru); respeta el orden de trazos.',
    cards: [
      { jp: '五十音', kvgChar: '五', sub: 'Orden gojūon', note: 'a-ka-sa-ta-na-ha-ma-ya-ra-wa' },
      { jp: '辞書', kvgChar: '辞', sub: 'jisho · diccionario', note: 'Buscar en forma simple' },
      { jp: '画数', kvgChar: '画', sub: 'kakusuu · trazos', note: 'Conteo por ángulos limpios' },
      { jp: '手書き', kvgChar: '手', sub: 'Búsqueda manual', note: 'El orden correcto decide' }
    ]
  },
  {
    id: 'thematic.ud.fund.particulas',
    badge: 'U03 · PARTÍCULAS',
    title: 'Arquitectura de la oración: は ・ を ・ へ ・ の',
    subtitle: 'Marcadores gramaticales nucleares para unir sustantivos, verbos y cópula です',
    footerRule: '은/は marca tema, を objeto directo, へ dirección y の conexión nominal.',
    cards: [
      { jp: 'は', kvgChar: 'は', sub: 'wa · tema de la frase', note: 'Escrito ha, leído wa' },
      { jp: 'を', kvgChar: 'を', sub: 'o · objeto directo', note: 'Marca lo que recibe la acción' },
      { jp: 'へ', kvgChar: 'へ', sub: 'e · dirección o meta', note: 'Escrito he, leído e' },
      { jp: 'の', kvgChar: 'の', sub: 'no · vínculo nominal', note: 'Une dos sustantivos' }
    ]
  },
  {
    id: 'thematic.ud.fund.hiragana.dakuten-yoon',
    badge: 'U05 · HIRAGANA II',
    title: 'Hiragana con dakuten, handakuten y yōon',
    subtitle: 'Sonorización con ゛ y ゜ (が–ぽ) y moras palatalizadas con ゃ・ゅ・ょ pequeñas',
    footerRule: 'Un signo consonántico más yōon pequeño forma una única mora rítmica.',
    cards: [
      { jp: 'が', kvgChar: 'が', sub: 'ga · dakuten k→g', note: 'Base か más dos trazos' },
      { jp: 'ざ', kvgChar: 'ざ', sub: 'za · dakuten s→z', note: 'Base さ sonorizada' },
      { jp: 'ば', kvgChar: 'ば', sub: 'ba · dakuten h→b', note: 'Frente a ぱ con círculo' },
      { jp: 'ゃ', kvgChar: 'ゃ', sub: 'yōon pequeño', note: 'きゃ es una sola mora' }
    ]
  },
  {
    id: 'thematic.batch.katakana.yoon-1',
    badge: 'F.06 · KATAKANA YŌON I',
    title: 'Katakana yōon I: grupos KY y SH (キャ–ショ)',
    subtitle: 'Combinaciones de キ y シ con ャ・ュ・ョ pequeñas en una sola mora',
    footerRule: 'Diferencia siempre la ャ pequeña frente a ヤ grande.',
    cards: [
      { jp: 'キ', kvgChar: 'キ', sub: 'Base ki + ャ・ュ・ョ', note: 'kya, kyu, kyo' },
      { jp: 'ヤ', kvgChar: 'ヤ', sub: 'ゃ angular en préstamo', note: 'Cierra una sola mora' },
      { jp: 'シ', kvgChar: 'シ', sub: 'Base shi + ャ・ュ・ョ', note: 'sha, shu, sho' },
      { jp: 'ヨ', kvgChar: 'ヨ', sub: 'ショ · キョ finales', note: 'Sube o mantiene base' }
    ]
  },
  {
    id: 'thematic.batch.katakana.yoon-2',
    badge: 'F.06 · KATAKANA YŌON II',
    title: 'Katakana yōon II: grupos CH y NY (チャ–ニョ)',
    subtitle: 'Palatalización en préstamos con チ y ニ más vocal pequeña ャ・ュ・ョ',
    footerRule: 'チャ (cha) forma 1 mora; チヤ (chiya) se lee en 2 tiempos.',
    cards: [
      { jp: 'チ', kvgChar: 'チ', sub: 'Base chi → チャ・チュ・チョ', note: 'Sonido cha, chu, cho' },
      { jp: 'ヤ', kvgChar: 'ヤ', sub: 'ャ en préstamos diarios', note: 'Ej. チャンス (oportunidad)' },
      { jp: 'ニ', kvgChar: 'ニ', sub: 'Base ni → ニャ・ニュ・ニョ', note: 'Sonido nya, nyu, nyo' },
      { jp: 'ユ', kvgChar: 'ユ', sub: 'チュ · ニュ en palabras', note: 'Ej. ニュース (noticias)' }
    ]
  },
  {
    id: 'thematic.batch.katakana.yoon-3',
    badge: 'F.06 · KATAKANA YŌON III',
    title: 'Katakana yōon III: grupos HY y MY (ヒャ–ミョ)',
    subtitle: 'Series ヒ y ミ combinadas con ャ・ュ・ョ en una sola unidad rítmica',
    footerRule: 'ヒュ (hyu) conserva la aspiración suave antes de la semivocal.',
    cards: [
      { jp: 'ヒ', kvgChar: 'ヒ', sub: 'Base hi → ヒャ・ヒュ・ヒョ', note: 'hya, hyu, hyo' },
      { jp: 'ユ', kvgChar: 'ユ', sub: 'ヒュー · ミュー largas', note: 'Ej. ヒューズ' },
      { jp: 'ミ', kvgChar: 'ミ', sub: 'Base mi → ミャ・ミュ・ミョ', note: 'mya, myu, myo' },
      { jp: 'ヨ', kvgChar: 'ヨ', sub: 'ヒョ · ミョ en lectura', note: 'Ej. ミュージアム' }
    ]
  },
  {
    id: 'thematic.batch.katakana.yoon-4',
    badge: 'F.06 · KATAKANA YŌON IV',
    title: 'Katakana yōon IV: grupos RY y GY (リャ–ギョ)',
    subtitle: 'Vibrante suave リ y base sonora ギ con ャ・ュ・ョ pequeñas',
    footerRule: 'En katakana ギ añade dakuten sobre キ antes de ャ・ュ・ョ.',
    cards: [
      { jp: 'リ', kvgChar: 'リ', sub: 'Base ri → リャ・リュ・リョ', note: 'rya, ryu, ryo' },
      { jp: 'ユ', kvgChar: 'ユ', sub: 'リュ en préstamo común', note: 'Ej. リュック (mochila)' },
      { jp: 'キ', kvgChar: 'キ', sub: 'Base de ギ (dakuten)', note: 'gya, gyu, gyo' },
      { jp: 'ヨ', kvgChar: 'ヨ', sub: 'ギョ · リョ en palabras', note: 'Lectura fluida continua' }
    ]
  },
  {
    id: 'thematic.batch.katakana.yoon-5',
    badge: 'F.06 · KATAKANA YŌON V',
    title: 'Katakana yōon V: grupos J y BY (ジャ–ビュ)',
    subtitle: 'Sonoras ジ y ビ combinadas con ャ・ュ para préstamos frecuentes',
    footerRule: 'ジャ (ja) es muy frecuente; ビュ aparece en palabras como デビュー.',
    cards: [
      { jp: 'サ', kvgChar: 'サ', sub: 'Familia sibilante sonora', note: 'Relación ジ + ャ/ュ/ョ' },
      { jp: 'ヤ', kvgChar: 'ヤ', sub: 'ジャ en préstamos reales', note: 'Ej. シャツ y ジャズ' },
      { jp: 'バ', kvgChar: 'バ', sub: 'Fila dakuten bilabial', note: 'bya, byu con ャ・ュ' },
      { jp: 'ユ', kvgChar: 'ユ', sub: 'ビュ en uso moderno', note: 'Ej. ビュッフェ (bufé)' }
    ]
  },
  {
    id: 'thematic.batch.katakana.yoon-6',
    badge: 'F.06 · KATAKANA YŌON VI',
    title: 'Katakana yōon VI: cierre BY y grupo PY (ビョ–ピョ)',
    subtitle: 'Cierre de serie bilabial sonora y serie sorda oclusiva con handakuten ゜',
    footerRule: 'ピ + ャ・ュ・ョ produce pya, pyu, pyo en una única mora.',
    cards: [
      { jp: 'ハ', kvgChar: 'ハ', sub: 'Raíz de la fila ha-ba-pa', note: 'Base común de dakuten/handakuten' },
      { jp: 'パ', kvgChar: 'パ', sub: 'Círculo handakuten ゜', note: 'Marca serie sorda p-' },
      { jp: 'ユ', kvgChar: 'ユ', sub: 'ピュー en tecnología', note: 'Ej. コンピューター' },
      { jp: 'ヨ', kvgChar: 'ヨ', sub: 'ビョ y ピョ finales', note: 'Cierre del inventario yōon' }
    ]
  },
  {
    id: 'thematic.batch.katakana.z-row',
    badge: 'F.03 · KATAKANA Z',
    title: 'Katakana fila Z: ザ ジ ズ ゼ ゾ',
    subtitle: 'Dakuten sobre fila S y contraste auditivo entre ジ (ji) y ズ (zu)',
    footerRule: 'Mismos trazos base que サ シ ス セ ソ con dakuten superior derecho.',
    cards: [
      { jp: 'ザ', kvgChar: 'サ', sub: 'za (de サ + ゛)', note: 'Base サ: horizontal + doble corte' },
      { jp: 'ジ', kvgChar: 'シ', sub: 'ji (de シ + ゛)', note: 'Subida inferior-a-superior frente a ツ' },
      { jp: 'ズ', kvgChar: 'ス', sub: 'zu (de ス + ゛)', note: 'Cruza diagonal desde la barra derecha' },
      { jp: 'ゾ', kvgChar: 'ソ', sub: 'zo (de ソ + ゛)', note: 'Bajada superior frente a ン' }
    ]
  }
];

async function generateD8Covers() {
  const coversDir = 'prototipo-ui/assets/course-covers';
  await mkdir(coversDir, { recursive: true });

  for (const spec of COVER_SPECS) {
    const svgContent = await buildD8SpecimenSvg(spec);
    await writeFile(path.join(coversDir, `${spec.id}.svg`), svgContent, 'utf8');
  }

  // Limpiar cualquier otro SVG residual que aún contenga iconos clipart de OpenMoji (viewBox="0 0 72 72")
  const allFiles = (await readdir(coversDir)).filter((f) => f.endsWith('.svg'));
  const writtenIds = new Set(COVER_SPECS.map((s) => `${s.id}.svg`));
  for (const fileName of allFiles) {
    if (writtenIds.has(fileName)) continue;
    const fullPath = path.join(coversDir, fileName);
    const raw = await readFile(fullPath, 'utf8');
    if (raw.includes('openmoji') || raw.includes('viewBox="0 0 72 72"')) {
      const titleMatch = raw.match(/<title>([^<]+)<\/title>/);
      const cleanTitle = titleMatch ? titleMatch[1] : fileName.replace(/\.svg$/, '');
      const kvgCharMatches = [...raw.matchAll(/element="([^"]+)"/g)].map((m) => m[1]);
      const uniqueChars = [...new Set(kvgCharMatches)].slice(0, 6);
      const fallbackCards =
        uniqueChars.length > 0
          ? uniqueChars.map((ch, idx) => ({
              jp: ch,
              kvgChar: ch,
              sub: `Signo ${idx + 1}`,
              note: cleanTitle
            }))
          : [
              { jp: 'あ', kvgChar: 'あ', sub: 'Hiragana', note: cleanTitle },
              { jp: 'か', kvgChar: 'か', sub: 'Mora', note: 'Lámina caligráfica D8' }
            ];
      const cleanedSvg = await buildD8SpecimenSvg({
        id: fileName.replace(/\.svg$/, ''),
        badge: 'LÁMINA D8',
        title: cleanTitle,
        subtitle: 'Especimen caligráfico KanjiVG sin clipart (Política D8)',
        footerRule: 'Trazos vectoriales KanjiVG sobre papel cálido.',
        cards: fallbackCards
      });
      await writeFile(fullPath, cleanedSvg, 'utf8');
    }
  }
}

async function prepareCourse() {
  const indexOut = 'src/generated/curriculum-index.json';
  await mkdir('src/generated', { recursive: true });
  if (existsSync('docs/material/cobertura.json')) {
    const raw = await readFile('docs/material/cobertura.json', 'utf8');
    const source = JSON.parse(raw);
    const chapters = (source.capitulos ?? []).map((chapter) => ({
      id: chapter.id,
      title: chapter.titulo,
      band: chapter.banda,
      source: chapter.fuente,
      subtopicCount: (chapter.objetivos ?? []).length,
      subtopics: (chapter.objetivos ?? []).map((topic) => ({
        id: topic.id,
        title: topic.titulo,
        summary: topic.propuestaEditorial ?? ''
      }))
    }));
    const indexPayload = {
      version: 'shirube-curriculum-index-v1',
      chapterCount: chapters.length,
      subtopicCount: chapters.reduce((acc, ch) => acc + ch.subtopicCount, 0),
      chapters
    };
    await writeFile(indexOut, `${JSON.stringify(indexPayload, null, 2)}\n`, 'utf8');
  } else if (!existsSync(indexOut)) {
    await writeFile(
      indexOut,
      `${JSON.stringify({ version: 'shirube-curriculum-index-v1', chapterCount: 0, subtopicCount: 0, chapters: [] }, null, 2)}\n`,
      'utf8'
    );
  }

  await generateD8Covers();

  if (!existsSync('prototipo-ui/assets/audio/manifest.json')) {
    await import('./generate-audio.ts');
  }
  if (!existsSync('src/generated/completeness-batches.json')) {
    await import('./build-completeness-batches.ts');
  }
  const { buildStageShards } = await import('./build-stage-shards.ts');
  await buildStageShards();
}

await prepareCourse();
