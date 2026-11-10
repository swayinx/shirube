# Rediseño Estructural de Shirube — Fase 1 (Solo Plan)

Rediseño completo de la arquitectura de interfaz, sistema de navegación, jerarquía tipográfica y separación estricta entre **Inicio** y **Modo Estudio (Escenario Focal)** para eliminar el aspecto de cajas apiladas y corregir los cinco defectos diagnosticados en el código actual.

> [!IMPORTANT]
> **FASE 1 — SOLO PLAN (Sin tocar código de la aplicación todavía)**
> Este documento responde punto por punto a los 6 apartados solicitados a partir de la inspección real de los archivos del proyecto (`src/app/`, `src/course/`, `src/themes/`, `prototipo-ui/`, `server.ts`). Ningún archivo de código se modificará hasta que apruebes este plan.

---

## 1. Diagnóstico de lo actual (Vistas, Componentes y Causas Exactas)

### Nota sobre el stack real del repositorio
Aunque el flujo conceptual equivale a una app web de estudio con plantillas y rutas, el código real del repositorio está construido en **TypeScript + React 19 + Tailwind CSS v4 + Vite** con servidor backend en `server.ts` (Express) y estado persistente en `src/course/session.ts` y `prototipo-ui/use-profile-session.ts`. Todas las referencias siguientes apuntan a los archivos y líneas exactas del repositorio actual.

### Inventario de vistas actuales y componentes que las renderizan

| Vista actual | Componente responsable | Qué muestra hoy (y por qué falla visualmente) |
| :--- | :--- | :--- |
| **Marco global y barra superior** | `src/app/ShirubeStudioApp.tsx` (líneas `245–363`) | Cabecera horizontal fija con logo + contador `"Top 1000: 0/57"`, 5 pestañas centrales (`Estudiar`, `Kana`, `Kanji`, `Niveles`, `Repasos`), selector de tema, buscador `⌘K` y botón de ajustes. Mantiene exactamente la misma silueta que todas las versiones anteriores. |
| **Inicio (`!inStream`)** | `src/app/views/HyperfocusStudyView.tsx` (líneas `335–553`) | Mezcla el botón de continuar con contenido de estudio interno: lista de chips de la lección (`あお 0/3`), contadores `"Top 1000 (Fundamentos)"` y una segunda columna completa con la explicación gramatical de `あお vs あおい` y kanjis (`青`, `青い`). |
| **Estudio activo — Observación (`inStream`, `phase === 'teaching'`)** | `src/app/views/HyperfocusStudyView.tsx` (líneas `627–870`) | Dos cajas `bg-surface` paralelas: a la izquierda el carácter con etiqueta `"Top #245 de 1000"` y significado entre `«...»`; a la derecha bloques de ecuación y contraste que muestran kanjis no enseñados (`青`, `青い`). |
| **Estudio activo — Escritura (`inStream`, `phase === 'practice'`)** | `src/app/views/HyperfocusStudyView.tsx` (líneas `873–1013`) | Tarjeta de respuesta escrita con input Romaji → Hiragana, que usa exactamente el mismo fondo `bg-surface` que las fichas de observación. |
| **Tabla de Kana (`Kana`)** | `src/app/views/KanaMatrixView.tsx` (líneas `68–431`) | Cuadrícula Gojūon 5×10 a la izquierda e inspector lateral a la derecha con textos entre `«...»`. |
| **Kanji y Formas (`Kanji`)** | `src/app/views/KanjiAndFormsView.tsx` (líneas `200–524`) | Cuadrícula de 16 tarjetas de kanji (con etiquetas `"Top #245"` y `«...»`), pestaña de familias morfológicas y pestaña de frases. |
| **Niveles (`Niveles`)** | `src/app/views/SyllabusView.tsx` (líneas `38–405`) | Lista vertical de las 6 etapas y 14 pasos con contadores `"Palabras Top 1000 más comunes"` y chips con rangos `#245`. |
| **Repasos y Ajustes (`Repasos` / `Ajustes`)** | `src/app/views/ReviewsAndSettingsView.tsx` (líneas `27–292` y `294–588`) | Ejecutor de repaso espaciado FSRS + tabla de estabilidad, y vista de temas/perfiles/respaldo JSON. |

---

