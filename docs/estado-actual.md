# Shirube — estado vigente

**Fundamentos (`F.01`–`F.20`) completado al 100 % — 2026-11-14.** Cobertura íntegra verificada de los 20/20 capítulos y 138/138 subtemas de Fundamentos (`implemented-in-demo` en `src/content/curriculum-disposition.json`), con 64 lecciones `ready`, 64/64 portadas únicas de lección + 10/10 portadas de unidad, y 454 archivos WAV locales (`public/audio/*.wav`) generados con **VOICEVOX `九州そら` (Normal · `speaker_id=16`, 48 kHz, `-3.0 dBFS`)** (incluidos los 22 nuevos activos `F.15`–`F.20` en estado `sin revisar`). La entrega `C07` permanece abierta (`in_progress`) para completar y revisar `N5`.

Histórico del punto de parada anterior (2026-10-24): HEAD previo `d997f28eeb1f` y checkpoint en [checkpoint](../output/verification/stop-20261024/state.json).

**Actualización técnica — 2026-12-20 (`a0fdf91`, `e03fa3f`, `babdfbc`, `c6a4f51`, `854c4c2`):**
- **Sharding real por nivel (`babdfbc`)**: `scripts/build-stage-shards.mjs` y `src/course/stage-loader.ts` particionan catálogo, léxico promovido, respuestas aceptadas, manifiesto de audio, corpus de frecuencias (`shard-frequency-corpus`, `35.23 KiB gz`) y simulacros JLPT (`shard-jlpt-n5..n1`) bajo demanda con caché en memoria y limpieza en `.catch()`. Arranque inicial `index` **`69.18 KiB gz`** (`<= 120 KiB`), arranque completo Fundamentos (`entry + stage-index + shards Fundamentos`) **`190.81 KiB gz`** (`<= 250 KiB`, frente a `~1,669.9 kB gz` monolíticos previos) y 20 shards N5–N1 diferidos (`1,375.14 KiB gz`). Replay `5.000` eventos: `36.98 ms` mediana (`<= 50 ms`); incremental `applyStudyEventToState`: `0.085 ms` avg / `0.117 ms` p95 (`<= 1 ms`).
- **Pedagogía y escritura (`c6a4f51`)**: diagnóstico genérico 100 % dirigido por datos para confusiones de conectores/partículas en `src/learning/grammar-contrast-diagnosis.ts` (conectado a `StudyStageScreen.tsx`), causas concretas de rechazo guiado (`too_short`, `wrong_direction`, `wrong_position`, `shape_mismatch`) en `src/learning/stroke-matcher.ts` y marcador de punto de inicio en `src/ui/ManualWritingCanvas.tsx` con tokens de tema (`demo`/`guided` excluidos de FSRS).
- **Resiliencia offline y CI (`854c4c2`)**: `src/learning/study-sync.ts`, `OneThingShell.tsx` y `TopContextBar.tsx` preservan eventos en IndexedDB v3 ante cortes de red (`TypeError`) o expiración de sesión Access (`401`/`403`/HTML), encolan reintentos automáticos en `window.addEventListener('online', ...)` e incluyen indicador discreto fuera de la pantalla de estudio (`src/learning/study-sync.test.ts`). `.github/workflows/deploy.yml` actualizado a Node 24 (`actions/checkout@v7`, `actions/setup-node@v7`, `FORCE_JAVASCRIPT_ACTIONS_TO_NODE24=true`).
- **QA real en navegador (`http://localhost:3000`, 2026-12-20)**: 0 errores de consola, 0 peticiones fallidas, 0 shards `N4`–`N1` descargados al entrar en Fundamentos, diagnóstico de confusión F12 (`を` respondido con `"tema"`) y rechazo `"Dirección invertida: sigue el punto de inicio."` con marcador `[data-stroke-start-marker]` verificados en vivo.

**Actualizado:** 2026-12-20. **Situación actual:** C00–C06 cerradas localmente; C07 completó la etapa Fundamentos (`F.01–F.20` al 100 %) como mapa de referencia para `N5–N1` y continúa con `N5` (inventario accionable en [reporte-cierre-c07.md](completitud/reporte-cierre-c07.md)). Despliegue automático activo en `https://shirube.swayinx.workers.dev` (Workers + D1 + Access Free, sin R2). El usuario confirmó acceso privado para hasta cinco personas, PC/tableta/móvil, progreso sincronizado y recuperación ante cortes de red.

