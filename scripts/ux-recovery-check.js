async page => {
  const contexts=[],checks=[],pageErrors=[];
  const check=(ok,name)=>{if(!ok)throw new Error(name);checks.push(name);};
  const read=p=>p.evaluate(async()=>{const {load}=await import('/src/learning/store.ts');return load();});
  const saved=(p,predicate)=>p.waitForFunction(async source=>{const {load}=await import('/src/learning/store.ts');return new Function('s',source)(await load());},predicate);
  async function open(){
    const c=await page.context().browser().newContext({viewport:{width:1280,height:900}});contexts.push(c);
    const p=await c.newPage();p.setDefaultTimeout(10000);p.on('pageerror',e=>pageErrors.push(String(e)));
    await p.goto('http://127.0.0.1:5173/?propuesta=cuaderno');await p.getByRole('button',{name:'Abrir mi bloque'}).click();
    await p.getByRole('button',{name:'Empezar práctica guiada'}).click();await saved(p,"return s.session.phase==='guided'");return p;
  }
  try{
    const p=await open(),other=await p.context().newPage();other.setDefaultTimeout(10000);
    await other.goto(p.url());await other.getByRole('button',{name:'Continuar mi bloque'}).click();
    await p.getByRole('textbox').fill('confirmado en pestaña A');await saved(p,"return s.session.response==='confirmado en pestaña A'");
    await other.getByRole('textbox').fill('texto rescatable B');await other.getByRole('alert').waitFor();
    check((await read(p)).session.response==='confirmado en pestaña A','Conflicto CAS conserva escritura de A');
    check(await other.getByLabel('Texto recuperable').inputValue()==='texto rescatable B','Conflicto mantiene texto B copiable fuera del formulario bloqueado');
    await other.screenshot({path:'output/playwright/ux-error-conflicto.png',fullPage:true,animations:'disabled'});
    const q=await open();
    await q.evaluate(()=>{IDBObjectStore.prototype.put=function(){throw new DOMException('Sin espacio de prueba','QuotaExceededError');};});
    await q.getByRole('textbox').fill('texto no confirmado');await q.getByRole('alert').waitFor();
    check((await read(q)).session.response==='','Cuota inducida conserva último snapshot confirmado');
    check(await q.getByLabel('Texto recuperable').inputValue()==='texto no confirmado','Cuota no oculta el texto recuperable');
    const bad=await open();
    await bad.evaluate(async()=>{const db=await new Promise(resolve=>{const r=indexedDB.open('shirube-local-p1',1);r.onsuccess=()=>resolve(r.result);});await new Promise(resolve=>{const tx=db.transaction('state','readwrite');tx.objectStore('state').put({broken:'fixture-ux'},'pilot');tx.oncomplete=resolve;});db.close();});
    await bad.reload();await bad.getByRole('button',{name:'Rescatar datos originales'}).waitFor();
    check(await bad.evaluate(async()=>{const {readRaw}=await import('/src/learning/store.ts');return (await readRaw()).broken==='fixture-ux';}),'Corrupción no crea perfil vacío ni sobrescribe original');
    const rescue=bad.waitForEvent('download');await bad.getByRole('button',{name:'Rescatar datos originales'}).click();await (await rescue).saveAs('output/playwright/ux-rescate-prueba.json');checks.push('Rescate original descargado desde error de apertura');
    const theme=await open();await theme.evaluate(async()=>{const {load,save}=await import('/src/learning/store.ts');const s=await load();await save({...s,theme:'tema-futuro'},s.revision);});
    await theme.reload();await theme.getByRole('button',{name:'Preferencias y datos'}).click();await theme.getByText(/El tema guardado/).waitFor();
    check((await read(theme)).theme==='tema-futuro'&&await theme.getByLabel('Tema',{exact:true}).inputValue()==='papel','Tema ausente: fallback explicado, original conservado hasta elegir');
    const clock=await open();await clock.getByRole('textbox').fill('u');await saved(clock,"return s.session.response==='u'");await clock.getByRole('button',{name:'Comprobar respuesta'}).click();await clock.getByRole('button',{name:'Continuar',exact:true}).click();
    await clock.evaluate(()=>{const NativeDate=Date;window.__date=NativeDate;window.Date=class extends NativeDate{constructor(...args){super(...(args.length?args:[NativeDate.now()-86400000]));}static now(){return NativeDate.now()-86400000;}};});
    await clock.getByRole('textbox').fill('a');await saved(clock,"return s.session.response==='a'");await clock.getByRole('button',{name:'Comprobar respuesta'}).click();await clock.getByText(/hora dudosa/).waitFor();
    const event=(await read(clock)).events.at(-1);check(event.clockDoubt===true&&!event.independent,'Reloj retrocedido: intento durable y excluido de independencia');
    check(await clock.evaluate(async()=>{const {load}=await import('/src/learning/store.ts');const {memoryFrom}=await import('/src/learning/engine.ts');return memoryFrom((await load()).events).length===0;}),'Reloj dudoso no crea memoria');
    await clock.evaluate(()=>window.Date=window.__date);
    const restore=await open();const original=await read(restore);await restore.getByRole('button',{name:'Preferencias y datos'}).click();
    await restore.locator('.settings-panel summary').click();
    await restore.getByLabel('Restaurar respaldo JSON').setInputFiles('output/playwright/ux-respaldo-prueba.json');await restore.getByRole('dialog',{name:'Revisar restauración'}).waitFor();
    check(await restore.getByRole('dialog',{name:'Revisar restauración'}).innerText().then(t=>t.includes('sustituirá')),'Perfil vacío distinto exige decisión explícita');
    await restore.getByRole('button',{name:'Conservar sesión actual'}).click();check((await read(restore)).profileId===original.profileId,'Cancelar conserva identidad del perfil vacío');
    await restore.getByLabel('Restaurar respaldo JSON').setInputFiles('output/playwright/ux-respaldo-prueba.json');await restore.getByRole('dialog',{name:'Revisar restauración'}).waitFor();
    const previous=restore.waitForEvent('download');await restore.getByRole('button',{name:'Confirmar restauración'}).click();await (await previous).saveAs('output/playwright/ux-antes-restaurar-prueba.json');await restore.getByRole('dialog',{name:'Revisar restauración'}).waitFor({state:'hidden'});
    check((await read(restore)).profileId!==original.profileId&&(await read(restore)).events.length===47,'Confirmación restaura perfil elegido y conserva respaldo anterior descargado');
    await restore.getByLabel('Restaurar respaldo JSON').setInputFiles('output/playwright/ux-antes-restaurar-prueba.json');await restore.getByRole('alert').waitFor();
    check((await read(restore)).events.length===47,'Perfil con intentos rechaza respaldo de otra persona');
    check(pageErrors.length===0,'Sin excepciones JavaScript inesperadas en recuperación');
    return {ok:true,checks,pageErrors,limits:'Fallos inducidos en Chromium aislado; no equivalen a avería física ni prueba longitudinal.'};
  }catch(error){return {ok:false,error:String(error),checks,pageErrors};}finally{for(const c of contexts)await c.close();}
}
