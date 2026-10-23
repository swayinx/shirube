# Recursos, skills y continuidad de Shirube

Investigación: 2026-10-15, America/Lima. Dos agentes `gpt-6-luna`, esfuerzo `high`,
con encargos y contexto separados; coordinación, contraste e integración en el
agente principal. No se generaron imágenes ni se modificó la aplicación.

## Diagnóstico de ritmo — RITMO-01 (2026-10-23)

Encargo del usuario: explicar el avance lento antes de hacer más cambios.
Clase **M documental**; corte `f1bd4824b3cb338510496ad30619edc5659168b7`.
Inspección local, sin agentes, producción de contenido ni cambios al motor.

**Estado medido.** `node scripts/metrics.mjs`: 411 lecciones curriculares y
85 repasos; F 75, N5 142, N4 134, N3 60, N2/N1 0. Hay 1.678 lemas únicos y
294 patrones. Son datos presentes, no lecciones aprobadas: G0–G3 siguen sin
ratificación íntegra y N3 D01–D04 no aprobable. N4/N3 tienen respectivamente
75/24 referencias de audio planned y ninguna available. Los 1.604 IDs
editoriales están indexados; sus enlaces no acreditan enseñanza completa.
El 0 % de revisión humana no constituye por sí solo un bloqueo nuevo: D6/D9
permiten usable en preview sin declarar revisado. No hay porcentaje global de
terminación fiable con los denominadores actuales.

**Coste observado**, una corrida por comando salvo el contraste de exclusión de
copias históricas; tiempos de pared incluyendo arranque, no estimación de un build:

| Comando | Tiempo | Resultado y alcance |
|---|---:|---|
| `node scripts/metrics.mjs` | 0,63 s | Inventario, exit 0; no comprueba el flujo didáctico. |
| `npm test` | 1,79 s | 9 archivos/69 pruebas, exit 0; incluye dos copias antiguas en `output/workspaces/f12-{recovery,reconcile}-20261018/tests/`. |
| `npm test -- --exclude 'output/**'` | 1,26 s | 3 archivos/23 pruebas del proyecto, exit 0. Diagnóstico; el script no se modificó. |
| `node scripts/validate-content-batches.mjs --domain n3-d01-identidad-relaciones` | 25,35 s | Exit 0; valida todas las tablas antes de filtrar los errores del dominio. |
| `node scripts/check-global-course.mjs` | 37,55 s | Exit 0; 53.250 vínculos sin violaciones estructurales. No es aprobación lingüística. |
| `node scripts/check-perf.mjs` | 8,51 s | Exit 1; mediana combinada 166,9/150 ms, muestras 142,3–227,7 ms. |

**Causas contrastadas.**

1. La comprobación focal no es focal en coste: `validate-content-batches.mjs`
   importa `catalog.ts`, lee las tres carpetas y llama a
   `validateContentBatchSet()` con todas las tablas; `--domain` filtra la salida.
   `build` encadena 59 pasos, 64 comandos al expandir sus scripts, incluidas
   28 invocaciones de scripts que usan `createServer` de Vite. `build:ui` tiene
   8 pasos/10 comandos. El arranque/carga del catálogo se repite entre procesos.
2. Hay duplicación real de Vitest por recoger workspaces históricos ignorados por
   Git. Es desperdicio comprobado, pero aquí cuesta alrededor de medio segundo;
   no explica por sí solo el atasco. Las guardias del curso están además en
   scripts independientes, fuera de esa batería.
3. Se ha corregido repetidamente una muestra conocida en lugar de cerrar todas
   las filas de cada causa compartida antes de reauditar. El historial N4 contiene
   R1–R8; R8 dio 0/70 y AU-05a encontró después 7/70 graves en otra muestra.
   Eso no demuestra siete regresiones: evidencia defectos no cubiertos por la
   muestra anterior. AU-04a encontró 14/70 graves en F+N5. Respuestas válidas
   rechazadas, respuestas expuestas y ejemplos pobres superan lo que acredita
   tener IDs, campos, dos tareas independent o un simulador que usa la clave.
