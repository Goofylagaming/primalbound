"""Apply the exact reviewed Workshop files after verifying every fingerprint.
The compressed JSON contains text edits only; no code from it is executed.
"""
from pathlib import Path
import base64, gzip, hashlib, json
EXPECTED = '6ce88aa22286cbd415f8e36a9a0fb33d4984d97d1eebdbe47d448eea0422d4a3'
ALLOWED = {
 'web/src/App.jsx', 'web/src/CampPage.jsx', 'web/src/OutpostUI.jsx',
 'web/src/crafting.js', 'web/src/WorkshopRecipeBook.jsx',
 'web/src/workshopPlanner.js', 'web/src/workshopPlanner.css',
 'web/tests/workshopExpansion.test.mjs', 'docs/WORKSHOP_EXPANSION_RELEASE.md'
}
encoded = ''.join(Path(f'tools/workshop-update.{i}.b64').read_text().strip() for i in range(6))
assert len(encoded) == 22208, 'Transfer length differs from reviewed package'
payload = gzip.decompress(base64.b64decode(encoded, validate=True))
assert len(payload) == 50476 and hashlib.sha256(payload).hexdigest() == EXPECTED, 'Transfer fingerprint mismatch'
changes = json.loads(payload)
assert set(changes) == ALLOWED, 'Unexpected source paths'
def digest(text): return hashlib.sha256(text.encode('utf-8')).hexdigest()
pending = {}
for name, change in changes.items():
    path = Path(name)
    source = path.read_text(encoding='utf-8') if path.exists() else None
    if source is not None and digest(source) == change['after']:
        continue
    if change['before'] is None:
        assert source is None, f'{name}: new file already exists with different content'
        result = change['content']
    else:
        assert source is not None and digest(source) == change['before'], f'{name}: baseline changed; refusing overwrite'
        result = source
        previous = len(source) + 1
        for start, end, replacement in change['edits']:
            assert isinstance(start, int) and isinstance(end, int) and 0 <= start <= end < previous, 'Invalid edit ordering'
            result = result[:start] + replacement + result[end:]
            previous = start + 1
    assert digest(result) == change['after'], f'{name}: output differs from reviewed build'
    pending[path] = result
for path, result in pending.items():
    path.parent.mkdir(parents=True, exist_ok=True)
    path.write_text(result, encoding='utf-8')
print(f'All nine reviewed fingerprints match. Integrated {len(pending)} files. Run regressions before publication.')
