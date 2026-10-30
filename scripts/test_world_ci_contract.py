import tempfile
import unittest
from pathlib import Path
from world_ci_contract import world_ci_contract


class WorldCIContractTest(unittest.TestCase):
    def setUp(self):
        self.directory = tempfile.TemporaryDirectory(prefix='pb-world-ci-test-')
        self.root = Path(self.directory.name).resolve()
        assert self.root.parent == Path(tempfile.gettempdir()).resolve()
        (self.root / 'scripts').mkdir()

    def tearDown(self):
        self.directory.cleanup()

    def prepare(self, version, suffix):
        (self.root / 'project.godot').write_text(f'[application]\nconfig/version="{version}"\n', encoding='utf-8')
        for kind in ('verify', 'package'):
            (self.root / f'scripts/{kind}_{suffix}.py').write_text('', encoding='utf-8')

    def test_merged_36_7_selects_matching_suite_and_artifact(self):
        self.prepare('0.36.7', 'm36_7')
        (self.root / 'scripts/verify_m36_6.py').write_text('', encoding='utf-8')
        contract = world_ci_contract(self.root)
        self.assertEqual(contract['verifier'], 'scripts/verify_m36_7.py')
        self.assertEqual(contract['packager'], 'scripts/package_m36_7.py')
        self.assertEqual(contract['archive_path'], 'build/PrimalboundWorld-Windows-M36-7.zip')
        self.assertEqual(contract['verification_path'], 'build/PrimalboundWorld-M36-7-Verification.zip')
        self.assertEqual(contract['logs_path'], 'reports/m36-7/')

    def test_original_36_6_remains_supported(self):
        self.prepare('0.36.6', 'm36_6')
        self.assertEqual(world_ci_contract(self.root)['archive_name'], 'PrimalboundWorld-Windows-M36-6')

    def test_new_milestone_uses_no_zero_suffix(self):
        self.prepare('0.37.0', 'm37')
        self.assertEqual(world_ci_contract(self.root)['archive_path'], 'build/PrimalboundWorld-Windows-M37.zip')

    def test_missing_current_suite_never_falls_back_to_older_one(self):
        self.prepare('0.36.8', 'm36_7')
        with self.assertRaisesRegex(RuntimeError, 'requires scripts/verify_m36_8.py'):
            world_ci_contract(self.root)

    def test_missing_packager_is_rejected(self):
        self.prepare('0.36.7', 'm36_7')
        (self.root / 'scripts/package_m36_7.py').unlink()
        with self.assertRaisesRegex(RuntimeError, 'requires scripts/package_m36_7.py'):
            world_ci_contract(self.root)

    def test_invalid_or_ambiguous_project_version_is_rejected(self):
        for text in ('config/version="0.36.7-beta"', 'config/version="0.36.7"\nconfig/version="0.36.6"', 'config/version="../36.7"'):
            (self.root / 'project.godot').write_text(text, encoding='utf-8')
            with self.assertRaises(RuntimeError):
                world_ci_contract(self.root)


if __name__ == '__main__':
    unittest.main()
