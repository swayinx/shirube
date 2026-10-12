async page => {
  const origin=new URL(page.url()).origin,browser=page.context().browser(),checks=[],observed=[];
  const check=(ok,name)=>{if(!ok)throw new Error(name);checks.push(name);};
  const read=target=>target.evaluate(()=>new Promise((resolve,reject)=>{const r=indexedDB.open('shirube-local-p1',1);r.onerror=()=>reject(r.error);r.onsuccess=()=>{const db=r.result,g=db.transaction('state').objectStore('state').get('pilot');g.onsuccess=()=>{resolve(g.result);db.close();};g.onerror=()=>{reject(g.error);db.close();};};}));
  const seed=(target,unitId,phase,index=0,response='')=>target.evaluate(async data=>{const [{freshSession},{load,save}]=await Promise.all([import('/src/learning/engine.ts'),import('/src/learning/store.ts')]);const current=await load(),session={...freshSession(data.unitId),phase:data.phase,index:data.index,response:data.response};return save({...current,session,resume:null},current.revision);},{unitId,phase,index,response});
  const saved=target=>target.locator('p.status').getByText('Guardado en este navegador.',{exact:true}).waitFor({timeout:15000});
  const box=target=>target.evaluate(()=>{const field=document.querySelector('#response'),r=field?.getBoundingClientRect();return {viewport:{width:innerWidth,height:innerHeight},clientWidth:document.documentElement.clientWidth,scrollWidth:document.documentElement.scrollWidth,phase:document.querySelector('.phase-line')?.innerText??null,prompt:document.querySelector('#prompt')?.innerText??null,textarea:r?{x:r.x,y:r.y,width:r.width,height:r.height,styleHeight:field.style.height,rows:field.getAttribute('rows'),scrollHeight:field.scrollHeight,clientHeight:field.clientHeight,offsetHeight:field.offsetHeight}:null,mode:document.querySelector('[role="group"][aria-label="Modo de escritura"]')?.outerHTML??null};});
  const create=async(viewport)=>{const context=await browser.newContext({viewport,locale:'es-PE'}),target=await context.newPage();target.setDefaultTimeout(12000);await context.grantPermissions(['clipboard-read','clipboard-write'],{origin});await target.goto(origin);await saved(target);return {context,page:target};};
  const contexts=[];
  try{
    const guided=await create({width:1280,height:900});contexts.push(guided.context);const p=guided.page;
    await seed(p,'p1.kana-palabras','guided',0);await p.reload();await saved(p);await p.getByRole('button',{name:'Continuar',exact:true}).click();await p.locator('#response').waitFor();
    const group=p.getByRole('group',{name:'Modo de escritura'}),field=p.locator('#response'),example=p.locator('.guided-copy-example');
    check((await p.locator('.phase-line').innerText()).startsWith('Copia con ejemplo'),'La fase guiada dice explícitamente que se copia con ejemplo');
    check((await p.locator('#prompt').innerText()).includes('casa')&&!/いえ|あお/u.test(await p.locator('#prompt').innerText()),'La consigna pide escribir casa sin revelar la respuesta');
    check(await example.getByText('いえ',{exact:true}).isVisible()&&await example.getByText('casa',{exact:true}).isVisible()&&!/あお|azul/u.test(await example.innerText()),'El apoyo muestra un solo ejemplo pertinente a la pregunta');
    check(await field.inputValue()===''&&!await read(p).then(s=>s.session.helped),'El ejemplo guiado no prellena la respuesta ni altera el estado de ayuda');
    check(await group.getByRole('button').count()===3,'El modo japonés ofrece tres botones de símbolos');
    for(const [name,symbol] of [['Hiragana','あ'],['Katakana','ア'],['Letras latinas','A']])check(await group.getByRole('button',{name,exact:true}).innerText()===symbol,'El botón '+name+' muestra solo el símbolo '+symbol);
    check(await group.getByRole('button',{name:'Hiragana'}).getAttribute('aria-pressed')==='true','Hiragana es el modo seleccionado por defecto');
    check(await group.getAttribute('aria-label')==='Modo de escritura','El grupo de símbolos tiene nombre accesible');
    check(await p.locator('.phase-line').evaluate(e=>getComputedStyle(e).fontSize)==='15px','La fase tiene jerarquía legible de 15 px');
    observed.push({view:'Guiada antes de escribir',...await box(p),example:await example.innerText()});
    await p.screenshot({path:'output/playwright/response-compact/guided-example-1280.png',fullPage:true,animations:'disabled'});
    const disabledSubmit=p.getByRole('button',{name:'Comprobar respuesta',exact:true}),disabledStyle=()=>disabledSubmit.evaluate(e=>{const s=getComputedStyle(e);return {background:s.backgroundColor,color:s.color,textDecoration:s.textDecorationLine};}),beforeHover=await disabledStyle();await disabledSubmit.hover();const afterHover=await disabledStyle();
    check(JSON.stringify(beforeHover)===JSON.stringify(afterHover)&&afterHover.textDecoration==='none','El hover conserva el estado visual de Comprobar deshabilitado');await p.mouse.move(1100,820);
    await p.setViewportSize({width:320,height:844});const guided320=await box(p);observed.push({view:'Guiada breve 320x844',...guided320});check(guided320.scrollWidth<=guided320.clientWidth,'La pregunta guiada breve no desborda horizontalmente a 320');await p.screenshot({path:'output/playwright/response-compact/guided-example-320.png',fullPage:true,animations:'disabled'});await p.setViewportSize({width:1280,height:900});
    const shortBox=await box(p);check(shortBox.textarea?.rows==='1'&&shortBox.textarea.height>=44&&shortBox.textarea.height<=52,'La respuesta breve inicia en un campo compacto de una fila');
    await field.focus();await p.keyboard.press('Shift+Tab');check(await group.getByRole('button',{name:'Letras latinas'}).evaluate(e=>e===document.activeElement),'Tab alcanza los botones de modo desde el campo');
    await p.keyboard.press('Shift+Tab');check(await group.getByRole('button',{name:'Katakana'}).evaluate(e=>e===document.activeElement),'Tab recorre el grupo hasta Katakana');
    await p.keyboard.press('Space');await p.waitForFunction(()=>document.querySelector('[role="group"][aria-label="Modo de escritura"] button[aria-label="Katakana"]')?.getAttribute('aria-pressed')==='true');await saved(p);check(await group.getByRole('button',{name:'Katakana'}).getAttribute('aria-pressed')==='true','Espacio activa Katakana desde el teclado');
    await group.getByRole('button',{name:'Hiragana'}).focus();await p.keyboard.press('Enter');await p.waitForFunction(()=>document.querySelector('[role="group"][aria-label="Modo de escritura"] button[aria-label="Hiragana"]')?.getAttribute('aria-pressed')==='true');await saved(p);check(await group.getByRole('button',{name:'Hiragana'}).getAttribute('aria-pressed')==='true','Enter activa Hiragana desde el teclado');
    check(await field.inputValue()==='','Cambiar modo sin texto no crea contenido');await group.getByRole('button',{name:'Hiragana'}).click();
    await field.focus();await p.keyboard.type('ie',{delay:0});await p.waitForFunction(()=>document.querySelector('#response')?.value==='いえ');await saved(p);
    await group.getByRole('button',{name:'Katakana'}).click();check(await field.inputValue()==='いえ','Cambiar modo no reescribe la respuesta ya convertida');await group.getByRole('button',{name:'Hiragana'}).click();
    check(await field.inputValue()==='いえ','Volver a Hiragana tampoco reescribe texto existente');
    await field.press('Enter');await p.getByRole('heading',{name:'Correcto',exact:true}).waitFor();await saved(p);
    const guidedState=await read(p),guidedAttempt=guidedState.events.at(-1);
    check(guidedState.events.length===1&&guidedAttempt.response==='いえ'&&guidedAttempt.assisted===true&&!guidedAttempt.independent,'Una respuesta guiada conserva su clasificación asistida del motor');
    await p.screenshot({path:'output/playwright/response-compact/guided-feedback-1280.png',fullPage:true,animations:'disabled'});
    await p.locator('.feedback button.primary').click();await p.locator('#response').waitFor();await saved(p);
    check((await p.locator('.phase-line').innerText()).startsWith('Copia con ejemplo')&&await p.locator('.guided-copy-example').getByText('あお',{exact:true}).isVisible()&&!/いえ|casa/u.test(await p.locator('.guided-copy-example').innerText()),'El siguiente ejemplo guiado corresponde solo a azul');
    let guidedCount=1;
    while((await read(p)).session.phase==='guided'){
      const state=await read(p),fieldNow=p.locator('#response'),exampleText=await p.locator('.guided-copy-example').innerText(),answer=exampleText.includes('いえ')?'ie':'ao',expected=answer==='ie'?'いえ':'あお';
      check(!/いえ|あお/u.test(await p.locator('#prompt').innerText()),`La consigna guiada ${guidedCount+1} no revela la palabra`);
      await fieldNow.focus();await p.keyboard.type(answer,{delay:0});await p.waitForFunction(value=>document.querySelector('#response')?.value===value,expected);await saved(p);await fieldNow.press('Enter');await p.getByRole('heading',{name:'Correcto',exact:true}).waitFor();await saved(p);
      const after=await read(p);guidedCount++;
      check(after.events.length===guidedCount&&after.events.at(-1).response===expected&&after.events.at(-1).assisted===true,`El envío guiado ${guidedCount}/4 guarda ${expected} como asistido, sin alterar intentos anteriores`);
      await p.locator('.feedback button.primary').click();
      if(guidedCount<4){await p.locator('#response').waitFor();await saved(p);}
      else await p.getByRole('button',{name:/Continuar|Estudiar|Practicar/}).first().waitFor();
    }
    await saved(p);check(guidedCount===4&&(await p.locator('.phase-line').innerText()).startsWith('Escribe de memoria'),'Tras los cuatro envíos guiados el flujo pasa a recuerdo independiente');
    check(await p.locator('.guided-copy-example,.presentation-card,.help').count()===0&&!/いえ|あお/u.test(await p.locator('#prompt').innerText()),'La transición a independiente oculta fichas y mantiene la consigna sin respuestas');
    await p.screenshot({path:'output/playwright/response-compact/independent-after-guided-1280.png',fullPage:true,animations:'disabled'});

    const recall=await create({width:1280,height:900});contexts.push(recall.context);const r=recall.page;
    await seed(r,'p1.kana-palabras','independent',0);await r.reload();await saved(r);await r.getByRole('button',{name:'Continuar',exact:true}).click();await r.locator('#response').waitFor();
    check((await r.locator('.phase-line').innerText()).startsWith('Escribe de memoria'),'La fase independiente aclara que se escribe de memoria');
    check(await r.locator('.guided-copy-example,.presentation-card').count()===0&&await r.locator('.help').count()===0,'Recuerdo independiente no muestra ejemplos ni respuestas en la página');
    check(await r.locator('#response').inputValue()===''&&!/いえ|あお/u.test(await r.locator('#prompt').innerText()),'La respuesta y consigna independiente no revelan los modelos');
    await r.locator('.study-details summary').click();
    check(!/いえ|casa|あお|azul/u.test(await r.locator('.study-details').innerText())&&!await read(r).then(s=>s.session.helped),'Abrir referencias no filtra modelos ni registra ayuda');
    await r.locator('.study-topline button').click();await r.getByRole('button',{name:'Continuar',exact:true}).waitFor();
    await r.getByText('Contexto del temario',{exact:true}).click();
    check(!/いえ|casa|あお|azul/u.test(await r.locator('.continue-card').innerText()),'Inicio no revela las respuestas en su contexto editorial');
    await r.getByRole('button',{name:'Continuar',exact:true}).click();await r.locator('#response').waitFor();await r.locator('.study-details summary').click();
    await r.getByRole('button',{name:'Consultar ayuda',exact:true}).click();await r.getByRole('heading',{name:'Ayuda consultada'}).waitFor();await saved(r);
    check(await r.locator('.help').innerText().then(text=>text.includes('いえ')&&text.includes('あお'))&&await read(r).then(s=>s.session.helped),'Consultar ayuda revela soporte tras registrar la acción');
    await r.locator('#response').focus();await r.keyboard.type('ie',{delay:0});await r.waitForFunction(()=>document.querySelector('#response')?.value==='いえ');await saved(r);await r.locator('#response').press('Enter');await r.getByRole('heading',{name:'Correcto',exact:true}).waitFor();await saved(r);
    const helpedAttempt=(await read(r)).events.at(-1);check(helpedAttempt.response==='いえ'&&helpedAttempt.assisted===true&&!helpedAttempt.independent,'La respuesta tras consultar ayuda se guarda como asistida, no independiente');

    const long=await create({width:1280,height:900});contexts.push(long.context);const l=long.page;
    const longText=Array.from({length:12},(_,i)=>`${'水を二つお願いします。'.repeat(5)}${i+1}`).join('\n');
    await seed(l,'p1.pedido','guided',0);await l.reload();await saved(l);await l.getByRole('button',{name:'Continuar',exact:true}).click();await l.locator('#response').waitFor();
    check(await l.locator('#response').getAttribute('rows')==='3','La pregunta extensa usa tres filas mediante metadato explícito');
    observed.push({view:'Respuesta larga vacía 1280',...await box(l)});await l.screenshot({path:'output/playwright/response-compact/long-empty-1280.png',fullPage:true,animations:'disabled'});
    await l.evaluate(text=>navigator.clipboard.writeText(text),longText);await l.locator('#response').focus();await l.keyboard.press('Control+V');await l.waitForFunction(text=>document.querySelector('#response')?.value===text,longText);await saved(l);
    const filled1280=await box(l);observed.push({view:'Texto pegado 1280',...filled1280});check(filled1280.textarea.height>90&&filled1280.textarea.scrollHeight<=filled1280.textarea.clientHeight,'El pegado multilínea expande el campo sin scroll interno a 1280');
    await l.screenshot({path:'output/playwright/response-compact/long-pasted-1280.png',fullPage:true,animations:'disabled'});
    await l.reload();await saved(l);await l.getByRole('button',{name:'Continuar',exact:true}).click();await l.locator('#response').waitFor();
    check(await l.locator('#response').inputValue()===longText,'La respuesta pegada se restaura exactamente');
    let narrowFieldHeight=0;
    for(const [width,height,label] of [[320,844,'320x844'],[640,450,'640x450 reflow 200% simulado']]){
      await l.setViewportSize({width,height});await l.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve))));const m=await box(l);observed.push({view:label,...m});
      check(m.scrollWidth<=m.clientWidth,`${label}: sin desborde horizontal`);
      check(m.textarea.scrollHeight<=m.textarea.clientHeight,`${label}: respuesta restaurada cabe en el campo tras resize sin scroll interno`);
      if(width===320){narrowFieldHeight=m.textarea.height;check(narrowFieldHeight>filled1280.textarea.height,'El campo restaurado crece al estrecharse el viewport y envolver líneas más largas');}
      else check(m.textarea.height<narrowFieldHeight,'El campo restaurado recalcula su alto al ampliar el viewport sin cambiar el texto');
      if(width===320)await l.screenshot({path:'output/playwright/response-compact/long-restored-320.png',fullPage:true,animations:'disabled'});
      else await l.screenshot({path:'output/playwright/response-compact/long-restored-640x450.png',fullPage:true,animations:'disabled'});
      const fieldAfterResize=l.locator('#response');await fieldAfterResize.focus();await l.keyboard.press('Control+End');
      check(await fieldAfterResize.evaluate(e=>e.selectionStart===e.value.length),'El cursor puede llegar al final tras '+label);
      const submit=l.getByRole('button',{name:'Comprobar respuesta',exact:true});await submit.scrollIntoViewIfNeeded();check(await submit.isVisible(),`${label}: Comprobar sigue alcanzable con scroll vertical`);
    }
    return {ok:true,checks,observed,limitations:['El campo largo se probó con texto japonés controlado pegado/restaurado; no fue IME nativo.','640×450 simula reflow estrecho equivalente a 200%; no es zoom nativo.','La fase guiada ya se clasifica como asistida por el motor; esta comprobación confirma esa clasificación sin reescribir intentos existentes.']};
  }catch(error){return {ok:false,error:String(error),checks,observed};}
  finally{for(const context of contexts)await context.close();}
}
