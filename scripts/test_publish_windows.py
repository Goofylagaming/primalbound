import unittest
from publish_windows import milestone, version_key, release_notes, update_manifest, update_manifest

class PublisherTests(unittest.TestCase):
    def run_fixture(self, version='20-2', display='20.2'):
        return dict(head_branch=f'ai/primalbound-world-m{version}',path=f'.github/workflows/m{version}-ci.yml',name=f'Primalbound World M{display}',event='push',conclusion='success',status='completed',head_repository={'full_name':'Goofylagaming/primalbound'})
    def test_versions_sort_numerically(self):
        self.assertEqual(sorted(['21','20-2','20','20-10','20-1'],key=version_key),['20','20-1','20-2','20-10','21'])
    def test_old_and_point_release(self):
        self.assertEqual(milestone(self.run_fixture()),'20-2')
        self.assertEqual(milestone(self.run_fixture('20','20')),'20')
    def test_failed_forged_or_partial_runs_rejected(self):
        for field,value in [('conclusion','failure'),('status','in_progress'),('event','pull_request'),('name','Primalbound World M20'),('path','.github/workflows/m20-ci.yml'),('head_repository',{'full_name':'other/repo'}),('head_branch','ai/primalbound-world-m20-2-extra')]:
            run=self.run_fixture();run[field]=value
            self.assertIsNone(milestone(run))
    def test_update_manifest_is_stable_and_exact(self):
        data=update_manifest('20-3',400123,'a'*40,b'zip-bytes','m20-3-build-400123')
        self.assertEqual(data['channel'],'stable')
        self.assertEqual(data['version'],'20.3')
        self.assertEqual(data['build'],400123)
        self.assertEqual(data['commit'],'a'*40)
        self.assertEqual(data['size'],9)
        self.assertTrue(data['url'].endswith('/m20-3-build-400123/PrimalboundWorld-Windows.zip'))
        self.assertTrue(data['release_url'].endswith('/m20-3-build-400123'))
        self.assertEqual(len(data['sha256']),64)
    def test_exact_notes_only(self):
        text='# Primalbound World M20.2\n\n'+''.join(f'- Change {i}\n' for i in range(8))+'\n# Primalbound World M20.1\n- Old notes\n'
        self.assertEqual(len(release_notes(text,'20-2').strip().splitlines()),8)
        for wrong in ['20','20-1','20-20']:
            with self.assertRaises(AssertionError):release_notes(text,wrong)
        with self.assertRaises(AssertionError):release_notes('# Primalbound World M20.2\nNo bullets','20-2')

    def test_stable_update_manifest(self):
        run=self.run_fixture('20-3','20.3')
        run['head_sha']='0123456789abcdef0123456789abcdef01234567'
        manifest=update_manifest('20-3',40012345678,run,b'zip-bytes')
        self.assertEqual(manifest['channel'],'stable')
        self.assertEqual(manifest['version'],'20.3')
        self.assertEqual(manifest['build'],40012345678)
        self.assertEqual(manifest['commit'],run['head_sha'])
        self.assertTrue(manifest['url'].startswith('https://github.com/Goofylagaming/primalbound-downloads/releases/download/m20-3-build-40012345678/'))
        self.assertEqual(manifest['size'],len(b'zip-bytes'))
        self.assertEqual(len(manifest['sha256']),64)
        self.assertTrue(manifest['release_url'].endswith('/m20-3-build-40012345678'))

if __name__=='__main__':unittest.main()
