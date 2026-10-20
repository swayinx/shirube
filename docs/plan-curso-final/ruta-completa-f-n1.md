# Ruta ejecutable de contenido F→N1

**Corte:** 2026-10-18, America/Lima. **Tipo:** plan de ejecución documental; no
implementa contenido, modifica el catálogo ni acredita publicación. La secuencia
se concreta por paquetes con evidencia y se recalcula al cerrar cada paquete.

## 1. Autoridad, estados y conteos

Para los resultados y metas orientativas de vocabulario, kanji, lectura, escucha,
producción y recursos por modalidad, véase el [plan cuantitativo y de cobertura
F–N1](../material/plan-cobertura-f-n1.md). No duplica el ledger ni transforma sus
IDs editoriales en cuotas de lecciones.

El índice canónico y sus IDs viven en `temario-oficial-japones.md` y
`temario-01-fundamentos.md`…`temario-05-campos-tematicos.md`. El resultado
exhaustivo de 258 capítulos/1.604 IDs está en [ledger.json](ledger.json),
derivado de `docs/material/cobertura.json`; consúltese también el
[índice de planificación](README.md). Incluye todos los IDs como índice. **Los
vínculos didácticos faltantes son trabajo pendiente**: el ledger no demuestra
relación unidad→lección→objetivo/tarea, prerrequisitos, ejecución, QA, revisión,
medios ni publicación. Sus `propuestaHeuristicaHeredada` y frases/slots son
heurísticos no adoptados; no se usan como decisiones.

| Banda editorial | Capítulos | Subtemas/IDs | Autoridad de la cantidad | Situación técnica a este corte |
|---|---:|---:|---|---|
| F | 20 | 138 | Índice editorial | Hay vínculos parciales y lotes integrados parciales; cobertura global técnica por join: desconocida. |
| N5 | 27 | 156 | Índice editorial | Paquetes parciales con joins fuente→runtime por guardia: Comunicación inicial, N5.05.1/.6 (números/precios), N5.06.1–.6 (tiempo/agenda), N5.07/.08 (puente/flexión); cobertura global sigue desconocida. |
| N4 | 40 | 244 | Índice editorial | N4.01 propuesta de paquete; no integrar hasta reconciliar dependencias N5.07/.08. |
| N3 | 45 | 270 | Índice editorial | Runtime demostrado: desconocido/no documentado en el corte. |
| N2 | 54 | 324 | Índice editorial | Respuesta abierta es capacidad de runtime integrada; contenido curricular N2 no integrado. |
| N1 | 52 | 312 | Índice editorial | Runtime demostrado: desconocido/no documentado en el corte. |
| **F–N1** | **238** | **1.444** | Suma editorial | No equivale a unidades, objetivos, tareas, cobertura técnica ni progreso. |
| T transversal | 20 | 160 | Índice editorial aparte | No se suma a F–N1. |
| **Índice completo** | **258** | **1.604** | Ledger | Universo editorial, no plan aprobado de 1.604 sesiones. |

Estas cifras no son cantidades oficiales de vocabulario, kanji, gramática o
requisitos JLPT. El JLPT publica descriptores generales por nivel y muestras de
formato; no se relaciona cada ID Shirube con un requisito del examen. Sin
correspondencia documentada, tal relación es **desconocida**.

### Denominadores que no se deben mezclar

| Medida | Denominador a usar | Estado actual |
|---|---|---|
| Inventario editorial | 1.444 IDs F–N1; 1.604 incluyendo T | Completo en el ledger citado. |
| Vínculo de IDs a unidad/lección/objetivo/tarea/modo | IDs cuyo join está comprobado en guardia/fuente de runtime, sobre el alcance congelado del paquete | No existe join global reproducible; total por banda: desconocido. Los 10/10 de Comunicación N5 son solo su alcance. |
| QA de aplicación | Casos/estados/recorridos definidos y efectivamente navegados por paquete | Conteo global: desconocido; reportar numerador, alcance y ambiente por corrida. |
| Revisión japonesa | Recursos/objetivos revisados por revisor identificado y fechados / alcance revisable | Desconocido por banda; no inferir de builds, guardias ni fuentes consultadas. |
| Derechos y recursos | Recursos con ID, fuente, licencia/permiso, hash y revisión | Desconocido por banda; sin recurso no se inventa una portada/medio. |
| Medios | Medios existentes y revisados por modalidad / requeridos por tareas aprobadas | Desconocido; la necesidad solo se determina tras definir objetivo/modalidad. |
| Publicación | Contenido que supera todas las puertas de la sección 5 | No hay porcentaje global calculable con las fuentes disponibles. |