### Diagnóstico de los 5 problemas concretos (Archivo, Línea y Causa)

#### A. Aparece `"Top 1000"` en la UI (`Top 1000: 0/57`, `Top 1000 (Fundamentos)`)
- **De dónde sale**:
  1. `src/course/mastery-confidence.ts` (líneas `1546–1604` y `1692–1724`): define el diccionario `CORE_1000_RANKS` (57 palabras del curso presentes en el corpus de las 1.000 palabras más frecuentes del japonés BCCWJ) y la función `computeGlobalCorpusSummary(session)`.
  2. `src/app/ShirubeStudioApp.tsx` (línea `281`): imprime `Top 1000: {corpus.masteredCore1000Words}/{corpus.totalCore1000Words}` debajo del nombre de la app en la barra superior.
  3. `src/app/views/HyperfocusStudyView.tsx` (líneas `414` y `546`): imprime `Top 1000 (Fundamentos) 0/14 sabidas` y `Total Top 1000 sabidas: 0/57` en la pantalla de Inicio.
  4. `src/app/views/SyllabusView.tsx` (líneas `79` y `193`): imprime `Palabras Top 1000 más comunes` y `Top 1000: 0/14 sabidas`.
- **Qué significa (y por qué falla)**: Intentaba indicar cuántas palabras esenciales del japonés cotidiano domina el usuario, pero la etiqueta críptica `"Top 1000: 0/57"` en la cabecera y en el inicio **no se explica por sí sola** (parece un marcador de un juego o ranking sin sentido).
- **Corrección**: Se elimina de la cabecera global y del Inicio. En la vista de Ruta/Progreso se reemplaza por el indicador autoexplicativo: **`Palabras esenciales sabidas: X de 57 (del vocabulario básico japonés)`**.

#### B. Aparece `"Top #245"` (`Top #245 de 1000`)
- **De dónde sale**:
  1. `src/course/mastery-confidence.ts` (línea `1577`): `ao: { rank: 245, groupEs: 'Sustantivo de color' }`.
  2. `src/app/views/HyperfocusStudyView.tsx` (líneas `638–642`): renderiza `<span ...>Top #{itemCoreRank.rank} de 1000</span>` en la esquina superior derecha de la ficha de observación.
  3. `src/app/views/KanjiAndFormsView.tsx` (línea `311`): renderiza `Top #{primaryRank}` en cada tarjeta de kanji.
  4. `src/app/views/SyllabusView.tsx` (línea `320`): renderiza `#{rank.rank}` dentro de cada chip de palabra.
- **Qué significa (y por qué falla)**: Es el puesto estadístico (`#245`) de la palabra en un corpus lingüístico. Durante el estudio de una ficha **no aporta absolutamente nada para aprender o recordar la palabra** y añade ruido numérico innecesario.
- **Corrección**: Se elimina por completo de las fichas de estudio, de los chips de lección y de las tarjetas de kanji.

#### C. Aparecen los caracteres `«...»` (`>><<`) en la sección de estudio
- **De dónde sale y causa técnica**:
  - **No es HTML escapado ni Markdown roto**: son caracteres literales de **comillas angulares (`«` y `»`)** concatenados manualmente en las plantillas JSX y en el generador de fórmulas para intentar destacar traducciones o lecturas en lugar de usar tipografía y contenedores CSS.
  - **Líneas exactas**:
    - `src/app/views/HyperfocusStudyView.tsx`: líneas `469` (`¿Cuándo usar «あお» vs «あおい»?`), `494` (`«el color azul»`), `536` (`(«azul»)`), `540` (`(«casa azul»)`), `670–671` (`«${activeItem.meaning}»` / `Sonido «${activeItem.romaji}»`), `905` (`«${practiceItem.meaning}»`), `933` (`«aoi» → «あおい»`).
    - `src/course/mastery-confidence.ts`: líneas `1785`, `1786`, `1793`, `1801`, `1804`, `1825`, `1826`, `1833`, `1835`, `1840`, `1842`, `1861`, `1890`, `1896`.
    - `src/app/views/KanjiAndFormsView.tsx`: líneas `343`, `395`, `467`, `505`.
    - `src/app/views/KanaMatrixView.tsx`: líneas `297`, `314`, `329`.
    - `src/app/views/ReviewsAndSettingsView.tsx`: líneas `163`, `271`.
