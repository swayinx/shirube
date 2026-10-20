# RESULTADO-02 · Lectura, significado y forma esperada

Estado: implementado en la UI elegida el 2026-10-15; integración con el motor de
`src/` pendiente. No equivale a revisión lingüística de todo el curso.

## Error reproducido y causa

En `demo.review-mixed`, tarea `review.reading.word.ai`, escribir `amor` producía
`wrong`. El comparador esperaba `ai` pero la pantalla de resultado presentaba
`あい ai · amor` como si fueran un único criterio. El significado era correcto;
la comunicación y clasificación de una respuesta a otra consigna eran defectuosas.

## Contrato vigente

| Objetivo solicitado | Estímulo | Respuesta aceptada | Evidencia |
|---|---|---|---|
| Lectura | Kana | Romaji de la lectura declarada | Decodificación visual; sin inferir escucha o habla. |
| Significado | Palabra en kana | Significado español o variante declarada | Comprensión léxica desde texto. |
| Forma por teclado | Significado/contexto | Kana de la palabra | Recuperación ortográfica con conversor/IME; sin inferir trazo o redacción. |

Se incorporan seis preguntas explícitas de significado al final de las dos
unidades de palabras. Los IDs e índices de todas las tareas anteriores se
conservan; ahora son 41 preguntas, 13 de repaso de sesión.

`amor` en la pregunta de lectura recibe **«Significado correcto»** y se explica
que la lectura es `ai`. El evento nuevo lleva `outcome: redirected`,
`diagnosis: target-mismatch`, `recognizedKind: meaning` y
`evaluationVersion: typed-target-v2`. No es fallo ni acierto de lectura, ni
se traslada automáticamente al porcentaje de significado. Tras mostrar `ai`,
reintentarlo es práctica tras corrección.

El resultado muestra la respuesta esperada con su etiqueta específica. Las
preguntas de significado mantienen español sin conversión; las de forma
conservan conversión romaji→kana y guardas IME. Normalización NFKC, extremos y
mayúsculas para romaji/español; espacios internos unificados. No se eliminan
acentos ni artículos ni se aceptan palabras parecidas por una distancia textual.
Variantes iniciales explícitas: `casa/vivienda`, `cara/rostro`; los demás sentidos
tienen la forma principal registrada. Este conjunto no cubre todos los sinónimos
posibles y requiere revisión editorial antes de ampliar contenido.

## Datos antiguos y acceso a lo añadido

`evaluateAttempt()` reconoce el caso antiguo `wrong + reading + significado
válido` y devuelve una interpretación revisada. **No reescribe** respuesta,
fecha, ID ni resultado originalmente persistido. Historial muestra el aviso de
reclasificación y los porcentajes usan esta misma interpretación. El aviso es
visible; no hay cambio silencioso de evidencia de aprendizaje.

En una unidad ya presentada, «Practicar significados» abre las preguntas nuevas
sin borrar intentos; «Volver a practicar» permite entrar a unidades anteriores.
Se crea una ronda nueva para no reutilizar la identidad de un primer intento.
La selección cambia el punto activo hacia esa unidad. No simula un día nuevo.
No añade nuevos objetivos a la evidencia de tareas que se completaron antes.
Las unidades futuras siguen el recorrido de introducción.

## Investigación y límites

- [Answer Set, repositorio del autor](https://github.com/scott2000/answerset):
  distingue conjuntos de respuestas/variantes y comparación textual. Referencia
  de contrato; no se importa el complemento ni su código. Consulta 15/10/2026.
- [Bunpro Community, mayo 2026](https://community.bunpro.jp/t/seeing-wrong-answers-after-inputting-a-wrong-answer/193906):
  experiencia directa de confusión al mostrar respuestas incorrectas junto a la
  propia. Justifica auditar la presentación; no prueba una tasa de fallos global.
- [r/LearnJapanese, agosto 2026](https://www.reddit.com/r/LearnJapanese/comments/1vujkoq/bunpro_and_kanji/):
  dudas sobre qué forma de respuesta solicita la actividad. Evidencia anecdótica
  de un problema de consigna; no evaluación científica del producto.

La evaluación completa necesita contrato y variantes revisados por objetivo,
sentido/contexto y modalidad. No añadir un evaluador generativo que decida
dominio por similitud libre. Respuestas abiertas y equivalencias ambiguas requieren
rúbrica y vía de revisión editorial, todavía pendientes. El patrón observado
aquí no demuestra que el resto del curso haya sido auditado lingüísticamente.

## Archivos y comprobaciones

`beginner-course.ts`: tipos, variantes, clasificación e interpretación histórica.
`beginner-input.ts`: modo de entrada y mensajes. `beginner-practice.tsx`:
consigna y resultado. `learning-evidence.ts`: exclusiones. `inicio-cero.tsx`:
historial y acceso a unidades. Todos bajo `prototipo-ui/`.

[Comprobaciones del encargo](verificacion-evaluacion-seguridad.md).
