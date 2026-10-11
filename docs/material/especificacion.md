# Especificación compartida del material Shirube, versión 1

2026-10-11. Diseño editorial propuesto F–N1 y T. No es un curso redactado,
revisado o disponible. Catálogos y muestras son verificables; las dependencias
finas se concretan al autorizar cada lote, sin reconstruir estas familias.

## Unidad y estados

Capítulo = referencia editorial; subapartado = alcance temático; bloque = objetivo
coherente; lección = paquete utilizable de bloques/actividades. No son sinónimos.
Los IDs del índice son inmutables; una lección puede citar varios subapartados y
un subapartado necesitar varios bloques. No crear una lección por fila automáticamente.

Estado por entidad y por modalidad:

| Estado | Evidencia que lo permite |
|---|---|
| planificado | Alcance, objetivo y familia asignados, carencias explícitas. |
| borrador | Texto/actividad escrito y validación estructural; aún sin aprobación lingüística humana. |
| revisado | Revisor competente identificado, fecha, versión, alcance, licencia y rúbrica aprobados; para audio, escucha efectiva. |
| disponible | Revisión vigente + recursos completos + evaluador/accesibilidad/persistencia probados en app + publicación explícita. |

Una referencia del temario no cuenta como borrador de lección. Una revisión por IA
es una anotación de borrador, nunca revisión humana nativa. Publicar una modalidad
no publica las otras. No hay promoción por cantidad de archivos.

## Contrato mínimo (datos, no un nuevo motor)

Todas las entidades: `id`, `revision`, `estado`, `sourceIds`, `review`
(revisor, tipo, fecha real, alcance, resultado; null si no existe). Nunca reciclar
ID para otro sentido. Revisiones semánticas conservan historia y un mapa de sucesión.

| Entidad | Campos exigidos además de los comunes |
|---|---|
| objetivo | `enunciado` observable con condición y criterio, `modalidad`, `temarioIds`, `evidencia`, `limitesInferencia`. |
| bloque/lección | objetivos nuevos/esenciales/opcionales, requisitos por modalidad, apoyos, explicación en español y ejemplos japoneses contextualizados, práctica guiada, evaluación independiente, transferencia, feedback, repaso, recursos, criterio de avance. |
| actividad | familia, consigna, estímulo, objetivos observados, requisitos obligatorios, novedad, ayudas disponibles/usadas, restricciones, variantes válidas y negativas, rúbrica, evaluador/revisión, medio requerido, resultado no evaluable. |
| conversación | situación, interlocutores/relación, propósito, registro, turnos/transcripción/interpretación, elipsis, reparación, alternativas, requisitos, variación de transferencia, objetivos por modalidad y plan de audio. |
| vocabulario/expresión | lema/grafía, lectura por sentido, significado español contextual, categoría, colocaciones, registro, situación, ejemplo, confusiones, fuente léxica, fuente de uso/frecuencia/dispersión separadas, objetivos/actividades/medios, etiqueta editorial con procedencia. |
| kanji | carácter Unicode/variantes, banda candidata/fuente, palabras y lecturas seleccionadas, significado contextual, componente gráfico y trazos si se enseña escritura, objetivos de lectura/teclado/manual separados, medios/actividades. No enseñar todas las lecturas como una lista obligatoria. |
| recurso | contrato de medios de la sección siguiente. |
| intento | eventId, actividad/revisión, perfil, modalidad, respuesta original o referencia privada, UTC real, ayudas, independiente/corrección/práctica, dimensiones del dictamen, origen/versiones, objetivos acreditados y motivo, unidad de memoria si procede. |

Una lección lista necesita las cuatro fases, cobertura de cada objetivo esencial,
variantes revisadas y casos de error, criterio de avance visible y ausencia de
carencias bloqueantes. La explicación enseña la novedad antes de pedirla. La
práctica puede mostrar solución; la evaluación la retira; el repaso cambia contexto
y separa encuentros con fechas reales. No copiar automáticamente tres aciertos
para gramática, interacción o argumentación. Los umbrales de piloto discretos del
documento antiguo no son garantías ni requisitos de velocidad.

## Familias reutilizables y evidencia

