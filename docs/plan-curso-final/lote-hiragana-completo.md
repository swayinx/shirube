# Lote básico de hiragana: extensión declarativa

Actualizado: 2026-10-18. **Contenido en borrador integrado** en el catálogo compartido. No equivale a aprobación lingüística, a
curso publicado ni a recuperación independiente observada.

## Alcance y datos

`src/course/fundamentals-batch.json` es la fuente editable de este lote;
`src/course/fundamentals-batch.ts` es un adaptador que proyecta sus datos a
los tipos compartidos. No crea un evaluador ni modifica los arrays actuales.
El coordinador incorpora sus arrays después de los existentes, preservando los
IDs, tareas e intentos legacy y `catalogVersion`.

El lote incluye **36 signos nuevos en ocho tramos** y conserva separadas las tres
unidades curriculares iniciales de vocales, palabras con vocales y K. No cambia
las seis lecciones legacy ni declara completado un capítulo entero.

| Unidad | ID | Parte editorial | Signos | Aplicaciones candidatas |
|---|---|---|---|---|
| S | `ud.fund.hiragana.s` | F.03.2, parcial | さ・し・す・せ・そ | すし |
| T | `ud.fund.hiragana.t` | F.03.3, parcial | た・ち・つ・て・と | つき |
| N | `ud.fund.hiragana.n` | F.03.3, parcial | な・に・ぬ・ね・の | ねこ・いぬ |
| H | `ud.fund.hiragana.h` | F.03.4, parcial | は・ひ・ふ・へ・ほ | ふね |
| M | `ud.fund.hiragana.m` | F.03.4, parcial | ま・み・む・め・も | むし・みみ |
| Y | `ud.fund.hiragana.y` | F.03.5, parcial | や・ゆ・よ | やま |
| R | `ud.fund.hiragana.r` | F.03.5, parcial | ら・り・る・れ・ろ | りす |
| W | `ud.fund.hiragana.w` | F.03.6, parcial | わ・を・ん | わたし |

Los IDs de fila son `batch.hiragana.{s,t,n,h,m,y,r,w}-row`; las aplicaciones
separadas son `batch.hiragana.{s,t,n,h,m,y,r,w}-application`. Ambas se listan en
su misma unidad y se intercalan en ese orden en `learningPathLessonIds`. Tras
el prefijo intacto de esos ocho pares se añade en el catálogo curricular
`curriculum.hiragana.ko-recovery`, unidad F.03.2 para presentar `こ` y practicar
su lectura independiente `ko`. Reutiliza el objetivo estable
`obj.kana.ko.kana-decoding`; no crea IDs de objetivo ni declara cubierta la fila K.
Repasos siguen fuera de las unidades.
Cada parte registra explícitamente alcance parcial; F.03.7 (ゐ・ゑ y nota histórica
de を) continúa pendiente. Ninguna parte declara F.03, el hiragana completo o N5
completos.

## Contratos que consume la integración

- Los 36 ítems usan IDs `kana.<romaji>` y objetivos estables
  `obj.kana.<romaji>.kana-decoding`. Los objetivos de cada palabra separan
  `kana-decoding`, `written-form-production` y `lexical-meaning-retrieval`.
- Las respuestas de lectura declaran `ja / romaji / keyboard`; producción escrita
  declara `ja / hiragana / keyboard`; recuperación de significado declara
  `es / free-text / keyboard`. No se infiere el sistema desde la forma.
- Las seis modalidades del curso se mantienen separadas. Este lote ofrece lectura
  visual escrita y, para vocabulario, entrada por teclado. No prueba escucha,
  pronunciación, habla o trazo manual.
- Las aristas kana→vocal usan `independent-recall` como compuerta provisional,
  una observación de recuperación independiente, no una estimación de suficiencia
  o dominio. `ん` no requiere una vocal. Las palabras declaran aristas desde cada
  kana componente; completar una lección no satisface esas aristas.
