export const excludedSenseTags = ['arch', 'obs', 'obsc', 'vulg', 'derog', 'sl', 'm-sl', 'rare', 'name'];
export const excludedFormInfoTags = ['ateji', 'rK', 'oK', 'ok', 'ik', 'iK'];
const excluded = new Set(excludedSenseTags);
const excludedFormInfo = new Set(excludedFormInfoTags);

const blocks = (block, tag) => [...block.matchAll(new RegExp(`<${tag}>([\\s\\S]*?)</${tag}>`, 'gu'))].map(match => match[1]);
const value = (block, tag) => block.match(new RegExp(`<${tag}>([^<]+)</${tag}>`, 'u'))?.[1];
const values = (block, tag) => blocks(block, tag).map(value => value.trim());
const tags = (block, tag) => values(block, tag).map(tag => /^&([^;]+);$/u.exec(tag)?.[1] ?? tag);

export function parseJmdictEntries(xml) {
  const entries = new Map();
  for (const [, block] of xml.matchAll(/<entry>([\s\S]*?)<\/entry>/gu)) {
    const jmdictId = Number(value(block, 'ent_seq'));
    if (!Number.isSafeInteger(jmdictId)) continue;
    const kanji = blocks(block, 'k_ele').map(row => ({
      word: value(row, 'keb'), tags: tags(row, 'ke_pri'), info: tags(row, 'ke_inf'),
    })).filter(row => row.word);
    const readings = blocks(block, 'r_ele').map(row => ({
      reading: value(row, 'reb'), restrictions: tags(row, 're_restr'),
      noKanji: /<re_nokanji\s*\/>/u.test(row), tags: tags(row, 're_pri'), info: tags(row, 're_inf'),
    })).filter(row => row.reading);
    const senses = blocks(block, 'sense').map((row, index) => ({
      id: value(row, 's_ord') ?? String(index + 1), tags: tags(row, 'misc'), pos: tags(row, 'pos'),
      restrictedKanji: tags(row, 'stagk'), restrictedReadings: tags(row, 'stagr'),
    }));
    entries.set(jmdictId, { kanji, readings, senses });
  }
  return entries;
}

const excludedSense = sense => sense.tags.some(tag => excluded.has(tag))
  || sense.pos.some(pos => /(?:name|surname|company|place-name)/u.test(pos));

export function allowedForms(entry) {
  const kanji = entry.kanji.filter(row => !row.info.some(tag => excludedFormInfo.has(tag)));
  const output = [];
  for (const reading of entry.readings) {
    if (reading.info.some(tag => excludedFormInfo.has(tag))) continue;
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
      output.push({
        word: form.word,
        reading: reading.reading,
        kanaOnly: form.kanaOnly,
        priorityTags: [...new Set([...(form.kanaOnly ? [] : kanji.find(row => row.word === form.word).tags), ...reading.tags])].sort(),
        senseIds: senses.map(sense => sense.id),
        senses,
      });
    }
  }
  return output;
}
