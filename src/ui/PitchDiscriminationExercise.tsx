import { useEffect, useMemo, useState } from 'react';
import { ArrowRight, Check, RotateCcw, Volume2, X } from 'lucide-react';
import {
  ensureAllAudioStagesLoaded,
  getAudioManifestEntry,
  hasAudioAsset,
  playAudioAssetById,
  stopAnyActiveAudio
} from '../audio';
import prosodyIndexData from '../generated/stage-shards/pitch-minimal-pairs-prosody.json';
import Jp from './Jp';
import PitchContourSvg, { type PitchSource } from './PitchContourSvg';

interface RawProsodyEntry {
  moras: string[];
  accentKernel: number;
  devoicedIndices?: number[];
  source?: string;
}

const PROSODY_ENTRIES: Record<string, RawProsodyEntry> =
  (prosodyIndexData as { entries: Record<string, RawProsodyEntry> }).entries;

export interface PitchMinimalPairMemberDef {
  audioAssetId: string;
  meaningEs: string;
}

export interface PitchMinimalPairDef {
  id: string;
  romaji: string;
  members: readonly [PitchMinimalPairMemberDef, PitchMinimalPairMemberDef];
}

export interface PitchMinimalPairMember {
  audioAssetId: string;
  jp: string;
  reading: string;
  meaningEs: string;
  moras: string[];
  accentKernel: number;
  devoicedIndices: number[];
  source: PitchSource;
  patternLabel: string;
  hasAudio: boolean;
}

export interface PitchMinimalPair {
  id: string;
  romaji: string;
  reading: string;
  members: readonly [PitchMinimalPairMember, PitchMinimalPairMember];
  hasLocalAudio: boolean;
}

/**
 * Definiciones por ID real en src/audio/prosody-index.json y src/audio/manifest.json.
 * Sin caracteres japoneses incrustados: las grafías y moras se leen de los catálogos fuente.
 */
export const PITCH_MINIMAL_PAIR_DEFS: readonly PitchMinimalPairDef[] = [
  {
    id: 'ame',
    romaji: 'ame',
    members: [
      { audioAssetId: 'word-1171900', meaningEs: 'lluvia' },
      { audioAssetId: 'fund-f10-ame-caramelo', meaningEs: 'caramelo' }
    ]
  },
  {
    id: 'hashi',
    romaji: 'hashi',
    members: [
      { audioAssetId: 'fund-f12-hashi-puente', meaningEs: 'puente' },
      { audioAssetId: 'fund-f12-hashi-palillos', meaningEs: 'palillos' }
    ]
  },
  {
    id: 'kaki',
    romaji: 'kaki',
    members: [
      { audioAssetId: 'fund-f10-kaki-ostra', meaningEs: 'ostra' },
      { audioAssetId: 'kanji-freq-1745', meaningEs: 'caqui' }
    ]
  },
  {
    id: 'hana',
    romaji: 'hana',
    members: [
      { audioAssetId: 'word-1194500', meaningEs: 'flor' },
      { audioAssetId: 'kanji-freq-1632', meaningEs: 'nariz' }
    ]
  },
  {
    id: 'kami',
    romaji: 'kami',
    members: [
      { audioAssetId: 'fund-f12-kami-papel', meaningEs: 'papel' },
      { audioAssetId: 'kanji-freq-0347', meaningEs: 'dios' }
    ]
  },
  {
    id: 'ima',
    romaji: 'ima',
    members: [
      { audioAssetId: 'word-ima', meaningEs: 'ahora' },
      { audioAssetId: 'fund-f10-ima-salon', meaningEs: 'salón' }
    ]
  }
];

function normalizePitchSource(raw?: string): PitchSource {
  if (raw === 'kanjium' || raw === 'unidic' || raw === 'ojad' || raw === 'estimated') {
    return raw;
  }
  return 'estimated';
}

export function describeAccentPattern(moraCount: number, accentKernel: number): string {
  if (accentKernel === 0) return 'Heiban (0)';
  if (accentKernel === 1) return 'Atamadaka (1)';
  if (moraCount > 0 && accentKernel === moraCount) return `Odaka (${accentKernel})`;
  return `Nakadaka (${accentKernel})`;
}

