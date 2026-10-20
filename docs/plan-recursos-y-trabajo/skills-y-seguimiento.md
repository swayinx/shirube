# Skills y seguimiento verificable del trabajo

Consulta: 2026-10-15. **Propuesta**, no cambio de herramientas, implementación ni
comprobación del producto. Se revisaron `AGENTS.md`, continuidad, construcción del
curso, método adaptativo, package/scripts y estados de material/P1/UX. Este archivo
recoge criterios para que el trabajo futuro mantenga calidad sin prometer cero
errores. Las reglas vigentes de proyecto y usuario siguen teniendo prioridad.

## Hallazgos aplicables a Shirube

1. `AGENTS.md` ya fija límites de producto, lectura requerida y una puerta de
   verificación. `docs/continuidad-y-orden.md` es la historia y el handoff global;
   P1, material y UX tienen estados y reportes propios. Se debe diferenciar
   **propuesta**, **implementado** y **comprobado**: describir una propuesta no
   demuestra que esté en el código; cambiar código no demuestra que funcione; una
   comprobación solo vale para el comando, recorrido, entorno y fecha indicados.
2. Ya hay auditorías deterministas para el temario y material:
   `scripts/material-cobertura.mjs` regenera `docs/material/cobertura.json` y su
   resumen; `scripts/material-kanji.py` regenera inventario y relaciones; y
   `scripts/material-audit.py` comprueba IDs, referencias, estados, enlaces y DAG de
   muestra y actualiza `docs/material/auditoria.json`. Sus límites —sin revisión
   lingüística humana, dominio ni validación de la app— están documentados.
3. `package.json` expone `build`, `test`, `typecheck`, temas y generación de
   currículo, pero no alias para los tres comandos de auditoría de material. Hay
   numerosos verificadores UX bajo `scripts/` que tampoco figuran allí. Por eso
   `npm test`/`npm run build` no equivalen a toda la auditoría descrita en los
   documentos; la comprobación debe nombrar lo que ejecutó.
4. Los informes y logs conservan evidencia útil, pero una salida guardada no es
   prueba fresca. `docs/material/auditoria.json` registra hora, conteos y límites,
   no hashes de todos sus insumos. `docs/material/verificacion.txt` es una captura
   del 11 de octubre; no confirma por sí misma el estado de hoy. Los generadores
   de cobertura y kanji escriben derivados deterministas, mientras la auditoría
   de material también sobrescribe el JSON con una hora nueva.
5. La continuidad mide 2219 líneas / 205 018 bytes (medición del coordinador), y
   está enfocada en cronología/historial. El “paso actual”, lo que falta y el lugar
   exacto de corrección se reparten entre handoffs/reportes, algunos anteriores al
   trabajo reciente. La propuesta coordinada crea `docs/estado-actual.md` como
   resumen breve canónico y deja continuidad como historial con enlace; evitar
   abrir otro archivo de seguimiento por chat o duplicar las mismas tareas.
6. Hay snapshots históricos que hoy contradicen el estado: por ejemplo,
   `docs/material/estado.md` registra que entonces no se reconocía Git, mientras
   el checkout actual sí lo tiene; `docs/p1/estado-y-encargos.md` conserva estado
   UX anterior, mientras el laboratorio más reciente vive aislado en `prototipo-ui/`.
   Preservar esas frases como historia, pero señalar fecha/alcance y enlazar la
   fuente vigente para no tratarlas como inventario actual.

## Ponytail: útil como criterio, no como medida de calidad global

No es correcto concluir que Ponytail perjudica siempre a proyectos grandes. Su
escalera de reutilizar lo existente, preferir herramientas nativas y evitar
abstracciones especulativas ayuda también a Shirube. La propia skill exige entender
el flujo antes de simplificar y no recortar validación, accesibilidad, seguridad ni
requisitos expresos.

Los límites concretos para este repositorio son sus reglas de “pocos archivos” y
“diff más corto”: no deben impedir separar motor, contenido, evidencia, medios,
persistencia y UI, ni omitir contratos o auditorías necesarios. No crear ni ejecutar
pruebas nuevas sin solicitud explícita del usuario. “Ship the lazy
version” y “máximo tres líneas” tampoco reemplazan completar un encargo amplio ni
responder con detalle cuando el usuario lo pidió. El modo **full** por defecto
no se ha comparado ni medido en este repositorio. Por el texto de la skill, `full`
aplica la escalera YAGNI y “shortest diff”; como recomendación contextual, puede
servir en tareas locales cuando la auditoría de alcance ya esté clara. **Lite** es
el punto de partida más prudente para una decisión transversal o fase de
arquitectura, donde la minimización no debe preseleccionar el diseño. **Ultra** no
es recomendable para cerrar fases, contratos, migraciones o auditorías de
aceptación. Ningún modo autoriza eliminar invariantes del proyecto ni rebajar
verificaciones. Estas son recomendaciones por lectura de instrucciones, no una
garantía ni un benchmark comparativo de resultados.

