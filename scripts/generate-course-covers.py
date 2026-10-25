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

# El catálogo compacto puede diferir las formas curriculares. Leer los registros fuente ya
# existentes permite componer sus formas sin copiar contenido a cover-plan.
source_files = sorted(ROOT.glob('src/course/*-batch.json'))
source_files += [ROOT/'src/course/content-batches.generated.json']
payloads = ROOT/'src/course/lesson-payloads'
source_files += sorted(payloads.glob('*.json'))
source_forms = {}
def index_forms(value):
    if isinstance(value, dict):
        item_id, form = value.get('id'), value.get('form')
        if isinstance(item_id, str) and isinstance(form, str) and form:
            source_forms.setdefault(item_id, form)
        for child in value.values(): index_forms(child)
    elif isinstance(value, list):
        for child in value: index_forms(child)
for source_file in source_files:
    if source_file.exists(): index_forms(json.loads(source_file.read_text()))

def item_form(item_id):
    return items.get(item_id, {}).get('form') or source_forms.get(item_id, '')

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
        form = item_form(item_id)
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
            # El referente OpenMoji puede representar la palabra completa cuando
            # KanjiVG no tiene todos sus kanji; no se muestra un glifo parcial.
            return []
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

PUNCTUATION = set('。、？！・「」『』ー…／/〜～（）＋+')
def is_written_kana_form(item_id):
    form = item_form(item_id)
    return bool(form) and all(
        '\u3040' <= char <= '\u309f' or '\u30a0' <= char <= '\u30ff' or char in PUNCTUATION or char.isspace()
        for char in form
    )
def written_glyphs(form):
    glyph_forms = provenance.get('glyphForms', {})
    kana_forms = provenance.get('kanaForms', {})
    result, missing = [], []
    for char in form:
        asset_id = glyph_forms.get(char) or kana_forms.get(char)
        if asset_id:
            if asset_id not in assets or assets[asset_id]['sourceId'] != 'kanjivg':
                raise ValueError('KanaForms apunta a una fuente KanjiVG ausente: '+asset_id)
            result.append(asset_id)
        elif char not in PUNCTUATION and not char.isspace():
            missing.append(char)
    if missing:
        raise ValueError('Falta una forma KanjiVG fijada para: '+''.join(sorted(set(missing))))
    return result

def wrap_written_form(form, max_chars):
    lines, current = [], ''
    for char in form:
        current += char
        if char in '、。？！' or len(current) >= max_chars:
            lines.append(current)
            current = ''
    if current: lines.append(current)
    return lines or ['']

def draw_written_form(svg, form, x, y, width, height, serial):
    if not form: raise ValueError('No se puede componer una forma escrita vacía')
    lines = wrap_written_form(form, max(8, min(20, int(width/34))))
    size = min(66, width/max(len(line) for line in lines), height/(len(lines)*1.1))
    comments, row_y = [], y+(height-len(lines)*size*1.1)/2
    for row, line in enumerate(lines):
        row_width = len(line)*size
        col_x = x+(width-row_width)/2
        for col, char in enumerate(line):
            asset_id = provenance.get('glyphForms', {}).get(char) or provenance.get('kanaForms', {}).get(char)
            if asset_id:
                comments += insert_asset(svg, asset_id, col_x+col*size, row_y+row*size*1.1, size, serial+row*64+col)
            elif char in PUNCTUATION or char.isspace():
                ET.SubElement(svg, tag('text'), {'x':str(col_x+(col+0.5)*size),'y':str(row_y+(row+0.82)*size*1.1),'text-anchor':'middle','font-family':'sans-serif','font-size':str(size)}).text=char
            else:
                raise ValueError('Carácter sin representación escrita: '+char)
    return comments

def draw_written_forms(svg, item_ids, top, height, focus=None):
    if focus:
        item_id, focus_form = focus['itemId'], focus['form']
        full_form = item_form(item_id)
        comments = draw_written_form(svg, full_form, 20, top, 600, height*0.48, 500)
        comments += draw_written_form(svg, focus_form, 110, top+height*0.53, 420, height*0.4, 700)
        return comments
    forms = [item_form(item_id) for item_id in item_ids]
    if any(not form for form in forms):
        missing = [item_id for item_id, form in zip(item_ids, forms) if not form]
        raise ValueError('Falta forma escrita en la fuente de contenido: '+', '.join(missing))
    max_chars = max(len(form) for form in forms)
    columns = 3 if len(forms) >= 6 and max_chars <= 4 else (2 if len(forms) >= 4 and max_chars <= 7 else (2 if len(forms) == 2 and max_chars <= 10 else 1))
    rows = (len(forms)+columns-1)//columns
    cell_w, cell_h = 640/columns, height/rows
    comments = []
    for index, form in enumerate(forms):
        col, row = index%columns, index//columns
        comments += draw_written_form(svg, form, col*cell_w+8, top+row*cell_h+5, cell_w-16, cell_h-10, index*512)
    return comments

