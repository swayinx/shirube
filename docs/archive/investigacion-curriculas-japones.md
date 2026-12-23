> **Estado del corpus:** el temario vigente de temas y subtemas es la [versión editorial 3.0](./temario-oficial-japones.md), con su [registro de fuentes y cobertura](./fuentes-y-cobertura-temario.md). Las comparaciones y porcentajes de este documento son antecedentes y no verifican por sí solos esa versión.

# Investigación de currículas de japonés: punto de partida del proyecto

**Fecha de corte:** 10 de octubre de 2026  
**Propósito:** comparar contenido curricular real por nivel N5–N1 usando temarios publicados, descriptores oficiales y cursos universitarios. Este documento investiga el contenido curricular; no define todavía pantallas, mecánicas ni arquitectura de la app.

**Ampliación posterior:** la sección 17 registra la revisión del 11 de octubre de 2026 que fundamenta el currículo 2.0. Las secciones anteriores se conservan como investigación histórica; no se recalculan sus porcentajes ni se los presenta como validación del nuevo diseño.

## 1. Alcance y límites de la investigación

Se revisaron fuentes primarias de editoriales, la Japan Foundation/JF Standard, organizaciones del JLPT y universidades. El corpus curricular principal incluye:

1. **Irodori**, de la Japan Foundation: Starter (A1), Elementary 1 y 2 (A2).
2. **Marugoto**, de la Japan Foundation: Starter (A1) y Elementary 1 y 2 (A2).
3. **GENKI**, de The Japan Times Publishing: volúmenes 1 y 2, 23 lecciones, aproximadamente desde N5/A1 hasta N4/A2.
4. **Minna no Nihongo Shokyu**, de 3A Network: niveles elementales I y II; la editorial indica que la tercera edición conserva sustancialmente el programa gramatical y la organización de lecciones.
5. **QUARTET**, de The Japan Times Publishing: Vol. 1 se alinea aproximadamente con N3 y Vol. 2 con N2.
6. **TOBIRA: Intermediate Japanese** (revisión 2025–2026 de *Gateway to Advanced Japanese*), currículo intermedio con temas culturales, sociales, tecnológicos y académicos; la editorial no declara equivalencia JLPT única.
7. **Manabou! Nihongo**, una serie de seis niveles que declara correspondencias propias entre cursos N5–N1 y CEFR A1–C1.
8. **Dekiru Nihongo**, material de enfoque situacional y espiralado, con temarios de principiante, preintermedio e intermedio; su propio catálogo propone alineaciones aproximadas con N5, N4, N3 y N2.

Para la progresión intermedia y avanzada se consultaron además sílabos de **Nagoya University**, **Chuo University**, **Waseda University**, **Meiji University**, **The University of Tokyo**, **Seikei University**, **University of Sydney**, **University of Kent** y **UCL**. Muestran cursos integrales, asignaturas específicas de lectura, conversación, redacción académica, kanji/vocabulario y módulos técnicos. El currículo guía del **MEXT** aporta un contraste oficial de enseñanza para vida cotidiana, no una división por N. Portland Community College y Japan Foundation Sydney sirven como otros contrastes institucionales.

