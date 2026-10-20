# Cola priorizada de continuidad global

Actualizado: 2026-10-17, 23:34 America/Lima. La goal operativa de esta conversación
abarca **Fundamentos y N5→N4→N3→N2→N1**, con integración, revisión y publicación.
Un lote completado es un hito; no cierra esa goal. Estado único:
[estado actual](../estado-actual.md). Criterios de cierre:
[goal global](goal-global.md). Esta cola ordena trabajo, no acredita cobertura.

| Prioridad | Trabajo y estado | Dependencia / criterio de salida |
|---|---|---|
| 1 | **Integrado/comprobado, parcial:** entrada temprana N5.01.1–.2, enunciado nominal y contraste afirmativo/negativo/interrogativo, con léxico y aplicación escrita controlada. | Requisitos de kana/expresión concretos; no cerrar Fundamentos como condición. Extender vínculo editorial canónico a todas las bandas, conservar índices y validar enseñanza/recuperación/repaso. No confundir fórmulas con producción libre. |
| 2 | **Integrado escrito/parcial:** Fundamentos F.07.1–.7 (sokuon, cantidad vocálica, nasal moraica) y F.12 ortografía de partículas como apoyo a usos N5. F.06.8–.10, F.04.7/F.05.1 y otros huecos continúan explícitos. | Desarrollar por modalidad; no bloquear usos escritos ya posibles por fonética o trazo ajenos a su objetivo. Audio real/revisado antes de evaluar escucha; no generar medios para inflar cobertura. |
| 3 | N5.01 restante, N5.02–.04 (identidad, reparación, tópico, demostrativos/preguntas); N5.05–.10 (números, tiempo, verbo cortés, partículas). Después resto de capítulos N5. | Lotes comunicativos con transferencia observable, variantes/rúbrica y fuentes; nuevos patrones consumen familias compartidas. Publicación por revisión, no por etiqueta editorial. |
| 4 | N4.01–.04: formas cortas, て, ない, pasado/experiencia; continuar resto N4. | Verbos/partículas N5 concretos como apoyo; narración y solicitudes útiles. No exigir cerrar todo N5 si un uso tiene requisitos propios disponibles. |
| 5 | N3.01–.04: trayectoria, relaciones, reparación y convivencia; desarrollar resto N3. | Gramática/léxico necesarios por tarea; lectura contextual, producción con rúbrica y respuestas abiertas revisables. No convertir escritura en examen de opción múltiple. |
| 6 | N2.01–.04: distancia social, coordinación, empleo y correos; desarrollar resto N2. | Control de registro y comprensión inferencial sustentados por tareas reales y evaluación compartida. Fuentes/ejemplos/derechos revisados. |
| 7 | N1.01–.04: precisión léxica, modalidad, atribución de evidencia y cohesión; desarrollar resto N1. | Evidencia y revisión de matices, texto auténtico/licenciado y rúbricas humanas cuando proceda; no aprobar por similitud superficial. |
| Continua | Perfiles, respaldo, memoria con fechas reales, accesibilidad, medios/portadas y QA en todos los niveles. | Mantener funcionamiento y datos anteriores en cada lote; cerrar pendientes globales sin sustituir revisión humana por aprobaciones automáticas. |

F.06.1–.7 ya está integrado y comprobado como borrador: no repetirlo.
La entrada a N5 puede comenzar con fórmulas explicadas y los kana de sus palabras;
no requiere por defecto katakana extendido, todos los yōon, acento, habla ni trazo.
El selector debe poder recomendar esa aplicación al cumplirse sus requisitos,
aunque otras unidades de Fundamentos permanezcan sin completar.

Antes de cada lote: recalcular cobertura por IDs únicos, identificar fuentes y
familia de tareas, asignar un único escritor por archivo y concretar criterios.
Después: verificar integración/navegación pertinente, registrar límites y avanzar
al siguiente trabajo. Revisiones/licencias/QA no resueltos siguen pendientes,
sin impedir la autoría independiente restante. El cierre global exige evidencia
de todos los capítulos/subtemas de todas las bandas y sus revisiones necesarias.


## Paquetes draft, runtime de snapshot y QA (2026-10-17, America/Lima)

Separación de estados para no adelantar integración; no reordena las prioridades de
arriba, solo las precisa por dependencia:

- **Prioridad 2 (F.12):** integrado en draft/preview con tres usos escritos,
  carga lazy, repasos, checks/build y QA de Chromium. Pendientes revisión
  lingüística/requisitos/fuentes, derechos, portadas propias, medios y publicación.
  [Matriz](lote-f12-particulas.md).
  integración **activa solo en snapshot** ([el `build` del snapshot excedió 201,5/200 KiB → incompleto](../../output/playwright/f12/integration-snapshot-20261018/verification-summary.md)).
  La raíz no integra: no suma cobertura.
