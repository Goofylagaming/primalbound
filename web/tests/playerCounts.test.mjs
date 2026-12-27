import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createRequire} from 'node:module';
import {fileURLToPath} from 'node:url';
import React from 'react';
import {renderToStaticMarkup} from 'react-dom/server';
import {build} from 'esbuild';
import {checkedPlayerCounts,createPlayerCountClient} from '../src/playerCountClient.js';

const report={
 accounts:{total:6,last24h:2,last7d:3,last30d:5},
 activeAccounts:{last24h:4,last7d:5,last30d:5},
 unexpiredSessions:3,
 excludingYou:{
  accounts:{total:5,last24h:1,last7d:2,last30d:4},
  activeAccounts:{last24h:3,last7d:4,last30d:4},
  unexpiredSessions:1,
 },
};

test('player counts copy numbers only',()=>{
 const dirty={...report,username:'SecretName',email:'player@example.com',accounts:{...report.accounts,id:'11111111-1111-4111-8111-111111111111'}};
 const clean=checkedPlayerCounts(dirty);
 assert.deepEqual(clean,report);
 assert.equal(JSON.stringify(clean).includes('SecretName'),false);
 assert.equal(JSON.stringify(clean).includes('player@example.com'),false);
 assert.equal(JSON.stringify(clean).includes('11111111'),false);
 assert.equal(checkedPlayerCounts({...report,accounts:{...report.accounts,total:'6'}}),null);
 assert.equal(checkedPlayerCounts({...report,unexpiredSessions:-1}),null);
});

test('the counts client follows the mounted API and hides unauthorised responses',async()=>{
 let sent;
 const client=createPlayerCountClient({pathname:'/web/',fetcher:async(url,options)=>{sent={url,options};return {ok:false,status:403,json:async()=>({error:'no'})};}});
 assert.equal(await client.counts('account-1'),null);
 assert.equal(sent.url,'/web/api/admin/player-counts');
 assert.equal(sent.options.method,'GET');
 assert.equal(sent.options.credentials,'same-origin');
 assert.equal(sent.options.headers['X-Primalbound-Account'],'account-1');
 const hidden=createPlayerCountClient({fetcher:async()=>({ok:false,status:404,json:async()=>({enabled:false})})});
 assert.equal(await hidden.counts('account-1'),null);
 const shown=createPlayerCountClient({fetcher:async()=>({ok:true,status:200,json:async()=>({...report,email:'hidden@example.com'})})});
 assert.deepEqual(await shown.counts('account-1'),report);
 const failed=createPlayerCountClient({fetcher:async()=>({ok:false,status:503,json:async()=>({error:'Player counts are unavailable.'})})});
 await assert.rejects(()=>failed.counts('account-1'),error=>error.status===503);
});

test('the account panel loads player counts on demand',async()=>{
 const panel=readFileSync(new URL('../src/AccountPanel.jsx',import.meta.url),'utf8');
 const app=readFileSync(new URL('../src/App.jsx',import.meta.url),'utf8');
 const main=readFileSync(new URL('../src/main.jsx',import.meta.url),'utf8');
 assert.match(panel,/import\("\.\/PlayerCountsEntry\.jsx"\)/);
 assert.doesNotMatch(panel,/Player counts/);
 assert.doesNotMatch(app,/PlayerCounts/);
 assert.doesNotMatch(main,/PlayerCounts/);
 const built=await build({entryPoints:[fileURLToPath(new URL('../src/PlayerCountsEntry.jsx',import.meta.url))],bundle:true,platform:'node',format:'cjs',write:false,jsx:'automatic',external:['react','react/jsx-runtime'],loader: {'.css': 'empty', '.webp': 'dataurl'}});
 const module={exports:{}};
 new Function('require','module','exports',built.outputFiles[0].text)(createRequire(import.meta.url),module,module.exports);
 const html=renderToStaticMarkup(React.createElement(module.exports.PlayerCountsPanel,{report,onClose(){},onRefresh(){}}));
 assert.match(html,/Player counts/);
 assert.match(html,/All accounts/);
 assert.match(html,/Excluding your account/);
 assert.match(html,/Cloud saves updated in the last 24 hours/);
 assert.match(html,/Open sessions/);
 assert.match(html,/>6</);
 assert.match(html,/>1</);
 assert.match(html,/Names, emails and account ids are not included/);
 assert.doesNotMatch(html,/SecretName|@|11111111/);
});
