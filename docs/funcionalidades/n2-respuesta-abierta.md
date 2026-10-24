# N2-RESPUESTA-ABIERTA-01

## Finalidad y contrato

Runtime compartido para registrar respuestas de texto libre que requieren
revisión humana (japonés; también español en comprensión auditiva). Una tarea `open-response` exige `prompt`, `stimulus` textual no
vacío, `rubricRef`, entrada por teclado en el idioma admitido (`free-text`) y no permite
`acceptedAnswers`. El envío se registra append-only como `submitted-for-review`,
con fecha real y el `objectiveId` de la tarea. No se puntúa automáticamente ni
equivale a acierto, fallo, recuperación independiente, dominio o repaso.

Los intentos históricos con `objectiveId` conservan ese objetivo tras remapeos.
Los registros v1 sin ese campo usan la tarea vigente como compatibilidad. IDs
históricos ausentes del catálogo se excluyen sin reasignarlos. El envío cuenta
como intento, pero no como outcome evaluado, apoyo, porcentaje o evidencia para
la cola de repasos. Las omisiones conservan `omitted`.

## Fuente, consumidores y modificación

- `src/course/catalog.ts`: dimensiones, tipo de tarea y validación de estímulo,
  rúbrica y respuesta abierta japonesa.
- `src/course/session.ts`: registro del outcome y decoder compatible con v1.
- `src/course/eligibility.ts`, `evidence.ts`, `learning-report.ts`, `reviews.ts`:
  exclusión del scoring/evidencia y de repasos.
- `src/course/review-policy.json`, `review-catalog.ts`: dimensiones abiertas sin
  banco automático; dimensiones sin policy fallan explícitamente.
- `src/course/labels.ts`: etiquetas de dimensión.
- `scripts/check-n2-open-response-core.mjs`: guardia focal de contrato, estímulo,
  envío, historial, reportes, evidencia y repasos.
- `prototipo-ui/beginner-practice.tsx/.css`: UI multilineal ya presente en raíz,
  procedencia indeterminada al 2026-10-18. No pertenece al patch core y no se
  reaplicó; el estado enviado informa que espera revisión humana.

Ampliar la fuente responsable en `src/course/` y actualizar la guardia. No añadir
contenido N2 ni declarar tareas elegibles solo por habilitar el contrato. Los
eventos previos no se reescriben; `objectiveId` es opcional para sesiones v1.

## Implementación y comprobación

El patch `output/playwright/n2-open-response/core-historical-20261018/implementation.patch`
quedó integrado en raíz el 2026-10-18. Las nueve fuentes coinciden con los hashes
`after` del manifiesto core; el checker ausente fue añadido por el patch. La UI no
pertenece al patch y sus hashes permanecieron iguales durante la integración.
La guardia valida que `submitted-for-review` sea no calificado, que el estímulo
ausente o en blanco se rechace, y que el objetivo histórico, decoder v1 y exclusión
de evidencia/repasos se conserven.

Checks ejecutados en raíz el 2026-10-18, todos con código 0: `node
scripts/check-n2-open-response-core.mjs`, `npm run check:unit-evidence`, `npm run
check:learning-report`, `npm run check:eligibility`, `npm run check:reviews`, `npm
run check:review-session` y `npm run typecheck`. No se ejecutaron build ni
navegación. Ruta/IME físico y revisión humana de contenido, estímulos y rúbricas
siguen pendientes. No se declara contenido N2 aprendido ni publicado.

## Siguiente acción y límites

Atribuir los cambios de UI, completar QA de la ruta N2 con teclado e IME real y
revisar contenido, estímulos y rúbricas antes de habilitar usos curriculares.

## C02 — outcomes históricos y checkpoints (2026-10-23)

Se preservan los intentos v1 antiguos con `correct`, `wrong` o `redirected`, sin
reescribir ID, fecha, respuesta, orden ni outcome original. Su proyección común
es `submitted-for-review`; el feedback activo al decodificar y al reabrir un
checkpoint también usa esa proyección. `independent`, evidencia, elegibilidad,
informe y repasos excluyen todas las tareas abiertas, incluidas omisiones.

Archivos responsables: `response-contract.ts` define outcomes por familia;
`session.ts` proyecta y reanuda; `evidence.ts`, `eligibility.ts` y
`learning-report.ts` separan historial de puntuación. Para ampliar familias,
modificar ese contrato y sus consumidores sin calificar abiertas desde la UI.

El coordinador recuperó el candidato parcial selectivamente y detectó un caso
adicional al integrarlo: el decoder proyectaba el feedback activo, pero el
checkpoint reabierto conservaba `correct`. La guardia añadió ese negativo
(exit 1 previo) y luego pasó junto con control cerrado y conservación append-only.
Typecheck raíz exit 0; pruebas de evidencia/elegibilidad/informe/repasos y 20k del
hijo se reutilizan con procedencia, y se amplía la regresión de checkpoint en raíz.
Evidencia: `output/verification/c02-open-integration-20261023/` y worktree del hijo
`/home/chris/.t3/worktrees/shirube/t3-cb518318/output/verification/c02-open-recovery-20261023/`.
No es revisión humana de respuestas ni cierre completo C02.


## C07 — formatos y escucha abierta compartidos (2026-10-24)

El contrato admite texto libre por teclado en japonés o español. La modalidad
se declara en el objetivo: una abierta auditiva conserva `audioRef` y su estímulo
sin transcripción resuelta. El reproductor compartido habilita la respuesta al
finalizar el clip; antes del envío no muestra modelo ni rúbrica. El envío sigue
`submitted-for-review`, sin calificación ni recuperación independiente. Las
abiertas no auditivas anteriores conservan su restricción de japonés.

`response-contract.ts` y `response-instructions.json` poseen formatos y etiquetas;
la UI los consume también para respuestas cerradas auditivas `ja/romaji` de F08.
`catalog.ts` valida forma/modalidad, y `beginner-practice.tsx` comparte el mismo
reproductor entre abiertas y cerradas. `inicio-cero.tsx` presenta la modalidad del
objetivo. Session v1 y los intentos previos no cambian.

Para ampliar un formato, modificar contrato/instrucciones, validación y sus
consumidores; no deducir idioma de la modalidad ni añadir excepciones por tarea.
Pruebas y navegación de esta integración se registran en la cola C07 al cerrar.
La disponibilidad y revisión de cada clip siguen siendo requisitos separados.
