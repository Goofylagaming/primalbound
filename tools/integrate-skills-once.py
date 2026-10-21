"""Apply reviewed local changes to the exact deployed baseline. No save/database access."""
from pathlib import Path
import hashlib
r=Path('web/src')
manifest={
 'web/src/App.jsx':('4a5061ea933e17d815a41d7dd62a3422535313ae','1f6874455c5c37fb6c04cca0102cf33d21fc258b'),
 'web/src/EquipmentPage.jsx':('5cc69ec7e303203e29e84c7c11e4299b11940848','1fbac3d628d601f02d6af81e2bd2e96be02072dc'),
 'web/src/GearBreakdown.jsx':('6bee90b9b4614aa0bdf33f94c1957416e5c54492','ed929c1c69be2cfd95ee8dc1f15ddf0d63e101ad'),
 'web/src/OutpostUI.jsx':('47a105210b3158a82a0b5d1d49c1344b988446be','097dc93b1fd5ac04f83c0ee529bb09b7e48aae91'),
 'web/src/equipment.js':('3a8971c17f565c35f6637e5c6a30acaa35d4ddb6','4326147e8c6376ff181124f59a9119e4f9b77c80'),
 'web/src/game.js':('1e2f0fa502060fdc8aa9c6efd79fed8d9d4c64b2','999553618469079259ee6293059a112427e86476'),
 'web/src/gearSalvage.js':('484465c762c314b7a6b773dc0d547545e560917f','ca25e2a25499c0687fe3c9ba3e56692b39e81e33'),
 'web/src/outpostView.js':('afda16892c0ed56563abb1542e3cd8fcd98fc3eb','0fd2d700eb5686022b45824e96bb33ee0f23167a'),
 'web/tests/outpostView.test.mjs':('5dd43206a2e144367994ca428df6d81bb5bd2a72','94119003f9bcf9d740d265dfab1e5c9746423dc0')}
new_files={
 'web/src/CampSkillsPage.jsx':'cf4f39d4ee1629f2fdd565ac331a72e5380d6d46',
 'web/src/campSkills.css':'afa5cbc97dcadbe2120285d84d50f456a4694dc4',
 'web/src/campSkills.js':'7b19d66b6084f40263dbcd9b0bc460d51e18bd8d',
 'web/src/workshop.js':'4d575d1980747b0e76d9d2e485c4b5fcae08661b',
 'web/tests/campSkills.test.mjs':'f74ecf8d9c80c5e1be1e45ccbf30354257dd23b0',
 'web/tests/gearLocks.test.mjs':'7bdc0c6aff6f7584bd5949b4711936e376df47e9',
 'web/tests/workshop.test.mjs':'77d090bd5f4a27ce61bd670e15203be1a4add88b'}
def sha(path):
 b=Path(path).read_bytes();return hashlib.sha1(f'blob {len(b)}\0'.encode()+b).hexdigest()
for path,wanted in new_files.items():
 assert sha(path)==wanted,f'{path}: differs from tested source'
if all(sha(path)==after for path,(before,after) in manifest.items()):
 print('Already integrated, all hashes match');raise SystemExit(0)
for path,(before,after) in manifest.items():
 assert sha(path)==before,f'{path}: baseline changed; refusing overwrite'
def rep(s,a,b):
 assert s.count(a)==1,(a[:100],s.count(a));return s.replace(a,b)
def modify(path,fn):
 p=r/path;p.write_text(fn(p.read_text()))
def game(s):
 s=rep(s,'// Independent Primalbound campaign catalog.','import {freshSkills,restoreCamp} from "./campSkills.js";\nimport {normalizeWorkshop} from "./workshop.js";\n// Independent Primalbound campaign catalog.')
 s=rep(s,'version:7,stage:1','version:7,skills:freshSkills(),workshop:normalizeWorkshop(null),stage:1')
 s=rep(s,'export function restore(raw){const fresh=newSave();','export function restore(raw,now=Date.now()){const fresh=newSave(now);')
 s=rep(s,'const idle=raw.idle&&typeof raw.idle==="object"?{...fresh.idle,...raw.idle}:fresh.idle;','const idle=raw.idle&&typeof raw.idle==="object"?{...fresh.idle,...raw.idle}:fresh.idle;\n const camp=restoreCamp(raw.skills,idle,now);')
 s=rep(s,'return {...fresh,stage:Math.max','return {...fresh,skills:camp.skills,workshop:normalizeWorkshop(raw.workshop),stage:Math.max')
 s=rep(s,'guard:Math.max(0,Number(idle.guard)||0)},stamina:', 'guard:Math.max(0,Number(idle.guard)||0),...camp.idle},stamina:')
 return s
