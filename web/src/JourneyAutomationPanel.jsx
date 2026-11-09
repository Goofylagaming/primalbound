import React,{useEffect,useState} from 'react';
import {JOURNEY_LIMIT_DEFAULTS,validJourneyLimits,normalizeJourneyAutomation,captureJourneyRules} from './journeyAutomationState.js';
import {JOURNEY_PRESETS,journeyProfileReviewKey} from './journeyAutomationProfiles.js';
import './journeyAutomation.css';
const sameRules=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
export default function JourneyAutomationPanel({save,blocked,onAction,status}){
 const state=normalizeJourneyAutomation(save.journeyAutomation),current=captureJourneyRules(save);
 const [preset,setPreset]=useState('safe'),[name,setName]=useState(''),[replace,setReplace]=useState(''),[deleting,setDeleting]=useState(null);
 const [limits,setLimits]=useState(()=>({...state?.limits||JOURNEY_LIMIT_DEFAULTS})),[busy,setBusy]=useState(false),[message,setMessage]=useState('');
 const limitKey=JSON.stringify(state?.limits??null);
 useEffect(()=>{setLimits({...state?.limits||JOURNEY_LIMIT_DEFAULTS});},[limitKey]);
 const disabled=blocked||busy||Boolean(save.offlineJourney),valid=validJourneyLimits(limits);
 const matching=state&&(state.profiles.find(profile=>sameRules(profile.rules,current))||JOURNEY_PRESETS.find(profile=>sameRules(profile.rules,current)));
 async function act(action){
  if(disabled)return;
  setBusy(true);setMessage('');
  try{const result=await onAction({...action,expected:journeyProfileReviewKey(save)});setMessage(result?.reason||'Unable to update Journey profiles.');if(result?.ok){setDeleting(null);if(action.kind==='save'){setName('');setReplace('');}}}
  catch{setMessage('Journey profiles could not load. Your previous rules were kept.');}
  finally{setBusy(false);}
 }
 function number(key,event){const value=event.target.value===''?'':event.target.valueAsNumber;setLimits(previous=>({...previous,[key]:value}));}
 return <section className="panel journey-automation" aria-label="Auto Journey profiles">
  <div><span className="eyebrow">AUTOMATION 2.0</span><h2>Auto Journey profiles</h2><p>Apply reusable stop rules without switching your pack, spending resources or starting a battle. Auto Advance stays {save.autoAdvance?'ON':'OFF'}.</p></div>
  <p><strong>Current rules: {matching?.name||(state?'Custom':'Legacy settings')}</strong>{state?' · '+state.limits.maxBattles+' victories per session':' · Apply a preset or limits to enable a bounded session.'}</p>
  <div className="ja-preset"><label>Starter profile<select value={preset} onChange={event=>setPreset(event.target.value)}>{JOURNEY_PRESETS.map(item=><option key={item.id} value={item.id}>{item.name}</option>)}</select></label><button type="button" disabled={disabled} onClick={()=>act({kind:'preset',id:preset})}>Apply starter profile</button></div>
  <p>{JOURNEY_PRESETS.find(item=>item.id===preset)?.description}</p>
  <fieldset disabled={disabled}><legend>Session limits</legend><div className="ja-fields">
   <label>Maximum victories per session<input type="number" min="1" max="100" step="1" value={limits.maxBattles} onChange={event=>number('maxBattles',event)}/></label>
   <label>Stop after clearing stage (0 = off)<input type="number" min="0" max="10000" step="1" value={limits.targetStage} onChange={event=>number('targetStage',event)}/></label>
   <label>Gear storage stop percentage<input type="number" min="1" max="100" step="1" value={limits.storagePercent} onChange={event=>number('storagePercent',event)}/><small>Used when the gear storage stop below is enabled.</small></label>
   <label>Stored tonic reserve (0 = off)<input type="number" min="0" max="999" step="1" value={limits.tonicReserve} onChange={event=>number('tonicReserve',event)}/><small>Stops at or below this count. Stamina tonics are never consumed automatically.</small></label>
  </div><button type="button" disabled={disabled||!valid} onClick={()=>act({kind:'limits',limits})}>Apply session limits</button></fieldset>
  {!valid&&<p role="alert">Enter whole numbers within each displayed range. Existing limits stay active until you apply valid changes.</p>}
  <details><summary>Save and manage named profiles ({state?.profiles.length||0}/5)</summary><p>Profiles capture the applied session limits and the Cautious/Continuous, Guardian, tier, stamina, Health and storage controls below. They do not capture equipment, growth spending or your pack.</p>
   <div className="ja-fields"><label>Profile name<input maxLength="80" value={name} onChange={event=>setName(event.target.value)} placeholder="My careful frontier"/></label><label>Profile slot<select value={replace} onChange={event=>setReplace(event.target.value)}><option value="">Save as new profile</option>{state?.profiles.map(profile=><option key={profile.id} value={profile.id}>Replace {profile.name}</option>)}</select></label></div>
   <button type="button" disabled={disabled||!state||!name.trim()} onClick={()=>act({kind:'save',name,...(replace?{id:replace}:{})})}>Save current Journey profile</button>
   {state?.profiles.map(profile=><article className="ja-saved" key={profile.id}><div><strong>{profile.name}</strong><small>{profile.rules.autoMode==='continuous'?'Continuous':'Cautious'} · {profile.rules.maxBattles} victories{profile.rules.targetStage?' · target '+profile.rules.targetStage:''}</small></div><button type="button" disabled={disabled} onClick={()=>act({kind:'apply',id:profile.id})} aria-label={'Apply profile '+profile.name}>Apply</button>{deleting===profile.id?<><button type="button" disabled={disabled} onClick={()=>act({kind:'delete',id:profile.id})} aria-label={'Confirm delete profile '+profile.name}>Confirm delete</button><button type="button" onClick={()=>setDeleting(null)}>Keep profile</button></>:<button type="button" disabled={disabled} onClick={()=>setDeleting(profile.id)} aria-label={'Delete profile '+profile.name}>Delete</button>}</article>)}
  </details>
  {blocked&&<p>Finish or close the battle before changing profiles.</p>}{save.offlineJourney&&<p>Resolve or cancel the prepared Offline Journey before changing profiles.</p>}
  <p className="ja-help">A manually started frontier fight begins a fresh counter. Stops are checked between victories; defeat always ends the Journey. Closing or reloading does not resume a running battle. Offline Journey uses these limits too, with its existing maximum of 20 fights.</p>
  {status&&<p role="status" data-testid="journey-session-status"><strong>{status.completed} {status.completed===1?'victory':'victories'} this session.</strong> {status.reason}</p>}
  <p role="status" aria-live="polite" data-testid="journey-profile-message">{message}</p>
 </section>;
}
