# Ejecución G2 — correcciones Argon y cierre F + N5

**Fecha:** 2026-10-20 · **Clase:** L, por correcciones contractuales en varios
módulos, además del lote F3-T3 (M). **Estado:** completada; paso vigente «Fase 4
en paralelo: uso real de N5».

## Alcance y resultado

Se aplicaron primero los hallazgos `bloquea` y `corrige` de la última revisión
Argon (hallazgos 1–9 del plan final y B1–B4/C1–C6 de G1): límites y rescate de
perfiles; contrato y verificación de audio; compatibilidad de payloads/sesiones;
generación y validación de lotes; criterios editoriales medibles; reglas de
prerrequisitos, escucha y respuesta abierta; simulador; medición de rendimiento;
diálogos `texts`, atribución y accesibilidad. `ARGON-FINAL-OPT-10` queda en G8:
no se cambió ningún plan, SVG ni asignación de portada.

F3-T3 queda satisfecha con la excepción expresa de portadas:

| Criterio | Resultado medido |
|---|---|
| Lemas validados F + N5 | 750 únicos (718 N5) |
| Kanji candidatos N5 en palabras | 84/84; 495 caracteres únicos en total |
| Patrones | 170 totales; 153 N5 |
| `texts` | 24 lecturas cortas + 1 pasaje de escucha N5 |
| Escucha N5 | 1.276 tareas independientes; el umbral de 36 queda superado |
| Grafo editorial N5 | 156/156 subtemas enlazados; partes pertinentes `implemented` |
| IDs editoriales | 1.444/1.444 F–N1 + 160/160 transversales; sin duplicados, referencias rotas ni ciclos |

**Audio:** `npm run generate:audio -- --check` valida 1.609 referencias sin
faltantes. Las métricas contabilizan el 100 % de los requisitos por tipo como
archivo disponible o `planned` con motivo individual: léxico N5 584/105 de 689,
ejemplos N5 801/108 de 909 y `texts` N5 0/4 de 4 (disponibles/pendientes). El
catálogo completo tiene 1.402 audios disponibles con archivo/hash y 222
`planned` con motivo (215 N5 y 7 F en referencias curriculares); `check:media`
registra 1.899 medios y 0 publicables. VOICEVOX no respondió en
`127.0.0.1:50021`; no se declara nueva síntesis ni aprobación de pronunciación.
La pronunciación y la revisión humana siguen pendientes.

**Portadas:** sin cambios; `check:covers` informa 244/285 asignadas y 41
pendientes para G8. La guardia estructural pasó, pero no acredita aprobación
humana.

## Simulación, navegador y carga

`node scripts/simulate-learner.mjs` pasó en modo sintético F–N1: 219 lecciones,
5.902 respuestas cerradas correctas, 48 respuestas abiertas enviadas sin
calificación automática, seis tareas omitidas porque sus clips siguen
`planned` con motivo y cero bloqueos inexplicados. Esta simulación no representa
uso real ni revisión humana.

La muestra Chromium abrió cinco lecciones disponibles en vista previa:

| ID | Referencia | Lección |
|---|---|---|
| `demo.vowels` | F.03.1 | Las cinco vocales |
| `batch.katakana.vowels-row` | F.04.1 | Vocales · Katakana |
| `batch.katakana.k-row` | F.04.2 | Fila K · Katakana |
| `batch.katakana.s-row` | F.04.2 | Fila S · Katakana |
| `batch.katakana.t-row` | F.04.3 | Fila T · Katakana |

La ruta N5 también se inspeccionó: en el perfil temporal sin evidencia, «Dos
ocupaciones» conserva ocho prerrequisitos pendientes. No se creó evidencia
sintética en el navegador para eludir esa compuerta. T3 Preview expiró dos veces
al crear snapshots; Chromium vía Playwright completó la navegación y la
inspección.

El build integrado midió 86,7 ms combinados (ruta 63,3; Inicio 3,3; repasos
20,1). El mayor shard es N5 con 133.675 B gzip; el arranque F + N5 suma
202.796 B gzip (1.116 ítems, 2.783 objetivos, 288 lecciones). La entrada inicial
del build es 69.125/204.800 B gzip, con 135.675 B de margen.

## Verificaciones

- `npm run validate-content-batches` y `npm run check:global-course`.
- `npm run generate:audio -- --check`, `npm run check:media` y
  `npm run check:audio-determinism` (20 clips repetibles con ffmpeg bitexact).
- `npm run check:eligibility`, `npm run check:course-route`,
  `npm run check:profiles` y `npm run check:perf`.
- `node scripts/metrics.mjs` y `node scripts/simulate-learner.mjs`.
- `npm run build:ui` y `npm run build` terminaron con código 0.
- `git diff --check` pasó; no hay cambios en `src/course/cover-plan.json` ni en
  `prototipo-ui/assets/course-covers/`.

## Salida

Se cumplen los criterios de §6.2 de `fase-2-tareas.md` salvo portadas, diferidas
expresamente a G8. El contenido queda `validado`; no se eleva a `revisado` ni a
`usado`. G3–G8 permanecen sin iniciar. Siguiente estado: **Fase 4 en paralelo:
uso real de N5**.
