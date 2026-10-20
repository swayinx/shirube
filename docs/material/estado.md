# Estado del encargo de material

Fecha: 2026-10-11, America/Lima. Especificación y auditoría entregadas para la goal
solicitada por el usuario. Alcance F–N1 + campos T: especificación, catálogos y
muestras; no autoría masiva ni implementación/publicación de app.

**Actualización de planificación 2026-10-19:** se añadió el [plan cuantitativo y
de cobertura F–N1](plan-cobertura-f-n1.md), con fuentes oficiales JLPT/JF,
estimaciones no oficiales explícitas de vocabulario/kanji, mapa de desempeños por
nivel, fórmula de recursos por modalidad y línea base de lo ya planificado. Esto
completa el marco de qué debe producirse y cómo contabilizarlo; no completa el
join de los 1.444 IDs F–N1 ni la autoría/revisión/QA/medios/publicación pendientes.

## Completado y comprobado

1. Especificación compartida de lección, objetivos, vocabulario/kanji, medios,
   evaluación y repaso; seis modalidades y estados planificado/borrador/revisado/
   disponible separados. Plan P0–P7 por dependencias, local primero y migración
   explícita sin implementar infraestructura.
2. Matriz total: 258 capítulos y 1604 IDs únicos trazables al índice/volúmenes;
   familias y 42 perfiles compartidos. Son propuestas de producción, no objetivos
   finales revisados ni DAG resuelto de todas las futuras actividades.
3. 18 casos (tres por banda), 10 diálogos (dos por N5–N1), 2 microinteracciones,
   6 fichas léxicas y 1 paquete de lección como muestras en borrador. Matriz de
   situaciones y análisis lingüístico IA con fuentes; revisión humana pendiente.
4. Inventario candidato de 2383 kanji únicos: nuevos/acumulados N5 84/84,
   N4 169/253, N3 387/640, N2 398/1038, N1 1345/2383; F cero obligatorios.
   172 suplementos OpenJLPT distinguidos de Waller; ninguna banda es una cantidad
   oficial. 7493 relaciones léxicas iniciales + 1611 adicionales de JMdict NG.
5. Tres comandos ejecutados con exit 0; salida en `verificacion.txt` y resumen
   con fecha UTC real en `auditoria.json`. IDs/referencias/conteos exactos,
   duplicados, fuentes, hashes, perfiles, campos, estados, relaciones léxicas y
   DAG de muestra comprobados. Controles negativos de ciclo/huérfano/duplicado.
   La validación de metadatos de licencia no certifica derechos no consultados.

## Implementación realizada

Solo scripts stdlib de extracción/validación y catálogos/documentación. No se
modificó la app ni se generaron medios. No se hizo navegación de un flujo de app;
no se declara funcionalidad nueva disponible. No se instalaron dependencias ni
se consumieron APIs de pago. La carpeta de trabajo no tiene repositorio Git
reconocible; no se crearon commits ni PRs.

## Carencias de datos y producción conservadas

- Cinco candidatos N1 (崚、彪、晟、舜、赳) sin palabra/lectura compatible en el
  snapshot JMdict consultado. Excluir del lote obligatorio si no tienen utilidad;
  si se eligen para nombres, buscar fuente permitida y revisar lectura concreta.
- Waller: asignaciones comprobadas contra snapshots OpenJLPT; licencia CC BY
  declarada por el redistribuidor. Sitio original inaccesible (502/DNS), versión
  original de licencia no verificada directamente. Resolver antes de redistribuir
  públicamente o sustituir por selección editorial propia desde fuente licenciada.
- Autoría de todo el curso, afinado de objetivos heurísticos, requisitos finos por
  actividad/modalidad, variantes/rúbricas, revisión humana nativa/competente, medios,
  evaluadores y piloto de retención/transferencia, persistencia y navegación real.
  Estas son puertas de producción explícitas, no comprobaciones realizadas.
- Frecuencias/dispersión CEJC/BCCWJ no importadas ni calculadas. Selección manual
  por utilidad, sin anunciar «más usadas» ni frecuencia de examen.

Ningún material nuevo está revisado por humanos ni disponible. Especificación
entregada no significa curso completo, dominio de alumnos ni garantía de JLPT.
La auditoría de cada entregable y su límite está en `aceptacion.md`.

## Continuidad y ahorro

Se reutilizó investigación local de evidencia/prerrequisitos/memoria/medios. Luna
High fue elegible y utilizada para cobertura mecánica y extracción/normalización
kanji; el coordinador produjo decisiones y muestras, sin simular cambio invisible
de modelo ni prometer ahorro cuantificado. Una ampliación JMdict resolvió el vacío
léxico identificado; la búsqueda queda cerrada para esta especificación.

Siguiente trabajo concreto fuera de esta goal: P1 de `produccion.md`, revisar y
probar la muestra representativa en el motor antes de autoría por lotes. Retomar
estos catálogos y sus carencias; no repetir extracción ni investigar todo desde
cero. No hace falta solicitar cada bloque dentro de un futuro encargo global de
producción autorizado; no se ha creado otra goal ni otro chat.
