"""Apply only the Equipment Sets changes reviewed against the live Skills baseline.
Checks every input and output hash; never touches saves or service configuration.
"""
from pathlib import Path
import hashlib
import json
data=json.loads(Path('tools/equipment-integration.json').read_text())
changes=data['changes']
new_files=data['new_files']
def digest(text):return hashlib.sha256(text.encode()).hexdigest()
for name,expected in new_files.items():
 assert digest(Path(name).read_text())==expected,f"New file differs from reviewed source: {name}"
if all(digest(Path(name).read_text())==spec['after'] for name,spec in changes.items()):
 print('Already integrated; reviewed output hashes match.');raise SystemExit(0)
outputs={}
for name,spec in changes.items():
 source=Path(name).read_text()
 assert digest(source)==spec['before'],f"Baseline changed; refusing to overwrite {name}"
 for start,end,replacement in spec['edits']:
  source=source[:start]+replacement+source[end:]
 assert digest(source)==spec['after'],f"Output differs from tested source: {name}"
 outputs[name]=source
for name,content in outputs.items():Path(name).write_text(content)
print('All Equipment Sets source changes match reviewed hashes. Run full tests before commit.')
