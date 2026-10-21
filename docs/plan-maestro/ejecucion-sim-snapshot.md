# Ejecución — snapshot sintético en el simulador

**Clase:** L, capacidad de verificación compartida. **Fecha:** 2026-10-21. **Estado:** implementada y comprobada.

## Finalidad y contrato

Al ejecutar `node scripts/simulate-learner.mjs --level N4`, conservar la ruta
integral F→N4. En el límite anterior a N4, comprobar que todas las lecciones de
F y N5 fueron completadas en la fixture, clonar el estado Session v1, validarlo
con `decodeSession` y continuar N4 desde ese snapshot. Comprobar también que el
snapshot conserva objetivos presentados por las lecciones previas. El resumen
debe identificar niveles y lecciones incluidas en el snapshot.

La fixture sigue siendo sintética, temporal y no representa perfil ni uso real.
No modifica Session v1, perfiles, intentos guardados, tablas curriculares ni
contenido por dominio. `--level` conserva su significado actual de límite
superior de la ruta; la simulación completa sigue cubriendo F→N4.

## Archivos y evidencia de cierre

- Fuente: `scripts/simulate-learner.mjs`; el snapshot se clona con `structuredClone`
  y se valida con `sessionApi.decodeSession` antes de retomar la ruta objetivo.
- Registro de capacidad: `docs/funcionalidades/README.md` y
  `docs/funcionalidades/contenido-grafo-y-repasos.md`.
- Estado/historial: `docs/estado-actual.md` y `docs/continuidad-y-orden.md`.
- `node --check scripts/simulate-learner.mjs` pasa.
- `node scripts/simulate-learner.mjs --level N4`: 351 lecciones, 9.949 respuestas
  cerradas correctas, 96 abiertas sin calificación, 66 audios `planned` omitidos
  con motivo y 0 bloqueos sin motivo. Snapshot F/N5: 217 lecciones completadas,
  objetivos presentados conservados y Session v1 validada.
- `npm run build:ui` y `npm run build` terminan con código 0; entrada inicial
  **69.124/204.800 B gzip**. Vite avisa de chunks >500 kB e import dinámico
  ineficaz.

**Límite:** el snapshot se crea en memoria al concluir niveles previos; no se
lee un perfil real ni un archivo externo. No modifica datos previos ni Session v1.
[Historial](../continuidad-y-orden.md) · [estado](../estado-actual.md).
