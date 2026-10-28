import unittest
import hashlib
import json
import base64
from contextlib import ExitStack
from unittest.mock import patch
from release_gate import desktop_candidate, cadence_reason, timestamp, verify_handoff
from publish_windows import milestone, version_key, release_notes, update_manifest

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

class ReleaseGateTests(unittest.TestCase):
    def plan(self):
        return dict(schema=1,last_public_release_at='2026-10-27T01:00:00Z',desktop=dict(
            status='ready',milestone='36-6',run_id=123,commit='a'*40,
            notes_sha256=hashlib.sha256(b'- Reviewed change\n\n').hexdigest(),
            handoff='Desktop owner verified batch in private PR',batch_summary='Complete tested batch',
            not_before='2026-10-28T00:00:00Z'))
    def test_no_handoff_or_hold_cannot_publish(self):
        from publish_windows import main
        for candidate in [None,dict(status='hold')]:
            plan=self.plan();plan['desktop']=candidate
            with patch('pathlib.Path.read_text',return_value=json.dumps(plan)), patch('publish_windows.api') as api, patch('publish_windows.gh') as gh:
                main();api.assert_not_called();gh.assert_not_called()
    def test_incomplete_or_unbound_handoff_rejected(self):
        for field,value in [('run_id',True),('run_id',0),('commit','main'),('notes_sha256',''),('handoff',''),('batch_summary',''),('not_before','2026-10-28T00:00:00')]:
            plan=self.plan();plan['desktop'][field]=value
            with self.assertRaises(ValueError):desktop_candidate(plan)
    def test_exact_run_commit_milestone_and_notes_required(self):
        candidate=desktop_candidate(self.plan());run=dict(id=123,head_sha='a'*40)
        verify_handoff(candidate,run,'36-6','- Reviewed change\n\n')
        for altered,number,notes in [(dict(id=124,head_sha='a'*40),'36-6','- Reviewed change\n\n'),(dict(id=123,head_sha='b'*40),'36-6','- Reviewed change\n\n'),(run,'37','- Reviewed change\n\n'),(run,'36-6','- Different change\n\n')]:
            with self.assertRaises(ValueError):verify_handoff(candidate,altered,number,notes)
    def test_window_does_not_override_cadence(self):
        plan=self.plan();candidate=desktop_candidate(plan)
        self.assertIn('window',cadence_reason(plan,candidate,[],timestamp('2026-10-27T23:59:59Z')))
        self.assertIsNone(cadence_reason(plan,candidate,[],timestamp('2026-10-28T01:00:00Z')))
        plan['last_public_release_at']='2026-10-27T23:00:00Z'
        self.assertIn('six hours',cadence_reason(plan,candidate,[],timestamp('2026-10-28T01:00:00Z')))
        self.assertIn('today',cadence_reason(plan,candidate,[],timestamp('2026-10-28T08:00:00Z')))
    def test_previous_day_still_requires_six_hours(self):
        plan=self.plan();plan['last_public_release_at']='2026-10-28T13:00:00Z'
        self.assertIn('six hours',cadence_reason(plan,plan['desktop'],[],timestamp('2026-10-28T14:01:00Z')))
        self.assertIsNone(cadence_reason(plan,plan['desktop'],[],timestamp('2026-10-28T19:00:00Z')))
    def test_live_desktop_release_overrides_older_ledger(self):
        plan=self.plan();releases=[dict(draft=False,prerelease=False,published_at='2026-10-28T01:00:00Z')]
        self.assertIn('six hours',cadence_reason(plan,plan['desktop'],releases,timestamp('2026-10-28T02:00:00Z')))
        self.assertIn('today',cadence_reason(plan,plan['desktop'],releases,timestamp('2026-10-28T09:00:00Z')))
        releases[0]['draft']=True
        self.assertIsNone(cadence_reason(plan,plan['desktop'],releases,timestamp('2026-10-28T09:00:00Z')))
    def test_missing_or_future_publication_evidence_fails_closed(self):
        plan=self.plan()
        with self.assertRaises(KeyError):cadence_reason(plan,plan['desktop'],[dict(draft=False)],timestamp('2026-10-28T02:00:00Z'))
        plan['last_public_release_at']='2026-10-29T02:00:00Z'
        with self.assertRaises(ValueError):cadence_reason(plan,plan['desktop'],[],timestamp('2026-10-28T02:00:00Z'))
    def exercise_publisher(self, revoke=False, draft=False, moved_notes=False):
        from publish_windows import main
        plan=self.plan()
        run=dict(id=123,head_sha='a'*40,head_branch='ai/primalbound-world-m36-6',path='.github/workflows/m36-6-ci.yml',name='Primalbound World M36.6',event='push',conclusion='success',status='completed',head_repository={'full_name':'Goofylagaming/primalbound'})
        release=dict(tag_name='m36-6-build-123',draft=True,assets=[dict(name=n) for n in ['PrimalboundWorld-Windows.zip','SHA256SUMS.txt','update.json']])
        fresh=json.loads(json.dumps(plan))
        if revoke:fresh['desktop']=None
        readme='# Primalbound World M36.6\n\n- '+('Different change' if moved_notes else 'Reviewed change')+'\n'
        replies=[dict(private=True),dict(private=False),run,
                 dict(artifacts=[dict(name=n,expired=False) for n in ['PrimalboundWorld-Windows-M36-6','PrimalboundWorld-M36-6-Verification']]),
                 [release] if draft else [],dict(content=base64.b64encode(readme.encode()).decode()),[release],
                 dict(content=base64.b64encode(json.dumps(fresh).encode()).decode()),[release]]
        with ExitStack() as stack:
            stack.enter_context(patch('pathlib.Path.read_text',return_value=json.dumps(plan)))
            stack.enter_context(patch.dict('os.environ',{'DOWNLOADS_TOKEN':'mock-token'}))
            api=stack.enter_context(patch('publish_windows.api',side_effect=replies))
            gh=stack.enter_context(patch('publish_windows.gh'))
            stack.enter_context(patch('publish_windows.download',return_value=b'fake-verified-bytes'))
            stack.enter_context(patch('publish_windows.validate'))
            stack.enter_context(patch('publish_windows.cadence_reason',return_value=None))
            if revoke or moved_notes:
                with self.assertRaises(ValueError):main()
                self.assertFalse(any('--draft=false' in call.args for call in gh.call_args_list))
                if moved_notes:gh.assert_not_called()
            else:
                main()
                self.assertEqual(sum('--draft=false' in call.args for call in gh.call_args_list),1)
                self.assertTrue(any('/actions/runs/123' in call.args[0] for call in api.call_args_list))
                self.assertFalse(any('actions/runs?' in call.args[0] for call in api.call_args_list))
                if draft:
                    self.assertFalse(any('create' in call.args for call in gh.call_args_list))
                    self.assertTrue(any('--notes-file' in call.args for call in gh.call_args_list))
    def test_approved_candidate_is_the_only_run_published(self):self.exercise_publisher()
    def test_revoked_handoff_leaves_prepared_release_private(self):self.exercise_publisher(revoke=True)
    def test_draft_retry_refreshes_exact_notes(self):self.exercise_publisher(draft=True)
    def test_changed_notes_never_create_a_public_release(self):self.exercise_publisher(moved_notes=True)

if __name__=='__main__':unittest.main()
