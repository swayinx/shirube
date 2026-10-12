# Mapa de experiencia y criterios — Shirube local

2026-10-12, America/Lima. Mapa E1: dirección Cuaderno elegida expresamente; alcance
técnico de experiencia local implementado y auditado; valoración final de refinamientos
y revisión humana/editorial siguen pendientes. Punto recuperable inicial: commit
local `144e6ad`; revisiones y evidencia posteriores en continuidad, sin publicación.

## Propósito y alcance

Ayudar a entender, practicar y aplicar japonés con evidencia honesta y retorno al
punto guardado. Hasta cinco personas es el destino; el piloto actual tiene un
perfil por navegador/origen, sin cuentas ni sincronización. No anunciar cinco
perfiles, curso disponible ni funcionamiento offline por usar almacenamiento local.

Construimos una experiencia representativa con cinco familias P1. No convertimos
los 258 capítulos/1604 subapartados del índice en lecciones listas. Todas las
muestras actuales y ambos audios son borrador, con revisión humana pendiente.

Este mapa reutiliza AGENTS, continuidad, especificación de material, método
adaptativo, aprendizaje por bloques, evidencia/memoria y flujo multimedia. El
informe auxiliar es `informe-luna.md`: leído y contrastado directamente; ver
`propuesta-y-decisiones.md`. Su auditoría de contratos se recibió y contrastó; decisiones en
`contratos-y-auditoria.md`.
En la revisión 0556063, Luna encontró el P2 responsive; el principal lo reprodujo y
preparó su corrección antes de la organización posterior. Para este cierre, se
autorizó a GPT-6 Luna High a implementar cambios acotados de código/documentación,
con GPT-6.1 Sol como principal e integrador y un revisor auxiliar en chat separado.
Consultar continuidad para el estado actual.

## Estructura de navegación propuesta

| Destino | Pregunta del estudiante | Contenido y acción principal | Estado actual |
|---|---|---|---|
| Inicio | ¿Dónde sigo? | Bloque activo, fase y objetivo; continuar. Repasos pendientes separados; explorar como acción secundaria. | Cuaderno elegido; entrada principal. Enfoque conservado como comparación. |
| Estudio | ¿Qué hago y por qué? | Un objetivo, explicación pertinente, actividad, respuesta escrita y feedback. Pausar y regresar sin perder respuesta. | Recorrido representativo integrado con Cuaderno; laboratorio anterior recuperable. |
| Curso | ¿Qué hay y qué puedo usar? | Fundamentos/N5/N4/N3/N2/N1; T transversal. Capítulos de referencia y paquetes con estado editorial distinto. | Seis niveles, T aparte → unidades del nivel → detalle. Búsqueda por título/ID, reset y retorno con foco; cinco muestras aparte. |
| Aplicar | ¿Para qué sirve lo que conozco? | Situación concreta ofrecida cuando apoyos por modalidad estén disponibles. Puede integrarse en estudio, sin necesitar otra sección permanente. | Hay peticiones/avisos de muestra; no hay selector curricular global. |
| Repasos | ¿Qué conviene recuperar? | Pendientes y próximos, por objetivo/modalidad; empezar uno y regresar al bloque pausado. | Pendientes/próximos, activo y retorno parcial integrados con Cuaderno; política fija provisional, sin FSRS ni dominio calibrado. |
| Mi aprendizaje | ¿Qué demostré y qué queda pendiente? | Intentos con condiciones, ayudas, respuestas pendientes y fechas. Detalle técnico en sección secundaria desplegable. | Agrupación por objetivo/modalidad, respuesta, condiciones, filtros y fechas; historial y datos técnicos desplegables. Sin dictamen humano inventado. |
| Preferencias y datos | ¿Cómo lo veo y cómo conservo mi trabajo? | Tema, contexto local, descargar/restaurar respaldo y recuperar fallos. | Panel lateral sobre la vista actual; tema, recuperación secundaria, confirmación, respaldo previo y errores dentro del panel comprobados. |

La arquitectura de información no obliga a siete botones principales. Propuesta:
inicio, curso, repasos y aprendizaje como destinos; estudio se abre desde una tarea;
preferencias/datos en acceso secundario; aplicación contextual dentro del recorrido.
El usuario eligió Cuaderno tras valorar las alternativas; se refina esa dirección.

## Recorridos y criterios comprobables