| Familia | Actividad y apoyo guiado | Prueba independiente y límite |
|---|---|---|
| decodificacion | Comparar signos/sonidos, segmentar moras, teclear ejemplos; modelo gráfico/sonoro. | Leer/escribir respuesta de estímulo nuevo sin pista objetivo; reconoce kana/palabra, no pronunciación ni escritura manual. |
| lexico-contexto | Enseñar sentido, lectura, colocación y contraste; ejemplo/glosario. | Recuperar palabra/lectura en contexto distinto; no acreditar todos sus caracteres aislados. |
| estructura | Explicar función/forma, transformar y contrastar en contexto. | Redactar respuesta que conserve intención, polaridad y registro; forma evitada no queda acreditada. |
| comprension | Leer/escuchar texto con objetivo de información; apoyos de vocabulario no objetivo. | Responder por escrito o resumir, justificar con fragmento; transcripción oculta al evaluar escucha. |
| interaccion | Turnos, aclarar, negociar; modelo y papeles. | Responder a intervención inesperada; chat acredita interacción escrita, no oral. |
| produccion | Mensaje, narración, síntesis, argumento; planificación guiada. | Texto nuevo con rúbrica; juicio humano en respuestas abiertas, sin aprobar por similitud con modelo. |
| estrategia-cultural | Elegir/explicar registro, consultar referencias y comparar perspectivas. | Justificar decisión contextual; evitar estereotipos, sin inferir competencia cultural general. |

Modalidades: lectura, escucha, producción escrita, teclado, escritura manual,
habla. Producción escrita es composición; teclado es introducir/corregir grafía
mediante IME. La conversión IME puede revelar kanji, así que no demuestra memoria
manual. Una vía con teclado y mouse permite completar toda actividad esencial;
habla/trazos adicionales no pueden bloquear una ruta declarada de lectura/escritura.

Automatizable: IDs, referencias, composición IME (al implementar), formato, variantes
acotadas revisadas, restricciones inequívocas y conteos. Necesita juicio competente:
pragmática, ambigüedad, texto abierto, fidelidad de resumen, pronunciación y trazos.
Sin evaluador validado: práctica/pendiente, sin evidencia concluyente. Reconocimiento
de voz correcto no certifica acento; OCR correcto no certifica trazos ni orden.

## Medios y fugas de respuesta

Recurso: `mediaId` estable, revisión, tipo/MIME, archivo o URL, hash, autor,
procedencia exacta/versión, licencia/atribución/permiso y alcance de redistribución,
objetivos asociados, transcripción/alternativa accesible, idioma, revisión técnica
y lingüística separadas, estado y restricciones durante evaluación.

| Medio | Cuándo exigirlo | Qué ocultar/proteger en prueba |
|---|---|---|
| texto | Toda explicación, transcripción y actividad escrita; tipografía japonesa legible. | Furigana cuando se prueba lectura del kanji; traducción/glosario del sentido objetivo. |
| audio | Escucha, contraste fonológico, turnos orales y modelo de pronunciación. | Transcripción, subtítulos y nombre de archivo que revele objetivo; conservar controles de repetición según contrato, sin puntuar rapidez. |
| imagen | Referente espacial/visual útil, señal, escena o contraste gráfico. | Etiquetas/alt que den respuesta. Alternativa accesible equivalente; si cambia habilidad, registrarla como otra variante, sin falsa equivalencia. |
| diagrama de trazos | Solo cuando se enseña escritura manual y componentes. | Secuencia/modelo durante recuperación independiente; copiar es práctica. |
| vídeo | Gestos o toma de turno relevantes que audio/texto no cubren. | Subtítulos y pistas del objetivo; no añadir vídeo ornamental obligatorio. |

Para diálogos: dos voces diferenciables, pausas y entonación pragmática natural,
volumen inteligible y transcripción alineada; no ralentización artificial que cambie
moras. Registrar voz humana/sintética y licencia del proveedor. Audio generado se
queda en borrador hasta revisión auditiva competente. No se generan medios aquí.
Recursos de terceros enlazables no se vuelven redistribuibles por estar gratuitos.

## Evaluación y repaso

