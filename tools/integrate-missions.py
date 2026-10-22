"""Apply only source changes whose pre/post fingerprints match the tested local build."""
from pathlib import Path
import json,hashlib
manifest=json.loads(Path('tools/missions-integration.json').read_text())
def digest(text): return hashlib.sha256(text.encode()).hexdigest()
for name,expected in manifest['new_files'].items():
    assert digest(Path(name).read_text())==expected,f'{name}: new source differs from reviewed build'
pending={}
for name,change in manifest['changes'].items():
    p=Path(name);source=p.read_text()
    if digest(source)==change['after']: continue
    assert digest(source)==change['before'],f'{name}: baseline changed; refusing overwrite'
    for start,end,replacement in change['edits']:
        source=source[:start]+replacement+source[end:]
    assert digest(source)==change['after'],f'{name}: output differs from reviewed build'
    pending[p]=source
for p,source in pending.items(): p.write_text(source)
print(f'All reviewed fingerprints match. Integrated {len(pending)} files; run full regressions before publishing.')
