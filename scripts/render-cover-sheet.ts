import { spawnSync } from 'node:child_process';
import { mkdir, readFile, readdir, rm, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createServer } from 'vite';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const batchId = process.argv[2];
if (!batchId) throw new Error('Uso: node scripts/render-cover-sheet.ts <batchId|domainId>');
const plan = JSON.parse(await readFile(path.join(root, 'src/course/cover-plan.json'), 'utf8'));
const normalized = value => value.toLowerCase().replace(/[^a-z0-9]/g, '');
const selector = normalized(batchId.replace(/-pilot$/i, ''));
const matches = cover => {
  if (batchId === 'fundamentos-base') {
    return /^(ud\.fund\.|batch\.(hiragana|katakana|yoon|f07|f12)\.)/.test(cover.targetId)
      || (/^(ud\.n5\.|batch\.n5\.|ud\.n4\.)/.test(cover.targetId) && !/\.d01\./.test(cover.targetId));
  }
  const domain = selector.match(/d\d{2}/)?.[0];
  if (domain) return new RegExp(`\\.${domain}\\.`).test(cover.targetId.toLowerCase());
  return normalized(cover.targetId).includes(selector) || normalized(cover.id).includes(selector);
};
const covers = plan.covers.filter(cover => cover.status === 'selected' && matches(cover));
if (!covers.length) throw new Error(`No hay portadas selected para ${batchId}.`);

const server = await createServer({ root, configFile: false, logLevel: 'silent', appType: 'custom', server: { middlewareMode: true } });
let course;
try { course = await server.ssrLoadModule('/src/course/catalog.ts'); }
finally { await server.close(); }
const titles = new Map([
  ...course.didacticUnits.map(unit => [unit.id, unit.title]),
  ...course.lessons.map(lesson => [lesson.id, lesson.title]),
]);
const coverTones = new Map([
  ...course.didacticUnits.map(unit => [unit.id, unit.coverTone]),
  ...course.lessons.map(lesson => [lesson.id, lesson.coverTone]),
]);
const themesDir = path.join(root, 'src/themes');
const themes = await Promise.all((await readdir(themesDir)).filter(file => file.endsWith('.json')).map(async file => JSON.parse(await readFile(path.join(themesDir, file), 'utf8'))));
const lightTheme = themes.find(theme => theme.scheme === 'light');
const darkTheme = themes.find(theme => theme.scheme === 'dark');
if (!lightTheme || !darkTheme) throw new Error('La hoja requiere al menos un tema claro y uno oscuro.');
const esc = value => String(value).replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;').replaceAll('"', '&quot;');
const cellWidth = 350, rowHeight = 300, titleHeight = 52, coverColumns = 2;
const coverWidth = cellWidth*4;
const width = coverWidth*coverColumns, height = titleHeight+Math.ceil(covers.length/coverColumns)*rowHeight;
const cells: string[] = [];
const coverDir = path.join(root, 'prototipo-ui/assets/course-covers');
for (const [index, cover] of covers.entries()) {
  const file = path.join(coverDir, `${cover.id}.svg`);
  const embeddedSvg = (await readFile(file)).toString('base64'); // inline: librsvg does not load linked local SVGs
  const tone = coverTones.get(cover.targetId) as string | undefined;
  if (!tone) throw new Error(`Falta coverTone para ${cover.targetId}.`);
  const groupX = (index%coverColumns)*coverWidth;
  const y = titleHeight+Math.floor(index/coverColumns)*rowHeight;
  cells.push(`<text x="${groupX+10}" y="${y+16}" font-family="sans-serif" font-size="10">${esc(cover.targetId)}</text>`);
  cells.push(`<text x="${groupX+10}" y="${y+35}" font-family="sans-serif" font-size="13" font-weight="bold">${esc(titles.get(cover.targetId) ?? cover.targetId)}</text>`);
  for (let mode=0;mode<4;mode++) {
    const x = groupX+mode*cellWidth+5;
    const dark = mode>=2;
    const theme = dark ? darkTheme : lightTheme;
    const miniature = mode===1 || mode===3;
    const color = theme.colors[`cover${tone[0].toUpperCase()}${tone.slice(1)}`];
    if (!color) throw new Error(`El tema ${theme.id} no define coverTone ${tone}.`);
    cells.push(`<rect x="${x}" y="${y+45}" width="340" height="250" rx="8" fill="${theme.colors.panel}" stroke="${theme.colors.border}"/>`);
    cells.push(`<text x="${x+8}" y="${y+62}" font-family="sans-serif" font-size="10" fill="${theme.colors.text}">${esc(theme.name)} · ${miniature?'90 × 74':'320 × 220'}</text>`);
    const imageW = miniature?90:320, imageH=miniature?74:220;
    const imageX = x+(340-imageW)/2, imageY=y+72+(178-imageH)/2;
    cells.push(`<rect x="${imageX}" y="${imageY}" width="${imageW}" height="${imageH}" fill="${color}"/>`);
    cells.push(`<image href="data:image/svg+xml;base64,${embeddedSvg}" x="${imageX}" y="${imageY}" width="${imageW}" height="${imageH}" preserveAspectRatio="xMidYMid meet"/>`);
  }
}
const svg = `<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}"><rect width="100%" height="100%" fill="${lightTheme.colors.canvas}"/>${cells.join('')}</svg>`;
const outDir = path.join(root, 'output/cover-sheets');
await mkdir(outDir, { recursive: true });
const slug = batchId.replace(/[^a-zA-Z0-9_-]/g, '-').toLowerCase();
const temporary = path.join(outDir, `.${slug}.svg`);
const output = path.join(outDir, `${slug}.png`);
await writeFile(temporary, svg);
const result = spawnSync('rsvg-convert', ['--format=png', '--output', output, temporary], { encoding: 'utf8' });
await rm(temporary, { force: true });
if (result.error) throw result.error;
if (result.status !== 0) throw new Error(`rsvg-convert falló: ${result.stderr || result.stdout}`);
console.log(`${output} (${covers.length} portadas; vista 320×220 y 90×74 en temas claro/oscuro).`);
