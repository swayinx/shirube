# Candidatos léxicos de alta frecuencia y ubicación curricular

Para pasar de esta selección exploratoria a paquetes implementables, seguir la
[guía de implementación](guia-implementacion-nucleo-frecuencia.md). Esa guía
define la tabla obligatoria de correspondencias, derechos, guardias, ownership,
QA y métricas; esta matriz sigue siendo candidata, no contenido aprobado.

**Consulta:** 2026-10-19. **Estado:** mapa de candidatos para autoría; no son
contenido runtime, lista JLPT oficial, palabras aprobadas ni evidencia de dominio.
Se conserva esta separación para que frecuencia no cree asignaciones curriculares
automáticas.

## Fuentes y selección

- **Escritura:** BCCWJ1, tabla SUW de frecuencias, versión 1.0. El listado oficial
  incluye ranking general y por registros/géneros; el manual define lema, lectura,
  categoría gramatical, frecuencia y frecuencia normalizada. La página NINJAL dice
  que la tabla completa es gratuita para investigación y educación. Si Shirube se
  comercializa, se debe confirmar la autorización correspondiente. Se analizó el
  archivo temporalmente; no se incorpora el corpus ni su tabla al repositorio.
- **Conversación:** CEJC-WSD-frequency, versión 2024.03, tabla de frecuencia
  estratificada por tipo de conversación, lugar, edad y género. NINJAL permite su
  uso educativo/de investigación, prohíbe redistribuir la tabla y pide consultar
  el uso comercial. Se usó solo como contraste exploratorio; no se copian al repo
  filas, conteos, rankings ni extractos de la tabla.
- **Decisión pedagógica:** las filas de uso común son una selección humana inicial
  de vocabulario cotejado en ambos registros, reorganizada por objetivos de
  Shirube. La última fila es una reserva de lectura apoyada solo por frecuencia
  escrita. Ninguna conserva orden de frecuencia.
  Omitimos partículas, auxiliares, puntuación, nombres propios, grafías homógrafas sin sentido resuelto y formas
  cuyo sentido exige más contexto. Los registros de JMdict/OpenJLPT son apoyo para
  identificar lema/lectura, no prueba de frecuencia ni adscripción JLPT.

Las dos tablas de frecuencia no son intercambiables: BCCWJ cubre escritura de
varios géneros y CEJC conversación cotidiana. Sus datos analizados incluyen
segmentación SUW de UniDic y pueden contener homónimos o sentidos distintos. Una
palabra frecuente en un corpus no garantiza utilidad en todas las tareas. No se
han calculado aquí una medida de dispersión por género/contexto ni un ranking
estadístico combinado; tampoco se afirma que esta sea una lista definitiva de
«las 1.000 más usadas».

## Selección colocada por función y familia editorial

Las grafías/lecturas y glosas son **provisionales**; la revisión lingüística
humana y de sentidos sigue pendiente. Los IDs apuntan al lugar de planificación,
no a lecciones añadidas. Una palabra se enseñará solo si la tarea la necesita y
si se puede explicar y evaluar sin dar por sabido el propio objetivo.

