"""Apply all reviewed UTF-8 edits only after every input/result digest passes."""
import base64,hashlib,json,lzma,os
from pathlib import Path,PurePosixPath
assert os.environ.get('GITHUB_REF')=='refs/heads/feature/web-w76-w77-profiles-packs'
root=Path.cwd()
encoded=''.join((root/f'tools/w76-w77/edits.{i}.b64').read_text().strip() for i in range(1,6))
assert len(encoded)==41424
payload=lzma.decompress(base64.b64decode(encoded,validate=True),memlimit=256*1024*1024)
assert hashlib.sha256(payload).hexdigest()=='5f2a0d2a3bb33da3800924c4ffa14d2c201902a27befc8a31babeb0c8b3841f8'
rows=json.loads(payload);assert len(rows)==20
pending=[];seen=set()
for row in rows:
    rel=PurePosixPath(row['path'])
    assert not rel.is_absolute() and '..' not in rel.parts and str(rel) not in seen
    assert rel.parts[0] in ('web','server','docs') or str(rel)=='.github/workflows/primalbound-web-w76-w77-acceptance.yml'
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
print(f'Applied {len(pending)} exact hash-checked community files on the private candidate.')
