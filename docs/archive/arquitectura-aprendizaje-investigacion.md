# Arquitectura de aprendizaje extensible para Shirube

Fecha de investigación: 11 de octubre de 2026. Estado: propuesta técnica; no implementada.

## 1. Decisión principal

Usar un **grafo dirigido acíclico (DAG) de prerrequisitos**, un **motor de reglas de elegibilidad**, un **registro de evidencias por habilidad** y **FSRS para programar repasos**. Publicar el contenido mediante validación y versiones.

Cada componente responde a una pregunta diferente:

| Componente | Pregunta | Técnica inicial |
|---|---|---|
| Dependencias | ¿Qué necesita saber antes? | DAG, listas de adyacencia, ordenamiento topológico |
| Elegibilidad | ¿Puede realizar esta actividad en esta modalidad? | Predicados deterministas sobre requisitos y apoyos |
| Evidencia | ¿Qué ha demostrado, cómo y cuándo? | Máquina de estados y eventos de intentos |
| Memoria | ¿Cuándo conviene repasar? | FSRS con versión fijada |
| Selección | ¿Qué actividad elegible sigue? | Planificador por prioridades, límites y prevención de espera indefinida |
| Extensión | ¿Podemos publicar esta ampliación sin romper rutas o progreso? | Validación de esquema, análisis de impacto y migraciones |

Esta combinación es una recomendación de diseño, no una arquitectura publicada por una sola app ni un óptimo demostrado para cualquier estudiante. Los parámetros de enseñanza deben comprobarse mediante pilotaje.

## 2. Qué tenemos y qué falta

En este directorio, Shirube tiene documentos de temario, no un motor de aprendizaje. El inventario curricular no equivale a lecciones ejecutables ni a un grafo ya validado. Capítulos, niveles y campos temáticos sirven para organizar la presentación; no deben convertirse automáticamente en barreras de desbloqueo.

En la referencia de Nihongo app se inspeccionaron, en modo de lectura:

- `/home/chris/Projects/nihongo-app/src/curriculum/itemGraph.ts`: dependencias de adquisición y contexto, referencias faltantes, ciclos, resolución de kana e índices de dependientes.
- `/home/chris/Projects/nihongo-app/src/session/acquisitionFrontier.ts`: frontera de adquisición, grupos pequeños de kana y selección según progreso.
- `/home/chris/Projects/nihongo-app/src/curriculum/graph.ts`: requisitos declarados en contenido y actividades.
- `/home/chris/Projects/nihongo-app/src/srs/fsrs.ts`: implementación existente que deberá revisarse antes de reutilizarse.

Hay fundamentos reutilizables, pero esta inspección no certifica toda la app ni todas sus rutas. El propio resolver de kana declara que no es un analizador completo de japonés. No basta para garantizar que una oración carezca de gramática o vocabulario desconocidos.

## 3. Qué enseñan las apps investigadas

La comparación se limita a mecanismos documentados públicamente. No se deduce una arquitectura interna completa a partir de una función visible. Las publicaciones históricas indican qué describía la empresa en esa fecha; no certifican su implementación actual.

| App | Mecanismo documentado | Qué aprovechar para Shirube | Límite de la comparación |
|---|---|---|---|
| Duolingo | Birdbrain estima la probabilidad de responder correctamente; el generador selecciona ejercicios de un conjunto disponible. | Separar restricciones curriculares de dificultad personalizada. | La publicación de Birdbrain consultada es de 2020; no revela todo el sistema actual. |
| WaniKani | Lecciones de componentes, kanji y vocabulario; relaciones entre sujetos expuestas en API; repasos separados. | Dependencias explícitas y unidades identificables. | Sus componentes mnemónicos no deben ser requisito universal de comprensión oral. |
| Anki | FSRS, retención deseada y configuración de repasos. | Reutilizar un algoritmo abierto de memoria. | El planificador de tarjetas no define por sí mismo el currículo. |
| Bunpro | Contenido organizado en decks y rutas de estudio. | Separar agrupación curricular de actividades reutilizables. | La documentación consultada no demuestra un DAG completo de habilidades. |
| LingQ | Lectura y audio, importación de contenido, estados de palabras y repaso. | Medir cobertura léxica y permitir inmersión con apoyos. | El estado conocido puede actualizarse por interacción o manualmente; no equivale necesariamente a prueba independiente. |
| Busuu | Revisión de vocabulario. | Ofrecer práctica específica además del recorrido del curso. | La página consultada no publica las ecuaciones internas del planificador. |
| Memrise | Repaso espaciado para palabras y frases. | Separar exposición a contenido y mantenimiento de memoria. | No atribuirle FSRS ni otra ecuación concreta sin documentación. |
| Babbel | Cursos y funciones de revisión descritos en su documentación editorial. | Combinar secuencia de curso y revisión del contenido. | Inspiración para la estructura; no implica disponibilidad de un curso de japonés. |

