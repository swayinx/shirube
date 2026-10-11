#!/usr/bin/env python3
"""Auditoría offline de catálogos y muestra; no certifica pedagogía ni naturalidad."""
import copy
import json
import re
from pathlib import Path
from collections import Counter
from datetime import datetime, timezone

ROOT = Path(__file__).resolve().parents[1]
DATA = ROOT / 'docs/material'
BANDS = ['F', 'N5', 'N4', 'N3', 'N2', 'N1']

def load(name):
    return json.loads((DATA / name).read_text())

def unique(rows, key='id'):
    ids = [row[key] for row in rows]
    assert len(ids) == len(set(ids)), f'Duplicado: {key}'
    return set(ids)

def dag(nodes):
    ids = unique(nodes)
    edges = {n['id']: n['requires'] for n in nodes}
    active, done = set(), set()
    def visit(node):
        assert node in ids, f'Requisito huérfano: {node}'
        assert node not in active, f'Ciclo: {node}'
        if node in done:
            return
        active.add(node)
        for prior in edges[node]:
            visit(prior)
        active.remove(node)
        done.add(node)
    for node in ids:
        visit(node)

def check():
    sources = load('fuentes.json')['fuentes']
    source_ids = unique(sources)
    for s in sources:
        assert all(s.get(k) for k in ['url','version','uso','permiso']), s['id']
        if not s['url'].startswith('https://'):
            assert (DATA / s['url']).resolve().is_file(), s['url']
    cov = load('cobertura.json')
    chapter_ids = unique(cov['capitulos'])
    topics = [o for c in cov['capitulos'] for o in c['objetivos']]
    topic_ids = unique(topics)
    assert len(chapter_ids) == 258 and len(topic_ids) == 1604
    assert set(cov['modalidades']) == {'lectura','escucha','teclado','escritura_manual','produccion_escrita','habla'}
    # Contraste directo de IDs con los volúmenes, independiente del generador.
    text = '\n'.join(f.read_text() for f in ROOT.glob('temario-0*-*.md'))
    canonical = re.findall(r'^- \*\*((?:F|T|N[1-5])\.\d{2}\.\d+)\*\*', text, re.M)
    assert len(canonical) == len(set(canonical)) and set(canonical) == topic_ids
    for c in cov['capitulos']:
        assert (ROOT / c['fuente']).is_file()
        assert all(i in cov['perfiles'] for i in c['perfiles'])
        assert all(o['id'].startswith(c['id']+'.') for o in c['objetivos'])
        assert all(set(o['familias']) <= set(cov['familias']) for o in c['objetivos'])
    cases = load('casos.json')['casos']
    dialogs = load('dialogos.json')
    samples = load('muestras.json')
    entries = cases + dialogs['dialogos'] + dialogs['microinteracciones'] + samples['lexico'] + samples['lecciones']
    entry_ids = unique(entries)
    for e in entries:
        assert e['estado'] == 'borrador', f'Promoción no revisada: {e["id"]}'
        assert set(e.get('sourceIds', [])) <= source_ids, e['id']
        assert set(e.get('temarioIds', [])) <= chapter_ids | topic_ids, e['id']
        if 'banda' in e:
            assert e['banda'] in BANDS
    assert Counter(c['banda'] for c in cases) == Counter({b:3 for b in BANDS})
    for c in cases:
        assert c['modalidad'] in cov['modalidades']
        assert all(c.get(k) for k in ['previos','novedad','actividad','apoyos','evidencia','transferenciaRepaso','limite'])
    assert Counter(d['banda'] for d in dialogs['dialogos']) == Counter({b:2 for b in BANDS[1:]})
    assert len(dialogs['microinteracciones']) >= 2
    media_ids=[]
    for d in dialogs['dialogos']:
        assert all(d.get(k) for k in ['interlocutores','proposito','cortesia','requisitos','elipsisYTurnos','alternativas','transferencia','evaluacion'])
        assert d['revisionHumana'] is None
        assert len(d['turnos']) >= 4
        assert {t['hablante'] for t in d['turnos']} == {'A','B'}
        assert all(t.get('ja') and t.get('es') for t in d['turnos'])
        assert d['audio']['estado'] == 'planificado'
        media_ids.append(d['audio']['id'])
    assert len(media_ids) == len(set(media_ids))
    assert Counter(l['banda'] for l in samples['lexico']) == Counter({b:1 for b in BANDS})
    for lex in samples['lexico']:
        assert lex['frecuencia'] is None and lex['dispersion'] is None
        assert set(lex['actividades']) <= entry_ids
    dag(samples['capacidadesMuestra'])
    for lesson in samples['lecciones']:
        assert set(lesson['requisitos']) <= {c['id'] for c in samples['capacidadesMuestra']}
        assert not set(lesson['requisitos']) & {o['id'] for o in lesson['objetivos']}
        assert set(lesson['fases']) == {'explicacion','practica_guiada','evaluacion_independiente','transferencia','repaso'}
        exam = lesson['fases']['evaluacion_independiente']
        assert exam['variantes'] and exam['negativas'] and exam['ambigua'] and exam['rubrica']
        assert len(exam['variantes']) == len(set(exam['variantes']))
        assert not set(exam['variantes']) & {n['respuesta'] for n in exam['negativas']}
    # Enlaces locales de los documentos de entrega (upstream conserva su contexto externo).
    for md in DATA.glob('*.md'):
        for target in re.findall(r'\]\(([^)]+)\)', md.read_text()):
            if target.startswith(('https://','http://','#')):
                continue
            assert (md.parent / target.split('#')[0]).resolve().exists(), f'Enlace roto: {md.name}: {target}'
    kanji = load('kanji/inventario.json')
    seen=set()
    count=0
    for band in kanji['bands']:
        rows = kanji['characters'].get(band['level'], [])
        new = {r['character'] for r in rows}
        assert len(new) == len(rows) and not seen & new
        count += len(new)
        assert band['new'] == len(new) and band['cumulative'] == count
        assert band['mandatory'] is False, 'Inventario candidato no es requisito obligatorio'
        seen |= new
    assert len(seen) == 2383
    records = [r for rows in kanji['characters'].values() for r in rows]
    no_word = {r['character'] for r in records if not r['wordReadingCandidates']}
    assert no_word == set('崚彪晟舜赳'), f'Cambió déficit documentado: {no_word}'
    for r in records:
        assert all(r['character'] in l['word'] and l['reading'] and isinstance(l['jmdictId'], int) for l in r['wordReadingCandidates'])
        if r['supplementary']:
            assert 'no historical Waller band' in r['assignmentSource']
    additional = load('kanji/jmdict-candidatos.json')
    assert additional['coveredCharacters'] == 545 and additional['candidateLinks'] == 1611
    assert {r['character'] for r in additional['unresolved']} == no_word
    # Controles negativos mínimos: el validador debe rechazar ciclos y huérfanos.
    bad = copy.deepcopy(samples['capacidadesMuestra'])
    bad[0]['requires']=[bad[-1]['id']]
    for nodes in [bad, [dict(id='a', requires=['missing'])], [dict(id='a', requires=[]),dict(id='a',requires=[])]]:
        try:
            dag(nodes)
        except AssertionError:
            pass
        else:
            raise AssertionError('Control negativo de grafo no rechazado')
    return {'capitulos':len(chapter_ids),'subapartados':len(topic_ids),'casos':len(cases),'dialogos':len(dialogs['dialogos']),'microinteracciones':len(dialogs['microinteracciones']),'fichasLexicasMuestra':len(samples['lexico']),'leccionesMuestra':len(samples['lecciones']),'kanjiCandidatos':len(seen),'fuentes':len(sources),'kanjiSinPalabraCandidata':sorted(no_word),'grafo':'solo muestra; ciclos/huérfanos/duplicados rechazados','limites':'Estructura y trazabilidad, sin revisión humana ni navegación de app (no se modificó app). Dependencias finas y contenido de producción pendientes por lote.'}

if __name__ == '__main__':
    result=check()
    result['verificadoUtc']=datetime.now(timezone.utc).isoformat()
    (DATA/'auditoria.json').write_text(json.dumps(result,ensure_ascii=False,indent=2)+'\n')
    print('OK: '+json.dumps(result,ensure_ascii=False))
