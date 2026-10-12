# P1: estado real y encargos para continuar

2026-10-11, America/Lima. Handoff tras la petición de separar aprendizaje,
base local/backend y UI en chats distintos. No se han creado esos chats ni goals.
El usuario rechazó expresamente la UI actual; su diseño no fue investigado ni
comparado con referencias visuales. No continuar su acabado como si estuviera aprobado.

**Actualización UX posterior:** el rechazo descrito arriba corresponde al laboratorio
anterior. El usuario eligió después Cuaderno. Ya es la entrada principal; opciones
en panel y Curso por nivel/unidad se describen en `../ux/propuesta-y-decisiones.md`.
Resultados de Curso/opciones en `../ux/verificacion-cuaderno.md`; P2 corregido,
Repasos y Mi aprendizaje integrados con sus límites en
`../ux/verificacion-repasos-aprendizaje.md`. No se aprueba el
contenido ni se sustituyen los contratos de P1 por esta decisión visual.

## Implementado

| Área | Archivos y comportamiento | Límite |
|---|---|---|
| UI funcional de laboratorio | `src/App.tsx`, `src/main.tsx`, `src/style.css`, `src/views/Curriculum.tsx`; estudio, muestras, repasos, evidencia, temario y datos; tres temas desde JSON | Prototipo rechazado visualmente. No es diseño final ni UI aprobada. |
| Base local | `src/learning/store.ts`, `backup.ts`; IndexedDB, perfil UUID, transacción atómica, revisión para conflictos, exportación/restauración con manifiesto y SHA-256 | No hay backend remoto, API, autenticación, D1/R2, sincronización ni cinco cuentas. |
| Aprendizaje | `src/learning/content.ts`, `engine.ts`; explicación → guía → prueba → evidencia → repaso; ayudas y correcciones excluidas de recuperación independiente; respuestas abiertas pendientes | Cinco muestras internas, no curso completo. Revisión lingüística humana pendiente. |
| Medios | `public/media/p1-a.wav`, `p1-b.wav`, licencia Mei; metadatos en `src/learning/media.json` | Dos audios sintéticos borrador; pronunciación no revisada. No se produjeron imágenes didácticas ni multimedia de todo el curso. |

Muestras: vocales hiragana, palabra/kanji 水, petición de dos bebidas con variantes,
escucha de peticiones y aviso con comprensión/síntesis. Hay 23 actividades distintas
y 14 objetivos en los recorridos comprobados. Los requisitos externos de estas
muestras están vacíos porque se suministran bases en la explicación; esto no
resuelve el DAG del curso ni acredita elegibilidad de un principiante para N3.
Todas las muestras permanecen `borrador`, con revisión humana nula.

El catálogo conserva los 258 capítulos / 1604 subapartados como referencia.
Los catálogos P0 de `docs/material/` se reutilizaron; no se repitió su investigación.
Las cifras del índice no representan lecciones disponibles.

## Comprobaciones y alcance de la evidencia

- Verificación final de código realizada al preparar este handoff: `npm run build`
  y `npm test`, ambos exit 0; 11 pruebas y 84.0 KiB gzip inicial / límite 200 KiB.
  Salida completa en `verificacion.txt`. El build incluye tipos, temas y catálogo.
- Navegación real previa en Chromium por Playwright CLI, localhost 5173: cinco
  recorridos completos; 48 intentos de laboratorio (incluidos un repaso y una
  comprobación adicional por teclado). No son progreso ni dominio de un alumno.
- Recarga conserva respuesta, ayuda y fase; repaso conserva el bloque pausado.
  Descarga de respaldo real, doble importación sin duplicados y nueva importación
  con manifiesto vigente. Error de cuota y conflicto de otra pestaña conservan
  el estado confirmado. Datos corruptos/huérfanos se rechazan en pruebas unitarias.
- Ambos WAV cargados y reproducidos; transcripción oculta en prueba independiente
  salvo ayuda/feedback. Reproducción fallida o detenida no habilita respuesta.
