export interface StrokePoint {
  x: number;
  y: number;
}

export type WritingPointerType = 'mouse' | 'touch' | 'pen' | string;

export interface StrokeMatchOptions {
  pointerType?: WritingPointerType;
  previousModelStrokes?: StrokePoint[][];
  previousUserStrokes?: StrokePoint[][];
  /** Tamaño del viewBox de los puntos (100 para shards v2, 109 para v1). */
  viewBox?: number;
}

export type StrokeFailureReason =
  | 'too-short'
  | 'wrong-start-or-end'
  | 'wrong-direction'
  | 'shape-mismatch'
  | 'wrong-relative-position';

export type GuidedStrokeRejectionCause =
  | 'too_short'
  | 'wrong_direction'
  | 'wrong_position'
  | 'shape_mismatch';

export interface StrokeMatchResult {
  matched: boolean;
  reason: 'ok' | StrokeFailureReason;
  rejectionCause?: GuidedStrokeRejectionCause;
  frechetDistance: number;
  directionCosine: number;
  leniency: number;
}

export function classifyStrokeRejectionCause(
  reason: StrokeFailureReason
): GuidedStrokeRejectionCause {
  switch (reason) {
    case 'too-short':
      return 'too_short';
    case 'wrong-direction':
      return 'wrong_direction';
    case 'wrong-start-or-end':
    case 'wrong-relative-position':
      return 'wrong_position';
    case 'shape-mismatch':
      return 'shape_mismatch';
  }
}

export function formatGuidedStrokeFeedbackEs(cause: GuidedStrokeRejectionCause): string {
  switch (cause) {
    case 'too_short':
      return 'Trazo muy corto: recorre la guía completa.';
    case 'wrong_direction':
      return 'Dirección invertida: sigue el punto de inicio.';
    case 'wrong_position':
      return 'Posición desplazada: inicia en el punto resaltado.';
    case 'shape_mismatch':
      return 'Forma desviada: ajusta la curva a la guía.';
  }
}

const RESAMPLE_N = 32;
const ALLOWED_ROTATIONS = [-Math.PI / 16, -Math.PI / 32, 0, Math.PI / 32, Math.PI / 16];

export function leniencyForPointer(pointerType?: WritingPointerType): number {
  if (pointerType === 'pen') return 1.15;
  if (pointerType === 'touch') return 1.35;
  return 1.65;
}

function dist(a: StrokePoint, b: StrokePoint): number {
  return Math.hypot(a.x - b.x, a.y - b.y);
}

export function pathLength(pts: StrokePoint[]): number {
  let len = 0;
  for (let i = 1; i < pts.length; i += 1) {
    len += dist(pts[i - 1], pts[i]);
  }
  return len;
}

/** Re-muestrea una polilínea a N puntos equidistantes. */
export function resampleStroke(pts: StrokePoint[], n: number = RESAMPLE_N): StrokePoint[] {
  if (pts.length === 0) return [];
  if (pts.length === 1) return Array.from({ length: n }, () => ({ ...pts[0] }));

  const cum: number[] = [0];
  for (let i = 1; i < pts.length; i += 1) {
    cum.push(cum[i - 1] + dist(pts[i - 1], pts[i]));
  }
  const total = cum[cum.length - 1];
  if (total < 1e-4) {
    return Array.from({ length: n }, () => ({ ...pts[0] }));
  }

  const out: StrokePoint[] = [];
  let seg = 0;
  for (let k = 0; k < n; k += 1) {
    const target = (total * k) / (n - 1);
    while (seg < cum.length - 2 && cum[seg + 1] < target) {
      seg += 1;
    }
    const span = Math.max(1e-6, cum[seg + 1] - cum[seg]);
    const alpha = Math.max(0, Math.min(1, (target - cum[seg]) / span));
    out.push({
      x: pts[seg].x + alpha * (pts[seg + 1].x - pts[seg].x),
      y: pts[seg].y + alpha * (pts[seg + 1].y - pts[seg].y)
    });
  }
  return out;
}

function centroid(pts: StrokePoint[]): StrokePoint {
  let sx = 0;
  let sy = 0;
  for (const p of pts) {
    sx += p.x;
    sy += p.y;
  }
  const denom = Math.max(1, pts.length);
  return { x: sx / denom, y: sy / denom };
}

