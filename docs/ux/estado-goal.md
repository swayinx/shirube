# Estado y auditoría de alcance de la goal UX local

2026-10-11, America/Lima. **Objetivo global aún no declarado completo.** El usuario
eligió Cuaderno expresamente y pidió mejorar opciones y Curso. La dependencia A/B
que motivó el bloqueo anterior queda resuelta por esa respuesta; no volver a solicitarla.

## Reanudación y entrega concreta

Cuaderno pasa a la entrada principal. Preferencias/datos es un panel lateral con
retorno y recuperación seguros; Curso se recorre por nivel → unidad editorial →
apartados, con T separado. Se conservan índice, motor, datos y material borrador.
Resultados de Curso/opciones en `verificacion-cuaderno.md`; P2, Repasos y Mi
aprendizaje en `verificacion-repasos-aprendizaje.md`. Base de esta revisión: `671eb44`.
Nueva versión recuperable: etiqueta `ux-cuaderno-repasos-2026-10-11`, sin publicación.

El usuario reanudó la goal existente; `get_goal` confirmó `active` conservando su
objetivo. Antes de esa reanudación la herramienta seguía en `blocked`, aunque la
dependencia visual estaba resuelta. No simular que el texto del handoff cambia el
estado de la herramienta. En el cierre vigente, organización autorizada: GPT-6.1 Sol
principal/integrador, GPT-6 Luna High ejecutora y revisor auxiliar en chat separado.
No se creó otra goal ni chat de ejecución.

Repasos/Mi aprendizaje están implementados y comprobados en el alcance local. La
revisión auxiliar 0556063 encontró un P2 responsive a 320 px; la navegación común
se corrigió y verificó en dev/build. Pendientes: revisión acotada independiente de
esta corrección, auditoría final de alcance y valoración de refinamientos en uso.
Se conservan los límites humanos/lingüísticos documentados.
No se solicita investigación general adicional. Para este cierre se autorizaron
explícitamente GPT-6.1 Sol como principal, GPT-6 Luna High como ejecutora y un
revisor auxiliar en chat separado.

El bloqueo anterior correspondía a tres turnos sin valoración, conservados en Git.
Este mensaje del usuario es valoración nueva y autoriza avanzar; no es aprobación
por silencio. Se distingue dirección elegida de aprobación total de nuevas pantallas.

## Requisitos frente a evidencia actual

