import { useEffect, useState, type RefObject } from 'react';
import { Volume2 } from 'lucide-react';
import { clearPendingAutoplay, playAudioAssetById } from '../audio';
import {
  resolveTokenAudioAssetId,
  type FormulaSegment,
  type GrammarBlockIntroData,
  type GrammarTeachingSchema,
  type InterlinearExample,
  type InterlinearToken,
  type OrthographyContrastSpec,
  type SyntaxRole,
  type WordTransformSpec
} from '../course/grammar-schemas';
import { renderMixedJpText } from '../screens/TodayScreen';
import Jp from './Jp';

function roleStyle(role: SyntaxRole): {
  jp: string;
  bar: string;
  roleText: string;
} {
  switch (role) {
    case 'connector':
      return {
        jp: 'text-syntax-connector',
        bar: 'h-[3px] bg-syntax-connector',
        roleText: 'text-syntax-connector font-semibold'
      };
    case 'noun':
      return {
        jp: 'text-syntax-noun',
        bar: 'h-[1.5px] bg-syntax-noun/60',
        roleText: 'text-syntax-noun'
      };
    case 'verb':
      return {
        jp: 'text-syntax-verb',
        bar: 'h-[1.5px] bg-syntax-verb/60',
        roleText: 'text-syntax-verb'
      };
    case 'modifier':
      return {
        jp: 'text-syntax-modifier',
        bar: 'h-[1.5px] bg-syntax-modifier/60',
        roleText: 'text-syntax-modifier'
      };
    default:
      return {
        jp: 'text-ink',
        bar: 'h-[1.5px] bg-line',
        roleText: 'text-muted'
      };
  }
}

export function RoleLegendStrip({ compact = false }: { compact?: boolean }) {
  const items: Array<{ label: string; dotClass: string; textClass: string }> = [
    { label: 'Sustantivo / Lugar', dotClass: 'bg-syntax-noun', textClass: 'text-syntax-noun' },
    { label: 'Conector', dotClass: 'bg-syntax-connector', textClass: 'text-syntax-connector font-bold' },
    { label: 'Verbo', dotClass: 'bg-syntax-verb', textClass: 'text-syntax-verb' },
    { label: 'Adjetivo', dotClass: 'bg-syntax-modifier', textClass: 'text-syntax-modifier' }
  ];

  return (
    <div
      aria-label="Código de colores gramaticales"
      className={`flex flex-wrap items-center justify-center gap-x-4 gap-y-1 ${
        compact ? 'text-[11px]' : 'text-xs'
      } text-muted`}
    >
      {items.map((item) => (
        <span key={item.label} className={`inline-flex items-center gap-1.5 ${item.textClass}`}>
          <span className={`w-2 h-2 rounded-full shrink-0 ${item.dotClass}`} aria-hidden="true" />
          <span>{item.label}</span>
        </span>
      ))}
    </div>
  );
}

export function SyntaxFormulaStrip({ segments }: { segments: FormulaSegment[] }) {
  if (segments.length === 0) return null;
  return (
    <div className="flex flex-wrap items-baseline justify-center gap-x-2.5 gap-y-1 text-center text-xs sm:text-sm">
      <span className="text-[11px] font-bold uppercase tracking-wider text-muted">
        Orden:
      </span>
      {segments.map((seg, idx) => {
        const style = roleStyle(seg.role);
        const isLast = idx === segments.length - 1;
        return (
          <span key={`${seg.labelEs}-${idx}`} className="inline-flex items-baseline gap-2">
            <span className={`inline-flex items-baseline gap-1 ${style.roleText}`}>
              {seg.sampleJp ? (
                <Jp className={`text-base font-bold leading-none ${style.jp}`}>
                  {seg.sampleJp}
                </Jp>
              ) : null}
              <span>{seg.labelEs}</span>
            </span>
            {!isLast ? (
              <span aria-hidden="true" className="font-mono text-muted">
                {idx === segments.length - 2 ? '⟶' : '+'}
              </span>
            ) : null}
          </span>
        );
      })}
    </div>
  );
}