- **Prioridades 3–4 (N5.07/.08 → N4.01):** [N5.07 puente verbal](lote-n5-puente-verbal.md)
  y [N5.08 flexión inicial](lote-n5-flexion-inicial.md) siguen en draft (guardia 0;
  observadores r3 y r4 activo). [N4.01.1–.2 formas cortas](lote-n4-formas-cortas.md)
  (cuatro tareas) **depende** de integrar N5.07/.08 antes de resolver IDs/kana. Nada de
  esto es runtime ni cobertura.
- **Prioridad 6 (N2):** el [núcleo de respuesta abierta](../../output/playwright/n2-open-response/core-snapshot-20261018/handoff.md)
  está **activo solo en snapshot**; la autoría N2–N1 sigue registrada sin integración.
- **QA N5:** el snapshot aislado `isolated-snapshot-20261018` (745/745 archivos) ejecutó
  guardia y builds con código 0 y 199,9/200 KiB; no produjo intentos N5 y la raíz/`dist`
  (20:07) sigue sin acreditar. N5 permanece abierto.

Las etiquetas JLPT del índice siguen siendo editoriales, no requisitos oficiales, y estas
fichas no las convierten en obligatorias.

## Corte editorial comprobado antes del lote nominal

[Conteo reproducible del índice generado](../../output/playwright/n5-nominal/global-baseline.json):
Fundamentos 20 capítulos/138 subtemas; N5 27/156; N4 40/244; N3 45/270;
N2 54/324; N1 52/312; transversales 20/160. Total 258/1604.
En ese corte solo 26 subtemas de Fundamentos tenían vínculos con lecciones;
N5–N1 y transversales conservaban cero. Las cifras son inventario editorial;
no miden requisitos oficiales JLPT, revisión ni publicación. Cada lote debe
recalcular el vínculo efectivo y actualizar el estado, sin contar títulos/notas.


## Preparación del siguiente apoyo F.07 (propuesta, no implementación)

Investigación independiente de solo lectura del 17/10: tres grupos escritos
posibles —moras especiales, contraste léxico y segmentación—, sin atribuir
escucha/habla a tareas de texto. Referencias primarias para verificar autoría:
[TUFS っ](https://www.coelang.tufs.ac.jp/ja/en/pmod/practical/02-01-01.php),
[vocales largas](https://www.coelang.tufs.ac.jp/ja/en/pmod/practical/02-02-01.php),
[ん](https://www.coelang.tufs.ac.jp/ja/en/pmod/practical/02-03-01.php).
Candidatos de contraste おばさん/おばあさん, ビル/ビール y おと/おっと requieren
comprobar entrada, sentido y contexto en el material léxico antes de incorporarse.
No adoptar かじ sin desambiguar su sentido/homofonía. えい escrito en palabras
como がくせい/せんせい no equivale a evaluar su realización acústica. Los resultados
de esta investigación no suman cobertura ni medios; la implementación irá tras
cerrar y comprobar el lote nominal en curso.

Corte posterior nominal: 28 IDs vinculados (26 F/dos N5), ocho implementados en su alcance/veinte parciales, cero revisados/publicados. [Evidencia](lote-n5-nominal.md).

Preparación posterior a F.07: [N5.01.3–.5, referentes/preguntas/tratamientos](lote-n5-referentes.md), investigación contrastada; aún no implementado ni contado.


## Cambio de escala de coordinación (indicación del usuario, 2026-10-17)

Después del cierre F.07, entregar un bloque sustancial de **comunicación inicial
N5**: ampliar N5.01.1–.5 y desarrollar N5.02.1–.5, con deixis/preguntas/elipsis
y ortografía de partículas que se enseñen y evalúen realmente. No es una
plantilla por subnivel ni acredita cobertura por mera mención. Tres Luna
reutilizados acuerdan matriz, implementan, se auditan y verifican el flujo
completo; el coordinador revisa el paquete consolidado. Propuesta/autoría/
comprobación/revisión/publicación permanecen separadas. Estado del bloque
aún en preparación; ninguna cantidad nueva se suma hasta obtener evidencia.

Preparación siguiente consolidada por Luna (propuesta, no implementación):
[bloque N5.05–N5.10, cantidades/tiempo/acciones](bloque-n5-cantidades-tiempo-y-acciones.md).
Matriz y fuentes con revisión cruzada; contrato numérico/japonés mixto por
acordar después del freeze/QA de comunicación N5. No suma cobertura.
