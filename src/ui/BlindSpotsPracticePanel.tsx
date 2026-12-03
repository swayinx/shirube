import { useState } from 'react';
import { Volume2 } from 'lucide-react';
import { hasAudioAsset, playAudioAssetById } from '../audio';
import {
  IME_HOMOPHONE_DRILLS,
  IMMERSION_BRIDGES,
  KEIGO_SCENARIOS,
  ONOMATOPOEIA_CHUNKS,
  SPOKEN_CONTRACTIONS,
  type ContractionRegister,
  type OnomatopoeiaCategory
} from '../course/blind-spots-pack';
import { renderMixedJpText } from '../screens/TodayScreen';
import Jp from './Jp';

type BlindSpotTabId =
  | 'contracciones'
  | 'onomatopeyas'
  | 'keigo'
  | 'homofonos'
  | 'inmersion';

const TABS: readonly { id: BlindSpotTabId; label: string }[] = [
  { id: 'contracciones', label: 'Contracciones' },
  { id: 'onomatopeyas', label: 'Onomatopeyas' },
  { id: 'keigo', label: 'Keigo (5 tipos Bunkacho)' },
  { id: 'homofonos', label: 'Homófonos IME' },
  { id: 'inmersion', label: 'Puente inmersión' }
];

const REGISTER_LABELS: Record<ContractionRegister, string> = {
  casual: 'Casual',
  familiar: 'Familiar',
  'polite-conversational': 'Cortés cotidiano',
  keigo: 'Keigo',
  'formal-written': 'Escrito formal',
  'business-email': 'Correo laboral'
};

const ONOMATOPOEIA_CATEGORY_LABELS: Record<OnomatopoeiaCategory, string> = {
  giongo: 'Giongo (sonido físico)',
  gitaigo: 'Gitaigo (estado o textura)',
  giseigo: 'Giseigo (voz o emoción)'
};

