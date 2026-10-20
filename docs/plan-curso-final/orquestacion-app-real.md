# Shirube real: alcance, orquestación y propuesta de goal

Fecha: 2026-10-15. **Estado: goal global activada el 2026-10-15; ejecución en curso.**
El usuario cierra la evaluación visual y solicita organizar la app real, todo el
temario, unidades y una imagen distinta por cada unidad. La dirección visual
aprobada se conserva. Este documento concreta los seis hitos existentes en
[construcción del curso completo](../construccion-del-curso-completo.md);
no establece otro tablero de estado.

## Decisión de modo

Recomendación: **una goal global para la app y el curso completos, con hitos
internos verificables**. Una solicitud normal basta para esta investigación y
propuesta. La ejecución abarca contratos, migración, contenido, imágenes, audio,
repasos y perfiles: la siguiente acción depende de lo aprendido en cada hito.
No requiere una goal por fila, unidad, portada o lote.

La [documentación oficial de OpenAI](https://developers.openai.com/cookbook/examples/codex/using_goals_in_codex)
recomienda objetivos persistentes con resultado, comprobación, límites y criterio
de finalización para trabajos de varios turnos. No implica que sea obligatorio
usarla para construir una app ni garantiza terminar autoría/revisión por activarla.
La investigación original recomendó el modo; el usuario activó después la goal.
El estado vigente de ejecución vive en `docs/estado-actual.md`.

## Alcance de producto

- Una aplicación y motor compartidos con la UI aprobada; PC, tableta y móvil,
  teclado/mouse completos, Enter y composición IME respetada.
- Todo el índice editorial trazable a unidades, lecciones, objetivos por
  modalidad, tareas y recursos. Los 258 capítulos/1604 subtemas no se convierten
  automáticamente en ese mismo número de unidades ni en contenido listo.
- Unidades que enseñan antes de evaluar: presentación, ejemplos, apoyo,
  recuperación escrita, aplicación y repaso. Familias reutilizables; autoría de
  cada contenido y variantes/sentidos con revisión registrada.
- **Una portada visualmente distinta por unidad real (`P = U`)**. Recursos
  didácticos y audio según su función; no una imagen por cada pregunta. Selección
  de ilustración vectorial existente con procedencia/permiso, sin generar arte
  de IA ni asumir compras/encargos. Revisión por lote y control de duplicados.
- Intentos reales, ayudas/correcciones separados y progreso por objetivo y
  modalidad; porcentajes observados con denominador/cobertura. Probabilidad de
  recuerdo solo si existe un modelo/historial/calibración adecuados.
- Hasta cinco personas con progreso separado y respaldo recuperable. Primero
  aislamiento/versionado local; autenticación/sincronización/despliegue remoto
  según los requisitos de uso y [la estrategia existente](../metodo-adaptativo-frecuencia-kanji-y-despliegue.md).

## Brechas observadas que determinan el orden

| Hallazgo en el código actual | Trabajo necesario |
|---|---|
| UI aprobada en `prototipo-ui/`; `src/App.tsx` todavía consume el piloto. | Integrar componentes/flujo con contratos compartidos; galería como referencia aislada. Conservar paleta y conversor compartidos. |
| `beginner-course.ts` mezcla catálogo, evaluación y sesión; `content.ts` contiene muestras. | Fuente curricular versionada fuera de controladores; tipado/validación y adaptador compartido. No copiar los arrays a otra vista. |
| `Unit` de `content.ts` tiene modalidad única y preguntas con un objetivo; `responseSpecs` es un mapa cerrado por pregunta. | Separar unidad, objetivos por modalidad, actividad y especificación de respuesta en datos. Una unidad admite varias modalidades sin inferirlas. |
| Evaluadores/outcomes distintos: piloto `exact-pilot-v1` y UI `typed-target-v2`. | Contrato de evaluación versionado, variantes y sentido; conservar `redirected`, pendientes y ayuda sin reinterpretar eventos antiguos como nuevos aciertos. |
| `store.ts` guarda una entrada `'pilot'`; un `profileId` interno no aísla varios perfiles. | Almacenamiento por perfil, selección explícita, control de revisión/conflictos y migración; no simular cinco personas con cinco nombres sobre un mismo snapshot. |
| `backup.ts` valida manifiestos exactos y respaldos v1/v2 del piloto. | Preparar compatibilidad/migración antes de cambiar IDs/datos; exportación/restauración del formato nuevo y recuperación del anterior. |
| UI usa `shirube.ui.beginner.v1`; la base usa IndexedDB. | Inventariar ambos, conservar originales y definir mapeo/compatibilidad por tarea y objetivo. No fusionar ni borrar automáticamente el historial. |
| Seis SVG decorativos y dos WAV sintéticos de borrador. | Catálogo real `coverMediaId`/recursos, derechos, hashes y revisión; no declararlos suficientes para el curso completo. |
| Propuestas heurísticas erróneas de cobertura, p. ej. vocales como estrategia cultural. | Mantenerlas no adoptadas; redactar objetivos y mapeo editorial revisados. Un encabezado no genera un requisito pedagógico. |

La inspección es estática y de contratos. Las comprobaciones de UI anteriores
conservan fecha/alcance; este encargo no ejecuta otra batería ni integra código.

## Hitos y criterios de cierre

| Hito global | Entrega concreta | Evidencia necesaria |
|---|---|---|
| 1. Inventario y partición editorial | Mapeo por ID de todos los temas; primeras unidades concretas y briefs de portadas; estados/carencias consultables. | Ningún ámbito perdido; vínculos correctos; capítulos, unidades y objetivos diferenciados. El inventario no se presenta como curso redactado. |
| 2. Contratos y base real | Fuente de contenido, tareas/evaluadores, medios y eventos versionados; UI integrada; datos por perfil y respaldo. | Recorrido empezar→responder→ayuda/corrección→pausar/recargar→restaurar; fechas/eventos conservados y perfiles aislados. |
| 3. Familias completas | Decodificación, léxico/variantes, comprensión escrita/auditiva y otras familias que el curso necesite; evidencia específica. | Una implementación reutilizada por datos en casos representativos. Habla/trazo no se califican sin criterio validado ni bloquean teclado/mouse. |
| 4. Producción del curso por lotes | Fundamentos, N5, N4, N3, N2, N1 y campos transversales según requisitos; contenido, portadas únicas y audio de cada lote. | Cobertura efectiva deduplicada, objetivos y requisitos sin ciclos, variantes/recursos revisados, estados por modalidad; `P = U` para unidades disponibles. |
| 5. Uso compartido real | Hasta cinco perfiles; operación local/remota según la entrega, guardado y recuperación robustos. | Aislamiento, copias, conflictos/migración y funcionamiento en dispositivos/IME relevantes. No confundir perfiles locales con sincronización. |
| 6. Entrega y mantenimiento | App empaquetada, documentación de modificación, manifiestos de contenido/recursos y evidencia por versión. | Criterios del alcance cerrado, deudas externas visibles y aprobación necesaria para cualquier publicación externa concreta. |

Primera entrega útil: las unidades iniciales de vocales, vocales seguidas y fila
K con aplicaciones tempranas, desde el motor real. No esperar a cerrar toda una
banda para ofrecer una tarea cuyos requisitos ya existen. Después ampliar las
familias y producir lotes; no solicitar otra goal por cada bloque.

## Reparto de agentes y eficiencia

En este entorno hay tres plazas: coordinador y hasta dos subagentes. Mantener
encargos Luna high acotados, contexto nuevo por área y propiedad exclusiva de
archivos. No equivale a ahorrar tokens en cualquier tarea: delegar solo trabajo
independiente que compense coordinación.

1. **Coordinador:** contratos entre áreas, integración, decisiones, estado vigente
   y revisión. Mantiene una sola fuente de progreso en `estado-actual.md`.
2. **Datos/motor:** contenido fuera de controladores, evaluadores/evidencia,
   requisitos y persistencia. Primera tarea: contrato de entidades/versiones y
   compatibilidad. UI depende de ese contrato; no editarlo en paralelo sin acuerdo.
3. **UI/recursos o autoría:** componentes sobre el contrato acordado, navegación y
   medios; después lotes editoriales e inventario de portadas. Reasignar según
   el hito en vez de mantener agentes leyendo todo el repositorio.

Para investigar, recuperar lo ya documentado y abrir solo las fuentes que faltan
o contradicen el plan. Scripts cuentan IDs/hashes; agentes redactan/analizan lo
que requiere criterio. La consulta del ledger por ID evita cargar sus 4,8 MB en
el contexto. Los cambios usan la [plantilla de funcionalidad](../funcionalidades/PLANTILLA.md)
y la [guía de modificación](../desarrollo/guia-de-modificaciones.md).

## Dependencias externas y definición de terminado

La app puede crecer mientras se autoran/revisan los lotes. Una unidad pasa a
disponible con objetivos/variantes, actividades/evaluación, requisitos, portada y
medios necesarios revisados y con permisos registrados. La revisión de japonés,
audio y recursos debe identificar quién revisó y qué aprobó. Generar archivos o
completar un formulario no cumple ese requisito.

Si falta revisión, fuente o permiso, registrar el pendiente por entidad y avanzar
otras partes disponibles. No marcar completa la goal global porque acabó la
primera tanda o porque todo el índice figura en el catálogo. No fabricar
probabilidades, revisores, confianza o capacidad gráfica de una colección.

## Goal global redactada

El usuario pidió una goal que cubra todo, orqueste agentes eficientemente y cierre
los apartados en orden. La especificación completa vive en
[goal-global.md](goal-global.md): orden técnico y de pantallas, curso por lotes,
reparto de agentes, documentación y criterios de finalización. Es el texto
canónico para activar; evita mantener otra copia parcial aquí. La goal fue activada posteriormente por el usuario; esta especificación conserva
el alcance y el estado operativo se consulta en `docs/estado-actual.md`.

## Investigación contrastada en este encargo

- **Código del proyecto:** un agente exploró contratos, evaluadores, guardado y
  respaldo, sin modificar la app. La tabla de brechas identifica los archivos
  dueños; no presupone compatibilidad entre los dos formatos actuales.
- **Objetivos y contenido:** JF/Irodori y la especificación editorial ya consultada,
  enlazados en [unidades y portadas](unidades-y-portadas.md). Se aprovechan sus
  criterios para objetivos comunicativos, sin afirmar que una tarea de kana
  acredite una competencia comunicativa completa.
- **Autores en GitHub:** [ricecooker de Learning Equality](https://github.com/learningequality/ricecooker)
  documenta la preparación de canales de contenido para Kolibri. Es referencia
  de una canalización de datos/recursos; no se añade su infraestructura a Shirube.
  [react-open-doodles](https://github.com/lunahq/react-open-doodles/blob/master/README.md)
  muestra un adaptador de terceros sobre arte de Pablo Stanley; la licencia del
  componente no sustituye la licencia del arte. No se incorpora la dependencia.
- **Experiencias recientes de alumnos:** en
  [Bunpro Community, septiembre 2026](https://community.bunpro.jp/t/learn-queue-is-serving-deck-items-in-kana-order-instead-of-deck-order/218972)
  usuarios describen una cola que ignora el orden de las lecciones en una beta.
  Es un reporte, no una reproducción local ni prueba de defecto global. Implica
  comprobar que el selector de Shirube respeta requisitos/orden declarado y no
  ordena alfabéticamente las tareas por accidente.
- **Reddit, abril 2026:** un
  [principiante describe vocabulario en kanji aún desconocidos](https://www.reddit.com/r/LearnJapaneseNovice/comments/1sd65l2/starting_to_learn_japanese/).
  Las respuestas proponen caminos diferentes; no hay consenso ni ensayo. La
  decisión de Shirube es separar significado, lectura kana/kanji y apoyos para
  no pedir una habilidad todavía no presentada.
- **Arte y derechos:** se consultaron páginas actuales de autores/licencias de
  Open Doodles, Open Peeps, unDraw, Storyset y DrawKit. Los permisos no prueban
  calidad visual ni cantidad suficiente para todo el curso. No se presentan
  hilos de 2020/2024 como recomendaciones actuales ni se afirma que una licencia
  prohíba toda app sin atender su texto y el uso concreto.

Resultado: conservar la tecnología existente y ampliar contratos compartidos,
con contenido por lotes, requisitos explícitos y revisión de recursos. Es una
decisión de diseño para este repositorio, no una superioridad demostrada por
popularidad, marketing o número de estrellas.