La escala del proyecto no vuelve mala la simplicidad; sí vuelve peligroso elegir
“menos archivos/diff” antes de saber qué responsabilidades y evidencias toca el
cambio. La simplicidad correcta aquí es un motor compartido y contratos trazables,
no un único módulo monolítico ni menos pruebas de modalidad.

## Matriz de skills por disparador

| Skill / instrucción | Activarla cuando… | Aplicación y límite en Shirube |
|---|---|---|
| `AGENTS.md` + continuidad (instrucción de proyecto; no skill) | Cada encargo en este repositorio. | Leer antes de implementar; al cierre registrar estado y próxima acción; preservar IDs, fuentes y límites documentados. |
| `ponytail` | Tarea de código, refactor, reparación o diseño técnico, según el disparador de la propia skill; también si el usuario pide simplicidad. | Reusar y reducir complejidad después de entender los flujos. `lite` para trabajo que cruza motor/datos/UI o cambia una fase; `full` en cambios acotados; no aplicar “shortest diff/fewest files” si rompe módulos, accesibilidad, contratos o cobertura. La petición de detalle prevalece sobre la salida corta. |
| `systematic-debugging` | Hay bug, prueba fallida, regresión, build roto o comportamiento inesperado. | Reproducir y localizar causa antes de arreglar; seguir datos y comparar un caso que funciona. No usarlo para inventar un problema hipotético ni saltar directamente a cambios. Su referencia a `superpowers:test-driven-development` no está disponible en este entorno: no instalarla ni encadenarla; respetar la prioridad de instrucciones actual. |
| `verification-before-completion` | Antes de declarar listo, corregido o comprobado; antes de commit/PR. | Identificar la evidencia fresca y reportar comando, resultado, alcance y límites. Complementa la verificación por comandos y navegación real exigida por `AGENTS.md`; una prueba anterior o un agente que diga “listo” no basta. |
| `playwright` | El encargo requiere automatizar un navegador real desde terminal: navegar, llenar formularios, capturar estado o depurar un flujo. | Para CLI, seguir la skill y comprobar primero `command -v npx`; tomar snapshots recientes y capturas cuando aporten evidencia. No es una skill de diseño UI. Para otros tipos de navegación, escoger la herramienta disponible que corresponde al encargo. No crear archivos/tests `@playwright/test` ni tests nuevos sin solicitud explícita; reportar navegador, viewport y alcance que no se probaron. |
| `skill-creator` | El usuario pide crear/actualizar una skill reutilizable o se decide explícitamente que hay un procedimiento repetido sin cobertura. | No crear una skill solo para esta investigación. Antes, verificar que una regla corta en continuidad no resuelve la necesidad; acotar disparador, contenido y prueba de activación/no activación. |
| `openai-docs` | Preguntas sobre Codex, sus skills/settings, automatizaciones u otros productos OpenAI. | Consultar documentación del producto. La investigación de ese skill corresponde al informe coordinado principal y no se duplica aquí. |
| `security-best-practices` | El usuario solicita explícitamente seguridad o revisión segura de código compatible. | Útil para una revisión de seguridad pedida; no es auditoría general obligatoria por el mero hecho de que haya cuentas/datos. |

**No activar por coincidencia superficial:** skills de UI (prohibidas por
`AGENTS.md`), `nihongo-app-maintainer` (describe otro repositorio), `imagegen`
(no hay encargo de crear medios), `systematic-debugging` sin fallo concreto, ni
`skill-creator` sin petición de crear una skill. Tampoco añadir skills/frameworks
de agentes o automatizaciones recurrentes para hacer seguimiento: los docs,
comandos y handoffs existentes cubren la función con menos estado paralelo.

## Seguimiento mínimo: una fuente humana y evidencia derivada

