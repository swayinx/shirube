import { readdir, readFile } from 'node:fs/promises';
import assert from 'node:assert/strict';
import contract from '../src/theme-contract.json' with {type:'json'};
const keys = contract.colorKeys;
const pairs = contract.contrastPairs;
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
assert(ids.has(contract.defaultThemeId), 'El tema de respaldo no está instalado.');
const settings=JSON.parse(await readFile('prototipo-ui/ui-settings.json','utf8'));
assert(ids.has(settings.defaultThemeId), 'El tema inicial de la UI no está instalado.');
// Solo paletas, distribuciones externas intactas y medios originales pueden contener colores crudos.
const excluded = new Set(['src/themes','src/generated','prototipo-ui/vendor','prototipo-ui/assets']);
const walk = async dir => (await Promise.all((await readdir(dir,{withFileTypes:true})).filter(e=>!excluded.has(`${dir}/${e.name}`)).map(async e => e.isDirectory() ? walk(`${dir}/${e.name}`) : [`${dir}/${e.name}`]))).flat();
const authored=[...await walk('src'),...await walk('prototipo-ui')].filter(f=>/\.(css|tsx?|jsx?|json|html)$/.test(f));
for (const file of authored) {
  const source=await readFile(file,'utf8');
  assert(!/#(?:[0-9a-f]{3,4}|[0-9a-f]{6}|[0-9a-f]{8})\b|\b(?:rgba?|hsla?|hwb|lab|lch|oklch|oklab)\(/i.test(source), `Color literal fuera del tema: ${file}`);
  assert(!/(?:color|background|fill|stroke)\s*:\s*(?:white|black|red|blue|green|yellow|orange|purple|pink|gray|grey|rebeccapurple)\b/i.test(source), `Color nombrado fuera del tema: ${file}`);
}
console.log(`${ids.size} temas descubiertos; ${authored.length} archivos de autoría revisados en src/ y prototipo-ui/. Sin colores literales detectados.`);