- Todas las revisiones son `draft`; `status: published` no está asignado. Las
  portadas de unidad empiezan como `pending-selection`. El adaptador resuelve
  `coverFor` contra `mediaResources` y solo pone `selected-preview` cuando hay
  medio asociado; nunca asigna fallback. Los previews no constituyen aprobación.
- `を` se etiqueta `wo` solo para identificar el kana en el cuadro. El uso como
  partícula, cuya lectura se representa como `o`, es un caso contextual distinto;
  no se acepta como alias ni variante equivalente en esta evaluación. La ficha
  tampoco afirma revisar pronunciación.

### APIs del adaptador

`src/course/fundamentals-batch.ts` exporta:

- `batchItems`, `batchObjectives`, `batchLessons`, `batchUnits`;
- `batchTeachingPlans`, con referencias editoriales resueltas a su registro;
- `batchLearningPathLessonIds`, con fila y aplicación intercaladas en ocho pares;
- `validateFundamentalsBatch()`, un informe acotado de conteos, IDs duplicados y
  referencias a fuentes/objetivos de enseñanza.

El adaptador importa catálogo y enseñanza solo como tipos. Su única dependencia
runtime es `mediaResources` para resolver asociaciones opcionales `coverFor`.
No muta catálogo existente, sesión, storage, intentos o IDs previos.

## Procedencia y edición

