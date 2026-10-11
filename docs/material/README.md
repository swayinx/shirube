# Material de Shirube: especificación y auditoría F–N1

2026-10-11. Entrega de especificación/catálogos/muestras. El curso completo **no está
redactado, revisado ni disponible**. Las seis modalidades y los estados se conservan
separados; el índice abarca también campos transversales T.

1. [Especificación compartida](especificacion.md): objetivos, lección lista,
   vocabulario/kanji, medios, evaluación, evidencias y repaso.
2. [Cobertura](cobertura-resumen.md) y [matriz total](cobertura.json): 258 capítulos,
   1604 IDs explícitos, familias y perfiles propuestos; requisitos finos para autoría.
3. [Aplicación](casos.json): tres casos por F/N5/N4/N3/N2/N1, con bases, novedad,
   tarea, apoyos, evidencia y transferencia/repaso.
4. [Conversaciones](dialogos.json): dos por N5–N1 y dos microinteracciones F;
   [revisión de borradores](revision-linguistica.md) y matriz de situaciones en
   [producción](produccion.md). Audio planificado, no generado/revisado.
5. [Muestras de fichas/lección](muestras.json): seis selecciones léxicas y un
   paquete con explicación, guía, prueba, variantes, transferencia y repaso.
6. [Kanji](kanji/INVENTARIO.md): 2383 candidatos deduplicados, conteos por banda,
   lecturas/palabras vinculadas, fuentes fijadas y discrepancias; [atribución](kanji/README.md).
7. [Fuentes](fuentes.json), [licencias/carencias](licencias-y-carencias.md),
   [auditoría ejecutada](auditoria.json) y [estado/aceptación](estado.md).

Comprobar offline desde la raíz del proyecto:

```sh
node scripts/material-cobertura.mjs
python3 scripts/material-kanji.py
python3 scripts/material-audit.py
```

Los dos primeros regeneran derivados deterministas; el tercero contrasta catálogos,
referencias, muestras, estados y DAG de muestra. No valida naturalidad, dominio,
licencias no consultables ni funcionalidad de app. No se añadieron dependencias.
Próxima producción: P1 del plan; autoría masiva e implementación no forman parte
de esta goal. No volver a extraer ni investigar todo en cada continuación.
