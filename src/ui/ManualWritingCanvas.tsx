import { useEffect, useMemo, useRef, useState, type PointerEvent as ReactPointerEvent } from 'react';
import { RotateCcw, Trash2 } from 'lucide-react';
import {
  extractStrokeChars,
  getStrokeViewBox,
  getStrokesForText,
  loadGlyphStrokes,
  type KanjivgGlyph
} from '../learning/kanjivg-strokes';
import {
  classifyStrokeRejectionCause,
  deriveInitialWritingPhase,
  formatGuidedStrokeFeedbackEs,
  isIndependentWritingPhase,
  matchStroke,
  resolveNextCharProgress,
  type GuidedStrokeRejectionCause,
  type StrokePoint,
  type WritingPhase
} from '../learning/stroke-matcher';
import StrokeOrderPreview from './StrokeOrderPreview';

export {
  classifyStrokeRejectionCause,
  deriveInitialWritingPhase,
  formatGuidedStrokeFeedbackEs,
  isIndependentWritingPhase,
  resolveNextCharProgress,
  type GuidedStrokeRejectionCause,
  type WritingPhase
};

export interface ManualWritingCanvasProps {
  targetText: string;
  strokeHint?: string;
  initialPhase?: WritingPhase;
  onSelfChecked?: (
    outcome: 'ok' | 'retry',
    meta: { phase: WritingPhase; isIndependent: boolean }
  ) => void;
}

const CANVAS_SIZE = 220;
const MOUSE_WRITING_TIP_DISMISSED_KEY = 'shirube.writing-mouse-tip-dismissed.v1';

function readMouseTipDismissed(): boolean {
  try {
    return typeof window !== 'undefined' &&
      window.localStorage?.getItem(MOUSE_WRITING_TIP_DISMISSED_KEY) === '1';
  } catch (_err) {
    // localStorage no disponible en entornos restringidos.
    return false;
  }
}

function isFinePointerDevice(): boolean {
  try {
    return typeof window !== 'undefined' && Boolean(window.matchMedia?.('(pointer: fine)').matches);
  } catch (_err) {
    // matchMedia no disponible fuera del navegador.
    return false;
  }
}

function toKvgCoords(pts: StrokePoint[], viewBox: number): StrokePoint[] {
  const scale = viewBox / CANVAS_SIZE;
  return pts.map((p) => ({ x: p.x * scale, y: p.y * scale }));
}

