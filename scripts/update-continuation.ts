// Proyección documental. No carga el curso ni ejecuta comprobaciones de producto.
import { createHash } from 'node:crypto';
import { execFileSync, spawnSync } from 'node:child_process';
import { existsSync, readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { dirname, resolve, posix } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const destination = 'CONTINUAR.md';
const begin = '<!-- BEGIN CONTINUAR AUTO -->';
const end = '<!-- END CONTINUAR AUTO -->';
const queuePath = 'docs/plan-maestro/ejecucion-cierre.json';
const planPath = 'docs/plan-maestro/plan-final-curso-completo.md';
const rulesPath = 'docs/plan-maestro/reglas-de-ejecucion.md';
const inputs = [queuePath, planPath, rulesPath, 'AGENTS.md', 'scripts/update-continuation.ts'];
const flags = process.argv.slice(2);
if (flags.some(flag => !['--install', '--staged', '--check'].includes(flag))) {
  throw new Error('Uso: node scripts/update-continuation.ts [--install | --staged | --check]');
}
const git = (...args) => execFileSync('git', args, { cwd: root, encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] }).trimEnd();

if (flags.includes('--install')) {
  const configured = spawnSync('git', ['config', '--get', 'core.hooksPath'], { cwd: root, encoding: 'utf8' });
  if (configured.status === null || ![0, 1].includes(configured.status)) throw new Error(configured.stderr || 'No se pudo consultar core.hooksPath.');
  const current = configured.stdout.trim();
  if (current && current !== '.githooks') throw new Error(`Se conserva core.hooksPath=${current}; integrar el hook de relevo sin sustituir hooks ajenos.`);
  if (!current) {
    const hookDir = resolve(root, git('rev-parse', '--git-path', 'hooks'));
    const existing = existsSync(hookDir) ? readdirSync(hookDir).filter(name => !name.endsWith('.sample')) : [];
    if (existing.length) throw new Error(`Se conservan hooks existentes (${existing.join(', ')}); integrar el relevo antes de cambiar hooksPath.`);
  }
  git('config', '--local', 'core.hooksPath', '.githooks');
  console.log('Relevo automático instalado: .githooks/pre-commit.');
  process.exit(0);
}

const staged = flags.includes('--staged');
const isTracked = path =>
  spawnSync('git', ['ls-files', '--error-unmatch', '--', path], { cwd: root, stdio: 'ignore' }).status === 0;
