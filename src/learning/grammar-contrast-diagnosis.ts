import { finalizeConvertedInput } from './input-conversion';

export type GrammarContrastLevel = 'Fundamentos' | 'N5' | 'N4' | 'N3' | 'N2' | 'N1';

export interface GrammarContrastItem {
  id: string;
  sentenceWithBlank: string;
  translationEs: string;
  correctOption: string;
  contrastReasonEs: string;
}

export interface GrammarContrastBuildBlocks {
  orderedBlocks: string[];
  shuffledOrder: number[];
  acceptedOrders?: number[][];
  translationEs: string;
  starIndex?: number;
  syntaxNoteEs?: string;
}

export interface GrammarContrastSet {
  id: string;
  level: GrammarContrastLevel;
  stage?: GrammarContrastLevel;
  focusOption?: string;
  titleEs: string;
  options: string[];
  items: GrammarContrastItem[];
  buildBlocks?: GrammarContrastBuildBlocks;
}

export interface GrammarContrastCatalog {
  schema: string;
  contrasts: GrammarContrastSet[];
}

export const GRAMMAR_CONTRAST_BLANK = '［ ＿＿ ］';

export function splitSentenceAtBlank(sentenceWithBlank: string): {
  before: string;
  after: string;
  hasBlank: boolean;
} {
  const idx = sentenceWithBlank.indexOf(GRAMMAR_CONTRAST_BLANK);
  if (idx === -1) {
    return { before: sentenceWithBlank, after: '', hasBlank: false };
  }
  return {
    before: sentenceWithBlank.slice(0, idx),
    after: sentenceWithBlank.slice(idx + GRAMMAR_CONTRAST_BLANK.length),
    hasBlank: true
  };
}

function normalizeGrammarTargetText(raw: string): string {
  return raw.replace(/[〜～\s。、！？.,!?]/g, '').trim();
}

const MASU_STEM_TO_DICT: ReadonlyArray<readonly [string, readonly string[]]> = [
  ['い', ['う', 'いる']],
  ['き', ['く', 'きる', 'くる']],
  ['ぎ', ['ぐ', 'ぎる']],
  ['し', ['する', 'す']],
  ['ち', ['つ', 'ちる']],
  ['に', ['ぬ', 'にる']],
  ['び', ['ぶ', 'びる']],
  ['み', ['む', 'みる']],
  ['り', ['る', 'りる']]
];

function toBasePoliteDictionaryForms(normJp: string): string[] {
  const out = new Set<string>([normJp]);
  const addDeinflected = (s: string) => {
    out.add(s);
    if (s.endsWith('です') && s.length > 2) {
      out.add(s.slice(0, -2));
    }
    for (const suffix of ['ませんでした', 'ました', 'ません', 'ます'] as const) {
      if (s.endsWith(suffix) && s.length > suffix.length) {
        const preMasu = s.slice(0, -suffix.length);
        out.add(`${preMasu}る`);
        const lastMora = preMasu.slice(-1);
        for (const [mora, endings] of MASU_STEM_TO_DICT) {
          if (lastMora === mora) {
            const root = preMasu.slice(0, -1);
            for (const end of endings) {
              out.add(`${root}${end}`);
            }
          }
        }
      }
    }
  };
  addDeinflected(normJp);
  const kanaTail = normJp.match(/[\u3040-\u309f]+$/)?.[0];
  if (kanaTail && kanaTail.length >= 2 && kanaTail !== normJp) {
    addDeinflected(kanaTail);
  }
  return Array.from(out);
}

