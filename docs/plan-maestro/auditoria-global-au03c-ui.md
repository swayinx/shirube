# AU-03c R2 — G1.2: UI, teclado y accesibilidad

**Fecha:** 2026-10-22, America/Lima. **Clase M**, auditoría focal independiente, modo NORMAL, sin goal ni agentes. **Selección observada en catálogo T3:** codex / gpt-6.1-sol, reasoningEffort=max, serviceTier=default; interactionMode=default. No se cambió modelo/esfuerzo ni se consultó otro proveedor.

**Dictamen: G1-G y la salida compuesta G1.2 NO RATIFICADOS íntegramente.** La app integral permite la muestra de navegación, plegado, edición, ayuda, pausa/checkpoint y guardado. Se verifican cuatro temas descubiertos, reflow de la muestra y el envío abierto normal sin nota. Hay tres familias de fallos actuales: foco/continuación por teclado, una segunda selección de «Continuar» que contradice al selector dueño, y una solución visible que se acredita como recuperación independiente. Los positivos no cierran los contratos compuestos ni los hallazgos anteriores.

**G0/G1 siguen sin ratificación íntegra; G4 NO APROBABLE y D05–D08 bloqueados.** No se implementa ningún correctivo, produce contenido, promueve a revisado/usado, aprueba pronunciación ni cierra/abre etapas. Siguiente encargo: **AU-04a, G2 curricular/editorial, sin iniciarlo**. [Matriz](auditoria-global-g0-g8.md) · [plan final](plan-final-curso-completo.md).

## 1. Ronda, corte y propiedad

| Dato | Registro propio o procedencia explícita |
|---|---|
| Worktree propio | /home/chris/.t3/worktrees/shirube/t3-8e325792 |
| HEAD inicial / corte auditado | 37e480563c5eee7ecab9753d89437ef1456c6eb5 |
| Árbol inicial | 9fce8ec7a376519b30cb156881acb10f6b0cc1c0 |
| Congelación | 2026-10-22T17:29:43.570941Z; git status --short --untracked-files=all vacío |
| Producto | Idéntico a a219b96: src=36cb2f5d0b63576356951fa4f3849eeea78f3eff; scripts=8d32f9ac82e982b68f312ae0992f9acd4008751a; prototipo-ui=2d82170034a3c45bd4728212d7e8b5279c2b85f0 |
| Raíz compartido | /home/chris/Projects/shirube, mismo HEAD inicial, sin cambios tracked y ocho informes no seguidos; rutas/bytes congelados en T/freeze.json. No se copian/versionan ni se hace merge/cherry-pick allí |
| Propiedad | Solo este informe, cuatro filas contrastadas/registro de la matriz, estado breve y una línea de continuidad; ninguna ficha/capacidad de producto cambia |
| Catálogo vivo R2 | parentThreadId de respaldo: thread:delegated-task:command%3Amcp%3Acf3f177a-b923-4754-844e-eb6b9952472c%3Adelegate-task%3Ashirube-global-au03c-ui-sol-37e4805-r2-resume. El taskId público lo conserva el padre; no se deduce de ese thread |
| Entorno | Linux 7.2.8-9-omarchy, x86_64; Node v26.8.2; npm 11.19.1; Vite 8.3.4; Chromium 155.0.8059.12, Playwright ya instalado, headless, locale es-PE |
| Temporal | T = /tmp/shirube-au03c-r2-3jvmhz5c. QA registrada 17:33:08–17:52:11 UTC, 12:33–12:52 Lima |
| Cierre | Un único commit documental; HEAD/árbol/status finales se entregan después del commit, evitando un SHA autorreferente en el informe |

**R1 no produjo dictamen.** Según el brief y la comprobación del coordinador, el taskId node:delegated-task:command%3Amcp%3A36d0e3a2-7f9b-4fb0-b68d-702959067df8%3Adelegate-task%3Ashirube-global-au03c-ui-sol-37e4805-r1-20261022 terminó failed/result_available con «You’ve hit your usage limit… try again at Oct 27th, 2026 1:34 AM.». Su worktree t3-c81c5a5c quedó limpio en 37e4805, sin informe/commit nuevo y sin hijos pendientes, según esa fuente. **R2 es una ronda nueva tras cuota, no una reauditoría de un parche ni dos fallos del mismo correctivo.** AU-01 R1 Argon también agotó cuota sin análisis; no se reintenta Argon, agy ni otro proveedor. La autorización sustituta R-GATE/TR175 se recibe del brief y la matriz: step_index175, hash de contenido a52bee678ad5010a3b3cf6ac684828be4d05d4a5cc68194213eaae28ca8a3e25. No se presenta como consulta nueva.

