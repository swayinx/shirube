# Construcción del curso completo sin desarrollar cada bloque desde cero

> **Vigencia 2026-10-23:** Referencia de construcción y principios. La secuencia, los tamaños de ronda y el cierre vigentes son C00–C16/D14; no aplicar aquí órdenes de etapas anteriores. [Plan único](plan-maestro/plan-final-curso-completo.md).

Fecha de investigación: 2026-10-11. Propuesta de producto, todavía no implementada.
La especificación/catálogos/muestras del material se entregaron por petición explícita
en [material/README.md](material/README.md); no equivale a construir la plataforma.

Complemento obligatorio de alcance: `metodo-adaptativo-frecuencia-kanji-y-despliegue.md`.
El inventario y motor deben permitir aplicación temprana por requisitos,
frecuencia documentada y auditoría real de kanji; la UI no estima minutos.

Actualización 2026-10-15: UI aprobada, petición de app real y una portada distinta
por unidad. [Orquestación actual y propuesta de goal global](plan-curso-final/orquestacion-app-real.md)
y [partición inicial/portadas](plan-curso-final/unidades-y-portadas.md). Mantienen
los seis hitos de este documento; el primer lote no reduce el alcance global.

## Decisión

El objetivo de producto puede ser la app y el curso completos. La fila de vocales
es un primer caso verificable, no el alcance final ni un requisito de solicitar
una nueva goal por cada fila. Organizar el trabajo por capacidades compartidas y
lotes de contenido. Se puede mantener una goal global con hitos verificables.
No crear esa goal hasta que el usuario lo pida explícitamente.

Tener el índice de 258 capítulos y 1604 subapartados permite importar el catálogo
entero al inicio. No significa que existan 1604 lecciones redactadas, evaluadores
probados, audios revisados o conjuntos de respuestas alternativas completos.
La cantidad final de bloques didácticos se determinará por objetivos y requisitos;
no convertir automáticamente cada línea del índice en una sesión.

## Referencias revisadas y aplicación

