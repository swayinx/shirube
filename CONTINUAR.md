# Shirube — leer este archivo para continuar

**PARADO POR ORDEN EXPRESA DEL USUARIO (2026-10-24).** Goal `01a16e3f-77f0-7751-ab57-ed7d12aaae8b`: `paused`. No continuar automáticamente, no crear otro goal/chat. Leer primero la parada en [estado actual](docs/estado-actual.md) y el [checkpoint con fuentes y trabajo del hijo preservados](output/verification/stop-20261024/state.json). Solo una nueva orden autoriza reanudar.

Este es el relevo autosuficiente para cualquier modelo, sin acceso a chats.
Contiene el estado, trabajo restante, requisitos de cierre, comprobaciones,
responsables y puntos de entrada. Para implementar hay que abrir el código
afectado; no hace falta reconstruir la conversación ni leer todos los Markdown.

**Actualización automática:** cada commit regenera el bloque siguiente desde
la cola, plan, reglas e instrucciones preparados en Git. El coordinador registra
avance, bloqueo, evidencia y siguiente acción en la cola; el hook mantiene este
archivo. No lee chats, inventa progreso ni ejecuta tests/builds. Los cambios
todavía sin registrar no son un avance confirmado. No editar el bloque AUTO.

<!-- BEGIN CONTINUAR AUTO -->
<!-- inputs-sha256: 724876745e88160833f8f7f49080bd34a524aa2d47b15dba1b8821f836f1aa2e -->
**Actualización:** 2026-12-19T10:05:31.763Z. **Base Git anterior a esta generación:** `37c0958`.
**Origen:** registro de entregas, plan, reglas y AGENTS del mismo corte. Este bloque se regenera; no editarlo a mano.

## Estado y siguiente trabajo

**7 de 17 entregas cerradas (41,2 %).** Es proporción de entregas; no mide esfuerzo ni contenido terminado. Los cierres locales conservan sus límites; el producto remoto se acepta en C15 y el cierre total en C16.

**Alcance:** F–N1, hasta cinco personas, privada, PC/tableta/móvil, sincronización y recuperación de red.

**En curso:** C07. **Pendientes con dependencias satisfechas:** ninguna. Continuar las piezas en curso y asignar las preparadas sin duplicar dueños.

| ID | Estado | Trabajo que debe quedar terminado | Depende de |
|---|---|---|---|
| C00 | Cerrada | Recuperar candidatos Enter y cinco audios; revisar únicamente el hueco pendiente, integrar paths de producto compatibles; resolver AU-03c H02/H03 restantes. Baseline de evidencia reutilizable y respaldo de datos antes de migrar. | — |
| C01 | Cerrada | Eliminar pruebas duplicadas de `output/**`; validación focal de verdad con referencias globales indexadas; agrupar preparación/cargas compartidas y dejar un build integral de release. Preparar worktrees con dependencias/derivados documentados. Conservar cobertura útil y comparar alcance/resultados. | — |
| C02 | Cerrada | Corregir causas compartidas de AU-03a/03b y N3 A1: JSON inválido visible, restricciones de lecturas/sentidos, alias, cobertura real, vocabulario futuro, respuesta abierta, evidencia auditiva y densidad D14. Una muestra end-to-end por familia valida el contrato antes de producir. | C00, C01 |
| C03 | Cerrada | Completar selección por utilidad/requisitos, repaso espaciado y rendimiento. Adaptar biblioteca existente (ts-fsrs o equivalente fundamentado), fijando versión de paquete y modelo por separado; estado adicional versionado compatible con Session v1. Resolver benchmark por causa, no subiendo el umbral. | C02 |
| C04 | Cerrada | Acceso privado + API + D1 + almacenamiento de medios. Contrato de identidad/propietario/eventos, migraciones, autorización y pruebas de aislamiento. Preparar despliegue desde temprano y detectar credenciales faltantes. | C01 |
| C05 | Cerrada | Sincronización/offline: outbox local durable, eventos idempotentes, cursores y conflictos; caché por versión y lección, reanudación y estados de red. Importación explícita de perfiles existentes. | C03, C04 |
| C06 | Cerrada | Cerrar seis vistas, responsive, accesibilidad, atajos/IME y estados de conexión con navegación real. Aplicar temas/preferencias desde fuentes existentes. | C00, C05 |
| C07 | En curso | Reparar y completar F + N5, incluidos AU-04a/b, sin regenerar de cero lo válido. Mínimos, cobertura semántica, medios y evaluación por familia. | C02 |
| C08 | Pendiente | Reparar/completar N4 por familias de AU-05a/b y R1–R8. Muestra nueva una sola vez al cierre tras regresiones conocidas. | C07 |
| C09 | Pendiente | Reparar N3 D01–D04 del dictamen A1: cobertura, densidad, historial, calidad; cerrar el piloto reutilizando sus datos. | C08 |
| C10 | Pendiente | Completar N3 D05–D18 en cuatro tramos enumerados en la cola. | C09 |
| C11 | Pendiente | Completar N2 D01–D18 en cinco tramos. | C10 |
| C12 | Pendiente | Completar N1 D01–D25 en siete tramos y cerrar cobertura transversal T. | C11 |
| C13 | Pendiente | Consolidar todos los medios, portadas, licencias y denominadores; cero clips obligatorios ausentes, sin relleno visual. | C12 |
| C14 | Pendiente | Aceptación integrada A01–A13: una simulación completa F→N1 con `simulate:learner` sobre el artefacto final, sin bloqueos ni omisiones de escucha obligatoria; datos históricos, UI/plataformas y concurrencia/red; una pasada release tras integrar todo. Repetir simulación solo si cambian entradas relevantes. | C03, C06, C13 |
| C15 | Pendiente | Desplegar y verificar A14 en la URL privada; restauración y reversión documentadas. Reutilizar artefacto de C14 cuando sea idéntico. | C14 |
| C16 | Pendiente | Cerrar registro, versión, límites, copia de seguridad y tareas hijas. Completar el goal solo con A01–A15 conformes. | C15 |

### Avances, límites y evidencia registrados

**C00 — Recuperar candidatos y cerrar flujo inicial.** Cerrada en el registro.
Últimos commits: `eedfba5`, `52ddbaf`, `fdcc2d5`.
Evidencia reciente: `output/verification/c00-independent-focus-20261023/dictamen.md`; `output/verification/c00-independent-focus-20261023/hashes.json`; `output/verification/c00-c01-build-ui.log`.

**C01 — Comprobaciones proporcionales y preparación reproducible.** Cerrada en el registro.
Últimos commits: `c4f286d`, `fdcc2d5`, `ff7c082`.
Evidencia reciente: `output/verification/c01-baseline-generation-root.log`; `output/verification/c01-focal-indexed-root.json`; `/home/chris/.t3/worktrees/shirube/t3-d4c5e3ec/output/verification/c01-baseline-index-20261023.md`.

