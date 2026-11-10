"""Apply exact reviewed source data only after all before/after checks pass."""
import base64,hashlib,json,lzma,os
from pathlib import Path,PurePosixPath
assert os.environ.get('GITHUB_REF')=='refs/heads/feature/web-w76-private-profile-foundations'
root=Path.cwd();encoded=''.join((root/f'tools/w76-w80/part{i}.b64').read_text().strip() for i in range(1,7))
assert len(encoded)==50800
payload=lzma.decompress(base64.b64decode(encoded,validate=True),memlimit=256*1024*1024)
assert hashlib.sha256(payload).hexdigest()=='32a287bbd7c601c83f5f145779ad68989a8067b5a2a4b778ae76ab6176eeea96'
rows=json.loads(payload);assert len(rows)==22
pending=[];seen=set()
for row in rows:
    rel=PurePosixPath(row['path'])
    assert not rel.is_absolute() and '..' not in rel.parts and str(rel) not in seen
    assert rel.parts[0] in ('web','server','docs')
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
print(f'Applied {len(pending)} exact hash-checked files on the private candidate only.')
