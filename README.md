# Shirube (標) — Curso de japonés por bloques y frecuencia para hispanohablantes

Aplicación web privada de japonés (**React 19, TypeScript, Vite 6, Tailwind CSS v4, `ts-fsrs`, `wanakana`, `IndexedDB`**) orientada a la recuperación escrita activa desde `Fundamentos` hasta `N1`, con cobertura real medida frente a **JMdict (`nf01` / `nf02`)** y **KANJIDIC2 (`freq 1–2501`)**.

---

## 1. Requisitos del entorno local

- **Node.js**: `>= 22.0.0` (compatible con `--experimental-strip-types` y `node --test`)
- **Gestor de paquetes**: `npm` (incluido con Node.js) o `bun`

---

## 2. Instalación y ejecución en local

```bash
# 1. Instalar dependencias
npm install

# 2. (Opcional) Copiar variables de entorno de ejemplo
cp .env.example .env

# 3. Iniciar servidor de desarrollo en http://localhost:3000
npm run dev
```

---

## 3. Arquitectura del proyecto

```text
├── DESIGN.md                              # Especificación de diseño y wireframes ASCII vigentes
├── AGENTS.md                              # Invariantes pedagógicos, de temas y de fuentes
├── scripts/
│   ├── generate-audio.mjs                 # Generador determinista de audio WAV (254 archivos, 0 llamadas externas)
│   ├── build-completeness-batches.mjs     # Empaquetador de lotes curriculares Lotes 1 a 7 (555 pasos generados)
│   ├── audit-content.mjs                  # Auditoría cuantitativa del temario -> docs/completitud/*
│   ├── check-content.mjs                  # Guardia de calidad curricular y unicidad de pistas
│   ├── check-themes.mjs                   # Guardia de contratos de temas y colores semánticos
│   └── check-jp-tags.mjs                  # Guardia de envoltura <Jp lang="ja"> para texto japonés
├── src/
│   ├── audio/                             # Manifiesto SHA-256 (manifest.json) y reproductor de audio
│   ├── course/                            # Catálogo (569 pasos, 3.847 ítems), elegibilidad, cobertura y cola FSRS
│   ├── generated/                         # Lotes compilados (completeness-batches.json)
│   ├── learning/                          # Motor de ejercicios P1–P5 y registro append-only en IndexedDB
│   ├── screens/                           # 5 pantallas: Hoy, Estudio, Mapa, Cobertura, Ajustes
│   ├── themes/                            # 3 temas semánticos (washi-claro, sumi-oscuro, alto-contraste)
│   └── ui/                                # Shell principal (OneThingShell), TopContextBar y etiqueta <Jp>
└── test/                                  # Suite de pruebas automatizadas (node --test)
```

---

## 4. Comandos de verificación, auditoría y compilación

| Comando | Descripción |
| :--- | :--- |
| `npm run dev` | Levanta el servidor de desarrollo Vite en `http://localhost:3000`. |
| `npm run generate:audio` | Regenera los 254 archivos `.wav` en `prototipo-ui/assets/audio/` y `src/audio/manifest.json`. |
| `node scripts/build-completeness-batches.mjs` | Regenera `src/generated/completeness-batches.json` (Lotes 1 a 7). |
| `npm run audit:content` | Ejecuta la auditoría completa del catálogo y escribe `docs/completitud/resumen.md` y `.json`. |
| `npm run check:content` | Verifica que todas las lecciones `ready` cumplan invariantes de audio, lectura, glosa y unicidad. |
| `npm run check:themes` | Verifica los 3 temas semánticos y la ausencia de colores literales fuera de `src/themes/*.json`. |
| `npm run check:jp` | Verifica que todo carácter japonés en JSX esté envuelto en `<Jp>`. |
| `npm test` | Ejecuta la batería de tests (`node --test`). |
| `npm run build` | Ejecuta `prepare:course`, `tsc --noEmit` y `vite build` generando `dist/`. |

---

## 5. Continuación del desarrollo local con Antigravity

Al abrir este repositorio en **Antigravity**:

1. **Estado y decisiones de completitud**: consulta `docs/completitud/ESTADO.md`, `docs/completitud/DECISIONES.md` y `docs/completitud/resumen.md`.
2. **Flujo de datos offline-first**: todo intento (`StudyAttemptEvent`) y exposición (`StudyExposureEvent`) se guarda en la base `IndexedDB` (`shirube_event_log_v1`, store `events`) con `schemaVersion: 1` y `policyVersion: 2`.
3. **Siguientes pasos recomendados en local**:
   - **Grabaciones humanas nativas**: sustituir progresivamente las entradas de `src/audio/manifest.json` con `reviewStatus: "sin revisar"` por locuciones humanas o grabaciones verificadas (`origin: "voz-verificada"`, `reviewStatus: "revisado-fuente"`).
   - **Revisión editorial de las 77 glosas traducidas**: revisar las 77 palabras de `nf01`/`nf02` que no tenían `<gloss xml:lang="spa">` en JMdict y pasar su `glossReviewStatus` a `"revisado-fuente"`.
   - **Sincronización privada Cloudflare Workers + D1 Free**: conectar `serializeStudyLogToJson` / `importStudyLogFromJson` a un endpoint Worker privado tras Cloudflare Zero Trust Free para sincronizar el log append-only entre dispositivos.

---

## 6. Licencias

- **Código propio**: MIT (`LICENSE`).
- **Fuentes léxicas y recursos de terceros**: JMdict y KANJIDIC2 (EDRDG, CC BY-SA 4.0) documentados en `THIRD_PARTY_NOTICES.md` y `docs/material/fuentes.json`.