Leídos completos [A1 R1–R10](auditoria-n3-d01-d04-a219b96.md), [AU-01 H01–H04](auditoria-global-au01-g0.md), [AU-02 H01–H05](auditoria-global-au02-g11.md), [AU-03a H01–H08](auditoria-global-au03a-g12.md) y [AU-03b H01–H06](auditoria-global-au03b-medios.md). Ningún correctivo/respuesta posterior se ha aplicado. Se conservan atribuidos: orden anterior/usable pendiente; incompatibilidad posicional, identidad y linaje; disposición N3/T, pool y guardias; enseñanza futura, outcome abierto, seeking, voces y selector de audio. **No se repiten** perf, pool, perfiles20k, comparación de 432 posiciones/bancos, simulador completo ni muestra lingüística.

Fuentes de contrato: AGENTS, estado, filas AG-G1-G/12 e INV-07/10 y brief de la matriz; plan final/prompts-goal-luna/reglas, guía y protocolo de recursos; ejecuciones G1.2/G2 y D10; fichas PERF/UI, elegibilidad, recorrido, enseñanza, repasos, temas y entrada/IME. Cabecera y entradas G1.2/G2/AU pertinentes de continuidad, sin releer todo el historial. R-GATE original leído por absoluta /home/chris/Projects/shirube/docs/plan-maestro/revision-argon-g1.md, SHA-256 0b505a9f8e82aac6e8957269586398883ab62822df3c31035b33fc4711c34fe3; permanece ajeno/no seguido. Ponytail lite, depuración de causa y verificación antes del cierre; ninguna fase de implementación.

## 2. Preparación, navegador y fronteras de la muestra

T/head se extrae de git archive HEAD. Se enlazan las dependencias existentes del raíz, se copian sus **259 derivados editoriales** y se enlazan en lectura los **1.397 Ogg** ignorados. Lockfile raíz/worktree idéntico: SHA-256 **20cc1062321ff5b9feebee88019f9a974a5c130200b191e6bc5029fa5e376b26**. Huellas individuales en T/input-hashes.json. Su ausencia en el worktree era preparación, no defecto probado. No se instala, descarga, regenera, sintetiza ni compila el producto.

Único servidor: **127.0.0.1:5197**, Vite programático con configFile=false, caché dentro de T, watch=null y hmr=false; no npm dev ni configuración persistente. Sirve los bytes originales copiados de **index.html → src/main.tsx → BeginnerApp**, con bootstrap, carga diferida, elegibilidad, hook/cola y store reales. **No es una fixture que sustituya esos componentes o su dispatch.** El aviso de Vite sobre envFile deprecado pertenece al auxiliar temporal.

T3 primero: preview_status sin pestaña; preview_open con about:blank rechazó «Invalid preview URL (parse: https:; input length 11).». Se corrigió el argumento omitiendo URL y abrió pestaña propia Incognito; preview_navigate al servidor funcionó. **Dos preview_snapshot consecutivos en ese mismo paso** fallaron con el texto real **«Preview automation snapshot timed out after 15000ms.»**. Entonces se usó el fallback autorizado a Playwright/Chromium instalado en /home/chris/.npm/_npx/31e32ef8478fbf80/node_modules/playwright/index.mjs, sin skills de UI ni descarga. La pestaña T3 se cerró.

Chromium se lanza nuevo, sin userDataDir ni perfil persistente; browser.newContext crea el contexto efímero. Solo allí se usan estos perfiles, todos rotulados QA:

| Perfil sintético | Preparación y alcance | Resultado contado desde el store |
|---|---|---:|
| QA AU-03c R2 sintético | Perfil vacío renombrado mediante Ajustes; vocales, error/reintento, repaso, escritura y checkpoints recorridos por UI | 9 intentos / 2 presentaciones |
| QA AU-03c D12 preparada | Perfil creado por UI; API original openLesson(taskIndex=19) + beginLessonPractice + saveProfileState; recarga real y bootstrap antes de interactuar | 2 envíos abiertos / 1 presentación |
| QA AU-03c escucha preparada | Perfil creado por UI; preparación equivalente para una tarea auditiva existente disponible y recarga real | 1 intento / 1 presentación |