- Enter, navegación por teclado, foco visible de 3 px y retorno al campo; eventos
  sintéticos de composición IME no envían la respuesta. No se probó un IME real
  del sistema ni se hizo auditoría con lector de pantalla.
- Capturas revisadas a 1280 y 390 px, sin desbordamiento horizontal de la pantalla
  de estudio. Artefactos en `output/playwright/`. Estas comprobaciones funcionales
  no aprueban el diseño visual rechazado por el usuario.
- Se corrigieron captura tardía del valor del tema, reinicio de intervalo tras
  fallo y doble creación de raíz durante HMR; cambio en caliente comprobado sin
  los errores anteriores. El favicon ausente y el fallo de audio inducido quedaron
  en el log histórico; no confundir esos logs con una ejecución limpia nueva.

## Pendientes y decisiones que no deben darse por resueltas

1. Revisión humana del japonés, explicaciones, variantes, naturalidad, síntesis y
   audio; licencia editorial de publicación de los textos internos pendiente.
   No hay muestra nueva revisada ni disponible. P1 no ha superado toda su puerta
   editorial de aceptación.
2. Repasos: política provisional `shirube-pilot-intervals-v1`, intervalos 1/3/7/14
   días; no implementa FSRS, adquisición confirmada, estabilidad, probabilidad de
   retención ni diagnóstico calibrado. Fechas futuras se probaron con fixtures,
   no con un estudio longitudinal. No sustituir el selector curricular por esta cola.
3. Actualización UX 2026-10-11: reloj retrocedido conservado con `clockDoubt`, fuera
   de memoria; probado en motor, respaldo y navegador. Orden local preservado ante
   timestamps iguales; restauración de prefijos sin ordenar por UUID y rechazo de
   ramas divergentes. Migraciones generales de contenido/evaluador siguen pendientes.
   Ver `../ux/contratos-y-auditoria.md` y `../ux/verificacion.md`.
4. Un perfil y snapshot local pequeño; falta probar crecimiento, recuperación más
   amplia y migración. La importación exige manifiesto compatible y no mezcla
   perfiles con intentos. No hay sincronización entre dispositivos.
5. UI nueva basada en investigación visual y de interacción; integración final
   con contratos estables. No evaluar habla o trazos mediante teclado.

## Orden para otros chats

Orden corregido por investigación web posterior: consultar
[../proceso-web-investigado-y-orden-shirube.md](../proceso-web-investigado-y-orden-shirube.md).
Primero producto, recorridos y propuesta visual; en paralelo, contratos mínimos de
aprendizaje/datos. Después integrar UI, motor y persistencia en un recorrido local,
validar y ampliar. Los tres encargos siguientes son responsabilidades, no una
secuencia que posponga el diseño hasta terminar backend. La base remota espera al
uso compartido. Evitar ediciones concurrentes de los mismos archivos en este checkout.

### Encargo 1 — aprendizaje

Crea una goal para cerrar y auditar el motor de aprendizaje P1 de Shirube,
reutilizable desde Fundamentos hasta N1. Trabaja en /home/chris/Projects/shirube.
Lee AGENTS.md, docs/continuidad-y-orden.md, docs/p1/estado-y-encargos.md,
docs/material/produccion.md, docs/material/especificacion.md y los documentos de
evidencia, prerrequisitos y método adaptativo que referencian. Audita y mejora
src/learning/content.ts y engine.ts y sus pruebas; reutiliza los catálogos y la
investigación existente. No reinicies la investigación pedagógica ni la extracción.

Cierra objetivos y requisitos por modalidad, explicación, guía, prueba,
transferencia, variantes válidas/negativas/ambiguas, separación de ayudas y
correcciones, y contrato de adquisición/memoria/repaso. Revisa la política fija del
piloto frente al diseño documentado, decide e implementa justificadamente la
política de memoria para esta fase, versiona los cambios y no inventes dominio.
Conserva intentos con reloj dudoso sin usarlos indebidamente como evidencia.
Mantén un único motor compartido; no escribas un motor por capítulo.

