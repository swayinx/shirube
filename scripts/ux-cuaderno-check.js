async page => {
  // Chromium aislado: los datos y descargas son fixtures, nunca progreso del usuario.
  const context=await page.context().browser().newContext({viewport:{width:1280,height:900},locale:'es-PE'});
  const p=await context.newPage();p.setDefaultTimeout(10000);
  const checks=[],errors=[];
  p.on('pageerror',e=>errors.push(String(e)));
  const check=(ok,name)=>{if(!ok)throw new Error(name);checks.push(name);};
  const read=()=>p.evaluate(async()=>{const {load}=await import('/src/learning/store.ts');return load();});
  const saved=source=>p.waitForFunction(async source=>{const {load}=await import('/src/learning/store.ts');return new Function('s',source)(await load());},source);
  const nav=name=>p.getByRole('button',{name,exact:true}).click();
  const options=p.getByRole('dialog',{name:'Preferencias y datos'});
  const confirm=p.getByRole('dialog',{name:'Revisar restauración'});
  const noOverflow=()=>p.evaluate(()=>document.documentElement.scrollWidth<=document.documentElement.clientWidth);
  try {
    await p.goto('http://127.0.0.1:5173/');
    await p.getByRole('button',{name:'Abrir mi bloque'}).waitFor();
    check(await p.locator('.variant-cuaderno').count()===1,'Cuaderno es la entrada por defecto');
    const initial=await read();
    await nav('Curso');await p.getByRole('heading',{name:'Un curso, paso a paso.'}).waitFor();
    check(await p.locator('.level-card').count()===6&&await p.locator('.unit-list').count()===0,'Curso muestra seis niveles; no despliega unidades');
    check(await p.getByRole('button',{name:'Explorar temas transversales'}).isVisible(),'Temas transversales separados de los niveles');
    await p.screenshot({path:'output/playwright/cuaderno-curso-niveles.png',fullPage:true,animations:'disabled'});
    const index=await p.evaluate(async()=>{const {default:index}=await import('/src/generated/curriculum-index.json');return index;});
    let total=0;
    for(const level of [...new Set(index.map(c=>c.level))]) {
      await p.locator(`[id="course-level-${level}"]`).click();
      const expected=index.filter(c=>c.level===level);
      const ids=await p.locator('.unit-list .unit-id').allTextContents();
      check(JSON.stringify(ids)===JSON.stringify(expected.map(c=>c.id)),`${level}: solo sus ${expected.length} unidades, IDs y orden conservados`);
      total+=ids.length;
      check(await p.locator('h1').evaluate(e=>e===document.activeElement),`${level}: foco al título del nivel`);
      await nav('Todos los niveles');
      check(await p.locator(`[id="course-level-${level}"]`).evaluate(e=>e===document.activeElement),`${level}: volver restaura el foco al nivel`);
    }
    check(total===258,'Los siete grupos conservan las 258 referencias sin duplicarlas');
    await p.locator('[id="course-level-F"]').click();
    const search=p.getByRole('searchbox',{name:'Buscar unidad en Fundamentos'});
    await search.fill('sin-coincidencias-cuaderno');await nav('Restablecer búsqueda');
    check(await p.locator('.unit-list button').count()===20,'Búsqueda vacía recuperable dentro del nivel');
    await search.fill('F.03');await p.locator('.unit-list button').click();
    await p.getByRole('heading',{name:'Hiragana: gojūon básico (introducción N5)'}).waitFor();
    check(await p.locator('.unit-content li').count()===7&&await p.locator('.unit-list').count()===0,'Detalle muestra solo los siete apartados de la unidad elegida');
    check(await p.locator('.unit-content').innerText().then(t=>t.includes('F.03.1')&&t.includes('あ い う え お')),'Contenido japonés e IDs originales renderizados');
    await p.screenshot({path:'output/playwright/cuaderno-curso-unidad.png',fullPage:true,animations:'disabled'});
    const url=p.url(),tabs=context.pages().length;
    await nav('Preferencias y datos');await options.waitFor();
    check(p.url()===url&&context.pages().length===tabs&&await p.locator('.unit-detail').count()===1,'Opciones abre un panel sobre la unidad; conserva pantalla, URL y pestañas');
    check(await options.getByRole('button',{name:'Cerrar opciones'}).evaluate(e=>e===document.activeElement),'Panel abre con foco en cerrar');
    for(let i=0;i<9;i++){
      await p.keyboard.press('Tab');
      check(await options.evaluate(e=>e.contains(document.activeElement)||(document.activeElement===document.body&&e.matches(':modal'))),'Tab no enfoca controles de fondo '+i);
    }
    await p.screenshot({path:'output/playwright/cuaderno-opciones-desktop.png',animations:'disabled'});
    await p.keyboard.press('Escape');
    check(await p.getByRole('button',{name:'Preferencias y datos'}).evaluate(e=>e===document.activeElement),'Escape cierra y devuelve el foco al botón de opciones');
    check(await p.locator('.unit-detail').count()===1,'Cerrar opciones conserva la unidad abierta');
    await nav('Unidades de Fundamentos');
    check(await search.inputValue()==='F.03','Volver de la unidad conserva la búsqueda');
    check(await p.locator('[id="course-unit-F.03"]').evaluate(e=>e===document.activeElement),'Volver enfoca la unidad que estaba abierta');
    await search.fill('F.05');await p.locator('.unit-list button').click();
    await p.locator('.unit-content table').waitFor();
    check(await p.locator('.unit-content table').innerText().then(t=>t.includes('ダ ヂ ヅ デ ド')),'Detalle conserva la tabla de dakuten del catálogo');
    await nav('Unidades de Fundamentos');await search.fill('');
    // Fallo real de una unidad, sin descargar todo el catálogo ni perder el nivel.
    await p.route('**/chapters/F.01.json*',r=>r.abort());
    await p.locator('[id="course-unit-F.01"]').click();await p.getByRole('alert').waitFor();
    check(await p.locator('.unit-list button').count()===20,'Fallo de carga conserva nivel y permite elegir otra unidad');
    await p.unroute('**/chapters/F.01.json*');
    await nav('Recargar y reintentar');await p.getByRole('button',{name:'Abrir mi bloque'}).waitFor();
    await nav('Curso');await p.locator('[id="course-level-F"]').click();
    await p.locator('[id="course-unit-F.01"]').click();await p.locator('.unit-detail').waitFor();
    check(await p.locator('.unit-detail-heading').innerText().then(t=>t.includes('F.01')),'Recarga permite reintentar la unidad que falló sin perder estudio');
    await nav('Unidades de Fundamentos');
    await p.locator('[id="course-unit-F.02"]').click();await p.locator('.unit-detail').waitFor();
    check(await p.locator('.unit-detail-heading').innerText().then(t=>t.includes('F.02')),'Otra unidad abre después del fallo');
    await nav('Unidades de Fundamentos');await nav('Todos los niveles');
    await p.locator('[id="course-level-N5"]').click();await p.locator('[id="course-unit-N5.27"]').click();await p.locator('.unit-detail').waitFor();
    check(await p.locator('.unit-references:not([open])').count()===1,'Referencias técnicas secundarias cerradas inicialmente');
    await p.getByText('Referencias del proyecto',{exact:true}).click();
    check(await p.locator('.unit-references code').first().innerText()==='../nihongo-app/src/curriculum/graph.ts'&&await p.locator('.unit-references a').count()===0,'Rutas de documentos conservadas sin enlaces web inexistentes');
    check(JSON.stringify((await read()).session)===JSON.stringify(initial.session)&&(await read()).events.length===0,'Explorar curso y opciones no modifica sesión ni crea evidencia');
    await nav('Inicio');await nav('Abrir mi bloque');await nav('Empezar práctica guiada');
    const response=p.getByRole('textbox',{name:'Tu respuesta escrita'});
    await response.fill('かな — respuesta conservada');await saved("return s.session.response==='かな — respuesta conservada'");
    const sessionBefore=(await read()).session;
    await nav('Preferencias y datos');await options.getByLabel('Tema',{exact:true}).selectOption('grafito');await saved("return s.theme==='grafito'");
    check(JSON.stringify((await read()).session)===JSON.stringify(sessionBefore),'Cambiar tema desde el panel conserva respuesta, fase y ayudas');
    await options.getByText('Respaldo y recuperación',{exact:true}).click();
    const downloadPromise=p.waitForEvent('download');await options.getByRole('button',{name:'Descargar respaldo',exact:true}).click();
    await (await downloadPromise).saveAs('output/playwright/cuaderno-respaldo-prueba.json');
    const beforeRestore=await read();
    await options.getByLabel('Restaurar respaldo JSON').setInputFiles('output/playwright/cuaderno-respaldo-prueba.json');await confirm.waitFor();
    await p.keyboard.press('Escape');await confirm.waitFor({state:'hidden'});
    check(await options.isVisible()&&(await read()).revision===beforeRestore.revision,'Cancelar restauración conserva guardado y vuelve al panel');
    check(await options.getByLabel('Restaurar respaldo JSON').evaluate(e=>e===document.activeElement),'Cancelar devuelve foco al selector de respaldo');
    for(let i=0;i<2;i++){
      await options.getByLabel('Restaurar respaldo JSON').setInputFiles('output/playwright/cuaderno-respaldo-prueba.json');await confirm.waitFor();
      const prior=p.waitForEvent('download');await confirm.getByRole('button',{name:'Confirmar restauración'}).click();await prior;await confirm.waitFor({state:'hidden'});
    }
    check(JSON.stringify((await read()).session)===JSON.stringify(sessionBefore)&&(await read()).events.length===0,'Doble restauración real mantiene sesión y no duplica intentos');
    await options.getByLabel('Restaurar respaldo JSON').setInputFiles({name:'invalido.json',mimeType:'application/json',buffer:Buffer.from('{"format":"bad"}')});
    await options.getByRole('alert').waitFor();check((await read()).events.length===0,'Error de importación visible y operable dentro del panel');
    await options.getByRole('button',{name:'Cerrar aviso'}).click();
    await nav('Cerrar opciones');check(await response.inputValue()===sessionBefore.response,'Cerrar panel devuelve al texto guardado');
    await p.reload();await nav('Continuar mi bloque');check(await response.inputValue()===sessionBefore.response&&(await read()).theme==='grafito','Recarga conserva respuesta y tema del panel');
    await nav('Comprobar respuesta');await p.locator('.feedback').waitFor();await nav('Continuar');
    check((await read()).events.length===1,'Respuesta y feedback siguen conectados al motor compartido');
    for(const width of [390,320]){
      await p.setViewportSize({width,height:844});await nav('Curso');await p.locator('.level-card').first().waitFor();
      check(await noOverflow(),`${width}px: niveles sin desbordamiento horizontal`);
      check(await p.locator('.level-name').evaluateAll(nodes=>nodes.every(e=>e.getBoundingClientRect().right<=e.closest('button').getBoundingClientRect().right)),`${width}px: los nombres caben dentro de sus tarjetas`);
      await p.screenshot({path:`output/playwright/cuaderno-curso-${width}.png`,fullPage:true,animations:'disabled'});
      await nav('Preferencias y datos');check(await noOverflow()&&await options.evaluate(e=>e.scrollWidth<=e.clientWidth),`${width}px: panel sin desbordamiento horizontal`);
      await p.screenshot({path:`output/playwright/cuaderno-opciones-${width}.png`,animations:'disabled'});
      await nav('Cerrar opciones');
    }
    // Fallo de escritura mientras el panel está abierto: texto original copiable.
    await nav('Inicio');await nav('Continuar mi bloque');
    await response.fill('texto rescatable desde opciones');await saved("return s.session.response==='texto rescatable desde opciones'");
    await nav('Preferencias y datos');
    await p.evaluate(()=>{IDBObjectStore.prototype.put=function(){throw new DOMException('Cuota inducida','QuotaExceededError');};});
    await options.getByLabel('Tema',{exact:true}).selectOption('papel');await options.getByRole('alert').waitFor();
    check(await options.getByLabel('Texto recuperable').inputValue()==='texto rescatable desde opciones','Fallo de guardado en el panel mantiene texto copiable y rescate');
    check(await options.getByLabel('Tema',{exact:true}).isDisabled()&&(await read()).theme==='grafito','Fallo de guardado bloquea cambios y conserva tema confirmado');
    await nav('Cerrar opciones');check(await p.getByLabel('Texto recuperable').isVisible(),'Cerrar panel conserva aviso recuperable en la pantalla original');
    check(errors.length===0,'Sin excepciones JavaScript inesperadas');
    return {ok:true,checks,errors,limits:'Chromium aislado; no IME real ni revisión lingüística. La búsqueda es por título/ID dentro del nivel.'};
  } catch(error) {return {ok:false,error:String(error),checks,errors};}
  finally {await context.close();}
}
