# Shirube — continuidad del proyecto

Lee `docs/continuidad-y-orden.md` antes de continuar trabajo. Actualiza su estado
al terminar un encargo; distingue propuestas, implementación y comprobaciones.
Para el alcance global y producción por lotes, lee también
`docs/construccion-del-curso-completo.md`: no reconstruir el motor por bloque.
Lee `docs/metodo-adaptativo-frecuencia-kanji-y-despliegue.md` para las decisiones
de aplicación temprana, frecuencia, JLPT, ritmo propio y migración local/nube.

## Preferencias y alcance

- Responder en español. No usar skills de UI.
- App de japonés para hasta cinco personas; teclado y mouse son vías completas.
- Priorizar respuestas escritas. No usar opción múltiple como evidencia principal.
- No producir todo el contenido multimedia antes de validar el flujo completo.
- No crear una goal ni otro chat sin petición explícita del usuario.
- No confundir capítulo del índice con bloque didáctico, lección lista o dominio.
- Ofrecer usos reales en cuanto sus requisitos por modalidad estén disponibles;
  no esperar a cerrar capítulos. Priorizar utilidad y frecuencia documentadas.
- No mostrar minutos estimados, cuenta regresiva ni calificar por velocidad.
- No presentar cantidades/listas editoriales de kanji como requisitos oficiales
  JLPT; contar cobertura real deduplicada y registrar fuentes.

## Fuentes del proyecto

- Índice editorial: `temario-oficial-japones.md`; desarrollo: `temario-01-*.md`
  hasta `temario-05-*.md`. Conservar identificadores y enlaces.
- Aprendizaje: `aprendizaje-por-bloques-y-dominio.md`,
  `evidencia-memoria-y-repasos.md`, `investigacion-prerrequisitos-evidencia.md`,
  `flujo-estudio-multimedia-y-evaluacion.md`.
- Base técnica iniciada: `package.json`, `scripts/`, `src/themes/`.
  Consultar el estado documentado antes de afirmar que la app funciona.

## Invariantes

- Separar lectura, escucha, entrada por teclado, escritura manual y habla.
- Pistas y correcciones no cuentan como recuperación independiente.
- Registrar intentos y fechas reales; no inventar confianza, dominio o repasos.
- Cada recurso necesita ID estable, procedencia, licencia y estado de revisión.
- Audio generado no equivale a pronunciación revisada.
- Colores semánticos centralizados y temas descubiertos desde archivos.
- Atajos compatibles con IME japonés; foco visible y controles accesibles.
- Verificar los cambios con comandos relevantes y navegación real antes de
  declararlos completos. Documentar errores y limitaciones pendientes.
