# Entrada japonesa y feedback de la prueba inicial

Consulta realizada el 2026-10-15. Este documento distingue documentación técnica,
resultados de investigación y relatos de usuarios; los relatos no prueban una
frecuencia general ni compatibilidad en todos los dispositivos.

## Hallazgos aplicados

- WanaKana convierte romaji a kana y permite seleccionar Hiragana o Katakana con
  `toKana`/`IMEMode`; ofrece `bind` para escuchar eventos del campo. Shirube ya
  tenía la dependencia y el helper `src/learning/input-conversion.ts`; se reutilizó
  su conversión por edición, selección, pegado y buffer pendiente, no el binding
  genérico, para conservar control sobre el cursor y la composición.
- UI Events del W3C especifica que durante la composición siguen ocurriendo eventos
  de teclado con `isComposing=true`, y que aceptar una tecla en el IME no equivale
  necesariamente a aceptar texto. Su ejemplo de IME japonés confirma la secuencia
  de selección seguida de `compositionend`. MDN define `InputEvent.isComposing`
  respecto al intervalo `compositionstart`–`compositionend`. Por ello el wrapper
  deja pasar el texto compuesto y guarda `PendingLatinBuffer` como estado JSON
  serializable; el llamador debe posponer el submit mientras la composición siga
  activa y finalizar el buffer al enviar.
- La investigación sobre feedback correctivo no establece un único diseño ganador.
  Un estudio experimental con problemas de física halló resultados mixtos para
  feedback multimedia y autoexplicación, con beneficios acotados según la condición;
  otro estudio de feedback para pruebas formativas de medicina comparó formatos y
  transferencia. Se eligió una explicación corta que muestra la respuesta objetivo
  y separa el resultado de la evidencia de ayuda, sin afirmar que una demo de sesión
  haya programado repasos futuros.

## Decisión de diagnóstico

La respuesta del intento mantiene `outcome: correct | wrong | omitted`. `diagnosis`
es opcional y solo se añade como `near-form` si la respuesta incorrecta es una
producción en kana de al menos dos signos y está a una edición de la forma esperada.
No se usa para aceptar respuestas, afirmar equivalencia de significado, atribuir
una causa (por ejemplo, «typo») ni elevar dominio. Lectura en romaji y respuestas
de un solo signo no se etiquetan como cercanas. Esta es una heurística conservadora
de presentación para la muestra, no una clasificación lingüística validada.

Las cadenas distinguen acierto, error, cercanía formal, omisión, ayuda y segundo
intento. «Vacía» se ofrece como orientación derivada antes de enviar y no crea un
intento. `evidence`/`evidenceText` describen por separado recuperación sin ayuda,
práctica asistida o intento tras corrección.

## Fuentes

### Documentación primaria

- [WanaKana, README y API](https://github.com/WaniKani/wanakana), consultado
  2026-10-15. Describe conversión Hiragana/Katakana/Romaji y opción IME.
- [W3C UI Events, sección 3.6.5: teclas durante composición](https://www.w3.org/TR/uievents/#keys-during-composition), consultado 2026-10-15.
- [W3C UI Events, sección 4.3.3: Input Method Editors](https://www.w3.org/TR/uievents/#events-compositionevents), consultado 2026-10-15. Incluye el ejemplo de IME japonés y advierte que eventos de teclado y composición no tienen correspondencia uno a uno.
- [MDN: `InputEvent.isComposing`](https://developer.mozilla.org/en-US/docs/Web/API/InputEvent/isComposing) y [MDN: `compositionstart`](https://developer.mozilla.org/en-US/docs/Web/API/Element/compositionstart_event), consultados 2026-10-15.
- [“Beyond right or wrong: More effective feedback for formative multiple-choice tests”](https://pmc.ncbi.nlm.nih.gov/articles/PMC7550480/), estudio con estudiantes de medicina; prueba formatos de feedback y transferencia, pero usa opción múltiple.
- [Estudio experimental de feedback y autoexplicación en problemas de física (2024)](https://doi.org/10.1016/j.cedpsych.2024.102326), dos experimentos; beneficios limitados según tipo de feedback y tareas.

### Relatos comunitarios (opinión/experiencia individual)

- [Bunpro Community: respuestas con vocal larga](https://community.bunpro.jp/t/problems-with-entering-answers-that-have-a-long-vowel/186288), abril de 2026. Un mazo rechazaba variantes de entrada; el equipo corrigió el contenido. Motiva declarar variantes por actividad y reportar el problema, sin borrar diferencias lingüísticas globalmente.
- [Reddit: Bunpro y entrada de kanji](https://www.reddit.com/r/LearnJapanese/comments/1vujkoq/bunpro_and_kanji/), agosto de 2026. Usuarios describen confusión entre romaji, kana y teclado japonés. Son experiencias contradictorias; la decisión local es mostrar qué escritura espera cada tarea y conservar la composición nativa.
- [WanaKana issue #186](https://github.com/WaniKani/WanaKana/issues/186), julio de 2026, consultado 2026-10-15. El autor identificó un defecto interno del binding y después retiró su atribución inicial de duplicación visible de kana; no se presenta como causa demostrada de un fallo en Shirube. Se reutiliza el conversor puro existente, sin añadir un segundo binding sobre React.

- [Reddit: feedback y correcciones en un curso de japonés](https://www.reddit.com/r/LearnJapanese/comments/1ustc93/), publicación de 2026. Participantes critican feedback poco informativo, segmentación de explicaciones y cambios de comportamiento; son valoraciones de usuarios, no una auditoría independiente.

## Alcance y comprobación

Implementado en `prototipo-ui/beginner-input.ts` y `prototipo-ui/beginner-course.ts`.
No se ejecutaron pruebas ni navegación por instrucción del encargo. Los eventos IME
se deben validar todavía en navegadores y dispositivos reales; el código existente
de conversión no puede demostrar esos casos por sí solo.

Integración posterior del coordinador: el campo y Enter se implementan en `beginner-practice.tsx`; mensajes acortados con posición/signo concreto, sin llamar «segundo» a todos los reintentos. La cercanía exige kana de al menos dos signos; texto latino mezclado no recibe este diagnóstico. [Contrato final](README.md) y [comprobaciones](verificacion-teclado-repasos.md).
