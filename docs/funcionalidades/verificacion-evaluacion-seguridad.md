# Comprobación de evaluación y seguridad — 2026-10-15

Coordinador: Chromium local mediante Playwright CLI, sesión aislada
`shirube-evaluacion`. Los estados preparados y sus respuestas son datos de
comprobación de esa sesión; no se modifica el navegador del usuario.

## Casos observados en la interfaz

| Caso | Resultado observado |
|---|---|
| Reproducción anterior: lectura de あい, respuesta `amor` | `wrong`, «Aún no coincide», resultado mezclaba lectura/significado. Causa trazada a igualdad con `item.reading`. |
| Mismo registro anterior tras el cambio | «Significado correcto»; historial avisa evaluación corregida. ID, fecha, respuesta y `outcome: wrong` original permanecen persistidos. |
| Respuesta nueva `amor` en lectura | Evento `redirected`, `recognizedKind: meaning`, versión `typed-target-v2`; lectura `total=0`, `percent=null`, `wrong=0`, `redirected=1`, `helped=0`. |
| Reintentar `ai` después de ese resultado | «Correcto tras la corrección», `assisted=true`, `correction=true`; lectura conserva `total=0`, sin inflar porcentaje. |
| Pregunta explícita de significado de あい; `  AMOR  ` | `correct`, objetivo `meaning`, respuesta original con espacios conservada; español sin conversión. |
| Panel de unidad de palabras con ese único acierto | Significado 100 %, **1/3 objetivos evaluados**; al desplegar, **1 acierto de 1 respuesta**, otros dos ítems sin evidencia. Lectura y forma por teclado sin datos. |
| Unidad anterior seleccionada desde el repaso; «Practicar significados» | Abre `independent.meaning.word.ie`, foco en entrada. Conserva los dos eventos previos; `vivienda` se acepta como variante de casa y suma un tercer evento. |
| Lectura independiente: error `ka` ante う, omisión ante あ, acierto `o` ante お | `[wrong, omitted, correct]`; 1/3 = 33,33 %; cobertura 3/5. |

Se usaron tanto Enter como botones para enviar, continuar y seleccionar unidad.
Se inspeccionaron las capturas del panel en móvil y PC. Ayuda/IME/conversión
conservan los contratos previos; no se reejecutó todo el recorrido de 41 preguntas
ni todas las comprobaciones de la entrega anterior.

## Distribución del resultado «amor» con aviso histórico

| Viewport CSS | Documento ancho × alto | Borde inferior de Siguiente |
|---|---|---|
| 320 × 740 | 320 × 740 | 642,67 px |
| 390 × 844 | 390 × 844 | 552,27 px |
| 768 × 1024 | 768 × 1024 | 570,71 px |
| 1440 × 900 | 1440 × 900 | 526,21 px |

El texto inicial de reclasificación desbordaba en 320 × 740 (documento 830 px).
Se acortó conservando significado, consigna y aviso; nueva medición 740 px.
No se ocultó contenido ni se bloqueó zoom. El panel extenso por unidad admite
desplazamiento normal; las mediciones sin desplazamiento corresponden al resultado
de repaso. Teclado virtual/IME físico, zoom, Safari/Firefox y dispositivos físicos
siguen pendientes. No se generaliza desde estos tamaños.

## Comandos y artefactos

Ejecutados desde la raíz, salida 0:

```bash
node_modules/.bin/tsc --noEmit -p prototipo-ui/tsconfig.json
node_modules/.bin/vite build --config prototipo-ui/vite.config.ts
git diff --check
```

La generación del plan, ejecutada por el agente de contenido, confirma 258/1604
IDs; consulta `node docs/plan-curso-final/generar.mjs --id F.03.2`. El plan conserva
como no adoptadas las propuestas heredadas defectuosas del clasificador.

[Registro estructurado con hashes](../../output/playwright/evaluacion-seguridad/resumen.json).

Capturas: [resultado móvil](../../output/playwright/evaluacion-seguridad/amor-320.png),
[resultado 390](../../output/playwright/evaluacion-seguridad/amor-390.png),
[panel móvil](../../output/playwright/evaluacion-seguridad/seguridad-390.png),
[panel PC](../../output/playwright/evaluacion-seguridad/seguridad-1440.png).
El panel contiene datos de comprobación, no datos reales de aprendizaje.

No se añadió ni ejecutó una suite de tests; tampoco se revisó lingüísticamente
todo el curso ni se produjeron audios o imágenes. El typecheck de raíz informado
por los agentes no sustituye el typecheck explícito de esta UI, que hizo el
coordinador. La revisión de código encontró el acceso faltante a preguntas nuevas
y se corrigió/comprobó antes de cerrar el encargo.