La partición sigue el índice de [Fundamentos F.03](../../temario-01-fundamentos.md#F-03).
La [Japan Foundation, 日本語かな入門 (English edition)](https://www.jpf.go.jp/j/urawa/j_rsorcs/m_book03.html)
se usa como referencia de secuencia para kana; sus ejercicios/páginas no se copian.
La [tabla de hiragana de MEXT](https://www.mext.go.jp/a_menu/nihongo_kyoiku/kyoiku/seikatsusha/h25_nihongo_program_a/pdf/a_8.pdf)
se usa para grafías y candidatos de vocabulario, no como aprobación de las glosas
ni del diseño didáctico.

Cada palabra tiene su referencia fuente en el JSON. Entre las entradas de
Kotobank/Shogakukan consultadas están [鮨](https://kotobank.jp/word/%E9%AE%A8-83780),
[月](https://kotobank.jp/word/%E6%9C%88-99088), [猫](https://kotobank.jp/word/%E7%8C%AB-594782),
[犬](https://kotobank.jp/word/%E7%8A%AC-435259), [船](https://kotobank.jp/word/%E8%88%B9-125569),
[虫](https://kotobank.jp/word/%E8%99%AB-567084), [山](https://kotobank.jp/word/%E5%B1%B1-143996),
[栗鼠](https://kotobank.jp/word/%E6%A0%97%E9%BC%A0-486242) y
[私](https://kotobank.jp/word/%E7%A7%81-425153). Consulta registrada el 2026-10-15.
`みみ` es candidato del cuadro MEXT y requiere revisión de acepción. No se afirman
frecuencias; las glosas y contextos siguen como borrador.

Para editar el lote, cambia filas, ítems, objetivos, tareas o planes en el JSON.
Mantén IDs estables, declara cada prerequisito por modalidad y dimensión,
referencia toda afirmación curricular y no marques una revisión como aprobada sin
revisor, fecha y alcance reales. El adaptador debe continuar genérico: no añadir
ramas de contenido por kana o palabra. Las portadas se asignan en el catálogo de
medios mediante `coverFor` con IDs objetivo; no copiar arte ni reutilizar una obra
como si fuera distinta.

## Comprobaciones y límites

La guardia del lote valida ocho filas y 36 grafías, 46 ítems, 66 objetivos, 16
lecciones, 8 unidades y 16 planes didácticos, IDs sin duplicar y referencias de
fuentes, grafo, componentes, tareas y enseñanza. Una comprobación dirigida del
grafo actual confirmó 66 nodos y cero ciclos, incluidos objetivos legacy de
vocales/K. `npm run typecheck` es la comprobación de tipos del proyecto. La
integración final debe ejecutar además el
validador de catálogo y comprobar las dependencias contra los objetivos legacy
después de anexar estos arrays. Todavía no hay motor/cola parcial que omita tareas
ineligibles dentro de una fila; la UI no debe presentar esa selección como
implementada. Mantener aplicaciones y requisitos explícitos al integrar para no
bloquear la enseñanza de kana nuevos por sus propias palabras.

La unidad curricular focal de `こ` mantiene portada pendiente; no reutiliza la portada sintética
de `demo.k-row`. No se produce arte nuevo en este lote. Selección, encuadre y revisión de los medios
siguen en sus propios contratos. Deben revisarse manualmente romaji, traducciones,
contextos y fuentes antes de publicar; el checker técnico no sustituye esa revisión.

## Integración comprobada por el coordinador

Catálogo total: 46 kana/16 palabras, 62 ítems, 94 objetivos, 143 tareas, 22 tramos (20 curriculares y 2 repasos iniciales), 11 unidades y 15 partes. El navegador recorrió 143 tareas/144 intentos con redirección y reintento de lectura, 20 presentaciones y recarga sin pérdida. [Resultado](../../output/playwright/estudio-ensenanza/curso-completo.json). `check:fundamentals` valida el lote y la preservación de índices/IDs iniciales. Las portadas actuales siguen [PORTADA-02](../funcionalidades/portadas-relacionadas.md). Los nuevos ítems todavía no entran en los dos repasos iniciales: ampliar Repasos es el siguiente apartado. No equivale a publicación, revisión humana ni todo Fundamentos. Ese build histórico llegó a Vite pero superó el presupuesto entonces vigente (221,5/200 KiB); no cubre la integración F.03.2 de 2026-10-18.

## Adición focal F.03.2: こ (2026-10-18)

La guardia de contrato excluye la recuperación de `こ` de los intentos previos del
fixture, confirma que `curriculum.hiragana.ko-recovery` queda elegible, que Fila G
permanece bloqueada antes y que una respuesta independiente sintética permite su
elegibilidad después. El grafo no añade un nodo duplicado: conserva
`obj.kana.go.kana-decoding` → `obj.kana.ko.kana-decoding` con relación
`independent-recall`.
El catálogo raíz queda en 264 ítems, 376 objetivos, 1337 tareas, 123 lecciones,
44 unidades/55 partes; el grafo conserva 376 nodos y 920 aristas sin ciclos. Enseñanza:
76 planes/100 pasos/234 ejemplos. `check:fundamentals`, `check:course`, `check:teaching`, `check:eligibility`,
`check:course-route`, `check:learning-report`, las guardias restantes de `build` y
`typecheck` tuvieron resultado reportado por la corrida previa. La comprobación
preserva los IDs/índices legacy; la línea base histórica de 110 lecciones, 216 ítems
y 296 objetivos no se reescribe. `catalogVersion` continúa en `shirube-course-demo-v2`
y `Session.version: 1` no cambió.
Build controlado 2026-10-18 01:28 America/Lima compiló y pasó los checks previos al
presupuesto, que falló con 205497 bytes gzip = 200.6807 KiB (límite fijo 204800,
exceso 697 bytes; código 1). No se encontró una división segura del grafo compartido
en el alcance focal; la futura integración F12 debe diferirse con import lazy y volver
a medir. No elevar el límite. Las guardias no prueban el gating draft específico de la
ruta, renderizado/selección UI ni perfil rev.114/34. El fixture no simula aprendizaje
ni QA de navegador. Revisión lingüística,
derechos, selección de medio, publicación y recorrido QA real posterior siguen pendientes.
Log completo: [build y guardias](../../output/verification/f03-2-close-20261018/build.log).