**Total propio: tres perfiles, doce intentos y cuatro presentaciones**, con fechas de ejecución reales generadas por las APIs. Nunca aprendizaje humano. Los dos perfiles preparados ejercitan reanudación preview con datos QA válidos, **no prueban haber cursado sus prerrequisitos ni la elegibilidad natural de N5 D12**. No se inyecta un resultado correct en una abierta ni se altera su identidad/outcome, catálogos o medios. El perfil natural y los otros perfiles conservan sus prefijos. No se abre un origen/perfil de alumnos.

## 3. Resultado por requisito y fuente dueña

| ID / subcriterio | Estado, evidencia actual y límite |
|---|---|
| AG-G1-G, niveles y montaje | **Verificado focal:** courseRoute → UnitCards conserva 82 unidades: F46/N5 19/N4 13/N3 4/N2 0/N1 0. Paridad de nivel contra los shards: 82/82. Tab/Shift+Tab/Enter alternan grupos; abrir otro cierra el anterior. Solo la cuadrícula abierta monta tarjetas, cerradas=0. H2 de nivel, H3 de tarjeta y ChevronDown decorativo aria-hidden correctos |
| AG-G1-G, ámbito F–N1 | **Parcial / pendiente:** loadedCourseLevels contiene seis bandas; UnitCards filtra grupos vacíos y el selector actual muestra cuatro. N2/N1 no tienen unidades que permitan una interacción curricular real; siguen **bloqueados por dependencias**, no excluidos ni contabilizados como contenido. Temario sí ofrece las seis bandas, con N1 explícitamente 0 unidades/0 revisadas/0 disponibles |
| AG-G1-G, «continuar» | Botón presente y operable con mouse/teclado; **fallido semánticamente**, H02. Solo se verifica su presencia en la entrada de la vista, no un requisito sticky inexistente |
| AG-G1-G, foco | **Fallido**, H01: resultado enfoca H1; explicación/acción móvil fuera del viewport; entrada/salida de nivel editorial deja BODY. El plegado y la selección de unidad conservan foco en sus casos positivos |
| AG-G1-12 | **Fallido compuesto:** J/I y D/E/H siguen sin ratificación por AU-03a/b; AU-02 conserva fallos compartidos y esta ronda añade G/UI. Builds H12/H2 son históricos, no ejecutados aquí; ninguna ficha ni dependencia se eleva |
| AG-INV-07, teclado/IME/tiempo | **Fallido compuesto** por H01, con positivos focales de edición/composición/repetición y ausencia de temporizadores de estudio/nota por velocidad en la muestra. **Pendiente humano/físico:** IME real, lector, dispositivos y otros motores |
| AG-INV-10, fuente única | **Fallido compuesto:** temas, tamaño, medios y datos de ruta consumen sus dueños; H02 duplica el selector y H03 incrusta una respuesta curricular en la vista. Densidad/alias anteriores siguen abiertos. check:themes 0 no prueba ausencia total de hardcoding |
| Modelos, transcripción y portadas | **Verificado focal** de ocultación en abierta/escucha y ausencia de imágenes en práctica; **fallido en recuperación de あ**, H03. Modelos guiados visibles se registran como apoyo. Ninguna pronunciación aprobada |
| Pausa/recarga/checkpoint | **Verificado focal integral:** borrador, ronda, taskIds de repaso y buffer latino sobreviven. No certifica todos los estados posibles, almacenamiento físico universal ni compatibilidad histórica ya fallida |
| Correcciones, producción y revisión/uso humanos como entregable | **No aplicable a esta auditoría** por exclusión expresa. Las obligaciones futuras del producto permanecen vigentes y bloqueadas según dependencias |

**Montaje no equivale a todo el DOM por nivel:** además de la cuadrícula abierta, Recorrido conserva el detalle seleccionado y **85 controles de repaso** transversales fuera de esas cuadrículas. No se atribuye a la condición de UnitCards un desmontaje de todo el catálogo o del read-model. No se mide rendimiento ni se reinterpretan ruta pedagógica y posiciones Session v1 como una sola estructura.

## 4. Recorridos e interacción propia

URLs del servidor anterior, fechas de esta ronda; nombres de evidencia relativos a T. Las referencias a foco se tomaron de document.activeElement y su rectángulo, junto con interacción y capturas inspeccionadas.