4. Ya existen tablas, generador, mapas por ID y elegibilidad por modalidad.
   `build-content-batches.mjs` transforma contenido redactado en tablas en
   catálogo/tareas/enseñanza; no redacta automáticamente el material que falta.
   El temario especifica apartados, no todos sus ejemplos, variantes aceptables,
   pasajes, apoyos y audios. La selección `nextLearningStepInContext()` aún
   recorre candidatos pendientes y prioriza aplicaciones mediante la política
   vigente; no implementa toda la selección por frecuencia/utilidad propuesta.
5. Hay coste de continuidad: estado 21.753 bytes/78 líneas, historial
   349.690 bytes y matriz global 107.973 bytes; 28 de los 108 commits desde
   2026-10-20 modifican solo documentación/AGENTS. No equivalen a porcentaje de
   tiempo perdido, pero obligar a releerlos y reconciliar cierres sí añade trabajo.
   Usable, denominadores y densidad siguen pendientes de reconciliar. Las reglas
   ya prohíben repetir checks sin cambios y reservan la simulación completa/build
   de nivel para su cierre; las entradas históricas muestran simulaciones
   F→N4 repetidas durante correcciones parciales.

**Siguiente intervención propuesta, sin ejecutarla en este diagnóstico:**
excluir `output/**` de Vitest; hacer focal la validación manteniendo los índices
globales de referencias/ciclos; separar preparación, check focal y cierre global
sin quitar guardias de sesión, evidencia o medios. Después corregir por familias
las causas compartidas F+N5/N4, conservar casos corregidos como regresión y usar
una muestra nueva para aceptación. Resolver el contrato de salida pendiente y
retomar los tramos de datos con el motor existente, una línea de historial por
tramo y sin promover etapas antes de su salida. La evidencia se reutiliza por
insumos pertinentes, no por releer todos los informes ni cambiar el umbral.

