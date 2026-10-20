# Auditoría de valores y reglas fijas

Actualizada: 2026-10-15, America/Lima. La tabla conserva la fotografía
**anterior a la corrección** tomada por el agente de documentación. El coordinador
integró después el cambio y registró las comprobaciones en
[TEMAS-01](../funcionalidades/temas-y-presentacion.md). No se afirma una
eliminación de todas las constantes del proyecto.

## Hallazgos antes de la corrección

| Área | Evidencia en el código inspeccionado | Clasificación y decisión |
|---|---|---|
| Colores incrustados en la UI elegida | `prototipo-ui/beginner-course.ts` incluye seis propiedades `Lesson.color` con hex; la entrada histórica de galería en `prototipo-ui/main.tsx` declara colores de tema por unidad y los pasa como `--unit-bg`. `prototipo-ui/inicio-cero.css` contiene colores literales para banner/arte/feedback y reglas distintas en claro/oscuro; también tiene tokens locales de error/cercanía. | **Duplicación visual real.** Tema/paleta corresponde a fuente central semántica; contenido debe declarar tono/categoría de cubierta (`coverTone`), no pintar directamente. La galería tiene valores fijos porque representa ejemplos, pero como CSS siguen quebrando tema y deben consumir el sistema compartido. Pendiente comprobar la migración visual acordada. |
| Resultado redirigido | `prototipo-ui/beginner-input.ts`, `feedbackForAttempt()` asigna `redirected` a `visualResult: 'neutral'`; `beginner-practice.tsx` compone clase `result-neutral`; `inicio-cero.css` no define una tarjeta propia neutral/info. | **Hueco de estilo observado.** El contrato correcto evita marcar falso fallo, pero el tema no le aporta tratamiento visual diferenciado. El cambio de color no debe reinterpretar la evidencia ni tocar la clasificación, que quedó fuera del alcance del cambio visual coordinado. |
| Cobertura del validador | `scripts/check-themes.mjs` lista los tokens y temas bajo `src/themes/`, comprueba esquema/contraste y luego busca literales solo recorriendo CSS/TSX dentro de `src/`. No incluye `prototipo-ui/`; el filtro incluye `tsx` y `css`, no datos de tema JSON, TS de contenido, CSS de galería por un ámbito explícito ni HTML. | **Hueco de guardia.** Una ejecución sin fallo solo prueba las rutas cubiertas. Coordinador anunció ampliar la cobertura a código mantenido de prototipo excluyendo vendor y medios procedenciados; implementación y salida posterior siguen por confirmar. |
| Sistema de temas de `src/` | `src/themes/papel.json`, `tinta.json`, `grafito.json` contienen paletas semánticas; `scripts/check-themes.mjs` descubre JSON desde la carpeta. `src/style.css` usa custom properties sin hex directo en la app base; `src/proposal.css` consume roles semánticos. El estado vigente dice que los temas se descubren desde archivos, pero es la app anterior. | **Centralización parcial válida, integración separada.** El catálogo JSON tiene una fuente por tema y el checker revisa contrastes seleccionados. La UI elegida importa Tabler y sus propias hojas; no hay evidencia de que consumiera dichos temas o de un selector común. No transferir el hecho de la app base a la UI elegida. |
| Tema claro/oscuro de la galería | `prototipo-ui/main.tsx`: `useState('light')` y efecto asigna `document.documentElement.dataset.bsTheme`; ficha `docs/funcionalidades/README.md` indica que esa galería tiene controles de prueba. | **Dato fijo razonable para una pantalla demo, pero no tema integrado.** En la app final, selección, esquema, defaults y persistencia deben tener contrato común y no quedar como decisiones aisladas de componente. Coordinador planea `src/theme.ts`, contrato JSON y settings; no verificado aquí. |
| Contenido estático de la galería | `prototipo-ui/main.tsx` define array `units` de seis ejemplos con capítulos/texto/arte, `selected` inicia en cero; `submitAnswer()` compara únicamente con `'いえ'`; historial se define como filas constantes; modo voz/lectura/trazo son estados de demostración. README y fichas ya rotulan estas filas como prueba visual sin guardado/progreso real. | **Lógica/datos de ejemplo deliberadamente fijos, y deuda para app real.** No describirlo como evaluador, progreso, grabación o curso real. Al integrar, sustituir por tareas/recursos con contratos y IDs; no intentar convertir cada literal de demo en una preferencia. |
| Curso y evaluación de la dirección elegida | `prototipo-ui/beginner-course.ts` centraliza seis lecciones, ítems, tareas, variantes, IDs y almacenamiento; `evaluateAttempt`, `matchesMeaning`, `recordAnswer`, `nextTask` concentran varias reglas. Mezcla en un mismo módulo catálogo/orden de la muestra, contrato de evaluación y persistencia. | **Fuente centralizada para el prototipo, no arquitectura de curso escalable.** El contenido es fijo; las funciones reutilizan reglas dentro de la muestra. La mezcla es reconocible como limitación, no prueba de “todo hardcodeado” ni instrucción para separar sin necesidad. Para lotes/global, consultar plan curso/grafo antes de diseñar importadores/contratos; no reconstruir motor por bloque. |
| Métricas de la muestra | `prototipo-ui/learning-evidence.ts` comparte agregación por objetivo; categorías `reading`, `meaning`, `writing` y etiquetas son constantes en un solo módulo. Se deduplica primero por tarea/ronda. | **Constantes de contrato legítimas, no preferencias.** Las etiquetas de habilidades y significado de “independiente” afectan al dato. Si se amplía modalidad, actualizar tipado, agrupación, visualización, contrato y pruebas pertinentes en conjunto; no añadir un porcentaje por pantalla ni contar ausencias como fallo. |
| Entrada/feedback | `beginner-input.ts` centraliza modos por tipo; reutiliza `src/learning/input-conversion.ts`; resultados tipados y copy actual están en funciones compartidas. Cercanía de kana calcula un signo de diferencia, con alcance documentado en funcionalidades. | **Reglas localizadas con límites conocidos.** El buffer temporal/regex y códigos IME son implementación de algoritmo; no externalizar por literal. No ampliar diagnóstico heurístico a lengua libre ni confundirlo con evaluación semántica. |
| Base local: unidades/memoria | `src/learning/content.ts` contiene catálogo de muestra y crea preguntas con `q`; `src/learning/engine.ts` concentra política `POLICY`, `DAY`, evaluación exacta, intervalos y validación; `src/learning/study-contract.ts` mapea IDs a lengua/modo. | **Fuente central de prototipo técnico, con deuda curricular ya documentada.** Mapeos y versión son contratos; `POLICY` identifica política. Preguntas/respuestas fijas pertenecen a muestra borrador (procedencia y licencia lo dicen), no cubren el curso. No usar esta lista como producto completo ni introducir un mapeo de idioma en cada vista. |
| Temario/IDs | Volúmenes editoriales y salidas derivadas aportan títulos, IDs y referencias. `scripts/curriculum.mjs`, `material-cobertura.mjs` y `src/views/Curriculum.tsx` cargan/generan la representación. | **Datos curriculares centralizados apropiadamente**, aunque su cobertura/calidad no sea lección lista. Nombres y referencias editoriales fijos no son colores hardcodeados. Cambios deben ir a fuente editorial o manifiesto dueño, con generación/validador; no corregir salida generada a mano. |
| Medios | `src/learning/media.json` y `prototipo-ui/assets/procedencia.json` separan metadatos/atribución de archivos de recurso; `Lesson.art` mantiene nombres de portadas. | **Separación de procedencia válida, metadatos incompletos para producción según estado.** Mantener ID/licencia/estado/revisión y hash cuando aplique. Una URL o síntesis local no implica revisión de pronunciación. Portada fija de demo no equivale a catálogo didáctico. |
| Espaciado y geometría CSS | Hojas de estilos tienen valores de composición/tipografía/breakpoints literales, además de custom properties; ejemplo `beginner-practice` y sus media queries. | **No toda cifra es deuda.** Distancias, límites del contenedor y breakpoints son reglas de layout mientras tengan dueño y no requieran configuración. Promover a token cuando hay variación coordinada, varias vistas consumidoras, tema/preferencia real o criterio de accesibilidad compartido; no hacer slider/opción por cada tamaño. |