**Autoridad:** [plan único C00–C16 y criterios A01–A15](plan-maestro/plan-final-curso-completo.md). **Estado de entregas:** [ejecucion-cierre.json](plan-maestro/ejecucion-cierre.json). **Pruebas/delegación:** [reglas proporcionales](plan-maestro/reglas-de-ejecucion.md). El orden antiguo G0–G8 y sus aprobaciones se sustituyen; sus defectos/resultados permanecen como evidencia.

Entrada autosuficiente sin chats: [CONTINUAR.md](../CONTINUAR.md), actualizado al commit desde la cola.

## Siguiente acción

Coordinador vigente T3 `mcp:60aec804-14f3-46e0-9bf1-f7334b1adde9`, Sol 6.1 high/default. Goal nativo `01a16e3f-77f0-7751-ab57-ed7d12aaae8b`, comprobado `active` mediante `get_goal` el 2026-10-24, sin presupuesto añadido. El anterior `01a16bfa-6d7b-77a0-a671-f6dd314be3a3` conserva `usageLimited`, sin completar el curso; las cuotas del proveedor siguen aplicándose.

**Continuar C07 y C06. C00–C06 permanecen cerradas en su alcance local.** C02 cerró contratos/familias/compatibilidad; C03 selección/FSRS/escala; C04 AUTH/API D1/activos y preparación local. No repetir esas entregas. La URL `https://shirube.swayinx.workers.dev` ya sirve la app en producción con Workers + D1 + Access Free (sin R2) mediante deploy automático en `.github/workflows/deploy.yml`; C14/C15 conservan únicamente la aceptación integrada final.

C05 integra UI, caché privada, eventos, perfiles y sincronización con evidencia en dos navegadores/Worker D1 locales (`f73e0c5`). Reintentos corregidos en `8425ce1`: 32 pruebas focales/typecheck y revisión Luna max sin hallazgos; C05 cerrada localmente. C07 tiene variantes/contexto integrados; oportunidades compactas `d543ee6` y motivos auditivos `4152870` integrados con derivados, prefijos y build/navegación focales. F08/F09 ya están integradas draft; su mapa F08–F10 se conserva como referencia.

**Candidatos del relevo integrados por piezas:** reintentos C05 (`8425ce1`) y
compactas/motivos de audio C07, con pruebas y derivados. El checkpoint original
sigue en `output/verification/usage-limited-20261024/state.json`; los ocho
informes ajenos se preservan sin seguimiento. F08 corregida `d80be45` y F09 `06bc149` integradas draft mediante adaptador común;
35 clips F08 y 12 F09 comprobados,25 F09 planned (`e7c200d`, push). F10 integrado draft con ocho clips y cuatro planned; formato F08 corregido y abierta auditiva española validada sin puntuación. D13 integra60 lemas,122 clips y dos familias P1 corregidas; build/navegador/prefijos históricos pasan. C06 cerrada localmente: matriz responsive/entrada, zoom nativo200% y pegado real del motor pasan en Chromium/Firefox/WebKit, con límites físicos explícitos. Continúa C07:208 clips N5 completados; F10 tiene12 clips y la fuente ajusta contexto/modelo a la señal real. F09 mantiene22 planned.77 selecciones de portada y F01(6 lecciones/28 tareas/6 audios) están en raíz con derivados y controles focales; falta confirmar esta integración tras el último build/escucha F10. Hay17 portadas F/N5 pendientes y72 IDs F planned. El candidato humano144381 se preserva, pero contar moras no acredita ritmo: un hijo max conserva el objetivo acústico. Máximo dos hijos Luna max/default, sin nietos.

