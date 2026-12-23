"""One-off sample synthesis; uv run --python 3.12 --with pyopenjtalk==0.4.1 python scripts/generate-p1-audio.py"""
import hashlib,json,wave
from pathlib import Path
import pyopenjtalk
root=Path(__file__).resolve().parents[1]
records=[]
for name,text in [('p1-a','お茶を二つください。'),('p1-b','水を二つください。')]:
 signal,rate=pyopenjtalk.tts(text)
 path=root/'public/media'/f'{name}.wav'
 with wave.open(str(path),'wb') as w:
  w.setnchannels(1);w.setsampwidth(2);w.setframerate(rate);w.writeframes(signal.astype('<i2').tobytes())
 records.append(dict(id='audio.'+name,url='/media/'+name+'.wav',transcript=text,sha256=hashlib.sha256(path.read_bytes()).hexdigest(),state='borrador',review=None,source='Síntesis local pyopenjtalk 0.4.1; HTS Voice Mei normal',license='CC BY 3.0',attribution='HTS Voice Mei, MMDAgent Project Team, Nagoya Institute of Technology (2009–2013)',licenseUrl='https://creativecommons.org/licenses/by/3.0/',sourceUrl='https://github.com/r9y9/pyopenjtalk',modifications='Síntesis de texto original de muestra; PCM mono 16-bit. No revisión humana de pronunciación.'))
(root/'src/learning/media.json').write_text(json.dumps(records,ensure_ascii=False,indent=2)+'\n')
license_file=Path(pyopenjtalk.__file__).parent/'htsvoice/LICENSE_mei_normal.htsvoice'
(root/'public/media/LICENSE-Mei.txt').write_text(license_file.read_text())
print('Generados dos audios sintéticos de muestra, sin revisión humana.')
