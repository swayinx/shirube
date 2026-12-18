import { useEffect, useId, useState } from 'react';
import Jp from './Jp';

export interface P6EquivalencePayload {
  itemId: string;
  given: string;
  expected: string;
}

export interface P6EquivalenceNoticeProps {
  itemId: string;
  given: string;
  expected: string;
  acceptedMeanings?: string[];
  promptJp?: string;
  onFlagEquivalent?: (payload: P6EquivalencePayload) => void;
}

/**
 * Aviso minimalista tras un fallo en P6 (japonés -> español).
 * Permite contrastar la respuesta del alumno con el significado estándar y variantes
 * aceptadas sin convertir el fallo en acierto independiente.
 */
export function P6EquivalenceNotice({
  itemId,
  given,
  expected,
  acceptedMeanings = [],
  promptJp,
  onFlagEquivalent
}: P6EquivalenceNoticeProps) {
  const panelId = useId();
  const [expanded, setExpanded] = useState(false);
  const [flagged, setFlagged] = useState(false);

  useEffect(() => {
    setExpanded(false);
    setFlagged(false);
  }, [itemId, given]);

  const trimmedGiven = given.trim();
  const trimmedExpected = expected.trim();
  const variants = acceptedMeanings
    .map((m) => m.trim())
    .filter((m) => m.length > 0);

  function handleToggle() {
    const nextExpanded = !expanded;
    setExpanded(nextExpanded);
    if (nextExpanded && !flagged) {
      setFlagged(true);
      onFlagEquivalent?.({
        itemId,
        given: trimmedGiven,
        expected: trimmedExpected
      });
    }
  }

  return (
    <div className="mt-3 text-left">
      <button
        type="button"
        onClick={handleToggle}
        aria-expanded={expanded}
        aria-controls={panelId}
        className="min-h-[44px] px-2 py-1 text-xs font-medium text-muted hover:text-ink underline underline-offset-4 decoration-line hover:decoration-ink rounded-[var(--r-sm)] cursor-pointer transition-colors"
      >
        Mi traducción era equivalente (ver contraste)
      </button>

      {expanded ? (
        <section
          id={panelId}
          role="region"
          aria-label="Contraste de equivalencia P6"
          className="mt-2 p-3 rounded-[var(--r-card)] border border-line bg-paper text-ink space-y-2.5"
        >
          {promptJp ? (
            <div className="text-sm text-muted">
              Expresión: <Jp className="text-base font-semibold text-ink">{promptJp}</Jp>
            </div>
          ) : null}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            <div className="p-2.5 rounded-[var(--r-sm)] border border-line bg-surface-alt">
              <div className="text-xs font-semibold text-muted uppercase tracking-wide">
                Tu respuesta
              </div>
              <div className="mt-1 text-sm text-ink break-words">
                {trimmedGiven || 'Sin texto'}
              </div>
            </div>

            <div className="p-2.5 rounded-[var(--r-sm)] border border-line bg-surface-alt">
              <div className="text-xs font-semibold text-muted uppercase tracking-wide">
                Significado estándar
              </div>
              <div className="mt-1 text-sm font-medium text-ink break-words">
                {trimmedExpected}
              </div>
              {variants.length > 0 ? (
                <div className="mt-1.5 text-xs text-muted break-words">
                  Variantes aceptadas: {variants.join(', ')}
                </div>
              ) : null}
            </div>
          </div>

          <p className="text-xs text-muted leading-relaxed">
            Este contraste queda registrado solo para revisión; no convierte el fallo en acierto independiente.
          </p>
        </section>
      ) : null}
    </div>
  );
}

export default P6EquivalenceNotice;