## Corrección implementada y comprobada por el coordinador

- Paletas en `src/themes/*.json`; contrato/default base en `src/theme-contract.json`.
  Carga/aplicación compartidas en `src/theme.ts` y adaptación Tabler sin colores
  crudos en `prototipo-ui/theme-bridge.css`.
- Matcha conserva el verde elegido. `info/infoSoft` aportan el tratamiento de
  `result-recognized`. `feedbackForAttempt()` cambió únicamente la categoría
  visual de `redirected`; `evaluateAttempt()` y los resultados/evidencia no cambian.
- `Lesson.coverTone` sustituye a `Lesson.color`; curso y galería consumen roles
  de cubierta. Preferencia/rango de fuente/default y altura compacta en
  `ui-settings.json`, con funciones de apariencia en `ui-preferences.ts`.
- `src/App.tsx` reutiliza el cargador. `freshSnapshot()` toma el default base del
  contrato; el valor sigue siendo Papel y los perfiles existentes se conservan.
- Guardia ampliada a autoría de `src/` y `prototipo-ui/`: CSS/TS/TSX/JS/JSX/JSON/HTML.
  Excluye rutas concretas de paleta, vendor, arte original y derivados. Descubrió
  además `color:white`, que se reemplazó por el rol `accentText`.
- `npm run check:themes`: cuatro temas, 18 pares por tema, 40 archivos, salida 0.
  Navegación Chromium: resultado reconocido coloreado en las cuatro paletas,
  persistencia Grafito al recargar y cinco estados con roles diferenciados.
  Evidencia/tipos/build y límites en [la ficha](../funcionalidades/temas-y-presentacion.md).