**C02 — Corregir familias y congelar contratos de producción.** Cerrada en el registro.
Alcance comprobado: Contratos compartidos, guardias y muestras end-to-end. No aprueba toda la semántica curricular ni satisface A01/A03 globales: reparación/producción C07–C13 y aceptación C14 siguen pendientes.
Últimos commits: `5efaeb9`, `52e1473`, `a1ecc9c`.
Evidencia reciente: `output/verification/c02-pool-20261023/check-global-integrated.log`; `output/verification/c02-integrated-20261024/`; `output/verification/c02-teaching-browser-20261024/browser.json`.

**C03 — Selección, memoria y escala.** Cerrada en el registro.
Alcance comprobado: Implementación local A05/A06/A07/A13: selección, FSRS versionado y replay, backup/cursores y partes compiladas acotadas. C05 aporta convergencia remota; C06/C14 UI/plataformas y C14 repite A13 con contenido final.
Últimos commits: `20033f8`, `6dca19a`, `a56c922`.
Evidencia reciente: `/home/chris/.t3/worktrees/shirube/t3-7aea9662/output/verification/c03-memory-map-20261024/README.md`; `output/verification/c03-20261024/`; `output/verification/c03-20261024/README.md`.

**C04 — Acceso privado y API persistente.** Cerrada en el registro.
Alcance comprobado: Implementación Worker/JWT/API/D1 y activos autenticados preparada y comprobada localmente; C15 verifica migración y despliegue remotos/dos contextos. No certifica A14 remoto.
Últimos commits: `522d9a8`, `10e7a57`, `d5d0fe3`.
Evidencia reciente: `output/verification/c04-api-local-20261023/wrangler-dry-run.log`; `output/verification/c04-api-local-20261023/wrangler-dry-run-current.log`; `/home/chris/.t3/worktrees/shirube/t3-0e2b4b41/output/verification/c04-api-review-20261023/review.md`.

**C05 — Sincronización y recuperación offline.** Cerrada localmente tras 32 pruebas focales y typecheck; revisión Luna max 0 hallazgos, 8/8 cliente. Evidencia UI/cache/identidad local inmutable reutilizada.
Alcance comprobado: C05 local: outbox transaccional, deltas idempotentes, convergencia de dos clientes, identidad/caché/offline/guardas UI y reintentos acotados. Revisión focal 0 hallazgos. Access/D1 remoto en C15; motores y movilidad C06/C14.
Últimos commits: `7181a54`, `f73e0c5`, `8425ce1`.
Evidencia reciente: `output/verification/c05-20261024/retry-typecheck.log`; `output/verification/c05-20261024/retry-identity-red.log`; `/home/chris/.t3/worktrees/shirube/t3-eb352d87/output/verification/c05-retry-review-20261024/README.md`.

**C06 — UI completa, movilidad y entrada.** Cierre local A11/A12: matriz90+15 y103 checks previos pasan; cinco NA completados con zoom nativo200% en Chromium/Firefox/WebKit (6 vistas cada uno) y pegado confiable Firefox/WebKit. Sin P0/P1/P2 reproducible; IME/tacto emulados, sin certificación física. Coordenadas Firefox a zoom200% diagnosticadas como protocolo y clic real confirmado con escala medida.
Siguiente acción: Reutilizar en C14; repetir solo controles afectados por cambios posteriores de UI/entrada/perfiles. C15 conserva aceptación remota.
Últimos commits: `e7c200d`, `1656d17`.
Evidencia reciente: `output/verification/c06-native-probe-20261024/firefox-paste-keyboard.json`; `output/verification/c06-native-probe-20261024/webkit-paste-keyboard.json`; `output/verification/c06-native-probe-20261024/firefox-coordinate-check.json`.

**C07 — Reparar y completar F más N5.** C00–C06 cerradas localmente. Fundamentos (F.01–F.20) completado al 100 % el 2026-11-14 como mapa de referencia para N5–N1: 20/20 capítulos y 138/138 subtemas F.* promovidos a implemented-in-demo en curriculum-disposition.json, 64 lecciones ready de Fundamentos, 64/64 portadas SVG únicas de lección + 10/10 portadas de unidad, 4015 ítems totales en el catálogo, y 454 WAV únicos en public/audio/ con VOICEVOX 九州そら (speaker_id=16, 48 kHz, -3.0 dBFS), incluidos los 22 nuevos clips F.15–F.20 con reviewStatus 'sin revisar'. El 2026-12-19 (0a524be, d37f861, 37c0958) se integraron: estado incremental applyStudyEventToState con paridad exacta, IndexedDB v3 con migración de profileId vacío/ausente a 'default' e índice by_profileId, carga diferida de diálogos/casos, progresión gramatical P6->P5->P1 con waveSize según teachingWaveSizeGrammar, contrastes exclusivos de Fundamentos (f12-wa-topic, f12-e-direction, f12-o-object) más n5-wo-object, escritura progresiva demo->guided->ghost->free con dígrafos (demo/guided excluidos de FSRS), verificación real en navegador sobre localhost:3000 (0 errores consola) y workflow .github/workflows/deploy.yml hacia Cloudflare Workers + D1 Free (sin R2; pendiente cargar secrets CLOUDFLARE_API_TOKEN y CLOUDFLARE_ACCOUNT_ID en GitHub). C07 permanece in_progress para completar la parte de N5.
Siguiente acción: Revisar pronunciación de los clips nuevos F.15–F.20 ('sin revisar' -> revisado), confirmar commit de cierre de Fundamentos en C07 y continuar la consolidación de N5 en C07 antes de pasar a C08 (N4).
Últimos commits: `0a524be`, `d37f861`, `37c0958`.
Evidencia reciente: `output/verification/c07-f10-context-build-ui.log`; `output/playwright/c07-f01-20261024/f10-open-result.txt`; `output/verification/stop-20261024/state.json`.

### Tramos pendientes del curso

