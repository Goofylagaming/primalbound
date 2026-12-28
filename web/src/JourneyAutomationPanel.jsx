import React,{useState} from 'react';
import {flushSync} from 'react-dom';
import {Compass,Shield,Clock,Bookmark,Check} from 'lucide-react';
import {JOURNEY_PROFILES,applyJourneyProfile,journeyProfileId} from './journeyProfiles.js';
import {captureJourneyLoadout,applyJourneyLoadout} from './journeyLoadout.js';
import './journeyAutomation.css';
import './stoneWildJourney.css';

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
 const capHours=12+2*Math.min(6,(save.stage/1000|0)),capFights=capHours*60;
 const elapsedFights=held&&Number.isFinite(tick)&&Number.isFinite(save.offlineJourney.at)?Math.min(capFights,Math.max(0,Math.floor((tick-save.offlineJourney.at)/60000))):0;
 const savedMembers=save.journeyLoadout?.members?.length||0;
 return <section className="panel ja-panel sw-journey-controls" aria-label="Auto Journey profiles and rules">
  <header className="sw-journey-control-heading"><div><span className="sw-journey-paper"><Compass size={14}/> Your expedition plan</span><h2>Auto Journey 2.0</h2><p>Choose how careful to be, then change the rules if you want. This is for fighting new stages, not for repeating old ones or the Rift.</p></div><span className={'sw-journey-running'+(save.autoAdvance?' enabled':'')}>{save.autoAdvance?<Check size={16}/>:<Shield size={16}/>}Auto Advance {save.autoAdvance?'enabled':'off'}</span></header>
  <dl className="sw-journey-control-summary" aria-label="Current Journey settings"><div><dt>Current rules</dt><dd>{current?.name||'Custom'}</dd></div><div><dt>Target stage</dt><dd>{save.journeyStopStage>0?save.journeyStopStage.toLocaleString('en-AU'):'No target stop'}</dd></div><div><dt>Offline Journey</dt><dd>{held?'Prepared · rules locked':'Not prepared'}</dd></div></dl>
  <p className="sw-journey-message" role="status">{message}</p>
  <section className="ja-profiles" aria-label="Journey profile preview">
   <div><span className="sw-journey-paper">01 · Choose a profile</span><label>Journey profile<select aria-label="Journey profile" value={selected} onChange={e=>{setSelected(e.target.value);setMessage('');}}>{JOURNEY_PROFILES.map(p=><option key={p.id} value={p.id}>{p.name}</option>)}</select></label><p>Selecting a profile previews its rules. Apply it when you are ready.</p></div>
   <div className="sw-journey-profile-preview"><h3>{profile.name}</h3><p>{profile.description}</p><dl className="sw-journey-profile-rules"><div><dt>Mode</dt><dd>{profile.rules.autoMode==='continuous'?'Continuous':'Cautious'}</dd></div><div><dt>Health stop</dt><dd>{profile.rules.healthStop?profile.rules.healthStop+'%':'Off'}</dd></div><div><dt>Stamina reserve</dt><dd>{profile.rules.staminaStop||'Off'}</dd></div><div><dt>Storage threshold</dt><dd>{profile.rules.journeyStoragePercent}%</dd></div><div><dt>Fight limit</dt><dd>{profile.rules.journeyRunLimit}</dd></div><div><dt>Power margin</dt><dd>{profile.rules.journeyPowerMargin?profile.rules.journeyPowerMargin+'%':'Normal mode rules'}</dd></div></dl>
    <button type="button" className="sw-journey-apply" disabled={held||battleActive||battlePreparing} onClick={()=>commit(s=>applyJourneyProfile(s,selected,context),'Profile applied. Auto Advance, target stage, pack, Auto Equip and paid Growth settings were kept.')}>Apply Journey profile</button>
   </div>
  </section>
  <p className="sw-journey-rule-note">Current rules: <strong>{current?.name||'Custom'}</strong>. Applying a profile never starts a fight, turns on Auto Advance, changes your target stage, equips gear or spends Bones.</p>
  {held&&<p className="sw-journey-lock-note"><Clock size={17}/>Prepared Offline Journey: rules are locked until you resolve or cancel it.</p>}
  {(battleActive||battlePreparing)&&<p className="sw-journey-lock-note"><Shield size={17}/>Close the current battle before applying a profile, applying a saved setup or managing Offline Journey.</p>}
  <fieldset disabled={held} className="ja-rules sw-journey-live-rules"><legend>Live Journey rules</legend>
   <div className="sw-journey-rule-group"><h3><Compass size={17}/> Progression</h3><p>Decide when your pack advances and where the journey ends.</p>
    {check('autoAdvance','Enable Auto Advance')}
    <label>Advancement mode<select aria-label="Advancement mode" value={save.autoMode==='continuous'?'continuous':'cautious'} onChange={e=>edit('autoMode',e.target.value)}><option value="cautious">Cautious</option><option value="continuous">Continuous</option></select><small>Cautious requires Pack Power above enemy threat. Continuous can continue into a defeat; a chosen power margin still applies.</small></label>
    {check('guardianStop','Stop before Elites and bosses')}{check('tierStop','Stop before a new Expedition Tier')}
    {number('journeyStopStage','Stop after clearing stage',10000,'0 = off. This is a global campaign stage; the target fight is included.')}
    {number('journeyRunLimit','Maximum fights per Journey',100,'0 = no extra limit. Includes the manually started fight. A new manual start resets the counter. Offline Journey follows the away cap instead of a fixed 20 fights.')}
   </div>
   <div className="sw-journey-rule-group"><h3><Shield size={17}/> Pack and supplies</h3><p>Set the conditions your pack must meet before continuing.</p>
    {number('journeyPowerMargin','Required power margin %',100,'0 = normal mode rules. Otherwise Pack Power must exceed threat by more than this percentage; not a win guarantee.')}
    {number('healthStop','Remaining pack Health stop %',100,'0 = off. Stop at or below this percentage after a victory; no automatic healing.')}
    {number('staminaStop','Stamina reserve stop',100,'0 = off. Campaign battles do not spend stamina; this protects your chosen reserve for other activities.')}
    {check('storageStop','Stop when gear storage reaches its threshold')}
    {number('journeyStoragePercent','Gear storage threshold %',100,'0 = legacy 90% threshold. Newly earned drops are counted before continuing. No items are salvaged automatically.')}
   </div>
  </fieldset>
  <div className="sw-journey-preparations">
   <section className="ja-offline" aria-label="Offline Journey"><span className="sw-journey-paper"><Clock size={14}/> Away from the outpost</span><h3>Offline Journey</h3><p>Prepare the current frontier and pack. One fight is resolved per elapsed minute, up to {capHours} hours. Target, run limit and stop rules also apply. Do not change the pack or equipment while a run is prepared.</p>
    {held?<><div className="sw-journey-offline-allowance"><strong>{elapsedFights} / {capFights}</strong><span>Fights allowed by elapsed time</span><small>Your stop rules and battle results determine how many can be completed. Time past the away cap is not fought.</small></div><div className="sw-journey-control-actions"><button type="button" className="sw-journey-apply" disabled={battleActive||battlePreparing||tick-save.offlineJourney.at<60000} onClick={()=>onOfflineJourney('settle')}>Resolve offline fights</button><button type="button" disabled={battleActive||battlePreparing} onClick={()=>onOfflineJourney('cancel')}>Cancel offline Journey</button></div></>:<><p className="sw-journey-preparation-state">{save.autoAdvance?'Your current pack and rules will be held for this run.':'Enable Auto Advance in Live Journey rules to prepare a run.'}</p><button type="button" className="sw-journey-apply" disabled={battleActive||battlePreparing||!save.autoAdvance} onClick={()=>onOfflineJourney('arm')}>Prepare offline Journey</button></>}
   </section>
   <section className="sw-journey-loadout" aria-label="Saved Journey setup"><span className="sw-journey-paper"><Bookmark size={14}/> Keep your plan</span><h3>Saved Journey setup</h3><p>Save the current formation and stop rules together. Existing loadouts remain compatible. Applying a loadout does not restore Auto Equip or paid Growth settings.</p>
    <p className="sw-journey-preparation-state">{save.journeyLoadout?`${savedMembers} companion${savedMembers===1?'':'s'} in your saved formation.`:'No Journey setup saved yet.'}</p>
    <div className="sw-journey-control-actions"><button type="button" disabled={battlePreparing} onClick={()=>commit(s=>({ok:true,save:captureJourneyLoadout(s)}),'Journey loadout saved without changing your pack.')}>Save Journey loadout</button><button type="button" className="sw-journey-apply" disabled={battleActive||battlePreparing||!loadout.ok} onClick={()=>commit(s=>applyJourneyLoadout(s,context),'Journey loadout applied.')}>Apply Journey loadout</button></div>
    {save.journeyLoadout&&!loadout.ok&&<p className="sw-journey-lock-note">{loadout.reason}</p>}
   </section>
  </div>
  <details className="sw-journey-optional"><summary>Optional equipment and Growth automation</summary><p>These existing opt-ins are separate from profiles. Auto Growth can spend Bones after you win a new stage, but always keeps the amount you choose.</p><fieldset disabled={held} className="ja-rules">
   {check('journeyEquip','Auto Equip after winning new stages')}
   {number('journeyGrowthReserve','Auto Growth Bones reserve',Number.MAX_SAFE_INTEGER,'0 = off. A profile never enables or changes this spending option.')}
  </fieldset></details>
 </section>;
}
