"""Encode only the approved poster originals in the disposable Pages build."""
from concurrent.futures import ThreadPoolExecutor
import os
import hashlib
import json
import re
from pathlib import Path
from urllib.parse import quote

from PIL import Image


def optimize_posters(output):
    paths = json.loads(Path(__file__).with_name('posters-lossless.json').read_text())
    if len(set(paths)) != 64 or len(paths) != 64:
        raise ValueError('Expected 64 distinct posters')
    catalogue = (output / 'atlas-data.js').read_text(encoding='utf-8')
    mapping = {}

    def encode(name):
        png = output / name
        webp = png.with_suffix('.lossless.webp')
        if (png.parent != output / 'assets/definitivi' or png.suffix != '.png'
                or name not in catalogue or webp.exists()):
            raise ValueError(f'Unexpected poster path or collision: {name}')
        with Image.open(png) as src:
            if src.format != 'PNG' or src.n_frames != 1:
                raise ValueError(f'Expected a single PNG: {name}')
            profile = src.info.get('icc_profile', b'')
            src.save(webp, format='WEBP', lossless=True, exact=True, method=3,
                     quality=85, icc_profile=profile)
            with Image.open(webp) as dst:
                if (dst.size != src.size or dst.info.get('icc_profile', b'') != profile
                        or dst.convert('RGBA').tobytes() != src.convert('RGBA').tobytes()):
                    raise ValueError(f'Poster fidelity check failed: {name}')
        if webp.stat().st_size >= png.stat().st_size:
            raise ValueError(f'No savings for {name}')
        return png.stat().st_size, webp.stat().st_size

    with ThreadPoolExecutor(max_workers=3) as pool:
        sizes = list(pool.map(encode, paths))
    before = sum(x for x, _ in sizes)
    after = sum(y for _, y in sizes)
    for name in paths:
        png = output / name
        webp = png.with_suffix('.lossless.webp')
        target = webp.relative_to(output).as_posix()
        for old, new in [(name, target), (quote(name), quote(target))]:
            mapping[old] = new
        png.unlink()  # Only the temporary copy in dist

    # Keep historical data files and static page references consistent, too.
    for path in output.rglob('*'):
        if path.suffix not in {'.js', '.html', '.css', '.json'}:
            continue
        text = path.read_text(encoding='utf-8')
        if 'assets/definitivi/' not in text:
            continue
        updated = text
        for old, new in mapping.items():
            updated = updated.replace(old, new)
        if updated != text:
            path.write_text(updated, encoding='utf-8')

    # Preserve the exact PNG download from the same public Git revision.
    data = output / 'atlas-data.js'
    prefix, payload = data.read_text(encoding='utf-8').split('=', 1)
    records = json.loads(payload.strip().removesuffix(';'))
    repo = os.environ.get('GITHUB_REPOSITORY', 'Martespada/limite-relazione')
    revision = os.environ.get('GITHUB_SHA', 'migration/github-pages-2026-11-12')
    originals = {mapping[name]: name for name in paths}
    linked = set()
    for poster in records:
        name = originals.get(poster['original'])
        if name:
            poster['pngSource'] = f'https://raw.githubusercontent.com/{repo}/{revision}/site/{quote(name)}'
            linked.add(name)
    if linked != set(paths):
        raise ValueError('Missing poster download links')
    data.write_text(prefix + '= ' + json.dumps(records, ensure_ascii=False, separators=(',', ':')) + ';\n',
                    encoding='utf-8')

    page = output / 'atlante.html'
    text = page.read_text(encoding='utf-8')
    for script in ('atlas-data.js', 'atlas.js'):
        version = hashlib.sha256((output / script).read_bytes()).hexdigest()[:12]
        text = re.sub(re.escape(script) + r'(?:\?v=[a-f0-9]+)?(?=")', script + '?v=' + version, text)
    page.write_text(text, encoding='utf-8')
    print(f'Lossless posters verified: {len(paths)}. Bytes: {before} -> {after}. Saved: {before-after}')
