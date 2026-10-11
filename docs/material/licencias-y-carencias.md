# Permisos comprobados y carencias delimitadas

2026-10-11. Esta auditoría registra procedencia; no convierte borradores en material
publicable ni atribuye derechos sobre datos ajenos al proyecto.

1. OpenJLPT: snapshot `0d1d3410bec90bd4098a7c72de820543cb4f707c`, versión 0.3.0.
   LICENSE y NOTICE retenidos en `kanji/upstream/`, con hashes. Derivado candidato
   bajo [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/), atribuido
   a OpenJLPT, Jonathan Waller, JMdict y KANJIDIC2/EDRDG. Modificaciones: extracción
   mínima de relaciones léxicas, exclusión de frases, normalización y conteos.
2. EDRDG: [declaración primaria consultada](https://www.edrdg.org/edrdg/licence.html)
   confirma CC BY-SA 4.0 para componentes japoneses/ingleses y exige atribución,
   documentación y actualización. Copyright James William Breen y EDRDG; no
   reclamar derechos sobre el extracto. Snapshot upstream: JMdict creado
   2026-09-29; KANJIDIC2 creado 2026-09-29, versión de base 2026-272. Antes de
   publicar la app definir actualización regular y fuentes accesibles. El snapshot
   sirve para reproducir auditoría, no para ofrecer diccionario indefinidamente
   congelado. No se importan traducciones de otros idiomas ni códigos SKIP.
3. Waller: licencia CC BY declarada por OpenJLPT/NOTICE y meta; asignaciones
   verificadas contra sus snapshots. La consulta directa a tanos.co.uk falló
   (web: 502; consulta local: DNS). **No se verificó independientemente en el sitio
   original la versión exacta de CC BY.** Conservar esta carencia antes de
   redistribución pública; no llamar licencia original plenamente auditada.
   Alternativa: inventario KANJIDIC2 licenciado con bandas de autoría propia
   documentada, sin fingir N3 a partir del antiguo campo JLPT 1–4. Mantener los
   candidatos actuales trazables permite revisión sin repetir extracción.
4. CEJC/BCCWJ: no importados. Permisos por archivo/uso concreto y acceso vigente
   pendientes antes de incorporar frecuencias. No almacenar valores inventados.
   Alternativa inmediata: selección manual por utilidad claramente etiquetada;
   evidencia de uso/frecuencia se añade al obtener permiso verificable.
5. Irodori/Marugoto/JF/JLPT: consulta y enlaces para diseño. No se copian preguntas,
   grabaciones, ilustraciones ni textos enteros en los catálogos de Shirube. Uso
   docente gratuito no equivale automáticamente a redistribución en una app.
6. Muestras originales: redactadas por IA para Shirube, estado borrador. Ninguna
   persona nativa las ha aprobado. Audio, imágenes y diagramas nuevos no existen;
   autor/proveedor, permiso y revisión quedan pendientes al producirlos.

Ampliación acotada: snapshot oficial JMdict NG 1.10 creado el 2026-10-11,
con manifiesto/hash y licencia EDRDG. De 550 caracteres sin palabras enlazadas en
OpenJLPT, cubre 545 mediante 1611 relaciones mecánicas compatibles. Las etiquetas
de prioridad de diccionario no se convierten en frecuencia oral ni de examen.
Quedan cinco candidatos N1 sin palabra/lectura en esa fuente: 崚、彪、晟、舜、赳.
No se inventan palabras ni se exige enseñarlos: revisar utilidad para los objetivos
y excluirlos del lote obligatorio si no corresponde. Si se seleccionan para
nombres, buscar fuente de nombres con permiso y lectura concreta antes de autoría;
no inferir lectura de palabra a partir de una lectura aislada KANJIDIC2. Esta
carencia queda identificada sin abrir una tercera extracción indefinida.

Carencias del inventario: 3 enlaces palabra sin lectura JMdict se excluyen;
4 registros mínimos sin ID JMdict no contribuyen relaciones aprobables; algunas
palabras/lecturas no resultan adecuadas para su banda o sentido sin selección
pedagógica. Los 172 suplementos siguen una regla computacional explícita, no una
lista oficial. Los conteos de caracteres no miden lecturas enseñadas ni kanji listos.

Carencias de producción: afinar objetivos heurísticos y requisitos de las futuras
actividades, redactar y revisar variantes, producir medios seleccionados, pilotar
evaluadores/repaso y navegar la app cuando exista el flujo. El DAG comprobado es
solo el de muestra; la matriz total conserva perfiles y pendientes concretos. No
se declara implementado, probado en navegador ni listo un motor de aprendizaje.