function grammarOptionMatchesPiece(rawOpt: string, rawTarget: string): boolean {
  const normOpt = normalizeGrammarTargetText(rawOpt);
  const normTarget = normalizeGrammarTargetText(rawTarget);
  if (!normOpt || !normTarget) return false;
  if (normOpt === normTarget) return true;

  const optForms = toBasePoliteDictionaryForms(normOpt);
  const targetForms = toBasePoliteDictionaryForms(normTarget);
  for (const oform of optForms) {
    for (const tform of targetForms) {
      if (oform === tform) return true;
      if (tform.length >= 2 && oform.endsWith(tform)) return true;
      if (oform.length >= 2 && tform.endsWith(oform)) return true;
      if (tform.length >= 4 && oform.length >= 4 && oform.slice(-4) === tform.slice(-4)) {
        return true;
      }
    }
  }
  return false;
}

function rankContrastCandidatesForItem(
  item: { kind: string; jp: string; stage?: string },
  contrasts: readonly GrammarContrastSet[]
): GrammarContrastSet[] {
  if (item.kind !== 'grammar') return [];
  const target = normalizeGrammarTargetText(item.jp);
  if (!target) return [];

  const candidates = contrasts.filter((contrast) =>
    contrast.options.some((opt) => grammarOptionMatchesPiece(opt, target))
  );
  if (candidates.length === 0) return [];

  const contrastStage = (c: GrammarContrastSet): string => c.stage ?? c.level;
  const isFocusMatch = (c: GrammarContrastSet): boolean => {
    if (c.focusOption && grammarOptionMatchesPiece(c.focusOption, target)) {
      return true;
    }
    if (c.options[0] && grammarOptionMatchesPiece(c.options[0], target)) {
      return true;
    }
    const firstCorrect = c.items[0]?.correctOption;
    return Boolean(firstCorrect && grammarOptionMatchesPiece(firstCorrect, target));
  };

  return [...candidates].sort((a, b) => {
    const aExact = item.stage && contrastStage(a) === item.stage ? 0 : 1;
    const bExact = item.stage && contrastStage(b) === item.stage ? 0 : 1;
    if (aExact !== bExact) return aExact - bExact;

    const aFallback = item.stage === 'Fundamentos' && contrastStage(a) === 'N5' ? 0 : 1;
    const bFallback = item.stage === 'Fundamentos' && contrastStage(b) === 'N5' ? 0 : 1;
    if (aFallback !== bFallback) return aFallback - bFallback;

    const aFocus = isFocusMatch(a) ? 0 : 1;
    const bFocus = isFocusMatch(b) ? 0 : 1;
    return aFocus - bFocus;
  });
}

/**
 * Selecciona un único micro-contraste guiado para un ítem `grammar`.
 * Prioriza coincidencia exacta en `stage` (p. ej. 'Fundamentos' antes de hacer fallback a 'N5')
 * y prioriza el contraste cuyo foco coincida con la pieza estudiada.
 */
export function findGuidedContrastForGrammarItem(
  item: { kind: string; jp: string; stage?: string },
  contrasts: readonly GrammarContrastSet[]
): GrammarContrastSet | null {
  const ranked = rankContrastCandidatesForItem(item, contrasts);
  const chosen = ranked[0];
  if (!chosen) return null;
  const matchingItem =
    chosen.items.find((ci) => grammarOptionMatchesPiece(ci.correctOption, item.jp)) ??
    chosen.items[0];
  if (!matchingItem) return null;

  return {
    ...chosen,
    items: [matchingItem]
  };
}

export interface GrammarConfusionDiagnosis {
  contrastId: string;
  expectedOption: string;
  chosenOption: string;
  explanationEs: string;
}

