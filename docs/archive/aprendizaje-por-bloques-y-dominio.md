# Aprendizaje por bloques coherentes, evidencia y repaso continuo

Fecha: 11 de octubre de 2026. Propuesta investigada para Shirube; no implementada. Concreta las preferencias del usuario y complementa [evidencia y memoria](evidencia-memoria-y-repasos.md) y [arquitectura](arquitectura-aprendizaje-investigacion.md).

## 1. Política principal

Mantener un solo bloque nuevo activo. Enseñarlo de forma gradual, practicar sus elementos y comprobar su objetivo completo antes de abrir el siguiente bloque de la ruta. Los repasos de conocimientos anteriores pueden aparecer durante el trabajo del bloque y después de completarlo, sin necesidad de terminar una sesión ni esperar al día siguiente.

El bloque es una unidad coherente de enseñanza; cada habilidad conserva su evidencia individual. El bloque no es necesariamente un capítulo del índice ni una cantidad fija de tarjetas.

Se distingue dominio inicial suficiente para avanzar de retención confirmada posteriormente. La aplicación no promete certeza absoluta ni dominio permanente.

## 2. Fundamento y límites de la investigación

| Técnica | Aplicación propuesta | Límite |
|---|---|---|
| Mastery learning | Objetivos explícitos, evaluación y apoyo correctivo antes del avance | Evidencia de distintos contextos educativos; no valida automáticamente una política concreta de japonés |
| Recuperación activa | Pedir una respuesta antes de mostrar la solución | Un acierto aislado puede ser azar o familiaridad |
| Espaciado dentro de sesión | Separar las recuperaciones con actividades intermedias | No sustituye la comprobación posterior de retención |
| Reaprendizaje sucesivo | Volver a recuperar en ocasiones posteriores | Sobrerrepetir inicialmente no siempre es el uso más eficiente del tiempo |
| Práctica con variantes y contraste | Cambiar orden, ejemplos y distractores; trabajar confusiones específicas | El efecto de mezclar depende de la tarea; no mezclar novedades indiscriminadamente |

Fuentes:

