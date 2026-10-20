# Lote de katakana y kana modificados

**Fecha:** 2026-10-15, America/Lima. **Estado:** integrado como borrador; sin aprobación editorial ni publicación.

## Alcance implementado

La fuente editable es [`src/course/kana-extension.json`](../../src/course/kana-extension.json), integrada mediante los adaptadores de lote existentes y el runtime de enseñanza generado. Aporta 87 ítems (71 kana: 46 katakana y 25 hiragana con dakuten/handakuten, más 16 palabras), 119 objetivos y 15 unidades. Sumado al catálogo previo, el curso inicial contiene 149 ítems (117 kana y 32 palabras), 213 objetivos, 807 tareas (381 curriculares/legacy y 426 derivadas de repaso), 75 lecciones (46 curriculares y 29 de repaso) y 26 unidades.

Los planes de enseñanza agregados son borradores. En los 46 planes curriculares hay 58 pasos y 92 ejemplos. El material de referencia recoge cuadros institucionales y referencias de palabras; los comentarios comunitarios sirven como reportes de experiencia de aprendientes, no como autoridad lingüística. Ninguna fuente equivale a revisión humana del contenido o de la pronunciación.

## Mapa editorial y medios

El índice editorial conserva 258 capítulos y 1604 subtemas. Solo 19 IDs de subtema están vinculados explícitamente a partes didácticas con lecciones: uno figura como implementado y 18 como parciales. Hay 21 IDs distintos en los registros de partes si se cuentan además F.02.1 y F.02.2, que siguen planeados. No se infiere cobertura por la nota de `editorialSource`: F.04.7 y F.05.1 aparecen en la nota del lote, pero no tienen una parte explícita vinculada y quedan fuera de los 19; F.05.7 es parcial y F.05.8–F.05.10 no están cubiertos.

El plan visual registra 31 portadas seleccionadas y 41 destinos pendientes. Los destinos pendientes muestran un marco vacío y accesible, sin recurso asignado. No se generaron ni buscaron imágenes en este lote; una portada se selecciona después de confirmar el contenido real que representa.

## Contrato y comprobaciones

Se corrigieron contratos de modalidad y anclas editoriales, referencias de fuente léxica, IDs de objetivos repetidos en planes y validadores desactualizados de conteos/orden de lotes. Los IDs estables se conservaron. La guardia de portadas acepta un destino explícitamente pendiente sin asset, pero sigue exigiendo semántica y procedencia a toda selección.

Comprobado el 2026-10-15:

- `npm run check:course`, `check:fundamentals`, `check:eligibility`, `check:media`, `check:covers`, `check:home`, `check:activities`, `check:teaching`, `check:teaching-flow`, `check:teaching-index`, `check:course-route`, `check:unit-evidence`, `check:learning-report`, `check:reviews`, `check:review-session`, `check:profiles`, `check:themes`, `check:ui-preferences`, `check:tabler` y `typecheck:ui`: correctos.
- `npm run build:ui`: código 0, con generadores, guardias y compilación Vite incluidos.
- Chromium local `http://127.0.0.1:5173/#curso`: 26 unidades y 29 rutas de repaso accesibles; se inspeccionó Temario y el recorrido de unidad. No se inició una lección ni se escribieron intentos. Una sola ventana de escritorio; no cubre móvil, lector de pantalla, IME físico ni otros motores.

## Límites y siguiente acción

Los datos, ejemplos, requisitos, fuentes y japonés siguen pendientes de revisión humana. Ningún objetivo está aprobado o publicado. Las pruebas verifican contratos y proyecciones, no corrección pedagógica. Las 19 partes explícitas no completan Fundamentos ni el resto del temario. Antes de añadir otro lote, revisar lingüísticamente este material y decidir la vinculación explícita de las notas F.04.7/F.05.1; luego definir contenido y cobertura de F.06 y comprobar los faltantes de audio/escritura/habla sin reconstruir el motor.
