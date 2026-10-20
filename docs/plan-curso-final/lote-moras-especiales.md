# F.07: moras especiales y contrastes escritos

2026-10-17, America/Lima. **Integrado y comprobado como alcance escrito parcial, con límites de QA explícitos.**
Lote siguiente a [N5 nominal](lote-n5-nominal.md), dentro de la
[goal global](goal-global.md) y [cola priorizada](cola-global.md).
Un escritor exclusivo de código/datos/scripts; investigación léxica de solo lectura;
coordinador mantiene documentación y comprobará integración/navegador.

## Alcance editorial y decisión propuesta

F.07.1 sokuon っ/ッ; F.07.2 combinaciones k/s/t/p; F.07.3 cantidad vocálica
hiragana; F.07.4 prolongación ー katakana; F.07.5 nasal ん/ン;
F.07.6 contraste de cantidad; F.07.7 secuencias y segmentación por moras.
Siete partes con ID/editorial/enlace explícitos. La evidencia escrita de regla,
decodificación y aplicación no verifica realización fonética, escucha ni habla.
Mantener alcance parcial y pendientes donde el editorial los requiere.

Propuesta de autoría: reutilizar respuesta breve conceptual/lectura/producción
controlada y repasos comunes. No añadir motor por bloque, generar audio/portadas,
ni acreditar recuerdo ortográfico por copiar romaji convertido. Ejemplos léxicos
requieren entrada/sentido/contexto comprobados; secuencias no léxicas se rotulan.
No todas las grafías ei/ou son una regla universal de pronunciación: delimitar
los ejemplos, distinguir ortografía de realización y conservar excepciones.

## Fuentes primarias contrastadas

Consulta coordinador 2026-10-17; paráfrasis propia, sin copiar medios/textos.
Las fuentes no aprueban el contenido español/japonés de Shirube.

