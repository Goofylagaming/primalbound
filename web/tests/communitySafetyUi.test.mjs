import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
const source=readFileSync(new URL('../src/CommunityPage.jsx',import.meta.url),'utf8');
// Source-boundary checks complement the native W76–80 browser acceptance suite.
test('community UI keeps private invitations separate from public profile sharing',()=>{
 assert.match(source,/allowInvites:form\.allowInvites===true/);
 assert.match(source,/Private invitation code:/);
 assert.match(source,/It does not open your profile/);
 assert.match(source,/bio:state\.profile\.bio,allowInvites:false/);
 assert.doesNotMatch(source,/profileLink\(state\.profile\.inviteCode\)/);
});
test('dissolution has exact-name review, execution guard and account-switch reset',()=>{
 assert.match(source,/requiredName:action==='pack\.dissolve'\?state\?\.pack\?\.name:null,confirmName:''/);
 assert.match(source,/review\.confirmName!==review\.requiredName\|\|review\.account!==account/);
 assert.match(source,/confirmName:review\.confirmName/);
 assert.match(source,/Boolean\(review\.requiredName&&review\.confirmName!==review\.requiredName\)/);
 assert.match(source,/setState\(null\);setReview\(null\);setReport\(null\);setModeration\(null\)/);
});
test('restriction UI disables new activity but preserves finishing and leaving',()=>{
 assert.match(source,/activeManager=manager&&!pack\.restricted/);
 assert.match(source,/disabled=\{busy\|\|pack\.restricted\|\|!r\.eligible/);
 assert.match(source,/disabled=\{busy\|\|clock<r\.attempt\.nextAt/);
 assert.match(source,/owner\?'pack\.dissolve':'pack\.leave'/);
 assert.match(source,/Content when reported/);
 assert.match(source,/Current content/);
 assert.match(source,/setReport\(\{kind:'pack',id:pack\.id\}\)/);
});

test('moderation confirmation binds the displayed report revision',()=>{
 assert.match(source,/reportId:r\.id,reportRevision:r\.revision,resolution/);
});
