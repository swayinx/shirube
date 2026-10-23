# Aplicación temprana, frecuencia, kanji, ritmo propio y despliegue

> **Vigencia 2026-10-23:** Referencia de método y fuentes. El acceso privado, sincronización y despliegue pasan a requisito de C04/C05/C15; cualquier formulación anterior de “propuesto para después” queda sustituida por C00–C16/D14. [Plan único](plan-maestro/plan-final-curso-completo.md).

Decisiones del usuario e investigación: 2026-10-11, America/Lima.
Estado: requisitos y diseño documentados; especificación y catálogos candidatos en
[material/README.md](material/README.md). Motor, autoría masiva y publicación pendientes.
Estas decisiones amplían los planes anteriores y aplican a todos los niveles.

## 1. Enseñar lo aprovechable sin esperar a cerrar capítulos

El temario es un mapa, no una cadena de páginas obligatorias. En cuanto el alumno
disponga de los conocimientos de apoyo de una actividad, ofrecer un uso real de
ellos. No esperar a terminar todo hiragana, todo un capítulo ni toda una banda.
Esto no implica presentar todos los contenidos elegibles de golpe.

Ejemplo inicial: conocidos あ・い・う・え・お, introducir あい (amor), あお (azul)
y otras palabras seleccionadas que puedan leerse con esos signos. Enseñar su
significado, sonido y uso; no asumir que la decodificación ya enseñó vocabulario.
Fuentes léxicas: [愛](https://www.japandict.com/愛),
[青](https://www.japandict.com/青). あお es el nombre del color; あおい es una forma
adjetival que requiere su explicación. No tratarlas como respuestas siempre
intercambiables. 青 también tiene usos referidos a verde que deben contextualizarse.

Mostrar 愛/青 como grafía de referencia con lectura no exige memorizar sus trazos.
No registrar lectura independiente del kanji por acertar あい con furigana.
No bloquear あい por una etiqueta editorial N3: palabra, lectura de kana,
reconocimiento del kanji y producción manual tienen requisitos distintos.

Aplicación progresiva:

| Banda de referencia | Uso temprano de lo que ya se sabe |
| --- | --- |
| Fundamentos | Kana conocidos → palabras reales; sonidos conocidos → escucha guiada; significado separado de decodificación. |
| N5 | Léxico y patrones básicos → pedir, identificar, saludar, expresar necesidades y preferencias. |
| N4 | Formas y vocabulario disponibles → narrar experiencias, explicar razones y hacer planes. |
| N3 | Recursos conocidos → resolver situaciones, resumir y conectar explicaciones. |
| N2 | Léxico y estructuras disponibles → contrastar argumentos, comprender noticias y matizar. |
| N1 | Recursos avanzados → interpretar implicaturas, registro y postura; sintetizar textos complejos. |

Los ejemplos de esta tabla son objetivos de diseño, no equivalencias oficiales
JLPT/CEFR ni afirmaciones de que las actividades ya estén escritas.

Permitir expresiones útiles como unidades comunicativas explicadas antes de
analizar toda su gramática. Distinguir repetir una fórmula de poder construir
oraciones nuevas con sus componentes. Añadir análisis y transferencia posteriores.

## 2. Selección de la siguiente actividad

Algoritmo propuesto, no implementación existente:

1. Reunir repasos pendientes y candidatos relacionados con habilidades del alumno.
2. Filtrar por requisitos obligatorios de **esa modalidad** y estado publicado.
   Distinguir objetivo nuevo de conocimientos de apoyo; no exigir conocer ya el
   objetivo que vamos a enseñar. Una ayuda puede habilitar práctica guiada sin
   convertirla en evaluación independiente.
3. Si falta una base esencial, ofrecer explicación/remediación breve. Si existe
   una dificultad puntual, ofrecer práctica apoyada sin cerrar todo el recorrido.
4. Priorizar repasos necesarios y aplicaciones de lo recién aprendido; entre
   candidatos comparables, considerar utilidad comunicativa, frecuencia pertinente,
   objetivo de examen elegido, reutilización y carga de novedades. No dejar que
   repasos o aplicaciones ocupen siempre todo e impidan aprender algo nuevo.
5. Seleccionar un conjunto pequeño y coherente de objetivos. El alumno puede
   continuar, pausar o dejar una actividad; no se introduce todo lo desbloqueado.
6. Guardar evidencia por objetivo/modalidad y recalcular candidatos. Registrar
   por qué se recomendó cada actividad y la versión de la política.

Los requisitos obligatorios forman un DAG. El motor de elegibilidad y la política
de prioridad se mantienen separados. Dentro de prioridades comparables se puede
usar un orden lexicográfico documentado y desempate por ID para reproducibilidad;
pesos y umbrales pedagógicos necesitan validación, no porcentajes inventados.
El programador de memoria decide qué repasar; no sustituye este selector curricular.
La evidencia integrada puede apoyar componentes anteriores solo si el ejercicio
permite identificarlos; acertar una oración no prueba automáticamente cada kana.

## 3. Frecuencia y utilidad comunicativa

Priorizar palabras, expresiones y kanji de uso real. Conservar indicadores
separados para conversación, escritura y preparación de examen. Evitar un ranking
único que mezcle noticias, novelas, conversación y vocabulario especializado.

Fuentes principales:

- [NINJAL CEJC](https://www2.ninjal.ac.jp/conversation/cejc.html): conversación
  cotidiana. Su [tabla léxica](https://repository.ninjal.ac.jp/records/2000167)
  declara uso gratuito educativo/investigación, no redistribución y consulta para
  uso comercial. No copiar el dataset a un repositorio público ni incorporarlo a
  la app sin comprobar el permiso del uso específico. Una transformación no elimina
  automáticamente esas condiciones. Registrar versión y autorización aplicable.
- [NINJAL BCCWJ1](https://clrd.ninjal.ac.jp/bccwj/en/freq-list.html): frecuencia
  escrita, géneros y listas de palabras/kanji; distinguirlo de BCCWJ2 y conservar
  versión. Frecuencia escrita de un carácter no equivale a frecuencia oral de una
  palabra, ni a frecuencia de una lectura concreta.
- [Irodori](https://www.irodori.jpf.go.jp/en/about.html): actividades por objetivos
  de comunicación cotidiana y recursos auténticos o próximos al uso real.
- [Paul Nation: recursos de vocabulario](https://www.wgtn.ac.nz/lals/resources/paul-nations-resources):
  atención a vocabulario frecuente y combinación de comprensión, producción,
  estudio deliberado y fluidez. No trasladar proporciones de cursos ni umbrales
  de cobertura de textos largos a una palabra o lección corta de japonés.

Guardar lema, lectura, sentido, registro, situación, frecuencia y dispersión
cuando estén disponibles, corpus/versión y fuente de etiqueta de examen. Una
expresión completa necesita evidencia propia de uso; la frecuencia de sus palabras
no demuestra la de la frase. Revisar colocaciones, cortesía y naturalidad.

Todavía no se ha calculado un ranking propio ni importado esos corpus. No llamar
“las más usadas” a una selección manual sin una base documentada. Utilidad y
preferencias del alumno pueden justificar excepciones a la frecuencia bruta.

## 4. JLPT y cantidades de kanji

El nombre del examen es JLPT. El organizador explica que desde la revisión de
2010 no publica especificaciones exhaustivas de vocabulario, kanji y gramática:
[FAQ oficial](https://www.jlpt.jp/e/faq/). No existe por tanto un número oficial
cerrado actual de kanji por nivel que podamos garantizar.

Referencias editoriales aproximadas para planificar un inventario acumulativo:

| Banda | Referencia acumulativa orientativa de caracteres distintos |
| --- | ---: |
| N5 | alrededor de 80–100 |
| N4 | alrededor de 300 |
| N3 | alrededor de 650 |
| N2 | alrededor de 1000 |
| N1 | alrededor de 2000 o más |

[Coto Academy](https://cotoacademy.com/course/jlpt-courses/) utiliza aproximadamente
100/300/650/1000/2000+; [JLPT Sensei N5](https://jlptsensei.com/jlpt-n5-kanji-list/)
propone aproximadamente 80 en su propia lista. Son referencias de sus autores,
no requisitos oficiales ni garantía de aprobar. Los objetivos acumulativos de
Shirube deberán deduplicarse; no sumar estas filas como cantidades nuevas.

El índice no es por sí solo un inventario de kanji. Desde el encargo explícito del
2026-10-11 existe un [inventario candidato deduplicado](material/kanji/INVENTARIO.md)
con fuente y snapshot fijados, caracteres nuevos/acumulados y relaciones léxicas
candidatas. No equivale a palabras/lecturas enseñadas, ejercicios disponibles ni
recursos revisados. El informe conserva discrepancias, suplementos y carencias de
procedencia/lecturas; consultar su versión actual en vez de reconstruirlo desde
menciones sueltas. La selección pedagógica y revisión humana siguen pendientes.

No inventar “probabilidad de salir” ni “los que más caen” a partir de listas de
terceros o recuerdos de exámenes. Usar [muestras oficiales](https://www.jlpt.jp/e/samples/forlearners.html)
y [tipos de preguntas](https://www.jlpt.jp/e/guideline/testsections.html) para
alinear práctica; cualquier recuento de muestras debe declarar el pequeño conjunto
analizado y no extrapolar una distribución del banco real.

Aprender kanji en palabras y contexto, con lecturas relevantes, no todas las
lecturas a la vez. [Irodori FAQ](https://www.irodori.jpf.go.jp/en/faq.html) describe
ese tratamiento contextual. El JLPT examina lectura de palabras escritas en kanji;
no convertir escribir a mano todos los kanji en requisito para comprenderlos.

## 5. Ritmo propio, sin minutos previstos

Petición expresa del usuario: no mostrar duraciones estimadas de lección,
temporizadores, cuenta regresiva ni supuestos “sesión de X minutos”. No establecer
dominio por tiempo conectado, respuesta rápida o tiempo con la pestaña abierta.

Mostrar objetivos, actividad actual, evidencia recogida y pendientes. Permitir
pausar y restaurar la actividad; la inactividad no es una respuesta incorrecta.
Los intentos omitidos o “No lo sé” deben distinguirse de una mera pausa.
No usar latencia bruta para calificar o inferir dominio; IME, accesibilidad,
reflexión y pausas impiden esa interpretación. Un evento de visibilidad tampoco
detecta toda inactividad. No es necesario recopilar duración como evidencia.

Conservar fecha/hora real de intentos y vencimientos para el repaso espaciado:
esto mide separación entre encuentros, no velocidad ni minutos de estudio.
Si se regresa después de una pausa larga, recalcular repasos sin penalizar el
intento inconcluso. La memoria estimada puede cambiar por el intervalo real.

## 6. Local primero, Cloudflare después

Sí es viable desarrollar y validar localmente antes de publicar. Separar UI,
lógica de aprendizaje y almacenamiento; usar IDs estables, versión de esquema,
exportación y pruebas de migración. No acoplar cada pantalla a una API remota.

Primera etapa: Vite local; persistencia del navegador para el piloto, con
exportación/restauración y un perfil local explícito. Cuando se implemente el
backend, probar Worker y D1 localmente con Wrangler antes de desplegar.
[D1 admite desarrollo local persistente](https://developers.cloudflare.com/d1/best-practices/local-development/)
y [migraciones versionadas](https://developers.cloudflare.com/d1/reference/migrations/).
Los datos locales no aparecen automáticamente en producción.

Destino propuesto: Workers Static Assets para frontend, Worker para API, D1 para
usuarios/progreso/intentos y R2 para medios cuando lo justifiquen volumen y acceso.
La autenticación de usuarios es una función explícita que debe seleccionarse e
implementarse; D1 no crea cuentas ni sesiones por sí mismo. Elegir proveedor o
mecanismo cuando se concrete el acceso compartido; no desarrollar contraseñas
caseras sin necesidad. No se ha implementado ni desplegado esta integración.

Para migrar progreso del piloto: exportar eventos con IDs, verificar esquema,
asignarlos al usuario autenticado mediante importación explícita, deduplicar y
reconstruir estado. El servidor obtiene la identidad de la sesión validada;
no confía en un userId arbitrario enviado por el navegador. Probar aislamiento y
restauración. Si se añade sincronización offline, definir conflictos y orden de
eventos antes de anunciarla disponible.

Cloudflare ofrece cuotas gratuitas de [D1](https://developers.cloudflare.com/d1/platform/pricing/)
y [R2](https://developers.cloudflare.com/r2/pricing/), pero cinco usuarios no
garantizan coste cero: influyen consultas, tamaño/operaciones de medios y servicios
externos de autenticación o producción de audio. Verificar cuotas antes de publicar.

## Verificaciones exigidas al implementar

- Una palabra formada por kana conocidos puede ofrecerse sin completar F.03.
- Una actividad auditiva no exige dominar kanji; sí requiere el audio adecuado.
- Furigana/pistas no prueban lectura independiente de kanji.
- Elegibilidad no añade de golpe todas las palabras ni obvia requisitos gramaticales.
- La misma política funciona con objetivos básicos y avanzados, por modalidad.
- Ranking y etiquetas conservan fuente; no se anuncia frecuencia de examen inventada.
- Informe de kanji muestra conteos reales únicos, nuevos/acumulados y cobertura.
- No hay minutos estimados ni penalización por inactividad en la interfaz.
- Recarga y migración preservan progreso; importar dos veces no duplica intentos.