modify('game.js',game)
def gear(s):
 s=rep(s,'obtainedAt:Math.max(0,Number(x.obtainedAt)||0)','obtainedAt:Math.max(0,Number(x.obtainedAt)||0),...(x.locked===true?{locked:true}:{})')
 s += '''\n/** A lock prevents destructive breakdown, not equipping or upgrading. */
export function setGearLocked(save,uid,locked){
 if(typeof locked!=="boolean")return {ok:false,reason:"Invalid gear lock value."};
 if(!save.inventory?.items?.some(item=>item.uid===uid))return {ok:false,reason:"Equipment item not found."};
 return {ok:true,save:{...save,inventory:{...save.inventory,items:save.inventory.items.map(item=>item.uid===uid?{...item,locked}:item)}}};
}
'''
 return s
modify('equipment.js',gear)
modify('gearSalvage.js',lambda s:rep(s,'if(equipped.has(uid))return','if(matches[0].locked===true)return {ok:false,reason:"Unlock selected gear before breaking it down. Nothing was removed."};\n  if(equipped.has(uid))return'))
def equipment_ui(s):
 s=rep(s,'CheckCircle2,Lock}', 'CheckCircle2,Lock,Unlock}')
 s=rep(s,'onUpgrade,onSalvage})','onUpgrade,onSalvage,onLock})')
 s=rep(s,'<GearBreakdown save={save} onSalvage={onSalvage}/>','<GearBreakdown save={save} onSalvage={onSalvage}/>\n  <p className="gear-lock-note"><Lock size={14}/> Lock favourites to protect them from every breakdown action. Locked gear can still be equipped and upgraded.</p>')
 s=rep(s,'<p>{entry.description}</p>','<p>{entry.description}</p>\n        <button type="button" className={"gear-lock-toggle"+(item.locked?" is-locked":"")} aria-pressed={item.locked===true} aria-label={(item.locked?"Unlock ":"Lock ")+entry.name} onClick={()=>{onLock(item.uid,item.locked!==true);setConfirmId(null);}}>{item.locked?<Lock size={14}/>:<Unlock size={14}/>} {item.locked?"LOCKED · PROTECTED":"LOCK ITEM"}</button>')
 s=s.replace('disabled={!!owner||!returns}','disabled={!!owner||item.locked===true||!returns}')
 s=rep(s,'{owner?"Unequip to break down this item.":returns?', '{item.locked?"Unlock this item before breaking it down.":owner?"Unequip to break down this item.":returns?')
 return s
modify('EquipmentPage.jsx',equipment_ui)
def breakdown(s):
 s=s.replace('!equipped.has(item.uid)&&item.level===1','!equipped.has(item.uid)&&item.locked!==true&&item.level===1')
 s=rep(s,'protectedItem=equipped.has(item.uid);','protectedItem=equipped.has(item.uid)||item.locked===true;')
 s=rep(s,'(protectedItem?" · EQUIPPED — PROTECTED":"")','(item.locked?" · LOCKED — PROTECTED":protectedItem?" · EQUIPPED — PROTECTED":"")')
 s=rep(s,'Equipped items are protected.','Equipped and locked items are protected.')
 return s
