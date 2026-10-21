# Plan breve: atribución del historial bajo revisión de evidencia

**Clase:** L por cruce de consumidores de evidencia. **Etapa:** G3 N4; G4 sigue
bloqueada. **Alcance:** corregir consumidores actuales del historial hallados en
R-CONTENIDO r7, sin editar tablas curriculares ni migrar sesiones.

## Contrato y criterio de salida

La revisión ausente en Session v1 equivale a 1. Un intento se atribuye al
estímulo actual solo si coincide con la revisión de la tarea original vigente.
Los eventos históricos se conservan, pero no resuelven fallos, se incluyen en el
porcentaje ni se cuentan como recuperación de la versión nueva.

Implementar una comparación compartida y aplicarla a Repasos, Mi aprendizaje,
Inicio, evidencia y elegibilidad. En Mi aprendizaje, separar primeras respuestas
por revisión y mostrar cuándo un intento pertenece a un estímulo anterior.

## Comprobación de salida

- Fixtures para intento obsoleto, vigente y ambas revisiones en una misma ronda;
  el obsoleto no resuelve fallos ni se incluye en porcentaje, el vigente sí.
- `check:reviews`, `check:learning-report`, `check:home`, `check:eligibility`,
  `check:unit-evidence`, `typecheck`, `build:ui` y `build` pasan.
- Session v1, IDs, intentos, respuestas y fechas previas quedan intactos; G3 solo
  avanza si la auditoría Sol 6.1 del nuevo SHA queda en ≤5 % de graves.
