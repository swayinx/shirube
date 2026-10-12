async page => {
  // Ejecutar con Playwright CLI --filename. Contexto aislado: nunca toca el perfil del usuario.
  const context=await page.context().browser().newContext({viewport:{width:1280,height:900},locale:'es-PE'});
  const p=await context.newPage();p.setDefaultTimeout(10000);
  const results=[];
  const check=(ok,name)=>{if(!ok)throw new Error(name);results.push(name);};
  const read=()=>p.evaluate(async()=>{const {load}=await import('/src/learning/store.ts');return await load();});
  const settled=()=>p.waitForFunction(()=>document.querySelector('main>.status')?.textContent!=='Guardando…');
  const nav=async name=>{await p.getByRole('button',{name:name==='Repasos'?/^Repasos/:name,exact:name!=='Repasos'}).click();};
  const saved=async predicate=>{await p.waitForFunction(async source=>{const {load}=await import('/src/learning/store.ts');const s=await load();return new Function('s',source)(s);},predicate);};
  const home=()=>nav('Inicio');
  const continued=()=>p.getByRole('button',{name:/^(Abrir|Continuar) mi bloque$/}).click();
  try {
    await p.goto('http://127.0.0.1:5173/?propuesta=cuaderno');await continued();
    check((await read()).events.length===0,'Primera entrada: perfil confirmado, cero intentos');
    await p.keyboard.press('Tab');
    check(await p.evaluate(()=>getComputedStyle(document.activeElement).outlineWidth==='3px'),'Foco de teclado visible');
    await nav('Curso');await p.locator('[id="course-level-F"]').click();
    await p.getByRole('searchbox',{name:'Buscar unidad en Fundamentos'}).fill('sin-resultados-ux');
    await p.getByRole('button',{name:'Restablecer búsqueda'}).click();
    check(await p.locator('.unit-list button').count()===20,'Catálogo: unidades de Fundamentos, búsqueda vacía recuperable');
    await p.getByRole('searchbox',{name:'Buscar unidad en Fundamentos'}).fill('F.03');await p.locator('.unit-list button').first().click();await p.locator('.unit-detail').waitFor();
    check((await read()).events.length===0,'Consultar referencia no crea evidencia');
    await home();await continued();await p.getByRole('button',{name:'Empezar práctica guiada'}).click();
    await p.getByRole('textbox',{name:'Tu respuesta escrita'}).fill('texto pausado');await saved("return s.session.response==='texto pausado'");
    await p.getByRole('button',{name:'Pausar y volver al inicio'}).click();await p.reload();await continued();
    check(await p.getByRole('textbox',{name:'Tu respuesta escrita'}).inputValue()==='texto pausado','Pausa/recarga/retorno conserva respuesta y fase');
    const units=await p.evaluate(async()=>{const {units}=await import('/src/learning/content.ts');return units;});
    let doubleChecked=false, helpChecked=false, syntheticChecked=false, unknownChecked=false, failedAudio=false, stoppedAudio=false;
    for(const unit of units){
      if((await read()).session.unitId!==unit.id){
        await home();await nav('Ver las cinco muestras');await nav('Abrir muestra: '+unit.title);
        if(await p.getByRole('dialog').isVisible()){
          const before=await read();await nav('Conservar sesión actual');check(JSON.stringify((await read()).session)===JSON.stringify(before.session),'Cancelar cambio conserva sesión');
          await nav('Abrir muestra: '+unit.title);await nav('Abrir y reiniciar recorrido');
        }
        await p.getByRole('button',{name:'Empezar práctica guiada'}).click();
      }
      while((await read()).session.phase!=='complete'){
        const s=await read();const q=unit.questions[s.session.index];
        const input=p.getByRole('textbox',{name:'Tu respuesta escrita'});
        if(!syntheticChecked){
          await input.fill('');await settled();check(await p.getByRole('button',{name:'Comprobar respuesta'}).isDisabled(),'Vacío no se envía');
          await input.fill(q.answers[0]);await settled();
          const before=(await read()).events.length;
          await input.dispatchEvent('compositionstart');await input.press('Enter');await input.dispatchEvent('compositionend');
          check((await read()).events.length===before,'Composición sintética Enter no envía (no prueba IME real)');syntheticChecked=true;
        }
        if(unit.id==='p1.lexico'&&s.session.phase==='independent'&&!helpChecked){
          await nav('Consultar ayuda');await saved('return s.session.helped');await p.reload();await continued();
          check((await read()).session.helped,'Ayuda persiste tras recarga');helpChecked=true;
        }
        if(q.audioId){
          if(!failedAudio){
            await p.route('**/media/p1-a.wav',route=>route.abort());await nav('Reproducir pedido');
            await p.getByRole('alert').filter({hasText:/audio/}).waitFor();
            check(!(await read()).session.played,'Fallo de audio no habilita escucha');
            await p.unroute('**/media/p1-a.wav');failedAudio=true;
          }
          if(!stoppedAudio){
            await nav('Reproducir pedido');await nav('Detener audio');
            check(!(await read()).session.played,'Detención no acredita fin de audio');stoppedAudio=true;
          }
          await p.getByRole('button',{name:/^(Reproducir pedido|Volver a escuchar)$/}).click();
          await saved('return s.session.played');
          if(s.session.phase==='independent')check(!await p.getByText('お茶を二つください。',{exact:true}).isVisible(),'Escucha independiente oculta transcripción');
        }
        const unknown=unit.id==='p1.kana'&&s.session.phase==='independent'&&!unknownChecked;
        const pending=unit.id==='p1.pedido'&&s.session.phase==='guided'&&s.session.index===0;
        await input.fill(pending?'お茶を二杯いただけますか':q.answers[0]);await saved('return !!s.session.response');await settled();
        const before=(await read()).events.length;
        if(!doubleChecked){
          await p.evaluate(()=>{const b=document.querySelector('.actions .primary');b.click();b.click();});doubleChecked=true;
        } else if(unknown){await nav('No lo sé');unknownChecked=true;}
        else if(unit.id==='p1.lexico'&&s.session.index===1){await input.press('Enter');}
        else await nav('Comprobar respuesta');
        await p.locator('.feedback').waitFor();await settled();
        const after=await read(), event=after.events.at(-1);
        check(after.events.length===before+1,`Un intento confirmado: ${unit.id}/${s.session.phase}/${s.session.index}`);
        if(pending)check(event.outcome==='pending','Variante abierta conserva pending');
        if(unknown)check(event.outcome==='unknown','No lo sé separado de vacío y pausa');
        if(s.session.helped)check(!event.independent&&event.assisted,'Ayuda excluye recuperación independiente');
        check(await p.getByRole('button',{name:'Continuar',exact:true}).evaluate(e=>e===document.activeElement),'Feedback confirmado enfoca Continuar');
        await nav('Continuar');await saved('return s.session.feedback===null');
      }
      results.push('Recorrido completo real: '+unit.id);
    }
    check((await read()).events.length===46,'Cinco familias: 46 intentos, sin duplicación');
    await home();await nav('Ver las cinco muestras');await nav('Abrir muestra: Pedir dos bebidas');await nav('Abrir y reiniciar recorrido');await nav('Empezar práctica guiada');
    await p.getByRole('textbox').fill('respuesta en pausa');await saved("return s.session.response==='respuesta en pausa'");
    const prior=(await read()).session;await nav('Repasos');await p.locator('.review-item[data-objective^="lectura.kana"] button').first().click();
    const review=await read();check(review.resume.response===prior.response,'Repaso conserva sesión pausada');
    const answer=await p.evaluate(async s=>{const {questionFor}=await import('/src/learning/content.ts');return questionFor(s.reviewQuestionId).answers[0];},review.session);
    await p.getByRole('textbox').fill(answer);await settled();await nav('Comprobar respuesta');await nav('Volver al bloque pausado');await settled();
    check(JSON.stringify((await read()).session)===JSON.stringify(prior),'Repaso retorna a fase, índice, respuesta y ayudas exactos');
    await nav('Preferencias y datos');await p.getByLabel('Tema',{exact:true}).selectOption('grafito');await saved("return s.theme==='grafito'");
    await p.screenshot({path:'output/playwright/ux-datos-oscuro.png',animations:'disabled'});await p.reload();await nav('Preferencias y datos');
    check((await read()).theme==='grafito','Tema oscuro persiste sin alterar sesión');
    await p.getByLabel('Tema',{exact:true}).selectOption('papel');await saved("return s.theme==='papel'");
    await p.locator('.settings-panel summary').click();
    const beforeRestore=await read();
    const downloadPromise=p.waitForEvent('download');await nav('Descargar respaldo');const download=await downloadPromise;
    await download.saveAs('output/playwright/ux-respaldo-prueba.json');
    await p.getByLabel('Restaurar respaldo JSON').setInputFiles('output/playwright/ux-respaldo-prueba.json');
    await p.getByRole('dialog',{name:'Revisar restauración'}).waitFor();await nav('Conservar sesión actual');check((await read()).revision===beforeRestore.revision,'Cancelar restauración no escribe');
    for(let i=0;i<2;i++){
      await p.getByLabel('Restaurar respaldo JSON').setInputFiles('output/playwright/ux-respaldo-prueba.json');await p.getByRole('dialog',{name:'Revisar restauración'}).waitFor();
      const previous=p.waitForEvent('download');await nav('Confirmar restauración');await previous;await p.getByRole('dialog',{name:'Revisar restauración'}).waitFor({state:'hidden'});await settled();
    }
    check((await read()).events.length===47,'Descarga real y doble restauración: 47 eventos sin duplicación');
    await p.getByLabel('Restaurar respaldo JSON').setInputFiles({name:'invalido.json',mimeType:'application/json',buffer:Buffer.from('{"format":"bad"}')});
    await p.getByRole('alert').waitFor();check((await read()).events.length===47,'Importación inválida preserva guardado');await nav('Cerrar aviso');
    await nav('Cerrar opciones');await nav('Mi aprendizaje');check(await p.locator('.evidence-tag.outcome-pending').count()>0,'Historial expresa pendiente sin enum crudo');
    await home();await p.setViewportSize({width:390,height:844});await p.screenshot({path:'output/playwright/ux-cuaderno-mobile.png',fullPage:true,animations:'disabled'});
    check(await p.evaluate(()=>document.documentElement.scrollWidth<=document.documentElement.clientWidth),'Inicio 390 px sin desbordamiento');await continued();await p.screenshot({path:'output/playwright/ux-estudio-mobile.png',fullPage:true,animations:'disabled'});
    check(await p.evaluate(()=>document.documentElement.scrollWidth<=document.documentElement.clientWidth),'Estudio 390 px sin desbordamiento');
    await p.setViewportSize({width:1280,height:900});await home();await p.screenshot({path:'output/playwright/ux-cuaderno-desktop.png',fullPage:true,animations:'disabled'});
    await p.goto('http://127.0.0.1:5173/?propuesta=enfoque');await p.getByRole('button',{name:/mi bloque/}).waitFor();await p.screenshot({path:'output/playwright/ux-enfoque-desktop.png',fullPage:true,animations:'disabled'});
    check((await read()).events.length===47,'Cambiar composición conserva el mismo perfil y eventos');
    return {ok:true,context:'Chromium aislado, localhost 5173; datos de prueba',nativeIME:'No comprobado',checks:results};
  } catch(error) {await p.screenshot({path:'output/playwright/ux-check-failure.png',fullPage:true});return {ok:false,error:String(error),checks:results};} finally {await context.close();}
}
