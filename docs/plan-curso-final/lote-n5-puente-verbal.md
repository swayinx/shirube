# N5.07.1–.4 — puente verbal cortés

- **Estado vigente (2026-10-18):** integrado como borrador ejecutable en catálogo,
  ruta curricular y UI preview; sigue bloqueado para publicación y elegibilidad
  real por borrador/prerrequisitos. La autoría original y sus límites quedan
  registrados abajo; las secciones históricas de integración pendiente se
  sustituyen por «Integración y verificación vigente» al final.
- **Alcance:** cuatro partes parciales: N5.07.1 afirmativo no pasado; N5.07.2
  negativo cortés; N5.07.3 pasado afirmativo/negativo; N5.07.4 reconocimiento
  de forma de diccionario y significado. Inventario cerrado: のむ (beber),
  たべる (comer), いく (ir), する (hacer). Sin verbos compuestos, complementos,
  partículas, formas cortas, producción productiva desde diccionario ni N5.07.5–.6.
- **Contrato preparado:** una unidad y cuatro lecciones draft, cada una con
  explicación original, práctica con apoyo y recuperación independiente por
  teclado. Hay una consigna por cada verbo/forma solicitada (20 tareas en total).
  Las 16 tareas de producción usan `kind: writing` y el objetivo `written-form-production`. En la UI, `prompt` contiene la instrucción de respuesta y `Item.context` aporta el verbo y la situación/tiempo, sin repetir instrucciones. En las cuatro tareas meaning, `Item.context` solo identifica la entrada y no revela su significado. Las tareas no llevan un campo `context` propio. `acceptedAnswers` no es requisito de `writing`: `session.ts` evalúa `Item.form/forms`; `validateTaskContract` exige respuestas declaradas solo para `short-answer`. Las cuatro tareas
  de significado usan `kind: meaning`; se evalúan contra `Item.meaning/meanings`
  con NFKC, trim, minúsculas españolas y colapso de espacios. No se añaden
  sinónimos no revisados. Producción solicita forma verbal en hiragana; meaning
  en español es dimensión distinta de lectura oral. La referencia temporal «ayer» se presenta traducida porque きのう depende del prerrequisito editorial N5.06.2, fuera de este lote; no se exige como kana ni se presupone disponible. En esta demostración, las tareas afirmativas se sitúan en rutinas; no se evalúa comprensión de planes ni se atribuye tiempo futuro o presente a la terminación aislada. N5.07.4 no
  evalúa reconocimiento diccionario→～ます, solo significado desde la entrada.
  する es un representante irregular aislado, sin generalizar a compuestos.
- **Requisitos kana:** `kanaRequirements` enumera por lección cada kana realmente
  presentado o escrito. Su vínculo con objetivos canónicos y el estado de
  enseñanza/recuperación aún se deben resolver al integrar; no se declaran
  satisfechos por existencia de esos signos ni se presupone acceso por el lote.
  No se usa は: la relación nominal asociada a F.12 sigue pendiente, preparada
  pero no integrada. No hay kanji, audio, escucha, escritura manual, habla ni
  portadas asignadas; las cubiertas quedan `pending-selection`.