| Requisito del encargo | Evidencia autoritativa | Estado / siguiente acción |
|---|---|---|
| Trabajar en Shirube, leer continuidad y reutilizar investigación/catálogos | `AGENTS.md`, continuidad, documentos de proceso/P1, historial Git; no extracción nueva | Hecho para este tramo. Mantener esas fuentes. |
| Goal explícita, organización Sol/Luna/revisor auxiliar, sin skills UI | Goal solicitada explícitamente; `informe-luna.md`; ejecución acotada y revisión 0556063 | Sol conserva alcance/integración; ejecutora implementa archivos asignados; revisión independiente separada. No crear otra goal/chat. |
| Historial recuperable antes de cambios amplios, sin publicación | `144e6ad` baseline; `b09862b` propuesta; `c4d3559` integración/auditoría; `fd480c9` artefactos | Git local establecido. Preservar esos puntos. |
| Mapa de navegación, 15 recorridos, vacíos y fallos; tres planos editorial/material/evidencia | `mapa-y-criterios.md`, eventos y estados del contenido | Documento entregado y comunicado expresamente. Algunas superficies aún son piloto. |
| Leer informe inicial y verificar referencias decisivas directamente | Informe Luna; comparación, fuentes/capturas Bunpro/WaniKani en `propuesta-y-decisiones.md` | Hecho; no reabrir búsqueda general. |
| Alternativas y propuesta navegable con japonés, entrada, audio, ayuda, feedback y error | Start/App/proposal.css; capturas; scripts de navegador | A/B representativas contrastadas; Cuaderno elegido expresamente. Refinamientos pendientes de valorar. |
| Tipografía/jerarquía/densidad/espaciado/temas/foco/estrecho | Decisiones; Noto CJK/fallback; temas JSON; capturas 1280/390/320; comprobaciones de foco | Decisiones iniciales y verificación acotada. Furigana renderizado y zoom nativo no comprobados; no atribuirles aceptación. |
| Mostrar resultado antes de extenderlo y obtener valoración explícita | URLs A/B presentadas; usuario respondió que prefiere Cuaderno y pidió cambios concretos | Valoración recibida: Cuaderno. Curso/opciones y Repasos/Aprendizaje refinados y comprobados; nueva revisión/valoración pendiente. No interpretar la elección como revisión lingüística ni aprobación de todo cambio nuevo. |
| Reutilizar cinco familias y conectar explicación→guía→respuesta→feedback→evidencia→pausa/retorno→repaso | `navegador-verificacion.txt`: cinco recorridos, 46 intentos y un repaso; store/engine compartidos | Integración representativa funcional. Curso/opciones, Repasos/Mi aprendizaje actualizados; retorno parcial, recarga, respaldo y condiciones comprobados en 37 casos dev y nueve de build. La revisión 0556063 encontró el P2 de 320 px; corregido y comprobado en 24 checks dev y 24 preview. Revisión de la corrección y auditoría final pendientes. |
| Aplicación temprana con bases y modalidad explícitas | Muestras pedido/aviso y apoyos de content.ts; sin cierre de capítulo exigido | Demostración interna. No elegibilidad individual/global ni frecuencia medida. |
| Auditoría auxiliar y resolución de contratos necesarios | `informe-luna.md`, `contratos-y-auditoria.md`, RED/GREEN, tests | Auditoría anterior recibida y resuelta en alcance del piloto. Unknown se conserva según política v1. P2 de 671eb44 corregido con siete comprobaciones. Revisión 0556063 recibida: nuevo P2 responsive reproducido/corregido; informe íntegro. Revisión del cierre pendiente. |
| Guardado, recarga, exportación/restauración, dos pestañas, cuota, corrupción y fallos | Resultados de navegador/recuperación y 13 pruebas | Comprobados con límites documentados. Carga del temario también recuperable en dev/build (`carga-verificacion.txt`). |
| Teclado/mouse, IME y audio | Navegador, composición sintética, foco; WAV hasta onended | IME real, audibilidad humana y lector de pantalla **sin comprobar**. El encargo permite documentar el límite de IME; no afirmar prueba humana. |
| npm test/build y capturas; repetir solo lo afectado | 13 pruebas exit 0; build exit 0, 96.7 KiB; 7 + 37 + 9 comprobaciones afectadas en verificacion-repasos-aprendizaje.md | Evidencia ejecutada en `verificacion.md` y resumen JSON; sin ampliar pruebas repetitivamente tras pasar. |
| No declarar material disponible/revisión/eficacia/dominio/aprobación inexistentes | Cinco unidades `borrador`, revisión null; medios borrador; UI y documentos lo indican | Preservado. Revisión competente futura; no es sustituible por tests. |
| Resultados y continuidad guardados | `docs/ux/`, `docs/continuidad-y-orden.md`, `docs/p1/estado-y-encargos.md`, Git local | Hecho en cada tramo. Mantener los límites al continuar. |

## Frontera concreta de continuación

1. Mantener Cuaderno; revisar la nueva entrega estable con Luna y atender
   hallazgos/refinamientos concretos del usuario. No reabrir búsqueda de referencias ni elegir A/B de nuevo.
2. Verificar solo los recorridos afectados, conservar versión local recuperable y
   actualizar esta matriz. IME sintético no se convierte en prueba humana.
3. Mantener revisión humana lingüística/audio, elegibilidad, ledger y migración
   general fuera de lo afirmado por este piloto. No marcar completo por pasar el build.
