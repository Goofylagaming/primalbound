"""Regression tests for the read-only PB-U01 private release gate."""
from __future__ import annotations

import hashlib
import json
import sys
import tempfile
import unittest
import warnings
import zipfile
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / "scripts"))
from verify_pb_u01_package import (  # noqa: E402
    GateFailure, REQUIRED_FILES, verify_zip, verify_reports, verify_world_fixture,
)

COMMIT = "a" * 40
BASE = "b" * 40
GOOD_MARKER = "PB-U01 fixture invoked with --play; no save files opened\n"


def fake_files() -> dict[str, bytes]:
    files = {name: f"Fixture: {name}".encode() for name in REQUIRED_FILES}
    files["PrimalboundWorld.exe"] = b"MZ" + b"W" * 1_000_010
    files["PrimalboundLauncher.exe"] = b"MZ" + b"L" * 5_000
    files["BUILD_COMMIT.txt"] = (COMMIT + "\n").encode()
    files["README.txt"] = (
        b"PRIMALBOUND WORLD M36.7\nPB-U01 Windows launcher preview\n"
    )
    files["TEST_RESULTS.txt"] = (
        f"Commit {COMMIT}\nSource and packaged Windows verification passed.\n"
    ).encode()
    sums = [f"{hashlib.sha256(files[n]).hexdigest()}  {n}"
            for n in ("PrimalboundWorld.exe", "PrimalboundLauncher.exe")]
    files["SHA256SUMS.txt"] = ("\n".join(sums) + "\n").encode()
    return files


def make_zip(path: Path, files: dict[str, bytes], duplicate: bool = False) -> None:
    with zipfile.ZipFile(path, "w", compression=zipfile.ZIP_DEFLATED) as z:
        for name, content in files.items():
            z.writestr(name, content)
        if duplicate:
            with warnings.catch_warnings():
                warnings.simplefilter("ignore", UserWarning)
                z.writestr("README.txt", b"forged")


def make_reports(directory: Path, archive: dict) -> None:
    (directory / "source").mkdir(parents=True)
    (directory / "windows").mkdir(parents=True)
    modes = ["m36-7-exit", "m36-7-ui", "launcher-test"]
    source = {"commit": COMMIT, "baseline": BASE, "modes": modes, "packaged": False}
    windows = dict(source, packaged=True, executable_sha256=archive["world_sha256"])
    manifest = {
        "commit": COMMIT, "baseline": BASE,
        "source_suites": 3, "windows_suites": 3, "godot": "4.7.2.stable",
        "exe_sha256": archive["world_sha256"],
        "launcher_sha256": archive["launcher_sha256"],
        "artifacts": {"PrimalboundWorld-Windows-M36-7.zip": archive["archive_sha256"]},
    }
    for name, value in (
        ("source/verification.json", source),
        ("windows/verification.json", windows),
        ("M36-7-manifest.json", manifest),
    ):
        (directory / name).write_text(json.dumps(value), encoding="utf-8")