## 2. Cómo priorizar: familias y dependencias

Una familia es una interacción/evaluación compartida que resuelve trabajo
reutilizable; varios IDs pueden alimentar una unidad y un ID puede requerir más
de una modalidad. No crear sesiones mecánicas por renglón editorial. Antes de
asignar prerrequisito, distinguir requisito obligatorio, conocimiento de apoyo,
ayuda y transferencia; no deducirlos del título ni del orden del índice.

| Orden / paquete | IDs y alcance sustentados | Trabajo y puerta para continuar |
|---|---|---|
| 0. Base/reutilización | `F.06.1–F.06.7` y F.07 ya tienen fichas/evidencia propia; no repetir por esta ruta. | Conservar contrato, índices históricos, perfil y repasos. Abrir brechas restantes por utilidad y requisito disponible, no para “cerrar capítulo” antes de ofrecer uso real. |
| 1. Uso escrito de partículas | `F.12.1–F.12.3`: draft/preview técnico integrado con tres lecciones y repasos. | Mantener parciales: verificar requisitos reales y revisión lingüística/derechos, medios y portadas propias antes de publicar. F.12.4 y resto del capítulo no se presumen cubiertos. |
| 2. Comunicación inicial | `N5.01.1–.5`, `N5.02.1–.5`: 10 IDs con correspondencia técnica; QA Chromium 3/10 lecciones. | Completar recorridos representativos pendientes y revisión humana del lote; gates sintéticos no son elegibilidad humana. Oferta escrita temprana sigue condicionada a requisitos. |
| 2a. Números, precios, tiempo y agenda | N5.05.1/.6 y N5.06.1–.6 tienen 8 lecciones/15 tareas conectadas desde paquetes fuente revisados, con modalidad escrita, prerequisitos y paridad fuente→catálogo→payload comprobados. Alcance parcial; teléfono, minutos, fechas completas y ごろ diferidos. QA Chromium sintética cubre dos lecciones representativas. | Runtime preview draft; PERF-01 bloquea publicación: 209.333/204.800 bytes gzip (+4.533). Revisión humana/derechos, medios y portadas propias pendientes. Sin ampliar fuera de IDs declarados ni llamar completo al join global. [Manifest y mapa](../../output/verification/n5-numbers-time-agenda-20261018/budget-manifest.json) · [QA](../../output/playwright/n5-numbers-time-agenda-20261018/report.json). |
| 3. Puente/flexión verbal | `N5.07.1–.4` y `N5.08.1–.5` están integrados en preview draft según sus fichas; N5.07.5–.6 quedan fuera del alcance integrado. | Mantener guardias, orden de requisitos y límites de revisión humana/derechos. No inferir cobertura del capítulo N5.07/.08 ni disponibilidad humana a partir del runtime. |
| 4. Formas cortas N4 | `N4.01.1–.2` integradas como propuesta ejecutable de cuatro transformaciones; N4.01.3–.6 diferidos. | Mantener requisitos y revisión de dependencias N5.07/.08; producción escrita no demuestra lectura. |
| 5. Otras familias de N4 | N4.01 restante y `N4.02–N4.40` (rangos editoriales). | Decidir tareas por objetivos reales: narración/tiempo, solicitudes, estados, explicación, lectura contextual, etc. La tabla temática no aprueba vínculo ni orden interno; mapear dependencias primero. |
| 6. N3 | `N3.01–N3.45` / 270 IDs. | Familias candidatas: lectura contextual/resumen, relaciones y reparación, narración y respuesta escrita. Confirmar cada familia, modalidad, longitud/registro y criterios tras leer subtemas. Runtime, lecciones y orden exacto: desconocidos. |
| 7. N2 | Próxima propuesta con IDs concretos: N2.01–.04, primer lote de siete observaciones (`N2.01.1`, `.01.3`, `.01.5`, `.02.2`, `.02.3`, `.04.1`, `.04.2`). | El core abierto no aporta esos contenidos. Requiere contrato compartido de respuesta/rúbrica/revisión, autoría japonesa y derecho de estímulos. N2.02.4 productivo y el resto del rango se difieren; ver lote N2–N1. |
| 8. N2 restante | `N2.01–N2.54`, excluyendo solo los siete propuestos cuando haya evidencia real. | Familias a decidir con contenido: registro, coordinación, empleo/documentos, comprensión inferencial y textos. Orden interno, modalidad y cobertura: pendiente de autoría; no expandir por plantilla. |
| 9. N1 | `N1.01–N1.52` / 312 IDs. | Familias candidatas: lectura de argumentos/estructura/atribución, escucha de discursos y producción cohesionada con evidencia. La ficha de temario determina objetivos; rúbrica experta, fuentes y derechos preceden a cualquier paquete. Todo ID restante sin vínculo: pendiente. |

