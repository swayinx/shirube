import { useEffect, useMemo, useRef, useState, type PointerEvent as ReactPointerEvent } from 'react';
import { RotateCcw, Trash2 } from 'lucide-react';
import { getStrokesForText } from '../learning/kanjivg-strokes';
import StrokeOrderPreview from './StrokeOrderPreview';

interface Point2D {
  x: number;
  y: number;
}

const CANVAS_SIZE = 220;

/** Lienzo aislado de escritura manual con seguimiento por puntero y autocomprobación contra KanjiVG. */
export default function ManualWritingCanvas({
  targetText,
  strokeHint,
  onSelfChecked
}: {
  targetText: string;
  strokeHint?: string;
  onSelfChecked?: (outcome: 'ok' | 'retry') => void;
}) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const isDrawingRef = useRef(false);
  const [strokes, setStrokes] = useState<Point2D[][]>([]);
  const [showGuide, setShowGuide] = useState(false);
  const [showComparison, setShowComparison] = useState(false);
  const [selfStatus, setSelfStatus] = useState<'ok' | 'retry' | null>(null);

  const primaryGlyph = useMemo(() => getStrokesForText(targetText)[0] ?? null, [targetText]);

  // Reiniciar el lienzo al cambiar de pieza
  useEffect(() => {
    setStrokes([]);
    setShowGuide(false);
    setShowComparison(false);
    setSelfStatus(null);
  }, [targetText]);

  // Redibujar trazos del usuario leyendo el color vivo del tema CSS (--ink)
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

  function extractPoint(e: ReactPointerEvent<HTMLCanvasElement>): Point2D {
    const rect = e.currentTarget.getBoundingClientRect();
    const scaleX = CANVAS_SIZE / Math.max(1, rect.width);
    const scaleY = CANVAS_SIZE / Math.max(1, rect.height);
    return {
      x: (e.clientX - rect.left) * scaleX,
      y: (e.clientY - rect.top) * scaleY
    };
  }

  function handlePointerDown(e: ReactPointerEvent<HTMLCanvasElement>) {
    e.currentTarget.setPointerCapture(e.pointerId);
    isDrawingRef.current = true;
    const pt = extractPoint(e);
    setStrokes((prev) => [...prev, [pt]]);
  }

  function handlePointerMove(e: ReactPointerEvent<HTMLCanvasElement>) {
    if (!isDrawingRef.current) return;
    const pt = extractPoint(e);
    setStrokes((prev) => {
      if (prev.length === 0) return [[pt]];
      const next = prev.slice(0, -1);
      next.push([...prev[prev.length - 1], pt]);
      return next;
    });
  }

  function handlePointerUp() {
    isDrawingRef.current = false;
  }

  return (
    <div className="space-y-3 border border-line bg-canvas p-4 rounded-[var(--r-sm)] max-w-xl mx-auto">
      <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
        <div>
          <span className="font-bold text-ink">Práctica separada de escritura manual</span>
          <p className="text-[11px] text-muted">
            Modalidad motora independiente del teclado P1–P5.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setShowGuide((g) => !g)}
            className="px-2.5 py-1 border border-line bg-paper hover:border-brand text-ink font-bold rounded-[var(--r-sm)] cursor-pointer text-[11px]"
          >
            {showGuide ? 'Ocultar calco' : 'Calco guía'}
          </button>
          <button
            type="button"
            onClick={() => setStrokes((prev) => prev.slice(0, -1))}
            disabled={strokes.length === 0}
            className="inline-flex items-center gap-1 px-2 py-1 border border-line bg-paper text-muted hover:text-ink disabled:opacity-40 rounded-[var(--r-sm)] cursor-pointer text-[11px]"
          >
            <RotateCcw className="w-3 h-3" />
            <span>Deshacer</span>
          </button>
          <button
            type="button"
            onClick={() => {
              setStrokes([]);
              setSelfStatus(null);
            }}
            disabled={strokes.length === 0}
            className="inline-flex items-center gap-1 px-2 py-1 border border-line bg-paper text-muted hover:text-ink disabled:opacity-40 rounded-[var(--r-sm)] cursor-pointer text-[11px]"
          >
            <Trash2 className="w-3 h-3" />
            <span>Limpiar</span>
          </button>
        </div>
      </div>

      <div className="flex flex-col sm:flex-row items-center sm:items-start gap-4">
        <div className="relative w-[220px] h-[220px] border border-line bg-paper rounded-[var(--r-sm)] shrink-0 overflow-hidden">
          {/* Cuadrícula guía de caligrafía y calco opcional */}
          <svg
            viewBox="0 0 109 109"
            aria-hidden="true"
            className="absolute inset-0 w-full h-full pointer-events-none text-muted"
          >
            <line
              x1="54.5"
              y1="0"
              x2="54.5"
              y2="109"
              stroke="currentColor"
              strokeOpacity="0.2"
              strokeDasharray="3 3"
              strokeWidth="0.9"
            />
            <line
              x1="0"
              y1="54.5"
              x2="109"
              y2="54.5"
              stroke="currentColor"
              strokeOpacity="0.2"
              strokeDasharray="3 3"
              strokeWidth="0.9"
            />
            {showGuide && primaryGlyph
              ? primaryGlyph.strokes.map((st) => (
                  <path
                    key={st.index}
                    d={st.d}
                    fill="none"
                    stroke="currentColor"
                    strokeOpacity="0.22"
                    strokeWidth="4"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                ))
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

        <div className="flex-1 space-y-2.5 text-xs w-full">
          <div className="font-mono text-[11px] text-muted">
            Trazos trazados: {strokes.length}
            {primaryGlyph ? ` · Referencia estándar: ${primaryGlyph.strokes.length}` : ''}
          </div>

          <button
            type="button"
            onClick={() => setShowComparison((c) => !c)}
            className="px-3 py-1.5 bg-brand hover:bg-brand-hover text-brand-ink font-bold rounded-[var(--r-sm)] cursor-pointer text-xs"
          >
            {showComparison ? 'Ocultar referencia' : 'Comparar con orden KanjiVG'}
          </button>

          {showComparison ? (
            <div className="space-y-2 pt-1">
              <StrokeOrderPreview jp={targetText} strokeHint={strokeHint} compact />
              <div className="flex flex-wrap items-center gap-2 pt-1">
                <button
                  type="button"
                  onClick={() => {
                    setSelfStatus('ok');
                    onSelfChecked?.('ok');
                  }}
                  className={`px-2.5 py-1 border rounded-[var(--r-sm)] cursor-pointer font-bold text-[11px] ${
                    selfStatus === 'ok'
                      ? 'border-ok bg-ok-soft text-ok'
                      : 'border-line bg-paper text-ink hover:border-ok'
                  }`}
                >
                  Forma y orden correctos
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setSelfStatus('retry');
                    setStrokes([]);
                    onSelfChecked?.('retry');
                  }}
                  className={`px-2.5 py-1 border rounded-[var(--r-sm)] cursor-pointer font-bold text-[11px] ${
                    selfStatus === 'retry'
                      ? 'border-warn bg-warn-soft text-warn'
                      : 'border-line bg-paper text-ink hover:border-warn'
                  }`}
                >
                  Repetir trazo limpio
                </button>
              </div>
            </div>
          ) : (
            <p className="text-[11px] text-muted leading-relaxed">
              Traza de memoria en el recuadro con ratón, dedo o lápiz; luego pulsa
              Comparar con orden KanjiVG para comprobar proporciones y dirección.
            </p>
          )}
        </div>
      </div>
    </div>
  );
}
