async page => {
  // Ejecutar con scrollbars.config.json: barra vertical real, no el default oculto de Playwright.
  const origin=new URL(page.url()).origin;
  const context=await page.context().browser().newContext({viewport:{width:1280,height:900},locale:'es-PE'});
  const p=await context.newPage();p.setDefaultTimeout(10000);
  const checks=[],observed=[];
  const check=(ok,name)=>{if(!ok)throw new Error(name);checks.push(name);};
  const button=name=>p.getByRole('button',{name:name==='Repasos'?/^Repasos(?:\s*\d+)?$/:name,exact:true});
  async function metrics(name) {
    const m=await p.evaluate(()=>({inner:innerWidth,client:document.documentElement.clientWidth,scroll:document.documentElement.scrollWidth,buttons:[...document.querySelectorAll('.proposal-header nav button')].map(e=>{const r=e.getBoundingClientRect();return {label:e.textContent,left:r.left,right:r.right,width:r.width,height:r.height};})}));
    observed.push({name,...m});return m;
  }
  async function tabTo(locator){for(let i=0;i<60;i++){if(await locator.evaluate(e=>e===document.activeElement))return;await p.keyboard.press('Tab');}throw new Error('Control no alcanzable por teclado');}
  const read=()=>p.evaluate(()=>new Promise((resolve,reject)=>{const open=indexedDB.open('shirube-local-p1',1);open.onerror=()=>reject(open.error);open.onsuccess=()=>{const db=open.result,r=db.transaction('state').objectStore('state').get('pilot');r.onsuccess=()=>{resolve(r.result);db.close();};r.onerror=()=>{reject(r.error);db.close();};};}));
  try {
    await p.goto(origin);await button('Abrir mi bloque').waitFor();
    await button('Preferencias y datos').click();await p.locator('.settings-panel summary').click();
    await p.getByLabel('Restaurar respaldo JSON').setInputFiles('output/playwright/repaso-pausado-fixture.json');
    await p.getByRole('dialog',{name:'Revisar restauración'}).waitFor();
    const previous=p.waitForEvent('download');await button('Confirmar restauración').click();await previous;
    await p.getByRole('dialog',{name:'Revisar restauración'}).waitFor({state:'hidden'});await p.keyboard.press('Escape');
    const before=await read();
    for(const width of [320,390,1280]) {
      await p.setViewportSize({width,height:844});
      for(const name of ['Repasos','Mi aprendizaje']) {
        await button(name).click();await p.getByRole('heading',{name,exact:true}).waitFor();
        const m=await metrics(`${name} ${width}`);
        check(m.client<m.inner,`${name} ${width}: barra vertical presente (ancho útil ${m.client})`);
        check(m.scroll<=m.client,`${name} ${width}: scrollWidth ${m.scroll} <= clientWidth ${m.client}`);
        check(m.buttons.length===4&&m.buttons.every(b=>b.left>=0&&b.right<=m.client&&b.width>=44&&b.height>=44),`${name} ${width}: cuatro botones completos y controles de al menos 44 px`);
        if(width===320)await p.screenshot({path:`output/playwright/scrollbar-${name==='Repasos'?'repasos':'aprendizaje'}-${origin.endsWith('5174')?'build':'dev'}.png`,fullPage:true,animations:'disabled'});
      }
    }
    await p.setViewportSize({width:320,height:844});
    for(const name of ['Inicio','Curso','Repasos','Mi aprendizaje']) {
      await tabTo(button(name));await p.keyboard.press('Enter');
      check(await p.getByRole('navigation',{name:'Principal'}).getByRole('button',{name:name==='Repasos'?/^Repasos/:name,exact:name!=='Repasos'}).getAttribute('aria-current')==='page',`320: ${name} alcanzable y activable con Tab/Enter`);
    }
    await button('Preferencias y datos').click();await p.keyboard.press('Escape');
    check(await button('Preferencias y datos').evaluate(e=>e===document.activeElement),'Escape del panel mantiene retorno de foco con navegación reorganizada');
    const after=await read();check(JSON.stringify(after.session)===JSON.stringify(before.session)&&JSON.stringify(after.resume)===JSON.stringify(before.resume)&&JSON.stringify(after.events)===JSON.stringify(before.events),'Navegación estrecha conserva repaso, bloque y siete eventos sin cambios');
    return {ok:true,origin,checks,observed};
  } catch(e){return {ok:false,origin,error:String(e),checks,observed};}
  finally {await context.close();}
}