Las familias candidatas desde N4 en adelante son hipótesis para ordenar lectura y
asignación, no taxonomía adoptada ni relación ledger→runtime. Para decidir cada
siguiente lote: inspeccionar los IDs exactos del capítulo, fuentes y capacidades
runtime; elegir caso de uso que tenga sus requisitos listos; definir relación,
modalidad, respuesta y revisión; congelar IDs/archivos/QA; registrar exclusiones.

## 3. Requisitos del paquete, por banda

La siguiente matriz es una puerta operativa, no certificación actual. Se heredan
los requisitos comunes de cada línea; la ausencia de evidencia se anota
**desconocido** y bloquea la afirmación de disponible.

| Banda | Contenido/uso al que orientar el paquete | Material y modalidades que deben declararse | Respuestas, rúbricas y puertas particulares |
|---|---|---|---|
| F | Escrituras, decodificación, contraste, partículas y aplicación inicial. | Explicación y ejemplos originales por unidad; lectura y teclado separados; escritura manual solo con trazo como objetivo; escucha/habla solo con tareas propias y medios adecuados. Portada vectorial única por unidad/subunidad real y anclada al contenido enseñado. | Revisión de kana/romaji/segmentación, variantes, feedback y requisitos. Audio: revisión de pronunciación humana y licencia. No usar portadas como pistas durante recuperación. |
| N5 | Intercambio básico en situaciones concretas, vocabulario/patrones con requisitos explícitos. | Enseñanza breve, ejemplos, práctica guiada, respuesta escrita, recuperación independiente y aplicación. Teclado/IME completo. Escucha solo con audio natural/revisado, transcripción accesible posterior y control por teclado. | No inferir conversación oral de texto. Variantes japonesas revisadas; respuesta abierta necesita rúbrica humana. Cubierta enseña referentes/unidad; sin imágenes prestadas sin licencia. |
| N4 | Transformación y uso contextual de formas; lectura separada de producción. | Contrastes contextualizados, lexemas explícitos y entradas suficientes; lectura, entrada tecleada, producción, manuscrita y oral separadas. | Rúbrica debe distinguir forma, polaridad, tiempo, adecuación. Si evaluador compartido no representa parcialidad, marcar guía editorial y acordar contrato; no introducir excepciones. |
| N3 | Comprender y comunicar contenido cotidiano menos transparente y resumir/relacionar. | Textos originales o autorizados, glosario/apoyo con revelación controlada, tareas de lectura y producción distintas; escucha con audio revisado si se reclama. | Rúbricas de resumen/inferencia con evidencia textual y calibración humana; variantes y equivalencias contextuales; derechos para textos/imágenes/audio. |
| N2 | Registro, coordinación, interpretación de indirectividad y documentos/correos. | Estímulo con procedencia/licencia; cada respuesta abierta ligada a un objetivo y referencia de rúbrica; escritura de teclado primero. No exigir habla/escucha si no se evalúan. | Contrato abierto, respuesta literal, estado pendiente de revisión y revisor/fecha. Similitud léxica/LLM no puntúa sola. Política de evidencia no puntuada debe decidirse antes de mostrar métricas. |
| N1 | Argumentación, matiz, precisión, atribución, cohesión y comprensión amplia. | Textos/audio autorizados o autoría original; tareas de lectura, escucha y producción por separado; materiales accesibles/transcripciones; portadas distintas ligadas al tema enseñado. | Rúbrica experta, criterios observables y tratamiento de interpretaciones justificables; segunda revisión/calibración según alcance. Ninguna inferencia automática reemplaza dictamen. |

