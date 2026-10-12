import type { Session } from './engine';

export type InputMode = 'hiragana' | 'katakana' | 'latin';
export type ResponseSpec = { language: 'ja' | 'es' | 'romaji'; defaultMode: 'hiragana' | 'latin' };

// Catálogo cerrado: la UI no deduce el idioma del prompt ni del ID.
export const responseSpecs: Record<string, ResponseSpec> = {
  ...Object.fromEntries([0,1].flatMap(round => [0,1,2,3,4].map(i => [`kana.${round}.${i}`, {language:'romaji',defaultMode:'latin'} as const]))),
  'lex.lectura.1': {language:'ja',defaultMode:'hiragana'},
  'lex.sentido.1': {language:'es',defaultMode:'latin'},
  'lex.lectura.2': {language:'ja',defaultMode:'hiragana'},
  'lex.sentido.2': {language:'es',defaultMode:'latin'},
  'pedido.te.1': {language:'ja',defaultMode:'hiragana'},
  'pedido.agua.1': {language:'ja',defaultMode:'hiragana'},
  'pedido.te.2': {language:'ja',defaultMode:'hiragana'},
  'escucha.a.1': {language:'es',defaultMode:'latin'},
  'escucha.b.1': {language:'es',defaultMode:'latin'},
  'aviso.fecha.1': {language:'es',defaultMode:'latin'},
  'aviso.tramite.1': {language:'es',defaultMode:'latin'},
  'aviso.sintesis.1': {language:'es',defaultMode:'latin'},
  'aviso.fecha.2': {language:'es',defaultMode:'latin'},
  'kana-palabras.ie.1': {language:'ja',defaultMode:'hiragana'},
  'kana-palabras.ao.1': {language:'ja',defaultMode:'hiragana'},
  'kana-palabras.ie.2': {language:'ja',defaultMode:'hiragana'},
  'kana-palabras.ao.2': {language:'ja',defaultMode:'hiragana'},
};

// Presentación exclusivamente visual; se mantiene fuera del manifiesto persistido.
export const responseRows: Record<string,1|3> = {
  'pedido.te.1':3,
  'pedido.agua.1':3,
  'pedido.te.2':3,
  'aviso.sintesis.1':3,
};

export const studyRouteVersion = 1;
export const introducedStudyRoutes = [{afterUnitId:'p1.kana',nextUnitId:'p1.kana-palabras'}] as const;
export const nextIntroducedStudyRoute = (unitId:string) => introducedStudyRoutes.find(route=>route.afterUnitId===unitId);

export function responseSpec(questionId: string): ResponseSpec {
  const spec = responseSpecs[questionId];
  if (!spec) throw new Error(`Falta contrato de entrada para ${questionId}.`);
  return spec;
}

export function inputModeFor(session: Pick<Session,'inputMode'>, questionId: string): InputMode {
  const spec = responseSpec(questionId);
  const mode = session.inputMode ?? spec.defaultMode;
  if (spec.language !== 'ja' && mode !== 'latin') return spec.defaultMode;
  return mode;
}