- [EEF: mastery learning](https://educationendowmentfoundation.org.uk/education-evidence/teaching-learning-toolkit/mastery-learning): objetivos, seguimiento y apoyo para alcanzar el dominio antes de avanzar; síntesis educativa, no ensayo de Shirube.
- [Karpicke y Bauernschmidt, 2011](https://pubmed.ncbi.nlm.nih.gov/21574747/): en su experimento, separar recuperaciones favoreció la retención; no hubo superioridad intrínseca de intervalos crecientes frente a las otras distribuciones comparadas.
- [Vaughn, Dunlosky y Rawson, 2016](https://pubmed.ncbi.nlm.nih.gov/27027887/): en pares de palabras y reaprendizajes posteriores, elevar mucho el criterio inicial no mantuvo su ventaja; conviene reservar esfuerzo para práctica posterior.
- [Kim y Webb, 2022](https://onlinelibrary.wiley.com/doi/abs/10.1111/lang.12479): metaanálisis de segunda lengua; apoya el espaciado y muestra que el resultado depende de objetivos, actividades y demora de la evaluación.
- [Carvalho y Goldstone, 2014](https://pubmed.ncbi.nlm.nih.gov/25202296/): experimento de categorías visuales; los beneficios de práctica agrupada o intercalada dependen de la similitud. Su aplicación a kana es una hipótesis de diseño que requiere validación.

Estos trabajos respaldan principios. Los números y reglas operativas siguientes son propuestas iniciales de producto para pilotar, no umbrales científicos universales.

## 3. Contrato de un bloque

Cada bloque declara ID estable y revisión, capacidades objetivo, capacidades esenciales para avanzar, prerrequisitos, recursos de introducción, actividades, criterios de evidencia y una prueba de integración. Debe ser posible explicar su propósito en una frase.

Ejemplos: una fila de kana; distinguir una vocal breve y larga; comprender y usar una estructura para identificar objetos. Un tema como «viajes» normalmente requiere varios bloques.

Una fila puede enseñarse progresivamente sin exigir memorizar todos sus elementos al mismo tiempo. Presentar uno o pocos, practicarlos, integrar los demás y finalmente comprobar la fila completa. No abandonar la fila a medias para introducir otra novedad.

No añadir vocabulario desconocido como supuesto apoyo para comprobar kana. Puede utilizarse una combinación decodificable con instrucciones claras, sin exigir que el alumno conozca su significado. Si se enseña una palabra y su significado, ese es otro objetivo declarado.

## 4. Flujo de enseñanza

```text
seleccionar bloque elegible
    → explicar propósito y presentar ejemplos
    → introducir progresivamente los elementos
    → practicar con ayudas retiradas gradualmente
    → recuperar individualmente sin revelar la respuesta
    → volver a recuperar tras actividades intermedias
    → comprobar el bloque mezclando sus elementos
    → corregir únicamente las dificultades detectadas
    → abrir el siguiente bloque al cumplir el criterio
    → mantener los anteriores en el plan de repaso
```

El orden de las preguntas no debe permitir responder recitando una secuencia. Las variantes deben preservar qué habilidad se evalúa: ofrecer otra modalidad puede requerir otra evidencia.

## 5. Criterio inicial de avance

Para una habilidad discreta como reconocer un kana, una política inicial de piloto puede pedir tres recuperaciones correctas sin ayuda, distribuidas en distintas rondas. No cuentan como tres pruebas independientes tres repeticiones inmediatas del mismo ejercicio.

Requisitos adicionales del piloto:

- Por lo menos dos presentaciones o condiciones equivalentes que reduzcan memorización del ejercicio.
- Una recuperación en la ronda mixta del bloque.
- Separación definida por tiempo mínimo y actividades intermedias relevantes, según habilidad y carga; guardar ambas medidas.
- Ningún error esencial posterior pendiente de corrección y nueva comprobación separada.

Tres aciertos es una hipótesis inicial ajustable. Para comprensión gramatical se necesitan ejemplos contrastivos y aplicación; copiar el mismo criterio de kana sería insuficiente.

La regla de avance es una conjunción: **cada habilidad esencial satisface su criterio y el objetivo integrado del bloque se demuestra**. No promediar para que muchos aciertos en cuatro kana oculten que el quinto no se conoce. No exigir perfección permanente: el criterio se refiere a evidencia reciente suficiente y admite recuperación posterior.

Los objetivos opcionales o modalidades adicionales quedan visibles como pendientes, sin convertirse en requisitos ocultos. El alumno debe ver qué incluye el bloque que está completando.

## 6. Errores y apoyo correctivo

Un error no reinicia el bloque completo ni borra los aciertos históricos. Invalida la suficiencia actual de la evidencia afectada cuando corresponde. La app explica la confusión, ofrece una comparación breve, permite práctica guiada y vuelve a comprobar sin ayuda tras una separación.

Si un elemento falla repetidamente, cambiar la explicación o descomponer temporalmente la tarea. No resolverlo añadiendo indefinidamente la misma pregunta. Ofrecer pausa y guardar el punto exacto. No pasar automáticamente al siguiente bloque por cansancio ni mantener al alumno atrapado en un bucle.

Se permite terminar la sesión en cualquier momento. Al volver, se retoma el bloque activo con comprobación breve de lo ya trabajado, sin reiniciar todo por defecto.

## 7. Repasos dentro de una sesión

Hay tres tipos de actividad temporal:

1. Práctica guiada de una novedad: feedback y reconstrucción; no acredita recuerdo independiente.
2. Recuperación separada durante adquisición: permite valorar dominio inicial.
3. Revisión válida de memoria: puede actualizar FSRS y reprogramar, incluso el mismo día.

La separación entre sesiones no es una propiedad de la memoria. Cerrar y abrir la app no convierte automáticamente un intento en retención diferida. Se consideran el tiempo real y las condiciones del intento.

Ejemplo de sesión continua:

```text
bloque A → comprobación A → bloque B
          → repaso separado de A → continuar B
          → comprobación B → repaso pertinente → bloque C si procede
```

Los repasos mientras A aún está activo pueden usar material anterior y elementos ya introducidos de A. No introducir B para rellenar una espera antes de cumplir el criterio de A. Si no hay actividad útil, ofrecer una pausa; no fabricar trabajo ni novedades.

Las interrupciones de repaso deben respetar transiciones naturales de la explicación. El selector evita preguntar lo mismo consecutivamente, limita repeticiones y carga, y no posterga indefinidamente repasos relevantes.

## 8. Algoritmo propuesto

```text
next(snapshot, now):
    si hay dificultad persistente: ofrecer apoyo distinto o pausa
    si hay recuperación pendiente y ya cumple separación: seleccionarla
    si hay revisión prioritaria en un punto adecuado: seleccionarla
    si hay bloque activo:
        si falta presentación: introducir siguiente elemento del mismo bloque
        si falta evidencia individual: seleccionar prueba elegible
        si falta integración: seleccionar prueba del bloque
        si todos los criterios se cumplen:
            registrar adquisición inicial del bloque
            abrir siguiente bloque elegible, si el alumno desea continuar
        si no hay prueba separada disponible:
            practicar material conocido pertinente u ofrecer pausa
    en otro caso: seleccionar primer bloque elegible
```

Las prioridades no son absolutas sin límite: la política incorpora cuotas y espera acumulada para evitar que el repaso impida siempre terminar el bloque o que el contenido nuevo haga desaparecer el repaso.

## 9. Qué se guarda

Conservar en D1 el historial de intentos y el estado por habilidad; añadir estado persistente del bloque activo y de las comprobaciones pendientes:

- Bloque y revisión, elementos ya introducidos y fase de trabajo.
- Evidencias calificadas por habilidad/modalidad, con referencias a intentos.
- Fecha del último intento, última solución mostrada y actividades intermedias desde entonces.
- Separación mínima pendiente, confusiones, apoyo correctivo y resultado de integración.
- Fecha de adquisición inicial y confirmaciones posteriores.
- Estado FSRS por unidad de memoria, próxima revisión y política de calificación.

El ID de sesión sirve para contexto y estadísticas; no sustituye el reloj ni controla el avance. Una sesión larga puede incluir muchos repasos; varias sesiones cortas pueden formar parte del mismo proceso de adquisición.

Usar el historial como evidencia y los estados como proyecciones reconstruibles. No guardar «confianza 100 %» al completar un bloque. Mostrar «demostrado en esta sesión» y, después, «confirmado tras un intervalo», junto con necesidades actuales de repaso.

## 10. Relación con FSRS y con la ruta

El motor de dominio decide avance inicial; FSRS programa memoria. La documentación [FSRS](https://github.com/open-spaced-repetition/awesome-fsrs/wiki/The-Algorithm) contempla actualizaciones del mismo día. Una revisión válida puede ocurrir dentro de la sesión; las correcciones guiadas no deben inflar el historial como recuperaciones independientes.

Un bloque aprobado conserva su adquisición histórica. Un repaso fallido genera recuperación específica y puede impedir una actividad dependiente hasta restaurar la base necesaria, sin revocar automáticamente todos los bloques posteriores.

## 11. Verificación y piloto

Comprobar que una media no oculta un elemento desconocido, que la solución revelada no cuenta, que cerrar sesión no produce falsa confirmación, que el reenvío de un evento no duplica evidencia y que las modalidades no se acreditan entre sí.

Medir retención posterior, aplicación a ejemplos nuevos, errores por elemento, carga, bloqueos persistentes y tiempo hasta dominio inicial. Ajustar tamaño de bloque y criterio con esos resultados. No optimizar solo por número de bloques terminados.

Estado: propuesta investigada y documentada. Pendiente implementación, adaptación del temario a bloques y calibración mediante piloto.
