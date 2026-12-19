import React, { useEffect, useMemo, useState } from 'react';
import type { Lesson } from '../course/catalog';
import {
  buildCoverageReport,
  ensureFrequencyCorpusLoaded,
  isFrequencyCorpusLoaded,
  LEVEL_CONTENT_AUDIT_TABLE,
  LINGUISTIC_CORPUS_SOURCES,
  onFrequencyCorpusHydrated
} from '../course/frequency-coverage';
import type { Session } from '../course/session';
import Jp from '../ui/Jp';
import TopContextBar from '../ui/TopContextBar';
import { renderMixedJpText, type ScreenId } from './TodayScreen';

export interface CoverageBarsScreenProps {
  session: Session;
  currentLesson: Lesson;
  activeThemeId?: string;
  onToggleTheme?: () => void;
  onNavigate: (screen: ScreenId) => void;
  onPreloadScreen?: (screen: ScreenId) => void;
}

export const CoverageBarsScreen: React.FC<CoverageBarsScreenProps> = ({
  session,
  currentLesson,
  activeThemeId,
  onToggleTheme,
  onNavigate,
  onPreloadScreen
}) => {
  const [expandedRow, setExpandedRow] = useState<'words' | 'phrases' | 'kanji' | null>(null);
  const [showCriteria, setShowCriteria] = useState(false);
  const [freqCorpusTick, setFreqCorpusTick] = useState(0);

  useEffect(() => {
    const unsub = onFrequencyCorpusHydrated(() => {
      setFreqCorpusTick((prev) => prev + 1);
    });
    if (!isFrequencyCorpusLoaded()) {
      void ensureFrequencyCorpusLoaded().catch(() => {});
    }
    return unsub;
  }, []);

  const report = useMemo(() => {
    void freqCorpusTick;
    return buildCoverageReport(session);
  }, [session, freqCorpusTick]);
  const hasAnyValidPractice = session.attempts.length > 0;

  const wordsPct = Math.min(
    100,
    Math.round((report.words.masteredCount / Math.max(1, report.words.targetTotal)) * 100)
  );
  const phrasesPct = Math.min(
    100,
    Math.round(
      (report.sentences.masteredCount / Math.max(1, report.sentences.loadedCount)) * 100
    )
  );
  const kanjiPct = Math.min(
    100,
    Math.round((report.kanji.masteredCount / Math.max(1, report.kanji.targetTopTotal)) * 100)
  );

  return (
    <div className="min-h-dvh flex flex-col bg-canvas text-ink pb-16 sm:pb-0">
      <TopContextBar
        activeScreen="cobertura"
        currentLesson={currentLesson}
        onNavigate={onNavigate}
        onPreload={onPreloadScreen}
        activeThemeId={activeThemeId}
        onToggleTheme={onToggleTheme}
      />

      <main className="flex-1 px-6 py-6">
        <div className="max-w-[640px] mx-auto">
          <header className="border-b border-line pb-3 mb-6 flex flex-wrap items-baseline justify-between gap-2">
            <div>
              <h1 className="text-xl font-bold text-ink">Cobertura real</h1>
              <p className="text-xs text-muted mt-0.5">
                Qué parte del japonés cotidiano ya reconoces.
              </p>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('hoy')}
              onMouseEnter={() => onPreloadScreen?.('hoy')}
              className="text-xs text-brand font-semibold hover:underline underline-offset-4 cursor-pointer"
            >
              Ir a Hoy →
            </button>
          </header>

          <section
            aria-label="Cobertura acumulada"
            className="divide-y divide-line border-b border-line"
          >
            {/* Fila 1: Palabras frecuentes */}
            <div className="py-5">
              <div className="flex items-baseline justify-between gap-4 mb-2">
                <span className="text-base font-bold text-ink">Palabras</span>
                <div className="flex items-baseline gap-4">
                  <span className="text-sm text-ink tabular-nums">
                    {hasAnyValidPractice
                      ? `${report.words.masteredCount} de ${report.words.targetTotal} frecuentes`
                      : `Aún sin práctica (${report.words.targetTotal} frecuentes)`}
                  </span>
                  <button
                    type="button"
                    onClick={() => setExpandedRow((prev) => (prev === 'words' ? null : 'words'))}
                    className="text-xs text-muted hover:text-ink underline underline-offset-4 cursor-pointer"
                  >
                    {expandedRow === 'words' ? 'Ocultar' : 'Ver más'}
                  </button>
                </div>
              </div>
              <div className="h-1.5 w-full bg-line rounded-full overflow-hidden">
                <div
                  className="h-full bg-brand rounded-full"
                  style={{
                    width:
                      wordsPct > 0
                        ? `${wordsPct}%`
                        : report.words.masteredCount > 0
                          ? '4px'
                          : '0%'
                  }}
                />
              </div>

              {expandedRow === 'words' && (
                <div className="mt-4 pt-3 border-t border-line space-y-3 text-xs">
                  <div className="text-muted flex flex-wrap gap-x-4 gap-y-1">
                    <span>
                      En lecciones:{' '}
                      <strong className="text-ink">{report.words.withLessonCount}</strong>
                    </span>
                    <span>
                      Aún sin lección:{' '}
                      <strong className="text-ink">{report.words.onlyInDataCount}</strong>
                    </span>
                    <span>
                      Significados revisados:{' '}
                      <strong className="text-ink">{report.words.officialSpanishGlossCount}</strong>
                    </span>
                    <span>
                      Pendientes de revisión:{' '}
                      <strong className="text-warn">{report.words.unreviewedSpanishGlossCount}</strong>
                    </span>
                  </div>

                  {report.words.bands.map((band) => {
                    const bandEntries = report.words.entries
                      .filter((e) => e.nfBand === band.band)
                      .slice(0, 8);
                    return (
                      <div key={band.band} className="space-y-1.5 pt-2 border-t border-line">
                        <div className="flex flex-wrap items-baseline justify-between gap-2">
                          <span className="text-ink font-semibold">{band.labelEs}</span>
                          <span className="text-muted tabular-nums">
                            {band.masteredCount} / {band.targetTotal} ({band.withLessonCount} en lecciones · {band.onlyInDataCount} sin lección)
                          </span>
                        </div>
                        <div className="flex flex-wrap gap-x-4 gap-y-1 text-muted">
                          {bandEntries.map((word) => (
                            <span
                              key={word.id}
                              className={word.hits >= 2 ? 'text-ok font-semibold' : 'text-muted'}
                            >
                              <Jp>{word.jp}</Jp> ({word.meaningEs})
                            </span>
                          ))}
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>

            {/* Fila 2: Kanji frecuentes */}
            <div className="py-5">
              <div className="flex items-baseline justify-between gap-4 mb-2">
                <span className="text-base font-bold text-ink">Kanji</span>
                <div className="flex items-baseline gap-4">
                  <span className="text-sm text-ink tabular-nums">
                    {hasAnyValidPractice
                      ? `${report.kanji.masteredCount} de ${report.kanji.targetTopTotal} frecuentes`
                      : `Aún sin práctica (${report.kanji.targetTopTotal} frecuentes)`}
                  </span>
                  <button
                    type="button"
                    onClick={() => setExpandedRow((prev) => (prev === 'kanji' ? null : 'kanji'))}
                    className="text-xs text-muted hover:text-ink underline underline-offset-4 cursor-pointer"
                  >
                    {expandedRow === 'kanji' ? 'Ocultar' : 'Ver más'}
                  </button>
                </div>
              </div>
              <div className="h-1.5 w-full bg-line rounded-full overflow-hidden">
                <div
                  className="h-full bg-brand rounded-full"
                  style={{
                    width:
                      kanjiPct > 0
                        ? `${kanjiPct}%`
                        : report.kanji.masteredCount > 0
                          ? '4px'
                          : '0%'
                  }}
                />
              </div>

              {expandedRow === 'kanji' && (
                <div className="mt-4 pt-3 border-t border-line space-y-3 text-xs">
                  <div className="text-muted flex flex-wrap gap-x-4 gap-y-1">
                    <span>
                      Registrados por frecuencia:{' '}
                      <strong className="text-ink">{report.kanji.rankedKanjiActualCount}</strong>
                    </span>
                    <span>
                      En lecciones:{' '}
                      <strong className="text-ink">{report.kanji.withLessonCount}</strong>
                    </span>
                    <span>
                      Aún sin lección:{' '}
                      <strong className="text-ink">{report.kanji.onlyInInventoryCount}</strong>
                    </span>
                  </div>

                  {report.kanji.bands.map((band) => {
                    const bandKanji = report.kanji.entries
                      .filter((k) => k.freqBand === band.band)
                      .slice(0, 10);
                    return (
                      <div key={band.band} className="space-y-1.5 pt-2 border-t border-line">
                        <div className="flex flex-wrap items-baseline justify-between gap-2">
                          <span className="text-ink font-semibold">{band.labelEs}</span>
                          <span className="text-muted tabular-nums">
                            {band.masteredCount} / {band.targetTotal} ({band.withLessonCount} en lecciones · {band.onlyInDataCount} sin lección)
                          </span>
                        </div>
                        <div className="flex flex-wrap gap-3 text-muted">
                          {bandKanji.map((entry) => (
                            <span key={entry.char}>
                              <Jp className="text-ink font-semibold">{entry.char}</Jp> ({entry.meaningEs} · #{entry.freq})
                            </span>
                          ))}
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>

            {/* Fila 3: Frases del curso */}
            <div className="py-5">
              <div className="flex items-baseline justify-between gap-4 mb-2">
                <span className="text-base font-bold text-ink">Frases</span>
                <div className="flex items-baseline gap-4">
                  <span className="text-sm text-ink tabular-nums">
                    {hasAnyValidPractice
                      ? `${report.sentences.masteredCount} de ${report.sentences.loadedCount}`
                      : `Aún sin práctica (${report.sentences.loadedCount} del curso)`}
                  </span>
                  <button
                    type="button"
                    onClick={() => setExpandedRow((prev) => (prev === 'phrases' ? null : 'phrases'))}
                    className="text-xs text-muted hover:text-ink underline underline-offset-4 cursor-pointer"
                  >
                    {expandedRow === 'phrases' ? 'Ocultar' : 'Ver más'}
                  </button>
                </div>
              </div>
              <div className="h-1.5 w-full bg-line rounded-full overflow-hidden">
                <div
                  className="h-full bg-brand rounded-full"
                  style={{
                    width:
                      phrasesPct > 0
                        ? `${phrasesPct}%`
                        : report.sentences.masteredCount > 0
                          ? '4px'
                          : '0%'
                  }}
                />
              </div>

              {expandedRow === 'phrases' && (
                <div className="mt-4 pt-3 border-t border-line space-y-3 text-xs">
                  {report.sentences.bands.map((band) => (
                    <div key={band.band} className="flex items-baseline justify-between gap-2">
                      <span className="text-ink font-semibold">{band.labelEs}</span>
                      <span className="text-muted tabular-nums">
                        {band.masteredCount} de {band.targetTotal}
                      </span>
                    </div>
                  ))}
                  <div className="space-y-1.5 pt-2 border-t border-line">
                    {report.sentences.entries.slice(0, 8).map((sentence) => (
                      <div
                        key={sentence.id}
                        className="flex flex-col sm:flex-row sm:items-baseline sm:justify-between gap-1 py-1"
                      >
                        <div>
                          <Jp className="text-ink font-semibold">{sentence.jp}</Jp>{' '}
                          <span className="text-muted">— {sentence.meaningEs}</span>
                        </div>
                        <span className="text-muted shrink-0">
                          {sentence.stage}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </section>

          {/* Indicador de nivel de uso real + ¿Cómo se calcula? */}
          <footer className="pt-6 space-y-3">
            <div className="flex flex-wrap items-baseline justify-between gap-3 text-xs">
              <span className="text-ink">
                {report.realUsageIndicator.currentLevelTitleEs.split('·')[0]?.trim() ?? 'Nivel 1'} ·{' '}
                <span className="text-muted">
                  {report.realUsageIndicator.mandatoryDisclaimerEs}
                </span>
              </span>
              <button
                type="button"
                onClick={() => setShowCriteria((prev) => !prev)}
                className="text-muted hover:text-ink underline underline-offset-4 cursor-pointer"
              >
                {showCriteria ? 'Ocultar cálculo' : '¿Cómo se calcula?'}
              </button>
            </div>

            {showCriteria && (
              <div className="border-t border-line pt-4 space-y-4 text-xs text-muted">
                <div className="space-y-1.5">
                  <p className="text-ink font-semibold">
                    Cuándo cuenta una pieza como aprendida
                  </p>
                  <p className="leading-relaxed">
                    Requiere{' '}
                    <span className="text-ink font-semibold">
                      al menos 2 aciertos escritos sin pistas ni ayudas
                    </span>{' '}
                    o haber completado su paso. Ver una ficha nueva o copiarla no suma aciertos.
                  </p>
                </div>

                <div className="pt-3 border-t border-line space-y-2">
                  <p className="text-ink font-semibold">Niveles de uso real</p>
                  {report.realUsageIndicator.criteria.map((crit) => (
                    <div key={crit.id} className="space-y-0.5">
                      <p className="text-ink font-semibold">
                        {renderMixedJpText(crit.levelTitleEs)}
                      </p>
                      <p>{renderMixedJpText(crit.bandRequirementEs)}</p>
                      <p>{renderMixedJpText(crit.kanjiRequirementEs)}</p>
                    </div>
                  ))}
                </div>

                <div className="pt-3 border-t border-line space-y-1.5">
                  <p className="text-ink font-semibold">
                    Límites de los datos de frecuencia
                  </p>
                  <ul className="list-disc pl-4 space-y-1">
                    {report.methodologyLimitsEs.map((lim, idx) => (
                      <li key={idx}>{renderMixedJpText(lim)}</li>
                    ))}
                  </ul>
                </div>

                <div className="pt-3 border-t border-line space-y-2 overflow-x-auto">
                  <p className="text-ink font-semibold">
                    Contenido disponible por nivel
                  </p>
                  <table className="w-full text-left border-collapse text-xs">
                    <thead>
                      <tr className="border-b border-line text-ink">
                        <th className="py-1 pr-2">Nivel</th>
                        <th className="py-1 px-2">Pasos</th>
                        <th className="py-1 px-2">Piezas</th>
                        <th className="py-1 px-2">Oraciones</th>
                        <th className="py-1 px-2">Kanji</th>
                        <th className="py-1 pl-2">Palabras</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-line font-mono tabular-nums">
                      {LEVEL_CONTENT_AUDIT_TABLE.map((row) => (
                        <tr key={row.stage}>
                          <td className="py-1 pr-2 font-sans font-bold text-ink">{row.stage}</td>
                          <td className="py-1 px-2">{row.lessonsCount}</td>
                          <td className="py-1 px-2">{row.itemsWithLessonCount}</td>
                          <td className="py-1 px-2">{row.sentencesCount}</td>
                          <td className="py-1 px-2">{row.kanjiWithLessonCount}</td>
                          <td className="py-1 pl-2">{row.wordsWithLessonCount}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>

                <div className="pt-3 border-t border-line space-y-1.5">
                  <p className="text-ink font-semibold">Fuentes y licencias</p>
                  <ul className="space-y-1">
                    {LINGUISTIC_CORPUS_SOURCES.map((src) => (
                      <li key={src.id}>
                        <span className="text-ink font-semibold">
                          {renderMixedJpText(src.name)}
                        </span>{' '}
                        — {src.license}
                      </li>
                    ))}
                  </ul>
                </div>
              </div>
            )}
          </footer>
        </div>
      </main>
    </div>
  );
};

export default CoverageBarsScreen;