const read = path => {
  if (staged && isTracked(path)) {
    return execFileSync('git', ['show', `:${path}`], { cwd: root, encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] });
  }
  const abs = resolve(root, path);
  return existsSync(abs) ? readFileSync(abs, 'utf8') : '';
};
const source = Object.fromEntries(inputs.map(path => [path, read(path)]));
const original = read(destination);
if (original.split(begin).length !== 2 || original.split(end).length !== 2 || original.indexOf(begin) > original.indexOf(end)) {
  throw new Error('CONTINUAR.md debe conservar exactamente un par de marcadores AUTO.');
}
const fingerprint = createHash('sha256').update(JSON.stringify(source)).digest('hex');
const queue = JSON.parse(source[queuePath]);
const deliverables = queue.deliverables;
if (!Array.isArray(deliverables) || !deliverables.length) throw new Error('Cola sin entregas: no se genera un relevo vacío.');
const byId = new Map(deliverables.map(item => [item.id, item]));
const statuses = { done: 'Cerrada', in_progress: 'En curso', pending: 'Pendiente', blocked: 'Bloqueada' };
if (byId.size !== deliverables.length || deliverables.some(item => !statuses[item.status] || (item.dependsOn ?? []).some(id => !byId.has(id)))) {
  throw new Error('Cola con estados, IDs o dependencias inválidos.');
}
const escapeCell = value => String(value ?? '—').replaceAll('|', '\\|').replaceAll('\n', ' ');
const linksFrom = (markdown, path) => markdown.replace(/\[([^\]]+)\]\(([^\s)]+)\)/g, (match, label, target) => {
  if (/^(?:[a-z][a-z\d+.-]*:|\/)/i.test(target)) return match;
  const adjusted = target.startsWith('#') ? path + target : posix.normalize(posix.join(posix.dirname(path), target));
  return `[${label}](${adjusted})`;
});
const sections = (path, wanted) => source[path].split(/(?=^## )/m).filter(part => wanted.some(title => part.startsWith(`## ${title}`))).map(part => linksFrom(part.trim(), path)).join('\n\n');
const scopes = new Map(source[planPath].split('\n').filter(line => /^\| C\d\d \|/.test(line)).map(line => {
  const cells = line.split('|').map(cell => cell.trim());
  return [cells[1], cells[2]];
}));
if (deliverables.some(item => !scopes.has(item.id))) throw new Error('Hay entregas sin contrato en el plan.');
const closed = deliverables.filter(item => item.status === 'done');
const active = deliverables.filter(item => item.status === 'in_progress');
const ready = deliverables.filter(item => item.status === 'pending' && (item.dependsOn ?? []).every(id => byId.get(id).status === 'done'));
const children = (queue.delegations ?? []).filter(item => ['running', 'pending', 'queued', 'waiting'].includes(item.status));
const coordinator = queue.coordinator ?? {};
const lines = [
  begin,
  `<!-- inputs-sha256: ${fingerprint} -->`,
  `**Actualización:** ${new Date().toISOString()}. **Base Git anterior a esta generación:** \`${git('rev-parse', '--short', 'HEAD')}\`.`,
  '**Origen:** registro de entregas, plan, reglas y AGENTS del mismo corte. Este bloque se regenera; no editarlo a mano.',
  '',
  '## Estado y siguiente trabajo',
  '',
  `**${closed.length} de ${deliverables.length} entregas cerradas (${(100 * closed.length / deliverables.length).toFixed(1).replace('.', ',')} %).** Es proporción de entregas; no mide esfuerzo ni contenido terminado. Los cierres locales conservan sus límites; el producto remoto se acepta en C15 y el cierre total en C16.`,
  '',
  `**Alcance:** ${queue.scope}.`,
  '',
  `**En curso:** ${active.map(item => item.id).join(', ') || 'ninguna registrada'}. **Pendientes con dependencias satisfechas:** ${ready.map(item => item.id).join(', ') || 'ninguna'}. Continuar las piezas en curso y asignar las preparadas sin duplicar dueños.`,
  '',
  '| ID | Estado | Trabajo que debe quedar terminado | Depende de |',
  '|---|---|---|---|',
  ...deliverables.map(item => `| ${item.id} | ${statuses[item.status]} | ${escapeCell(scopes.get(item.id))} | ${(item.dependsOn ?? []).join(', ') || '—'} |`),
  '',
  '### Avances, límites y evidencia registrados',
  '',
];
for (const item of deliverables.filter(item => item.status !== 'pending' || item.progress || item.blocker)) {
  lines.push(`**${item.id} — ${item.title}.** ${item.progress || statuses[item.status] + ' en el registro.'}`);
  if (item.completionScope) lines.push(`Alcance comprobado: ${item.completionScope}`);
  if (item.blocker) lines.push(`Bloqueo: ${typeof item.blocker === 'string' ? item.blocker : JSON.stringify(item.blocker)}`);
  if (item.nextAction) lines.push(`Siguiente acción: ${item.nextAction}`);
  if (item.commits?.length) lines.push(`Últimos commits: ${item.commits.slice(-3).map(commit => `\`${commit}\``).join(', ')}.`);
  if (item.evidence?.length) lines.push(`Evidencia reciente: ${item.evidence.slice(-3).map(path => `\`${typeof path === 'string' ? path : JSON.stringify(path)}\``).join('; ')}.`);
  lines.push('');
}
lines.push('### Tramos pendientes del curso', '');
for (const item of deliverables.filter(item => item.tranches)) {
  lines.push(...item.tranches.map(tranche => `- **${tranche.id} (${statuses[tranche.status] ?? tranche.status}):** ${tranche.domains.join(', ')}.`));
}
lines.push('', '## Coordinación y trabajo ya asignado', '',
  `Coordinador registrado: **${coordinator.model ?? 'sin modelo registrado'}**, opciones \`${JSON.stringify(coordinator.options ?? {})}\`. Hilo \`${coordinator.threadId ?? 'no registrado'}\`.`,
  `Goal registrado: \`${coordinator.goalThreadId ?? 'no registrado'}\`; última lectura guardada: \`${coordinator.nativeGoalStatusAtLastRead ?? 'no registrada'}\`. Esto no consulta su estado vivo ni reactiva goals históricos.`,
  '',
  'Si otro modelo asume el relevo, debe existir un único coordinador escritor. Este documento permite continuar sin leer chats; no detiene al coordinador ni a los hijos existentes. Conservar sus cambios y consultar las tareas por ID cuando haga falta integrar su resultado.',
  '',
  `**Hijos activos registrados: ${children.length}.**`,
  '',
  ...children.flatMap(item => [
    `- **${item.title ?? item.deliverable}** — ${item.model}, \`${JSON.stringify(item.options ?? {})}\`, estado \`${item.status}\`.`,
    `  Task ID: \`${item.taskId}\`. Propiedad: ${(item.ownership ?? []).map(path => `\`${path}\``).join(', ') || 'consultar asignación antes de editar'}.`,
    ...(item.candidateCommit ? [`  Candidato preservado: \`${item.candidateCommit}\`; candidato no significa aceptado.`] : []),
  ]),
  '',
  sections(planPath, ['1. Una definición', '3. Criterios', '4. Inventario', '6. Arquitectura']),
  '',
  '## Cómo ejecutar y comprobar sin volver a empezar',
  '',
  'Las siguientes reglas se incorporan desde su fuente; no requieren consultar el historial para empezar.',
  '',
  sections(rulesPath, ['2. Verificación', '3. Muestras', '4. Matriz', '5. Orquestación', '6. Documentación']),
  '',
  '## Preferencias e invariantes vigentes',
  '',
  sections('AGENTS.md', ['Preferencias y alcance', 'Invariantes', 'Fuente única']),
  '',
  end,
);
const existingBlock = original.slice(original.indexOf(begin), original.indexOf(end) + end.length);
// Sin cambios de entradas, conservar fecha/base, pero reparar ediciones del bloque.
const oldStamp = existingBlock.split('\n').find(line => line.startsWith('**Actualización:**'));
if (oldStamp && existingBlock.includes(`<!-- inputs-sha256: ${fingerprint} -->`)) lines[2] = oldStamp;
const block = lines.join('\n');
const updated = original.slice(0, original.indexOf(begin)) + block + original.slice(original.indexOf(end) + end.length);
const manualPart = text => {
  if (text.split(begin).length !== 2 || text.split(end).length !== 2 || text.indexOf(begin) > text.indexOf(end)) return null;
  return (text.slice(0, text.indexOf(begin)) + text.slice(text.indexOf(end) + end.length)).trimEnd();
};
if (flags.includes('--check')) {
  if (updated !== original) throw new Error('CONTINUAR.md desactualizado: ejecutar node scripts/update-continuation.ts.');
  console.log('CONTINUAR.md coincide con sus fuentes.');
} else if (updated !== original) {
  if (staged && manualPart(readFileSync(resolve(root, destination), 'utf8')) !== manualPart(original)) {
    throw new Error('CONTINUAR.md tiene cambios sin preparar: preservados. Revisarlos y usar git add CONTINUAR.md antes de confirmar.');
  }
  writeFileSync(resolve(root, destination), updated);
  if (staged && isTracked(destination)) git('add', '--', destination);
  console.log('CONTINUAR.md actualizado desde ' + (staged ? 'las fuentes preparadas para commit.' : 'las fuentes del checkout.'));
}
