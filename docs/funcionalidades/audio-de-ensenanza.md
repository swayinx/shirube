# AUDIO-01 — Audio opcional de enseñanza

- **Finalidad y estado:** habilitar clips fuente como ejemplo auditivo voluntario junto a un ítem, sin convertir su presencia en una tarea de evaluación. La primera entrega contiene cinco grabaciones exactas de las vocales japonesas あ・い・う・え・お. Los once audios restantes continúan `planned`; no se afirma cobertura del lote completo.
- **Contrato:** `teachingAudioForItem(itemId): CourseMedia[]` devuelve los medios declarados por `itemIds` y con `uses` que incluye `teaching-audio`; conserva los recursos `planned` para distinguir una propuesta pendiente de un ID no asociado. `mediaFor(id)` lanza `RangeError` si no existe. La UI consulta `mediaUsable(id, { purpose: 'teaching-audio', access: 'preview' })` antes de ofrecer reproducción. El archivo local, la licencia, la procedencia y `reviews.asset` con estado `checked` son necesarios para esta vista previa. No se exige que `reviews.pronunciation` esté aprobada para reproducir una grabación fuente como ejemplo; la revisión lingüística permanece pendiente y no puede presentarse como certificación.
- **Separación de propósitos:** la misma grabación solo entra a `listening-model` si pasa sus propias revisiones aprobadas de pronunciación y adecuación didáctica. Tener un clip reproducible para enseñanza no abre una pregunta de escucha. Publicar exige archivo/hash, licencia/procedencia y revisiones `asset`, `pronunciation` y `didactic` aprobadas; `not-required` nunca equivale a `approved`.
- **Fuente responsable:** `src/course/media-catalog.json` mantiene ID, ítem, archivo, transcript, uso, fuente/obra, creador, voz declarada, fecha, URL y licencia. `src/course/media.ts` contiene los tipos y resolutores. Los WAV se empaquetan desde `prototipo-ui/assets/audio/`; el checker CLI verifica hash con Node, sin traer `node:crypto` al bundle.

## Lote presente y atribución

Los cinco ficheros vienen de grabaciones de pronunciación japonesa del proyecto Lingua Libre en Wikimedia Commons. La ficha individual declara kana transcrito, fecha, hablante/registrador y licencia. Los cuatro clips de Fukujinzuke usan CC BY 4.0; el clip de い de フィリピン人 tiene CC0. No se cambió ni recodificó el audio. Los hash se calcularon sobre el archivo incorporado; en あ・う・え・お coinciden con el SHA-256 estructurado en Commons.