function normalizeScaleAndCenter(pts: StrokePoint[]): StrokePoint[] {
  const c = centroid(pts);
  const centered = pts.map((p) => ({ x: p.x - c.x, y: p.y - c.y }));
  let rms = 0;
  for (const p of centered) {
    rms += p.x * p.x + p.y * p.y;
  }
  const scale = Math.sqrt(rms / Math.max(1, centered.length));
  if (scale < 1e-4) return centered;
  return centered.map((p) => ({ x: p.x / scale, y: p.y / scale }));
}

function rotatePoints(pts: StrokePoint[], angleRad: number): StrokePoint[] {
  if (angleRad === 0) return pts;
  const cos = Math.cos(angleRad);
  const sin = Math.sin(angleRad);
  return pts.map((p) => ({
    x: p.x * cos - p.y * sin,
    y: p.x * sin + p.y * cos
  }));
}

/** Distancia de Fréchet discreta entre dos curvas con mismo número de puntos. */
export function discreteFrechetDistance(a: StrokePoint[], b: StrokePoint[]): number {
  const n = a.length;
  const m = b.length;
  if (n === 0 || m === 0) return Infinity;
  const ca: number[][] = Array.from({ length: n }, () => new Array(m).fill(-1));

  for (let i = 0; i < n; i += 1) {
    for (let j = 0; j < m; j += 1) {
      const d = dist(a[i], b[j]);
      if (i === 0 && j === 0) {
        ca[i][j] = d;
      } else if (i === 0) {
        ca[i][j] = Math.max(ca[0][j - 1], d);
      } else if (j === 0) {
        ca[i][j] = Math.max(ca[i - 1][0], d);
      } else {
        ca[i][j] = Math.max(
          Math.min(ca[i - 1][j], ca[i - 1][j - 1], ca[i][j - 1]),
          d
        );
      }
    }
  }
  return ca[n - 1][m - 1];
}

function meanDirectionCosine(a: StrokePoint[], b: StrokePoint[]): number {
  const n = Math.min(a.length, b.length);
  if (n < 2) return 1;
  let sum = 0;
  let count = 0;
  for (let i = 1; i < n; i += 1) {
    const ax = a[i].x - a[i - 1].x;
    const ay = a[i].y - a[i - 1].y;
    const bx = b[i].x - b[i - 1].x;
    const by = b[i].y - b[i - 1].y;
    const al = Math.hypot(ax, ay);
    const bl = Math.hypot(bx, by);
    if (al < 1e-4 || bl < 1e-4) continue;
    sum += (ax * bx + ay * by) / (al * bl);
    count += 1;
  }
  return count > 0 ? sum / count : 0;
}

/**
 * Valida un trazo del usuario contra la mediana KanjiVG en el mismo viewBox (100 en v2, 109 en v1).
 * Restringe rotación Procrustes a ±11.25° para nunca confundir 一 vs 丨 ni trazos invertidos.
 */