function InterlinearTokenColumn({ token }: { token: InterlinearToken }) {
  const style = roleStyle(token.role);
  const audioId = token.audioAssetId ?? resolveTokenAudioAssetId(token.jp);

  const inner = (
    <>
      <Jp
        as="div"
        className={`text-2xl sm:text-3xl font-bold leading-none tracking-tight ${style.jp}`}
      >
        {token.jp}
      </Jp>

      <div className="font-mono text-xs text-muted leading-tight mt-1">
        {token.reading}
      </div>

      <div className={`w-full rounded-full my-1 ${style.bar}`} aria-hidden="true" />

      <div className="text-xs sm:text-sm font-bold text-ink leading-snug">
        {token.glossEs}
      </div>

      <div className={`text-[11px] font-semibold leading-tight mt-0.5 ${style.roleText}`}>
        {token.roleTagEs}
      </div>
    </>
  );

  if (audioId) {
    return (
      <button
        type="button"
        onPointerDown={() => clearPendingAutoplay()}
        onClick={() => playAudioAssetById(audioId)}
        title={`Escuchar ${token.jp} (${token.reading})`}
        aria-label={`Escuchar ${token.jp}: ${token.glossEs}`}
        className="group inline-flex flex-col items-center text-center px-1.5 py-1 cursor-pointer transition-opacity hover:opacity-80 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-brand rounded-[var(--r-sm)]"
      >
        {inner}
      </button>
    );
  }

  return (
    <div className="inline-flex flex-col items-center text-center px-1.5 py-1">
      {inner}
    </div>
  );
}

export function InterlinearSentenceCard({
  example,
  examples
}: {
  example?: InterlinearExample;
  examples?: InterlinearExample[];
}) {
  const list = examples && examples.length > 0 ? examples : example ? [example] : [];
  const [selectedIdx, setSelectedIdx] = useState(0);

  const listSignature = list.map((ex) => ex.tokens.map((t) => t.jp).join('')).join('|');
  useEffect(() => {
    setSelectedIdx(0);
  }, [listSignature]);

  const activeExample = list[selectedIdx] ?? list[0];
  if (!activeExample) return null;

  const sentenceAudioId = activeExample.sentenceAudioAssetId;

  return (
    <div className="w-full flex flex-col items-center text-center space-y-3 py-0.5">
      {list.length > 1 ? (
        <div
          role="tablist"
          aria-label="Ejemplos disponibles"
          className="flex flex-wrap items-center justify-center gap-x-5 gap-y-1 text-xs sm:text-sm"
        >
          {list.map((_, idx) => {
            const isSelected = idx === selectedIdx;
            return (
              <button
                key={`ejemplo-${idx + 1}`}
                role="tab"
                aria-selected={isSelected}
                type="button"
                onClick={() => setSelectedIdx(idx)}
                className={`pb-0.5 cursor-pointer transition-colors ${
                  isSelected
                    ? 'font-bold text-syntax-connector border-b-2 border-syntax-connector'
                    : 'text-muted hover:text-ink border-b-2 border-transparent'
                }`}
              >
                Ejemplo {idx + 1}
              </button>
            );
          })}
        </div>
      ) : null}

      <div className="flex flex-wrap items-start justify-center gap-x-2 sm:gap-x-3.5 gap-y-2.5 pt-1">
        {activeExample.tokens.map((token, idx) => (
          <InterlinearTokenColumn key={`${token.jp}-${idx}`} token={token} />
        ))}
      </div>

      <div className="flex flex-wrap items-center justify-center gap-x-4 gap-y-1.5 pt-0.5">
        <p className="text-base sm:text-lg font-bold text-ink leading-snug">
          {activeExample.translationEs}
        </p>

        {sentenceAudioId ? (
          <button
            type="button"
            onPointerDown={() => clearPendingAutoplay()}
            onClick={() => playAudioAssetById(sentenceAudioId)}
            className="inline-flex items-center gap-1.5 text-xs sm:text-sm font-semibold text-brand hover:underline underline-offset-4 cursor-pointer"
            aria-label={`Escuchar ejemplo: ${activeExample.translationEs}`}
          >
            <Volume2 className="w-4 h-4 shrink-0" />
            <span>Escuchar oración</span>
          </button>
        ) : null}
      </div>

      {activeExample.noteEs ? (
        <p className="text-xs sm:text-sm text-muted leading-snug max-w-xl">
          {renderMixedJpText(activeExample.noteEs)}
        </p>
      ) : null}
    </div>
  );
}

