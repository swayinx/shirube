# Comprobación de la maqueta: teclado, entrada y repasos

2026-10-15, America/Lima. Alcance: `prototipo-ui/`, localhost 5174, Chromium local
con sesión de navegador separada `shirube-teclado`. Comprobación de tipos,
compilación y navegación real mediante Playwright CLI; no se ejecutó `npm test`
ni el verificador automatizado anterior de 35 preguntas. No se modificó `src/`.

## Comandos

```sh
node_modules/.bin/tsc --noEmit -p prototipo-ui/tsconfig.json
node_modules/.bin/vite build --config prototipo-ui/vite.config.ts
```

Resultado final: ambos exit 0. El build sale en `/tmp/shirube-ui-demo-dist`.
Se usó `/usr/bin/chromium` con configuración temporal de CLI; Chrome en la ruta
predeterminada no estaba instalado. No se instaló otro navegador ni dependencia
del proyecto para resolverlo.

## Observaciones de navegación

- Antes: Repasos a 390×844 tenía documento de 1411px, con una acción a 897px.
  Después: documento de 844px y acción principal a 532,5px, sin desplazamiento.
- Repasos se inspeccionó a 320×740, 390×844, 768×1024, 1024×768 y 1440×900:
  documento igual al alto visible y sin desborde horizontal. La introducción
  compacta de repaso también cabe a 320×740.
- Se recorrieron con teclado las primeras vocales, las palabras iniciales y la
  entrada al primer repaso. Enter mostró resultado; otro Enter continuó; foco en
  campo/acción siguiente según fase. Una respuesta vacía mostró orientación sin
  incrementar el contador (10 intentos antes y después).
- `ie` produjo `いえ` en escritura; lectura conservó letras latinas. `k` pendiente
  sobrevivió recarga y al escribir `a` produjo `か`. Seleccionar todo y escribir
  reemplazó la respuesta correctamente.
- `いあ` para `いえ` produjo `wrong` + `near-form`, con explicación de posición 2.
  Tras reintentar con `いえ`, el nuevo intento fue `correct`, `assisted:true` y
  `correction:true`; el error anterior permaneció.
- Otro caso cercano (`あい` para `あお`) cabe a 320×740 después de acortar el
  feedback. El mensaje conserva «Sigue siendo incorrecta».
- Se despacharon eventos de composición sintéticos y Enter en el campo; se
  conservó un único intento final. No equivale a utilizar un IME real del sistema.
- El primer repaso registró lectura de え con `mode:review`, respuesta `e`, sin
  ayuda/corrección. Entrada y resultado caben a 320×740.

Capturas: [resultado móvil](../../output/playwright/teclado-repasos/feedback-390.png),
[cercanía](../../output/playwright/teclado-repasos/cerca-320.png) y
[repaso](../../output/playwright/teclado-repasos/repaso-320.png).
El [resumen de inspección](../../output/playwright/teclado-repasos/resumen.json)
conserva conteos observados y hashes de fuentes, sin convertirlo en una auditoría
automática completa.

## Incidencias corregidas durante la integración

1. Feedback de cercanía demasiado largo: documento de 873px a 320×740. Se redujo
   repetición, se explicó el signo concreto y se mantuvieron las acciones juntas;
   tras corrección, documento de 740px y acción principal a unos 552px.
2. La nueva explicación de diferencia necesitaba importar `normalise`; el
   typecheck y navegador lo detectaron. Importación corregida y ruta de cercanía
   reabierta correctamente. Los logs de desarrollo conservan ese error histórico.
3. Aviso de raíz React duplicada durante actualización en caliente. Se conserva
   la raíz en `import.meta.hot.data`; tras recarga la maqueta volvió a renderizar.
   No se afirma que el log histórico de toda la sesión esté libre de errores.

Los dos agentes coincidieron por una carrera en el informe documental de grafo.
El coordinador revisó y consolidó la versión final y aclaró la validación de ciclos
entre modalidades. No hubo edición concurrente del mismo componente de UI.

## Pendientes explícitos

- Safari/Firefox, Android/iOS con teclado virtual, teclado físico/IME real, zoom
  y lector de pantalla. La altura visual se contempla, sin acreditar esos equipos.
- Katakana preparado en el helper, sin actividad katakana en esta muestra.
- Más casos de pegado/edición intermedia y recuperación de estado corrupto.
- Actualizar los selectores del verificador anterior: cambiaron las etiquetas de
  Reintentar/Ver cierre y la ayuda ahora abre un diálogo. No usar su resultado del
  14/10 como comprobación fresca de esta interfaz.
- Recorrido completo de 35 preguntas y galería: no reejecutados en este encargo;
  no se generaliza la navegación representativa a todo el catálogo.
- Revisión pedagógica/lingüística de mensajes y contenidos; selector curricular,
  scheduler espaciado, grafo completo y medios de escucha no integrados aquí.
