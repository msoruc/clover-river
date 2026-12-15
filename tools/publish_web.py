"""Check a fresh browser build and atomically publish it to the game's web-live branch."""
from hashlib import sha256
import json
import os
from pathlib import Path
import re
import subprocess as sp
import sys
import tempfile

ROOT = Path(__file__).resolve().parents[1]
SITE = ROOT / 'dist/site'
BRANCH = 'refs/heads/web-live'
VERSION = (ROOT / 'VERSION').read_text().strip()


def git(*args, env=None):
    return sp.check_output(['git', *args], cwd=ROOT, env=env, text=True).strip()


def check():
    page = (SITE / 'index.html').read_text()
    assert VERSION in page and 'id="freeDoor"' in page and 'id="damageRate"' in page
    credits = (ROOT / 'CREDITS.txt').read_text()
    assert (SITE / 'credits.txt').read_text() == credits
    panel = page.split('<section id="credit"', 1)[1].split('</section>', 1)[0]
    assert '<h3>msoruc &amp; Betul</h3>' in panel.split('<details', 1)[0]
    assert panel.count('<details') == 5
    assert sorted(re.findall(r'href="(https://[^"]+)"', panel)) == sorted(re.findall(r'https://\S+', credits))
    sources = page
    for f in (SITE / 'media').glob('*.js'):
        sp.run(['node', '--check', f], check=True)
        sources += f.read_text()
    assert not re.search(r'__[A-Z]+__', page)
    media = set(re.findall(r'media/[a-zA-Z0-9]+-[a-f0-9]{12}\.[a-z0-9]+', sources))
    assert len(media) >= 58 and len([p for p in media if p.endswith('.mp3')]) >= 28
    for name in media:
        data = (SITE / name).read_bytes()
        assert data and sha256(data).hexdigest()[:12] in name, name
        if name.endswith('.json'):
            json.loads(data)
    files = media | {'index.html', 'valley.jpg', 'clover.svg', 'credits.txt'}
    assert all((SITE / name).is_file() for name in files)
    print('Verified browser edition', VERSION, 'with', len(media), 'media files')
    return files


def publish(files):
    source = os.environ['GITHUB_SHA']
    assert os.environ['GITHUB_REPOSITORY'] == 'msoruc/clover-river'
    assert os.environ['GITHUB_REF'] == 'refs/heads/main' and git('rev-parse', 'HEAD') == source
    # The public site reads this marker as well as the tested HTML. Never expose a build directory.
    page = SITE / 'index.html'
    page.write_text(page.read_text().replace('</head>', f'<meta name="clover-build" content="{source}"></head>'))
    with tempfile.TemporaryDirectory() as tmp:
        env = dict(os.environ, GIT_INDEX_FILE=str(Path(tmp) / 'web-index'))
        parent = []
        if git('ls-remote', '--heads', 'origin', BRANCH):
            git('fetch', '--quiet', '--no-tags', '--depth=1', 'origin', BRANCH)
            old = git('rev-parse', 'FETCH_HEAD')
            parent = ['-p', old]
            # Old tabs still reference their original content-hashed scripts, sounds and textures.
            git('read-tree', old, env=env)
        for name in sorted(files):
            blob = git('hash-object', '-w', '--', str(SITE / name))
            git('update-index', '--add', '--cacheinfo', f'100644,{blob},{name}', env=env)
        tree = git('write-tree', env=env)
        revision = git('-c', 'user.name=github-actions[bot]', '-c',
                       'user.email=41898282+github-actions[bot]@users.noreply.github.com',
                       'commit-tree', tree, *parent, '-m', f'Publish Clover River {VERSION} from {source}')
        if git('ls-remote', '--heads', 'origin', 'refs/heads/main').split()[0] != source:
            print('A newer main commit is already building. Skipping this superseded build.')
            return
        git('push', 'origin', f'{revision}:{BRANCH}')
        print('Published', revision, 'from', source)


if __name__ == '__main__':
    files = check()
    if sys.argv[1:] == ['--publish']:
        publish(files)
