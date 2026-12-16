"""Export the public game as a static site. Only copy assets named by the release build."""
import argparse
import base64
import hashlib
import json
from pathlib import Path
import re
import sys
from io import BytesIO
from zipfile import ZipFile
import wave

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))
from build import ROOT, VERSION, menu_html, read, textures

parser = argparse.ArgumentParser()
parser.add_argument('output', type=Path, help='Dedicated static web output directory')
out = parser.parse_args().output.resolve()
out.mkdir(parents=True, exist_ok=True)
if out == ROOT or out == ROOT / 'dist' or (out / '.git').exists():
    raise SystemExit('Use a dedicated web output folder.')
assets = out / 'media'
assets.mkdir(exist_ok=True)


def save(name, data):
    if isinstance(data, str):
        data = data.encode()
    file = Path(name)
    path = assets / (file.stem + '-' + hashlib.sha256(data).hexdigest()[:12] + file.suffix)
    path.write_bytes(data)
    return 'media/' + path.name


def sub(source, old, new):
    if source.count(old) != 1:
        raise ValueError('Expected one occurrence of ' + old[:70])
    return source.replace(old, new)


def span(s, start, end, replacement):
    a = s.index(start)
    return s[:a] + replacement + s[s.index(end, a):]


profile = json.loads(read('default.json'))
assert profile['cash'] == 2000 and profile['owned'] == [0] and 'bits' not in profile
js = '\n'.join(read('src/' + mod + '.js') for mod in read('src/order.txt').split())
js = sub(js, '__IMPORT__', json.dumps(profile, separators=(',', ':')))
js = sub(js, '__TRACKS__', read('songlist.json'))
images = {}
for name, uri in json.loads(textures()).items():
    ext = '.png' if 'image/png' in uri else '.jpg'
    images[name] = save(name + ext, base64.b64decode(uri.split(',')[1]))
js = sub(js, '__TEXTURES__', json.dumps(images))
files = {}
for name, path in [('keeper', 'models/groundskeeper.json'), ('land', 'geom.json'), ('arms', 'attachments.json')] + [
    ('tractor' + str(n), f'models/ready{i}.json') for n, i in enumerate([54, 15, 179, 169, 20, 170])
]:
    data = (ROOT / path).read_bytes()
    files[name] = [save(name + '.json', data), len(data)]
js = sub(js, '__OPERATOR__', 'window.fieldFiles.keeper')
js = sub(js, '__MESHES__', 'window.fieldFiles.land')
js = sub(js, '__IMPLEMENTS__', 'window.fieldFiles.arms')
js = sub(js, '__VEHICLES__', 'Array.from({length:6},(_,i)=>window.fieldFiles["tractor"+i])')