export function OrthographyContrastBlock({
  contrast
}: {
  contrast: OrthographyContrastSpec;
}) {
  const syllableAudioId =
    contrast.asSyllable.audioAssetId ?? resolveTokenAudioAssetId(contrast.asSyllable.wordJp);
  const connectorAudioId = contrast.asConnector.audioAssetId;

  return (
    <div className="pt-2.5 border-t border-line/70 space-y-2 text-center">
      <div className="text-xs font-bold uppercase tracking-wider text-warn">
        {renderMixedJpText(contrast.titleEs)}
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 divide-y md:divide-y-0 md:divide-x divide-line items-start">
        <div className="px-4 py-1.5 space-y-1 flex flex-col items-center">
          <span className="text-xs font-bold uppercase tracking-wider text-muted">
            {contrast.asSyllable.labelEs}
          </span>
          <div className="flex flex-col items-center gap-0.5">
            <div className="flex items-center justify-center gap-1.5">
              <Jp className="text-2xl sm:text-3xl font-bold text-ink leading-none">
                {contrast.asSyllable.wordJp}
              </Jp>
              {syllableAudioId ? (
                <button
                  type="button"
                  onPointerDown={() => clearPendingAutoplay()}
                  onClick={() => playAudioAssetById(syllableAudioId)}
                  className="p-1 text-brand hover:opacity-80 cursor-pointer"
                  aria-label={`Escuchar ${contrast.asSyllable.wordJp}`}
                >
                  <Volume2 className="w-4 h-4" />
                </button>
              ) : null}
            </div>
            <div className="font-mono text-xs text-muted leading-tight">
              {contrast.asSyllable.reading}
            </div>
            <div className="text-sm font-bold text-ink leading-snug">
              {contrast.asSyllable.meaningEs}
            </div>
          </div>
          <p className="text-xs text-muted leading-snug">
            {renderMixedJpText(contrast.asSyllable.noteEs)}
          </p>
        </div>

        <div className="px-4 py-1.5 space-y-1 flex flex-col items-center">
          <div className="flex flex-wrap items-center justify-center gap-2">
            <span className="text-xs font-bold uppercase tracking-wider text-syntax-connector">
              {contrast.asConnector.labelEs}
            </span>
            <span className="text-xs font-mono font-bold text-syntax-connector">
              tecla {contrast.asConnector.keyboardKey}
            </span>
          </div>

          <div className="flex flex-wrap items-start justify-center gap-x-1.5 gap-y-1">
            {contrast.asConnector.tokens.map((tok, idx) => {
              const st = roleStyle(tok.role);
              return (
                <span key={`${tok.jp}-${idx}`} className="inline-flex flex-col items-center text-center px-1">
                  <Jp className={`text-2xl sm:text-3xl font-bold leading-none ${st.jp}`}>{tok.jp}</Jp>
                  <span className="font-mono text-xs text-muted leading-tight mt-0.5">{tok.reading}</span>
                </span>
              );
            })}
            {connectorAudioId ? (
              <button
                type="button"
                onPointerDown={() => clearPendingAutoplay()}
                onClick={() => playAudioAssetById(connectorAudioId)}
                className="p-1 text-brand hover:opacity-80 cursor-pointer self-center"
                aria-label="Escuchar ejemplo como conector"
              >
                <Volume2 className="w-4 h-4" />
              </button>
            ) : null}
          </div>
          <p className="text-xs text-ink leading-snug">
            {renderMixedJpText(contrast.asConnector.noteEs)}
          </p>
        </div>
      </div>
    </div>
  );
}

