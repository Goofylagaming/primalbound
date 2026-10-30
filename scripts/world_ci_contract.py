"""Select private CI verification and artifacts from the current project version."""
from __future__ import annotations
import argparse
import json
import re
from pathlib import Path


def world_ci_contract(root: Path) -> dict[str, str]:
    root = root.resolve()
    versions = re.findall(r'^config/version="(0\.(\d+)\.(\d+))"$', (root / 'project.godot').read_text(encoding='utf-8'), re.M)
    if len(versions) != 1:
        raise RuntimeError('Expected exactly one 0.<milestone>.<update> project version')
    version, milestone, update = versions[0]
    milestone, update = int(milestone), int(update)
    stem = f'm{milestone}' + (f'_{update}' if update else '')
    label = f'M{milestone}' + (f'-{update}' if update else '')
    result = {'version': version, 'verifier': f'scripts/verify_{stem}.py', 'packager': f'scripts/package_{stem}.py',
              'archive_name': f'PrimalboundWorld-Windows-{label}', 'archive_path': f'build/PrimalboundWorld-Windows-{label}.zip',
              'verification_name': f'PrimalboundWorld-{label}-Verification', 'verification_path': f'build/PrimalboundWorld-{label}-Verification.zip',
              'logs_name': f'PrimalboundWorld-{label}-Test-Logs', 'logs_path': f'reports/{label.lower()}/'}
    for key in ('verifier', 'packager'):
        path = (root / result[key]).resolve()
        if not path.is_relative_to(root) or not path.is_file():
            raise RuntimeError(f'Current version {version} requires {result[key]}; refusing an older verification suite')
    return result


def main() -> None:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--github-output', type=Path)
    args = parser.parse_args()
    contract = world_ci_contract(Path(__file__).resolve().parents[1])
    if args.github_output:
        with args.github_output.open('a', encoding='utf-8', newline='\n') as output:
            for key, value in contract.items():
                output.write(f'{key}={value}\n')
    print(json.dumps(contract, indent=2))


if __name__ == '__main__':
    main()
