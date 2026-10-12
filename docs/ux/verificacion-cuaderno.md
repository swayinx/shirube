# Cuaderno: opciones y Curso

2026-10-11, America/Lima. Dirección Cuaderno elegida expresamente por el usuario;
este tramo implementa sus dos refinamientos. No declara toda la goal terminada ni
aprueba material. Punto recuperable anterior: `62766d0`. Sin publicación.

## Resultado

1. Cuaderno en `http://127.0.0.1:5173/`; enlace anterior A compatible. Enfoque queda
   como comparación por URL; laboratorio anterior en `/?laboratorio=1`.
2. Opciones en panel lateral nativo sobre la vista actual: tema, recuperación
   secundaria, cerrar/Escape, retorno de foco. Importar conserva confirmación y
   descarga previa; errores y texto recuperable accesibles dentro del panel.
3. Curso: seis niveles y temas transversales aparte → unidades del nivel → una
   unidad con sus apartados. Búsqueda por título/ID dentro del nivel, retorno con
   búsqueda/foco conservados y estado de referencia explícito. Sin lista inicial
   de 258 capítulos. «Unidad del temario» conserva la identidad editorial del capítulo.

Markdown/tablas usan dependencias ya instaladas. Referencias a archivos internos
en sección secundaria, con sus rutas conservadas, sin tratarlas como páginas web.
No se modificó engine/store/backup/content/media, esquema, manifiesto ni catálogos
fuente; no investigación nueva ni multimedia masiva. Los intentos del usuario no
se utilizan en los contextos de prueba.

## Evidencia ejecutada

| Comprobación | Resultado |
|---|---|
| `npm test` | Exit 0, 13 pruebas; salida completa `cuaderno-tests.txt`. |
| `npm run build` | Exit 0: tipos, temas, generación/validación del índice, Vite/presupuesto. Inicial 93.3 KiB gzip / 200 KiB. `cuaderno-build.txt`. |
| Interacción dev, Chromium aislado | `scripts/ux-cuaderno-check.js`: `ok:true`, 68 comprobaciones, cero excepciones inesperadas. Todos los grupos/IDs/orden, búsqueda, detalle, tabla/japonés, panel sin cambiar pantalla/URL/pestañas, teclado/Escape/foco, tema, texto guardado/recarga, descarga y doble restauración, cancelación, JSON inválido, cuota y rescate. |
| Carga dev y producción | `scripts/ux-load-failure-check.js`: `ok:true`, 22 comprobaciones. Módulo interrumpido, navegación preservada, recarga bloqueada durante transacción real demorada, retorno con texto/foco y recuperación. Después, unidad y panel correctos en 5173/5174. |
| Build final | `scripts/ux-cuaderno-production-check.js`: `ok:true`, ocho comprobaciones. Referencias internas, panel/retorno y detalle con tabla a 390/320 px, sin desbordar la página ni excepciones inesperadas. |
| Pantalla estrecha | Niveles/panel a 390/320 px; nombres dentro de tarjetas. Detalle con tabla también comprobado en producción; tabla con desplazamiento propio, filas sin partir y uso de flechas por teclado comprobado. Capturas inspeccionadas por el principal, sin atribuir aprobación al usuario. |
| Diferencias | `git diff --check` sin errores. Fuente/catálogos/motor y contratos de respaldo conservados. |

Resultados completos de los tres scripts y conteos generados desde el índice:
[`cuaderno-resumen-verificacion.json`](cuaderno-resumen-verificacion.json).
Los 47 intentos/cinco familias y recuperación previos siguen documentados en
`verificacion.md`; no se repitieron por cambios de composición. Los scripts antiguos
de recorrido/recuperación se adaptaron al panel y grupos; no se presentan como una
nueva ejecución completa de esos recorridos.

## Incidencias y correcciones

- El primer assert de Tab era demasiado restrictivo: Chromium pasa de un dialog
  modal a controles del navegador, representados por `BODY` como elemento activo.
  Traza confirmó que nunca enfocaba controles del fondo. Se corrigió el assert;
  se conserva el comportamiento nativo, sin añadir una trampa de foco artificial.
- Restauración: capturar `document.activeElement` tras operaciones asíncronas no
  identificaba siempre el disparador. Se pasa y conserva el selector original antes
  de validar el archivo. RED y GREEN: cancelar vuelve al selector dentro del panel.
- Unidad interrumpida: el import fallido se conserva durante esa página en Chromium.
  Se añadió recarga explícita deshabilitada mientras guarda, con instrucciones para
  volver a Curso. Se comprobó abrir otra unidad y recuperar la que falló tras recargar.
- Revisión de captura: se redujo la tipografía de tarjetas estrechas para que
  «Fundamentos» cupiera dentro. Se añadió comprobación geométrica al script.

Resultados intermedios/traza en `cuaderno-incidencias.json`; no son el estado final.

## Reproducción

Con el servidor existente en 5173 y Chromium/config ya instalados:

```sh
bash /home/chris/.agents/skills/playwright/scripts/playwright_cli.sh -s=shirube-ux run-code --filename scripts/ux-cuaderno-check.js
```

Para producción, después del build, iniciar temporalmente
`npm exec vite -- preview --host 127.0.0.1 --port 5174 --strictPort` y ejecutar el mismo
wrapper con `--filename scripts/ux-load-failure-check.js` o
`--filename scripts/ux-cuaderno-production-check.js`. Cerrar el preview al terminar.
Inspeccionar el objeto `ok`: el CLI puede devolver exit 0 aunque el script devuelva
`ok:false`. Todas las ejecuciones se parsearon y comprobaron, sin inferir éxito del CLI.

Capturas vigentes en `output/playwright/cuaderno-curso-*`, `cuaderno-opciones-*`,
`cuaderno-unidad-tabla-*` y `cuaderno-carga-recuperable-*`. Respaldo con sufijo
`prueba` generado en contexto aislado; no restaurarlo como si fuese del usuario.

## Pendientes y siguiente acción

Continuar el acabado de Repasos/Mi aprendizaje con Cuaderno y valorar los
refinamientos en uso. La elección inicial no aprueba automáticamente todo cambio.
IME real, lector de pantalla, zoom nativo y revisión humana de japonés/audio siguen
sin comprobar; no se sustituyen con composición sintética o capturas. Las cinco
muestras y ambos audios permanecen borradores, sin material nuevo disponible.
Se conserva el alcance local de P1 y sus límites de elegibilidad, memoria y migración.
