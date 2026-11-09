import React,{useState} from 'react';
import {flushSync} from 'react-dom';
import {JOURNEY_PROFILES,applyJourneyProfile,journeyProfileId} from './journeyProfiles.js';
import {captureJourneyLoadout,applyJourneyLoadout} from './journeyLoadout.js';
import './journeyAutomation.css';

export default function JourneyAutomationPanel({save,setSave,battleActive,battlePreparing,onOfflineJourney,tick}){
 const [selected,setSelected]=useState('balanced'),[message,setMessage]=useState('');
 const profile=JOURNEY_PROFILES.find(p=>p.id===selected),held=Boolean(save.offlineJourney);
 const context={battleActive,battlePreparing};
 const current=JOURNEY_PROFILES.find(p=>p.id===journeyProfileId(save));
 function commit(action,success){let result;flushSync(()=>setSave(previous=>{result=action(previous);return result.ok?result.save:previous;}));setMessage(result?.ok?success:result?.reason||'Settings were not changed.');}
 function edit(key,value){commit(previous=>previous.offlineJourney?{ok:false,reason:'Resolve or cancel the prepared Offline Journey first.'}:{ok:true,save:{...previous,[key]:value}},'Journey settings updated. No fight was started.');}
 function number(key,label,max,help){return <label>{label}<input aria-label={label} type="number" min="0" max={max} step="1" value={save[key]??0} onChange={e=>{const value=e.target.valueAsNumber;if(Number.isSafeInteger(value)&&value>=0&&value<=max)edit(key,value);else if(e.target.value==='')edit(key,0);}}/>{help&&<small>{help}</small>}</label>;}
 function check(key,label){return <label className="ja-check"><input type="checkbox" checked={save[key]===true} onChange={e=>edit(key,e.target.checked)}/>{label}</label>;}
 const loadout=applyJourneyLoadout(save,context);
 return <section className="panel ja-panel" aria-label="Auto Journey profiles and rules">
  <h2>Auto Journey 2.0</h2><p>Choose a safety profile, then adjust its rules. These control campaign frontier progression—not repeat farming or Rift runs.</p>
  <p role="status">{message}</p>
  <div className="ja-profiles"><label>Journey profile<select aria-label="Journey profile" value={selected} onChange={e=>{setSelected(e.target.value);setMessage('');}}>{JOURNEY_PROFILES.map(p=><option key={p.id} value={p.id}>{p.name}</option>)}</select></label>
   <div><strong>{profile.name}</strong><p>{profile.description}</p><p>Mode: {profile.rules.autoMode}. Health stop: {profile.rules.healthStop||'off'}{profile.rules.healthStop?'%':''}. Stamina stop: {profile.rules.staminaStop||'off'}. Storage: {profile.rules.journeyStoragePercent}%. Limit: {profile.rules.journeyRunLimit} fights.</p>
    <button type="button" disabled={held||battleActive||battlePreparing} onClick={()=>commit(s=>applyJourneyProfile(s,selected,context),'Profile applied. Auto Advance, target stage, pack, Auto Equip and paid Growth settings were kept.')}>Apply Journey profile</button>
   </div></div>
  <p>Current rules: <strong>{current?.name||'Custom'}</strong>. Applying a profile never starts a fight, turns on Auto Advance, changes your target stage, equips gear or spends Bones.</p>
  {held&&<p>Prepared Offline Journey: rules are locked until you resolve or cancel it.</p>}
  <fieldset disabled={held} className="ja-rules"><legend>Live Journey rules</legend>
   {check('autoAdvance','Enable Auto Advance')}
   <label>Advancement mode<select aria-label="Advancement mode" value={save.autoMode==='continuous'?'continuous':'cautious'} onChange={e=>edit('autoMode',e.target.value)}><option value="cautious">Cautious</option><option value="continuous">Continuous</option></select><small>Cautious requires Pack Power above enemy threat. Continuous can continue into a defeat; a chosen power margin still applies.</small></label>
   {check('guardianStop','Stop before Elites and bosses')}{check('tierStop','Stop before a new Expedition Tier')}
   {number('journeyStopStage','Stop after clearing stage',10000,'0 = off. This is a global campaign stage; the target fight is included.')}
   {number('journeyRunLimit','Maximum fights per Journey',100,'0 = no extra limit. Includes the manually started fight. A new manual start resets the counter; Offline Journey remains capped at 20.')}
   {number('journeyPowerMargin','Required power margin %',100,'0 = normal mode rules. Otherwise Pack Power must exceed threat by more than this percentage; not a win guarantee.')}
   {number('healthStop','Remaining pack Health stop %',100,'0 = off. Stop at or below this percentage after a victory; no automatic healing.')}
   {number('staminaStop','Stamina reserve stop',100,'0 = off. Campaign battles do not spend stamina; this protects your chosen reserve for other activities.')}
   {check('storageStop','Stop when gear storage reaches its threshold')}
   {number('journeyStoragePercent','Gear storage threshold %',100,'0 = legacy 90% threshold. Newly earned drops are counted before continuing. No items are salvaged automatically.')}
  </fieldset>
  <section className="ja-offline" aria-label="Offline Journey"><h3>Offline Journey</h3><p>Prepare the current frontier and pack. Resolve up to 20 fights, one per elapsed minute. Target, run limit and stop rules also apply. Do not change the pack or equipment while a run is prepared.</p>
   {held?<><button type="button" disabled={battleActive||battlePreparing||tick-save.offlineJourney.at<60000} onClick={()=>onOfflineJourney('settle')}>Resolve offline fights</button><button type="button" disabled={battleActive||battlePreparing} onClick={()=>onOfflineJourney('cancel')}>Cancel offline Journey</button></>:<button type="button" disabled={battleActive||battlePreparing||!save.autoAdvance} onClick={()=>onOfflineJourney('arm')}>Prepare offline Journey</button>}
  </section>
  <h3>Saved Journey setup</h3><p>Save the current formation and stop rules together. Existing loadouts remain compatible. Applying a loadout does not restore Auto Equip or paid Growth settings.</p>
  <button type="button" disabled={battlePreparing} onClick={()=>commit(s=>({ok:true,save:captureJourneyLoadout(s)}),'Journey loadout saved without changing your pack.')}>Save Journey loadout</button>
  <button type="button" disabled={battleActive||battlePreparing||!loadout.ok} onClick={()=>commit(s=>applyJourneyLoadout(s,context),'Journey loadout applied.')}>Apply Journey loadout</button>
  {save.journeyLoadout&&!loadout.ok&&<p>{loadout.reason}</p>}
  <details><summary>Optional equipment and Growth automation</summary><p>These existing opt-ins are separate from profiles. Auto Growth can spend Bones after a frontier victory, but never below the chosen reserve.</p><fieldset disabled={held} className="ja-rules">
   {check('journeyEquip','Auto Equip after frontier victories')}
   {number('journeyGrowthReserve','Auto Growth Bones reserve',Number.MAX_SAFE_INTEGER,'0 = off. A profile never enables or changes this spending option.')}
  </fieldset></details>
 </section>;
}
