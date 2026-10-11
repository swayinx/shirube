# Auditoría de aceptación de la especificación

2026-10-11. Separar cumplimiento documental de autoría, revisión y disponibilidad.
Los conteos se obtienen de scripts; este cuadro revisa el significado del alcance.

| Resultado exigido | Entrega y criterio comprobable | Límite conservado |
|---|---|---|
| 1. Especificación | `especificacion.md`, `muestras.json`: contratos, objetivos observables, seis modalidades, cuatro fases, familias, ficha léxica/kanji, revisión y lección lista. | Contrato editorial, no evaluadores implementados; objetivos automáticos necesitan afinado al producir actividades. |
| 2. Aplicación en todo recorrido | `casos.json`: 18 casos, tres por cada F/N5/N4/N3/N2/N1; previos, novedad, tarea, apoyos, evidencia, transferencia y repaso. | Selección manual ilustrativa; etiquetas no bloquean, novedad no requisito. No prueba retención de alumnos. |
| 3. Conversación | `produccion.md` matriz, `dialogos.json`: dos por N5–N1 + dos microinteracciones; transcripciones/interpretaciones, participantes, turnos, registro, alternativas y variación. `revision-linguistica.md` contrasta fuentes y señala revisión humana. | Modelos originales IA; audio inexistente y naturalidad humana pendiente. No corpus de conversación espontánea ni revisión nativa. |
| 4. Léxico/kanji | Política por banda/fuentes, 6 fichas muestra; inventario deduplicado, versiones/hashes/licencias, discrepancias y lecturas/palabras candidatas. | No ranking de frecuencia ni cantidades oficiales. Permiso Waller original no consultable; selección de sentidos/lecturas y vacíos léxicos señalados en inventario. |
| 5. Medios/evaluación | Contratos de recurso/intento; tabla de cuándo exigir medios y ocultar apoyos; rúbricas, variantes, ambigüedad, IME, habla/trazos y repaso por habilidad. | Diseño sin generación masiva, sin calibración de evaluadores ni FSRS implementado. |
| 6. Cobertura/producción | Matriz de 258 capítulos/1604 IDs explícitos, familias/perfiles y carencias; lotes P0–P7 y migración local→nube con IDs/eventos compatibles. | Trazabilidad completa; perfiles propuestos, DAG fino pendiente por actividad. No se implementa ni despliega infraestructura. |

La aceptación se refiere a **especificar y auditar** el material y sus carencias,
no completar su autoría. Revisión humana, medios, dependencias finas y pruebas de
app son puertas de producción explícitas; no se computan como realizadas. La
carencia de permiso original Waller requiere resolver o sustituir antes de
redistribuir públicamente, no rellenar licencias inventadas.

Verificaciones ejecutables: regeneración de cobertura y kanji, comparación exacta
de IDs contra volúmenes/índice, unicidad, referencias a fuentes/familias/perfiles,
conteos por banda, hashes, etiquetas/suplementos, campos de muestras, DAG de muestra
con controles negativos de ciclo/huérfano/duplicado y conservación de estados.
No se requieren pruebas de navegación de una app que este encargo no modifica;
la navegación real forma parte de P1 antes de declarar disponible una lección.
