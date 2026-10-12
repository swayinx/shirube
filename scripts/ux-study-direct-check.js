async page => {
  const origin=new URL(page.url()).origin,context=await page.context().browser().newContext({viewport:{width:1280,height:900},locale:'es-PE'}),p=await context.newPage();
  p.setDefaultTimeout(12000);const checks=[],observed=[];
  const check=(ok,name)=>{if(!ok)throw new Error(name);checks.push(name);};
  const button=name=>p.getByRole('button',{name,exact:true});
  const readFrom=target=>target.evaluate(()=>new Promise((resolve,reject)=>{const request=indexedDB.open('shirube-local-p1',1);request.onerror=()=>reject(request.error);request.onsuccess=()=>{const db=request.result,read=db.transaction('state').objectStore('state').get('pilot');read.onsuccess=()=>{resolve(read.result);db.close();};read.onerror=()=>{reject(read.error);db.close();};};}));
  const read=()=>readFrom(p);
  async function metrics(label){const value=await p.evaluate(()=>({innerWidth,clientWidth:document.documentElement.clientWidth,scrollWidth:document.documentElement.scrollWidth,responseRect:(()=>{const e=document.querySelector('#response');if(!e)return null;const r=e.getBoundingClientRect();return {left:r.left,right:r.right,width:r.width,height:r.height};})()}));observed.push({label,...value});return value;}
  async function saved(){await p.locator('p.status').getByText('Guardado en este navegador.',{exact:true}).waitFor();}
  async function waitEnabled(locator){await locator.waitFor({state:'visible'});await locator.waitFor({state:'attached'});for(let i=0;i<80;i++){if(await locator.isEnabled())return;await p.waitForTimeout(50);}throw new Error('El control no volvió a estar disponible tras guardar.');}
  async function submitCurrentAnswer(){const checkButton=button('Comprobar respuesta');await waitEnabled(checkButton);await checkButton.click();await p.getByRole('heading',{name:/Correcto|Revisa tu respuesta|Necesita revisión|No lo sé/}).waitFor();await saved();}
  async function answerQuestion(answer,expected=answer){const field=p.locator('#response');await field.focus();await p.keyboard.type(answer,{delay:0});await p.waitForFunction(value=>document.querySelector('#response')?.value===value,expected);await submitCurrentAnswer();}
  async function continueQuestion(){const next=p.locator('.feedback button.primary');await waitEnabled(next);await next.click();await p.locator('#response').waitFor();await saved();}
  try{
    await context.grantPermissions(['clipboard-read','clipboard-write'],{origin});
    await p.goto(origin);await button('Aprender vocales').waitFor();
    await p.screenshot({path:'output/playwright/study-direct-inicio.png',fullPage:true,animations:'disabled'});
    await button('Aprender vocales').click();await p.getByRole('heading',{name:'Las cinco vocales'}).waitFor();await button('Empezar práctica guiada').click();
    for(let pass=0;pass<2;pass++)for(let i=0;i<10;i++){
      const stimulus=(await p.locator('.stimulus').textContent())?.trim();const roman=({あ:'a',い:'i',う:'u',え:'e',お:'o'})[stimulus];
      check(!!roman,`Vocal ${pass?'independiente':'guiada'} ${i+1}: estímulo visible`);await answerQuestion(roman);
      if(i<9)await continueQuestion();else if(pass===0){const next=p.locator('.feedback button.primary');await waitEnabled(next);await next.click();await p.locator('.phase-line').getByText('Recuerda',{exact:false}).waitFor();await saved();}else{const next=p.locator('.feedback button.primary');await waitEnabled(next);await next.click();await p.getByRole('heading',{name:'Terminaste esta práctica'}).waitFor();await saved();}
    }
    await p.getByRole('heading',{name:'Terminaste esta práctica'}).waitFor();
    check(await button('Aplicar en palabras').isVisible(),'Finalizar vocales muestra la ruta inicial de escritura');
    await p.screenshot({path:'output/playwright/study-direct-vocales-complete.png',fullPage:true,animations:'disabled'});
    await button('Aplicar en palabras').click();await p.getByRole('heading',{name:'Palabras breves con kana'}).waitFor();await button('Empezar práctica guiada').click();
    const mode=p.getByRole('group',{name:'Modo de escritura'}),modeButton=name=>mode.getByRole('button',{name,exact:true});
    check(await modeButton('Hiragana').getAttribute('aria-pressed')==='true','La pregunta japonesa inicia en hiragana');
    const field=p.locator('#response');await field.focus();await p.keyboard.type('ie',{delay:0});await p.waitForFunction(()=>document.querySelector('#response')?.value==='いえ');
    await modeButton('Katakana').click();await saved();
    check(await field.inputValue()==='いえ','Cambiar a katakana no reescribe texto ya compuesto');
    await field.focus();await p.keyboard.press('Control+A');await p.keyboard.press('Backspace');await p.keyboard.type('ie',{delay:0});await p.waitForFunction(()=>document.querySelector('#response')?.value==='イエ');await saved();
    check(await modeButton('Katakana').getAttribute('aria-pressed')==='true'&&await field.inputValue()==='イエ','La conversión coincide con el modo katakana visible');
    await modeButton('Hiragana').click();await saved();await field.focus();await p.keyboard.press('Control+A');await p.keyboard.press('Backspace');await p.keyboard.type('ie',{delay:0});await p.waitForFunction(()=>document.querySelector('#response')?.value==='いえ');await saved();
    check(await field.inputValue()==='いえ','Volver a hiragana mantiene la conversión correspondiente');
    await p.evaluate(()=>{const field=document.querySelector('#response');field.dispatchEvent(new CompositionEvent('compositionstart',{bubbles:true,data:''}));field.dispatchEvent(new CompositionEvent('compositionend',{bubbles:true,data:''}));});
    await p.keyboard.press('Enter');await p.waitForTimeout(100);let snapshot=await read();
    check(!snapshot.session.feedback&&snapshot.events.length===20,'Enter de salida de composición sintética no envía la respuesta');
    await p.keyboard.press('Enter');await p.getByRole('heading',{name:'Correcto'}).waitFor();await saved();
    check(await p.locator('.feedback button.primary').evaluate(e=>e===document.activeElement),'El foco queda en la acción siguiente después del feedback');
    await p.keyboard.press('Enter');await p.locator('#response').waitFor();await saved();
    check(await field.evaluate(e=>e===document.activeElement),'Enter continúa y devuelve el foco al campo de respuesta');
    await p.keyboard.press('Shift+Tab');check(await modeButton('Letras latinas').evaluate(e=>e===document.activeElement),'Tab alcanza el grupo de modos desde el campo');await p.keyboard.press('Tab');check(await field.evaluate(e=>e===document.activeElement),'Tab devuelve el foco al campo');
    check(await modeButton('Hiragana').getAttribute('aria-pressed')==='true','La pregunta siguiente reinicia el modo al default explícito');
    await field.focus();await p.keyboard.type('nihon',{delay:0});await p.waitForFunction(()=>document.querySelector('#response')?.value==='にほn');await saved();
    snapshot=await read();check(snapshot.session.response==='にほn'&&snapshot.session.pendingLatin?.text==='n'&&snapshot.session.pendingLatin.start===2,'El romaji final n queda guardado como buffer validado');
    await p.screenshot({path:'output/playwright/study-direct-buffer-pending.png',fullPage:true,animations:'disabled'});
    await button('Pausar y volver al inicio').click();await button('Continuar').click();await p.locator('#response').waitFor();
    await button('Preferencias y datos').click();await p.getByRole('dialog',{name:'Preferencias y datos'}).waitFor();
    check(await p.locator('#response').inputValue()==='にほn','Abrir opciones no altera la respuesta pendiente');
    await p.getByRole('button',{name:'Cerrar opciones'}).click();check(await p.locator('#response').inputValue()==='にほn','Cerrar opciones devuelve el campo sin perder el texto');
    await p.reload();await button('Continuar').waitFor();await button('Continuar').click();await p.locator('#response').waitFor();await saved();
    check(await p.locator('#response').inputValue()==='にほn'&&await p.getByRole('group',{name:'Modo de escritura'}).getByRole('button',{name:'Hiragana'}).getAttribute('aria-pressed')==='true','La recarga restaura respuesta y modo con n pendiente');
    check(await p.locator('#response').evaluate(e=>e.selectionStart===e.value.length),'La respuesta restaurada enfoca el cursor al final para continuar escribiendo');
    await p.locator('#response').focus();await p.keyboard.type('a',{delay:0});await p.waitForFunction(()=>document.querySelector('#response')?.value==='にほな');await saved();
    snapshot=await read();check(snapshot.session.response==='にほな'&&!snapshot.session.pendingLatin,'La continuación tras recargar combina n+a sin perder estado ni finalizar antes');
    await button('Comprobar respuesta').click();await p.getByRole('heading',{name:'Revisa tu respuesta'}).waitFor();await saved();snapshot=await read();
    check(snapshot.events.at(-1)?.response==='にほな'&&snapshot.events.length===22,'El intento guarda exactamente el valor convertido una sola vez');
    await continueQuestion();await answerQuestion('ie','いえ');await continueQuestion();await answerQuestion('ao','あお');
    await p.locator('.feedback button.primary').click();await p.locator('.phase-line').getByText('Prueba independiente',{exact:false}).waitFor();await saved();
    for(const [i,answer] of ['ie','ao','ie','ao'].entries()){
      if(i>0)await continueQuestion();
      if(i===1||i===3){const pasted=i===1?'ao':'あお';await p.evaluate(async text=>navigator.clipboard.writeText(text),pasted);await field.focus();await p.keyboard.press('Control+V');await p.waitForFunction(()=>document.querySelector('#response')?.value==='あお');check(await field.inputValue()==='あお',i===1?'Pegado de romaji puro se convierte a kana':'Pegado japonés conserva el kana compuesto');await submitCurrentAnswer();}
      else await answerQuestion(answer,answer==='ie'?'いえ':'あお');
    }
    await p.locator('.feedback button.primary').click();await p.getByRole('heading',{name:'Terminaste esta práctica'}).waitFor();await saved();
    snapshot=await read();check(snapshot.events.length===28&&snapshot.session.phase==='complete','Las cuatro preguntas guiadas e independientes terminan sin autoavance y conservan 28 intentos del recorrido');
    check(await button('Volver a practicar').isVisible(),'El límite del piloto ofrece repetir la unidad terminada');
    for(const width of [320,390,1280]){await p.setViewportSize({width,height:844});const value=await metrics(`estudio ${width}`);check(value.scrollWidth<=value.clientWidth,`${width}: no hay desbordamiento horizontal al terminar el recorrido`);if(width===320)await p.screenshot({path:'output/playwright/study-direct-terminal-320.png',fullPage:true,animations:'disabled'});}

    const backupContext=await page.context().browser().newContext({viewport:{width:1280,height:900},locale:'es-PE'}),backupPage=await backupContext.newPage();backupPage.setDefaultTimeout(12000);
    await backupContext.grantPermissions(['clipboard-read','clipboard-write'],{origin});
    await backupPage.goto(origin);await backupPage.getByRole('button',{name:'Preferencias y datos'}).click();await backupPage.getByText('Respaldo y recuperación',{exact:true}).click();
    await backupPage.getByLabel('Restaurar respaldo JSON').setInputFiles('output/playwright/repaso-pausado-fixture.json');await backupPage.getByRole('dialog',{name:'Revisar restauración'}).waitFor();
    const priorDownload=backupPage.waitForEvent('download');await backupPage.getByRole('button',{name:'Confirmar restauración'}).click();await priorDownload;
    await backupPage.getByRole('dialog',{name:'Revisar restauración'}).waitFor({state:'hidden'});await backupPage.locator('.settings-status').getByText('Respaldo restaurado.',{exact:false}).waitFor();
    let migrated=await readFrom(backupPage);check(migrated.events.length===7&&migrated.session.response==='repaso sin enviar'&&migrated.session.inputMode==='latin'&&migrated.resume?.response.includes('texto aún sin enviar'),'La UI importa v1 con sesión pausada, modo aditivo y siete eventos intactos');
    const exportDownload=backupPage.waitForEvent('download');await backupPage.getByRole('button',{name:'Descargar respaldo'}).click();const downloaded=await exportDownload;await downloaded.saveAs('output/playwright/study-direct-migrated-v2.json');
    const stream=await downloaded.createReadStream(),chunks=[];for await(const chunk of stream)chunks.push(new Uint8Array(chunk));const size=chunks.reduce((total,chunk)=>total+chunk.length,0),bytes=new Uint8Array(size);let offset=0;for(const chunk of chunks){bytes.set(chunk,offset);offset+=chunk.length;}const v2=JSON.parse(new TextDecoder().decode(bytes));
    check(v2.version===2&&v2.payload.manifest.content.length===6&&v2.payload.snapshot.events.length===7,'La exportación de la sesión migrada es v2 estricta con seis unidades');
    await backupPage.getByLabel('Restaurar respaldo JSON').setInputFiles('output/playwright/study-direct-migrated-v2.json');await backupPage.getByRole('dialog',{name:'Revisar restauración'}).waitFor();
    const idempotentDownload=backupPage.waitForEvent('download');await backupPage.getByRole('button',{name:'Confirmar restauración'}).click();await idempotentDownload;
    await backupPage.getByRole('dialog',{name:'Revisar restauración'}).waitFor({state:'hidden'});migrated=await readFrom(backupPage);
    check(migrated.events.length===7&&migrated.events.map(e=>e.id).length===new Set(migrated.events.map(e=>e.id)).size,'Restaurar el v2 exportado mantiene historial idempotente sin intentos duplicados');
    await backupContext.close();
    await p.setViewportSize({width:1280,height:900});
    return {ok:true,origin,checks,observed,limitations:['La continuación IME se probó con eventos de teclado Playwright, no con un IME nativo del sistema.','No se ha acreditado zoom nativo; las mediciones son reflow por viewport.']};
  }catch(error){return {ok:false,origin,error:String(error),checks,observed,session:await read().then(x=>x?.session).catch(()=>null),headings:await p.locator('h1,h2,h3').allTextContents().catch(()=>[]),status:await p.locator('p.status').textContent().catch(()=>null)};}
  finally{await context.close();}
}