| Candidatos (grafía — lectura — glosa breve) | Ubicación propuesta | Nota de aplicación |
|---|---|---|
| 家 — いえ — casa; 人 — ひと — persona | F.01/F.03, palabras reales con kana disponible; `lex.F.01` ya muestra いえ | Empezar por lectura en kana; kanji como exposición/reconocimiento declarado, no exigir trazo. No duplicar `lex.F.01`. |
| 今 — いま — ahora; 今日 — きょう — hoy; 時 — とき — momento; 時間 — じかん — tiempo/duración; 年 — とし／ねん — año; 月 — がつ — mes en fecha; 日 — ひ／にち — día; 前 — まえ — antes/delante; 後 — あと — después | N5.06 tiempo/calendario; kanji en N5.25 cuando corresponda | Lecturas múltiples se separan por palabra/uso; no aceptar todas las lecturas desde una sola tarea. `月` no es aquí la lectura つき. |
| ある — haber/existir (inanimado); いる — estar/existir (animado); 中 — なか — dentro; 所 — ところ — lugar; 家 — いえ／うち — casa/hogar; 物 — もの — cosa; 自分 — じぶん — uno mismo | N5.11 existencia/pertenencia; N5.04 demostrativos/localización; N5.25 reconocimiento de kanji | Definir referente y sentido en cada consigna; いえ/うち y もの/こと no son intercambiables sin contexto. |
| 行く — いく — ir; 来る — くる — venir; 出る — でる — salir/aparecer; 入る — はいる — entrar; 持つ — もつ — tener/llevar; 取る — とる — tomar; 使う — つかう — usar | N5.07–.08 verbos y flexión; N5.09–.10 trayectos/acciones | Son candidatos para futuras ampliaciones, no se anexan automáticamente a paquetes ya integrados. Elegir sentidos y formas antes de fijar respuestas. |
| 食べる — たべる — comer; 買う — かう — comprar; 聞く — きく — escuchar/preguntar; 書く — かく — escribir; 作る — つくる — hacer/fabricar; 読む — よむ — leer; 話 — はなし — conversación/relato; 円 — えん — yen | N5.22 comida/compras; N5.23 rutina; N5.25 kanji | Separar sentidos de 聞く y usos de 話; `円` aparece en precio con tarea numérica explícita, no como lectura manual obligatoria. |
| 言う — いう — decir; 思う — おもう — pensar/opinar; 分かる — わかる — entender; 知る — しる — saber/conocer; 考える — かんがえる — pensar/reflexionar | N5.07–.08 para forma/uso inicial si encaja; ampliación N4.16 transmisión/opinión | «Frecuente» no significa que toda flexión o distinción de registro sea de nivel inicial. Enseñar la función concreta y volver a ella en N4. |
| 多い — おおい — abundante; 高い — たかい — alto/caro; 大きい — おおきい — grande; 早い — はやい — temprano/rápido; 悪い — わるい — malo; 強い — つよい — fuerte; 長い — ながい — largo; おいしい — sabroso | N5.13–.15 adjetivos y contraste; usos de compra en N5.22 | Polisemia y referente deben quedar fijados; no mezclar adjetivos de precio, tamaño y valoración en una sola respuesta ambigua. |
| 子供 — こども — niño/a; 先生 — せんせい — docente; 仕事 — しごと — trabajo; 会社 — かいしゃ — empresa; 電話 — でんわ — teléfono; 車 — くるま — automóvil; 大学 — だいがく — universidad | N5.01/N5.24 entorno e identidad; N4.23 autonomía/servicios/trabajo; N2.03/N2.06 ampliación temática | La banda depende de la tarea y del registro, no de la palabra aislada ni de su presencia en un corpus. |
| 違う — ちがう — ser distinto; 必要 — ひつよう — necesario; 場合 — ばあい — caso; 意味 — いみ — significado; 関係 — かんけい — relación; 一緒 — いっしょ — juntos; 変わる — かわる — cambiar; 受ける — うける — recibir/someterse; 最近 — さいきん — recientemente; 最初 — さいしょ — comienzo | N4.04 experiencias; N4.09 explicación; N4.16 opinión; N4.23 servicios; N4.27 cambio | Varios admiten sentidos y construcciones distintas; asignar a un objetivo/ejemplo, no al capítulo entero. |
| 例えば — たとえば — por ejemplo; 多分 — たぶん — probablemente; 全然 — ぜんぜん — nada/en absoluto o intensificador coloquial; 結構 — けっこう — bastante/aceptable; 一番 — いちばん — el más; 以上 — いじょう — más de/lo anterior | N4.12 comparación; N4.15 conjetura; N4.16 opinión; N3+ cohesión/argumentación | Enseñar por construcción y registro. No aceptar un equivalente español fijo para los sentidos variables. |
| 社会 — しゃかい — sociedad; 経済 — けいざい — economía; 政府 — せいふ — gobierno; 情報 — じょうほう — información; 結果 — けっか — resultado; 状況 — じょうきょう — situación; 環境 — かんきょう — entorno/medio ambiente; 制度 — せいど — sistema; 対象 — たいしょう — objeto/objetivo | Reservar como vocabulario de lectura escrita N2.09/.10/.16/.18/.28 y N2.29; precisión/atribución en N1.01/.03 | Son candidatos de alta frecuencia escrita, no núcleo conversacional. Requieren textos originales/licenciados, colocaciones y contexto antes de evaluación. |

### Unidades de función: ubicar en gramática/discurso, no inflar el conteo de palabras

`これ／それ`, `そう`, `どう`, `もう`, `まだ`, `よく`, `ちょっと`, `はい`,
`うん` y `まあ` quedan para un corte específico de pronombres, adverbios,
respuestas y marcadores; no se incluyeron en la selección de contenido de las tablas
anteriores. Su aprendizaje depende de función, turno, entonación, registro o
construcción. Ubicarlos en N5.02–.04, N5.16 y F.08–.10 según el desempeño. Contar
cada uno como lexema solo si hay objetivo y sentido delimitados; partículas y
auxiliares se registran en sus contratos gramaticales.

## Incorporación y límites de esta entrega

1. Esta matriz añade una primera selección de candidatos al mapa de producción.
   No modifica `src/course/catalog.ts`, no integra vocabulario al runtime ni
   altera tareas N5/N4 ya aceptadas.
2. Antes de autoría: verificar lema/lectura/sentido con diccionario; buscar
duplicados y cobertura actual por ID; identificar teaching, respuesta y modalidad;
   registrar corpus/versión, registro, dispersión cuando se calcule y cualquier excepción.
Después, revisión humana; integración solo en el paquete que posea la fuente.
3. Mantener fuera del repositorio y de la app la tabla CEJC y sus medidas. BCCWJ1
   tampoco se empaqueta en runtime; si la app pasa a uso comercial, pedir permiso
   sobre los usos y derivados. No reproducir ejemplos de corpus.
4. Pendiente: expandir la selección hasta el núcleo aproximado de 1.000 palabras/
   expresiones anotado en continuidad, comparar cobertura con el inventario
   JMdict/temario y contabilizar lemas y sentidos deduplicados. La lista actual no
   se presenta como ese núcleo terminado.

## Fuentes externas

- NINJAL, [BCCWJ1 Word List](https://clrd.ninjal.ac.jp/bccwj/en/freq-list.html)
  y [manual de la tabla](https://clrd.ninjal.ac.jp/bccwj/data-files/frequency-list/BCCWJ_frequencylist_manual_ver1_0.pdf).
- NINJAL, [CEJC](https://www2.ninjal.ac.jp/conversation/cejc.html),
  [tabla de frecuencia CEJC-WSD 2024.03](https://repository.ninjal.ac.jp/records/2000167)
  y [condiciones de uso](https://repository.ninjal.ac.jp/records/2000167).
- Índice curricular local: [F](../../temario-01-fundamentos.md),
  [N5–N4](../../temario-02-n5-n4.md),
  [N3](../../temario-03-n3.md) y [N2–N1](../../temario-04-n2-n1.md).
- Los niveles son la organización editorial de Shirube; no se infiere del corpus
  un requisito JLPT oficial.