| ID | Disparador y recorrido | Resultado y datos | Criterio de aceptación |
|---|---|---|---|
| UX01 | Primera entrada → explicación de alcance → abrir muestra | Perfil/session reales; cero intentos iniciales. | Sin cifras inventadas ni contenido no revisado etiquetado disponible; orientación separa lectura, teclado, escucha, habla y trazos. |
| UX02 | Volver → continuar bloque | session: unidad, fase, índice, respuesta, ayuda, audio/feedback; resume si hay repaso. | Recarga mantiene lo confirmado; no vuelve a explicar todo ni cuenta pausa como fallo. |
| UX03 | Explorar → banda → capítulo → paquete, si existe | IDs editoriales conservados; referencia vs borrador/revisado/disponible. | Ningún capítulo sin paquete conduce a un botón de estudiar ficticio. Consulta del temario no altera evidencia. |
| UX04 | Explicación → guía → recuperación | Objetivo/modalidad visible; ayudas reveladoras retiradas en recuperación. | Una respuesta escrita no acredita habla/trazos; guía no suma recuperación independiente. |
| UX05 | Aplicación temprana de lo enseñado | Objetivo nuevo y apoyos por modalidad separados; tarea útil contextualizada. | No exige cerrar capítulo/banda. No presupone léxico desconocido ni atribuye todos los componentes por una oración acertada. |
| UX06 | Consultar ayuda → responder | Ayuda persistida antes de registrar intento; transcripción cuenta como apoyo cuando revela escucha. | Recargar no borra el uso de ayuda. Feedback explica condición sin convertirla en acierto independiente. |
| UX07 | Escribir → comprobar → feedback → continuar | Evento UUID/UTC/versiones y resultado confirmado en transacción. | Vacío no se envía; IME confirma candidato sin enviar; doble envío no duplica; solo se muestra éxito de guardado tras confirmar. |
| UX08 | Respuesta distinta del modelo → evaluación incierta | Resultado pending conservado; rúbrica/revisión pendiente explícita. | Producción válida desconocida por evaluador finito no se declara incorrecta por defecto. Síntesis no adquiere corrección automática ficticia. |
| UX09 | No lo sé → apoyo/corrección → continuar | outcome unknown; condición y modo reales. | Distinto de pausa y vacío. Sin ayuda/repetición, unknown es recuperación fallida con repaso inmediato en política P1 v1, nunca acierto. Repetición tras solución no es nueva evidencia independiente. |
| UX10 | Escuchar → respuesta → feedback | Medio con ID/licencia/revisión; played solo al terminar; ayuda registrada. | Reproducción fallida/detenida no acredita escucha; transcripción oculta en recuperación salvo ayuda. Sin autoplay obligatorio. |
| UX11 | Pausa → inicio → volver | Sesión intacta; sin intento nuevo. | Eliminar la vista o cerrar la app no inventa fallo, tiempo estudiado ni confirmación diferida. |
| UX12 | Repasos → objetivo → volver al bloque | Sesión anterior en resume, intento review separado. | Conserva respuesta del bloque anterior; repetición inmediata y guía no inflan memoria; cola no sustituye selector curricular. |
| UX13 | Aprendizaje → ver intento | Historial derivado de eventos; traducción de resultados al lenguaje del estudiante. | Diferenciar correcto acotado, incorrecto acotado, no sé y pendiente; ayudas, laboratorio y reloj dudoso visibles donde corresponda. |
| UX14 | Cambiar tema → recarga | Preferencia real guardada; colores por rol desde JSON. | Sin perder foco, respuesta ni evaluación; modos claro/oscuro y estados contrastados. |
| UX15 | Descargar → restaurar respaldo | Manifiesto, hashes, versión, perfil, sesión e intentos. | Doble importación idempotente; incompatibilidad no sobrescribe originales; otro perfil no se mezcla. Confirmación de resultado verificable. |

## Vacíos y fallos