export default function BlindSpotsPracticePanel() {
  const [activeTab, setActiveTab] = useState<BlindSpotTabId>('contracciones');
  const [imeSelections, setImeSelections] = useState<Record<string, string>>({});

  function selectImeCandidate(
    drillId: string,
    candidateIndex: number,
    chosenKanji: string
  ) {
    const key = `${drillId}:${candidateIndex}`;
    setImeSelections((prev) => ({ ...prev, [key]: chosenKanji }));
  }

  function resetImePractice() {
    setImeSelections({});
  }

  return (
    <div className="space-y-4">
      <div
        role="tablist"
        aria-label="Secciones de puntos ciegos"
        className="flex flex-wrap gap-2 border-b border-line pb-3"
      >
        {TABS.map((tab) => {
          const isActive = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              role="tab"
              aria-selected={isActive}
              onClick={() => setActiveTab(tab.id)}
              className={`px-3 py-1.5 text-xs border rounded-[var(--r-sm)] cursor-pointer transition-colors ${
                isActive
                  ? 'border-brand bg-brand-soft text-brand font-bold'
                  : 'border-line bg-canvas text-ink hover:border-brand'
              }`}
            >
              {tab.label}
            </button>
          );
        })}
      </div>

      {activeTab === 'contracciones' ? (
        <div className="space-y-3">
          <p className="text-xs text-muted">
            Contracciones frecuentes del habla real y los registros donde están
            permitidas o deben evitarse.
          </p>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {SPOKEN_CONTRACTIONS.map((item) => (
              <div
                key={item.id}
                className="p-3 border border-line bg-canvas rounded-[var(--r-sm)] space-y-2 text-xs"
              >
                <div className="flex flex-wrap items-baseline justify-between gap-2">
                  <div className="flex items-baseline gap-2">
                    <Jp className="text-base font-bold text-brand">
                      {item.contractedForm}
                    </Jp>
                    <span className="text-muted">←</span>
                    <Jp className="text-sm text-ink">{item.fullForm}</Jp>
                  </div>
                  <span className="font-mono text-muted">
                    {item.readingContracted} ({item.readingFull})
                  </span>
                </div>

                <div className="flex flex-wrap gap-1.5">
                  {item.allowedRegisters.map((reg) => (
                    <span
                      key={`ok-${reg}`}
                      className="px-2 py-0.5 border border-line bg-paper text-ok font-bold rounded-[var(--r-sm)]"
                    >
                      Sí: {REGISTER_LABELS[reg]}
                    </span>
                  ))}
                  {item.prohibitedRegisters.map((reg) => (
                    <span
                      key={`no-${reg}`}
                      className="px-2 py-0.5 border border-line bg-paper text-warn font-bold rounded-[var(--r-sm)]"
                    >
                      Evitar: {REGISTER_LABELS[reg]}
                    </span>
                  ))}
                </div>

                <p className="text-muted leading-snug">
                  {renderMixedJpText(item.registerNote)}
                </p>

                <div className="pt-2 border-t border-line space-y-0.5">
                  <div className="flex items-baseline justify-between gap-2">
                    <Jp as="div" className="font-bold text-ink">
                      {item.example.contracted}
                    </Jp>
                    {hasAudioAsset(`bs-con-${item.id}-short`) ? (
                      <button
                        type="button"
                        onClick={() =>
                          playAudioAssetById(`bs-con-${item.id}-short`)
                        }
                        className="inline-flex items-center gap-1 text-xs text-muted hover:text-ink cursor-pointer shrink-0"
                        aria-label={`Escuchar forma contraída ${item.contractedForm}`}
                      >
                        <Volume2 className="w-3 h-3 text-brand" />
                        <span>Escuchar</span>
                      </button>
                    ) : null}
                  </div>
                  <div className="flex items-baseline justify-between gap-2 text-muted">
                    <div>
                      Formal: <Jp className="text-ink">{item.example.full}</Jp>
                    </div>
                    {hasAudioAsset(`bs-con-${item.id}-full`) ? (
                      <button
                        type="button"
                        onClick={() =>
                          playAudioAssetById(`bs-con-${item.id}-full`)
                        }
                        className="inline-flex items-center gap-1 text-xs text-muted hover:text-ink cursor-pointer shrink-0"
                        aria-label={`Escuchar forma formal ${item.fullForm}`}
                      >
                        <Volume2 className="w-3 h-3 text-brand" />
                        <span>Escuchar</span>
                      </button>
                    ) : null}
                  </div>
                  <div className="font-mono text-muted">
                    <Jp>{item.example.readingContracted}</Jp>
                  </div>
                  <div className="text-ink">{item.example.translationEs}</div>
                </div>
              </div>
            ))}
          </div>
        </div>
      ) : null}

      {activeTab === 'onomatopeyas' ? (
        <div className="space-y-3">
          <p className="text-xs text-muted">
            Onomatopeyas en bloque sintáctico obligatorio, con contraste sordo
            frente a sonoro (dakuten) cuando aplica.
          </p>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {ONOMATOPOEIA_CHUNKS.map((ono) => (
              <div
                key={ono.id}
                className="p-3 border border-line bg-canvas rounded-[var(--r-sm)] space-y-2 text-xs"
              >
                <div className="flex flex-wrap items-baseline justify-between gap-2">
                  <div className="flex items-baseline gap-2">
                    <Jp className="text-base font-bold text-brand">
                      {ono.baseForm}
                    </Jp>
                    <span className="font-mono text-muted">{ono.reading}</span>
                  </div>
                  <span className="px-2 py-0.5 border border-line bg-paper text-ink rounded-[var(--r-sm)]">
                    {ONOMATOPOEIA_CATEGORY_LABELS[ono.category]}
                  </span>
                </div>

                <div className="text-muted">
                  Patrón: <span className="text-ink">{renderMixedJpText(ono.grammaticalPattern)}</span>
                </div>

                <div className="p-2 border border-line bg-paper rounded-[var(--r-sm)] space-y-0.5">
                  <div className="flex items-baseline justify-between gap-2">
                    <Jp as="div" className="font-bold text-ink">
                      {ono.mandatoryChunk}
                    </Jp>
                    {hasAudioAsset(`bs-ono-${ono.id}`) ? (
                      <button
                        type="button"
                        onClick={() => playAudioAssetById(`bs-ono-${ono.id}`)}
                        className="inline-flex items-center gap-1 text-xs text-muted hover:text-ink cursor-pointer shrink-0"
                        aria-label={`Escuchar ${ono.baseForm}`}
                      >
                        <Volume2 className="w-3 h-3 text-brand" />
                        <span>Escuchar</span>
                      </button>
                    ) : null}
                  </div>
                  <div className="text-muted">{ono.chunkTranslationEs}</div>
                </div>

                {ono.dakutenPair ? (
                  <div className="pt-2 border-t border-line space-y-1">
                    <div className="flex items-baseline gap-2">
                      <span className="font-bold text-ink">Par sonoro:</span>
                      <Jp className="font-bold text-brand">
                        {ono.dakutenPair.voicedForm}
                      </Jp>
                      <span className="font-mono text-muted">
                        ({ono.dakutenPair.voicedReading})
                      </span>
                    </div>
                    <p className="text-muted leading-snug">
                      {renderMixedJpText(ono.dakutenPair.contrastNote)}
                    </p>
                  </div>
                ) : null}
              </div>
            ))}
          </div>
        </div>
      ) : null}

      {activeTab === 'keigo' ? (
        <div className="space-y-3">
          <p className="text-xs text-muted">
            Clasificación oficial Bunkacho en 5 categorías según dirección de
            respeto entre hablante, oyente y referente.
          </p>
          <div className="space-y-2.5">
            {KEIGO_SCENARIOS.map((k) => (
              <div
                key={k.id}
                className="p-3 border border-line bg-canvas rounded-[var(--r-sm)] space-y-1.5 text-xs"
              >
                <div className="flex flex-wrap items-baseline justify-between gap-2">
                  <div className="flex items-baseline gap-2">
                    <Jp className="text-sm font-bold text-brand">
                      {k.bunkachoType}
                    </Jp>
                    <span className="font-bold text-ink">
                      {renderMixedJpText(k.bunkachoLabelEs)}
                    </span>
                  </div>
                  <span className="text-muted">
                    {k.speakerRole} → {k.listenerRole}
                  </span>
                </div>

                <p className="text-muted">{k.situation}</p>

                <div className="flex flex-wrap items-baseline gap-2">
                  <Jp className="font-bold text-ink">{k.expression}</Jp>
                  <span className="font-mono text-muted">
                    ({renderMixedJpText(k.reading)})
                  </span>
                </div>

                <div className="pt-1.5 border-t border-line space-y-0.5">
                  <Jp as="div" className="font-bold text-ink">
                    {k.exampleSentence}
                  </Jp>
                  <div className="text-muted">{k.translationEs}</div>
                </div>
              </div>
            ))}
          </div>
        </div>
      ) : null}

      {activeTab === 'homofonos' ? (
        <div className="space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <p className="text-xs text-muted">
              Selecciona el kanji correcto según el contexto de cada oración para
              entrenar la elección en el IME.
            </p>
            {Object.keys(imeSelections).length > 0 ? (
              <button
                type="button"
                onClick={resetImePractice}
                className="text-xs text-brand font-bold hover:underline cursor-pointer"
              >
                Reiniciar práctica
              </button>
            ) : null}
          </div>

          <div className="space-y-3">
            {IME_HOMOPHONE_DRILLS.map((drill) => (
              <div
                key={drill.id}
                className="p-3 border border-line bg-canvas rounded-[var(--r-sm)] space-y-2.5 text-xs"
              >
                <div className="flex items-baseline gap-2 border-b border-line pb-1.5">
                  <span className="text-muted">Entrada IME:</span>
                  <Jp className="text-sm font-bold text-brand">
                    {drill.kanaInput}
                  </Jp>
                  <span className="font-mono text-muted">
                    ({drill.romajiInput})
                  </span>
                </div>

                <div className="space-y-2.5">
                  {drill.candidates.map((cand, idx) => {
                    const key = `${drill.id}:${idx}`;
                    const selected = imeSelections[key];
                    const hasAnswered = Boolean(selected);
                    const isCorrect = selected === cand.kanji;

                    return (
                      <div
                        key={`${drill.id}-${cand.kanji}`}
                        className="p-2.5 border border-line bg-paper rounded-[var(--r-sm)] space-y-2"
                      >
                        <div className="space-y-0.5">
                          <Jp as="div" className="text-sm font-bold text-ink">
                            {cand.clozeSentence}
                          </Jp>
                          <div className="text-muted">{cand.translationEs}</div>
                        </div>

                        <div className="flex flex-wrap gap-2">
                          {drill.candidates.map((opt) => {
                            const isPicked = selected === opt.kanji;
                            let btnClass =
                              'border-line bg-canvas text-ink hover:border-brand';
                            if (isPicked) {
                              btnClass = isCorrect
                                ? 'border-ok bg-paper text-ok font-bold'
                                : 'border-warn bg-warn-soft text-warn font-bold';
                            }
                            return (
                              <button
                                key={opt.kanji}
                                type="button"
                                onClick={() =>
                                  selectImeCandidate(drill.id, idx, opt.kanji)
                                }
                                aria-pressed={isPicked}
                                className={`px-3 py-1 border rounded-[var(--r-sm)] cursor-pointer transition-colors ${btnClass}`}
                              >
                                <Jp className="text-sm">{opt.kanji}</Jp>
                              </button>
                            );
                          })}
                        </div>

                        {hasAnswered ? (
                          <div
                            className={`text-xs font-bold ${
                              isCorrect ? 'text-ok' : 'text-warn'
                            }`}
                          >
                            {isCorrect ? (
                              <span>
                                Correcto: <Jp>{cand.kanji}</Jp> ({cand.meaningEs}).
                              </span>
                            ) : (
                              <span>
                                No coincide en este contexto. Elegiste{' '}
                                <Jp>{selected}</Jp>; aquí corresponde{' '}
                                <Jp>{cand.kanji}</Jp> ({cand.meaningEs}).
                              </span>
                            )}
                          </div>
                        ) : null}
                      </div>
                    );
                  })}
                </div>
              </div>
            ))}
          </div>
        </div>
      ) : null}

      {activeTab === 'inmersion' ? (
        <div className="space-y-3">
          <p className="text-xs text-muted">
            Recursos externos graduados para pasar del estudio guiado a la
            lectura y escucha real.
          </p>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {IMMERSION_BRIDGES.map((bridge) => (
              <div
                key={bridge.id}
                className="p-3 border border-line bg-canvas rounded-[var(--r-sm)] space-y-1.5 text-xs"
              >
                <div className="flex items-baseline justify-between gap-2">
                  <span className="font-bold text-ink">{bridge.name}</span>
                  <span className="font-mono text-muted">
                    {bridge.suggestedLevel}
                  </span>
                </div>
                <p className="text-muted leading-snug">{bridge.purpose}</p>
                <div className="flex items-center justify-between pt-1">
                  <span className="text-muted font-mono">
                    Fuente {bridge.reliability}
                  </span>
                  <a
                    href={bridge.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-brand font-bold hover:underline"
                  >
                    Abrir recurso externo
                  </a>
                </div>
              </div>
            ))}
          </div>
        </div>
      ) : null}
    </div>
  );
}
