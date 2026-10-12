# Verificación del tramo UX local

2026-10-11, America/Lima. Registro del tramo inicial A/B y contratos. **Actualización:**
el usuario ya eligió Cuaderno; Curso y opciones se refinaron. Resultados vigentes de
ese cambio en `verificacion-cuaderno.md`. La condición antigua de «sin elección»
de las secciones históricas siguientes queda sustituida; el material sigue borrador.

## Ejecución confirmada

| Comprobación | Resultado y evidencia |
|---|---|
| `npm test` | Exit 0, 13 pruebas. Evaluación, ayudas/correcciones, calendario, clockDoubt, backup, cuotas, corrupción, perfiles y orden local. `tests-verificacion.txt`. |
| `npm run build` | Exit 0; TypeScript, 3 temas/17 pares de color por tema, catálogo 258 capítulos/1604 subapartados y Vite. Inicial 91.7 KiB gzip / límite 200 KiB. `build-verificacion.txt`. Los mínimos de color de 3:1 corresponden a controles/foco; texto usa 4.5:1. No es auditoría completa WCAG. |
| Navegador real, localhost | Chromium instalado, Playwright CLI; contexto nuevo aislado. Cinco recorridos completos explicación→guía→independiente: 46 intentos. Un repaso adicional retorna exactamente al bloque/respuesta pausados; 47 eventos tras doble restauración, sin duplicados. `navegador-verificacion.txt`. |
| Ayuda, vacío, pending, teclado | Vacío bloqueado; Enter comprueba; ayuda persiste tras recarga y excluye independencia; variante abierta pendiente; foco a Continuar tras feedback y retorno al campo. Composición sintética no envía, sin presentarla como IME nativo. Mismo log. |
| Audio | Ambos WAV realmente cargados/reproducidos hasta fin; envío bloqueado antes del fin, interrupción/fallo sin evidencia, reintento funciona. Transcripción oculta en independiente. Navegador headless no acredita audibilidad humana ni pronunciación correcta. |
| Recuperación | Conflicto entre dos pestañas, cuota inducida, corrupción, tema ausente, reloj controlado y perfiles distintos. Último estado confirmado intacto, texto no guardado copiable, rescate descargado, confirmación antes de reemplazar perfil vacío. `recuperacion-verificacion.txt`: `ok:true`, sin excepciones JavaScript inesperadas. |
| Cambio final de etiquetas/feedback/foco | Comprobación afectada independiente, con fase preparada como fixture explícita. «No lo sé» explica ausencia de acierto y repaso inmediato; modalidad legible, título enfocado, Escape cancela y retorna foco. `feedback-foco-verificacion.txt`. |
| Pantalla estrecha / temas | Inicio y estudio A a 390 px; alternativa B y escucha A a 320 px sin scroll horizontal. Grafito persiste tras recarga, Papel restaurable. `estrecha-verificacion.txt` y capturas. Revisión visual del principal no equivale a aprobación del usuario. |
| Fallo de carga del temario | RED: sin módulo desaparecía la raíz React. GREEN: navegación preservada, vuelta al estudio con texto/foco, recarga deshabilitada durante una transacción real demorada y reintento posterior correcto. Comprobado en dev 5173 y build de producción 5174; `carga-verificacion.txt`. |
| Diferencias | `git diff --check` sin errores. Sin cambios en contenido/medios ni manifiestos; sin nuevas dependencias/servicios/remoto. |

`resumen-verificacion.json` se generó parseando los cinco resultados `ok:true`
y la salida de pruebas/build; no se repitieron conteos manuales del material.
El historial de prueba es artificial, de laboratorio, con fechas del equipo y
contextos aislados. Los casos de reloj/errores y algunas fases se prepararon como
fixtures explícitas. No se reescribe el perfil del usuario para estas pruebas.

## Reproducción

Con Node/npm y las dependencias ya presentes del proyecto, en una terminal:

```sh
cd /home/chris/Projects/shirube
npm run dev
```

