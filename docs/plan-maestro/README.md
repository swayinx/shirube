# Plan maestro de Shirube

**Fecha:** 2026-10-20. **Estado:** G2 completada; Fase 4 en paralelo: uso real de N5. G3–G8 no iniciadas.
F3-T3 quedó cerrada según [ejecución G2](ejecucion-g2.md); quedan pendientes revisión humana/audio y portadas de G8. Este documento
manda sobre higiene, estados y reglas de ejecución. Desde D9, el orden y alcance curricular vigentes los fija
el [plan final F–N1](plan-final-curso-completo.md), que sustituye la prioridad anterior «N5 primero» y la
secuencia cerrada Fase 3 → Fase 4. Los temarios mandan sobre el contenido; las reglas están en
[reglas-de-ejecucion.md](reglas-de-ejecucion.md).

## 0. Diagnóstico que motiva el plan (medido 2026-10-19)

- Motor sólido: perfiles, sesiones, repasos, evidencia, IME, temas y guardias.
- Catálogo: 162 lecciones, 54 unidades, 357 ítems (150 son kana), 500 objetivos,
  1.683 tareas. Léxico real ≈ 200 entradas, frente a ≈ 800 (N5) y ≈ 10.000 (N1).
- Cero audio publicable, cero lecciones revisadas por humano, cero uso real.
- N4 tiene 1 unidad; N3, N2 y N1 no tienen contenido curricular.
- Ritmo: 3–9 lecciones por lote, con fichas, matrices y reportes por lote. Así no
  se llega a un curso completo.
- `output/` pesa ≈ 200 MB y hay ≈ 2.000 archivos sin confirmar en git.

**Causa raíz:** el contenido se escribe a mano lección por lección y cada lote paga
un coste fijo de proceso. **Solución:** una canalización de datos (tabla →
generador → validador) y un proceso de verificación por niveles.

## 1. Meta y principios

**Meta vigente:** curso completo F–N1 según el [plan final](plan-final-curso-completo.md).
Con G2 cerrado, el uso real de N5 avanza en paralelo mientras el contenido de los
niveles superiores sigue su orden de etapas.

Principios (resumen; detalle en las reglas):

1. **Datos, no código, por lección.** El contenido es una fila en una tabla; las
   plantillas y el motor ya existen.
2. **Progreso por etapas verificables.** El plan final habilita la producción de
   niveles superiores sin esperar a que termine el uso real de N5.
3. **Verificación proporcional.** Un cambio pequeño no paga un build completo, una
   ficha ni QA en navegador.
4. **Todo estado tiene nombre:** `generado` → `validado` → `revisado` → `usado`
   (véase §5). Nunca se declara un estado superior sin evidencia.
5. **Documentación mínima:** una línea de registro por lote; el detalle vive en
   datos y guardias, no en prosa.

## 2. Fases

Cada fase tiene entrada, salida y límite de trabajo en curso. No se abre una fase
sin cerrar la salida de la anterior, salvo las marcadas como paralelas.

### Fase 0 — Higiene (primero; corta)

- **Hacer:** confirmar (commit) el trabajo actual en ramas/commits temáticos;
  ampliar `.gitignore` (`output/`, `.playwright-cli/`, `.team-harness/`);
  mover el historial largo de `docs/estado-actual.md` a
  `docs/historial/estado-2026-10-19.md` y dejar el estado vigente en < 100 líneas.
  No borrar nada: mover y enlazar.
- **Salida:** `git status` limpio; `estado-actual.md` corto; `npm run build` verde
  como línea base documentada (una línea con fecha y bytes gzip).
- **Pide permiso** antes de cualquier borrado de datos o de historial de git.

### Fase 1 — Decisiones bloqueantes (una sesión de planificación con Opus + Argon)

Resolver por escrito, en `docs/plan-maestro/decisiones.md` (formato ADR corto:
decisión, alternativas, motivo, consecuencia):

