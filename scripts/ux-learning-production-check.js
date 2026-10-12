async page => {
  const context=await page.context().browser().newContext({viewport:{width:1280,height:900},locale:'es-PE'});
  const p=await context.newPage();p.setDefaultTimeout(10000);
  const checks=[],errors=[];p.on('pageerror',e=>errors.push(String(e)));
  const check=(ok,name)=>{if(!ok)throw new Error(name);checks.push(name);};
  const button=name=>p.getByRole('button',{name:name==='Repasos'?/^Repasos(?:\s*\d+)?$/:name,exact:true});
  const read=()=>p.evaluate(()=>new Promise((resolve,reject)=>{
    const open=indexedDB.open('shirube-local-p1',1);
    open.onerror=()=>reject(open.error);open.onsuccess=()=>{
      const db=open.result,r=db.transaction('state').objectStore('state').get('pilot');
      r.onsuccess=()=>{resolve(r.result);db.close();};r.onerror=()=>{reject(r.error);db.close();};
    };
  }));
  try {
    await p.goto('http://127.0.0.1:5174/');await button('Abrir mi bloque').waitFor();
    await button('Preferencias y datos').click();await p.locator('.settings-panel summary').click();
    await p.getByLabel('Restaurar respaldo JSON').setInputFiles('output/playwright/repaso-pausado-fixture.json');
    await p.getByRole('dialog',{name:'Revisar restauración'}).waitFor();
    const previous=p.waitForEvent('download');await button('Confirmar restauración').click();await previous;
    await p.getByRole('dialog',{name:'Revisar restauración'}).waitFor({state:'hidden'});await p.keyboard.press('Escape');
    await button('Repasos').click();await p.locator('.review-current').waitFor();
    const restored=await read(),original=JSON.stringify(restored.resume);
    check(restored.events.length===7&&restored.session.response==='repaso sin enviar','Build restaura la fixture con siete eventos y repaso en curso');
    check(await p.locator('.review-item button:enabled').count()===0,'Build impide iniciar otro repaso mientras hay uno activo');
    await button('Continuar mi repaso').click();const answer=p.getByRole('textbox',{name:'Tu respuesta escrita'});await answer.waitFor();
    await button('Volver a mi bloque').click();await p.waitForFunction(()=>document.querySelector('main>.status')?.textContent!=='Guardando…');
    await p.getByText('Práctica guiada',{exact:true}).waitFor();
    check(JSON.stringify((await read()).session)===original&&(await read()).events.length===7,'Build retorna al bloque exacto sin crear intento');
    await button('Mi aprendizaje').click();await p.locator('.evidence-card').first().waitFor();
    check(await p.locator('.evidence-card').count()===5&&await p.locator('.attempt-technical[open]').count()===0,'Build presenta objetivos y reserva IDs para detalle secundario');
    await p.getByLabel('Mostrar intentos').selectOption('pending');
    check(await p.locator('.evidence-card').count()===1&&(await p.locator('.recorded-response').first().innerText())==='ご注文をお願いします','Filtro de pendientes funciona en el bundle');
    await p.setViewportSize({width:320,height:844});
    check(await p.evaluate(()=>document.documentElement.scrollWidth<=document.documentElement.clientWidth),'Mi aprendizaje a 320 px en producción sin desbordamiento');
    await button('Repasos').click();
    check(await p.evaluate(()=>document.documentElement.scrollWidth<=document.documentElement.clientWidth),'Repasos a 320 px en producción sin desbordamiento');
    await button('Curso').click();await p.locator('#course-level-F').click();
    const search=p.getByRole('searchbox',{name:'Buscar unidad en Fundamentos'});
    await search.fill('no-existe');await p.keyboard.press('Tab');await p.keyboard.press('Enter');
    check(await search.evaluate(e=>e===document.activeElement)&&await p.locator('.unit-list button').count()===20,'P2 corregido también en el bundle: Tab/Enter devuelve foco al buscador');
    check(JSON.stringify((await read()).session)===original&&(await read()).events.length===7&&errors.length===0,'Bundle conserva sesión/evidencia y no lanza excepciones');
    return {ok:true,context:'Preview del build 5174, contexto aislado y respaldo fixture',checks};
  } catch(e) {return {ok:false,error:String(e),checks,errors};}
  finally {await context.close();}
}
