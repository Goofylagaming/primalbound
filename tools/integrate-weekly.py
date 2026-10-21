"""One-time source integration; checks exact reviewed inputs and outputs.
No credentials, services, database records or player saves are read or edited.
"""
from pathlib import Path
import hashlib
r=Path('web/src')
checks={
 'App.jsx':('b8c1ec34c196a221859e4c34a8a4bb1ed9edac6b','5462844ffd7eb0e80382f55593f19b71eb2d7b1b'),
 'OutpostUI.jsx':('47a105210b3158a82a0b5d1d49c1344b988446be','525aa989ec99846822837caa23366632f6d284da'),
 'breeding.js':('95957fa91059ded9bcd35168f9e32ff5c5eb4cf3','293b5d5a45f5dc8fa518231de256ca1d7f371cbe'),
 'campSkills.js':('d333407026141ca3acf17959bb3a139f183bdd61','8585332b51849fed071114768d860045284010f1'),
 'crafting.js':('edc94f9cacc1544c86add8bd2ded41cda0f0f954','befa32374973feb95e1e0fefd731527655dda757'),
 'game.js':('ac7c36c77d5834de3af7c6caa2d8118bc5dfc33e','176cc85e2299937c2f4c952ba77861eb27b633d9'),
 'outpostView.js':('98b8df9205cae3cb51cce90296024658ba67f241','f2d031b3c9615c8eb18b6cad430d74ca2b5490db'),
 'progression.js':('036837ab6c0581dc9e75678e2adcc02aad715b4e','4866795f50ca124f0c02511518fa384b5e642358')}
new_files={
 'web/src/weeklyContracts.js':'aabe791c4253120e9d12a42540ae2b3083cf0230',
 'web/src/ContractsPage.jsx':'b0831afab9ec552ec3f4ea41b48f436ef20cf78e',
 'web/src/contracts.css':'5d22be58836063613803feeb155849e48756b432',
 'web/tests/weeklyContracts.test.mjs':'ca68810d0f44021add5d978a9363f51f988e1a37'}
def sha(p):
 b=Path(p).read_bytes();return hashlib.sha1(f'blob {len(b)}\0'.encode()+b).hexdigest()
for path,expected in new_files.items():
 assert sha(path)==expected,f'{path}: source differs from tested version'
if all(sha(r/name)==after for name,(before,after) in checks.items()):
 print('Integration already matches verified source');raise SystemExit(0)
for name,(before,after) in checks.items():
 assert sha(r/name)==before,f'{name}: baseline changed; refusing to overwrite'
def change(name,fn):
 p=r/name;p.write_text(fn(p.read_text()))
def once(s,a,b):
 if s.count(a)!=1:raise ValueError((a[:100],s.count(a)))
 return s.replace(a,b)
def game(s):
 s='import {freshWeeklyContracts,weeklyForNow} from "./weeklyContracts.js";\n'+s
 s=once(s,'return {version:7,stage:1','return {version:7,weeklyContracts:freshWeeklyContracts(now),stage:1')
 s=once(s,'export function restore(raw){const fresh=newSave();','export function restore(raw,now=Date.now()){const fresh=newSave(now);')
 s=once(s,'return {...fresh,campSkills:', 'return {...fresh,weeklyContracts:weeklyForNow(raw.weeklyContracts,now,raw.stage),campSkills:')
 s=once(s,'Number(idle.last)||Date.now()','Number(idle.last)||now')
 s=once(s,'stamina:settleStamina(raw.stamina),','stamina:settleStamina(raw.stamina,now),')
 s=once(s,'daily:dailyForNow(raw.daily),','daily:dailyForNow(raw.daily,now),')
 return s
change('game.js',game)
def gather(s):
 s='import {creditWeekly,eligibleWeeklyActions} from "./weeklyContracts.js";\n'+s
 s=once(s,' return {ok:true,preview,save:{...save,bones:balances[0]+amounts[0],',' const next={...save,bones:balances[0]+amounts[0],')
 s=once(s,'partial:{...state.partial,[preview.activity.id]:preview.remainder}}}};', '''partial:{...state.partial,[preview.activity.id]:preview.remainder}}};
 const stamp=Number.isSafeInteger(save.idle?.last)&&save.idle.last>=0?save.idle.last:now;
 const firstCompletion=stamp+preview.activity.ms-(state.partial[preview.activity.id]||0);
 const eligible=eligibleWeeklyActions(save,firstCompletion,preview.activity.ms,preview.cycles,now);
 return {ok:true,preview,save:creditWeekly(next,{gathering:eligible},now)};''')
 return s
change('campSkills.js',gather)
def craft(s):
 s='import {creditWeekly,eligibleWeeklyActions} from "./weeklyContracts.js";\n'+s
 s=once(s,'save:{...save,idle,inventory,\n  campSkills,workshop:{...work,tonics,job:null}}};','save:creditWeekly({...save,idle,inventory,\n  campSkills,workshop:{...work,tonics,job:null}},{crafting:eligibleWeeklyActions(save,j.startedAt+j.unitMs,j.unitMs,quantity,now)},now)};')
 return s
