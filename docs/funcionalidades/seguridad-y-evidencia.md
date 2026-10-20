# SEGURIDAD-01 · Porcentaje observado por habilidad

Investigación inicial: 2026-10-15. Capacidad integrada en el núcleo real; la UI
aprobada comparte el cálculo de unidad, cierre y Mi aprendizaje.

## Contrato vigente

El contrato responsable y sus tipos están en [EVIDENCIA-02](evidencia-por-unidad.md).
`src/course/evidence.ts` agrupa por objetivos explícitos y modalidad/dimensión;
`learning-evidence.ts` es solo fachada. Los alcances de unidad, lección y selección
comparten la fórmula `correct / total * 100`, con `null` sin observaciones
independientes. Omisión independiente cuenta en el denominador; ayuda, guiado,
corrección y redirección quedan fuera. La evidencia `target-mismatch` no se
traslada automáticamente a otra habilidad. No hay aciertos parciales ni confianza
inventada.

Cuenta el primer registro append-only de `(lessonId, taskId, round)`, nunca la
fecha mínima: un reloj regresivo no permite reemplazar el primer fallo por un
reintento posterior. Reunir evidencia por `objectiveId` evita atribuirla a otro
objetivo del mismo ítem. Actividades y repasos de esos objetivos contribuyen al
alcance seleccionado; la cobertura y denominadores siempre acompañan el porcentaje.

El informe paginado y los filtros por unidad/subtema/habilidad/objetivo están en
[APRENDIZAJE-01](mi-aprendizaje.md). Los apartados de investigación siguientes
conservan sus fuentes y límites; no afirman un modelo de retención implementado.

«Significado» representa un objetivo semántico transversal cuando una tarea lo
evalúa expresamente. No se deriva de reconocer una palabra en otra consigna ni se
presenta como una modalidad nueva. Lectura, escucha, entrada con teclado,
escritura manual y habla requieren evidencia específica cuando existan tareas que
las midan; esta función solo calcula los tipos de tarea presentes en `Lesson`.

## Implementación y evidencia

- Helper puro: [`prototipo-ui/learning-evidence.ts`](../../prototipo-ui/learning-evidence.ts).
- Tipos e intentos reales: [`prototipo-ui/beginner-course.ts`](../../prototipo-ui/beginner-course.ts).
- Investigación consultada el 15/10/2026: el manual de [Anki](https://docs.ankiweb.net/stats.html)
  distingue retención de respuestas correctas y presenta *retrievability* como
  probabilidad estimada de recuerdo actual. La guía de [FSRS](https://github.com/open-spaced-repetition/fsrs4anki/blob/main/docs/tutorial.md)
  define *desired retention* como probabilidad de recuperar al vencer la tarjeta,
  y recomienda evaluar el ajuste de parámetros sobre historial de repasos con
  RMSE por bins y log-loss. El [modelo](https://github.com/open-spaced-repetition/fsrs4anki/wiki/The-Algorithm)
  necesita estabilidad, fecha/intervalo y grados de repaso para estimar esa curva.
- El propio proyecto FSRS documenta límites: su [métrica RMSE por bins](https://github.com/open-spaced-repetition/fsrs4anki/wiki/The-Metric)
  puede favorecer predicciones casi constantes si se agrupa de forma ingenua, y
  la discusión en [Anki #2972](https://github.com/ankitects/anki/issues/2972)
  señala que un parámetro recién optimizado puede ajustar peor que el anterior.
  [Anki #3926](https://github.com/ankitects/anki/issues/3926) documenta que la
  explicación de `Evaluate` y log-loss confundía a usuarios. Las métricas requieren
  interpretación y comparación; no convierten una probabilidad en certeza.
- Las experiencias comunitarias son anecdóticas: usuarios reportan intervalos
  que parecen demasiado largos o desacuerdo entre retención deseada y resultados
  observados ([Reddit, 2026](https://www.reddit.com/r/Anki/comments/1rmmbm7/still_getting_absurdly_long_fsrs_intervals_card/),
  [foro Anki](https://forums.ankiweb.net/t/what-determines-when-you-can-optimize/68280)).
  Sirven para localizar problemas de interpretación, reinicios, hábitos de
  calificación y diferencias entre predicción y resultado; no prueban que FSRS
  esté globalmente mal calibrado.

Comprobado el 2026-10-15: `npm run typecheck` terminó con código 0 después de
integrar `Task.kind`, `Attempt` y `evaluateAttempt`. No se ejecutaron pruebas ni
navegación de interfaz en este subencargo.

## Límites y siguiente acción

El porcentaje describe lo registrado en tareas concretas. No significa
«probabilidad de que sepa», dominio general ni recuerdo actual, y no debe usarse
para desbloquear requisitos curriculares sin un contrato de evidencia validado.
La repetición dentro de otra lección/repaso suma otra observación, así que las
repeticiones de una misma unidad pueden dominar el agregado. Un intento en la
misma ronda no representa retención demorada.

Una estimación de recuerdo al futuro necesitaría historial longitudinal de
intentos independientes con fechas reales y lapsos claros, separación suficiente
entre repasos, rúbricas/grados consistentes por habilidad, versión de la política,
volumen de datos adecuado y evaluación temporal fuera de muestra. Antes de
calibrar una probabilidad, recoger predicciones declaradas por separado de los
resultados y contrastar sus grupos con diagramas de fiabilidad y métricas como
Brier/log-loss. Hasta entonces se debe mostrar la tasa observada con su
denominador, `null` sin intentos, y dejar cualquier predicción FSRS como campo
separado y futura.

**Siguiente acción:** completar la integración del cambio de tareas por habilidad
y diagnosis de desajuste de objetivo; después hacer typecheck y un recorrido que cubra ayuda,
fallo, omisión, reintento y repaso. Validar el instrumento con sesiones diferidas
antes de llamarlo dominio o calibrar probabilidades.

Integración del coordinador: panel en cada unidad y cierre mediante `beginner-evidence.tsx`. Las respuestas a otra consigna tienen contador `redirected` separado de `helped`: no implican uso de ayuda. Comprobaciones finales en [evaluación y seguridad](verificacion-evaluacion-seguridad.md).
