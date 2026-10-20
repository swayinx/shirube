# G1.2 — contratos de contenido, medios y UI

**Fecha:** 2026-10-20 · **Clase:** L; G1-I queda como trabajo M dentro del bloque.
**Estado:** completada. Sin migración de datos anteriores; Session v1, IDs y
`acceptedAnswers` permanecen intactos.

## Alcance y contrato

| ID | Implementación / fuente responsable | Criterio de cierre |
|---|---|---|
| G1-J | `src/content/curriculum-disposition.json`; validador global y `metrics.mjs` | 1.444 IDs F–N1 + 160 T únicos con disposición explícita; comprobar refs, ciclos y orden de enseñanza; fixtures negativas; métricas de lecciones, unidades, lemas, kanji en palabras, diferidos, patrones, textos, audio y `open-response` por nivel y total. |
| G1-D | Tablas `src/content/texts/*.json`; contratos y generadores compartidos | Pasajes/dialogos tipados; cada turno declara `audioRef` y voz escalar; lectura usa `inferential-comprehension`; escucha usa `listening-comprehension` y ≥2 tareas independientes por pasaje; transcript oculto durante la pregunta; licencia/crédito por medio. |
| G1-E | `Task`, payload de lección y `beginner-practice.tsx` | `rubricRef`, `modelAnswer`, `selfCheckCriteria`; tras enviar mostrar respuesta y rúbrica; `acceptedAnswers` omitido; Session v1 conserva `submitted-for-review`, sin recuperación independiente. |
| G1-H | Generador reanudable y manifiesto versionado | Archivos ignorados por Git bajo `public/course-audio/<level>/<domainId>/`; dos voces para diálogos; ffmpeg bitexact; 20 clips regenerados reproducen SHA-256; checker distingue ausencia de hash inválido. |
| G1-I (M) | `scripts/build-lexicon-pool.mjs` y salida offline de candidatos | OpenJLPT + JMdict NG sin sentidos; bandas candidatas no oficiales; priorizar tags acordadas y excluir `name`/`arch`/`obs`; resolver 段/腹/矢 con 階段/空腹/矢印; imprimir conteos. |
| G1-G | Read-model y `prototipo-ui/course-route.tsx` | Secciones plegables derivadas por nivel, solo nivel abierto renderizado, «Continuar» visible, teclado/foco operables y progreso compatible con la ruta existente. |

## Verificación

`npm run build` y `npm run build:ui` terminan con código 0; entrada estática
69.125/204.800 B gzip. `node scripts/check-perf.mjs` da 41,8 ms combinados
(ruta 11,7; Inicio 3,2; repaso 26,9); el check integrado en `build` midió
39,8 ms. Cobertura 1.444/1.444 F–N1 y 160/160 T; fixtures negativas rechazan
duplicado, referencia ausente y ciclo.

`check:media`, `generate:audio --check` (1.397 refs; 1.402 audios disponibles y
7 `planned`), `check:texts`, `check:reviews`, `check:review-session`,
`check:profiles` y `check:audio-determinism` pasan. Esta última recrea por
ffmpeg bitexact 20 archivos de salida a partir de 20 clips disponibles (10 por
voz) y confirma SHA-256 idéntico en dos recodificaciones. VOICEVOX local no está
activo y el socket Docker deniega acceso sin privilegios; no se registra una
nueva síntesis desde el motor. `pronunciation` continúa pendiente, como exige D5.

Vite conserva los avisos existentes de chunks >500 kB y del import dinámico
ineficaz de `src/course/lesson-payloads/index.json`; el límite de entrada gzip
sigue cumplido.

## Muestra de navegador

En preview, acordeones F/N5/N4 alternan con teclado, conservan foco y dejan montado
solo el nivel abierto. Las tareas reales D12 de escucha y `open-response` se
montaron en fixture de navegador Incognito sin persistir perfil; dos turnos se
reproducen en secuencia, el transcript aparece tras enviar y la respuesta abierta
muestra modelo/rúbrica con `submitted-for-review`. El recorrido de producción
mantiene sus gates de prerrequisitos. Fichas existentes, índice, estado e historial
actualizados. Detener aquí; no iniciar G2 ni nuevos lotes.
