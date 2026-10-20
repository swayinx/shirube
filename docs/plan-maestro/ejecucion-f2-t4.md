# F2-T4 — plan de ejecución y evidencia

**Clase:** L · **Estado:** completada · **Fecha:** 2026-10-19.

## Alcance y contrato

- Separar audio opcional de enseñanza (`teaching-audio`) de los audios de tarea:
  `listening-practice-unverified` solo en `preview` con síntesis declarada,
  atribución y revisiones identificadas de archivo/didáctica; `listening-model`
  requiere pronunciación aprobada y no publica TTS pendiente.
- Enlazar `Task.audioRef` desde tablas hasta payload y runtime. Cada objetivo
  auditivo produce dos tareas independientes desde dos referencias distintas.
- La elegibilidad consulta la misma compuerta que la UI. El reproductor nativo no
  inicia solo, requiere finalizar el audio antes de responder y muestra la
  transcripción solo después de enviar.
- No incorporar audio/currículo ficticio ni cambiar las cinco grabaciones fuente;
  los fixtures son temporales y se retiran antes del commit.

## Archivos dueños

`src/course/{media,catalog,catalog-runtime,eligibility,lesson-payload-contract,labels}.ts`,
`src/course/review-policy.json`, generadores/checkers de payload, curso, media,
reviews y elegibilidad; `prototipo-ui/{beginner-practice,inicio-cero,listening-practice-audio}.tsx`,
CSS, `docs/funcionalidades/audio-de-ensenanza.md` y la ficha PERF-01.

## Cierre proporcional

Guardias focales: `check:content-batches`, `check:course`, `check:media`,
`check:reviews`, `check:eligibility`, `check:lesson-payloads` y `typecheck:ui`.
Por clase L: `npm run build` completo y QA de navegador con teclado/mouse para
audio, bloqueo antes de terminar y transcripción oculta/revelada. La medición y
salidas finales se registran tras completarlas, sin atribuir revisión humana,
audio de producción ni uso de aprendizaje a fixtures.

## Evidencia de cierre

Comprobaciones focales: `npm run check:content-batches`, `npm run check:course`,
`node scripts/check-course-media.mjs`, `npm run check:reviews`,
`npm run check:eligibility`, `npm run check:lesson-payloads` y
`npm run typecheck:ui` pasaron. `npm run build` completo terminó con código 0:
**179.553/204.800 bytes gzip**, margen 25.247. Vite conserva el aviso de chunk
mayor de 500 kB y el aviso `INEFFECTIVE_DYNAMIC_IMPORT` de
`lesson-payloads/index.json`; ninguno impide el build.

QA en navegador con fixture temporal y `audio.modelo.kana.a`: no mostró `あ`
durante la pregunta; entrada y controles de respuesta permanecieron bloqueados
hasta completar el clip; el audio se reprodujo con teclado, la respuesta se
introdujo con teclado y se comprobó con mouse; después se mostró la transcripción.
El fixture se retiró. No se añadieron tareas/medios curriculares, no hubo
pronunciación aprobada ni publicación. `check:course` conserva 357 ítems,
1.683 tareas, 500 objetivos, 162 lecciones, 54 unidades y 87 partes.
