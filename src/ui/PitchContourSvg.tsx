export type PitchSource = 'kanjium' | 'unidic' | 'ojad' | 'estimated';

export interface PitchContourProps {
  moras: string[];
  accentKernel: number;
  devoicedIndices?: number[];
  source?: PitchSource;
}

/**
 * Calcula altura tonal H/L estándar de Tokio por mora según núcleo acentual:
 * - 0 (heiban): L-H-H...
 * - 1 (atamadaka): H-L-L...
 * - k > 1: L-H-...-H(k)-L...
 */
function computeMoraLevels(count: number, kernel: number): Array<'H' | 'L'> {
  if (count <= 0) return [];
  if (count === 1) return [kernel === 1 ? 'H' : 'L'];
  const levels: Array<'H' | 'L'> = [];
  for (let i = 0; i < count; i += 1) {
    const pos = i + 1;
    if (kernel === 0) {
      levels.push(pos === 1 ? 'L' : 'H');
    } else if (kernel === 1) {
      levels.push(pos === 1 ? 'H' : 'L');
    } else {
      if (pos === 1) levels.push('L');
      else if (pos <= kernel) levels.push('H');
      else levels.push('L');
    }
  }
  return levels;
}

/** Renderizador SVG plano y limpio del contorno tonal (pitch accent) sin gradientes ni emojis. */
export default function PitchContourSvg({
  moras,
  accentKernel,
  devoicedIndices = [],
  source = 'kanjium'
}: PitchContourProps) {
  if (moras.length === 0) return null;

  const levels = computeMoraLevels(moras.length, accentKernel);
  const devoicedSet = new Set(devoicedIndices);
  const stepW = 28;
  const width = Math.max(40, moras.length * stepW + 12);
  const height = 48;
  const yHigh = 12;
  const yLow = 26;

  const points = levels.map((lvl, idx) => ({
    x: 16 + idx * stepW,
    y: lvl === 'H' ? yHigh : yLow,
    mora: moras[idx],
    lvl
  }));

  const polylinePts = points.map((p) => `${p.x},${p.y}`).join(' ');

  return (
    <div className="inline-flex flex-col items-start gap-1">
      <svg
        width={width}
        height={height}
        viewBox={`0 0 ${width} ${height}`}
        role="img"
        aria-label={`Contorno tonal ${moras.join('')}, núcleo ${accentKernel}`}
        className="text-ink select-none"
      >
        <polyline
          fill="none"
          stroke="currentColor"
          className="text-brand"
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
          points={polylinePts}
        />
        {points.map((p, idx) => {
          const isDrop = accentKernel > 0 && idx + 1 === accentKernel;
          const isDevoiced = devoicedSet.has(idx);
          return (
            <g key={`${p.mora}-${idx}`}>
              <circle
                cx={p.x}
                cy={p.y}
                r={isDrop ? 3.8 : 3}
                fill={isDevoiced ? 'var(--paper, currentColor)' : 'currentColor'}
                stroke="currentColor"
                strokeWidth="1.5"
                strokeDasharray={isDevoiced ? '2 1' : undefined}
                className="text-brand"
              />
              <text
                x={p.x}
                y={43}
                textAnchor="middle"
                fontSize="12"
                fill="currentColor"
                className={isDevoiced ? 'text-muted' : 'text-ink'}
              >
                {p.mora}
              </text>
              {isDrop ? (
                <path
                  d={`M ${p.x + 7} 33 L ${p.x + 11} 42`}
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1.4"
                  strokeLinecap="round"
                  className="text-brand"
                  aria-hidden="true"
                />
              ) : null}
            </g>
          );
        })}
      </svg>
      {source === 'estimated' ? (
        <span className="text-[10px] text-muted">Contorno estimado</span>
      ) : null}
    </div>
  );
}
