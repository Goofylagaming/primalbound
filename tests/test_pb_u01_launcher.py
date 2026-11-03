"""PB-U01 source-contract regressions, complemented by Windows native build/packaged checks."""
from pathlib import Path
import unittest

ROOT = Path(__file__).resolve().parents[1]
NATIVE = (ROOT / "launcher" / "primalbound_launcher.cpp").read_text(encoding="utf-8")
UPDATER = (ROOT / "scripts" / "launcher" / "update_catalog.gd").read_text(encoding="utf-8")
BOOTSTRAP = (ROOT / "scripts" / "bootstrap.gd").read_text(encoding="utf-8")


class UnifiedLauncherContract(unittest.TestCase):
    def test_game_modes_and_return_to_menu(self):
        for marker in ("PLAY IDLE RPG", "ENTER WORLD", "BACK TO MENU",
                       "PrimalboundWorld.exe", "StartWorld()", "ReturnToMenu()",
                       "kWorldReturned", 'L"--play"'):
            with self.subTest(marker=marker):
                self.assertIn(marker, NATIVE)

    def test_embedded_https_game_and_persistent_profile(self):
        self.assertIn('L"https://primalbound-cloud-preview.onrender.com/"', NATIVE)
        self.assertIn("CreateCoreWebView2EnvironmentWithOptions(", NATIVE)
        self.assertIn("CreateCoreWebView2Controller(", NATIVE)
        self.assertIn("PrimalboundWebView2", NATIVE)
        self.assertIn("GetAvailableCoreWebView2BrowserVersionString(", NATIVE)
        self.assertNotIn("AddHostObjectToScript(", NATIVE)

    def test_no_local_world_save_or_cloud_migration(self):
        # Local profile storage and the M36 World save schema remain untouched.
        self.assertNotIn("user://m36_progress", NATIVE)
        self.assertNotIn("m36_profiles.json", NATIVE)
        self.assertNotIn("world-save", NATIVE)
        self.assertNotIn("SESSION_COOKIE", NATIVE)

    def test_safe_existing_updater_handoff(self):
        self.assertIn('StartWorldProcess(L"--launcher", process)', NATIVE)
        self.assertIn("DestroyWindow(app.window)", NATIVE)
        self.assertIn("PrimalboundLauncher.exe", UPDATER)
        self.assertIn("PrimalboundWorld.exe", UPDATER)
        self.assertIn("validate_zip(", UPDATER)
        self.assertIn('OS.get_cmdline_user_args().has("--play")', BOOTSTRAP)

    def test_safe_web_navigation_and_resume(self):
        for marker in ("IsTrustedWebUrl", "SafeHttpsHost", "add_NavigationStarting(",
                       "add_NewWindowRequested(", "add_NavigationCompleted(",
                       "get_IsUserInitiated(", "COREWEBVIEW2_WEB_ERROR_STATUS_OPERATION_CANCELED",
                       "webHasNavigated", "primalboundgame.com.evil.test", "primalbound-cloud-preview.onrender.com.evil.test",
                       "file:///C:/secrets.txt"):
            with self.subTest(marker=marker):
                self.assertIn(marker, NATIVE)
        show = NATIVE.split("void ShowWeb()", 1)[1].split("void StartWorld()", 1)[0]
        self.assertIn("if (!app.webHasNavigated)", show)
        self.assertNotIn("app.webview->Navigate(kWebGameUrl);", show)
        self.assertIn("GetExitCodeProcess(handle, &exitCode)", NATIVE)

    def test_missing_webview2_runtime_has_safe_recovery_controls(self):
        self.assertIn("GET WEBVIEW2 RUNTIME", NATIVE)
        self.assertIn("developer.microsoft.com/en-us/microsoft-edge/webview2/", NATIVE)
        self.assertIn("ID_WEBVIEW_RUNTIME: OpenExternal(kWebView2RuntimeUrl)", NATIVE)
        self.assertIn("app.webError && app.webRuntimeMissing", NATIVE)
        self.assertIn("app.mode == Mode::Web && !app.webError", NATIVE)
        self.assertIn("if (!IsWindowVisible(app.runtimeSetup)) return false;", NATIVE)
        self.assertIn("if (IsWindowVisible(app.runtimeSetup)) return false;", NATIVE)

    def test_updater_returns_to_unified_menu_after_success(self):
        self.assertIn('updatedOnLaunch', NATIVE)
        self.assertIn('L"--updated"', NATIVE)
        self.assertIn("Update installed. Choose a game mode to continue.", NATIVE)
        self.assertIn("PrimalboundLauncher.exe') -ArgumentList '--updated'", UPDATER)
        self.assertNotIn("PrimalboundWorld.exe') -ArgumentList '--play','--updated'", UPDATER)
        self.assertIn("PrimalboundWorld.exe') -ArgumentList '--launcher','--update-failed'", UPDATER)

    def test_release_notes_and_runtime_fallback(self):
        self.assertIn("primalbound-downloads/releases/latest", NATIVE)
        self.assertIn("OPEN IN BROWSER", NATIVE)
        self.assertIn("--pb-u01-selfcheck", NATIVE)


if __name__ == "__main__":
    unittest.main()
