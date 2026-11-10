#!/usr/bin/env python3
"""Run SC01 in a disposable Godot project without any World save/cloud autoloads."""
import argparse
import pathlib
import shutil
import subprocess
import tempfile

ROOT = pathlib.Path(__file__).resolve().parents[1]
PROJECT = '''config_version=5
[application]
config/name="Primalbound SC01 Isolated Test"
config/use_custom_user_dir=true
[display]
window/size/viewport_width=1280
window/size/viewport_height=720
[rendering]
renderer/rendering_method="gl_compatibility"
'''


def run(godot: str) -> None:
    executable = shutil.which(godot) or str(pathlib.Path(godot).resolve())
    if not pathlib.Path(executable).is_file():
        raise SystemExit(f"Godot executable not found: {godot}. Native tests were NOT run.")
    with tempfile.TemporaryDirectory(prefix="pb-sc01-") as directory:
        root = pathlib.Path(directory)
        project = PROJECT.replace('[display]', f'config/custom_user_dir_name="{root.name}"\n[display]')
        (root / "project.godot").write_text(project, encoding="utf-8")
        for relative in ["scripts/shared_core/catalog.gd", "scripts/shared_core/catalog_payload.gd",
                         "scripts/shared_core/launcher_entry.gd", "tests/shared_core_smoke.gd"]:
            target = root / relative
            target.parent.mkdir(parents=True, exist_ok=True)
            shutil.copyfile(ROOT / relative, target)
        result = subprocess.run([executable, "--headless", "--path", str(root), "--script",
                                 "res://tests/shared_core_smoke.gd"], capture_output=True,
                                text=True, timeout=90, check=False)
        print(result.stdout, end="")
        print(result.stderr, end="")
        if result.returncode or "SC01_NATIVE checks=20 failures=0" not in result.stdout:
            raise SystemExit("SC01 native smoke failed or did not produce the completion marker.")
        if "SCRIPT ERROR" in result.stderr or "Parse Error" in result.stderr:
            raise SystemExit("SC01 native smoke reported a GDScript error.")


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--godot", required=True, help="Pinned World Godot executable")
    run(parser.parse_args().godot)