## Deuda restante y siguiente acción

La galería conserva `submitAnswer()` con respuesta fija, historial inventado y
escenas de ejemplo; sigue aislada y rotulada como referencia. No integrar esa
lógica como evaluación/registro de la app final. La integración posterior separó
catálogo en `src/course/catalog.ts`, sesión/evaluación en `src/course/session.ts`
y persistencia en `src/learning/profile-*`; la fachada conserva compatibilidad.
[Entrega y contratos](../funcionalidades/integracion-app-real.md).
Inicio ya deriva nombres, ejemplos, cantidades y siguiente actividad desde
`catalog.ts`/`overview.ts`/`eligibility.ts`; el componente `home.tsx` no mantiene otra
lista de vocales o totales. Política de acceso/sugerencias en `selection-policy.json`.
[Contrato y comprobaciones](../funcionalidades/inicio-y-siguiente-paso.md).
Las tarjetas ya consumen las tres unidades reales y sus portadas preview; los
repasos se presentan aparte. `route.ts` posee la proyección y las partes/alcances
viven en el catálogo. El índice editorial se consulta mediante derivados y carga
por demanda, sin declararlo lecciones listas. Copy de otras secciones, cola parcial
y política de memoria global siguen pendientes. Checkpoints por actividad ya
guardan/restauran cursores mediante `openLesson`; `activeAttempt` selecciona el
resultado activo sin depender del último evento global. El
piloto conserva su alcance. `nextLesson()` queda como compatibilidad; no desbloquea
las actividades del controlador integrado.

Medios por `coverMediaId` en `media-catalog.json`, con API y validador compartidos.
`Lesson.art` es un alias legacy; disponibilidad de un SVG no es aprobación de uso.
El catálogo valida revisiones editoriales por alcance para publicar; cambiar solo
`status` no basta. No se crearon revisiones ficticias.

Las constantes de protocolo, IDs, algoritmos y geometría con fuente responsable
no requieren un archivo/configuración por literal. Reglas editables y políticas
reutilizadas sí necesitan dueño único y consumidores compartidos. La guardia de
color detecta formatos conocidos; no es una demostración de ausencia de cualquier
hardcoding o de accesibilidad integral. Próxima acción UI-02: Estudio y contenido
del primer lote sobre contratos compartidos; VIS-01 mantiene aprobación humana
pendiente y una obra distinta por cada unidad añadida.
