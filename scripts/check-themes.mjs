import { readdir, readFile } from 'node:fs/promises';
import assert from 'node:assert/strict';
const keys = ['canvas','panel','subtle','hover','text','muted','border','controlBorder','accent','accentText','accentSoft','success','successSoft','warning','warningSoft','danger','dangerSoft','focus'];
const pairs = [
  ...['canvas','panel','subtle','hover'].flatMap(bg => [['text',bg,4.5],['muted',bg,4.5]]),
  ['accentText','accent',4.5],['accent','accentSoft',4.5],['success','successSoft',4.5],
  ['warning','warningSoft',4.5],['danger','dangerSoft',4.5],['focus','panel',3],['focus','canvas',3],
  ['controlBorder','panel',3],['controlBorder','canvas',3]
];
const luminance = hex => {
  const c = hex.slice(1).match(/../g).map(n => parseInt(n,16)/255).map(n => n <= .04045 ? n / 12.92 : ((n+.055)/1.055)**2.4);
  return c[0]*.2126+c[1]*.7152+c[2]*.0722;
};
const ids = new Set();
for (const file of (await readdir('src/themes')).filter(f=>f.endsWith('.json'))) {
  const theme = JSON.parse(await readFile(`src/themes/${file}`,'utf8'));
  assert(/^[a-z][a-z0-9-]*$/.test(theme.id) && !ids.has(theme.id), `ID inválido/duplicado: ${file}`);
  ids.add(theme.id);
  assert(theme.name && ['light','dark'].includes(theme.scheme), `Metadatos inválidos: ${file}`);
  assert.deepEqual(Object.keys(theme.colors).sort(), [...keys].sort(), `Tokens incompletos: ${file}`);
  for(const value of Object.values(theme.colors)) assert(/^#[0-9a-f]{6}$/i.test(value), `Color inválido: ${file}`);
  let lowest = Infinity;
  for(const [fg,bg,min] of pairs) {
    const a=luminance(theme.colors[fg]), b=luminance(theme.colors[bg]);
    const ratio=(Math.max(a,b)+.05)/(Math.min(a,b)+.05); lowest=Math.min(lowest,ratio);
    assert(ratio>=min, `${file}: ${fg}/${bg} ${ratio.toFixed(2)}:1 < ${min}:1`);
  }
  console.log(`${theme.name}: ${pairs.length} pares AA comprobados; mínimo ${lowest.toFixed(2)}:1.`);
}
// Fuera de los archivos de tema, los componentes solo consumen colores semánticos.
const walk = async dir => (await Promise.all((await readdir(dir,{withFileTypes:true})).map(async e => e.isDirectory() ? walk(`${dir}/${e.name}`) : [`${dir}/${e.name}`]))).flat();
for (const file of (await walk('src')).filter(f=>/\.(css|tsx)$/.test(f))) {
  const source=await readFile(file,'utf8');
  assert(!/#(?:[0-9a-f]{3,8})\b|\b(?:rgb|rgba|hsl|hsla|oklch|oklab)\(/i.test(source), `Color literal fuera del tema: ${file}`);
}
console.log(`${ids.size} temas descubiertos; sin colores literales en CSS/componentes.`);
