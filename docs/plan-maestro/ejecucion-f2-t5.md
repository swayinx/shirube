# F2-T5 — plan de ejecución y evidencia

**Clase:** L · **Estado:** completada · **Fecha:** 2026-10-19.

## Alcance y aceptación

- Añadir `generate-audio.mjs`: descubre referencias `audioRef` en tablas de
  léxico/gramática; deriva transcripción de `reading`; crea metadatos `planned`
  si VOICEVOX no está disponible y genera audio solo con respuestas válidas.
- Cuando exista servicio, usar los estilos VOICEVOX fijados en D5, solicitar
  WAV por `/audio_query` + `/synthesis`, transcodificar con ffmpeg a Ogg/Opus,
  guardar SHA-256/procedencia/licencia y mantener las revisiones humanas
  pendientes. No reemplazar medios disponibles ni inventar revisión.
- Fuente responsable de voces y términos: un catálogo JSON consumido por el
  generador y la UI. Mostrar crédito en Inicio y Ajustes.
- Ejecutar `npm run generate:audio -- --check`, `npm run check:media`, los
  checks/typecheck de UI afectados y `npm run build` completo por clase L.
- Si el servicio local falta, conservar los medios `planned`, mantener
  ARGON-OPT-10 pendiente y documentar explícitamente la limitación.

## Archivos dueños

`scripts/generate-audio.mjs`, `src/course/audio-voice-catalog.json`,
`src/course/media-catalog.json`, `src/course/media.ts`,
`prototipo-ui/voicevox-credits.tsx`, `home.tsx`, `app-settings.tsx`,
`package.json`, ficha AUDIO-01, índice funcional, estado e historial.

## Límites

No se descarga ni inicia un motor grande sin disponibilidad local; audio
sintetizado no equivale a pronunciación revisada ni a recurso publicable. La
asignación de voces es determinista por `audioRef`; los términos por voz se
registran separados de la LGPL del motor.

## Evidencia de cierre

| Comprobación | Resultado |
|---|---|
| `npm run generate:audio -- --check` | Código 0: 0 referencias en tablas productivas, 11 medios `planned`, 5 disponibles con archivo/hash y 2 voces configuradas. |
| `npm run check:media` | Código 0: 78 medios; 67 archivos presentes con hash válido; 0 aptos para publicar; 11 medios pendientes. Las cubiertas pendientes ya estaban documentadas. |
| `npm run build:ui` | Código 0; guardias curriculares, medios, temas, typecheck y Vite completados. |
| `npm run build` | Código 0; entrada inicial **180.296 / 204.800 bytes gzip**. Vite mantiene avisos por chunk >500 kB e import dinámico ineficaz. |
| UI | QA en preview confirmó créditos y enlaces de términos en Inicio y Ajustes, sin alertas. |

El endpoint local `http://127.0.0.1:50021` no respondió. Por eso los 11
recursos permanecen `planned`, `ARGON-OPT-10` sigue pendiente y no hay audio
sintetizado de producción ni pronunciación aprobada. Una prueba temporal del
protocolo con servidor HTTP simulado comprobó WAV→Ogg/Opus, metadatos y SHA-256;
se retiraron del árbol tanto el servidor como todos sus fixtures. No cuenta como
síntesis VOICEVOX ni como revisión humana. El generador no escribe medios cuando
no hay filas con `audioRef` productivas.