- **C10-T01 (Pendiente):** N3-D05, N3-D06, N3-D07, N3-D08.
- **C10-T02 (Pendiente):** N3-D09, N3-D10, N3-D11, N3-D12.
- **C10-T03 (Pendiente):** N3-D13, N3-D14, N3-D15.
- **C10-T04 (Pendiente):** N3-D16, N3-D17, N3-D18.
- **C11-T01 (Pendiente):** N2-D01, N2-D02, N2-D03, N2-D04.
- **C11-T02 (Pendiente):** N2-D05, N2-D06, N2-D07, N2-D08.
- **C11-T03 (Pendiente):** N2-D09, N2-D10, N2-D11, N2-D12.
- **C11-T04 (Pendiente):** N2-D13, N2-D14, N2-D15.
- **C11-T05 (Pendiente):** N2-D16, N2-D17, N2-D18.
- **C12-T01 (Pendiente):** N1-D01, N1-D02, N1-D03, N1-D04.
- **C12-T02 (Pendiente):** N1-D05, N1-D06, N1-D07, N1-D08.
- **C12-T03 (Pendiente):** N1-D09, N1-D10, N1-D11, N1-D12.
- **C12-T04 (Pendiente):** N1-D13, N1-D14, N1-D15, N1-D16.
- **C12-T05 (Pendiente):** N1-D17, N1-D18, N1-D19.
- **C12-T06 (Pendiente):** N1-D20, N1-D21, N1-D22.
- **C12-T07 (Pendiente):** N1-D23, N1-D24, N1-D25.

## Coordinación y trabajo ya asignado

Coordinador registrado: **gpt-6.1-sol**, opciones `{"reasoningEffort":"high","serviceTier":"default"}`. Hilo `mcp:60aec804-14f3-46e0-9bf1-f7334b1adde9`.
Goal registrado: `01a16e3f-77f0-7751-ab57-ed7d12aaae8b`; última lectura guardada: `paused`. Esto no consulta su estado vivo ni reactiva goals históricos.

Si otro modelo asume el relevo, debe existir un único coordinador escritor. Este documento permite continuar sin leer chats; no detiene al coordinador ni a los hijos existentes. Conservar sus cambios y consultar las tareas por ID cuando haga falta integrar su resultado.

**Hijos activos registrados: 0.**


## 1. Una definición de terminado

Terminar significa entregar una **URL privada operativa**, el curso F–N1 y las capacidades A01–A15 de este documento, verificadas sobre una versión identificada. No basta generar tablas, cerrar un chat, pasar un build o enlazar el temario. No se añade otra etapa al cumplir estos criterios. Las mejoras opcionales van al backlog posterior y no reabren el goal.

La única cola y estado de entregas es [ejecucion-cierre.json](docs/plan-maestro/ejecucion-cierre.json). Este plan define el contrato; las [reglas](docs/plan-maestro/reglas-de-ejecucion.md) definen cómo comprobarlo; el [estado actual](docs/estado-actual.md) orienta la próxima acción. Las fichas conservan contratos/evidencia por capacidad. El historial sirve para recuperar una decisión concreta, no para volver a planificar cada tarea.

**Límites explícitos de esta versión:** uso privado/no comercial; respuestas escritas como evidencia principal; lectura, escucha, teclado, escritura manual y habla diferenciadas. No se exige calificación automática de habla/trazo ni pronunciación certificada por un nativo. Si un subtema requiere habla/trazo, se presenta como práctica guiada sin fingir evaluación. La revisión humana y el uso auténtico pueden seguir después de la entrega privada; `validado`, `revisado` y `usado` nunca se equiparan.

## 3. Criterios de aceptación congelados

| ID | Resultado exigido y evidencia que lo cierra |
|---|---|
| A01 | **Curso completo real.** Todos los 1.444 IDs F–N1 y 160 transversales T tienen disposición explícita y trazable a enseñanza/objetivos/tareas cuando corresponde. Un enlace o aparición en un ejemplo no acredita enseñanza. Cumple los mínimos de §4, con conteos deduplicados por script y ninguna unidad prometida vacía. |
| A02 | **Enseñanza y evaluación coherentes.** Prerrequisitos presentados antes de pedirlos; respuesta válida aceptada por su contrato; distractores/modelos ocultos en recuperación; ejemplos naturales y útiles; separación de pistas, corrección y recuperación independiente. Cero fallos graves en las muestras definidas en las reglas y cero defectos P0/P1 abiertos. Los errores conocidos se corrigen por familia. |
| A03 | **Audio utilizable.** ≥98 % de los modelos de enseñanza exigibles con archivo disponible; 100 % de los clips de tareas de escucha obligatorias disponibles y reproducibles. Denominador completo de lemas/ejemplos/textos que requieren modelo, no solo refs ya creadas. Ninguna omisión de escucha obligatoria permite aprobar una simulación. Voz, transcripción, procedencia/licencia y estado TTS sin revisión quedan explícitos. |
| A04 | **Portadas completas.** 100 % de unidades y subunidades didácticas reales tienen portada vectorial distinta, relacionada con contenido realmente enseñado y trazada por ID. Se conserva D8 tipográfica; sin imagen por defecto, simple recoloración ni filtración durante recuperación. |
| A05 | **Selección útil y consultable.** Inicio explica qué estudiar/repasar y qué requisito falta usando los índices existentes; consulta no crea intentos. Usos prácticos se ofrecen al satisfacer sus requisitos por modalidad, sin terminar capítulos artificialmente. Política de prioridad por utilidad/frecuencia documentada y desempate estable; no usar `coverTone` como criterio pedagógico. |
| A06 | **Repaso espaciado real.** Cola por objetivo/modalidad con vencimientos derivados de eventos y fechas reales mediante un adaptador de scheduler probado. Ayudas, correcciones, respuestas abiertas no calificadas y meras consultas no crean éxito independiente. Estado y cola se reconstruyen de manera determinista al sincronizar; no se presentan estimaciones del algoritmo como dominio medido. |
| A07 | **Datos preservados.** Session v1, IDs/orden histórico y prefijos de intentos compatibles; perfiles locales aislados, migración/importación explícita e idempotente, exportación/restauración, corrupción y concurrencia entre pestañas comprobadas. Historial de 20k intentos sin pérdida; límites actuales de sesión 32 MiB y backup 64 MiB preservados o migrados con prueba de ida/vuelta. |
| A08 | **Privacidad y cinco personas.** Acceso autenticado para lista permitida de hasta cinco identidades; sexta denegada; sin autoinscripción pública. La API determina propietario desde identidad verificada, autoriza cada operación y bloquea lectura/escritura de otro usuario. Revocación, sesión expirada y rutas alternativas/preview comprobadas. Cinco perfiles locales no sustituyen cinco cuentas. |
| A09 | **Sincronización convergente.** Dos clientes de la misma cuenta convergen conservando todos los intentos, ayudas, fechas y revisiones. Reintentos/doble envío no duplican eventos; mismo ID con contenido diferente produce conflicto explícito. Progreso de otra cuenta nunca aparece. La elección de perfil local que se importa es explícita, reversible mediante backup y no mezcla personas. |
| A10 | **Cortes de red recuperables.** App y lección previamente descargadas se pueden reabrir sin conexión; respuestas quedan en cola local durable antes de confirmar guardado. Cierre/recarga offline, reconexión, caducidad de login y conflicto de versiones no pierden intentos. Una lección no descargada comunica el límite. El estado distingue guardado local, pendiente, sincronizado y error. |
| A11 | **UI completa en tres formatos.** Inicio, Recorrido, Estudio, Repasos, Mi aprendizaje y Ajustes funcionan en Chromium, Firefox y WebKit disponibles; 320/390 px, tableta vertical/horizontal y escritorio, zoom/reflow, sin desborde ni controles inaccesibles. Incluye reanudar, completar, cambiar perfil, importar/exportar, red caída y carga/error/vacío. Se corrigen AU-03c (foco, Continuar y modelo fijo). |
| A12 | **Entrada y accesibilidad.** Teclado, mouse y tacto permiten completar los flujos; Tab/Shift+Tab, Enter y Escape con foco visible y orden coherente. Composición IME, romaji/kana, edición/pegado, vacío y teclado virtual no disparan respuestas accidentales. Etiquetas, estados y contraste revisados. Prueba física de iOS/Android/IME se registra solo si hay dispositivo; emulación/motores de escritorio no se presentan como certificación física. |
| A13 | **Escala y carga.** Benchmark contractual 10k ítems/1.400 lecciones/20k intentos ≤150 ms en condiciones registradas, más medición del catálogo real sin truncarlo. Entrada inicial ≤204.800 B gzip, shard ≤153.600 B gzip y arranque ≤1,2 MiB según contratos existentes; los índices compactos globales necesarios para navegación y Session v1 pueden hidratarse antes de `bootstrap()`/`decodeSession()` conforme a D10; payloads didácticos, medios y validación por dominio se cargan de forma focal. No se introduce un catálogo parcial incompatible. API sincroniza deltas paginados, no el historial completo por respuesta. |
| A14 | **Entrega operativa.** URL privada desplegada, base migrada, medios accesibles solo por la vía prevista y login + guardar + sincronizar comprobados desde dos contextos independientes. Instrucciones cortas para acceso, backup/restauración y reversión de despliegue; secretos fuera de Git. No se declara entregada con credenciales/hosting aún pendientes. |
| A15 | **Cierre comprobable.** C00–C16 cerrados con commits y evidencia, versión de entrega identificada, todos los A01–A14 conformes, cero P0/P1 y ningún hijo activo. Una única pasada final de controles pertinentes; límites conocidos declarados sin llamar “usado/revisado” a lo generado. Entonces se completa el goal y se detiene la producción de esta versión. |

