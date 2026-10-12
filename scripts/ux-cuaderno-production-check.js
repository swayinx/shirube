async page=>{
  const context=await page.context().browser().newContext({viewport:{width:390,height:844}});
  const p=await context.newPage();p.setDefaultTimeout(10000);
  const checks=[],errors=[];
  const check=(ok,name)=>{if(!ok)throw new Error(name);checks.push(name);};
  p.on('pageerror',e=>errors.push(String(e)));
  try{
    await p.goto('http://127.0.0.1:5174/');await p.getByRole('button',{name:'Abrir mi bloque'}).waitFor();
    await p.getByRole('button',{name:'Curso',exact:true}).click();
    await p.locator('[id="course-level-N5"]').click();await p.locator('[id="course-unit-N5.27"]').click();await p.locator('.unit-detail').waitFor();
    check(await p.locator('.unit-references:not([open])').count()===1,'Producción: referencias locales secundarias cerradas');
    await p.getByText('Referencias del proyecto',{exact:true}).click();
    check(await p.locator('.unit-references code').count()===2&&await p.locator('.unit-references a').count()===0,'Producción: rutas originales legibles sin enlaces falsos');
    await p.getByRole('button',{name:'Preferencias y datos'}).click();await p.getByRole('dialog',{name:'Preferencias y datos'}).waitFor();
    await p.keyboard.press('Escape');
    check(await p.locator('.unit-detail').count()===1,'Producción: opciones conserva unidad y retorno');
    await p.getByRole('button',{name:'Unidades de N5'}).click();await p.getByRole('button',{name:'Todos los niveles'}).click();
    await p.locator('[id="course-level-F"]').click();await p.locator('[id="course-unit-F.05"]').click();await p.locator('.unit-content table').waitFor();
    check(await p.evaluate(()=>document.documentElement.scrollWidth<=document.documentElement.clientWidth),'Producción 390px: detalle con tabla sin desbordar la página');
    await p.screenshot({path:'output/playwright/cuaderno-unidad-tabla-390.png',fullPage:true,animations:'disabled'});
    await p.setViewportSize({width:320,height:844});
    check(await p.evaluate(()=>document.documentElement.scrollWidth<=document.documentElement.clientWidth),'Producción 320px: detalle con tabla sin desbordar la página');
    const table=p.getByRole('table',{name:'Tabla de referencia'});
    check(await table.evaluate(e=>e.scrollWidth>e.clientWidth),'Producción 320px: tabla conserva filas legibles en su región desplazable');
    await table.focus();await p.keyboard.press('ArrowRight');await p.waitForFunction(()=>document.querySelector('.unit-content table').scrollLeft>0);
    check(await table.evaluate(e=>e.scrollLeft>0),'Producción: tabla desplazable también con teclado');
    await p.keyboard.press('Home');
    await p.screenshot({path:'output/playwright/cuaderno-unidad-tabla-320.png',fullPage:true,animations:'disabled'});
    check(errors.length===0,'Producción: sin excepciones JavaScript inesperadas');
    return {ok:true,checks,errors,scope:'Build final en 5174; Chromium aislado, sin modificar el perfil del usuario.'};
  }catch(error){return {ok:false,error:String(error),checks,errors};}finally{await context.close();}
}
