import themeContract from '../theme-contract.json';
import { units, questionFor, unitFor, type Unit } from './content';
import { responseSpec, type InputMode } from './study-contract';
import { validPendingLatin, type PendingLatinBuffer } from './input-conversion';
export const POLICY = 'shirube-pilot-intervals-v1';
const DAY = 86400000;
export type Outcome = 'correct' | 'incorrect' | 'pending' | 'unknown';
export type Attempt = { id: string; questionId: string; contentRevision: 1; objective: string; modality: string; at: string; clockDoubt?: true; response: string; outcome: Outcome; independent: boolean; assisted: boolean; correction: boolean; mode: 'study' | 'review'; evaluator: 'exact-pilot-v1'; policy: typeof POLICY; lab: true };
export type Feedback = { outcome: Outcome; independent: boolean; text: string };
export type Session = { unitId: string; phase: 'explanation' | 'guided' | 'independent' | 'complete'; index: number; response: string; inputMode?: InputMode; pendingLatin?: PendingLatinBuffer; helped: boolean; played: boolean; feedback: Feedback | null; reviewQuestionId: string | null };
export type Snapshot = { schemaVersion: 1; profileId: string; revision: number; events: Attempt[]; session: Session; resume: Session | null; theme: string };
export const freshSession = (unitId = units[0].id): Session => ({ unitId, phase: 'explanation', index: 0, response: '', helped: false, played: false, feedback: null, reviewQuestionId: null });
export const freshSnapshot = (): Snapshot => ({ schemaVersion: 1, profileId: crypto.randomUUID(), revision: 0, events: [], session: freshSession(), resume: null, theme: themeContract.defaultThemeId });
export function normalize(value: string) {
  // No elimina partículas, negación, kana pequeños ni vocales largas.
  return value.normalize('NFC').trim().replace(/[。.!！?？]$/u, '').replace(/[\s\u3000]+/gu, '').toLocaleLowerCase('es');
}
export function assess(questionId: string, response: string): Outcome {
  const q = questionFor(questionId);
  if (!q || !response.trim()) throw new Error('Falta actividad o respuesta.');
  if (q.id.includes('sintesis')) return 'pending';
  if (q.answers.some(a => normalize(a) === normalize(response))) return 'correct';
  // Un conjunto finito de variantes no permite rechazar toda producción abierta.
  if (q.id.startsWith('pedido.') && !q.wrong?.some(a => normalize(a) === normalize(response))) return 'pending';
  if (q.id.startsWith('aviso.') || q.audioId) return 'pending';
  return 'incorrect';
}
export function makeAttempt(state: Snapshot, questionId: string, response: string, unknown = false, now = new Date(), id = crypto.randomUUID()): Attempt {
  const q = questionFor(questionId), unit = unitFor(questionId);
  if (!q || !unit) throw new Error('Actividad desconocida.');
  if (!unknown && !response.trim()) throw new Error('Escribe una respuesta o elige «No lo sé».');
  if (q.audioId && !state.session.played) throw new Error('Reproduce el audio antes de responder.');
  const time = now.getTime();
  if (!Number.isFinite(time)) throw new Error('La fecha del equipo no es válida. Revisa el reloj antes de responder.');
  const clockDoubt = state.events.some(e => !e.clockDoubt && time < Date.parse(e.at));
  const previous = state.events.map(e => e.objective).lastIndexOf(q.objective);
  const prior = state.events[previous];
  const separated = !prior || time - Date.parse(prior.at) >= DAY || state.events.slice(previous + 1).some(e => e.objective !== q.objective);
  const assisted = state.session.helped || state.session.phase === 'guided';
  return { id, questionId, contentRevision: 1, objective: q.objective, modality: unit.modality, at: now.toISOString(), ...(clockDoubt ? {clockDoubt:true as const} : {}), response: unknown ? '' : response, outcome: unknown ? 'unknown' : assess(questionId, response), independent: !clockDoubt && !assisted && separated, assisted, correction: !separated, mode: state.session.reviewQuestionId ? 'review' : 'study', evaluator: 'exact-pilot-v1', policy: POLICY, lab: true };
}
export type Memory = { objective: string; due: string; step: number; last: string; questionId: string };
export function memoryFrom(events: Attempt[]): Memory[] {
  const memory = new Map<string, Memory>();
  const unique = new Map(events.map(e => [e.id, e]));
  for (const e of unique.values()) {
    if (e.clockDoubt || !e.independent || e.assisted || e.correction || e.outcome === 'pending') continue;
    const prior = memory.get(e.objective);
    // Adquisición repetida no se hace pasar por revisión diferida.
    if (prior && e.mode !== 'review') continue;
    const step = e.outcome === 'correct' ? Math.min((prior?.step ?? -1) + 1, 3) : -1;
    const interval = e.outcome === 'correct' ? [1,3,7,14][step] * DAY : 0;
    memory.set(e.objective,{ objective:e.objective,step,last:e.at,questionId:e.questionId,due:new Date(Date.parse(e.at)+interval).toISOString() });
  }
  return [...memory.values()];
}
export function dueReviews(events: Attempt[], now = new Date()) {
  return memoryFrom(events).filter(m => Date.parse(m.due) <= now.getTime()).sort((a,b) => a.due.localeCompare(b.due) || a.objective.localeCompare(b.objective));
}
export function feedbackFor(e: Attempt): Feedback {
  const messages: Record<Outcome,string> = { correct:'Coincide con una variante de este borrador.', incorrect:'La respuesta no coincide con el objetivo acotado.', pending:'Respuesta pendiente de revisión humana; no se cuenta como acierto ni fallo de memoria.', unknown:'«No lo sé» registrado; puedes consultar el modelo y seguir practicando.' };
  return { outcome:e.outcome, independent:e.independent, text:messages[e.outcome] + (e.clockDoubt ? ' Intento conservado con hora dudosa: revisa el reloj del equipo. No actualiza la memoria.' : !e.independent ? ' Práctica asistida o repetición sin separación: no acredita recuperación independiente.' : e.outcome==='unknown' ? ' No recuperaste la respuesta. El piloto ofrece un repaso inmediato; esto no cuenta como acierto.' : ' Evidencia provisional de laboratorio, sin certificar dominio.') };
}
export function appendAttempt(state: Snapshot, event: Attempt): Snapshot {
  if (state.events.some(e => e.id === event.id)) return state;
  return { ...state, events:[...state.events,event], session:{...state.session,feedback:feedbackFor(event)} };
}
export function validateUnits(catalog: Unit[] = units) {
  const ids = new Set<string>(), objectives = new Set(catalog.flatMap(u => u.questions.map(q => q.objective)));
  for (const unit of catalog) {
    if (ids.has(unit.id)) throw new Error('Unidad duplicada.');
    ids.add(unit.id);
    if (unit.review !== null || unit.state !== 'borrador') throw new Error('Las muestras P1 no tienen revisión humana.');
    for (const req of unit.requirements) if (!objectives.has(req) || unit.questions.some(q => q.objective === req)) throw new Error('Requisito huérfano o circular.');
  }
  const questions = catalog.flatMap(u => u.questions);
  if (new Set(questions.map(q => q.id)).size !== questions.length) throw new Error('Pregunta duplicada.');
  const visiting = new Set<string>(), done = new Set<string>();
  const visit = (unit: Unit) => {
    if (visiting.has(unit.id)) throw new Error('Ciclo de requisitos.');
    if (done.has(unit.id)) return;
    visiting.add(unit.id);
    for (const req of unit.requirements) for (const parent of catalog.filter(u => u.questions.some(q => q.objective === req))) visit(parent);
    visiting.delete(unit.id); done.add(unit.id);
  };
  catalog.forEach(visit);
}
export function decodeSnapshot(value: unknown): Snapshot {
  if (!value || typeof value !== 'object') throw new Error('Respaldo vacío o ilegible.');
  const s = value as Snapshot;
  if (s.schemaVersion !== 1 || typeof s.profileId !== 'string' || !s.profileId || !Number.isSafeInteger(s.revision) || s.revision < 0 || !Array.isArray(s.events) || typeof s.theme !== 'string') throw new Error('Versión o formato de respaldo no compatible.');
  validateSession(s.session);
  if (s.resume !== null) validateSession(s.resume);
  const ids = new Set();
  for (const e of s.events) {
    validateEvent(e, ids);
  }
  return s;
}
function validateSession(session: Session) {
  const unit = units.find(u => u.id === session?.unitId);
  if (!unit || !['explanation','guided','independent','complete'].includes(session.phase) || !Number.isSafeInteger(session.index) || session.index < 0 || session.index >= unit.questions.length || typeof session.response !== 'string' || typeof session.helped !== 'boolean' || typeof session.played !== 'boolean' || (session.reviewQuestionId !== null && !unit.questions.some(q => q.id === session.reviewQuestionId))) throw new Error('Sesión incompatible; conserva el respaldo para recuperación.');
  if (session.inputMode !== undefined) {
    const q = questionFor(session.reviewQuestionId ?? unit.questions[session.index].id)!;
    const language = responseSpec(q.id).language;
    if (!['hiragana','katakana','latin'].includes(session.inputMode) || (language !== 'ja' && session.inputMode !== 'latin')) throw new Error('Modo de entrada inválido para esta respuesta.');
  }
  if (session.pendingLatin !== undefined) {
    const q=questionFor(session.reviewQuestionId ?? unit.questions[session.index].id)!;
    const mode=session.inputMode ?? responseSpec(q.id).defaultMode;
    const buffer=session.pendingLatin;
    if (responseSpec(q.id).language!=='ja' || mode==='latin' || !Number.isSafeInteger(buffer?.start) || buffer.start<0 || typeof buffer.text!=='string' || !buffer.text || buffer.start+buffer.text.length>session.response.length || session.response.slice(buffer.start,buffer.start+buffer.text.length)!==buffer.text || !validPendingLatin(buffer.text,mode)) throw new Error('Buffer romaji pendiente inválido; conserva el respaldo para recuperación.');
  }
  if (session.feedback !== null && (!['correct','incorrect','pending','unknown'].includes(session.feedback?.outcome) || typeof session.feedback.text !== 'string' || typeof session.feedback.independent !== 'boolean')) throw new Error('Feedback inválido.');
}
function validateEvent(e: Attempt, ids: Set<unknown>) {
    const q = questionFor(e.questionId), u = unitFor(e.questionId);
    if (!q || e.objective !== q.objective || e.modality !== u?.modality || e.contentRevision !== 1 || typeof e.id !== 'string' || !e.id || ids.has(e.id) || typeof e.at !== 'string' || !Number.isFinite(Date.parse(e.at)) || typeof e.response !== 'string' || !['correct','incorrect','pending','unknown'].includes(e.outcome) || typeof e.independent !== 'boolean' || typeof e.assisted !== 'boolean' || typeof e.correction !== 'boolean' || !['study','review'].includes(e.mode) || e.policy !== POLICY || e.evaluator !== 'exact-pilot-v1' || e.lab !== true || (e.clockDoubt !== undefined && e.clockDoubt !== true) || (e.clockDoubt && e.independent) || (e.independent && (e.assisted || e.correction))) throw new Error('Intentos inválidos, duplicados o referencias huérfanas; no se importó el respaldo.');
    if (e.outcome !== 'unknown' && assess(e.questionId,e.response) !== e.outcome) throw new Error('Resultado incoherente con la versión del evaluador.');
    ids.add(e.id);
}
export function mergeBackup(current: Snapshot, incoming: unknown, replaceEmptyProfile = false): Snapshot {
  const imported = decodeSnapshot(incoming);
  if (current.profileId !== imported.profileId && (current.events.length || !replaceEmptyProfile)) throw new Error('El respaldo pertenece a otro perfil; no se mezclan personas.');
  const events = new Map(current.events.map(e => [e.id,e]));
  for (const e of imported.events) {
    const existing = events.get(e.id);
    if (existing && JSON.stringify(existing) !== JSON.stringify(e)) throw new Error('Dos eventos comparten ID con datos diferentes.');
    events.set(e.id,e);
  }
  // Un solo escritor local: los respaldos compatibles son prefijos del mismo log.
  // Ordenar por UUID/UTC destruye el orden de creación cuando coincide la hora.
  const [shorter,longer] = current.events.length <= imported.events.length ? [current.events,imported.events] : [imported.events,current.events];
  if (!shorter.every((e,i)=>e.id===longer[i].id)) throw new Error('Los historiales divergen. Conserva ambos respaldos: esta versión no combina ramas independientes.');
  return { ...imported, revision:current.revision, events:[...longer] };
}
validateUnits();