### Puertas comunes de listo para integrar y disponible

1. **Pedagógica:** desempeño observable y uso real; presentación→ejemplo→práctica guiada→recuperación independiente→transferencia. Pista/corrección/reintento con apoyo quedan separados. Elegibilidad por requisito verdadero; frecuencia/utilidad con fuente/corpus documentado, sin minutos estimados.
2. **Lingüística:** fuente y alcance exactos; lector nativo competente identificado, variantes/contextos/lecturas y feedback revisados; cada ambigüedad resuelta o tarea no publicada. No usar muestras de exámenes como lista de contenido.
3. **Medios/derechos:** ID estable, autoría/procedencia, licencia o permiso, hash, revisión y accesibilidad. Audio generado no es audio de pronunciación revisada. Si no existe recurso adecuado, portada/medio permanece pendiente; una imagen común o decorativa no sustituye portada propia. Ocultar modelos/portadas durante recuperación.
4. **Respuesta/evidencia:** dimensión y modalidad coinciden; una respuesta observa objetivo explícito. Variantes declaradas en fuente dueña; intento, fecha, ayuda, corrección y resultado se conservan. Respuesta abierta exige contrato/rúbrica/revisión sin puntuación automática por parecido.
5. **Accesibilidad:** controles y tarea completos por teclado/mouse, foco visible, IME sin interceptar composición, zoom/reflow, mensajes legibles, transcripción/alternativa cuando aplica. Escritura manual y habla no bloquean el curso si la tarea no las necesita; si se ofrecen como objetivo requieren criterio propio.
6. **Integración y QA:** guardias de referencias/IDs/requisitos, build raíz una vez por paquete, Chromium representativo por familia y borde; registrar dispositivo/perfil/ID, estado y recarga cuando aplica. QA automatizado no es evidencia de aprendizaje humano.
7. **Publicación:** solo tras revisión completa del alcance declarado, derechos, medio/portada requerida y fallos cerrados. Draft, preview, integración técnica y QA no equivalen a publicación.

## 4. Ownership y ejecución por paquete

### Ownership

- **Compartido (un solo writer por paquete/cambio):** `src/course/catalog.ts`,
  `src/course/session.ts`, elegibilidad, evaluación, reportes, repaso,
  `prototipo-ui/beginner-practice.tsx`, perfiles y almacenamiento, generadores,
  `package.json`/checks, fuente de tema/estilos compartidos. Cambiar un contrato
  requiere autor/owner acordado, consumidores identificados y regresión de datos.
- **Datos disjuntos:** un lote asigna un writer a cada `*-batch.json` y su
  adaptador/enseñanza/guardia propios; sin tocar proyecciones generadas a mano.
  No asumir que archivos disjuntos implican ausencia de dependencias semánticas.
- **Documentación:** cada lote actualiza su ficha; estado general una vez y
  enlace breve al historial. La ruta resume orden/puertas, no sustituye fichas.
- **Ledger y derivados:** solo generador; no editarlos a mano. Autoría futura
  separada. Ningún subagente o lote cambia la salida del ledger como atajo.

### Checks y Chromium