export function matchStroke(
  userRaw: StrokePoint[],
  modelRaw: StrokePoint[],
  options: StrokeMatchOptions = {}
): StrokeMatchResult {
  const leniency = leniencyForPointer(options.pointerType);
  const viewBoxScale = (options.viewBox ?? 109) / 109;
  if (userRaw.length < 2 || modelRaw.length < 2) {
    return {
      matched: false,
      reason: 'too-short',
      rejectionCause: 'too_short',
      frechetDistance: Infinity,
      directionCosine: 0,
      leniency
    };
  }

  const userLen = pathLength(userRaw);
  const modelLen = pathLength(modelRaw);
  // Puntos cortos (ten) permiten menor longitud absoluta, trazos largos exigen >= 35%
  if (modelLen > 12 * viewBoxScale && userLen < modelLen * 0.35) {
    return {
      matched: false,
      reason: 'too-short',
      rejectionCause: 'too_short',
      frechetDistance: Infinity,
      directionCosine: 0,
      leniency
    };
  }

  const userPts = resampleStroke(userRaw, RESAMPLE_N);
  const modelPts = resampleStroke(modelRaw, RESAMPLE_N);

  const maxEndpointDist = 28 * viewBoxScale * leniency;
  const dirCos = meanDirectionCosine(userPts, modelPts);
  const revStartDist = dist(userPts[0], modelPts[modelPts.length - 1]);
  const revEndDist = dist(userPts[userPts.length - 1], modelPts[0]);

  // Si el usuario trazó del extremo final al inicial siguiendo la guía al revés, priorizar dirección invertida
  if (dirCos <= -0.25 && revStartDist <= maxEndpointDist && revEndDist <= maxEndpointDist) {
    return {
      matched: false,
      reason: 'wrong-direction',
      rejectionCause: 'wrong_direction',
      frechetDistance: Infinity,
      directionCosine: dirCos,
      leniency
    };
  }

  const startDist = dist(userPts[0], modelPts[0]);
  const endDist = dist(userPts[userPts.length - 1], modelPts[modelPts.length - 1]);
  if (startDist > maxEndpointDist || endDist > maxEndpointDist) {
    return {
      matched: false,
      reason: 'wrong-start-or-end',
      rejectionCause: 'wrong_position',
      frechetDistance: Infinity,
      directionCosine: dirCos,
      leniency
    };
  }

  if (dirCos <= 0.15) {
    return {
      matched: false,
      reason: 'wrong-direction',
      rejectionCause: 'wrong_direction',
      frechetDistance: Infinity,
      directionCosine: dirCos,
      leniency
    };
  }

  // Validación inter-trazo para pares como シ/ツ o 土/士
  if (
    options.previousModelStrokes?.length &&
    options.previousUserStrokes?.length
  ) {
    const prevModelC = centroid(options.previousModelStrokes.flat());
    const prevUserC = centroid(options.previousUserStrokes.flat());
    const currModelC = centroid(modelPts);
    const currUserC = centroid(userPts);
    const mdx = currModelC.x - prevModelC.x;
    const mdy = currModelC.y - prevModelC.y;
    const udx = currUserC.x - prevUserC.x;
    const udy = currUserC.y - prevUserC.y;
    const mNorm = Math.hypot(mdx, mdy);
    const uNorm = Math.hypot(udx, udy);
    if (mNorm > 10 * viewBoxScale && uNorm > 4 * viewBoxScale) {
      const relCos = (mdx * udx + mdy * udy) / (mNorm * uNorm);
      if (relCos < -0.1) {
        return {
          matched: false,
          reason: 'wrong-relative-position',
          rejectionCause: 'wrong_position',
          frechetDistance: Infinity,
          directionCosine: dirCos,
          leniency
        };
      }
    }
  }

  const normUser = normalizeScaleAndCenter(userPts);
  const normModel = normalizeScaleAndCenter(modelPts);

  let bestFrechet = Infinity;
  for (const angle of ALLOWED_ROTATIONS) {
    const rotated = rotatePoints(normUser, angle);
    const fd = discreteFrechetDistance(rotated, normModel);
    if (fd < bestFrechet) bestFrechet = fd;
  }

  const maxFrechet = 0.65 * leniency;
  if (bestFrechet > maxFrechet) {
    return {
      matched: false,
      reason: 'shape-mismatch',
      rejectionCause: 'shape_mismatch',
      frechetDistance: bestFrechet,
      directionCosine: dirCos,
      leniency
    };
  }

  return {
    matched: true,
    reason: 'ok',
    frechetDistance: bestFrechet,
    directionCosine: dirCos,
    leniency
  };
}

export type WritingPhase = 'demo' | 'guided' | 'ghost' | 'free';

/** Deriva la fase inicial de escritura a partir de aciertos independientes previos en HW. */
export function deriveInitialWritingPhase(cleanWritingHits: number): WritingPhase {
  if (cleanWritingHits <= 0) return 'demo';
  if (cleanWritingHits === 1) return 'ghost';
  return 'free';
}

/** Solo Fantasma y Libre (sin guía de calco ni demo) cuentan como recuperación independiente. */
export function isIndependentWritingPhase(phase: WritingPhase): boolean {
  return phase === 'ghost' || phase === 'free';
}

/** Avanza el índice de carácter en secuencias multi-kana (p. ej. dígrafos きゃ, しゅ, ちょ). */
export function resolveNextCharProgress(
  chars: readonly string[],
  currentIndex: number
): { nextIndex: number; completedSequence: boolean } {
  if (currentIndex + 1 < chars.length) {
    return { nextIndex: currentIndex + 1, completedSequence: false };
  }
  return { nextIndex: Math.max(0, currentIndex), completedSequence: true };
}
