# Evidencia de aprendizaje, memoria y almacenamiento

Investigación: 11 de octubre de 2026. Propuesta para Shirube, todavía no implementada. Complementa [la arquitectura](arquitectura-aprendizaje-investigacion.md).

## 1. Qué significa saber algo

No existe una comprobación infalible. El sistema observa actuaciones concretas y estima conocimiento y recuerdo; no observa directamente la mente. Una respuesta correcta puede deberse a conocimiento, ayuda, memorización del ejercicio o azar.

Separar tres conceptos:

- **Evidencia de adquisición:** qué capacidad se demostró, en qué modalidad y condiciones.
- **Recuperabilidad:** estimación de recordar un elemento en el momento actual.
- **Transferencia:** capacidad de aplicar lo aprendido en ejemplos distintos de los practicados.

Una probabilidad de recuerdo de una tarjeta no es un porcentaje de dominio de japonés. Tampoco una marca de capítulo completado acredita todas sus habilidades.

## 2. Protocolo de evidencia

Secuencia propuesta, configurable por habilidad:

1. Introducción y práctica con ayudas registradas.
2. Recuperación sin revelar la respuesta, después de actividades intermedias.
3. Variantes que cambien el ejemplo conservando el objetivo.
4. Comprobación diferida en otra ocasión, según el planificador.
5. Aplicación contextual cuando la habilidad lo requiera.

Se puede permitir avance provisional tras adquisición inicial, mientras se espera confirmación diferida. No presentar ese avance como retención ya confirmada. Los mínimos concretos de variantes, intentos y separación temporal se validarán mediante piloto; no hay un número universal que certifique conocimiento.

