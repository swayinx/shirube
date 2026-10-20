# Lote N5.05.2–.5: contadores seleccionados

**Estado:** integrado como runtime draft/preview, 2026-10-18. Revisión humana y publicación pendientes.

Conteo antes/después del catálogo, separando práctica de repaso: 101
prácticas/697 tareas y 53 repasos/945 tareas (154 lecciones, 1.642 tareas) →
105 prácticas/712 tareas y 54 repasos/959 tareas (159 lecciones, 1.671 tareas).
El paquete añade 4 prácticas/15 tareas, 14 objetivos únicos y 1 repaso de 14
objetivos. QA Chromium sintético en N5.05.2 aceptó las cuatro formas por teclado,
incluido `じゅっさい`, y conservó el cierre al recargar. No acredita aprendizaje
humano ni IME físico.

Evidencia: [mapa de catálogo](../../output/verification/n5-counters-package-20261018/catalog-map.json),
[reporte Chromium](../../output/playwright/n5-counters-package-20261018/report.json).
Draft, revisión humana, licencia/derechos, audio, portadas y publicación siguen
pendientes por separado.

## Decisión de paquete

Se mantienen los cuatro IDs editoriales con cobertura parcial, en una unidad de
uso con cuatro prácticas. Son tareas escritas atómicas con una respuesta y un
objetivo por tarea; cada tarea expone los campos del adaptador canónico.

| ID | Selección enseñada y evaluada | Muestra | Fuera de alcance |
|---|---|---|---|
| N5.05.2 | ～人 y ～さい | ひとり／ふたり; 3さい／10さい | はたち y edades fuera de la muestra |
| N5.05.3 | ～枚／～冊／～本 | dos hojas, dos libros, tres botellas | Paradigmas y objetos no enseñados |
| N5.05.4 | ～つ e いくつ | dos manzanas; recuperación de いくつ | Frase con cesta/あります/は/か; ～個 y ～回 |
| N5.05.5 | Práctica de formas irregulares seleccionadas | ひとり／ふたり, ひとつ／ふたつ, いっぽん; se repite さんぼん | Respuestas concatenadas y generalización del paradigma |

Cada tarea tiene enseñanza previa visible en sus pasos y el mismo ejemplo
lingüístico que se espera recuperar. Las preguntas admiten solo la forma indicada
en `acceptedAnswers`; `acceptedVariants` está vacío hasta justificar variantes.
No se normalizan comas ni se aceptan respuestas compuestas. La repetición de
さんぼん usa el mismo `itemId`/`objectiveId` que N5.05.3: el cambio de contexto
no justifica un dominio separado. Se conservan 15 tareas y 14 objetivos únicos.

Los rangos se limitan a reactivos concretos, no a paradigmas. Para edad se
eligieron 3さい y 10さい dentro del rango 1–10 de la matriz; はたち queda fuera.
La fuente de contadores Marugoto Starter A1 Wordbook es p.81 impresa (p.80 es
la tabla de cardinales), PDF [fuente primaria](https://marugoto.jpf.go.jp/assets/docs/download/starter_a/MarugotoStarterWordbook_EN.pdf).
Irodori Starter Grammar Notes fue consultado: PDF p.15/L6-18 trata selección de
comida y no respalda estos contadores; se excluye de la enseñanza activa.
Marugoto p.81 impresa se verificó descargando el PDF y extrayendo texto: incluye
la tabla 1–10 y las filas seleccionadas de contadores/interrogativos. Esto no
determina licencia ni aprobación lingüística. ～個/～回 siguen pendientes.

## Integración y aceptación

- Preservar las 154 lecciones runtime anteriores, Session v1 y el prefijo
  histórico de 110; anexar cuatro prácticas y un repaso al final.
- Resolver `itemId`/`objectiveId` contra el catálogo y enlazar cada kana a
  objetivos de lectura canónicos; っ reutiliza el objetivo de sokuon.
- Resolver por el adaptador canónico y comprobar que cada `ResponseSpec` y
  `acceptedAnswers` sobreviven a la proyección sin alterar runtime compartido.
- Mantener una respuesta/objetivo por tarea y enseñar cada forma antes de
  recuperación independiente.
- N5.05.4 es parcial mientras ～個/～回 no tengan cobertura; sin aprendizaje
  humano, aprobación lingüística/derechos, medios o publicación.

Comprobación focal: `npm run check:n5-counters`, que valida IDs, 15 tareas,
14 objetivos únicos, referencias de kana, catálogo, elegibilidad, payload lazy
y cinco mutaciones negativas. El índice compacto conserva gates síncronos y los
payloads contienen respuestas/enseñanza con hash. Session v1 no cambia. Revisión
humana, derechos, audio, portadas y publicación permanecen pendientes.