Para cada paquete congelado, ejecutar una vez las guardias focales de fuente,
referencias, contenido y elegibilidad; checks globales pertinentes (`check:course`,
`check:eligibility`, `check:teaching`, `check:media`, `check:course-route` según
impacto); `build:ui` y `build` una vez cada uno, no una build por subtema. Si toca
tema, `check:themes`. Registrar comandos y resultados, incluso fallo; no repetir
builds sin cambio de fuente que lo justifique.

Chromium: mínimo un flujo de principio a fin por familia de interacción nueva
(enseñanza, apoyo, independiente, feedback, recarga/persistencia, elegibilidad y
repaso si cambian), más un borde por paquete: respuesta vacía/variante/ambigüedad,
IME/Enter si hay entrada japonesa, control de audio si aplica, viewport/reflow y
foco de teclado. Para una familia ya estable y datos únicamente, muestrear una
lección por variante de contrato y borde de dependencia; documentar qué otras
lecciones quedaron sin recorrer. Los casos sintéticos se etiquetan como sintéticos.
No navegar cada uno de 1.604 IDs ni declarar su QA por extrapolación.

Orden de trabajo: (1) freeze IDs y mapa de archivos/dueños; (2) comprobar límites y
contratos antes de tocar shared; (3) autoría/revisión lingüística del lote; (4)
implementar datos y guardia; (5) ejecutar checks, build única y Chromium; (6)
registrar resultados/limitaciones, actualizar estado e historial; (7) elegir lote
siguiente a partir de dependencias y utilidad disponibles.

## 5. Scorecard requerida por entrega

Copiar una fila por paquete en su propia ficha o reporte. No completar con cero
cuando se desconoce el denominador; escribir `desconocido` y quién/dato lo
resolvería.

| Campo | Reporte requerido |
|---|---|
| Paquete / corte | IDs editoriales exactos, versión/hash de fuente, fecha y zona. |
| Autoridad | Archivo canónico y relación declarada; decisión o vínculo pendiente. |
| Inventario | IDs editoriales del alcance; unidades/lecciones/objetivos/tareas por modalidad solo si el join está comprobado. |
| Estados separados | Propuesto, escrito, integrado, elegible, QA automatizado, revisado, con derechos, publicado; evidencia por cada estado. |
| Contenido | Explicaciones, ejemplos, aplicaciones, variantes/respuestas, rúbricas; exclusiones exactas. |
| Requisitos | Obligatorios, apoyos y ayudas por objetivo/modalidad; fuente y prueba. |
| Recursos | ID, origen, licencia, hash, revisión, alt/transcripción y estado; desconocidos explícitos. |
| Checks/build | Comando, alcance, salida/código, duración no reportar como métrica de aprendizaje; build único por paquete. |
| Chromium | Familia, borde, viewport/IME/audio aplicable, perfil sintético/real, pasos/resultado, persistencia y límites. |
| Revisión | Persona/rol, fecha, IDs/recursos incluidos y excluidos, resolución de observaciones. |
| Publicación | Decisión y criterios faltantes; quién debe resolver cada bloqueo. |
| Siguiente paso | Paquete/IDs exactos o rango por decidir, dependencia que lo habilita. |

**`bloqueado`:** existe una dependencia identificada que impide el trabajo
específico (por ejemplo, contrato compartido ausente, licencia no concedida o
fuente indispensable inaccesible); citar dueño/acción de desbloqueo. No llamar
bloqueado al resto del paquete si hay trabajo independiente posible.
**`desconocido`:** falta medición/join/evidencia, sin demostrar que sea imposible;
no completar con cero, porcentaje inferido ni título. La ausencia de respuesta de
una guardia no equivale a pasar. Un lote incompleto sigue como tal.

## 6. Experimento mínimo para un futuro join del ledger

Hallazgo actual: `ledger.json` conserva exhaustivamente identidad editorial y
slots heurísticos, pero el runtime y las guardias mantienen relaciones en sus
propias fuentes/reportes. Los 10/10 IDs de Comunicación N5 se pueden atribuir a su
lote porque existe mapa de guardia; no se puede generalizar al curso. Un conteo de
texto por ID o `sourceHref` sería falso positivo: mención no equivale a enseñanza,
evaluación, modalidad ni QA.