| Referencia | Patrón observado | Aplicación propuesta en Shirube |
| --- | --- | --- |
| [Open edX: puntos de extensión](https://github.com/openedx/openedx-platform/blob/master/docs/concepts/extension_points.rst) | Un tipo XBlock permite muchas instancias con contenido y configuración diferentes. | Implementar por familia de ejercicios; nuevas instancias son datos. No incorporar su arquitectura completa. |
| [Anki: notas y tipos de tarjeta](https://docs.ankiweb.net/manual/getting-started) | Campos de una nota alimentan plantillas compartidas de pregunta y respuesta. | Separar contenido lingüístico, presentación, evaluación y evidencia. Anki no demuestra por sí solo dominio ni valida producción libre. |
| [Kolibri](https://github.com/learningequality/kolibri) y [ricecooker](https://github.com/learningequality/ricecooker) | Plataforma de aprendizaje y canalización automatizada de contenido educativo con importación y publicación. | Importar, validar, revisar y publicar lotes sin escribir pantallas por tema. No instalar su servidor como dependencia de esta app. |
| [H5P: recomendaciones por tipo de contenido](https://help.h5p.com/hc/en-us/articles/7505649072797-Content-types-recommendations) | Accesibilidad y limitaciones se revisan por tipo de interacción. | Cada familia necesita sus propias comprobaciones; una evaluación de texto no cubre escucha, habla ni trazos. |
| [MDN: planificar antes del código](https://developer.mozilla.org/en-US/docs/Learn_web_development/Howto/Design_and_accessibility/Thinking_before_coding) | Objetivos y restricciones orientan el proyecto y sus prioridades. | Inventario y criterios de aceptación antes de producir grandes cantidades de contenido. Es una guía de planificación, no un estándar de LMS. |
| [GOV.UK: entrega ágil](https://www.gov.uk/service-manual/agile-delivery) | Descubrir necesidades, probar supuestos, ampliar y operar. | Hitos con evidencia; no adoptar ceremonias ni plazos de un proyecto público. |

Estos repositorios son referencias de diseño. Revisar licencias antes de reutilizar
código. No se ha instalado, probado localmente ni adoptado ninguna de estas
plataformas durante esta investigación. Open edX advierte que operar la plataforma
no es simple: [repositorio principal](https://github.com/openedx/openedx-platform).
Para hasta cinco usuarios, recomendamos mantener la base ligera ya iniciada.

## Seis hitos de entrega

1. **Inventario de todo el curso y alcance comprobable.** Catalogar los capítulos
   existentes; para cada objetivo indicar habilidades, requisitos, explicación,
   práctica, evidencia, medios necesarios y estado. Medir cobertura y detectar
   carencias. No volver a investigar desde cero lo ya documentado.
2. **Base y contratos mínimos.** Implementar navegación, temas, teclado/IME,
   persistencia versionada, recuperación y exportación. Definir esquema de
   lección, ejercicio, medio e intento; validar referencias y requisitos mediante
   un grafo dirigido acíclico para dependencias obligatorias. Separar requisitos
   de relaciones de apoyo. Añadir contratos solo al aparecer una necesidad real.
3. **Motor con muestra representativa.** Completar el flujo explicación → práctica
   → comprobación → evidencia → repaso usando casos de distintas familias. El
   primer caso sigue siendo F.03.1. Incluir después una palabra/kanji en contexto,
   una oración con variantes, escucha y lectura con comprensión. Añadir prueba de
   habla o trazos si la entrega pretende evaluarlos; sin evaluador adecuado, deben
   quedar como práctica explícitamente no validada. Casos de niveles superiores
   pueden ser pruebas internas y no desbloquean contenido al principiante.
4. **Conversión del contenido por lotes.** Tras validar cada familia, reutilizarla
   para muchas lecciones. Preparar texto, respuestas, feedback y medios; ejecutar
   validadores en todo el catálogo y revisión lingüística antes de publicar. Los
   lotes pueden seguir Fundamentos, N5, N4, N3, N2 y N1, intercalando campos
   temáticos según requisitos. Dentro de una banda puede haber varios lotes.
5. **Beta real y acceso compartido.** Probar sesiones con usuarios, diferentes
   dispositivos, IME, audio, fallos de red/guardado y repasos. Integrar cuentas,
   aislamiento de progreso, sincronización y almacenamiento cuando se habilite el
   uso remoto de varias personas. Elegir hosting tras revisar requisitos y cuotas.
   Verificar exportación, restauración y migración antes de depender del sistema.
6. **Publicación y mantenimiento.** Automatizar comprobaciones en cada cambio,
   registrar versiones de contenido/evaluadores y migraciones, comprobar errores,
   rendimiento y coste real. Corregir y extender sin invalidar progreso previo.

Los hitos son la propuesta para Shirube, no una secuencia universal impuesta por
las fuentes. Accesibilidad, revisión, pruebas y registro de decisiones atraviesan
todos los hitos. No es necesario cerrar el curso entero para empezar a usar una
parte revisada, ni detener el desarrollo para pedir autorización por cada bloque.

## Cuánto trabajo se repite

- El motor compartido se construye inicialmente y evoluciona con necesidades
  comprobadas; no se reconstruye por capítulo ni por fila.
- Cada familia nueva requiere implementación y pruebas de su interacción y
  evaluación. La cantidad de familias no equivale a la cantidad de temas y no
  está cerrada de antemano.
- Cada lección necesita autoría y revisión de contenido, aun usando una plantilla.
  La generación automática no equivale a contenido revisado.
- Cada lote se valida completo de forma automática. La revisión lingüística de
  todo contenido publicado se combina con pruebas manuales representativas del
  funcionamiento compartido. Muestrear la UI no prueba todas las respuestas.
- Los repasos que hace el estudiante son parte del aprendizaje, no ciclos de
  desarrollo que deban solicitarse como tareas nuevas.

## Lista para evitar omisiones

Antes de declarar un lote listo, comprobar: objetivos observables y requisitos;
fuente y revisión del japonés; explicaciones y feedback; variantes aceptadas y
casos ambiguos; distinción entre ayuda y evidencia independiente; algoritmos de
repaso y reloj controlado; identificación y licencia de recursos; transcripciones
y alternativas; teclado/IME y foco; carga y errores; guardado, exportación y
restauración; versiones y migraciones; aislamiento de usuarios si aplica; build,
pruebas y cobertura por estado. Ningún conteo de temas reemplaza estas evidencias.

## Encargo sugerido para una goal global

> Crea una goal para construir Shirube como plataforma de aprendizaje del temario
> completo. Lee AGENTS.md, docs/continuidad-y-orden.md y
> docs/construccion-del-curso-completo.md. Trabaja por los seis hitos de este último
> documento: inventario total, base, motor validado con casos representativos,
> conversión por lotes, beta con acceso compartido y publicación. Reutiliza los
> mecanismos por familia de ejercicios; no crees código por cada bloque. Mantén
> todo el temario catalogado y registra cobertura, pruebas y pendientes. Distingue
> contenido de referencia, borrador, revisado y disponible; no declares completo
> un lote sin comprobar sus criterios. Continúa entre hitos sin pedirme que
> solicite cada bloque. No uses skills de UI.

Este texto propone la goal; no la activa ni autoriza por sí solo la publicación
externa o el alta de servicios.
