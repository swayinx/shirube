# Sesiones de planificación (Opus y Gemini Argon)

Estos modelos tienen cuota limitada: úsalos **solo** para estas sesiones y pega
solo los archivos indicados. Cada sesión produce un archivo `.md` concreto; no
hay código.

## Reglas comunes para ambas sesiones

- Responder en español. Sin relleno. Decisiones numeradas.
- Formato de cada decisión: **Decisión / Alternativas / Motivo / Consecuencia /
  Qué se verifica**.
- Distinguir hecho comprobado, supuesto y desconocido.
- No proponer reconstruir el motor ni la UI.
- Para licencias: citar la licencia exacta y enlace; si no se puede confirmar,
  escribir `desconocido`.

## Sesión A — Opus: decisiones D1–D7 y diseño de la canalización

**Entrada:** `AGENTS.md`, `docs/plan-maestro/README.md`,
`docs/plan-maestro/reglas-de-ejecucion.md`,
`docs/plan-curso-final/nucleo-frecuencia-lexica.md`,
`docs/plan-curso-final/guia-implementacion-nucleo-frecuencia.md`,
`docs/material/plan-cobertura-f-n1.md`, y la salida de `npm run check:course`.

**Prompt:**

> Eres el arquitecto de Shirube, una app de japonés para hasta cinco personas.
> Lee los archivos adjuntos. Tu salida es `docs/plan-maestro/decisiones.md`.
> Resuelve D1–D7 del plan maestro. Para cada una propón una opción recomendada
> y di qué la invalidaría. Después diseña: (1) el esquema JSON exacto de la tabla
> de léxico y la de gramática, con un ejemplo de tres filas cada una; (2) el
> pipeline tabla → lecciones usando las familias de ejercicio ya existentes,
> listando qué plantillas faltan; (3) la estrategia de carga por unidad para no
> aumentar el peso de entrada; (4) el tamaño de lección y de lote y la cantidad
> estimada de lotes de N5; (5) el orden de dominios de la Fase 3 con su
> justificación por frecuencia/utilidad; (6) los criterios de salida medibles de
> las Fases 2 y 3. Termina con una lista de ≤ 10 tareas de Fase 2 en orden, cada
> una con clase S/M/L, archivos probables y criterio de aceptación.

**Salida esperada:** `decisiones.md` y `fase-2-tareas.md`. Prohibido: proponer
más de lo necesario para N5.

## Sesión B — Argon: revisión crítica

**Entrada:** los dos archivos anteriores de Opus + `README.md` del plan.

**Prompt:**

> Revisa críticamente `decisiones.md` y `fase-2-tareas.md` como un segundo
> arquitecto escéptico. Busca: decisiones sin evidencia, licencias mal
> interpretadas, pasos que añaden proceso en vez de acelerar, tareas mal
> clasificadas, dependencias ocultas, riesgos de pérdida de datos de perfil y
> pasos que contradicen los invariantes de `AGENTS.md`. Para cada hallazgo:
> gravedad (bloquea / corrige / opcional), evidencia, cambio exacto propuesto.
> No reescribas los documentos: entrega `revision-argon.md` con la lista.

**Salida esperada:** `revision-argon.md`. El agente de ejecución aplica los
cambios «bloquea» y «corrige» y registra los «opcional» como pendientes.

## Sesión C (opcional, tras la Fase 3 de un dominio) — Argon: auditoría de contenido

**Entrada:** la tabla del dominio y el informe del validador.

**Prompt:**

> Audita estas filas de léxico/gramática de japonés N5 como docente. Marca
> errores de lectura, sentido, registro, ejemplo no natural, orden pedagógico y
> duplicados. Devuelve una tabla fila → problema → corrección. Indica qué filas
> requieren hablante nativo.

El resultado no sustituye la revisión humana (estado `revisado`).

## Qué hacer con los resultados

1. Guardar los tres `.md` en `docs/plan-maestro/`.
2. Una línea en `docs/continuidad-y-orden.md` con el enlace.
3. Actualizar el «paso actual» de `docs/estado-actual.md`.
4. Ejecutar Fase 2 en el orden de `fase-2-tareas.md`.