Rúbrica por dimensión: cumplimiento/intención, comprensión/fidelidad, objetivo
lingüístico, registro. Estados: cumplido, parcial, no cumplido, no evaluable.
Restricciones esenciales no se compensan con promedio. Guardar la prueba y el
fragmento observado; un error integrado genera diagnóstico dirigido, no castigo a
todos los prerrequisitos. Kana/kanji admitidos dependen del objetivo. Aceptar variantes
semánticas revisadas y omisiones naturales; no eliminar negación, partículas,
vocal larga o kana pequeños mediante normalización. Unicode conservador con
original intacto. Respuesta válida fuera de variantes: pendiente, sin rechazo por
defecto. No enviar composición IME al confirmar candidatos; comprobar después.

La ayuda se registra antes del dictamen; corrección es otro evento vinculado.
Solo recuperación independiente atribuible alimenta memoria de esa habilidad.
Identificador de unidad de memoria = tarea de recuperación, no capítulo ni cada
frase superficial. No mezclar escuchar una palabra, leerla y escribirla a mano.
Repaso tras actividades intermedias y luego diferido con variantes; conservar
adquisición histórica y renovar evidencia de mantenimiento. FSRS/versiones y
política de traducción de resultados se seleccionan/calibran en implementación.
Un resultado ambiguo, fallo técnico o pausa no crea fallo ni actualización FSRS.
No almacenar duración ni usar velocidad/inactividad; fechas UTC sí son necesarias.

## Prioridad léxica

Elegibilidad por requisitos de modalidad y recursos disponibles primero. Selección
pequeña y coherente dentro del bloque activo: utilidad inmediata, aplicación de lo
recién aprendido y repaso necesario; luego frecuencia pertinente/dispersión
verificada, reutilización, objetivo personal y etiqueta de examen opcional. Nunca
multiplicar frecuencias de palabras para atribuir frecuencia a una expresión.

CEJC aporta una posible señal oral; BCCWJ1 una escrita por géneros. No se importan
hasta permiso de archivo/uso comprobado. `frecuencia`, `dispersion` y corpus/version
son null cuando faltan: selección manual por utilidad no se anuncia «más frecuente».
JMdict/KANJIDIC aportan datos léxicos, no uso discursivo. Irodori/Marugoto sirven para
contrastar funciones, sin copiar recursos ni equiparar bandas JLPT a sus niveles.
Inventario kanji candidato licenciado en `kanji/`; suplementos y discrepancias
explícitos. Antes de publicarlo, seleccionar palabras/sentidos/lecturas y revisarlos.

Vocabulario por banda (sin cuotas ficticias): F palabras decodificables y fórmulas;
N5 necesidades, datos, cantidades y orientación; N4 experiencias/planes/servicios;
N3 redes léxicas, colocaciones y reparación; N2 exposición/noticias/negociación;
N1 postura, polisemia, implicatura, edición y ámbitos personales. T atraviesa las
bandas según necesidades, sin obligar todo léxico especializado. `casos.json` y
`dialogos.json` muestran selecciones concretas; no son miles de fichas listas.

## Fundamento y cierre de investigación

Se reutilizan las decisiones contrastadas en los documentos locales de requisitos,
evidencia y multimedia (registro `fuentes.json`). JF orienta Can-do y evaluación por
tarea; investigación experimental de recuperación/espaciado apoya encuentros
separados, sin prescribir cifras universales. La atribución conservadora se apoya
en evaluación NRC y modelos de componentes CMU; la política concreta es nuestra
hipótesis para piloto. No volver a buscar por cada ejemplo. La evidencia no valida
el selector ni evaluadores de Shirube antes del piloto.

Las muestras se revisan estructuralmente y por análisis lingüístico IA, con
contraste de funciones básicas en Irodori L2/L6; las avanzadas son composiciones
originales con revisión humana pendiente, no transcripciones de un corpus natural.
Cortesía, partículas finales y elipsis se contrastaron además con artículos JF y estudio original de Ishizuki et al. (2024), registrados en fuentes.json y revision-linguistica.md. La búsqueda se cierra para esta especificación: variantes locales, permisos de
nuevos archivos y desacuerdos humanos son motivos concretos para reabrirla.
