# Cobertura editorial del temario

Estado: **propuesta de producción derivada de títulos**, no contenido redactado, revisado ni curso listo.

El índice contiene 258 capítulos y 1604 IDs únicos de subapartado. Las cifras son inventario editorial, no lecciones, horas, dominio ni requisitos oficiales del JLPT.

| Banda | Capítulos | IDs de subapartado |
|---|---:|---:|
| Fundamentos (F) | 20 | 138 |
| N5 aproximado (N5) | 27 | 156 |
| N4 aproximado (N4) | 40 | 244 |
| N3 aproximado (N3) | 45 | 270 |
| N2 aproximado (N2) | 54 | 324 |
| N1 aproximado (N1) | 52 | 312 |
| Transversal (T) | 20 | 160 |
| **Total** | **258** | **1604** |

## Cómo leer la matriz

[`cobertura.json`](./cobertura.json) conserva cada ID explícito y una propuesta de objetivo por subapartado, derivada del título y pendiente de autoría/revisión. Las familias pueden solaparse y sirven para reutilizar perfiles. Cada capítulo marca su estado **propuesto**, referencia perfiles compartidos y deja pendientes los requisitos específicos por objetivo/modalidad.

Los perfiles agrupan apoyos para consigna/significado, lectura de estímulos fuera del objetivo, léxico de apoyo, morfología base no objetivo y registro/contexto cuando corresponde. También agrupan criterios de producción para seis modalidades separadas: lectura, escucha, entrada por teclado, escritura manual, producción escrita y habla. Todo requisito está propuesto o pendiente de autoría; un apoyo condicional no demuestra que exista una dependencia curricular confirmada. El objetivo nuevo nunca se considera su propio prerrequisito.

La matriz completa los **IDs y su trazabilidad al índice/volumen**, pero no las dependencias concretas. Los perfiles guían producción y revisión, no constituyen un DAG ni un curso disponible; los requisitos específicos deben determinarse actividad por actividad.

## Carencias comunes

Siguen pendientes el contenido redactado y revisado, actividades y variantes aceptables, criterios de evidencia independiente, fuentes lingüísticas validadas y procedencia/licencia/revisión de cada recurso. Audio generado no equivale a pronunciación revisada. Las bandas son aproximadas; el inventario no atribuye listas oficiales de vocabulario o kanji al JLPT.

## Reproducción y validación

Desde la raíz del proyecto, ejecuta `node scripts/material-cobertura.mjs`. El script vuelve a leer el índice y los cinco volúmenes, verifica IDs únicos y referencias a capítulos, familias, perfiles, modalidades, grupos de requisitos y carencias, y compara conteos globales, por banda y por volumen.

La extracción no demuestra exactitud pedagógica de los objetivos heurísticos, validez de cada perfil ni disponibilidad de modalidades. Esa revisión queda pendiente por lote y por actividad.
