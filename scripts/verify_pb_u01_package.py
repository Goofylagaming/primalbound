"""PB-U01: verify a completed private Windows package, not a public release.

This gate is deliberately read-only and fails closed. It complements the
full Godot verifier with archive integrity and exact-commit checks; a human
still has to test actual Web login, saves and updater rollback on Windows.
"""
from __future__ import annotations

import argparse
import hashlib
import json
import re
import subprocess
import sys
import zipfile
from pathlib import Path

REQUIRED_FILES = frozenset({
    "PrimalboundWorld.exe", "PrimalboundLauncher.exe", "README.txt",
    "PLAYTEST.txt", "BUILD_COMMIT.txt", "SHA256SUMS.txt",
    "TEST_RESULTS.txt", "THIRD_PARTY_NOTICES.txt",
    "ASSET_CREDITS.txt", "KAYKIT_LICENSE.txt",
    "QUATERNIUS_LICENSE.txt", "KAYKIT_DUNGEON_LICENSE.txt",
})
SHA_LINE = re.compile(r"^([0-9a-f]{64})  ([A-Za-z0-9_.-]+)$")
COMMIT = re.compile(r"^[0-9a-f]{40}$")
MAX_ARCHIVE_UNCOMPRESSED_BYTES = 1024 * 1024 * 1024
MANUAL_GATES = [
    "Windows installed UI: actual WebView2 rendering, Back/Reload and return without Web progress loss",
    "Existing Web account login/logout/restore in isolated WebView2 profile; Steam OAuth callback if supported",
    "Existing World profile save/load/recovery and installed previous-version comparison using player-approved backups",
    "Offline Web fallback with World playable; missing WebView2 runtime fallback",
    "Opt-in updater: decline current version, verified update with rollback, launcher replacement and restart",
]


class GateFailure(Exception):
    """A private build is not eligible for release yet."""


def sha256(data: bytes) -> str:
    return hashlib.sha256(data).hexdigest()


def verify_zip(path: Path, expected_commit: str) -> dict:
    if not COMMIT.fullmatch(expected_commit):
        raise GateFailure("Expected commit must be a full lowercase Git SHA.")
    if not path.is_file():
        raise GateFailure("Missing packaged Windows ZIP.")
    try:
        with zipfile.ZipFile(path) as z:
            members = z.infolist()
            names = [m.filename for m in members]
            if len(names) != len(REQUIRED_FILES) or set(names) != REQUIRED_FILES:
                raise GateFailure("ZIP must contain the exact flat World distribution files, once each.")
            if any(m.is_dir() or m.filename != Path(m.filename).name or
                   "\\" in m.filename or ".." in m.filename or
                   (m.external_attr >> 16) & 0o170000 == 0o120000
                   for m in members):
                raise GateFailure("Unexpected archive path, directory or symlink.")
            total_bytes = sum(m.file_size for m in members)
            if total_bytes <= 1_000_000 or total_bytes > MAX_ARCHIVE_UNCOMPRESSED_BYTES:
                raise GateFailure("Unexpected total uncompressed archive size.")
            if any(m.file_size > MAX_ARCHIVE_UNCOMPRESSED_BYTES for m in members):
                raise GateFailure("Excessive member size.")
            values = {name: z.read(name) for name in names}
    except (OSError, zipfile.BadZipFile, RuntimeError, EOFError) as exc:
        raise GateFailure(f"Cannot read completed ZIP: {exc}") from exc

    if values["BUILD_COMMIT.txt"].decode("utf-8").strip() != expected_commit:
        raise GateFailure("ZIP build commit does not match the tested source commit.")
    if any(len(values[name]) < minimum or values[name][:2] != b"MZ"
           for name, minimum in [
               ("PrimalboundWorld.exe", 1_000_001),
               ("PrimalboundLauncher.exe", 4_096),
           ]):
        raise GateFailure("ZIP executable signatures or sizes are invalid.")

    parsed_hashes: dict[str, str] = {}
    for line in values["SHA256SUMS.txt"].decode("utf-8").splitlines():
        match = SHA_LINE.fullmatch(line)
        if not match or match.group(2) in parsed_hashes:
            raise GateFailure("Invalid or duplicate SHA256SUMS entry.")
        parsed_hashes[match.group(2)] = match.group(1)
    expected_hash_names = {"PrimalboundWorld.exe", "PrimalboundLauncher.exe"}
    if set(parsed_hashes) != expected_hash_names:
        raise GateFailure("SHA256SUMS must list both executable files, and nothing else.")
    for name in expected_hash_names:
        if sha256(values[name]) != parsed_hashes[name]:
            raise GateFailure(f"Packaged {name} hash differs from SHA256SUMS.")

    readme = values["README.txt"].decode("utf-8")
    if "PRIMALBOUND WORLD M36.7" not in readme or "PB-U01 Windows launcher preview" not in readme:
        raise GateFailure("Packaged README must include the exact World and unified-menu patch notes.")
    result_text = values["TEST_RESULTS.txt"].decode("utf-8")
    result_lines = result_text.splitlines()
    # Check the exact release-status header, not arbitrary gameplay results.
    # Valid summaries describe "pending" crafting, recovery or expedition jobs.
    if result_lines[:2] != [
        f"Commit {expected_commit}",
        "Source and packaged Windows verification passed.",
    ]:
        raise GateFailure("Packaged test results must have the exact completed release header.")
    if any(line.startswith(("FAIL:", "SCRIPT ERROR:")) for line in result_lines[2:]):
        raise GateFailure("Packaged test results contain a failed test.")
    return {
        "commit": expected_commit,
        "archive_sha256": sha256(path.read_bytes()),
        "world_sha256": parsed_hashes["PrimalboundWorld.exe"],
        "launcher_sha256": parsed_hashes["PrimalboundLauncher.exe"],
        "uncompressed_bytes": total_bytes,
        "file_count": len(names),
    }


