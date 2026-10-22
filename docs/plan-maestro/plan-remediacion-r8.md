# Remediación editorial R8 — N4

**Clase:** L por cambio transversal de tareas y regeneración. **Etapa:** G3/N4;
el trabajo no declara G3 cerrado ni comienza G4. **Base:** auditoría Sol 6.1
del SHA `40d17d7ca5f4e3eaa532c8740dacf89033ede461`: 0/70 graves, 49
moderados y 7 leves. El umbral grave pasa; las correcciones editoriales aún
requieren aplicación.

## Contrato y alcance

1. En las proyecciones léxicas comunes, identificar sin revelar la respuesta
   qué lema se consulta, pedir lectura de diccionario en contextos flexionados
   y mostrar la glosa española en el cloze contextual. Versionar cada tarea cuyo
   prompt, estímulo o aceptación cambie; conservar IDs y todos los intentos
   anteriores, que no contarán como evidencia de la revisión nueva.
2. Aplicar las correcciones de R8 a las filas muestreadas de gramática y textos
   en sus tablas dueñas; regenerar lotes, catálogo, shards y payloads desde las
   fuentes. No añadir excepciones por palabra al evaluador.
3. Mantener `validado` y revisión humana `draft`. Los audios `planned` no se
   publican ni se tratan como escuchados; cualquier respuesta de audio pendiente
   queda registrada para antes de habilitar esos clips.

## Criterios de aceptación

- Las 70 filas quedan trazadas: defectos corregidos en fuentes/proyección o
  diferidos explícitamente por una dependencia real; IDs de currículo y Session
  v1 permanecen idénticos.
- Fixtures cubren pista semántica, lectura de lema, historial anterior y tareas
  gramaticales/textuales modificadas. Pasan validación de lotes/payloads,
  simulación F→N4, `build:ui` y build completo.
- Una muestra de cinco lecciones abre en navegador; Mi aprendizaje/Repasos
  excluyen las revisiones históricas donde cambió el contrato.
- Se actualizan ficha, estado y continuidad. G3 solo se cierra si las demás
  salidas vigentes también tienen evidencia; la auditoría de IA no marca filas
  como `revisado`.

## Resultado de ejecución (2026-10-21)

**Implementado y comprobado:** proyección compartida con significado/lectura
explícitos, cloze que oculta el lema y revisiones 2/3; correcciones de gramática
y textos de la muestra, con revisiones en las tareas afectadas. Se añadieron
alternativas españolas para respuestas auditivas declaradas; sus clips siguen
`planned`. IDs editoriales y Session v1 se conservan. Los derivados están
regenerados.

**Evidencia:** validación de 24 tablas, `check:texts`, `check:content-batches`,
`check:lesson-payloads`, guards globales, simulación F→N4, muestra Chromium de
cinco lecciones con tarea inicial habilitada y sin intentos añadidos,
`build:ui` y `npm run build` pasan. Reauditoría R8 en el SHA indicado arriba:
0/70 graves. Persisten como límites los 75 audios `planned`, revisión humana
`draft` y +595 lemas globales netos explicados por 139 repeticiones de forma/
lectura con objetivos propios N4. G3 queda cerrado por sus salidas técnicas y
muestrales; G4 puede iniciar según `alcance-n3.md`. No se declara contenido
`revisado` ni `usado`.
