# Revisión del avance de la goal

Fecha y alcance: 2026-10-15, corte a las 18:47 America/Lima. Revisión solicitada
por el usuario ante la permanencia en vocales. Se consultaron la especificación,
el estado, los últimos turnos del chat «Rastrear el origen de la plantilla» y
los contratos actuales. Ese trabajo continúa; este corte no describe sus
entregas posteriores ni modifica su goal.

## Diagnóstico y evidencia

Hay avance real de infraestructura compartida: integración de la UI, perfiles,
respaldo, compatibilidad, requisitos, Inicio, recorrido y checkpoints. Los turnos
consultados documentan correcciones concretas de acceso a bases y feedback al
retomar otra actividad. El tiempo inicial no puede atribuirse íntegramente a
autoría de vocales.

La ampliación curricular todavía no está demostrada. La importación de
`catalog.ts` y ejecución de `validateCatalog()` devolvió `valid: true`, 16 ítems,
41 tareas, 28 objetivos, seis actividades (dos repasos), tres unidades y siete
partes. Las tres unidades están en draft: vocales, moras/vocales seguidas y fila
K con aplicación. Hay cero ítems con revisión aprobada y cero objetivos
publicados. `teaching.ts` contiene cuatro planes draft con doce pasos.

El índice de 258 capítulos/1604 subtemas es inventario editorial, no contenido
didáctico terminado. No dividir unidades o tareas entre subtemas para inventar un
porcentaje de producto completo. Las tareas actuales son de lectura, producción
de forma y significado; esto no demuestra evaluadores de comprensión de textos,
oraciones con variantes ni escucha.

El orden de apartados sigue la petición del usuario y la
[goal vigente](goal-global.md). Sin embargo, falta una salida operativa clara de
la muestra: el hito 3 de [construcción del curso](../construccion-del-curso-completo.md)
ya exige casos de distintas familias. No hay evidencia todavía de esa extensión.
La revisión humana es una dependencia pendiente; hay que concretar responsables
y procedimiento antes de que impida publicar los lotes. Los turnos muestran
pruebas repetidas del lote inicial; algunas encontraron fallos reales. Sin
medición de coste ni comparación de insumos no se afirma que esas repeticiones
fueran inútiles o que la delegación sea óptima.

## Recomendaciones, pendientes de adopción

1. Cerrar Estudio → Repasos → Mi aprendizaje → Ajustes/perfiles con criterios
   observables del mecanismo compartido; evitar nuevas ampliaciones de la muestra
   salvo requisitos pendientes o fallos reproducidos.
2. Validar después casos distintos: oración con variantes, kanji en contexto,
   escucha y lectura con comprensión. Usarlos como pruebas internas cuando sus
   requisitos no permitan ofrecerlos todavía al principiante. Reutilizar las
   familias validadas para autoría por lotes.
3. Informar por separado infraestructura, contenido redactado, revisado y
   disponible; concretar la revisión lingüística y de audio. Repetir pruebas según
   los cambios y riesgos, conservando las guardias obligatorias del proyecto.

## Comprobaciones y límites

Comprobación nueva: script Node/Vite en modo SSR importó catálogo y enseñanza,
ejecutó `validateCatalog()` y contó estados/familias/planes sin modificar datos.
Las comprobaciones de navegador/build mencionadas pertenecen a los turnos y
fichas existentes; no se repitieron en esta revisión. No se midieron tokens ni
se verificó una tasa futura de producción. No se alteraron código, publicación,
prioridades aceptadas ni instrucciones del chat ejecutor.

Siguiente acción propuesta: explicitar el cierre del flujo compartido y el primer
caso de otra familia, manteniendo el alcance y orden aceptados de la goal.