| Recorrido / tarea | Acciones y foco antes → después | Resultado / evidencia |
|---|---|---|
| /#inicio → /#curso | Enlace Tu recorrido + Enter; foco en enlace → Ver explicación. N5/N4/N3/F: Enter abre, Tab a primera tarjeta, Shift+Tab al toggle; Enter en tarjeta → H2 del detalle | 46/19/13/4 tarjetas según grupo; ninguna en cerradas. Al abrir otro grupo, el anterior se cierra y desmonta; 01/02/03/04-*.json |
| /#curso → /#estudio, demo.vowels | Continuar recorrido con Enter; dos pasos docentes y comienzo de práctica | Foco en acciones docentes y luego input. Primer botón y segundo fuera de pantalla a 1440×900, H01; 05/06/07-*.json |
| Lectura, independent.reading.kana.i | compositionstart + Enter, compositionend + confirmación, siguiente Enter; se mantiene Enter y se repite con acción de resultado enfocada explícitamente | Intentos 6 → 6 → 6 → 7; taskIndex 5 no salta por repetición. Eventos sintéticos y teclado automatizado, **no IME físico**; 13-composition-repeat.json |
| Ayuda, independent.reading.kana.u | Input → Tab No lo recuerdo → Tab Comprobar → Tab Ayuda; Enter abre; Tab recorre controles; Escape cierra → Ayuda | Ningún control de fondo recibió foco; Chromium pasó por BODY en el límite del ciclo nativo antes de volver a controles del modal, sin certificar tecnología asistiva. Acierto asistido, no recuperación; 10-help-keyboard.json |
| Corrección, independent.reading.kana.o | Respuesta x → Reintentar → o; controles con mouse y teclado | Error anterior intacto; nuevo acierto assisted=true/correction=true y texto «Correcto tras la corrección»; 12-retry-state.json |
| /#repasos, review.all.obj.kana.o.kana-decoding | Enlace + Enter → Recuperar pendientes (1); Enter inicia pregunta directamente → input. Escribir o, Pausar; cambiar a vocales; recargar; Retomar repaso pausado + Enter | Checkpoint y reanudación conservan answer=o, round=3, taskIndex=0 y reviewTaskIds exactos. Tras responder, pendientes 1→0 y disponibles 4→5; 16/17/18-*.json |
| /#historial | Enlace Mi aprendizaje + Enter → H1; seleccionar unidad vocales y habilidad lectura | 9 registros, 8 aciertos/1 error, ayudas/reintento separados y fechas reales de QA. Los filtros no crean eventos; 19-history*.json |
| /#ajustes | Cuatro opciones del select iguales a themes descubierto por glob; aplicar cada opción. Range con ArrowRight y End; recargar | Grafito dark; Matcha/Papel/Tinta light. Tamaño 26→28→36, persistencia en dos claves propias; 20-theme-settings.json |
| Escritura guided.writing.word.ie | ie; Home+a; seleccionar con Shift+ArrowRight y reemplazar; portapapeles de ese Chromium + Ctrl+V; borrado | いえ (cursor2) → あいえ (1) → selección[1,2] → あおえ (2); pegar koe → こえ (2); borrar → え (0). k/pendingLatin[0,k] sobrevive pausa/recarga y a completa か; 23-writing-input.json |
| Ayuda de escritura a 320×740 | Abrir teclado de apoyo; enfocar Insertar あ + Enter | Cierra diálogo y vuelve al input, marca apoyo, sin envío; 24-mobile-writing.json |
| Abierta D12, text.task.n5.d12.station-route.inference | Arranque integral desde QA preparada; vacío no envía; composición no envía; Enter añade línea; Ctrl+Enter envía | Campo/modelo/stimulus ja, consigna hereda es. Modelo y tres criterios solo tras enviar; submitted-for-review, total=0/percent=null, cero independentRecall para su objetivo. Foco acaba en H1, H01. Siguiente abierta vuelve a ocultar modelo; 25/26-*.json |
| D12 directions-dialogue.south-exit | Tras segunda abierta enviada, Continuar | Sin audio ofrecido, input/Comprobar/No lo recuerdo deshabilitados; sin transcript/modelo/imagen. Sus medios siguen planned; 27-planned-controls.json |
| Escucha content.word.n5.d01.basu.listening.word | QA preparada, input bloqueado; foco en control audio nativo + Espacio → reproducción completa → foco input; escribir autobús y Enter | played=[0,0.571833], ended real, sin seeking ni despacho artificial de ended. Antes no transcript, después バス con lang=ja. Label «Audio en japonés, turno 1 de 1»; 28/29-*.json |
| /#temario → N1 → N1.01 | Enter en Explorar N1 → BODY; Enter en capítulo → H3 N1.01; Volver a niveles → BODY | 0 unidades/0 revisadas/0 disponibles; «Referencia editorial», no progreso. Objetos completos de perfiles idénticos antes/después de consulta. Falta restauración de foco, H01; 30-editorial.json |
| /#curso a 320×740, perfil de escucha | Navegar desde Ajustes mediante menú y Enter | Foco Retomar actividad en y=25620,77; continúa fuera del viewport aunque el documento no desborde horizontalmente; 31-route-mobile.json |