**Fuente humana canónica:** usar `docs/estado-actual.md` como resumen breve del
estado vigente; `docs/continuidad-y-orden.md` conserva el historial y enlaza a ese
resumen. La mantiene el coordinador del proyecto: el usuario no tiene que
actualizar un ledger para que el trabajo continúe. El estado canónico debe mostrar
fase y paso activo; qué quedó implementado; qué falta; prioridades explícitas del
usuario y decisiones vigentes; bloqueo; próxima acción; archivos/código donde
corregir; y enlaces a evidencia. Los handoffs P1,
material y UX pueden conservar su detalle histórico; al reutilizarlos, verificar
vigencia y enlazar el estado actual, sin copiar sus listas completas ni asumir que
una tabla antigua representa la app presente.

Automatizar hechos reproducibles (comandos, tiempos, commit/dirty, conteos, hashes,
exit codes y rutas). El coordinador registra decisiones y prioridades del usuario;
una revisión/aprobación humana solo aparece cuando ocurrió, con quién/cuándo y qué
alcance cubre. No convertir una suposición del agente en decisión del usuario.

Cada pendiente/incidencia registra **síntoma o criterio**, **estado**, **ruta y
símbolo/ID/selector que hay que cambiar**, **comprobación que falla o falta** y
**siguiente acción**. Si el origen está confirmado, enlazar el sitio a corregir;
si no, dejar “causa por investigar” y no adivinar. Al resolverlo, conservar el
hallazgo/histórico enlazado a la verificación, no mantener dos checklists vivos.

**Estado editorial y de trabajo:** `propuesta` = intención no implementada;
`implementado` = presente en código/datos, aún no acreditado por esa etiqueta;
`comprobado` = evidencia actual citada con comando/recorrido, fecha y alcance.
En material, mantener además `planificado / borrador / revisado / disponible`;
una generación automática no promueve a revisión humana. Marcar explícitamente
como pendiente la lengua/audio, licencia, modalidad o dispositivo que no se haya
revisado realmente.

**Derivados automáticos que sí valen la pena:**

- Mantener los actuales `cobertura.json`, `cobertura-resumen.md`, inventario de
  kanji e `auditoria.json`: nacen de fuentes identificables y se pueden regenerar.
- En una mejora futura acotada, permitir que un único comando de auditoría invoque
  la cobertura, kanji y material, y produzca un manifiesto JSON de ejecución con
  fecha UTC, commit/estado dirty, comandos y versiones, exit code, conteos, rutas
  de entrada y SHA-256 de fuentes/derivados. Puede generar un resumen Markdown
  desde ese JSON. No crear un reporte manual paralelo de los mismos resultados.
- Registrar aparte los checks que el pipeline no puede decidir: japonés natural,
  pronunciación revisada, validez pedagógica, experiencia real, lector de pantalla,
  IME físico y aceptación humana. Para cada uno, el manifiesto dice “pendiente de
  revisión humana”; no genera aprobado ficticio.

Evitar auto-generar resúmenes de chats, estimaciones de progreso, prioridades,
dominio del alumno, licencia/legalidad, naturalidad, aprobación visual o estado de
un issue a partir de texto libre. Son decisiones/revisiones humanas.

## Regla para detectar snapshots obsoletos

Al generar un reporte, guardar la huella de cada fuente leída (SHA-256, ruta
relativa), revisión de Git y si el árbol estaba modificado, además de la fecha de
ejecución. Un `check:freshness` futuro debe recalcular esas huellas: si cualquier
entrada cambió, mostrar el reporte como **obsoleto** hasta regenerarlo; si solo
cambió una dependencia relevante, volver a ejecutar ese grupo de checks. Fecha
reciente sin hashes no demuestra vigencia. En el estado humano, registrar
`comprobado en <fecha>` y comando/versión; no convertir un log histórico en prueba
actual. Para informes manuales (navegación, aprobación lingüística/visual), marcar
vigencia y alcance por build/commit, navegador, viewport, muestra y revisor.

El `auditoria.json` actual contiene marca de tiempo/conteos, pero no los hashes de
entrada; la captura de `verificacion.txt` tiene fecha 2026-10-11. No se ejecutaron
auditorías en esta investigación, así que aquí no se afirma que sus datos actuales
pasen; esa frescura debe establecerse corriendo los comandos cuando se encargue.

## Fuentes y límites de la evidencia