class PackageGateTests(unittest.TestCase):
    def setUp(self):
        self.temp = tempfile.TemporaryDirectory()
        self.addCleanup(self.temp.cleanup)
        self.path = Path(self.temp.name) / "candidate.zip"
        self.files = fake_files()
        make_zip(self.path, self.files)

    def test_complete_private_zip_and_reports(self):
        details = verify_zip(self.path, COMMIT)
        self.assertEqual(details["file_count"], len(REQUIRED_FILES))
        self.assertEqual(details["commit"], COMMIT)
        reports = Path(self.temp.name) / "reports"
        make_reports(reports, details)
        self.assertEqual(verify_reports(reports, COMMIT, details)["windows_suites"], 3)

    def test_commit_replacement_is_rejected(self):
        with self.assertRaisesRegex(GateFailure, "commit"):
            verify_zip(self.path, "c" * 40)

    def test_hash_tampering_is_rejected(self):
        modified = dict(self.files, **{"PrimalboundLauncher.exe": b"MZ" + b"X" * 5000})
        make_zip(self.path, modified)
        with self.assertRaisesRegex(GateFailure, "hash"):
            verify_zip(self.path, COMMIT)

    def test_filename_injection_is_rejected(self):
        modified = dict(self.files)
        modified["unexpected/world.sav"] = b"private"
        make_zip(self.path, modified)
        with self.assertRaisesRegex(GateFailure, "exact flat"):
            verify_zip(self.path, COMMIT)

    def test_duplicate_archive_member_is_rejected(self):
        make_zip(self.path, self.files, duplicate=True)
        with self.assertRaisesRegex(GateFailure, "exact flat"):
            verify_zip(self.path, COMMIT)

    def test_pending_results_are_rejected(self):
        modified = dict(self.files)
        modified["TEST_RESULTS.txt"] = b"Windows verification pending"
        make_zip(self.path, modified)
        with self.assertRaisesRegex(GateFailure, "test results"):
            verify_zip(self.path, COMMIT)

    def test_valid_summary_mentions_pending_gameplay_without_rejecting_release(self):
        modified = dict(self.files)
        modified["TEST_RESULTS.txt"] = (
            f"Commit {COMMIT}\n"
            "Source and packaged Windows verification passed.\n"
            "[Primalbound World] PASS: pending crafting jobs retained after save\n"
        ).encode()
        make_zip(self.path, modified)
        self.assertEqual(verify_zip(self.path, COMMIT)["commit"], COMMIT)

    def test_incomplete_release_header_is_rejected_even_with_pass_phrase_later(self):
        modified = dict(self.files)
        modified["TEST_RESULTS.txt"] = (
            f"Commit {COMMIT}\n"
            "Source verification passed; packaged Windows verification pending.\n"
            "Source and packaged Windows verification passed.\n"
        ).encode()
        make_zip(self.path, modified)
        with self.assertRaisesRegex(GateFailure, "exact completed"):
            verify_zip(self.path, COMMIT)

    def test_failed_summary_is_rejected(self):
        modified = dict(self.files)
        modified["TEST_RESULTS.txt"] = (
            f"Commit {COMMIT}\n"
            "Source and packaged Windows verification passed.\n"
            "FAIL: save regression detected\n"
        ).encode()
        make_zip(self.path, modified)
        with self.assertRaisesRegex(GateFailure, "failed test"):
            verify_zip(self.path, COMMIT)

    def test_report_tampering_is_rejected(self):
        archive = verify_zip(self.path, COMMIT)
        reports = Path(self.temp.name) / "reports"
        make_reports(reports, archive)
        data = json.loads((reports / "M36-7-manifest.json").read_text("utf-8"))
        data["windows_suites"] = 0
        (reports / "M36-7-manifest.json").write_text(json.dumps(data), "utf-8")
        with self.assertRaisesRegex(GateFailure, "suites"):
            verify_reports(reports, COMMIT, archive)

    def test_whole_zip_hash_mismatch_is_rejected(self):
        archive = verify_zip(self.path, COMMIT)
        reports = Path(self.temp.name) / "reports"
        make_reports(reports, archive)
        manifest_path = reports / "M36-7-manifest.json"
        manifest = json.loads(manifest_path.read_text("utf-8"))
        manifest["artifacts"]["PrimalboundWorld-Windows-M36-7.zip"] = "f" * 64
        manifest_path.write_text(json.dumps(manifest), encoding="utf-8")
        with self.assertRaisesRegex(GateFailure, "Full archive SHA-256"):
            verify_reports(reports, COMMIT, archive)

    def test_isolated_world_handoff_required(self):
        marker = Path(self.temp.name) / "world-args.txt"
        with self.assertRaises(GateFailure):
            verify_world_fixture(marker)
        marker.write_text("unexpected arguments", encoding="ascii")
        with self.assertRaisesRegex(GateFailure, "expected"):
            verify_world_fixture(marker)
        marker.write_text(GOOD_MARKER, encoding="ascii")
        verify_world_fixture(marker)


if __name__ == "__main__":
    unittest.main()
