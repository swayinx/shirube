# Ejecución G0 — F + N5 usable en preview

**Fecha:** 2026-10-20. **Clase:** L. **Alcance:** salida G0; su cierre habilitó G1 después de comprobar la navegación en preview.

## Salidas técnicas comprobadas

- La revisión Argon del plan final se aplicó primero en el commit propio
  `b04fdfa`. El hallazgo opcional `ARGON-FINAL-OPT-10` (244 SVG con
  `eager: true`) permanece pendiente. D5 mantiene `pronunciation: pending`;
  solo las revisiones técnicas `asset`/`didactic` pasan a `checked`.
- `npm run build` termina con código 0. El presupuesto F3-T2/esquema 8 mide
  **69.285/204.800 B gzip** en la entrada estática. `check:lesson-payloads`
  confirma por `deepStrictEqual` el prefijo de 162 IDs históricos. El manifiesto
  suma **273.616 B gzip** para entrada, módulo de app y dependencias estáticas
  iniciales; esa cifra de primera apertura se registra aparte del presupuesto
  de entrada. Vite conserva avisos de chunks >500 kB y de un import dinámico
  ineficaz. Session v1 y contratos públicos no cambiaron.
- Se levantó el Docker rootless y se ejecutó el comando pedido con su socket:

  ```sh
  DOCKER_HOST=unix:///home/chris/.local/share/docker-rootless/docker.sock docker run -d --name voicevox -p 127.0.0.1:50021:50021 voicevox/voicevox_engine:cpu-latest
  ```

  `GET /version` devuelve `0.25.2`. `npm run generate:audio` se pudo reanudar
  hasta completar **1.397 refs de tabla sintetizadas**; hay 1.402 audios
  `available` con archivo/hash contando cinco grabaciones fuente, y siete
  propuestas `planned` fuera de la cobertura requerida. El catálogo conserva
  705 créditos `VOICEVOX:四国めたん` y 692 `VOICEVOX:青山龍星`; los 1.397 clips
  sintetizados tienen `pronunciation: pending`. Los binarios están ignorados
  por Git según D12. `check:media` pasa con 1.677 archivos verificados; cero
  recursos publicables es el resultado esperado mientras falte revisión de
  pronunciación.
- `node scripts/metrics.mjs` mide **614/646 lemas F+N5 con audio (95,0 %)**.
  Los 32 restantes no tienen un audio disponible cuya transcripción coincida
  exactamente con `form`/`reading` canónicos; se dejan pendientes en vez de
  asignar una frase o una transcripción aproximada. IDs:
  `word.sushi`, `word.tsuki`, `word.mushi`, `word.mimi`, `word.risu`,
  `word.katakana.test`, `word.katakana.nekutai`, `word.katakana.memo`,
  `word.katakana.maiku`, `word.katakana.hamu`, `word.katakana.kamera`,
  `word.katakana.hoteru`, `word.katakana.sofuto`, `word.katakana.amerika`,
  `word.karada`, `word.ude`, `word.kabe`, `word.hebi`, `word.n5.amerika`,
  `word.n5.donata`, `word.n5.nan`, `word.n5.ohayou`, `word.n5.konnichiwa`,
  `word.n5.konbanwa`, `word.n5.hajimemashite`, `word.n5.yoroshiku`,
  `word.n5.sayonara`, `word.n5.arigatou`, `word.n5.sumimasen`,
  `word.n5.gomen`, `word.n5.onegaishimasu` y `word.n5.wakarimashita`.
- `npm run simulate:learner` trata explícitamente sus respuestas como fixture
  sintética y completa **217 lecciones, 5.691 tareas correctas y 0 bloqueos**
  en preview. No demuestra aprendizaje, uso real ni revisión editorial.

## Evidencia ejecutada

- `npm run build` — código 0; 69.285/204.800 B gzip.
- `npm run generate:audio -- --check` — 1.397 refs; 1.402 disponibles; siete
  `planned`; dos voces y términos registrados.
- `npm run check:media` — archivos/hash y referencias válidos; revisión de
  pronunciación y publicación permanecen pendientes.
- `node scripts/metrics.mjs` — 614/646 (95,0 %); revisión humana 0/816.
- `npm run simulate:learner` — 217 lecciones, 5.691 tareas, cero bloqueos.

**Cierre de salida G0, navegación real (2026-10-20):** en preview T3 se comprobó
el render de Inicio y el recorrido `Inicio → Tu recorrido → Inicio`; la consola
quedó sin errores. No se enviaron respuestas ni se escribieron eventos de sesión.
El perfil persistente quedó como línea base para G1: 376 B, cero intentos,
Session v1, SHA-256
`400da374e1b8abec359e3125b523f4b227e3083a79354395a933c81410282495`.
**Estado de contenido:** **«F+N5 usable en preview, sin revisión nativa»**.
La comprobación técnica de audio no acredita pronunciación revisada ni recursos
`usados`; la revisión humana permanece pendiente.