- Martin Fowler, [Architecture Decision Record](https://martinfowler.com/bliki/ArchitectureDecisionRecord.html): un registro corto para una decisión, su contexto y consecuencias; conservar decisiones reemplazadas enlazando la nueva. Sirve para decisiones técnicas duraderas, no para duplicar cada tarea o toda la arquitectura viva.
- Michael Nygard, [Documenting Architecture Decisions](https://cognitect.com/blog/2011/11/15/documenting-architecture-decisions): origen práctico del registro ligero de decisiones, con contexto, decisión y consecuencias.
- [Diátaxis: cuatro tipos de documentación](https://diataxis.fr/): separar tutoriales, guías de tarea, referencia y explicación según la necesidad. Shirube puede usar esa distinción para no mezclar handoff actual, contratos y racionales en un documento interminable.
- [Agent Skills specification](https://github.com/agentskills/agentskills/blob/main/docs/specification.mdx): formato con instrucciones y recursos opcionales, y divulgación progresiva. Un archivo `SKILL.md` empaqueta procedimiento; no es sustituto del estado vivo del proyecto ni evidencia de que se siguió.
- Evidencia independiente reciente, [análisis de 138 133 skills](https://arxiv.org/abs/2608.08453): prepublicación de 2026 que detecta fallos frecuentes de metadatos de activación, instrucciones accionables y organización de recursos. Es análisis estático/routing, no demuestra que instalar skills mejore automáticamente la calidad del código.
- Discusión de primera mano con críticas, [HN sobre ADR](https://news.ycombinator.com/item?id=26053498): comentaristas reportan el trade-off de demasiado detalle que queda “write-only” frente a pocos registros que pierden contexto. Es experiencia autodeclarada, no estudio representativo; respalda registrar solo decisiones duraderas y revisar su estado.
- Repositorio de autores, [adr-tools](https://github.com/npryce/adr-tools): ejemplos reales de registrar decisiones versionadas y supersederlas. Es una herramienta opcional, no una dependencia propuesta para Shirube.
- Crítica comunitaria de primera mano, [discusión sobre por qué se abandonan ADRs](https://www.reddit.com/r/softwarearchitecture/comments/1vehoxh/if_you_stopped_writing_adrs_what_actually_made/): describe falta de revisión, ownership y divergencia entre texto y código. No es una muestra neutral; motiva vincular la decisión a código/evidencia y evitar imponer ADR para cada cambio.

Los estándares indican estructura posible, no un método infalible. HN/Reddit
aportan experiencias particulares; el estudio de skills analiza contenido público,
no la configuración local de Codex ni el rendimiento de Shirube. La recomendación
de estado único más vistas derivadas se funda en los scripts/documentos revisados.
Durante la integración se adoptaron el estado breve y el mapa de rutas en
[estado-actual.md](../estado-actual.md), enlazados desde `AGENTS.md`; los nuevos
generadores/manifiestos siguen propuestos. La comparación de GSD Core, Spec Kit y
Beads está en el [informe coordinado](README.md#alternativas-contrastadas).

### Reproducibilidad de las skills locales leídas

Las siguientes copias locales, que sí se leyeron, no declaran versión; se identifica
su contenido por ruta y SHA-256 medido el 2026-10-15. Esto permite detectar si la
instrucción cambió antes de aplicar esta matriz. `skill-creator` se menciona como
disparador futuro a partir del catálogo disponible; su archivo local no se leyó ni
se usó en este informe.

| Skill | Ruta local | Versión declarada | SHA-256 |
|---|---|---|---|
| Ponytail | `/home/chris/.agents/skills/ponytail/SKILL.md` | No declarada | `1316a2f3f95741d2300b116fe0c2d81ce4a9568656ed0a62643f54aaf09957f2` |
| Systematic debugging | `/home/chris/.agents/skills/systematic-debugging/SKILL.md` | No declarada | `808fc5717aa88ad65efff312b11c186294d3e6ee301afb584e2f86599b137787` |
| Verification before completion | `/home/chris/.agents/skills/verification-before-completion/SKILL.md` | No declarada | `2befe7fc55bcadaa3d97dd9e8efeb633d2561c0ebe74c5a8b17c4d9e7e4520b3` |
| Playwright CLI | `/home/chris/.agents/skills/playwright/SKILL.md` | No declarada | `0ffaabcc8e0990627c4725f18bf1c7955534a796c1c199e872909de2013ce6a8` |

Si en el futuro se autoriza crear una skill reutilizable, revisar el alcance,
disparador y dependencias; luego comprobar unos pocos ejemplos positivos de
activación y prompts cercanos negativos en el agente destino antes de adoptarla.
No se hicieron esas pruebas aquí y no se recomienda un harness permanente sin una
necesidad concreta. No se creó, instaló ni configuró ninguna skill en este
encargo.
