"""Apply exact, locally tested source edits on the private candidate only.

The payload is data, not executable code. Verify its digest and every complete
before/after file before writing anything; refuse any mismatched base.
"""
import base64
import hashlib
import json
import lzma
import os
from pathlib import Path, PurePosixPath

assert os.environ.get('GITHUB_REF') == 'refs/heads/feature/web-w66-w70-foundations'
root = Path.cwd()
encoded = ''.join((root / f'tools/w66-completion/edits.{i}.b64').read_text().strip() for i in (1, 2, 3))
assert len(encoded) == 35116
payload = lzma.decompress(base64.b64decode(encoded, validate=True), memlimit=256*1024*1024)
assert hashlib.sha256(payload).hexdigest() == 'c3f1dec5ef555a44a02dba3a7486c7f7a0dd687e481482bcd18d50b15050a396'
rows = json.loads(payload)
assert len(rows) == 47
pending = []
seen = set()
for row in rows:
    rel = PurePosixPath(row['path'])
    assert not rel.is_absolute() and '..' not in rel.parts
    assert rel.parts[0] in ('web', 'server', 'docs') and str(rel) not in seen
    seen.add(str(rel))
    path = root / str(rel)
    assert not path.is_symlink()
    if row['before'] is None:
        assert not path.exists(), f'New path already exists: {rel}'
        original = b''
    else:
        original = path.read_bytes()
        assert hashlib.sha256(original).hexdigest() == row['before'], f'Base changed: {rel}'
    text = original.decode('utf-8')
    previous_end = 0
    for start, end, value in row['edits']:
        assert isinstance(start, int) and isinstance(end, int) and isinstance(value, str)
        assert previous_end <= start <= end <= len(text)
        previous_end = end
    for start, end, value in reversed(row['edits']):
        text = text[:start] + value + text[end:]
    result = text.encode('utf-8')
    assert hashlib.sha256(result).hexdigest() == row['after'], f'Result mismatch: {rel}'
    pending.append((path, result))
for path, data in pending:
    path.parent.mkdir(parents=True, exist_ok=True)
    path.write_bytes(data)
print(f'Applied {len(pending)} complete-file-hash-verified changes. No production branch was written.')
