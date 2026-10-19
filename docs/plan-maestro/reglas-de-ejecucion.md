# Reglas de ejecución (para que una tarea simple sea simple)

Complementa `AGENTS.md` y el [plan maestro](README.md). Si una regla de otro
documento la contradice, rige esta para el **ritmo de trabajo** y rigen los
invariantes de `AGENTS.md` para la **calidad**.

## 1. Clasifica la tarea antes de empezar

| Clase | Ejemplo | Alcance | Qué se hace |
|---|---|---|---|
| **S** | Corregir un texto, un bug acotado, un campo de tabla | ≤ 3 archivos, sin contrato ni capacidad nueva | Lee solo esos archivos; cambia; corre el check focal y `typecheck`; commit. **Sin ficha, sin matriz, sin informe.** |
| **M** | Un lote/dominio de contenido o una vista que consume contratos existentes | Una carpeta o una familia, sin contrato nuevo | Lee `estado-actual.md` y la ficha afectada; ejecuta; `build:ui` al cerrar; una línea en el historial |
| **L** | Capacidad nueva, contrato nuevo o modificado, migración | Varios módulos | Escribe un plan de ≤ 1 página con criterios; si cambia datos previos, pide confirmación; build completo al cerrar |

Si dudas entre S y M, es M. Si empezó como S y toca más de 3 archivos, detente y
reclasifica.

## 2. Verificación proporcional

| Momento | Comando |
|---|---|
| Durante el trabajo | Solo el `check:*` focal del área |
| Al cerrar S | check focal + `npm run typecheck` |
| Al cerrar M | `npm run build:ui` (+ muestra en navegador si cambió la UI) |
| Al cerrar L / antes de integrar a la rama principal | `npm run build` completo |
| Contenido generado | Validador de lote completo + **muestra** de ≈ 5 lecciones en navegador |

- No repetir una comprobación que pasó y cuyo código no cambió.
- `build:ui` verifica la UI elegida y las guardias de autoría/contratos afectadas; no debe volver a ejecutar checks de lotes históricos inmutables. La batería completa permanece en `npm run build`.
- QA de navegador: por muestra y por cambio de UI. Nunca una por lección.
- «No pude verificar X» se escribe una vez, con el motivo; no se reabre en cada turno.

## 3. Documentación mínima

- Un lote generado deja **una línea** en `docs/continuidad-y-orden.md`:
  fecha, ID del lote, qué contiene, conteos (salida de `scripts/metrics.mjs`),
  estado (`generado/validado/...`), y límites si los hay.
- Se actualiza `docs/estado-actual.md` **solo** si cambia el paso actual o un
  pendiente. Se mantiene en < 100 líneas; lo viejo va a `docs/historial/`.
- Fichas de funcionalidad (`docs/funcionalidades/`): solo para **capacidades** (clase L), no
  para lotes de contenido.
- Sin reportes JSON ni capturas por lote salvo fallo que haya que demostrar.
- Los conteos salen de un script, nunca de memoria ni de prosa previa.

## 4. Lectura mínima

1. `AGENTS.md`.
2. `docs/estado-actual.md` (corto tras la Fase 0).
3. El archivo de plan de la fase en curso.
4. La ficha de la capacidad que vas a tocar.

No releas el historial completo ni los temarios enteros. Busca por ID (`grep`) y lee la sección.

## 5. Cuándo parar y preguntar

Pregunta (una vez, concreto, con opciones) solo si:

- Hay una decisión de la lista D1–D7 sin resolver que bloquea.
- La acción borra datos o reescribe historial.
- Hay una licencia o derecho dudoso.
- El mismo arreglo falló dos veces: escribe el bloqueo en `estado-actual.md` y
  detente en vez de probar un tercero a ciegas.

En cualquier otro caso decide, registra la decisión en una línea y sigue.

## 6. Subagentes y modelos

- Subagentes solo para trabajo **independiente** con archivos propios. No para
  releer o resumir.
- Un escritor por archivo. Sin «observadores» recurrentes por lote.
- Modelos de planificación (Opus, Argon): solo para las sesiones de
  [prompts-planificacion.md](prompts-planificacion.md) y revisiones críticas
  de decisiones D1–D7. No para ejecución.

## 7. Contenido y datos

- El contenido se edita **solo** en su tabla/catálogo dueño. No en vistas.
- Regenerar, no parchear derivados (`src/generated/`, `*.runtime.json`).
- IDs estables y append-only; no renombrar IDs ni reordenar lecciones históricas.
- Cada fila lleva `fuente`, `licencia` y `estado`.
- Ejemplos de oraciones: originales o con licencia documentada; no copiar corpus.

## 8. Cierre de cualquier tarea

1. Commit con mensaje claro (un tema por commit).
2. Una línea de registro si es lote.
3. Responder al usuario con: qué cambió, qué se comprobó, qué sigue pendiente.
   Sin repetir el contexto ya conocido.
