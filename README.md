<div align="center">

# Shirube (標)

**Offline-first Japanese active-recall learning platform for Spanish speakers — Foundations to N1.**

Built with **React 19, TypeScript, Vite 8, Tailwind CSS v4, `ts-fsrs`, `wanakana`, IndexedDB**, and optional **Cloudflare Workers + D1** sync, with corpus-verified coverage against **JMdict** (`nf01` / `nf02`) and **KANJIDIC2** (`freq 1–2501`).

<p>
  <img src="https://img.shields.io/badge/React-19-61DAFB?style=for-the-badge&logo=react&logoColor=0f172a" alt="React 19" />
  <img src="https://img.shields.io/badge/TypeScript-7-3178C6?style=for-the-badge&logo=typescript&logoColor=white" alt="TypeScript" />
  <img src="https://img.shields.io/badge/Vite-8-646CFF?style=for-the-badge&logo=vite&logoColor=white" alt="Vite 8" />
  <img src="https://img.shields.io/badge/Tailwind%20CSS-v4-06B6D4?style=for-the-badge&logo=tailwindcss&logoColor=white" alt="Tailwind CSS v4" />
  <img src="https://img.shields.io/badge/SRS-ts--fsrs-bb9af7?style=for-the-badge" alt="ts-fsrs" />
  <img src="https://img.shields.io/badge/Sync-Cloudflare%20Workers%20%2B%20D1-F38020?style=for-the-badge&logo=cloudflare&logoColor=white" alt="Cloudflare Workers and D1" />
  <a href="./LICENSE"><img src="https://img.shields.io/badge/License-All%20Rights%20Reserved-64748b?style=for-the-badge" alt="License: All Rights Reserved" /></a>
</p>

<p>
  <a href="#features">Features</a> ·
  <a href="#gallery">Gallery</a> ·
  <a href="#architecture">Architecture</a> ·
  <a href="#local-setup">Local Setup</a> ·
  <a href="#verification">Verification</a> ·
  <a href="#license">License</a>
</p>

</div>

<p align="center">
  <img src="docs/screenshots/home.png" alt="Shirube home screen in Washi Light theme showing the current Foundations step" width="100%" />
</p>

---

## Overview

**Shirube (標)** is a structured Japanese study platform designed around **written active recall** instead of passive multiple-choice drills. Every curriculum step, word, and kanji maps to real frequency data so progress reflects measurable lexical coverage across **Foundations through JLPT N1**.

### Features

- **Written Active Recall & Spaced Repetition (`ts-fsrs`)** — Prioritizes typed kana/kanji production (`wanakana`) backed by the FSRS scheduling engine targeting 90% retention.
- **Corpus-Verified Curriculum** — 569 curriculum steps and 3,847 verified items measured against **JMdict** (`nf01` / `nf02`) and **KANJIDIC2** (`freq 1–2501`), with live confidence and coverage breakdowns.
- **Low-Cognitive-Load, Single-Focus UI** — One cognitive focus per screen with semantic typography and 3 validated color themes (`washi-claro`, `sumi-oscuro`, `alto-contraste`) enforced by automated theme and `<Jp lang="ja">` guards.
- **Deterministic Audio Pipeline** — SHA-256-manifested local audio assets with zero external runtime calls during study sessions.
- **Offline-First Event Log & Optional Sync** — Stores every study attempt (`StudyAttemptEvent`) and exposure (`StudyExposureEvent`) in an append-only **IndexedDB** log (`shirube_event_log_v1`) with JSON export/import and an optional **Cloudflare Workers + D1** sync backend.

---

## Gallery

<table>
  <tr>
    <td align="center" width="50%">
      <strong>Curriculum Map &amp; Area Confidence</strong><br />
      <img src="docs/screenshots/map.png" alt="Curriculum map showing 569 steps, 3847 items, type filters, and confidence metrics" />
    </td>
    <td align="center" width="50%">
      <strong>FSRS Engine, Themes &amp; IndexedDB Controls</strong><br />
      <img src="docs/screenshots/settings.png" alt="Settings screen showing theme toggle, ts-fsrs retention stats, and IndexedDB JSON export/import" />
    </td>
  </tr>
</table>

---

## Architecture

```text
shirube/
├── src/
│   ├── audio/          # Audio player, pitch patterns, and SHA-256 manifest
│   ├── course/         # Curriculum catalog, eligibility, coverage, and FSRS queue
│   ├── generated/      # Compiled curriculum batches and shards
│   ├── jlpt/           # Isolated JLPT mock exam state and persistence
│   ├── learning/       # Exercise engine, stroke matching, and append-only IndexedDB log
│   ├── screens/        # Home, Study, Map, Coverage, and Settings views
│   ├── themes/         # Semantic design tokens (washi-claro, sumi-oscuro, alto-contraste)
│   └── ui/             # Focus shell, navigation bar, and <Jp lang="ja"> wrapper
├── worker/             # Optional Cloudflare Workers + D1 sync API (auth, events, mocks)
├── scripts/            # Content generators, corpus audits, theme/JP/content guards
└── test/               # Automated unit & integration tests (node --test / tsx / vitest)
```

### Design Invariants

- **Strict Theme Contract:** `npm run check:themes` forbids hardcoded colors outside `src/themes/*.json`.
- **Language Tagging Guard:** `npm run check:jp` ensures every Japanese character in JSX is wrapped in `<Jp>` for proper font fallback and accessibility.
- **Content Quality Gate:** `npm run check:content` validates audio references, readings, glosses, and hint uniqueness across ready lessons.

---

## Local Setup

### Requirements

- **Node.js** `>= 22.0.0` (with `--experimental-strip-types` and `node --test`)
- `npm` or `bun`

### Run Locally

```bash
git clone https://github.com/swayinx/shirube.git
cd shirube
npm install
cp .env.example .env   # optional, only needed for sync integration
npm run dev
```

Open `http://localhost:3000`.

---

## Verification

| Command | Purpose |
| :--- | :--- |
| `npm run check:themes` | Validates the 3 semantic themes and UI layout rules. |
| `npm run check:jp` | Ensures Japanese text in JSX is wrapped in `<Jp lang="ja">`. |
| `npm run check:content` | Verifies lesson integrity (audio, reading, gloss, hint uniqueness). |
| `npm test` | Runs unit and flow tests (`tsx --test`). |
| `npm run check:worker` | Runs Cloudflare Worker tests (`vitest`) and TypeScript checks. |
| `npm run build` | Prepares course data, runs guards, typechecks (`tsc --noEmit`), and builds `dist/`. |

---

## License

- **Original code & assets:** Private / **All Rights Reserved** — see [LICENSE](./LICENSE).
- **Third-party lexical data & resources:** JMdict and KANJIDIC2 (EDRDG, CC BY-SA 4.0) and other external assets retain their respective licenses; see [THIRD_PARTY_NOTICES.md](./THIRD_PARTY_NOTICES.md).
