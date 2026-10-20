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

def insert_asset(parent, asset_id, x, y, size, serial):
    asset = assets[asset_id]
    text = (ROOT/asset['path']).read_text()
    src = ET.fromstring(text)
    box = src.get('viewBox') or '0 0 '+src.get('width','109')+' '+src.get('height','109')
    nested = ET.SubElement(parent, tag('svg'), {'x':str(x),'y':str(y),'width':str(size),'height':str(size),'viewBox':box})
    children = [g for g in src if 'StrokePaths_' in g.get('id','')] if asset['sourceId']=='kanjivg' else list(src)
    for child in children: nested.append(deepcopy(child))
    ids = {node.get('id'):f'{serial}-{node.get("id")}' for node in nested.iter() if node.get('id')}
    for node in nested.iter():
        if node.get('id'): node.set('id',ids[node.get('id')])
        for key,value in list(node.attrib.items()):
            for old,new in ids.items():
                value=value.replace('url(#'+old+')','url(#'+new+')')
                if value=='#'+old: value='#'+new
            node.set(key,value)
    return re.findall(r'<!--(.*?)-->', text, re.S)

def glyph_assets(item_id):
    explicit = provenance.get('itemGlyphs', {}).get(item_id)
    if explicit is not None:
        if not isinstance(explicit, list) or not 1 <= len(explicit) <= 3:
            raise ValueError(f'{item_id}: itemGlyphs requiere 1–3 assets KanjiVG')
        ids = explicit
    else:
        item = items[item_id]
        form = item.get('form', '')
        if item_id.startswith('word.'):
            characters = [char for char in form if ord(char) >= 0x3400]
        else:
            characters = list(form)
        glyph_forms = provenance.get('glyphForms', {})
        ids = [glyph_forms.get(char) or provenance.get('kanaForms', {}).get(char) for char in characters]
        ids = [asset_id for asset_id in ids if asset_id]
        if len(ids) > 3: ids = ids[:3]
        if item_id.startswith('kana.') and len(ids) != len(characters):
            raise ValueError(f'{item_id}: falta un trazo KanjiVG para algún componente de {form}')
        if item_id.startswith('word.') and characters and len(ids) != min(3, len(characters)):
            raise ValueError(f'{item_id}: falta un trazo KanjiVG para algún kanji de {form}')
        if (item_id.startswith('pattern.') or item_id.startswith('pat.')) and (not ids or len(characters) > 3):
            raise ValueError(f'{item_id}: añade una selección itemGlyphs de 1–3 trazos KanjiVG para el patrón')
    for asset_id in ids:
        if asset_id not in assets or assets[asset_id]['sourceId'] != 'kanjivg':
            raise ValueError(f'{item_id}: fuente KanjiVG ausente o inválida: {asset_id}')
    return ids

SMALL_KANA = set('ゃゅょャュョぁぃぅぇぉァィゥェォ')
def insert_glyph_item(parent, item_id, x, y, size, serial):
    ids = glyph_assets(item_id)
    if not ids: return []
    form = items[item_id].get('form', '')
    glyph_forms = [assets[asset_id].get('form', '') for asset_id in ids]
    is_yoon = (
        len(ids) == 2
        and glyph_forms[1] in SMALL_KANA
        and glyph_forms[0] + glyph_forms[1] in form
    )
    comments = []
    if is_yoon:
        comments += insert_asset(parent, ids[0], x, y, size, serial)
        comments += insert_asset(parent, ids[1], x+size*0.54, y+size*0.43, size*0.62, serial+1)
    elif len(ids) == 1:
        comments += insert_asset(parent, ids[0], x, y, size, serial)
    else:
        small = size/len(ids)
        for index, asset_id in enumerate(ids):
            comments += insert_asset(parent, asset_id, x+index*small, y, small, serial+index)
    return comments

def draw_glyphs(svg, glyph_item_ids, top, height):
    if not glyph_item_ids: return []
    columns = min(3, len(glyph_item_ids))
    rows = (len(glyph_item_ids)+columns-1)//columns
    cell_w, cell_h = 640/columns, height/rows
    size = min(cell_w*0.7, cell_h*0.78)
    comments = []
    for index, item_id in enumerate(glyph_item_ids):
        col, row = index%columns, index//columns
        comments += insert_glyph_item(svg, item_id, col*cell_w+(cell_w-size)/2, top+row*cell_h+(cell_h-size)/2, size, index*4)
    return comments

