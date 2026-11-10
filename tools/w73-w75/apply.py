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
layout_diagnostic="""catch(error){results.push({browser:label,test:name,ok:false,error:String(error)});
 const layout=await page.locator('.discovery-board').evaluate(e=>{const box=e.getBoundingClientRect();return {panel:{left:box.left,right:box.right,width:e.clientWidth,scroll:e.scrollWidth},nodes:[...e.querySelectorAll('*')].map(n=>{const r=n.getBoundingClientRect(),s=getComputedStyle(n);return {tag:n.tagName,label:(n.textContent||'').slice(0,90),left:r.left,right:r.right,width:n.clientWidth,scroll:n.scrollWidth,display:s.display,whiteSpace:s.whiteSpace,minWidth:s.minWidth,boxSizing:s.boxSizing};}).filter(n=>n.right>box.right+1||n.left<box.left-1||n.scroll>n.width+1)}}).catch(()=>null);
 fs.writeFileSync(new URL(label+'-'+name+'-layout.json',out),JSON.stringify(layout,null,2));"""
corrections={
 'web/src/discoveryBoard.css':('3eb35b5abc0ae05f81e7fa1641f37a6e9cf5f0fe329fd9eae79253dba362736b',[
  ('cursor:pointer;margin:4px}','cursor:pointer;margin:4px 0;min-width:0;overflow-wrap:anywhere}'),
  ('.discovery-board select{display:block;','.discovery-board select{display:block;box-sizing:border-box;color-scheme:dark;'),
  ('.discovery-board nav button{flex:1 1 40%}','.discovery-board nav{display:grid;grid-template-columns:minmax(0,1fr)}.discovery-board nav button{width:100%}')]),
 'web/src/DiscoveryBoard.jsx':('6b625110d7cab42bf73d8781702816f5a7cabfd16f298f0e0b6977f318cd6390',[
  ('<option value={-1}>No relic clue — discovery and season credit only</option>','<option value={-1}>No relic clue</option>'),
  ('</select></label>\n    <button type="button" disabled={waiting||!fresh','</select></label><p>Without a relic chain, full extraction still earns discovery and eligible season credit.</p>\n    <button type="button" disabled={waiting||!fresh')]),
 'web/scripts/w73-w75-browser-acceptance.mjs':('c3c4754a3279d049b54c2fba0606113311b0902b114c9bc1c4e35f2c18ce5de4',[
  ("'Panel content overflow');const box=","'Panel content overflow in '+name);const box="),
  ('catch(error){results.push({browser:label,test:name,ok:false,error:String(error)});',layout_diagnostic)]),
 'web/update-notes.json':('36aeec63d205835ba9f8939081cacf0a29cb343a8f0335dfc9d3ff1739c84c26',[
  ('2e40b5ccbb9fe9ce81e7d8ad3c96083eb1cf087f4ba41d768f1899d9816c4dd3','0a0c4054b16a7a5774c329168e0135733102e72e379a78689f3b1f24b721a5d1')])}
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
    if str(rel) in corrections:
        expected,replacements=corrections[str(rel)]
        for old,new in replacements:
            assert text.count(old)==1,f'Unexpected mobile correction base: {rel}'
            text=text.replace(old,new)
        data=text.encode('utf-8')
        assert hashlib.sha256(data).hexdigest()==expected,f'Mobile correction mismatch: {rel}'
    pending.append((path,data))
assert set(corrections)<=seen
for path,data in pending:
    path.parent.mkdir(parents=True,exist_ok=True);path.write_bytes(data)
print(f'Applied {len(pending)} hash-checked files with four exact mobile-layout/verification corrections to the private candidate.')