# Keep the original loop sample rates and cut points. Don't inline music or PCM in HTML.
pcm = bytearray()
ranges = {}
with ZipFile(ROOT / 'audio/ambience.pack') as bank:
    songs = {'theme': save('theme.mp3', bank.read('Dawn.mp3'))}
    keys = 'motor grass thunder rain night meadow river bump'.split()
    keys += [engine + mode for engine in ['vintage', 'deere', 'crawler', 'volt', 'forage', 'push', 'twin', 'hornet', 'atlas'] for mode in ['Idle', 'Work']]
    for key in keys:
        name = key + '.wav'
        data = bank.read(name) if name in bank.namelist() else (ROOT / 'audio' / name).read_bytes()
        with wave.open(BytesIO(data)) as wav:
            assert wav.getsampwidth() == 2
            raw = wav.readframes(wav.getnframes())
            ranges[key] = [len(pcm), len(raw) // 2, wav.getnchannels(), wav.getframerate()]
            pcm.extend(raw)
files['sound'] = [save('engines.bin', pcm), len(pcm)]
for num in range(27):
    songs[num] = save(f'track{num}.mp3', (ROOT / f'music/slot{num}.mp3').read_bytes())
js = span(js, '// All tracks are prepared', ' let buf=audio.createBuffer', """
const sampleRanges=""" + json.dumps(ranges) + """
function readPcm(k){
 const [offset,length,channels,rate]=sampleRanges[k]
 const samples=new Int16Array(window.fieldFiles.sound,offset,length)
""")
js = sub(js, ' elem.remove()\n return buf', ' return buf')
js = span(js, "   let tag=$('song-'+id)", "   if(id==='theme')themePCM=pcm", """
   const songs=""" + json.dumps(songs) + """
   const response=await fetch(songs[id],{cache:'force-cache'})
   if(!response.ok)throw Error('Audio unavailable')
   if(ticket!==audioRequest){response.body?.cancel();return}
   const data=await response.arrayBuffer()
   if(ticket!==audioRequest)return
   pcm=await audio.decodeAudioData(data)
""")
# Web-only layout, GPU defaults and controls. Keep the native and offline builds intact.
js = sub(js, 'antialias:true', 'antialias:!window.touchField')
js = sub(js, 'quality=saved?.quality??legacy.quality', 'quality=saved?.quality??(window.touchField?0:legacy.quality)')
js = sub(js, 'mode=s;menuAudio()', 'mode=s;document.body.dataset.screen=s;menuAudio()')
js = sub(js, 'p.set(0,0,32)', "p.set(mode==='home'&&!tour?8:0,0,32)")
js = sub(js, 'if(menu)time=9.35', "if(menu)time=mode==='home'?16.5:9.35")
js = sub(js, 'zScale=fieldCam.zoom', 'zScale=fieldCam.zoom*clamp(.80/camera.aspect,1,1.92)')
js = sub(js, ' const shop=mode', " const portrait=(innerWidth<innerHeight||innerWidth<=630)&&mode==='home'\n const shop=mode")
js = sub(js, 'const tx=(shop?', 'const tx=portrait?0:(shop?')
js = sub(js, 'r=hypot(dist,h)*inspectCam.zoom', 'r=hypot(dist,h)*inspectCam.zoom*(shop?1:portrait?Math.max(1.21,.85/camera.aspect):Math.max(.865,1.19/camera.aspect))')
js = sub(js, 'p.y+1.15,p.z+tx', 'p.y+(portrait?.42:1.15),p.z+tx')
js = sub(js, "if(fresh)message(snowing?", """if(fresh&&window.touchField)message('Hold the pedals to drive. Drag to look around.')
 else if(fresh)message(snowing?""")
js = sub(js, "onpagehide=()=>", "document.addEventListener('visibilitychange',()=>{if(document.hidden&&mode==='play')state('pause')})\nonpagehide=()=>")
js += '\n' + read('web/controls.js')
game = save('game.js', js)
lib = save('three.js', '/*\n' + read('vendor/LICENSE') + '*/\n' + read('vendor/three.js'))
boot = read('web/boot.js').replace('__FILES__', json.dumps(files)).replace('__IMAGES__',json.dumps(list(images.values()))).replace('__GAME__', json.dumps(game))
loader = save('load.js', boot)
html = menu_html().split('<script>/*LIB*/')[0]
html = sub(html, '/*MENU*/', read('src/menu.css') + '\n' + read('web/site.css'))
html = sub(html, '<title>Clover River Highlands 8</title>', read('web/meta.html'))
html = sub(html, '<body><div id="ui">', '<body>' + read('web/welcome.html') + '<div id="ui" hidden>')
html = sub(html, '<button class="pill" id="driverHome">J　Driver</button>', '<button class="pill" id="driverHome">Driver</button>')
html = sub(html, '<div id="logo">Clover<br>River<i>HIGHLANDS 8</i></div>', '<div id="logo">__TITLE__</div>')
html = sub(html, 'Mower dealership　→', 'Dealership')
html = sub(html, 'CAMPAIGN　 /　 14 STAGES', 'Campaign')
html = sub(html, '<section id="home">','<section id="home">' + read('web/top.html'))
html = sub(html, '<div id="hud" hidden>', '<div id="hud" hidden>' + read('web/touch.html'))
html = html.replace('__TITLE__',read('web/wordmark.html')).replace('__VERSION__',VERSION)
html += f'<script src="{lib}" defer></script><script src="{loader}" defer></script></body></html>\n'
(out / 'index.html').write_text(html)
for name in ['valley.jpg','clover.svg']:
    (out / name).write_bytes((ROOT / 'web' / name).read_bytes())
(out / 'credits.txt').write_text(read('CREDITS.txt'))
# Retire obsolete content hashes only in this exporter's media directory.
for file in assets.iterdir():
    if re.fullmatch(r'[A-Za-z0-9]+-[0-9a-f]{12}\.[a-z0-9]+',file.name) and file.name not in html+js+boot:
        file.unlink()
print('Clover River', VERSION, 'web edition:', len(list(assets.iterdir())), 'media files')