function normalizeSpanishDiagnosticToken(text: string): string {
  return text
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/^(?:el|la|los|las|un|una|particula|conector|marcador\s+de)\s+/g, '')
    .replace(/[¡!¿?.,;:«»"'()[\]]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function extractFirstSentenceEs(text: string): string {
  const trimmed = text.trim();
  const dotIdx = trimmed.indexOf('. ');
  if (dotIdx !== -1) {
    return trimmed.slice(0, dotIdx + 1);
  }
  return trimmed.endsWith('.') ? trimmed : `${trimmed}.`;
}

/**
 * Diagnostica de forma 100 % genérica y dirigida por datos (`grammar-contrasts.json`)
 * si una respuesta fallida en `P1`, `P5` o `P6` sobre un ítem `kind === 'grammar'`
 * corresponde a otra opción de su contraste asociado, devolviendo por qué esa opción
 * no encaja frente a la esperada sin excepciones por palabra.
 */
export function diagnoseGrammarContrastConfusion(params: {
  item: {
    id?: string;
    kind: string;
    jp: string;
    stage?: string;
    meaning?: string;
    acceptedMeanings?: string[];
  };
  rawGiven: string;
  finalCandidate?: string;
  expectedScript: 'kana' | 'romaji' | 'spanish';
  cuePrimaryText?: string | null;
  contrasts: readonly GrammarContrastSet[];
  grammarItems?: ReadonlyArray<{
    jp: string;
    romaji?: string;
    acceptedRomaji?: string[];
    meaning?: string;
    acceptedMeanings?: string[];
    stage?: string;
  }>;
}): GrammarConfusionDiagnosis | null {
  const {
    item,
    rawGiven,
    finalCandidate,
    expectedScript,
    cuePrimaryText,
    contrasts,
    grammarItems
  } = params;
  if (item.kind !== 'grammar') return null;

  const rankedContrasts = rankContrastCandidatesForItem(item, contrasts);
  if (rankedContrasts.length === 0) return null;

  const rawTrimmed = rawGiven.trim();
  const candidateTrimmed = (finalCandidate ?? rawTrimmed).trim();
  if (!rawTrimmed && !candidateTrimmed) return null;

  const jpCandidates = new Set<string>();
  if (expectedScript !== 'spanish') {
    for (const src of [candidateTrimmed, rawTrimmed]) {
      const norm = normalizeGrammarTargetText(src);
      if (norm) jpCandidates.add(norm);
      if (/^[a-zA-Z\-~\s]+$/.test(src)) {
        const converted = normalizeGrammarTargetText(
          finalizeConvertedInput(src.trim().toLowerCase(), 'hiragana')
        );
        if (converted) jpCandidates.add(converted);
      }
    }
    if (grammarItems && /^[a-zA-Z\-~\s]+$/.test(rawTrimmed)) {
      const lowerRom = rawTrimmed.toLowerCase();
      for (const gi of grammarItems) {
        const romList = [gi.romaji, ...(gi.acceptedRomaji ?? [])]
          .filter((r): r is string => Boolean(r))
          .map((r) => r.trim().toLowerCase());
        if (romList.includes(lowerRom)) {
          jpCandidates.add(normalizeGrammarTargetText(gi.jp));
        }
      }
    }
  }

  const clozeParts = (() => {
    if (!cuePrimaryText) return null;
    const match = cuePrimaryText.match(/^(.*?)(?:＿+|_+|\[\s*＿+\s*\]|［\s*＿+\s*］)(.*)$/);
    if (!match) return null;
    return {
      prefix: normalizeGrammarTargetText(match[1] ?? ''),
      suffix: normalizeGrammarTargetText(match[2] ?? '')
    };
  })();

  const normSpanishInput =
    expectedScript === 'spanish' ? normalizeSpanishDiagnosticToken(rawTrimmed) : '';

  for (const contrast of rankedContrasts) {
    const expectedOpt =
      contrast.options.find((opt) => grammarOptionMatchesPiece(opt, item.jp)) ?? item.jp;
    const otherOptions = contrast.options.filter(
      (opt) => !grammarOptionMatchesPiece(opt, item.jp)
    );
    if (otherOptions.length === 0) continue;

    let matchedOtherOpt: string | null = null;

    if (expectedScript !== 'spanish') {
      for (const opt of otherOptions) {
        for (const cand of jpCandidates) {
          if (grammarOptionMatchesPiece(opt, cand)) {
            matchedOtherOpt = opt;
            break;
          }
          if (
            clozeParts &&
            (clozeParts.prefix.length > 0 || clozeParts.suffix.length > 0)
          ) {
            const filledWithOpt = `${clozeParts.prefix}${normalizeGrammarTargetText(opt)}${clozeParts.suffix}`;
            if (cand === filledWithOpt) {
              matchedOtherOpt = opt;
              break;
            }
          }
        }
        if (matchedOtherOpt) break;
      }
    } else if (normSpanishInput.length >= 2) {
      const expectedGlosses = new Set(
        [item.meaning, ...(item.acceptedMeanings ?? [])]
          .filter((g): g is string => Boolean(g))
          .map(normalizeSpanishDiagnosticToken)
          .filter(Boolean)
      );
      if (!expectedGlosses.has(normSpanishInput)) {
        if (grammarItems) {
          for (const opt of otherOptions) {
            const matchingCatalogGrammar = grammarItems.filter((gi) =>
              grammarOptionMatchesPiece(opt, gi.jp)
            );
            const matchesCatalogGloss = matchingCatalogGrammar.some((gi) => {
              const glosses = [gi.meaning, ...(gi.acceptedMeanings ?? [])]
                .filter((g): g is string => Boolean(g))
                .flatMap((g) => [
                  normalizeSpanishDiagnosticToken(g.replace(/\([^)]*\)/g, '')),
                  ...g
                    .split(/[/,;]/)
                    .map((part) => normalizeSpanishDiagnosticToken(part.replace(/\([^)]*\)/g, '')))
                ])
                .filter((g) => g.length >= 2 && !expectedGlosses.has(g));
              return glosses.includes(normSpanishInput);
            });
            if (matchesCatalogGloss) {
              matchedOtherOpt = opt;
              break;
            }
          }
        }
        if (!matchedOtherOpt && normSpanishInput.length >= 4) {
          for (const opt of otherOptions) {
            const optClauses = contrast.items
              .flatMap((ci) => ci.contrastReasonEs.split(/(?:\.\s+|;\s+|,\s+|\s+y\s+)/))
              .filter(
                (clause) =>
                  clause.includes(opt) &&
                  !otherOptions.some((other) => other !== opt && clause.includes(other))
              );
            const matchesReasonClause = optClauses.some((clause) =>
              normalizeSpanishDiagnosticToken(clause).includes(normSpanishInput)
            );
            if (matchesReasonClause) {
              matchedOtherOpt = opt;
              break;
            }
          }
        }
      }
    }

    if (!matchedOtherOpt) continue;

    const expectedContrastItem =
      contrast.items.find((ci) => grammarOptionMatchesPiece(ci.correctOption, expectedOpt)) ??
      contrast.items[0];
    if (!expectedContrastItem) continue;

    const chosenContrastItem =
      contrast.items.find((ci) =>
        grammarOptionMatchesPiece(ci.correctOption, matchedOtherOpt!)
      ) ??
      contrasts
        .flatMap((c) => c.items)
        .find((ci) => grammarOptionMatchesPiece(ci.correctOption, matchedOtherOpt!));

    const reasonText = expectedContrastItem.contrastReasonEs.trim();
    const mentionsChosenDirectly = reasonText.includes(
      normalizeGrammarTargetText(matchedOtherOpt)
    );

    const explanationEs = mentionsChosenDirectly
      ? `Elegiste ${matchedOtherOpt}: ${reasonText}`
      : chosenContrastItem
        ? `Elegiste ${matchedOtherOpt} (${extractFirstSentenceEs(chosenContrastItem.contrastReasonEs).replace(/\.$/, '')}). Aquí corresponde ${expectedOpt}: ${extractFirstSentenceEs(reasonText)}`
        : `Elegiste ${matchedOtherOpt}, pero aquí corresponde ${expectedOpt}: ${reasonText}`;

    return {
      contrastId: contrast.id,
      expectedOption: expectedOpt,
      chosenOption: matchedOtherOpt,
      explanationEs
    };
  }

  return null;
}