Experimento futuro, solo lectura y sin infraestructura/RAG: elegir paquetes ya
integrados F.12 y Comunicación N5, guardar sus hashes/cortes, extraer manualmente
la relación ID→unidad/lección→objetivo→tarea/modalidad desde la fuente dueña y
compararla con los dos mapas de guardia/reportes. Marcar cada relación con
procedencia de campo, estado, evidencia y fecha; probar IDs ambiguos, compartidos,
solo mencionados y sin enlace. Comparar precisión de enlaces y falsos positivos
por paquete con revisión humana de muestra. Si no existe campo/identificador
estable o el mapa debe inferirse del prose, registrar gap y pedir contrato; no
fabricar join a partir de embeddings, similitud ni frases del ledger. Aprobar
esquema/autoridad con Sol antes de materializarlo. No se implementa aquí generador,
RAG, base de datos ni cambio al ledger.

## 7. Fuentes externas y límites (consultadas 2026-10-18)

| Clase | Fuente y uso | Límite |
|---|---|---|
| Oficial JLPT | [Descriptores N1–N5](https://www.jlpt.jp/e/about/levelsummary.html): comprensión amplia/progresiva de lectura y escucha. [Muestras para estudiantes](https://www.jlpt.jp/samples/forlearners.html): referencia de formatos. | Descriptores y muestras no trazan estos IDs a una lista oficial curricular; no crear listas oficiales de kanji/vocabulario/gramática. La página de muestras no respondió en la verificación automatizada de este corte; el enlace queda pendiente de comprobación de contenido. |
| Japan Foundation | [Irodori: enfoque y organización](https://www.irodori.jpf.go.jp/en/about.html): Can-do, situaciones reales, audio y apoyos; [Marugoto: serie](https://marugoto.jpf.go.jp/en/about/series/): separa práctica comunicativa y conocimiento lingüístico; [FAQ Irodori](https://www.irodori.jpf.go.jp/en/faq.html): condiciones de uso. | Referentes de enfoque/organización, no autoridad para el temario Shirube ni licencia automática de redistribución. Consultar términos por material concreto. |
| Investigación | Kim & Webb, “The Effects of Spaced Practice on Second Language Learning: A Meta-Analysis”, DOI [10.1111/lang.12479](https://doi.org/10.1111/lang.12479). | Orienta espaciamiento como práctica con efectos promedio en estudios; no fija algoritmo, intervalo ni dominio para cada usuario. |
| Accesibilidad | [W3C WCAG 2.2: Focus Visible](https://www.w3.org/WAI/WCAG22/Understanding/focus-visible): criterio comprensible para foco visible. | Cumplir criterio exige evaluar app/flujo; la referencia no demuestra conformidad. Keyboard, IME, reflow, audio y alternativas se comprueban por tarea. |
| Comunidad, anecdótico | [Experiencia de curso terminado](https://www.reddit.com/r/LearnJapanese/comments/10715m1/review_i_finished_the_duolingo_japanese_course/) y [atajos con IME en Anki](https://www.reddit.com/r/Anki/comments/zetk3j/anki_does_not_accept_key_shortcuts_when_using/). | Relatos individuales/autoseleccionados: útiles para generar casos de prueba, no evidencia de frecuencia, calidad poblacional ni eficacia. |
| Implementación real | [Japanese learning app (GitHub)](https://github.com/rafisudrajat/japanese-learning-app), consultado como ejemplo de repositorio/procedencia. | Ejemplo de implementación/datos; no fuente de autoridad lingüística, licencia de contenido ajeno ni calidad pedagógica. |

No copiar texto, ilustraciones, grabaciones ni datos protegidos de estas fuentes.
Las referencias sustentan criterios y preguntas de revisión; las decisiones de
orden y agrupación descritas aquí son inferencias operativas de Shirube y quedan
sujetas a autoría curricular/revisión de Sol.
