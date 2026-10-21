"""Apply only the reviewed source changes; never reads player data or credentials."""
from pathlib import Path
import hashlib,json
manifest=json.loads(Path('tools/pack-integration.json').read_text())
def digest(text): return hashlib.sha256(text.encode()).hexdigest()
for name,expected in manifest['new_files'].items():
    assert digest(Path(name).read_text())==expected,f'{name}: differs from tested build'
pending={}
for name,change in manifest['changes'].items():
    assert name.startswith('web/src/'),f'Unexpected integration path: {name}'
    p=Path(name);source=p.read_text()
    if digest(source)==change['after']: continue
    assert digest(source)==change['before'],f'{name}: baseline changed; refusing overwrite'
    for start,end,text in change['edits']: source=source[:start]+text+source[end:]
    assert digest(source)==change['after'],f'{name}: integrated output differs from tested build'
    pending[p]=source
for p,source in pending.items():p.write_text(source)
print(f'All tested source fingerprints match; integrated {len(pending)} files.')
