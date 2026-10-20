# Ejecución G0 — F + N5 usable en preview

**Fecha:** 2026-10-20. **Clase:** L. **Alcance:** solo salida G0; no abrir G1.

## Resultado parcial comprobado (2026-10-20)

- La revisión Argon del plan final se aplicó primero en el commit propio
  `b04fdfa`; su opcional #10 (`ARGON-FINAL-OPT-10`, 244 SVG con `eager: true`)
  quedó pendiente. D5 se aclaró después en
  `d0f35da`:
  solo `asset`/`didactic` técnicos pueden pasar a `checked`; `pronunciation`
  permanece `pending`.
- El generador esquema 8 y sus proyecciones conservan los 162 IDs históricos;
  `check:lesson-payloads`, `check:eligibility`, `check:n5-nominal`, `check:f07`
  y `check:n5-communication` pasan. La ruta resuelve primero requisitos de
  presentación (`introduced`) y mantiene la recuperación independiente como
  evidencia, sin excepciones por lección.
- `npm run build` termina con código 0. `check-budget` mide **69.282/204.800 B
  gzip** en el grafo estático de la entrada. `src/main.tsx` presenta primero un
  estado accesible y después carga la app como módulo asíncrono. El manifiesto
  calcula **243.891 B gzip** para la entrada más el módulo de inicio y sus
  dependencias estáticas; `check-budget` no incluye imports dinámicos. La
  proyección de medios omite hashes y notas consumidas solo por el catálogo
  autoritativo. Session v1, contratos públicos y los 162 IDs siguen intactos.
- El `docker run` solicitado falla por permiso denegado al socket
  `/var/run/docker.sock`; `GET /version` da conexión rechazada. `generate:audio`
  registró las 1.388 referencias productivas como `planned` y
  `generate:audio -- --check` valida 1.388 referencias, 1.399 medios planeados
  y 5 audios fuente disponibles. No se sintetizó audio VOICEVOX.
- `npm run simulate:learner` etiqueta la fixture como sintética, contesta las
  tareas disponibles y falla al quedar sin lecciones elegibles en
  `batch.n5.d01.l01`, por audio no disponible en las tareas de escucha. Esta
  condición no se relaja: `pronunciation` sigue `pending` y no se inventan medios.

**Estado:** G0 sigue abierto. El comando de build pasa con el presupuesto de
entrada estática vigente. Para completar la salida todavía hacen falta Docker
accesible, audio F+N5 `available` suficiente y un recorrido sin bloqueos; no se
abre G1 desde este trabajo.

## Secuencia

1. **Plan corregido (commit propio):** aplicar los hallazgos bloqueantes/correctivos de Argon a los documentos de plan y registrar el opcional #10 pendiente. Mantener el contrato síncrono y los 162 IDs históricos.
2. **Bundle:** medir primero con `npm run build`; completar el mínimo de F3-T2/esquema 8 hasta ≤ 204.800 B gzip. Conservar `form`/`reading` síncronos que Inicio y evidencia consumen. Compactar tareas/aristas repetidas y proyecciones de medios/enseñanza; actualizar guardias/medidor que leen el esquema. Detener compactaciones al pasar el techo.
3. **Audio:** asignar referencias estables desde tablas, levantar el contenedor VOICEVOX indicado, confirmar `/version`, generar clips de forma reanudable y guardar binarios fuera de git. Verificar Ogg/Opus, tamaño, hash, transcripción, asociaciones y objetivo antes de `available`; registrar esas comprobaciones técnicas como `asset/didactic: checked` con script/fecha/alcance, preservar créditos por voz y mantener `pronunciation: pending`.
4. **Recorrido:** implementar `scripts/simulate-learner.mjs` con datos sintéticos señalados. Recorrer la ruta F→N5 en `preview`, registrar presentaciones y contestar correctamente. Afirmar un bloqueo si un requisito no tiene recuperación independiente anterior o una tarea de escucha carece de audio utilizable. Corregir la fuente de datos/orden topológico sin excepciones por lección y sin reordenar `lessons[]`.

## Cierre y evidencia

- Comprobar `deepStrictEqual` de los 162 IDs, checks de payload/media/elegibilidad/ruta afectados y `npm run build` ≤ 204.800 B gzip.
- Medir con `scripts/metrics.mjs`: audio disponible de al menos 614/646 lemas F+N5; cada resto lleva motivo. Ejecutar el simulador completo sin bloqueos.
- Actualizar las fichas de carga, audio y elegibilidad afectadas; registrar una línea en continuidad y el estado vigente como **«F+N5 usable en preview, sin revisión nativa»**. Distinguir validación técnica del audio de revisión de pronunciación y de uso real.
- Commit de implementación con un tema por commit. No modificar portadas ni iniciar G1.