Se recorrieron las seis superficies solicitadas **Inicio→Recorrido→Estudio→Repasos→Mi aprendizaje→Ajustes**, con ramificaciones de pausa/reanudación y Temario. No se visitaron páginas externas de fuentes/licencias ni se publicaron datos.

**Reflow/zoom:** Inicio, Recorrido, Repasos, Mi aprendizaje, Ajustes y Estudio a 320×740, Grafito y tamaño japonés 36: scrollWidth=320 en la muestra; capturas de Ajustes/práctica inspeccionadas. A 1440×900 se inspeccionaron Recorrido y la fuga de あ. Ctrl+Equal en headless no cambió innerWidth=1440/devicePixelRatio=1/zoom=1: **zoom nativo pendiente**. CSS zoom=2 en Ajustes es solo un ensayo auxiliar de ampliación, sin desborde en ese caso; no se presenta como zoom del navegador ni como reflow certificado de toda la app.

## 5. Hallazgos actuales y correcciones PROPUESTAS

### AU03c-H01 — Alta: el foco pierde la acción o queda fuera de vista

**Fuentes:** [controlador:70](../../prototipo-ui/inicio-cero.tsx#L70), [focus preventScroll:74](../../prototipo-ui/inicio-cero.tsx#L74); [efecto del campo:60](../../prototipo-ui/beginner-practice.tsx#L60), [Continuar abierta:120](../../prototipo-ui/beginner-practice.tsx#L120), [Siguiente:188](../../prototipo-ui/beginner-practice.tsx#L188); [explicación:20](../../prototipo-ui/study-introduction.tsx#L20); [selector editorial:35](../../prototipo-ui/course-syllabus.tsx#L35) y [regreso:47](../../prototipo-ui/course-syllabus.tsx#L47).

**Contraejemplos integrales:**

1. En guided.reading.kana.a/u, el primer Enter registra la respuesta. El foco final es **H1 «Tu resultado.»**, no Siguiente. Otro Enter conserva taskIndex y no avanza, aunque la pantalla dice «Enter continúa». También ocurre tras el envío abierto y la escucha real. El guion que esperaba la pregunta siguiente expiró; la inspección y la repetición con mouse confirmaron el mismo foco. Tab permite llegar a las acciones: no se afirma inaccesibilidad total del teclado.
2. En la primera explicación de vocales, el botón enfocado está en **y=1328,36** con viewport de 900 px; segundo paso, **y=907,72**. A 320×740, Recorrido enfoca Retomar actividad en **y=25620,77**. El nodo tiene foco pero no es visible. No es un fallo de contraste ni falta de desborde horizontal.
3. En Temario, Enter en N1 desmonta la tarjeta enfocada y deja **BODY**. Volver a niveles vuelve a dejar BODY, sin devolver el foco a N1. Abrir N1.01 sí enfoca el H3 correctamente, por lo que se acota la brecha a esas transiciones.

**Causa compartida:** la gestión de foco no tiene un contrato coherente entre controlador y vistas. El hijo enfoca su botón de resultado; después el efecto del padre busca data-primary-action, ausente en los botones de práctica, y cae al H1. La política actual se localiza por blame en 799143b. Además, preventScroll y scrollTo(0,0) en enseñanza separan foco/viewport; la vista editorial solo cambia estado y desmonta el control sin destino/restauración. La comprobación de componentes aislados de AU-03b omitía este controlador y no podía acreditar esta frontera.

**PROPUESTA, sin implementar:** acordar una sola responsabilidad de foco por transición entre controlador y vistas, identificar la acción primaria real y coordinar foco/scroll para que sea visible. Guardar/devolver el control de origen al cambiar niveles editoriales. Probar en la app integral envío→segundo Enter, contenido diferido y retorno/viewport estrecho. Conservar las guardas de composición y repetición; no añadir timers ni atajos de letras.

### AU03c-H02 — Media: «Continuar recorrido» usa otro selector y reabre contenido terminado

**Fuentes:** [CourseRouteView:20](../../prototipo-ui/course-route.tsx#L20), [selector siguiente dueño:193](../../src/course/eligibility.ts#L193), [overview:35](../../src/course/overview.ts#L35) y [controlador Inicio:89](../../prototipo-ui/inicio-cero.tsx#L89).

**Contraejemplo:** tras completar demo.vowels, completed=[demo.vowels], phase=complete y sin una actividad en curso, courseOverview.next devuelve **kind=learn, lessonId=batch.katakana.vowels-row** para esta evidencia. Al entrar a Recorrido y activar su «Continuar recorrido», abre **demo.vowels, phase=intro**. No sigue el siguiente paso propuesto por Inicio. T/15-route-continue.json conserva ambos read-model/resultado de la misma sesión.

**Causa compartida:** la vista recorre route.units y elige la primera lección eligible, incluidas las completed. Duplica una decisión de nextLearningStep y usa el orden del catálogo de unidades, distinto del orden pedagógico. No es la regresión posicional de AU-02 ni una nueva comparación de las 432 posiciones.

**PROPUESTA:** hacer consumir a Recorrido la decisión del selector dueño, incluyendo resume/learn/review/blocked/complete y las compuertas existentes; distinguir de una acción explícita de repetir. Mantener lessons[]/IDs/prefijos y el orden persistido intactos. Verificar sobre la sesión descrita y una actividad pausada; no reordenar el catálogo para disimularlo.

### AU03c-H03 — Alta: un ejemplo fijo revela あ → a durante recuperación independiente

**Fuentes:** [fallback de consigna:146](../../prototipo-ui/beginner-practice.tsx#L146), [modelo guiado separado:153](../../prototipo-ui/beginner-practice.tsx#L153), [registro común:154](../../src/course/session.ts#L154) y [hechos de elegibilidad:49](../../src/course/eligibility.ts#L49).

**Contraejemplo real de UI:** demo.vowels / **independent.reading.kana.a**, pregunta 4/7, muestra «Por tu cuenta», el estímulo あ y **«Escribe la lectura con letras latinas; por ejemplo, あ → a.»**, sin abrir Ayuda. Enviar a crea el intento 49a61bef-e4de-4eeb-820f-2d3f53eb4f7f, **2026-10-22T17:38:39.667Z**, mode=independent, assisted=false, correction=false, outcome=correct. learningFacts añade independentRecall de obj.kana.a.kana-decoding/reading con ese attemptId. La captura inspeccionada muestra la solución a simple vista. No basta con que .practice-guided y las portadas estén ausentes.

**Causa compartida:** contenido/respuesta curricular literal en el fallback de la vista, aplicado también a tareas independientes sin task.prompt. El modelo no pasa por la condición de apoyo ni el registro de ayuda. Blame sitúa el literal en 13357d7, anterior a G1: es un fallo actual, **no atribuido a la producción N3**. La guardia de paletas no busca este tipo de hardcoding.

**PROPUESTA:** retirar modelos resueltos del mensaje de recuperación común; dar instrucciones de formato mediante su contrato/fuente dueña y reservar el ejemplo resuelto para enseñanza/apoyo explícito. Revisar la familia consumidora con la tarea activa y el read-model de evidencia. No añadir una excepción para kana.a al evaluador, borrar intentos anteriores ni reasignarles otra modalidad.

Las propuestas anteriores requieren encargo separado del coordinador. No se aplicó ninguna.

## 6. R-GATE: hallazgo → respuesta/commit → prueba → hueco

| Antecedente | Respuesta localizada | Prueba propia actual / disposición |
|---|---|---|
| C6, H2/H3 e icono de niveles | b990ee5 cambia tarjetas a H3 y añade aria-hidden; diff leído | **Verificado focal:** H2 de nivel/H3 de unidad, icono decorativo, teclado del plegado y detalle. **No cierra foco global:** H01 |
| C6, idioma de abierta | b990ee5 deja stimulus ja y pregunta sin ja | **Verificado integral** en la QA preparada D12: estímulo/modelo/campo ja, consigna es heredado. No lector real ni revisión lingüística |
| C6, secuencia/identidad de tarea de audio | b990ee5 corrige avance y usa key por tarea; AU-03b contrastó secuencia de dos clips en fixture | Esta ronda añade **control nativo por teclado de una pista disponible** en app integral y bloqueo de D12 planned. **Pendiente** secuencia curricular de varias voces: ningún diálogo texts actual dispone de sus audios. H04 de AU-03b sigue fallido; **no se repite seeking** |
| O1, nivel y carga estática | Sin respuesta correctiva nueva; course-shards.ts conserva seis imports; route.ts:155 deriva primer nivel mientras sharder:35 escoge primero por rango | 82 unidades actuales coinciden con sus shards; **opcional pendiente** por duplicación de derivación. No nuevo build, rendimiento, carga dinámica ni certificación del presupuesto; mantener D10 antes de bootstrap |
| O2, cabecera de ejecución G1 | ejecucion-g1.md sigue en ec23df3, con «G1.2 pendiente y sin iniciar»; no enlaza su ejecución posterior | **Opcional no resuelto en esa cabecera**. El estado/matriz distinguen hoy historia y resultado actual; no se reescribe el documento fuera de propiedad ni se convierte el cierre histórico en aprobación |
| B1–B4/C1–C5 y objeciones previas | Cambios y dictámenes trazados en AU-01/02/03a/03b | Se conservan sus fallos y límites íntegros, sin respuestas aplicadas nuevas; no se absuelven por estos positivos de UI |

## 7. Comandos, códigos y huellas de esta ronda

Comandos iniciales: pwd; git status --short --untracked-files=all; git rev-parse HEAD HEAD^{tree}; git rev-parse HEAD:src HEAD:scripts HEAD:prototipo-ui; git diff/ls-files y lectura por rg/cat/sed/nl. Código **0**, salvo búsquedas auxiliares de rutas ausentes indicadas abajo. Python stdlib congeló y comparó bytes, extrajo git archive y contó el store/modelos; no generó contenido.

| Comando / cwd | Código / alcance |
|---|---|
| node /tmp/shirube-au03c-r2-3jvmhz5c/head/serve-audit.mjs | Servidor listo; terminación propia SIGTERM **143**, puerto después connect_ex=111. No build ni fallo de producto por ese cierre |
| node /tmp/shirube-au03c-r2-3jvmhz5c/driver.mjs | Sesión interactiva Playwright; 25 bloques registrados en actions.jsonl. Browser/context cerrados explícitamente, EOF final **0**. **No se presenta como suite UI verde:** hubo discrepancias y errores del guion descritos abajo |
| node scripts/check-themes.mjs, cwd T/head | **0**: cuatro temas, 18 pares por tema y 746 archivos de autoría. Mínimos impresos 4,42/4,14/4,17/3,30:1, según pares de texto/control de su contrato; no contraste compuesto universal |
| node /tmp/shirube-au03c-r2-3jvmhz5c/verify-observed.mjs focus | **1**: H1 !== BUTTON |
| node /tmp/shirube-au03c-r2-3jvmhz5c/verify-observed.mjs intro | **1**: inViewport false !== true |
| node /tmp/shirube-au03c-r2-3jvmhz5c/verify-observed.mjs continue | **1**: demo.vowels !== batch.katakana.vowels-row |
| node /tmp/shirube-au03c-r2-3jvmhz5c/verify-observed.mjs hiddenModel | **1**: solución visible en la pregunta independiente |
| node /tmp/shirube-au03c-r2-3jvmhz5c/verify-observed.mjs editorialFocus | **1**: BODY al cambiar de nivel |
| node /tmp/shirube-au03c-r2-3jvmhz5c/verify-observed.mjs reflow | **0**: ancho de documento igual al viewport en las seis superficies de esa muestra |
| git blame / git show b990ee5 -- prototipo-ui/unit-cards.tsx; git log -- docs/plan-maestro/ejecucion-g1.md | **0**, localización de respuesta/causa e historia; no reejecución del corte histórico |

verify-observed lee **las evidencias de navegación recién obtenidas**, no hace otro replay ni modifica producto. Sus cinco códigos 1 explicitan el incumplimiento; su verde reflow solo acredita el ancho observado. Hash del auxiliar: **72298ea58b2f7c62f96e70554b677812eeebea276dc79140cd3b3d3ac9441f32**. Procedimientos, campos, estados y contraejemplos esenciales están preservados en este informe, sin depender solo de /tmp.

**Errores del guion, separados del producto:** llamada inicial a listProfiles inexistente; getByLabel exacto no resolvió el label envolvente de Unidad aunque el árbol accesible sí dice combobox «Unidad»; waitFor sin first sobre cuatro toggles; carrera del bucle docente que buscó otro botón mientras ya montaba práctica; cambio de hash que no recargó el hook tras preparar D12. Se corrigieron solo los auxiliares/selectores y se hizo recarga explícita. También hubo wc/ls sobre una ficha mal nombrada y dependencias/derivados ausentes del worktree; un cat de .env inexistente dio 1, sin leer configuración. No se cuentan como defectos ni como intentos de un parche. El timeout del bloque 7 tras el segundo Enter **sí** deriva de H01 y se corroboró con las evidencias de foco. Total en actions: seis bloques con error (cinco de preparación y ese caso); **cero errores de página y cero requests fallidas** al finalizar.

| Artefacto en T | SHA-256 |
|---|---|
| actions.jsonl | a6c84b5b0c522ea58142d23dca6fe2e04ae6393e1f2cd873e3a1eca8830ff76f |
| 03-route-keyboard.json | 4b605d34d5dcd061951fe70593f756c65d9b69f722e20c7c258a552abcda9728 |
| 10-result-enter-stuck.json | cc820f3903120805eab1afcaee85a88d0fe833ef6ad8ea31cb94776b8a7f9418 |
| 11-independent-a-evidence.json | 3cb80d2113ca99c02f71c35fe992c088ae26df4fcc200d210373e6c679638d48 |
| 15-route-continue.json | 9d842951aefe41dca4a64a2fbe3c49fdbce6c41d94c5687bdcaf01c23dd00412 |
| 17-checkpoint-restored.json | 09ea80166d7cb65957cd1f63b1be8f74a33e2509012df47ed5afb64eb8ca6954 |
| 23-writing-input.json | b20bdf3ab20b8603a7eb84489c5f606a5d184bea8c9b75fd50e02e744f39f4ca |
| 26-open.json | ec5e5c9f2aa0ee7d9d805eb8c9a07e077077bc9cde0300b4ec2b79866bf7e152 |
| 28-audio-keyboard.json | 00d572ca461075f6a0d71a8e4a8b620bd7051262288055f4c729b9f1c5fdcd9a |
| 30-editorial.json | dbcf4ccd451861c3da498f834a6c1af03122d12fa84c5732e039e6a31e92960f |
| 31-route-mobile.json | de8015afdb9046b5dba711ca0b1207f252edb4e56f83e968ce500a7ed09ed128 |
| profiles-final.json | db9b7d1f985b1016c592e65aa2e39b080bc660efab922d7b7b9f4e4e80b6ffa4 |

## 8. Límites, transferencia y conservación

**Pendientes:** IME físico (Windows/macOS/Linux y teclados virtuales), Safari/WebKit y Firefox reales, lector de pantalla, dispositivos/táctil reales, zoom nativo, contraste compuesto y combinaciones fuera de la muestra. Composición/keyup/keyCode y control nativo automatizados **no acreditan** IME/pronunciación humanos ni conformidad universal. Solo se probó Ctrl+Enter en Linux, no Cmd+Enter en Mac. No se afirma evaluación de escritura manual/habla desde teclado. La consulta N1 es editorial, sin contenido curricular N1 usado.

No se ejecutaron builds general/UI, typecheck general, generadores productivos ni modos check que regeneren, simulación completa, descargas, síntesis/recodificación, Docker/VOICEVOX, publicación, configuración persistente ni otras auditorías. Los checks de perf/pool/perfiles20k y compatibilidad anteriores mantienen su atribución. Sin nuevos porcentajes de revisión lingüística: **ningún contenido se promueve a revisado/usado**. La disponibilidad TTS no aprueba pronunciación. Usable/fallback de AU-01 continúa **pendiente de decisión**; no se rebaja audio disponible a refs contabilizadas.

**Transferencia al coordinador:** conservar H01–H03 para un encargo separado de corrección y reauditoría integral, además de todas las objeciones anteriores sin resolver. Siguiente diagnóstico ordenado: **AU-04a G2 curricular/editorial** con sus fuentes y filas originales; este informe no lo inicia ni autoriza D05–D08.

**Cierre documental comprobado (2026-10-22, 18:02 UTC):** whitelist de cuatro documentos; **90 IDs** conservados, solo **cuatro filas** de requisitos modificadas y las otras **86** intactas; contratos, dueños, dependencias y pruebas exigidas sin cambios. **48 enlaces/anchors** nuevos o de líneas modificadas válidos; **una línea** añadida a continuidad y estado de **76 líneas**. git diff --check: **0**; el cotejo se repite sobre lo preparado para commit. Conservan SHA-256 los **1.918 tracked iniciales fuera de propiedad**, los **1.921 tracked del raíz**, sus **ocho informes ajenos**, los **259 derivados editoriales** y los **1.397 Ogg** usados en lectura. Registro T/docs-verification.json, código **0**. Servidor y contexto propios cerrados; T3 sin pestañas y puerto local sin listener. HEAD/árbol/status finales se entregan al padre tras el único commit documental; sin merge/cherry-pick.
