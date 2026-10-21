"""One-time integration of exact locally tested files. No save or credential access."""
from pathlib import Path
import hashlib,json
manifest=json.loads(Path('tools/skills-manifest.json').read_text())
def sha(path):
 b=path.read_bytes()
 return hashlib.sha1(b'blob '+str(len(b)).encode()+b'\0'+b).hexdigest()
for entry in manifest:
 p=Path(entry['path'])
 assert str(p).startswith(('web/','docs/')) and '..' not in p.parts
 if entry['before']:
  assert p.exists() and sha(p)==entry['before'],f'{p} changed since review; refusing overwrite'
 else:
  assert not p.exists(),f'{p} unexpectedly exists'
  staged=Path('tools/skills-stage')/p
  assert sha(staged)==entry['after'],f'{p} staged bytes differ from tested source'
for entry in manifest:
 if entry['before'] is None:
  p=Path(entry['path']);p.parent.mkdir(parents=True,exist_ok=True)
  p.write_bytes((Path('tools/skills-stage')/p).read_bytes())
root=Path('web/src')
def edit(name,fn):
 p=root/name;s=p.read_text();n=fn(s);assert n!=s,name;p.write_text(n)
def rep(s,a,b):
 assert s.count(a)==1,(a[:120],s.count(a));return s.replace(a,b)
def game(s):
 s='import {freshCampSkills,normalizeCampSkills} from "./campSkills.js";\nimport {freshWorkshop,normalizeWorkshop} from "./crafting.js";\n'+s
 s=rep(s,'idle:{job:"fossils",last:now,herbs:0,stones:0,claws:0,guard:0},','idle:{job:"fossils",last:now,herbs:0,stones:0,claws:0,guard:0},campSkills:freshCampSkills(),workshop:freshWorkshop(),')
 s=rep(s,'return {...fresh,stage:', 'return {...fresh,campSkills:normalizeCampSkills(raw.campSkills),workshop:normalizeWorkshop(raw.workshop),stage:')
 return s
edit('game.js',game)
def equipment(s):
 s=rep(s,'obtainedAt:Math.max(0,Number(x.obtainedAt)||0)\n','obtainedAt:Math.max(0,Number(x.obtainedAt)||0),...(x.locked===true?{locked:true}:{})\n')
 s+='''\n/** Lock protects breakdown only; locked gear can still be equipped and upgraded. */
export function setGearLocked(save,uid,locked){
 if(typeof uid!=="string"||typeof locked!=="boolean")return {ok:false,reason:"Invalid gear lock request."};
 if(!save.inventory?.items?.some(item=>item.uid===uid))return {ok:false,reason:"Equipment item not found."};
 return {ok:true,save:{...save,inventory:{...save.inventory,items:save.inventory.items.map(item=>{
  if(item.uid!==uid)return item;
  const {locked:old,...rest}=item;
  return locked?{...rest,locked:true}:rest;
 })}}};
}
'''
 return s
edit('equipment.js',equipment)
edit('gearSalvage.js',lambda s:rep(s,'  const item=matches[0],definition=', '  if(matches[0].locked===true)return {ok:false,reason:"A selected item is locked. Unlock it in the Armoury first. Nothing was removed."};\n  const item=matches[0],definition='))
def breakdown(s):
 s=rep(s,'!equipped.has(item.uid)&&item.level===1&&gearDefinition(item.baseId)?.rarity==="Common"','!equipped.has(item.uid)&&!item.locked&&item.level===1&&gearDefinition(item.baseId)?.rarity==="Common"')
 s=rep(s,'!equipped.has(item.uid)&&item.level===1&&["Common"','!equipped.has(item.uid)&&!item.locked&&item.level===1&&["Common"')
 s=rep(s,'Equipped items are protected.','Equipped and locked items are protected.')
 s=rep(s,'protectedItem=equipped.has(item.uid);','protectedItem=equipped.has(item.uid)||item.locked===true;')
 s=rep(s,'protectedItem?" · EQUIPPED — PROTECTED":""','item.locked?" · LOCKED — PROTECTED":protectedItem?" · EQUIPPED — PROTECTED":""')
 return s