| ID | Decisión | Por qué bloquea |
|---|---|---|
| D1 | Meta 1 = N5 completo y alcance exacto (katakana, ~100 kanji, ~800 palabras, gramática, lectura, escucha) | Sin alcance cerrado no hay fin de fase |
| D2 | Fuentes y licencias del léxico, kanji y ejemplos (JMdict/KANJIDIC, Tatoeba, BCCWJ/CEJC, Irodori) y si habrá uso comercial | Determina qué datos se pueden commitear |
| D3 | Esquema de la tabla de léxico y de la tabla de gramática | Es el contrato de toda la producción |
| D4 | Estrategia de carga por nivel/unidad para el presupuesto de peso | Cada lote rompe el presupuesto hasta resolverlo |
| D5 | Audio: TTS generado marcado como «no revisado», voz, almacenamiento, formato | Un idioma sin audio no sirve |
| D6 | Proceso de revisión humana: quién, qué checklist, por lote | Sin esto nada pasa a `revisado` |
| D7 | Cuántas lecciones por lote y tamaño de lección | Fija el ritmo y el esfuerzo |
| D8 | Portadas e iconos vectoriales progresivos por unidad y subunidad (`VIS-01` / `PORTADA-02`) | Cada unidad y lección necesita imagen propia simple acorde a su avance sin relleno ni spoilers |

Prompts listos en [prompts-planificacion.md](prompts-planificacion.md).

### Fase 2 — Canalización de producción (código, una sola vez)

- **Tabla de léxico** `src/content/lexicon/*.json` (lema, lectura, sentido, nivel,
  fuente, licencia, ejemplos originales, estado) y **tabla de gramática**.
- **Generador** tabla → lecciones/objetivos/tareas con las plantillas existentes
  (reconocimiento, lectura, escritura por teclado, significado, oración).
- **Validador de lote** único: IDs estables, prerrequisitos, kana de cada palabra
  enseñado antes, duplicados, fuentes/licencia presentes. Reemplaza los
  `check:*` por lote nuevos; los existentes se conservan.
- **Carga por unidad** (D4): el catálogo y el mapa de portadas dejan de crecer
  linealmente en la entrada inicial (compactación de plantillas de `prerequisiteReasons`
  y resolución diferida/por ruta de los SVG de portadas).
- **Contrato de audio** (D5): campo `audioRef` opcional y generador.
- **Pipeline de portadas vectoriales progresivas** (D8): extensión de
  `scripts/generate-course-covers.py` y `scripts/check-semantic-covers.mjs` para
  componer portadas SVG simples (`640×440`) desde trazos **KanjiVG** (kana, dígrafos
  *yōon*, partículas y kanji) e iconos **OpenMoji 17.0.0 / Wikimedia Commons**
  (animales, comida, transporte, lugares, objetos y escenas deícticas), más hoja de
  contacto visual PNG para inspección multimodal por lote.
- **Salida:** un lote de prueba de 20 palabras (`D01` piloto) pasa de la tabla a la
  app con sus portadas SVG generadas sin escribir código ni ficha nueva, y el peso
  de entrada queda **≤ 180.296 bytes gzip** (sin crecimiento neto frente al corte
  previo al piloto `F2-T6` y ≥ 19,6 KiB por debajo de la línea base histórica de
  `199.920 bytes gzip`, manteniendo el techo absoluto de `204.800 bytes gzip` en
  toda la Fase 3). La fase solo se cierra cuando también se acredita §6.2; validar
  lotes y generar portadas no sustituye los umbrales editoriales, de audio y lectura.
- **Compatibilidad:** Session v1, IDs previos y orden histórico se conservan
  (append-only).

### Fase 3 — Producir N5 por dominios (el grueso del trabajo)

**Corte G2 (2026-10-20):** F3-T3 completada: 750 lemas únicos, 24 lecturas y un
pasaje de escucha en `texts`, 156/156 subtemas N5 enlazados e implementados y
1.276 tareas independientes de escucha N5. `npm run build` y el simulador pasan;
la muestra de navegador cubre cinco lecciones. Los medios tienen audio disponible
o estado `planned` con motivo por clip; VOICEVOX local no respondió y la revisión
de pronunciación sigue pendiente. Fase 3 no se declara globalmente cerrada porque
las portadas permanecen en 244/285; G8 conserva esos 41 destinos pendientes.

Dominios de ≈ 10–15 lecciones: katakana, kanji N5 por campos, vocabulario por
situación (familia, comida, lugares, tiempo, compras, transporte…), gramática N5,
lectura corta, escucha. Cada dominio es **un lote**: tabla + selección de iconos/glifos
de portada → generar contenido, audio y portadas SVG → renderizar e inspeccionar hoja
de contacto visual → validar → integrar → una línea de registro. Orden por utilidad y
frecuencia documentadas (D2/D3), respetando prerrequisitos.

