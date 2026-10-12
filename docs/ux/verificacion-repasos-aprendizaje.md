# Cuaderno: foco, Repasos y Mi aprendizaje

2026-10-11, America/Lima. Base revisada por Luna: `671eb44`.
Entrega local recuperable: etiqueta Git `ux-cuaderno-repasos-2026-10-11`.
Sin publicación. La goal existente volvió a `active` según `get_goal` tras la
reanudación del usuario; se conserva su objetivo. No se creó otra goal ni auxiliar.

## Cambios y límites

1. **P2 de Luna reproducido y corregido.** Curso → Fundamentos → término sin
   resultados → Tab → Restablecer → Enter devolvía 20 unidades, pero dejaba el foco
   en BODY. El botón desaparecía al vaciar el filtro. Ahora enfoca explícitamente
   el input, que permanece montado. No se enfoca en cada cambio de texto ni se
   reinicia el nivel. Teclado completo hasta unidad, retorno, Inicio, bloque y
   recarga conserva el texto sin enviar y cero intentos.
2. **Repasos.** Pendientes ahora y próximos separados, fechas reales del calendario
   derivado, modalidad y objetivo legibles. Estado vacío con continuar/explorar.
   Un repaso activo se puede continuar; no se sustituye con otro desde la cola.
   El bloque previo queda en `resume`. Se puede retornar desde la cola o el estudio,
   antes de enviar o después del feedback. Se conservan fase, índice, respuesta
   multilínea, ayuda y demás campos del bloque. El texto sin enviar del repaso se
   descarta al retornar: se explica junto a la acción. Pausar/Inicio y recargar sí
   conserva ese texto. No se añaden múltiples sesiones por muestra.
3. **Mi aprendizaje.** Objetivos agrupados con modalidad, último intento, respuesta,
   resultado y fecha. Filtros por modalidad, pendientes y apoyo; vacío recuperable
   con retorno de foco al selector. Historial completo de la selección desplegable,
   IDs/UTC/versiones en otro detalle secundario. Ayuda, corrección, desconocimiento,
   falta de dictamen y hora dudosa se explican por separado. No se inventa cuándo
   se consultó cada pista: el evento solo conserva apoyo booleano, guía o ayuda.

Nuevas superficies reutilizan App, engine/store/backup/content/media. No cambia
ningún archivo de `src/learning/`, esquema, política, contenido, catálogo, ID,
manifiesto ni medio. No dependencias nuevas ni investigación general.

Se conserva `shirube-pilot-intervals-v1`: desconocimiento sin ayuda ni repetición
es un intento fallido con repaso inmediato, nunca acierto. Pendientes, correcciones,
apoyos y reloj dudoso no actualizan memoria. Los intervalos de coincidencias
independientes siguen en 1/3/7/14 días; no se introduce FSRS ni dominio estimado.
La explicación de la política es secundaria y el carácter provisional sigue visible.

## Evidencia ejecutada

| Comprobación | Resultado y artefacto |
|---|---|
| P2 antes de corregir | RED esperado: `ok:false`, foco BODY; `output/playwright/search-keyboard-red.json`. |
| P2 y recorrido íntegro por teclado | GREEN: siete comprobaciones; input tras reset, foco en unidad/nivel, búsqueda, respuesta exacta y recarga sin eventos. `scripts/ux-search-keyboard-check.js`, `search-keyboard-green.json`. La inserción de japonés por Playwright no se presenta como IME nativo. |
| Repasos/aprendizaje en Chromium dev | `scripts/ux-learning-check.js`: `ok:true`, 37 comprobaciones. Vacíos, cola y fechas, bloque exacto, repaso en curso, pausa/recarga, descarga/restauración, feedback recargado sin reenvío, filtros/foco, apoyo/repetición/pending/reloj, detalles/IDs, tres modalidades, tema y 390/320 px. `learning-check.json`. |
| Escucha y nuevo retorno | Incluida en las 37: título sin solución revelada, comprobación bloqueada antes del fin, WAV real hasta onended, retorno directo conserva bloque y no crea intento por escuchar. No prueba audibilidad ni pronunciación humana. |
| Producción local | Preview del build en 5174: `scripts/ux-learning-production-check.js`, nueve comprobaciones `ok:true`: restaurar fixture, repaso activo, retorno exacto, evidencia/filtro, 320 px, P2 con Tab/Enter y conservación de eventos. `learning-production-check.json`. No despliegue remoto. |
| `npm test` | Exit 0, 13 pruebas existentes. `learning-tests.txt`. |
| `npm run build` | Exit 0; generación, temas, tipos, Vite y presupuesto. 96.7 KiB gzip inicial / 200 KiB. `learning-build.txt`. |
| Invariantes | `git diff --check` sin errores; `git diff -- src/learning/` vacío. Informe de Luna SHA-256 conservado: `b8d5b02ec66757ffb3ace742a4c5b9bc46e9f7360a1a83bd35eeefb4f2459bc5`. |