def verify_reports(report_dir: Path, commit: str, archive: dict) -> dict:
    try:
        manifest = json.loads((report_dir / "M36-7-manifest.json").read_text("utf-8"))
        source = json.loads((report_dir / "source" / "verification.json").read_text("utf-8"))
        windows = json.loads((report_dir / "windows" / "verification.json").read_text("utf-8"))
    except (OSError, ValueError) as exc:
        raise GateFailure(f"Missing or invalid exact-commit verification report: {exc}") from exc
    if any(item.get("commit") != commit for item in (source, windows, manifest)):
        raise GateFailure("Source, Windows and package manifest must reference the exact same commit.")
    if source.get("packaged") is not False or windows.get("packaged") is not True:
        raise GateFailure("Source and packaged Windows verification types do not match.")
    if source.get("baseline") != windows.get("baseline") or \
            source.get("baseline") != manifest.get("baseline"):
        raise GateFailure("Version ancestors differ between test reports.")
    modes = source.get("modes")
    if not isinstance(modes, list) or not modes or modes != windows.get("modes"):
        raise GateFailure("Source and packaged Windows suite lists do not match.")
    if (manifest.get("source_suites") != len(modes) or
            manifest.get("windows_suites") != len(modes)):
        raise GateFailure("Full inherited source and packaged suites did not both pass.")
    if manifest.get("exe_sha256") != archive["world_sha256"] or \
            manifest.get("launcher_sha256") != archive["launcher_sha256"] or \
            windows.get("executable_sha256") != archive["world_sha256"]:
        raise GateFailure("Packaged executable hashes disagree with the test manifests.")
    if manifest.get("godot") != "4.7.2.stable":
        raise GateFailure("Unexpected Godot export version.")
    if manifest.get("artifacts", {}).get("PrimalboundWorld-Windows-M36-7.zip") != archive["archive_sha256"]:
        raise GateFailure("Full archive SHA-256 differs from the exact-commit package manifest.")
    return {"source_suites": len(modes), "windows_suites": len(modes),
            "baseline": manifest["baseline"], "godot": manifest["godot"]}


def verify_world_fixture(path: Path) -> None:
    try:
        content = path.read_text(encoding="ascii")
    except OSError as exc:
        raise GateFailure(f"Missing isolated World launch proof: {exc}") from exc
    if content != "PB-U01 fixture invoked with --play; no save files opened\n":
        raise GateFailure("Disposable World process did not receive the expected --play command.")


def main() -> int:
    parser = argparse.ArgumentParser()
    parser.add_argument("--zip", type=Path, required=True)
    parser.add_argument("--reports", type=Path, required=True)
    parser.add_argument("--world-fixture-marker", type=Path, required=True)
    parser.add_argument("--output", type=Path, required=True)
    parser.add_argument("--expected-commit", default="")
    args = parser.parse_args()
    commit = args.expected_commit or subprocess.check_output(
        ["git", "rev-parse", "HEAD"], text=True
    ).strip()
    try:
        verify_world_fixture(args.world_fixture_marker)
        archive = verify_zip(args.zip, commit)
        suites = verify_reports(args.reports, commit, archive)
    except GateFailure as exc:
        print(f"PB-U01 PRIVATE RELEASE GATE FAIL: {exc}", file=sys.stderr)
        return 1
    evidence = {
        "release": "PB-U01 / World M36.7",
        "status": "HOLD_FOR_MANUAL_WINDOWS_QA",
        "automated": {
            "isolated_native_menu_and_world_handoff": "passed",
            "exact_file_allowlist_and_sha256": "passed",
            "packaged_godot_source_and_windows_suites": "passed",
        },
        "commit": commit,
        "archive": archive,
        "verification": suites,
        "human_acceptance_remaining": MANUAL_GATES,
        "public_release_authorized": False,
        "player_save_or_account_data_used": False,
    }
    args.output.parent.mkdir(parents=True, exist_ok=True)
    args.output.write_text(json.dumps(evidence, indent=2) + "\n", encoding="utf-8")
    print(
        "PB-U01 AUTOMATED GATE PASS: native menu + disposable World handoff, "
        f"exact ZIP, {suites['source_suites']} source and "
        f"{suites['windows_suites']} Windows suites. "
        "HOLD for real Windows login/save/update acceptance."
    )
    return 0


if __name__ == "__main__":
    sys.exit(main())