function WordTransformCard({ transform }: { transform: WordTransformSpec }) {
  return (
    <div className="py-1 sm:py-2 flex flex-col items-center text-center space-y-4">
      <div className="w-full max-w-xl grid grid-cols-1 sm:grid-cols-[auto_auto_1fr] items-center gap-3 sm:gap-4 px-4 py-3 bg-canvas border border-line rounded-[var(--r-sm)]">
        <div className="flex flex-col items-center text-center px-2">
          <span className="text-[11px] font-bold uppercase tracking-wider text-muted">
            Palabra sola
          </span>
          <Jp className="text-2xl sm:text-3xl font-bold text-ink leading-tight mt-1">
            {transform.anchorJp}
          </Jp>
          <span className="font-mono text-xs text-muted">{transform.anchorReading}</span>
          <span className="text-xs font-semibold text-ink mt-0.5">
            {transform.anchorMeaningEs}
          </span>
        </div>

        <span aria-hidden="true" className="font-mono text-lg text-syntax-connector font-bold">
          ⟶
        </span>

        <div className="flex flex-col items-center">
          <span className="text-[11px] font-bold uppercase tracking-wider text-syntax-connector mb-1">
            Con el conector
          </span>
          <InterlinearSentenceCard example={transform.transformedExample} />
        </div>
      </div>

      <p className="text-sm sm:text-base text-ink leading-relaxed max-w-xl">
        {renderMixedJpText(transform.roleShiftEs)}
      </p>

      {transform.contrastWithPrevious ? (
        <p className="text-xs sm:text-sm text-muted leading-snug max-w-xl pt-3 border-t border-line/70">
          <span className="font-semibold text-ink">
            Frente a {transform.contrastWithPrevious.previousConnectorJp}
          </span>{' '}
          ({renderMixedJpText(transform.contrastWithPrevious.previousSentenceJp)} ·{' '}
          {transform.contrastWithPrevious.previousMeaningEs}):{' '}
          {renderMixedJpText(transform.contrastWithPrevious.differenceEs)}
        </p>
      ) : null}
    </div>
  );
}

