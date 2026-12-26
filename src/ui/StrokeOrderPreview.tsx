import { useEffect, useMemo, useState, type CSSProperties } from 'react';
import { Pause, Play } from 'lucide-react';
import { cleanDisplayEs } from '../learning/exercise-engine';
import {
  extractStrokeChars,
  getStrokeViewBox,
  getStrokesForText,
  loadGlyphStrokes,
  type KanjivgGlyph
} from '../learning/kanjivg-strokes';
import { renderMixedJpText } from '../screens/TodayScreen';
import { Jp } from './Jp';

interface KeiseiEntry {
  phonetic: string;
  semantic?: string;
  sharedOn: string[];
}

let keiseiCache: Record<string, KeiseiEntry> | null = null;
let keiseiPromise: Promise<Record<string, KeiseiEntry>> | null = null;

function loadKeiseiMap(): Promise<Record<string, KeiseiEntry>> {
  if (keiseiCache) return Promise.resolve(keiseiCache);
  if (keiseiPromise) return keiseiPromise;
  keiseiPromise = fetch('/strokes/keisei.json')
    .then((res) => (res.ok ? res.json() : null))
    .then((data) => {
      const entries = (data && typeof data.entries === 'object' ? data.entries : {}) as Record<
        string,
        KeiseiEntry
      >;
      keiseiCache = entries;
      return entries;
    })
    .catch(() => {
      keiseiPromise = null;
      return {};
    });
  return keiseiPromise;
}

