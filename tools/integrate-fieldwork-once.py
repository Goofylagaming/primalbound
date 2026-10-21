"""Apply the reviewed package only to its fingerprinted source files.
No credentials, account data, database files or service configuration are read.
All validation completes in memory before any source file is written.
"""
from pathlib import Path
import hashlib
import json

root = Path('.').resolve()
plan = json.loads((root / 'tools/fieldwork-integration.json').read_text())

def digest(data):
    return hashlib.sha256(data).hexdigest()

def path_for(name):
    path = (root / name).resolve()
    if root not in path.parents or not name.startswith(('web/src/', 'web/tests/')):
        raise ValueError('Unexpected integration path: ' + name)
    return path

for name, expected in plan['new_files'].items():
    if digest(path_for(name).read_bytes()) != expected:
        raise ValueError(name + ': new file differs from the reviewed package')

outputs = {}
for name, change in plan['changes'].items():
    path = path_for(name)
    data = path.read_bytes()
    actual = digest(data)
    if actual == change['after']:
        continue
    if actual != change['before']:
        raise ValueError(name + ': source changed; refusing to overwrite it')
    text = data.decode('utf-8')
    previous = len(text) + 1
    for start, end, replacement in change['edits']:
        if not 0 <= start <= end < previous:
            raise ValueError(name + ': overlapping or unordered edits')
        text = text[:start] + replacement + text[end:]
        previous = start
    result = text.encode('utf-8')
    if digest(result) != change['after']:
        raise ValueError(name + ': generated output differs from the tested package')
    outputs[path] = result

for path, data in outputs.items():
    path.write_bytes(data)
print('Reviewed fieldwork source fingerprints verified; integrated', len(outputs), 'files.')
