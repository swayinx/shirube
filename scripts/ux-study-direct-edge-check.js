async page => {
  const origin=new URL(page.url()).origin, browser=page.context().browser(), checks=[], observed=[];
  const check=(ok,name)=>{if(!ok)throw new Error(name);checks.push(name);};
  const readFrom=target=>target.evaluate(()=>new Promise((resolve,reject)=>{const request=indexedDB.open('shirube-local-p1',1);request.onerror=()=>reject(request.error);request.onsuccess=()=>{const db=request.result,read=db.transaction('state').objectStore('state').get('pilot');read.onsuccess=()=>{resolve(read.result);db.close();};read.onerror=()=>{reject(read.error);db.close();};};}));
  const writeSession=(target,phase='guided')=>target.evaluate(phase=>new Promise((resolve,reject)=>{const request=indexedDB.open('shirube-local-p1',1);request.onerror=()=>reject(request.error);request.onsuccess=()=>{const db=request.result,tx=db.transaction('state','readwrite'),store=tx.objectStore('state'),get=store.get('pilot');get.onsuccess=()=>{const s=get.result;s.session={...s.session,unitId:'p1.kana-palabras',phase,index:0,response:'',inputMode:undefined,pendingLatin:undefined,helped:false,played:false,feedback:null,reviewQuestionId:null};s.resume=null;store.put(s,'pilot');};tx.oncomplete=()=>{db.close();resolve();};tx.onabort=tx.onerror=()=>{db.close();reject(tx.error);};};}),phase);
  const waitSaved=target=>target.locator('p.status').getByText('Guardado en este navegador.',{exact:true}).waitFor({timeout:15000});
  const pageMeasure=(target,label)=>target.evaluate(label=>{const rect=selector=>{const e=document.querySelector(selector);if(!e)return null;const r=e.getBoundingClientRect();return {top:r.top,bottom:r.bottom,left:r.left,right:r.right,width:r.width,height:r.height};};return {label,viewport:{width:innerWidth,height:innerHeight},clientWidth:document.documentElement.clientWidth,scrollWidth:document.documentElement.scrollWidth,scrollHeight:document.documentElement.scrollHeight,scrollY,response:rect('#response'),help:rect('.study-page .help'),actions:rect('.study-page .actions'),feedback:rect('.study-page .feedback'),continue:rect('.study-page .feedback button')};},label);
  let delayedContext,longContext;
  try {
    delayedContext=await browser.newContext({viewport:{width:1280,height:900},locale:'es-PE'});
    await delayedContext.addInitScript(()=>{
      let delayed=0;const descriptor=Object.getOwnPropertyDescriptor(IDBTransaction.prototype,'oncomplete');
      if(!descriptor?.configurable||!descriptor.set||!descriptor.get){window.__delayedAckShim=false;return;}
      Object.defineProperty(IDBTransaction.prototype,'oncomplete',{configurable:true,enumerable:descriptor.enumerable,get(){return descriptor.get.call(this);},set(handler){
        if(typeof handler==='function'&&this.mode==='readwrite'){
          const tx=this,id=++delayed;window.__delayedAckCount=id;window.__delayedAckDelivered??=[];
          descriptor.set.call(this,event=>setTimeout(()=>{window.__delayedAckDelivered.push(id);handler.call(tx,event);},100));
        }else descriptor.set.call(this,handler);
      }});window.__delayedAckShim=true;
    });
    const delayed=await delayedContext.newPage();delayed.setDefaultTimeout(15000);await delayed.goto(origin);
    await waitSaved(delayed);check(await delayed.evaluate(()=>window.__delayedAckShim===true),'Shim aislado instalado en el perfil demorado');
    await writeSession(delayed);await delayed.reload();await delayed.getByRole('button',{name:'Continuar',exact:true}).click();
    const field=delayed.locator('#response'),mode=delayed.getByRole('group',{name:'Modo de escritura'}),modeButton=name=>mode.getByRole('button',{name,exact:true}),selectedMode=()=>mode.locator('button[aria-pressed="true"]').getAttribute('aria-label');await field.waitFor();
    await field.focus();const ackBeforeN=await delayed.evaluate(()=>window.__delayedAckCount??0);
    await delayed.keyboard.type('n',{delay:0});await delayed.waitForFunction(()=>document.querySelector('#response')?.value==='n');
    await modeButton('Letras latinas').click();const modeDuringQueue=[await selectedMode()];
    await modeButton('Hiragana').click();modeDuringQueue.push(await selectedMode());
    await delayed.waitForFunction(before=>window.__delayedAckCount>before,ackBeforeN);
    const staleResponseAck=await delayed.evaluate(()=>window.__delayedAckCount);
    await delayed.waitForFunction(id=>window.__delayedAckDelivered?.includes(id),staleResponseAck);
    await delayed.waitForFunction(id=>window.__delayedAckCount>id,staleResponseAck);
    const firstModeAck=staleResponseAck+1;
    check(!await delayed.evaluate(id=>window.__delayedAckDelivered?.includes(id),firstModeAck),'La respuesta n recibió su ACK mientras los ACK de modo siguen en cola');
    await field.focus();await delayed.keyboard.type('a',{delay:0});await delayed.waitForFunction(()=>document.querySelector('#response')?.value==='nあ');
    const afterModes={response:await field.inputValue(),modes:modeDuringQueue,status:await delayed.locator('p.status').textContent()};check(afterModes.response==='nあ'&&modeDuringQueue.join(',')==='Letras latinas,Hiragana',`El ACK viejo de n no restaura su buffer tras Hiragana→Latinas→Hiragana: ${JSON.stringify(afterModes)}`);
    check(await delayed.locator('p.status').textContent()==='Guardando…','Hay ACKs readwrite demorados pendientes antes de Enter');
    const beforeEnter=await readFrom(delayed);check(beforeEnter.events.length===0,'Aún no se creó intento antes de Enter');
    await field.press('Enter');await delayed.getByRole('heading',{name:/Correcto|Revisa tu respuesta|Necesita revisión|No lo sé/}).waitFor();await waitSaved(delayed);
    const afterEnter=await readFrom(delayed);
    check(afterEnter.events.length===1&&afterEnter.events[0].response==='nあ','Enter antes del ACK guarda exactamente un intento con el texto literal y sin duplicarlo');
    check(afterEnter.session.response==='nあ'&&afterEnter.session.inputMode==='hiragana'&&!afterEnter.session.pendingLatin,'La última selección Hiragana y la respuesta quedan confirmadas sin reactivar buffer obsoleto');
    check(await delayed.evaluate(()=>window.__delayedAckCount>=5),'El perfil aplicó ACK de 100 ms a varias transacciones readwrite');
    const delayedResult={attemptCount:afterEnter.events.length,response:afterEnter.events[0].response,outcome:afterEnter.events[0].outcome,inputMode:afterEnter.session.inputMode,pendingLatin:afterEnter.session.pendingLatin,delayedReadwriteAcks:await delayed.evaluate(()=>window.__delayedAckCount),staleResponseAck,firstModeAck,staleAckDeliveredBeforeModeAck:await delayed.evaluate(([responseId,modeId])=>window.__delayedAckDelivered.indexOf(responseId)<window.__delayedAckDelivered.indexOf(modeId),[staleResponseAck,firstModeAck]),modeVisibleDuringPending:modeDuringQueue,modeAfterAck:afterEnter.session.inputMode};
    await delayed.locator('.feedback button.primary').click();await delayed.locator('#response').waitFor();await waitSaved(delayed);
    const nextField=delayed.locator('#response'),nextMode=delayed.getByRole('group',{name:'Modo de escritura'}),nextModeButton=name=>nextMode.getByRole('button',{name,exact:true});await nextField.focus();await delayed.keyboard.type('a',{delay:0});await delayed.waitForFunction(()=>document.querySelector('#response')?.value==='あ');
    await nextModeButton('Katakana').click();await nextModeButton('Letras latinas').click();await nextModeButton('Hiragana').click();
    await nextField.focus();await delayed.keyboard.type('mizu',{delay:0});await delayed.waitForFunction(()=>document.querySelector('#response')?.value==='あみず');
    await waitSaved(delayed);const latestModeSnapshot=await readFrom(delayed);
    check(await nextModeButton('Hiragana').getAttribute('aria-pressed')==='true'&&latestModeSnapshot.session.response==='あみず'&&latestModeSnapshot.events.length===1,'Las selecciones rápidas no pierden la última Hiragana; la escritura posterior convierte mizu según el modo visible');
    await delayedContext.close();delayedContext=undefined;

    longContext=await browser.newContext({viewport:{width:320,height:844},locale:'es-PE'});const longPage=await longContext.newPage();longPage.setDefaultTimeout(15000);
    await longPage.goto(origin);await waitSaved(longPage);await writeSession(longPage,'independent');await longPage.reload();await longPage.getByRole('button',{name:'Continuar',exact:true}).click();
    const longField=longPage.locator('#response');await longField.waitFor();
    const longText=Array.from({length:18},()=> 'にほんごの練習です。').join('\n');
    await longField.fill(longText);await waitSaved(longPage);await longField.focus();await longPage.keyboard.press('Control+End');
    let longMetrics=await pageMeasure(longPage,'320x844 long response');observed.push(longMetrics);
    check(longMetrics.scrollWidth<=longMetrics.clientWidth,'320: una respuesta larga no provoca desborde horizontal');
    check(await longField.inputValue()===longText&&await longField.evaluate(e=>e.selectionStart===e.value.length),'320: teclado y respuesta larga conservan saltos y llegan al final');
    check(await longField.evaluate(e=>e.scrollHeight<=e.clientHeight&&e.scrollTop===0),'320: el campo crece hasta mostrar el texto completo sin scroll interno ni recorte');
    await longPage.reload();await longPage.getByRole('button',{name:'Continuar',exact:true}).click();await longPage.locator('#response').waitFor();
    check(await longPage.locator('#response').inputValue()===longText,'La recarga restaura exactamente la respuesta larga multilínea');
    const longReload=longPage.locator('#response');await longReload.focus();await longPage.keyboard.press('Control+End');
    await longPage.getByRole('button',{name:'Consultar ayuda',exact:true}).click();await longPage.getByRole('heading',{name:'Ayuda consultada'}).waitFor();
    let helpMetrics=await pageMeasure(longPage,'320x844 help');observed.push(helpMetrics);
    check(await longPage.getByRole('button',{name:'Comprobar respuesta',exact:true}).isVisible(),'320: Comprobar sigue disponible después de la ayuda');
    await longPage.setViewportSize({width:640,height:450});
    let scaledMetrics=await pageMeasure(longPage,'640x450 reflow simulation of 200%');observed.push(scaledMetrics);
    check(scaledMetrics.scrollWidth<=scaledMetrics.clientWidth,'640x450: simulación de reflow al 200% sin desborde horizontal');
    const checkButton=longPage.getByRole('button',{name:'Comprobar respuesta',exact:true});await checkButton.scrollIntoViewIfNeeded();
    check(await checkButton.isVisible(),'640x450: Comprobar se puede alcanzar con scroll');
    await checkButton.click();await longPage.getByRole('heading',{name:/Correcto|Revisa tu respuesta|Necesita revisión|No lo sé/}).waitFor();await waitSaved(longPage);
    const continueButton=longPage.locator('.feedback button.primary');await continueButton.scrollIntoViewIfNeeded();
    let feedbackMetrics=await pageMeasure(longPage,'640x450 feedback');observed.push(feedbackMetrics);
    check(await continueButton.isVisible()&&feedbackMetrics.continue.top>=0&&feedbackMetrics.continue.bottom<=450,'640x450: feedback y Continuar son alcanzables y no se recortan');
    check(feedbackMetrics.scrollWidth<=feedbackMetrics.clientWidth,'El feedback largo no crea desborde horizontal');
    const longSnapshot=await readFrom(longPage);
    const longResult={responseCodeUnits:longText.length,lines:longText.split('\n').length,restoredExactly:longSnapshot.session.response===longText,phase:longSnapshot.session.phase,scrollMetrics:observed.slice(-4)};
    return {ok:true,checks,observed,delayedAck:delayedResult,longContent:longResult,limitations:['El caso 640×450 simula reflow equivalente a 200% por dimensiones del viewport; no es zoom nativo.','El texto japonés extenso se insertó en un textarea controlado; no es entrada por IME nativo.']};
  }catch(error){return {ok:false,error:String(error),checks,observed};}
  finally{if(delayedContext)await delayedContext.close();if(longContext)await longContext.close();}
}
