async page => {
  const context=await page.context().browser().newContext({locale:'es-PE'});
  const p=await context.newPage();p.setDefaultTimeout(10000);
  const checks=[];
  const check=(ok,name)=>{if(!ok)throw new Error(name);checks.push(name);};
  const focused=locator=>locator.evaluate(e=>e===document.activeElement);
  async function tabTo(locator) {
    for(let i=0;i<60;i++) { if(await focused(locator))return;await p.keyboard.press('Tab'); }
    throw new Error('Control no alcanzable por Tab: '+await locator.textContent());
  }
  async function activate(locator) { await tabTo(locator);await p.keyboard.press('Enter'); }
  const button=name=>p.getByRole('button',{name,exact:true});
  const read=()=>p.evaluate(async()=>{const {load}=await import('/src/learning/store.ts');return load();});
  try {
    await p.goto('http://127.0.0.1:5173/');await button('Abrir mi bloque').waitFor();
    await activate(button('Abrir mi bloque'));await activate(button('Empezar práctica guiada'));
    const answer=p.getByRole('textbox',{name:'Tu respuesta escrita'});await answer.waitFor();
    await tabTo(answer);await p.keyboard.insertText('respuesta de prueba 日本語');
    await p.waitForFunction(async()=>{const {load}=await import('/src/learning/store.ts');return (await load()).session.response==='respuesta de prueba 日本語';});
    const before=await read();
    await activate(button('Curso'));await p.locator('#course-level-F').waitFor();
    await activate(p.locator('#course-level-F'));
    const search=p.getByRole('searchbox',{name:'Buscar unidad en Fundamentos'});
    await tabTo(search);await p.keyboard.insertText('sin-coincidencias-foco');
    await button('Restablecer búsqueda').waitFor();
    await activate(button('Restablecer búsqueda'));
    check(await search.inputValue()===''&&await p.locator('.unit-list button').count()===20,'Restablecer vacía la búsqueda y recupera las 20 unidades');
    const active=await p.evaluate(()=>document.activeElement?.tagName);
    check(await focused(search),'Restablecer devuelve foco al campo de búsqueda; observado: '+active);
    await p.keyboard.insertText('F.03');await activate(p.locator('[id="course-unit-F.03"]'));
    await p.locator('.unit-detail').waitFor();
    check(await focused(p.locator('h1')),'Abrir unidad por teclado enfoca el título');
    await activate(button('Unidades de Fundamentos'));await search.waitFor();
    check(await search.inputValue()==='F.03'&&await focused(p.locator('[id="course-unit-F.03"]')),'Volver conserva búsqueda y foco en la unidad');
    await activate(button('Todos los niveles'));await p.locator('#course-level-F').waitFor();
    check(await focused(p.locator('#course-level-F')),'Volver a niveles enfoca Fundamentos');
    await activate(button('Inicio'));await button('Continuar mi bloque').waitFor();
    await activate(button('Continuar mi bloque'));await answer.waitFor();
    check(await answer.inputValue()===before.session.response,'Continuar conserva respuesta sin enviar');
    await p.reload();await button('Continuar mi bloque').waitFor();await activate(button('Continuar mi bloque'));await answer.waitFor();
    const after=await read();
    check(JSON.stringify(after.session)===JSON.stringify(before.session)&&after.events.length===0,'Recarga conserva sesión exacta y cero intentos');
    return {ok:true,checks};
  } catch(e) {return {ok:false,error:String(e),checks};}
  finally {await context.close();}
}