change('crafting.js',craft)
def breeding(s):
 s='import {creditWeekly} from "./weeklyContracts.js";\n'+s
 s=once(s,'return {ok:true,child,bonus,save:next};','return {ok:true,child,bonus,save:creditWeekly(next,{hatches:1},now)};')
 return s
change('breeding.js',breeding)
def progression(s):
 s='import {creditCampaignContracts} from "./weeklyContracts.js";\n'+s
 s=once(s,'return {ok:true,save:{...save,stamina,wins:save.wins+runs,bones:save.bones+encounter.reward*runs,essence:save.essence+encounter.essence*runs},reward:', 'return {ok:true,save:creditCampaignContracts({...save,stamina,wins:save.wins+runs,bones:save.bones+encounter.reward*runs,essence:save.essence+encounter.essence*runs},encounter,runs,now),reward:')
 return s
change('progression.js',progression)
def app(s):
 s='import ContractsPage from "./ContractsPage.jsx";\nimport {creditCampaignContracts,claimWeeklyContracts,claimWeeklyCache} from "./weeklyContracts.js";\n'+s
 s=once(s,'   if(won){\n    const next=', '   if(won){\n    const wonAt=Date.now();\n    const next=')
 s=once(s,'return recordMastery(dna.ok?dna.save:rewardSave,biomes[e.biome].id,1);','return creditCampaignContracts(recordMastery(dna.ok?dna.save:rewardSave,biomes[e.biome].id,1),e,1,wonAt);')
 s=once(s,' function claimMission(id){', ''' function claimWeekly(ids,expectedWeek){
  const now=Date.now();
  applyCampOperation(s=>claimWeeklyContracts(s,ids,expectedWeek,now),r=>"Weekly rewards: +"+money(r.reward.bones)+" Bones · +"+r.reward.essence+" Prime · +"+r.reward.shards+" Shards.");
 }
 function claimContractCache(expectedWeek){
  const now=Date.now();
  applyCampOperation(s=>claimWeeklyCache(s,expectedWeek,now),r=>"Weekly cache opened: +"+money(r.reward.bones)+" Bones · +"+r.reward.essence+" Prime · +"+r.reward.shards+" Shards.");
 }
 function claimMission(id){''')
 s=once(s,'   {tab==="equipment"&&', '   {tab==="contracts"&&<ContractsPage save={save} now={tick} onNavigate={changeTab} onClaimDaily={claimMission} onClaimWeekly={claimWeekly} onClaimCache={claimContractCache}/>}\n   {tab==="equipment"&&')
 return s
change('App.jsx',app)
def view(s):
 s='import {weeklyView} from "./weeklyContracts.js";\n'+s
 s=once(s,"['camp','Idle Camp','Pickaxe'],", "['camp','Idle Camp','Pickaxe'],['contracts','Field Contracts','ClipboardList'],")
 s=once(s,'return {position,frontier,','return {weekly:weeklyView(save,now),position,frontier,')
 return s
change('outpostView.js',view)
def outpost(s):
 s=once(s,'BookOpen,Menu,','BookOpen,ClipboardList,Menu,')
 s=once(s,'Flame,BookOpen};','Flame,BookOpen,ClipboardList};')
 s=once(s,"id==='legacy'?view.readyContracts:null", "id==='contracts'?view.readyContracts+view.weekly.ready+(view.weekly.cacheReady?1:0):null")
 s=once(s,'action="View legacy" onAction={()=>onNavigate(\'legacy\')}','action="All contracts" onAction={()=>onNavigate(\'contracts\')}')
 s=once(s,'<section className="op-panel op-outpost-status">','''<section className="op-panel op-weekly-preview"><PanelTitle Icon={ClipboardList} title="Weekly fieldwork" action="Open board" onAction={()=>onNavigate('contracts')}/><div className="op-weekly-preview-body"><strong>{v.weekly.claimed} / 4 contracts claimed</strong><p>{v.weekly.state.cacheClaimed?'Weekly cache collected. More contracts still earn rewards.':v.weekly.cacheReady?'Your weekly cache is ready to open.':'Claim any four weekly contracts to unlock a supply cache.'}</p><Meter value={Math.min(100,v.weekly.claimed/4*100)} label="Weekly cache progress"/><button className="op-button op-button-wide" onClick={()=>onNavigate('contracts')}>{v.weekly.ready?v.weekly.ready+' rewards ready':'View weekly objectives'}<ArrowRight size={14}/></button></div></section>
    <section className="op-panel op-outpost-status">''')
 return s
change('OutpostUI.jsx',outpost)
for name,(before,after) in checks.items():
 assert sha(r/name)==after,f'{name}: output differs from locally tested file'
print('All 12 source and test hashes match the tested weekly-contract release.')
