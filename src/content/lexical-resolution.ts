import type { LexicalResolution } from './schema';

export type LexicalCandidate = { word: string; reading: string; jmdictId: number; senseIds: string[] };

export function validateLexicalResolution(
  resolution: LexicalResolution | undefined,
  lemma: string,
  reading: string,
  candidates: LexicalCandidate[],
): string | undefined {
  if (!resolution || typeof resolution !== 'object') return 'requiere lexicalResolution con decisión estable y sentidos JMdict';
  if (typeof resolution.decisionId !== 'string' || !resolution.decisionId.trim()) return 'lexicalResolution.decisionId debe identificar la decisión de esta fila';
  if (resolution.exception !== undefined) {
    const exception = resolution.exception;
    if (!exception || typeof exception !== 'object' || Array.isArray(exception)
      || exception.kind !== 'transparent-compound' || typeof exception.justification !== 'string' || !exception.justification.trim()) {
      return 'la excepción requiere kind transparent-compound y justificación explícita';
    }
    if (candidates.some(row => row.word === lemma && row.reading === reading)) return 'la pareja ya existe en el pool; use su resolución JMdict directa';
    const components = exception.components;
    if (!Array.isArray(components) || components.length < 2) return 'un compuesto transparente requiere al menos dos componentes JMdict';
    let composedForm = '';
    let composedReading = '';
    for (const [index, component] of components.entries()) {
      if (!component || typeof component !== 'object' || Array.isArray(component)) return `components[${index}] debe describir una pareja JMdict`;
      if (typeof component.form !== 'string' || !component.form || typeof component.reading !== 'string' || !component.reading) return `components[${index}] requiere forma y lectura completas`;
      const error = validatePair(component.form, component.reading, component.jmdictId, component.senseIds, candidates);
      if (error) return `components[${index}]: ${error}`;
      composedForm += component.form;
      composedReading += component.reading;
    }
    if (composedForm !== lemma || composedReading !== reading) return 'los componentes deben componer en orden la forma y lectura completas';
    return undefined;
  }
  if (!Number.isSafeInteger(resolution.jmdictId) || !Array.isArray(resolution.senseIds) || resolution.senseIds.length === 0) {
    return 'requiere jmdictId y al menos un senseId, o excepción de compuesto transparente';
  }
  return validatePair(lemma, reading, resolution.jmdictId!, resolution.senseIds, candidates);
}

function validatePair(form: string, reading: string, jmdictId: number, senseIds: string[], candidates: LexicalCandidate[]): string | undefined {
  const candidate = candidates.find(row => row.word === form && row.reading === reading && row.jmdictId === jmdictId);
  if (!candidate) return `pareja ${form}/${reading} y jmdictId ${jmdictId} no resuelven contra el pool local`;
  if (!Array.isArray(senseIds) || senseIds.length === 0 || new Set(senseIds).size !== senseIds.length || senseIds.some(id => !candidate.senseIds.includes(id))) {
    return `senseIds no son un subconjunto permitido para ${form}/${reading} en JMdict ${jmdictId}`;
  }
  return undefined;
}

export function sameLexicalDecision(left: LexicalResolution | undefined, right: LexicalResolution | undefined): boolean {
  if (!left || !right || typeof left !== 'object' || typeof right !== 'object') return false;
  const decision = (value: LexicalResolution) => value.exception
    ? Array.isArray(value.exception.components)
      ? { exception: value.exception.kind, components: value.exception.components.map(({ form, reading, jmdictId, senseIds }) => ({ form, reading, jmdictId, senseIds: [...(senseIds ?? [])].sort() })) }
      : undefined
    : { jmdictId: value.jmdictId, senseIds: [...(value.senseIds ?? [])].sort() };
  const leftDecision = decision(left);
  const rightDecision = decision(right);
  if (!leftDecision || !rightDecision) return false;
  return JSON.stringify(leftDecision) === JSON.stringify(rightDecision);
}
