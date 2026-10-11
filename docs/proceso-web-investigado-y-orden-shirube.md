# Plan de desarrollo de Shirube: investigación, inventario y orden de ejecución

2026-10-11, America/Lima. Investigación web solicitada expresamente por el usuario.
Este documento corrige el orden anterior «aprendizaje → backend → UI» cuando se
interpreta como dejar el diseño para el final. Los encargos técnicos pueden
separarse, pero producto, UX, diseño, aprendizaje y datos se coordinan desde el inicio.
No se modificó código ni se aprobó un diseño visual en esta investigación.

## Resultado principal y límites de las fuentes

MDN recomienda concretar objetivos y ordenar tareas antes de centrarse en código y
herramientas. GOV.UK distingue entender necesidades, explorar/probar soluciones y
construir una beta. No hay una secuencia única obligatoria para todas las webs.
La secuencia de abajo es nuestra aplicación a una app de estudio para hasta cinco
personas; no copiamos la organización, plazos ni burocracia de un servicio público.
Fuentes: [MDN, planificación](https://developer.mozilla.org/en-US/docs/Learn_web_development/Howto/Design_and_accessibility/Thinking_before_coding),
[GOV.UK, discovery](https://www.gov.uk/service-manual/agile-delivery/how-the-discovery-phase-works),
[GOV.UK, alpha](https://www.gov.uk/service-manual/agile-delivery/how-the-alpha-phase-works).

**Se puede aplazar la base de datos remota. No se debe aplazar la definición de los
datos ni el guardado local si el piloto debe conservar progreso.** IndexedDB ya es
una base de datos en el navegador. Mantenerla no obliga a contratar nube ni crear
un servidor ahora. Esta es una decisión de alcance para Shirube, basada en sus
necesidades y en las posibilidades de IndexedDB, no una prohibición de backend.
[MDN, IndexedDB](https://developer.mozilla.org/en-US/docs/Web/API/IndexedDB_API/Basic_Terminology).

## Secuencia aplicada, entregables y puertas

| Paso | Trabajo concreto | Qué permite avanzar |
|---|---|---|
| 0. Reutilizar y auditar | Leer estado, temario, investigación, catálogos y código. Separar lo existente, provisional, rechazado y pendiente. | Inventario trazable; ningún reinicio de la investigación pedagógica ya hecha. |
| 1. Definir producto y experiencia | Quién estudia, qué pretende lograr, dispositivos, navegación, recorrido de entrada/continuación, estudio, ayuda, corrección, pausa y repaso. Definir qué significa progreso y qué queda sin evaluar. | Mapa de pantallas y tareas, escenarios y criterios de aceptación. |
| 2. Investigar y probar diseño | Comparar 4–6 referencias actuales relevantes; justificar qué sirve y qué no. Bocetar recorridos, luego una propuesta visual con contenido japonés representativo y estados completos. Definir temas/componentes. | Propuesta navegable concreta, validación visual con el usuario y cambios registrados antes de extender el diseño. |
| 3. Estabilizar contratos mínimos | Lección, objetivo, requisitos por modalidad, recurso, intento, evidencia, repaso, perfil y versiones. Definir interfaz de guardado y separación UI/motor/datos. Puede avanzar en paralelo con 1–2. | Esquema coherente, ejemplos y reglas suficientes para implementar el primer recorrido sin adivinar datos. No exige diseñar toda una infraestructura remota. |
| 4. Construir un recorrido integrado local | UI diseñada + motor compartido + guardado real. Explicación → guía → prueba → corrección/evidencia → pausa → retorno → repaso. Cubrir las cinco familias P1. | Navegación real; recarga, teclado/IME, audio, respaldos, errores y conflictos comprobados; fidelidad al diseño. |
| 5. Validar el piloto | Pruebas con usuarios; revisión del japonés, variantes, rúbricas y audio; revisar retención/transferencia y comportamiento real del repaso. | Registro de qué está aprobado y por quién. Fallos funcionales y de experiencia resueltos; carencias esenciales visibles. |
| 6. Producir y revisar por lotes | Ampliar F/N5 y después N4–N1 por requisitos de actividades; aplicaciones tempranas, conversaciones, léxico, expresiones, kanji y medios correspondientes. Reutilizar familias. | Cada paquete pasa sus propios validadores y revisión antes de figurar disponible. No generar todos los audios/imágenes por anticipado. |
| 7. Incorporar backend cuando se necesite compartir | API, identidad, autorización, aislamiento de usuarios, sincronización, conflictos, importación del progreso local y almacenamiento de medios. Probar el destino localmente antes de desplegar. | Dos perfiles/dispositivos no mezclan datos; migración/rollback y restauración comprobados. Puede hacerse cuando haya un piloto útil, sin esperar a terminar N1. |
| 8. Publicar beta y mantener | Build de producción, HTTPS, rutas, medios, rendimiento, accesibilidad, recuperación, gestión de errores y actualizaciones/migraciones. Abrir solo contenido que supere sus puertas. | Pruebas reales en el entorno publicado. Registro de incidencias, mantenimiento y nuevas revisiones continuos. |

Los pasos son dependencias y puertas, no una cascada rígida. Diseño, contenido,
contratos y pruebas iteran juntos. Una prueba técnica temprana es útil para un riesgo
concreto, pero no acredita por sí misma una experiencia de estudio adecuada.
La accesibilidad atraviesa diseño, implementación y mantenimiento, como recomienda
[W3C WAI](https://www.w3.org/WAI/planning-and-managing/).

## Temas visuales: decidirlos antes de extender pantallas

El sistema debe cubrir identidad, tipografía latina/japonesa, tamaños, interlineado,
anchos, espaciado, jerarquía, iconos, bordes, sombras, fondos/gradientes y movimiento.
También necesita estados de foco, selección, carga, error, éxito, ayuda, pendiente
y controles deshabilitados. La propuesta se evalúa con texto japonés real, una
respuesta larga, audio, corrección y pantalla estrecha; una portada aislada no basta.
Estas son decisiones de diseño propuestas para Shirube, no valores universales.

Carbon documenta temas con tokens de función estable cuyos valores cambian según
el tema. Aplicación: los componentes usan «texto principal», «superficie», «foco»,
«error»; los archivos del tema asignan valores. Las escalas y componentes comunes
se comparten; las variantes visuales no alteran la lógica de aprendizaje.
No hace falta instalar Carbon ni migrar todos nuestros JSON a otro formato para
aplicar ese principio. [Carbon, temas](https://www.carbondesignsystem.com/building-blocks/foundations/themes/overview).

Los tres JSON existentes y su descubrimiento desde archivos son base técnica.
No demuestran una identidad visual buena ni una UI aprobada. Hay que validar la
propuesta principal y sus variantes, conservar preferencias y comprobar todos sus
estados. Gradientes o color no sustituyen composición y jerarquía.

Contraste: WCAG 2.2 establece al menos 4.5:1 para texto normal y 3:1 para texto grande,
con las excepciones que documenta el criterio. Comprobar texto sobre fondos y
variantes reales; un validador de pares de color no certifica toda accesibilidad.
Teclado completo y foco necesitan recorridos reales, no solo estilos CSS.
[W3C, contraste](https://www.w3.org/WAI/WCAG22/Understanding/contrast-minimum.html),
[W3C, teclado](https://www.w3.org/WAI/WCAG22/Understanding/keyboard.html).

## Temario, niveles/grados y evaluación

Distinguir tres asuntos en datos y pantallas:

1. **Organización editorial:** Fundamentos, N5, N4, N3, N2, N1 y campos T. Capítulo,
   apartado y bloque didáctico tienen IDs y propósitos diferentes. T es transversal.
2. **Capacidades del alumno:** qué puede hacer, con qué condiciones y por modalidad.
   Una actividad pertinente puede introducirse antes de terminar la banda completa.
   Lectura, escucha, teclado, producción escrita, trazos y habla no se acreditan
   automáticamente unas a otras.
3. **Evaluación y memoria:** intentos, condiciones, ayuda, correcciones, pendientes,
   evidencia independiente, transferencia y confirmación diferida. Recorrer pantallas
   no demuestra adquisición. El programador de repaso no decide por sí solo qué
   lección nueva corresponde al alumno.

El JLPT reconoce N5–N1; Fundamentos es una organización propia. Su FAQ explica por
qué ya no publica listas exhaustivas de vocabulario, kanji y gramática. Las cantidades
editoriales no deben presentarse como requisitos oficiales. El JF Standard aporta
un enfoque de tareas Can-do, sin basar el nivel simplemente en cuántas palabras o
estructuras se conocen. No inventar equivalencias automáticas JLPT↔CEFR ni una
certificación a partir de nuestros conteos.
[JLPT, niveles](https://www.jlpt.jp/e/about/levelsummary.html),
[JLPT, FAQ](https://www.jlpt.jp/e/faq/),
[Japan Foundation, JF Standard](https://www.jfstandard.jpf.go.jp/summaryen/ja/render.do).

Aplicación de diseño: etiquetas del nivel de referencia, estado editorial del
material y evidencia del alumno deben poder distinguirse. Las rúbricas y criterios
se definen antes de fabricar notas, barras o medallas. No hay aquí una escala de
notas aprobada ni motivos para inventar porcentajes de dominio. Se conservan las
reglas del proyecto: respuestas escritas, ritmo propio, sin calificar velocidad.

## Datos locales ahora y nube después

| Componente | Ahora | Cuándo ampliarlo |
|---|---|---|
| Contenido | Catálogos y paquetes versionados como archivos, IDs y procedencia conservados. | Backend editorial si aparece una necesidad real de edición/publicación compartida. |
| Progreso | IndexedDB, perfil explícito, intentos UTC, estados derivados y versiones. | Persistencia remota cuando deba cruzar dispositivos o usuarios. |
| Preferencias y temas | Guardado local mediante el mecanismo existente; archivos de temas. | Sincronización de preferencias cuando haya cuentas. |
| Respaldo/migración | Exportar/restaurar sin duplicados, hashes/manifiesto, tratamiento de incompatibilidades. | Importación autenticada al backend y prueba real local→nube. |
| Medios | Archivos locales del paquete, licencia, transcripción/alternativa y revisión. | Almacenamiento remoto/caché según distribución y tamaño comprobados. |
| Usuarios | Perfil local; definir identidad y aislamiento futuros en el contrato. | Cuentas autenticadas y autorización antes de compartir datos remotamente. |
| API/servidor | Interfaz de datos suficiente para UI/motor; no necesita servidor remoto ahora. | Implementar adaptador/API al aparecer sincronización y acceso compartido. |
| Sin internet | Servidor localhost y recursos locales pueden probarse sin conexión externa. | Si se requiere arrancar una app web publicada sin red, diseñar y probar caché/offline explícitos. |

El navegador gestiona cuotas y puede eliminar datos de almacenamiento no persistente;
se pueden solicitar garantías mayores con la Storage API según el navegador, pero
el respaldo sigue siendo parte del producto. Los datos están ligados al origen;
no asumir que cambiar dominio/puerto o publicar transfiere el progreso.
[MDN, cuotas y persistencia](https://developer.mozilla.org/en-US/docs/Web/API/Storage_API/Storage_quotas_and_eviction_criteria).

Una app en localhost no equivale a una PWA que arranca sin conexión después de cerrar
el servidor. Los service workers permiten servir recursos desde caché; hay que
comprobar versiones, fuentes, medios y navegación offline si se incorpora esta
capacidad. No está implementada automáticamente por usar IndexedDB.
[web.dev, service workers](https://web.dev/learn/pwa/service-workers).

Cuando llegue el backend previsto, Cloudflare documenta desarrollo D1 local con
Wrangler y separación de datos locales/remotos. Es una opción futura para probar
migraciones antes de publicar; no es razón para instalar D1 ahora encima del piloto
sin necesidad. Los datos del navegador tampoco se sincronizan por desplegar D1.
[Cloudflare D1, desarrollo local](https://developers.cloudflare.com/d1/best-practices/local-development/).

## Qué corregir ahora en Shirube

1. Mantener el código útil del piloto y la especificación; conservar el rechazo
   visual. No reconstruir temario, motor y datos para corregir el diseño.
2. Completar primero el mapa de experiencia, criterios y comparación visual pendiente,
   seguido de propuesta navegable con contenido representativo. El usuario debe
   poder valorar un resultado concreto antes de extenderlo a toda la app.
3. En paralelo, cerrar contratos de objetivos/evidencia y datos mínimos. No dar
   por definitivo el repaso fijo ni usarlo como adquisición o selector curricular.
4. Integrar la propuesta elegida en un recorrido local con guardado real y revisar
   conjuntamente UX, aprendizaje y errores. No crear otro prototipo sin persistencia.
5. Cerrar las revisiones editoriales/lingüísticas/audio y pruebas humanas pendientes.
   Escalar paquetes por dependencias; nube cuando el uso compartido la requiera.

## Estado de la investigación inicial (ampliada más abajo)

Se consultaron fuentes web primarias de planificación, prototipado, temas,
accesibilidad, almacenamiento, offline, destino técnico y niveles de japonés.
Se reutilizaron los catálogos y documentos pedagógicos locales. No se creó una goal,
no se desplegó nada y no se cambió el código. No se hicieron pruebas de app durante
esta investigación documental. La comparación de 4–6 interfaces educativas,
el mapa completo de pantallas y la propuesta visual siguen pendientes; esta
investigación del proceso no debe hacerse pasar por esa entrega de diseño.

## Ampliación: comunidades, profesionales y proyectos reales

Ampliación consultada el 2026-10-11. Este es el documento de referencia para el
orden de desarrollo; complementa la especificación de material y el handoff P1.
La investigación anterior cubría principalmente documentación oficial. Esta
ampliación añade discusión de experiencias, prácticas de equipos y repositorios.
No pretende haber leído todos los foros de Internet ni establecer un ranking de
«mejores desarrolladores». Se seleccionan fuentes por pertinencia, trazabilidad,
argumentos y contraste, no por votos o estrellas. No se contactó a sus autores.

| Fuente consultada | Tipo y alcance | Hallazgo y decisión para Shirube |
|---|---|---|
| [r/ExperiencedDevs: diseño antes de desarrollar](https://www.reddit.com/r/ExperiencedDevs/comments/15rdwmt/how_common_is_design_first_before_work_can_even/) | Discusión de 2023; experiencia autodeclarada, opiniones contrapuestas | Algunos equipos requieren recorridos/diseños estables; otros iteran con prototipos. Aparecen problemas cuando UX y backend no contrastan supuestos. Decisión: diseñar pronto los recorridos críticos y revisar sus datos/errores conjuntamente, sin esperar al acabado de cada pantalla. |
| [r/webdev: planificación de proyectos](https://www.reddit.com/r/webdev/comments/1i4ns7h/how_do_you_properly_plan_out_your_projects_before/) | Discusión de 2025; incluye preferencias personales y autopromoción | Hay propuestas de wireframes, contratos simulados y pequeños incrementos, además de backend primero. No demuestra un orden universal. Decisión: bocetos para explorar; el piloto aceptable debe conectar guardado real. No adoptar cada herramienta mencionada. |
| [Software Engineering Stack Exchange: frontend o backend primero](https://softwareengineering.stackexchange.com/questions/55883/front-end-first-or-back-end-first-of-the-two-which-is-a-good-system-design-prat/55898) | Discusión antigua, 2011; útil para riesgos organizativos, no versiones tecnológicas | Construir datos sin validar necesidades puede desperdiciar trabajo; una interfaz aparente puede dar falsa impresión de avance. Decisión: evaluar recorridos completos y distinguir maqueta, implementación y verificación. |
| [Basecamp, Shape Up: encontrar los elementos](https://basecamp.com/shapeup/1.3-chapter-04) | Método publicado por un equipo de producto; práctica contextual | Distingue estructura e interacción de decisiones visuales detalladas. Decisión: mapa y bocetos del estudio antes del acabado, seguidos de propuesta visual concreta. No importar sus ciclos ni organización al proyecto. |
| [Fowler y Sadalage: diseño evolutivo de bases de datos](https://martinfowler.com/articles/evodb.html) | Práctica profesional de cambios pequeños, migraciones y pruebas | El esquema evoluciona con cambios versionados y verificables. Decisión: no diseñar ahora todas las tablas futuras; sí preservar versiones y probar transformación/restauración del progreso. |
| [Ink & Switch: local-first](https://www.inkandswitch.com/essay/local-first/) | Investigación y visión de arquitectura, no receta de implementación | Destaca control de datos, funcionamiento local y colaboración. Decisión: conservar exportación y autonomía; nuestro IndexedDB actual no acredita sincronización, colaboración ni cumplimiento completo de esa visión. No introducir CRDT por anticipado. |
| [Kolibri, repositorio](https://github.com/learningequality/kolibri) y [guía de desarrollo](https://kolibri-dev.readthedocs.io/en/latest/getting_started.html) | Plataforma educativa real y documentación de sus mantenedores | Combina sistema de diseño, pruebas automáticas, QA manual y revisión de cambios. Decisión: adoptar esas comprobaciones a escala pequeña; conservar React/Vite, sin instalar la plataforma ni copiar su infraestructura. |
| [Ricecooker, repositorio](https://github.com/learningequality/ricecooker) | Canalización educativa documentada por sus autores | Separa preparación/importación de publicación/distribución. Decisión: paquetes validados y revisados antes de figurar disponibles, con medios/licencias trazables; no crear pantallas a mano por cada tema. |
| [Learning Equality, foro de contribución](https://community.learningequality.org/t/how-to-get-started-with-contribution/2815) | Foro del proyecto con respuesta de su comunidad | Remite a documentación y tareas acotadas existentes. Decisión: retomar inventario y contratos antes de abrir trabajo nuevo; el foro no certifica por sí solo una arquitectura. |
| [Anki Forums, discusión sobre pasos de aprendizaje y FSRS](https://forums.ankiweb.net/t/in-what-ways-does-fsrs-struggle-with-lots-of-learning-steps-or-longer-learning-steps/69848) | Discusión técnica de 2026; dependiente de versión | Los detalles del programador y sus recomendaciones evolucionan. Decisión: contrastar manual/versión al adoptarlo; no convertir un comentario o una receta antigua en regla pedagógica universal. |
| [Anki, opciones oficiales](https://docs.ankiweb.net/manual/deck-options) y [ts-fsrs](https://github.com/open-spaced-repetition/ts-fsrs) | Manual del producto y repositorio del algoritmo TypeScript | Permiten estudiar una política de memoria existente. Decisión: cerrar primero qué evidencia produce Shirube y cómo se representa; FSRS es una opción por evaluar, no implementación ya incorporada ni garantía de aprender japonés. |
| [React Spectrum, incidencia IME #10249](https://github.com/adobe/react-spectrum/issues/10249) y [MDN, isComposing](https://developer.mozilla.org/en-US/docs/Web/API/KeyboardEvent/isComposing) | Reporte reproducible de junio de 2026 y API documentada | Enter/Escape pueden interferir con composición CJK. Decisión: comprobar introducción y conversión japonesa reales en los navegadores admitidos; no copiar un parche de una incidencia sin reproducir nuestro caso. |
| [Irodori, descripción oficial](https://www.irodori.jpf.go.jp/en/about.html) | Material de Japan Foundation para comunicación cotidiana | Referencia de objetivos comunicativos y uso contextual. Decisión: reutilizar el enfoque de tareas y la investigación local; no atribuirle cobertura N1 ni permiso general para redistribuir sus medios. |

Las discusiones comunitarias sirven para descubrir riesgos y alternativas. Las
conclusiones técnicas se apoyan en documentación primaria, y las decisiones de
alcance se identifican como decisiones de Shirube. No se atribuye consenso a todos
los profesionales. No se verificaron identidades profesionales de comentaristas.

### Qué se adopta y qué se descarta de esas experiencias

Se adopta descubrir la tarea, explorar soluciones, poner a prueba riesgos, trabajar
con incrementos integrados, revisar resultados y evolucionar datos con versiones.
La evidencia de estos métodos aparece también en las fases discovery/alpha de
GOV.UK y en la guía de contribución de Kolibri citadas arriba. Esto no demuestra
que haya un único método superior para cualquier proyecto.

Para Shirube se descarta una cascada que cierre todo el backend antes de mirar UX,
y también extender una maqueta bonita sin resolver evidencia ni guardado. No se
necesitan microservicios, Kubernetes, un editor visual de cursos ni un framework
LMS completo para cinco personas. Estas son decisiones de proporcionalidad del
proyecto, sujetas a necesidades reales posteriores.

## Inventario reutilizable: qué tenemos y para qué sirve

Inventario contrastado con archivos y estados locales el 2026-10-11. «Existe» no
significa «aprobado». Las comprobaciones funcionales de P1 de esta tabla son las
registradas previamente: no se ha vuelto a ejecutar la app durante esta ampliación.

| Activo | Ubicación | Estado y uso siguiente |
|---|---|---|
| Reglas y continuidad | [AGENTS](../AGENTS.md), [continuidad](continuidad-y-orden.md) | Vigentes. Leer primero y actualizar al cerrar cada encargo. |
| Alcance y producción global | [construcción](construccion-del-curso-completo.md), [método adaptativo](metodo-adaptativo-frecuencia-kanji-y-despliegue.md), [encargo original](prompt-goal-material-completo.md) | Decisiones/especificaciones; sus propuestas no acreditan implementación. Este documento concreta el orden de producto. |
| Índice editorial | [índice](../temario-oficial-japones.md) y volúmenes [F](../temario-01-fundamentos.md), [N5–N4](../temario-02-n5-n4.md), [N3](../temario-03-n3.md), [N2–N1](../temario-04-n2-n1.md), [campos T](../temario-05-campos-tematicos.md) | 258 capítulos / 1604 subapartados catalogados; referencia editorial, no 1604 lecciones listas. Conservar IDs. |
| Desarrollo editorial adicional | [N5–N4](../desarrollo-n5-n4.md), [N3–N1](../desarrollo-n3-n1.md), `archivo/temario-oficial-japones-v2.md` | Consultar como antecedentes; no convertir un archivo histórico en segunda fuente canónica ni duplicar su contenido. |
| Investigación de aprendizaje | [bloques y dominio](../aprendizaje-por-bloques-y-dominio.md), [evidencia y memoria](../evidencia-memoria-y-repasos.md), [prerrequisitos](../investigacion-prerrequisitos-evidencia.md), [flujo multimedia](../flujo-estudio-multimedia-y-evaluacion.md) | Reutilizable para contratos/rúbricas. No reiniciar esta investigación; verificar qué reglas implementa realmente P1. |
| Investigación curricular/arquitectura | [currículas](../investigacion-curriculas-japones.md), [arquitectura](../arquitectura-aprendizaje-investigacion.md), [fuentes del temario](../fuentes-y-cobertura-temario.md) | Antecedentes con fuentes; no equivalen a validación de eficacia del producto. |
| Especificación de material | [entrada](material/README.md), [especificación](material/especificacion.md), [producción P0–P7](material/produccion.md), [aceptación](material/aceptacion.md) | Especificado/auditado documentalmente. Reutilizar perfiles y campos; P1 conserva puertas pendientes. |
| Cobertura, fuentes y ejemplos | `docs/material/cobertura.json`, `fuentes.json`, `casos.json`, `dialogos.json`, `muestras.json`, [resumen](material/cobertura-resumen.md) | 42 perfiles, 18 casos, 10 diálogos + 2 microinteracciones, 6 fichas + 1 paquete. Muestras borrador; revisión humana pendiente. |
| Inventario kanji | [inventario](material/kanji/INVENTARIO.md), `inventario.json`, `jmdict-candidatos.json`, `upstream/` | 2383 caracteres candidatos únicos; 7493 relaciones léxicas iniciales + 1611 adicionales. Selección/revisión y derechos pendientes donde se señala. No son requisitos oficiales JLPT. |
| Auditoría y carencias | [estado material](material/estado.md), [licencias](material/licencias-y-carencias.md), [revisión](material/revision-linguistica.md), `auditoria.json`, `verificacion.txt` | Informes de la especificación. Las frases sobre ausencia de app en ese estado describen aquel encargo; el estado posterior de app está en P1. |
| Automatización editorial | `scripts/material-audit.py`, `material-cobertura.mjs`, `material-kanji.py`, `curriculum.mjs` | Validadores/extractores existentes. Ejecutar validación pertinente; no repetir descargas/extracción cuando no cambien fuentes. |
| Base web | `package.json`, `src/main.tsx`, `src/App.tsx`, `src/style.css`, `src/views/Curriculum.tsx`, `src/generated/` | React/TypeScript/Vite y catálogo generado. Pantallas de laboratorio implementadas; UI rechazada. No reemplazar el stack para maquillar el problema de diseño. |
| Temas | `src/themes/papel.json`, `tinta.json`, `grafito.json`, `scripts/check-themes.mjs` | Tres temas con roles semánticos y comprobación de pares. Falta diseño visual aceptado y accesibilidad completa. |
| Contenido piloto y motor | `src/learning/content.ts`, `engine.ts` | Cinco muestras, 23 actividades y 14 objetivos; política fija 1/3/7/14 días provisional. No adquisición calibrada ni selector completo. |
| Datos y respaldo | `src/learning/store.ts`, `backup.ts` | IndexedDB, transacciones, conflictos y respaldo SHA-256/manifiesto. Un perfil local; migraciones amplias, escala y sincronización pendientes. |
| Multimedia piloto | `public/media/p1-a.wav`, `p1-b.wav`, `LICENSE-Mei.txt`, `src/learning/media.json`, `scripts/generate-p1-audio.py` | Dos audios sintéticos borrador, no revisados. Cero imágenes didácticas producidas; el favicon no es material de enseñanza. |
| Pruebas/evidencias P1 | `tests/learning.test.ts`, [handoff](p1/estado-y-encargos.md), [salida](p1/verificacion.txt), `output/playwright/` | Registro previo: 11 pruebas, build, navegación de cinco familias y 48 intentos de laboratorio. Capturas/logs no prueban aprendizaje humano ni aprobación visual. |
| Infraestructura compartida | No implementada | Sin API remota, autenticación, cinco cuentas, D1/R2, sincronización o despliegue. No es necesario incorporarla para diseñar/probar el siguiente recorrido local. |

## Plan ejecutable: dependencias y aceptación por etapa

Los pasos 0–8 de la primera tabla siguen vigentes. Las siguientes fichas precisan
su ejecución; no constituyen un segundo plan. El plan de material P0–P7 es la
canalización editorial dentro de este proceso. P1 técnico es una base parcial del
paso 4; no permite saltar diseño, revisión ni validación.

### E0 — Consolidar el punto de partida

**Estado:** inventario documental de esta ampliación realizado; reconciliación
funcional completa pendiente cuando se retome implementación.

**Entrega:** una lista de tareas con ID, dependencia, archivo responsable, estado,
prueba esperada y carencia. Preservar catálogos, intentos y respaldos existentes.
La comprobación de esta entrega (`git rev-parse --is-inside-work-tree`) confirma
que la carpeta todavía no es un repositorio Git. Antes de cambios amplios,
establecer historial local recuperable. No publicar el repositorio por ese motivo.

**Aceptación:** cualquier persona puede distinguir material planificado, muestras,
código funcional, UI rechazada y ausencia de nube. No hay cifras de «curso listo»
basadas solo en filas del índice. Los documentos antiguos quedan contextualizados.

### E1 — Definir la experiencia y cómo presentar el curso

**Depende de:** E0. **Estado:** requisitos generales existentes; mapa detallado pendiente.

**Entrega propuesta:** inicio con continuar/repasar/aplicar; explorador del curso;
recorrido de estudio; evidencia comprensible; preferencias y recuperación de datos.
Mapear entrada nueva, retorno, pista, corrección, respuesta ambigua, pausa, fallo de
audio, fallo de guardado y repaso vencido. Definir qué permanece visible y cómo
volver al punto anterior sin perder respuesta.

El explorador separa Fundamentos y N5–N1, ofrece campos temáticos transversales y
muestra estado editorial. Cada capítulo enlaza sus bloques cuando existan. No
convertir el índice completo en una fila interminable de botones «estudiar» para
apartados sin lecciones. Cada bloque indica objetivo observable, requisitos por
modalidad, contenido/recursos asociados y estado. La recomendación de siguiente
actividad y la exploración manual deben coexistir.

**Aceptación:** para cada acción del estudiante hay resultado, datos requeridos,
error y recuperación definidos. El usuario reconoce qué puede practicar, qué está
pendiente y qué evidencia posee, sin leer detalles internos del motor.

### E2 — Resolver dirección visual y temas

**Depende de:** recorridos críticos de E1; coordinar con E3. **Estado:** pendiente.

**Entrega:** comparación visual documentada de 4–6 referencias actuales y dos
alternativas iniciales de composición; después una propuesta coherente navegable.
Elegir referencias por tareas: estudio/escritura, repaso, japonés, navegación de
contenido y accesibilidad. Registrar URL, fecha, captura observada, patrón útil,
limitación y decisión. No basta nombrar productos o copiar su portada. Si una
pantalla exige cuenta, declarar el límite de lo observado.

Concretar tipografías japonesa/latina y sus licencias, escala, interlineado,
espaciado, anchos, componentes, iconografía y estados. Probar kana/kanji, furigana,
texto largo, entrada IME, feedback y reproductor. Una fuente alternativa para
reconocimiento debe ser legible y lingüísticamente válida, no una deformación.
Hacer pruebas con un tema principal claro y uno oscuro antes de ampliar variantes.
Mantener colores semánticos y descubrimiento desde archivos, sin valores de tema
esparcidos por las pantallas.

**Aceptación:** propuesta concreta revisable con contenido real y estados clave,
comparación con referencias y registro de valoración del usuario. No declarar
aprobación por silencio ni por superar contraste. Si falta valoración, conservar
estado «propuesta pendiente» y avanzar solo trabajo independiente ya autorizado.

### E3 — Cerrar contratos mínimos de aprendizaje y datos

**Depende de:** E0/E1; puede avanzar mientras E2 se explora. **Estado:** parcial P1.

**Entrega:** contratos versionados y ejemplos de contenido, objetivo/modalidad,
requisitos, recurso, intento, evaluación, revisión, repaso, perfil y sesión.
Identificar datos persistentes y derivados, reglas de actualización y compatibilidad.
UI solicita acciones al motor; motor devuelve decisiones; almacenamiento confirma
operaciones. Un cambio de tema no altera evaluación; migrar almacenamiento no
redefine retroactivamente una respuesta.

Resolver primero los huecos ya conocidos: intento con reloj dudoso conservado y
marcado sin acreditar memoria; orden de eventos simultáneos; revisiones de contenido
y evaluador; restauración incompatible con mensaje/recuperación. Cerrar la separación
entre enseñar, guía, recuperación inmediata, transferencia y comprobación diferida.
No acreditar objetivos componentes que la respuesta no permite observar.

Decidir explícitamente si esta fase conserva el repaso provisional o adopta otra
política, con versión, pruebas y límites. No exigir FSRS por moda, ni presentar el
intervalo fijo como estimación científica personalizada. El selector curricular
filtra requisitos por modalidad y revisión del material; la cola de repaso atiende
memoria. Registrar las razones de recomendación sin inventar porcentajes de dominio.

**Aceptación:** ejemplos positivos, negativos, ambiguos y con ayuda tienen resultado
previsible; IDs/referencias válidos y requisitos obligatorios sin ciclos; doble
importación idempotente; migración conserva originales recuperables y significado.

### E4 — Integrar un recorrido real en local

**Depende de:** E1, propuesta de E2 y contrato suficiente de E3. **Estado:** laboratorio
parcial existente; nueva experiencia e integración aceptada pendientes.

**Entrega:** reutilizar las cinco familias P1 con el diseño propuesto. Conectar
explicación → guía → respuesta escrita → feedback → evidencia → pausa/retorno →
repaso. Incorporar una aplicación temprana que use requisitos realmente disponibles,
sin bloquear por terminar el capítulo entero. Probar una tarea avanzada solo como
muestra técnica no acredita acceso del principiante ni contenido revisado.

Comprobar entrada japonesa real y conversión de candidatos; Enter de composición
no envía, Escape de IME no borra el estudio, atajos no interfieren y el foco vuelve
al lugar adecuado. La selección múltiple puede ayudar en una práctica concreta,
pero la evidencia principal solicitada es respuesta escrita. Audio fallido impide
registrar una prueba auditiva válida; ayudas/transcripción quedan registradas.

**Aceptación:** navegación real en localhost y build de producción local; recarga y
reinicio conservan lo confirmado; exportación/restauración, dos pestañas, cuotas y
corrupción tienen salidas seguras; escritorio y pantalla estrecha funcionan con
teclado/mouse. Toda comprobación indica navegador, fecha, caso y resultado.
No declarar PWA/offline ni accesibilidad total por estas pruebas limitadas.

### E5 — Validar contenido y aprendizaje del piloto

**Depende de:** E4; preparar revisión lingüística desde E3. **Estado:** pendiente.

**Entrega:** paquete de revisión con texto, intención, variantes, contraejemplos,
rúbricas, audio/transcripción, fuente/licencia y versión. Revisor competente
identificado revisa naturalidad, registro/cortesía, pronunciación y correcciones.
Registrar aprobación, incidencias y cambios; volver a revisar lo afectado.

Probar con personas tareas concretas: empezar, entender consigna, escribir japonés,
interpretar feedback, pausar y retomar/repasar. Separar observación de usabilidad de
resultados de aprendizaje. Para transferencia y recuerdo diferido, usar actividades
pertinentes y fechas reales; no fabricar un estudio longitudinal con reloj simulado.
Con pocos usuarios, documentar observaciones sin proclamar eficacia general.

**Aceptación:** contenido aprobado en sus modalidades, medios esenciales revisados,
flujo utilizable y carencias explícitas. Ausencia de revisor impide declarar ese
material disponible; no impide continuar contratos/pruebas y preparación de borradores.

### E6 — Producir el curso por lotes reutilizables

**Depende de:** familia validada en E4/E5; no requiere terminar todo el catálogo.
**Estado:** especificación/candidatos; autoría y publicación por lotes pendientes.

**Entrega por paquete:** IDs del índice → objetivos → requisitos por modalidad →
explicación → práctica guiada → evidencia independiente → aplicación/transferencia
→ repaso → medios/licencias → revisión → publicación. Reutilizar plantillas y motor;
una familia nueva puede requerir desarrollo, un capítulo nuevo no exige otro motor.

| Banda | Aplicaciones tempranas propuestas, por verificar en cada paquete |
|---|---|
| Fundamentos | Decodificar kana conocidos y aprender palabras que los usen; distinguir significado, sonido y reconocimiento. No exigir todo el silabario para la primera aplicación. |
| N5 | Intercambios sobre necesidades, lugares, compras, preferencias y rutinas; vocabulario, fórmulas útiles y kanji en palabras contextualizadas. |
| N4 | Relatar experiencias, coordinar planes, pedir/aclarar información y explicar razones; conversaciones con respuestas plausibles y variación de situación. |
| N3 | Resolver problemas cotidianos, comprender avisos, conectar información y resumir; escucha/lectura con inferencia accesible y producción con rúbrica. |
| N2 | Contrastar opiniones y argumentos, comprender textos/noticias pertinentes y ajustar registro; vocabulario y expresiones que sirvan a esas tareas. |
| N1 | Interpretar implicaturas, postura y matices, sintetizar fuentes y producir según contexto; rúbricas que no reduzcan naturalidad a coincidencia literal. |

Estas tareas son decisiones editoriales, no equivalencias oficiales ni actividades
ya disponibles. Incorporar usos conversacionales naturales en todas las bandas
según recursos, incluyendo contextos distintos de los ejemplos iniciales del
usuario. Revisar turnos, omisiones, colocaciones y cortesía, no solo traducciones.

Para cada recurso decidir si audio, imagen, vídeo, diagrama o texto aporta algo al
objetivo. No imponer imagen a todo apartado ni fabricar cantidades antes de cerrar
el paquete. Audio: guion, voz/licencia, transcripción, control de reproducción y
revisión; imagen: propósito, procedencia/derechos y alternativa; vídeo externo:
acceso, licencia y alternativa si desaparece. Un enlace a YouTube no es permiso de
redistribución ni garantía permanente. Trazos/habla se mantienen como práctica no
evaluada hasta disponer de un mecanismo de evaluación adecuado.

**Aceptación:** validación completa del paquete y revisión del contenido publicado;
conteos por estado y modalidad; cobertura deduplicada de vocabulario/kanji realmente
enseñados. La selección CEJC/BCCWJ y los derechos Waller siguen pendientes donde
se documentan; no anunciar frecuencia medida sin datos. Un lote fallido no obliga
a rehacer los aprobados ni a detener trabajo independiente.

### E7 — Añadir uso compartido cuando sea necesario

**Depende de:** contratos estables y piloto útil; puede solaparse con E6. **Estado:**
planificado, sin implementación. No esperar a terminar N1 para servir a cinco personas.

**Disparador:** necesidad de entrar desde varios dispositivos, cuentas separadas o
respaldo remoto. Un perfil distinto en el navegador no equivale a autenticación.

**Entrega:** elegir identidad, API/Worker, datos D1 y medios R2 solo si se justifican;
probar localmente con Wrangler, migraciones y usuarios de prueba. Separar identidad
servidor de IDs enviados por cliente; autorización y aislamiento de progreso.
Importar respaldo local de forma explícita, deduplicar y reconstruir estado. Definir
reintentos, conflictos y bajas/exportación de cuenta antes de anunciar sincronización.
Revisar cuotas/precios actuales al elegir y desplegar, no prometer gratuidad perpetua.

**Aceptación:** cuentas A/B no acceden al progreso ajeno; importar dos veces no duplica;
fallo de red y actualización de esquema no pierden intentos; restauración y reversión
de versión ensayadas. Datos de D1 local no se transfieren solos a producción.
Referencias oficiales: [desarrollo local](https://developers.cloudflare.com/d1/best-practices/local-development/)
y [migraciones D1](https://developers.cloudflare.com/d1/reference/migrations/).

### E8 — Publicar, operar y ampliar

**Depende de:** E5 y lote disponible; E7 si se ofrece acceso compartido. **Estado:** pendiente.

**Entrega:** entorno de prueba publicado y después beta con contenido habilitado
selectivamente, HTTPS, rutas y medios comprobados, fuentes/licencias, presupuesto
de carga, política de actualización y recuperación. Registrar errores útiles sin
volcar respuestas personales en registros públicos. Si se requiere inicio sin red,
implementar y ensayar caché, versiones y actualización; no etiquetarlo offline antes.

**Aceptación:** casos críticos en el entorno real, respaldo/restauración y migración
probados, incidencias prioritarias resueltas y responsable de mantenimiento definido.
Automatizar controles al integrar cambios; release identifica versión de app,
contenido, evaluador y política. Corregir errores conservando evidencia original y
explicando qué interpretación cambia, sin atribuir progreso inventado al alumno.

## Qué significa «listo»: cuatro estados y varias puertas

| Estado del material | Evidencia mínima |
|---|---|
| Planificado | Objetivo, ubicación editorial, modalidad, dependencias y recursos previstos. |
| Borrador | Contenido y recursos propuestos con IDs y procedencia; puede probarse internamente. |
| Revisado | Revisión competente registrada de la versión y modalidades concretas; fuentes/derechos resueltos para el uso previsto. |
| Disponible | Además de revisado, integrado, accesible en el producto, con medios necesarios, evaluación y guardado probados. |

Una revisión de texto no aprueba audio; una corrección de errata puede exigir nueva
revisión de lo afectado. Las cuatro etiquetas describen material, no equivalen al
estado de desarrollo del motor. Para software registrar por separado propuesto,
implementado, comprobado y limitaciones. Para alumno registrar evidencia por
objetivo/modalidad; ni etiqueta N1 ni «disponible» implica dominio.

Si «grados» significa notas, falta acordar una rúbrica antes de mostrarlas. Si
significa niveles, usar bandas editoriales y capacidades observables. No mostrar
porcentaje de dominio, nivel certificado o aprobado JLPT derivado solo de completar
pantallas. No añadir minutos, cronómetros o clasificación por rapidez.

## Verificación proporcionada y continuidad

| Cambio | Verificación adecuada y su límite |
|---|---|
| Documento/plan | Rutas, consistencia con estado, fuentes y entregables. No atribuirse una nueva prueba de la app. |
| Contenido/catálogo | Validadores existentes, referencias/duplicados/estados y revisión lingüística/medios. Un JSON válido no acredita japonés natural. |
| Motor/evaluador | Casos correctos, incorrectos, ambiguos, ayudas, transferencias y fechas controladas. Un test no prueba eficacia en personas. |
| Guardado/migración | Persistencia real, reintentos/conflictos, cuotas, corrupción, importación y recuperación; respaldo anterior conservado. |
| UI | Recorridos reales, teclado/IME, foco, texto japonés, audio, estados, pantallas y comparación visual; revisión humana del resultado. |
| Publicación | Build y navegación en destino, identidad/aislamiento si aplica, medios, recuperación, costes y actualización. |

Comandos existentes, desde la raíz: `npm test`, `npm run build`,
`python scripts/material-audit.py`. El comando
`node scripts/material-cobertura.mjs` regenera la matriz y su resumen; no es una
comprobación de solo lectura y se reserva para cambios pertinentes de cobertura.
La auditoría también actualiza su informe. Consultar la ayuda/código de los validadores antes de emplear opciones no documentadas.
`npm run build` genera catálogo y comprueba temas/tipos/presupuesto; no sustituye
pruebas de navegador. Ejecutar solo lo relevante al cambio. No repetir extracción
kanji o generación multimedia para verificar un Markdown.

Cada continuación lee continuidad y el siguiente hito pendiente, conserva resultados
y actualiza estado con fecha, archivos y evidencia. Si se reparte trabajo entre
chats/agentes autorizados, asignar archivos/responsabilidad sin ediciones simultáneas
contradictorias. Delegar a Luna conteos, normalización y validaciones mecánicas cuando
esté autorizada y disponible; reservar decisiones/revisión competente a su función.
No reiniciar fuentes ni pedir un encargo nuevo para cada bloque ya autorizado.

## Próximo trabajo concreto y límites de esta entrega

1. E1: completar mapa de navegación/recorridos y criterios usando este inventario.
2. E2: comparar visualmente 4–6 interfaces y preparar propuesta navegable con japonés
   real; E3 puede avanzar en contratos y defectos ya identificados sin depender del acabado.
3. E4/E5: integrar la propuesta en la base local existente y cerrar revisión/pruebas
   antes de extender las familias a lotes. E6 y E7 avanzan según sus puertas.

**Completado aquí:** ampliación y contraste de investigación del proceso, inventario
local, orden detallado con dependencias, entregables, estados y verificaciones.
**Pendiente:** mapa UX completo, comparación visual, diseño aceptado, implementación
de mejoras, revisiones competentes, pruebas humanas, curso producido y nube.
Esta entrega es documental; no modifica la app, no crea otra goal/chat, no aprueba
la UI rechazada y no convierte audios borrador en recursos disponibles.

Verificación documental de esta ampliación: enlaces Markdown locales de este plan
y continuidad comprobados sin destinos ausentes; rutas principales del inventario
contrastadas. No se ejecutaron generación de medios, extracción de kanji ni tests
de app para este cambio documental. Los resultados históricos conservan su alcance.

## Organización recomendada: goals, agentes y modelos

Consulta adicional: 2026-10-11. Recomendación para el estado actual, no benchmark
comparativo realizado sobre Shirube. No se ha creado ninguna goal ni delegado
trabajo por esta consulta. Los ajustes concretos deben revisarse según resultados.

**Siguiente encargo:** una goal acotada de experiencia y diseño (E1/E2), coordinada
con la auditoría de contratos E3, que termine en una propuesta navegable local con
contenido japonés representativo y un informe de integración. No otra investigación
general de desarrollo. Comparar 4–6 interfaces, extraer decisiones y cerrar la
búsqueda cuando las necesidades del recorrido estén cubiertas. Conservar los datos
y motor existentes; la valoración visual pendiente no se sustituye por tests.

| Responsabilidad | Modelo/esfuerzo propuesto | Entrega y límite |
|---|---|---|
| Coordinación, experiencia, composición y prototipo | GPT-6.1 Sol High | Mapa de tareas, referencias contrastadas, propuesta visual y estados. Un responsable integra decisiones; el modelo no garantiza buen gusto ni aprobación. |
| Exploración auxiliar independiente | GPT-6 Luna High | Extraer patrones verificables de referencias asignadas, inventario de estados y comprobación de enlaces. No delegar estrategia visual completa ni repetir la búsqueda del coordinador. |
| Auditoría técnica independiente | GPT-6 Luna High inicialmente | Listar datos/eventos requeridos por el recorrido frente a contratos actuales, con rutas y carencias; solo lectura durante diseño. Escalar hallazgos complejos a Sol. |
| Integración UI/motor/guardado y migraciones | GPT-6.1 Sol High | Siguiente goal, una vez concreta la propuesta; pruebas de recorrido y conservación de progreso. Luna puede implementar tareas delimitadas por archivo. |
| Problemas difíciles o revisión puntual de gran impacto | GPT-6 Astra Light/Medium | Uso selectivo si Sol deja contradicciones o no resuelve un riesgo importante. No obligatorio ni activo permanentemente. |
| Producción mecánica posterior | GPT-6 Luna High + validadores existentes | Normalizar paquetes y metadatos con esquema estable. Revisión competente del japonés/audio sigue siendo una puerta independiente. |

La [documentación oficial de modelos](https://learn.chatgpt.com/docs/models)
recomienda Sol para trabajo complejo sostenido, Luna para tareas enfocadas y
repetibles y Astra para los casos más exigentes. Las asignaciones de esta tabla son
nuestra aplicación, no resultados medidos de calidad visual o precisión japonesa.
High es una propuesta razonable para las decisiones actuales; Medium basta para
ajustes rutinarios. No usar Max/Ultra por defecto ni prometer ahorro porcentual.

Organización propuesta: un chat coordinador y hasta dos subagentes con encargos
independientes cuando estén autorizados; pueden usarse de forma sucesiva si no
hay dos tareas útiles en paralelo. Este entorno permite tres agentes concurrentes
incluido el principal. Evitar tres chats autónomos editando la misma base.
La [guía oficial de subagentes](https://learn.chatgpt.com/docs/agent-configuration/subagents)
advierte del consumo adicional de tokens y de los conflictos en escrituras paralelas.
Priorizar exploración/revisión independiente y un integrador; ejecutar conteos con
scripts antes de gastar llamadas de modelo.

Secuencia de goals propuesta: (1) experiencia/diseño y propuesta concreta; (2)
integración local y consolidación de aprendizaje/datos; (3) producción/revisión por
lotes, con uso compartido cuando aparezca su necesidad. Una goal organiza objetivo,
aceptación y continuidad; los agentes ejecutan subtareas. No hace falta crear una
por cada pantalla, tema o capítulo, ni introducir modelos en la app para desarrollar
la app. Las revisiones humanas y publicación conservan sus puertas propias.

### Revisión de la recomendación: Sol suficiente y paralelismo concreto

Datos oficiales vueltos a consultar el **2026-10-11**. Esta precisión sustituye la
idea de reservar una intervención rutinaria de Astra: **cero usos previstos de
Astra para el próximo hito**. Sol 6.1 es la opción inicial para UX, diseño,
contratos, integración y revisión técnica. No hay una necesidad demostrada de
Astra en Shirube ni una prueba propia que justifique su coste adicional.

Tarifas API Standard por millón de tokens, entradas no cacheadas y contexto que no
supere el umbral de recargo publicado:

| Modelo | Entrada USD | Salida USD | Fuente oficial |
|---|---:|---:|---|
| GPT-6 Luna | 0.10 | 0.50 | [Ficha Luna](https://developers.openai.com/api/docs/models/gpt-6-luna) |
| GPT-6.1 Sol | 2.00 | 10.00 | [Ficha Sol](https://developers.openai.com/api/docs/models/gpt-6.1-sol) |
| GPT-6 Astra | 10.00 | 50.00 | [Ficha Astra](https://developers.openai.com/api/docs/models/gpt-6-astra) |

A igual cantidad de tokens en esas condiciones, Astra cuesta cinco veces Sol y Sol
veinte veces Luna. No son multiplicadores de cuotas de Codex, coste total por tarea
ni rendimiento. Caché, tokens de razonamiento, herramientas, modo de servicio y
reintentos alteran el coste real. No se ha contratado ni consumido API por hacer
esta comparación. No se extrapolan benchmarks de programación a calidad visual,
naturalidad del japonés o eficacia pedagógica.

La [guía oficial de selección](https://learn.chatgpt.com/docs/model-selection)
propone Sol Medium para trabajo técnico complejo y Extra High para sistemas
visuales conectados/decisiones difíciles. Aplicación al siguiente hito: Sol High
como punto de partida, Extra High puntualmente para composición o contradicciones,
Medium para ajustes rutinarios. Luna Medium para extracción simple y High para
auditoría acotada. No Max/Ultra por defecto.

**Cantidades propuestas hasta cerrar el piloto local:** tres bloques de trabajo
principales de Sol y tres encargos auxiliares de Luna. Son paquetes de trabajo,
no número de mensajes, llamadas, horas ni garantía de terminar sin correcciones.
Astra: cero; solo plantear una consulta acotada si queda un bloqueo concreto tras
reproducirlo y corregirlo con Sol. No invocarlo automáticamente tras cualquier fallo.

| Orden | Sol, responsable principal | Luna, apoyo reutilizable | Dependencia |
|---|---|---|---|
| A | UX, referencias contrastadas y propuesta visual concreta | L1: extraer patrones de referencias asignadas, sin duplicar las del principal | Pueden avanzar en paralelo con preguntas/entregas distintos. |
| A | Continúa diseño del mismo recorrido | L2: auditar contratos existentes frente al mapa inicial, solo lectura; comienza cuando exista ese mapa | En paralelo con el acabado visual, no inventar otro modelo de aprendizaje. |
| B | Resolver contratos de evidencia/datos y carencias que afectan al recorrido | Apoyo mecánico solo si hay tarea delimitada | Tras el mapa y auditoría; puede preceder al acabado de toda la UI. |
| C | Integrar diseño, motor y guardado; verificar y corregir | L3: revisión independiente de cambios/casos omitidos, con versión y archivos fijados | La revisión útil empieza cuando haya un incremento estable, no simultánea a cambios constantes de esos archivos. |

No imponer otros tres encargos a cada lote de contenido: después se planifica según
familias y revisiones realmente necesarias. La revisión humana de material/audio
puede prepararse en paralelo al desarrollo, conservando estados borrador/revisado.
La nube sigue aplazada hasta el uso compartido. Revisor IA no aprueba pronunciación.

**Organización más sencilla recomendada:** un chat principal Sol y un auxiliar
Luna reutilizado para L1/L2/L3; dos ejecutores activos como máximo en este plan.
Si se desea gestionar menos chats, usar un principal con subagente Luna explícitamente
autorizado para esas mismas tareas. No duplicar ambos sistemas. Este chat puede
conservar el papel de consulta/continuidad sin iniciar trabajo simultáneo adicional.

Un chat nuevo y acotado puede partir de AGENTS, continuidad, este plan y el handoff
P1. Bifurcar conserva historia y resulta útil para probar una alternativa, pero no
es necesario para retomar el estado documentado. Un fork de conversación no garantiza
archivos aislados: comprobar Local/Worktree. Una rama Git tampoco aísla dos procesos
que editan el mismo checkout. Los worktrees sí separan las copias de trabajo;
requieren Git y aún hay que integrar/revisar sus cambios.
Fuentes: [comandos/fork](https://learn.chatgpt.com/docs/reference/slash-commands),
[worktrees](https://learn.chatgpt.com/docs/environments/git-worktrees).

La comprobación local repetida en esta consulta confirma que aún no hay repositorio
Git. Antes de implementar en paralelo: establecer historial local recuperable y
un punto de partida común. Para el plan de un escritor más un auditor de solo
lectura no hace falta multiplicar worktrees; si se habilitan dos escritores,
asignar responsabilidades y copias aisladas, acordar contratos antes e integrar
incrementos uno a uno. Esto es propuesta, no creación de ramas/chats/goals.

Investigación cerrada para esta decisión: usar Sol/Luna y verificar el resultado
contra las puertas ya definidas. No hay datos que permitan prometer un número
exacto de iteraciones o afirmar un óptimo matemático para este proyecto.