outputs, resources = {}, []
for cover in plan['covers']:
    if cover.get('status') == 'pending': continue
    kana = cover.get('kanaItemIds', [])
    patterns = cover.get('patternItemIds', [])
    forms = cover.get('formItemIds', [])
    words = cover.get('wordItemIds', [])
    phonetic = cover.get('phoneticItemIds', [])
    used = kana+patterns+forms+words+phonetic
    if not used or len(set(used)) != len(used): raise ValueError('Invalid cover items: '+cover['id'])
    missing = [item for item in used if item not in items]
    if missing: raise ValueError('Unknown cover items for '+cover['id']+': '+str(missing))
    missing_forms = [item for item in patterns+forms+phonetic if not item_form(item)]
    if missing_forms: raise ValueError('Missing written content for '+cover['id']+': '+str(missing_forms))
    icon_ids = []
    for item_id in words:
        icon_id = provenance.get('itemMedia', {}).get(item_id)
        if icon_id not in assets or not (assets[icon_id]['sourceId'] == 'openmoji' or assets[icon_id]['sourceId'].startswith('commons')):
            raise ValueError(f'{item_id}: falta un icono OpenMoji/Commons verificado para {cover["id"]}')
        icon_ids.append(icon_id)
    written_mode = cover['kind'] == 'phonetic-scene' or bool(forms) or (
        not words and not kana and bool(patterns) and all(is_written_kana_form(item_id) for item_id in patterns)
    )
    glyph_items = kana+([] if written_mode else patterns)
    if cover['kind'] != 'kana-detail' and not written_mode:
        for item_id in words:
            if glyph_assets(item_id): glyph_items.append(item_id)
    glyph_items = list(dict.fromkeys(glyph_items))
    if words: glyph_items = glyph_items[:3]
    written_ids = phonetic if cover['kind'] == 'phonetic-scene' else (kana+patterns+forms if written_mode else [])
    written_assets = [asset for item_id in written_ids for asset in written_glyphs(item_form(item_id))]
    if cover.get('phoneticFocus'):
        written_assets += written_glyphs(cover['phoneticFocus']['form'])
    all_asset_ids = list(dict.fromkeys([asset for item_id in glyph_items for asset in glyph_assets(item_id)] + written_assets + icon_ids))
    if not all_asset_ids: raise ValueError('No verified source assets for '+cover['id'])

    kana_text = '・'.join(item_form(item) for item in kana)
    patterns_text = '・'.join(item_form(item) for item in patterns+forms)
    meanings = ' / '.join(items[item]['meaning'] for item in words)
    focus = cover.get('focusItemId')
    phonetic_forms = ' / '.join(item_form(item) for item in phonetic)
    phonetic_focus = cover.get('phoneticFocus')
    alt = ('Detalle de '+item_form(focus)+'.' if cover['kind']=='kana-detail' else
           ('Estímulos fonéticos escritos: '+phonetic_forms+'. ' if phonetic else '')+
           ('Estructuras escritas: '+patterns_text+'. ' if patterns or forms else '')+
           (('Tramo escrito ampliado: '+phonetic_focus['form']+'. ') if phonetic_focus else '')+
           ('Kana '+kana_text+'. ' if kana else '')+('Referentes de '+meanings+'.' if words else ''))
    svg = ET.Element(tag('svg'), {'viewBox':'0 0 640 440','width':'640','height':'440','role':'img'})
    ET.SubElement(svg, tag('title')).text=alt
    notes=[]
    if words:
        if written_mode:
            notes += draw_written_forms(svg, written_ids, 4, 180)
        else:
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
            form=item_form(item_id)
            if form:
                font_size=min(22, max(12, 76/max(1,len(form))))
                ET.SubElement(svg,tag('text'),{'x':str(x+size/2),'y':str(y+size+25),'text-anchor':'middle','font-family':'sans-serif','font-size':str(font_size)}).text=form
    elif written_mode:
        written_top = 18 if written_ids else 4
        notes += draw_written_forms(svg, written_ids, written_top, 404, phonetic_focus if phonetic else None)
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
