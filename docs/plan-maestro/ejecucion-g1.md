# Ejecución G1 — plan de trabajo

**Fecha:** 2026-10-20. **Clase:** L. **Estado:** G1.1 cerrada; G1.2 pendiente y sin iniciar. G0 habilitó este trabajo tras comprobar en preview `Inicio → Tu recorrido → Inicio`, sin errores de consola.

## G1.1 — Motor de escala y perfil

1. **G1-A:** generar shards completos `F`, `N5`, `N4`, `N3`, `N2`, `N1` para catálogo, enseñanza, medios y requisitos de unidad. Resolverlos sincrónicamente antes de `bootstrap()`/`decodeSession()`, incluidos consumidores Node; conservar todas las posiciones de `lessons[]` y las APIs públicas síncronas.
2. **G1-B:** añadir/reutilizar mapas por ID en catálogo, ruta, Inicio, elegibilidad, repasos, evidencia y sesión. Medir el fixture de 10.000 ítems, 1.400 lecciones y 20.000 intentos.
3. **G1-C:** ajustar contratos/límites de sesión y backup; ampliar `check:profiles` para guardar, exportar/restaurar en IndexedDB con 20.000 intentos y comparar el perfil previo a G1 byte por byte antes/después. No cambiar Session v1 ni truncar datos.
4. **G1-F:** definir en `review-policy.json` el tope editable de `dailyQueue` (25 por defecto); preservar las cuatro colas existentes y desempatar exposiciones sin fecha por orden curricular. `check:reviews` y `check:review-session` ejercitan 20.000 eventos.

**Salida G1.1 — evidencia:** shards ≤150 KiB c/u (máx. 149.043 B) y F–N1+manifiesto 221.407 B gzip; catálogo 1.011 ítems/2.549 objetivos/288 lecciones. La fixture 10k/1.400/20k midió ruta+Inicio+repaso **146,2 ms**; perfiles y backup conservaron los 20.000 intentos. El perfil previo, 376 B/0 intentos, mantuvo exactamente el SHA-256 `400da374e1b8abec359e3125b523f4b227e3083a79354395a933c81410282495` tras cargar el build. `npm run build` pasa; entrada **69.144/204.800 B gzip**. Se actualizaron las fichas PERF-01 y DAT-01. Session v1, 288 posiciones históricas y APIs síncronas se mantienen. G1.2 no comenzó.

## G1.2 — Contratos de contenido, medios y UI (fuera de este encargo)

Después de cerrar G1.1: G1-J validador/métricas multinivel; G1-D tabla y reproducción de textos; G1-E autoevaluación `open-response`; G1-H audio escalable; G1-I pool léxico (clase M); G1-G recorrido plegable por nivel. Para cada capacidad, verificar su criterio del plan maestro, actualizar las fichas existentes aplicables y cerrar con `build:ui`/`npm run build` y navegación cuando corresponda. No iniciar ni implementar G1.2 durante esta ejecución.
