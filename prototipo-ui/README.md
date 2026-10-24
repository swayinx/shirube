# UI elegida de Shirube — curso inicial

Abrir: <http://127.0.0.1:5174/>. La entrada principal muestra ahora el recorrido
desde cero: vocales, palabras con vocales, repaso de sesión, fila K, palabras con
K y repaso combinado. Tiene 41 preguntas; guarda respuestas, ayudas y punto de
avance en la clave local independiente `shirube.ui.beginner.v1`.

La [galería comparativa anterior](http://127.0.0.1:5174/galeria.html) conserva su
barra superior para inspeccionar las 12 pantallas sin guardar aprendizaje.
El usuario aprobó esta dirección para la app final el 15/10. La galería sigue
como referencia. La integración del curso inicial con el motor/IndexedDB de
`src/` está pendiente; se conserva la clave local actual para no perder intentos.

Actualización 2026-10-15: Repasos, su introducción y práctica usan una vista
compacta. Enter comprueba y después continúa; el romaji se convierte al kana
esperado en escritura y se conserva en lectura. Ayuda en diálogo nativo,
feedback de cercanía sin convertir errores en aciertos y buffer pendiente al
recargar. [Mapa de funcionalidades y ampliaciones](../docs/funcionalidades/README.md)
· [Comprobaciones y límites](../docs/funcionalidades/verificacion-teclado-repasos.md).

Desde la raíz del proyecto:

```bash
node_modules/.bin/vite --config prototipo-ui/vite.config.ts
```

Comprobar TypeScript y compilar:

```bash
npm run build:ui
npm run typecheck
```

El build de la UI elegida sale en `dist/ui` dentro de cada checkout; Wrangler
consume ese artefacto como Static Assets autenticados.
Para repetir las comprobaciones con una sesión Playwright CLI aislada abierta:

El verificador del recorrido siguiente conserva selectores anteriores al ajuste
del 15/10: requiere adaptar etiquetas/diálogo antes de usarlo. No se reejecutó
como evidencia de esta nueva interfaz. Ver pendiente QA-02 del estado vigente.

- Recorrido desde cero: `run-code --filename=prototipo-ui/verificar-inicio-cero.js`;
  evidencias en `output/playwright/inicio-cero/`. La comprobación borra solo la
  clave de esta prueba dentro de esa sesión de navegador de pruebas.
- Galería: `run-code --filename=prototipo-ui/verificar-navegador.js`;
  capturas en `output/playwright/ui-combinada/`.

«Reiniciar el recorrido», en Ajustes, vuelve al inicio vacío mediante confirmación.
El recorrido es una secuencia inicial fija: los repasos son de la misma
sesión, sin programador espaciado, sin inferencia de dominio y sin evaluación de
pronunciación o escritura manual. Las pistas, teclado de apoyo y correcciones
no se cuentan como recuperación independiente.

## Procedencia

- Plantilla y componentes: [Tabler Core 1.6.1](https://github.com/tabler/tabler), MIT.
  CSS distribuido por `@tabler/core@1.6.1`; aviso y licencia en `vendor/`.
  Layout adaptado de [la documentación de Tabler](https://docs.tabler.io/ui/layout/page-layouts).
  No se carga el JavaScript de Bootstrap.
- Seis ilustraciones vectoriales existentes: [Open Doodles de Pablo Stanley](https://www.opendoodles.com/about), CC0.
  Originales locales sin modificación; IDs, URLs y SHA-256 en `assets/procedencia.json`.
- Iconos: paquete Lucide React ya instalado; no se añade Tabler Icons.
- Audio: muestras existentes en `public/media/`; licencia Mei y procedencia
  en `src/learning/media.json`. Síntesis CC BY 3.0 sin revisión de pronunciación.
- Referencias de interacción: Mango, NativShark, Brilliant, Bunpro, Satori Reader,
  Readest, Speechling y Ringotan. No se importa código, contenido ni recursos de
  esos productos; Readest permanece como referencia visual, sin integrar su AGPL.

Contenido inicial y fuentes: [recorrido desde cero](../docs/investigacion-ui-2026-10-14/recorrido-desde-cero.md).

Investigación y límites: [informe de composición](../docs/investigacion-ui-2026-10-14/README.md).

## Evaluación y progreso por unidad (15/10)

Consignas distintas de lectura, significado y forma por teclado. Responder
«amor» a lectura de あい reconoce significado correcto sin falsear lectura;
registros anteriores se interpretan con aviso sin reescribir el original.
Cada unidad muestra porcentaje observado, denominador, cobertura y desglose.
«Practicar significados» permite acceder a lo añadido sin reiniciar los intentos.
[Contrato](../docs/funcionalidades/evaluacion-por-objetivo.md),
[evidencia](../docs/funcionalidades/verificacion-evaluacion-seguridad.md) y
[plan de contenido/medios](../docs/plan-curso-final/README.md).

## Temas y mantenimiento

Las dos entradas consumen las paletas de `src/themes/*.json` mediante
`src/theme.ts` y `theme-bridge.css`. No añadir colores en JSX/CSS; seleccionar
roles de portada y estado. Defaults/rangos/preferencia en `ui-settings.json`.
[TEMAS-01: funciones y pasos de modificación](../docs/funcionalidades/temas-y-presentacion.md),
[guía general](../docs/desarrollo/guia-de-modificaciones.md) y
[auditoría de deuda](../docs/desarrollo/auditoria-hardcoding.md).
`npm run build:ui` ejecuta la guardia de temas antes de tipos/compilación.
