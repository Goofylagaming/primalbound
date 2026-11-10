"""Apply exact locally tested UTF-8 edits, after checking all before/after hashes."""
import base64, gzip, hashlib, json, os
from pathlib import Path, PurePosixPath
assert os.environ.get('GITHUB_REF') == 'refs/heads/feature/web-w71-expedition-itineraries'
root=Path.cwd()
encoded=(root/'tools/w71-w72/edits.b64').read_text().strip()
assert len(encoded)==16660
payload=gzip.decompress(base64.b64decode(encoded,validate=True))
assert hashlib.sha256(payload).hexdigest()=='13313d9a7e90f21ffcb03fa2fe6feee9a4a8f80622d596e5b40dce81c5c1affb'
rows=json.loads(payload); assert len(rows)==16
pending=[];seen=set()
for row in rows:
    rel=PurePosixPath(row['path'])
    assert not rel.is_absolute() and '..' not in rel.parts
    assert rel.parts[0] in ('web','server','docs') and str(rel) not in seen
    seen.add(str(rel));path=root/str(rel)
    assert not path.is_symlink()
    if row['before'] is None:
        assert not path.exists(),f'New path exists: {rel}'
        original=b''
    else:
        original=path.read_bytes()
        assert hashlib.sha256(original).hexdigest()==row['before'],f'Base changed: {rel}'
    text=original.decode('utf-8'); previous=0
    for start,end,value in row['edits']:
        assert isinstance(start,int) and isinstance(end,int) and isinstance(value,str)
        assert previous<=start<=end<=len(text)
        previous=end
    for start,end,value in reversed(row['edits']): text=text[:start]+value+text[end:]
    data=text.encode('utf-8')
    assert hashlib.sha256(data).hexdigest()==row['after'],f'Result mismatch: {rel}'
    if str(rel)=='web/scripts/w72-browser-acceptance.mjs':
        # Test-only fixture correction; the new-save projects map is optional.
        target='s.researchArchive.projects.craftsmanship=2;'
        assert text.count(target)==1
        data=text.replace(target,'s.researchArchive.projects={craftsmanship:2};').encode('utf-8')
    pending.append((path,data))
for path,data in pending:
    path.parent.mkdir(parents=True,exist_ok=True);path.write_bytes(data)
print(f'Applied {len(pending)} hash-verified files and the exact test-fixture correction on the private candidate only.')