Los JSON y logs anteriores están en `output/playwright/`. Los scripts se ejecutan
con el wrapper Playwright existente, sesión `shirube-ux`, mediante
`run-code --filename scripts/<nombre>.js`; dev usa 5173 y producción 5174.
La prueba de producción requiere el build servido y la fixture exportada por la
de dev (`repaso-pausado-fixture.json`). El CLI puede devolver exit 0 con `ok:false`:
se inspeccionó y validó el JSON, no solo el código de salida.

Todos los registros son **fixtures de contextos aislados**, no progreso del usuario.
La fixture principal utiliza siete eventos con fechas controladas respecto al reloj
del equipo para cubrir vencido/futuro/repetición/hora dudosa. Se añade un intento real
del recorrido de repaso y, después de las capturas, otra fixture de desconocimiento
auditivo para probar el retorno. Sus cantidades no miden eficacia ni aprendizaje.
La descarga/restauración pasa por el formato/hash/manifiesto existentes y el diálogo
de confirmación; devuelve repaso activo y bloque previo sin duplicar los siete eventos.

Se ajustaron dos selectores del guion global anterior al nuevo marcado (botón de
repaso e historial sin tabla). No se repitieron sus 46 respuestas ni los escenarios
de cuota/corrupción/módulos que este cambio no modifica; su evidencia anterior sigue
en `verificacion.md` y `verificacion-cuaderno.md`. Las primeras ejecuciones del nuevo
guion requirieron corregir selectores de prueba (contador en el nombre accesible,
combobox) y esperar el render posterior al commit de audio. No fueron nuevos fallos
demostrados de la app; el resultado conservado es la ejecución final completa.

## Inspección visual y siguiente revisión

Capturas `cuaderno-repasos-*` y `cuaderno-aprendizaje-*`: escritorio 1280 px,
390/320 px y tema Grafito. Se inspeccionaron capturas representativas de jerarquía,
legibilidad japonesa, espaciado, foco, paneles y fechas. Se conservan tipografía,
roles semánticos y composición Cuaderno. La evidencia mide ausencia de desbordamiento
horizontal a 320/390; no acredita todos los dispositivos ni lector de pantalla.

**Siguiente acción:** Luna puede revisar la etiqueta estable indicada arriba, con
prioridad en retorno antes/después de enviar, foco de reset, filtros y condiciones
de evidencia. Escribir únicamente en su informe. El principal resolverá hallazgos
y repetirá solo los recorridos afectados. Tras guardar la versión estable, coordinará
directamente con el chat Luna existente, con autorización expresa del usuario.
La dirección Cuaderno fue elegida expresamente; estos refinamientos no se declaran
aprobados por silencio y todavía no tienen revisión auxiliar posterior.

IME japonés real, lector de pantalla y zoom nativo siguen sin comprobar. No hay
workflow de dictamen humano, ledger individual de ayudas/audio, migración general,
elegibilidad curricular ni sincronización. Ninguna muestra o WAV pasa de borrador.
La goal global permanece activa: no se declara completa por estas pruebas.
