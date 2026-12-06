import test from 'node:test';
import assert from 'node:assert/strict';
import {newSave} from '../src/game.js';
import {MAX_GROWTH} from '../src/growth.js';
import {trainGrowthBulk,awakenPrime} from '../src/growthActions.js';
import {trainPrimeGrowth} from '../src/primeGrowth.js';
import {TRAINING_TARGETS,trainingPlan} from '../src/trainingPlanner.js';
const now=1793184000000;
function prepared(level=1,primeGrowth=0){const s=newSave(now);s.bones=100000000;s.essence=1000;s.stage=10001;const d=s.dinos.find(d=>d.id==='rex');d.level=level;d.prime=level===100;d.primeGrowth=primeGrowth;for(let i=1;i<=4;i++)s.primeTrials.clears['prime-trial-'+i]=1;return s;}
function purchase(save,target){let s=save;while(s.dinos.find(d=>d.id==='rex').level<Math.min(100,target)){const r=trainGrowthBulk(s,['rex'],1);assert.equal(r.ok,true);s=r.save;}if(target>100){if(!s.dinos.find(d=>d.id==='rex').prime){const r=awakenPrime(s,'rex');assert.equal(r.ok,true);s=r.save;}while(s.dinos.find(d=>d.id==='rex').primeGrowth<target-100){const r=trainPrimeGrowth(s,'rex',1,now);assert.equal(r.ok,true);s=r.save;}}return s;}

test('every natural level/milestone forecast matches complete actual purchases without touching the source save',()=>{
 let cases=0;for(let level=1;level<100;level++)for(const target of TRAINING_TARGETS.filter(t=>t<=100&&t>level)){const s=prepared(level),before=JSON.stringify(s),q=trainingPlan(s,'rex',target,now),after=purchase(s,target);assert.equal(q.ok,true);assert.equal(q.bones,s.bones-after.bones,level+' to '+target);assert.equal(q.essence,0);assert.equal(q.primeBones,0);assert.equal(JSON.stringify(s),before);cases++;}assert.ok(cases>500);
});

test('every current Prime percentage and later tier matches actual gated Prime purchases',()=>{
 let cases=0;for(let prime=0;prime<100;prime++)for(const target of TRAINING_TARGETS.filter(t=>t>100+prime)){const s=prepared(100,prime),q=trainingPlan(s,'rex',target,now),after=purchase(s,target);assert.equal(q.bones,s.bones-after.bones);assert.equal(q.naturalBones,0);assert.equal(q.essence,0);assert.deepEqual(q.gates,[]);assert.equal(q.ready,true);cases++;}assert.equal(cases,250);
});

test('future Prime budgets include remaining natural training and one awakening, while actual unlocks remain closed',()=>{
 const s=prepared(25);s.stage=10;s.primeTrials.clears={};s.bones=11924;s.essence=0;const before=JSON.stringify(s),q=trainingPlan(s,'rex',200,now),legal=prepared(25),after=purchase(legal,200);assert.equal(q.bones,legal.bones-after.bones);assert.equal(q.essence,10);assert.equal(q.essence,legal.essence-after.essence);assert.equal(q.gates.length,4);assert.equal(q.ready,false);assert.equal(q.bonesShortfall,q.bones-s.bones);assert.equal(q.essenceShortfall,10);assert.equal(JSON.stringify(s),before);assert.equal(trainPrimeGrowth(s,'rex',1,now).ok,false);
});

test('partial Trial unlocks and legacy dormant awakenings retain their real requirements',()=>{
 const s=prepared(100);s.primeTrials.clears={'prime-trial-1':1};assert.equal(trainingPlan(s,'rex',125,now).ready,true);const q=trainingPlan(s,'rex',150,now);assert.equal(q.ready,false);assert.match(q.gates.join(' '),/Rank 2/);s.dinos[0].level=50;const dormant=trainingPlan(s,'rex',125,now);assert.equal(dormant.essence,0);assert.match(dormant.gates.join(' '),/100% natural/);assert.doesNotMatch(dormant.gates.join(' '),/Awaken/);
});

test('only exact owned IDs and future catalogue targets can be planned; balances and clock changes are re-read',()=>{
 const s=prepared(25);assert.equal(trainingPlan(s,'missing',50,now).ok,false);for(const target of [25,26,101,201,'50',NaN,null])assert.equal(trainingPlan(s,'rex',target,now).ok,false);s.dinos[0].owned=false;assert.equal(trainingPlan(s,'rex',50,now).ok,false);s.dinos[0].owned=true;s.bones=1;const a=trainingPlan(s,'rex',50,now);s.bones=a.bones;assert.equal(trainingPlan(s,'rex',50,now).bonesShortfall,0);assert.equal(trainingPlan(s,'rex',125,NaN).ok,false);assert.equal(trainingPlan(s,'rex',50,NaN).ok,true);const b=structuredClone(s.dinos[0]);b.id='bred-twin';b.speciesId='rex';b.name=s.dinos[0].name='Twins';b.level=1;s.dinos.push(b);assert.notEqual(trainingPlan(s,b.id,50,now).bones,trainingPlan(s,'rex',50,now).bones);assert.equal(trainingPlan(prepared(MAX_GROWTH,100),'rex',200,now).ok,false);
});

test('the real planner renders honest locked budgets and completed-cap text without purchase controls',async()=>{
 const {createServer}=await import('vite'),{fileURLToPath}=await import('node:url'),React=await import('react'),{renderToStaticMarkup}=await import('react-dom/server');const vite=await createServer({root:fileURLToPath(new URL('..',import.meta.url)),logLevel:'silent',server:{middlewareMode:true,hmr:false,watch:null}});try{const {default:Panel}=await vite.ssrLoadModule('/src/TrainingPlanner.jsx');let s=prepared(100);s.stage=10;s.primeTrials.clears={};const html=renderToStaticMarkup(React.createElement(Panel,{save:s,dino:s.dinos[0]}));assert.match(html,/Future goal/);assert.match(html,/308,000/);assert.match(html,/Clear the full campaign/);assert.doesNotMatch(html,/<button/);s=prepared(100,100);assert.match(renderToStaticMarkup(React.createElement(Panel,{save:s,dino:s.dinos[0]})),/Training complete/);}finally{await vite.close();}
});