export function GrammarTeachingBody({
  jp,
  meaningEs,
  schema,
  step,
  canPlaySymbolAudio = false,
  onPlaySymbolAudio
}: {
  jp?: string;
  meaningEs?: string;
  schema: GrammarTeachingSchema;
  step?: 0 | 1 | 2;
  canPlaySymbolAudio?: boolean;
  onPlaySymbolAudio?: () => void;
}) {
  const targetJp =
    jp ?? schema.formulaSegments.find((seg) => Boolean(seg.sampleJp))?.sampleJp ?? '';
  const cleanMeaning = (meaningEs ?? '').replace(/\s*\(partícula[^)]*\)/gi, '').trim();
  const displayTitle = cleanMeaning || schema.categoryLabelEs;

  if (step === 1 && schema.wordTransform) {
    return <WordTransformCard transform={schema.wordTransform} />;
  }

  if (step === 2 || (step === 1 && !schema.wordTransform)) {
    return (
      <div className="py-1 sm:py-2 flex flex-col items-center text-center space-y-4">
        <SyntaxFormulaStrip segments={schema.formulaSegments} />
        {schema.examples.length > 0 ? (
          <div className="w-full pt-3 border-t border-line/70">
            <InterlinearSentenceCard examples={schema.examples} />
          </div>
        ) : null}
      </div>
    );
  }

  return (
    <div className="py-1 sm:py-2 flex flex-col items-center text-center space-y-4">
      <div className="space-y-2 flex flex-col items-center">
        {targetJp ? (
          <Jp
            as="div"
            className={`${
              targetJp.length <= 2 ? 'text-7xl sm:text-8xl' : 'text-5xl sm:text-6xl'
            } font-bold text-syntax-connector select-all tracking-tight leading-none`}
          >
            {targetJp}
          </Jp>
        ) : null}

        {(schema.pronunciationBadgeEs || schema.keyboardKeyHint || canPlaySymbolAudio) ? (
          <div className="flex flex-wrap items-center justify-center gap-x-2.5 gap-y-1 text-base sm:text-lg font-semibold text-ink">
            {schema.pronunciationBadgeEs ? <span>{schema.pronunciationBadgeEs}</span> : null}
            {schema.keyboardKeyHint ? (
              <span className="text-muted font-mono text-sm sm:text-base font-normal">
                · tecla {schema.keyboardKeyHint}
              </span>
            ) : null}
            {canPlaySymbolAudio && onPlaySymbolAudio ? (
              <button
                type="button"
                onPointerDown={() => clearPendingAutoplay()}
                onClick={onPlaySymbolAudio}
                className="inline-flex items-center gap-1 text-sm font-semibold text-brand hover:underline underline-offset-4 cursor-pointer"
                aria-label={`Escuchar ${targetJp || schema.categoryLabelEs}`}
              >
                <Volume2 className="w-4 h-4 shrink-0" />
                <span>Escuchar</span>
              </button>
            ) : null}
          </div>
        ) : null}
      </div>

      <div className="space-y-1.5 max-w-xl mx-auto">
        <h2 className="text-xl sm:text-2xl font-bold text-ink leading-tight">
          {renderMixedJpText(displayTitle)}
        </h2>
        <p className="text-sm sm:text-base text-muted leading-relaxed">
          {renderMixedJpText(schema.oneLineCoreEs)}
        </p>
      </div>

      {step === 0 && schema.orthographyContrast ? (
        <div className="w-full">
          <OrthographyContrastBlock contrast={schema.orthographyContrast} />
        </div>
      ) : null}

      {step === undefined && schema.examples.length > 0 ? (
        <div className="w-full pt-4 border-t border-line/70">
          <InterlinearSentenceCard examples={schema.examples} />
        </div>
      ) : null}
    </div>
  );
}

export function GrammarBridgeIntroView({
  data,
  onContinue,
  continueBtnRef
}: {
  data: GrammarBlockIntroData;
  onContinue: () => void;
  continueBtnRef?: RefObject<HTMLButtonElement | null>;
}) {
  return (
    <div className="my-auto w-full max-w-3xl mx-auto flex flex-col justify-center gap-4 py-2">
      <section aria-label="Introducción a conectores gramaticales">
        <article className="ficha-papel w-full px-6 py-6 sm:px-10 sm:py-8 space-y-6 shadow-sm border-2 border-syntax-connector/40 text-center">
          <div className="space-y-1.5 flex flex-col items-center">
            <span className="inline-flex items-center px-2.5 py-0.5 rounded-[var(--r-sm)] text-xs font-bold uppercase tracking-wider bg-syntax-connector-soft text-syntax-connector">
              {data.eyebrowEs}
            </span>
            <h1 className="text-2xl sm:text-3xl font-bold text-ink leading-snug max-w-2xl">
              {data.titleEs}
            </h1>
          </div>

          <div className="py-2">
            <InterlinearSentenceCard example={data.demoSentence} />
          </div>

          <div className="pt-4 border-t border-line/70">
            <p className="text-sm sm:text-base text-muted leading-relaxed max-w-xl mx-auto">
              {renderMixedJpText(data.leadEs)}
            </p>
          </div>
        </article>
      </section>

      <footer className="flex flex-wrap items-center justify-center sm:justify-between gap-3">
        <button
          ref={continueBtnRef}
          type="button"
          onClick={onContinue}
          className="w-full sm:w-auto px-7 py-2.5 bg-brand hover:bg-brand-hover text-brand-ink font-bold text-sm sm:text-base rounded-[var(--r-sm)] cursor-pointer transition-colors shadow-sm"
        >
          {data.ctaLabelEs} →
        </button>
        <span className="text-xs sm:text-sm text-muted">
          Pulsa Enter cuando estés listo
        </span>
      </footer>
    </div>
  );
}