En otra terminal, usando el wrapper disponible en este equipo y el Chromium ya
instalado (configuración en `output/playwright/cli.config.json`):

```sh
cd /home/chris/Projects/shirube
bash /home/chris/.agents/skills/playwright/scripts/playwright_cli.sh -s=shirube-ux open 'http://127.0.0.1:5173/?propuesta=cuaderno' --config output/playwright/cli.config.json
bash /home/chris/.agents/skills/playwright/scripts/playwright_cli.sh -s=shirube-ux run-code --filename scripts/ux-browser-check.js
bash /home/chris/.agents/skills/playwright/scripts/playwright_cli.sh -s=shirube-ux run-code --filename scripts/ux-recovery-check.js
bash /home/chris/.agents/skills/playwright/scripts/playwright_cli.sh -s=shirube-ux run-code --filename scripts/ux-narrow-check.js
```

Para repetir el fallo de carga también en producción, ejecutar `npm run build` y
`npm exec vite -- preview --host 127.0.0.1 --port 5174 --strictPort` en otra terminal,
y luego el wrapper con `run-code --filename scripts/ux-load-failure-check.js`.
La instancia temporal de preview se puede cerrar después; 5173 es la propuesta.

Ejecutar recuperación después del recorrido: usa su respaldo de laboratorio.
No instalar nada nuevo para repetir esta verificación. Las rutas a Chromium y al
wrapper son específicas de este equipo; en otro se requiere adaptar el ejecutable.
Los scripts devuelven `ok:true/false`: **no basta con el exit code de Playwright
CLI**, que puede ser cero cuando la función devuelve un objeto de fallo. Inspectar
el resultado como hizo la validación del resumen. Las restauraciones automáticas
se verificaron mediante eventos reales de descarga; cada navegador puede pedir
permiso para múltiples descargas y el usuario debe conservar el archivo.

## Reproducciones y límites abiertos

- Carga del temario: reproducción anterior en `carga-red-verificacion.txt` y captura
  `ux-carga-red.png`; recuperación actual en `carga-verificacion.txt` y capturas
  `ux-carga-recuperable-5173.png`/`5174.png`. Se limita el error al catálogo y se
  conserva App montada; no se cambia engine/store ni se instala una dependencia.
- Doble envío reproducido antes del fix: dos activaciones guardaban dos UUID.
  La ejecución actual comprueba un único evento para esas activaciones.
- Orden y perfil: RED en `tests-contratos-red.txt` y `tests-orden-red.txt`, GREEN
  posterior. Igual timestamp no se ordena por UUID; logs divergentes se rechazan.
- Dos intentos iniciales de automatización fallaron por selectores (nombre Repasos
  ahora incluye contador; etiqueta implícita de Tema incluía opciones). Se ajustó
  el selector y se dio nombre accesible explícito al select. Resultado final
  parseado `ok:true`; `ux-check-failure.png` es una captura intermedia, no estado final.
- No se probó un IME real del sistema, lector de pantalla, zoom nativo, otro motor
  de navegador ni avería física. Pantalla estrecha no sustituye todas esas pruebas.
- No hay cierre de revisión lingüística/audio, elegibilidad curricular, frecuencia,
  dominio, FSRS, ledger completo de interacciones, crecimiento o migración general.
  Manifiestos incompatibles no se importan. No se crea ningún dictamen humano.
- La UI anterior sigue rechazada. A/B son propuestas locales para valorar; no se
  aprobó ninguna por silencio. Curso, historial y preferencias tienen integración
  funcional mínima y requieren acabado tras decidir la composición.

## Continuación concreta

Leer `contratos-y-auditoria.md` y `verificacion-cuaderno.md`. La dirección elegida
es Cuaderno; Curso/opciones ya se refinaron. Continuar Repasos/Aprendizaje,
repetir las comprobaciones afectadas y guardar otra versión local. Mantener las
muestras en borrador. No reabrir investigación del curso ni extraer catálogos.
