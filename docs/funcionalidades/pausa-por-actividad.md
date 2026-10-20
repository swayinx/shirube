# SESION-02 — Pausa y reanudación por actividad

Actualizado: 2026-10-15. Implementación aditiva para cambiar de actividad sin
perder el borrador anterior. El historial sigue siendo único por perfil.

## Contrato y fuente responsable

`src/course/session.ts` declara `ActivityCheckpoint` y el campo opcional
`Session.pausedActivities`. Cada checkpoint usa `lessonId` estable y conserva
fase `intro/practice`, pregunta, respuesta, `pendingLatin`, ayuda, corrección,
feedback y ronda, más `introStepId`/`viewedTeachingStepIds`. No copia intentos ni presentaciones.

`openLesson(session, lessonId, {taskIndex?})` valida destino/pregunta, guarda la
actividad actual si está iniciada e incompleta, restaura el checkpoint destino o
abre una introducción nueva. Abrir la actividad actual incompleta devuelve la
misma sesión. Un destino completado sin checkpoint inicia otra ronda, calculada
por encima de las rondas existentes. Restaurar mantiene su ronda original.
No genera fechas, intentos ni presentaciones. Empezar la práctica desde la
introducción curricular usa `advanceTeaching`; `beginLessonPractice` conserva compatibilidad legacy y arranque del repaso.

Solo existe un checkpoint por lección. La actividad activa no figura a la vez
entre las pausadas. El historial y los eventos de presentación se conservan con
su orden; una respuesta posterior en otra actividad no reordena eventos previos.

## Consumidores y validación

- `prototipo-ui/inicio-cero.tsx`: `continueStudy`, `openActivity`, repetición del
  repaso final y acceso a la primera actividad utilizan `openLesson`. Las
  compuertas de elegibilidad/publicación permanecen en el controlador y vistas.
- `prototipo-ui/course-route.tsx`: consultar detalles no cambia la sesión;
  «Retomar actividad» cambia el destino conservando la actividad interrumpida.
- `src/course/route.ts`: identifica lecciones activas/pausadas; el conteo histórico
  de tramos recorridos se conserva incluso durante una repetición.
- `src/course/eligibility.ts`: una práctica legacy pausada mantiene señal de
  exposición sin fecha; no se convierte en recuperación independiente.
- `decodeSession` valida cada cursor usando el contrato de la sesión y sus
  eventos compartidos. El feedback se coteja con el último intento de la misma
  lección/ronda, porque otra actividad puede haber registrado intentos después.
- `activeAttempt(session)` comparte esa selección entre validación y
  `prototipo-ui/beginner-input.ts:feedbackFor`. No usar `attempts.at(-1)` para
  mostrar el resultado de una actividad retomada; ese evento puede ser de otra.
- Perfil/backup usan el mismo decodificador. Intentos/presentaciones mantienen
  protección append-only; checkpoints son cursores editables, no evidencia.

## Cómo modificar y compatibilidad

1. Añadir campos de cursor en `ActivityCheckpoint`, captura/restauración de
   `openLesson` y validación de `decodeSession`. Mantener la lista explícita:
   importar un checkpoint no puede reemplazar el historial compartido.
2. Usar `openLesson` para cambiar de actividad; evitar limpiar respuesta/ronda
   desde una vista. Comprobar el destino antes de llamar cuando corresponda.
3. Mantener `pausedActivities` opcional en Session v1. Sesiones antiguas conservan
   su forma al validar/proyectar; la primera navegación explícita puede añadir
   checkpoints. No migrar exposición legacy creando fechas ficticias.
4. Cambiar IDs o significado de una tarea requiere migración de todos los
   cursores y registros afectados; no reciclar IDs para evitarla.

## Comprobaciones y límites

`npm run check:activities` verifica cambios entre palabras/K, texto y buffer,
ayuda/corrección, resultado restaurado tras un intento posterior en otra lección,
rondas y orden de eventos; rechaza checkpoints inválidos/duplicados/activos,
buffer incoherente y feedback sin evento. Conserva el legado sin campos nuevos.

`npm run check:profiles` agrega guardado/exportación/restauración de checkpoints,
texto pendiente y condiciones de apoyo a las comprobaciones anteriores. No abre
datos de usuario: usa IndexedDB simulado y fixtures declaradas.

La evidencia de navegador y builds se enlaza desde
[RECORRIDO-01](recorrido-por-unidades.md). No cubre múltiples borradores de una
misma lección simultáneamente, sincronización remota o IME físico. No modifica
la política de aprendizaje ni habilita contenido publicado sin revisión.

Ampliación Estudio: `npm run check:teaching-flow` cubre los veinte planes, confirmación/pausa/recarga y eventos de presentación sin aciertos. `check:profiles` incluye restauración del paso parcial con buffer de otra actividad. [ENSENANZA-01](ensenanza-y-aplicacion.md).
