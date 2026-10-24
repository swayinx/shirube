import assert from 'node:assert/strict';
import { test } from 'vitest';
import { allowedForms, parseJmdictEntries } from '../scripts/lexicon-jmdict.mjs';

const parse = entry => parseJmdictEntries(`<JMdict>${entry}</JMdict>`);

test('normaliza entidades de exclusión y emite solo variante/sentido compatible', () => {
  const entries = parse(`<entry><ent_seq>1</ent_seq>
    <k_ele><keb>甲</keb><ke_pri>ichi1</ke_pri></k_ele>
    <k_ele><keb>乙</keb><ke_pri>nf48</ke_pri></k_ele>
    <k_ele><keb>丙</keb><ke_inf>&rK;</ke_inf><ke_pri>nf01</ke_pri></k_ele>
    <r_ele><reb>こう</reb><re_pri>nf49</re_pri></r_ele>
    <sense><s_ord>1</s_ord><stagk>甲</stagk><stagr>こう</stagr><misc>&obs;</misc></sense>
    <sense><s_ord>2</s_ord><stagk>甲</stagk><stagr>こう</stagr><misc>&name;</misc></sense>
    <sense><s_ord>3</s_ord><stagk>乙</stagk><stagr>こう</stagr><misc>&arch;</misc></sense>
    <sense><s_ord>4</s_ord><stagk>甲</stagk><stagr>こう</stagr><pos>n</pos></sense>
  </entry>`);

  const entry = entries.get(1);
  assert.deepEqual(entry.senses.map(sense => sense.tags), [['obs'], ['name'], ['arch'], []]);
  const forms = allowedForms(entry);
  assert.equal(forms.length, 1);
  assert.deepEqual({ ...forms[0], senses: undefined }, {
    word: '甲', reading: 'こう', kanaOnly: false,
    priorityTags: ['ichi1', 'nf49'], senseIds: ['4'], senses: undefined,
  });
  assert.deepEqual(forms[0].senses.map(sense => sense.id), ['4']);
});

test('respeta re_restr, stagr, stagk, re_nokanji y prioridad de cada variante', () => {
  const entries = parse(`<entry><ent_seq>2</ent_seq>
    <k_ele><keb>甲</keb><ke_pri>ichi1</ke_pri></k_ele>
    <k_ele><keb>乙</keb><ke_pri>nf48</ke_pri></k_ele>
    <r_ele><reb>こう</reb><re_restr>甲</re_restr><re_pri>nf49</re_pri></r_ele>
    <r_ele><reb>おつ</reb><re_restr>乙</re_restr><re_pri>nf01</re_pri></r_ele>
    <r_ele><reb>かな</reb><re_nokanji/><re_pri>news1</re_pri></r_ele>
    <sense><s_ord>1</s_ord><stagk>甲</stagk><stagr>こう</stagr><pos>n</pos></sense>
    <sense><s_ord>2</s_ord><stagk>乙</stagk><stagr>おつ</stagr><pos>n</pos></sense>
    <sense><s_ord>3</s_ord><stagr>かな</stagr><pos>adv</pos></sense>
  </entry>`);

  assert.deepEqual(allowedForms(entries.get(2)).map(({ word, reading, kanaOnly, priorityTags, senseIds }) => ({
    word, reading, kanaOnly, priorityTags, senseIds,
  })), [
    { word: '甲', reading: 'こう', kanaOnly: false, priorityTags: ['ichi1', 'nf49'], senseIds: ['1'] },
    { word: '乙', reading: 'おつ', kanaOnly: false, priorityTags: ['nf01', 'nf48'], senseIds: ['2'] },
    { word: 'かな', reading: 'かな', kanaOnly: true, priorityTags: ['news1'], senseIds: ['3'] },
  ]);
});

test('no inventa fallback kana si re_restr no tiene grafías admisibles', () => {
  const entries = parse(`<entry><ent_seq>3</ent_seq>
    <k_ele><keb>丙</keb><ke_inf>&rK;</ke_inf></k_ele>
    <r_ele><reb>へい</reb><re_restr>丙</re_restr></r_ele>
    <sense><s_ord>1</s_ord><pos>n</pos></sense>
  </entry>`);
  assert.deepEqual(allowedForms(entries.get(3)), []);
});

test('conserva entradas solo kana sin exigir re_nokanji', () => {
  const entry = parse(`<entry><ent_seq>4</ent_seq>
    <r_ele><reb>いつも</reb><re_pri>ichi1</re_pri></r_ele>
    <sense><s_ord>1</s_ord><pos>adv</pos></sense></entry>`).get(4);
  assert.deepEqual(allowedForms(entry).map(({word, reading, senseIds}) => ({word, reading, senseIds})),
    [{word:'いつも',reading:'いつも',senseIds:['1']}]);
});

test('una grafía ateji común conserva su pareja; una variante ateji sin prioridad sigue fuera', () => {
  const entry = parse(`<entry><ent_seq>5</ent_seq>
    <k_ele><keb>布団</keb><ke_inf>&ateji;</ke_inf><ke_pri>ichi1</ke_pri></k_ele>
    <k_ele><keb>蒲団</keb><ke_inf>&ateji;</ke_inf></k_ele>
    <r_ele><reb>ふとん</reb><re_pri>ichi1</re_pri></r_ele>
    <sense><s_ord>1</s_ord><pos>n</pos></sense></entry>`).get(5);
  assert.deepEqual(allowedForms(entry).map(x=>x.word), ['布団']);
});