Entrega contratos estables para UI y persistencia, las cinco familias comprobadas,
pruebas reproducibles y pendientes explícitos. Prepara el paquete de revisión
lingüística/audio; sin revisor identificado conserva borrador y no declares el
material disponible. No hagas autoría masiva antes de cerrar P1. No rediseñes la UI
ni despliegues servicios. Guarda resultados y actualiza continuidad.

### Encargo 2 — base local y backend

Crea una goal para consolidar la persistencia de Shirube y dejar preparada su
migración a backend compartido. Trabaja en /home/chris/Projects/shirube. Lee
AGENTS.md, docs/continuidad-y-orden.md, docs/p1/estado-y-encargos.md,
docs/material/produccion.md, docs/metodo-adaptativo-frecuencia-kanji-y-despliegue.md
y los contratos entregados por el chat de aprendizaje. Reutiliza store.ts y
backup.ts; no reconstruyas la app ni cambies silenciosamente el significado de la
evidencia. El estado actual es IndexedDB local, no un backend remoto.

Implementa y verifica persistencia atómica, perfiles aislados, versionado y
migraciones, orden/idempotencia de eventos, conflictos entre pestañas, falta de
espacio, corrupción y recuperación; exportación/restauración con manifiestos,
referencias y hashes. Conserva originales y evita pérdidas de progreso. Separa
las pruebas de persistencia de las de aprendizaje y documenta límites de tamaño.

Entrega una API local estable para UI/motor, verificaciones reales en localhost y
un plan concreto de migración local→Cloudflare para hasta cinco personas, con
identidad, aislamiento y resolución de conflictos definidos. La nube sigue siendo
una fase posterior: no crees cuentas ni despliegues infraestructura en esta goal.
No rediseñes la UI ni reescribas el contenido. Guarda resultados y actualiza continuidad.

### Encargo 3 — UI investigada y rediseñada

Crea una goal para investigar, diseñar e implementar una nueva UI de Shirube.
Trabaja en /home/chris/Projects/shirube. Lee AGENTS.md,
docs/continuidad-y-orden.md, docs/p1/estado-y-encargos.md y los contratos vigentes
de aprendizaje y persistencia. La UI actual fue rechazada; no la tomes como diseño
aprobado. No uses skills de UI, conforme a AGENTS.md. Esta restricción no impide
investigar fuentes, analizar interfaces ni construir una propuesta propia.

Antes de implementar el rediseño, investiga y compara entre cuatro y seis
referencias actuales relevantes de aprendizaje, japonés y aplicaciones de estudio.
Incluye fuentes/enlaces, observaciones concretas y decisiones aplicables a Shirube;
no uses «las mejores» como afirmación sin criterios. No repitas la investigación
pedagógica ya disponible. Define navegación, jerarquía, tipografía, composición,
densidad, estados y recorrido de estudio; muestra una propuesta visual concreta
en localhost antes de extenderla al resto de pantallas.

Implementa el diseño conservando motor, datos e IDs. Cubre inicio/continuación,
estudio, ayudas/correcciones, audio, repasos, evidencia, temario y respaldos; teclado
y mouse completos, IME, foco visible, contraste y pantallas estrechas. Mantén temas
semánticos desde archivos y el presupuesto de carga. Evita temporizadores,
calificación por velocidad y porcentajes ficticios de dominio. El catálogo de
referencia y los borradores deben distinguirse del material disponible.

Verifica los flujos integrados con guardado real, recarga y audio en localhost;
entrega capturas y comparación razonada con la propuesta. No declares el diseño
aprobado por el usuario ni el material revisado sin esa validación. No cambies
algoritmos pedagógicos, esquemas o backend por decisiones visuales. Guarda
resultados y actualiza continuidad.
