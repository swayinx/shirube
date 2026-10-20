import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { createReadStream } from 'node:fs';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { createInterface } from 'node:readline';

const idIndex = process.argv.indexOf('--id');
if (idIndex !== -1) {
  const wantedId = process.argv[idIndex + 1];
  if (!wantedId) throw new Error('Uso: node docs/plan-curso-final/generar.mjs --id F.03.2');
  const history = [];
  let found;
  const input = createInterface({ input: createReadStream('docs/plan-curso-final/ledger.json'), crlfDelay: Infinity });
  const iterator = input[Symbol.asyncIterator]();
  for (;;) {
    const next = await iterator.next();
    if (next.done) break;
    const line = next.value;
    if (line === '          "id": ' + JSON.stringify(wantedId) + ',') {
      let json = `${history.join('\n')}\n${line}`;
      let depth = 0;
      let inString = false;
      let escaped = false;
      const countBraces = value => {
        for (const char of value) {
          if (inString) {
            if (escaped) escaped = false;
            else if (char === '\\') escaped = true;
            else if (char === '"') inString = false;
          } else if (char === '"') inString = true;
          else if (char === '{') depth++;
          else if (char === '}') depth--;
        }
      };
      for (const part of history) countBraces(part);
      countBraces(line);
      if (depth < 1) throw new Error('El ledger no tiene el formato esperado; vuelve a generarlo.');
      while (depth > 0) {
        const part = await iterator.next();
        if (part.done) throw new Error('Entrada incompleta en el ledger.');
        json += `\n${part.value}`;
        countBraces(part.value);
      }
      found = JSON.parse(json.replace(/,\s*$/, ''));
      break;
    }
    history.push(line);
    if (history.length > 3) history.shift();
  }
  input.close();
  if (!found) throw new Error(`No se encontró el ID ${wantedId} en docs/plan-curso-final/ledger.json`);
  console.log(JSON.stringify(found, null, 2));
  process.exit(0);
}

// Deriva el plan navegable del catálogo de cobertura existente; no vuelve a
// extraer ni clasificar el temario.
const sourceText = await readFile('docs/material/cobertura.json', 'utf8');
const source = JSON.parse(sourceText);
const modes = ['lectura', 'escucha', 'teclado', 'escritura_manual', 'produccion_escrita', 'habla'];
const phases = {
  presentacion: 'pendiente_de_redaccion_y_revision',
  ejemplo: 'pendiente_de_autoria_y_revision',
  recuperacionEscrita: 'propuesta; variante y criterio pendientes',
  aplicacion: 'pendiente_de_diseno_y_requisitos',
  repaso: 'pendiente_de_elegibilidad_y_politica_de_memoria',
  revision: 'pendiente; no hay aprobación humana atribuida',
};
const topicCount = source.capitulos.reduce((sum, chapter) => sum + chapter.objetivos.length, 0);
const ledger = {
  schema: 'shirube.plan-curso-final.v1',
  derivadoDe: 'docs/material/cobertura.json',
  estado: 'slots de ámbito por ID que requieren autoría y revisión; no son lecciones ni objetivos aprobados',
  generado: new Date().toISOString().slice(0, 10),
  sourceSha256: createHash('sha256').update(sourceText).digest('hex'),
  fuenteDeIds: ['temario-oficial-japones.md', ...new Set(source.capitulos.map(chapter => chapter.fuente))],
  modalidades: modes,
  capitulos: source.capitulos.map(chapter => ({
    id: chapter.id,
    titulo: chapter.titulo,
    bandaEditorial: chapter.banda,
    estado: 'ambito_por_revisar',
    enlaceTemario: `../../${chapter.fuente}#${chapter.id.replace('.', '-')}`,
    subtemas: chapter.objetivos.map(topic => ({
      capituloId: chapter.id,
      capituloTitulo: chapter.titulo,
      id: topic.id,
      titulo: topic.titulo,
      estado: 'ambito_por_revisar',
      propuestaHeuristicaHeredada: {
        estado: 'requiere_revision_no_adoptada',
        origen: 'docs/material/cobertura.json; extracción/clasificación heurística anterior',
        familiasHeredadas: topic.familias,
        fraseAutomaticaNoAdoptada: topic.propuestaEditorial,
      },
      objetivosPorModalidad: Object.fromEntries(modes.map(modality => [modality, {
        estado: 'aplicabilidad_y_objetivo_pendientes_de_autoria',
        objetivo: null,
        evidencia: null,
      }])),
      partes: phases,
      recursos: {
        estado: 'necesidad_y_seleccion_pendientes',
        imagen: 'valorar solo si aporta información; no por defecto',
        audio: 'valorar por objetivo de escucha/pronunciación; revisar clip si se produce',
        ids: [],
        procedenciaLicencia: 'pendiente por recurso',
      },
      revisionHumana: {
        estado: 'pendiente', revisor: null, fecha: null, alcance: null,
        linguistica: 'pendiente', medios: 'pendiente', evaluador: 'pendiente',
      },
    })),
  })),
};
assert.equal(ledger.capitulos.length, 258);
assert.equal(ledger.capitulos.reduce((sum, chapter) => sum + chapter.subtemas.length, 0), 1604);
assert.equal(new Set(ledger.capitulos.flatMap(chapter => chapter.subtemas.map(topic => topic.id))).size, topicCount);

const dir = 'docs/plan-curso-final';
await mkdir(dir, { recursive: true });
await writeFile(`${dir}/ledger.json`, `${JSON.stringify(ledger, null, 2)}\n`);
for (const [index, file] of [...new Set(source.capitulos.map(chapter => chapter.fuente))].entries()) {
  const chapters = ledger.capitulos.filter(chapter => chapter.enlaceTemario.endsWith(file.replace('.md', `#${chapter.id.replace('.', '-')}`)) || chapter.enlaceTemario.includes(`/${file}#`));
  const title = ['Fundamentos', 'N5–N4', 'N3', 'N2–N1', 'Campos temáticos'][index];
  const lines = [
    `# Plan derivado — ${title}`, '',
    'Ámbitos por revisar, derivados del índice; no son lecciones redactadas, aprobadas ni disponibles. Las familias heredadas del catálogo son heurísticas no adoptadas y no se muestran como recomendación.', '',
    `Capítulos: ${chapters.length}. Subtemas: ${chapters.reduce((sum, chapter) => sum + chapter.subtemas.length, 0)}.`,
    'Cada enlace abre su capítulo del temario original. El registro de partes, seis modalidades y estados está en [ledger.json](./ledger.json).', '',
  ];
  for (const chapter of chapters) {
    lines.push(`## [${chapter.id} — ${chapter.titulo}](${chapter.enlaceTemario})`, '');
    for (const topic of chapter.subtemas) {
      lines.push(`- **${topic.id} — ${topic.titulo}**`, `  - Familias heredadas por revisar: ${topic.propuestaHeuristicaHeredada.familiasHeredadas.join(', ')}. No adoptadas como clasificación pedagógica.`, '  - Objetivo por modalidad, presentación, ejemplo, recuperación escrita, aplicación, repaso, medios y revisión: pendientes de autoría según el ledger.');
    }
    lines.push('');
  }
  await writeFile(`${dir}/volumen-${index + 1}.md`, `${lines.join('\n')}\n`);
}
console.log(`Plan derivado: ${ledger.capitulos.length} capítulos, ${topicCount} subtemas; 5 resúmenes de volumen.`);
