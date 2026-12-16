"""Build Clover River offline using the Python standard library."""
import argparse
from base64 import b64encode
from html import escape
from io import BytesIO
import json
from pathlib import Path
import plistlib
import re
import shutil
import subprocess
import tempfile
import wave
from zipfile import ZipFile, ZIP_DEFLATED

ROOT = Path(__file__).resolve().parent
OUT = ROOT / 'dist'
VERSION = (ROOT / 'VERSION').read_text().strip()
NAME = 'Clover River Highlands 8'


def read(name):
    return (ROOT / name).read_text(encoding='utf-8')


def encode(data):
    return b64encode(data).decode('ascii')


def menu_html():
    """Render the bundled plain-text credits in all three editions.

    Underlined headings start a section. A URL links the line directly above it.
    """
    text = read('CREDITS.txt')
    creator = re.search(r'^Game creators · (.+)$', text, re.M)
    if not creator or read('vendor/LICENSE').strip() not in text:
        raise ValueError('Missing creator or software license')
    if 'Copyright (c) 2026 SamG-Coder and contributors' not in text:
        raise ValueError('Missing ProcThreeTree license')
    groups = re.split(r'^(.+)\n-{3,}$', text, flags=re.M)
    icons = {
        'Vehicle models': 'M12 2 3 7v10l9 5 9-5V7zM3 7l9 5 9-5M12 12v10',
        'Landscape & textures': 'M9 20H2l4-6H3l5-7 5 7h-3l4 6H9M16 20h6l-4-7h3l-6-10-3 5',
        'Sound effects & recordings': 'M3 10v4m4-8v12m5-15v18m5-14v10m4-7v4',
        'Music & radio': 'M9 17V6l11-3v12M9 10l11-3M9 17a3 3 0 1 1-6 0 3 3 0 0 1 6 0M20 15a3 3 0 1 1-6 0 3 3 0 0 1 6 0',
        'Software & licenses': 'M14 3H5v18h14V8zM14 3v5h5M9 12h6M9 16h5',
    }
    if groups[1::2] != list(icons):
        raise ValueError('Check the headings in CREDITS.txt')
    sections = []
    for title, body in zip(groups[1::2], groups[2::2]):
        paragraphs = []
        for block in body.strip().split('\n\n'):
            lines = []
            for line in block.splitlines():
                if line.startswith('https://'):
                    label = lines.pop()
                    lines.append(f'<a href="{escape(line)}" target="_blank" rel="noopener">{label}</a>')
                else:
                    lines.append(escape(line))
            if title == 'Software & licenses':
                lines = [' '.join(lines)]
            elif len(lines) > 1 and not lines[0].startswith('<a') and not lines[0].endswith('.'):
                lines[0] = f'<strong>{lines[0]}</strong>'
            paragraphs.append('<p>' + '<br>'.join(lines) + '</p>')
        sections.append(
            '<details name="attributions"><summary>'
            f'<svg viewBox="0 0 24 24" aria-hidden="true"><path d="{icons[title]}"/></svg>'
            f'{escape(title)}</summary><div>{"".join(paragraphs)}</div></details>')
    return (read('src/index.html').replace('__CREATOR__', escape(creator[1]))
            .replace('__ATTRIBUTIONS__', '\n'.join(sections)))


def textures():
    names = {
        'bladeTex': 'grass_bermuda_01_diff_1k', 'leafy': 'leafy_grass_Diffuse',
        'lawn': 'grass_ground_Diffuse', 'lawnN': 'grass_ground_nor_gl',
        'highland': 'aerial_grass_rock_Diffuse', 'steel': 'metal_plate_Diffuse',
        'steelRough': 'metal_plate_Rough', 'metalNormal': 'metal_plate_nor_gl',
        'light': 'light', 'bark': 'bark_brown_02_Diffuse', 'barkN': 'bark_brown_02_nor_gl',
        'stone': 'rock_07_diff_1k', 'stoneN': 'rock_07_nor_gl_1k',
        'oakleaf': 'tree_small_02_leaves_diff_1k', 'oakcut': 'tree_small_02_leaves_alpha',
        'firleaf': 'fir_tree_01_twig_diff_1k', 'fircut': 'fir_tree_01_twig_alpha',
    }
    paths = {k: ROOT / 'assets' / (v + ('.png' if v.endswith('alpha') else '.jpg'))
             for k, v in names.items()}
    paths['bladeAlpha'] = ROOT / 'models/meadow_alpha.png'
    urls = {}
    for name, path in paths.items():
        kind = 'png' if path.suffix == '.png' else 'jpeg'
        urls[name] = f'data:image/{kind};base64,' + encode(path.read_bytes())
    return json.dumps(urls, separators=(',', ':'))


