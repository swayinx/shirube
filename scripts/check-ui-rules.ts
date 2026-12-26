#!/usr/bin/env node
/**
 * Guardia estática de reglas UI del usuario:
 * 1. Cero emojis usados como íconos en componentes UI (`src/screens/`, `src/ui/`), excluyendo CJK y signos prosódicos.
 * 2. Cero gradientes (`bg-gradient-*`, `linear-gradient`, `radial-gradient`), neon glows o sombras coloreadas innecesarias.
 * 3. Cero taglines/subtextos descriptivos bajo ítems de navegación en `OneThingShell.tsx`.
 */
import fs from 'node:fs';
import path from 'node:path';

const ROOT = process.cwd();
const TARGET_DIRS = ['src/screens', 'src/ui'];

// Excluye bloques CJK (\u3000-\u9FFF, \uFF00-\uFFEF) y signos prosódicos/geométricos válidos
const EMOJI_RE = /\p{Extended_Pictographic}/gu;
const ALLOWED_SYMBOLS = new Set(['＼', '・', '〜', '○', '×', '◎', '△', '□', '■', '●', '▶', '◀', '→', '←', '↑', '↓']);

const GRADIENT_GLOW_RE =
  /\b(bg-gradient-[a-z-]+|linear-gradient|radial-gradient|conic-gradient|drop-shadow-[a-z0-9-]+|shadow-(?:brand|accent|cyan|pink|purple|emerald|amber|rose|indigo|sky|violet)[a-z0-9/-]*)\b/gi;

function walk(dir) {
  const out: string[] = [];
  const full = path.join(ROOT, dir);
  if (!fs.existsSync(full)) return out;
  for (const entry of fs.readdirSync(full, { withFileTypes: true })) {
    const abs = path.join(full, entry.name);
    if (entry.isDirectory()) {
      out.push(...walk(path.join(dir, entry.name)));
    } else if (/\.(tsx|ts|css)$/.test(entry.name)) {
      out.push(abs);
    }
  }
  return out;
}

const violations: string[] = [];

for (const dir of TARGET_DIRS) {
  for (const file of walk(dir)) {
    const rel = path.relative(ROOT, file);
    const content = fs.readFileSync(file, 'utf8');
    const lines = content.split('\n');

    lines.forEach((line, idx) => {
      const lineNo = idx + 1;

      const emojiMatches = line.match(EMOJI_RE);
      if (emojiMatches) {
        const disallowed = emojiMatches.filter((ch) => {
          const cp = ch.codePointAt(0) ?? 0;
          if (cp >= 0x3000 && cp <= 0x9fff) return false;
          if (cp >= 0xff00 && cp <= 0xffef) return false;
          return !ALLOWED_SYMBOLS.has(ch);
        });
        if (disallowed.length > 0) {
          violations.push(`${rel}:${lineNo} emoji no permitido en UI (${disallowed.join(', ')})`);
        }
      }

      const gradMatches = line.match(GRADIENT_GLOW_RE);
      if (gradMatches) {
        violations.push(`${rel}:${lineNo} gradiente/glow/sombra coloreada no permitida (${gradMatches.join(', ')})`);
      }
    });
  }
}

// Verificar que la navegación en OneThingShell no añade subtextos/taglines bajo ítems de menú
const shellPath = path.join(ROOT, 'src/ui/OneThingShell.tsx');
if (fs.existsSync(shellPath)) {
  const shellText = fs.readFileSync(shellPath, 'utf8');
  if (/navItems[\s\S]*?subtitle|tagline|description/i.test(shellText)) {
    violations.push('src/ui/OneThingShell.tsx posible tagline/subtexto detectado en navItems');
  }
}

if (violations.length > 0) {
  console.error('Falló check-ui-rules.ts:');
  for (const v of violations) console.error('  -', v);
  process.exit(1);
}

console.log('OK: check-ui-rules.ts pasó (0 emojis, 0 gradientes/glows, 0 taglines en menú).');
