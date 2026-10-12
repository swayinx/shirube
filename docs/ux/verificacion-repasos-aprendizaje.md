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

## Cierre de la revisión 0556063: navegación a 320 px

Versión local recuperable: etiqueta `ux-cuaderno-responsive-2026-10-12`; sin
publicación. Se conserva la versión previa `ux-cuaderno-repasos-2026-10-11`.

La revisión auxiliar recibió el informe en `informe-luna.md` (SHA-256
`68171cc51c9ce1492ea559f6935085ce5a8b5317636ac79fd653c2694ce04b4e`, conservado
intacto) y encontró un P2 reproducible: a 320 px, Repasos y Mi aprendizaje tenían
desborde horizontal con scrollbar clásico. Luna midió `scrollWidth=312` y
`clientWidth=305` (7 px). Nuestra RED independiente en
`output/playwright/scrollbar-red.txt` midió `innerWidth=320`, `clientWidth=305`,
`scrollWidth=306` (1 px) y conserva la navegación previa al parche.

El parche compartido reorganiza las cuatro opciones de navegación en una cuadrícula
2×2 hasta 360 px y mantiene blancos de 44 px. El checker usa Chromium con
`--hide-scrollbars` retirado (`scrollbars.config.json`) para acreditar barra vertical
real: `clientWidth < innerWidth`; también exige `scrollWidth <= clientWidth` y cuatro
botones completos. Dev 5173 y preview del build 5174 pasan 24 comprobaciones cada
uno en 320/390/1280 px, con teclado Tab/Enter, Escape y conservación de sesión,
reanudación y siete eventos. Resultados: `scrollbar-dev-green.txt` y
`scrollbar-prod-green.txt`; capturas 320 px: `scrollbar-repasos-build.png` y
`scrollbar-aprendizaje-build.png`. Ambas capturas se inspeccionaron visualmente.

`npm run build` terminó con exit 0 y presupuesto inicial 96.7 KiB gzip / 200 KiB;
transcript con `BUILD_EXIT=0` en `output/playwright/scrollbar-build.txt`.
Las comprobaciones anteriores de 37/9 no se repitieron. La prueba anterior basada
solo en `scrollWidth <= innerWidth` con barras ocultas no acreditaba barra clásica
visible; esta evidencia añade esa condición. No se ejecutó `npm test`.

## Revisión independiente de la versión 138c481

La revisión independiente comprobó el preview estable en 320/390 px con barra
clásica, cuatro botones completos, Tab/Enter a los destinos y retorno de foco tras
Escape. No encontró defectos P0–P3 dentro de ese alcance. Su perfil aislado conservó
ocho intentos sintéticos antes y después; el revisor no envió respuestas ni generó
eventos. Es un perfil distinto de la fixture del ejecutor, que contenía siete
eventos sin cambios. El dictamen está en `informe-luna.md`, SHA-256 actual
`ada98f7e2d2efcdfb8a1b74cf43eadd8ea9f168756d312b0321469a8b3ce07ae`.

El alcance técnico local de esta entrega queda implementado y auditado; la revisión
La revisión `138c481` no repitió los 24 casos de dev/preview, pruebas, build ni generadores. El usuario
eligió Cuaderno expresamente; los refinamientos no tienen aprobación final.

Siguen pendientes IME japonés real, lector de pantalla, zoom nativo, revisión humana
de japonés/audio, valoración final de refinamientos, ledger ampliado, migración,
elegibilidad curricular y sincronización. Ninguna muestra o WAV pasa de borrador.
El cierre técnico no convierte el piloto en curso completo ni aprobación editorial;
Sol confirmará el estado del gestor de goal tras la integración documental.