edit('GearBreakdown.jsx',breakdown)
def equipmentPage(s):
 s=rep(s,'CheckCircle2,Lock}', 'CheckCircle2,Lock,Unlock}')
 s=rep(s,'onUpgrade,onSalvage})','onUpgrade,onSalvage,onSetLock})')
 s=rep(s,'Unequip them before switching owners or breaking them down.','Unequip them before switching owners. Locked gear is protected from breakdown, even when unequipped.')
 s=rep(s,'        <div className="gear-card-top">','''        <div className="gear-lock-row"><button type="button" className={item.locked?"gear-lock is-locked":"gear-lock"} aria-pressed={item.locked===true} aria-label={(item.locked?"Unlock ":"Lock ")+entry.name} onClick={()=>{onSetLock?.(item.uid,!item.locked);setConfirmId(null);}}>{item.locked?<Lock size={14}/>:<Unlock size={14}/>} {item.locked?"LOCKED":"PROTECT ITEM"}</button></div>
        <div className="gear-card-top">''')
 s=rep(s,'owner?"Unequip to break down this item.":returns?', 'item.locked?"Locked: protected from breakdown.":owner?"Unequip to break down this item.":returns?')
 s=s.replace('disabled={!!owner||!returns}', 'disabled={!!owner||item.locked===true||!returns}')
 return s
edit('EquipmentPage.jsx',equipmentPage)
def app(s):
 s='import CampPage from "./CampPage.jsx";\nimport {collectGathering,selectGatheringActivity} from "./campSkills.js";\nimport {startCrafting,collectCrafting,cancelCrafting,useCraftedTonic} from "./crafting.js";\n'+s
 s=rep(s,'gearDefinition,autoEquipBest}', 'gearDefinition,autoEquipBest,setGearLocked}')
 s=rep(s,'setTick(Date.now()),5000);return()=>clearInterval(timer);},[]);','setTick(Date.now()),tab==="camp"?1000:5000);return()=>clearInterval(timer);},[tab]);')
 s=rep(s,' const yields=idleYield(save.idle,tick);\n','')
 s=rep(s,' function salvageItem(uid){',''' function lockItem(uid,locked){
  const outcome=setGearLocked(save,uid,locked);
  if(!outcome.ok){showMessage(outcome.reason);return;}
  setSave(previous=>{const next=setGearLocked(previous,uid,locked);return next.ok?next.save:previous;});
  showMessage(locked?"Item locked — protected from breakdown.":"Item unlocked.");
 }
 function salvageItem(uid){''')
 s=rep(s,'  const operation=kind==="rest"?takeCampRest:brewStamina;', '  const operation=kind==="rest"?takeCampRest:save.workshop?.tonics>0?useCraftedTonic:brewStamina;')
 a=s.index(' function claimIdle(){');b=s.index(' function exportSave()',a)
 s=s[:a]+''' // Capture time once; functional updates revalidate the latest save without side effects.
 function applyCampOperation(operation,message){
  const outcome=operation(save);
  if(!outcome.ok){showMessage(outcome.reason);return;}
  setSave(previous=>{const next=operation(previous);return next.ok?next.save:previous;});
  setTick(Date.now());showMessage(message(outcome));
 }
 function claimIdle(){const now=Date.now();applyCampOperation(s=>collectGathering(s,now),r=>"Collected "+r.preview.cycles+" cycles · +"+r.preview.xp+" skill XP.");}
 function chooseActivity(id){const now=Date.now();applyCampOperation(s=>selectGatheringActivity(s,id,now),()=>"Gathering assigned. Earned supplies and partial progress kept.");}
 function queueCraft(id,quantity){const now=Date.now(),serial=save.workshop?.serial??0;applyCampOperation(s=>startCrafting(s,id,quantity,now,serial),()=>"Order started. Materials reserved until collection or cancellation.");}
 function claimCraft(id){const now=Date.now();applyCampOperation(s=>collectCrafting(s,id,now),r=>"Collected "+r.quantity+" × "+r.recipe.name+" · +"+r.xp+" Crafting XP.");}
 function cancelCraft(id){applyCampOperation(s=>cancelCrafting(s,id),()=>"Order cancelled. All reserved materials returned; no XP granted.");}
 function drinkStoredTonic(){const now=Date.now();applyCampOperation(s=>useCraftedTonic(s,now),r=>"Stored tonic used: +"+r.gained+" stamina.");}
'''+s[b:]
 a=s.index('   {tab==="camp"&&');b=s.index('   {tab==="equipment"',a)
 s=s[:a]+'''   {tab==="camp"&&<CampPage save={save} now={tick} onSelect={chooseActivity} onCollect={claimIdle} onQueue={queueCraft} onClaim={claimCraft} onCancel={cancelCraft} onTonic={drinkStoredTonic}/>}
'''+s[b:]
 s=rep(s,'onUpgrade={upgradeItem} onSalvage={salvageItem}/>', 'onUpgrade={upgradeItem} onSalvage={salvageItem} onSetLock={lockItem}/>')
 s=rep(s,'||save.idle.herbs<BREW_HERBS||save.bones<BREW_BONES}', '||(!(save.workshop?.tonics>0)&&(save.idle.herbs<BREW_HERBS||save.bones<BREW_BONES))}')
 s=rep(s,':BREW_HERBS+" Herbs + "+BREW_BONES+" Bones"', ':save.workshop?.tonics>0?"Use stored tonic ("+save.workshop.tonics+")":BREW_HERBS+" Herbs + "+BREW_BONES+" Bones"')
 return s
