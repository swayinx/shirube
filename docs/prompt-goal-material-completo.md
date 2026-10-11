# Encargo preparado: definir el material completo de Shirube

Este archivo conserva el prompt del encargo. Activado por petición explícita el
2026-10-11; especificación entregada y auditada, con carencias de producción
explícitas. Resultados y estado en `material/README.md` y `material/estado.md`.
El texto siguiente es reutilizable; no crea una segunda goal.
Alcance: especificar y auditar el material del curso completo. Producir muestras
representativas y catálogos; la autoría masiva y la implementación de la app serán
encargos posteriores. Definición completa no significa contenido entero revisado.

## Prompt para copiar o referenciar

Trabaja en `/home/chris/Projects/shirube`. Crea una goal con este objetivo:

**Dejar definida, investigada y verificable la especificación de material de
Shirube desde Fundamentos hasta N1, incluyendo aplicación temprana de conocimientos,
conversaciones, vocabulario, kanji, medios, evaluación y repaso. Cubrir el temario
existente sin reconstruirlo ni limitar el método a las vocales.**

Lee primero AGENTS.md y los tres documentos de continuidad, construcción del curso
y método adaptativo que referencia. Después consulta selectivamente el temario y
la investigación existente. No cargues todo el repositorio en cada turno.

### Resultados exigidos

1. **Especificación del material.** Define objetivos observables, habilidades,
   contenidos de apoyo, tipos de actividad y evidencia necesaria. Distingue
   explicación, práctica guiada, evaluación independiente y repaso. Define qué
   debe contener una lección lista, una conversación y un elemento de vocabulario
   o kanji. Usa esquemas compartidos y ejemplos; evita repetir descripciones por
   cada subapartado. Cubre lectura, escucha, producción escrita, entrada por teclado,
   escritura manual y habla; indica qué puede validarse automáticamente y qué
   necesita revisión o queda como práctica sin evaluación concluyente.
2. **Aplicación de conocimientos en todo el recorrido.** Investiga oportunidades
   para aprovechar recursos ya conocidos: palabras decodificables, expresiones
   funcionales, combinaciones nuevas, familias léxicas, colocaciones, lectura,
   situaciones, resúmenes, argumentación, registro y transferencia entre contextos.
   Documenta al menos tres casos distintos por banda F/N5/N4/N3/N2/N1. Cada caso
   debe indicar conocimientos previos, novedad, actividad concreta, apoyo permitido
   y cómo comprobar aprendizaje sin atribuir dominio a componentes no observados.
   La etiqueta de nivel no bloquea una actividad accesible. No exigir conocer el
   objetivo nuevo como requisito para enseñarlo. Tampoco presentar todos los
   candidatos elegibles de golpe. Investiga más casos que los ejemplos del usuario.
3. **Conversaciones naturales.** Diseña una matriz de situaciones para todas las
   bandas: saludos, aclaraciones/reparación, compras, comida, desplazamientos,
   relaciones, estudio, trabajo, servicios, opiniones, desacuerdo y negociación,
   ampliando complejidad y registro según corresponda. No fuerces todos los temas
   en todos los niveles ni confundas N1 con hablar siempre formalmente. Incluye
   dos diálogos modelo por banda N5–N1 y microinteracciones iniciales. Identifica
   interlocutores, propósito, cortesía, elipsis, turnos, alternativas naturales,
   requisitos, transcripción y necesidades de audio. Incluye una variación que
   compruebe transferencia, no solo memorización. Revisa con fuentes lingüísticas;
   una revisión por IA no equivale a revisión humana nativa.
4. **Vocabulario, expresiones y kanji.** Establece una política de prioridad por
   utilidad, frecuencia oral/escrita, dispersión, requisitos y objetivos personales
   o de examen. Identifica fuentes, versiones y permisos antes de importar datos.
   No deduzcas frecuencia de frases multiplicando frecuencias de palabras. Construye
   un inventario candidato deduplicado de kanji por banda desde fuentes utilizables;
   registra discrepancias y carácter editorial de las etiquetas JLPT. Cuenta
   caracteres nuevos y acumulados con scripts, y relaciona palabras/lecturas que
   deban enseñarse. Si una fuente no permite uso o no permite verificar asignación,
   documenta la carencia y su alternativa sin rellenarla inventando datos. No
   presentes cantidades aproximadas como requisitos oficiales ni una lista de
   terceros como frecuencia real de aparición en exámenes. Separa inventario
   candidato de material revisado y listo. Para vocabulario define fuentes y
   selección por banda; no redactes miles de fichas solo para llenar cantidades.
