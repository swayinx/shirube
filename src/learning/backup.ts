import { decodeSnapshot, type Session, type Snapshot } from './engine';
import { media, units, unitFor, questionFor } from './content';
import { responseSpecs, studyRouteVersion, introducedStudyRoutes, responseSpec } from './study-contract';

async function hash(value: unknown) {
  const bytes = new TextEncoder().encode(JSON.stringify(value));
  return Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',bytes))).map(n => n.toString(16).padStart(2,'0')).join('');
}

// Manifiesto exacto guardado antes de añadir p1.kana-palabras. No se usa para
// admitir subconjuntos: identifica solamente los respaldos v1 del piloto original.
const legacyV1Manifest = {
  content:[
    {id:'p1.kana',revision:1,state:'borrador',review:null,sha256:'7167f6a1421451bfe3bb7dab979ceb4bedc02fdc106c80a3d64b4fb5149f1627'},
    {id:'p1.lexico',revision:1,state:'borrador',review:null,sha256:'13180b54c8f93863b2f4e4db1fd67aaa25ebc7d6c147c3b108923296c3643b35'},
    {id:'p1.pedido',revision:1,state:'borrador',review:null,sha256:'cecd43f3ecac7b957310c6b6cd7d43a22d2e2504dd846a99f92b1e5a926fc0cc'},
    {id:'p1.escucha',revision:1,state:'borrador',review:null,sha256:'c5a5b7b484b360b42e1fc3db2fbd7b3f8b3af916967f334ccfb272400af59c14'},
    {id:'p1.lectura',revision:1,state:'borrador',review:null,sha256:'1eaa9b7d71d19f513f0062d403760b602e8a29cb8841dc6e479c0eab27d355a7'},
  ],
  media:[
    {id:'audio.p1-a',sha256:'4a4c6830172675da7c5566683c8f780a2e4e97fa56421bd8e37590b8ed42cee3',state:'borrador',review:null},
    {id:'audio.p1-b',sha256:'e9bf9ad335952d729cb3bb5632275abeb5bcb9d75e0285d51beed04359cffff8',state:'borrador',review:null},
  ],
};
const legacyUnitIds = new Set(legacyV1Manifest.content.map(item => item.id));

const currentManifest = async () => ({
  content:await Promise.all(units.map(async u => ({id:u.id,revision:1,state:u.state,review:u.review,sha256:await hash(u)}))),
  media:media.map(m => ({id:m.id,sha256:m.sha256,state:m.state,review:m.review})),
  inputContract:{version:1,sha256:await hash({responseSpecs,sessionFields:['inputMode','pendingLatin']})},
  studyRoutes:{version:studyRouteVersion,sha256:await hash(introducedStudyRoutes)},
});

export async function exportBackup(snapshot: Snapshot) {
  const payload = { snapshot:decodeSnapshot(snapshot), manifest:await currentManifest() };
  return {format:'shirube-local-backup',version:2,exportedAt:new Date().toISOString(),timeZone:Intl.DateTimeFormat().resolvedOptions().timeZone,sha256:await hash(payload),payload};
}

export async function importBackup(value: unknown): Promise<Snapshot> {
  const b = value as {format?:string;version?:number;payload?:{snapshot?:Snapshot;manifest?:unknown};timeZone?:string;sha256?:string};
  if (b?.format !== 'shirube-local-backup' || ![1,2].includes(b.version ?? 0) || !b.payload || !b.timeZone || await hash(b.payload) !== b.sha256) throw new Error('Respaldo incompatible o hash incorrecto. No se cambió el guardado.');
  if (b.version === 2) {
    if (JSON.stringify(b.payload.manifest) !== JSON.stringify(await currentManifest())) throw new Error('El manifiesto v2 de contenido, modos o ruta no coincide; no se importó el respaldo.');
    return decodeSnapshot(b.payload.snapshot);
  }
  if (JSON.stringify(b.payload.manifest) !== JSON.stringify(legacyV1Manifest)) throw new Error('El respaldo v1 no corresponde al contenido de la versión anterior reconocida; no se importó.');
  return migrateKnownV1(b.payload.snapshot);
}

function migrateKnownV1(value: unknown): Snapshot {
  const snapshot = value as Snapshot;
  for (const session of [snapshot?.session,snapshot?.resume]) if (session && ('inputMode' in session || 'pendingLatin' in session)) throw new Error('El respaldo v1 contiene campos de entrada ajenos al formato antiguo.');
  for (const session of [snapshot?.session,snapshot?.resume].filter((s):s is Session => !!s)) {
    if (!legacyUnitIds.has(session.unitId)) throw new Error('La sesión v1 refiere contenido posterior al manifiesto conocido.');
    const question = questionFor(session.reviewQuestionId ?? units.find(u => u.id===session.unitId)?.questions[session.index]?.id ?? '');
    if (!question || !legacyUnitIds.has(unitFor(question.id)?.id ?? '')) throw new Error('La sesión v1 contiene una referencia no migrable.');
  }
  for (const event of snapshot?.events ?? []) if (!legacyUnitIds.has(unitFor(event.questionId)?.id ?? '')) throw new Error('El historial v1 refiere contenido posterior al manifiesto conocido.');
  const adopt = (session: Session | null) => {
    if (!session) return null;
    const question = questionFor(session.reviewQuestionId ?? units.find(u => u.id===session.unitId)!.questions[session.index].id)!;
    return {...session,inputMode:responseSpec(question.id).defaultMode};
  };
  return decodeSnapshot({...snapshot,session:adopt(snapshot.session),resume:adopt(snapshot.resume)});
}

export function download(value: unknown, filename: string) {
  const url = URL.createObjectURL(new Blob([JSON.stringify(value,null,2)],{type:'application/json'}));
  const a = document.createElement('a'); a.href=url; a.download=filename; a.click();
  setTimeout(() => URL.revokeObjectURL(url),1000);
}