def source():
    default = json.loads(read('default.json'))
    if (default['owned'] != [0] or default['cash'] != 2000 or default['cargo'] or
            default['stage'] or 'bits' in default or 'audioPrefs' in default):
        raise ValueError('The release must start with a new campaign')
    models = [54, 15, 179, 169, 20, 170]
    data = {
        '__IMPORT__': json.dumps(default, separators=(',', ':')),
        '__VEHICLES__': '[' + ','.join(read(f'models/ready{i}.json') for i in models) + ']',
        '__IMPLEMENTS__': read('attachments.json'),
        '__TRACKS__': read('songlist.json'),
        '__OPERATOR__': read('models/groundskeeper.json'),
        '__MESHES__': read('geom.json'),
    }
    order = read('src/order.txt').split()
    js = '\n'.join(read(f'src/{mod}.js') for mod in order)
    for key, value in data.items():
        if js.count(key) != 1:
            raise ValueError(key)
        js = js.replace(key, value)
    (OUT / 'game.js').write_text(js.replace('__TEXTURES__', '{}'), encoding='utf-8')
    lib = '/*\n' + read('vendor/LICENSE') + '*/\n' + read('vendor/three.js')
    html = menu_html().replace('/*LIB*/', lib)
    html = html.replace('/*MENU*/', read('src/menu.css'))
    return html.replace('/*GAME*/', js.replace('__TEXTURES__', textures()))


def audio(native):
    parts = []
    with ZipFile(ROOT / 'audio/ambience.pack') as bank:
        songs = {'theme': bank.read('Dawn.mp3')}
        if not native:
            for i in range(27):
                songs[i] = (ROOT / f'music/slot{i}.mp3').read_bytes()
        for name, data in songs.items():
            parts.append(f'<script type="application/octet-stream" id="song-{name}">{encode(data)}</script>')
        samples = 'motor grass thunder rain night meadow river bump'.split()
        samples.extend(engine + mode for engine in ['vintage', 'deere', 'crawler', 'volt', 'forage', 'push', 'twin', 'hornet', 'atlas']
                       for mode in ['Idle', 'Work'])
        for key in samples:
            filename = key + '.wav'
            data = bank.read(filename) if filename in bank.namelist() else (ROOT / 'audio' / filename).read_bytes()
            with wave.open(BytesIO(data)) as wav:
                assert wav.getsampwidth() == 2 and wav.getcomptype() == 'NONE'
                pcm = encode(wav.readframes(wav.getnframes()))
                parts.append(f'<script type="application/octet-stream" id="pcm-{key}" '
                             f'data-rate="{wav.getframerate()}" data-channels="{wav.getnchannels()}">{pcm}</script>')
    return ''.join(parts)


def macos(page):
    with tempfile.TemporaryDirectory() as temp:
        app = Path(temp) / (NAME + '.app')
        contents = app / 'Contents'
        binaries, resources = contents / 'MacOS', contents / 'Resources'
        binaries.mkdir(parents=True)
        resources.mkdir()
        info = plistlib.loads((ROOT / 'macos/Info.plist').read_bytes())
        info['CFBundleVersion'] = info['CFBundleShortVersionString'] = VERSION
        (contents / 'Info.plist').write_bytes(plistlib.dumps(info))
        shutil.copyfile(ROOT / 'macos/Clover.icns', resources / (NAME + '.icns'))
        shutil.copyfile(ROOT / 'CREDITS.txt', resources / 'Credits.txt')
        for i in range(27):
            name = f'slot{i}.mp3'
            shutil.copyfile(ROOT / 'music' / name, resources / name)
        (resources / 'mow.html').write_text(page.replace('<body>', '<body>' + audio(True), 1), encoding='utf-8')
        subprocess.run(['swiftc', '-module-cache-path', str(ROOT / '.build'), '-O',
                        str(ROOT / 'macos/Game.swift'), '-o', str(binaries / NAME)], check=True)
        subprocess.run(['codesign', '--force', '--sign', '-', str(app)], check=True)
        subprocess.run(['codesign', '--verify', '--strict', '--deep', str(app)], check=True)
        subprocess.run(['ditto', '-c', '-k', '--norsrc', '--keepParent', str(app),
                        str(OUT / 'Clover-River-Mac.zip')], check=True)


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument('--mac', action='store_true', help='Also package the native macOS app')
    args = parser.parse_args()
    OUT.mkdir(exist_ok=True)
    page = source()
    web = OUT / 'Clover River.html'
    web.write_text(page.replace('<body>', '<body>' + audio(False), 1), encoding='utf-8')
    with ZipFile(OUT / 'Clover-River-Offline.zip', 'w', compression=ZIP_DEFLATED, compresslevel=4) as archive:
        archive.write(web, web.name)
        archive.write(ROOT / 'CREDITS.txt', 'CREDITS.txt')
    if args.mac:
        macos(page)
    print('Built', VERSION, 'in', OUT)


if __name__ == '__main__':
    main()
