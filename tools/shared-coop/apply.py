"""Apply the exact locally tested shared-dungeon changes after all base/result checks."""
import base64,hashlib,json,lzma,os
from pathlib import Path,PurePosixPath
assert os.environ.get('GITHUB_REF')=='refs/heads/feature/web-shared-dungeons-lodge'
root=Path.cwd()
encoded=''.join((root/f'tools/shared-coop/edits.{i}.b64').read_text().strip() for i in (1,2,3))
assert len(encoded)==32796
raw=lzma.decompress(base64.b64decode(encoded,validate=True),memlimit=256*1024*1024)
assert hashlib.sha256(raw).hexdigest()=='31b563845db6d799b2758acf65606d7ca16fdc49c46ce648471a81d9c36c3c76'
rows=json.loads(raw);assert len(rows)==14
pending=[];seen=set()
for row in rows:
    rel=PurePosixPath(row['path'])
    assert not rel.is_absolute() and '..' not in rel.parts and rel.parts[0] in ('web','server','docs')
    assert str(rel) not in seen;seen.add(str(rel));path=root/str(rel)
    assert not path.is_symlink()
    if row['before'] is None:
        assert not path.exists(),f'New path already exists: {rel}'
        original=b''
    else:
        original=path.read_bytes()
        if str(rel)=='web/update-notes.json':
            # Reviewed ad7fe7ff changes only the previous manifest field from the local snapshot.
            # Verify its exact Git blob before normalising that one old fingerprint for the diff.
            assert hashlib.sha1(b'blob '+str(len(original)).encode()+b'\0'+original).hexdigest()=='276f593b1afce2bc314d69efc1baa6e60ddd0b5a'
            original=original.replace(b'9044354662acc030f52ecbea2f55199d7b8445092ff308505a918f6701ee9043',b'27f9cce6b9e56c8a3ceef6861711349136f5d243c4a000ff1a4b9dc0c2bd3efe')
        assert hashlib.sha256(original).hexdigest()==row['before'],f'Base changed: {rel}'
    text=original.decode('utf-8');end_before=0
    for start,end,value in row['edits']:
        assert isinstance(start,int) and isinstance(end,int) and isinstance(value,str)
        assert end_before<=start<=end<=len(text)
        end_before=end
    for start,end,value in reversed(row['edits']):text=text[:start]+value+text[end:]
    data=text.encode('utf-8')
    assert hashlib.sha256(data).hexdigest()==row['after'],f'Result changed: {rel}'
    pending.append((path,data))
for path,data in pending:
    path.parent.mkdir(parents=True,exist_ok=True);path.write_bytes(data)
print(f'Applied {len(pending)} exact before/after-verified source changes on this private candidate only.')
