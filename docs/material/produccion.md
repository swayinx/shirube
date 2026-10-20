# Producción por dependencias y matriz de situaciones

La cobertura cualitativa y cuantitativa de las seis modalidades, las referencias
de palabras/kanji y los conteos actuales de material están centralizados en el
[plan cuantitativo F–N1](plan-cobertura-f-n1.md). Ese documento distingue norma,
estimación externa y decisión provisional de Shirube; esta matriz conserva el
flujo por lotes y puertas de producción.

2026-10-11. Propuesta de producción, sin implementación ni despliegue. Las bandas
son orientación editorial: una actividad accesible no espera a cerrar una banda.
T aporta contextos a todas ellas; no constituye un nivel adicional obligatorio.

Ampliación posterior: P1 tiene una implementación local de laboratorio, con UI
rechazada y puerta editorial aún abierta. Estado y encargos separados en
[../p1/estado-y-encargos.md](../p1/estado-y-encargos.md). No equivale a P1
aprobado ni a contenido disponible.

## Matriz de interacción

Cada celda selecciona funciones útiles, no fuerza todos los temas en cada banda.
Las muestras son `micro.F.*` y dos `dialogo.N*.01/02` por banda en `dialogos.json`.
Las situaciones sin diálogo modelo quedan planificadas: el encargo exige muestras,
no un diálogo redactado por celda. Audio de todas las muestras: pendiente.

| Banda | Núcleo y situaciones | Ampliación de registro/operación |
|---|---|---|
| F | Saludar, agradecer, llamar atención y pedir repetición en aula/entorno cercano. | Fórmulas como unidades; comprensión del propósito antes del análisis. No hablar infantilmente por ser principiante. |
| N5 | Presentarse y relaciones iniciales; pedidos de comida/compras; precio, cantidad, destino, ubicación; pedir un objeto en estudio/trabajo. | Cortés cotidiano y omisiones recuperables; reparación de dato y pregunta breve. Preferencias sin exigir argumento abstracto. |
| N4 | Reservas/servicios y transporte; planes y experiencias entre amigos; ausencia/permiso en estudio/trabajo; comparar opciones de comida/compra. | Alternar informal entre pares y cortés ante desconocidos; razón, alternativa y explicación. Negociar fecha concreta. |
| N3 | Malentendidos en relaciones; organización de tareas/estudio; incidencias comerciales/servicios; explicar instrucciones y opiniones cotidianas. | Confirmar intención/plazo, resumir acuerdo, rechazo indirecto, información oída y límites de la propia certeza. |
| N2 | Reclamación y solución condicionada; reuniones/estudio superior; noticias y opiniones; decisiones de consumo, movilidad y convivencia. | Desacuerdo con reserva, propuesta y contrapropuesta, discurso público y correo; distinguir razón de evidencia, honoríficos cuando la relación lo pide. |
| N1 | Negociar alcance/compromisos personales o profesionales; síntesis de fuentes en estudio/trabajo; implicaturas en relaciones; discusión social y crítica de medios. | Precisión, presupuestos y postura; reformular/editar entre cercano e institucional; no equiparar avanzado con formal permanente. |

Los campos temáticos de salud, ley o finanzas sirven para comprensión lingüística
general; no convertir escenarios en asesoramiento profesional ni exigir saber del
ámbito para aprender la lengua. Un glosario puede suministrar contenido no objetivo.

## Lotes y puerta de aceptación

