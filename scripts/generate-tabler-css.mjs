import {PurgeCSS} from 'purgecss';
import {readFile,writeFile,rename,rm} from 'node:fs/promises';
import {gzipSync} from 'node:zlib';
import assert from 'node:assert/strict';
const source='prototipo-ui/vendor/tabler-1.6.1.min.css';
const target='prototipo-ui/vendor/tabler-used-1.6.1.css';
const original=await readFile(source,'utf8');
const [result]=await new PurgeCSS().purge({
  content:['src/**/*.{ts,tsx,json}','prototipo-ui/*.{ts,tsx,json,html}'],
  css:[{raw:original}],
  // Preserve dynamic button/alert variants and native interaction states without preserving hundreds of unused vendor social buttons.
  safelist:{
    standard:[
      'active','show','disabled','is-valid','is-invalid','collapsing','collapse',
      'btn','btn-primary','btn-secondary','btn-outline-primary','btn-outline-secondary','btn-link','btn-close','btn-sm','btn-lg',
      'alert','alert-primary','alert-secondary','alert-success','alert-danger','alert-warning','alert-info'
    ],
    greedy:[/^btn-group/]
  },
  dynamicAttributes:['aria-expanded','aria-current','data-bs-theme','data-theme'],
  keyframes:false,fontFace:false,variables:false,
});
const css=result.css.replace(/\/\*# sourceMappingURL=.*?\*\//gu,'');
assert(css.includes('Licensed under MIT'),'Preserve template attribution.');
for(const selector of ['.btn-primary','.form-control','.navbar','.card'])assert(css.includes(selector),`Missing ${selector}`);
let current;
try { current=await readFile(target,'utf8'); }
catch(cause) { if(cause.code!=='ENOENT')throw cause; }
if(process.argv.includes('--check'))assert.equal(current,css,'Generated Tabler CSS is stale. Run npm run generate:tabler.');
else if(current!==css){
  // Vite may read a watched file while it is being generated. Publish only complete bytes.
  const temporary=`${target}.${process.pid}.tmp`;
  try { await writeFile(temporary,css); await rename(temporary,target); }
  finally { await rm(temporary,{force:true}); }
}
console.log(`Tabler CSS gzip: ${gzipSync(original).length} → ${gzipSync(css).length} bytes; original intact.`);