## 4. Inventario final y contrato de contenido

Los números son presupuestos editoriales propios, **no listas oficiales JLPT**. La misma entrada no se cuenta como nueva en varios niveles. Las cifras actuales se recalculan con `scripts/metrics.mjs` al cerrar nivel, no a mano en cada chat.

| Contenido | F + N5 | N4 | N3 | N2 | N1 | Cierre global |
|---|---:|---:|---:|---:|---:|---|
| Lemas nuevos, objetivo | 750 | 750 | 2.250 | 2.250 | 4.000 | ≥9.000 únicos; objetivo 10.000; ±10 % por nivel salvo F/N5 ≥750, sin bajar el global |
| Patrones nuevos N4–N1 | conservar F/N5 ≥60 | 110 | 130 | 140 | 140 | ≥520 nuevos N4–N1 y ≥630 totales, sin duplicar flexiones |
| Pasajes de lectura | 24 | 30 | 45 | 54 | 75 | ≥228 |
| Tareas de escucha | 36 | 60 | 90 | 108 | 150 | ≥444 con archivos reales |
| Producción abierta guiada | según objetivo | según objetivo | ≥1/dominio | ≥2/dominio | ≥2/dominio | Modelo/rúbrica después de escribir; nunca calificación automática ficticia |

Kanji: ≥2.000 con reconocimiento/lectura enseñados dentro de palabras, deduplicados del inventario interno de 2.383; los restantes llevan motivo de aplazamiento concreto. Se conservan los 84 candidatos internos N5. No se infiere cobertura de una mera aparición. Cada objetivo evaluable ofrece introducción y ≥2 oportunidades independientes **en su propia modalidad**, entre estudio y repaso.

D14 resuelve la contradicción de densidad D7/D13: una lección/catálogo contiene su banco completo, mientras una **ronda de práctica** presenta hasta 12 tareas F–N4 o 16 N3–N1, con continuidad explícita. Léxico nuevo: objetivo 5–7 por lección F–N4 (margen 4–8), 8–10 N3–N1 (margen 6–10); gramática 1–2 patrones nuevos. Las palabras de apoyo se identifican sin inflar el conteo. No reducir evidencia para hacer caber una ronda. No marcar una unidad completa por terminar solo la primera ronda. La implementación conserva el cursor/orden histórico: partir la presentación no renumera tareas persistidas. Los límites viven en contrato/configuración, no en vistas.

Se amplían `src/content/{lexicon,grammar,texts}` y el generador común. Primero se corrigen las familias de fallos y se valida una unidad completa por familia, después se producen tramos. Se conserva la política de fuentes D2/D11: ejemplos originales, procedencia/licencia, restricciones de JMdict y sentido léxico resueltos, sin redistribuir rankings prohibidos. Cada tramo entrega tablas, derivados reproducibles, enseñanza, tareas, textos, audio y portadas trazables; C13 consolida huecos, no pospone toda la multimedia hasta el final.

## 6. Arquitectura de conexión adoptada