| ID | Ítem / transcripción | Atribución de fuente | Licencia | Archivo |
|---|---|---|---|---|
| `audio.modelo.kana.a` | `kana.a` / あ | [Fukujinzuke, Wikimedia Commons](https://commons.wikimedia.org/wiki/File:LL-Q5287_(jpn)-Fukujinzuke-%E3%81%82.wav), grabado 2026-10-05 | [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/), sin cambios | `vowel-a.wav` |
| `audio.modelo.kana.i` | `kana.i` / い | [フィリピン人, Wikimedia Commons](https://commons.wikimedia.org/wiki/File:LL-Q5287_(jpn)-%E3%83%95%E3%82%A3%E3%83%AA%E3%83%94%E3%83%B3%E4%BA%BA-%E3%81%84.wav), grabado 2025-11-27 | [CC0 1.0](https://creativecommons.org/publicdomain/zero/1.0/) | `vowel-i.wav` |
| `audio.modelo.kana.u` | `kana.u` / う | [Fukujinzuke, Wikimedia Commons](https://commons.wikimedia.org/wiki/File:LL-Q5287_(jpn)-Fukujinzuke-%E3%81%86.wav), grabado 2026-10-05 | [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/), sin cambios | `vowel-u.wav` |
| `audio.modelo.kana.e` | `kana.e` / え | [Fukujinzuke, Wikimedia Commons](https://commons.wikimedia.org/wiki/File:LL-Q5287_(jpn)-Fukujinzuke-%E3%81%88.wav), grabado 2026-10-05 | [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/), sin cambios | `vowel-e.wav` |
| `audio.modelo.kana.o` | `kana.o` / お | [Fukujinzuke, Wikimedia Commons](https://commons.wikimedia.org/wiki/File:LL-Q5287_(jpn)-Fukujinzuke-%E3%81%8A.wav), grabado 2026-10-05 | [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/), sin cambios | `vowel-o.wav` |

Para cumplir atribución CC BY al distribuir estos cuatro clips, conservar crédito al hablante/registrador, enlace a la ficha y a la licencia, e indicar que no se hicieron cambios. No sugerir que esas personas avalan la app. CC0 no requiere atribución, aunque conservar el origen facilita la auditoría. La ficha Commons atribuye hablante y registrador; no se infiere nacionalidad, condición de hablante nativo ni calidad lingüística.

## Consumo previsto

Un consumidor busca el medio asociado al `item.id`, filtra por la vista previa usable y solo entonces muestra controles nativos a petición de la persona. Debe conservar acceso por teclado/mouse, no iniciar audio automáticamente y ofrecer texto de estado/fallback si el clip está planeado o no es usable. El `transcript` es metadato y no se debe revelar mientras una futura actividad mida recuperación de escucha.

```ts
const candidates = teachingAudioForItem(item.id);
const example = candidates.find(candidate =>
  mediaUsable(candidate.id, { purpose: 'teaching-audio', access: 'preview' }).usable
);
// Si existe, mapear example.file a URL de Vite y usar <audio controls preload="none">.
// Conservar una atribución visible/accesible para CC BY; no registrar un intento de escucha.
```

La API incluye candidatos planeados en `candidates`; si no hay candidato, una lista vacía significa que el manifiesto no declara medio para ese ítem. Un candidato `planned` sí declara la intención, pero no tiene archivo y `mediaUsable` lo rechaza. Un candidato disponible con revisión lingüística pendiente sirve como ejemplo optativo, no como patrón de pronunciación aprobado ni como evaluación.

## Cómo modificar y comprobar

1. Añadir un ID estable al manifiesto; vincularlo a `itemIds` exactos y declarar `uses`. No mantener una lista de mapeo separada en la vista.
2. Para material futuro, conservar `planned` hasta disponer de archivo real y datos verificables. Para cambiar a `available`, incorporar el archivo local y declarar MIME, SHA-256 real, ficha de origen, identidad de obra, hablante/autor, fecha y URL/licencia comprobadas. Dejar por separado las revisiones de archivo, pronunciación y adecuación didáctica.
3. No generar, editar, mezclar o recodificar una grabación sin registrar el proceso y revisar su licencia. Si la fuente no tiene transcripción exacta, no asociar por homofonía.
4. Ejecutar `node scripts/check-course-media.mjs` y `npm run typecheck:ui`; el checker verifica archivo, hash, extensión/MIME, procedencia, atribución de audios disponibles, estados, referencias `itemIds`, disponibilidad/revisiones en runtime y fixtures negativos sin mutar el catálogo real.

## Evidencia y límites

Verificación local el 2026-10-15: los WAV descargados desde las fichas de Commons tienen tamaños de 65,836; 60,204; 69,676; 71,212 y 67,116 bytes, en orden a/i/u/e/o. Los hash locales son los guardados en el manifiesto; el checker vuelve a calcularlos. La API de Commons declara cada transcript japonés exacto; no se escucharon ni revisaron lingüísticamente los clips. No hay aprobación humana, evaluación de pronunciación, juicio de acento, garantía de naturalidad o dictamen legal externo. El manifiesto mantiene `pronunciation` y `didactic` pendientes, así que el material no es publicable ni elegible para evaluación de escucha. El motor TTS local no estaba disponible; por ello esta tanda usa grabaciones atribuidas reales, sin instalar dependencias o modelos.