export function resolvePitchMinimalPairs(
  defs: readonly PitchMinimalPairDef[] = PITCH_MINIMAL_PAIR_DEFS
): PitchMinimalPair[] {
  const resolved: PitchMinimalPair[] = [];

  for (const def of defs) {
    const [defA, defB] = def.members;
    const prosodyA = PROSODY_ENTRIES[defA.audioAssetId];
    const prosodyB = PROSODY_ENTRIES[defB.audioAssetId];
    if (!prosodyA || !prosodyB) continue;

    const readingA = prosodyA.moras.join('');
    const readingB = prosodyB.moras.join('');
    if (!readingA || readingA !== readingB) continue;
    if (prosodyA.accentKernel === prosodyB.accentKernel) continue;

    const manifestA = getAudioManifestEntry(defA.audioAssetId);
    const manifestB = getAudioManifestEntry(defB.audioAssetId);
    const hasAudioA = hasAudioAsset(defA.audioAssetId);
    const hasAudioB = hasAudioAsset(defB.audioAssetId);

    const memberA: PitchMinimalPairMember = {
      audioAssetId: defA.audioAssetId,
      jp: manifestA?.jp || readingA,
      reading: readingA,
      meaningEs: defA.meaningEs,
      moras: prosodyA.moras,
      accentKernel: prosodyA.accentKernel,
      devoicedIndices: prosodyA.devoicedIndices ?? [],
      source: normalizePitchSource(prosodyA.source),
      patternLabel: describeAccentPattern(prosodyA.moras.length, prosodyA.accentKernel),
      hasAudio: hasAudioA
    };

    const memberB: PitchMinimalPairMember = {
      audioAssetId: defB.audioAssetId,
      jp: manifestB?.jp || readingB,
      reading: readingB,
      meaningEs: defB.meaningEs,
      moras: prosodyB.moras,
      accentKernel: prosodyB.accentKernel,
      devoicedIndices: prosodyB.devoicedIndices ?? [],
      source: normalizePitchSource(prosodyB.source),
      patternLabel: describeAccentPattern(prosodyB.moras.length, prosodyB.accentKernel),
      hasAudio: hasAudioB
    };

    resolved.push({
      id: def.id,
      romaji: def.romaji,
      reading: readingA,
      members: [memberA, memberB],
      hasLocalAudio: hasAudioA && hasAudioB
    });
  }

  return resolved;
}

export const PITCH_MINIMAL_PAIRS: readonly PitchMinimalPair[] = resolvePitchMinimalPairs();

export interface PitchDiscriminationExerciseProps {
  pairs?: readonly PitchMinimalPair[];
  initialPairIndex?: number;
  initialTargetIndex?: 0 | 1;
}

/**
 * Ejercicio auditivo minimalista de discriminación de pares mínimos de pitch accent.
 * Oculta el contorno prosódico (PitchContourSvg) y la respuesta hasta que el usuario elige.
 */
