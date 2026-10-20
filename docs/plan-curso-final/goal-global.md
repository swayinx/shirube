# Goal global de Shirube — especificación de ejecución

Estado: activada por el usuario el 2026-10-15; ejecución en curso.
Ampliación expresa del 2026-10-15: ilustración propia y distinta para cada unidad
y subunidad real, sin imagen por defecto compartida. Corrección posterior expresa:
cada imagen debe relacionarse con contenido enseñado; decoración aleatoria no cumple.
Producir contenido por
lotes completos reutilizando el motor; no mantener una fila como tamaño de entrega.
El estado operativo único se mantiene en `docs/estado-actual.md`.
La goal cubre producto y curso completos. La investigación y decisiones anteriores
se conservan en [orquestación](orquestacion-app-real.md),
[unidades y portadas](unidades-y-portadas.md) y
[construcción del curso](../construccion-del-curso-completo.md).

## Texto de la goal

Construir Shirube como aplicación real de aprendizaje de japonés y completar el
temario editorial existente, conservando la UI aprobada. Trabajar en
`/home/chris/Projects/shirube`, por hitos verificables, hasta cumplir el alcance;
la primera tanda es el inicio del curso, no el cierre del objetivo global.

### Entrada y continuidad

Leer primero `AGENTS.md` y `docs/estado-actual.md`. Seguir
`docs/plan-curso-final/orquestacion-app-real.md`, los seis hitos de
`docs/construccion-del-curso-completo.md` y las decisiones de
`docs/metodo-adaptativo-frecuencia-kanji-y-despliegue.md`. Consultar el detalle por
necesidad. Preservar cambios locales, IDs, intentos, fechas y datos existentes.
Incorporar las indicaciones posteriores del usuario al trabajo en curso.

### Orden de ejecución

1. **Contratos, organización y datos.** Reutilizar el inventario existente;
   trazar cada capítulo/subtema a unidades didácticas, lecciones, objetivos por
   modalidad, actividades y recursos. Separar datos de controladores; establecer
   versiones, requisitos, evaluación y medios. Integrar UI y motor compartidos,
   preparar aislamiento por perfil, compatibilidad, migración y respaldo antes
   de sustituir guardados. Conservar originales y correspondencias explícitas.
2. **Apartados de la app, en este orden:**
   - **Inicio:** entrada desde cero, reanudación y siguiente paso basados en datos
     reales del perfil.
   - **Tu recorrido:** temas y unidades con referencias, requisitos y estados
     claros; tarjetas grandes, portada única por unidad y uso útil del espacio
     en PC, tableta y móvil. Distinguir catalogado, borrador, revisado y disponible.
   - **Estudio:** enseñanza, ejemplos, práctica guiada, recuperación independiente
     y aplicación; consigna, entrada, evaluación y feedback compartidos por
     familia. Respuesta escrita prioritaria, conversión al sistema solicitado,
     Enter, ayudas y composición IME; teclado y mouse completos.
   - **Repasos:** selección por objetivos/modalidades, requisitos y memoria con
     fechas reales; práctica inmediata y diferida distinguidas. Pregunta,
     respuesta/resultado y acción principal juntos en tamaños normales; ayuda a
     petición, reflow y zoom accesibles.
   - **Mi aprendizaje:** historial real y evidencia por unidad, subtema, objetivo
     y habilidad; aciertos, errores, omisiones, ayudas y correcciones separados.
     Porcentajes con denominadores, cobertura y ausencia de datos. Estimación de
     recuerdo solo con modelo, historial y validación apropiados.
   - **Ajustes y perfiles:** temas descubiertos desde archivos, preferencias,
     hasta cinco personas con progreso aislado, exportación/restauración y
     recuperación ante errores. Diferenciar perfiles locales de sincronización.
3. **Familias compartidas y contenido completo.** Completar las interacciones y
   evaluadores necesarios con casos representativos, y producir contenido por
   lotes: Fundamentos → N5 → N4 → N3 → N2 → N1, integrando campos temáticos y usos
   reales cuando sus requisitos estén disponibles. Empezar por vocales, vocales
   seguidas con palabras y fila K con aplicación; continuar hasta cubrir el resto.
   Respetar el orden pedagógico y los IDs del índice, sin confundir capítulos con
   unidades ni crear otro motor por bloque.
4. **Cada unidad y cada parte.** Definir objetivos/requisitos, presentar la
   novedad, explicar ejemplos, practicar con apoyo, retirar ayudas para recuperar,
   aplicar en contexto y conectar repasos. Completar subtemas con variantes,
   errores contrastivos, feedback, recursos y criterios de avance revisados.
   Todo subtema debe quedar vinculado al contenido que lo enseña/evalúa o a una
   carencia explícita; un encabezado o una plantilla rellena no es contenido listo.
