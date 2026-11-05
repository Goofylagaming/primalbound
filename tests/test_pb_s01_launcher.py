"""Exercise the compiled World menu against an isolated recording game executable."""
import ctypes
import os
from pathlib import Path
import shutil
import subprocess
import tempfile
import time
import unittest
from ctypes import wintypes

ROOT = Path(__file__).resolve().parents[1]


def wait_for(probe):
    deadline = time.monotonic() + 15
    while time.monotonic() < deadline:
        value = probe()
        if value:
            return value
        time.sleep(0.05)
    raise AssertionError("Timed out waiting for launcher transition")


class WorldLauncherTest(unittest.TestCase):
    def test_menu(self):
        ui = ctypes.WinDLL("user32", use_last_error=True)
        ui.FindWindowW.argtypes = [wintypes.LPCWSTR, wintypes.LPCWSTR]
        ui.FindWindowW.restype = wintypes.HWND
        ui.FindWindowExW.argtypes = [wintypes.HWND, wintypes.HWND, wintypes.LPCWSTR, wintypes.LPCWSTR]
        ui.FindWindowExW.restype = wintypes.HWND
        ui.PostMessageW.argtypes = [wintypes.HWND, wintypes.UINT, wintypes.WPARAM, wintypes.LPARAM]
        ui.IsWindowVisible.argtypes = [wintypes.HWND]
        with tempfile.TemporaryDirectory(prefix="World menu ") as tmp:
            folder = Path(tmp)
            launcher = folder / "PrimalboundLauncher.exe"
            shutil.copy2(ROOT / "build" / launcher.name, launcher)
            shutil.copy2(ROOT / "build" / "launcher_fixture.exe", folder / "PrimalboundWorld.exe")
            receipt = folder / "arguments.txt"
            for action, expected in (("Play World", "-- --play"), ("Play Current Version", "-- --play"),
                                     ("Check for Updates", "-- --launcher"), ("Exit", None)):
                with self.subTest(action=action):
                    process = subprocess.Popen([launcher], cwd=ROOT)
                    try:
                        window = wait_for(lambda: ui.FindWindowW("PrimalboundWorldLauncher", "Primalbound World"))
                        buttons = {name: ui.FindWindowExW(window, None, "BUTTON", name) for name in
                                   ("Play World", "Check for Updates", "Play Current Version", "Patch Notes", "Exit")}
                        self.assertTrue(all(buttons.values()))
                        self.assertTrue(ui.PostMessageW(buttons[action], 0x00F5, 0, 0))
                        if expected:
                            wait_for(lambda: receipt.exists() and receipt.read_text() == expected)
                        if expected == "-- --play":
                            wait_for(lambda: ui.IsWindowVisible(window))
                            self.assertIsNone(process.poll())
                            ui.PostMessageW(buttons["Exit"], 0x00F5, 0, 0)
                        self.assertEqual(process.wait(timeout=10), 0)
                        if expected:
                            receipt.unlink()
                        else:
                            self.assertFalse(receipt.exists())
                    finally:
                        if process.poll() is None:
                            process.kill()
                            process.wait()


if __name__ == "__main__":
    unittest.main()