| Situación | Qué ve y puede hacer el estudiante | Política |
|---|---|---|
| Sin material disponible | Catálogo de referencia; acceso explícito a laboratorio borrador durante el piloto. | No mostrar CTA de curso revisado inexistente. |
| Sin intento / sin repaso | Mensaje factual y acción para continuar/explorar. | No inventar rachas, vencimientos ni porcentajes. |
| Sin resultado de búsqueda | Banda/filtro actual y restablecer búsqueda. | Mantener navegación y consulta sin pérdida de sesión. |
| Abriendo datos | Estado de carga con contexto. | No crear perfil nuevo hasta confirmar que no existe. |
| No carga el módulo del temario | Aviso recuperable dentro de la app, volver a estudiar o recargar tras guardar. | Navegación y sesión conservadas; comprobado en dev y build de producción. |
| Audio no disponible | Reintentar y explicación de que no se evaluó escucha. | Conservar respuesta; no habilitar evidencia auditiva por fallo técnico. |
| Guardado falla / cuota | Último estado confirmado, aviso y rescate/exportación cuando sea posible. | No seguir acumulando intentos aparentemente guardados. |
| Conflicto entre pestañas | Aviso para recargar datos confirmados, conservar texto no guardado para copiar. | No sobrescribir la otra pestaña silenciosamente. |
| Datos corruptos | Rescate original sin validar; instrucciones de recuperación. | No reemplazar automáticamente por perfil vacío. |
| Respaldo incompatible | Motivo, archivo original conservado y migración pendiente. | No importación parcial silenciosa. |
| Reloj retrocede | Intento conservado con hora dudosa y explicación; evidencia temporal excluida de memoria. | Campo opcional clockDoubt probado en motor, respaldo y navegador con reloj controlado. |
| Revisión lingüística/audio ausente | Estado borrador persistente en acceso y contexto del recurso. | Probar UI no equivale a aprobar japonés/pronunciación. |

## Interacción, presentación y accesibilidad

1. Un objetivo y una acción principal claros. Jerarquía distinta entre consigna,
   estímulo japonés, respuesta, ayuda y feedback. El contexto editorial no compite
   visualmente con lo que hay que resolver.
2. Escritura japonesa real y respuestas largas; Enter de IME no envía ni Escape
   borra el estudio. Botón explícito de comprobación como vía completa. Foco
   visible, orden lógico y navegación íntegra por teclado/mouse.
3. Fuentes japonesa/latina con fallback; furigana cuando sea apoyo declarado, nunca
   encima del kanji que se pretende recuperar sin ayuda. Interlineado suficiente,
   sin truncar textos con información esencial. Licencias si se incluyen fuentes.
4. Color refuerza texto/iconografía, sin ser el único indicador. Estado pendiente
   diferente de incorrecto. Temas semánticos descubiertos desde archivos.
5. Pantalla estrecha sin scroll horizontal en estudio; tablas/detalles extensos
   pueden usar región con desplazamiento y nombre accesible. Respeto de zoom,
   preferencias de movimiento reducido y tamaño de controles utilizable.
6. Guardado comprensible pero discreto; mensajes de error visibles y recuperables.
   No minutos previstos, cronómetros, velocidad, notas o dominio simulados.

## Fronteras de implementación y revisión

Reutilizar App/engine/store/backup/content/media y catálogo. No instalar LMS, CMS,
API remota, evaluador IA ni generar multimedia masiva. La propuesta visual debe
cubrir primero inicio/estudio y sus estados, antes de extenderla a todo el producto.
Puede reutilizar motor/guardado desde la primera muestra navegable, sin llamar
aprobado al diseño. El laboratorio anterior permanece recuperable en Git.

En la ronda de revisión 0556063, Luna contrastó el mapa y registró hallazgos en su
informe; no editó mapa ni código. La instrucción posterior autoriza cambios acotados
de implementación/documentación por una ejecutora separada, sin rehacer este mapa;
el principal mantiene los contratos y resuelve contradicciones. No esperar al acabado
visual para examinar pérdida de datos, reloj o atribución de evidencia.

## Puertas y estado de esta goal

- E0: historial local establecido, baseline tests 11/11 en esta sesión; no UI aprobada.
- E1: mapa inicial guardado y comunicado como punto para encargar auditoría a Luna.
- E2: informe inicial leído, dos referencias contrastadas y alternativas locales
  navegables implementadas. Cuaderno elegido expresamente; refinamientos nuevos no aprobados por silencio.
- E3: auditoría leída y correcciones necesarias verificadas: envío único, cambio de
  muestra, restauración explícita, orden local, reloj dudoso y errores. Política
  unknown conservada con matiz documentado. Migraciones generales siguen pendientes.
- E4: integración representativa de cinco familias probada en Chromium, con guardado,
  repaso y recuperación. Curso, opciones, Repasos y Mi aprendizaje extendidos a Cuaderno. Retorno sin enviar/tras feedback, recarga y respaldo comprobados; ver `verificacion-repasos-aprendizaje.md`.
- E5: dirección visual elegida; refinamientos, revisión competente y prueba humana pendientes.

Ninguna puerta se aprueba por redactar este mapa. La revisión independiente de
`138c481` no encontró defectos P0–P3 en responsive 320/390 px, Tab/Enter o Escape;
el P2 de 0556063 queda resuelto y el alcance técnico local auditado. Valoración final,
pruebas humanas y expansión curricular permanecen pendientes, según esta frontera.
