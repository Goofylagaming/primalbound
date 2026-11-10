"""Offline regressions for the exported-game test launch and result accounting."""
import importlib.util
from pathlib import Path
import subprocess
import tempfile
import unittest
from unittest.mock import patch

MODULE = Path(__file__).resolve().parents[1] / "tools" / "shared_world_verify.py"
spec = importlib.util.spec_from_file_location("shared_world_verify", MODULE)
verify = importlib.util.module_from_spec(spec)
spec.loader.exec_module(verify)


class SharedWorldVerifierTests(unittest.TestCase):
    def command(self, mode="integration", **options):
        return verify.command_for(Path("game.exe"), Path("project with spaces"), mode, **options)

    def test_release_has_no_engine_scene_or_script_override(self):
        for mode in verify.MODES:
            command = self.command(mode, packaged=True)
            self.assertNotIn("--path", command)
            self.assertNotIn("--script", command)
            self.assertFalse(any(arg.startswith("res://") or arg.endswith((".tscn", ".gd")) for arg in command))
            self.assertEqual(command[command.index("--") + 1], verify.MODES[mode][0])

    def test_source_uses_same_allowlisted_entry(self):
        command = self.command(packaged=False)
        self.assertEqual(command[command.index("--path") + 1], "project with spaces")
        self.assertIn("--shared-world-integration", command)
        self.assertNotIn("res://tests/shared_world_integration.tscn", command)

    def test_reload_keeps_bootstrap_mode(self):
        command = self.command("profile-reload", packaged=True)
        self.assertEqual(command[-2:], ["--shared-world-integration", "--sc-reload"])

    def test_capture_runs_with_graphics(self):
        command = self.command(packaged=False, capture=True)
        self.assertNotIn("--headless", command)
        self.assertEqual(command[-1], "--sc-capture")

    def test_reload_is_not_misreported_as_capture(self):
        self.assertNotIn("--sc-capture", self.command("profile-reload", packaged=False, capture=True))

    def test_interface_is_separately_allowlisted(self):
        self.assertEqual(self.command("interface", packaged=True)[-1], "--shared-world-ui")

    def test_unknown_mode_is_rejected(self):
        with self.assertRaises(ValueError):
            self.command("../../save", packaged=True)

    def test_exact_integration_marker(self):
        self.assertEqual(verify.validate_result("integration", 0, "Godot\nSC02_WORLD PASS: 50 checks\n"), 50)

    def test_reload_marker(self):
        self.assertEqual(verify.validate_result("profile-reload", 0, "SC02_RELOAD PASS: 5 checks\r\n"), 5)

    def test_ui_marker(self):
        self.assertEqual(verify.validate_result("interface", 0, "SC02_UI PASS: 40 checks\n"), 40)

    def test_partial_zero_duplicate_and_missing_markers_are_rejected(self):
        for output in ["", "SC02_WORLD PASS:", "SC02_WORLD PASS: 0 checks", "SC02_WORLD PASS: 49 checks", "SC02_WORLD PASS: 50 checks\nSC02_WORLD PASS: 50 checks"]:
            with self.subTest(output=output), self.assertRaises(RuntimeError):
                verify.validate_result("integration", 0, output)

    def test_nonzero_exit_cannot_be_a_pass(self):
        with self.assertRaises(RuntimeError):
            verify.validate_result("integration", 1, "SC02_WORLD PASS: 50 checks")

    def test_engine_errors_override_success_marker(self):
        for error in ["ERROR:", "SCRIPT ERROR:", "Parse Error:", "FAIL:"]:
            with self.subTest(error=error), self.assertRaises(RuntimeError):
                verify.validate_result("integration", 0, "SC02_WORLD PASS: 50 checks\n" + error)

    def test_import_without_marker_still_rejects_errors(self):
        self.assertEqual(verify.validate_result("import", 0, "Imported"), 0)
        with self.assertRaises(RuntimeError):
            verify.validate_result("import", 0, "ERROR: import rejected")

    def test_isolated_environment_sets_all_profile_roots(self):
        with tempfile.TemporaryDirectory() as folder:
            profile = Path(folder) / "disposable"
            env = verify.isolated_environment(profile)
            for key in ["APPDATA", "LOCALAPPDATA", "XDG_DATA_HOME", "XDG_CONFIG_HOME", "PB_SHARED_WORLD_TEST_ROOT"]:
                self.assertEqual(env[key], str(profile.resolve()))
            self.assertTrue(profile.is_dir())

    def test_timeout_retains_partial_evidence_and_fails(self):
        with tempfile.TemporaryDirectory() as folder:
            report = Path(folder)
            error = subprocess.TimeoutExpired(["game.exe"], 420, output=b"partial", stderr=b"engine detail")
            with patch.object(verify.subprocess, "run", side_effect=error), self.assertRaises(RuntimeError):
                verify.run_step("integration", ["game.exe"], cwd=report, env={}, report=report)
            text = (report / "integration.log").read_text()
            self.assertIn("partialengine detail", text)
            self.assertIn("timed out", text)
            self.assertFalse((report / "verification.json").exists())

    def test_invalid_bytes_are_retained_safely(self):
        self.assertIn("detail", verify.as_text(b"\xffdetail"))
        self.assertEqual(verify.as_text(None), "")

    def test_tactics_has_a_separate_fixed_bootstrap_mode(self):
        command = self.command("tactics", packaged=True)
        self.assertEqual(command[-1], "--shared-world-tactics")
        self.assertNotIn("--pb-detailed-model-preview", command)

    def test_tactics_capture_uses_same_mode_without_headless(self):
        command = self.command("tactics", packaged=False, capture=True)
        self.assertEqual(command[-2:], ["--shared-world-tactics", "--sc-capture"])
        self.assertNotIn("--headless", command)

    def test_tactics_needs_its_own_complete_marker(self):
        self.assertEqual(verify.validate_result("tactics", 0, "SC06_TACTICS PASS: 150 checks\n"), 150)
        for output in ["SC02_WORLD PASS: 150 checks", "SC06_TACTICS PASS: 99 checks", "SC06_TACTICS PASS: 0 checks", "SC06_TACTICS PASS: 150 checks\nERROR: failure", "SC06_TACTICS PASS: 150 checks\nSC06_TACTICS PASS: 150 checks"]:
            with self.subTest(output=output), self.assertRaises(RuntimeError):
                verify.validate_result("tactics", 0, output)

    def test_stdout_stderr_order_is_preserved(self):
        with tempfile.TemporaryDirectory() as folder:
            report = Path(folder)
            result = subprocess.CompletedProcess(["game.exe"], 0, "SC06_TACTICS PASS: 150 checks\n", None)
            with patch.object(verify.subprocess, "run", return_value=result) as run:
                self.assertEqual(verify.run_step("tactics", ["game.exe"], cwd=report, env={}, report=report), 150)
                self.assertEqual(run.call_args.kwargs["stderr"], subprocess.STDOUT)


if __name__ == "__main__":
    unittest.main()
