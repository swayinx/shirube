// Ejecutar con Playwright CLI: run-code --filename=prototipo-ui/verificar-navegador.js
// Comprueba la maqueta; no usa el almacenamiento ni el motor de aprendizaje.
async page => {
  const base = 'http://127.0.0.1:5174/galeria.html';
  const screens = ['inicio','temario','explicacion','respuesta','lectura','escucha','habla','trazo','repasos','historial','ajustes','referencias'];
  const sizes = [[1440,1000],[1024,768],[768,1024],[390,844],[320,740]];
  const matrix = [];
  const failures = [];
  const check = (condition, description) => { if (!condition) failures.push(description); };
  const errors = [];
  page.on('pageerror', error => errors.push(error.message));
  page.on('response', response => { if (response.status() >= 400 && response.url().startsWith('http://127.0.0.1:5174/')) errors.push(`${response.status()} ${response.url()}`); });
  async function open(screen) {
    await page.goto(`${base}#${screen}`);
    await page.locator('h1.page-title').waitFor();
    await page.waitForFunction(screen => { const select = document.querySelector('[aria-label="Pantalla de prueba"]'); const label = select?.querySelector(`option[value="${screen}"]`)?.textContent; return select?.value === screen && document.title === `Shirube · ${label} · prueba UI`; }, screen);
    await page.evaluate(async () => { await Promise.all([...document.images].map(img => img.decode().catch(() => undefined))); });
  }
  for (const [width,height] of sizes) {
    await page.setViewportSize({width,height});
    for (const screen of screens) {
      await open(screen);
      const layout = await page.evaluate(() => {
        const main = document.querySelector('main').getBoundingClientRect();
        const sidebar = document.querySelector('.sidebar').getBoundingClientRect();
        const grid = document.querySelector('.unit-grid');
        return {
          viewport: document.documentElement.clientWidth,
          scrollWidth: document.documentElement.scrollWidth,
          sidebarRight: sidebar.right,
          mainLeft: main.left,
          columns: grid ? getComputedStyle(grid).gridTemplateColumns.split(' ').length : null,
          cards: document.querySelectorAll('.unit-card').length,
          brokenImages: [...document.images].filter(img => !img.complete || img.naturalWidth === 0).map(img => img.src),
        };
      });
      matrix.push({width,height,screen,...layout});
      check(layout.scrollWidth <= layout.viewport + 1, `Desborde: ${screen} a ${width}px (${layout.scrollWidth})`);
      check(layout.brokenImages.length === 0, `Imágenes rotas: ${screen} a ${width}px`);
      if (width >= 992) check(layout.mainLeft >= layout.sidebarRight - 1, `Navegación superpuesta: ${screen} a ${width}px`);
      if (screen === 'temario' && width === 390) check(layout.columns === 2 && layout.cards === 6, 'Temario no conserva seis tarjetas en dos columnas a 390px');
      if (width === 1440 || width === 390 || (['temario','respuesta','lectura'].includes(screen) && width !== 320) || (['temario','respuesta'].includes(screen) && width === 320)) {
        await page.screenshot({path:`output/playwright/ui-combinada/${screen}-${width}.png`,fullPage:true});
      }
    }
  }
  await page.setViewportSize({width:1440,height:1000});
  await open('respuesta');
  await page.getByRole('link',{name:'Ir al contenido',exact:true}).focus();
  await page.keyboard.press('Enter');
  check(await page.evaluate(() => location.hash === '#respuesta' && document.activeElement.id === 'main'), 'El salto al contenido cambia la pantalla o no mueve el foco');
  const input = page.getByRole('textbox',{name:'Tu respuesta',exact:true});
  await input.fill('いえ');
  await input.dispatchEvent('compositionstart',{data:'い'});
  await input.dispatchEvent('keydown',{key:'Enter',code:'Enter',isComposing:true,keyCode:229});
  check(await page.locator('.feedback').count() === 0, 'Enter durante composición envía la respuesta');
  await input.dispatchEvent('compositionend',{data:'いえ'});
  await page.getByRole('button',{name:'Comprobar',exact:true}).click();
  check(await page.locator('.feedback.match').count() === 1, 'No aparece el feedback de coincidencia');
  await input.fill('あお');
  await page.getByRole('button',{name:'Comprobar',exact:true}).click();
  check(await page.locator('.feedback.retry').count() === 1, 'No aparece la corrección de ejemplo');
  await page.getByRole('button',{name:'Mostrar pista',exact:true}).click();
  check(await page.locator('.hint-box').count() === 1, 'Pista inaccesible');
  await input.fill('いえ');
  await page.getByRole('button',{name:'Comprobar',exact:true}).click();
  check(await page.locator('.feedback').innerText().then(text => text.includes('pista abierta')), 'Feedback oculta el apoyo utilizado');
  await page.screenshot({path:'output/playwright/ui-combinada/respuesta-feedback-1440.png',fullPage:true});
  await open('temario');
  await page.getByRole('searchbox',{name:'Buscar temas',exact:true}).fill('comida');
  check(await page.locator('.unit-card').count() === 1, 'Búsqueda de temario incorrecta');
  await page.locator('.unit-card').click();
  check(await page.locator('.chapter-detail').innerText().then(text => text.includes('Comida y compras')), 'El detalle no corresponde a la tarjeta');
  await open('lectura');
  await page.locator('.japanese-reading button').nth(1).click();
  check(await page.locator('.dictionary-word').innerText() === '二つ', 'La consulta contextual no cambia');
  await open('escucha');
  await page.locator('audio').evaluate(audio => audio.load());
  await page.waitForFunction(() => document.querySelector('audio').readyState >= 1);
  check(await page.locator('audio').evaluate(audio => audio.error === null), 'El audio local no carga');
  await page.getByRole('button',{name:'Ver transcripción',exact:true}).click();
  check(await page.locator('.hint-box').count() === 1, 'La transcripción no abre');
  await open('habla');
  await page.getByRole('button',{name:'Simular grabar',exact:true}).click();
  check(await page.locator('.voice-state.recording').count() === 1, 'No cambia el estado simulado de voz');
  await page.getByRole('button',{name:'Simular detener',exact:true}).click();
  check(await page.locator('.voice-state.recorded').count() === 1, 'No aparece el estado de voz lista');
  await open('trazo');
  await page.getByRole('button',{name:'Mostrar trazo de ejemplo',exact:true}).focus();
  await page.keyboard.press('Enter');
  check(await page.locator('.drawing-surface polyline').count() === 1, 'Alternativa de teclado del lienzo inaccesible');
  await page.getByRole('button',{name:'Limpiar',exact:true}).click();
  const rect = await page.locator('.drawing-surface').boundingBox();
  await page.mouse.move(rect.x+rect.width*.2,rect.y+rect.height*.5);
  await page.mouse.down();
  await page.mouse.move(rect.x+rect.width*.8,rect.y+rect.height*.5,{steps:10});
  await page.mouse.up();
  check(await page.locator('.drawing-surface polyline').count() === 1, 'El lienzo no recibe el puntero');
  await open('historial');
  await page.getByRole('combobox',{name:'Modalidad del historial',exact:true}).selectOption('Escucha');
  check(await page.locator('.history-row').count() === 1, 'El filtro de historial no separa modalidades');
  await open('ajustes');
  await page.getByLabel('Tema',{exact:true}).selectOption('dark');
  check(await page.evaluate(() => document.documentElement.dataset.bsTheme === 'dark'), 'El tema oscuro no se aplica');
  await page.getByRole('combobox',{name:'Pantalla de prueba',exact:true}).selectOption('lectura');
  await page.screenshot({path:'output/playwright/ui-combinada/lectura-oscuro-1440.png',fullPage:true});
  await open('ajustes');
  const downloadEvent = page.waitForEvent('download');
  await page.getByRole('button',{name:'Exportar configuración de prueba',exact:true}).click();
  check((await downloadEvent).suggestedFilename() === 'shirube-ui-demo.json', 'Exportación de configuración incorrecta');
  await page.setViewportSize({width:390,height:844});
  await open('inicio');
  await page.getByRole('button',{name:'Abrir navegación',exact:true}).click();
  check(await page.locator('.sidebar-content').isVisible(), 'Navegación móvil inaccesible');
  await page.getByRole('link',{name:'Temario',exact:true}).click();
  check(await page.locator('.sidebar-content').isVisible() === false, 'Navegación móvil no cierra');
  await page.setViewportSize({width:1440,height:1000});
  await open('inicio');
  check(await page.evaluate(() => localStorage.length === 0 && sessionStorage.length === 0), 'La maqueta escribe almacenamiento');
  check(errors.length === 0, `Errores de página o HTTP: ${errors.join('; ')}`);
  return {browser:await page.context().browser().version(),checks:matrix.length,failures,errors,matrix};
}
