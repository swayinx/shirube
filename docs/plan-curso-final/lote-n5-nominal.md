# Entrada temprana a N5: enunciados nominales

2026-10-17, America/Lima. Integrado y comprobado como borrador; dos vínculos editoriales parciales.
La [goal global](goal-global.md) permanece activa y la
[cola de trabajo](cola-global.md) abarca Fundamentos, N5, N4, N3, N2 y N1.
F.06.1–.7 ya está integrado y comprobado como borrador y no se repite.

## Decisión y alcance

Entrar en N5.01.1–.2 con léxico de ocupación y enunciados nominales controlados:
afirmar, negar y preguntar. No esperar a cerrar Fundamentos ni introducir de
golpe todos los datos personales, nacionalidades, idiomas o tratamientos.
La transferencia se limita a los sustantivos y patrones enseñados; acertar frases
controladas no acredita producción libre ni dominio de la gramática general.
Las actividades se ofrecen al cumplir sus requisitos concretos por modalidad.
El orden de recomendación puede cambiar sin mover índices persistidos de lección.

Los roles candidatos verificados son がくせい, かいしゃいん y せんせい. Se reserva
せんせい a un contexto de referencia a otra persona/título como decisión conservadora
de autoría; no se formula una prohibición universal sin fuente específica.
La transliteración ortográfica de えい se distingue de la representación orientada
al sonido que emplea Marugoto; ninguna respuesta escrita certifica pronunciación.
No se añade audio, trazo, kanji obligatorio ni imágenes de relleno.

## Fuentes y alcance

Consultadas el 2026-10-17. Investigación independiente de solo lectura Luna High;
contraste y decisiones en coordinador. Ninguna fuente revisa el contenido de Shirube.

