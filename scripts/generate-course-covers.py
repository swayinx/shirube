#!/usr/bin/env python3
"""Compose curriculum covers from pinned SVG sources; never invent missing imagery."""
from pathlib import Path
from copy import deepcopy
import hashlib, html, json, re, subprocess, sys
import xml.etree.ElementTree as ET
from datetime import datetime, timezone

ROOT = Path(__file__).resolve().parent.parent
NS = 'http://www.w3.org/2000/svg'
ET.register_namespace('', NS)
def tag(name): return '{'+NS+'}'+name
def digest(data): return hashlib.sha256(data).hexdigest()
def load(path): return json.loads((ROOT/path).read_text())
def dump(data): return json.dumps(data, ensure_ascii=False, indent=2)+'\n'

plan = load('src/course/cover-plan.json')
provenance = load('prototipo-ui/assets/sources/provenance.json')
metadata = subprocess.run(['node', '--input-type=module', '-e', "import{createServer}from'vite';const s=await createServer({configFile:false,logLevel:'silent',appType:'custom',server:{middlewareMode:true}});try{const c=await s.ssrLoadModule('/src/course/catalog.ts');process.stdout.write(JSON.stringify(c.items));}finally{await s.close();}"], cwd=ROOT, capture_output=True, text=True, check=True)
items = {item['id']:item for item in json.loads(metadata.stdout)}
assets = provenance['assets']
for asset in assets.values():
    if digest((ROOT/asset['path']).read_bytes()) != asset['sha256']:
        raise ValueError('Changed original: '+asset['path'])

def insert_asset(parent, item_id, x, y, size, serial):
    asset = assets[provenance['itemMedia'][item_id]]
    text = (ROOT/asset['path']).read_text()
    src = ET.fromstring(text)
    box = src.get('viewBox') or '0 0 '+src.get('width','109')+' '+src.get('height','109')
    nested = ET.SubElement(parent, tag('svg'), {'x':str(x),'y':str(y),'width':str(size),'height':str(size),'viewBox':box})
    # Kana contours only: omit stroke numbers, retain original path geometry.
    children = [g for g in src if 'StrokePaths_' in g.get('id','')] if asset['sourceId']=='kanjivg' else list(src)
    for child in children: nested.append(deepcopy(child))
    # Keep references unique when several originals use the same IDs.
    ids = {node.get('id'):f'{serial}-{node.get("id")}' for node in nested.iter() if node.get('id')}
    for node in nested.iter():
        if node.get('id'): node.set('id',ids[node.get('id')])
        for key,value in list(node.attrib.items()):
            for old,new in ids.items():
                value=value.replace('url(#'+old+')','url(#'+new+')')
                if value=='#'+old: value='#'+new
            node.set(key,value)
    return asset, re.findall(r'<!--(.*?)-->', text, re.S)

