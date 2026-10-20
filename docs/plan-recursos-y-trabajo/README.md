# Recursos, skills y continuidad de Shirube

Investigación: 2026-10-15, America/Lima. Dos agentes `gpt-6-luna`, esfuerzo `high`,
con encargos y contexto separados; coordinación, contraste e integración en el
agente principal. No se generaron imágenes ni se modificó la aplicación.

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