Destino: **Cloudflare Workers Static Assets + Worker API + D1**, en Free, con medios estáticos autenticados. **Restricción expresa de gasto cero, 2026-10-23:** se retira R2, que permite excesos facturables y no aporta un tope duro de US$0,01. No activar otros servicios facturables por uso ni subir de plan; agotar la cuota debe impedir operaciones, no originar cargos. [Evidencia y límites](docs/funcionalidades/acceso-y-sincronizacion.md#restricción-de-gasto-cero--2026-10-23). Cloudflare Access con lista de hasta cinco correos/código de un solo uso ya está preparado en Zero Trust Free. Se conservan uso privado y ausencia de autoinscripción; no ampliar políticas a otras apps sin autorización.

La API valida el JWT de Access (firma/JWKS, emisor, audiencia, caducidad) y deriva el propietario del token; no confía en un email enviado por el navegador. **La documentación actual advierte que `ctx.access` no se propaga al Worker detrás de Static Assets**; no construir seguridad sobre esa propiedad. Proteger también rutas de activos, medios y despliegues alternativos. Identidad simulada solo en desarrollo local. Fuentes y límites en el [protocolo T3/infraestructura](docs/plan-maestro/README.md#fuentes-y-límites-verificados-2026-10-23).

Sincronización: IDs estables de evento por dispositivo, payload inmutable, deduplicación en servidor, secuencia de recepción y cursor por cliente. Insertar evento y avance de cursor de forma transaccional. No resolver intentos concurrentes con “última escritura gana”. Mantener fecha observada y recepción separadas; conflictos de reloj/versiones no fabrican intentos. Los borradores/posición de sesión pertenecen a cada dispositivo; los intentos se fusionan y el progreso/memoria se recalculan de forma determinista. Ajustes que admitan última escritura declaran su regla; intentos nunca se descartan.

Guardar localmente antes de transmitir, reintentar con backoff acotado, paginar deltas y manejar respuesta perdida después de commit remoto. Caché offline de app/curso previamente descargado con versión y propietario; cerrar sesión borra acceso/cachés privados según contrato sin borrar silenciosamente una cola pendiente: primero sincronizar, exportar o pedir descarte explícito. Nueva instalación sin conexión no se anuncia como posible. El permiso revocado se aplica al recuperar conexión; no se promete revocar a distancia archivos ya descargados en un dispositivo offline.

Al iniciar C04, comprobar las credenciales disponibles sin mostrarlas; si faltan, pedir en un único mensaje los datos no secretos imprescindibles y usar el mecanismo privado de secretos. Continuar las entregas independientes. Credenciales, prueba física o revisión humana no se sustituyen por resultados inventados. Una dependencia externa obligatoria ausente (por ejemplo, credenciales de despliegue) deja su criterio pendiente y una acción concreta; nunca autoriza marcar el goal completo. La revisión humana y la prueba física no disponibles se declaran como límites conforme a §1/A12; no bloquean por sí solas esta entrega ni sustituyen las pruebas de navegador exigidas.

## Cómo ejecutar y comprobar sin volver a empezar

Las siguientes reglas se incorporan desde su fuente; no requieren consultar el historial para empezar.

## 2. Verificación proporcional

| Cambio | Comprobación mínima | Cuándo ampliar |
|---|---|---|
| S documental, enlace, aclaración sin contrato de ejecución nuevo | Diff, enlaces modificados y consistencia del dato citado. Sin tests/build. | Si cambia alcance/dependencias, revisar DAG y cobertura de criterios una vez. |
| S de código localizado | Reproducir el defecto concreto; test existente o prueba focal; typecheck del área si aplica. | Cambió un contrato compartido o aparecen efectos fuera del área. No crear un test que solo copie la implementación. |
| M de datos/tramo | Esquema y referencias del tramo + cierre de dependencias por IDs; generar solo lo afectado; muestras editoriales de §3; comprobar prefijos/IDs si toca datos publicados. | Cierre de nivel: métricas y control global del nivel una vez. |
| M de UI/estilos | Navegación real del flujo tocado, entrada/viewport pertinente; `npm run check:themes` al tocar estilos; `npm run build:ui` una vez en la revisión integrada. | Componentes compartidos, foco/IME, responsive o estado de perfil/red afectan varias vistas. |
| L de motor, almacenamiento o conexión | Pruebas de contrato y regresión del área: elegibilidad/evidencia, Session/backup, autorización/sync/offline según cambio. Benchmark solo si toca ruta de rendimiento/datos relevantes. | Integración entre esas áreas; entonces comprobar sus uniones, no todo el curso a cada commit. |
| C14 de release | Una preparación reproducible, todos los controles pertinentes sobre ese artefacto, build final, presupuesto/rendimiento, navegación integrada y una simulación F→N1 completa sin bloqueos ni escucha obligatoria omitida. | Si un fallo obliga a cambiar entradas, repetir controles afectados; la pasada final debe corresponder al artefacto entregado. |

No ejecutar simultáneamente builds/generadores sobre el mismo checkout o manifiesto. Mientras C01 simplifica el pipeline, conservar los comandos existentes y reconocer su alcance real: `validate-content-batches --domain` actualmente carga todo; `build:ui` también valida contenido y medios. No encadenar además manualmente cada control que ya ejecuta el build. Tras C01, documentar comandos nuevos efectivos en la ficha; este plan no afirma que ya existan.

C01 excluye `output/**`, copias de workspaces y derivados de Vitest **sin quitar pruebas originales**. El validador focal lee/valida el dominio y las referencias necesarias desde un índice; JSON ilegible nunca desaparece del inventario ni permite un “todo correcto”. Un chequeo integral sigue detectando corrupción fuera del ámbito focal. La optimización de cargas conserva el orden generar → validar → compilar y no usa caché obsoleta como evidencia.

Una comprobación pasada se reutiliza si sus fuentes, contratos, derivados, entorno relevante y condiciones no cambiaron. Registrar comando, exit, fecha, SHA, ámbito y cuando haga falta hash de entradas/artefactos. Un commit solo documental no invalida UI ni perf. No reejecutar para obtener otra medición verde; un fallo de performance requiere causa, entorno y comparación. El benchmark de 1.400 lecciones no puede fallar solo porque el catálogo real supera 1.400 ni truncarlo para aprobar: separar fixture contractual de medición real.

## 3. Muestras y defectos

- **Validación mecánica:** todas las filas afectadas, IDs/referencias/prerrequisitos, fuentes, medios exigibles y reglas de respuesta. Una muestra no reemplaza validación estructural completa del tramo.
- **Tramo nuevo:** muestra reproducible de 24 casos: 8 léxicos, 8 gramaticales, 4 de lectura/producción y 4 de escucha. Si hay menos casos en una familia, revisar todos y redistribuir a otra; no inventar 24 casos distintos. Repartir por dominio, modalidad y forma de ejercicio; incluir la primera aplicación útil desbloqueada.
- **Cierre de nivel:** una muestra independiente de 70 casos estratificados, incluidos casos fuera de la muestra usada para corregir. Si el conjunto tiene menos de 70, revisar todos. Conservar semilla/IDs y criterios, no cambiar la muestra para ocultar fallos. F/N5 se revisan juntos; N4, N3, N2 y N1 por separado.
- **Aceptación editorial:** cero fallos graves en la muestra. Grave: enseña una lectura/sentido/estructura incorrecta, rechaza respuesta válida prevista, filtra la respuesta al medir recuperación, exige algo no presentado o inventa evidencia/cobertura. Un fallo obliga a identificar y corregir la familia en todo el ámbito afectado, no solo la frase seleccionada.
- **Regresión:** conservar casos conocidos como pruebas de la regla común cuando sean relevantes; no mantener cientos de tests por palabra. Tras corregir, repetir casos fallidos y una muestra no vista de la familia afectada, no reauditar áreas inmutables.
- **Severidad de producto:** P0 = pérdida de datos/acceso indebido; P1 = bloqueo de flujo esencial, fallo grave de enseñanza o requisito A incumplido; P2 = defecto menor con alternativa razonable que no incumple A. C14 exige cero P0/P1. No rebajar severidad para cerrar.

Máximo dos rondas del mismo enfoque. Si sigue fallando, Sol toma la causa concreta y cambia la implementación/contrato responsable dentro de la misma entrega. No se decreta aceptación por agotar rondas, ni se lanza otra auditoría general. El nuevo diagnóstico declara qué evidencia anterior sigue válida.

Para AU-03a/03b/03c, AU-04a/b, AU-05a/b y A1, consultar el hallazgo específico y la respuesta previa. Ya hay reauditorías R1–R8: no repetirlas enteras. Un dictamen “incompleto” por interrupción o timeout conserva sus pruebas realizadas y solo deja pendiente el tramo no ejecutado.

## 4. Matriz de comprobación de producto

| Contrato | Casos que deben existir al cerrar; ejecutar cuando su área cambia |
|---|---|
| Selección/grafo | Prerrequisito por modalidad, proveedor alternativo, ciclo real, primera aplicación disponible, consulta sin intentos, desempate por política y unidad ya completada. Reutilizar censo 53.250 vínculos/0 violaciones mientras sus entradas no cambien. |
| Evaluación/memoria | Respuesta válida/rechazada, pistas/corrección, modelo oculto, tarea abierta no calificada, audio no reproducido/completo, replay, vencimientos con reloj controlado y reconstrucción tras sincronizar. |
| Datos | Session v1/prefijos, importación dos veces, backup/restauración, corrupción/rescate, cinco perfiles y límite, dos pestañas CAS; 20k intentos con identidad estable. |
| Privacidad | No login, token inválido/expirado/audiencia incorrecta, identidad permitida/revocada, sexta cuenta, ID ajeno, medio/ruta alternativa, caché después de cambio de cuenta. |
| Red/sync | Offline antes/después de enviar, respuesta perdida tras commit remoto, doble envío, dos clientes offline, conflicto de ID/payload, orden/reloj, recarga con outbox pendiente, login caducado, actualizaciones de curso y paginación. |
| UI | Las seis vistas; 320/390/768/1024/1440 px según formato; ambas orientaciones de tableta; zoom 200 % y reflow a 400 % en escritorio, contenido/acciones accesibles. Chromium/Firefox/WebKit reales en automatización; registrar versión y límites. |
| Entrada | Tab/Shift+Tab/Enter/Escape, foco tras feedback/reanudación, composición IME, romaji/kana/lectura latina, pegar/editar/vacío, mouse y tacto; teclado virtual/físico cuando haya dispositivo. No afirmar prueba física con eventos sintéticos. |
| Medios/carga | Integridad/hash, refs/transcripciones, reproducción natural del clip y ocultación del modelo; denominadores completos, portadas semánticas distintas, lazy-load y presupuesto real. |

Los fallos de infraestructura se reportan con error literal. En navegador T3: consultar estado/abrir preview; dos fallos del mismo paso permiten fallback según herramientas disponibles. No gastar rondas de producto en un preview roto. Si falta un navegador, instalar/usar el entorno autorizado y documentar dependencia; no declarar “compatible” solo porque no se ejecutó.

## 5. Orquestación, integración y progreso

Un coordinador Sol 6.1; máximo dos hijos Luna activos, sin nietos. Orden expresa del usuario 2026-10-24: las nuevas tareas hijas usan `gpt-6-luna` con `target.options={reasoningEffort:"max",serviceTier:"default"}`, comprobadas en la respuesta real. Conservar el trabajo de hijos iniciados antes, sin reiniciarlos para cambiar esfuerzo. Sol mantiene high/default y resuelve integraciones/contratos y bloqueos críticos. Tareas cortas/dependientes se resuelven en el coordinador.

Cada prompt hijo es autosuficiente: ID, objetivo, base SHA, archivos propios, contexto mínimo, invariantes, comando de aceptación, salida esperada y prohibiciones específicas. Avisar que comparte proyecto con otros y no debe revertir sus cambios. El hijo devuelve commit, paths, resultado/exit, evidencias y límites. No modifica estado/planes/catálogos globales si no se le asignaron.

Para implementación paralela: commit de entradas antes de delegar, `delegate_task` con `isolation:"worktree"`, modelo/opciones explícitos. T3 enlaza el workspace; no pedir que lo creen con shell. El proyecto no tenía script de setup el 2026-10-23: C01 debe preparar dependencias y derivados necesarios de forma reproducible. Audio ignorado por Git no aparece por arte de magia en el worktree: copiar solo los archivos requeridos verificando manifest/hash o generar en destino. No compartir carpetas de salida mutables entre hijos.

Sol es único dueño de integración, archivos generados globales, lockfile y docs centrales salvo cesión explícita. Integrar paths propios, resolver conflictos preservando cambios ajenos, generar derivados una vez. Revisar alcance antes de cherry-pick: los candidatos heredados contienen docs antiguas y requieren integración selectiva.

Guardar taskId/modelo/base/owner/evidencia en la cola. Esperar notificación de finalización, sin monitores ni sondeos periódicos. Consultar `task_status` cuando el resultado sea necesario o el estado dudoso. Una revisión nueva usa `delegate_task` y clientRequestId nuevo con hallazgos/respuestas previas; no reutilizar childThreadId. `parent_not_active`: revisar estado real y comunicar el bloqueo, no repetir a ciegas. `t3_thread_launch` solo para conversaciones superiores pedidas expresamente; el coordinador ya es una.

El objetivo nativo permanece único: primero `get_goal`; crear solo si no existe uno activo para este encargo; no declarar completo por agotar turno, contexto o presupuesto. Ante dependencia externa, avanzar lo independiente y aplicar las reglas reales de bloqueo del proveedor. No crear cron, watcher ni goals por tramo. Al terminar cada pieza, commit; en cada actualización, producto cambiado + evidencia pertinente + siguiente ID, sin recontar todo el historial.

## 6. Documentación que se actualiza

- Cola JSON: estado de entrega/tramo, dueño, taskId, commit y evidencia. Estados `pending`, `in_progress`, `blocked`, `done`; bloqueo con motivo y acción externa, nunca un falso `done`.
- Ficha existente: contrato/archivos/evidencia/límites de la capacidad modificada. No ficha nueva por typo ni reporte ceremonial por tarea S.
- Estado actual: siguiente acción y enlaces; conservarlo breve, sin copiar tablas de auditoría.
- Historial: una línea por entrega/tramo cerrado, con enlace. Los conteos proceden de script y llevan fecha/alcance.

C16 usa estos registros y una evidencia final por A01–A15. No crea “plan final 2”, no vuelve a abrir decisiones cerradas y no agrega funciones opcionales al goal.

## Preferencias e invariantes vigentes

## Preferencias y alcance

- Responder en español. No usar skills de UI.
- Gasto cero (petición expresa 2026-10-23): usar Workers/D1 y Zero Trust Free;
  no activar servicios con excesos facturables, aunque tengan cuota gratuita.
  R2 se retiró y su renovación quedó cancelada. Una alerta de US$0,01 no es
  un tope duro. No reactivar R2 ni subir de plan sin nueva orden expresa que
  modifique esta restricción; conservar privacidad y detenerse al agotar cuotas.
- App privada de japonés para hasta cinco personas, accesible desde PC, tableta
  y móvil, con progreso sincronizado y recuperación ante cortes de red.
  Teclado, mouse y tacto son vías completas según dispositivo.
- Priorizar respuestas escritas. No usar opción múltiple como evidencia principal.
- Diseño TDAH y carga cognitiva mínima en estudio: mantener un único foco cognitivo por pantalla (máximo 3 jerarquías tipográficas visibles), sin volcar múltiples variantes, leyendas de colores ni tablas comparativas simultáneas. Presentar conectores y piezas nuevas de uno en uno: primero símbolo aislado en grande (qué es y cómo suena) y después sus ejemplos exclusivos. Mostrar lecturas fonéticas y romaji limpias sin barras `/.../` ni marcas crudas.
- No producir todo el contenido multimedia antes de validar el flujo completo.
- Una portada vectorial visualmente distinta por unidad y subunidad didáctica
  real (ampliación expresa del usuario, 2026-10-15); ninguna comparte una imagen
  por defecto con su padre, hermana u otra unidad. No
  reutilizar/recolorear la misma como si fuera nueva. Cada portada debe mostrar
  contenido real de su unidad/subunidad: kana, referentes léxicos o situaciones
  efectivamente enseñadas; no basta con decoración distinta. Registrar la relación
  por IDs y revisar ambigüedades. Definir primero el contenido y después seleccionar
  la imagen: explicar qué representa y dónde se enseña. Si no hay un recurso
  adecuado, declarar la portada pendiente; no asignar una imagen de relleno.
  Ocultar modelos/portadas durante la recuperación.
  Referenciar recursos por ID
  con fuente, licencia y revisión; no equiparar capítulo editorial con unidad.
- No crear una goal ni otro chat sin petición explícita del usuario. Para el
  encargo de cierre del 2026-10-23, el usuario sí pidió un nuevo coordinador Sol
  6.1, un único goal y tareas hijas Luna. Esa autorización no crea goals por tramo
  ni se extiende a proyectos futuros.
- No confundir capítulo del índice con bloque didáctico, lección lista o dominio.
- Ofrecer usos reales en cuanto sus requisitos por modalidad estén disponibles;
  no esperar a cerrar capítulos. Priorizar utilidad y frecuencia documentadas.
- No mostrar minutos estimados ni cuenta regresiva. La velocidad solo puede subir una calificación (Good → Easy), nunca bajarla ni mostrarse. Decisión de Christian, 2026-11-07.
- Voz fija definitiva del curso (decisión expresa de Christian, 2026-11-13 — no cambiar): **VOICEVOX `九州そら` (Kyushu Sora · Normal, `speaker_id=16`) — Perfil Estudio Cálida**: `speed_scale=1.05`, `pitch_scale=0.0`, `intonation_scale=0.95` (mora única) / `1.08` (palabras/oraciones), `pre_phoneme_length=0.10`, `post_phoneme_length=0.14`, moras únicas con `consonant_length>=0.048s` y `vowel_length>=0.175s`, `kana-ha`/`kana-he` forzados a `'h'`, filtro `highpass=75Hz + EQ +1.2dB@280Hz + EQ -1.5dB@6.8kHz + soxr 48kHz`, fade 6ms/20ms y normalizado a `-3.0 dBFS` en `public/audio/` (`scripts/rebuild-audio-from-scratch.py`).
- No presentar cantidades/listas editoriales de kanji como requisitos oficiales
  JLPT; contar cobertura real deduplicada y registrar fuentes.

## Invariantes

- Separar lectura, escucha, entrada por teclado, escritura manual y habla.
- Pistas y correcciones no cuentan como recuperación independiente.
- Registrar intentos y fechas reales; no inventar confianza, dominio o repasos.
- Cada recurso necesita ID estable, procedencia, licencia y estado de revisión.
- Audio generado no equivale a pronunciación revisada.
- Colores semánticos centralizados y temas descubiertos desde archivos.
- Atajos compatibles con IME japonés; foco visible y controles accesibles.
- Verificar los cambios con comandos relevantes y navegación real antes de
  declararlos completos. Documentar errores y limitaciones pendientes.

## Fuente única, sin hardcoding y documentación obligatoria

- No incrustar colores, contenido curricular, respuestas, medios, umbrales de
  aprendizaje o preferencias dentro de vistas/controladores ni duplicarlos.
  Cada dato editable pertenece a su catálogo, contrato o configuración dueña;
  las funciones y vistas lo consumen. No añadir excepciones por palabra, pregunta
  o unidad en un evaluador para resolver un caso particular.
- Paletas solo en `src/themes/*.json`; esquema/default base en
  `src/theme-contract.json`. Cargar/aplicar mediante `src/theme.ts`; adaptar
  Tabler mediante `prototipo-ui/theme-bridge.css`. Portadas declaran `coverTone`,
  nunca un color. Opciones de tema descubiertas desde archivos, sin listas de
  claro/oscuro en componentes. Preferencias de esta UI en `ui-settings.json`.
- Antes de modificar, consultar [guía de modificaciones](docs/desarrollo/guia-de-modificaciones.md)
  y la ficha de funcionalidad. Para cada cambio registrar finalidad, contrato,
  reglas/fuentes, entradas/salidas, archivos/funciones/consumidores, pasos para
  modificarlo, efecto en datos anteriores, comprobaciones y límites. Actualizar
  la ficha existente; no copiar toda la documentación por chat.
- Constantes de protocolo, IDs estables, algoritmos y geometría CSS deben tener
  una fuente responsable. No crear preferencias o capas por cada literal.
  Cualquier deuda fija de muestras debe figurar explícitamente en la
  [auditoría](docs/desarrollo/auditoria-hardcoding.md); no integrarla como motor
  o contenido real de la app final.
- Ejecutar `npm run check:themes` al tocar estilos/temas y `npm run build:ui`
  para compilar la UI elegida con la guardia incluida. El control cubre autoría
  de `src/` y `prototipo-ui/`; vendor, derivados y arte original conservan sus
  exclusiones documentadas. No afirmar «todo sin hardcoding» por pasar un regex.

<!-- END CONTINUAR AUTO -->

## Dónde continuar en el código

| Responsabilidad | Entrada responsable |
|---|---|
| App elegida y seis pantallas | `src/main.tsx` monta `prototipo-ui/`. Los orígenes 5173/5174 mantienen datos locales separados. `src/App.tsx` conserva el piloto anterior. |
| Curso, grafo, requisitos y selección | `src/course/`, en particular `catalog.ts`, `eligibility.ts`, `selection-policy.json`, `teaching.ts`, `session.ts`, `evidence.ts`. Reutilizar índices; no reconstruir el motor por bloque. |
| Contenido nuevo | Tablas `src/content/lexicon/`, `grammar/`, `texts/`; generador `scripts/build-content-batches.mjs` y validador `scripts/validate-content-batches.mjs`. Derivados globales bajo un solo integrador. |
| Memoria y repaso | `src/course/reviews.ts`, `review-policy.json` y adaptador existente. C03 fijó `ts-fsrs` 5.4.2/modelo FSRS 6; no volver a elegir scheduler por cambiar de modelo. |
| Guardado, perfiles y sync | `src/learning/profile-*`, `sync-client.ts`, `sync-events.ts`, `sync-policy.json`, `offline-cache.ts`; UI en `prototipo-ui/use-profile-session.ts`. |
| API privada y datos remotos | `worker/index.ts`, `auth.ts`, `events.ts`, `protocol.json`, `access-policy.json`; migraciones `worker/migrations/`; despliegue `wrangler.jsonc`. |
| Temario y rastreo | `temario-oficial-japones.md`, volúmenes `temario-01-*` a `temario-05-*`, índices generados y `src/content/curriculum-disposition.json`. Buscar el ID necesario. |
| Contratos por capacidad | `docs/funcionalidades/README.md` permite ir directamente a la ficha del cambio. Abrir solo esa ficha y los archivos afectados cuando se vaya a editar. |

## Preparación ya realizada y precauciones de relevo

**Corte de infraestructura: 2026-10-24; preparación, no aceptación remota.**
GitHub privado `git@github.com:swayinx/shirube.git` tiene SSH preparado; la falta
de sesión de `gh` no implica que falle Git por SSH. Cloudflare tiene Worker
`shirube`, URL `https://shirube.swayinx.workers.dev`, D1 `shirube-db` y Access
con OTP/lista privada configurados. En este corte la URL sirve un Worker temporal
503; C15 deberá sustituirlo y acreditar el producto. Configuración vigente e
identidades autorizadas están en `wrangler.jsonc` y `worker/access-policy.json`.
No repetir el alta de infraestructura ni pedir datos ya configurados.

Wrangler OAuth y el panel autenticado están preparados; comprobar su vigencia
solo al necesitarlos. No copiar secretos a este archivo ni pedirlos en texto.
R2 se retiró y se canceló su renovación; no reactivarlo. El proyecto anterior
`nihongo-app`/`nihongo-db` ya se retiró con respaldo en
`/home/chris/Backups/cloudflare/nihongo-20261023`; no repetir esa operación.
VOICEVOX 0.26.0 se instaló localmente; comprobar disponibilidad en
`127.0.0.1:50021` antes de generar audio. TTS no significa pronunciación revisada.

La recuperación tras el límite de uso se conserva en
`output/verification/usage-limited-20261024/state.json`. Los candidatos de sync,
oportunidades compactas y motivos auditivos se integraron después: prevalecen
los commits/estados del bloque automático, no las instrucciones antiguas de
resolver C05 de nuevo. El mapa F08–F10 ya identifica 19 IDs (7/6/6) y separación
entre recepción y articulación; está en
`/home/chris/.t3/worktrees/shirube/t3-d2299d6c/output/verification/c07-f08f10-map-20261024/README.md`.
Las fuentes F08/F09 asignadas a hijos no se duplican. Conservar cambios ajenos,
incluidos los ocho informes históricos no seguidos bajo `docs/plan-maestro/`.
Inspeccionar `git status --short` antes de integrar; nunca usar `git add .`.

## Última medición de inventario (no porcentaje global de producto)

Medición del 2026-11-14: `node scripts/metrics.mjs` + `node scripts/check-global-course.mjs`. Reutilizada desde fuentes del cierre de Fundamentos (`F.01–F.20` al 100 %), sin ejecutar métricas en el hook.

| Magnitud | Inventario medido / mínimo final | Proporción |
|---|---:|---:|
| Subtemas Fundamentos (`F.01–F.20`) | 138 / 138 `implemented-in-demo` | 100,0 % |
| Lemas únicos globales | 1.738 / 9.000 | 19,3 % |
| Patrones | 295 / 630 | 46,8 % |
| Pasajes de lectura | 56 / 228 | 24,6 % |
| Audio VOICEVOX (`public/audio/`) | 454 WAV únicos (48 kHz, `-3.0 dBFS`) | F completo (22 nuevos `sin revisar`) |
| Lecciones N2 y N1 | 0 en ambos niveles | Sin producción en ese corte |

440 lecciones curriculares y 105 repasos inventariados (`64` pasos `ready` en Fundamentos, `4.015` ítems en catálogo). No sumar lemas por nivel para fingir únicos globales. Al cerrar un
nivel, el coordinador reemplaza esta medición con el resultado fechado del
script; si cambió contenido entretanto, se conserva la fecha y no se vende como
un contador en vivo. La proporción de entregas de arriba sí se recalcula desde
la cola en cada cambio registrado. Ninguna cifra permite garantizar terminar
todo F–N1 dentro de una cuota del proveedor no conocida.

## Mantener este relevo sin depender de un chat

1. Cualquier coordinador registra cada pieza en
   `docs/plan-maestro/ejecucion-cierre.json`: `status`, `progress`, `nextAction`,
   `blocker`, commits y evidencia. Los hijos devuelven resultados al coordinador;
   no pisan la cola ni los derivados globales. Actualizar también las fichas
   afectadas, estado breve e historial según las reglas de arriba.
2. El hook `.githooks/pre-commit` ejecuta
   `node scripts/update-continuation.mjs --staged` y añade **solo este derivado**
   al commit. Lee las fuentes del índice, no cambios de otro trabajo sin preparar.
   Si hay edición manual pendiente de este MD, la preserva y pide prepararla.
   Sin cambios de fuentes no cambia fecha/contenido ni crea ruido.
3. En un clon nuevo, ejecutar `node scripts/update-continuation.mjs --install`
   una vez; `npm run setup:worktree` también lo instala. Conserva y avisa ante
   hooks ajenos en vez de sustituirlos. Git no transporta su configuración local.
   Para refrescar antes de un commit: `node scripts/update-continuation.mjs`.
   Para comprobar vigencia sin escribir: añadir `--check`.

Las fuentes únicas siguen siendo el plan C00–C16/A01–A15 y la cola; este archivo
las reúne para lectura. Un cambio de modelo no abre otra planificación ni
repite comprobaciones con entradas intactas. El final es C16 con sus criterios
cumplidos: cerrar el goal de esta versión y detener la producción.
