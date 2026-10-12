# Estado y auditoría de alcance de la goal UX local

2026-10-11, America/Lima. **Objetivo completo no conseguido. Dependencia de
valoración visual revalidada; corresponde marcar la goal bloqueada al cerrar
este turno.** El objetivo y todos sus pendientes se conservan.

## Auditoría de bloqueo

- Primer turno: propuestas A/B presentadas, pregunta de valoración enviada;
  pendiente explícito antes de extender. Hubo progreso de integración/verificación.
- Segunda continuación: la misma valoración seguía pendiente; se cerró trabajo
  independiente real (carga del temario), commit `805fcae`.
- Tercera comprobación, este turno: Git limpio, sin cambios nuevos en el informe,
  sin respuesta A/B ni cambios solicitados en los mensajes recibidos. Localhost
  5173 responde HTTP 200. No hay trabajo auxiliar ni proceso de investigación en
  curso al que esperar; el servidor de vista previa no constituye avance del diseño.

Clasificación del turno anterior: **progreso**. Clasificación de este turno:
**sin progreso de implementación; bloqueo revalidado**. No se llama progreso a
actualizar este registro. La misma dependencia se ha repetido en tres turnos y
las correcciones independientes conocidas ya están verificadas.

Falta la valoración que pidió expresamente el usuario: «Presenta un resultado
concreto en localhost para valoración visual antes de extenderlo a todas las
pantallas» y «No declares aprobación por silencio». Continuaciones automáticas
no aportan esa valoración. No es una restricción de una skill ni un rechazo de
aprobación automática. El próximo acabado necesita elegir A/B o recibir cambios.

## Requisitos frente a evidencia actual

| Requisito del encargo | Evidencia autoritativa | Estado / siguiente acción |
|---|---|---|
| Trabajar en Shirube, leer continuidad y reutilizar investigación/catálogos | `AGENTS.md`, continuidad, documentos de proceso/P1, historial Git; no extracción nueva | Hecho para este tramo. Mantener esas fuentes. |
| Goal explícita, un escritor, Luna solo informe, sin otros chats/modelos/skills UI | Goal solicitada explícitamente; `informe-luna.md`; cambios integrados por el principal | Organización respetada; no crear auxiliares nuevos. |
| Historial recuperable antes de cambios amplios, sin publicación | `144e6ad` baseline; `b09862b` propuesta; `c4d3559` integración/auditoría; `fd480c9` artefactos | Git local establecido. Preservar esos puntos. |
| Mapa de navegación, 15 recorridos, vacíos y fallos; tres planos editorial/material/evidencia | `mapa-y-criterios.md`, eventos y estados del contenido | Documento entregado y comunicado expresamente. Algunas superficies aún son piloto. |
| Leer informe inicial y verificar referencias decisivas directamente | Informe Luna; comparación, fuentes/capturas Bunpro/WaniKani en `propuesta-y-decisiones.md` | Hecho; no reabrir búsqueda general. |
| Alternativas y propuesta navegable con japonés, entrada, audio, ayuda, feedback y error | Start/App/proposal.css; capturas; scripts de navegador | A/B representativas en localhost. No aprobadas. |
| Tipografía/jerarquía/densidad/espaciado/temas/foco/estrecho | Decisiones; Noto CJK/fallback; temas JSON; capturas 1280/390/320; comprobaciones de foco | Decisiones iniciales y verificación acotada. Furigana renderizado y zoom nativo no comprobados; no atribuirles aceptación. |
| Mostrar resultado antes de extenderlo y obtener valoración explícita | URLs A/B presentadas; pregunta de valoración enviada; no respuesta A/B recibida en los mensajes actuales | **Pendiente necesario.** El siguiente acabado de Curso/Repasos/Aprendizaje/Datos depende de esa valoración. No interpretar una continuación automática como aprobación. |
| Reutilizar cinco familias y conectar explicación→guía→respuesta→feedback→evidencia→pausa/retorno→repaso | `navegador-verificacion.txt`: cinco recorridos, 46 intentos y un repaso; store/engine compartidos | Integración representativa funcional. Acabado general pendiente del punto anterior. |
| Aplicación temprana con bases y modalidad explícitas | Muestras pedido/aviso y apoyos de content.ts; sin cierre de capítulo exigido | Demostración interna. No elegibilidad individual/global ni frecuencia medida. |
| Auditoría auxiliar y resolución de contratos necesarios | `informe-luna.md`, `contratos-y-auditoria.md`, RED/GREEN, tests | Recibida, contrastada y resuelta en alcance del piloto. Unknown se conserva según política v1 con razón documentada. |
| Guardado, recarga, exportación/restauración, dos pestañas, cuota, corrupción y fallos | Resultados de navegador/recuperación y 13 pruebas | Comprobados con límites documentados. Carga del temario también recuperable en dev/build (`carga-verificacion.txt`). |
| Teclado/mouse, IME y audio | Navegador, composición sintética, foco; WAV hasta onended | IME real, audibilidad humana y lector de pantalla **sin comprobar**. El encargo permite documentar el límite de IME; no afirmar prueba humana. |
| npm test/build y capturas; repetir solo lo afectado | 13 pruebas exit 0; build exit 0, 91.7 KiB; nueva prueba solo de carga tras ese cambio | Evidencia ejecutada en `verificacion.md` y resumen JSON; sin ampliar pruebas repetitivamente tras pasar. |
| No declarar material disponible/revisión/eficacia/dominio/aprobación inexistentes | Cinco unidades `borrador`, revisión null; medios borrador; UI y documentos lo indican | Preservado. Revisión competente futura; no es sustituible por tests. |
| Resultados y continuidad guardados | `docs/ux/`, `docs/continuidad-y-orden.md`, `docs/p1/estado-y-encargos.md`, Git local | Hecho en cada tramo. Mantener los límites al continuar. |

## Frontera concreta de continuación

La propuesta principal ya puede valorarse y las correcciones independientes
conocidas están verificadas. No hace falta otra ronda general de investigación ni
volver a ejecutar todos los recorridos por una continuación automática.

1. Revalidar mensajes/estado actual: si llega valoración explícita, aplicar esa
   dirección y extender el acabado a las superficies restantes del mapa. Si pide
   cambiar ambas, preparar la revisión concreta, conservando datos/motor.
2. Verificar únicamente lo afectado, guardar otra versión local y actualizar la
   matriz. Una limitación documentada no se transforma en prueba superada.
3. Sin valoración nueva ni un defecto concreto pendiente con reproducción, no
   ampliar la UI por cuenta propia, no generar contenido multimedia ni inventar
   actividad para mantener la goal. Registrar dependencia real y aplicar el umbral
   de bloqueo de la goal solo si reaparece tres turnos consecutivos y ya no queda
   progreso independiente. No pausar ni completar unilateralmente.

La revisión humana lingüística/audio y los contratos globales de memoria,
elegibilidad, ledger y migración no se dan por cerrados en este hito local. El
objetivo se conserva; no se reduce a «el build pasa» ni se declara terminado.
