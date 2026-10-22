"""Apply fingerprinted, locally tested text changes only; never access live saves."""
from pathlib import Path
import base64, hashlib, json, subprocess, zlib
SHA='4863e853bb45cc953ac5813cf0315e03d6faa417200284c68ebe0f0d63c4bf31'
PARTS=['2ce6250943d1afc70b0533ed964e15ff08d80d4ca2f28a4b3679a6f17d5b8ca0','8c8401164cb7334070099eefd1c4dcd0e42bffdd96f27ccbbf6629495af09128','1d8fefb0328c607ae7bd8c916ca40d9b5ec8210c8c1f0a9dfff005ff18ff75ba','2f381b35b59b72bb6dd0b5ea38c7c0ff0f2096f2b62860a2212b14607be778de']
def sha(s): return hashlib.sha256(s.encode('utf-8')).hexdigest()
parts=[]
for i,expected in enumerate(PARTS):
    text=Path(f'tools/facilities-update.{i}.b64').read_text()
    if i==1:
        # Two identified transport transcription errors; final fingerprint is mandatory.
        text=text.replace('pS4eScu','pS4h/Scu').replace('HOM9HnfvgfQm','HOM9HnffQm')
    assert sha(text)==expected,f'Payload part {i} does not match reviewed content'
    parts.append(text)
raw=zlib.decompress(base64.b64decode(''.join(parts),validate=True)).decode('utf-8')
assert sha(raw)==SHA,'Payload fingerprint mismatch'
changes=json.loads(raw)
assert len(changes)==20,'Unexpected change count'
pending={}
for name,change in changes.items():
    path=Path(name)
    assert not path.is_absolute() and '..' not in path.parts,'Invalid path'
    assert name.startswith(('web/src/','web/tests/','docs/')) or name=='tools/check-outpost-deployment.mjs','Unexpected path'
    assert not path.is_symlink(),'Refusing symlink'
    source=path.read_text() if path.exists() else None
    if source is not None and sha(source)==change['after']: continue
    if change['before'] is None:
        assert source is None,f'{name}: new path already exists'
        result=change['content']
    else:
        assert source is not None and sha(source)==change['before'],f'{name}: baseline changed; refusing overwrite'
        result=source
        previous=len(source)+1
        for start,end,replacement in change['edits']:
            assert 0<=start<=end<previous,'Invalid edit order'
            result=result[:start]+replacement+result[end:]
            previous=start
    assert sha(result)==change['after'],f'{name}: differs from tested source'
    pending[path]=result
for path,result in pending.items():
    path.parent.mkdir(parents=True,exist_ok=True)
    path.write_text(result)
subprocess.run(['git','add','--',*changes],check=True)
print(f'All reviewed fingerprints match. Integrated {len(pending)} files and staged only the 20 intended release paths.')
