# Prerrequisitos disponibles y evidencia en tareas complejas

Investigación: 11 de octubre de 2026. Propuesta para Shirube; todavía no implementada. Complementa [bloques y dominio](aprendizaje-por-bloques-y-dominio.md) y [evidencia y memoria](evidencia-memoria-y-repasos.md).

## 1. Dos planos separados

El currículo declara las capacidades necesarias para una actividad. El estado del alumno indica qué evidencia existe de que puede utilizarlas en la modalidad y condiciones exigidas. Estar en N3 no acredita automáticamente todas las capacidades de N5 y N4, y una revisión vencida no demuestra por sí sola desconocimiento.

Una dependencia es una declaración editorial que debe revisarse. No todo contenido anterior es requisito de todo contenido posterior. No imponer saber escribir un kanji a una actividad exclusivamente auditiva.

## 2. Hallazgos y fuentes contrastadas

| Fuente | Aporte | Límite |
|---|---|---|
| [CMU: evaluar conocimientos previos](https://www.cmu.edu/teaching/designteach/teach/priorknowledge.html) | Evaluar bases permite ajustar dificultad y apoyo; distingue observación directa de autoinforme | Guía educativa, no política calibrada para Shirube |
| [CMU DataLab: componentes de conocimiento](https://www.cmu.edu/datalab/getting-started/key-concepts.html) | Actividades pueden involucrar varias habilidades; errores y ayudas orientan el diagnóstico | El modelo de habilidades es una hipótesis revisable, no una lectura directa de la mente |
| [National Research Council: evaluación](https://www.nationalacademies.org/read/10019/chapter/2) | Las inferencias deben conectar el modelo de conocimiento con observaciones válidas | Una tarea no justifica cualquier inferencia sobre sus componentes |
| [National Research Council: aprendizaje y transferencia](https://www.nationalacademies.org/read/9853/chapter/15) | La evaluación y el uso en diversos contextos ayudan a observar transferencia | No ofrece un número universal de preguntas para acreditar dominio |
| [AERO: mastery learning](https://www.edresearch.edu.au/guides-resources/practice-guides/mastery-learning-practice-guide-full-publication) | Secuenciar objetivos, comprobar comprensión y ofrecer recuperación y revisión | Hay que adaptar las prácticas al área y condiciones del estudiante |

El contraste técnico incluye [Koedinger y colaboradores: Fair Blame Assignment in Student Modeling, EDM 2011](https://pact.cs.cmu.edu/pubs/Koedinger%2C%20Pavlik%2C%20Stamper%2C%20Nixon%2C%20%26%20Ritter%20-%20edm2011.pdf), sobre atribución de errores en tareas que combinan habilidades, y [pyBKT, EDM 2021](https://arxiv.org/abs/2105.00385), sobre seguimiento probabilístico. Estos modelos no convierten una respuesta observada en certeza de dominio. Su aplicación en Shirube requeriría validación; inicialmente se propone diagnóstico explícito.

La política siguiente es una síntesis propuesta para la app. No atribuir sus estados o umbrales específicos a estas fuentes.

## 3. Contrato de la actividad

Separar:

- **Objetivos nuevos:** lo que se introduce y explica antes de pedir ejecución.
- **Requisitos obligatorios:** bases necesarias en esta modalidad.
- **Apoyos:** glosario, furigana, ejemplo o modelo disponible.
- **Objetivos observables:** capacidades sobre las que la respuesta permite recoger evidencia.

Las categorías pueden solaparse: un requisito también puede quedar evaluado, pero no ocurre por el mero hecho de aparecer. Un apoyo que revela la respuesta objetivo invalida la prueba independiente de esa capacidad.

No admitir novedades incidentales sin declarar en actividades de adquisición. Las lecturas de inmersión tienen otro contrato: pueden incluir desconocidos con apoyos, sin presentarlos como conocimientos ya demostrados.

## 4. Decisión al iniciar un bloque

Clasificar cada requisito obligatorio mediante evidencia por modalidad, ayudas, fecha, errores recientes y memoria cuando el modelo sea aplicable:

| Estado operativo | Significado | Acción |
|---|---|---|
| Disponible según evidencia | Evidencia pertinente y suficiente para la exigencia | Continuar sin examen redundante |
| Incierto | Evidencia antigua, insuficiente o de otra condición | Diagnóstico breve dirigido |
| Dificultad observada | Error atribuible reciente y recuperación pendiente | Recuperación local antes de exigir la base |
| No adquirido | No hay adquisición demostrada | Enseñar su bloque previo o validar por diagnóstico adecuado |

El tiempo puede mover una capacidad hacia incertidumbre; no fabrica un error observado. La probabilidad de recuerdo de una tarjeta es solo una señal, no una medida completa del dominio de una estructura.

Los criterios de suficiencia y antigüedad dependen de capacidad y consecuencias del fallo. No fijar un porcentaje único para todo el currículo.

## 5. Diagnóstico breve, adaptativo y suficiente

Evaluar solo las bases dudosas necesarias para la actividad inmediata. Priorizar las que impedirían comprender el objetivo nuevo. No volver a examinar todos los ancestros del grafo al empezar cada capítulo.

Un acierto aislado de opción múltiple no tiene por qué cerrar una duda. El diagnóstico continúa hasta el criterio pertinente de evidencia, cambia de presentación si es necesario y respeta el límite de carga. Si no resuelve la incertidumbre, solicita práctica o apoyo; no inventa certeza.

Si falta adquisición, la recuperación se convierte en enseñanza del bloque previo y se mantiene la preferencia de un solo bloque nuevo activo. Si la base ya se aprendió, puede bastar una reactivación breve dentro de la misma sesión.

## 6. Atribución del resultado

Una respuesta correcta en una tarea compleja acredita el objetivo integrado y puede aportar evidencia a componentes concretos, siempre que sean necesarios, observables y no revelados por ayudas. No actualizar automáticamente todas las filas, palabras y reglas del contexto ni marcar todos los ancestros como dominados.

Un error global tampoco degrada todos sus componentes. Registrar incertidumbre y, cuando haga falta, ofrecer preguntas que separen posibles causas.

Ejemplo: una respuesta equivocada sobre un diálogo puede deberse a vocabulario, estructura, interpretación o audio. Antes de repetir gramática, comprobar la causa probable con un diagnóstico más simple.

La familiaridad con una palabra completa puede permitir reconocerla sin decodificar conscientemente cada carácter. Esa respuesta puede acreditar lectura de la palabra, sin demostrar reconocimiento aislado de todos sus kana.

## 7. Ejemplo de progresión

Un bloque propone aprender una función de una forma condicional, con una actividad como `雨が降ったら、出かけません`.

El recurso declara la función nueva y las bases necesarias: vocabulario, formas verbales y capacidades de lectura o escucha según presentación. Si la función del condicional ya se aprendió antes, el objetivo del nuevo bloque debe ser una extensión concreta, no etiquetar toda la forma como nueva.

Si el alumno tiene evidencia suficiente de las bases, empieza el bloque. Si duda sobre la negación, realiza una comprobación breve. Si falla, recupera la negación y vuelve a una prueba separada antes de integrar la novedad. No repite el nivel completo ni todas las filas.

Responder correctamente con furigana no acredita lectura sin furigana. Comprender por escrito no acredita la misma comprensión auditiva. El apoyo puede permitir una actividad de comprensión, pero no sustituye requisitos cuando precisamente se evalúa la lectura del kanji.

## 8. Algoritmo y consecuencias en el grafo

```text
prepare(activity, learner):
    resolver requisitos obligatorios de esta modalidad
    obtener evidencia pertinente por requisito
    clasificar: disponible / incierto / dificultad / no adquirido
    si hay referencias faltantes: bloquear esa actividad y diagnosticar contenido
    si falta adquisición: seleccionar bloque previo o diagnóstico de entrada
    si hay dificultad observada: seleccionar recuperación local
    si hay incertidumbre crítica: seleccionar diagnóstico dirigido
    si requisitos están disponibles: permitir actividad
    si un apoyo permitido satisface una necesidad de ejecución:
        permitir variante apoyada sin acreditar la capacidad revelada
```

Cuando falla una base, marcar riesgo en las actividades que la necesitan; no borrar su adquisición histórica ni revocar automáticamente todos los bloques descendientes. Otras actividades independientes o variantes con apoyos válidos pueden continuar. La ruta del usuario sigue un bloque nuevo activo: no se abren novedades adicionales para eludir una base indispensable.

## 9. Almacenamiento y eficiencia

En D1 conservar intentos, evidencia atribuida, estado de recuperación y motivos de elegibilidad. Mantener separados requisitos editoriales y estado personal. La justificación debería ser explicable: «Esta actividad necesita comprender negación; su última comprobación falló».

Usar índices por usuario/habilidad y por dependientes. Recalcular decisiones afectadas tras nueva evidencia, en lugar de escanear todo el historial. Guardar versiones de actividad y política, y deduplicar eventos.

Con cinco usuarios, empezar con reglas explícitas y diagnósticos revisados. No entrenar un modelo profundo propio con una muestra insuficiente. Un modelo probabilístico posterior deberá demostrar calibración y beneficio sobre estas reglas, y no sustituir el contrato curricular.

## 10. Criterios de verificación

- Superar una actividad avanzada no aprueba automáticamente todos sus requisitos.
- Fallarla no degrada todas las capacidades involucradas.
- Una base vencida puede comprobarse sin borrarle adquisición.
- Los apoyos no acreditan lo que revelan.
- Solo se comprueban las bases pertinentes para la actividad, con carga limitada.
- Una recuperación permite volver al bloque sin reiniciar el nivel.
- Una dependencia incorrecta puede detectarse y corregirse editorialmente.

Estado: investigación y propuesta documentadas; pendientes implementación y calibración con ejemplos del temario.