modify('GearBreakdown.jsx',breakdown)
p=r/'App.jsx';s=p.read_text()
s=rep(s,'import {inspectSaveImport,commitGuestImport} from "./saveTransfer.js";','''import {inspectSaveImport,commitGuestImport} from "./saveTransfer.js";
import CampSkillsPage from "./CampSkillsPage.jsx";
import {collectGathering,switchGathering} from "./campSkills.js";
import {startCraft,collectCraft,cancelCraft,drinkTonic,upgradeCamp} from "./workshop.js";
import {setGearLocked} from "./equipment.js";''')
s=rep(s,' const yields=idleYield(save.idle,tick);','')
a=s.index(' function claimIdle()');b=s.index(' function exportSave()',a)
s=s[:a]+''' function campAction(operation,success){
  const result=operation(save);
  if(!result.ok){showMessage(result.reason);return;}
  setSave(previous=>{const latest=operation(previous);return latest.ok?latest.save:previous;});
  showMessage(typeof success==="function"?success(result):success);
 }
 function claimIdle(){const now=Date.now();campAction(s=>collectGathering(s,now),r=>"Collected "+r.cycles+" actions · +"+r.xpGain+" skill XP. Supplies added!");}
 function assignGathering(id){const now=Date.now();campAction(s=>switchGathering(s,id,now),"Team assigned. Completed rewards collected; partial progress saved.");}
 function beginCraft(id,quantity){
  const now=Date.now(),orderId="craft-"+(typeof globalThis.crypto?.randomUUID==="function"?crypto.randomUUID():now.toString(36)+"-"+Math.random().toString(36).slice(2,14));
  campAction(s=>startCraft(s,id,quantity,now,orderId),"Crafting order started. Materials paid; progress will be saved.");
 }
 function claimCraft(){const now=Date.now();campAction(s=>collectCraft(s,now),r=>"Collected "+r.amount+" "+r.recipe.name+" · +"+r.xp+" Crafting XP.");}
 function stopCraft(){const now=Date.now();campAction(s=>cancelCraft(s,now),"Unfinished crafting cancelled. Materials refunded.");}
 function useTonic(){const now=Date.now();campAction(s=>drinkTonic(s,now),r=>"Field Tonic restored "+r.gained+" stamina.");}
 function improveCamp(type){campAction(s=>upgradeCamp(s,type),"Camp equipment upgraded!");}
 function lockGear(uid,locked){campAction(s=>setGearLocked(s,uid,locked),locked?"Gear locked — protected from breakdown.":"Gear unlocked.");}
'''+s[b:]
a=s.index('   {tab==="camp"&&');b=s.index('\n   {tab==="equipment"',a)
s=s[:a]+'''   {tab==="camp"&&<CampSkillsPage save={save} now={tick} onCollect={claimIdle} onAssign={assignGathering} onCraft={beginCraft} onClaimCraft={claimCraft} onCancelCraft={stopCraft} onTonic={useTonic} onUpgradeCamp={improveCamp} onArmoury={()=>changeTab("equipment")}/>}'''+s[b:]
s=rep(s,'onUpgrade={upgradeItem} onSalvage={salvageItem}/>','onUpgrade={upgradeItem} onSalvage={salvageItem} onLock={lockGear}/>')
s=rep(s,'onRecover={recoverEnergy} onClaimMission={claimMission}/>','onRecover={recoverEnergy} onClaimMission={claimMission} onTonic={useTonic}/>')
p.write_text(s)
p=r/'outpostView.js';s=p.read_text()
s=rep(s,"import {INVENTORY_CAP} from './equipment.js';", "import {INVENTORY_CAP} from './equipment.js';\nimport {previewGathering,actionMastery,normalizeSkills} from './campSkills.js';\nimport {normalizeWorkshop} from './workshop.js';")
a=s.index(' const job=CAMP_JOBS[');b=s.index(' const stamina=',a)
s=s[:a]+''' const supplies=previewGathering(save,now),activity=supplies.activity;
 const bonus=actionMastery(normalizeSkills(save.skills).actions[activity.id]).bonus;
 const resource={bones:'Bones',herbs:'Herbs',stones:'Stone'}[activity.resource];
 const job={name:activity.name,resource,rate:`${activity.amount} ${resource} / ${formatWait(activity.ms)}${bonus?' + '+bonus+'% mastery':''}`,interval:activity.ms};
 const cycle=supplies.cycle,nextYield=supplies.nextYield;
'''+s[b:]
s=rep(s,'stamina,nextStamina:','tonics:normalizeWorkshop(save.workshop).tonics,stamina,nextStamina:')
p.write_text(s)
p=r/'OutpostUI.jsx';s=p.read_text();s=rep(s,'onRecover,onClaimMission})','onRecover,onClaimMission,onTonic})')
pos=s.index('<section className="op-panel op-outpost-status">');a=s.rfind('</section>',0,pos)
s=s[:a]+'''{v.tonics>0&&<button className="op-recovery" disabled={v.full} onClick={onTonic}><FlaskConical size={19}/><span><strong>Field Tonic <b>+25</b></strong><small>{v.tonics} stored · crafted in Idle Camp</small></span><ChevronRight size={16}/></button>}'''+s[a:]
p.write_text(s)
p=Path('web/tests/outpostView.test.mjs');s=p.read_text();s=rep(s,'assert.equal(v.supplies.stones,240);','assert.equal(v.supplies.stones,259); // 240 cycles; mastery adds 19 Stone after action 50.');p.write_text(s)
for path,(before,after) in manifest.items():
 assert sha(path)==after,f'{path}: output differs from tested source: {sha(path)}'
print('All reviewed source hashes match. Run full tests before committing.')