No existe un temario único mundial. Los libros no tienen exactamente la misma extensión, público objetivo, duración ni forma de agrupar las lecciones. N y CEFR/JF tampoco son niveles intercambiables: desde diciembre de 2025 el JLPT ofrece equivalencias CEFR solo como referencia por puntuación. Un aprobado N3 puede recibir A2 o B1; N2, B1 o B2; N1, B2 o C1. Esa referencia cubre conocimiento lingüístico, lectura y escucha, no producción oral/escrita ni interacción. Por tanto, los niveles N de este documento son una alineación razonada, no una equivalencia mecánica. ([JLPT: indicación CEFR](https://www.jlpt.jp/sp/e/about/cefr_reference.html))

## 2. Porcentaje de similitud entre los temarios revisados

No hay un censo mundial con el que calcular la similitud de todos los cursos de japonés. Sí se puede comparar una muestra explícita. Para la matriz principal se usan **15 familias temáticas** derivadas del JF Standard —familia, hogar, ocio, estilo de vida, trabajo, viajes, salud, compras, comida, naturaleza, relaciones, educación, lengua/cultura, sociedad y tecnología—. La dimensión **A (discurso académico/argumentación)** queda registrada aparte como habilidad discursiva y se excluye de la similitud temática: la investigación de Huang (2024) advierte que inferencia, metáfora y causalidad son estrategias de comunicación, no temas. Un tema se marca solo si el índice o descriptor lo nombra explícitamente.

Para cada nivel comparé los perfiles temáticos de los programas asignados a esa banda mediante similitud de Jaccard: `temas comunes ÷ temas distintos que aparecen en cualquiera de los dos programas`. Después promedié todas las parejas de programas de esa banda. La puntuación es una **estimación reproducible dentro de esta muestra**: las familias son amplias, la asignación a N es aproximada y la codificación la hizo una persona. Solo se marca una familia si el índice, la unidad o el descriptor del curso la nombra como tema o dominio; no se infiere por el país, la institución, el hecho de que el curso sea de japonés ni una mención incidental. No mide coincidencia de lecciones, gramática, vocabulario ni horas; tampoco permite extrapolar un porcentaje mundial. Dos fuentes de la misma institución o serie no son observaciones independientes.

Los sílabos universitarios y marcos nacionales/institucionales adicionales se usan para **contrastar la progresión y la metodología**, pero no se agregan automáticamente al cálculo: muchos solo cubren una destreza, un semestre o una cohorte local. Mezclar esos cursos parciales con libros completos inflaría o bajaría artificialmente la similitud. El porcentaje cuantitativo corresponde estrictamente a los perfiles enumerados en la matriz siguiente.

| Banda JLPT aproximada | Currículas comparadas | Similitud temática media de las parejas | Lectura del resultado |
|---|---:|---:|---|
| **N5** | 5 (10 parejas) | **85 %** (rango: 75–100 %) | Convergencia alta: presentaciones, ocio, rutina, relaciones, comida, compras, transporte y planes aparecen en casi todas las series. |
| **N4** | 5 (10 parejas) | **94 %** (rango: 86–100 %) | Convergencia muy alta: las cinco series amplían el mismo universo cotidiano con experiencias, salud, servicios, movilidad y planes. |
| **N3** | 4 (6 parejas) | **75 %** (rango: 57–93 %) | Se mantienen vida diaria, vivienda/comunidad, relaciones, trabajo/estudio y cultura; Irodori, Marugoto y QUARTET son más situacionales, mientras Manabou organiza objetivos funcionales. Se quitó A porque no es un tema. |
| **N2** | 2 currículos declarados N2 (1 pareja) | **40 %** (una pareja; no hay rango dentro de nivel) | QUARTET 2 y Manabou 4 comparten ocio, trabajo, cultura y sociedad; QUARTET añade viajes/relaciones/estudio y Manabou añade comida, compras y ambiente. Argumentación se cuenta como competencia transversal, no como tema. |
| **N1** | 3 perfiles (3 parejas; mezcla de libro, estándar y curso de lectura) | **25 %** (rango: 20–30 %) | Los temas explícitos comunes son principalmente sociedad; los tres también trabajan análisis/argumentación, pero eso es habilidad discursiva y se informa aparte. El estándar y el curso de lectura no son currículos integrales comparables. |

**Promedio simple de bandas: 64 %** (63,9 % sin redondear); el promedio ponderado por las 30 parejas es **79 %** (78,6 % sin redondear). Estos agregados no representan al mundo: N2 tiene una sola pareja y N1 mezcla un libro, un estándar y una asignatura de lectura. Son una **codificación temática manual del corpus**, no una medida de calidad o eficacia ni del porcentaje de unidades idénticas. Se conserva en el registro la versión anterior que incluía A; el cambio reduce N2 y N1 porque antes contaba una habilidad compartida como si fuera un tema.

### Contraste cuantitativo independiente: 154 diálogos de nivel elemental

Huang (2024) compara 90 unidades y **154 diálogos** de dos series estructurales: *Minna no Nihongo* (50 conversaciones) y la serie taiwanesa *GOGOGO* (104). Codifica las conversaciones en 20 categorías comunicativas construidas a partir de CEFR, JF Standard y el currículo taiwanés. Las proporciones de abajo son número de diálogos con cada tema dividido por diálogos del libro; una conversación puede tener más de un tema, así que las columnas no suman 100 %. La clasificación demuestra por qué la similitud de presencia/ausencia y el peso real de los temas son métricas distintas.

| Tema del estudio | Minna: diálogos / 50 | GOGOGO: diálogos / 104 | Lectura comparativa |
|---|---:|---:|---|
| Identidad personal | 4 · 8,0 % | 8 · 7,7 % | Muy parecido en peso. |
| Hogar y entorno residencial | 5 · 10,0 % | 1 · 1,0 % | Diferencia grande: Minna trabaja más vivienda/mudanza. |
| Vida diaria y rutina | 5 · 10,0 % | 9 · 8,7 % | Núcleo fuerte en ambos. |
| Ocio y entretenimiento | 5 · 10,0 % | 6 · 5,8 % | Presente en ambos; más peso en Minna. |
| Transporte y viajes | 3 · 6,0 % | 6 · 5,8 % | Peso muy parecido. |
| Relaciones interpersonales | 6 · 12,0 % | 7 · 6,7 % | Aparece en ambos; Minna enfatiza invitaciones, peticiones y cortesía. |
| Salud y cuerpo | 5 · 10,0 % | 6 · 5,8 % | Presente en ambos; más peso en Minna. |
| Escuela y educación | 2 · 4,0 % | 4 · 3,8 % | Peso parecido. |
| Compras y consumo | 5 · 10,0 % | 6 · 5,8 % | Presente en ambos. |
| Comida y bebida | 1 · 2,0 % | 9 · 8,7 % | Diferencia grande: GOGOGO dedica más conversaciones a comida/cocina. |
| Servicios e instalaciones | 3 · 6,0 % | 0 · 0 % | Se marca como vacío en GOGOGO. |
| Lugares y orientación | 3 · 6,0 % | 4 · 3,8 % | Aparece en ambos. |
| Lengua y cultura | 4 · 8,0 % | 1 · 1,0 % | Diferencia grande, con ejemplos culturales en Minna. |
| Naturaleza y seres vivos | 0 · 0 % | 6 · 5,8 % | Se marca como vacío en Minna; GOGOGO incluye clima, animales y desastres. |
| Festividades | 1 · 2,0 % | 4 · 3,8 % | Aparece en ambos. |
| Fenómenos sociales y costumbres | 1 · 2,0 % | 5 · 4,8 % | Más visible en GOGOGO. |
| Tecnología y medios | 2 · 4,0 % | 3 · 2,9 % | Presente en ambos, con peso bajo. |
| Comunidad e internacional | 0 · 0 % | 0 · 0 % | Ausente en el diálogo de ambos libros según esta codificación. |
| Trabajo y profesión | 5 · 10,0 % | 5 · 4,8 % | Ambos lo incluyen; distinto peso relativo. |
| Otros | 3 · 6,0 % | 4 · 3,8 % | Casos que no encajan en las categorías temáticas. |

Al convertir las 19 categorías temáticas (20 originales menos “otros”) con presencia en conjuntos, el Jaccard entre estas dos series es **16/18 = 88,9 %**: comparten 16 de las 18 categorías temáticas que al menos una enseña. Si se incluye también la categoría residual “otros”, el valor sería 17/19 = 89,5 %; no la uso como tema. Esto no es una cifra JLPT N5 o N4: Huang analiza volúmenes elementales completos sin separar las lecciones por banda. Sirve como **contraste independiente** de que la etapa elemental comparte un núcleo amplio, aunque el peso de vivienda, comida, salud y cultura varía bastante. El estudio identifica como vacíos concretos comunidad/internacional en ambas series; servicios en *GOGOGO*; y naturaleza/seres vivos en *Minna*. ([Huang, 2024, artículo completo](https://flstudies.org/assets/upload/images/2024/06/30/a4ca439486c90e7c621b480d.pdf))

Al ponderar cuántas conversaciones cubre cada tema, la similitud de distribución es menor: **67,3 % de similitud Bray–Curtis** usando incidencias por conversación (conteos del tema / total de diálogos de cada serie), con “otros” excluido. Esa medida baja porque *Minna* dedica 10 % de diálogos a vivienda y 8 % a lengua/cultura frente a 1 % y 1 % en *GOGOGO*, mientras *GOGOGO* dedica 8,7 % a comida y 5,8 % a naturaleza frente a 2 % y 0 % en *Minna*. Así, la presencia de temas es muy parecida (Jaccard), pero la distribución del tiempo/unidades no se puede inferir de la mera presencia; aquí se compara frecuencia de diálogos, no horas de clase. La fórmula reproducible es `1 − Σ|aᵢ−bᵢ| / Σ(aᵢ+bᵢ)`, donde `aᵢ` y `bᵢ` son las incidencias por diálogo para cada tema.

#### Matriz usada para el cálculo

La notación temática corresponde a estas 15 familias: **P** identidad/familia; **H** hogar/comunidad; **F** ocio/entretenimiento; **L** estilo de vida; **W** trabajo/carrera; **T** viajes/transporte; **He** salud; **Sh** compras; **E** comida; **N** naturaleza/entorno; **R** relaciones; **Sc** escuela/educación; **C** lengua/cultura; **So** sociedad; **Tech** tecnología. **A** registra aparte discurso académico/argumentación y queda excluida del cálculo de temas. Las marcas se aplican a títulos, índices y objetivos publicados, no a cada ejercicio de los libros.

| Nivel | Programa revisado | Temas y dimensión discursiva registrados |
|---|---|---|
| N5 | Irodori Starter | P, H, F, L, W, T, Sh, E, R, Sc, C |
| N5 | Marugoto Starter | P, H, F, L, W, T, Sh, E, R, Sc, C |
| N5 | GENKI I | P, F, L, W, T, He, Sh, E, R, Sc, C |
| N5 | Minna no Nihongo Shokyu I | P, H, F, L, W, T, Sh, E, R, Sc, C |
| N5 | Dekiru Nihongo Beginner | P, H, F, L, T, He, Sh, E, R, C |
| N4 | Irodori Elementary 1–2 | P, H, F, L, W, T, He, Sh, E, N, R, Sc, C, So |
| N4 | Marugoto Elementary 1–2 | P, H, F, L, W, T, He, Sh, E, N, R, Sc, C |
| N4 | GENKI II | P, H, F, L, W, T, He, Sh, E, R, Sc, C, So |
| N4 | Minna no Nihongo Shokyu II | P, H, F, L, W, T, He, Sh, E, N, R, Sc, C, So |
| N4 | Dekiru Nihongo Beginner-Intermediate | P, H, F, L, W, T, He, Sh, E, N, R, Sc, C, So |
| N3 | Irodori Pre-Intermediate | P, H, F, L, W, T, He, Sh, E, N, R, Sc, C, So |
| N3 | Marugoto Pre-Intermediate | P, H, F, L, W, T, He, E, N, R, Sc, C, So |
| N3 | QUARTET 1 | P, H, F, L, W, T, E, R, Sc, C, So |
| N3 | Manabou! Nihongo Vol. 3 | P, L, W, T, He, N, R, Sc, C, So, Tech, A |
| N2 | QUARTET 2 | F, W, T, R, Sc, C, So, A |
| N2 | Manabou! Nihongo Vol. 4 | F, W, E, Sh, N, C, So, A |
| N1 | Manabou! Nihongo Vol. 5–6 | P, A, W, H, He, N, R, Sc, C, So, Tech |
| N1 | Waseda CJL standards levels 6–8** | A, W, N, So |
| N1 | Chuo University Japanese Reading 1a** | A, C, So |

**Nota sobre TOBIRA:** se clasifica como material intermedio y no declara equivalencia JLPT única. La edición revisada se divide en *TOBIRA I* (lecciones 1–8, 2025) y *TOBIRA II* (lecciones 9–15, publicada el 10 de septiembre de 2026); conserva los temas centrales de la edición anterior, con lecturas actualizadas y más actividades/proyectos. Se incluye en el inventario cualitativo, pero se excluye del cálculo N2/N3 para no asignar todo el libro a una sola banda. Marugoto e Irodori usan niveles CEFR/JF que aquí se alinean aproximadamente con N3. **Waseda declara niveles propios 0–8 y Chuo aporta una asignatura de lectura, no un curso integral.** La institución o el contexto universitario por sí solos no cuentan como temas de educación o cultura. La matriz hace visibles estas decisiones para que puedan revisarse al ampliar la muestra.

La caída en N2 no significa que los cursos dejen de tener estructura común. En ese nivel los cursos pueden abordar asuntos distintos —por ejemplo, educación, brecha social, comunicación intercultural o temas profesionales— mientras comparten tareas de mayor dificultad: entender argumentos, comparar posturas, resumir, explicar razones y usar registros formales. La evidencia sobre niveles y tareas es más consistente que una lista cerrada de tópicos.

### Cómo interpretar el porcentaje y su fiabilidad

- **N5/N4: confianza alta en la coincidencia temática general.** Se comparan cinco series con índices y lecciones públicas, y los temas cotidianos están detallados; la codificación sigue siendo manual.
- **N3: confianza media-alta.** Hay cuatro fuentes de nivel intermedio, aunque algunas abarcan rangos que cruzan N3 y N2.
- **N2: confianza baja para la similitud.** Solo QUARTET 2 y Manabou Vol. 4 entran como currículos declarados N2, así que la media es una sola pareja (**40 %**) y no estima la variación entre cursos. TOBIRA, intermedio y de cruce N3/N2, sirve como contraste cualitativo.
- **N1: confianza baja para el porcentaje.** Solo tres perfiles entran en la comparación; uno es un libro completo, uno un estándar de competencia y uno un curso universitario de lectura. El resultado expresa diferencias de cobertura temática en esos materiales, no una “similitud N1” mundial.

Por eso el dato más fiable para el diseño no es un promedio general de los cinco niveles, sino esta conclusión: **los cursos convergen mucho en los temas cotidianos hasta N4; en N3 comienzan a ampliar el repertorio; y en N2/N1 la coincidencia se desplaza desde los temas hacia la complejidad de lectura, escucha, registro y argumentación**.

## 3. Qué muestra cada currícula

### Irodori — japonés para situaciones cotidianas

Irodori tiene tres volúmenes principales en su curso elemental: Starter (A1), Elementary 1 (A2) y Elementary 2 (A2), además de Pre-Intermediate (A2/B1). Su propósito explícito es que el estudiante pueda hacer más cosas en situaciones reales. Starter y los dos volúmenes A2 se organizan en temas y actividades con resultados concretos.

El orden inicial documentado empieza con saludos y despedidas; pedir que repitan o preguntar cómo se dice algo; presentarse y rellenar datos personales; hablar de familia; expresar gustos de comida y pedir en restaurantes; identificar lugares y objetos; y hablar de horarios y rutinas. Más adelante incluye trabajo, estaciones y clima, compras, transporte, salud, relaciones personales, viajes y tareas de la vida en Japón.

En Starter, hiragana aparece desde la lección 1 y katakana desde la lección 2, integrados en actividades de saludos y comunicación básica; no son dos fases largas aisladas del uso del idioma. Poco después se incluyen palabras con kanji, aprendidas en contexto. Las lecciones combinan actividades, audio, palabras con kanji, notas de gramática y consejos culturales. El material propone aproximadamente 150–180 minutos por lección; las actividades se pueden distribuir según el curso. ([índice de Starter](https://www.irodori.jpf.go.jp/assets/data/starter/pdf/X_contents_en.pdf); [guía de uso](https://www.irodori.jpf.go.jp/assets/data/starter/pdf/X_howto_en.pdf))

**Patrón observado:** primero una necesidad comunicativa y luego las formas lingüísticas necesarias para completarla. La gramática está al servicio de los Can-do, y el kanji no se trata como una lista desligada de palabras.

### Marugoto — comunicación, cultura y habilidades por tarea

Marugoto define objetivos Can-do y elige las estructuras lingüísticas en función de esos objetivos. En Starter, sus dos primeras lecciones tratan hiragana y katakana; después aparecen presentaciones, países, idiomas, ocupaciones, familia, números, comidas, vida diaria, ocio y viajes. En niveles A2 amplía a familia, residencia y trabajo, hobbies, clima, servicios y otros temas cotidianos. ([índices Starter y Elementary 1](https://marugoto.jpf.go.jp/en/teacher/feature/))

El material separa áreas como escuchar y comprender, conversar, hablar con más extensión, leer y escribir. En su secuencia de enseñanza recomienda escuchar primero la conversación, identificar expresiones y después practicar. Reduce la carga de lectura al inicio; en Elementary 1 (A2) la meta de lectura de hiragana/katakana es 100 % y la de escritura 80 %, y en Elementary 2 la meta de escritura también llega a 100 %. Los kanji se presentan en palabras: la meta de A2 es leer las palabras nuevas que aparecen con kanji, no saber de memoria todas las lecturas posibles de cada carácter. ([enfoque y objetivos de caracteres](https://marugoto.jpf.go.jp/en/teacher/feature/))

**Patrón observado:** alta orientación comunicativa y cultural; lectura y escritura progresan junto con el uso oral, con flexibilidad para que el profesor seleccione materiales en niveles superiores.

### GENKI — integración explícita de conversación, gramática y alfabetización

GENKI tiene 23 lecciones. La editorial estima alrededor de 200 horas de clase para completar los dos volúmenes, como pauta ajustable. El volumen 1 apunta aproximadamente a N5/A1 y el volumen 2 a N4/A2. Cada lección combina una sección de Conversation and Grammar con otra de Reading and Writing; se puede separar la primera si el estudiante no necesita trabajar lectura y escritura. ([estructura oficial](https://genki3.japantimes.co.jp/en/intro/index.html))

Los diálogos abarcan, entre otros temas, conocer gente, compras, citas, viajes, vida diaria, familia, comida, cultura y enfermedad; después aparecen empleo a tiempo parcial, planes, pérdida de objetos, quejas, trabajo, educación y despedidas. Los kanji comienzan en la lección 3: el libro enseña caracteres, lecturas, significado, orden de trazos y palabras que los contienen; además incluye práctica escrita y producción escrita al final de cada lección. ([índice de diálogos](https://genki3.japantimes.co.jp/en/student/dialoguevideo.html); [kanji y escritura](https://genki3.japantimes.co.jp/en/intro/index.html))

**Patrón observado:** integración de habilidades, con gramática más explícita y un componente de lectura/escritura y kanji manual más visible que en los materiales de la Japan Foundation.

### Minna no Nihongo — secuencia gramatical y práctica por situaciones

El índice de Minna no Nihongo Shokyu I organiza lecciones con patrones de gramática y diálogos situados. Al comienzo se aprende a presentarse, hablar de pertenencia y edad; señalar objetos; preguntar dónde están lugares; decir precios, horas y días; describir rutinas; moverse en transporte; hacer invitaciones; pedir comida y comprar. El nivel elemental II amplía a planes, experiencias, problemas, explicaciones, mensajes y temas sociales. ([syllabus oficial de Shokyu I](https://www.3anet.co.jp/np/secure/0-0001-03-240000/0-0001-03-240000-1.pdf); [Shokyu II](https://www.3anet.co.jp/np/secure/0-0001-03-140000/0-0001-03-140000-1.pdf))

La tercera edición de Shokyu mantiene, según 3A Network, el programa gramatical y la estructura de las lecciones en lo esencial, aunque actualiza diálogos, vocabulario y expresiones. El syllabus de la editorial registra objetivos conversacionales, escenas, temas de interacción y los patrones de cada unidad. La serie se apoya en materiales complementarios para traducción, notas gramaticales y kanji.

**Patrón observado:** secuencia gramatical y práctica controlada muy visibles, conectadas con diálogos, situaciones y tareas de producción. Comparado con Irodori/Marugoto, “Can-do” no constituye el principio organizador declarado de toda la serie.

### Ejemplo de currículo universitario

Portland Community College describe Japanese 101 como introducción que trabaja comunicación oral y escrita, escucha, habla, lectura, escritura, pronunciación, estructura, vocabulario, los dos silabarios y una cantidad limitada de kanji. Sus resultados iniciales incluyen reconocer y leer palabras/frases sencillas, escribir sobre temas familiares y hablar usando expresiones practicadas. Esto contrasta las series de libros con un curso institucional real, aunque el resumen de resultados no aporta un índice semanal comparable. ([resultados oficiales de JPN 101](https://www.pcc.edu/ccog/jpn/101/))

### Evidencia institucional complementaria: currículos y rutas por habilidad

El currículo guía del **MEXT** para extranjeros que necesitan japonés para desenvolverse en Japón parte de actividades y situaciones de vida cotidiana y ofrece ejemplos de cómo diseñar un programa desde objetivos y Can-do; no es una lista N5–N1 ni un temario universal de escuelas de idiomas. Sirve para comprobar que las tareas funcionales y el contexto local también se usan en el marco gubernamental japonés. ([guía curricular MEXT, versión 5](https://www.mext.go.jp/a_menu/nihongo_kyoiku/kyoiku/nihongo_curriculum/pdf/curriculum_guidebook_ver05.pdf))

En la **Meiji University**, los cursos introductorios se orientan a vida diaria y vida universitaria, con cuatro clases por semana; los cursos preintermedios/intermedios combinan materias integrales y materias por habilidad. En **Seikei University** el plan hace explícita la separación: los niveles iniciales tienen una materia semanal dedicada a kanji/vocabulario, y niveles más altos ofrecen asignaturas separadas de conversación/comunicación, escritura, lectura de prensa/literatura, escucha/pronunciación, discusión y escritura académica. En el curso Japanese 3 de la **University of Sydney**, los objetivos de un semestre señalan leer narrativa, escribir pasajes sin diccionario y distinguir escritura/oralidad; declara como referencia escribir aproximadamente 200 kanji y reconocer unos 300. Esa cifra corresponde a ese curso y no a un estándar N mundial. ([Meiji: programa 2026](https://www.meiji.ac.jp/cip/english/admissions/g33ibq0000000eiq.html); [Seikei: syllabus universitario](https://www.seikei.ac.jp/gakuen/siis/intl/syllabus_fall.pdf); [Sydney: Japanese 3](https://www.sydney.edu.au/units/JPNS2611.html))

El curso de japonés de la **School of Engineering de The University of Tokyo** requiere nivel intermedio/avanzado progresivo y ofrece ramas específicas de lectura, escucha, habla, redacción y **“Technical Term/Kanji”** con materiales propios. En su ruta avanzada incluye lectura, escucha, exposición, ensayo y diseño de carrera. Es un ejemplo institucional concreto de la estructura que encaja con tu idea: idioma general primero, vocabulario técnico como módulo adicional cuando ya se alcanzó nivel intermedio/avanzado. ([UTokyo JLCSE: niveles y materias](https://www.jlcse.t.u-tokyo.ac.jp/en/programs-en/course-descriptions-en/))

La **Japan Foundation Sydney** organiza sus cursos con el JF Standard, prioriza interacción y participación activa y declara trabajo en habla, escucha, lectura y escritura; su calendario tiene cuatro trimestres, cada uno con diez clases de dos horas. **UCL** ofrece un ejemplo temático distinto para principiantes: un módulo de japonés de supervivencia centrado en hospital, médicos, direcciones, medicina, horarios y antecedentes médicos, junto con kana y estructuras elementales. El sílabo consultado es antiguo (2017–18), así que se usa solo como muestra de diseño contextual, no como plan vigente. **Kent** publica para su módulo 2025–26 100 horas de contacto y 500 de estudio privado; es una carga propia de ese módulo universitario y no una expectativa global. ([Japan Foundation Sydney: J-Course](https://sydney.jpf.go.jp/language/for-learners/japanese-language-courses/); [UCL: Japanese Syllabus A](https://www.ucl.ac.uk/languages-international-education/sites/languages-international-education/files/Syllabus-Japanese-LCJM6001-A.pdf); [Kent: Japanese Language 1](https://www.kent.ac.uk/courses/modules/module/WOLA5002))

## 4. Qué temas aparecen y cómo se amplían

La siguiente tabla sintetiza la evolución temática observada entre principiante y elemental. No es un reparto rígido por examen JLPT: cada libro mueve temas según sus prioridades.

| Familia de contenido | Principiante / elemental inicial | Elemental posterior |
|---|---|---|
| Identidad y personas | Saludos, nombre, país, idioma, ocupación, edad | Experiencias, biografía, personalidad, describir a otras personas |
| Familia y relaciones | Familia, convivencia, posesión | Relaciones, favores, regalos, interacción social y registro |
| Vida diaria | Hora, días, rutinas, disponibilidad | Hábitos, cambios, experiencias y explicaciones más conectadas |
| Comida y compras | Gustos, menú, pedido, precio, tienda | Preparar comida, preferencias más matizadas, comparar y recomendar |
| Lugares y movilidad | Ubicación, dirección básica, transporte y destinos | Viajes, planes, recomendaciones, información práctica y desplazamientos complejos |
| Ocio y cultura | Hobbies, invitaciones, actividades | Cultura, eventos, opiniones, historias y experiencias personales |
| Estudio y trabajo | Escuela/universidad, ocupación, horarios | Comunicación laboral, permisos, tareas, empleo y explicaciones |
| Salud y problemas | Malestar o necesidad básica, según la serie | Síntomas, consejos, razones, solicitudes y resolución de problemas |
| Clima y entorno | Vocabulario o frases iniciales, según la serie | Estaciones, clima, comparación de lugares y descripción del entorno |
| Lectura y escritura | Kana, nombres, frases y formularios simples | Mensajes, notas, avisos, perfiles, textos y kanji más frecuentes |

La progresión general va de **intercambios breves, predecibles y muy apoyados por el contexto** a conversaciones y textos más largos, con razones, opiniones, experiencias, narraciones y distintos grados de formalidad.

## 5. Mapa de contenidos por N: alineación curricular propuesta

La tabla siguiente sintetiza contenido y nivel de desempeño para cada N. Es una **alineación de diseño basada en los descriptores del JLPT y en currículas reales**, no un temario oficial: el JLPT no publica un inventario normativo de temas, vocabulario, kanji o gramática por nivel. Los temas se pueden repetir; lo que cambia es cuánto puede hacer el estudiante con ellos y qué tan complejo es el material.

| Nivel objetivo | Qué situaciones y contenido enseñar | Qué debe poder hacer el estudiante | Tipo de material apropiado |
|---|---|---|---|
| **N5 — base inicial** | Presentaciones e información personal; familia, ocupación, objetos, lugares, números, precios, calendario y hora; rutinas, comida, compras, transporte conocido, gustos, aficiones e intercambios de aula. **Alfabetización:** adquirir hiragana y katakana y comenzar kanji frecuentes dentro de palabras. | Leer expresiones/frases típicas en kana y kanji básico; comprender conversaciones cortas y lentas, captar datos explícitos y sostener intercambios rutinarios con apoyo. | Diálogos breves, formularios, menús y horarios; audio lento y vocabulario de alta frecuencia. Corresponde al descriptor oficial de expresiones típicas en kana/kanji básico y a los programas iniciales observados. |
| **N4 — base cotidiana ampliada** | Continúan las mismas situaciones con más detalle: casa y barrio, planes y experiencias, viajes, estudio/trabajo, salud, servicios, instrucciones, avisos y mensajes breves. **Alfabetización:** kana ya funcionales; ampliar reconocimiento de kanji y palabras de temas familiares. | Leer pasajes breves sobre asuntos diarios con vocabulario y kanji básicos; seguir conversaciones cotidianas si se habla despacio; narrar una experiencia o explicar un plan con frases conectadas. | Conversaciones algo más largas, mensajes, indicaciones, notas y relatos sencillos. No se introduce un universo temático completamente nuevo: aumenta el detalle y la independencia. |
| **N3 — puente intermedio** | Vida cotidiana menos predecible, convivencia, estudio/trámites, trabajo, problemas y soluciones, experiencias interculturales y temas culturales/sociales cercanos. **Alfabetización:** leer textos conectados, titulares y materiales algo difíciles con apoyo contextual; aprender kanji mediante palabras y lectura. | Captar la idea principal y relaciones entre participantes; seguir conversaciones casi naturales sobre temas diarios; explicar razones, narrar y resumir información explícita. | Conversaciones naturales, columnas introductorias, noticias breves, reportes y opiniones sencillas. QUARTET 1 sitúa sus materiales mayormente en N3 y conecta lectura, escritura, habla y escucha bajo un mismo tema. |
| **N2 — amplitud y registro** | Se amplía a temas sociales y actuales, educación, trabajo/carrera, cultura, asuntos públicos y comunicación formal. Comparar posturas, resumir, justificar opiniones y manejar vocabulario de varios dominios; informática puede añadirse como módulo optativo, no como eje. **Alfabetización:** leer artículos, comentarios y críticas sencillas; consolidar kanji en contexto. | Entender textos claros de diversos temas, seguir argumentos y conversaciones a velocidad cercana a la natural en varios contextos, distinguir puntos esenciales y registro. | Artículos, comentarios, encuestas, informes, ensayos, discusiones y exposiciones moderadamente largas. QUARTET 2 se centra en N2; programas N2 también incorporan objetivos profesionales/académicos. |
| **N1 — complejidad, inferencia y especialización** | Materiales abstractos o especializados de campos diversos: editoriales, crítica, ciencia, cultura, política, sociedad, universidad y profesión. **Alfabetización:** vocabulario y kanji avanzados siguen creciendo; ya no se trata de una lista de trazos, sino de lectura extensa, matiz, colocaciones y registros. | Seguir argumentos complejos, identificar estructura, postura e intención, inferir información no explícita y comprender matices. Un curso integral añade debate, presentación y escritura organizada, aunque el JLPT no los evalúa. | Editoriales, ensayos, artículos especializados, noticias, conferencias y discusiones. El descriptor oficial menciona textos lógicos/abstractos y cursos universitarios N1 emplean prensa, crítica y lecturas académicas. |

### Qué se ve específicamente en cada N según los currículos consultados

La siguiente separación responde a **qué asuntos suelen incorporarse o ganar peso en cada tramo**, no a una lista de temas exclusivos. Los temas recurrentes cambian de profundidad y de tarea. Por ejemplo, “trabajo” puede ser una ocupación y horario en nivel inicial, una entrevista/instrucciones en el intermedio y un artículo sobre empleo o condiciones sociales en el avanzado.

| N | Contenidos temáticos que aparecen en programas de esa banda | Qué aumenta respecto al nivel anterior | Estatus de la evidencia |
|---|---|---|---|
| **N5** | Presentarse; nombre, origen, familia y ocupación; aula/estudio; objetos, ubicaciones y lugares; números, precios, fechas y hora; rutina, comida, compras, transporte conocido, gustos y ocio sencillo. Kana funcionales y kanji iniciales dentro de palabras frecuentes. | No hay nivel anterior: se construye el repertorio más inmediato y predecible. El material usa diálogo breve, frases modelo, imágenes, audio lento y formularios/menús simples. | Coincide con el descriptor JLPT N5 (expresiones/frases típicas en hiragana, katakana y kanji básico) y con las unidades iniciales de GENKI, Minna, Marugoto, Irodori y Dekiru. No equivale a una lista JLPT oficial de temas. |
| **N4** | Vivienda/barrio; planes y viajes; salud; servicios y compras más complejas; escuela/trabajo; invitaciones, relaciones, celebraciones, experiencias y problemas cotidianos; mensajes, avisos, instrucciones y relatos breves. | El mismo dominio cotidiano pasa de nombrar/pedir a narrar, explicar razones, comparar, expresar experiencia/capacidad/deseo, pedir permiso y resolver situaciones con menos guion. | Lo respaldan las segundas partes de las series elementales y el descriptor N4 de textos breves sobre temas cotidianos familiares. Los cinco perfiles N4 del corpus cubren 13–14 de las 15 familias temáticas normalizadas; eso refleja amplitud del inventario, no 13–14 temas exclusivos. |
| **N3** | Vida y convivencia en Japón; relaciones y diferencias interculturales; vivienda/comunidad; estudio/trámites; trabajo; viajes y problemas; cultura, medios y sociedad próxima; encuestas, avisos, experiencias y opiniones sencillas. Tecnología aparece como asunto contextual (p. ej., uso de Internet), no como eje obligatorio. | Se deja de depender tanto de turnos memorizados: conectar eventos, explicar/justificar, resumir información, reportar lo oído, recomendar, aconsejar y mantener una conversación casi natural. Se amplía la lectura conectada y se infieren palabras con contexto. | JLPT lo llama nivel “puente” y habla de textos algo difíciles de la vida diaria; QUARTET 1 explicita principalmente N3; Irodori/Marugoto B1 aproximado y Manabou N3 corroboran tareas y temas. La correspondencia de los dos cursos JF con N3 es aproximada, no una equivalencia oficial. |
| **N2** | Sociedad/comunicación, trabajo y profesionalismo, cultura, leyes y temas públicos aparecen según el libro. QUARTET trata vida estudiantil y desigualdad; Manabou incluye comida, ingresos/trabajo, legislación, ambiente, consumo y acceso a información personal. Educación no se codifica en Manabou por aparecer solo en ejemplos sueltos, no como tema anunciado. | Se pasa de opinar sobre una experiencia familiar a comprender textos/noticias/argumentos en temas variados; identificar postura, razones y matices; comparar perspectivas, resumir y ajustar el registro. La escucha se acerca a velocidad natural en contextos diversos. | JLPT N2 describe comprensión de materiales escritos de temas variados (incluidos periódicos/revistas) y conversaciones/noticias a velocidad casi natural; QUARTET 2, Manabou N2 y cursos universitarios N2 especifican distintos dominios. No todas las series usan la misma selección de asuntos. |
| **N1** | Sociedad es el único campo temático común a los tres perfiles comparados. Manabou amplía a salud pública, educación/investigación, trabajo, ambiente, tecnología, cultura, ley, política, economía, bioética y globalización; los dos sílabos universitarios cubren campos más acotados. | La diferencia decisiva ya no es “tema avanzado” aislado: se interpreta estructura y propósito en textos extensos; se capta lo implícito, reservas, punto de vista y argumento; se integra información de varias fuentes. Los cursos integrales agregan exposición, debate y escritura, mientras el JLPT no evalúa esas producciones directamente. | JLPT menciona editoriales/críticas y textos profundos/abstractos; Manabou N1 aporta una secuencia de temas públicos; Waseda/UTokyo/Ritsumeikan documentan cursos avanzados y académicos. La lista concreta depende del libro, la institución y la especialidad. |

**Lectura correcta de “temas propios”:** los currículos no establecen, por ejemplo, “política solo N1” o “trabajo solo N2”. Sí muestran una tendencia: temas concretos e inmediatos dominan N5–N4; N3 usa asuntos familiares para practicar discurso conectado; N2 amplía los dominios a textos públicos y medios; N1 enfatiza abstracción, densidad, inferencia y análisis. En el corpus, *Manabou* ya trata leyes y ambiente en N2 y tecnología en N3; algunos de esos asuntos reaparecen en N1. Por tanto, no son prerrequisitos exclusivos ni temas reservados a N1.

#### Lo que un corpus amplio de lecturas encuentra por tramo

Hashimoto (2020) catalogó 3.250 lecturas de 185 libros publicados entre 1979–2019 y les asignó hasta dos etiquetas temáticas. Sus tres bandas son las que imprimían los propios libros —principiante/elemental-intermedio, intermedio, intermedio-alto/avanzado—; **no equivalen a N5, N4, N3, N2 y N1**. Además, los “temas exclusivos” que comunica son temas que entran en el top 10 de una banda y no en los top 10 de las otras, no temas prohibidos fuera de ella.

| Tramo editorial del estudio | Temas que solo aparecen en su top 10 de esa banda | Temas que atraviesan bandas, según el análisis |
|---|---|---|
| Principiante / elemental-intermedio | Vivienda; estaciones y eventos; transporte. | Comida, lengua y trabajo ya aparecen desde principiante y continúan en lecturas de otros tramos. |
| Intermedio | Familia; modales/costumbres. | Comida, lengua, trabajo y problemas ambientales también aparecen en material intermedio. |
| Intermedio-alto / avanzado | Intercambio internacional/comprensión intercultural; relaciones sociales; educación/aprendizaje; tecnología; literatura/manga/anime. | Comida, lengua, trabajo y ambiente siguen siendo temas posibles en lecturas de nivel alto. |

El hallazgo útil para planificar no es reservar “tecnología” o “educación” para N1: es que esos temas ganan visibilidad en lecturas avanzadas mientras comida, lengua, trabajo y ambiente pueden funcionar desde niveles iniciales hasta avanzados. *Manabou* confirma que la progresión también depende del libro: sus volúmenes asignan ambiente/ley a N2 y tecnología a N3, y vuelven sobre esos dominios desde otras perspectivas en N1. La codificación de Hashimoto es subjetiva —título, contenido y palabras clave— y recoge libros de cuatro décadas; la uso como mapa amplio, no para fijar el orden del curso. ([Hashimoto, 2020, texto completo](https://www.jstage.jst.go.jp/article/jlem/26/2/26_110/_pdf))

### Subtemas avanzados observados y su estatus

No aparece una familia amplia que el JLPT reserve oficialmente para N2 o N1. Sí hay subtemas de mayor abstracción que solo figuran en ciertos índices del corpus revisado. Esta tabla identifica **ejemplos de unidades**, no una regla de exclusividad ni un porcentaje mundial:

| Nivel donde se documentó | Subtemas concretos del corpus | Qué significa para la progresión |
|---|---|---|
| **N2** | QUARTET 2: profesionalismo, desigualdad y vida estudiantil interpretada mediante datos, comunicación intercultural y diferencias entre hablantes, temas sociales ligados a mascotas y el perfil del trabajador ideal. Manabou 4: acceso a información personal, alcance de leyes, consumo/criterios de compra, naturaleza y conservación/renovación de tradiciones. | Entran textos públicos y explicativos donde el alumno debe evaluar posturas, causas, evidencia y condiciones. Sociedad, educación y trabajo ya existían antes; cambia la profundidad y el tipo de lectura. |
| **N1** | En Manabou 5–6: envejecimiento y baja natalidad, seguridad social, empleo y voluntariado, problemas alimentarios, cooperación internacional, familia/soltería, sociedad de la información y robots, estafas/delito, pena de muerte, elecciones, bioética/clonación, mercados financieros y globalización. | Son ejemplos de especialización y abstracción avanzada en una serie N1, no temas obligatorios de todo N1. El examen exige comprensión de textos abstractos y complejos, pero no exige conocimientos previos de esas materias. |
| **También puede aparecer antes** | La muestra coloca leyes y ambiente en Manabou 4 (N2) y tecnología/uso de internet en Manabou 3 (N3); TOBIRA, sin equivalencia N única, incluye robots, IA, política y problemas sociales en su tramo intermedio. | No conviene bloquear un tema hasta “llegar a su N”. Se puede introducir antes con vocabulario y textos accesibles y volver sobre él con más abstracción, registro y argumento. |

La lista detallada por unidad está en las secciones 10–11; los porcentajes de recurrencia familiar están en la matriz de esta sección. No se asigna porcentaje a cada subtema porque los índices no usan una taxonomía fina común y los cursos avanzados comparados no tienen el mismo alcance. Una cifra como “X % de programas enseña bioética” requeriría más programas avanzados integrales codificados con la misma rúbrica.

La selección temática también tiene evidencia de investigación más amplia: un informe publicado en *The Journal of Japanese Language Education Methods* creó un inventario de **3.250 lecturas de 185 libros de texto**, organizadas en 100 temas, y muestra que la educación de japonés usa un repertorio temático amplio. Ese estudio no asigna un tema normativo a cada N; sirve para validar que no se debe inferir un temario mundial a partir de un solo libro. ([Hashimoto, 2020, J-STAGE](https://www.jstage.jst.go.jp/article/jlem/26/2/26_110/_article/-char/en))

También es importante no confundir alineación con norma: la Japan Foundation define su JF Standard mediante tareas Can-do de seis niveles CEFR y temas prácticos; el JLPT tiene cinco niveles de lectura/escucha y no publica listas exhaustivas oficiales de gramática, vocabulario y kanji. La institución puede construir un curso N2 con objetivos comunicativos adicionales, y un libro comercial puede seleccionar temas distintos sin contradecir al JLPT. ([JF Standard: enfoque Can-do](https://www.jfstandard.jpf.go.jp/summaryen/ja/render.do); [JLPT: FAQ sobre listas oficiales](https://www.jlpt.jp/e/faq/index.html); [JLPT: descriptores por N](https://www.jlpt.jp/sp/e/about/levelsummary.html))

### Lo que sí es “más propio” de cada N y lo que se recicla

- **Más propio de N5–N4:** lenguaje inmediato para presentarse y resolver tareas cotidianas concretas; lectura básica de kana y kanji frecuentes; intercambios previsibles.
- **Más propio de N3:** conectar ideas y desenvolverse cuando la conversación deja de ser un guion; empezar a resumir o explicar textos sobre temas familiares.
- **Más propio de N2:** discutir asuntos sociales, entender registros formales y seguir textos donde se argumenta una postura.
- **Más propio de N1:** interpretar material abstracto, denso o especializado; captar estructura, matices e intención del autor.
- **Se recicla en todos los niveles:** comida, viajes, familia, trabajo, estudio, salud y vida diaria. Por ejemplo, en N5 se pide una comida; en N3 se explica una preferencia o problema en un restaurante; en N2 se discuten hábitos o temas sociales relacionados con alimentación; en N1 se analiza un artículo o argumento complejo sobre el tema.

Por tanto, no conviene reservar “viajes” solo para N4 o “trabajo” solo para N2. Se introduce la situación en el nivel donde la interacción básica sea útil y se vuelve a usar después con más vocabulario, matiz, lectura y producción. Lo que distingue N2/N1 es sobre todo la **complejidad lingüística y discursiva** y la amplitud de los materiales, no una lista exclusiva de temas.

La progresión de arriba está apoyada por dos referencias claras: el JLPT define N4/N5 como comprensión básica, N3 como puente y N1/N2 como comprensión en una variedad más amplia de situaciones; QUARTET explicita una secuencia de N3 a N2; y los cursos avanzados universitarios consultados usan noticias, editoriales, ensayos, asuntos actuales y temas semiacadémicos/abstractos en tramos N2–N1. ([descriptores oficiales JLPT](https://www.jlpt.jp/sp/e/about/levelsummary.html); [QUARTET: equivalencia y objetivos N3/N2](https://quartet.japantimes.co.jp/en/about/); [Nagoya University: cursos N2–N1](https://nupace.iee.nagoya-u.ac.jp/en/pdf/syllabus_spring_2020.pdf); [Chuo University: lectura universitaria con textos N1](https://syllabus.chuo-u.ac.jp/syllabus/detail/?free_word=%E6%97%A5%E6%9C%AC%E8%AA%9E&id=9799))

## 6. Escritura japonesa en los currículos

Los materiales revisados no enseñan “toda la escritura” en una única etapa que luego se abandona. La secuencia típica es:

1. **Hiragana y katakana se enseñan al comienzo, sobre todo en N5.** Deben llegar pronto a lectura y escritura funcional; después dejan de ser el foco de unidades dedicadas y se siguen automatizando en vocabulario, frases y lectura. Los calendarios y porcentajes de dominio varían entre cursos.
2. **Kanji empieza en el nivel elemental y continúa en todos los niveles.** En N5/N4 se reconocen y aprenden dentro de palabras familiares; en N3/N2 aumenta la lectura de textos y compuestos; en N1 siguen apareciendo kanji y vocabulario especializado. No hay un N en el que “se acaben los kanji”. Los materiales de la Japan Foundation presentan kanji en palabras y actividades. GENKI explicita caracteres, lecturas, orden de trazos y práctica escrita. Minna no Nihongo usa apoyos complementarios de kanji.
3. **Lectura y vocabulario siguen creciendo juntos.** A medida que se estudian temas nuevos, también se ven nuevas palabras, compuestos, lecturas y kanji. Desde intermedio, el peso práctico se desplaza cada vez más a reconocerlos en contexto, distinguir lecturas y matices, y ampliar vocabulario; no significa que el estudio de kanji termine.
4. **La producción manuscrita varía por programa y objetivo.** No todos los currículos dan la misma importancia a escribir kanji a mano. Lectura, reconocimiento, uso de teclado y caligrafía son resultados separables.

Una precisión importante: JLPT publica descripciones generales de comprensión por nivel, pero ya no publica una lista normativa cerrada de vocabulario, kanji y gramática para cada N. Los organizadores explican que no consideran apropiado fijar un inventario exhaustivo. Además, el examen se centra en conocimiento lingüístico, lectura y escucha; no mide conversación ni escritura libre. Por eso, los libros y los cursos pueden tener contenido distinto aunque preparen para niveles similares. ([descriptores N1–N5](https://www.jlpt.jp/sp/e/about/levelsummary.html); [FAQ oficial sobre el inventario](https://www.jlpt.jp/e/faq/index.html); [alcance de habilidades](https://www.jlpt.jp/e/about/cefr_reference.html))

## 7. Qué conclusiones son suficientemente fiables para iniciar el proyecto

- Es confiable empezar con situaciones comunes y objetivos concretos; las cinco series curriculares muestreadas enseñan vocabulario y gramática dentro de una progresión elemental conectada con comunicación.
- Es confiable enseñar kana pronto y continuar practicándolos en lectura. No hace falta poner una barrera de “memorizar todas las tablas” antes de aprender a comunicarse.
- Es confiable presentar kanji gradualmente mediante palabras reales y mantenerlos durante el curso. El tratamiento de trazos y escritura manual sí es una decisión de producto que puede variar según la meta.
- Es confiable incluir comprensión auditiva y producción oral tempranamente, junto con lectura y escritura. Los currículos institucionales consultados contemplan las cuatro habilidades; el examen JLPT por sí solo no cubre las cuatro.
- Es confiable que el nivel principiante cubra situaciones generales antes de pasar a conversaciones, lecturas y registros más complejos. La distribución exacta por N debe definirse como una ruta propia compatible con los descriptores del JLPT, no como una lista oficial que el JLPT no publica.
- No hay evidencia en esta muestra para hacer de informática el eje de los niveles iniciales. Puede incorporarse como vocabulario suplementario dentro de temas generales de estudio, trabajo, dispositivos o resolución de problemas; el curso base debe seguir cubriendo la vida cotidiana y otros contextos comunes.

## 8. Fuentes primarias consultadas

### Temarios y guías curriculares

- [Irodori — qué es y niveles](https://www.irodori.jpf.go.jp/en/about.html)
- [Irodori Starter — índice oficial de contenidos (PDF)](https://www.irodori.jpf.go.jp/assets/data/starter/pdf/X_contents_en.pdf)
- [Irodori Elementary 1 — índice oficial (PDF)](https://www.irodori.jpf.go.jp/assets/data/elementary01/pdf/Y_contents_en.pdf)
- [Irodori Elementary 2 — índice oficial (PDF)](https://www.irodori.jpf.go.jp/assets/data/elementary02/pdf/Z_contents_en.pdf)
- [Irodori Pre-Intermediate A2/B1 — temas y materiales por lección](https://www.irodori.jpf.go.jp/en/pre-intermediate/pdf.html)
- [Irodori — organización de las lecciones](https://www.irodori.jpf.go.jp/assets/data/starter/pdf/X_howto_en.pdf)
- [Marugoto Starter A1 — índice oficial (PDF)](https://marugoto.jpf.go.jp/assets/docs/about/starter_competences_contents.pdf)
- [Marugoto Starter A1 — índice de lectura, escritura, hiragana, katakana y kanji, edición en inglés (PDF)](https://marugoto.jpf.go.jp/en/assets/docs/about/starter_competences_contents_en.pdf)
- [Marugoto Elementary 1 A2 — índice oficial (PDF)](https://marugoto.jpf.go.jp/en/assets/docs/about/elementary1_competences_contents_en.pdf)
- [Marugoto — método y objetivos por nivel](https://marugoto.jpf.go.jp/en/teacher/feature/)
- [GENKI — estructura, niveles y tiempo estimado](https://genki3.japantimes.co.jp/en/intro/index.html)
- [GENKI — lista de diálogos y situaciones por lección](https://genki3.japantimes.co.jp/en/student/dialoguevideo.html)
- [GENKI — syllabus oficial de gramática/funciones por lección, 3.ª edición (PDF)](https://bookclub2.japantimes.co.jp/download/files/genki3/genki-3rd_syllabus_E.pdf)
- [3A Network — syllabus oficial de Minna no Nihongo Shokyu I (PDF)](https://www.3anet.co.jp/np/secure/0-0001-03-240000/0-0001-03-240000-1.pdf)
- [3A Network — syllabus de Minna no Nihongo Shokyu II (PDF)](https://www.3anet.co.jp/np/secure/0-0001-03-140000/0-0001-03-140000-1.pdf)
- [3A Network — información sobre la tercera edición](https://www.3anet.co.jp/minnanonihongo_dai3pan.html)
- [3A Network — índice de temas de diálogo, lecturas y tareas por las 50 lecciones, 3.ª edición](https://www.3anet.co.jp/np/en/resrcs/140000/)
- [3A Network — descripción del audio y componentes de cada lección de Minna](https://www.3anet.co.jp/np/en/books/9006/)
- [Portland Community College — Japanese 101, resultados y alcance](https://www.pcc.edu/ccog/jpn/101/)
- [MEXT — guía para crear programas de japonés para residentes extranjeros](https://www.mext.go.jp/a_menu/nihongo_kyoiku/kyoiku/nihongo_curriculum/pdf/curriculum_guidebook_ver05.pdf)
- [Meiji University — programa 2026 de japonés para estudiantes internacionales](https://www.meiji.ac.jp/cip/english/admissions/g33ibq0000000eiq.html)
- [Seikei University — syllabus de japonés, kanji/vocabulario y cursos por habilidad](https://www.seikei.ac.jp/gakuen/siis/intl/syllabus_fall.pdf)
- [The University of Tokyo Engineering — programa de japonés, kanji/términos técnicos y materias por habilidad](https://www.jlcse.t.u-tokyo.ac.jp/en/programs-en/course-descriptions-en/)
- [University of Sydney — Japanese 3, resultados de lectura/escritura y objetivo específico de kanji](https://www.sydney.edu.au/units/JPNS2611.html)
- [Japan Foundation Sydney — J-Course, método, niveles y calendario](https://sydney.jpf.go.jp/language/for-learners/japanese-language-courses/)
- [UCL — Japanese Syllabus A, curso inicial contextualizado en salud (sílabo 2017–18)](https://www.ucl.ac.uk/languages-international-education/sites/languages-international-education/files/Syllabus-Japanese-LCJM6001-A.pdf)
- [University of Kent — Japanese Language 1, objetivos y carga 2025–26](https://www.kent.ac.uk/courses/modules/module/WOLA5002)
- [Ritsumeikan University — progresión institucional de elemental a avanzado/proficient y japonés académico](https://www.ritsumei.ac.jp/nihongo/education/)
- [University of Tokyo Engineering — correlación de cursos con N4/N3/N2/N1 y separación por habilidades](https://www.jlcse.t.u-tokyo.ac.jp/programs/course-descriptions/)
- [Waseda CJL — objetivos por curso, desde kana y comunicación diaria hasta temas sociales, prensa y argumentación](https://www.waseda.jp/inst/cjl/en/about/education/curriculum/)
- [Hashimoto (2020), J-STAGE — análisis de 3.250 materiales de lectura de 185 libros, agrupados en 100 temas](https://www.jstage.jst.go.jp/article/jlem/26/2/26_110/_article/-char/en)
- [Hashimoto (2020), PDF — tabla de temas más frecuentes por banda elemental, intermedia y avanzada](https://www.jstage.jst.go.jp/article/jlem/26/2/26_110/_pdf)
- [Huang (2024), National Taiwan University — análisis de 20 temas y 154 diálogos de GOGOGO y Minna no Nihongo](https://flstudies.org/assets/upload/images/2024/06/30/a4ca439486c90e7c621b480d.pdf)
- [Sun (2023), J-STAGE — análisis de cinco libros preintermedios: predominio de programas por temas y estructura conversacional introducción–desarrollo–cierre](https://www.jstage.jst.go.jp/article/jlem/30/1/30_80/_article/-char/en)
- [Tanaka y Kawabata (2018), Japanese Language Education — análisis cuantitativo de selección léxica y similitudes/diferencias entre libros integrales elementales](https://www.jstage.jst.go.jp/article/nihongokyoiku/170/0/170_78/_article/-char/ja)
- [Japan Foundation — resumen del JF Standard y enfoque Can-do](https://www.jfstandard.jpf.go.jp/summaryen/ja/render.do)
- [JLPT — FAQ oficial: por qué no publica listas cerradas de vocabulario, kanji y gramática](https://www.jlpt.jp/e/faq/index.html)
- [Ibaraki University — niveles de japonés y alineaciones aproximadas N4–N1](https://cge.lae.ibaraki.ac.jp/en/international_student/mito_class.html)
- [University of Aizu — catálogo 2026: N3 hacia N2, integración de escucha, lectura, vocabulario y gramática](https://web-ext.u-aizu.ac.jp/official/curriculum/syllabus/2026_1_E_005.html)
- [Nagoya University — Academic Japanese 3A (2026): gramática/vocabulario N2, lectura analítica, miniinformes y presentaciones](https://syllabus.adm.nagoya-u.ac.jp/data/2026/00_2026_W13000063612.html)
- [Seikei University — syllabus 2025 Fall: progresión desde cursos integrales a módulos avanzados por habilidad](https://www.seikei.ac.jp/gakuen/siis/intl/syllabus_fall_1.pdf)
- [The University of Tokyo Engineering — Advanced-1 Reading/Writing: lectura crítica, sociedad y prerrequisito N1 equivalente](https://www.jlcse.t.u-tokyo.ac.jp/en/course/course-29-en/)
- [Kansai University — curso superior equivalente a N1: lectura crítica, síntesis de argumentos, kanji y alfabetización](https://syllabus3.jm.kansai-u.ac.jp/syllabus/search/ref/0/3/37/033797.html)
- [QUARTET — objetivos y nivel aproximado de los volúmenes 1 (N3) y 2 (N2)](https://quartet.japantimes.co.jp/en/about/)
- [QUARTET — temas por lección, cuatro habilidades y Can-do por volumen](https://quartet.japantimes.co.jp/en/about/)
- [Nagoya University — syllabus de programa con cursos equivalentes a N2–N1](https://nupace.iee.nagoya-u.ac.jp/en/pdf/syllabus_spring_2020.pdf)
- [Chuo University — curso de lectura universitaria con textos de nivel N1](https://syllabus.chuo-u.ac.jp/syllabus/detail/?free_word=%E6%97%A5%E6%9C%AC%E8%AA%9E&id=9799)
- [Manabou! Nihongo — serie completa y alineaciones declaradas por nivel](https://manabonihongo.jp/manabonihongo/)
- [Manabou! Nihongo — inicial N5 (A1), metas y duración](https://manabonihongo.jp/manabonihongo/beginner1/)
- [Manabou! Nihongo — básico N4 (A2)](https://manabonihongo.jp/manabonihongo/beginner2/)
- [Manabou! Nihongo — preintermedio N3 (B1)](https://manabonihongo.jp/manabonihongo/beginner-intermediate/)
- [Manabou! Nihongo — intermedio N2 (B2), uso amplio/profesional/académico](https://manabonihongo.jp/manabonihongo/intermediate/)
- [Manabou! Nihongo — avanzado N1 (C1), temas abstractos/académicos](https://manabonihongo.jp/manabonihongo/advanced/)
- [Japan Foundation — 15 familias de temas del JF Standard (PDF)](https://marugoto.jpf.go.jp/en/assets/docs/teacher/feature/15_topics_of_the_JFS.pdf)
- [Japan Foundation — JF Standard y descriptores Can-do](https://www.jfstandard.jpf.go.jp/summaryen/ja/render.do)

### Investigación y diseño curricular

- [Estudio cualitativo de lecturas modelo N5 (2025): tres libros de práctica, 37 textos; predominan actividades y avisos. Es evidencia sobre materiales de práctica, no un inventario oficial del examen](https://journal.unnes.ac.id/journals/chie/article/view/29330)
- [Japan Foundation — guía oficial del JF Standard: Can-do y sus 15 temas (PDF)](https://www.jfstandard.jpf.go.jp/pdf/web_whole_en.pdf)
- [Japan Foundation — repositorio de informes y artículos sobre JF Standard](https://www.jfstandard.jpf.go.jp/publicdata/ja/render.do)
- [Shiozawa, Ishiji y Shimada (2010) — análisis de descriptores Can-do para el JF Standard](https://jpf.repo.nii.ac.jp/records/76)
- [Morimoto et al. (2011) — creación y evaluación de JF Can-do A2/B1](https://jpf.repo.nii.ac.jp/records/86)
- [Ito et al. (2024) — creación de JF Can-do B1 para apoyar enseñanza orientada a tareas](https://jpf.repo.nii.ac.jp/records/2000332)
- [Japan Foundation — informe de validación cuantitativa de Can-do (2020)](https://jfstandard.jp/pdf/JFS_Cando_Report_2020.pdf)

### Descriptores y alcance de los exámenes

- [JLPT — descripción de competencias N1–N5](https://www.jlpt.jp/sp/e/about/levelsummary.html)
- [JLPT — por qué no publica listas exhaustivas de vocabulario, kanji y gramática](https://www.jlpt.jp/e/faq/index.html)
- [JLPT — destrezas que cubre y correspondencia CEFR de referencia](https://www.jlpt.jp/e/about/cefr_reference.html)

## 9. Nota de interpretación

La muestra es deliberada y útil para fundamentar una ruta, pero no representa estadísticamente todas las instituciones del mundo. Tras ampliar el inventario y excluir la habilidad argumentativa de la comparación de temas, los resultados son **N5 85 %, N4 94 %, N3 75 %, N2 40 %, N1 25 %**. Deben citarse como similitud temática media Jaccard de 15 familias en la muestra, no como porcentaje de todas las escuelas ni como porcentaje de lecciones idénticas. N2 usa dos libros declarados N2; N1 mezcla un libro, un estándar universitario y una asignatura de lectura. Para estimar representatividad mundial haría falta un marco internacional de muestreo y más sílabos integrales comparables.

## 10. Inventario curricular a nivel de unidades: N5 y N4

Esta ampliación registra lo que el estudiante hace en cada bloque/unidad de temarios públicos. Los nombres se resumen en español para comparar currículos, no se copian lecciones completas. Incluye **temas, tareas y la secuencia que conduce al nivel**; el inventario de cada punto gramatical y cada palabra se mantiene en los índices originales enlazados. Los porcentajes de la sección 2 se calcularon sobre perfiles completos en 15 familias temáticas; la habilidad argumentativa se documenta aparte. La sección 12 detalla qué muestran y qué no muestran.

#### Dekiru Nihongo — Beginner, alineación aproximada N5

El catálogo ordena 15 temas en la fase principiante: 1) primer encuentro/presentaciones; 2) compras y comida; 3) horarios y planes; 4) país y ciudad; 5) días libres y acontecimientos; 6) invitar y hacer planes juntos; 7) visitar la casa de un amigo; 8) personas importantes/agradecimiento; 9) gustos y hobbies; 10) excursión en autobús; 11) vida cotidiana; 12) enfermedad/lesión; 13) recomendaciones; 14) costumbres del país/ciudad; 15) información de eventos y noticias. Las pequeñas situaciones llevan a actos concretos: presentarse, invitar/aceptar/rechazar, comparar opciones, fijar hora y lugar, hablar de gustos, contar una salida y explicar un malestar. La editorial relaciona esta fase con N5 de manera orientativa.

### N5 — temario elemental inicial observado

La convergencia no es solo “vida cotidiana”: los cinco programas hacen pasar al estudiante por interacción básica, información personal, actividades diarias, comida, lugares, tiempo y lectura funcional, pero distribuyen esos objetivos en distinto orden. La secuencia de alfabetización se integra desde el inicio en Irodori y Marugoto; GENKI y Minna organizan lectura/escritura de forma más separada o en materiales asociados.

#### Irodori Starter A1 — 9 temas, 18 lecciones

| Unidades | Contenido y tarea observable |
|---|---|
| 1–2 | Saludar, despedirse, agradecer/disculparse, pedir repetición y apoyo lingüístico; identificar kana: hiragana en la primera lección y katakana en la segunda. |
| 3–4 | Presentarse; preguntar país/ciudad de origen; completar una ficha; hablar de familia, edad, residencia y personas/fotos. Aparecen kanji elementales dentro de palabras personales. |
| 5–6 | Expresar gustos y hábitos alimentarios; responder ofrecimientos; leer menú y letreros; ordenar cantidades y pedir algo en restaurante. |
| 7–8 | Describir casa/cuarto y objetos; preguntar por disponibilidad y ubicación de equipos/personas en casa y trabajo; leer botones y rótulos. |
| 9–10 | Hora, rutina y agenda; acordar disponibilidad; comprender instrucciones de trabajo, confirmar detalles, pedir herramientas prestadas y leer una nota/lista. |
| 11–12 | Hablar de hobbies, manga/juegos y días libres; comprender perfil social; leer aviso de evento, invitar, aceptar/rechazar y contestar mensaje. |
| 13–14 | Preguntar rutas y transporte, indicar cómo llegar, confirmar destino/ubicación y describir un edificio o barrio. |
| 15–16 | Comprar en tienda/centro comercial; encontrar secciones, preguntar precios, cantidades y entender señalización/descuentos. |
| 17–18 | Relatar una salida o vacaciones recientes, describir impresiones, consultar tarifas y mandar un mensaje simple; expresar deseo de visitar un lugar/onsen. |

#### Marugoto Starter A1 — 9 temas, 18 lecciones

Los nueve temas son: uso inicial del japonés; información personal y familia; comida; casa; vida diaria; ocio/días libres; barrio; compras; celebraciones/vacaciones. Las tareas publicadas recorren saludos y reparación de comprensión; presentarse y preguntar por la familia; decir gustos y elegir almuerzo; describir habitaciones; hablar de horarios y disponibilidad; comentar aficiones e invitar; describir barrio y dar indicaciones; elegir/comprar productos; y hablar de fiestas o planes de viaje. Las versiones **Katsudoo** y **Rikai** comparten estos temas, pero cumplen funciones distintas: la primera organiza práctica de comprensión e interacción; la segunda explicita vocabulario, caracteres y gramática que habilitan esas tareas. El curso indica 30–40 h de clase para Starter Katsudoo y unas 40 h para Rikai; juntas, las dos no son “18 lecciones totales”, sino dos libros paralelos de 18 lecciones cada uno.

**Secuencia de las 18 lecciones de competencia comunicativa:** el libro de caracteres y vocabulario Rikai corre en paralelo. El índice enseña hiragana en la lección 1 y katakana en la 2; los primeros kanji aparecen asociados a temas en las unidades siguientes (comida, casa, hora, días/fechas, actividad, dirección y compras). ([índice oficial Starter](https://marugoto.jpf.go.jp/en/assets/docs/about/starter_competences_contents_en.pdf))

| Lección | Contenido y tarea central | Lectura/escritura y alfabetización que acompaña |
|---:|---|---|
| 1 | **Hiragana**: reconocer y practicar la primera silabografía. | Rikai abre el estudio explícito del sistema de escritura. |
| 2 | **Katakana**: reconocer y practicar la segunda silabografía. | Se completa el acceso inicial a los dos silabarios antes de las unidades de comunicación temática. |
| 3 | Presentarse: país, idioma, ocupación y capacidad básica (“puedo hablar japonés”). | Leer dos personas que se entienden y preparar autopresentación oral/escrita. |
| 4 | Hablar de integrantes de la familia, residencia, edad y cantidades. | Leer/escribir perfil familiar; kanji iniciales para personas y números en palabras. |
| 5 | Preferencias alimentarias y rutinas de comida/bebida. | Leer menús/desayuno y escribir sobre el desayuno propio; aparecen kanji frecuentes de alimentos. |
| 6 | Decir dónde se almuerza, platos y lugares para comer. | Leer pregunta/horario de almuerzo y escribir sobre el propio; kanji 食/飲 en vocabulario. |
| 7 | Describir vivienda, habitaciones, muebles, existencia y cantidades. | Leer invitación a visitar y escribir sobre casa; introduce kanji 大/小/新/古 en unidades de vocabulario. |
| 8 | Describir la habitación y ubicar cosas. | Leer el cuarto del padre y escribir sobre el propio; aplicar ubicación a palabras con kanji ya vistos. |
| 9 | Decir hora de levantarse y rutina de un día. | Leer y escribir diario simple; incorpora 時/分/半. |
| 10 | Acordar disponibilidad, actividad, duración y calendario semanal. | Leer/escribir agenda semanal; aparecen días de la semana con kanji. |
| 11 | Hablar de aficiones, actividades que se pueden hacer y frecuencia/lugar. | Leer invitación para hacerse amigos y escribir sobre aficiones; incorpora kanji de comunicación/estudio. |
| 12 | Invitar y aceptar/rechazar una salida o evento con fecha/lugar. | Leer/escribir invitación; los números, meses, días y años aparecen en tareas prácticas. |
| 13 | Describir el trayecto en transporte desde casa/estación a un lugar. | Leer itinerario y producir una ruta; kanji cardinales y de salida. |
| 14 | Describir lugares del barrio y localizar edificios/personas. | Leer/escribir sobre la propia ciudad; se amplía el reconocimiento de direcciones. |
| 15 | Hablar de recuerdos/regalos que se desean, se dan o reciben; expresar cantidades. | Leer lista de recuerdos y compra reciente; vocabulario con cantidades y primeros actos de compra. |
| 16 | Preguntar precios, elegir ropa y pedir un producto. | Leer/escribir lista de prendas; kanji de comprar/dinero/cantidades. |
| 17 | Narrar actividad pasada y expresar cómo fue/sintió, incluso no hacer nada. | Leer/escribir sobre vacaciones; se aplica al texto la conjugación de pasado aprendida. |
| 18 | Contar experiencia de viaje, ordenar acciones y expresar qué se quiere visitar. | Leer/escribir relato de viaje con conectores básicos; kanji de ir/venir/reunirse/descansar y lugares japoneses. |

**Qué muestra esta secuencia para decidir alfabetización:** en Marugoto A1 los kana no se posponen hasta después de gramática básica: ocupan las lecciones 1–2 y después sirven al resto del curso. Kanji tampoco se presenta como una “unidad de 200 signos”: entra en vocabulario del tema y se recicla en lectura/escritura. La separación de libros (Katsudoo/Rikai) es organizativa; los objetivos no son habilidades mutuamente excluyentes.

#### GENKI I — lecciones 1–12: situación, función y foco lingüístico

La editorial publica una secuencia por lección para gramática, expresiones culturales y objetivos del diálogo. La tabla sintetiza esas dos capas; no pretende reproducir los ejercicios del libro.

| Lección | Unidad/tema | Función, lenguaje y contenido relacionado |
|---|---|---|
| 1 | Nuevos amigos | Saludar, presentarse y preguntar por nacionalidad, ocupación, número y hora; predicación nominal, preguntas y relación posesiva con の. Cultura: saludos y reverencias. |
| 2 | Compras | Preguntar qué es, a quién pertenece y cuánto cuesta; demostrativos, ubicaciones, posesión, negación nominal y partículas conversacionales. Comprar y pedir comida. |
| 3 | Acordar una cita | Hablar de rutina y frecuencia; conjugación verbal no pasada, partículas de lugar/tiempo/objeto, orden de la oración e invitar. |
| 4 | Primera cita | Preguntar y decir cuándo/dónde ocurrió algo; existencia de personas/objetos, ubicación, pasado de nombres y verbos, duración, cantidades. |
| 5 | Viaje a Okinawa | Hablar de transporte y planes, describir personas/cosas, expresar gustos y hacer ofertas/invitaciones; adjetivos, comparaciones iniciales y contadores. Cultura: festivales. |
| 6 | Un día en la vida de Robert | Pedir, dar permiso, explicar reglas, ofrecer ayuda y dar razones; forma て, secuencias de acciones, permiso/prohibición y から. Incluir direcciones. |
| 7 | Foto familiar | Describir familia, aspecto y ropa; hablar de acciones en curso/estados, unir adjetivos, ir a hacer algo y contar personas. Cultura: nombres japoneses. |
| 8 | Barbacoa | Conversación informal, opinión, discurso referido y gustos de hacer actividades; formas cortas y citas con と思う/と言う. Comida y supermercado. |
| 9 | Kabuki | Narrar y opinar sobre hechos pasados, reproducir lo que alguien dijo, explicar razones y pedir comida; formas cortas pasadas y modificación de nombres. Cultura tradicional. |
| 10 | Planes para vacaciones de invierno | Comparar opciones, expresar planes/cambios, indicar medio y duración del transporte, consultar excursiones y reservar; つもり, なる y comparación. |
| 11 | Después de las vacaciones | Expresar deseos y experiencias, presentar amistades y hablar de la ciudad natal; たい, たり y experiencia con ことがある. Cultura: Año Nuevo. |
| 12 | Sentirse mal | Explicar una situación/síntoma, aconsejar, decir obligación y exceso; んです, すぎる, ほうがいい, ので y なければならない. Salud y clima. |

El libro organiza además una sección Reading & Writing: caracteres, lecturas, práctica escrita y textos cortos, en paralelo a la sección de diálogo/gramática. La editorial estima cerca de 200 horas de clase para los dos volúmenes completos (23 lecciones), no para N5 solamente. ([sílabus GENKI 3.ª edición](https://bookclub2.japantimes.co.jp/download/files/genki3/genki-3rd_syllabus_E.pdf))

#### Minna no Nihongo Elementary I — lecciones 1–25

La lista siguiente sintetiza el índice de conversación, lectura y tareas publicado por 3A Network para la tercera edición. La distribución muestra que el “tema” de la unidad puede ser una función práctica, mientras que su lectura complementaria introduce ciudades, biografías, educación y cultura.

| Lecciones | Temas/unidades y extensión de la tarea |
|---|---|
| 1–5 | Presentarse; objetos propios; presentaciones repetidas; rutina; rutina con compras. Se aprende a intercambiar datos e identificar cosas/personas y actividades comunes. |
| 6–10 | Rutina diaria con lectura de cómo organiza su día una persona; cumpleaños y planes de fin de semana; ciudad natal y trabajo; aprender japonés/hobbies; vivienda y barrio. |
| 11–15 | Motivos para venir a Japón; comparar lugares y supermercados; deseos/actividades y describir impresiones; situación personal por correo; familia e identificación de una persona. |
| 16–20 | Presentar una ciudad; leer información relativa a niños/exámenes; aprender japonés y usar biblioteca; experiencia en Japón y lugar famoso; aceptar una invitación y escribir un diario de viaje. |
| 21–25 | Impresiones sobre Japón y planes laborales; viaje al extranjero y encuesta de tiendas de conveniencia; recuerdos de escuela e historia; recuerdos familiares; imaginar una situación y decir qué se quiere. |

El editor declara 25 lecciones y alrededor de 1.000 palabras para Elementary I; su orientación es que el alumno se comunique en situaciones frecuentes y hable de temas familiares. La unidad principal combina patrones, ejemplos, conversación y ejercicios; el editor vende kanji y alfabetización como cuadernos/materiales asociados. No se debe concluir que Minna “no enseña escritura”: el texto central no enseña sistemáticamente a leer/escribir kana o kanji, y eso se cubre con suplementos o instrucción añadida.

**Índice de diálogo de las 50 lecciones (3.ª edición):** los títulos abajo registran la situación comunicativa, no reemplazan el programa de formas gramaticales. La editorial confirma que la revisión 3.ª edición conserva sustancialmente el programa gramatical y el orden de lecciones, aunque actualiza escenas, vocabulario y expresiones. ([3A Network: títulos y escenas oficiales](https://www.3anet.co.jp/en/minnanonihongo_dai3pan.html); [temas de diálogo, lecturas y tareas por lección](https://www.3anet.co.jp/np/en/resrcs/140000/))

| Lección | Diálogo / situación de la unidad | Lección | Diálogo / situación de la unidad |
|---:|---|---:|---|
| 1 | Primer encuentro y presentación | 14 | Simulación de evacuación: ponerse el casco |
| 2 | Ofrecer café / hablar de objetos | 15 | Preguntar por la familia |
| 3 | Pedir un producto en una tienda | 16 | Pedir instrucciones; usar una piscina |
| 4 | Horarios y visita a la cafetería universitaria | 17 | Dar una recomendación: no esforzarse demasiado |
| 5 | Preguntar si el tren va a Himeji | 18 | Aficiones y actividades que se saben hacer |
| 6 | Invitar a salir juntos | 19 | Hablar de dieta y rutina |
| 7 | Visitar una casa: recibir al invitado | 20 | Invitar informalmente a salir |
| 8 | Cerrar una visita y despedirse | 21 | Expresar acuerdo y opinión |
| 9 | Rechazar/posponer una invitación con tacto | 22 | Buscar vivienda y describir lo que se necesita |
| 10 | Buscar un ingrediente en la tienda | 23 | Preguntar y explicar cómo llegar |
| 11 | Hacer un pedido o trámite | 24 | Ofrecer ayuda |
| 12 | Hablar de cómo estuvo el festival de Gion | 25 | Agradecer la ayuda y despedirse |
| 13 | Pedir cuentas separadas en un restaurante |  |  |

La tabla es intencionalmente temática: la progresión de formas (partículas, flexiones, condición, experiencia, pasiva, causativa, honoríficos, etc.) debe leerse junto con los sílabos de Minna enlazados en la bibliografía, no deducirse solo del título del diálogo. En N5 concentra interacción básica y actos cotidianos; N4 devuelve servicios, salud, vivienda, seguridad y trabajo con formas y registro más complejos.

#### Por qué estos cinco perfiles N5 se parecen

La coincidencia repetida está en **presentación e información personal, rutina/tiempo, alimentos, compras, ubicación/transporte, relaciones e invitaciones**. Cambia el orden y el énfasis: Irodori arma mini-tareas de supervivencia (entender un rótulo o mandar aviso); Marugoto deriva formas lingüísticas de Can-do; GENKI equilibra conversación con lectura/escritura; Minna recorre patrones por lección; Dekiru propone situaciones donde el estudiante primero intenta comunicarse con lo que ya sabe. Son diferencias observables de organización, no evidencia por sí sola de eficacia comparativa.

Dekiru confirma el núcleo y hace visibles dos rasgos adicionales: los temas vuelven en etapas superiores con tareas más complejas y el alumno habla primero con los recursos que ya tiene antes de recibir la forma meta. El catálogo estima 2,5 meses para principiante en ritmo estándar o 3,5 meses en ritmo pausado; son calendarios de institución, no horas universales ni garantía de dominio.

### N4 — temario elemental ampliado observado

En N4 la vida cotidiana continúa, pero el estudiante deja de limitarse a respuestas rutinarias: describe, explica causas, narra experiencias, compara, aconseja, interpreta avisos y se desenvuelve con mayor autonomía. Las fuentes incluyen salud, comunidades, eventos, tecnología doméstica, relaciones y formalidad laboral.

#### Dekiru Nihongo — Beginner-Intermediate, alineación aproximada N4

Retoma la estructura de 15 temas y los ensancha: nuevas relaciones/“dar un paso”; compras más deliberadas; metas propias; barrio donde se vive; un día complicado; preparar un viaje; visitar a otra familia; dar las gracias; actividades y trabajo de medio tiempo; viaje; vida en comunidad; hábitos saludables; emociones entre padres e hijos; eventos y celebraciones; noticias de interés. Aumentan las tareas de comparar opciones, dar explicaciones y razones, prepararse con información, contar experiencias y relacionarse en comunidad. La editorial clasifica este tomo como “初中級” (inicial-intermedio) y lo alinea aproximadamente con N4; no equivale a un temario oficial JLPT.

#### Irodori Elementary 1 A2 — 9 temas, 18 lecciones

| Unidades | Contenido y tarea observable |
|---|---|
| 1–2 | Conversar sobre vida actual/trabajo, intereses y días libres; leer o escribir una presentación de personal del lugar de trabajo. |
| 3–4 | Describir estaciones y preferencias; entender pronóstico y publicaciones simples sobre clima/lluvia intensa. |
| 5–6 | Opinar sobre el barrio; consultar recomendaciones y mapa; pedir/dar direcciones y describir rutas, lugares y edificios. |
| 7–8 | Acordar hora/lugar, gestionar retrasos por perderse o transporte; hablar de experiencias de ocio y salidas anteriores. |
| 9–10 | Pedir ayuda para leer; describir fortalezas/dificultades al aprender japonés; encontrar clases y preguntar por actividades de un centro comunitario. |
| 11–12 | Planear compras/comida compartida; hablar de ingredientes, restricciones y sabores; leer etiquetas y explicar recomendaciones de un bento/plato. |
| 13–14 | Entender un aviso de fin de actividad/evento; pedir permiso, informar retraso/ausencia y completar una gestión laboral. |
| 15–16 | Explicar síntomas; recibir/ofrecer consejos y describir hábitos de sueño, alimentación y ejercicio. |
| 17–18 | Visitar casa, explicar y agradecer regalos; hablar de relaciones, cumpleaños, despedidas y mensajes de agradecimiento. |

#### Irodori Elementary 2 A2 — 9 temas, 18 lecciones

| Unidades | Contenido y tarea observable |
|---|---|
| 1–2 | Presentación más detallada, ciudad de origen, trayectoria laboral, apariencia y carácter; comprender entrevista simple sobre una persona conocida. |
| 3–4 | Alergias, ingredientes y restricciones; pedir comida con reservas y explicar preferencias de forma más precisa. |
| 5–6 | Planear viaje y reservas; dar recomendaciones, describir lugares visitados y contar una experiencia/viaje. |
| 7–8 | Comprender avisos/radio comunitaria y participar en eventos; orientarse entre puestos, horarios y actividades de una fiesta local. |
| 9–10 | Explicar celebraciones, Año Nuevo y normas de cortesía/vestimenta; comparar tradiciones locales y escribir un saludo estacional. |
| 11–12 | Gestionar tarjeta de puntos, descuentos, compras y aparatos; comparar productos y describir fallos/ventajas. |
| 13–14 | Usar servicios cotidianos (biblioteca, peluquería y otros trámites); pedir que ajusten un servicio y explicar lo que necesita. |
| 15–16 | Comprender avisos ambientales y economía doméstica; hablar de consumo/reciclaje y entender instrucciones durante un terremoto. |
| 17–18 | Explicar progreso en japonés y metas futuras; hablar de crear un negocio o plan de vida. |

#### Marugoto Elementary 1 y 2 A2 — dos cursos de 9 temas cada uno

Los dos libros repiten nueve grandes dominios, con focos que cambian: familia/identidad, salidas, viajes, compras, alimentación, salud, clima/ambiente, relaciones/celebraciones, idioma/cultura y vida social. Elementary 1 incluye vida en Tokio y gustos, ejercicio, compras de viaje, comer al aire libre, aprender lenguas, citas/viajes, festivales y celebraciones. Elementary 2 amplía a describir a personas nuevas, comida recomendada y alergias, viaje a Okinawa, compras por Internet, actividades en una ciudad histórica, eventos y costumbres, hábitos ecológicos y consumo. Cada tema se traduce en Can-do (leer menú, pedir comida, recomendar, invitar, describir experiencia, entender aviso); el libro Rikai agrega vocabulario, patrones y palabras con kanji.

**Elementary 1 — índice completo de unidades.** Las 18 lecciones se agrupan de dos en dos bajo nueve temas. En cada lección se introducen palabras/kanji, patrones para conversación y gramática, una lectura y una producción escrita; la tabla conserva la tarea central observable. ([índice oficial por destreza](https://marugoto.jpf.go.jp/en/assets/docs/about/elementary1_competences_contents_en.pdf))

| Lección | Unidad y tarea de aprendizaje |
|---:|---|
| 1 | Familia y vida actual: decir dónde se vive, dónde se trabaja y cómo se llega; leer un correo de un nieto; escribir sobre la familia. |
| 2 | Aficiones: hablar de intereses y hábitos pasados; leer/escribir sobre aficiones. |
| 3 | Estaciones/naturaleza: decir cómo cambia el clima, preferencias y razones; leer información estacional y describir estación favorita. |
| 4 | Clima: hablar del tiempo de ayer/hoy y describir condiciones; leer postales/cartas y aprender saludos epistolares. |
| 5 | Mi ciudad: describir zonas, tiendas, ventajas y desventajas; leer una guía urbana; escribir sobre el barrio propio. |
| 6 | Indicaciones: orientar a alguien por calles y edificios; leer sobre una tienda pequeña; escribir sobre un lugar favorito. |
| 7 | Quedar con alguien: acordar hora/lugar y explicar retrasos; leer un intercambio y escribir un correo avisando que se llega tarde. |
| 8 | Salidas: decir qué ya/no se ha hecho, planear actividades y ordenar acciones; leer sobre comida/visitas y escribir invitación. |
| 9 | Idiomas/estudio: comparar facilidad/interés, pedir ayuda para entender palabra o kanji; leer experiencia de aprender idiomas. |
| 10 | Culturas de otros países: decir qué actividad se quiere probar y con qué frecuencia, invitar; leer y escribir sobre culturas presentes en la ciudad. |
| 11 | Picnic/comer afuera: coordinar qué llevar, preparar y elegir entre bebida/comida; escribir correos para picnic/barbacoa. |
| 12 | Comida/sabores: describir apariencia, ingredientes y sabor, decir qué se recomienda; leer un quiz intercultural y redactar recomendación. |
| 13 | Viajes de trabajo: contar experiencias, comparar y moderar una descripción; intercambiar correos antes/después de una visita de negocios. |
| 14 | Oficina: hablar de antigüedad y pedir prestado/usar algo; leer una nota de llamada y escribir agradecimiento. |
| 15 | Salud: describir condiciones físicas, aconsejar y dar instrucciones simples; leer recomendaciones y mantener consulta de salud. |
| 16 | Actividad física: explicar frecuencia y grado de ejercicio; interpretar resultados de encuesta; escribir hábitos saludables. |
| 17 | Celebraciones/regalos: contar quién regaló qué y a quién; leer costumbres de regalos y describir un regalo memorable. |
| 18 | Celebraciones/opinión: proponer una forma de celebrar, expresar/atribuir opinión; leer felicitación y escribir diario o mensaje. |

**Elementary 2 — índice completo de unidades.** La segunda mitad A2 vuelve a familia, comida, turismo, convivencia, compras, historia y vida personal con más subordinación, comparación, consejo, posibilidad, pasiva y discurso referido. ([índice oficial de competencias](https://marugoto.jpf.go.jp/en/assets/docs/about/elementary2_competences_contents_en.pdf))

| Lección | Unidad y tarea de aprendizaje |
|---:|---|
| 1 | Presentarse con detalles sobre significado del nombre, experiencia y aficiones; leer una historia de nombre y escribir sobre hobbies. |
| 2 | Describir ropa, aspecto, acciones y primera impresión; leer sobre nuevas amistades y describir a alguien. |
| 3 | Recomendar platos/restaurantes, leer menú, indicar alergia/preferencia y pedir cantidades; escribir recomendación. |
| 4 | Explicar cómo se come/prepara algo, ingredientes/condimentos y restricciones; leer una explicación y presentar comida del país propio. |
| 5 | Aconsejar qué llevar/qué temporada elegir para Okinawa; preguntar por viaje y escribir sobre planes. |
| 6 | Hablar de actividades turísticas y qué se puede ver/hacer; comentar un tour y agradecer por correo. |
| 7 | Organizar festival con voluntariado y responder si llueve; leer anuncio/roles y solicitar trabajo voluntario. |
| 8 | Hablar de preparativos/eventos y si ya comenzaron; leer cuestionario del festival y comentar el trabajo voluntario. |
| 9 | Contar vacaciones de Año Nuevo, fechas y sentimientos; leer/escribir saludos de año nuevo o estacionales. |
| 10 | Expresar deseos y precauciones para que algo ocurra/no ocurra; redactar deseo o sueño. |
| 11 | Explicar avería y compra por Internet, retrasos de entrega y cambio de estado; leer encuesta y preguntar por electrodoméstico. |
| 12 | Comparar dos aparatos y decir cuál es más barato/ligero/fácil de usar; leer reseñas y responder preguntas. |
| 13 | Describir monumentos, historia y época; leer sobre Kioto y escribir historia/cultura del propio pueblo. |
| 14 | Transmitir información sobre museo/servicios, necesidades, prohibiciones y calendario; leer presentación de museo. |
| 15 | Hablar de dejar algo encendido y hábitos ecológicos; leer encuesta y escribir acciones propias. |
| 16 | Vender/donar/reutilizar objetos y describir transformaciones; leer anuncios de segunda mano y ropa infantil. |
| 17 | Contar trayectorias laborales y acontecimientos vitales de una persona; leer/escribir biografías. |
| 18 | Hablar de infancia/recuerdos y cambios personales; leer memorias y escribir sobre el yo actual. |

La selección de kanji y lectura se hace dentro del tema (por ejemplo, ciudades/épocas, aparatos y reseñas, salud, eventos y biografías), no como bloque al final. La serie tiene el curso **Katsudoo** para tareas comunicativas y el **Rikai** paralelo para vocabulario, kanji y gramática; por eso el índice de conversación y el índice de competencias no son dos temarios que deban sumarse como si fueran 36 lecciones nuevas.

#### GENKI II — lecciones 13–23: situación, función y foco lingüístico

| Lección | Unidad/tema | Función, lenguaje y contenido relacionado |
|---|---|---|
| 13 | Buscar trabajo de medio tiempo | Expresar capacidad/incapacidad, dar varias razones, primeras impresiones y experiencia laboral; verbos potenciales, し y expresiones de apariencia/試す. Banco/cultura: calendario japonés. |
| 14 | San Valentín | Expresar deseos e incertidumbre, dar/recibir regalos y hablar de fechas especiales; ほしい, かもしれない, あげる/くれる/もらう y sugerencias. Contadores. |
| 15 | Viaje a Nagano | Hablar de planes e intenciones, preparar algo, describir personas/objetos con cláusulas; volitiva, ておく y modificación nominal. |
| 16 | Objetos perdidos | Describir lo perdido, pedir favores, disculparse y decir qué se espera; benefactivos てあげる/くれる/もらう, solicitud cortés y expresiones temporales. |
| 17 | Quejas y rumores | Informar lo oído, hipótesis y situaciones contrarias, comparar y quejarse; そうだ de oídas, って, たら, みたい y secuencias temporales. |
| 18 | Trabajo de medio tiempo de John | Describir estado/resultado, acciones simultáneas, arrepentimiento y cambio accidental; transitividad, てしまう, ながら y ばよかった. |
| 19 | Recibir al jefe | Mostrar respeto/agradecer, hablar con superiores, expresar alivio por algo realizado y aconsejar respetuosamente; verbos honoríficos, お～ください, はず. |
| 20 | Mary va de compras | Hablar con encargado, devolver/cambiar, hacer preparativos/planes, solicitar y expresarse con humildad; expresiones honoríficas y humildes y preguntas incrustadas. |
| 21 | Robo | Reportar un incidente y mala experiencia; comprobar preparativos y pedir que alguien haga algo; pasiva, てある, 間に y てほしい. Religión/costumbres japonesas. |
| 22 | Educación en Japón | Dar instrucciones, hablar de educación/opiniones y conseguir que alguien haga algo; causativa, causativa con benefactivos, imperativo, condición/concesión y comparaciones figuradas. |
| 23 | Despedida | Quejarse de una acción no deseada, fijar una resolución, recordar el pasado y cerrar una etapa; causativa-pasiva, ても, ことにする/している, まで y 方. Cultura popular. |

La progresión incluye informalidad, relato, hipótesis, benefactivos, honoríficos/humildes, pasiva/causativa y registro laboral. La sección Reading & Writing incorpora textos de géneros distintos (cartas, relatos, ensayos y anuncios) y kanji; la app oficial asociada a GENKI declara unos 317 kanji y alrededor de 1.100 palabras en sus materiales, pero esa cifra es propia de GENKI, no un estándar JLPT. ([sílabus GENKI](https://bookclub2.japantimes.co.jp/download/files/genki3/genki-3rd_syllabus_E.pdf); [materiales y app oficiales](https://genki3.japantimes.co.jp/en/intro/index.html))

#### Minna no Nihongo Elementary II — lecciones 26–50

| Lecciones | Temas de conversación y lecturas/tareas asociadas |
|---|---|
| 26–30 | Aprendizaje del japonés y entrevista a astronauta; escenario de ciudad/personaje; aviso de fiesta; terremoto y daños; describir la casa soñada. |
| 31–35 | Agenda y sueño futuro; consejo de viaje/horóscopo; leer inscripciones y explicar “ganbaru”; receta; proverbios y comparación cultural. |
| 36–40 | Transporte y su evolución; patrimonio/edificio histórico; personalidades distintas; kimono/vestimenta; Olimpiadas y crónica de incidente. |
| 41–45 | Folclore; invención de producto y planes de vida; diario/relaciones; discurso de boda y costumbres; respuesta a desastre y búsqueda de consejo. |
| 46–50 | Mala suerte/accidentes y coincidencias; maquillaje y brecha de género; educación extracurricular infantil; presentación formal de un conferencista; correo formal de agradecimiento. |

La fuente de 3A publica además un tema de conversación por lección y, desde la lección 19, una lectura con tarea relacionada. Por eso N4 no es solo una segunda vuelta de “más vocabulario”: aparece una transición hacia narrar, explicar, comparar culturas, escribir mensajes/textos y usar registros formales.

#### Por qué estos cinco perfiles N4 se parecen y dónde dejan de coincidir

Se repiten **descripciones personales, experiencias/salidas, comidas, compras/servicios, salud, relaciones, trabajo/estudio y planes**. Los cursos difieren en su cobertura explícita: Irodori hace muy visible trabajo cotidiano, comunidad, etiquetas y servicios; Marugoto dedica mayor espacio a Can-do socioculturales; GENKI lleva la gramática hacia informalidad, respeto y narración; Minna amplía con más lecturas contextualizadas y tareas de descripción. Esas diferencias son relevantes para decidir ponderaciones, pero las unidades no son del mismo tamaño ni duración, así que los porcentajes basados en presencia/ausencia de tema no deben confundirse con porcentaje de horas.

## 11. Desglose fino de contenidos por nivel: N3–N1

Este inventario completa las unidades N5/N4 de la sección 10. Se separan **tema** (de qué se habla) y **función/tarea** (qué hace el estudiante con el idioma). En intermedio y avanzado, las editoriales suelen organizar el curso por una combinación de ambos: por eso una unidad sobre tecnología puede entrenar causa, contraste, resumen y opinión, y no se reduce a memorizar vocabulario tecnológico.

La fuente primaria más detallada para comparar unidades es la serie *Manabou! Nihongo*: presenta 20 lecciones por volumen entre N5 y N2, objetivos funcionales, temas de lectura, gramática y tareas; los dos volúmenes avanzados para N1 contienen 15 lecciones cada uno. La editorial declara sus alineaciones N/CEFR y sus propios tiempos. Se registran como **datos publicados por el editor**, no como una norma del JLPT ni como un promedio mundial. QUARTET aporta las unidades temáticas N3/N2 más integradas; Irodori/Marugoto muestran la transición A2–B1; las universidades aportan competencias avanzadas, pero sus cursos individuales no son comparables a un libro completo.

### N3 — consolidar la vida cotidiana y empezar a conectar ideas

| Programa y alcance | Unidades/temas que se enseñan | Tareas y objetivos observados |
|---|---|---|
| **Irodori Pre-Intermediate A2/B1**, 18 lecciones, 9 bloques | Gustos/actividades; lugar donde vivir; comidas cotidianas; conocer personas; japonés y experiencia personal; qué hacer ante situaciones; relaciones; viajes; trabajar en Japón. | Comprender conversaciones más extensas; contar experiencias; intercambiar recomendaciones; buscar/interpretar información; expresar razones, preferencias, expectativas y planes con más detalle. Es un puente CEFR, no un curso etiquetado N3. |
| **Marugoto Pre-Intermediate A2/B1**, 9 temas | Mi tiempo libre; dónde vivir; comida diaria; conocer gente; idiomas/culturas; situaciones difíciles; relación con otras personas; viajes; vida laboral en Japón. | Can-do: relatar, explicar, interactuar y leer textos familiares con continuidad. La secuencia conserva las situaciones A2 pero aumenta duración, conexión y autonomía. |
| **QUARTET 1**, 6 lecciones; la editorial indica que el material es mayormente N3 | 1. Personas famosas y nuevas relaciones. 2. Correos, cartas y agradecimientos. 3. Disfrutar Japón, ciudad favorita y reunión con amistades. 4. Experiencias en el extranjero y cómo afrontar problemas. 5. Comida japonesa, recomendaciones y planes de fin de semana. 6. Opiniones sobre la sociedad japonesa y problemas de convivencia en residencia. | Cada unidad comparte un tema entre lectura, escritura, conversación y escucha; se practican resumen, nota/carta, recomendación, relato de experiencia y opinión. La editorial indica nivel principalmente N3 y trabajo equilibrado de las cuatro habilidades. |
| **Manabou! Nihongo, Vol. 3 N3**, 20 lecciones | La muestra de lecciones recorre: pedir por email/teléfono; pedir permiso dando motivo; agradecer; rechazar con tacto; organizar y explicar información; describir una situación; transmitir información oída; recomendar/invitar; sostener conversación; describir a una persona; entender avisos/plazos; expresar postura; valorar experiencias; aconsejar; comprender pronósticos; explicar cambios y secuencias; describir incidentes; reportar datos/resultados y proceso. | El eje explícito es funcional: solicitud, permiso, cortesía, reporte, recomendación, consejo, opinión y narración. Los textos incluyen encuesta, terremoto, experiencia en Japón, pronóstico, uso de internet y rehabilitación. La muestra consultada enseña lenguaje para actuar con autonomía; no se limita a un temario léxico N3. |
| **Dekiru Nihongo intermedio, primera mitad N3 aprox.** | La editorial organiza el libro por los temas comunes de la serie: encuentros, consumo, planes, lugar/comunidad, acontecimientos, salir/viajar, intercambio, sentimientos, ocio/lengua, viaje, estilo de vida, salud, tendencias, cultura y medios; las metas pasan de experiencias personales a relacionarse con la comunidad. | El libro intermedio abarca también N2 en su segunda mitad. El catálogo no permite separar de forma fiable lecciones N3 de N2, por lo que se usa como contraste cualitativo y **no entra como perfil independiente en el cálculo N3/N2**. |

**Mapa lección por lección de Manabou Vol. 3 (objetivos resumidos del texto):** 1) pedir por correo/teléfono; 2) pedir permiso explicando causa; 3) expresar agradecimiento; 4) rechazar de forma considerada y dar motivo; 5) ordenar información y explicarla (comparaciones geográficas); 6) explicar una condición o estado actual (daños de terremoto); 7) transmitir lo oído y explicar resultados de encuesta; 8) recomendar o invitar con contexto; 9) mantener una conversación natural sobre diferencias culturales; 10) describir a una persona; 11) comprender anuncios, requisitos y cierre de inscripciones; 12) fijar postura y expresar opinión; 13) evaluar el valor de una experiencia desde un punto de vista; 14) aconsejar de forma adecuada; 15) captar pronósticos, franjas temporales y riesgo; 16) contar experiencia y cambios; 17) narrar una situación/incidente como ocurrió; 18) explicar transformaciones a lo largo del tiempo con datos (uso de Internet); 19) comprender criterios y explicar cómo se clasifica según necesidad; 20) reportar que se completó un proceso/tarea (rehabilitación). Es un mapa de objetivos de la muestra de Vol. 3, no una lista universal de “gramática N3”.

**Perfil N3 recurrente:** situaciones familiares, relaciones con otras personas, viajes/vida en Japón y experiencias; el salto clave es lingüístico-discursivo: enlazar eventos, aportar razones, resumir información escuchada y sostener una opinión sencilla. QUARTET explicita el equilibrio de cuatro habilidades; Irodori/Marugoto hacen muy visible Can-do y uso cotidiano; Manabou explicita más la función comunicativa y la gramática de cada acto.

#### Irodori Pre-Intermediate — inventario de sus 18 lecciones

Irodori publica por actividad Can-do, palabras con kanji, notas gramaticales, escucha, habla, lectura y escritura. El curso tiene nueve temas, dos lecciones por tema; las primeras vueltas van de A2 hacia B1. La unidad no se reduce a “aprender la forma”: cada lección combina una tarea práctica y un texto/audio contextualizado. ([índice oficial completo](https://www.irodori.jpf.go.jp/assets/data/pre-intermediate/pdf/ZZ_contents_en.pdf))

| Lección | Tema y tareas concretas | Lenguaje/alfabetización que destaca el índice |
|---:|---|---|
| 1 | Gustos/aficiones: hablar de deportes, invitar o responder a una invitación y cancelar un plan dando la razón. | Recordar/confirmar un tema, explicar que algo quedó decidido y pedir algo a otra persona. Kanji de deporte, promesa, habilidad, ganar/perder e invitar. |
| 2 | Entretenimiento: reseñar manga, explicar qué gusta de una película/música/deporte y dar una opinión detallada. | Confirmar lo esperado, expresar impresión, citar coloquialmente y conectar argumentos. Lecturas de reseña y vocabulario de guion, personaje, actor y letra. |
| 3 | Mudanza: buscar datos en anuncios de vivienda, recomendar barrios con razones y pedir/aceptar/rechazar ayuda. | Condicional discursivo なら, sufijo ～っぽい y peticiones benefactivas ～てもらえたら. Kanji/vocabulario de alquiler, mudanza, electrodomésticos y zonas. |
| 4 | Problemas de vivienda: solicitar reparación, reclamar por ruido, responder a una queja y describir el entorno donde se vive. | Conjetura ～みたい, prefijos honoríficos お/ご, petición honorífica y pasiva de perjuicio. Incluye interacción de aclaración y estrategias para seguir hablando. |
| 5 | Comidas fuera de casa: pedir en tableta, recomendar un restaurante, escribir una publicación breve y entender platos regionales. | Comparación/similitud ～みたいな, nominalización de cualidades ～さ y estilo coloquial やつ. Léxico de pedidos, impuestos, porciones, fideos y cocinar. |
| 6 | Comidas diarias: elegir supermercado, entender un artículo sobre hábitos alimentarios y explicar dieta/nutrición cotidiana. | Preparación anticipada ～ておく, tendencia ～がち y búsqueda de acuerdo ～じゃないですか. Kanji de congelados, salud, nutrición, granja y condimentos. |
| 7 | Conocer personas: escuchar consejos para hacer amistades, pedir datos de un club y presentarse incluyendo aspiraciones. | Condición ～ば, cambio gradual ～ているうちに y esperanzas. Vocabulario de interés, compañeros, tablón, centro infantil y actividades comunitarias. |
| 8 | Primeras impresiones: iniciar conversación con alguien nuevo, responder a una interacción casual y leer consejos sobre comunicación. | Imperativo ～なさい, verbos respetuosos, causativa y formas de decir que algo no es necesario. Introduce registro según interlocutor. |
| 9 | Japonés y experiencia propia: contar metas/razones para estudiar, preguntar por dialectos y describir cómo cambió la vida al aprender. | ～間に, alternar registro cortés y llano, comienzo de acción ～はじめる y expresar esperanza. Leer señales en dialecto; estrategias de autocorrección oral. |
| 10 | Métodos de aprendizaje: comparar cursos/apps, hablar de métodos, crear perfil para intercambio lingüístico. | Frase que modifica un nombre, cierre nominal, énfasis de cantidad ～も y cambio que ha ido ocurriendo ～てくる. Aparecen portales, IA y tándem. |
| 11 | Problemas cotidianos/estafas: decidir si ignorar un correo, recuperar algo perdido, confirmar identidad y leer reglas para residentes. | Petición ～てほしい, estado reglamentario ～になっている, petición respetuosa y otro patrón honorífico; kanji de ley, cartera, infracción, tren y pagar. |
| 12 | Emergencias: ofrecer ayuda, pedir policía/ambulancia por teléfono y contar un incidente reciente. | Honoríficos, conjetura ～ようだ, expresar apariencia/sensación ～がる, causativa y decisión ～ことにする; vocabulario de emergencias, direcciones y alertas. |
| 13 | Celebraciones y novedades: felicitar por mensajería, comentar novedades y dar consejo sobre regalos; comprender discursos de boda. | Rumor/información indirecta ～らしい, intención ～ようと思う, sugerir opciones y benefactivos respetuosos. Incorpora cumpleaños, matrimonio, mascotas y eventos. |
| 14 | Relaciones: escuchar problemas, describir una amistad, consultar/dar consejo y leer publicaciones sobre relaciones. | “Desde el punto de vista de” ～にとって, rasgos de personalidad ～ところがある, contraste frustrante ～のに y hablar sobre un problema. |
| 15 | Viajes: entender videos y artículos de destinos; hablar en detalle de dónde se quiere ir y qué se quiere hacer. | Forma suspendida de descripción, N1 + partícula + の + N2, condición hipotética. Leer información geográfica/turística y saltar palabras desconocidas para inferir el sentido. |
| 16 | Experiencia de viaje: enviar mensaje desde el destino, solicitar cambios en alojamiento/comidas y contar retrasos/experiencias. | Peticiones con grados de cortesía, expresar precio/cantidad, verbos humildes y causativa-pasiva. Kanji de tren, avión, alojamiento, regalo, museo y cansancio. |
| 17 | Trabajo: dar instrucciones, leer reglamentos, hacer peticiones/quejas a superior y escribir sobre problemas laborales. | Llamadas formales, instrucciones escritas con forma verbal, petición indirecta ～ていただければ. Kanji de sueldo, ausencia, reunión, horas extra y tardanza. |
| 18 | Empleo: escuchar descripción de trabajos e informes, buscar condiciones en ofertas y hablar de capacidades en entrevista. | Estado anterior ～ていた, expectativa ～はず y expresiones respetuosas/humildes. Kanji de exportación, solicitud, reporte, esfuerzo y adecuación laboral. |

#### Marugoto Pre-Intermediate — inventario de sus nueve temas

El índice oficial permite concretar el resumen anterior: cada tema integra interacción oral con lectura o escritura breve. Esta lista describe los Can-do visibles, no una equivalencia oficial de cada unidad con una categoría JLPT. ([índice oficial de contenidos](https://marugoto.jpf.go.jp/en/assets/docs/about/pre_intermediate_contents_en.pdf))

| Tema | Contenido y tareas observables |
|---:|---|
| 1. Juegos deportivos | Invitar, rechazar o cancelar; animar a un equipo y conversar sobre un partido; leer un correo sobre una salida. |
| 2. Buscar vivienda | Explicar criterios de vivienda, describir el barrio y la ruta al trabajo, y leer por qué alguien eligió dónde vivir. |
| 3. Mi comida reconfortante | Hablar de alimentos y hábitos, opinar sobre comida extranjera y explicar preferencias. |
| 4. Visitar a alguien | Mostrar la casa, presentar a la familia, hablar de visitas y recuerdos, y escribir un agradecimiento. |
| 5. El gusto de aprender otros idiomas | Explicar métodos y motivos, hablar de lo agradable/difícil de aprender y leer experiencias de personas que estudian japonés fuera de Japón. |
| 6. Bodas y matrimonio | Hablar de acontecimientos vitales y relaciones sociales, comentar noticias, preparar un breve discurso de boda e investigar tendencias sobre matrimonio. |
| 7. Hablar de problemas personales | Escuchar preocupaciones y dar apoyo/consejo; aparecen salario, trabajo y relaciones interpersonales, además de reportar resultados de una encuesta. |
| 8. Problemas durante un viaje | Comprender anuncios de aeropuerto, explicar problemas, buscar objetos perdidos, pedir ayuda en una emergencia y contar experiencias de viaje. |
| 9. Buscar trabajo | Hablar de empresas, puestos y lugares de trabajo, describir una compañía y redactar/entender correos de búsqueda laboral. |

Esta muestra explica por qué llamar a todo “temas cotidianos” sería superficial: ya aquí aparecen alquiler, seguridad digital, leyes para residentes, uso de IA, emergencia, cultura de comidas, relaciones, hotel y trabajo. La dificultad aumenta de escuchar/leer instrucciones y mensajes breves a argumentar, quejarse, pedir cambios, comprender información y hablar con superiores. La informática aparece como **una situación de aprendizaje opcional** (IA, apps, portales), no desplaza el currículo común.

### N2 — ampliar dominios, registro y comprensión argumentativa

| Programa y alcance | Unidades/temas que se enseñan | Tareas y objetivos observados |
|---|---|---|
| **QUARTET 2**, 6 lecciones; la editorial indica que se centra en N2 | 7. Hallazgos interculturales y aprendizaje de experiencias. 8. Profesionalismo, entrevista, objetos importantes y tendencias de baños termales. 9. Amor en novelas/ensayos, reseñas, eventos y problemas sociales vinculados con mascotas. 10. Sociedad mediante datos, análisis, vida estudiantil y desigualdades. 11. Lo que se transmite más allá de las palabras, diferencias entre hablantes nativos, estilos de comunicación y juventud. 12. Cambios de perspectiva, ensayo breve, conexión social y trabajador deseable. | Leer textos de estilos distintos, escribir con estructura, discutir/relatar, escuchar y justificar interpretaciones; el orden puede adaptarse al interés del grupo. La editorial dice que Vol. 2 centra N2, sin declararlo una lista oficial del examen. |
| **Manabou! Nihongo, Vol. 4 N2**, 20 lecciones (21–40 en la serie continua) | El índice organiza las lecciones por metas gramaticales, no por temas. Los títulos de lectura visibles apuntan a: fútbol/juego infantil en Brasil; carrera y esfuerzo; nostalgia por la comida japonesa; ingresos/empleo; legislación sobre discapacidad y perros guía; pérdida de naturaleza; falsificaciones y consumo; tradición culinaria; acceso a información personal; anuncios de cine, emergencia y nacimiento. Para algunas lecciones el índice solo da una frase y no permite asignar un dominio temático con seguridad. | Las metas son funcionales/gramaticales: expresar sorpresa y decisión, negar, explicar causas, delimitar alcance, describir situaciones, aconsejar, afirmar y comparar. La muestra oficial disponible incluye el índice y una lección completa, no todos los textos; no se deben convertir ejemplos gramaticales aislados en temas del volumen. La codificación N2 usa solo los dominios explícitos: ocio, trabajo, comida, compras, naturaleza, cultura y sociedad. |

**Mapa lección por lección de Manabou Vol. 4 N2 (objetivos resumidos):** 21) expresar impresión, sorpresa o emoción; 22) explicar decisión y determinación; 23) expresar impulso, deseo o sentimiento difícil de contener; 24) localizar en la lectura la causa que explica un resultado; 25) expresar “no poder” de varias maneras; 26) precisar objeto, alcance y destinatario de una instrucción/argumento (incluye leyes y derechos); 27) describir el estado o curso intermedio de un acontecimiento; 28) explicar acciones simultáneas o que cambian una situación; 29) ordenar hechos y explicar secuencia/condición de compra; 30) comprender expresiones de momento, circunstancia y formalidad; 31) reconocer desde qué perspectiva se evalúa una situación; 32) hacer una negación parcial y proponer salida a un problema; 33) entender y emplear concesión/contraste; 34) formular hipótesis y sus consecuencias; 35) expresar posibilidad, riesgo y efectos imprevistos; 36) aconsejar, advertir y persuadir; 37) formular una afirmación categórica sustentándola; 38) ofrecer ejemplos y explicar con ellos; 39) explicar contraste entre dos cosas o posturas; 40) expresar límites y condiciones para que ocurra algo. Los temas de lectura concretan esos objetivos; los objetivos funcionales son el patrón más estable de las 20 lecciones.
| **TOBIRA: Intermediate Japanese I + II**, 15 lecciones, intermedio sin banda N3/N2 declarada | Geografía y clima; estilo de habla japonesa; tecnología/robots/IA; deportes; comida; religión y hábitos; cultura popular; artes tradicionales; educación; tiendas de conveniencia; historia; artesanía; naturaleza/haiku; política; problemas sociales del mundo/futuro. | Cada lección combina lectura, kanji/vocabulario, gramática, conversación y audio; la edición revisada mantiene los temas centrales, actualiza lecturas e incorpora más actividades/proyectos. Se registra como referencia intermedia transversal, no como perfil N2. ([índice TOBIRA I](https://www.9640.jp/BOOK_PDF/9784801110182.pdf); [publicación de TOBIRA II](https://tobiraweb.9640.jp/3400/)) |
| **Waseda CJL, niveles 5–6 (referencia institucional, no equivalencia JLPT exacta)** | Actualidad, sociedad y medio ambiente; trabajo y ámbitos académicos/profesionales; temas sociales; materias optativas de periódicos, cultura, conversación profesional, kanji y escritura. | En nivel 5 se sintetizan argumentos de distintas fuentes y se defiende una postura; en nivel 6 se escriben argumentos coherentes, se comparan soluciones y se entienden textos largos/actualidad. Waseda define nueve niveles propios con base CEFR/JF, no N2. |

**Perfil N2 recurrente:** ocio, trabajo, cultura y sociedad son las cuatro familias temáticas compartidas por estos dos perfiles. QUARTET explicita además relaciones, estudio y viajes; Manabou destaca comida, consumo y ambiente. En el eje separado de habilidades, ambos trabajan postura, razones, contraste, matices y síntesis. La unidad N2 no debería ser solo “más kanji y más vocabulario”: necesita lectura auténtica y producción organizada.

#### Temas intermedios de Dekiru y su progresión N3–N2

La editorial alinea el **intermedio inicial con N3** y el **intermedio final con N2** de manera orientativa, pero no divide sus 20 unidades por N. Estos son sus encabezados temáticos intermedios: 1) nuevos encuentros; 2) comidas agradables y compras inteligentes; 3) aprovechar el tiempo; 4) conocer el barrio y vivir en él; 5) ¡emergencia!; 6) abrir/desplegar el mapa; 7) intercambio entre generaciones; 8) transmitir sentimientos; 9) disfrutar el lenguaje; 10) viajar por Japón; 11) estilo de vida; 12) salud mental y física; 13) tendencias y conexiones; 14) choque cultural; 15) vivir en la sociedad de la información; 16) educación/vida escolar; 17) empleo; 18) ambiente; 19) ciencia; 20) riqueza y felicidad. Temas 1–15 vuelven con perspectiva más social en relación con principiante e inicial-intermedio; los cinco últimos amplían sociedad, empleo, ambiente, ciencia y bienestar.

Como el catálogo no asigna una unidad separada a cada banda N3/N2, no se cuenta Dekiru dos veces en la matriz de similitud. Su método inicia con una imagen/tema y lo que el alumno ya puede decir, escucha el diálogo completo antes de ver la forma, hace que pruebe el lenguaje meta en una situación, repite pequeños temas con forma nueva y cierra con una tarea integrada de hablar, leer, escuchar y escribir. También fomenta producir grupos de oraciones conectadas desde inicial, no esperar hasta intermedio para formar párrafos. En un programa escolar de dos años el catálogo estima 6 meses de nivel intermedio a ritmo estándar o 9 meses a ritmo lento; no publica una cantidad de horas que pueda compararse directamente con otros libros.

### N1 — lectura compleja, abstracción y juicio sobre fuentes

| Programa y alcance | Unidades/temas que se enseñan | Tareas y objetivos observados |
|---|---|---|
| **Manabou! Nihongo, Vol. 5 N1 avanzado**, 15 lecciones | Salud e higiene; envejecimiento/baja natalidad; comunicación; costumbres; vida universitaria; seguridad social; jóvenes; empleo; voluntariado; ciudad/campo; alimentación; vida social japonesa; ambiente; educación/investigación; cooperación internacional. | Textos largos, interpretación de datos/gráficos, discusión, escucha, vocabulario temático, lectura y escritura. La editorial prevé alrededor de 12 horas por lección avanzada y 200 horas por volumen. |
| **Manabou! Nihongo, Vol. 6 N1 avanzado**, 15 lecciones (lecciones 16–30) | Geografía y husos horarios; familia/soltería; sociedad de la información; sumo/cultura japonesa; salud pública y falta de médicos; delitos/estafas; tecnología/robots; literatura moderna; pena de muerte; primeras impresiones/relaciones; política/elecciones; sentido de vida; bioética/clonación; economía/mercado financiero; globalización/multiculturalidad. | Leer textos densos y debatir temas abstractos o públicos; interpretar estadísticas; sostener una postura; usar gramática avanzada, escucha, presentación y escritura. La editorial declara que Vol. 5 + 6 cubren su curso N1; su equivalencia es propia. |
| **Waseda CJL, niveles 6–8**, estándar institucional de tareas, no curso único | Nivel 6: actualidad social/ambiental y contextos sociales, académicos y laborales. Nivel 7: asuntos generales abstractos y complejos, incluida la actitud implícita del hablante. Nivel 8: campos diversos, significado implícito y materiales mediáticos no estándar. Cursos temáticos disponibles incluyen actualidad, prensa, ciencia/cultura/sociedad, escritura de investigación, presentaciones y kanji avanzado. | Leer críticamente, integrar datos y opiniones de fuentes, resumir, debatir, entrevistar, presentar y escribir de acuerdo con género/audiencia. Los niveles son propios de Waseda y no deben traducirse a N1 automáticamente. |
| **Chuo University, Japanese Reading 1a**, 2026, curso universitario de lectura | 1) orientación; 2) noticia: hechos/opiniones; 3) editorial: tesis y evidencia; 4–5) lectura media/larga; 6) Ko Saka'i, revisar lo que se considera “sentido común”; 7) Kenya Hara, riqueza de no poseer; 8) Shinichi Fukuoka, metáfora y ejemplos; 9) Kaoru Takeuchi, números primos; 10) pseudociencia; 11) perspectivas sobre Japón y expresión abstracta; 12) “recuperación” del japonés; 13) artículos científicos; 14) repaso. | Leer en voz alta; comprobar vocabulario, expresiones, gramática y kanji; organizar comprensión en hojas de trabajo; distinguir tesis/evidencia, resumir y expresar opinión breve. Usa textos con vocabulario N1 cuando corresponde; no es un currículo N1 integral. |
| **University of Tokyo Engineering, Advanced 1 Reading/Writing**, 2026, ingreso N1-equivalente/B2+ | Artículos periodísticos, ensayos, novelas, textos académicos y artículos de investigación. Nueve lecciones con lectura y tareas sucesivas; no publica un tema distinto para cada lección en el índice. | Analizar tesis, evidencia, ejemplos, contraargumentos y progresión lógica; resumir; escribir una opinión lógica basada en la lectura; fortalecer lectura crítica. Evaluación: exámenes, pruebas, tareas de lectura/escritura y actividades de aula. Es un módulo de lectura/escritura, no curso integral. |
| **Hosei University, JLPT N1 Practice**, 2026, preparación de lectura | 1) estructura de opciones, palabras clave y contraste; 2) paráfrasis y lectura larga; 3) metáfora y tesis; 4) preguntas presentadas dentro del texto e integración; 5) referentes/demostrativos e información buscada; 6) quién hace qué; 7) significado de fragmento subrayado; 8) repaso y autoevaluación; 9) parcial y razones; 10) función de los ejemplos; 11) palabras clave y comprensión global usando kanji, katakana y símbolos; 12) información en anuncios, avisos e instrucciones; 13) información parcial en tablas y listas; 14) examen final y reflexión. | Enseña estrategia de lectura más que dominio temático. Incluye escucha breve en cada clase, cuestionario de kanji, lectura oral, gráficos de progreso y tarea sobre actualidad, historia, geografía y conocimiento general de Japón. La guía fija 2 h/semana para preparación y repaso, además de hábito de leer 20 min/día. Es preparación de examen, no currículo comunicativo N1. |
| **University of Tokyo Komaba, Advanced Academic Reading/Writing**, 2026, curso avanzado sin equivalencia JLPT declarada | Lectura de comentario/ensayo de alta abstracción y textos de nivel de ingreso universitario; escritura de informe y artículo: estilo, estructura, problema/objetivo, definición/clasificación/listas, gráficos, análisis de causa, citas, consecuencias, conclusión y resumen. | Preparar lectura, responder preguntas, analizar estructura/tesis, resumir y discutir; redactar atendiendo al lector y al género académico. Sirve para documentar el itinerario académico que algunas instituciones añaden después del japonés avanzado, pero se excluye de la banda N1 y del cálculo Jaccard. |

**Perfil N1 recurrente:** salud pública, sociedad, cultura, educación/ciencia, trabajo, ambiente, política/economía y tecnología aparecen en programas avanzados, pero cada libro selecciona campos diferentes. La coincidencia más sólida está en operaciones intelectuales: entender textos largos, inferir lo implícito, evaluar argumentos, relacionar datos con una postura y expresar una posición matizada. Aquí sí se justifica que la especialización (incluida informática) aparezca como **itinerario optativo adicional**, nunca sustituyendo el núcleo común.

**Convergencia institucional N1 observada en 2026:** las unidades universitarias revisadas coinciden más en las operaciones que en el asunto de lectura: separar hechos de opiniones, encontrar tesis/evidencia/razones, reconstruir argumentos, localizar información en formatos no lineales, resumir y redactar una posición. Chuo elige ensayos culturales/científicos; Hosei enseña estrategias de examen y complementa con conocimiento general de Japón; UTokyo trabaja géneros académicos, periodísticos y literarios. Hosei presenta esa información contextual como apoyo pedagógico del curso; el JLPT aclara oficialmente que ninguna pregunta requiere conocimiento previo de cultura japonesa y que todas pueden responderse sin él. Por alcance, estos sílabos enriquecen la evidencia de tareas avanzadas, pero **no se insertan en la matriz de similitud temática** como cursos completos. ([JLPT: preguntas de conocimiento cultural](https://www.jlpt.jp/e/faq/index.html))

**Secuencia temática completa Manabou N1:** Vol. 5 (lecciones 1–15): 1) salud/higiene; 2) envejecimiento y baja natalidad; 3) comunicación; 4) costumbres y tradiciones; 5) vida universitaria; 6) seguridad social; 7) juventud; 8) empleo; 9) voluntariado; 10) ciudad y campo; 11) problemas de alimentación; 12) vida social japonesa; 13) ambiente; 14) educación e investigación; 15) cooperación internacional. Vol. 6 (lecciones 16–30): 16) geografía/husos horarios; 17) familia y soltería; 18) sociedad de la información; 19) sumo/cultura; 20) salud pública; 21) estafas y crimen; 22) robots/tecnología; 23) literatura moderna; 24) pena de muerte y ley; 25) primeras impresiones/relaciones; 26) política y elecciones; 27) sentido de vida; 28) bioética/clonación; 29) economía/mercados; 30) globalización y multiculturalidad. La numeración del Vol. 6 continúa la del Vol. 5.