Fuentes de la tabla: [Duolingo: Birdbrain](https://blog.duolingo.com/learning-how-to-help-you-learn-introducing-birdbrain/), [WaniKani: primeras lecciones](https://knowledge.wanikani.com/getting-started/first-lessons/), [API de WaniKani](https://docs.api.wanikani.com/20170710/), [manual de Anki](https://docs.ankiweb.net/manual/deck-options), [Bunpro: overview](https://api.bunpro.jp/support/getting-started/brief-overview), [LingQ: guía de uso](https://www.lingq.com/en/ios-app-support/), [Busuu: revisión de vocabulario](https://help.busuu.com/hc/en-us/articles/16941990776593-How-can-I-review-my-vocabulary), [Memrise: FAQ](https://explore.memrise.com/help), [Babbel: curso y revisión](https://www.babbel.com/en/magazine/ways-to-learn-a-language).

La conclusión de diseño es combinar dependencias explícitas, práctica contextual y memoria. Ninguna fuente consultada permite afirmar que una sola de estas funciones garantice aprendizaje integral.

## 4. Modelo del conocimiento: granularidad y relaciones

### 4.1 Una habilidad evaluable por nodo

Un nodo representa una capacidad suficientemente concreta para enseñarla y observarla. Ejemplos:

- Reconocer visualmente `あ` y asociarlo a su sonido.
- Distinguir auditivamente una vocal breve de una larga.
- Comprender un sentido determinado de `みず` al escucharlo.
- Leer `水` con la lectura `みず` en un contexto determinado.
- Producir una oración afirmativa usando una forma verbal concreta.

Reconocer, escuchar, leer y producir pueden compartir contenido, pero tienen evidencias diferentes. No se infiere escritura de kanji porque se haya reconocido su significado. Tampoco se infiere comprensión oral porque se haya leído una traducción.

Evitar extremos: un capítulo entero es demasiado amplio; cada aparición de una palabra tampoco necesita un nuevo nodo. Las apariciones y variantes pertenecen a los recursos de práctica.

### 4.2 Tipos de relación

| Relación | Significado | ¿Bloquea? |
|---|---|---|
| `requires` | Capacidad imprescindible para adquirir otra | Sí |
| `supports` | Ayuda disponible: furigana, glosario, ejemplo | Según modalidad; nunca acredita por sí misma la habilidad apoyada |
| `relatedTo` | Afinidad temática o contraste | No |
| `teaches` | Un recurso introduce una capacidad | No es un prerrequisito |
| `assesses` | Un recurso recoge evidencia sobre una capacidad | Determina atribución de evidencia |

Solo la proyección de requisitos obligatorios debe ser acíclica. Las relaciones temáticas pueden formar ciclos. Los campos transversales son etiquetas o colecciones; no cadenas obligatorias completas.

### 4.3 Requisitos AND/OR

Inicialmente, usar listas AND: todos los requisitos declarados son necesarios. Introducir alternativas OR únicamente donde exista un caso real.

Ejemplo: una actividad oral no requiere leer kanji. Una actividad de comprensión con furigana tiene un contrato distinto de una actividad que evalúa lectura de kanji sin ayuda. No conviene expresar todas esas diferencias como un único desbloqueo global.

Si se necesitan alternativas, representar grupos: todos los grupos deben cumplirse y basta una alternativa válida dentro de cada grupo. Validar la alcanzabilidad con esa semántica, no solo contando aristas.

Para mantener un DAG simple, exigir que la unión de las dependencias alternativas también sea acíclica. Es una política conservadora: rechaza algunas estructuras lógicamente posibles, a cambio de facilitar revisión, diagnóstico y mantenimiento.

## 5. Modelo del contenido: recursos separados de habilidades

Cada explicación, ejercicio, diálogo o lectura declara:

| Campo | Contrato |
|---|---|
| `id`, `revision` | Identidad estable y revisión inmutable |
| `targets` | Habilidades enseñadas o evaluadas |
| `requirements` | Conocimientos necesarios para realizarlo |
| `contextRequirements` | Léxico, formas y escritura presentes en el contexto |
| `mode` | Escucha, lectura, reconocimiento, producción, etc. |
| `supports` | Ayudas visibles disponibles |
| `introducedTargets` | Novedades explicadas antes de pedir ejecución |
| `evidencePolicy` | Qué resultados cuentan como evidencia y para qué capacidad |
| `tags` | Nivel, tema, registro, situación |

La relación ejercicio–habilidad es una matriz dispersa, emparentada con una **Q-matrix**: una actividad puede requerir varias capacidades. No hace falta almacenar una matriz densa; bastan relaciones por ID.

Se debe distinguir el objetivo de los conocimientos de apoyo. Si una respuesta falla, no se puede concluir automáticamente que fallaron todos sus requisitos.

## 6. Algoritmo de elegibilidad

Entradas: versión del currículo, instantánea del alumno, modalidad, recursos disponibles y política de evidencia. Salidas: actividades elegibles y motivos concretos de bloqueo.

```text
eligible(activity, learner, curriculum, policy):
    rechazar si activity no está publicada o su revisión no está disponible
    rechazar si faltan referencias o metadatos requeridos
    comprobar requisitos de adquisición de cada objetivo nuevo
    comprobar requisitos de ejecución de la actividad
    comprobar cada conocimiento exigido por el contexto:
        admitir si hay evidencia suficiente para esta modalidad
        o si el recurso proporciona el apoyo explícito permitido
        o si es un objetivo introducido en esta misma secuencia antes de usarlo
        en otro caso: bloquear y devolver IDs faltantes
    si evalúa sin ayuda, rechazar ayudas que revelen la respuesta objetivo
    devolver elegible y la política de evidencia aplicable
```

La introducción guiada puede mostrar una novedad: de otro modo nunca se aprendería nada nuevo. La diferencia es que está identificada, explicada y practicada, y no se presenta como conocimiento previo.

Una referencia no resuelta bloquea esa actividad y genera diagnóstico; no debe bloquear innecesariamente todas las rutas independientes.

El análisis automático del texto puede sugerir dependencias. En japonés, segmentación, sentidos y flexión requieren revisión: un detector de caracteres no valida semántica ni gramática. La aprobación editorial del contexto sigue siendo necesaria.

## 7. Evidencia y estados del alumno

Separar dos dimensiones:

1. **Adquisición demostrada:** no expuesto, introducido, práctica guiada, adquisición demostrada.
2. **Disponibilidad actual:** fechas de evidencia, modalidad, ayudas, errores recientes y estimación de recuerdo cuando corresponda.

La primera no se borra automáticamente por un repaso vencido. La segunda puede justificar una recuperación breve antes de usar una base frágil.

Cada intento registra, como mínimo: ID único, alumno, habilidad objetivo, actividad y revisión, modalidad, resultado, ayudas, fecha y tipo de intento. La política y la versión del algoritmo deben poder reconstruirse.

Reglas iniciales:

- Leer una explicación no acredita adquisición.
- Acertar con la respuesta visible no acredita recuperación independiente.
- La práctica repetida inmediatamente puede servir de preparación; no equivale a retención diferida.
- Una evaluación contextual solo acredita los objetivos que permite identificar.
- Una autoevaluación o diagnóstico puede modificar la ruta, pero se registra como fuente de evidencia distinta.
- Un error ambiguo solicita una actividad diagnóstica más concreta; no degrada indiscriminadamente todas las habilidades de la oración.

Los mínimos de aciertos, variedad y separación temporal deben ser configurables por tipo de habilidad. No fijar un porcentaje universal como si estuviera validado para todo el japonés.

## 8. Memoria y modelos adaptativos

| Técnica | Qué modela | Decisión para el inicio |
|---|---|---|
| Reglas explícitas | Evidencia requerida y elegibilidad | Sí; explicables y funcionan sin historial masivo |
| FSRS | Memoria de elementos mediante dificultad, estabilidad y recuperabilidad | Sí para unidades apropiadas de repaso; reutilizar una implementación mantenida |
| BKT | Estado latente de conocimiento a partir de secuencias de respuestas | Evaluar después, con datos y asignación fiable de habilidades |
| IRT/Rasch | Relación entre capacidad estimada y dificultad de ítems | Útil si se necesita calibrar bancos de evaluación; no sustituye dependencias |
| DKT y variantes profundas | Predicción secuencial de respuestas | No prioritario sin datos suficientes ni un baseline evaluado |
| Bandits/RL | Selección de acciones según una recompensa | No prioritario; exige definir una recompensa educativa válida y controlar exploración |

Estas familias responden a problemas distintos. La tabla es una valoración de diseño, no una comparación experimental de rendimiento entre algoritmos.

FSRS documenta estados de memoria y versiones de sus ecuaciones. Fijar versión y conservar historial permite reproducir y migrar resultados. No interpretar su probabilidad de recuerdo como dominio general del idioma. Véase [documentación del algoritmo FSRS](https://github.com/open-spaced-repetition/awesome-fsrs/wiki/The-Algorithm).

BKT es una opción para seguimiento probabilístico; pyBKT ofrece una implementación y variantes documentadas. Antes de adoptarlo se necesita comprobar calibración, calidad de la asignación ejercicio–habilidad y ventaja sobre reglas simples. Véase [paper de pyBKT](https://arxiv.org/abs/2105.00385).

Duolingo ha publicado HLR para memoria y Birdbrain para dificultad personalizada: son antecedentes distintos, no una justificación para implementar ambos desde el primer día. Véase [HLR, 2016](https://research.duolingo.com/papers/settles.acl16.pdf).

## 9. Algoritmo de selección de la siguiente actividad

Primero filtrar, después priorizar. Una puntuación alta jamás debe saltarse un requisito obligatorio.

```text
nextActivity(snapshot, curriculumVersion, policy, now):
    obtener objetivos de la ruta activa y sus requisitos pendientes
    actualizar frontera con los cambios de evidencia
    candidatos = recuperación de bases + repasos + adquisición + aplicación
    candidatos = filtrar por elegibilidad y disponibilidad
    aplicar límites de novedades, carga y preferencias de modalidad
    seleccionar categoría mediante cuotas y espera acumulada
    ordenar dentro de la categoría por:
        necesidad de recuperar una base relevante
        urgencia de repaso, cuando corresponda
        relevancia para la ruta elegida
        tiempo de espera y variedad
        ID estable como desempate
    registrar motivo de selección y devolver actividad
```

Las cuotas iniciales son heurísticas configurables, no un reparto universal científicamente óptimo. La espera acumulada evita que un repaso o una habilidad siempre pierda frente a nuevas prioridades. Si la carga excede la capacidad de la sesión, mostrar pendientes y reducir novedades; no prometer que todo cabe.

Si no hay candidatos, distinguir: faltan recursos cargados, hay una dependencia mal declarada, se alcanzó un límite voluntario o realmente terminó la ruta. Ofrecer práctica conocida pertinente cuando sea válida. No inventar desbloqueos para evitar una pantalla vacía.

Para reproducibilidad se guardan versión, política, tiempo y, si se usa aleatoriedad, semilla. No cambiar el resultado de una sesión abierta por publicar contenido mientras el usuario responde.

## 10. Ejemplo de japonés

Para enseñar `みずをのみます` con foco en `を`:

- El recurso introduce explícitamente `を` y su función en el ejemplo.
- Declara como apoyos o requisitos el significado de `みず`, el verbo y la forma `のみます`.
- Si es lectura en kana, declara las capacidades de escritura/lectura necesarias para esa presentación.
- Si se ofrece audio sin texto, se evalúan requisitos auditivos; no se impone conocer `水` o `飲`.
- Si posteriormente se presenta `水を飲みます` para evaluar lectura sin furigana, las lecturas correspondientes pasan a formar parte del contrato.

Así se puede avanzar oralmente mientras la escritura sigue su propia progresión. La ruta general mantiene coordinación, sin fingir que una modalidad acredita las demás.

Añadir después una unidad de restaurante significa enlazar capacidades ya existentes y añadir las nuevas necesarias. No significa duplicar el conocimiento de `を` ni obligar a terminar todo el campo de alimentación.

## 11. Algoritmo para agregar contenido sin desordenar la app

```text
publish(candidate, previousVersion):
    validar esquema, IDs únicos y revisiones
    resolver todas las referencias
    construir proyección de requisitos obligatorios
    ejecutar ordenamiento topológico; rechazar ciclos con una ruta explicativa
    comprobar alcanzabilidad con la semántica AND/OR
    comprobar recursos de enseñanza y evaluación por capacidad/modalidad
    comprobar contratos de contexto, apoyos y atribución de evidencia
    calcular diferencias respecto a previousVersion
    obtener afectados mediante recorrido de dependientes
    clasificar compatibilidad y preparar migraciones necesarias
    simular perfiles de alumno y ejecutar verificaciones de regresión
    solicitar revisión editorial del contenido y sus dependencias
    generar artefacto inmutable y publicar versión de forma atómica
```

El ordenamiento topológico se puede implementar con Kahn o DFS. Kahn mantiene una cola de nodos sin requisitos pendientes y reduce contadores al retirarlos. Si quedan nodos sin procesar, existe un ciclo en la proyección. Coste: O(V + E). Un ejemplo de API estándar con detección de ciclos es [graphlib de Python](https://docs.python.org/3/library/graphlib.html); esto no prescribe Python como lenguaje de la app.

La alcanzabilidad no es simplemente que exista un camino desde un inicio: deben cumplirse todos los grupos obligatorios. Simular desde capacidades iniciales y añadir repetidamente objetivos cuyos requisitos sean alcanzables. Comparar el cierre con los objetivos publicados.

El análisis de afectados usa BFS o DFS por el índice inverso de dependencias. También debe incluir recursos que mencionan las capacidades modificadas. Una edición visual suele requerir menos revisión que cambiar qué significa una habilidad.

### Compatibilidad del progreso

- **Añadir contenido independiente:** los usuarios conservan lo ya demostrado; aparece nuevo contenido pendiente cuando corresponda.
- **Reordenar capítulos o cambiar etiquetas:** no altera evidencia porque los IDs no dependen del número de capítulo.
- **Cambiar sustancialmente una capacidad:** nueva identidad o migración explícita. No reutilizar un ID con significado diferente.
- **Dividir una capacidad:** conservar evidencia histórica y transferir solo lo justificable; evaluar las partes que no estén acreditadas.
- **Añadir un requisito a una ruta existente:** informar del impacto y recuperar la base faltante; no borrar todo el progreso ni declarar automáticamente dominado el requisito.
- **Retirar contenido:** conservar referencias históricas y marcarlo retirado; evitar borrado destructivo de evidencia.

Las sesiones abiertas quedan vinculadas a su versión. Una reversión de publicación no elimina intentos válidos ya registrados: la proyección decide su compatibilidad.

## 12. Almacenamiento y escalabilidad

Comenzar con un monolito modular y datos relacionales o archivos de autoría compilados. Las entidades mínimas son capacidades, requisitos, recursos, relaciones recurso–capacidad, versiones, intentos y estado agregado del alumno.

Un grafo lógico no exige Neo4j. Las listas de adyacencia y los índices por ID suelen bastar para un currículo de miles de capacidades. Adoptar una base de grafos solo ante consultas o medidas de rendimiento que lo justifiquen.

Separar:

- **Escala de contenido:** construir índices y validar versiones fuera de la sesión; cargar contenido por paquetes.
- **Escala de usuarios:** indexar consultas por alumno y vencimiento; no recalcular el historial completo en cada respuesta.
- **Escala editorial:** contratos, diagnósticos y revisión de cambios.

Tras un intento, actualizar el estado afectado y sus dependientes pertinentes, sin recorrer todo el catálogo si no cambió. O(V + E) describe la validación básica del grafo, no toda la publicación editorial ni la selección con recursos.

Conservar un registro sencillo de intentos y una proyección consultable permite auditar y reconstruir estado. No exige una plataforma distribuida de event sourcing. Los eventos deben tener ID único para que un reintento de red no duplique progreso. Si más adelante se admite uso sin conexión, definir deduplicación y reconstrucción determinista antes de habilitarlo.

Duolingo documenta, en una publicación de ingeniería, carga de metadatos por sección en lugar del currículo entero. Es una referencia útil para modularizar contenido, no una razón para copiar su infraestructura de gran escala: [engineering problems](https://blog.duolingo.com/unique-engineering-problems/).

## 13. Verificaciones necesarias antes de implementar y publicar

| Invariante | Caso que debe detectar |
|---|---|
| Referencias íntegras | Un recurso exige una capacidad inexistente |
| Ausencia de ciclos obligatorios | A requiere B y B requiere A |
| Alcanzabilidad AND/OR | Un objetivo parece conectado, pero uno de sus grupos nunca puede cumplirse |
| Contexto controlado | Una oración introduce vocabulario no declarado ni apoyado |
| Modalidad correcta | Comprensión oral desbloquea escritura sin evidencia |
| Evidencia válida | Una respuesta revelada cuenta como recuperación independiente |
| Compatibilidad | Reordenar un capítulo borra progreso |
| Idempotencia | Una respuesta reenviada se cuenta dos veces |
| Reproducibilidad | Misma instantánea/versiones/tiempo producen decisiones distintas sin semilla |
| Disponibilidad | Una ruta queda detenida porque su único recurso está retirado |
| Espera controlada | La prioridad de adquisición posterga repasos indefinidamente |

Usar ejemplos de regresión pequeños y pruebas de propiedades para grafos generados. Para contextos japoneses, combinar comprobación automática con revisión editorial. La corrección del software no demuestra por sí sola eficacia educativa.

En el piloto medir por separado: errores por requisitos ausentes, retención diferida, transferencia a ejemplos nuevos, carga de repasos, abandonos y resultados por modalidad. El tiempo dentro de la app no basta como medida de aprendizaje.

## 14. Orden recomendado de trabajo

1. Definir el contrato de capacidad, actividad, evidencia y versión con ejemplos de kana, vocabulario y gramática.
2. Convertir una sección pequeña de fundamentos en un DAG revisado; incluir ruta oral y escrita.
3. Implementar y verificar elegibilidad, diagnóstico de bloqueo y pipeline de publicación.
4. Incorporar adquisición, aplicación y FSRS manteniendo separados sus contratos.
5. Pilotar, corregir dependencias y después ampliar el temario mediante el mismo pipeline.
6. Evaluar modelos probabilísticos únicamente cuando haya datos y una mejora demostrable frente al sistema inicial.

No convertir los 258 capítulos en una cadena rígida. El siguiente entregable implementable sería una muestra vertical pequeña que pruebe que los contratos funcionan, antes de granularizar todo el inventario.

## 15. Alcance y pendientes

Completado en esta investigación: comparación de ocho apps mediante fuentes primarias, propuesta de técnicas, reglas de elegibilidad, publicación, migración, escalabilidad e invariantes.

Pendiente: aprobar los contratos concretos como especificación, mapear habilidades y dependencias del temario, revisar exhaustivamente cualquier código reutilizado, implementar y pilotar. No se ha modificado el código de Nihongo app ni se ha certificado una app funcionando en Shirube.
