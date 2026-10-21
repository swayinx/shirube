# TEMAS-01 · Paleta compartida y estados de respuesta

Implementado: 2026-10-15. [Auditoría inicial y deuda](../desarrollo/auditoria-hardcoding.md).
[Guía general de modificaciones](../desarrollo/guia-de-modificaciones.md).

## Qué falló

`feedbackForAttempt()` asignaba `redirected` a `visualResult: neutral` y no había
tratamiento de color propio para ese resultado. Además, la UI elegida mantenía
su paleta en CSS y seis colores de portada por catálogo, fuera de los temas de
la aplicación base. El control solo recorría CSS/TSX de `src/` y no los detectaba.
La inspección inicial contó 119 literales hex en las dos hojas y los dos catálogos;
también se encontró `color:white`. No era una excepción de evaluación para «amor»:
el problema visual dependía del estado compartido de todas las respuestas redirigidas.

## Fuente responsable y funciones

| Responsabilidad | Fuente / función | Consumidores y regla de modificación |
|---|---|---|
| Valores de paleta | `src/themes/*.json`, `colors` | Único lugar para colores crudos. Cada tema debe cumplir el contrato completo. Matcha conserva el verde de la UI elegida; Grafito es oscuro. |
| Esquema y default base | `src/theme-contract.json`: `colorKeys`, `contrastPairs`, `defaultThemeId` | Compartido por el cargador, motor al crear perfil y guardia. Añadir un token exige completarlo en todos los temas y declarar pares de contraste pertinentes. |
| Descubrir y resolver tema | `src/theme.ts`: `themes`, `resolveTheme()` | `import.meta.glob` descubre archivos. No hay una lista de opciones por pantalla. Un ID ausente usa el respaldo; un respaldo inexistente es error. |
| Aplicar tema | `src/theme.ts`: `applyTheme()` | Instala `--token`, deriva `--token-rgb`, asigna `data-theme`, `data-bs-theme` y `color-scheme`. `src/App.tsx` y la UI comparten esta función. |
| Defaults de esta UI | `prototipo-ui/ui-settings.json` | Tema inicial, clave de preferencia, rango/tamaño japonés y altura compacta. No modifica la política de memoria ni los eventos de aprendizaje. |
| Preferencia de esta UI | `ui-preferences.ts`: `readUiTheme()`, `applyUiTheme()` | Curso y galería. Guardado separado en `shirube.ui.theme.v1`; un fallo de guardado se comunica y el tema sigue aplicado en la pestaña. Perfil base conserva su mecanismo existente. |
| Adaptar Tabler | `prototipo-ui/theme-bridge.css` | Alias a variables semánticas, botones, controles y cubiertas. No redefinir la paleta aquí ni editar CSS vendorizado. |
| Seleccionar rol de portada | `Lesson.coverTone`, datos en `beginner-course.ts`; ejemplos en `main.tsx` | `data-cover` en tarjeta. Roles: foundation, vocabulary, review, pattern, application, mixed. El puente resuelve cada rol a su token `cover…`; contenido no pasa hex como estilo. |
| Clasificar presentación | `beginner-input.ts`: `FeedbackVisualResult`, `feedbackForAttempt()` | Describe el tipo visual; no introduce valores de color. `recognized` distingue significado válido al pedir otra destreza. |
| Renderizar | `beginner-practice.tsx`: `BeginnerPractice` | Usa la clase `result-*`, título e icono. No decide colores ni reinterpreta el resultado. |
| Pintar estados | `inicio-cero.css`: `.practice-feedback.result-*` | Consume tokens de estado. Cambiar su apariencia no cambia `outcome`, ayuda, corrección ni porcentajes. |
| Guardia | `scripts/check-themes.mjs`; `npm run check:themes` | Esquema, IDs/defaults, contraste y detección de literales en autoría de `src/` y `prototipo-ui/`. Los hex usan longitudes CSS válidas (3/4/6/8), así metadatos de fuente como IDs JMdict de siete dígitos no se confunden con colores. `npm run build:ui` ejecuta la guardia antes de tipos/build. |

Los campos `theme` de perfiles existentes no se migran ni reemplazan. El default
base sigue siendo Papel; la UI elegida usa Matcha. No se modifica ningún intento
por cambiar la paleta. El tamaño japonés sigue siendo una preferencia de pestaña.

## Estados y significado del color

| Clase | Rol | Qué comunica |
|---|---|---|
| `result-success` | `success/successSoft` | Respuesta reconocida para el objetivo solicitado. Ayuda/corrección siguen indicadas en texto. |
| `result-failure` | `danger/dangerSoft` | Respuesta que no coincide con el criterio declarado. |
| `result-near` | `warning/warningSoft` | Forma cercana, todavía incorrecta. |
| `result-omitted` | `warning/warningSoft` | No se recordó la respuesta; no se presenta como acierto. |
| `result-recognized` | `info/infoSoft` | Significado válido en otra consigna; lectura sin evaluar. |
| `result-neutral` | `text/subtle/border` | Información sin calificación. |

Texto e iconos acompañan el color. Cambiar `info` no convierte la respuesta en
acierto de lectura. El historial y los porcentajes mantienen el contrato de
[evaluación por objetivo](evaluacion-por-objetivo.md).

## Cómo modificarlo

1. **Cambiar un color:** editar su rol en el JSON del tema. Para este resultado,
   modificar `info`/`infoSoft`; para error, `danger`/`dangerSoft`. No tocar JSX,
   reglas de evaluación o eventos.
