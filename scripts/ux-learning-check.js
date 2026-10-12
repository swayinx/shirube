async page => {
  // Fixtures explícitas en otro contexto. No son historial ni logros del usuario.
  const context=await page.context().browser().newContext({viewport:{width:1280,height:900},locale:'es-PE'});
  const p=await context.newPage();p.setDefaultTimeout(10000);
  const checks=[],errors=[];
  p.on('pageerror',e=>errors.push(String(e)));
  const check=(ok,name)=>{if(!ok)throw new Error(name);checks.push(name);};
  const button=name=>p.getByRole('button',{name:name==='Repasos'?/^Repasos(?:\s*\d+)?$/:name,exact:true});
  const nav=name=>button(name).click();
  const read=()=>p.evaluate(async()=>{const {load}=await import('/src/learning/store.ts');return load();});
  const saved=source=>p.waitForFunction(async source=>{const {load}=await import('/src/learning/store.ts');return new Function('s',source)(await load());},source);
  const focused=locator=>locator.evaluate(e=>e===document.activeElement);
  async function tabTo(locator) {for(let i=0;i<60;i++){if(await focused(locator))return;await p.keyboard.press('Tab');}throw new Error('Control no alcanzable por Tab');}
  async function activate(locator) {await tabTo(locator);await p.keyboard.press('Enter');}
  const noOverflow=()=>p.evaluate(()=>document.documentElement.scrollWidth<=document.documentElement.clientWidth);
  const answer=p.getByRole('textbox',{name:'Tu respuesta escrita'});
  const kana=p.locator('.review-item[data-objective="lectura.kana.う"] button');
  const options=p.getByRole('dialog',{name:'Preferencias y datos'});
  try {
    await p.goto('http://127.0.0.1:5173/');await button('Abrir mi bloque').waitFor();
    await nav('Repasos');await p.getByRole('heading',{name:'Repasos',exact:true}).waitFor();
    check(await focused(p.locator('h1'))&&await p.getByText('No hay repasos pendientes ahora',{exact:true}).isVisible(),'Repasos vacío con foco en el título y explicación');
    check(await button('Continuar mi bloque').isVisible()&&await button('Explorar el curso').isVisible(),'Estado vacío ofrece continuar y explorar');
    await nav('Mi aprendizaje');await p.getByRole('heading',{name:'Tu cuaderno aún no tiene intentos'}).waitFor();
    check((await read()).events.length===0&&await focused(p.locator('h1')),'Mi aprendizaje vacío no inventa evidencia y enfoca el título');
    await activate(button('Continuar mi bloque'));await button('Empezar práctica guiada').waitFor();
    check(await focused(p.locator('h1')),'Continuar desde evidencia vacía vuelve al bloque por teclado');
    const fixture=await p.evaluate(async()=>{
      const {freshSession,makeAttempt}=await import('/src/learning/engine.ts');
      const store=await import('/src/learning/store.ts');
      let s=await store.load();s={...s,events:[]};
      const base=Date.now()-60000;
      const add=(id,response,offset,patch={},unknown=false)=>{
        s.session={...freshSession(),phase:'independent',played:true,...patch};
        s.events.push(makeAttempt(s,id,response,unknown,new Date(base+offset)));
      };
      add('kana.0.2','x',-3600000);
      add('kana.1.2','u',-3500000); // Corrección inmediata: no mueve memoria.
      add('lex.lectura.1','みず',-3000000);
      add('pedido.te.1','ご注文をお願いします',-2500000); // Variante no dictaminada.
      add('escucha.a.1','dos tés',-2000000,{phase:'guided',helped:true});
      add('aviso.tramite.1','',-1500000,{},true); // Unknown independiente: due inmediato v1.
      add('kana.0.2','u',-172800000); // Retroceso de reloj conservado, no memoria.
      s.session={...freshSession('p1.pedido'),phase:'guided',index:1,response:'水を二つお願いします。\ntexto aún sin enviar',helped:true};
      s.resume=null;
      return store.save(s,s.revision);
    });
    await p.reload();await button('Continuar mi bloque').waitFor();
    const original=JSON.stringify(fixture.session),initialEvents=JSON.stringify(fixture.events);
    await nav('Repasos');await kana.waitFor();
    check(await p.locator('[aria-labelledby="due-title"] .review-item').count()===2&&await p.locator('[aria-labelledby="upcoming-title"] .review-item').count()===1,'Dos pendientes y un próximo derivados de la política existente');
    check(await p.locator('.learning-details:not([open])').count()===1,'Política técnica secundaria, cerrada inicialmente');
    const times=await p.locator('.review-date time').evaluateAll(es=>es.map(e=>e.dateTime));
    const memory=await p.evaluate(async()=>{const {memoryFrom}=await import('/src/learning/engine.ts');const {load}=await import('/src/learning/store.ts');return memoryFrom((await load()).events);});
    check(JSON.stringify([...times].sort())===JSON.stringify(memory.map(m=>m.due).sort()),'Fechas visibles corresponden exactamente a memoria, no a fechas inventadas');
    await p.screenshot({path:'output/playwright/cuaderno-repasos-desktop.png',fullPage:true,animations:'disabled'});
    await activate(kana);await saved('return !!s.session.reviewQuestionId');await answer.waitFor();
    check(JSON.stringify((await read()).resume)===original&&await focused(answer),'Inicio de repaso guarda bloque exacto y enfoca respuesta');
    await p.keyboard.insertText('repaso sin enviar');await saved("return s.session.response==='repaso sin enviar'");
    await nav('Pausar y volver al inicio');await button('Continuar mi repaso').waitFor();
    await p.reload();await button('Continuar mi repaso').waitFor();
    await nav('Repasos');await button('Continuar mi repaso').waitFor();
    check(await p.locator('.review-item button:enabled').count()===0,'Repaso activo no puede ser reemplazado accidentalmente por otro');
    check(JSON.stringify((await read()).resume)===original&&(await read()).session.response==='repaso sin enviar','Pausa y recarga conservan repaso y bloque previo');
    const backup=await p.evaluate(async()=>{const {exportBackup}=await import('/src/learning/backup.ts');const {load}=await import('/src/learning/store.ts');return exportBackup(await load());});
    await nav('Preferencias y datos');await options.locator('summary').click();
    const exported=p.waitForEvent('download');await nav('Descargar respaldo');await (await exported).saveAs('output/playwright/repaso-pausado-fixture.json');
    await p.keyboard.press('Escape');
    await activate(button('Volver a mi bloque'));await saved('return s.session.reviewQuestionId===null&&s.resume===null');await answer.waitFor();
    check(JSON.stringify((await read()).session)===original&&JSON.stringify((await read()).events)===initialEvents,'Retorno de repaso sin enviar conserva bloque exacto y no crea intentos');
    check(await answer.inputValue()===fixture.session.response&&await focused(answer),'Retorno restaura respuesta multilínea, ayudas y foco');
    // Restaurar el repaso exportado reutiliza el diálogo existente y conserva ambos estados.
    await nav('Preferencias y datos');
    await p.getByLabel('Restaurar respaldo JSON').setInputFiles({name:'repaso-fixture.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify(backup))});
    await p.getByRole('dialog',{name:'Revisar restauración'}).waitFor();
    const previous=p.waitForEvent('download');await nav('Confirmar restauración');await previous;
    await p.getByRole('dialog',{name:'Revisar restauración'}).waitFor({state:'hidden'});await saved('return !!s.session.reviewQuestionId');
    await p.keyboard.press('Escape');await nav('Repasos');
    check(JSON.stringify((await read()).resume)===original&&(await read()).session.response==='repaso sin enviar','Restauración recupera repaso y bloque pausado sin duplicar eventos');
    await nav('Continuar mi repaso');await answer.waitFor();await answer.fill('u');await saved("return s.session.response==='u'");
    await activate(button('Comprobar respuesta'));await button('Volver al bloque pausado').waitFor();
    const answered=await read(),event=answered.events.at(-1);
    check(answered.events.length===fixture.events.length+1&&event.mode==='review'&&event.independent&&event.outcome==='correct','Repaso registra un único intento independiente con resultado acotado');
    check(await focused(button('Volver al bloque pausado')),'Feedback enfoca retorno al bloque');
    await p.reload();await button('Continuar mi repaso').waitFor();await nav('Continuar mi repaso');await button('Volver al bloque pausado').waitFor();
    await activate(button('Volver al bloque pausado'));await saved('return s.resume===null');await answer.waitFor();
    check(JSON.stringify((await read()).session)===original&&(await read()).events.length===answered.events.length,'Recargar feedback y volver conserva bloque sin reenviar intento');
    await nav('Repasos');
    check(await p.locator('[aria-labelledby="due-title"] .review-item').count()===1&&await p.locator('[aria-labelledby="upcoming-title"] .review-item').count()===2,'Repaso correcto pasa a próximos; unknown previo sigue pendiente según v1');
    await nav('Mi aprendizaje');await p.locator('.evidence-card').first().waitFor();
    check(await p.locator('.evidence-card').count()===5,'Evidencia agrupada por los cinco objetivos registrados, sin duplicar variantes');
    check(await p.locator('.objective-history[open],.attempt-technical[open]').count()===0,'Historial y datos técnicos son desplegables secundarios');
    check((await p.locator('.learning-page').innerText()).includes('8 intentos registrados')&&(await p.locator('.learning-page').innerText()).includes('1 respuesta pendiente'),'Cantidades visibles derivadas del log real del fixture');
    const kanaEvidence=p.locator('.evidence-card[data-objective="lectura.kana.う"]');
    await kanaEvidence.locator('.objective-history>summary').click();
    check(await kanaEvidence.locator('.attempt-record').count()===4&&await kanaEvidence.getByText('Repetición sin separación; no es recuperación independiente.',{exact:true}).isVisible(),'Historial preserva intento original, corrección, hora dudosa y repaso');
    check(await kanaEvidence.getByText('Hora dudosa; no actualiza memoria. Revisa el reloj del equipo.',{exact:true}).isVisible(),'Reloj dudoso sigue explícito, sin ocultarlo tras otra condición');
    await kanaEvidence.locator('.attempt-technical>summary').first().click();
    check((await kanaEvidence.locator('.attempt-technical[open]').innerText()).includes(event.id)&&(await kanaEvidence.locator('.attempt-technical[open]').innerText()).includes(event.policy),'Detalle técnico conserva IDs, fecha y versiones reales');
    await kanaEvidence.locator('.objective-history>summary').click();
    await p.getByLabel('Mostrar intentos').selectOption('pending');
    check(await p.locator('.evidence-card').count()===1&&(await p.locator('.recorded-response').first().innerText())==='ご注文をお願いします','Filtro pendiente conserva respuesta exacta y no inventa dictamen');
    await p.getByRole('combobox',{name:'Modalidad',exact:true}).selectOption('escucha');await button('Restablecer filtros').waitFor();
    await activate(button('Restablecer filtros'));
    check(await focused(p.getByLabel('Mostrar intentos'))&&await p.locator('.evidence-card').count()===5,'Restablecer filtros vacíos devuelve foco al selector y recupera evidencia');
    await p.getByLabel('Mostrar intentos').selectOption('assisted');
    check(await p.locator('.evidence-card').count()===1&&await p.getByText('Con apoyo (guía o ayuda consultada)',{exact:true}).first().isVisible(),'Apoyos se muestran separados de recuperación independiente');
    await p.getByLabel('Mostrar intentos').selectOption('all');
    check(!/lectura\.kana|exact-pilot-v1|shirube-pilot-intervals-v1/.test(await p.locator('.learning-page').innerText()),'IDs y enums técnicos no ocupan la vista principal');
    await p.screenshot({path:'output/playwright/cuaderno-aprendizaje-desktop.png',fullPage:true,animations:'disabled'});
    for(const width of [390,320]) {
      await p.setViewportSize({width,height:844});
      check(await noOverflow(),'Mi aprendizaje sin desbordamiento a '+width+' px');
      await p.screenshot({path:`output/playwright/cuaderno-aprendizaje-${width}.png`,fullPage:true,animations:'disabled'});
      await nav('Repasos');check(await noOverflow(),'Repasos sin desbordamiento a '+width+' px');
      await p.screenshot({path:`output/playwright/cuaderno-repasos-${width}.png`,fullPage:true,animations:'disabled'});
      await nav('Mi aprendizaje');
    }
    await p.setViewportSize({width:1280,height:900});await nav('Preferencias y datos');await p.getByLabel('Tema',{exact:true}).selectOption('grafito');await saved("return s.theme==='grafito'");await p.keyboard.press('Escape');
    await p.screenshot({path:'output/playwright/cuaderno-aprendizaje-oscuro.png',fullPage:true,animations:'disabled'});
    await nav('Repasos');await p.screenshot({path:'output/playwright/cuaderno-repasos-oscuro.png',fullPage:true,animations:'disabled'});
    check(JSON.stringify((await read()).events)===JSON.stringify(answered.events)&&JSON.stringify((await read()).session)===original,'Consultar, filtrar y cambiar tema no mutan evidencia ni bloque');
    // El retorno nuevo también debe detener escucha sin atribuir un intento al audio.
    await p.evaluate(async()=>{
      const {makeAttempt}=await import('/src/learning/engine.ts');const store=await import('/src/learning/store.ts');
      const s=await store.load(),paused=s.session;
      s.session={...paused,phase:'independent',helped:false,played:true};
      s.events.push(makeAttempt(s,'escucha.b.1','',true));s.session=paused;
      await store.save(s,s.revision);
    });
    await p.reload();await button('Continuar mi bloque').waitFor();await nav('Repasos');
    const audioReview=p.locator('.review-item[data-objective="escucha.pedido.agua"]');
    check(!/dos aguas|二つ|2 aguas/.test(await audioReview.innerText()),'Objetivo de escucha no revela bebida ni cantidad de la solución');
    await audioReview.locator('button').click();await answer.waitFor();
    check(await button('Comprobar respuesta').isDisabled(),'Repaso de escucha mantiene requisito de reproducción completa');
    await nav('Reproducir pedido');await saved('return s.session.played===true');await p.getByText('Reproducción terminada.',{exact:true}).waitFor();
    check(await p.getByText('Reproducción terminada.',{exact:true}).isVisible(),'Audio real llega a onended; no se confunde con revisión de pronunciación');
    const audioEvents=(await read()).events.length;
    await activate(button('Volver a mi bloque'));await saved('return s.resume===null');await answer.waitFor();
    check(JSON.stringify((await read()).session)===original&&(await read()).events.length===audioEvents,'Retorno directo desde escucha conserva bloque y no registra intento por escuchar');
    check(errors.length===0,'Sin excepciones JavaScript durante los recorridos afectados');
    return {ok:true,context:'Chromium aislado; fixtures temporales explícitas, no progreso del usuario',checks};
  } catch(e) {await p.screenshot({path:'output/playwright/learning-check-failure.png',fullPage:true});return {ok:false,error:String(e),checks,errors};}
  finally {await context.close();}
}
