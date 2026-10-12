async page => {
  const origin=new URL(page.url()).origin,browser=page.context().browser(),checks=[],observed=[];
  const check=(ok,name)=>{if(!ok)throw new Error(name);checks.push(name);};
  const modeGroup=target=>target.getByRole('group',{name:'Modo de escritura'}),modeButton=(target,name)=>modeGroup(target).getByRole('button',{name,exact:true}),modeSelected=(target,name)=>modeButton(target,name).getAttribute('aria-pressed');
  const read=target=>target.evaluate(()=>new Promise((resolve,reject)=>{const r=indexedDB.open('shirube-local-p1',1);r.onerror=()=>reject(r.error);r.onsuccess=()=>{const db=r.result,g=db.transaction('state').objectStore('state').get('pilot');g.onsuccess=()=>{resolve(g.result);db.close();};g.onerror=()=>{reject(g.error);db.close();};};}));
  const seed=async(target,unitId,phase,index,response='')=>target.evaluate(async data=>new Promise((resolve,reject)=>{
    const r=indexedDB.open('shirube-local-p1',1);r.onerror=()=>reject(r.error);r.onsuccess=()=>{const db=r.result,tx=db.transaction('state','readwrite'),store=tx.objectStore('state'),g=store.get('pilot');
      g.onsuccess=()=>{const s=g.result;s.session={...s.session,unitId:data.unitId,phase:data.phase,index:data.index,response:data.response,inputMode:undefined,pendingLatin:undefined,helped:false,played:false,feedback:null,reviewQuestionId:null};s.resume=null;store.put(s,'pilot');};
      tx.oncomplete=()=>{db.close();resolve(true);};tx.onabort=tx.onerror=()=>{db.close();reject(tx.error);};
    };
  }),{unitId,phase,index,response});
  const saved=target=>target.locator('p.status').getByText('Guardado en este navegador.',{exact:true}).waitFor({timeout:15000});
  const metrics=(target,label)=>target.evaluate(label=>{const box=s=>{const e=document.querySelector(s);if(!e)return null;const r=e.getBoundingClientRect();return {top:r.top,bottom:r.bottom,left:r.left,right:r.right,width:r.width,height:r.height};};return {label,viewport:{width:innerWidth,height:innerHeight},clientWidth:document.documentElement.clientWidth,scrollWidth:document.documentElement.scrollWidth,title:box('.continue-card h1,.study-page h1'),prompt:box('#prompt'),stimulus:box('.stimulus'),response:box('#response'),submit:box('.study-page .actions button.primary')};},label);
  const contexts=[];
  try {
    const fresh=await browser.newContext({viewport:{width:1280,height:900},locale:'es-PE'});contexts.push(fresh);const home=await fresh.newPage();home.setDefaultTimeout(12000);await home.goto(origin);await saved(home);
    check(await home.locator('.continue-card').count()===1&&await home.locator('.continue-card h1').textContent()==='Las cinco vocales','Inicio nuevo muestra una sola actividad real con un título funcional');
    check(await home.getByText('Conoce las cinco vocales del hiragana; primero verás cómo se leen.',{exact:true}).isVisible(),'Inicio explica en español qué aprenderá la persona principiante');
    check(await home.getByText('Material de prueba · revisión pendiente',{exact:true}).isVisible()&&await home.getByRole('button',{name:'Estudiar',exact:true}).isVisible(),'Inicio conserva un aviso editorial y una acción principal');
    check(await home.locator('.sample-grid,.sample-preview,.kana-art').count()===0&&await home.getByRole('button',{name:/muestra|laboratorio/i}).count()===0,'Inicio no ofrece selector de muestras ni acceso al laboratorio fuera de Preferencias');
    await home.screenshot({path:'output/playwright/study-clarity-home-final.png',fullPage:true,animations:'disabled'});
    let m=await metrics(home,'home 1280x900');observed.push(m);check(m.scrollWidth<=m.clientWidth,'Inicio a 1280 no desborda horizontalmente');
    await home.setViewportSize({width:320,height:844});m=await metrics(home,'home 320x844');observed.push(m);check(m.scrollWidth<=m.clientWidth&&m.title.right<=m.clientWidth,'Inicio a 320 cabe en el viewport sin recorte horizontal');
    await home.setViewportSize({width:1280,height:900});await home.getByRole('button',{name:'Estudiar',exact:true}).click();await home.getByRole('heading',{name:'Las cinco vocales'}).waitFor();
    const explanation=await home.locator('.study-page').innerText();check(explanation.includes('あ・い・う・え・お')&&explanation.includes('a・i・u・e・o'),'La explicación enseña los signos y sus sonidos antes de practicar');
    const explanationFont=await home.locator('.study-page>p').nth(1).evaluate(e=>getComputedStyle(e).fontFamily);check(explanationFont.includes('Noto Sans CJK JP'),'La explicación con kana incrustado usa la misma sans japonesa');observed.push({label:'embedded Japanese explanation font',fontFamily:explanationFont});
    await home.screenshot({path:'output/playwright/study-clarity-explanation-final.png',fullPage:true,animations:'disabled'});
    await home.getByRole('button',{name:'Empezar práctica guiada'}).click();await saved(home);
    check(await home.getByLabel('Respuesta en letras latinas').isVisible()&&await modeGroup(home).count()===0,'La vocal conserva entrada latina deliberada sin selector japonés');
    const field=home.locator('#response'),roman=({あ:'a',い:'i',う:'u',え:'e',お:'o'})[(await home.locator('.stimulus').textContent())?.trim()];await field.fill(roman);check(await field.inputValue()===roman,'La respuesta latina permanece literalmente latina');await saved(home);
    m=await metrics(home,'study vowels 1280x900');observed.push(m);check(m.scrollWidth<=m.clientWidth,'Estudio de vocales a 1280 no desborda horizontalmente');
    await home.screenshot({path:'output/playwright/study-clarity-vowels-final.png',fullPage:true,animations:'disabled'});
    await field.press('Enter');await home.getByRole('heading',{name:'Correcto',exact:true}).waitFor();await saved(home);
    const feedbackText=await home.locator('.feedback').innerText();check(!/\bBien\.?/.test(feedbackText)&&await home.locator('.feedback h3').textContent()==='Correcto','Feedback correcto usa un solo “Correcto” y elimina “Bien.” duplicado');
    check(await home.locator('.feedback button.primary').textContent()==='Siguiente actividad'&&await home.locator('.feedback button.primary').evaluate(e=>e===document.activeElement),'La acción de destino es clara y conserva el foco sin autoavance');
    await home.screenshot({path:'output/playwright/study-clarity-feedback-final.png',fullPage:true,animations:'disabled'});
    await home.setViewportSize({width:320,height:844});m=await metrics(home,'feedback 320x844');observed.push(m);check(m.scrollWidth<=m.clientWidth,'Feedback a 320 no desborda horizontalmente');
    await home.setViewportSize({width:1280,height:900});await home.locator('.feedback button.primary').click();await home.locator('#response').waitFor();
    await home.locator('#response').fill('a');await saved(home);const beforePause=await read(home);
    await home.getByRole('button',{name:'Pausar y volver al inicio'}).click();await home.getByRole('button',{name:'Continuar',exact:true}).click();await home.locator('#response').waitFor();
    check(await home.locator('#response').inputValue()==='a'&&(await read(home)).events.length===beforePause.events.length,'Pausar y continuar conserva el texto y no duplica intentos');
    await home.reload();await saved(home);await home.getByRole('button',{name:'Continuar',exact:true}).click();await home.locator('#response').waitFor();
    check(await home.locator('#response').inputValue()==='a'&&(await read(home)).events.length===beforePause.events.length,'La recarga conserva respuesta e historial confirmado');

    const advanced=await browser.newContext({viewport:{width:1280,height:900},locale:'es-PE'});contexts.push(advanced);const sample=await advanced.newPage();sample.setDefaultTimeout(12000);await sample.goto(origin);await saved(sample);await seed(sample,'p1.kana-palabras','guided',0,'いえ');await sample.reload();await saved(sample);
    check(await sample.locator('.continue-card h1').textContent()==='Palabras breves con kana'&&await sample.getByRole('button',{name:'Continuar',exact:true}).isVisible(),'Una sesión avanzada reaparece con su actividad y acción de continuar');
    await sample.getByRole('button',{name:'Empezar por las vocales'}).click();await sample.getByRole('dialog',{name:'Cambiar de muestra'}).waitFor();
    const beforeCancel=await read(sample);await sample.getByRole('button',{name:'Conservar sesión actual'}).click();await sample.getByRole('dialog',{name:'Cambiar de muestra'}).waitFor({state:'hidden'});await sample.getByRole('heading',{name:'Palabras breves con kana'}).waitFor();
    const afterCancel=await read(sample);check(afterCancel.session.unitId===beforeCancel.session.unitId&&afterCancel.session.response==='いえ'&&afterCancel.events.length===beforeCancel.events.length,'Cancelar “Empezar por las vocales” conserva bloque y respuesta avanzada');
    await seed(sample,'p1.kana-palabras','explanation',0);await sample.reload();await saved(sample);await sample.getByRole('button',{name:'Empezar por las vocales'}).click();await sample.getByRole('dialog',{name:'Cambiar de muestra'}).waitFor();await sample.getByRole('button',{name:'Conservar sesión actual'}).click();await sample.getByRole('dialog',{name:'Cambiar de muestra'}).waitFor({state:'hidden'});
    check((await read(sample)).session.unitId==='p1.kana-palabras'&&(await read(sample)).session.phase==='explanation','Una explicación guardada de otra muestra también pide confirmación y se conserva al cancelar');
    await seed(sample,'p1.kana-palabras','guided',0,'いえ');await sample.reload();await saved(sample);
    await sample.getByRole('button',{name:'Preferencias y datos'}).click();await sample.getByRole('dialog',{name:'Preferencias y datos'}).waitFor();await sample.getByText('Laboratorio de pruebas',{exact:true}).click();
    await sample.getByRole('button',{name:'Abrir muestras de prueba'}).click();await sample.getByRole('heading',{name:'Laboratorio de pruebas'}).waitFor();
    await sample.getByRole('button',{name:'Abrir muestra: Las cinco vocales'}).click();await sample.getByRole('dialog',{name:'Cambiar de muestra'}).waitFor();
    await sample.getByRole('button',{name:'Conservar sesión actual'}).click();await sample.getByRole('dialog',{name:'Cambiar de muestra'}).waitFor({state:'hidden'});await sample.getByRole('heading',{name:'Palabras breves con kana'}).waitFor();
    check(await sample.getByRole('dialog').count()===0&&(await read(sample)).session.response==='いえ','Cancelar desde Laboratorio cierra diálogos y devuelve al estudio intacto');

    const japanese=await browser.newContext({viewport:{width:1280,height:900},locale:'es-PE'});contexts.push(japanese);const jp=await japanese.newPage();jp.setDefaultTimeout(12000);await jp.goto(origin);await saved(jp);await seed(jp,'p1.kana-palabras','guided',0);await jp.reload();await saved(jp);await jp.getByRole('button',{name:'Continuar',exact:true}).click();await saved(jp);
    const jpField=jp.locator('#response');check(await modeSelected(jp,'Hiragana')==='true'&&await jp.getByLabel('Respuesta en japonés').isVisible(),'La respuesta japonesa usa hiragana por defecto y etiqueta su formato');
    await jpField.fill('ie');await jp.waitForFunction(()=>document.querySelector('#response')?.value==='いえ');await saved(jp);check(await jpField.inputValue()==='いえ','ie se convierte a いえ al escribir');
    await modeButton(jp,'Katakana').click();await saved(jp);check(await jpField.inputValue()==='いえ','Cambiar modo no reescribe texto existente');await jp.reload();await saved(jp);await jp.getByRole('button',{name:'Continuar',exact:true}).click();await saved(jp);
    check(await modeSelected(jp,'Katakana')==='true'&&await jp.locator('#response').inputValue()==='いえ','Recarga conserva botón de modo y texto existente');
    await modeButton(jp,'Letras latinas').click();await saved(jp);check(await jp.locator('#response').inputValue()==='いえ'&&await jp.getByText('Modo latino: el texto existente se conserva.',{exact:true}).isVisible(),'El modo latino explica que conserva lo escrito sin reescribirlo');await jp.reload();await saved(jp);await jp.getByRole('button',{name:'Continuar',exact:true}).click();await saved(jp);
    check(await modeSelected(jp,'Letras latinas')==='true'&&await jp.locator('#response').inputValue()==='いえ','La recarga conserva override latino y texto japonés existente');
    await modeButton(jp,'Hiragana').click();await saved(jp);await jp.getByRole('button',{name:'Comprobar respuesta'}).click();await jp.getByRole('heading',{name:'Correcto',exact:true}).waitFor();await saved(jp);await jp.locator('.feedback button.primary').click();await saved(jp);
    check(await modeSelected(jp,'Hiragana')==='true'&&await jp.locator('#response').inputValue()==='','Al cambiar de pregunta el modo vuelve al default explícito y limpia la respuesta');
    await seed(jp,'p1.kana','guided',5);await jp.reload();await saved(jp);await jp.getByRole('button',{name:'Continuar',exact:true}).click();await saved(jp);
    const fontData=await jp.evaluate(()=>{const selectors=['.stimulus','.help','#prompt','#response','.brand-mark','.proposal-header nav','.study-page h1'];return Object.fromEntries(selectors.map(s=>{const e=document.querySelector(s);return[s,e?getComputedStyle(e).fontFamily:null];}));});
    check(await jp.locator('.stimulus').count()===1&&!await jp.locator('.stimulus').evaluate(e=>e.classList.contains('serif')),'Round 1 usa el mismo estilo sans que la otra presentación');
    check(new Set([fontData['.stimulus'],fontData['.help'],fontData['#prompt'],fontData['#response']]).size===1,'Estímulo, apoyo, consigna y respuesta comparten la familia japonesa declarada');
    check(fontData['.brand-mark']===fontData['.stimulus'],'El glifo japonés de la marca comparte la misma familia sans declarada');
    check(fontData['.study-page h1']===fontData['.stimulus']&&fontData['.proposal-header nav']===fontData['.stimulus'],'Encabezado y navegación comparten la familia sans declarada');
    observed.push({label:'font families round 1',fontData});await jp.screenshot({path:'output/playwright/study-clarity-round-one-final.png',fullPage:true,animations:'disabled'});
    await jp.setViewportSize({width:320,height:844});m=await metrics(jp,'study round1 320x844');observed.push(m);check(m.scrollWidth<=m.clientWidth,'Estudio de vocal japonesa a 320 no desborda horizontalmente');
    return {ok:true,origin,checks,observed,limitations:['La continuidad se verificó con teclado Playwright y confirmación sintética de composición; no se ejerció un IME nativo.','El reflow se midió con viewport 320 px; no es una prueba de zoom nativo.','fc-match en este host resuelve Noto Sans CJK JP; la familia calculada del navegador es evidencia de CSS, no prueba por sí sola de cada glifo cargado.']};
  }catch(error){return {ok:false,origin,error:String(error),checks,observed};}
  finally{for(const context of contexts)await context.close();}
}