## 12. Similitud por nivel: qué cifra usar y con qué límites

La cifra de la sección 2 —**N5 85 %, N4 94 %, N3 75 %, N2 40 %, N1 25 %**— es el promedio Jaccard de perfiles codificados en 15 familias temáticas; la dimensión argumentativa se excluye y se presenta aparte. N5/N4 comparan Irodori, Marugoto, GENKI, Minna y Dekiru; N3 compara Irodori Pre-Intermediate, Marugoto Pre-Intermediate, QUARTET 1 y Manabou Vol. 3; N2 compara QUARTET 2 y Manabou Vol. 4; N1 compara Manabou Vol. 5–6, Waseda CJL niveles 6–8 y el curso de lectura de Chuo. TOBIRA se conserva como referencia intermedia, pero no se asigna a N2 ni N3. La auditoría ajustó N1: [el índice de Manabou Vol. 6](https://manabonihongo.jp/wp-content/uploads/2026/05/030892ce513660d3f96338f022a24594.pdf) sí nombra familia/soltería y sociedad de la información/robots; [los estándares Waseda](https://www.waseda.jp/inst/cjl/en/about/education/standards/) incluyen asuntos sociales y ambientales, pero no nombran tecnología, cultura o educación como temas de unidad; y [el programa de lectura de Chuo](https://syllabus.chuo-u.ac.jp/syllabus/detail/?free_word=%E6%97%A5%E6%9C%AC%E8%AA%9E&id=9799) trata asuntos científicos sin declarar un tema de tecnología o educación. Por criterio, no se infiere un tema desde el contexto universitario ni se convierte “ciencia” automáticamente en “tecnología”. Los datos N1 tienen limitación de alcance.

Para priorizar contenido, la tabla siguiente resume qué se repite de forma visible dentro de cada banda y presenta los porcentajes Jaccard ya definidos, no otro indicador distinto. Se comparan libros completos en N5–N4 y N3–N2; N1 tiene una serie completa, un estándar institucional y una asignatura de lectura, por lo que su cifra es menos comparable. “Presencia” significa que la familia aparece explícitamente en una unidad o Can-do; no pondera horas.

| Banda | Núcleo que aparece en la mayoría del corpus | Recurrencia observable | Por qué coincide / por qué varía |
|---|---|---:|---|
| **N5** | Presentación/personas, ocio, rutina/tiempo, comida, compras, lugares/transporte, eventos y relaciones básicas. | **85 %** de similitud media Jaccard (10 parejas; 75–100 %). | Es un núcleo de vida inmediata: las cinco series lo cubren; las diferencias son vivienda, salud, estudio y alfabetización explícita. |
| **N4** | Planes y experiencias; salud, viajes, compras/servicios, vivienda/comunidad, trabajo/estudio, relaciones. | **94 %** (10 parejas; 86–100 %). | Sigue el mismo universo de N5 con más detalle, narración, causas y autonomía. Cambia el material de lectura y la visibilidad de las tareas. |
| **N3** | Vivienda/comunidad, experiencias interculturales, vida/estudio/trabajo en Japón, relaciones; pedir/explicar/recomendar/aconsejar/opinar y narrar. | **75 %** (6 parejas; 57–93 %). | Irodori, Marugoto y QUARTET se agrupan por vida diaria; Manabou da más peso a funciones discursivas y añade sociedad/tecnología. Irodori incluye supermercados/compra de verduras y emergencias médicas, por eso compras y salud aparecen en tres perfiles N3. |
| **N2** | Sociedad/comunicación, trabajo, cultura; comparación, evaluación de razones, postura y registro. | **40 %** (1 pareja). | QUARTET 2 y Manabou 4 comparten ocio, trabajo, cultura y sociedad; divergen en relaciones/estudio/viajes frente a comida/compras/ambiente. La argumentación aparece en el eje de habilidades. Una sola pareja no permite medir variación entre programas. TOBIRA aporta contraste intermedio, no una observación N2 asignable. |
| **N1** | Los asuntos públicos son el único tema explícito común en los tres perfiles comparados. En la serie Manabou se añaden salud pública, envejecimiento, empleo, ambiente, educación/investigación, tecnología, literatura, ley, política, economía, bioética y globalización; Waseda explicita sociedad/ambiente/trabajo y Chuo ofrece lectura cultural y científica. | **25 %** (3 parejas; 20–30 %; corpus desigual). | La serie integral Manabou y las dos fuentes universitarias tratan campos concretos diferentes. Las tres coinciden en analizar argumentos, pero esa habilidad no entra como tema en la similitud. |

**Advertencia de precisión:** los porcentajes Jaccard son una medida de similitud entre perfiles resumidos, no el porcentaje de temario igual. Las 15 familias son una taxonomía macro y ocultan diferencias entre unidades; Huang (2024) propone 20 categorías y una clasificación de subtemas más fina. El promedio de N1 es especialmente débil porque compara una serie completa, estándares por competencias y un curso de lectura. La matriz detallada de unidades de las secciones 10–11 conserva evidencia para recalcular una taxonomía fina al decidir la ponderación; no se deben mezclar horas, unidades y perfiles parciales.

#### Valores Jaccard de cada pareja incluida

Estos son los valores antes de promediar, redondeados a una decimal. Así se puede comprobar qué perfiles empujan la similitud hacia arriba o hacia abajo. Los códigos P–Tech son las familias temáticas de la matriz de la sección 2; A es una dimensión discursiva y no participa en estos Jaccard.

| Nivel | Pareja de perfiles | Jaccard |
|---|---|---:|
| N5 | Irodori–Marugoto; Irodori–GENKI; Irodori–Minna; Irodori–Dekiru | 100,0 %; 83,3 %; 100,0 %; 75,0 % |
| N5 | Marugoto–GENKI; Marugoto–Minna; Marugoto–Dekiru; GENKI–Minna; GENKI–Dekiru; Minna–Dekiru | 83,3 %; 100,0 %; 75,0 %; 83,3 %; 75,0 %; 75,0 % |
| N4 | Irodori–Marugoto; Irodori–GENKI; Irodori–Minna; Irodori–Dekiru | 92,9 %; 92,9 %; 100,0 %; 100,0 % |
| N4 | Marugoto–GENKI; Marugoto–Minna; Marugoto–Dekiru; GENKI–Minna; GENKI–Dekiru; Minna–Dekiru | 85,7 %; 92,9 %; 92,9 %; 92,9 %; 92,9 %; 100,0 % |
| N3 | Irodori–Marugoto; Irodori–QUARTET; Irodori–Manabou | 92,9 %; 78,6 %; 66,7 % |
| N3 | Marugoto–QUARTET; Marugoto–Manabou; QUARTET–Manabou | 84,6 %; 71,4 %; 57,1 % |
| N2 | QUARTET–Manabou | 40,0 % |
| N1 | Manabou–Waseda; Manabou–Chuo; Waseda–Chuo | 30,0 %; 20,0 %; 25,0 % |

Los porcentajes se obtienen con intersección/unión de las **15 familias temáticas** marcadas para cada perfil; el promedio de cada banda produce 85,0 %, 94,3 %, 75,2 %, 40,0 % y 25,0 %, presentados como 85 %, 94 %, 75 %, 40 % y 25 %. La dimensión A fue eliminada del cálculo y se conserva como habilidad transversal. El promedio simple entre bandas es 63,9 % y el de las 30 parejas es 78,6 %; ambos mezclan bandas con tamaños y calidades de muestra diferentes, por lo que no deben interpretarse como un índice mundial. N2 tiene una sola pareja; N1 tiene tres perfiles de alcance desigual.

#### Qué familias aparecen en más programas de cada N

Esta matriz responde una pregunta distinta y más directamente útil para asignar prioridad: **en cuántos perfiles de la banda aparece explícitamente cada familia**. Cada celda es número de perfiles/total y porcentaje. Se usa la misma codificación que para Jaccard, por eso los valores son recalculables desde la matriz anterior. La categoría es amplia: por ejemplo, “sociedad/actualidad” no indica qué problema social ni cuántas lecciones ocupa.

| Familia temática | N5 (5 programas) | N4 (5) | N3 (4) | N2 (2 declarados; TOBIRA excluido) | N1 (3; corpus desigual) |
|---|---:|---:|---:|---:|---:|
| Identidad, personas y familia | 5/5 · **100 %** | 5/5 · **100 %** | 4/4 · **100 %** | 0/2 · 0 % | 1/3 · **33 %** |
| Hogar y comunidad | 4/5 · **80 %** | 5/5 · **100 %** | 3/4 · **75 %** | 0/2 · 0 % | 1/3 · 33 % |
| Ocio y entretenimiento | 5/5 · **100 %** | 5/5 · **100 %** | 3/4 · **75 %** | 2/2 · **100 %** | 0/3 · 0 % |
| Vida diaria | 5/5 · **100 %** | 5/5 · **100 %** | 4/4 · **100 %** | 0/2 · 0 % | 0/3 · 0 % |
| Trabajo y carrera | 4/5 · **80 %** | 5/5 · **100 %** | 4/4 · **100 %** | 2/2 · **100 %** | 2/3 · **67 %** |
| Viajes y transporte | 5/5 · **100 %** | 5/5 · **100 %** | 4/4 · **100 %** | 1/2 · **50 %** | 0/3 · 0 % |
| Salud | 2/5 · **40 %** | 5/5 · **100 %** | 3/4 · **75 %** | 0/2 · 0 % | 1/3 · 33 % |
| Compras y servicios | 5/5 · **100 %** | 5/5 · **100 %** | 1/4 · **25 %** | 1/2 · **50 %** | 0/3 · 0 % |
| Comida | 5/5 · **100 %** | 5/5 · **100 %** | 3/4 · **75 %** | 1/2 · **50 %** | 0/3 · 0 % |
| Naturaleza y ambiente | 0/5 · 0 % | 4/5 · **80 %** | 3/4 · **75 %** | 1/2 · **50 %** | 2/3 · **67 %** |
| Relaciones interpersonales | 5/5 · **100 %** | 5/5 · **100 %** | 4/4 · **100 %** | 1/2 · **50 %** | 1/3 · 33 % |
| Educación y estudio | 4/5 · **80 %** | 5/5 · **100 %** | 4/4 · **100 %** | 1/2 · **50 %** | 1/3 · **33 %** |
| Lengua y cultura | 5/5 · **100 %** | 5/5 · **100 %** | 4/4 · **100 %** | 2/2 · **100 %** | 2/3 · **67 %** |
| Sociedad y actualidad | 0/5 · 0 % | 4/5 · **80 %** | 4/4 · **100 %** | 2/2 · **100 %** | 3/3 · **100 %** |
| Tecnología | 0/5 · 0 % | 0/5 · 0 % | 1/4 · 25 % | 0/2 · 0 % | 1/3 · 33 % |

**Habilidad transversal fuera de la similitud temática:** análisis, argumentación y discurso académico aparecen en 1/4 perfiles N3, 2/2 N2 y 3/3 N1; en N5/N4 no se marcaron. Se registran en un eje independiente porque el contenido puede argumentar sobre cualquiera de las 15 familias. En el corpus de temas, ocio aparece en todos los perfiles N5/N4 y vida cotidiana, relaciones y actividades comunicativas forman el núcleo; en N3 crecen los contenidos de sociedad. En N1, sociedad aparece en los tres perfiles, pero tecnología solo en Manabou y ambiente en Manabou/Waseda. Educación se registra solo cuando el tema o descriptor nombra ese dominio; no se cuenta por el hecho de que el curso se dicte en una universidad. Un 0 % significa que los materiales consultados no lo destacaron explícitamente, no que ningún docente lo enseñe. El recuento no mide profundidad ni tiempo dedicado.

## 13. Qué queda claramente delimitado para el currículo

- **N5:** construir el kit de supervivencia comunicativa; kana y primeros kanji van en paralelo a palabras y tareas desde el inicio.
- **N4:** ampliar la vida cotidiana y convertir intercambios cortos en narraciones y explicaciones conectadas; lectura sencilla de mensajes, avisos y relatos.
- **N3:** conservar esos temas, pero añadir continuidad discursiva: contar, solicitar, justificar, aconsejar, recomendar, resumir y expresar postura.
- **N2:** ampliar los dominios y trabajar lectura crítica, comparación de perspectivas, formalidad, resumen y argumento.
- **N1:** enseñar comprensión profunda de textos complejos y campos abstractos; inferencia, evaluación de evidencia, matiz, discusión y escritura según propósito.
- **En todos los niveles:** los kanji no terminan; primero se reconocen y asocian a palabras frecuentes, después se leen en textos y compuestos cada vez menos previsibles. Kana deja de ser contenido principal cuando ya son automáticos, pero se siguen usando. Ninguna fuente revisada justifica enseñar los temas como “N5 solamente” para luego abandonarlos: los temas regresan con funciones y dificultad mayores.

Este mapa describe el contenido observable en programas consultados y deja abierta la siguiente decisión del proyecto: qué peso dar a cada tema, tarea, vocabulario y sistema de escritura. No se asignan todavía porcentajes de horas ni cantidad normativa de kanji por N.

### Qué distingue cada N: contenido nuevo y contenido que continúa

Los N sirven como **bandas de dificultad y objetivos de dominio**, no como cajas donde un asunto aparece una sola vez. No se encuentra evidencia para decir, por ejemplo, que viajar “pertenece a N5”, que sociedad “solo se ve en N2”, o que los kanji dejan de enseñarse al acabar N3. En los currículos consultados se repiten los dominios y aumentan la autonomía, el registro y la complejidad de procesamiento.

| Nivel | Qué suele incorporarse o cambiar en esa banda | Qué no se abandona |
|---|---|---|
| **N5** | Hiragana y katakana funcionales; primeras estructuras, frases y vocabulario de alta frecuencia; presentarse, preguntar/responder, hablar de rutina, hora, lugares, comida, compras y gustos; reconocer kanji elementales en palabras y frases con apoyo. | La lectura y escritura comienzan desde aquí, pero el objetivo es comunicar y reconocer formas frecuentes, no dominar de golpe todos los usos de cada kanji. |
| **N4** | Se amplían las formas para enlazar ideas: narrar experiencias breves, explicar razones, expresar capacidad/deseo, pedir permiso, dar instrucciones y hablar de planes; más vocabulario cotidiano y textos conectados sencillos. Se extiende el reconocimiento de kanji/compuestos dentro de mensajes, relatos y avisos. | Los temas de N5 vuelven con más detalle. Kana dejan de ser objeto central una vez automatizados; siguen presentes como sistema de lectura y escritura. |
| **N3** | Banda puente: el alumno sostiene intercambios más largos, justifica, aconseja, recomienda, resume y expresa una postura sencilla; lee textos familiares conectados e identifica relaciones entre ideas. Los kanji se procesan cada vez más dentro de palabras y contexto, no como signos aislados. | Vida diaria, estudio, trabajo, relaciones, viajes y cultura siguen apareciendo. Lo nuevo es la continuidad discursiva, el contexto y la comprensión menos dependiente de traducción frase por frase. |
| **N2** | Comprende lenguaje en una gama amplia, incluyendo temas cotidianos, medios y contextos laborales; compara perspectivas, identifica argumentos y matices, resume y adapta el registro. Se consolidan lecturas más densas, vocabulario abstracto y compuestos frecuentes. | Los temas anteriores no se retiran: el mismo viaje, trabajo, relación o servicio puede servir para interpretar un aviso formal, una noticia, una entrevista o una opinión. La lectura de kanji continúa con vocabulario menos familiar. |
| **N1** | Lectura y escucha avanzada de textos extensos o implícitos; distingue intención, postura, evidencia, reservas y relaciones lógicas; produce explicaciones, síntesis y textos argumentados. Las rutas universitarias añaden análisis de prensa, literatura, informes y vocabulario especializado según el campo. | Kanji y vocabulario siguen creciendo y se especializan; no se espera “terminar los kanji” antes de N1. Las situaciones comunes también pueden reaparecer, ahora con registros, inferencias y matices avanzados. |

La progresión está respaldada por la descripción oficial del JLPT: N3 se define como puente; N2 amplía la comprensión a una gama extensa de situaciones, incluidos periódicos, noticias y negocios; la descripción de N1 se centra en comprender japonés usado en una amplia variedad de situaciones. Los programas institucionales hacen más visible cómo se enseña esa transición: Aizu alterna escucha, lectura y vocabulario/gramática para preparar N3→N2; Nagoya vincula contenidos N2 con análisis de textos expositivos, resumen, informes y presentación; cursos de nivel equivalente a N1 en UTokyo/Kansai añaden lectura crítica y síntesis. ([JLPT: descriptores oficiales N1–N5](https://www.jlpt.jp/sp/e/about/levelsummary.html); [Aizu 2026](https://web-ext.u-aizu.ac.jp/official/curriculum/syllabus/2026_1_E_005.html); [Nagoya 2026](https://syllabus.adm.nagoya-u.ac.jp/data/2026/00_2026_W13000063612.html); [UTokyo Advanced-1](https://www.jlcse.t.u-tokyo.ac.jp/en/course/course-29-en/); [Kansai University](https://syllabus3.jm.kansai-u.ac.jp/syllabus/search/ref/0/3/37/033797.html))

**Consecuencia para la planificación:** separar el curso en N ayuda a ordenar prerrequisitos y dar metas verificables; separar los temas como si fueran exclusivos de un N sería artificial. Conviene diseñar espirales: un dominio reaparece con vocabulario, gramática, textos, registro y tareas cada vez más exigentes. El N indica el nivel de desempeño esperado para esa vuelta, no el único momento en que se puede enseñar el tema.

## 14. Progresión transversal: gramática, vocabulario, kanji y habilidades

Los temarios temáticos de las secciones anteriores no bastan para construir un curso completo: cada banda también aumenta lo que el estudiante puede hacer con las formas lingüísticas y con textos. El JLPT no publica listas oficiales de gramática, palabras o kanji por N; la tabla sintetiza los patrones que aparecen en los programas consultados. No debe convertirse en una lista cerrada o conteo oficial.

| Nivel aproximado | Gramática y funciones que predominan en los cursos observados | Vocabulario y lectura | Escritura/kanji y escucha/habla |
|---|---|---|---|
| **N5** | Orden básico de oración; partículas frecuentes; identidad, ubicación, existencia, posesión, números/hora; adjetivos; presente/pasado y afirmación/negación; preguntas, invitaciones y pedidos sencillos. | Palabras de alta frecuencia para persona, familia, objetos, lugares, tiempo, rutina, comida, compras, aula y aficiones. Lectura de frases, menús, horarios, formularios y diálogos cortos con apoyo. | Aprender hiragana/katakana y escribir datos, palabras y mensajes muy simples. Iniciar kanji dentro de vocabulario frecuente. Escuchar intercambios cortos y claros; responder con fórmulas practicadas. |
| **N4** | Flexión y combinación de formas: forma て, permiso/prohibición, razón, experiencia, capacidad/deseo, intención, condición, explicación, comparación, dar/recibir y primeros registros respetuosos según el libro. | Ampliar comida, salud, servicios, viajes, estudio/trabajo y experiencias. Leer relatos cortos, avisos, mensajes, instrucciones y textos sobre vida cotidiana con más conectores. | Kana deben ser automáticos. Aumenta reconocimiento de kanji y compuestos en frases; las series varían en práctica manuscrita. Contar una experiencia breve, describir y explicar causas; comprender conversación cotidiana lenta. |
| **N3** | Enlazar oraciones y manejar causas, contraste, concesión, condición, transmisión de lo oído, consejo, recomendación, solicitud, cortesía y narración. Se enfatiza escoger forma según relación y contexto, no solo recordar la conjugación. | Vocabulario para vida cotidiana amplia, relaciones, trabajo/estudio y temas culturales/sociales conocidos. Leer textos conectados, anuncios, pequeñas noticias, encuestas, experiencias y opiniones; identificar idea principal y relación entre datos. | Leer kanji dentro de palabras y textos, inferir por contexto, reconocer diferencias de registro. Escribir correo/carta, relato, recomendación y párrafo/opinión sencilla; sostener diálogo con continuidad. |
| **N2** | Matices de postura, posibilidad, obligación, inferencia, negación parcial, concesión, contraste, énfasis, restricción y estilo formal escrito/oral. Distinguir qué afirma el autor, qué presupone y con qué grado de certeza. | Vocabulario más amplio y menos predecible sobre sociedad, cultura, empleo, educación, leyes y asuntos públicos; añadir tecnología si el itinerario lo requiere, pues no fue compartida en los dos perfiles N2 codificados. Leer argumentos, columnas, informes, entrevistas y textos de distintas formas; localizar evidencia y resumir. | Consolidar lectura rápida de kanji y compuestos. Escribir ensayos/reportes estructurados, justificar una postura, comparar opciones y presentar/discutir con registro adecuado. |
| **N1** | Matiz semántico fino, estructuras formales y retóricas, expresiones idiomáticas, colocaciones, elipsis, registros especializados y relaciones lógicas implícitas. Prioridad a interpretación y selección contextual, no a “más conjugaciones” aisladas. | Léxico abstracto y por campos; conceptos de sociedad, ciencia, política, economía, cultura, ambiente y especialidad individual. Leer textos extensos y densos, detectar tesis, reservas, presuposiciones, ironía y sentido implícito. | Kanji siguen creciendo por compuestos y vocabulario técnico; lectura crítica supera la copia de trazos. Producir análisis, debate, exposición y textos largos adaptados a propósito/audiencia. El módulo técnico puede sumarse aquí sin desplazar los temas comunes. |

**Fundamento:** GENKI publica una secuencia de 23 lecciones con objetivos gramaticales y lectura/escritura; Minna publica patrones por lección y, por separado, temas de conversación/lectura/tareas; Manabou separa objetivos funcionales por unidad; QUARTET interrelaciona las cuatro destrezas mediante un mismo tema; las universidades consultadas dividen cursos avanzados en lectura, escritura, conversación, escucha y kanji/vocabulario. La convergencia es clara en la dirección de la progresión, pero no en el orden exacto ni en una cantidad universal de palabras/kanji. ([GENKI: syllabus oficial](https://bookclub2.japantimes.co.jp/download/files/genki3/genki-3rd_syllabus_E.pdf); [Minna: syllabus oficial de Elementary I](https://www.3anet.co.jp/np/secure/0-0001-03-240000/0-0001-03-240000-1.pdf); [Minna: temas de conversación, lecturas y tareas](https://www.3anet.co.jp/np/en/resrcs/140000/); [QUARTET: integración de las cuatro habilidades](https://quartet.japantimes.co.jp/en/about/); [JLPT: ausencia de lista exhaustiva prescrita](https://www.jlpt.jp/e/faq/index.html))

### Contraste adicional: preparación específica para el JLPT

Se añadieron como **contraste de habilidades y formatos**, no como currículas temáticas integrales. Un libro de preparación enseña a resolver lectura, gramática, kanji o escucha bajo las condiciones del examen; no necesariamente cubre con igual peso conversación espontánea, escritura libre, interacción ni todas las situaciones cotidianas.

| Banda | Organización observada | Contenidos y operaciones explícitos | Uso en la comparación |
|---|---|---|---|
| **N5** | *Nihongo So-matome* concentra kanji, vocabulario, gramática, lectura y escucha en un volumen. | Reconocer kanji/palabras en contexto, construir frases básicas, leer unidades cortas y comprender escucha elemental. La editorial anuncia un plan de ocho semanas, repaso semanal, traducciones y audio. | Contrasta alfabetización y entrenamiento básico; se excluye del Jaccard de temas porque no publica un temario comparable a un curso integral. |
| **N4** | La serie organiza kanji/palabras por un lado y gramática/lectura/escucha por otro. | Consolidar reconocimiento de kanji y vocabulario y aplicarlos en oraciones, textos familiares y comprensión auditiva. | Cotejo de organización por destreza; no agrega un perfil temático independiente. |
| **N3** | *So-matome* dispone títulos separados por vocabulario, kanji, gramática, lectura y escucha. | Aplicar técnicas por tipo de texto y recuperar información; el repertorio lingüístico ya se estudia en módulos propios. | Apoya la transición de curso integrado a entrenamiento de destrezas. No informa por sí solo qué temas cotidianos debe enseñar un curso N3. |
| **N2** | La misma división aparece en *So-matome* y *Shin Kanzen Master*. | En lectura, *Shin Kanzen Master N2* enseña contraste, paráfrasis, metáfora, pregunta retórica y comprensión global; trabaja anuncios, folletos, revistas informativas y documentos de negocios. Publica 33 ejemplos, 70 prácticas y un simulacro. | Confirma ampliación de géneros y lectura funcional/profesional, coherente con N2. No es un plan completo de conversación o temas. |
| **N1** | La preparación sigue segmentada por destreza; kanji se enseña como uso léxico y comprensión avanzada, no solo como trazado. | *Shin Kanzen Master N1 Kanji* cubre 677 caracteres seleccionados por el editor, su lectura/uso y retos para inferir kanji desconocidos integrados con lectura. *So-matome N1 Reading* practica búsqueda de información, comprensión y técnicas para textos argumentativos. | Confirma que kanji sigue aumentando y se vincula con lectura. La cifra 677 corresponde a ese libro, no a una cantidad exigida oficialmente por el JLPT. |

La editorial ASK describe *So-matome* como una serie de preparación de más de 1,2 millones de ejemplares y comunica que revisó sus títulos N1–N3 entre 2022 y 2025. 3A Network explicita las estrategias y géneros de lectura N2. Estos materiales quedan fuera del cálculo temático para no mezclar cuadernos de una destreza con currículas comunicativas completas. ([catálogo oficial So-matome](https://ask-books.com/somatome); [So-matome N1 Reading](https://ask-books.com/book-details/?slug=9784866396071); [Shin Kanzen Master N2 Reading](https://www.3anet.co.jp/np/books/3612/); [Shin Kanzen Master N1 Kanji](https://www.3anet.co.jp/np/books/3620/))

### Qué examina el JLPT por nivel y cómo se amplía la escucha

El cuaderno oficial de práctica contiene preguntas de ediciones reales posteriores a la revisión de 2010 y cubre todos los niveles. Permite contrastar los descriptores con las operaciones que realmente aparecen en el examen. No convierte los temas de una pregunta en un temario curricular, pero sí indica qué tareas de comprensión deben entrenarse para prepararlo.

| Nivel | Secciones del examen | Tipos de escucha que aparecen en el material oficial | Implicación curricular |
|---|---|---|---|
| **N5** | Vocabulario; gramática/lectura; escucha. | Comprender una tarea, captar un punto concreto, interpretar una expresión dicha y responder rápido. | Frases cortas, situaciones previsibles y dato explícito; el alumno necesita oír y elegir/contestar, además de leer kana y kanji básicos. |
| **N4** | Vocabulario; gramática/lectura; escucha. | Comprender una tarea, captar un punto, interpretar expresiones y responder rápido. | Se conserva el mismo repertorio de tipos de pregunta que en N5; suben la cantidad de información, el vocabulario y la comprensión de situaciones cotidianas. |
| **N3** | Vocabulario; gramática/lectura; escucha. | Añade comprensión de resumen a tarea, punto, expresión y respuesta rápida. | El alumno debe conectar más partes del discurso y conservar la idea global, además de identificar un dato local. |
| **N2** | Vocabulario/gramática/lectura en una sección; escucha en otra. | Tarea, punto, resumen, respuesta rápida e integración de información; no hay una categoría separada de expresión dicha. | La prueba demanda integrar señales y entender intercambios a mayor velocidad, junto a lectura de formatos variados. |
| **N1** | Vocabulario/gramática/lectura en una sección; escucha en otra. | La misma familia avanzada de tareas que en N2: tarea, punto, resumen, respuesta rápida e integración. | No aparece un tipo de tarea de escucha enteramente nuevo frente a N2; crecen densidad, abstracción, variedad de situaciones y matiz. |

La guía oficial presenta los tipos de escucha por pregunta: **task-based comprehension, point comprehension, summary comprehension, utterance expressions, quick response** e **integrated comprehension**. N5/N4 incluyen cuatro de ellos, N3 incorpora resumen, y N2/N1 incorporan integración en vez de la categoría independiente de expresiones dichas. El JLPT evalúa conocimiento lingüístico, lectura y escucha; para un curso completo hay que enseñar también conversación e interacción, que no se puntúan directamente en el examen. ([cuaderno oficial de práctica JLPT y tipos de escucha](https://www.jlpt.jp/e/samples/sampleindex.html); [FAQ oficial sobre habilidades/listas](https://www.jlpt.jp/e/faq/index.html))

### Fuentes añadidas para el inventario detallado

- [Marugoto — tabla oficial de temas Starter a Intermediate 1 (PDF)](https://marugoto.jpf.go.jp/en/assets/docs/teacher/feature/topic_sheet.pdf)
- [Marugoto — contenidos Intermediate 1 B1 por lección (PDF)](https://marugoto.jpf.go.jp/en/assets/docs/about/intermediate1_contents_en.pdf)
- [Irodori Pre-Intermediate — índice por temas/lecciones (PDF)](https://www.irodori.jpf.go.jp/assets/data/pre-intermediate/pdf/ZZ_contents_en.pdf)
- [Marugoto Elementary 1 A2 — vocabulario, kanji, lectura y escritura por lección (PDF)](https://marugoto.jpf.go.jp/en/assets/docs/about/elementary1_competences_contents_en.pdf)
- [Marugoto Elementary 2 A2 — vocabulario, kanji, lectura y escritura por lección (PDF)](https://marugoto.jpf.go.jp/en/assets/docs/about/elementary2_competences_contents_en.pdf)
- [Marugoto Elementary 2 A2 — objetivos comunicativos y tareas por lección (PDF)](https://marugoto.jpf.go.jp/en/assets/docs/about/elementary2_activities_contents_en.pdf)
- [3A Network — temas de conversación, lecturas y tareas de las 50 lecciones de Minna 3.ª edición (página de recurso y descarga)](https://www.3anet.co.jp/np/en/resrcs/140000/)
- [QUARTET — lecciones, nivel orientativo, cuatro destrezas y contenido](https://quartet.japantimes.co.jp/en/about/)
- [TOBIRA — contenidos del libro intermedio](https://tobiraweb.9640.jp/introduction/book01/)
- [TOBIRA I (2025) — índice oficial y tópicos de las lecciones 1–8](https://www.9640.jp/BOOK_PDF/9784801110182.pdf)
- [TOBIRA II — publicación oficial de la edición revisada (10 de septiembre de 2026)](https://tobiraweb.9640.jp/3400/)
- [TOBIRA II — actividades adicionales de las lecciones 11–15](https://tobiraweb.9640.jp/tobira-intermediate/plus-activity2/)
- [TOBIRA — nota editorial sobre la división/revisión y continuidad de contenidos](https://tobiraweb.9640.jp/2758/)
- [Dekiru Nihongo — catálogo de temas, niveles, enfoque espiral y horas estimadas (PDF)](https://www.dekirunihongo.jp/wp-content/uploads/2025/04/%E4%BD%BF%E3%81%A3%E3%81%A6%E3%81%BF%E3%82%88%E3%81%86%EF%BC%81%E3%81%A7%E3%81%8D%E3%82%8B%E6%97%A5%E6%9C%AC%E8%AA%9E%E3%80%90%E7%AC%AC2%E7%89%88%E3%80%91_%E8%A6%8B%E9%96%8B%E3%81%8D%E3%83%9A%E3%83%BC%E3%82%B8-1.pdf)
- [Dekiru Nihongo — explicación editorial de la estructura Beginner/Pre-Intermediate](https://www.dekirunihongo.jp/?page_id=500)
- [Manabou! Nihongo — Vol. 3, curso N3](https://manabonihongo.jp/manabonihongo/beginner-intermediate/)
- [Manabou! Nihongo — Vol. 4, curso N2](https://manabonihongo.jp/manabonihongo/intermediate/)
- [Manabou! Nihongo — Vol. 5/6, curso N1](https://manabonihongo.jp/manabonihongo/advanced/)
- [Manabou! Nihongo Vol. 3 N3 — muestra del libro (PDF)](https://manabonihongo.jp/wp-content/uploads/2026/05/28712975305211ccb0def0f4491627d0.pdf)
- [Manabou! Nihongo Vol. 4 N2 — muestra del libro (PDF)](https://manabonihongo.jp/wp-content/uploads/2026/05/1b0f61b3a0dab637048c6b2e0a2131bb.pdf)
- [Manabou! Nihongo Vol. 5 N1 — muestra del libro (PDF)](https://manabonihongo.jp/wp-content/uploads/2026/05/19983eb924132dfa434804f46f325703.pdf)
- [Manabou! Nihongo Vol. 6 N1 — guía/índice del libro (PDF)](https://manabonihongo.jp/wp-content/uploads/2026/05/030892ce513660d3f96338f022a24594.pdf)
- [ASK Publishing — catálogo oficial de Nihongo So-matome N1–N5 y volúmenes por destreza](https://ask-books.com/somatome)
- [ASK Publishing — Nihongo So-matome N1 Reading: secuencia y habilidades lectoras](https://ask-books.com/book-details/?slug=9784866396071)
- [3A Network — Shin Kanzen Master N2 Reading: estrategias y géneros documentales](https://www.3anet.co.jp/np/books/3612/)
- [3A Network — Shin Kanzen Master N1 Kanji: 677 caracteres, uso e inferencia](https://www.3anet.co.jp/np/books/3620/)
- [JLPT — cuadernos oficiales de práctica, secciones por nivel y tipos de tarea de escucha](https://www.jlpt.jp/e/samples/sampleindex.html)
- [University of Tokyo Engineering — Advanced 1 Reading/Writing, sílabo 2026 S1S2](https://www.jlcse.t.u-tokyo.ac.jp/wp-content/uploads/2026/03/%E4%B8%8A%E7%B4%9A1-%E8%AA%AD%E8%A7%A3%E3%83%BB%E6%96%87%E7%AB%A0.pdf)
- [Hosei University — JLPT N1 Practice, sílabo 2026 con unidades semanales](https://syllabus.hosei.ac.jp/web/preview.php?gakubueng=JEC&nendo=2026&no_id=2616489&radd=&t_mode=sp)
- [University of Tokyo Komaba — cursos de japonés académico avanzado, sílabo 2026](https://www.globalkomaba.c.u-tokyo.ac.jp/news/albums/abm.php?d=1324&f=abm00003585.pdf&n=2026S_%E6%97%A5%E6%9C%AC%E8%AA%9E%E8%A3%9C%E8%AC%9B%E5%BA%83%E5%A0%B1%E7%94%A8%E3%82%B7%E3%83%A9%E3%83%8F%E3%82%99%E3%82%B9.pdf)
- [Waseda CJL — currículo integral y asignaturas temáticas](https://www.waseda.jp/inst/cjl/en/about/education/curriculum/)
- [Waseda CJL — estándares de logro propios, niveles 0–8](https://www.waseda.jp/inst/cjl/en/about/education/standards/)
- [Chuo University — syllabus Japanese Reading 1a](https://syllabus.chuo-u.ac.jp/syllabus/detail/?free_word=%E6%97%A5%E6%9C%AC%E8%AA%9E&id=9799)

## 16. Revisión del público objetivo: extranjeros que necesitan vida diaria, trabajo y comunicación

### Filtro aplicado

Esta revisión prioriza materiales hechos para aprendices no nativos cuya meta es usar japonés en la vida diaria y/o el trabajo. Se toman como referencias principales el estándar JF y el curso *Irodori* de la Japan Foundation, *Marugoto*, *Minna no Nihongo Chukyu* y los materiales laborales *Japanese for Work* de JICE. Se excluyen de la conclusión principal los cursos para hablantes nativos, las asignaturas universitarias de lectura especializada y los materiales que solo preparan una destreza o el examen. Los libros de preparación JLPT se consideran evidencia de habilidades de comprensión, no por sí solos un currículo comunicativo.

La Japan Foundation define expresamente *Irodori* y JF Can-do for Life in Japan para personas extranjeras no nativas que necesitan vivir y trabajar en Japón; sus materiales cubren A1, A2 y A2/B1. *Marugoto* se dirige a aprendices internacionales y organiza el curso por tareas comunicativas reales. *Japanese for Work* añade tareas laborales que pueden estudiarse desde nivel inicial y cubre comunicación y costumbres de trabajo aplicables a distintos sectores. *Minna no Nihongo Chukyu* presenta sus dos volúmenes como transición de principiante a intermedio y como desarrollo práctico de hablar, escuchar, leer y escribir. ([JF: programas para trabajadores extranjeros](https://www.jpf.go.jp/e/project/japanese/ssw/); [Irodori](https://www.irodori.jpf.go.jp/en/about.html); [Marugoto](https://marugoto.jpf.go.jp/en/about/series/); [JICE: Japanese for Work](https://www.jice.org/en/activities/integration-japanese/japanese-text.html); [3A Network: Minna no Nihongo Chukyu](https://www.3anet.co.jp/en/catalogue/2020.pdf))

### Qué cambia al usar ese filtro

1. **N5 y N4 se mantienen como vida cotidiana básica y ampliada.** La muestra elemental dirigida a aprendices extranjeros ya encaja con el propósito. *Marugoto* empieza por intercambios sencillos e información personal, familia, empleo y ciudad; después expande tareas como organizar viajes. *Irodori* incorpora desde temprano tareas y situaciones reales de vida y trabajo en Japón. La decisión anterior de incluir el conjunto cotidiano común en ambos niveles sigue siendo adecuada.
2. **N3 sigue siendo un puente, pero no exige pasar a temas especializados.** Se conserva vida diaria, comunidad, estudio y trabajo; la progresión consiste en mantener conversaciones coherentes, explicar razones, narrar, recomendar y leer textos conectados. *Marugoto* B1 propone conversaciones detalladas, buscar información en Internet, publicar en redes y comprender noticias recientes; esos ejemplos no convierten tecnología o actualidad en un temario obligatorio para todos.
3. **N2 y N1 cambian más en la interpretación que en el tema.** El JLPT describe N2 como comprensión de japonés en vida cotidiana y otros contextos; N1 amplía a variedad de situaciones, textos lógicos/abstractos, editoriales, críticas, noticias y conferencias. No prescribe un inventario temático fijo. Para un curso cuyo usuario quiere desenvolverse en Japón, trabajo, servicios, relaciones, vivienda y vida cotidiana deben continuar; aumentan extensión, velocidad, formalidad, inferencia, matiz y complejidad de lectura/escucha.
4. **Las cifras de similitud N2/N1 anteriores no deben usarse como consenso de este público.** La matriz anterior mezcla corpus con propósitos distintos y muestras desiguales, en especial cursos universitarios de lectura y material de preparación de examen. Tras restringir el público, no hay suficiente cantidad de currículos completos y comparables asignados explícitamente a N2 y N1 para calcular un nuevo porcentaje defendible. Por tanto, no se reemplazan por otro promedio inventado.
5. **El JLPT no basta para definir el curso comunicativo.** Sus descriptores oficiales son de lectura y escucha, junto con conocimiento lingüístico; el examen no mide directamente conversación ni escritura. La app debe enseñar producción e interacción porque son parte de la meta del usuario, aunque no sean secciones puntuadas del examen. ([JLPT: niveles N1–N5](https://www.jlpt.jp/sp/e/about/levelsummary.html); [JLPT: FAQ sobre conversación y composición](https://www.jlpt.jp/e/faq/index.html))

### Propuesta revisada por nivel para este público

| Nivel | Núcleo apropiado para extranjeros con metas de vida y trabajo | Progresión que distingue el nivel | Lo que no hace falta imponer como temario general |
|---|---|---|---|
| **N5** | Presentarse; dar datos personales; familia, empleo y ciudad; horarios y rutinas; lugares; comida; compras; intercambios breves en clase, tienda, estación o restaurante. | Comprender y responder con expresiones frecuentes en situaciones predecibles, a ritmo lento y con apoyo. | Temas abstractos, noticias o terminología profesional. |
| **N4** | Los mismos ámbitos con más tareas: planes y experiencias, vivienda, salud, servicios, viajes, relaciones, escuela y trabajo básico; pedir ayuda, seguir instrucciones y escribir mensajes cortos. | Conectar frases, narrar algo sencillo, dar razones y resolver más tareas familiares con menos guion. | Abrir una unidad especializada para cada profesión; los fundamentos laborales pueden ser comunes. |
| **N3** | Vida comunitaria, trámites y servicios, estudio, empleo y comunicación con colegas; problemas cotidianos; cultura y actualidad cercana. | Conversaciones más largas, explicación, consejo, recomendación, opinión sencilla; captar idea principal y resumen en textos breves o noticias. | Hacer de informática, economía o política campos obligatorios; pueden servir como contextos o módulos optativos. |
| **N2** | Las situaciones conocidas continúan, ahora con noticias, procedimientos, atención al cliente, correos, reuniones, normas y coordinación laboral general. | Comprender lenguaje casi natural, textos informativos y opiniones; comparar razones, resumir, inferir y usar registros más formales. | Un temario fijo de carrera/sector para todo estudiante. Enseñar cortesía laboral general y ofrecer vocabulario sectorial aparte. |
| **N1** | Vida pública, medios, relaciones y comunicación profesional; los ámbitos cotidianos siguen disponibles como escenarios, no desaparecen. | Comprender matices, implicaciones, argumentos y textos complejos/abstractos; seguir conversaciones, noticias o exposiciones a velocidad natural; adaptar registro con precisión. | Exigir literatura, política, ciencia o informática como especialidades universales. Se ofrecen según intereses u objetivos. |

**Recomendación de arquitectura:** mantener una columna vertebral compartida de vida cotidiana y comunicación; añadir una ruta laboral general (tareas, correos, llamadas, reuniones y etiqueta); y permitir módulos optativos por sector —incluida informática—. En N2/N1 se amplía la complejidad de esas mismas interacciones antes de reemplazarlas por dominios especializados. *Marugoto* B1 confirma esta progresión de tareas auténticas y necesidades variadas; JICE muestra que el japonés laboral se puede organizar como una ruta orientada a tareas, separada por objetivos de trabajo. ([Marugoto B1](https://marugoto.jpf.go.jp/en/teacher/feature/); [JICE](https://www.jice.org/en/activities/integration-japanese/japanese-text.html))

## 17. Ampliación curricular 2.0: estructura, tareas y evaluación

**Consulta:** 11 de octubre de 2026. **Resultado:** actualización del [documento canónico](./temario-oficial-japones.md), con [desarrollo de N5–N4](./desarrollo-n5-n4.md) y [desarrollo de N3–N1](./desarrollo-n3-n1.md). Cada anexo enlaza sus fuentes y distingue decisiones propias de evidencia publicada.

### Método de esta revisión

Se contrastan tres clases de referencia, sin tratarlas como intercambiables:

1. **Marcos y estructura curricular:** MCER, JF Standard, Plan curricular del Cervantes y temario Goethe A1. Se observan dimensiones del aprendizaje, relación entre tareas y recursos, y evaluación.
2. **Cursos y materiales japoneses:** Irodori, Marugoto, GENKI, Minna no Nihongo, QUARTET, TOBIRA y materiales laborales de JICE. Se consultan índices, descripciones editoriales y muestras accesibles; no se afirma haber revisado íntegramente todos sus volúmenes.
3. **Alcance del examen:** descriptores, FAQ, referencia CEFR y muestras oficiales del JLPT. Se utilizan para distinguir comprensión examinada de competencias comunicativas que el proyecto añade.

La investigación y redacción se dividieron entre niveles iniciales y superiores, seguidas de revisión cruzada de secuencia, ejemplos japoneses y separación de destrezas. No se realizó un estudio experimental, una revisión sistemática exhaustiva ni una estimación estadística nueva. El resultado es una síntesis curricular razonada, pendiente de validación docente y pilotaje.

### Contraste entre idiomas: estructura transferible

| Fuente primaria consultada | Evidencia observada | Decisión para el proyecto |
|---|---|---|
| [Cervantes: plan general de la obra](https://cvc.cervantes.es/ensenanza/biblioteca_ele/plan_curricular/plan.htm) | Distingue recursos lingüísticos, funciones, pragmática, géneros, cultura y procedimientos de aprendizaje. | Hacer visibles esas dimensiones dentro de las unidades; no convertir el curso en una lista temática. |
| [Goethe: Deutsch Online A1, índice de 18 capítulos](https://lernen.goethe.de/deutschonline/A1/PDF/DE/deutschonline_Ihr_Kurs_im_U%CC%88berblick.pdf) | Relaciona acciones, temas/textos, vocabulario y gramática; incluye focos de pronunciación. Desde las secuencias iniciales aparecen chat, datos personales y trabajo. | Introducir comunicación digital y laboral elemental desde N5, junto con recursos y pronunciación para cada tarea. |
| [JF Standard: guía de uso, capítulo 2](https://www.jfstandard.jpf.go.jp/pdf/web_whole_en.pdf) | Plantea diseño de objetivos, contenidos y evaluación relacionados; utiliza portafolio. | Vincular cada objetivo a una evidencia y conservar actuaciones, productos y reflexión. |
| [MCER Companion Volume 2020](https://rm.coe.int/common-european-framework-of-reference-for-languages-learning-teaching/16809ea0d4) | Incluye mediación, interacción digital y escalas de competencia fonológica. | Incorporar recorridos transversales, sin equiparar automáticamente bandas JLPT con niveles integrales MCER. |

La coincidencia observada es estructural. No demuestra que todos los idiomas deban enseñar los mismos temas en el mismo orden, utilizar las mismas horas o desarrollar al mismo tiempo lectura y conversación. Los recursos concretos y sus prerrequisitos se adaptan al japonés y a las metas del público.

### Evidencia y decisiones por banda

| Banda del proyecto | Referencias y contraste verificable | Aplicación editorial |
|---|---|---|
| **N5** | [Irodori Starter, índice](https://www.irodori.jpf.go.jp/assets/data/starter/pdf/X_contents_en.pdf) y [Marugoto Starter, contenidos lingüísticos](https://marugoto.jpf.go.jp/en/assets/docs/about/starter_competences_contents_en.pdf) organizan acciones cotidianas y sus recursos. [GENKI](https://genki3.japantimes.co.jp/en/intro/index.html) aporta contraste estructural y de alfabetización. | Mantener identidad, rutinas, vivienda, comida, compras, movilidad y ocio; añadir tareas digitales, reparación y comunicación laboral elemental, con apoyos definidos. |
| **N4** | [Irodori Elementary 1](https://www.irodori.jpf.go.jp/en/elementary01/pdf.html), [Elementary 2, índice](https://www.irodori.jpf.go.jp/assets/data/elementary02/pdf/Z_contents_en.pdf) y [Marugoto A2](https://marugoto.jpf.go.jp/en/assets/docs/about/elementary1_competences_contents_en.pdf) amplían situaciones y recursos. [Minna: escenas, lectura y tareas](https://www.3anet.co.jp/np/en/resrcs/140000/) permite contrastar otra organización. | Ampliar narración, planes, problemas, salud, relaciones, instrucciones y trabajo; ordenar explícitamente recursos que las unidades recuperarán. |
| **N3** | [Marugoto A2/B1, índice](https://marugoto.jpf.go.jp/en/assets/docs/about/pre_intermediate_contents_en.pdf), [Marugoto B1, índice con estrategias y recursos](https://marugoto.jpf.go.jp/en/assets/docs/about/intermediate1_contents_en.pdf), [QUARTET 1](https://quartet.japantimes.co.jp/en/about/) y [Minna Chukyu I](https://www.3anet.co.jp/np/books/2800/) muestran transición hacia discurso conectado e integración de habilidades. | Mantener escenarios generales y aumentar explicación, intercambio, resumen y autonomía; no exigir especialización. |
| **N2** | [QUARTET 2](https://quartet.japantimes.co.jp/en/about/), [TOBIRA intermedio](https://tobiraweb.9640.jp/tobira-intermediate/) y [descriptores JLPT](https://www.jlpt.jp/sp/e/about/levelsummary.html) permiten contrastar amplitud, géneros y comprensión. El examen no define un curso productivo. | Aumentar diversidad de fuentes, registro, comparación de argumentos, negociación y documentos cotidianos/laborales. |
| **N1** | [Descriptores JLPT N1](https://www.jlpt.jp/sp/e/about/levelsummary.html) explicitan complejidad lógica/abstracción, intención y escucha natural; [Manabou avanzado](https://manabonihongo.jp/manabonihongo/advanced/) ofrece un contraste editorial avanzado cuya selección no es norma general. Las fuentes concretas adicionales están en el anexo. | Elevar precisión, inferencia, matiz y adaptación de público; mantener escenarios comunes. La expresión y mediación son metas añadidas del proyecto, no competencias certificadas por el JLPT. |

En la referencia oficial CEFR, la puntuación determina la banda informativa dentro de varios niveles JLPT, y la información solo se refiere a las competencias examinadas. Por ello, este currículo no usa un aprobado N como prueba de habla, escritura o interacción. ([JLPT: referencia CEFR y su alcance](https://www.jlpt.jp/e/about/cefr_reference.html))

### Cambios que se derivan de la comparación

- Se mantienen ocho unidades situacionales por nivel, desarrolladas con objetivos, recursos, textos, pronunciación, pragmática, tareas y repaso. La cifra ocho es editorial, no requisito de las fuentes.
- Se añade evaluación por destreza y por condiciones de apoyo, con evidencia de transferencia. El texto o la selección múltiple no acreditan producción oral.
- Se inicia comunicación digital, laboral elemental y transmisión de información desde el nivel inicial; se amplían gradualmente.
- N1.7 pasa a «Explicar y mediar entre públicos». Las especialidades quedan fuera del núcleo y se abren por prerrequisitos.
- La ruta JLPT se separa de los objetivos comunicativos y puede usar [muestras y cuadernos oficiales](https://www.jlpt.jp/e/samples/sampleindex.html).

### Límites y siguiente validación

No se deduce que una forma gramatical pertenezca oficialmente a un N porque aparezca en un libro. Las listas de recursos son selecciones iniciales y no inventarios exhaustivos. No se infiere consenso por repetir varias publicaciones de una misma familia editorial. La evidencia avanzada es heterogénea: se utiliza para justificar operaciones y géneros, no para presentar como universal un listado de temas N1.

La ampliación define el currículo, no un curso ya producido o validado. Antes de convertir cada unidad en lecciones, se completará el repertorio concreto de palabras/formas y se revisarán los ejemplos japoneses. Después se producirán muestras originales, audios y ejercicios, y se comprobarán comprensión, carga y resultados con estudiantes. La prioridad de producción es N5 y la validación de la estructura antes de escalar los materiales a todos los niveles.
