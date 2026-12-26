import { readdir, readFile, mkdir, writeFile, rm } from 'node:fs/promises';
import assert from 'node:assert/strict';
const files = (await readdir('.')).filter(name => /^temario-0\d-.*\.md$/.test(name)).sort();
const chapters: Array<Record<string, any>> = [];
const topicIds = new Set<string>();
for (const file of files) {
  const lines = (await readFile(file, 'utf8')).split('\n');
  let chapter;
  const finish = () => {
    if (!chapter) return;
    chapter.body = chapter.lines.join('\n').replace(/<a\s+id="[^"]+"><\/a>/g, '').trim();
    delete chapter.lines;
    chapter.subtopics = [...chapter.body.matchAll(/^- \*\*((?:F|T|N[1-5])\.\d{2}\.\d+)\*\*/gm)].map(m => m[1]);
    assert(chapter.subtopics.length > 0, `Sin subtemas: ${chapter.id}`);
    for (const id of chapter.subtopics) {
      assert(id.startsWith(chapter.id + '.'), `Subtema fuera de capítulo: ${id}`);
      assert(!topicIds.has(id), `Subtema duplicado: ${id}`);
      topicIds.add(id);
    }
    chapters.push(chapter);
    chapter = undefined;
  };
  for (const line of lines) {
    const match = line.match(/^(#{2,3}) ((?:F|T|N[1-5])\.\d{2}) — (.+)$/);
    if (match) { finish(); chapter = { id: match[2], level: match[2].split('.')[0], title: match[3], depth: match[1].length, source: file, lines: [] }; }
    else if (chapter) {
      const heading = line.match(/^(#{1,3}) /);
      if (heading && heading[1].length <= chapter.depth) finish();
      else chapter.lines.push(line);
    }
  }
  finish();
}
const canonical = await readFile('temario-oficial-japones.md', 'utf8');
const listed = [...canonical.matchAll(/\[((?:F|T|N[1-5])\.\d{2}) — [^\]]+\]\(/g)].map(m => m[1]);
assert.equal(new Set(listed).size, listed.length, 'Capítulos repetidos en índice');
assert.equal(new Set(chapters.map(c => c.id)).size, chapters.length, 'Capítulos repetidos en volúmenes');
assert.deepEqual([...chapters.map(c => c.id)].sort(), [...listed].sort(), 'Índice y volúmenes no coinciden');
await rm('src/generated', { recursive: true, force: true });
await mkdir('src/generated/chapters', { recursive: true });
for (const chapter of chapters) await writeFile(`src/generated/chapters/${chapter.id}.json`, JSON.stringify(chapter));
await writeFile('src/generated/curriculum-index.json', JSON.stringify(chapters.map(({ id, level, title, source, subtopics }) => ({ id, level, title, source, subtopics, subtopicCount: subtopics.length }))));
console.log(`Temario verificado: ${chapters.length} capítulos, ${topicIds.size} subtemas; ${files.length} volúmenes.`);