function GlyphStrokeBox({
  glyph,
  compact = false,
  keisei
}: {
  glyph: KanjivgGlyph;
  compact?: boolean;
  keisei?: KeiseiEntry;
}) {
  const [selectedStroke, setSelectedStroke] = useState<number | null>(null);
  const [isPlaying, setIsPlaying] = useState(false);
  const [speed, setSpeed] = useState<0.5 | 1>(1);
  const [animStep, setAnimStep] = useState<number>(0);

  const sizeClass = compact ? 'w-20 h-20' : 'w-24 h-24 sm:w-28 sm:h-28';

  useEffect(() => {
    setSelectedStroke(null);
    setIsPlaying(false);
    setAnimStep(0);
  }, [glyph.char]);

  useEffect(() => {
    if (!isPlaying) return;
    const stepMs = speed === 0.5 ? 1100 : 600;
    const timer = window.setInterval(() => {
      setAnimStep((prev) => {
        if (prev >= glyph.strokes.length) {
          setIsPlaying(false);
          return 0;
        }
        return prev + 1;
      });
    }, stepMs);
    return () => window.clearInterval(timer);
  }, [isPlaying, speed, glyph.strokes.length]);

  const activeIndex = isPlaying ? animStep : selectedStroke;
  const activeStrokeObj = activeIndex
    ? glyph.strokes.find((s) => s.index === activeIndex) ?? null
    : null;

  const viewBox = getStrokeViewBox(glyph);
  const mid = viewBox / 2;
  const lineEnd = viewBox - 4;

  return (
    <div className="p-2 border border-line bg-canvas rounded-[var(--r-sm)] flex flex-col items-center gap-1.5">
      <svg
        viewBox={`0 0 ${viewBox} ${viewBox}`}
        role="img"
        aria-label={`Orden de trazos de ${glyph.char}: ${glyph.strokes.length} trazos`}
        className={`${sizeClass} text-ink select-none`}
      >
        <line
          x1={mid}
          y1="4"
          x2={mid}
          y2={lineEnd}
          stroke="currentColor"
          strokeOpacity="0.16"
          strokeDasharray="3 3"
          strokeWidth="1"
        />
        <line
          x1="4"
          y1={mid}
          x2={lineEnd}
          y2={mid}
          stroke="currentColor"
          strokeOpacity="0.16"
          strokeDasharray="3 3"
          strokeWidth="1"
        />
        {glyph.strokes.map((st) => {
          const isHighlighted = activeIndex === st.index;
          const isActiveDrawing = isPlaying && isHighlighted;
          const isHiddenInPlay = isPlaying && animStep > 0 && st.index > animStep;
          const isMuted = activeIndex !== null && !isHighlighted;
          return (
            <g
              key={st.index}
              style={{
                opacity: isHiddenInPlay ? 0.12 : 1,
                transition: 'opacity 180ms ease-out'
              }}
            >
              <path
                d={st.d}
                fill="none"
                stroke="currentColor"
                pathLength={isActiveDrawing ? 1 : undefined}
                strokeDasharray={isActiveDrawing ? 1 : undefined}
                className={
                  isHighlighted
                    ? isActiveDrawing
                      ? 'text-brand shirube-stroke-draw'
                      : 'text-brand'
                    : 'text-ink'
                }
                style={
                  isActiveDrawing
                    ? ({ '--stroke-draw-ms': `${speed === 0.5 ? 950 : 520}ms` } as CSSProperties)
                    : undefined
                }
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

      <div className="flex items-center gap-1.5 text-[10px]">
        <button
          type="button"
          onClick={() => {
            if (isPlaying) {
              setIsPlaying(false);
            } else {
              setAnimStep(1);
              setIsPlaying(true);
            }
          }}
          className="inline-flex items-center gap-1 px-2 py-0.5 border border-line bg-paper hover:border-brand text-ink font-bold rounded-[var(--r-sm)] cursor-pointer"
        >
          {isPlaying ? <Pause className="w-3 h-3" /> : <Play className="w-3 h-3" />}
          <span>{isPlaying ? 'Pausar' : 'Animar'}</span>
        </button>
        <button
          type="button"
          onClick={() => setSpeed((s) => (s === 1 ? 0.5 : 1))}
          className="px-1.5 py-0.5 border border-line bg-paper text-muted hover:text-ink font-mono rounded-[var(--r-sm)] cursor-pointer"
          title="Cambiar velocidad de animación"
        >
          {speed}×
        </button>
      </div>

      <div className="flex flex-wrap items-center justify-center gap-1 text-[10px] font-mono">
        {glyph.strokes.map((st) => {
          const active = activeIndex === st.index;
          return (
            <button
              key={st.index}
              type="button"
              onClick={() => {
                setIsPlaying(false);
                setSelectedStroke((prev) => (prev === st.index ? null : st.index));
              }}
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

      {activeStrokeObj?.terminationHint ? (
        <div className="text-[10px] text-ink text-center max-w-[160px] leading-snug">
          Trazo {activeStrokeObj.index}: {activeStrokeObj.terminationHint}
        </div>
      ) : null}

      {glyph.printDiffNote ? (
        <div className="text-[10px] text-muted text-center max-w-[180px] leading-snug">
          {glyph.printDiffNote}
        </div>
      ) : null}

      {keisei ? (
        <div className="text-[10px] text-muted text-center max-w-[180px] leading-snug">
          Fonético <Jp>{keisei.phonetic}</Jp>
          {keisei.semantic ? (
            <>
              {' · '}Semántico <Jp>{keisei.semantic}</Jp>
            </>
          ) : null}
          {keisei.sharedOn.length > 0 ? (
            <>
              {' ('}
              <Jp>{keisei.sharedOn.join(', ')}</Jp>
              {')'}
            </>
          ) : null}
        </div>
      ) : null}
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
  const syncGlyphs = useMemo(() => getStrokesForText(jp), [jp]);
  const [enrichedGlyphs, setEnrichedGlyphs] = useState<KanjivgGlyph[]>(syncGlyphs);
  const [keiseiMap, setKeiseiMap] = useState<Record<string, KeiseiEntry>>(keiseiCache ?? {});

  useEffect(() => {
    let cancelled = false;
    setEnrichedGlyphs(syncGlyphs);
    const chars = extractStrokeChars(jp);
    if (chars.length === 0) return;

    Promise.all(chars.slice(0, 4).map((c) => loadGlyphStrokes(c))).then((loaded) => {
      if (cancelled) return;
      const valid = loaded.filter((g): g is KanjivgGlyph => Boolean(g));
      if (valid.length > 0) setEnrichedGlyphs(valid);
    });

    if (/[\u4e00-\u9faf\u3400-\u4dbf]/.test(jp)) {
      loadKeiseiMap().then((map) => {
        if (!cancelled) setKeiseiMap(map);
      });
    }
    return () => {
      cancelled = true;
    };
  }, [jp, syncGlyphs]);

  if (enrichedGlyphs.length === 0) return null;

  return (
    <div className="space-y-1.5">
      <style>{`
        @keyframes shirube-stroke-draw {
          from { stroke-dashoffset: 1; }
          to { stroke-dashoffset: 0; }
        }
        .shirube-stroke-draw {
          stroke-dashoffset: 0;
          animation: shirube-stroke-draw var(--stroke-draw-ms, 520ms) cubic-bezier(0.22, 1, 0.36, 1) forwards;
        }
        @media (prefers-reduced-motion: reduce) {
          .shirube-stroke-draw {
            animation: none !important;
            stroke-dashoffset: 0 !important;
          }
        }
      `}</style>
      {!compact ? (
        <div className="flex items-center justify-between gap-2 text-xs text-muted">
          <span className="font-bold text-ink">Orden de trazos</span>
          <span>Pulsa Animar o un número</span>
        </div>
      ) : null}

      <div className="flex flex-wrap gap-2">
        {enrichedGlyphs.map((glyph) => (
          <GlyphStrokeBox
            key={`${glyph.codeHex}-${glyph.char}`}
            glyph={glyph}
            compact={compact}
            keisei={keiseiMap[glyph.char]}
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
