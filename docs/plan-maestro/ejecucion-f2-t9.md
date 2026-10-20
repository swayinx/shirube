# F2-T9 — ejecución y evidencia

**Fecha:** 2026-10-19. **Clase:** L. **Resultado:** completada; habilita el
cierre S de F2-T8, pero no abre Fase 3 por sí sola.

## Alcance y secuencia

1. Compactar el índice síncrono a esquema 6 preservando identidad, orden,
   prerrequisitos y contratos rehidratados.
2. Completar el pipeline D8: asociaciones semánticas por ID, fuentes con hash y
   licencia, vistas SVG progresivas y hoja de contacto para inspección.
3. Asignar las cuatro cubiertas D01 seleccionadas a unidad/lecciones generadas;
   mantener pendientes las demás sin usar imágenes de relleno.
4. Verificar checks focales, UI y build; cerrar solo dentro del tope de
   `180.296 bytes gzip`.

## Criterios y resultado

- Las cuatro plantillas de razón usan códigos negativos y se reconstruyen en su
  texto exacto. IDs canónicos de objetivo, IDs de tarea, defaults opcionales y
  `mediaId` de portada usan representación compacta con rehidratación desde sus
  datos propietarios. Los IDs no canónicos conservan su valor.
- `npm run check:covers` y `node scripts/check-semantic-covers.mjs` validan 35 recursos asignados y 128
  destinos pendientes de un total de 163; las selecciones deben estar enlazadas
  al destino del catálogo. `check:course-route` comprueba el panorama y las tres
  escenas de D01 en la proyección de navegación.
- Se renderizó e inspeccionó `output/cover-sheets/d01-pilot.png`, con cuatro
  tarjetas a tamaño de unidad y miniatura, temas claro/oscuro. No se observaron
  recortes ni solapamientos. Es una inspección técnica, no revisión didáctica.
- `npm run check:course`, `npm run check:covers`, `npm run check:media`,
  `npm run check:lesson-payloads`, `npm run check:content-batches`,
  `npm run check:course-route`, `npm run build:ui` y `npm run build` pasan.
  Entrada inicial: **180.292/204.800 bytes gzip**, cuatro bytes bajo el límite
  de F2-T8. Métricas (`node scripts/metrics.mjs`): 82 lemas (49 N5), 0 kanji
  (0/84), 102 patrones (85 N5), 108 lecciones curriculares, 58 repasos, 628
  tareas independientes, 0 % audio, 0 % revisado, 35/163 cubiertas.

## Límites

D01 permanece en borrador, con acceso bloqueado por prerrequisitos y revisión.
No hay recursos publicables; 51 propuestas de audio continúan pendientes. La
revisión humana de japonés, medios y pertinencia visual sigue pendiente. Vite
mantiene los avisos de chunk >500 kB e import dinámico ineficaz.
