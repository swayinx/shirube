#!/usr/bin/env node
/**
 * Genera aristas FIRe tipadas (word -> constituent kanji) desde src/generated/completeness-batches.json
 * estrictamente aisladas a modalidad 'reading' (nunca cruza hacia 'listening', 'typing' o 'writing').
 * Uso: node scripts/build-fire-edges.ts [--check]
 */
import fs from 'node:fs';
import path from 'node:path';

const ROOT = process.cwd();
const COMP_PATH = path.join(ROOT, 'src/generated/completeness-batches.json');
const OUT_PATH = path.join(ROOT, 'src/course/fire-edges.generated.json');
const checkOnly = process.argv.includes('--check');

const comp = JSON.parse(fs.readFileSync(COMP_PATH, 'utf8'));
const items = comp.items ?? [];

// Map single kanji char -> item id(s)
const kanjiItemByChar = new Map();
for (const it of items) {
  if (it.kind === 'kanji' && typeof it.jp === 'string' && Array.from(it.jp).length === 1) {
    kanjiItemByChar.set(it.jp, it.id);
  }
}

const edges: Array<{ fromId: string; toId: string; modality: string; weight: number; opaqueCompound?: boolean; irregular?: boolean }> = [];
const seen = new Set();
const KANJI_RE = /[\u4e00-\u9faf\u3400-\u4dbf]/;

// Compuestos jukujikun / ateji / irregulares cuya lectura no se deduce composicionalmente
const OPAQUE_COMPOUNDS = new Set([
  '今日', '明日', '昨日', '今年', '今朝', '今晩', '大人', '友達', '時計', '眼鏡',
  '部屋', '下手', '上手', '果物', '土産', 'お土産', '田舎', '真面目', '海老', '河童',
  '寿司', '珈琲', '煙草', '合羽', '草履', '七夕', '梅雨', '紅葉', '相撲', '雪崩',
  '為替', '行方', '風邪', '仲人', '凸凹', '団扇', '雑魚', '大丈夫', '八百屋', '小豆'
]);
const IRREGULAR_READINGS = new Set([
  '一人', '二人', '一日', '二日', '三日', '四日', '五日', '六日', '七日', '八日', '九日', '十日', '二十日',
  '二十歳', 'お父さん', 'お母さん', 'お兄さん', 'お姉さん', '叔父', '叔母'
]);

for (const it of items) {
  if (it.kind !== 'word' && it.kind !== 'phrase') continue;
  const surface = String(it.jp ?? '');
  const chars = Array.from(surface).filter((ch) => KANJI_RE.test(ch));
  if (chars.length === 0) continue;
  const isOpaque = Boolean(it.ateji || it.opaqueCompound || OPAQUE_COMPOUNDS.has(surface));
  const isIrregular = Boolean(it.irregularReading || it.irregular || IRREGULAR_READINGS.has(surface));
  const weight = chars.length === 1 ? 0.8 : Number((1 / chars.length).toFixed(3));
  for (const ch of chars) {
    const targetId = kanjiItemByChar.get(ch);
    if (!targetId || targetId === it.id) continue;
    const edgeKey = `${it.id}->${targetId}:reading`;
    if (seen.has(edgeKey)) continue;
    seen.add(edgeKey);
    edges.push({
      fromId: it.id,
      toId: targetId,
      modality: 'reading',
      weight,
      ...(isOpaque ? { opaqueCompound: true } : {}),
      ...(isIrregular ? { irregular: true } : {})
    });
  }
}

const opaqueCount = edges.filter((e) => e.opaqueCompound).length;
const irregularCount = edges.filter((e) => e.irregular).length;

const payload = {
  schema: 'shirube.fire-edges.v1',
  edgeCount: edges.length,
  opaqueEdgeCount: opaqueCount,
  irregularEdgeCount: irregularCount,
  modalities: ['reading'],
  edges
};
const serialized = `${JSON.stringify(payload)}\n`;

if (checkOnly) {
  if (!fs.existsSync(OUT_PATH)) {
    console.error('[build-fire-edges] ERROR: falta src/course/fire-edges.generated.json');
    process.exit(1);
  }
  const existing = fs.readFileSync(OUT_PATH, 'utf8');
  if (existing !== serialized) {
    console.error('[build-fire-edges] ERROR: aristas FIRe desactualizadas. Ejecuta node scripts/build-fire-edges.ts');
    process.exit(1);
  }
  console.log(`[build-fire-edges] OK: ${edges.length} aristas tipadas (solo modalidad reading).`);
  process.exit(0);
}

fs.writeFileSync(OUT_PATH, serialized, 'utf8');
console.log(`[build-fire-edges] Generadas ${edges.length} aristas FIRe en src/course/fire-edges.generated.json.`);