export function PitchDiscriminationExercise({
  pairs: propPairs,
  initialPairIndex = 0,
  initialTargetIndex
}: PitchDiscriminationExerciseProps) {
  const [audioHydratedTick, setAudioHydratedTick] = useState(0);

  useEffect(() => {
    let active = true;
    void ensureAllAudioStagesLoaded()
      .then(() => {
        if (active) setAudioHydratedTick((prev) => prev + 1);
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, []);

  const pairs = useMemo(() => {
    void audioHydratedTick;
    return propPairs ?? resolvePitchMinimalPairs();
  }, [propPairs, audioHydratedTick]);

  const safeInitialIndex =
    pairs.length > 0
      ? Math.min(Math.max(0, initialPairIndex), pairs.length - 1)
      : 0;

  const [pairIndex, setPairIndex] = useState(safeInitialIndex);
  const [targetIndex, setTargetIndex] = useState<0 | 1>(initialTargetIndex ?? 0);
  const [selectedIndex, setSelectedIndex] = useState<0 | 1 | null>(null);
  const [audioPlayed, setAudioPlayed] = useState(false);

  const activePair = useMemo(
    () => pairs[pairIndex] ?? null,
    [pairs, pairIndex]
  );

  useEffect(() => {
    return () => {
      stopAnyActiveAudio();
    };
  }, []);

  if (!activePair) {
    return (
      <section className="border border-line bg-canvas p-5 rounded-[var(--r-sm)] max-w-xl mx-auto">
        <p className="text-sm text-muted">
          No hay pares mínimos verificados disponibles en el índice prosódico.
        </p>
      </section>
    );
  }

  const targetMember = activePair.members[targetIndex];
  const isAnswered = selectedIndex !== null;
  const isCorrect = isAnswered && selectedIndex === targetIndex;

  function playTarget() {
    if (!activePair || !activePair.hasLocalAudio) return;
    if (playAudioAssetById(targetMember.audioAssetId)) {
      setAudioPlayed(true);
    }
  }

  function playMember(index: 0 | 1) {
    if (!activePair) return;
    const member = activePair.members[index];
    if (!member.hasAudio) return;
    playAudioAssetById(member.audioAssetId);
  }

  function selectPair(nextIndex: number) {
    stopAnyActiveAudio();
    setPairIndex(nextIndex);
    setTargetIndex(nextIndex % 2 === 0 ? 0 : 1);
    setSelectedIndex(null);
    setAudioPlayed(false);
  }

  function handleAnswer(choice: 0 | 1) {
    if (isAnswered || !activePair?.hasLocalAudio) return;
    setSelectedIndex(choice);
  }

  function handleRetry() {
    stopAnyActiveAudio();
    setSelectedIndex(null);
    setAudioPlayed(false);
    setTargetIndex((prev) => (prev === 0 ? 1 : 0));
  }

  function handleNext() {
    if (pairs.length <= 1) {
      handleRetry();
      return;
    }
    const nextIdx = (pairIndex + 1) % pairs.length;
    selectPair(nextIdx);
  }

  return (
    <section
      aria-label="Discriminación auditiva de acento tonal"
      className="border border-line bg-canvas p-5 rounded-[var(--r-sm)] max-w-xl mx-auto space-y-5"
    >
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-line pb-3">
        <h2 className="text-sm font-bold text-ink">Acento tonal</h2>
        <div className="flex flex-wrap gap-1.5" role="tablist" aria-label="Pares mínimos">
          {pairs.map((pair, idx) => {
            const active = idx === pairIndex;
            return (
              <button
                key={pair.id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => selectPair(idx)}
                className={`px-2.5 py-1 text-xs border rounded-[var(--r-sm)] cursor-pointer transition-colors ${
                  active
                    ? 'border-brand bg-brand-soft text-brand font-bold'
                    : 'border-line bg-paper text-muted hover:text-ink hover:border-brand'
                }`}
              >
                <Jp>{pair.reading}</Jp>
              </button>
            );
          })}
        </div>
      </div>

      <div className="flex flex-col items-center gap-3 py-2">
        <Jp as="div" className="text-3xl font-bold text-ink tracking-wide">
          {activePair.reading}
        </Jp>

        {activePair.hasLocalAudio ? (
          <button
            type="button"
            onClick={playTarget}
            className="inline-flex items-center gap-2 px-4 py-2 text-sm font-bold bg-brand hover:bg-brand-hover text-brand-ink rounded-[var(--r-sm)] cursor-pointer"
          >
            <Volume2 className="w-4 h-4" />
            <span>{audioPlayed ? 'Escuchar de nuevo' : 'Escuchar'}</span>
          </button>
        ) : (
          <div className="w-full border border-line bg-paper p-3 rounded-[var(--r-sm)] text-xs text-muted text-center">
            Este par requiere síntesis local de audio para habilitar la práctica auditiva.
          </div>
        )}
      </div>

      {!isAnswered ? (
        <div className="grid grid-cols-2 gap-3">
          {activePair.members.map((member, idx) => {
            const choice = idx as 0 | 1;
            return (
              <button
                key={member.audioAssetId}
                type="button"
                disabled={!activePair.hasLocalAudio}
                onClick={() => handleAnswer(choice)}
                className="px-4 py-3 text-sm font-bold border border-line bg-paper text-ink rounded-[var(--r-sm)] hover:border-brand cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
              >
                {member.meaningEs}
              </button>
            );
          })}
        </div>
      ) : (
        <div className="space-y-4">
          <div
            className={`flex items-center gap-2 px-3 py-2 border rounded-[var(--r-sm)] text-xs font-bold ${
              isCorrect
                ? 'border-line bg-paper text-ok'
                : 'border-line bg-paper text-warn'
            }`}
          >
            {isCorrect ? <Check className="w-4 h-4" /> : <X className="w-4 h-4" />}
            <span>
              {isCorrect ? 'Correcto' : 'No era esa opción'} — escuchaste «{targetMember.meaningEs}».
            </span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {activePair.members.map((member, idx) => {
              const choice = idx as 0 | 1;
              const isTarget = choice === targetIndex;
              return (
                <div
                  key={member.audioAssetId}
                  className={`border p-3 rounded-[var(--r-sm)] space-y-2 ${
                    isTarget ? 'border-brand bg-brand-soft' : 'border-line bg-paper'
                  }`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <Jp as="div" className="text-lg font-bold text-ink">
                        {member.jp}
                      </Jp>
                      <div className="text-xs text-muted">
                        {member.meaningEs} · {member.patternLabel}
                      </div>
                    </div>
                    {member.hasAudio ? (
                      <button
                        type="button"
                        aria-label={`Escuchar ${member.meaningEs}`}
                        onClick={() => playMember(choice)}
                        className="inline-flex items-center justify-center p-1.5 border border-line bg-canvas hover:border-brand rounded-[var(--r-sm)] cursor-pointer text-brand"
                      >
                        <Volume2 className="w-3.5 h-3.5" />
                      </button>
                    ) : null}
                  </div>

                  <PitchContourSvg
                    moras={member.moras}
                    accentKernel={member.accentKernel}
                    devoicedIndices={member.devoicedIndices}
                    source={member.source}
                  />
                </div>
              );
            })}
          </div>

          <div className="flex flex-wrap items-center justify-end gap-2">
            <button
              type="button"
              onClick={handleRetry}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-bold border border-line bg-paper text-ink hover:border-brand rounded-[var(--r-sm)] cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>Repetir par</span>
            </button>
            {pairs.length > 1 ? (
              <button
                type="button"
                onClick={handleNext}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-bold bg-brand hover:bg-brand-hover text-brand-ink rounded-[var(--r-sm)] cursor-pointer"
              >
                <span>Siguiente par</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            ) : null}
          </div>
        </div>
      )}
    </section>
  );
}

export default PitchDiscriminationExercise;
