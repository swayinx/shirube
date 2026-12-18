import { useState } from 'react';
import { ArrowLeft, ChevronLeft, ChevronRight } from 'lucide-react';
import grammarContrastsData from '../content/grammar-contrasts.json';
import GrammarContrastCard, {
  type GrammarContrastCatalog
} from '../ui/GrammarContrastCard';
import SentenceBuilderExercise from '../ui/SentenceBuilderExercise';

export interface GrammarLabScreenProps {
  onBack: () => void;
}

type LabMode = 'contrast' | 'blocks';

const CATALOG = grammarContrastsData as GrammarContrastCatalog;
const CONTRASTS = CATALOG.contrasts ?? [];

export default function GrammarLabScreen({ onBack }: GrammarLabScreenProps) {
  const [contrastIndex, setContrastIndex] = useState(0);
  const [mode, setMode] = useState<LabMode>('contrast');

  const safeIndex = CONTRASTS.length > 0 ? Math.min(contrastIndex, CONTRASTS.length - 1) : 0;
  const activeContrast = CONTRASTS[safeIndex];
  const hasBlocks = Boolean(activeContrast?.buildBlocks);
  const effectiveMode: LabMode = mode === 'blocks' && hasBlocks ? 'blocks' : 'contrast';

  function goToIndex(nextIndex: number) {
    if (CONTRASTS.length === 0) return;
    const bounded = Math.max(0, Math.min(CONTRASTS.length - 1, nextIndex));
    setContrastIndex(bounded);
    setMode('contrast');
  }

  function handleAdvanceFromContrast() {
    if (hasBlocks) {
      setMode('blocks');
      return;
    }
    if (safeIndex + 1 < CONTRASTS.length) {
      goToIndex(safeIndex + 1);
    }
  }

  function handleAdvanceFromBlocks() {
    if (safeIndex + 1 < CONTRASTS.length) {
      goToIndex(safeIndex + 1);
    }
  }

  return (
    <div className="min-h-dvh bg-canvas text-ink px-4 py-6 sm:px-6">
      <div className="mx-auto w-full max-w-2xl space-y-6">
        <header className="flex items-center justify-between gap-4">
          <button
            type="button"
            onClick={onBack}
            className="inline-flex items-center gap-2 text-sm text-muted hover:text-ink transition-colors cursor-pointer"
          >
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            <span>Volver</span>
          </button>
          {activeContrast ? (
            <span className="text-xs text-muted font-mono tabular-nums">
              {activeContrast.level} · {safeIndex + 1} / {CONTRASTS.length}
            </span>
          ) : null}
        </header>

        <div className="space-y-4">
          <h1 className="text-2xl font-bold text-ink">Contrastes y bloques</h1>

          {hasBlocks ? (
            <div className="flex flex-wrap gap-2" role="tablist" aria-label="Modo de ejercicio">
              <button
                type="button"
                role="tab"
                aria-selected={effectiveMode === 'contrast'}
                onClick={() => setMode('contrast')}
                className={
                  effectiveMode === 'contrast'
                    ? 'px-3.5 py-1.5 bg-brand text-brand-ink font-semibold text-sm rounded-[var(--r-sm)] cursor-pointer'
                    : 'px-3.5 py-1.5 bg-paper border border-line text-ink hover:text-muted text-sm rounded-[var(--r-sm)] cursor-pointer'
                }
              >
                Contraste
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={effectiveMode === 'blocks'}
                onClick={() => setMode('blocks')}
                className={
                  effectiveMode === 'blocks'
                    ? 'px-3.5 py-1.5 bg-brand text-brand-ink font-semibold text-sm rounded-[var(--r-sm)] cursor-pointer'
                    : 'px-3.5 py-1.5 bg-paper border border-line text-ink hover:text-muted text-sm rounded-[var(--r-sm)] cursor-pointer'
                }
              >
                Ordenar bloques
              </button>
            </div>
          ) : null}
        </div>

        {!activeContrast ? (
          <div className="bg-paper border border-line rounded-[var(--r-sm)] p-6 text-sm text-muted">
            Sin contrastes gramaticales disponibles.
          </div>
        ) : effectiveMode === 'blocks' && activeContrast.buildBlocks ? (
          <SentenceBuilderExercise
            exercise={activeContrast.buildBlocks}
            level={activeContrast.level}
            titleEs={activeContrast.titleEs}
            onNext={safeIndex + 1 < CONTRASTS.length ? handleAdvanceFromBlocks : undefined}
          />
        ) : (
          <GrammarContrastCard
            contrast={activeContrast}
            onComplete={handleAdvanceFromContrast}
          />
        )}

        {CONTRASTS.length > 1 ? (
          <footer className="flex items-center justify-between gap-3 pt-2 border-t border-line">
            <button
              type="button"
              disabled={safeIndex === 0}
              onClick={() => goToIndex(safeIndex - 1)}
              className="inline-flex items-center gap-1.5 px-4 py-2 bg-paper border border-line text-sm text-ink rounded-[var(--r-sm)] cursor-pointer transition-colors disabled:opacity-40 disabled:cursor-not-allowed hover:border-brand"
            >
              <ChevronLeft className="h-4 w-4" aria-hidden="true" />
              <span>Anterior</span>
            </button>

            <button
              type="button"
              disabled={safeIndex >= CONTRASTS.length - 1}
              onClick={() => goToIndex(safeIndex + 1)}
              className="inline-flex items-center gap-1.5 px-4 py-2 bg-paper border border-line text-sm text-ink rounded-[var(--r-sm)] cursor-pointer transition-colors disabled:opacity-40 disabled:cursor-not-allowed hover:border-brand"
            >
              <span>Siguiente</span>
              <ChevronRight className="h-4 w-4" aria-hidden="true" />
            </button>
          </footer>
        ) : null}
      </div>
    </div>
  );
}
