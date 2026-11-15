import { useMemo, useState } from 'react';
import { cleanDisplayEs } from '../learning/exercise-engine';
import { getStrokesForText, type KanjivgGlyph } from '../learning/kanjivg-strokes';
import { renderMixedJpText } from '../screens/TodayScreen';

function GlyphStrokeBox({
  glyph,
  compact = false
}: {
  glyph: KanjivgGlyph;
  compact?: boolean;
}) {
  const [selectedStroke, setSelectedStroke] = useState<number | null>(null);
  const sizeClass = compact ? 'w-20 h-20' : 'w-24 h-24 sm:w-28 sm:h-28';

  return (
    <div className="p-2 border border-line bg-canvas rounded-[var(--r-sm)] flex flex-col items-center gap-1.5">
      <svg
        viewBox="0 0 109 109"
        role="img"
        aria-label={`Orden de trazos de ${glyph.char}: ${glyph.strokes.length} trazos`}
        className={`${sizeClass} text-ink select-none`}
      >
        <line
          x1="54.5"
          y1="4"
          x2="54.5"
          y2="105"
          stroke="currentColor"
          strokeOpacity="0.16"
          strokeDasharray="3 3"
          strokeWidth="1"
        />
        <line
          x1="4"
          y1="54.5"
          x2="105"
          y2="54.5"
          stroke="currentColor"
          strokeOpacity="0.16"
          strokeDasharray="3 3"
          strokeWidth="1"
        />
        {glyph.strokes.map((st) => {
          const isHighlighted = selectedStroke === st.index;
          const isMuted = selectedStroke !== null && !isHighlighted;
          return (
            <g key={st.index}>
              <path
                d={st.d}
                fill="none"
                stroke="currentColor"
                className={isHighlighted ? 'text-brand' : 'text-ink'}
                strokeWidth={isHighlighted ? '5.2' : '3.8'}
                strokeOpacity={isMuted ? '0.28' : '0.92'}
                strokeLinecap="round"
                strokeLinejoin="round"
              />
              <circle
                cx={st.startX}
                cy={st.startY}
                r="6.2"
                fill="currentColor"
                className={isHighlighted ? 'text-brand' : 'text-paper'}
                stroke="currentColor"
                strokeWidth="1.2"
              />
              <text
                x={st.startX}
                y={st.startY + 2.8}
                textAnchor="middle"
                fontSize="7.5"
                fontWeight="700"
                fill="currentColor"
                className={isHighlighted ? 'text-brand-ink' : 'text-brand'}
              >
                {st.index}
              </text>
            </g>
          );
        })}
      </svg>

      <div className="flex flex-wrap items-center justify-center gap-1 text-[10px] font-mono">
        {glyph.strokes.map((st) => {
          const active = selectedStroke === st.index;
          return (
            <button
              key={st.index}
              type="button"
              onClick={() =>
                setSelectedStroke((prev) => (prev === st.index ? null : st.index))
              }
              className={`w-5 h-5 rounded-full border cursor-pointer transition-colors ${
                active
                  ? 'border-brand bg-brand text-brand-ink font-bold'
                  : 'border-line bg-paper text-muted hover:border-brand hover:text-ink'
              }`}
              title={`Resaltar trazo ${st.index}`}
            >
              {st.index}
            </button>
          );
        })}
      </div>

      <div className="text-[10px] text-muted text-center">
        {glyph.strokes.length} {glyph.strokes.length === 1 ? 'trazo' : 'trazos'}
        {glyph.isSmallVariant ? ' (versión pequeña)' : ''}
      </div>
    </div>
  );
}

/** Visor de orden de trazos KanjiVG por glifo (para exposición inicial o panel "Ver respuesta"). */
export default function StrokeOrderPreview({
  jp,
  strokeHint,
  compact = false
}: {
  jp: string;
  strokeHint?: string;
  compact?: boolean;
}) {
  const glyphs = useMemo(() => getStrokesForText(jp), [jp]);
  if (glyphs.length === 0) return null;

  return (
    <div className="space-y-1.5">
      {!compact ? (
        <div className="flex items-center justify-between gap-2 text-[11px] text-muted">
          <span className="font-bold text-ink">Orden visual de trazos (KanjiVG)</span>
          <span>Pulsa un número para aislar el trazo</span>
        </div>
      ) : null}

      <div className="flex flex-wrap gap-2">
        {glyphs.map((glyph) => (
          <GlyphStrokeBox
            key={`${glyph.codeHex}-${glyph.char}`}
            glyph={glyph}
            compact={compact}
          />
        ))}
      </div>

      {strokeHint ? (
        <p className="text-[11px] text-muted font-mono leading-relaxed">
          {renderMixedJpText(cleanDisplayEs(strokeHint))}
        </p>
      ) : null}
    </div>
  );
}