5. **Imágenes y audio durante cada lote.** Una portada vectorial visualmente
   distinta por unidad real, seleccionada de recursos existentes con permisos;
   conservar estilo aprobado y evitar duplicados/recolores disfrazados de nuevos.
   Añadir imágenes didácticas, diagramas y audio claro según el objetivo. Mantener
   IDs, procedencia, licencia, hashes, accesibilidad y revisión por recurso.
   Revisar la pronunciación real; síntesis no equivale a revisión. Producir por
   lotes tras validar el mecanismo que los usa. Mantener el arte sin generación
   de IA conforme a la dirección acordada.
6. **Entrega y mantenimiento.** Cerrar funcionamiento compartido, contenido,
   recursos, perfiles, recuperación y documentación; entregar localhost usable y
   compilación de producción, con la preparación de despliegue definida por los
   requisitos del proyecto. Aplicar los controles pertinentes a cada cambio,
   validar catálogos completos y navegar las familias/estados afectados. Registrar
   evidencia, versiones, limitaciones y correcciones; preservar calidad al ampliar.

El orden marca qué apartado cerrar primero. Resolver antes cualquier dependencia
necesaria y paralelizar trabajo independiente, manteniendo esa secuencia visible.

### Orquestación eficiente

- El agente principal conserva contexto global, decide contratos, integra,
  revisa y mantiene el estado. Usar subagentes `gpt-6-luna` con esfuerzo `high`
  para encargos acotados cuando compensen coordinación y tokens.
- Respetar la concurrencia disponible: actualmente coordinador más dos
  subagentes. No mantenerlos ocupados por rutina ni fragmentar tareas pequeñas.
- Asignar responsabilidad exclusiva de archivos, entradas/salidas y criterio de
  cierre. Acordar contratos antes de implementar consumidores dependientes.
  Recordar a cada trabajador que comparte el repositorio y debe conservar
  ediciones ajenas. Usar agentes de solo lectura para investigación/revisión.
- Reutilizar agentes para seguimientos relacionados. Contexto nuevo y mínimo
  para tareas independientes; no reenviar todo el chat ni catálogos gigantes.
  Contar IDs, buscar, deduplicar y comparar hashes con herramientas/scripts.
- Investigar solo dudas nuevas o evidencia desactualizada: documentación/autores
  primarios, GitHub, foros y Reddit actuales cuando corresponda. Separar hechos,
  opiniones y límites; las afirmaciones promocionales no prueban calidad.

### Invariantes y documentación

- Mantener lectura, escucha, teclado, escritura manual, producción escrita y
  habla separadas. Ayudas/correcciones no acreditan recuperación independiente.
  Las rutas esenciales se completan con teclado/mouse; trazo/habla requieren
  criterios propios y no se califican mediante inferencias no validadas.
- Aceptar variantes revisadas según sentido y consigna. Reconocer respuestas
  válidas de otra dimensión sin falso fallo; respuestas abiertas/ambiguas con
  rúbrica y revisión, sin aprobarlas por similitud con un modelo. No inventar
  dominio, confianza, fechas, revisores ni resultados.
- Una fuente responsable por dato/regla: catálogos, configuración y contratos
  compartidos; paletas en los archivos de tema. Aplicar la regla sin hardcoding
  de `AGENTS.md`, reutilizar dependencias y evitar excepciones por unidad/palabra.
  No usar skills de UI ni rediseñar la dirección aprobada.
- Registrar cada capacidad nueva/modificada en su ficha: finalidad, contrato,
  reglas/fuentes, archivos, funciones, consumidores, cómo modificar, impacto en
  datos, comprobaciones y pendientes. Mantener `estado-actual.md` como estado
  único y el historial con enlaces breves; no copiar registros por cada chat.
- No mostrar minutos estimados, cuenta regresiva ni evaluar por velocidad.
  Contar cobertura real deduplicada; listas editoriales no son requisitos
  oficiales JLPT. Actividades útiles se ofrecen al cumplir sus requisitos.

### Autonomía y finalización

Continuar entre apartados y lotes sin pedir otra tarea por fila/unidad ni
confirmaciones rutinarias. Comunicar avances concretos. Si falta una fuente,
permiso, revisión o dato imprescindible, registrar la dependencia, avanzar las
partes independientes y solicitar únicamente lo necesario para desbloquearla.
Respetar los límites de ejecución y autorizaciones aplicables.

Declarar completa la goal solo cuando los apartados funcionan integrados, todo
el temario está desarrollado y trazado a contenido disponible con sus revisiones
y medios necesarios, existe una portada distinta por unidad, los perfiles y
respaldos funcionan y las comprobaciones/documentación están actualizadas.
Completar el inventario, una tanda, una demostración o solo el código no cierra
el alcance global. Las dependencias externas pendientes permanecen visibles y
no se sustituyen por aprobaciones ficticias.

## Consulta de criterios

La estructura de resultado verificable, límites y cierre sigue la
[guía oficial de goals](https://developers.openai.com/cookbook/examples/codex/using_goals_in_codex).
La decisión de delegar selectivamente considera la
[documentación de subagentes](https://learn.chatgpt.com/docs/agent-configuration/subagents):
el paralelismo requiere coordinación y no supone ahorro automático de tokens.
Los requisitos de producto y el orden anterior provienen del proyecto y del usuario.
