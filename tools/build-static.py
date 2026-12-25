"""Build the independent site. This script does not publish, change DNS, or call Sites."""
from pathlib import Path
import argparse
import hashlib
import json
import shutil
from poster_webp import optimize_posters

ROOT=Path(__file__).resolve().parent.parent
parser=argparse.ArgumentParser()
parser.add_argument('--output',default='dist')
args=parser.parse_args()
source=ROOT/'site'
output=(ROOT/args.output).resolve()
assert output!=source and ROOT in output.parents, 'Output must be a project subfolder.'
if output.exists():
    shutil.rmtree(output)
# Keep the print originals in Git. Exclude only the PNGs whose lossless
# replacements have been verified against the source pixels.
from PIL import Image
updates = json.loads((ROOT/'docs/content-updates.json').read_text())
plates = updates['2026-12-24-apparato-webp-lossless']['files']
plate_dir = source/'assets/apparato'
archived = set()
for name in plates:
    webp = source/name
    if webp.parent != plate_dir or webp.suffix != '.webp':
        continue
    png = webp.with_suffix('.png')
    with Image.open(png) as original, Image.open(webp) as optimized:
        assert original.size == optimized.size, f'Dimensions changed: {name}'
        assert original.convert('RGBA').tobytes() == optimized.convert('RGBA').tobytes(), f'Pixel mismatch: {name}'
    archived.add(png.name)
assert len(archived) == 28, 'Expected 28 verified replacements'
print(f'Lossless plates verified: {len(archived)}')
# Check decoded pixels against the original illustrations embedded in Word.
supplement = updates['2026-12-24-appendici-glossario']['pixels']
assert len(supplement) == 7
for name, record in supplement.items():
    with Image.open(source/name) as image:
        assert image.format == 'WEBP' and list(image.size) == record['size'], name
        assert hashlib.sha256(image.convert('RGBA').tobytes()).hexdigest() == record['rgba'], name
print(f'Lossless supplementary plates verified: {len(supplement)}')
shutil.copytree(source, output, ignore=lambda folder, names: archived if Path(folder) == plate_dir else set())
optimize_posters(output)
for page in output.rglob('*.html'):
    content = page.read_text()
    for filename in archived:
        assert 'assets/apparato/' + filename not in content, f'Archived PNG still linked in {page}: {filename}'
# Temporary withdrawal from the published site; original files stay in the repository.
withheld_files = [
    "assets/autore/articoli/cultural-awareness-comunicazione-psyops-2012.pdf",
    "assets/autore/articoli/aquila-omnia-diario-di-bordo-2021.pdf",
    "assets/autore/articoli/cultural-awareness-cover.webp",
    "assets/autore/articoli/aquila-omnia-cover.webp"
]
for relative in withheld_files:
    path = output / relative
    assert path.is_file(), f'Withheld source missing: {relative}'
    path.unlink()
for relative in withheld_files:
    assert not (output / relative).exists(), f'Withheld file present in public output: {relative}'
for page in output.rglob('*.html'):
    content = page.read_text()
    for relative in withheld_files:
        assert Path(relative).name not in content, f'Withheld file still linked in {page}: {relative}'
paths=list(output.rglob('*'))
assert not any(p.is_symlink() for p in paths), 'Pages artifacts cannot contain symbolic links.'
files=[p for p in paths if p.is_file()]
size=sum(p.stat().st_size for p in files)
assert size<1_000_000_000, f'Pages site exceeds the 1 GB limit: {size} bytes'
assert (output/'index.html').is_file()
assert not (output/'CNAME').exists(), 'Custom domain activation is intentionally deferred.'
assert not (output/'.openai').exists(), 'Hosting configuration must stay outside the public artifact.'
manifest=[{'path':p.relative_to(output).as_posix(),'bytes':p.stat().st_size,'sha256':hashlib.sha256(p.read_bytes()).hexdigest()} for p in sorted(files)]
(ROOT/'docs/build-manifest.json').write_text(json.dumps(manifest,ensure_ascii=False,indent=2)+'\n')
print(json.dumps({'output':str(output),'files':len(files),'bytes':size,'limit':1_000_000_000,'published':False,'custom_domain_configured':False},indent=2))