**Gasto cero:** Workers/D1 y Zero Trust Free, R2 retirado y renovación cancelada. Static Assets autenticados; conservar privacidad al agotar cuota. Alerta US$0,01 no es tope duro. [Contrato/evidencia](funcionalidades/acceso-y-sincronizacion.md#restricción-de-gasto-cero--2026-10-23).

Cloudflare, Access/OTP, D1 y GitHub privado/SSH están preparados y desplegados continuamente en `https://shirube.swayinx.workers.dev` mediante `.github/workflows/deploy.yml` (Node 24, Workers + D1 + Access Free, sin R2). API/sync/offline cuentan con pruebas unitarias de caída de red, expiración Access y reconexión idempotente. No repetir preparación ni pedir correos/credenciales ya disponibles. [Relevo de infraestructura](plan-maestro/relevo-preparacion-cloudflare.md).

## Base comprobada y límites

- Sobre `86c353d`: 411 lecciones curriculares +85 repasos (F75/N5142/N4134/N360), 1.678 lemas y 294 patrones; N2/N1 sin producción. Inventario ≠ cobertura pedagógica ni producto terminado.
- Ya existen tablas/generador, grafo/elegibilidad, UI elegida, Session v1, cinco perfiles locales y copias. Entrada canónica `src/main.tsx`; núcleo `src/course/`; perfiles `src/learning/profile-*`; UI `prototipo-ui/`. Los orígenes 5173/5174 guardan datos separados.
- Avance posterior: C00–C05 cerradas localmente con contratos, motor de repaso, AUTH/API, sync y evidencia registrada; despliegue automático activo en `https://shirube.swayinx.workers.dev` (Workers + D1 + Access Free, sin R2). Pendientes: contenido/medios C07–C13 y aceptación integrada C14. No confundir despliegue técnico operativo con curso completo terminado.
- [RITMO-01](plan-recursos-y-trabajo/README.md#diagnóstico-de-ritmo--ritmo-01-2026-10-23): Vitest duplicaba copias bajo output; validación por dominio recorría todo; pipeline repite cargas. Benchmark 20k: 166,9/150 ms en el diagnóstico, sin atribuirlo a regresión no demostrada.
- [Matriz histórica AU/AG](plan-maestro/auditoria-global-g0-g8.md): localizar hallazgos, sin reejecutar todo. AU-03a/b → C02; AU-03c → C00/C06; AU-04a/b → C07; AU-05a/b → C08; A1 N3 → C09. Ruta y paridad históricas pasan en su ámbito; no cierran el producto entero.

## Cómo continuar sin volver a empezar

Leer la entrada asignada de la cola, [guía de modificaciones](desarrollo/guia-de-modificaciones.md) y ficha pertinente del [mapa de funcionalidades](funcionalidades/README.md). Consultar los volúmenes/IDs necesarios, no todo el temario. Un dueño por archivo/derivado, máximo dos hijos, un commit por pieza cerrada. No abrir otro plan ni pedir de nuevo el alcance de conexión.

El [estado anterior detallado](historial/estado-2026-10-23.md) conserva el relevo histórico y las auditorías. Los ocho informes no seguidos preexistentes se preservan; no borrarlos ni agregarlos indiscriminadamente. El [historial](continuidad-y-orden.md) recibe una línea por cierre; este archivo se mantiene breve.

## Dependencia externa detectada temprano

C04: Cloudflare OAuth disponible; permitidos inicialmente
`capazape@unsa.edu.pe` y `krisrk10@gmail.com`, lista ampliable hasta cinco. Zero Trust Free ya está activado (equipo `wispy-disk-3d8d`); OAuth local consulta
Access pero crear OTP devolvió `auth.forbidden` (1010); el panel autenticado con
GitHub sí permitió comprobar OTP y crear app/política exacta con los dos correos.
D1 `shirube-db` vacío; R2 `shirube-audio` se creó y posteriormente se retiró
por la restricción de gasto cero, sin datos. [Configuración no secreta](../wrangler.jsonc) y
[evidencia/límites](funcionalidades/acceso-y-sincronizacion.md#preparación-de-cuenta--2026-10-23-americalima).
Workers y Zero Trust permanecen en Free. La afirmación anterior de ausencia de
planes de pago era imprecisa para R2: era pago por uso con franquicia gratuita;
su renovación ya está cancelada y no quedan buckets ni bindings R2.
El 2026-10-23, por petición del usuario, se retiraron
`nihongo-app` y `nihongo-db` tras exportar/validar restauración SQLite y guardar
Worker/configuración en `/home/chris/Backups/cloudflare/nihongo-20261023`.
El inventario posterior al retiro fue cero Workers/cero D1; ahora existe el D1
nuevo de Shirube (`shirube-db`) y el Worker de producción protegido por Access en
`https://shirube.swayinx.workers.dev` (deploy automático desde `main` vía
`.github/workflows/deploy.yml`, previews deshabilitados).

C01 cerrada: API focal con índice global de referencias y ciclos relacionados integrada
(`c4f286d`, `fdcc2d5`), incluido ciclo externo aguas arriba. El baseline con hashes (`ff7c082`) retira la reconstrucción del CLI;
focal exit 0, obsolescencia rechazada. Véase ficha/evidencia para el ámbito;
no se declara mejora de rendimiento de producto. C02/C03/C04 ya cerraron su alcance local; la preparación Cloudflare terminó. El nuevo coordinador continúa C05/C07 y las dependencias restantes.