outputs, resources = {}, []
for cover in plan['covers']:
    if cover.get('status') == 'pending': continue
    kana = cover.get('kanaItemIds', [])
    patterns = cover.get('patternItemIds', [])
    words = cover.get('wordItemIds', [])
    used = kana+patterns+words
    if not used or len(set(used)) != len(used): raise ValueError('Invalid cover items: '+cover['id'])
    missing = [item for item in used if item not in items]
    if missing: raise ValueError('Unknown cover items for '+cover['id']+': '+str(missing))
    icon_ids = []
    for item_id in words:
        icon_id = provenance.get('itemMedia', {}).get(item_id)
        if icon_id not in assets or not (assets[icon_id]['sourceId'] == 'openmoji' or assets[icon_id]['sourceId'].startswith('commons')):
            raise ValueError(f'{item_id}: falta un icono OpenMoji/Commons verificado para {cover["id"]}')
        icon_ids.append(icon_id)
    glyph_items = kana+patterns
    if cover['kind'] != 'kana-detail':
        for item_id in words:
            if glyph_assets(item_id): glyph_items.append(item_id)
    glyph_items = list(dict.fromkeys(glyph_items))
    if words: glyph_items = glyph_items[:3]
    all_asset_ids = list(dict.fromkeys([asset for item_id in glyph_items for asset in glyph_assets(item_id)] + icon_ids))
    if not all_asset_ids: raise ValueError('No verified source assets for '+cover['id'])

    forms = '・'.join(items[item]['form'] for item in kana)
    patterns_text = '・'.join(items[item]['form'] for item in patterns)
    meanings = ' / '.join(items[item]['meaning'] for item in words)
    focus = cover.get('focusItemId')
    alt = ('Detalle de '+items[focus]['form']+'.' if cover['kind']=='kana-detail' else
           ('Kana '+forms+'. ' if kana else '')+('Estructuras '+patterns_text+'. ' if patterns else '')+('Referentes de '+meanings+'.' if words else ''))
    svg = ET.Element(tag('svg'), {'viewBox':'0 0 640 440','width':'640','height':'440','role':'img'})
    ET.SubElement(svg, tag('title')).text=alt
    notes=[]
    if words:
        notes += draw_glyphs(svg, glyph_items, 4, 190)
        icon_count = len(words)
        columns = min(3, icon_count)
        rows = (icon_count+columns-1)//columns
        cell_w, cell_h = 640/columns, 236/rows
        size = min(cell_w*0.72, cell_h*0.74)
        for index, (item_id, asset_id) in enumerate(zip(words, icon_ids)):
            col, row = index%columns, index//columns
            x, y = col*cell_w+(cell_w-size)/2, 192+row*cell_h+(cell_h-size)/2-8
            notes += insert_asset(svg, asset_id, x, y, size, 100+index)
            label=cover.get('labels',{}).get(item_id)
            if label:
                if label != items[item_id].get('meaning'): raise ValueError('Stale label: '+item_id)
                ET.SubElement(svg,tag('text'),{'x':str(x+size/2),'y':str(y+size+26),'text-anchor':'middle','font-family':'sans-serif','font-size':'22'}).text=label
    else:
        if cover['kind'] == 'kana-detail' and focus:
            ordered = [focus]+[item for item in kana if item != focus]
            notes += draw_glyphs(svg, ordered, 12, 416)
        else:
            notes += draw_glyphs(svg, glyph_items, 18, 404)

    source_assets=[assets[asset_id] for asset_id in all_asset_ids]
    license_version='4.0' if any('4.0' in asset['licenseId'] for asset in source_assets) else '3.0'
    license_url='https://creativecommons.org/licenses/by-sa/'+license_version+'/'
    credits=[{'creator':asset['creator'],'url':asset['sourceURL'],'license':asset['licenseURL']} for asset in source_assets]
    ET.SubElement(svg,tag('metadata')).text=dump({'planId':cover['id'],'targetId':cover['targetId'],'items':used,'adaptation':'Existing contours arranged/scaled; stroke numbers omitted; labels as declared in cover plan. No AI image generation.','license':license_url,'credits':credits,'originalNotices':notes})
    data=ET.tostring(svg,encoding='utf-8',xml_declaration=True)+b'\n'
    file='prototipo-ui/assets/course-covers/'+cover['id']+'.svg'
    outputs[file]=data
    now=datetime.now(timezone.utc).date().isoformat()
    providers=sorted(set(asset['sourceId'] for asset in source_assets))
    resources.append({'id':'cover.reference.'+cover['id'],'kind':'image','status':'available','file':file,'mimeType':'image/svg+xml','sha256':digest(data),
        'source':{'url':source_assets[0]['sourceURL'],'provider':'Shirube composition from '+', '.join(providers),
                  'workId':'shirube-composition:'+cover['id'],'title':alt,'creator':'; '.join(dict.fromkeys(asset['creator'] for asset in source_assets))},
        'license':{'id':'CC-BY-SA-'+license_version,'name':'Creative Commons Attribution-ShareAlike '+license_version,'redistribution':'Share and adapt with attribution, change notice and ShareAlike. Original credits are embedded and listed in course-cover-credits.html.','url':license_url},
        'decorative':False,'alt':alt,'coverFor':[cover['targetId']],'itemIds':used,'uses':['course-cover'],
        'semantic':{'planId':cover['id'],'itemIds':used,'relation':cover['kind'],'note':cover['note']},
        'derivedFrom':all_asset_ids,
        'reviews':{'asset':{'status':'checked','reviewer':'Shirube SVG generator','reviewedAt':now,'scope':'Pinned source hashes, XML parsing, declared content references and reproducible SVG composition; no human approval.'},'didactic':{'status':'pending','note':'Human review of semantic fit, context and composition remains pending.'}}})

