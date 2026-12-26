import assert from 'node:assert/strict';
import { mkdir, readFile, readdir, writeFile } from 'node:fs/promises';

const sourceFiles = (await readdir('.')).filter(name => /^temario-0\d-.*\.md$/.test(name)).sort();
const chapters: Array<Record<string, any>> = [];
for (const source of sourceFiles) {
  const lines = (await readFile(source, 'utf8')).split('\n');
  let chapter;
  const finish = () => {
    if (!chapter) return;
    chapter.subtopics = chapter.lines.flatMap(line => {
      const match = line.match(/^- \*\*((?:F|T|N[1-5])\.\d{2}\.\d+)\*\*\s+(.+)$/);
      return match ? [{ id: match[1], title: match[2].trim() }] : [];
    });
    assert(chapter.subtopics.length, `Capítulo sin subapartados: ${chapter.id}`);
    chapters.push(chapter);
    chapter = undefined;
  };
  for (const line of lines) {
    const match = line.match(/^(#{2,3}) ((?:F|T|N[1-5])\.\d{2}) — (.+)$/);
    if (match) {
      finish();
      chapter = { id: match[2], band: match[2].split('.')[0], title: match[3], source, depth: match[1].length, lines: [] };
    } else if (chapter) {
      const heading = line.match(/^(#{1,3}) /);
      if (heading && heading[1].length <= chapter.depth) finish();
      else chapter.lines.push(line);
    }
  }
  finish();
}

const index = await readFile('temario-oficial-japones.md', 'utf8');
const listedChapters = [...index.matchAll(/\[((?:F|T|N[1-5])\.\d{2}) — [^\]]+\]\(/g)].map(match => match[1]);
const volumeRows = [...index.matchAll(/^\|\s*([^|]+)\s*\|\s*\[[^\]]+\]\(\.\/([^)]*)\)\s*\|\s*\d+\s*\|\s*(\d+)\s*\|$/gm)];
const expectedCounts = Object.fromEntries(volumeRows.map(match => [match[1].trim(), Number(match[3])]));
const expectedTopics = Number(index.match(/\*\*Total editorial:\*\* \d+ capítulos y (\d+) subtemas/)?.[1]);
const topicIds = chapters.flatMap(item => item.subtopics.map(topic => topic.id));
assert.equal(new Set(listedChapters).size, listedChapters.length, 'Capítulos duplicados en el índice');
assert.deepEqual([...chapters.map(item => item.id)].sort(), [...listedChapters].sort(), 'Capítulos del índice y volúmenes no coinciden');
assert.equal(new Set(chapters.map(item => item.id)).size, chapters.length, 'Capítulos duplicados en volúmenes');
assert.equal(new Set(topicIds).size, topicIds.length, 'IDs de subapartado duplicados');
assert.equal(topicIds.length, expectedTopics, `Subapartados de volúmenes (${topicIds.length}) no coinciden con el total editorial (${expectedTopics})`);
assert(Object.keys(expectedCounts).length, 'No se pudo leer la tabla de conteos por volumen del índice');
assert.equal(Object.values(expectedCounts).reduce((sum, count) => sum + count, 0), expectedTopics, 'La tabla por volumen no suma el total editorial');
for (const row of volumeRows) {
  const [, label, linkedFile, count] = row;
  const band = label.startsWith('Fundamentos') ? 'F' : label.startsWith('Campos temáticos') ? 'T' : label.slice(0, 2);
  assert.equal(chapters.filter(item => item.band === band).reduce((sum, item) => sum + item.subtopics.length, 0), Number(count), `Conteo de subapartados no coincide en banda ${band}`);
  const expectedInFile = volumeRows.filter(([, , file]) => file === linkedFile).reduce((sum, [, , , value]) => sum + Number(value), 0);
  assert.equal(chapters.filter(item => item.source === linkedFile).reduce((sum, item) => sum + item.subtopics.length, 0), expectedInFile, `Conteo de subapartados no coincide en volumen ${linkedFile}`);
}

const families = ['decodificacion', 'lexico-contexto', 'estructura', 'comprension', 'interaccion', 'produccion', 'estrategia-cultural'];
const modalities = ['lectura', 'escucha', 'teclado', 'escritura_manual', 'produccion_escrita', 'habla'];
const patterns: Array<[RegExp, string[]]> = [
  [/kanji|kana|hiragana|katakana|escritura|ortograf|puntuaci|trazo|transliter|mora|pronunci|sonido|acento|entonaci|lectura|graf[ií]a|signo|caracter/i, ['decodificacion']],
  [/vocabulario|l[eé]xico|palabras|compuestos|nombre|n[uú]meros|cantidad|contador|comida|compras|transacci[oó]n|servicios|léxico|pr[eé]stamos/i, ['lexico-contexto']],
  [/gram[aá]tic|part[ií]cula|verbo|adjetivo|predicado|cl[aá]usula|forma |condicional|pasiva|causativa|negaci[oó]n|aspecto|conector|conjugaci[oó]n|flexi[oó]n|nominalizaci[oó]n|estructura/i, ['estructura']],
  [/lectura|comprensi[oó]n|texto|g[eé]nero|noticia|informaci[oó]n|instrucci[oó]n|argumento|discurso|narraci[oó]n/i, ['comprension']],
  [/conversaci[oó]n|interacci[oó]n|invitaci[oó]n|petici[oó]n|saludo|reparaci[oó]n|cortes[ií]a|negociaci[oó]n|entrevista|discusi[oó]n/i, ['interaccion']],
  [/escritura|redacci[oó]n|producci[oó]n|exposici[oó]n|relato|opini[oó]n|argumentaci[oó]n|presentaci[oó]n|explicaci[oó]n|instrucciones/i, ['produccion']],
  [/cultura|cultural|tradici[oó]n|costumbre|registro|distancia social|intercultural|sociedad|pragm[aá]tic|fuente|referencia/i, ['estrategia-cultural']],
];
const classify = title => {
  const found = patterns.filter(([pattern]) => pattern.test(title)).flatMap(([, tags]) => tags);
  return found.length ? [...new Set(found)] : ['estrategia-cultural'];
};
const objectiveFor = (topicTitle, tags) => {
  if (tags.includes('estructura')) return `Elegir y usar ${topicTitle.replace(/[.;]$/, '')} para expresar su función en un ejemplo contextualizado.`;
  if (tags.includes('interaccion')) return `Resolver un intercambio breve relacionado con ${topicTitle.replace(/[.;]$/, '')}, formulando una respuesta pertinente.`;
  if (tags.includes('produccion')) return `Producir una respuesta breve que organice ${topicTitle.replace(/[.;]$/, '')} de forma comprensible.`;
  if (tags.includes('decodificacion')) return `Identificar y distinguir ${topicTitle.replace(/[.;]$/, '')} en ejemplos apropiados al contenido.`;
  if (tags.includes('comprension')) return `Localizar e interpretar información relacionada con ${topicTitle.replace(/[.;]$/, '')} en un texto breve.`;
  if (tags.includes('lexico-contexto')) return `Interpretar y seleccionar elementos de ${topicTitle.replace(/[.;]$/, '')} en un contexto de uso.`;
  return `Explicar una elección de uso relacionada con ${topicTitle.replace(/[.;]$/, '')} en una situación contextualizada.`;
};
const requirementGroups = {
  apoyo_semantico_consigna: { tipo: 'apoyo_condicional', propuesta: 'Aclarar el significado de la consigna y el escenario sin revelar la respuesta objetivo.', exclusion: 'El objetivo nuevo y su respuesta no se presuponen como prerrequisitos.', estado: 'propuesto_por_revisar_en_autoria' },
  lectura_estimulo_no_objetivo: { tipo: 'apoyo_condicional', propuesta: 'Si el estímulo contiene japonés fuera del objetivo, identificarlo y ofrecer apoyo para que no evalúe accidentalmente esa lectura.', exclusion: 'Separar lectura del estímulo y lectura objetivo.', estado: 'propuesto_por_revisar_en_autoria' },
  lexico_apoyo_no_objetivo: { tipo: 'apoyo_condicional', propuesta: 'Definir el léxico de consigna/contexto necesario, sin exigir el léxico que constituye el objetivo nuevo.', exclusion: 'El objetivo nuevo nunca es requisito; diferenciar léxico evaluado y apoyo.', estado: 'propuesto_por_revisar_en_autoria' },
  morfologia_base_no_objetivo: { tipo: 'apoyo_condicional', propuesta: 'Para objetivos de estructura, determinar solo las formas morfológicas de apoyo que no sean la forma objetivo.', exclusion: 'No exigir dominio previo de la forma nueva que se pretende enseñar o practicar.', estado: 'propuesto_por_revisar_en_autoria' },
  registro_contexto: { tipo: 'apoyo_condicional', propuesta: 'Precisar participantes, relación, propósito y registro necesarios para interpretar o producir el acto comunicativo.', exclusion: 'No convertir una convención contextual en prerrequisito universal sin evidencia para la actividad.', estado: 'propuesto_por_revisar_en_autoria' },
  evidencia_lectura: { tipo: 'criterio_modalidad', propuesta: 'Precisar reconocimiento, lectura independiente o comprensión; registrar ayudas como pistas, no como recuperación independiente.', estado: 'por_definir_en_autoria' },
  evidencia_escucha: { tipo: 'criterio_modalidad', propuesta: 'Precisar estímulo y respuesta auditiva; identificar transcripción/pistas y revisión de pronunciación del audio.', estado: 'por_definir_en_autoria' },
  evidencia_teclado: { tipo: 'criterio_modalidad', propuesta: 'Precisar respuesta tecleada, normalización y composición IME; no inferir escritura manual.', estado: 'por_definir_en_autoria' },
  evidencia_escritura_manual: { tipo: 'criterio_modalidad', propuesta: 'Precisar trazos, forma aceptada y medio; no inferir dominio desde entrada por teclado.', estado: 'por_definir_en_autoria' },
  evidencia_produccion_escrita: { tipo: 'criterio_modalidad', propuesta: 'Precisar consigna, variantes aceptables, criterios y respuesta independiente por escrito.', estado: 'por_definir_en_autoria' },
  evidencia_habla: { tipo: 'criterio_modalidad', propuesta: 'Precisar respuesta oral, referencia y criterio de revisión; audio generado no equivale a pronunciación revisada.', estado: 'por_definir_en_autoria' },
};
const gaps = {
  contenido: 'contenido didáctico redactado y revisión lingüística',
  actividad: 'actividad, variantes y criterio de evidencia independiente',
  recursos: 'procedencia, licencia y revisión de cada recurso cuando se incorpore',
  requisitos: 'requisitos específicos por objetivo y modalidad definidos durante autoría',
};
const profiles = Object.fromEntries(families.flatMap(family => modalities.map(modality => {
  const groups = ['apoyo_semantico_consigna', 'lectura_estimulo_no_objetivo', 'lexico_apoyo_no_objetivo'];
  if (family === 'estructura') groups.push('morfologia_base_no_objetivo');
  if (['interaccion', 'estrategia-cultural', 'produccion', 'comprension'].includes(family)) groups.push('registro_contexto');
  groups.push(`evidencia_${modality}`);
  const id = `${family}:${modality}`;
  return [id, { familia: family, modalidad: modality, estado: 'propuesto_por_revisar', requisitosCompartidos: [...new Set(groups)], carenciasCompartidas: Object.keys(gaps) }];
})));
const data = {
  schema: 'shirube.material-cobertura.v2',
  estado: 'propuesta de producción derivada del índice; no es un curso listo',
  fuentes: ['temario-oficial-japones.md', ...sourceFiles],
  bandas: { F: 'Fundamentos', N5: 'N5 aproximado', N4: 'N4 aproximado', N3: 'N3 aproximado', N2: 'N2 aproximado', N1: 'N1 aproximado', T: 'Transversal' },
  familias: families,
  modalidades: modalities,
  gruposDeRequisitos: requirementGroups,
  carenciasCompartidas: gaps,
  perfiles: profiles,
  resolucionDeRequisitos: 'Los perfiles proponen apoyos y criterios para autoría; no son un grafo de prerrequisitos. El objetivo nuevo nunca se presupone como requisito. Las dependencias concretas por objetivo/modalidad siguen pendientes; no se infiere un DAG.',
  capitulos: chapters.map(item => ({
    id: item.id,
    titulo: item.title,
    banda: item.band,
    fuente: item.source,
    estado: 'propuesto',
    perfiles: [...new Set(item.subtopics.flatMap(topic => classify(topic.title)).flatMap(family => modalities.map(modality => `${family}:${modality}`)))],
    requisitosEspecificosPorRevisar: { estado: 'pendiente_de_autoria', alcance: 'cada objetivo y modalidad; registrar excepciones solo al determinarlas', excepciones: {} },
    objetivos: item.subtopics.map(topic => {
      const tags = classify(topic.title);
      return {
        id: topic.id,
        titulo: topic.title,
        propuestaEditorial: objectiveFor(topic.title, tags),
        familias: tags,
      };
    }),
  })),
};

assert(data.capitulos.every(item => item.objetivos.every(objective => objective.id.startsWith(`${item.id}.`) && objective.familias.length && objective.familias.every(family => families.includes(family)))), 'Referencia o familia inválida en objetivo');
assert.deepEqual(data.capitulos.flatMap(item => item.objetivos.map(objective => objective.id)).sort(), [...topicIds].sort(), 'La matriz no cubre exactamente los subapartados de los volúmenes');
assert(Object.values(profiles).every(profile => families.includes(profile.familia) && modalities.includes(profile.modalidad) && profile.requisitosCompartidos.every(group => requirementGroups[group]) && profile.carenciasCompartidas.every(gap => gaps[gap])), 'Referencia inválida desde perfil a familia, modalidad, requisito o carencia');
assert(data.capitulos.every(item => item.estado === 'propuesto' && item.perfiles.length && item.perfiles.every((profile: string) => profiles[profile]) && item.objetivos.every(objective => objective.familias.every(family => modalities.every(modality => item.perfiles.includes(`${family}:${modality}`))))), 'Capítulo sin estado o referencias completas a perfiles');

await mkdir('docs/material', { recursive: true });
await writeFile('docs/material/cobertura.json', `${JSON.stringify(data, null, 2)}\n`);
const counts = Object.fromEntries([...new Set(chapters.map(item => item.band))].map(band => [band, chapters.filter(item => item.band === band).reduce((sum, item) => sum + item.subtopics.length, 0)]));
const summary = `# Cobertura editorial del temario\n\nEstado: **propuesta de producción derivada de títulos**, no contenido redactado, revisado ni curso listo.\n\nEl índice contiene ${chapters.length} capítulos y ${topicIds.length} IDs únicos de subapartado. Las cifras son inventario editorial, no lecciones, horas, dominio ni requisitos oficiales del JLPT.\n\n| Banda | Capítulos | IDs de subapartado |\n|---|---:|---:|\n${[...new Set(chapters.map(item => item.band))].map(band => `| ${data.bandas[band]} (${band}) | ${chapters.filter(item => item.band === band).length} | ${counts[band]} |`).join('\n')}\n| **Total** | **${chapters.length}** | **${topicIds.length}** |\n\n## Cómo leer la matriz\n\n[\`cobertura.json\`](./cobertura.json) conserva cada ID explícito y una propuesta de objetivo por subapartado, derivada del título y pendiente de autoría/revisión. Las familias pueden solaparse y sirven para reutilizar perfiles. Cada capítulo marca su estado **propuesto**, referencia perfiles compartidos y deja pendientes los requisitos específicos por objetivo/modalidad.\n\nLos perfiles agrupan apoyos para consigna/significado, lectura de estímulos fuera del objetivo, léxico de apoyo, morfología base no objetivo y registro/contexto cuando corresponde. También agrupan criterios de producción para seis modalidades separadas: lectura, escucha, entrada por teclado, escritura manual, producción escrita y habla. Todo requisito está propuesto o pendiente de autoría; un apoyo condicional no demuestra que exista una dependencia curricular confirmada. El objetivo nuevo nunca se considera su propio prerrequisito.\n\nLa matriz completa los **IDs y su trazabilidad al índice/volumen**, pero no las dependencias concretas. Los perfiles guían producción y revisión, no constituyen un DAG ni un curso disponible; los requisitos específicos deben determinarse actividad por actividad.\n\n## Carencias comunes\n\nSiguen pendientes el contenido redactado y revisado, actividades y variantes aceptables, criterios de evidencia independiente, fuentes lingüísticas validadas y procedencia/licencia/revisión de cada recurso. Audio generado no equivale a pronunciación revisada. Las bandas son aproximadas; el inventario no atribuye listas oficiales de vocabulario o kanji al JLPT.\n\n## Reproducción y validación\n\nDesde la raíz del proyecto, ejecuta \`node scripts/material-cobertura.ts\`. El script vuelve a leer el índice y los cinco volúmenes, verifica IDs únicos y referencias a capítulos, familias, perfiles, modalidades, grupos de requisitos y carencias, y compara conteos globales, por banda y por volumen.\n\nLa extracción no demuestra exactitud pedagógica de los objetivos heurísticos, validez de cada perfil ni disponibilidad de modalidades. Esa revisión queda pendiente por lote y por actividad.\n`;
await writeFile('docs/material/cobertura-resumen.md', summary);
console.log(`Cobertura verificada: ${chapters.length} capítulos, ${topicIds.length} subapartados únicos; matriz, referencias y conteos del índice coinciden.`);
