# Resolución de la auditoría de contratos

2026-10-11, America/Lima. Se leyó completa la nueva sección de `informe-luna.md`.
Auditoría auxiliar de lectura, no ejecución: el principal reprodujo los riesgos y
verificó las correcciones. Versión recuperable de propuesta antes de aplicarlas:
`b09862b`; baseline anterior a UX: `144e6ad`. La primera se guardó al recibir la
auditoría, antes de sus correcciones; no afirmar que precedió a su realización.

## Decisiones necesarias para este hito

| Hallazgo | Resolución y prueba | Límite conservado |
|---|---|---|
| UX07, doble envío | Reproducido: dos activaciones síncronas creaban dos UUID. Lock de submit desde antes del primer await y comprobación del feedback confirmado. Chromium: doble activación genera un único intento. | No es una clave idempotente de API remota. Un único escritor local, CAS por revisión y UUID durables. |
| UX02/11, cambiar muestra pierde cursor | Diálogo nativo con cancelación, explicación del reinicio y descarga opcional antes de cambiar. Cancelar conserva exactamente la sesión. Pausar/Inicio y continuar no reinician. | Un bloque activo y uno pausado por repaso; no múltiples sesiones por muestra. |
| UX15, restauración cambia sesión/tema | Validar primero; mostrar perfiles y sesión entrante. Confirmación explícita. Descarga automática del estado previo antes de escribir; resultado solo después de confirmar transacción. Mismo archivo puede seleccionarse de nuevo. | La descarga depende de la política del navegador; no afirmar que el usuario la conservó fuera de Descargas. |
| UX15, perfil distinto con cero intentos | `mergeBackup` rechaza por defecto todo perfil distinto. Única excepción explícita: reemplazar perfil vacío tras la confirmación de UI. Perfil con intentos jamás se mezcla con otro. | No cuentas ni selector de cinco personas. |
| Orden simultáneo / importación | Replay conserva orden del log local; se elimina ordenación por UTC+UUID aleatorio. Restauración acepta logs idénticos o prefijos y conserva el más largo. Ramas divergentes o ID con datos diferentes se rechazan sin escribir. Test RED/GREEN con timestamps iguales. | No fusión de ramas offline ni recuperación automática del orden que un respaldo antiguo ya hubiera perdido. No se cambian eventos históricos/IDs. |
| Error de cuota / conflicto | Último snapshot confirmado intacto; texto no confirmado disponible en un campo de solo lectura fuera del formulario bloqueado, rescate y recarga. Fallos inducidos en IndexedDB real. | No promesa contra avería física del disco ni cierre antes del commit. |
| Reloj retrocedido | `clockDoubt?: true` aditivo, conserva timestamp observado, `independent:false`, fuera de memoria. Prueba de motor, backup y UI con reloj controlado. | `schemaVersion:1` se conserva; Date inválida se rechaza explícitamente, no genera una fecha inventada. |
| UX13/14, enums / tema ausente | Resultados y modalidades traducidos; condición sin ayuda diferenciada de acierto. Tema ausente explicado y fallback Papel sin destruir preferencia original; selector persiste al elegir. | Objetivos/IDs siguen visibles en historial técnico del piloto; detalle final pendiente de elección visual. |
| UX03, búsqueda vacía | Mensaje factual y restablecer; referencia no crea eventos ni CTA falso. | No vínculo de lección disponible ni elegibilidad global. |
| Foco y teclado | Foco al título al abrir/terminar, a entrada al avanzar y a Continuar tras feedback. Escape cancela diálogo y retorna al control que lo abrió. Guardas IME sintéticas comprobadas. | IME real y lector de pantalla requieren prueba humana. |

## Matiz de «No lo sé»

La auditoría interpreta `independent` como recuperación lograda y propone excluir
`unknown` de memoria. El contrato previo P1 y su UI ya describen otra regla:
**desconocimiento explícito sin ayuda ni repetición = intento de recuperación
fallido**, con repaso inmediato (`step:-1`), nunca acierto. `independent` expresa
condiciones del intento, no validez ni dominio; también existe en fallos acotados.

Se conserva la política versionada `shirube-pilot-intervals-v1`. Cambiar esa regla
silenciosamente reinterpretaría eventos y calendario previos. Se añadió prueba
explícita del vencimiento inmediato y de la exclusión si hubo ayuda; historial y
feedback dicen «Sin ayuda; no recuperado» y «no cuenta como acierto». El mapa se
precisa con esta decisión. La propuesta de Luna es una alternativa de política,
no un defecto demostrado contra el contrato P1. Si se cambia después, versionar
y migrar/recalcular explícitamente. No hay acreditación positiva por `unknown`.

## Qué no se añade ahora y por qué

- Un ledger de navegación/temas/pausas no es necesario para guardar y retomar sin
  inventar tiempo de estudio. `Session` y `resume` conservan el último estado;
  los intentos son los eventos durables. No se ofrece analítica retrospectiva de
  cada ayuda, reproducción o salida. El registro detallado requerido por la
  especificación global sigue pendiente, no queda resuelto por un booleano.
- Cada muestra tiene un único apoyo ligado a contenido con revisión/hash y medios
  identificados por pregunta + manifiesto vigente. Ayuda se guarda antes del intento;
  `assisted` queda en el evento. `played` se confirma al acabar el audio de esa
  sesión; cambiar de pregunta descarta el reproductor previo. No hay log histórico
  individual de audio/ayuda ni se acredita pronunciación. Añadirlo al ampliar
  recursos, con versión/migración, sin fingir que este piloto ya lo tiene.
- `pending` preserva respuesta y queda fuera de memoria. No existe workflow de
  revisor humano: no se crea un revisor ni dictamen ficticio para cerrar UX08.
- Tipos `Unit` de P1 solo admiten borrador, deliberadamente. Los catálogos globales
  distinguen planificado/borrador/revisado/disponible. No se habilitan estados
  superiores sin revisión real ni se cambia contenido/manifiesto para la UI.
- No se implementan migración general, FSRS, selector curricular, frecuencia,
  crecimiento indefinido, API, nube ni cuentas. Los manifiestos incompatibles se
  rechazan con conservación del original. Son otros hitos ya documentados.

## Cobertura tras la integración representativa

UX01–04 y 06–15 tienen caminos locales comprobados con los límites anteriores.
UX05 se representa mediante pedido/aviso con bases enseñadas en explicación y
apoyo: **demostración interna**, no recomendación individual ni elegibilidad del
curso completo. La auditoría no aprueba visuales ni lengua/audio. Ninguna muestra
pasa de borrador por estas pruebas. Ver `verificacion.md` para evidencia ejecutada.


## Refinamiento posterior a la revisión 671eb44

El P2 de reset de búsqueda se reprodujo y corrigió devolviendo foco al input.
UX12 permite ahora retorno explícito antes de enviar, además del retorno tras
feedback. Se conserva el bloque completo en `resume`; el texto sin enviar del
repaso se descarta al retornar y se advierte. Pausar/recargar conserva ambos.
UX13 presenta objetivos/modalidades, respuestas y condiciones; IDs/versiones
pasan a detalles secundarios. No cambia el contrato de eventos ni memoria.
Pruebas y límites: `verificacion-repasos-aprendizaje.md`. Informe de Luna íntegro;
pendiente su revisión de esta nueva entrega estable.