- **Corrección**: Erradicar el 100 % de los caracteres `«` y `»` en todos los archivos. Diferenciar significado, lectura y sonido mediante **peso tipográfico (`700`), tamaño, etiquetas de rol en versalitas y bloques de color**, nunca con signos `« »`.

#### D. Los Kanji se muestran fuera de contexto y sin que el usuario los pida
- **Dónde se renderizan y cuándo**:
  1. `src/course/mastery-confidence.ts` (función `buildFormulaForItem`, líneas `1785–1835`): inyecta `kanji: '青'`, `kanji: '青い'` y `kanji: '家'` en las fórmulas de los ítems `ao`, `aoi` e `ie` de la Lección 2 (`lesson-f01-palabras`, Etapa Fundamentos), donde el alumno **solo ha aprendido las 5 vocales en hiragana**.
  2. `src/app/views/HyperfocusStudyView.tsx`:
     - En **Inicio** (líneas `484` y `519`): muestra `ao · 青` y `aoi · 青い`.
     - En **Estudio — Observación** (líneas `759–763`, `787–791`, `825–829`): muestra `({itemFormula.result.kanji})`, `Kanji: 青` y `Kanji: 青い` directamente en la ficha.
- **Por qué falla**: Viola el principio $i+1$ del curso: muestra ideogramas que el usuario aún no sabe leer ni tienen relación con su tarea actual (aprender hiragana y la diferencia entre el sustantivo `あお` y el adjetivo `あおい`).
- **Corrección**:
  - En las lecciones de Hiragana/Vocabulario inicial, **nunca renderizar el kanji por defecto**.
  - Si una palabra tiene escritura en kanji que se verá más adelante, solo se muestra si: (a) el kanji ya pertenece a una lección completada/actual de kanji, o (b) el usuario pulsa explícitamente un botón discreto **`Mostrar kanji futuro (opcional)`**.

#### E. Las "fichas de observación" no tienen contraste ni separación visual del fondo
- **Dónde ocurre**:
  - `src/app/views/HyperfocusStudyView.tsx` (líneas `632` y `646`): la ficha usa `bg-surface border border-line` sobre `bg-canvas`. En los temas JSON (`src/themes/*.json`), la diferencia de color entre `bg` y `surface` es mínima y el borde es de `1px`, haciendo que la ficha de observación parezca un bloque plano más del fondo y sea visualmente idéntica a la pantalla de inicio o de configuración.
- **Corrección**:
  - La **Ficha de Observación** pasa a ser una **lámina focal elevada de alto contraste** con cabecera de color semántico propio (`MODO OBSERVACIÓN · APRENDE LA PIEZA`), borde superior de acento grueso (`border-t-4 border-brand`), superficie contrastada con sombra nítida y separación clara entre el **Lienzo del Carácter (oscuro/acentuado)** y el **Bloque de Regla/Uso (claro/estructurado)**.

---

## 2. Mapa de Contenido: Qué pertenece a Inicio vs Qué pertenece a Estudio

Hoy la vista `HyperfocusStudyView.tsx` (`!inStream`) mezcla elementos de estudio dentro de Inicio. Esta es la reclasificación estricta:

| Bloque actual hoy en "Inicio" | Destino correcto | Justificación en una línea |
| :--- | :--- | :--- |
| **Botón principal de acción (`Continuar Paso X`) + título de la unidad actual y barra de progreso del paso** | **INICIO** | Es el único disparador que necesita el usuario al abrir la app para retomar su sesión en un clic sin tener que elegir. |
| **Resumen compacto de estado del usuario (Paso actual X de 14, Repasos listos hoy)** | **INICIO** | Orienta al alumno en 2 segundos sobre dónde está en el curso y si tiene repasos pendientes. |
| **Tira de chips con todas las palabras/sílabas de la lección (`あお el color azul 0/3`, `あおい 0/3`...)** | **ESTUDIO** | Previsualizar todas las piezas en el inicio abruma antes de empezar; las piezas deben descubrirse una a una dentro de la sesión de estudio. |
| **Panel derecho `"Notación Estructural · Fórmula ¿Cuándo usar あお vs あおい?"`** | **ESTUDIO** | Es contenido didáctico específico de la Lección 2; mostrarlo fijo en el Inicio contamina la portada y no aplica cuando el usuario está en otra lección. |
| **Cajas `"Top 1000 (Fundamentos)"`, `"Kanji (Fundamentos)"`, `"Kana"` con conteos parciales** | **RUTA / PROGRESO** | Son métricas de auditoría curricular que distraen del botón de estudiar; pertenecen a la vista de Mapa del Curso. |

