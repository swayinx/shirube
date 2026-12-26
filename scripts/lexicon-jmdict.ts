export interface JmdictKanjiForm {
  word: string;
  tags: string[];
  info: string[];
}

export interface JmdictReadingForm {
  reading: string;
  restrictions: string[];
  noKanji: boolean;
  tags: string[];
  info: string[];
}

export interface JmdictSense {
  id: string;
  tags: string[];
  pos: string[];
  restrictedKanji: string[];
  restrictedReadings: string[];
}

export interface JmdictEntry {
  kanji: JmdictKanjiForm[];
  readings: JmdictReadingForm[];
  senses: JmdictSense[];
}

export interface JmdictAllowedForm {
  word: string;
  reading: string;
  kanaOnly: boolean;
  priorityTags: string[];
  senseIds: string[];
  senses: JmdictSense[];
}

export const excludedSenseTags = ['arch', 'obs', 'obsc', 'vulg', 'derog', 'sl', 'm-sl', 'rare', 'name'];
export const excludedFormInfoTags = ['rK', 'oK', 'ok', 'ik', 'iK'];
export const isCommonPriority = (tag: string): boolean => ['ichi1', 'news1'].includes(tag) || /^nf(?:0[1-9]|[1-3][0-9]|4[0-8])$/u.test(tag);
const excluded = new Set(excludedSenseTags);
const excludedFormInfo = new Set(excludedFormInfoTags);
// Ateji describes the spelling's origin, not rarity. Retain only the exact common spelling.
const eligibleVariant = (row: { info: string[]; tags: string[] }): boolean => !row.info.some(tag => excludedFormInfo.has(tag))
  && (!row.info.includes('ateji') || row.tags.some(isCommonPriority));

const blocks = (block: string, tag: string): string[] => [...block.matchAll(new RegExp(`<${tag}>([\\s\\S]*?)</${tag}>`, 'gu'))].map(match => match[1]);
const value = (block: string, tag: string): string | undefined => block.match(new RegExp(`<${tag}>([^<]+)</${tag}>`, 'u'))?.[1];
const values = (block: string, tag: string): string[] => blocks(block, tag).map(val => val.trim());
const tags = (block: string, tag: string): string[] => values(block, tag).map(t => /^&([^;]+);$/u.exec(t)?.[1] ?? t);

export function parseJmdictEntries(xml: string): Map<number, JmdictEntry> {
  const entries = new Map<number, JmdictEntry>();
  for (const [, block] of xml.matchAll(/<entry>([\s\S]*?)<\/entry>/gu)) {
    const jmdictId = Number(value(block, 'ent_seq'));
    if (!Number.isSafeInteger(jmdictId)) continue;
    const kanji = blocks(block, 'k_ele').map(row => ({
      word: value(row, 'keb') ?? '', tags: tags(row, 'ke_pri'), info: tags(row, 'ke_inf'),
    })).filter(row => row.word.length > 0);
    const readings = blocks(block, 'r_ele').map(row => ({
      reading: value(row, 'reb') ?? '', restrictions: tags(row, 're_restr'),
      noKanji: /<re_nokanji\s*\/>/u.test(row), tags: tags(row, 're_pri'), info: tags(row, 're_inf'),
    })).filter(row => row.reading.length > 0);
    const senses = blocks(block, 'sense').map((row, index) => ({
      id: value(row, 's_ord') ?? String(index + 1), tags: tags(row, 'misc'), pos: tags(row, 'pos'),
      restrictedKanji: tags(row, 'stagk'), restrictedReadings: tags(row, 'stagr'),
    }));
    entries.set(jmdictId, { kanji, readings, senses });
  }
  return entries;
}

const excludedSense = (sense: JmdictSense): boolean => sense.tags.some(tag => excluded.has(tag))
  || sense.pos.some(pos => /(?:name|surname|company|place-name)/u.test(pos));

export function allowedForms(entry: JmdictEntry): JmdictAllowedForm[] {
  const kanji = entry.kanji.filter(eligibleVariant);
  const output: JmdictAllowedForm[] = [];
  for (const reading of entry.readings) {
    if (!eligibleVariant(reading)) continue;
    const forms = reading.noKanji || entry.kanji.length === 0
      ? [{ word: reading.reading, kanaOnly: true }]
      : kanji.filter(row => !reading.restrictions.length || reading.restrictions.includes(row.word))
        .map(row => ({ word: row.word, kanaOnly: false }));
    for (const form of forms) {
      const senses = entry.senses.filter(sense => !excludedSense(sense)
        && (!sense.restrictedReadings.length || sense.restrictedReadings.includes(reading.reading))
        && (form.kanaOnly
          ? !sense.restrictedKanji.length
          : !sense.restrictedKanji.length || sense.restrictedKanji.includes(form.word)));
      if (!senses.length) continue;
      const kanjiTags = form.kanaOnly ? [] : (kanji.find(row => row.word === form.word)?.tags ?? []);
      output.push({
        word: form.word,
        reading: reading.reading,
        kanaOnly: form.kanaOnly,
        priorityTags: [...new Set([...kanjiTags, ...reading.tags])].sort(),
        senseIds: senses.map(sense => sense.id),
        senses,
      });
    }
  }
  return output;
}