Un estudio experimental clásico encontró ventajas de recuperación activa en pruebas diferidas frente a estudiar repetidamente; sus condiciones experimentales no establecen un umbral universal para japonés: [Roediger y Karpicke, 2006](https://pubmed.ncbi.nlm.nih.gov/16507066/).

Ejemplos de atribución:

- Elegir el significado de `水` aporta evidencia de reconocimiento; no acredita escribirlo ni comprenderlo al escucharlo.
- Responder viendo furigana no acredita la lectura del kanji sin ese apoyo.
- Corregir después de mostrar la solución es práctica, no otro acierto independiente.
- Un error de reconocimiento de voz no demuestra automáticamente un error de pronunciación del alumno.
- Por decisión del usuario, no calificar ni inferir dominio usando tiempo de respuesta o minutos conectado. Las pausas, el IME, la accesibilidad y la reflexión impiden interpretar latencia bruta como desconocimiento. Conservar fechas reales para programar repasos; véase `docs/metodo-adaptativo-frecuencia-kanji-y-despliegue.md`.

Los errores ambiguos deben generar diagnósticos más simples. No penalizar todos los componentes de una oración por una respuesta fallida.

## 3. Dónde guardar la información

Recomendación lógica: base de datos persistente por usuario, con historial de intentos y estados derivados. El temario y sus dependencias permanecen separados del progreso personal.

Para una app web con cuentas, usar una base relacional del servidor como fuente autoritativa y, si se habilita trabajo sin conexión, IndexedDB como copia local y cola de intentos pendientes. PostgreSQL es una opción, no una dependencia ya elegida para Shirube. Si el despliegue utiliza SQLite/D1, el mismo contrato puede representarse con timestamps Unix enteros. No migrar infraestructura solo por esta propuesta.

IndexedDB permite datos estructurados y transacciones en el navegador, pero no sustituye una copia de seguridad o sincronización de cuenta. Véase [documentación de IndexedDB](https://developer.mozilla.org/en-US/docs/Web/API/IndexedDB_API).

### Tablas lógicas

| Tabla | Clave y datos esenciales |
|---|---|
| `learning_attempts` | `event_id` único; usuario; actividad/revisión; modalidad; resultado; ayudas; primer intento o corrección; fechas; duración; versión de evaluación |
| `attempt_skill_evidence` | Evento, habilidad objetivo y tipo de evidencia; evita atribuir un acierto a todos los apoyos |
| `learner_skill_state` | Usuario + habilidad; adquisición, confirmación diferida, últimas evidencias, necesidad de diagnóstico y versión de política |
| `learner_memory_state` | Usuario + unidad de memoria; estabilidad, dificultad, estado de aprendizaje/reaprendizaje, última revisión válida, próximo vencimiento, repeticiones, fallos, versión FSRS y parámetros |
| `learner_preferences` | Zona horaria IANA, retención deseada, disponibilidad y límites de carga |

Una unidad de memoria corresponde a una tarea de recuperación bien definida, con relación explícita a habilidades. Variantes equivalentes pueden compartirla; tareas distintas, como escuchar y escribir, no deben compartir automáticamente el mismo estado FSRS. No crear una unidad nueva por cada variante superficial ni una sola para un capítulo entero.

No es necesario almacenar texto completo de respuestas, audio o información adicional si basta una categoría de error. El servidor debe restringir las lecturas y escrituras al usuario correspondiente; el cliente no decide libremente el estado final de progreso.

## 4. Fechas y hora

Guardar instantes completos, no fechas como `11/10/26` ni horas locales sin zona:

- `occurred_at`: cuándo ocurrió el intento.
- `received_at`: cuándo lo recibió el servidor.
- `effective_review_at`: instante validado usado por el planificador.
- `last_review_at`: última revisión que actualizó esta unidad de memoria.
- `next_review_at`: próximo vencimiento calculado.

Usar UTC para cálculo y zona IANA, por ejemplo `America/Lima`, para presentación y organización del día. En PostgreSQL, `timestamptz` conserva el instante internamente en UTC; la zona original debe guardarse aparte si se necesita. Véase [tipos de fecha y hora](https://www.postgresql.org/docs/current/datatype-datetime.html).

Con conexión, usar tiempo validado por el servidor. Sin conexión, conservar hora del dispositivo, recepción, ID de dispositivo y secuencia; validar anomalías y no sustituir todos los intentos por la hora de sincronización. Los conflictos requieren reconstrucción determinista, no sobrescribir el estado con la copia que llegó última.

No debe calcularse un intervalo negativo por un cambio de reloj. Los intentos de hora dudosa se conservan y se marcan para una política conservadora; no se fabrica una precisión inexistente.

## 5. Olvido y FSRS

FSRS representa memoria mediante estabilidad y dificultad, y calcula recuperabilidad en función del tiempo transcurrido. La estabilidad se define en relación con el momento en que la recuperabilidad llega al 90 %. Cada versión tiene ecuaciones específicas: [documentación oficial del proyecto](https://github.com/open-spaced-repetition/awesome-fsrs/wiki/The-Algorithm).

Contrato conceptual:

```text
elapsed = tiempo_validado_actual - last_review_at
recall_now = FSRS.retrievability(memory_state, elapsed)
new_state = FSRS.review(memory_state, valid_rating, review_time)
next_review_at = FSRS.schedule(new_state, desired_retention)
```

Estas llamadas son pseudocódigo, no la API de una biblioteca concreta. Reutilizar una biblioteca mantenida, fijar versión y registrar parámetros. El cálculo debe respetar sus unidades y reglas para revisiones del mismo día.

Una retención deseada de 0,90 puede ser un punto inicial de pilotaje: expresa una meta de recuerdo en las revisiones programadas, no certeza individual ni 90 % de dominio. Aumentarla suele elevar la carga de repasos. El ajuste y su coste están documentados en [el manual de Anki](https://docs.ankiweb.net/manual/deck-options).

No aplicar una resta fija como «pierdes 5 puntos diarios». La pérdida estimada depende del historial. No modificar una fila de cada alumno cada minuto: calcular recuperabilidad al consultar y mantener un índice por usuario y vencimiento.

## 6. Cómo convertir respuestas en actualizaciones

Guardar primero el resultado observado y después su interpretación. La traducción a `Again`, `Hard`, `Good` o `Easy` debe estar versionada y probada:

- Primer intento independiente incorrecto: evidencia de fallo de recuperación del objetivo identificable.
- Acierto independiente: evidencia positiva; dificultad percibida puede complementar el resultado.
- Respuesta revelada antes de intentar: no fingir un acierto. Si no hubo intento independiente, no inventar una calificación de recuerdo.
- Correcciones y repeticiones guiadas: registrar como práctica; evitar tratarlas como varias revisiones independientes.

FSRS puede modelar revisiones del mismo día; eso no obliga a enviarle cada pulsación o repetición guiada como una revisión. La política debe evitar inflar el historial y respetar el contrato de la biblioteca.

Una práctica contextual puede actualizar memoria si evalúa claramente la misma tarea de recuperación, sin ayudas y con un resultado atribuible. Si el resultado es ambiguo, conservar evidencia contextual sin actualizar todas las unidades involucradas.

## 7. Qué ocurre si no se repasa

La adquisición histórica permanece; la recuperabilidad estimada disminuye. Mostrar estados comprensibles como «confirmado recientemente», «conviene repasar» o «necesita recuperación», sin presentar probabilidades como mediciones exactas.

Cuando una base relevante está vencida o tiene evidencia débil, ofrecer una comprobación breve antes de una tarea que depende fuertemente de ella. Si la supera, actualizar memoria y continuar. Si falla, recuperar esa base y reprogramar. No cerrar indiscriminadamente todos los capítulos descendientes.

Si el alumno vuelve tras meses, no registrar cientos de fallos que nunca ocurrieron. Priorizar diagnósticos y revisiones reales, limitar novedades y ajustar la carga según resultados.

No imponer un umbral de bloqueo universal de recuperabilidad. La consecuencia de olvidar una lectura aislada es distinta de no comprender la estructura central de una actividad.

## 8. Transacción y reconstrucción

```text
submitAttempt(event):
    autenticar usuario y validar actividad/revisión
    si event_id ya existe: devolver resultado guardado
    validar fechas, modalidad, ayudas y atribución de evidencia
    iniciar transacción
    insertar intento y evidencia
    actualizar adquisición cuando la política lo permita
    si es revisión válida: actualizar FSRS y próximo vencimiento
    actualizar versión del estado evitando escrituras concurrentes perdidas
    confirmar transacción
    reevaluar dependientes afectados
```

Eventos fuera de orden exigen reconstrucción ordenada del historial afectado con una política explícita, no aplicar FSRS arbitrariamente en orden de llegada. Guardar versión de algoritmo y parámetros permite reproducir decisiones. No usar «última escritura gana» para combinar progreso de dos dispositivos.

## 9. Cómo saber si las estimaciones funcionan

Medir resultados de pruebas diferidas y ejemplos nuevos. Para las probabilidades de recuerdo, comparar grupos de predicciones con resultados observados y usar métricas como Brier score o log loss; además revisar diferencias por habilidad y modalidad. Una buena predicción de tarjetas no demuestra transferencia comunicativa.

BKT puede aportar otra estimación probabilística del conocimiento, pero no produce certeza y requiere datos y calibración. No mezclar su estado latente con la recuperabilidad de FSRS: [paper de pyBKT](https://arxiv.org/abs/2105.00385).

Verificar al implementar: duplicación de eventos, reloj alterado, sincronización tardía, concurrencia, cambio de zona horaria, reinicio de app, ayudas, revisión atrasada, aislamiento entre modalidades y cambios de versión.

## 10. Estado

Investigación y contrato propuesto documentados. No hay todavía tablas creadas, política calibrada ni datos personales de aprendizaje guardados en Shirube. Antes de ampliar todo el temario, implementar un recorrido pequeño y comprobar tanto persistencia como retención diferida.