| Fuente | Hecho y alcance |
|---|---|
| [TUFS, Mora Obstruent](https://www.coelang.tufs.ac.jp/ja/en/pmod/practical/02-01-01.php), explicación | っ representa una mora; cierre ante p/t/k y prolongación consonántica ante s. No posee vocal fija propia. Texto escrito puede recuperar esta regla; no evalúa ejecución. |
| [TUFS, Long Vowels](https://www.coelang.tufs.ac.jp/ja/en/pmod/practical/02-02-01.php), explicación | Vocal larga de dos moras; ー katakana y patrones hiragana aa/ii/uu, e+i/e+e, o+u/o+o. No deducir toda pronunciación de secuencia gráfica sin contexto léxico. |
| [TUFS, Mora Nasal 1](https://www.coelang.tufs.ac.jp/ja/en/pmod/practical/02-03-01.php), explicación | ん dura una mora y su realización se adapta al siguiente sonido. Ejemplos みんな, げんき, さんま; segmentación さ・ん・ま. No reemplazar análisis acústico por respuesta escrita. |

Fuentes léxicas, objetivos observables, requisitos, archivos, conteos y
comprobaciones se registrarán al integrar; la investigación todavía está en curso.
No hay revisión humana, evidencia de pronunciación ni publicación.


## Contraste léxico del coordinador

2026-10-17: PDFs oficiales descargados en `/tmp/shirube-f07-sources`, extracción
`pdftotext -layout` y revisión visual de p.3 del índice Elementary 1. Referencias
físicas del PDF, no número de capítulo:

| Fuente | Entradas y alcance confirmado |
|---|---|
| [Marugoto Starter Rikai, índice por aparición](https://marugoto.jpf.go.jp/assets/docs/download/starter_c/MarugotoStarterCompetencesVocabularyIndex2_EN.pdf), 2023-02-20 | P.1: ざっし revista, てんぷら tempura, ほん libro, コーヒー café; p.3: おにいさん hermano mayor de otra persona; p.5: がっこう escuela y しんぶん periódico. Forma/sentido documental, sin estimar frecuencia. |
| [Marugoto Elementary 1 Katsudoo, índice](https://marugoto.jpf.go.jp/assets/docs/download/elementary1_a/MarugotoElementary1ActivitiesVocabularyIndex_EN.pdf), 2024-07-17 | P.3: おばさん tía de otra persona, おばあさん abuela de otra persona; p.4: きって sello postal y きっぷ billete; p.5: こうこう escuela secundaria superior. Contexto familiar distingue el par; no se presenta como equivalencia general fuera de contexto. |

La investigación inicial atribuyó おにいさん a p.2 y ambos miembros del par a
Wordbook p.17. El contraste corrigió p.3 y usó el índice Elementary 1 para ambos;
la extracción del Wordbook p.17 no contiene おばさん. No se conservan atribuciones
incorrectas como evidencia. きて se descarta del contraste aislado por ambigüedad
verbal; no se enseña conjugación implícita en un lote de cantidad.
Candidatos no equivalen a ítems integrados: el implementador seleccionará y
reutilizará IDs canónicos; no se cuenta cobertura antes de verificarlos.


## Revisión técnica durante autoría (aún no cierre)

El coordinador rechazó el primer esqueleto de siete preguntas porque no enseñaba
ni evaluaba segmentación ni contrastes suficientes. La ampliación añade lexemas
con fuente, objetivos atómicos, ejemplos segmentados y respuesta breve kana
compartida. Se corrigieron arrays de respuestas anidados e idioma/sistema
inconsistentes; esta revisión no acredita revisión lingüística humana.

Revisión independiente de solo lectura detectó un fallo de contrato: el
conversor puede guardar `pendingLatin` en respuesta breve kana, pero
`decodeSession` solo lo admitía en `writing`. Se requiere reparar desde
`responseSpec` y comprobar sesión/checkpoints/recarga antes del cierre. Ese
buffer propio no equivale a composición nativa ni a prueba de IME físico.


## Implementación integrada y alcance escrito

Fuente editable `src/course/f07-batch.json`; `buildF07Batch(canonicalItems)`
resuelve apoyos por ID y usa `adaptCourseBatch`. Enseñanza en `f07-teaching.ts`,
proyecciones generadas por `generate-teaching-runtime`. Siete unidades/partes
parciales y siete lecciones; 23 ítems catalogados (12 palabras/11 patrones),
26 objetivos con recuperación escrita independiente y 52 tareas derivadas de
repaso. Siete planes/siete pasos/32 ejemplos nuevos. No se evalúa como léxico
independiente el mero hecho de mostrar significados en ejemplos.

Los modelos muestran segmentación por `TeachingExample.segments`: き・っ・て,
が・っ・こ・う, コ・ー・ヒ・ー, ほ・ん, お・ば・あ・さ・ん y しゃ・し・ん, entre otros.
Se explica tamaño de つ/っ, cierre/prolongación, grafías de vocales largas,
ー, nasal y agrupación yōon. El alcance escrito no certifica pronunciación.

La respuesta breve común admite `ja/hiragana` y `ja/katakana` además de los
sistemas previos; `responseLanguageTag` y el renderer etiquetan campo/feedback
según contrato, sin inferir idioma desde la clase de tarea. Segmentación y
conteos son preguntas distintas. Variantes declaradas conservan idioma/sistema;
no se aceptan segmentos omitidos ni un yōon dividido artificialmente.

`decodeSession` permite buffer del conversor cuando el sistema de respuesta es
kana; la validación se aplica también a checkpoints mediante el decodificador
común. No cambia v1 ni reescribe registros. La prueba oficial de actividades
reproduce conversión parcial, pausa, decodificación y finalización. No es IME
físico comprobado. El prefijo96 se conserva; nuevas lecciones/bancos se anexan.

`pattern.f07.long-e-o` permanece catalogado sin lección/objetivo tras la división
en dos reglas atómicas: no se cuenta como implementado. Limpieza aditiva pendiente
en el siguiente cambio de catálogo, sin repetir builds solo por esa eliminación.

## Conteos y comprobaciones al congelar código

[Conteo y núcleo independiente](../../output/playwright/f07/coverage.json),
[script reproducible](../../output/playwright/f07/verify-kernel.mjs): 216 ítems
(150 kana/49 palabras/17 patrones), 296 objetivos, 1093 tareas (488 curriculares,
13 repasos legacy/592 derivados), 110 lecciones (65 curriculares/45 repasos),
42 unidades/46 partes y 447 aristas. Enseñanza: 65 planes/79 pasos/176 ejemplos,
327 referencias de introducción para 296 objetivos únicos.

35 IDs editoriales con lecciones efectivas: 33 de Fundamentos/dos N5; ocho
implementados en alcance y 27 parciales, cero revisados/publicados. Las siete
partes F.07 siguen parciales por alcance fonológico no verificado. El índice
editorial conserva 258 capítulos/1604 subtemas; N4–N1/transversales aún sin vínculos.
31 portadas seleccionadas para preview y 76 destinos pendientes, incluidos 14
nuevos F.07. Ninguna imagen/audio nueva; cero recursos publicables.

Build UI/principal y guardias pertinentes pasaron después de la corrección de
buffer; [metadatos de ejecuciones](../../output/playwright/f07/build-evidence.json).
Presupuesto informado por ejecución final: 185,1/200 KiB gzip iniciales. Aviso
Vite de tamaño de chunk no bloqueante; mantener carga por demanda al ampliar.
Núcleo independiente: 26 preguntas/59 variantes, cinco contrastes incompatibles
rechazados, apoyos excluidos, round-trip, prefijo96 reconstruido desde catálogos
previos y consigna/respuesta/sistema preservados en cada banco unitario.

Navegación consolidada en el seguimiento al final de este registro. Revisiones lingüísticas,
audio/derechos, dispositivos/IME físicos y publicación siguen pendientes. La
investigación preparada para [N5.01.3–.5](lote-n5-referentes.md) no suma cobertura.


## Navegador: diagnóstico en curso

Primera ejecución conservada en
[browser-verification-initial.json](../../output/playwright/f07/browser-verification-initial.json):
28 respuestas, 27 correctas y una rechazada al reemplazar romaji después de
recargar una respuesta parcial de しゃしん. Se guardó `sha shi nん`, no una
segmentación válida. El buffer sobrevivió la recarga; falta determinar si la
causa está en la edición del verificador o en el conversor. No se aprueba el
recorrido por ignorar ese fallo. Dos chats Luna coordinan diagnóstico/reparación
y seguimiento focalizado; no repetir todo si el alcance afectado es menor.


## Seguimiento de teclado comprobado y límites abiertos

[Paquete de navegador](../../output/playwright/f07/browser-verification.json):
el recorrido original conserva 27 respuestas correctas y el fallo de reemplazo
`fill`; la prueba focal tecleó `sha shi n`, recargó con `しゃ し n` y su buffer
intactos, añadió `n` y envió `しゃ し ん` correctamente. Feedback japonés, nueva
recarga e historial comprobados. No se cambió la evaluación para aceptar texto
malformado. La causa interna de la sustitución mediante `fill` no está demostrada
y no se generaliza esta prueba a todo pegado/IME/dispositivo.

Se retiró como conclusión la supuesta inaccesibilidad deducida solo por buscar
`mode=independent`: los repasos pueden contar como recuperación independiente
sin apoyo. La comprobación real y su conclusión consolidada figuran abajo; las hipótesis
iniciales retiradas se conservan solo como historia del diagnóstico. Estado: contenido escrito integrado/comprobado con
límites de QA explícitos; editorial parcial, sin revisión humana/publicación.


## Cierre consolidado de QA (2026-10-17)

El revisor Luna consolidó el [paquete final](../../output/playwright/f07/browser-verification.json)
y lo comunicó directamente al escritor. En perfil nuevo comprobó el camino
`demo.vowels` → `demo.vowel-words` → repaso parcial de Palabras con vocales →
lectura correcta de あい. La recuperación sin ayudas de `mode=review` satisface
el requisito de esa tarea F.07.7: se retira la hipótesis de self-gate inaccesible.
Para abrir la lección completa también se requiere recuperar しゃしん y きゃ,
como declara el catálogo. No se afirma que un único requisito abra toda la lección.

No hubo cambios de código ni builds repetidos por este cierre. Se conserva el
fallo histórico de reemplazo `fill`, la prueba focal válida de teclado/recarga/
historial y sus límites. El contenido escrito tiene evidencia técnica suficiente
para este alcance parcial; el japonés/audio/derechos/QA físico y publicación
no están aprobados. N5 grande sigue en autoría. El escritor retiró el patrón
huérfano de la fuente al iniciar ese bloque; las cifras del corte F.07 previo
conservan ese ítem catalogado hasta el próximo conteo validado, sin reescribirlas.