2. **Añadir una paleta:** nuevo JSON en `src/themes/` con ID único, nombre,
   esquema `light/dark` y todos los tokens. El selector se construye desde archivos.
3. **Añadir un estado:** definir su contrato y tipo, asignarlo en el helper
   compartido y darle una regla `result-*` con tokens. Mantener título/icono,
   condiciones de evidencia y tratamiento histórico; actualizar esta tabla.
4. **Cambiar portada/preferencia:** editar el rol de cubierta en el catálogo o
   el default/rango en `ui-settings.json`. Geometría responsive pertenece a las
   hojas de layout, no a la paleta ni a condiciones por unidad.
5. **Comprobar:** `npm run build:ui`, `npm run typecheck` y navegación afectada.
   Abrir Ajustes, cambiar tema, recargar y revisar resultado, foco y datos guardados.
   Registrar evidencia con fecha y límites usando la [plantilla](PLANTILLA.md).

## Alcance de la guardia

Revisa CSS, TS/TSX, JS/JSX, JSON y HTML de autoría. Excluye exactamente
`src/themes/` (paletas), `src/generated/` (derivados), `prototipo-ui/vendor/`
(distribución intacta) y `prototipo-ui/assets/` (arte original procedenciado).
No permite saltarse la regla colocando colores en otra carpeta llamada themes.
Detecta hex CSS de 3/4/6/8 dígitos, funciones de color crudo y nombres comunes. Es un control estático,
no un parser CSS exhaustivo ni garantía de ausencia de toda constante de negocio.
Los medios originales y CSS externo mantienen sus colores propios.

Los 18 pares por tema incluyen umbrales de texto 4,5:1 y controles/foco 3:1;
el mínimo impreso puede ser inferior a 4,5:1 por los pares de controles. No es
una auditoría completa de contraste compuesto, imágenes, opacidad o todos los
estados de Tabler. Mantener separadas comprobación de paleta y revisión visual.

## Evidencia de este encargo

`npm run check:themes`: 4 temas, 18 pares por tema y 40 archivos de autoría,
salida 0. Tipos de base/UI y compilación de UI comprobados por el coordinador.
No se añadió ni ejecutó una suite de tests.

Navegación Chromium aislada: selector descubierto Grafito/Matcha/Papel/Tinta,
resultado reconocido coloreado en los cuatro; Grafito persistió al recargar.
Cinco resultados presentados desde sesiones preparadas: correct, wrong, near,
omitted y redirected, con sus roles respectivos. Las sesiones preparadas son
datos de comprobación, no intentos del usuario. Resultado a 320×740 sin desborde.

[Registro estructurado y hashes de fuentes](../../output/playwright/temas-centralizados/resumen.json).
La galería también abrió con Matcha y sus seis cubiertas por rol.

Capturas inspeccionadas: [Matcha](../../output/playwright/temas-centralizados/reconocido-matcha-390.png)
y [Grafito](../../output/playwright/temas-centralizados/reconocido-grafito-390.png).
IME físico, Safari/Firefox, dispositivos y auditoría completa de accesibilidad
siguen pendientes. La evidencia anterior conserva su alcance y hashes; el cambio
de estos archivos deja obsoletos sus hashes para afirmar comprobación del código nuevo.

## Fuentes

[W3C: uso del color](https://www.w3.org/WAI/WCAG22/Understanding/use-of-color.html)
fundamenta que el color acompañe a otras señales.
[Repositorio de Tabler](https://github.com/tabler/tabler) documenta personalización
mediante variables CSS; se adapta la distribución local 1.6.1 sin actualizarla.
La [discusión comunitaria de agosto de 2026](https://www.reddit.com/r/DesignSystems/comments/1vj9ynj/looking_for_standardized_industrywide_token/)
aporta experiencias sobre roles/tokens; no se usa como norma de accesibilidad.


## Preferencia persistente de tamaño (2026-10-15)

`readUiFontSize` y `saveUiFontSize` en `ui-preferences.ts` usan
`ui-settings.fontStorageKey` y el rango/paso de `japaneseFont`. Una preferencia
ausente, inválida o ilegible utiliza el tamaño inicial; no se acepta fuera de
rango o del paso. El valor se aplica en la pestaña y se guarda en el dispositivo;
un fallo de escritura muestra aviso y conserva el tamaño visible.

`inicio-cero.tsx` inicializa desde la preferencia; `app-settings.tsx` ofrece el
range nativo con valor accesible en píxeles. La muestra usa formas del catálogo,
sin una segunda lista literal. Tema y tamaño son preferencias del navegador,
compartidas entre perfiles y fuera del backup de aprendizaje; no sincronizan
otros dispositivos. Los intentos y el progreso siguen aislados por persona.

Modificar rango/clave/default en `ui-settings.json`, validación/persistencia en
`ui-preferences.ts` y UI en `app-settings.tsx`. `check:ui-preferences` comprueba
todos los valores válidos, corruptos/fuera de paso, escritura bloqueada y claves
independientes. Se integra en ambos builds; la comprobación de navegación y
recarga conserva su alcance propio en el registro de entrega.

[Chromium: preferencia persistente y fallos](../../output/playwright/mi-aprendizaje/preferencias.json):
range manejado con teclado (26 → 28), Tinta y tamaño conservados al recargar y
entre perfiles con aprendizaje aislado; valor 25 inválido vuelve a 26; bloqueo
de escritura muestra aviso y conserva el tamaño aplicado en la pestaña.
No se alteran intentos ni se afirma sincronización.