---

## 3. Propuesta de Dirección Visual: «Panel Técnico de Estudio con Escenario Focal» (Estilo Linear / WaniKani / Readwise Reader)

### Justificación para estudiar contenido denso
Para aprender un sistema de escritura y gramática sin saturarse, la interfaz debe separar físicamente **dos modos cognitivos**:
1. **Navegación de control (Consola Lateral Izquierda fija)** cuando estás fuera de sesión.
2. **Escenario Focal de Estudio (Pantalla limpia de tarjeta única centrada, sin barra superior ni pestañas visibles)** cuando estás aprendiendo o respondiendo una ficha.

### Qué NO se parece en absoluto a la versión actual
1. **Desaparece la barra de navegación superior horizontal**: Se elimina por completo el `<header>` superior con logo + 5 píldoras centrales + selector de tema que ha tenido la app en todas las versiones previas.
2. **Arquitectura de Barra Lateral Izquierda (`Sidebar` vertical de 220px) + Lienzo Principal**:
   - En las vistas generales (`Inicio`, `Mapa del Curso`, `Tabla Kana`, `Catálogo Kanji`, `Repasos`, `Ajustes`), la navegación vive en un **riel vertical izquierdo fijo**, limpio y técnico.
   - Al pulsar **`Entrar a Estudiar`**, la barra lateral **se oculta por completo** y la pantalla entra en **Modo Escenario Focal (100 % centrada en la ficha actual)**, de modo que no hay pestañas ni menús compitiendo con tu atención.
3. **Fichas de Observación con Doble Contraste (Anverso/Regla) en lugar de dos cajas grises iguales**:
   - La ficha de estudio ya no son dos cajas simétricas del mismo color que el fondo. Es una **Tarjeta Técnica Bicolor** con una **Cabecera de Modo** (`OBSERVA Y ESCUCHA` en tono acento vs `ESCRIBE DE MEMORIA` en tono verificación), un **Pedestal Tipográfico Gigante** para el carácter japonés, y a su lado un **Panel de Desglose Limpio** sin un solo kanji no enseñado, sin comillas `« »` y sin etiquetas `"Top #245"`.

---

## 4. Cambios Estructurales Propuestos

```
┌──────────────────────────────────────────────────────────────────────────────┐
│ MODO A: CONSOLA DE INICIO Y CONSULTA (Con Barra Lateral Vertical Izquierda)  │
├────────────────────┬─────────────────────────────────────────────────────────┤
│  SHIRUBE           │                                                         │
│  Paso 2 de 14      │   ┌─────────────────────────────────────────────────┐   │
│ ────────────────── │   │  PASO ACTUAL · 2 DE 14                          │   │
│  ▸ Inicio          │   │                                                 │   │
│    Mapa del Curso  │   │  Palabras con vocales y diferencia ao / aoi     │   │
│    Tabla Kana      │   │  Progreso del paso: ████░░░░░░ 2 de 6 fichas    │   │
│    Kanji           │   │                                                 │   │
│    Repasos (1)     │   │  [ ▶ ENTRAR AL MODO ESTUDIO (Pulsa Enter ↵) ]   │   │
│ ────────────────── │   └─────────────────────────────────────────────────┘   │
│    Tema / Ajustes  │                                                         │
└────────────────────┴─────────────────────────────────────────────────────────┘

┌──────────────────────────────────────────────────────────────────────────────┐
│ MODO B: ESCENARIO FOCAL DE ESTUDIO (Sin barra lateral ni menús de distracción)│
├──────────────────────────────────────────────────────────────────────────────┤
│  [× Salir al Inicio]        Paso 2 · Ficha 1 de 6        [●●○○○○]            │
│                                                                              │
│  ┌───────────────────────────────┬────────────────────────────────────────┐  │
│  │  ETAPA 1 · OBSERVA Y ESCUCHA  │  CÓMO FUNCIONA ESTA PALabra            │  │
│  │  (Borde y cabecera de acento) │                                        │  │
│  │                               │  [ あ (a) ] + [ お (o) ] = あお (ao)   │  │
│  │            あお               │                                        │  │
│  │       [ 🔊 escuchar ao ]      │  DIFERENCIA CLAVE EN ESTE PASO:        │  │
│  │                               │  ┌──────────────────┬────────────────┐ │  │
│  │       el color azul           │  │ あお (ao)        │ あおい (aoi)   │ │  │
│  │     Sustantivo (nombre)       │  │ Nombre del color │ Adjetivo (-い) │ │  │
│  │                               │  │ No va directo    │ Va directo:    │ │  │
│  │  Memoria: [○][○][○] Sin probar│  │ ante sustantivo  │ あおい いえ ✓  │ │  │
│  │                               │  └──────────────────┴────────────────┘ │  │
│  │  [← Ant.] [Siguiente · Enter] │  [Ver kanji futuro (opcional)]         │  │
│  └───────────────────────────────┴────────────────────────────────────────┘  │
└──────────────────────────────────────────────────────────────────────────────┘
```