5. **Contrato multimedia y evaluación.** Define IDs, procedencia, licencia,
   transcripción/alternativa, estado de revisión y asociación a objetivos. Especifica
   cuándo se necesita audio, imagen, diagrama de trazos o texto y qué información
   no debe revelar un apoyo durante una prueba. No generar audios/imágenes de todo
   el curso en esta goal. Prioriza respuestas escritas y alternativas válidas;
   distingue ambigüedad, ayuda, corrección, IME y límites de evaluación de habla o
   trazos. Define cómo recoger evidencia y alimentar el repaso por habilidad.
6. **Cobertura y plan de producción.** Genera desde el temario una matriz compacta
   que cubra sus 258 capítulos y 1604 IDs de subapartado mediante referencias y
   agrupaciones explícitas. Relaciona objetivos, familias de material, requisitos,
   estado y carencias. No crees una pantalla ni una plantilla distinta por tema.
   Presenta lotes de producción ordenados por dependencias y criterios de aceptación,
   sin estimaciones de minutos, horas o duración de sesiones. Conserva la ruta
   local primero y posterior migración a cuentas/backend Cloudflare; especifica
   compatibilidad de IDs y datos, sin implementar ni desplegar infraestructura.

### Ejecución eficiente

- Modelo principal recomendado: GPT-6.1 Sol, Medium. High solo para decisiones o
  revisión difíciles, si el cliente permite cambiarlo; no asumir cambios invisibles.
- Puedes delegar tareas independientes y acotadas a GPT-6 Luna, High: extracción,
  normalización y comprobaciones sobre fuentes ya elegidas. Cada agente recibe un
  encargo breve, archivos asignados y criterio de salida; no todo el historial.
  No delegues el mismo problema a varios agentes ni conviertas al coordinador en
  un proceso que solo espera. Si no puedes elegir modelo, continúa secuencialmente
  y registra esa limitación; no simules ahorro.
- Scripts para conteos, deduplicación, referencias y esquemas. IA para decisiones
  pedagógicas y revisión lingüística. No gastar razonamiento en enumeración mecánica.
- Reutiliza las fuentes ya guardadas, verifica las afirmaciones que lo necesiten y
  busca solo para resolver vacíos concretos. Prioriza JLPT/Japan Foundation/NINJAL,
  investigación original y documentación de los proyectos. Contrasta decisiones
  pedagógicas centrales con fuentes diferentes; no exijas investigación repetida
  por cada ejemplo. Detén la búsqueda cuando haya evidencia suficiente, registrando
  incertidumbres y evitando investigación recursiva sin criterio de cierre.
- Guarda resultados en archivos estructurados por banda/catálogo y pocos Markdown
  de decisiones. Fuente y versión en un registro común; evita copiar la misma
  explicación o cita cientos de veces. No imprimas catálogos enteros en el chat.
- Mantén un estado breve con completado, pendiente, evidencia y siguiente acción.
  En cada continuación retoma el primer pendiente; no reescribas todo el plan.
- No uses Max/Ultra, generación multimedia masiva ni ejecuciones API de pago por
  defecto. Respeta cualquier presupuesto que el usuario configure; no inventes
  una cuota ni prometas ahorros exactos. Antes de agotar un límite conocido,
  preserva entregables y estado. Presupuesto agotado no significa objetivo completo.

### Reglas y cierre

No usar skills de UI. No modificar la app salvo scripts mínimos necesarios para
validar catálogos. No imponer minutos ni calificar velocidad/inactividad; conservar
fechas reales para repasos. Mantener separados escritura manual, teclado, lectura,
escucha y habla. Pistas/correcciones no son recuperación independiente.

Concluye cuando existan especificación, matriz total trazable, casos y diálogos de
todas las bandas exigidas, inventario candidato de kanji contado, contratos de
medios/evaluación, fuentes/licencias y plan de producción; ejecuta las comprobaciones
de IDs, referencias, duplicados y requisitos. Si falta un entregable exigido,
informa el faltante y deja el objetivo pendiente; no llames completo al curso por
tener la especificación. No prometas certeza de dominio ni garantía de aprobar JLPT.

Entrega un resumen breve con archivos, hallazgos, verificaciones y pendientes de
validación humana o autoría. No pedir que el usuario vuelva a solicitar cada bloque.

## Motivo de la distribución de modelos

Recomendación consultada el 2026-10-11: [modelos de OpenAI](https://learn.chatgpt.com/docs/models).
La documentación recomienda Sol para trabajo complejo prolongado y Luna para
trabajo acotado repetitivo; mayor esfuerzo consume más tokens. Medium para esta
coordinación es una elección inicial que debe ajustarse si hay errores concretos.
La [guía de optimización](https://developers.openai.com/api/docs/guides/cost-optimization)
respalda ajustar modelos y reducir uso innecesario. Sus mecanismos/precios de API
no se trasladan automáticamente al consumo de una goal en Codex. No hay medición
que permita prometer aquí una reducción exacta de créditos o tokens.
