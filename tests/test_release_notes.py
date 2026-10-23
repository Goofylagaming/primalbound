import unittest
import importlib.util
from pathlib import Path
spec = importlib.util.spec_from_file_location('publish_windows', Path(__file__).resolve().parents[1] / 'scripts' / 'publish_windows.py')
publisher = importlib.util.module_from_spec(spec)
spec.loader.exec_module(publisher)
release_notes = publisher.release_notes

class ReleaseNotes(unittest.TestCase):
    def test_all_current_changes_without_roadmap_or_previous_milestone(self):
        current = [f'- Current change {i}' for i in range(8)]
        readme = '# Primalbound World M18 — Workshop Orders\n\n' + '\n'.join(current) + '\n- M19 is queued next.\n\n---\n# Primalbound World M17\n- Old change\n'
        self.assertEqual(release_notes(readme,18).strip().splitlines(),current)
    def test_wrong_or_empty_milestone_notes_block_publication(self):
        for text in ['# Primalbound World M17\n- Old changes', '# Primalbound World M18\n- M19 is planned']:
            with self.assertRaises(AssertionError):release_notes(text,18)

if __name__ == '__main__':unittest.main()

