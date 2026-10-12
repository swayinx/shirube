async page => {
  const checks=[],contexts=[],errors=[];
  const check=(ok,name)=>{if(!ok)throw new Error(name);checks.push(name);};
  const pattern=/\/(?:src\/views\/Curriculum\.tsx|assets\/Curriculum-[^/]+\.js)(?:\?|$)/;
  try {
    for(const port of [5173,5174]){
      const context=await page.context().browser().newContext({viewport:{width:1280,height:900}});contexts.push(context);
      const p=await context.newPage();p.setDefaultTimeout(10000);p.on('pageerror',e=>errors.push(String(e)));
      const read=()=>p.evaluate(async()=>{const {load}=await import('/src/learning/store.ts');return load();});
      // La API de store solo existe en dev; producción se comprueba con UI y recarga.
      await p.goto(`http://127.0.0.1:${port}/?propuesta=cuaderno`);
      await p.getByRole('button',{name:'Abrir mi bloque'}).click();await p.getByRole('button',{name:'Empezar práctica guiada'}).click();
      await p.waitForFunction(()=>document.querySelector('main>.status')?.textContent==='Guardado en este navegador.');
      // Mantener abierta una transacción real para verificar el botón durante el commit.
      await p.evaluate(()=>{
        window.__uxReleaseSave=false;
        const put=IDBObjectStore.prototype.put;
        IDBObjectStore.prototype.put=function(...args){
          const request=put.apply(this,args),store=this;
          const hold=()=>{if(!window.__uxReleaseSave){const r=store.get('__ux_hold__');r.onsuccess=hold;}};
          hold();return request;
        };
      });
      await p.getByRole('textbox').fill('respuesta durante fallo de carga');
      await p.waitForFunction(()=>document.querySelector('main>.status').textContent==='Guardando…');
      let interrupted=0;
      await p.route(pattern,r=>{interrupted++;return r.abort();});
      await p.getByRole('button',{name:'Curso',exact:true}).click();
      await p.getByRole('heading',{name:'No se pudo abrir el temario'}).waitFor();
      check(interrupted>0,`${port}: fallo del módulo inducido en navegador real`);
      check(await p.getByRole('navigation',{name:'Principal'}).isVisible(),`${port}: navegación sigue disponible`);
      check(await p.getByRole('button',{name:'Recargar y reintentar'}).isDisabled(),`${port}: recarga bloqueada hasta confirmar guardado`);
      await p.evaluate(()=>window.__uxReleaseSave=true);
      await p.waitForFunction(()=>document.querySelector('main>.status').textContent==='Guardado en este navegador.');
      check(await p.getByRole('button',{name:'Recargar y reintentar'}).isEnabled(),`${port}: recarga habilitada tras commit real`);
      if(port===5173){const s=await read();check(s.session.response==='respuesta durante fallo de carga'&&s.events.length===0,'Dev: sesión durable, cero intentos por el fallo');}
      await p.screenshot({path:`output/playwright/cuaderno-carga-recuperable-${port}.png`,fullPage:true,animations:'disabled'});
      await p.getByRole('button',{name:'Volver a estudiar'}).click();
      check(await p.getByRole('textbox').inputValue()==='respuesta durante fallo de carga',`${port}: retorno conserva texto y foco`);
      check(await p.getByRole('textbox').evaluate(e=>e===document.activeElement),`${port}: respuesta enfocada al volver`);
      await p.getByRole('button',{name:'Curso',exact:true}).click();await p.getByRole('heading',{name:'No se pudo abrir el temario'}).waitFor();
      await p.unroute(pattern);await p.getByRole('button',{name:'Recargar y reintentar'}).click();
      await p.getByRole('button',{name:'Continuar mi bloque'}).waitFor();await p.getByRole('button',{name:'Curso',exact:true}).click();
      await p.getByRole('heading',{name:'Un curso, paso a paso.'}).waitFor();
      check(await p.locator('.level-card').count()===6,`${port}: recarga recupera los seis niveles`);
      await p.locator('[id="course-level-F"]').click();await p.locator('[id="course-unit-F.03"]').click();await p.locator('.unit-detail').waitFor();
      check(await p.locator('.unit-content li').count()===7,`${port}: unidad y japonés originales cargan a demanda`);
      await p.getByRole('button',{name:'Preferencias y datos'}).click();
      check(await p.getByRole('dialog',{name:'Preferencias y datos'}).isVisible()&&await p.locator('.unit-detail').count()===1,`${port}: panel de opciones conserva la unidad`);
      await p.keyboard.press('Escape');
      await p.getByRole('button',{name:'Inicio',exact:true}).click();await p.getByRole('button',{name:'Continuar mi bloque'}).click();
      check(await p.getByRole('textbox').inputValue()==='respuesta durante fallo de carga',`${port}: recarga mantiene sesión confirmada`);
    }
    check(errors.length===0,'Sin excepciones JavaScript no capturadas');
    return {ok:true,checks,errors,scope:'Vite dev 5173 y build de producción 5174; contextos aislados, red y commit demorados intencionalmente.'};
  }catch(error){return {ok:false,error:String(error),checks,errors};}finally{for(const c of contexts)await c.close();}
}