- **Límite de trabajo en curso:** un dominio a la vez, un escritor por archivo.
- **Salida:** cobertura N5 medida por script (lemas únicos, kanji únicos, gramática,
  portadas asignadas) contra D1 y D8. Estado `validado`; audio y portadas SVG generados.

### Fase 4 — Uso real (puede solaparse con el final de la Fase 3)

**Estado vigente:** abierta en paralelo tras G2. La prueba real se registra en
`docs/plan-maestro/bitacora-uso.md`; el simulador no cuenta como uso.

La persona usuaria estudia N5 en la app durante dos semanas con perfil real. Se
anotan fallos y fricciones en `docs/plan-maestro/bitacora-uso.md` (fecha, qué
pasó, gravedad). Se corrigen primero los fallos que impiden estudiar.
IME físico y dispositivos reales se prueban aquí, no con fixtures.

### Fase 5 — Revisión humana por lote (paralela desde la Fase 3)

Según D6: hablante o docente revisa tablas, no pantallas. Las correcciones se
aplican en la tabla y se regeneran. Pasa a `revisado` solo con registro nominal y
fecha.

### Fases 6–9 — N4, N3, N2, N1 (misma canalización)

Antes de cada nivel: definir su alcance como D1 (una página), calcular candidatos
desde la tabla de frecuencia, producir por dominios. Las capacidades nuevas
(respuesta abierta N2, lectura larga) se construyen **cuando un dominio las
necesita**, no antes. Campos temáticos y transversales se intercalan según
requisitos.

### Fase 10 — Beta compartida y publicación

Hasta cinco personas: cuentas o perfiles remotos, sincronización, hosting,
respaldo/restauración y migración verificados. Antes: licencias resueltas para todo
dato y medio publicado.

## 3. Prioridad de caminos (lo más rápido primero)

1. Fase 0 → Fase 1 → Fase 2 (≈ lo único que hay que planificar y programar de una
   vez).
2. Fase 3 con Fase 5 en paralelo.
3. Fase 4 lo antes posible: es la única fuente de verdad sobre si enseña.
4. Todo lo demás es repetir la Fase 3 con más datos.

## 4. Lo que NO se hace

- Reconstruir el motor, crear otro modelo de datos o reescribir la UI.
- Escribir ficha, matriz y reporte JSON por cada lote generado.
- Un QA de navegador por lección. Se hace por **muestra** por lote.
- Exigir uso real de N5 antes de abrir la siguiente etapa del plan final; D9
  permite que ambos recorridos avancen en paralelo.
- Añadir portadas de relleno o inventar medios.
- Crear una goal o chats paralelos sin petición expresa.
- Contar cantidades editoriales como requisitos oficiales JLPT.

## 5. Estados y definición de «hecho»

| Estado | Evidencia mínima | Quién lo declara |
|---|---|---|
| `generado` | Sale de la tabla sin edición manual | Generador |
| `validado` | El validador de lote pasa; build verde | Agente |
| `revisado` | Registro nominal y fecha de hablante/docente | Revisor humano |
| `usado` | Intentos reales con fecha en un perfil real | La persona usuaria |

Un lote está **hecho para producción** en `validado`; **hecho para publicar** en
`revisado`. Por D9, no hace falta tener un dominio en `usado` para abrir el nivel
siguiente del plan F–N1; el uso real se registra aparte y nunca se simula.

## 6. Métricas (medidas por script, con fecha)

Lemas únicos enseñados, kanji únicos enseñados, patrones gramaticales,
lecciones, tareas independientes, % con audio, % `revisado`, bytes gzip de
entrada. Un script `scripts/metrics.mjs` (Fase 2) las imprime en una tabla; el
estado vigente solo cita su salida.

## 7. Riesgos

| Riesgo | Mitigación |
|---|---|
| Licencia de datos bloquea publicar | D2 antes de generar; no commitear tablas sin licencia clara |
| Calidad del japonés generado | Estado `revisado` obligatorio antes de publicar; ejemplos originales |
| Presupuesto de peso | D4 en Fase 2 |
| Agentes se atascan en procesos | [reglas-de-ejecucion.md](reglas-de-ejecucion.md) |
| Pérdida de trabajo | Fase 0 (commits) y commit al cerrar cada lote |