| Lote | Depende de | Salida y aceptación concreta |
|---|---|---|
| P0 contratos/catálogo | Índice vigente | IDs y fuentes conservados; seis modalidades, estados, medios y evidencia definidos; auditoría total reproducible. Es este encargo. |
| P1 muestra de familias | P0 | Redactar y revisar un paquete kana, palabra/kanji, oración con variantes, escucha y lectura/síntesis; verificar ciclo explicación→guía→prueba→repaso en motor compartido. Antes de masa, probar variantes erróneas/ambiguas, IME, guardado y accesibilidad. |
| P2 arranque F/N5 + T útil | P1 y requisitos de cada actividad | Producir bloques pequeños kana/sonidos, fórmulas y usos inmediatos; no exigir F entero. Selección de palabras y lecturas revisada, audio correspondiente revisado y pruebas independientes. Publicar solo modalidades completas. |
| P3 autonomía N4 + T | Familias P1 y bases pertinentes de P2 | Narración, reservas, condicionales, mensajes; resolver dependencias finas por actividad, introducir novedad antes de prueba, variantes/registro aprobados y transferencia documentada. |
| P4 integración N3 + T | Bases pertinentes P3, sin candado de nivel | Reparación, instrucciones, colocaciones y resúmenes; rúbricas de fidelidad y atribución humana; audios de habla espontánea revisados antes de evaluar escucha. |
| P5 contraste N2 + T | Lectura/interacción pertinentes P4 | Noticias originales/licenciadas, argumentos, negociación y registro profesional; comprobar reservas, alcance y fuentes; no exigir entender toda terminología incidental. |
| P6 precisión N1 + T | Capacidades pertinentes P5 | Síntesis, postura, implicatura, edición y contextos personales; revisión humana de interpretaciones alternativas, referencias y naturalidad; estilo informal y formal. |
| P7 publicación compartida | Piloto local verificado y lotes autorizados | Exportación/restauración probadas; cuentas y aislamiento para hasta cinco personas; migración explícita local→Cloudflare y pruebas reales. No está implementado ni desplegado aquí. |

P3–P6 pueden intercalar aplicaciones accesibles y revisar bases sin repetir todo el
nivel. Cada lote se subdivide por familia, objetivos coherentes y recursos revisables,
no por duración. Un único bloque nuevo activo; aplicaciones/repasos pertinentes
pueden integrarse sin abrir de golpe todos los candidatos.

Puerta común de cada paquete: objetivos/condiciones observables, requisitos
obligatorios por modalidad sin ciclos y distintos del objetivo nuevo, textos y
sentidos aprobados, variantes válidas/negativas y ambiguas, recursos licenciados,
transcripción/alternativas, prueba de transferencia y repaso, revisión humana
identificada, validadores completos y recorrido real por teclado/mouse en la app.
Ayudas/correcciones no suman recuperación independiente. Ninguna carencia esencial
puede desaparecer bajo un promedio. Lo que falta se conserva como planificado o
borrador, no disponible. No hace falta solicitar cada sublote al usuario dentro
del alcance autorizado; la autoría masiva y la implementación son otro encargo.

## Datos locales y migración

Usar IDs estables de contenido/objetivo/medio, `revision` y `schemaVersion` tanto
localmente como en backend. Perfil local explícito, eventos con UUID y UTC real;
estado derivado reconstruible. No inventar progreso al importar un catálogo.
Exportación contiene versión, eventos, referencias de revisión, zona IANA y
manifiesto/hashes. Importar dos veces debe ser idempotente por eventId, conservar
originales y marcar referencias huérfanas; nunca fusionar dos personas por nombre.
Cambios de objetivo crean sucesión explícita, no traslado silencioso de evidencia.

Destino propuesto ya documentado: frontend estático/Worker, D1 metadatos e intentos,
R2 medios si se necesita. No se crean cuentas automáticamente por usar D1. El
servidor deriva identidad de sesión válida y vincula importación con aprobación
del propietario autenticado. Separar medios públicos de respuestas/audio privados.
Probar orden de eventos, reloj dudoso, aislamiento, conflictos, rollback y respaldo
antes de anunciar sincronización. Los datos locales no aparecen solos en nube.
No se elige proveedor de autenticación, se implementa infraestructura ni se revisan
cuotas en este encargo. Consultar condiciones vigentes en la fase de despliegue.