catalog=load('src/course/media-catalog.json')
old=[media for media in catalog['resources'] if not media.get('semantic')]
for media in old:
    if media.get('coverFor'):
        media.pop('coverFor')
        media['intendedUse']='Historical decorative reference; rejected as curricular cover because it is unrelated to lesson content.'
catalog['resources']=old+resources
credits=['<!doctype html><html lang="es"><meta charset="utf-8"><title>Shirube · fuentes de las portadas</title><h1>Fuentes de las portadas</h1><p>Composiciones de SVG existentes: escala y distribución adaptadas; números de trazo omitidos. Sin generación de imágenes por IA. KanjiVG: © Ulrich Apel y colaboradores. OpenMoji: HfG Schwäbisch Gmünd y colaboradores. Ardilla: Luděk Kovář.</p><p>Los originales conservan sus licencias. Las adaptaciones con OpenMoji usan CC BY-SA 4.0; los diagramas de KanjiVG solos usan CC BY-SA 3.0.</p><ul>']
for asset_id,asset in assets.items():
    credits.append('<li><a href="'+html.escape(asset['sourceURL'],quote=True)+'">'+html.escape(asset_id)+'</a> · '+html.escape(asset['creator'])+' · <a href="'+html.escape(asset['licenseURL'],quote=True)+'">'+html.escape(asset['licenseId'])+'</a></li>')
credits.append('</ul><p>Las figuras y símbolos representan de forma esquemática sus referentes; no son definiciones exhaustivas. Las portadas siguen ocultas durante la recuperación independiente.</p></html>')
outputs['public/course-cover-credits.html']='\n'.join(credits).encode()
if '--check' in sys.argv:
    for file,data in outputs.items():
        if not (ROOT/file).exists() or (ROOT/file).read_bytes()!=data: raise ValueError('Stale generated cover: '+file)
    current={media['id']:media for media in load('src/course/media-catalog.json')['resources'] if media.get('semantic')}
    for media in resources:
        saved=current.get(media['id'],{})
        for key in ('file','sha256','semantic','derivedFrom','coverFor','itemIds','alt'):
            if saved.get(key)!=media[key]: raise ValueError('Stale generated metadata: '+media['id']+'/'+key)
else:
    for file,data in outputs.items():
        (ROOT/file).parent.mkdir(parents=True,exist_ok=True);(ROOT/file).write_bytes(data)
    (ROOT/'src/course/media-catalog.json').write_text(dump(catalog))
print(str(len(resources))+' thematic SVG covers; '+str(len(assets))+' verified original sources.')
