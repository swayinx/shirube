// Playwright CLI: run-code --filename=prototipo-ui/verificar-inicio-cero.js
// Recorrido de UI y guardado en una sesión de navegador de pruebas aislada.
async page => {
  const base='http://127.0.0.1:5174/';
  const key='shirube.ui.beginner.v1';
  const failures=[],errors=[],matrix=[];
  const check=(condition,message)=>{if(!condition)failures.push(message);};
  page.on('pageerror',error=>errors.push(error.message));
  page.on('console',message=>{if(message.type()==='error')errors.push(message.text());});
  page.on('response',response=>{if(response.status()>=400&&response.url().startsWith(base))errors.push(`${response.status()} ${response.url()}`);});
  async function stored(){return await page.evaluate(key=>JSON.parse(localStorage.getItem(key)),key);}
  async function open(route){await page.goto(`${base}#${route}`);await page.locator('h1.page-title').waitFor();await page.waitForFunction(route=>{const labels={inicio:'Inicio',curso:'Tu recorrido',estudio:'Estudio',repasos:'Repasos',historial:'Mi aprendizaje',ajustes:'Ajustes'};return document.title===`Shirube · ${labels[route]} · desde cero`&&location.hash===`#${route}`;},route);await page.evaluate(async()=>{await Promise.all([...document.images].map(img=>img.decode().catch(()=>undefined)));});}
  await page.goto(base);
  await page.evaluate(key=>localStorage.removeItem(key),key);
  await page.reload();
  await page.getByRole('heading',{name:'Tu japonés empieza aquí.',exact:true}).waitFor();
  check((await stored()).attempts.length===0,'El inicio contiene intentos inventados');
  check((await stored()).started===false,'El inicio supone conocimientos previos');
  for(const [width,height] of [[1440,1000],[1024,768],[768,1024],[390,844],[320,740]]){
    await page.setViewportSize({width,height});
    for(const route of ['inicio','curso','estudio','repasos','historial','ajustes']){
      await open(route);
      const layout=await page.evaluate(()=>({viewport:document.documentElement.clientWidth,scroll:document.documentElement.scrollWidth,brokenImages:[...document.images].filter(x=>!x.complete||x.naturalWidth===0).map(x=>x.src),columns:document.querySelector('.beginner-units')?getComputedStyle(document.querySelector('.beginner-units')).gridTemplateColumns.split(' ').length:null,cards:document.querySelectorAll('.unit-card').length}));
      matrix.push({width,height,route,...layout});
      check(layout.scroll<=layout.viewport+1,`Desborde de ${route} a ${width}px`);
      check(layout.brokenImages.length===0,`Imagen rota de ${route} a ${width}px`);
      if(width===390&&route==='curso')check(layout.columns===2&&layout.cards===6,'El recorrido no tiene seis tarjetas en dos columnas');
      if(width===1440||width===390||(route==='estudio'&&width===768))await page.screenshot({path:`output/playwright/inicio-cero/${route}-${width}.png`,fullPage:true});
    }
  }
  check((await stored()).attempts.length===0,'Navegar registra respuestas que no se hicieron');
  await page.setViewportSize({width:1440,height:1000});
  await open('inicio');
  await page.getByRole('button',{name:'Empezar',exact:true}).click();
  await page.getByRole('heading',{name:'Las cinco vocales',exact:true}).first().waitFor();
  check((await stored()).started===true,'Empezar no inicia la sesión');
  const expected={
    'kana.a':['a','あ'],'kana.i':['i','い'],'kana.u':['u','う'],'kana.e':['e','え'],'kana.o':['o','お'],
    'kana.ka':['ka','か'],'kana.ki':['ki','き'],'kana.ku':['ku','く'],'kana.ke':['ke','け'],'kana.ko':['ko','こ'],
    'word.ie':['ie','いえ'],'word.ao':['ao','あお'],'word.ai':['ai','あい'],'word.kao':['kao','かお'],'word.koe':['koe','こえ'],'word.ike':['ike','いけ'],
  };
  const titles=['Las cinco vocales','Tus primeras palabras','Vuelve a encontrarlas','La fila K','Más palabras con K','Un repaso combinado'];
  let wrongTest=false,hintTest=false,padTest=false,pauseTest=false,omitTest=false,compositionTest=false;
  const startedAt=Date.now();
  for(let block=0;block<6;block++){
    const before=await stored();
    check(before.lessonIndex===block,`Orden incorrecto antes de ${titles[block]}`);
    await page.getByRole('heading',{name:titles[block],exact:true}).first().waitFor();
    if([0,1,3,4].includes(block)){
      await page.screenshot({path:`output/playwright/inicio-cero/tramo-${block+1}-1440.png`,fullPage:true});
      await page.setViewportSize({width:390,height:844});
      await page.screenshot({path:`output/playwright/inicio-cero/tramo-${block+1}-390.png`,fullPage:true});
      await page.setViewportSize({width:1440,height:1000});
    }
    await page.getByRole('button',{name:block===2||block===5?'Empezar repaso':'Empezar práctica',exact:true}).click();
    while((await stored()).phase==='practice'){
      const form=page.locator('form[data-task-id]');
      await form.waitFor();
      const id=await form.getAttribute('data-task-id');
      const [mode,kind,...rest]=id.split('.');
      const itemId=rest.join('.');
      const answer=expected[itemId][kind==='reading'?0:1];
      const input=page.locator('#beginner-answer');
      if(!wrongTest&&mode==='independent'&&block===0){
        await input.fill('z');
        await page.getByRole('button',{name:'Comprobar',exact:true}).click();
        check((await stored()).feedback==='wrong','No se conserva la respuesta incorrecta');
        await page.getByRole('button',{name:'Volver a intentarlo',exact:true}).click();
        await input.fill(answer);
        await page.getByRole('button',{name:'Comprobar',exact:true}).click();
        const last=(await stored()).attempts.at(-1);
        check(last.outcome==='correct'&&last.assisted&&last.correction,'La corrección cuenta como recuperación independiente');
        wrongTest=true;
      }else{
        if(!hintTest&&mode==='independent'&&block===0){
          await page.getByRole('button',{name:'Mostrar pista',exact:true}).click();
          await page.getByRole('button',{name:'Cerrar pista',exact:true}).click();
          hintTest=true;
          await input.fill(answer);
          await page.getByRole('button',{name:'Comprobar',exact:true}).click();
          check((await stored()).attempts.at(-1).assisted===true,'Cerrar la pista borra la ayuda usada');
        }else if(!padTest&&kind==='writing'){
          await page.getByRole('button',{name:'Usar teclado de apoyo',exact:true}).click();
          for(const char of answer)await page.getByRole('button',{name:`Insertar ${char}`,exact:true}).click();
          await page.getByRole('button',{name:'Comprobar',exact:true}).click();
          check((await stored()).attempts.at(-1).assisted===true,'El teclado de apoyo cuenta como respuesta independiente');
          padTest=true;
        }else if(!omitTest&&block===3&&mode==='independent'){
          await page.getByRole('button',{name:'No lo recuerdo',exact:true}).click();
          check((await stored()).attempts.at(-1).outcome==='omitted','No recordar no queda diferenciado');
          omitTest=true;
        }else{
          await input.fill(answer);
          if(!compositionTest&&kind==='writing'){
            await input.dispatchEvent('compositionstart',{data:answer});
            await input.dispatchEvent('keydown',{key:'Enter',code:'Enter',isComposing:true,keyCode:229});
            check((await stored()).feedback===null,'La composición japonesa envía el formulario');
            await input.dispatchEvent('compositionend',{data:answer});
            compositionTest=true;
          }
          if(!pauseTest&&block===1&&mode==='independent'){
            const count=(await stored()).attempts.length;
            await page.getByRole('link',{name:'Pausar',exact:true}).click();
            await page.getByRole('button',{name:'Continuar',exact:true}).click();
            check(await input.inputValue()===answer,'Pausar pierde la respuesta escrita');
            await page.reload();
            await input.waitFor();
            check(await input.inputValue()===answer,'Recargar pierde la respuesta escrita');
            check((await stored()).attempts.length===count,'Recargar duplica intentos');
            pauseTest=true;
          }
          await page.getByRole('button',{name:'Comprobar',exact:true}).click();
        }
      }
      const state=await stored();
      check(state.feedback!==null,`No hay feedback en ${id}`);
      if(mode==='guided')check(state.attempts.at(-1).assisted===true,'La práctica guiada cuenta como independiente');
      if(mode==='review'&&block===5)await page.screenshot({path:'output/playwright/inicio-cero/repaso-feedback-1440.png',fullPage:true});
      await page.getByRole('button',{name:/^(Siguiente|Ver cierre del tramo)$/,exact:false}).click();
    }
    check((await stored()).completed.length===block+1,`El cierre no registra el tramo ${block+1}`);
    if(block<5)await page.getByRole('button',{name:'Continuar',exact:true}).click();
  }
  const completed=await stored();
  check(completed.attempts.length===36,'Número incorrecto de intentos del recorrido completo');
  check(completed.attempts.filter(a=>a.mode==='review').length===13,'Faltan repasos reales de sesión');
  check(completed.attempts.every(a=>Date.parse(a.at)>=startedAt&&Date.parse(a.at)<=Date.now()),'Fechas de intentos inventadas');
  check(wrongTest&&hintTest&&padTest&&pauseTest&&omitTest&&compositionTest,'Faltó un caso de interacción');
  await page.screenshot({path:'output/playwright/inicio-cero/cierre-1440.png',fullPage:true});
  await open('historial');
  check(await page.locator('.beginner-history-row').count()===36,'Historial no corresponde a los intentos');
  await page.getByRole('combobox',{name:'Modalidad del historial',exact:true}).selectOption('Escritura');
  check(await page.locator('.beginner-history-row').count()===completed.attempts.filter(a=>a.kind==='writing').length,'El historial mezcla modalidades');
  await page.setViewportSize({width:390,height:844});
  await page.screenshot({path:'output/playwright/inicio-cero/historial-con-intentos-390.png',fullPage:true});
  await open('inicio');
  await page.getByRole('button',{name:'Abrir navegación',exact:true}).click();
  await page.getByRole('link',{name:'Repasos',exact:true}).click();
  await page.getByRole('button',{name:'Abrir navegación',exact:true}).waitFor();
  await page.locator('.sidebar-content').waitFor({state:'hidden'});
  check(await page.locator('.sidebar-content').isVisible()===false,'El menú móvil no cierra');
  await page.getByRole('button',{name:'Hacer otro repaso combinado',exact:true}).click();
  check((await stored()).round===1,'El repaso adicional no comienza otra ronda');
  await page.getByRole('button',{name:'Empezar repaso',exact:true}).click();
  await page.locator('#beginner-answer').fill('ki');
  await page.getByRole('button',{name:'Comprobar',exact:true}).click();
  check((await stored()).attempts.length===37,'El repaso adicional borra o duplica el historial');
  await open('ajustes');
  await page.getByLabel('Tema',{exact:true}).selectOption('dark');
  await page.screenshot({path:'output/playwright/inicio-cero/ajustes-oscuro-390.png',fullPage:true});
  await page.setViewportSize({width:1440,height:1000});
  await page.goto(`${base}galeria.html#lectura`);
  await page.getByRole('heading',{name:'Una petición cotidiana.',exact:true}).waitFor();
  check(await page.getByLabel('Pantalla de prueba',{exact:true}).isVisible(),'La galería previa dejó de estar disponible');
  await open('inicio');
  await page.getByRole('link',{name:'Ir al contenido',exact:true}).focus();
  await page.keyboard.press('Enter');
  check(await page.evaluate(()=>document.activeElement.id==='main'&&location.hash==='#inicio'),'El salto al contenido no conserva vista y foco');
  check(errors.length===0,`Errores de página o recursos: ${errors.join('; ')}`);
  return {browser:await page.context().browser().version(),screens:matrix.length,courseTasks:35,attemptsInWalkthrough:completed.attempts.length,reviewAttempts:completed.attempts.filter(a=>a.mode==='review').length,failures,errors,matrix};
}