### Detalle de los cambios estructurales
1. **Navegación**:
   - Se **elimina** la barra superior horizontal.
   - Se **crea** un riel vertical izquierdo (`220px` en escritorio, barra inferior compacta en móvil) que **desaparece automáticamente** cuando el usuario entra al **Modo Estudio (`inStream === true`)**.
2. **Inicio Minimalista Puro**:
   - En `Inicio` **solo** existe la tarjeta focal del paso actual con el botón grande `Entrar al Modo Estudio · Enter ↵` y, debajo, dos indicadores limpios (`Paso X de 14` y `Repasos listos`). Cero explicaciones gramaticales sueltas, cero listas de chips de vocabulario, cero rankings.
3. **Disposición de las Fichas de Estudio (Una a una en Escenario Focal, Cero Scroll en PC)**:
   - Cuando el usuario pulsa `Entrar al Modo Estudio`, pasa a pantalla completa focal:
     - **Mitad Izquierda (Tarjeta de Pieza con Alto Contraste)**: Borde superior grueso de color semántico (`border-t-4 border-brand`), fondo diferenciado, carácter gigante (`72px`), botón de audio claro (`Escuchar pronunciación · Espacio`), traducción limpia en negrita **sin comillas `« »`**, medidor visual de 3 círculos (`[●][○][○]`) y botones `Anterior` / `Siguiente · Enter ↵`.
     - **Mitad Derecha (Desglose Claro de la Ficha Actual)**: Muestra paso a paso las sílabas que forman la palabra (`[あ (a)] + [お (o)] = あお`) y, cuando la ficha tiene un par contrastivo como `あお` vs `あおい` o `いえ` vs `いいえ`, dos tarjetas comparativas limpias que explican qué función cumple cada una y cómo se unen (`あおい いえ = casa azul ✓`).
4. **Política estricta de Kanji ($i+1$)**:
   - En las fichas de estudio de Hiragana y vocabulario inicial, **no se muestra ningún kanji por defecto**.
   - Si el ítem tiene un kanji asociado que se aprenderá en niveles posteriores, aparece únicamente un botón discreto colapsado: `Mostrar kanji de referencia futura (opcional)` para quien tenga curiosidad, sin contaminar la vista principal.
5. **Componentes que se eliminan, fusionan o crean**:
   - **Eliminados**:
     - Cabecera horizontal superior (`<header>` en `ShirubeStudioApp.tsx`).
     - Insignias `Top 1000: 0/57` y `Top #245 de 1000` en cabecera, fichas de estudio y tarjetas de kanji.
     - Panel derecho de gramática incrustado en la pantalla de Inicio (`!inStream`).
     - Tira de chips de vocabulario en la pantalla de Inicio.
     - Todas las comillas angulares `«` y `»` del proyecto.
   - **Nuevos / Rediseñados**:
     - Riel de navegación lateral (`Sidebar`) que se oculta durante el estudio activo (`inStream`).
     - Pantalla de **Inicio Focal** de una sola tarjeta centrada.
     - **Ficha de Observación de Alto Contraste** con separación cromática neta respecto al lienzo y revelación opcional de kanji futuro.

