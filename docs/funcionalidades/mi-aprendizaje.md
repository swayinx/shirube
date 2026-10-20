# APRENDIZAJE-01 — Mi aprendizaje por objetivo y habilidad

Estado: integrado; validadores, tipos, builds y Chromium/producción comprobados.
Fecha: 2026-10-15. Revisión lingüística y dispositivos físicos pendientes.

## Finalidad y contrato

Mostrar historial real y cobertura por unidad, subtema, modalidad/dimensión y
objetivo sin estimar memoria o dominio. Una respuesta para otra consigna,
la práctica guiada, ayuda y corrección conservan su identidad. El cálculo de
porcentajes pertenece a [EVIDENCIA-02](evidencia-por-unidad.md); esta página
no mantiene una fórmula alternativa.

`src/course/learning-report.ts` ofrece:

- `learningScope({unitId?, partId?, modality?, objectiveId?})`: resuelve el alcance
  y rechaza identificadores desconocidos o ajenos a la selección. Subtema utiliza
  `DidacticPart.lessonIds` y los objetivos explícitos de esas lecciones; no deduce
  aprendizajes por un título. Si dos partes enlazan la misma lección, comparten
  sus objetivos: no se afirma evaluación más fina que la autoría actual.
- `learningReport(session, filter)`: filas descriptivas comunes, registros de
  intentos/presentaciones y cobertura. Presentados procede de `learningFacts`;
  cubiertos y con primer acierto independiente proceden de la evidencia común.
  Ningún registro se crea al consultar el informe.
- Los registros conservan el índice append-only y la evaluación derivada central.
  `includedInRate` señala primeras respuestas independientes para esta consigna;
  todos los intentos siguen disponibles, incluidos reintentos. Fecha real no
  ordena ni reemplaza eventos. El resultado original de un evento histórico no
  se sobrescribe al reclasificar una respuesta como `redirected`.
- `counts.outcomes` cuenta todos los resultados evaluados de la selección;
  `counts.support` es una partición excluyente: corrección, guiado, ayuda, sin
  apoyo registrado, en ese orden. Reintentos y modo repaso son ejes aparte.
  Estos conteos no son el denominador del porcentaje de primeras respuestas.

## Consumidores y presentación

`prototipo-ui/learning-history.tsx` usa selectores nativos de unidad/subtema/
habilidad/objetivo y el renderer compartido `evidence-summary.tsx`. Siempre
muestra cobertura y ausencia de objetivos/datos; no sustituye ausencia por 0 %.
La forma por teclado no acredita trazo, pronunciación o producción libre.
Unidades y cierres usan el mismo renderer/cálculo. Etiquetas compartidas en
`src/course/labels.ts`; colores `result-*` consumen tokens semánticos.

El historial muestra todos los intentos, del último registro al primero, con
respuesta, actividad/unidad, objetivo, apoyo, resultado y fecha/año/zona del
dispositivo. Reinterpretación histórica es explícita. Paginación nativa de
`ui-settings.historyPageSize` (20 por defecto); filtrar o paginar no recorta la
evidencia calculada. Cambiar de perfil reinicia filtros/página, manteniendo
sesiones separadas. «Ver esta unidad» abre la unidad correspondiente sin iniciar
una actividad ni registrar evidencia.

Las presentaciones fechadas se consultan aparte. La exposición legacy sin fecha
puede habilitar presentación conocida, pero no se le inventa fecha ni acierto.
Escuchar ejemplos de enseñanza no crea una evaluación de escucha.

## Cómo modificar

1. Objetivos y vínculos de subtema: catálogo/lote de contenido, conservando IDs;
   validar referencias antes de añadir nuevos filtros.
2. Fórmula de evidencia: `src/course/evidence.ts` y su checker; no cambiarla en
   JSX. Clasificación/evaluación sigue en `session.ts`.
3. Proyección/alcance: `learning-report.ts` y `check-learning-report.mjs`.
4. Filtros, paginación y datos visibles: `learning-history.tsx`; etiquetas en
   `labels.ts`, geometría en `inicio-cero.css`, límite de render en `ui-settings`.
5. Regenerar CSS usado con `generate:tabler` y ejecutar builds/checks pertinentes.

No cambia Session, índices, versiones de guardado, eventos o backups existentes.
No añade dependencias, planificador de memoria ni nuevos medios. Se reutilizaron
los contratos/investigaciones de evaluación y evidencia; no se rehízo una búsqueda
científica para un informe descriptivo. Un agente Luna high implementó el núcleo
compartido/checker con dos archivos asignados; root integró informe, UI y navegación.

## Comprobaciones y límites

`check:learning-report` cubre ocho estados sintéticos, porcentajes con base
conocida, todos los filtros de unidad/subtema, modalidades sin evaluación,
identificadores inválidos, redirección histórica, reloj regresivo, reintentos,
apoyos separados, exposición legacy y ausencia de mutación. `check:unit-evidence`
comprueba equivalencia de consumidores. La calidad lingüística, probabilidad de
recuerdo, otros navegadores, IME físico y dispositivos reales siguen pendientes.
La paginación limita el DOM; la proyección todavía lee el historial de la sesión.
Antes de alcanzar 2 MiB por perfil habrá que migrar eventos a almacenamiento
indexado conforme a DAT-01, conservando respaldos y compatibilidad.


## Evidencia de navegador de este corte

[Resultado final](../../output/playwright/mi-aprendizaje/aprendizaje-final.json),
con contextos aislados y datos sintéticos:

- Nuevo: sin puntuación ni eventos inventados; foco en título tras carga diferida.
- Ocho intentos contrastivos: porcentaje/denominador correctos, registro append-only
  con reloj regresivo, redirección histórica visible e informativa, ayuda/corrección
  separadas. Filtros de unidad/subtema/habilidad/objetivo, selección por teclado y
  enlace a la unidad no cambian la sesión.
- 143 intentos: ocho páginas de hasta veinte filas, sin pérdidas/duplicados ni
  reordenación; el resumen usa todos los eventos, no solo la página visible.
- Dos perfiles aislados, recarga exacta y exposición legacy sin fecha inventada.
- Mi aprendizaje en cinco tamaños × cuatro temas, más vacío y temario a cinco
  tamaños: sin desborde horizontal. Se inspeccionaron capturas de escritorio/móvil;
  estas páginas informativas pueden desplazarse verticalmente.
- Temario: siete bandas (258 capítulos/1604 subtemas), lectura real de un capítulo
  por banda, F.03 con diez unidades relacionadas, etapa actual visible y ninguna
  consulta convertida en aprendizaje. No son 258 capítulos didácticos terminados.

La primera pasada falló por usar igualdad exacta de `getByLabel` sobre un label
que contiene las opciones de un select. La instantánea ARIA confirmó nombre
correcto del combobox; el guion usa su rol/nombre accesible. No se cambió la UI
para disimular un fallo funcional. Fuentes/hashes y comandos están en el resumen
reproducible de este directorio de evidencia.

[Cierre real de siete preguntas en contexto aislado](../../output/playwright/mi-aprendizaje/cierre.json):
foco de teclado preservado, cinco aciertos independientes y dos guiados; cierre e
informe muestran la misma evidencia (100 %, cobertura 5/5). No se sustituyen
con este caso las comprobaciones históricas de todo el lote.

Builds finales completos: código 0 en `build-final.log` y `build-ui-final.log`,
153,5/200 KiB gzip iniciales. Comprobaciones de datos/preferencias integradas en
ambos comandos, junto con guardia de temas y derivados. La etiqueta final del
listado editorial se revalidó en producción; localhost 5173 conserva la UI actual.
