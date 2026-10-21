# Alcance N4 — G3

Orden de prerrequisitos y utilidad (N4.01→.40; [temario](../../temario-02-n5-n4.md)). `node scripts/build-lexicon-pool.mjs --check`: 5.187 candidatos N4; L confirma 62/62 lemas del dominio dentro del pool. K = ideogramas distintos en sus formas; se solapan entre dominios y no acreditan dominio. R/L = pasajes de lectura/escucha; la meta de escucha cuenta tareas independientes. Campos T según [temario-05](../../temario-05-campos-tematicos.md); IDs abreviados comparten prefijo `T`.

| Dominio · capítulos | Pool; K; lemas muestra | Patrones centrales | Pasajes R/L; tareas auditivas | T · campos |
|---|---|---|---|---|
| D01 · .01–.03 | L62; K70 安危規; 安全・危険 | P10: llana; Vて (secuencia/pedido/permiso/prohibición); deber | 3R+2L; 9 | .04.3 averías; .09.1–.2 peligro/señales; .11.2 instrucciones; .15.4 residuos; .19.2 convivencia |
| D02 · .04–.06 | L62; K71 経験旅; 経験・旅 | P10: experiencia/lista; deseo; plan/decisión/volición | 3R+2L; 9 | .01.4 trayectoria; .02.2 visitas; .07.6 destinos; .10.2–.3 estudio/cursos; .18.3 decisiones |
| D03 · .07–.09 | L62; K82 技術世; 技術・世話 | P10: potencial; favores; んです; causa/petición | 3R+2L; 9 | .02.3 favores; .10.2 dificultades; .11.2 solicitudes; .18.6 causalidad; .19.5 registro; .20.5 colocaciones |
| D04 · .10–.12 | L62; K80 例特一; 特に・一方 | P8: conexiones/contraste; relativas; comparación | 3R+1L; 4 | .03.2 tiempo; .06.2 comparación; .14.2 exposiciones; .20.1 significado/.4 polisemia/.8 lecturas kanji |
| D05 · .13–.16 | L62; K91 意外一; 考え方・台風 | P8: condicionales; consejo; apariencia/conjetura/cita | 3R+1L; 4 | .08.1 síntomas; .09.1 peligro; .15.1 clima; .17.1 fuente/cronología; .18.1 emoción/.6 causalidad |
| D06 · .17–.20 | L62; K69 通知中; 通知・中止 | P8: pasiva/causativa; orden/prohibición; aviso | 3R+1L; 4 | .09.2 señales; .11.2 instrucciones/permiso; .13.3 reglas; .19.2 costumbres |
| D07 · .21–.24 | L62; K83 申受付; 受付・住所 | P7: honorífico/humilde; favores; atención | 1R; 3 | .08.2 consulta/farmacia; .11.5 clientes/cortesía; .12.1–.3 mostrador/envíos/documentos; .19.1 tratamientos |
| D08 · .25–.26 | L62; K73 着駅前; 着く・途中 | P7: secuencia/tiempo; simultaneidad; preparar/cerrar | 1R; 3 | .04.3 averías; .07.1–.3 transporte/ruta/alojamiento; .09.6 barrio; .10.2 objetivos; .12.2 servicios |
| D09 · .27–.30 | L62; K61 変新十; 変・十分 | P7: cambio; grado/facilidad; transitividad; nominales/preguntas/indefinidos | 1R; 3 | .04.2 rutinas; .16.1–.3 dispositivo/acceso/configuración; .18.1/.3 emoción/decisión; .20.1/.4/.5/.8 significado/polisemia/colocación/kanji |
| D10 · .31–.34 | L62; K79 皆音光; 用意・理由 | P7: evidencia/conjetura; posibilidad; tiempo; propósito/conectores | 1R; 4 | .03.2/.4 tiempo/intervalos; .15.5 conservación; .17.1/.8 fuente/hecho/opinión; .18.6 causalidad |
| D11 · .35–.38 | L62; K82 趣味柔; 趣味・柔道 | P7: deseo; inicio/continuidad; estado/trayectoria/hábito | 1R; 4 | .01.5 personalidad/cambios; .02.3 preferencias/planes; .13.1 aficiones; .18.1/.3 deseo/motivación |
| D12 · .39–.40 | L62; K88 嬢宅存; お嬢さん・承知 | P7: petición deferente; permiso; registro e integración | 1R; 4 | .11.5 clientes/cortesía; .12.1–.3 ventanilla/documentos/citas; .19.1/.5 tratamientos/estatus/registro; .20.7 frecuencia/registro |

**Cierre medido (`metrics.mjs`, 2026-10-21):** 744 lemas (−0,8 % de 750), 100 patrones, 134 lecciones + 13 repasos (+3,1 % vs. ≈130), 24R+9E=33 pasajes (+10 %, límite D13) y 60/60 tareas auditivas. Los nueve pasajes de escucha añaden contexto a la meta de tareas. Los 244 IDs N4 tienen disposición: 242 `partial-in-demo`; N4.03.6 y N4.07.6 `planned`. Simulación F→N4 completa sin bloqueos. Los 75 refs N4 siguen `planned` por VOICEVOX offline; no hay audio reproducible ni revisión humana acreditada.
