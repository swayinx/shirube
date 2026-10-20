import assert from 'node:assert/strict';
import {createServer} from 'vite';
import {readFile} from 'node:fs/promises';
const config=JSON.parse(await readFile('prototipo-ui/ui-settings.json','utf8'));
assert.ok(Number.isSafeInteger(config.japaneseFont.min)&&config.japaneseFont.min>0);
assert.ok(Number.isSafeInteger(config.japaneseFont.max)&&config.japaneseFont.max>=config.japaneseFont.min);
assert.ok(Number.isSafeInteger(config.japaneseFont.step)&&config.japaneseFont.step>0);
assert.ok(Number.isSafeInteger(config.japaneseFont.initial)&&config.japaneseFont.initial>=config.japaneseFont.min&&config.japaneseFont.initial<=config.japaneseFont.max&&(config.japaneseFont.initial-config.japaneseFont.min)%config.japaneseFont.step===0);
assert.ok(config.fontStorageKey&&config.fontStorageKey!==config.themeStorageKey);
const values=new Map();globalThis.localStorage={getItem:key=>values.get(key)??null,setItem:(key,value)=>values.set(key,String(value))};
const server=await createServer({configFile:false,logLevel:'silent',appType:'custom',server:{middlewareMode:true}});
try{
 const prefs=await server.ssrLoadModule('/prototipo-ui/ui-preferences.ts');
 assert.equal(prefs.readUiFontSize(),config.japaneseFont.initial);
 for(const bad of ['no-number','0','25','500','Infinity','']){values.set(config.fontStorageKey,bad);assert.equal(prefs.readUiFontSize(),config.japaneseFont.initial);}
 for(let value=config.japaneseFont.min;value<=config.japaneseFont.max;value+=config.japaneseFont.step){assert.equal(prefs.saveUiFontSize(value),true);assert.equal(prefs.readUiFontSize(),value);}
 for(const bad of [NaN,Infinity,0,25,500])assert.throws(()=>prefs.saveUiFontSize(bad),RangeError);
 values.set(config.themeStorageKey,'tinta');values.set('shirube.ui.beginner.v1','original');prefs.saveUiFontSize(config.japaneseFont.max);assert.equal(values.get(config.themeStorageKey),'tinta');assert.equal(values.get('shirube.ui.beginner.v1'),'original');
 globalThis.localStorage={getItem(){throw Error('blocked')},setItem(){throw Error('quota')}};
 assert.equal(prefs.readUiFontSize(),config.japaneseFont.initial);assert.equal(prefs.saveUiFontSize(config.japaneseFont.max),false);
 console.log('OK: tamaño persistido, rango/paso, datos inválidos, almacenamiento bloqueado y claves independientes.');
}finally{await server.close();}