---

## 5. Lista de Archivos a Modificar y Qué Cambia en Cada Uno

| Archivo | Cambios exactos a realizar |
| :--- | :--- |
| `src/app/ShirubeStudioApp.tsx` | Eliminar el `<header>` superior horizontal y el contador `"Top 1000: 0/57"`. Implementar el nuevo layout de **Barra Lateral Izquierda (`aside`) + Lienzo Principal**, ocultando la barra lateral cuando `inStream === true` para que el Modo Estudio sea una vista inmersiva limpia. |
| `src/app/views/HyperfocusStudyView.tsx` | 1) Separar **Inicio (`!inStream`)** de **Estudio (`inStream`)**: dejar en Inicio únicamente la tarjeta limpia de continuar sesión sin chips ni fórmulas de la Lección 2. 2) En Estudio, rediseñar la **Ficha de Observación** con borde superior de acento, fondo contrastado y tipografía sin `« »`. 3) Eliminar `"Top #245 de 1000"`. 4) Ocultar cualquier kanji no enseñado tras un botón opcional colapsado. |
| `src/course/mastery-confidence.ts` | Eliminar todas las comillas `«` y `»` en `buildFormulaForItem` y textos descriptivos. Añadir un indicador booleano `kanjiTaughtInCurrentStage` para no mostrar kanjis fuera de contexto. |
| `src/app/views/KanjiAndFormsView.tsx` | Eliminar las etiquetas `"Top #..."` y todas las comillas `« »` de las tarjetas de kanji, familias morfológicas y ecuaciones de frases; adaptar la cabecera al nuevo layout con barra lateral. |
| `src/app/views/KanaMatrixView.tsx` | Eliminar todas las comillas `« »` en el inspector de caracteres y adaptar el espaciado al nuevo contenedor con barra lateral. |
| `src/app/views/SyllabusView.tsx` | Eliminar la jerga `"Top 1000"` y los rangos `#245` de los chips; mostrar el progreso por etapa en español claro (`Vocabulario básico aprendido`, `Kanji del nivel`). |
| `src/app/views/ReviewsAndSettingsView.tsx` | Eliminar las comillas `« »` restantes y unificar el estilo del ejecutor de repasos con la nueva Ficha de Verificación de alto contraste. |

---

## 6. Riesgos Técnicos y Cómo se Mitigan

1. **Regla de colores semánticos (`npm run check:themes`)**:
   - *Riesgo*: `scripts/check-themes.mjs` falla si se introduce cualquier color hexadecimal/RGB directo fuera de `src/themes/*.json`.
   - *Mitigación*: Todo el alto contraste de la nueva barra lateral y de las Fichas de Observación se construye exclusivamente con las variables del contrato (`bg-canvas`, `bg-surface`, `bg-surface-alt`, `bg-brand`, `bg-brand-soft`, `border-brand`, `bg-ok-soft`, `text-ink`, `text-brand`), garantizando compatibilidad con los 6 temas y aprobación de `check:themes`.
2. **Persistencia de sesión, perfiles y rutas del servidor (`server.ts` / `session.ts`)**:
   - *Riesgo*: Romper el estado guardado del usuario (`localStorage` / API de sincronización), el avance con `Enter` o la conversión Romaji → Hiragana al cambiar la estructura visual.
   - *Mitigación*: No se alteran las firmas de `Session`, `recordAnswer`, `advanceTeaching`, `beginLessonPractice` ni los endpoints de `server.ts`. Todos los atajos de teclado (`Enter`, `Espacio`, `←/→`) se mantienen conectados a los mismos manejadores.
3. **Altura en pantallas de PC sin scroll vertical**:
   - *Riesgo*: Que al añadir mayor separación visual en la Ficha de Observación aumente el alto total y aparezca scroll vertical en portátiles (`680px–720px` de alto).
   - *Mitigación*: Al eliminar la barra superior horizontal de `56px` y ocultar la barra lateral durante el estudio, ganamos **56px extra de altura vertical** para el Escenario Focal de Estudio, asegurando que toda la ficha quepa en `< 620px` de alto con cero scroll.