- **Fuentes y derechos:** Irodori Starter Grammar Notes, 入門 L5-25–26,
  [PDF oficial](https://www.irodori.jpf.go.jp/assets/data/Grammar_all.pdf),
  cotejado 2026-10-17 para prioridad de マス形, ～ません y asociación con
  diccionario; Irodori Starter L17-24,
  [PDF oficial](https://www.irodori.jpf.go.jp/assets/data/starter/pdf/X_L17_au.pdf),
  cotejado 2026-10-17 para ～ました／～ませんでした y la distinción pasado/no
  pasado. Se redactaron ejemplos y explicaciones
  propios, sin copiar ejercicios ni páginas. Copyright pertenece a The Japan
  Foundation; el paquete no redistribuye sus materiales. No hay dictamen legal
  ni revisión humana. Irodori confirma como ejemplo 飲む／飲みます y pospone
  reglas de transformación de diccionario a マス a 初級1. Las otras tres
  entradas y todas las formas se eligieron como repertorio didáctico acotado:
  requieren cotejo de especialista. Genki no se usó como respaldo de formas
  concretas.
- **Límites resueltos para revisión:** la tarea N5.07.4 evalúa significado desde
  la entrada, no conversión ni reconocimiento diccionario→～ます. する aparece
  como lexema irregular aislado, sin extender la regla a compuestos. Se conservan
  los IDs locales `batch.n5.verb.*`, `pattern.n5.verb-*`, `obj.n5.verb.*`; cualquier
  armonización con el constructor legacy se decidirá en integración, sin
  renombrado silencioso.
- **Guardia local:** `node scripts/check-n5-verb-bridge-batch.mjs` comprueba IDs
  únicos, referencias internas, fuentes/licencia/revisión draft, inventario
  cerrado, asociaciones explícitas por `inventoryId`, tareas independientes y su
  objetivo, enseñanza/práctica, requisitos kana y referencias editoriales. El
  control antifuga de significado se acota a las 4 tareas `meaning`: su única
  superficie es `Item.context`, comparada como subcadena normalizada (NFKC, trim,
  minúsculas es, espacios colapsados); no detecta sinónimos ni paráfrasis, no
  inspecciona `prompt`, formas ni texto de enseñanza y no se aplica a las tareas
  `writing` (un `Item.meaning` simplificado podría colisionar con su contexto).
  También coteja compatibilidad con `Task`, `validateTaskContract`, `matchesMeaning`, lectura romaji de cada `Item` y normalización runtime; no importa aún el catálogo porque falta adaptador. La lectura es transliteración textual draft, no una afirmación de pronunciación revisada ni audio.

La integración vigente retira `answer`/`inventoryId` del catálogo ligero y carga
formas, consignas y enseñanza mediante payload diferido; la asociación de respuesta
es por IDs declarados. No se deriva de sufijos de `task.id`.

## Integración y verificación vigente — 2026-10-18, America/Lima

Una unidad compartida `ud.n5.verb-bridge` contiene nueve partes y lecciones
N5.07.1–.4 → N5.08.1–.5, sin crear sesión nueva ni renombrar el prefijo histórico
110. El runtime ligero difiere contenido; el generador produce payloads por
lección y repaso de unidad con integridad SHA-256. El repaso reutiliza consignas
por `objectiveId`, aunque la política de dimensión/clase de tarea no coincida.
Los prerrequisitos kana usan objetivos canónicos; F.05/F.07 se enlazan donde
corresponde. La referencia temporal se muestra como «ayer» traducido, sin exigir
`きのう`. No se añadieron medios; diez portadas del paquete constan pendientes.

**Evidencia:** `check:n5-verb-bridge`, `check:n5-inflections`, `check:n5-runtime`,
`check:course`, `check:teaching`, `check:lesson-payloads`, `check:eligibility`,
`check:course-route`, `check:covers`, `check:reviews` y `check:learning-report`.
Chromium dev 4174, perfil Incognito rotulado «QA sintético N5 · no es aprendizaje»:
explicación/modelos, Ayuda sin revelar la respuesta, conversión de `hatarakimasu`
a `はたらきます` y evaluación correcta. Fixture: 18 objetivos prerequisito, 18
intentos sintéticos, 10 presentaciones; se probó una actividad, no el paquete
completo. Hubo seis timeouts de interacción por locators que dejaron de ser
válidos al cambiar de vista/pregunta; se inspeccionó el snapshot actual y se
continuó. No es QA de IME físico,
revisión humana ni evidencia de estudiante.

Las guardias focales y globales pertinentes pasan. `check:course` informa 318
ítems, 461 objetivos, 1600 tareas, 141 lecciones, 49 unidades y 68 partes;
1264 aristas sin ciclos ni referencias huérfanas. Recorrido F→N1 está documentado
en [ruta completa](ruta-completa-f-n1.md). `build:ui` pasa; `build` falla el
presupuesto inicial (209,1/200 KiB gzip) sin elevar el umbral; ambos logs están en
`output/verification/n5-verb-flexion-package-20261018/`. Límites:
revisión humana/lingüística y de derechos, portadas, medios,
otros navegadores y publicación pendientes; no se afirma cierre global N5.

## Plan original de integración (supersedido el 2026-10-18)

Este plan registraba trabajo futuro antes de integrarse. Los puntos 1–3 se
implementaron en la integración vigente arriba; el punto 4 se completó dentro de
los límites descritos. Siguen pendientes otros navegadores/IME físico y revisión
humana.

1. Añadir el adaptador `src/course/n5-verb-bridge-batch.ts` y proyección de
   enseñanza `src/course/n5-verb-bridge-teaching.ts` desde el JSON; conectar la
   carga en `src/course/course-batch-adapter.ts` y los tipos/unidad/lecciones/
   objetivos/tareas en `src/course/catalog.ts`.
2. Resolver prerrequisitos reales mediante `src/course/eligibility.ts`: mapear
  cada kana de `kanaRequirements` a IDs canónicos verificados (la unión real es
  exactamente 15 kana: `い`, `き`, `く`, `し`, `す`, `た`, `の`, `べ`, `ま`, `み`,
  `む`, `る`, `せ`, `ん`, `で`) y recuperar evidencia de
   forma/lectura pertinente. Revisar el gate independiente según reglas
   compartidas; F.12 no se puede tratar como cumplido.
3. Conectar el generador de teaching runtime en
   `scripts/generate-teaching-runtime.mjs`, registrar el check local en
   `package.json` y generar los derivados runtime/teaching, nunca editarlos a mano.
4. Ejecutar guardias de lote y catálogo, builds de UI/principal coordinados,
   verificar prefijos/identidades existentes, tareas y prerrequisitos; después
   hacer recorrido de navegador con perfil limpio, entrada japonesa por teclado
   e IME, enseñanza antes de recuperación, apoyo/corrección separados, recarga y
   ausencia de kanji no enseñado. Revisar japonés y lecturas con persona
   competente, más derechos/licencia de cualquier medio si el alcance cambia.

**Criterio de cierre:** integración aditiva con cobertura interna válida; cada
requisito kana vinculado y demostrado, objetivos/tareas con evidencia separada,
formas/variantes revisadas por especialista, cuatro lecciones accesibles tras
sus compuertas, UI y generadores correctos, recorrido real reproducible e informe
con fecha, límites y evidencia. Solo entonces coordinación curricular puede
decidir si el lote pasa de draft; este artefacto por sí mismo no publica ni hace
disponible el contenido.
