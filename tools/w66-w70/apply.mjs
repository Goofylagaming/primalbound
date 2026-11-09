/** Deterministic private-branch integration against the inspected W65 source. */
import fs from 'node:fs';
import path from 'node:path';
import {createHash} from 'node:crypto';
import {pathToFileURL} from 'node:url';
const root=process.cwd(),read=p=>fs.readFileSync(path.join(root,p),'utf8');
const write=(p,value)=>{fs.mkdirSync(path.dirname(path.join(root,p)),{recursive:true});fs.writeFileSync(path.join(root,p),value);};
function replaceOnce(text,from,to,label){if(text.split(from).length!==2)throw Error('Expected exactly one '+label);return text.replace(from,to);}
const original=read('web/src/journey.js');
if(original.includes('W66 presentation facade')){console.log('W66 integration already applied; source left unchanged.');process.exit(0);}
const blob=createHash('sha1').update('blob '+Buffer.byteLength(original)+'\0').update(original).digest('hex');
if(blob!=='9a85134bd08aad5e4031908eafba62da145ebc30')throw Error('Journey source differs from the reviewed W65 base. Reconcile before applying.');
const baseline=await import(pathToFileURL(path.join(root,'web/src/journey.js')).href);
const additions=await import(pathToFileURL(path.join(root,'web/src/progressionMilestones.js')).href);
const rules=[...baseline.JOURNEY_GOALS,...additions.PROGRESSION_GOALS].map(g=>[g.id,g.metric,g.target,g.reward.bones,g.reward.essence,g.reward.shards]);
const prefix=original.slice(0,original.indexOf('export const JOURNEY_CHAPTERS'));
let body=original.slice(original.indexOf('const known='));
body=body.replaceAll('JOURNEY_GOALS','JOURNEY_RULES').replaceAll('journeyView','journeyStateView');
body=replaceOnce(body,'return {stages,wins:','return {...progressionStats(save,HABITATS),stages,wins:','Journey metric return');
write('web/src/journeyState.js',prefix+"import {progressionStats} from './progressionStats.js';\nimport {HABITATS} from './sanctuaryHabitats.js';\nexport const JOURNEY_RULES="+JSON.stringify(rules)+".map(([id,metric,target,bones,essence,shards])=>({id,metric,target,reward:{bones,essence,shards}}));\n"+body);
write('web/src/journey.js',`// W66 presentation facade: state-only startup imports use journeyState.js.
import {journeyStateView} from './journeyState.js';
import {PROGRESSION_CHAPTERS,PROGRESSION_GOALS} from './progressionMilestones.js';
export {freshJourney,normalizeJourney,journeyStats,observeJourney,pinJourney,claimJourney} from './journeyState.js';
export const JOURNEY_CHAPTERS=[...${JSON.stringify(baseline.JOURNEY_CHAPTERS)},...PROGRESSION_CHAPTERS];
export const JOURNEY_GOALS=[...${JSON.stringify(baseline.JOURNEY_GOALS)},...PROGRESSION_GOALS];
const metadata=new Map(JOURNEY_GOALS.map(g=>[g.id,g]));
export function journeyView(save){
 const state=journeyStateView(save),goals=state.goals.map(g=>({...metadata.get(g.id),...g})),byId=new Map(goals.map(g=>[g.id,g]));
 return {...state,goals,ready:state.ready.map(g=>byId.get(g.id)),focus:state.focus?byId.get(state.focus.id):null};
}
`);
const core=new Set(['freshJourney','normalizeJourney','journeyStats','observeJourney','pinJourney','claimJourney']);
for(const name of fs.readdirSync(path.join(root,'web/src')).filter(p=>/\.(js|jsx)$/.test(p)&&!['journey.js','journeyState.js'].includes(p))){
 const p='web/src/'+name,text=read(p);
 const next=text.replace(/import\s*\{([^}]+)\}\s*from\s*(["'])\.\/journey\.js\2/g,(match,names)=>names.split(',').map(n=>n.trim().split(/\s+as\s+/)[0]).every(n=>core.has(n))?match.replace('./journey.js','./journeyState.js'):match);
 if(next!==text){write(p,next);console.log('State-only import:',p);}
}
let sidebar=read('web/src/OutpostUI.jsx');
if(sidebar.split('journeyView(save)').length!==2)throw Error('Review sidebar Journey consumers before splitting presentation.');
sidebar=replaceOnce(sidebar,'import {journeyView} from "./journey.js";','import {journeyStateView as journeyView} from "./journeyState.js";','sidebar ready-count import');
write('web/src/OutpostUI.jsx',sidebar);
let journal=read('web/src/ExpeditionJournal.jsx');
journal=replaceOnce(journal,"const TrophyHall=lazy", "const ProgressionHub=lazy(()=>import('./ProgressionHub.jsx'));\nconst TrophyHall=lazy",'Journal lazy import');
journal=replaceOnce(journal,'<option value="hall">Trophy Hall</option>','<option value="progression">Legacy & Collections</option><option value="hall">Trophy Hall</option>','Journal mobile section');
journal=replaceOnce(journal,"<button type=\"button\" aria-pressed={view==='hall'}", "<button type=\"button\" aria-pressed={view==='progression'} onClick={()=>select('progression')}>Legacy & Collections</button><button type=\"button\" aria-pressed={view==='hall'}",'Journal navigation');
journal=replaceOnce(journal,"{view==='hall'?", "{view==='progression'?<Suspense fallback={<p role=\"status\">Opening Legacy & Collections…</p>}><ProgressionHub save={save} now={now} onClaim={onClaim} onPin={onPin} onNavigate={onNavigate}/></Suspense>:view==='hall'?",'Journal view');
// The inspected Journal mixes CRLF and LF. Emit one line-ending convention;
// keep git's whitespace gate enabled rather than treating CR as acceptable.
write('web/src/ExpeditionJournal.jsx',journal.replace(/\r\n/g,'\n'));
write('web/src/JourneyJournal.jsx',replaceOnce(read('web/src/JourneyJournal.jsx'),'Thirty lasting goals. Five chapters.','{v.total} lasting goals. {JOURNEY_CHAPTERS.length} chapters.','dynamic goal count'));
write('web/src/saveVersion.js',replaceOnce(read('web/src/saveVersion.js'),'SAVE_FORMAT_VERSION=30','SAVE_FORMAT_VERSION=31','save format upgrade'));
let store=read('server/cloud-save-store.mjs');
store="import {progressionTransitionProblem} from './progression-transition.mjs';\n"+store;
store=replaceOnce(store,'||difficultyTransitionProblem(before.rows[0].save_data,data);','||difficultyTransitionProblem(before.rows[0].save_data,data)||progressionTransitionProblem(before.rows[0].save_data,data);','cloud progression guard');
write('server/cloud-save-store.mjs',store);
write('web/tests/fixtures/w65-journey-goals.json',JSON.stringify(baseline.JOURNEY_GOALS,null,2)+'\n');
write('web/tests/progression.integration.test.mjs',read('tools/w66-w70/progression.integration.test.mjs'));
write('server/tests/progression-transition.test.mjs',read('tools/w66-w70/progression-transition.test.mjs'));
write('web/update-notes.json',read('tools/w66-w70/update-notes.json'));
console.log('Integrated 15 permanent goals, lazy planning UI, save format 31 and cloud transition protection.');