**Límites de esta comprobación:** no se ejecutó build completo ni `build:ui` al
no cambiar producto. R7 conserva su resultado histórico 143,9 ms; la corrida local
166,9 ms no lo sustituye ni demuestra por sí sola una regresión de código.
T3 abrió la página, pero dos snapshots agotaron 15 s; CUA no tenía navegadores.
No hay navegación funcional nueva ni afirmación de UI verificada en este corte.
Fuentes: [reglas](../plan-maestro/reglas-de-ejecucion.md),
[plan](../plan-maestro/plan-final-curso-completo.md),
[AU-04a](../plan-maestro/auditoria-global-au04a-f-n5.md),
[AU-05a](../plan-maestro/auditoria-global-au05a-n4-contenido.md),
[R7](../funcionalidades/carga-del-curso.md#cierre-r7--g1-b-verificado-e-integrado-2026-10-23),
`package.json`, scripts medidos y `src/course/eligibility.ts`.

## Resultado y estado

1. [Inventario y escenarios visuales](inventario-visual.md): cantidades existentes,
   necesidades estimadas, portadas, trazos, licencias y límites del presupuesto.
2. [Evaluación de skills y técnicas](skills-y-seguimiento.md): Ponytail, disparadores,
   auditorías existentes, documentación y alternativas de seguimiento.
3. [Estado vigente del proyecto](../estado-actual.md): punto de entrada breve,
   pendientes con ID, evidencia y rutas para encontrar cada área.

**Adoptado en este encargo:** entrada breve, mapa de áreas, pendientes identificados
y reglas de lectura/delegación en `AGENTS.md`. **Propuesto:** manifiesto automático
de ejecuciones, detección de obsolescencia y nuevas comprobaciones por lote.
Los scripts existentes conservan su comportamiento. No se instaló otra skill ni
se cambiaron configuraciones globales de Codex.

## Técnica elegida

Gestión de contexto y continuidad mediante archivos versionados: instrucciones
estables pequeñas, estado vigente breve, lectura del detalle según la tarea y
evidencia reproducible. En ingeniería de agentes suele describirse como
*context engineering* y *harness engineering*. Se combina aquí con documentación
junto al código y registros breves de decisiones (ADR) cuando la decisión dure.
No requiere un servidor de agentes, una base vectorial ni un gestor de proyectos.

La experiencia publicada de [Anthropic con agentes de larga duración](https://www.anthropic.com/engineering/effective-harnesses-for-long-running-agents)
usa un registro de progreso, lista de capacidades e historia Git para retomar
trabajo entre contextos. Es evidencia de su propio sistema, no una prueba en
Shirube ni una razón para copiar todos sus archivos. El [ejemplo de flujo de Codex](https://developers.openai.com/cookbook/examples/codex/iterating-development-workflows-with-codex)
también aclara que sus archivos de planificación son convenciones opcionales.
La adaptación a los documentos ya existentes es una decisión de este proyecto.

### Alternativas contrastadas

| Alternativa | Qué aporta según sus autores | Decisión para esta etapa |
|---|---|---|
| [GSD Core](https://github.com/open-gsd/gsd-core) | Flujo por fases, subagentes con contexto nuevo y archivos persistentes `STATE.md`/`CONTEXT.md`; instalador específico por runtime, incluido Codex. | Tomar el patrón de continuidad y encargos acotados. Instalar todo añadiría otro estado y flujo sobre los existentes; no hay comparación local que pruebe un ahorro. |
| [GitHub Spec Kit](https://github.com/github/spec-kit) | Especificar → planificar → tareas → implementar → converger. Requiere Python 3.11+ y `uv`; tiene [integración de skills para Codex](https://github.com/github/spec-kit/blob/main/docs/reference/integrations.md). | Aprovechar criterios de aceptación trazables. El curso ya tiene especificación y contratos; una migración completa duplicaría documentos si no se sustituyen deliberadamente. |
| [Beads](https://github.com/gastownhall/beads) | Grafo persistente de incidencias/dependencias sobre Dolt, trabajo listo y asignación de tareas; integración Codex modifica instrucciones/hooks. | Considerarlo si aparecen muchos trabajos concurrentes y la tabla breve deja de permitir asignación/dependencias fiables. Hoy añade CLI, base, migraciones y respaldo que habría que mantener. |

Las compatibilidades anteriores están documentadas por los proyectos; no se
instalaron ni probaron aquí. La elección ligera depende del trabajo actual, no del
número de usuarios de la app ni de estrellas de GitHub. El curso completo sí exige
una canalización por lotes y auditorías: una app para cinco personas puede tener
mucho contenido y contratos complejos.

Se comprobó además que el [repositorio antiguo de GSD](https://github.com/gsd-build/get-shit-done)
está archivado y remite a GSD Core. Su [incidencia histórica de decisiones por
defecto en Codex](https://github.com/gsd-build/get-shit-done/issues/3018) fue cerrada
como corregida; no se presenta como fallo actual. Ilustra por qué la compatibilidad
de un flujo debe revisarse más allá de que su README mencione Codex.

## Protocolo operativo

### Al comenzar

1. Leer `AGENTS.md` y `docs/estado-actual.md`; comprobar fecha, alcance y cambios
   locales. Consultar la cabecera de continuidad y la sección histórica pertinente
   si se necesita el motivo de una decisión. No releer 200 KiB de historial por
   cada cambio pequeño.
2. Identificar el pendiente/resultado que se trabaja, su criterio de aceptación,
   archivos afectados y dependencias. Usar el mapa para localizar el código;
   confirmar sus rutas y comportamiento antes de editar.
3. Cargar únicamente la skill aplicable y las referencias que necesita ese caso.
   Una skill describe un procedimiento; no almacena el estado actual ni prueba
   que se haya ejecutado.

### Durante el trabajo

- Un agente principal mantiene requisitos, decisiones, integración y resumen.
  Contar IDs, comparar hashes, extraer campos y detectar duplicados corresponde
  a scripts. No enviar un catálogo entero a otro modelo para que cuente filas.
- Delegar cuando haya investigación o ejecución independiente que justifique el
  coste adicional. En esta sesión caben el principal y dos subagentes. Esto es
  un límite del entorno actual, no un número óptimo universal.
- Cada encargo delegado lleva objetivo, fuentes mínimas, propiedad de archivos,
  resultado esperado, criterio de cierre y límites. Usar contexto nuevo para un
  área independiente; reutilizar el agente para un seguimiento de la misma área.
  No adjuntar por rutina todo el chat a cada agente.
- Mantener un único responsable de cada archivo editable. Resolver contratos
  compartidos e integración en secuencia. No abrir ramas recursivas de agentes
  para lecturas pequeñas ni duplicar la misma búsqueda entre ellos.
- El agente devuelve hallazgos, evidencia, rutas y pendientes. El detalle queda
  en un archivo enlazado; los logs y capturas no se pegan completos en el chat.
  El coordinador revisa discrepancias y las cifras que sostienen la conclusión.
- `gpt-6-luna/high` se usó por la preferencia expresa del usuario. No cambiar de
  modelo o esfuerzo silenciosamente ni atribuir a esta elección un ahorro medido
  que no se haya observado.

La [documentación de subagentes](https://learn.chatgpt.com/docs/agent-configuration/subagents)
advierte que cada uno hace sus propias llamadas y consume más tokens que un
recorrido comparable de un solo agente. Recomienda tareas independientes y
resúmenes, y señala el riesgo de conflictos al escribir en paralelo. La reducción
de tiempo y la reducción de tokens son métricas diferentes.

### Al cerrar o transferir contexto

1. Contrastar el resultado con el encargo y los criterios; distinguir propuesta,
   implementación, comprobación técnica y aprobación/revisión humana.
2. Registrar la evidencia que realmente se obtuvo: comando o recorrido, resultado,
   fecha, entorno, entradas y límites. Una ejecución antigua queda como histórica.
   Ejecutar solo las comprobaciones pertinentes y autorizadas; no lanzar toda la
   batería de la app para corregir documentación.
3. Actualizar el estado vigente y sus pendientes. Añadir a continuidad una entrada
   breve con enlaces, sin copiar el informe. Conservar decisiones reemplazadas con
   enlace a la nueva, en lugar de borrarlas o dejarlas como instrucciones actuales.

## Qué automatizar y qué conservar como decisión explícita

| Salida | Fuente y comando | Estado / alcance |
|---|---|---|
| `src/generated/curriculum-index.json` y capítulos | `npm run generate:curriculum` desde `temario-0*-*.md` y el índice | Existe. Genera referencias editoriales; no lecciones revisadas. El generador reemplaza su directorio de salida. |
| `docs/material/cobertura.json` y resumen | `node scripts/material-cobertura.mjs` | Existe. Propuesta heurística por títulos; no DAG fino ni contenido listo. |
| Inventario/relaciones de kanji y resumen | `python3 scripts/material-kanji.py` | Existe. Snapshots fijados, hashes y candidatos; no lista oficial JLPT ni revisión lingüística. |
| `docs/material/auditoria.json` | `python3 scripts/material-audit.py` | Existe. IDs, referencias, estados y grafo de muestra; también ejecuta controles negativos y sobrescribe fecha. No se ejecutó en este encargo. |
| Evidencia de UI | Comprobadores existentes en `scripts/` y `prototipo-ui/`, elegidos por recorrido | Existe. Navegador/viewport/flujo concreto; no compatibilidad universal. |
| Manifiesto de ejecución + resumen derivado | Un futuro comando `audit:project`, agrupado por área | Propuesta: un JSON por ejecución y un resumen generado, sin otro checklist manual paralelo. |
| Estado/pendientes/decisiones | Coordinador a partir del encargo y evidencia, en `docs/estado-actual.md` | Adoptado. No inferir aprobación del usuario ni revisión humana desde un test o un resumen. |

El futuro manifiesto debería guardar `schemaVersion`, `runId`, fecha UTC, revisión
Git y cambios relevantes, versiones de herramientas/dependencias, comandos con
código de salida y alcance, hashes de entradas/derivados, conteos, evidencias y
omisiones. Excluir secretos, respuestas privadas de alumnos y datos personales.
No incluir una estimación de “% completado” que sustituya criterios de aceptación.

Una comprobación de frescura recalcularía las huellas de **los insumos pertinentes**.
Si cambia uno, se marca obsoleta esa evidencia y se repite su grupo. El commit por
sí solo no basta cuando hay cambios sin commit; `dirty: true` tampoco identifica
qué contenido se verificó. Cambiar un texto de investigación no invalida todas
las pruebas del motor. Hashes coincidentes prueban identidad de archivos, no
corrección, derechos de uso ni validez pedagógica.

La automatización nueva no se implementó aquí: el encargo fue de investigación.
Antes de autoría masiva conviene añadir primero el manifiesto a los validadores
existentes y después ampliar el catálogo de medios. No reconstruir los generadores.

## Cómo medir eficiencia sin inventar ahorro

Medir por encargo terminado correctamente, incluyendo correcciones posteriores:
tokens de entrada, entrada cacheada, salida/razonamiento, trabajo de subagentes,
reintentos y trabajo de integración, cuando la interfaz exponga esos datos.
Si no los expone, registrar `no disponible`; bytes de archivos, número de llamadas
o duración no son un conteo exacto de tokens. No sumar dos veces los tokens
cacheados si ya están incluidos en la entrada del proveedor.

La [guía de latencia](https://developers.openai.com/api/docs/guides/latency-optimization)
recomienda herramientas deterministas para tareas que no requieren un modelo.
La [caché de prompts](https://developers.openai.com/api/docs/guides/prompt-caching)
reutiliza prefijos coincidentes; no elimina el contexto lógico. Son mecanismos
de la API: no se presume control sobre su configuración desde este chat de Codex.

Evaluar la utilidad de una regla por errores evitados, criterios cumplidos y coste
total, no por tener más Markdown. Dos estudios recientes dan resultados distintos:
[Gloaguen et al., v3](https://arxiv.org/html/2602.11988v3) observaron mayor coste y
sin mejora general de resolución en su evaluación centrada en Python;
[Lulla et al., v2](https://arxiv.org/html/2601.20404v2) observaron menor mediana de
tiempo y tokens de salida en 124 PR de diez repositorios, sin una evaluación completa
de corrección semántica. Ninguno mide Ponytail, este curso ni estos modelos/configuración.
No trasladar sus porcentajes a Shirube.

## Skills pequeñas y condicionadas

La matriz detallada está en [skills-y-seguimiento.md](skills-y-seguimiento.md).
Para este repositorio, Ponytail aporta reutilización y eliminación de complejidad
innecesaria; se usa en `lite` para decisiones transversales. Sus reglas de menor
diff/pocos archivos no deciden la arquitectura ni recortan el alcance solicitado.
Depuración sistemática se activa ante fallos concretos; verificación antes del
cierre exige evidencia proporcional al resultado que se afirma.

La [guía oficial de skills](https://learn.chatgpt.com/docs/build-skills) explica la
carga progresiva: metadatos primero, instrucciones y recursos cuando se necesitan.
El [artículo sobre revisión de prompts y skills](https://developers.openai.com/blog/rethinking-skills-and-prompts-for-gpt-6-astra)
advierte de disparadores demasiado amplios y lecturas obligatorias excesivas.
Es orientación del proveedor, no un benchmark de nuestra configuración. También
hay [experiencias comunitarias de conflictos y consumo de contexto](https://www.reddit.com/r/ClaudeCode/comments/1t4cy2y/what_do_you_do_when_you_have_too_much_skills/)
en otra herramienta; son testimonios particulares y no medidas de rendimiento.

No instalar un paquete entero de skills para obtener una única función. Si un
procedimiento nuevo se repite y merece una skill local, definir disparador,
salida, ejemplos positivos/negativos y límites; evaluarla antes de activarla por
defecto. No se creó una skill nueva en esta investigación.

## Comprobaciones de esta entrega

Inspección y contraste locales del 2026-10-15, con Python stdlib, sin ejecutar los
tests ni auditorías de la aplicación:

- Cinco volúmenes: 258 IDs de capítulo y 1604 IDs de subtema, todos únicos;
  desglose por banda coincide con el índice.
- Ocho entradas del manifiesto de procedencia del prototipo contrastadas contra
  sus SHA-256: cero diferencias; seis son ilustraciones SVG. Dos WAV locales.
- Cuatro hashes de skills locales cotejados con la tabla del informe: coinciden.
- Enlaces locales de los documentos de esta entrega y `AGENTS.md`: sin destinos
  inexistentes en la revisión final. Se revisó también el diff de instrucciones.

Estos resultados acreditan los conteos, identidad de archivos y enlaces revisados.
No acreditan calidad del japonés, aprobación del arte, suficiencia del presupuesto,
funcionamiento de la app ni frescura de sus pruebas históricas.


## Orquestación adoptada por indicación del usuario (2026-10-17)

Luna realiza la mayor parte de implementación, pruebas y revisión cruzada.
El coordinador define bloques coherentes, contratos y criterios de salida,
conserva la continuidad global e interviene al cierre de bloques o ante riesgos
importantes; evita auditar cada cambio pequeño mientras se está produciendo.
Los chats Luna pueden coordinarse directamente, pedir correcciones y entregar
un resultado consolidado con evidencia; esta comunicación está autorizada por
el usuario. Mantener propiedad exclusiva de archivos y evitar ediciones simultáneas.

Reutilizar chats, fuentes y mapas existentes. Luna Medium para producción
rutinaria; elevar esfuerzo o añadir una perspectiva independiente solo cuando
resuelva una decisión curricular difícil o un riesgo concreto. La indicación posterior del usuario permite más chats Luna según convenga, sin
un límite artificial de dos; respetar el límite técnico del entorno y asignar
trabajo independiente con resultados comprobables. Se reutilizan tres chats
para implementación, currículo/auditoría y QA del bloque de comunicación N5. No atribuir consumo agregado de un flujo
a un solo modelo. No repetir búsquedas ni validaciones aprobadas sin una brecha
o cambios posteriores que lo requieran. El ahorro no redefine éxito ni reduce
la meta Fundamentos→N1, la calidad curricular o las comprobaciones necesarias.

La unidad de coordinación es un bloque curricular coherente y sustancial, no
cada subnivel. Los Luna acuerdan matriz/contratos, producen cambios grandes,
se revisan y corrigen directamente, y entregan un paquete consolidado con
fuentes, conteos y pruebas. El coordinador audita ese cierre y los riesgos
importantes; no vuelve a comprobar rutinariamente cada ajuste ya cubierto.


### Activación del coordinador (ajuste de uso, 2026-10-17)

No narrar cada avance de Luna ni hacer ciclos de polling cada 50 segundos.
Los chats avanzan y se coordinan autónomamente. El coordinador interviene ante
freeze/entrega consolidada, petición concreta, contradicción importante,
decisión curricular/arquitectónica no resoluble con contratos o bloqueo que
necesite su contexto/juicio. Si hace falta esperar, usar una única espera acotada;
si vence sin evento accionable, terminar el turno sin reiniciar el ciclo.
La goal global conserva su alcance y continúa a través del equipo; esta pauta
no autoriza pausarla ni darla por completada.
