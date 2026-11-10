"""Apply reviewed UTF-8 edits only after every base/result digest is checked."""
import base64,hashlib,json,lzma,os
from pathlib import Path,PurePosixPath
assert os.environ.get('GITHUB_REF')=='refs/heads/feature/web-w73-w75-exploration'
root=Path.cwd()
encoded=''.join((root/f'tools/w73-w75/edits.{i}.b64').read_text().strip() for i in range(1,7))
assert len(encoded)==36076
payload=lzma.decompress(base64.b64decode(encoded,validate=True),memlimit=256*1024*1024)
assert hashlib.sha256(payload).hexdigest()=='23782b40ff72c737829c1a216e62a0f94e603b2df060d229f62e7a929e2756b0'
rows=json.loads(payload);assert len(rows)==44
pending=[];seen=set()
for row in rows:
    rel=PurePosixPath(row['path'])
    assert not rel.is_absolute() and '..' not in rel.parts and str(rel) not in seen
    assert rel.parts[0] in ('web','server','docs') or str(rel)=='.github/workflows/primalbound-web-w73-w75-acceptance.yml'
    seen.add(str(rel));path=root/str(rel);assert not path.is_symlink()
    if row['before'] is None:
        assert not path.exists(),f'New path exists: {rel}'
        before=b''
    else:
        before=path.read_bytes();assert hashlib.sha256(before).hexdigest()==row['before'],f'Base changed: {rel}'
    text=before.decode('utf-8');end=0
    for start,stop,value in row['edits']:
        assert isinstance(start,int) and isinstance(stop,int) and isinstance(value,str)
        assert end<=start<=stop<=len(text);end=stop
    for start,stop,value in reversed(row['edits']):text=text[:start]+value+text[stop:]
    data=text.encode('utf-8');assert hashlib.sha256(data).hexdigest()==row['after'],f'Result mismatch: {rel}'
    pending.append((path,data))
for path,data in pending:
    path.parent.mkdir(parents=True,exist_ok=True);path.write_bytes(data)
print(f'Applied {len(pending)} exact hash-checked files to the private candidate.')