outputs, resources = {}, []
for cover in plan['covers']:
    if cover.get('status') == 'pending':
        continue
    kana, words = cover['kanaItemIds'], cover['wordItemIds']
    used = kana+words
    if not used or len(set(used))!=len(used): raise ValueError('Invalid cover items: '+cover['id'])
    missing = [item for item in used if item not in provenance['itemMedia']]
    if missing: raise ValueError('Missing source for '+str(missing))
    forms = '・'.join(items[item]['form'] for item in kana)
    meanings = ' / '.join(items[item]['meaning'] for item in words)
    alt = ('Detalle del signo '+items[cover['focusItemId']]['form']+'.' if cover['kind']=='kana-detail' else
           ('Kana '+forms+'. ' if kana else '')+('Referentes de '+meanings+'.' if words else ''))
    svg = ET.Element(tag('svg'), {'viewBox':'0 0 640 440','width':'640','height':'440','role':'img'})
    ET.SubElement(svg, tag('title')).text=alt
    notes=[]
    if cover['kind']=='kana-detail':
        asset,comments=insert_asset(svg,cover['focusItemId'],160,60,320,0);notes.extend(comments)
    else:
        if kana:
            size=min(108,560/len(kana)) if words else 170
            for i,item in enumerate(kana):
                if words:
                    x=(640-len(kana)*size)/2+i*size;y=30
                else:
                    row=i//3;count=min(3,len(kana)-row*3)
                    x=(640-count*size)/2+(i%3)*size;y=42+row*size
                asset,comments=insert_asset(svg,item,x,y,size,i);notes.extend(comments)
        if words:
            size=min(240 if kana else 280,540/len(words)); width=len(words)*size;start=(640-width)/2
            y=155 if kana else (440-size)/2
            for i,item in enumerate(words):
                asset,comments=insert_asset(svg,item,start+i*size,y,size,i+len(kana));notes.extend(comments)
                label=cover.get('labels',{}).get(item)
                if label:
                    if label != items[item].get('meaning'): raise ValueError('Stale label: '+item)
                    # An annotated speaker scene: the label supplies the deictic meaning.
                    cx=start+i*size+size/2
                    ET.SubElement(svg,tag('text'),{'x':str(cx),'y':str(y+size+34),'text-anchor':'middle','font-family':'sans-serif','font-size':'34'}).text=label
    source_assets=[assets[provenance['itemMedia'][item]] for item in used]
    license_version='4.0' if any('4.0' in a['licenseId'] for a in source_assets) else '3.0'
    license_url='https://creativecommons.org/licenses/by-sa/'+license_version+'/'
    credits=[{'creator':a['creator'],'url':a['sourceURL'],'license':a['licenseURL']} for a in source_assets]
    ET.SubElement(svg,tag('metadata')).text=dump({'planId':cover['id'],'targetId':cover['targetId'],'items':used,'adaptation':'Existing contours arranged/scaled; stroke numbers omitted; labels as declared in cover plan. No AI image generation.','license':license_url,'credits':credits,'originalNotices':notes})
    data=ET.tostring(svg,encoding='utf-8',xml_declaration=True)+b'\n'
    file='prototipo-ui/assets/course-covers/'+cover['id']+'.svg'
    outputs[file]=data
    now=datetime.now(timezone.utc).date().isoformat()
    resources.append({'id':'cover.reference.'+cover['id'],'kind':'image','status':'available','file':file,'mimeType':'image/svg+xml','sha256':digest(data),
        'source':{'url':source_assets[0]['sourceURL'],'provider':'Shirube composition from '+', '.join(sorted(set(a['sourceId'] for a in source_assets))),
                  'workId':'shirube-composition:'+cover['id'],'title':alt,'creator':'; '.join(dict.fromkeys(a['creator'] for a in source_assets)),'licenseUrl':license_url},
        'license':{'id':'CC-BY-SA-'+license_version,'name':'Creative Commons Attribution-ShareAlike '+license_version,'redistribution':'Share and adapt with attribution, change notice and ShareAlike. Original credits are embedded and listed in course-cover-credits.html.','url':license_url},
        'decorative':False,'alt':alt,'coverFor':[cover['targetId']],'itemIds':used,'uses':['course-cover'],
        'semantic':{'planId':cover['id'],'itemIds':used,'relation':cover['kind'],'note':cover['note']},
        'derivedFrom':list(dict.fromkeys(provenance['itemMedia'][item] for item in used)),
        'reviews':{'asset':{'status':'checked','reviewer':'Shirube SVG generator','reviewedAt':now,'scope':'Pinned source hashes, XML parsing, declared content references and reproducible SVG composition; no human approval.'},'didactic':{'status':'pending','note':'Human review of semantic fit, context and composition remains pending.'}}})

catalog=load('src/course/media-catalog.json')
old=[m for m in catalog['resources'] if not m.get('semantic')]
for media in old:
    if media.get('coverFor'):
        media.pop('coverFor')
        media['intendedUse']='Historical decorative reference; rejected as curricular cover because it is unrelated to lesson content.'
catalog['resources']=old+resources
credits=['<!doctype html><html lang="es"><meta charset="utf-8"><title>Shirube · fuentes de las portadas</title><h1>Fuentes de las portadas</h1><p>Composiciones de SVG existentes: escala y distribución adaptadas; números de trazo omitidos. Sin generación de imágenes por IA. KanjiVG: © Ulrich Apel y colaboradores. OpenMoji: HfG Schwäbisch Gmünd y colaboradores. Ardilla: Luděk Kovář.</p><p>Los originales conservan sus licencias. Las adaptaciones con OpenMoji usan CC BY-SA 4.0; los diagramas de KanjiVG solos usan CC BY-SA 3.0. La cláusula 4(b) de CC BY-SA 3.0 permite una versión posterior con los mismos elementos.</p><ul>']
for aid,asset in assets.items():
    credits.append('<li><a href="'+html.escape(asset['sourceURL'],quote=True)+'">'+html.escape(aid)+'</a> · '+html.escape(asset['creator'])+' · <a href="'+html.escape(asset['licenseURL'],quote=True)+'">'+html.escape(asset['licenseId'])+'</a></li>')
credits.append('</ul><p>La figura humana con «yo» es una escena anotada: la figura por sí sola no codifica primera persona. Voz se representa de forma esquemática. いけ (estanque) sigue sin ilustración individual; no se sustituye por una fuente.</p></html>')
outputs['public/course-cover-credits.html']='\n'.join(credits).encode()
if '--check' in sys.argv:
    for file,data in outputs.items():
        if not (ROOT/file).exists() or (ROOT/file).read_bytes()!=data: raise ValueError('Stale generated cover: '+file)
    current={m['id']:m for m in load('src/course/media-catalog.json')['resources'] if m.get('semantic')}
    for media in resources:
        saved=current.get(media['id'],{})
        for key in ('file','sha256','semantic','derivedFrom','coverFor','alt'):
            if saved.get(key)!=media[key]: raise ValueError('Stale generated metadata: '+media['id']+'/'+key)
else:
    for file,data in outputs.items():
        (ROOT/file).parent.mkdir(parents=True,exist_ok=True);(ROOT/file).write_bytes(data)
    (ROOT/'src/course/media-catalog.json').write_text(dump(catalog))
print(str(len(resources))+' thematic SVG covers; '+str(len(assets))+' verified original sources.')