| Fuente | Alcance |
|---|---|
| [Japan Foundation, Irodori Starter L3](https://www.irodori.jpf.go.jp/assets/data/starter/pdf/X_L03_au.pdf), L3-12 y L3-17 | Presentación nominal con です y preguntas con か; nota de negación con じゃないです y じゃありません, y distinción de じゃ hablado/では escrito. PDF grande: extracción web directa excedió el límite; la búsqueda indexada permitió contrastar la nota L3-17. No se copia la lección ni sus medios. |
| [Marugoto Starter: índice por aparición](https://marugoto.jpf.go.jp/assets/docs/download/starter_a/MarugotoStarterActivitiesVocabularyIndex2_EN.pdf), pp.1–2, versión 2023-02-20 | Léxico de roles: せんせい, かいしゃいん, がくせい en p.1; きょうし y わたし en p.2. Romanización de fuente orientada al sonido (sensee/gakusee), que no se debe confundir con producir ortografía せんせい/がくせい. Traducciones/contextos españoles son autoría propuesta y requieren revisión. |
| [Marugoto: notas docentes Starter Rikai](https://marugoto.jpf.go.jp/assets/docs/teacher/resource/starter_c/starter_competences_teachers_notes_JP.pdf), p.3 | La investigación distingue el alcance de comprensión/negación del de actividades comunicativas. Se usa para no atribuir transferencia a una fórmula memorizada; sin evaluación comparativa de eficacia. |

La referencia editorial N5 no es una lista oficial de contenidos JLPT ni una
estimación de frecuencia. Las fuentes apoyan hechos lingüísticos y selección;
las decisiones de partición, variantes, contextos y requisitos son revisables.
La reutilización de medios requeriría permisos/revisión propios; aquí no se copian.

## Implementación y evidencia

Fuente editable: `src/course/n5-nominal-batch.json`; adaptador
`n5-nominal-batch.ts` y enseñanza `n5-nominal-teaching.ts`. Proyecciones
runtime/teaching e índice se generan con `generate:teaching-runtime`.
Reutiliza `adaptCourseBatch`, catálogo, sesión, renderer y bancos compartidos.

- Nueve ítems: tres palabras y seis patrones; nueve objetivos, once tareas
  curriculares, cuatro lecciones, dos unidades y dos partes parciales.
- Cuatro planes, seis pasos y ocho ejemplos nuevos. Nueve objetivos nuevos,
  con quince referencias de introducción; repetir presentación no crea objetivos.
- Dieciocho tareas derivadas nuevas (bancos unitarios y mixto). Los repasos
  conservan `prompt`/`stimulus` de toda familia, también escritura.
- `Item.forms?` contiene variantes escritas declaradas, consumidas por
  `matchesWrittenForm`/`matchedWrittenAlternative` y feedback genérico. No se
  añaden alias de lectura para formas con otra construcción gramatical.
- La proyección editorial canónica conserva `subtopicCount` derivado y añade
  fuente/subtemas, sin cuerpos de capítulos en el bundle inicial. El validador
  contrasta ID y enlace de cada parte en todas las bandas.
- Los 90 índices persistidos previos se conservan. Cambia solo el orden de
  recomendación: con 17 requisitos concretos de kana observados, se ofrece
  léxico N5 aunque `completed` esté vacío. Recuperar los dos roles abre las
  fórmulas; la lección de título es independiente de esa aplicación.
- Se explican わたし, は pronunciado wa y la entrada ortográfica `ha` del conversor.
  Ese apoyo en notas no añade vínculos F.12/N5.01.3/N5.03.1.

## Cobertura recalculada

[Conteo reproducible](../../output/playwright/n5-nominal/coverage.json), mediante
[script](../../output/playwright/n5-nominal/verify-kernel.mjs): 193 ítems (150
kana, 37 palabras, seis patrones), 270 objetivos, 1015 tareas: 462 curriculares,
13 repasos legacy y 540 derivados. 96 lecciones (58 curriculares/38 repasos),
35 unidades, 39 partes y 444 aristas. Enseñanza total: 58 planes, 72 pasos,
144 ejemplos y 301 referencias a objetivos introducidos; los objetivos son
270 únicos, no 301.

El índice conserva 258 capítulos/1604 subtemas. Se cuentan solo partes con
`lessonIds` efectivos: 28 IDs vinculados —26 de Fundamentos y dos N5—; ocho
implementados en su alcance y veinte parciales. N5.01.1 y N5.01.2 están
catalogados, vinculados e implementados **parcialmente**; cero revisados y cero
publicados. N4/N3/N2/N1/transversales aún tienen cero vínculos efectivos.
Existen dos partes planificadas sin lecciones: no inflan cobertura.

## Comprobaciones y límites

`npm run build:ui` y `npm run build` pasaron, incluidos catálogo, yōon,
nominal, elegibilidad, medios/portadas, enseñanza/flujo/índice, recorrido,
evidencia, informes, repasos/sesión, perfiles, temas y tipos. Los
[metadatos de ejecución](../../output/playwright/n5-nominal/build-evidence.json)
conservan también los fallos iniciales reparados; la salida extensa del chat
está truncada. Coordinador volvió a ejecutar `check:n5-nominal`, `check:yoon`,
el núcleo independiente y `check-budget`: 180,6/200 KiB gzip iniciales.
La compatibilidad en `check:yoon` reconstruye el prefijo histórico y decodifica
la posición 89; `check:n5-nominal` añade la coherencia del índice generado.
El núcleo acepta trece respuestas de referencia/variantes, rechaza ocho
respuestas incompatibles, excluye apoyos y hace round-trip de sesión.

[Navegador real](../../output/playwright/n5-nominal/browser-verification.json):
Chromium local aislado, 17 intentos sintéticos de prerrequisitos, once respuestas
curriculares y cuatro de repaso, cuatro presentaciones, variante con ではありません,
conversión `watashihagakuseidesu`, recarga y acceso temprano desde Inicio con
cero lecciones completadas. Ocho comprobaciones de ancho 1440/390 px, cero
fallos o errores de página. No hay aprendizaje humano acreditado ni prueba de
IME físico, lector de pantalla, otros motores o dispositivos reales.

La revisión técnica independiente detectó pérdida de consignas en repasos de
escritura: corregida genéricamente y comprobada en núcleo/navegador. No equivale
a revisión lingüística ni de calidad educativa. El evaluador compara formas
controladas declaradas; no evalúa producción libre, registro general ni toda
paráfrasis natural. Las consignas exigen tema explícito cuando se espera わたしは.

Las seis portadas nuevas quedan pendientes; total 31 seleccionadas para preview
más 62 destinos sin recurso. Sin audio nuevo/revisado. Traducciones/contextos,
variantes y selección curricular requieren revisor humano real; publicación
bloqueada. No se inventan dictámenes de pronunciación/licencia. Siguiente:
[cola global](cola-global.md), empezando por apoyo F.07 con fuentes verificadas.