/** Lienzo progresivo de escritura manual en 4 fases (Demo, Calco, Fantasma, Libre) con KanjiVG. */
export default function ManualWritingCanvas({
  targetText,
  strokeHint,
  initialPhase = 'demo',
  onSelfChecked
}: ManualWritingCanvasProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const isDrawingRef = useRef(false);
  const lastPointerTypeRef = useRef<string>('mouse');
  const [lastPointerType, setLastPointerType] = useState<string>('mouse');
  const [mouseTipDismissed, setMouseTipDismissed] = useState<boolean>(readMouseTipDismissed);
  const [hasFinePointer] = useState<boolean>(isFinePointerDevice);

  const chars = useMemo(() => {
    const extracted = extractStrokeChars(targetText);
    return extracted.length > 0 ? extracted : Array.from(targetText.trim());
  }, [targetText]);
  const [charIndex, setCharIndex] = useState(0);
  const currentChar = chars[charIndex] ?? chars[0] ?? '';
  const isMultiChar = chars.length > 1;

  const [phase, setPhase] = useState<WritingPhase>(initialPhase);
  const [strokes, setStrokes] = useState<StrokePoint[][]>([]);
  const strokesRef = useRef<StrokePoint[][]>([]);
  const [showComparison, setShowComparison] = useState(false);
  const [selfStatus, setSelfStatus] = useState<'ok' | 'retry' | null>(null);
  const [strokeFeedback, setStrokeFeedback] = useState<string | null>(null);
  const [rejectionCause, setRejectionCause] = useState<GuidedStrokeRejectionCause | null>(null);

  const syncGlyph = useMemo(() => getStrokesForText(currentChar)[0] ?? null, [currentChar]);
  const [primaryGlyph, setPrimaryGlyph] = useState<KanjivgGlyph | null>(syncGlyph);

  useEffect(() => {
    let cancelled = false;
    setPrimaryGlyph(syncGlyph);
    if (currentChar) {
      loadGlyphStrokes(currentChar).then((g) => {
        if (!cancelled && g) setPrimaryGlyph(g);
      });
    }
    return () => {
      cancelled = true;
    };
  }, [currentChar, syncGlyph]);

  useEffect(() => {
    setPhase(initialPhase);
    setCharIndex(0);
    strokesRef.current = [];
    setStrokes([]);
    setShowComparison(false);
    setSelfStatus(null);
    setStrokeFeedback(null);
    setRejectionCause(null);
  }, [targetText, initialPhase]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    ctx.clearRect(0, 0, CANVAS_SIZE, CANVAS_SIZE);
    const rootStyle = getComputedStyle(canvas);
    const inkColor = rootStyle.getPropertyValue('color').trim();

    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.lineWidth = 6;
    ctx.strokeStyle = inkColor || 'black';

    for (const stroke of strokes) {
      if (stroke.length === 0) continue;
      ctx.beginPath();
      ctx.moveTo(stroke[0].x, stroke[0].y);
      for (let i = 1; i < stroke.length; i += 1) {
        ctx.lineTo(stroke[i].x, stroke[i].y);
      }
      if (stroke.length === 1) {
        ctx.lineTo(stroke[0].x + 0.1, stroke[0].y + 0.1);
      }
      ctx.stroke();
    }
  }, [strokes]);

  function extractPoint(e: ReactPointerEvent<HTMLCanvasElement>): StrokePoint {
    const rect = e.currentTarget.getBoundingClientRect();
    const scaleX = CANVAS_SIZE / Math.max(1, rect.width);
    const scaleY = CANVAS_SIZE / Math.max(1, rect.height);
    return {
      x: (e.clientX - rect.left) * scaleX,
      y: (e.clientY - rect.top) * scaleY
    };
  }

  function handlePointerDown(e: ReactPointerEvent<HTMLCanvasElement>) {
    try {
      e.currentTarget.setPointerCapture(e.pointerId);
    } catch (_err) {
      // Algunos navegadores táctiles lanzan NotFoundError si el pointerId ya expiró.
    }
    isDrawingRef.current = true;
    const pointerType = e.pointerType || 'mouse';
    lastPointerTypeRef.current = pointerType;
    setLastPointerType(pointerType);
    setStrokeFeedback(null);
    setRejectionCause(null);
    const pt = extractPoint(e);
    const next = [...strokesRef.current, [pt]];
    strokesRef.current = next;
    setStrokes(next);
  }

  function handlePointerMove(e: ReactPointerEvent<HTMLCanvasElement>) {
    if (!isDrawingRef.current) return;
    const pt = extractPoint(e);
    const prev = strokesRef.current;
    const next =
      prev.length === 0
        ? [[pt]]
        : [...prev.slice(0, -1), [...prev[prev.length - 1], pt]];
    strokesRef.current = next;
    setStrokes(next);
  }

  function handlePointerUp() {
    if (!isDrawingRef.current) return;
    isDrawingRef.current = false;

    const currentStrokes = strokesRef.current;
    if (phase === 'guided' && primaryGlyph && currentStrokes.length > 0) {
      const idx = currentStrokes.length - 1;
      const targetStroke = primaryGlyph.strokes[idx];
      if (targetStroke?.median && targetStroke.median.length >= 2) {
        const modelPts = targetStroke.median.map(([x, y]) => ({ x, y }));
        const prevModels = primaryGlyph.strokes
          .slice(0, idx)
          .map((s) => (s.median ?? []).map(([x, y]) => ({ x, y })))
          .filter((m) => m.length >= 2);
        const prevUsers = currentStrokes.slice(0, idx).map((s) => toKvgCoords(s, strokeViewBox));

        const result = matchStroke(toKvgCoords(currentStrokes[idx], strokeViewBox), modelPts, {
          pointerType: lastPointerTypeRef.current,
          previousModelStrokes: prevModels,
          previousUserStrokes: prevUsers,
          viewBox: strokeViewBox
        });

        if (!result.matched) {
          const trimmed = currentStrokes.slice(0, -1);
          strokesRef.current = trimmed;
          setStrokes(trimmed);
          const cause =
            result.rejectionCause ??
            (result.reason !== 'ok' ? classifyStrokeRejectionCause(result.reason) : 'shape_mismatch');
          setRejectionCause(cause);
          setStrokeFeedback(formatGuidedStrokeFeedbackEs(cause));
        } else if (currentStrokes.length >= primaryGlyph.strokes.length) {
          setRejectionCause(null);
          const progress = resolveNextCharProgress(chars, charIndex);
          if (!progress.completedSequence) {
            setCharIndex(progress.nextIndex);
            strokesRef.current = [];
            setStrokes([]);
            setStrokeFeedback('Carácter completado; continúa con el siguiente.');
          } else {
            setStrokeFeedback('Calco completado. Pasa a Fantasma o Libre para practicar sin guía.');
          }
        } else {
          setRejectionCause(null);
          setStrokeFeedback(null);
        }
      }
    }
  }

  const activeGuidedIndex = strokes.length;

  const strokeViewBox = getStrokeViewBox(primaryGlyph);
  const strokeMid = strokeViewBox / 2;

  return (
    <div className="space-y-2 border border-line bg-canvas p-3 rounded-[var(--r-sm)] max-w-xl mx-auto">
      <div className="flex flex-wrap items-center justify-between gap-1.5 text-xs">
        <div className="flex items-center gap-2">
          <span className="font-bold text-ink">Escritura manual</span>
          {isMultiChar ? (
            <span className="font-mono text-[11px] text-muted tabular-nums">
              Carácter {charIndex + 1}/{chars.length}
            </span>
          ) : null}
        </div>

        <div className="flex flex-wrap items-center gap-1">
          {(['demo', 'guided', 'ghost', 'free'] as const).map((p) => {
            const label =
              p === 'demo'
                ? '1. Demo'
                : p === 'guided'
                  ? '2. Calco'
                  : p === 'ghost'
                    ? '3. Fantasma'
                    : '4. Libre';

  return (
              <button
                key={p}
                type="button"
                onClick={() => {
                  setPhase(p);
                  strokesRef.current = [];
                  setStrokes([]);
                  setStrokeFeedback(null);
                  setShowComparison(false);
                }}
                className={`px-2 py-0.5 border rounded-[var(--r-sm)] cursor-pointer text-[11px] font-bold ${
                  phase === p
                    ? 'border-brand bg-brand text-brand-ink'
                    : 'border-line bg-paper text-ink hover:border-brand'
                }`}
              >
                {label}
              </button>
            );
          })}
        </div>
      </div>

      {phase !== 'demo' && !mouseTipDismissed && hasFinePointer && lastPointerType === 'mouse' ? (
        <div
          role="note"
          className="flex items-center justify-between gap-2 px-2.5 py-1.5 border border-line bg-paper rounded-[var(--r-sm)] text-[11px] text-muted"
        >
          <span>
            Consejo: practicar trazos resulta más natural en celular o tableta táctil (tu progreso se sincroniza automáticamente).
          </span>
          <button
            type="button"
            onClick={() => {
              setMouseTipDismissed(true);
              try {
                window.localStorage?.setItem(MOUSE_WRITING_TIP_DISMISSED_KEY, '1');
              } catch (_err) {
                // Ignorar errores de almacenamiento
              }
            }}
            className="shrink-0 underline text-ink hover:text-brand cursor-pointer font-semibold"
          >
            Entendido
          </button>
        </div>
      ) : null}

      {phase === 'demo' ? (
        <div className="space-y-2">
          <StrokeOrderPreview jp={currentChar || targetText} strokeHint={strokeHint} />
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="text-xs text-muted">
              Observa el orden de trazos (la demo no cuenta como repaso independiente).
            </span>
            <button
              type="button"
              onClick={() => {
                setPhase('guided');
                strokesRef.current = [];
                setStrokes([]);
                setStrokeFeedback(null);
                setShowComparison(false);
              }}
              className="px-3 py-1.5 bg-brand hover:bg-brand-hover text-brand-ink font-bold rounded-[var(--r-sm)] cursor-pointer text-xs"
            >
              Pasar a calco
            </button>
          </div>
        </div>
      ) : (
        <div className="flex flex-col sm:flex-row items-center sm:items-start gap-2.5">
          <div className="relative w-[176px] h-[176px] sm:w-[200px] sm:h-[200px] border border-line bg-paper rounded-[var(--r-sm)] shrink-0 overflow-hidden">
            {/* Cuadrícula 2x2 jūji rīdā + guías según fase (ocultas en Fase 4 libre) */}
            <svg
              viewBox={`0 0 ${strokeViewBox} ${strokeViewBox}`}
              aria-hidden="true"
              className="absolute inset-0 w-full h-full pointer-events-none text-muted"
            >
              <line
                x1={strokeMid}
                y1="0"
                x2={strokeMid}
                y2={strokeViewBox}
                stroke="currentColor"
                strokeOpacity="0.2"
                strokeDasharray="3 3"
                strokeWidth="0.9"
              />
              <line
                x1="0"
                y1={strokeMid}
                x2={strokeViewBox}
                y2={strokeMid}
                stroke="currentColor"
                strokeOpacity="0.2"
                strokeDasharray="3 3"
                strokeWidth="0.9"
              />
              {primaryGlyph && (phase === 'guided' || phase === 'ghost' || (phase === 'free' && showComparison))
                ? primaryGlyph.strokes.map((st, idx) => {
                    const isNextGuided = phase === 'guided' && idx === activeGuidedIndex;
                    const opacity =
                      phase === 'free' && showComparison
                        ? 0.35
                        : phase === 'guided'
                          ? isNextGuided
                            ? 0.55
                            : 0.16
                          : 0.14;

  return (
                      <g key={st.index}>
                        <path
                          d={st.d}
                          fill="none"
                          stroke="currentColor"
                          className={isNextGuided || (phase === 'free' && showComparison) ? 'text-brand' : 'text-muted'}
                          strokeOpacity={opacity}
                          strokeWidth="4"
                          strokeLinecap="round"
                          strokeLinejoin="round"
                        />
                        {(isNextGuided || phase === 'ghost') && idx === activeGuidedIndex ? (
                          <g data-stroke-start-marker={idx + 1}>
                            {isNextGuided ? (
                              <circle
                                cx={st.startX}
                                cy={st.startY}
                                r="6.4"
                                fill="none"
                                stroke="currentColor"
                                strokeWidth="1.4"
                                strokeOpacity="0.45"
                                className="text-brand"
                              />
                            ) : null}
                            <circle
                              cx={st.startX}
                              cy={st.startY}
                              r={isNextGuided ? '3.8' : '3.4'}
                              fill="currentColor"
                              className="text-brand"
                            />
                          </g>
                        ) : null}
                      </g>
                    );
                  })
                : null}
            </svg>

            <canvas
              ref={canvasRef}
              width={CANVAS_SIZE}
              height={CANVAS_SIZE}
              onPointerDown={handlePointerDown}
              onPointerMove={handlePointerMove}
              onPointerUp={handlePointerUp}
              onPointerCancel={handlePointerUp}
              aria-label={`Lienzo de escritura manual para ${targetText}`}
              className="relative z-10 w-full h-full text-ink touch-none cursor-crosshair block"
            />
          </div>

          <div className="flex-1 space-y-2 text-xs w-full">
            <div className="flex items-center justify-between gap-2">
              <div className="font-mono text-xs text-muted">
                Trazos: {strokes.length}
                {primaryGlyph ? ` / ${primaryGlyph.strokes.length}` : ''}
              </div>
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => {
                    const next = strokesRef.current.slice(0, -1);
                    strokesRef.current = next;
                    setStrokes(next);
                    setStrokeFeedback(null);
                  }}
                  disabled={strokes.length === 0}
                  className="inline-flex items-center gap-1 px-2 py-1 border border-line bg-paper text-muted hover:text-ink disabled:opacity-40 rounded-[var(--r-sm)] cursor-pointer text-[11px]"
                >
                  <RotateCcw className="w-3 h-3" />
                  <span>Deshacer</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    strokesRef.current = [];
                    setStrokes([]);
                    setSelfStatus(null);
                    setStrokeFeedback(null);
                  }}
                  disabled={strokes.length === 0}
                  className="inline-flex items-center gap-1 px-2 py-1 border border-line bg-paper text-muted hover:text-ink disabled:opacity-40 rounded-[var(--r-sm)] cursor-pointer text-[11px]"
                >
                  <Trash2 className="w-3 h-3" />
                  <span>Limpiar</span>
                </button>
              </div>
            </div>

            {strokeFeedback ? (
              <p
                role="status"
                data-stroke-rejection-cause={rejectionCause ?? undefined}
                className="text-xs text-warn font-medium leading-snug"
              >
                {strokeFeedback}
              </p>
            ) : null}

            <button
              type="button"
              onClick={() => setShowComparison((c) => !c)}
              className="px-3 py-1.5 bg-brand hover:bg-brand-hover text-brand-ink font-bold rounded-[var(--r-sm)] cursor-pointer text-xs"
            >
              {showComparison ? 'Ocultar comparación' : 'Comparar con modelo'}
            </button>

            {showComparison ? (
              <div className="space-y-2 pt-1">
                <StrokeOrderPreview jp={currentChar || targetText} strokeHint={strokeHint} compact />
                <div className="flex flex-wrap items-center gap-2 pt-1">
                  {phase === 'guided' && (!isMultiChar || charIndex + 1 >= chars.length) ? (
                    <button
                      type="button"
                      onClick={() => {
                        setPhase('ghost');
                        setCharIndex(0);
                        strokesRef.current = [];
                        setStrokes([]);
                        setShowComparison(false);
                        setSelfStatus(null);
                        setStrokeFeedback(null);
                      }}
                      className="px-2.5 py-1 border border-brand bg-brand text-brand-ink hover:bg-brand-hover rounded-[var(--r-sm)] cursor-pointer font-bold text-xs"
                    >
                      Pasar a Fantasma
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={() => {
                        const progress = resolveNextCharProgress(chars, charIndex);
                        if (!progress.completedSequence) {
                          setCharIndex(progress.nextIndex);
                          strokesRef.current = [];
                          setStrokes([]);
                          setShowComparison(false);
                          setSelfStatus(null);
                          setStrokeFeedback(null);
                          return;
                        }
                        setSelfStatus('ok');
                        onSelfChecked?.('ok', {
                          phase,
                          isIndependent: isIndependentWritingPhase(phase)
                        });
                      }}
                      className={`px-2.5 py-1 border rounded-[var(--r-sm)] cursor-pointer font-bold text-xs ${
                        selfStatus === 'ok'
                          ? 'border-ok bg-ok-soft text-ok'
                          : 'border-line bg-paper text-ink hover:border-ok'
                      }`}
                    >
                      {isMultiChar && charIndex + 1 < chars.length
                        ? 'Siguiente carácter'
                        : 'Me salió bien'}
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => {
                      setSelfStatus('retry');
                      strokesRef.current = [];
                      setStrokes([]);
                      onSelfChecked?.('retry', {
                        phase,
                        isIndependent: isIndependentWritingPhase(phase)
                      });
                    }}
                    className={`px-2.5 py-1 border rounded-[var(--r-sm)] cursor-pointer font-bold text-xs ${
                      selfStatus === 'retry'
                        ? 'border-warn bg-warn-soft text-warn'
                        : 'border-line bg-paper text-ink hover:border-warn'
                    }`}
                  >
                    Volver a intentar
                  </button>
                </div>
              </div>
            ) : (
              <div className="space-y-2">
                <p className="text-xs text-muted leading-relaxed">
                  {phase === 'guided'
                    ? 'Sigue el trazo resaltado; es práctica guiada y no cuenta como recuerdo independiente.'
                    : phase === 'ghost'
                      ? 'Usa solo el punto de inicio y la silueta tenue.'
                      : 'Dibuja de memoria con el modelo oculto y luego compara.'}
                </p>
                {phase === 'guided' ? (
                  <button
                    type="button"
                    onClick={() => {
                      setPhase('ghost');
                      strokesRef.current = [];
                      setStrokes([]);
                      setStrokeFeedback(null);
                      setShowComparison(false);
                    }}
                    className="px-2.5 py-1 border border-line bg-paper text-ink hover:border-brand rounded-[var(--r-sm)] cursor-pointer font-bold text-xs"
                  >
                    Pasar a Fantasma
                  </button>
                ) : null}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