edit('App.jsx',app)
def outpost(s):
 s="import {gatheringPreview,skillProgress,masteryProgress} from './campSkills.js';\n"+s
 a=s.index(' const job=CAMP_JOBS[');b=s.index(' const stamina=',a)
 s=s[:a]+''' const gathering=gatheringPreview(save,now),activity=gathering.activity;
 const percent=masteryProgress(gathering.state.skills[activity.skill]).gatherPercent;
 const job={name:activity.name,resource:activity.resource,rate:`${activity.amount} ${activity.resource==='bones'?'Bones':activity.resource==='herbs'?'Herbs':'Stone'} / ${activity.ms/60000} min${percent?' + '+percent+'% mastery':''}`,interval:activity.ms};
 const supplies={...gathering.reward,minutes:gathering.minutes,capReached:gathering.capReached};
 const cycle=gathering.cyclePercent,nextYield=gathering.nextMs;
'''+s[b:]
 s=rep(s, "brewDisabled:full||cooldown>0||(save.idle?.herbs||0)<BREW_HERBS||save.bones<BREW_BONES,", "brewDisabled:full||cooldown>0||(!(save.workshop?.tonics>0)&&((save.idle?.herbs||0)<BREW_HERBS||save.bones<BREW_BONES)),")
 s=rep(s,'`Ready in ${formatWait(cooldown)}`:`${BREW_HERBS} Herbs + ${BREW_BONES} Bones`','`Ready in ${formatWait(cooldown)}`:save.workshop?.tonics>0?`Use stored tonic (${save.workshop.tonics} ready)`:`${BREW_HERBS} Herbs + ${BREW_BONES} Bones`')
 return s
edit('outpostView.js',outpost)
p=Path('web/tests/outpostView.test.mjs')
s=rep(p.read_text(),'assert.equal(v.supplies.stones,240);','assert.equal(v.supplies.stones,259); // 240 cycles plus 10% mastery after action 50')
p.write_text(s)
for entry in manifest:
 assert sha(Path(entry['path']))==entry['after'],f"Output differs from locally tested source: {entry['path']}"
 print('VERIFIED',entry['path'],entry['after'])
