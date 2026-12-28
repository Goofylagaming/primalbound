import React,{useEffect,useMemo,useRef,useState} from 'react';
import {Hammer,Lock,FlaskConical,Shield,Swords,Star,Search,Pin,Leaf,Coins,Mountain,Clock3,Check,ArrowRight,ArrowUpRight,Info} from 'lucide-react';
import {recipeNote} from './recipeNotes.js';
import {RECIPES,CRAFT_QUANTITIES,craftingReviewKey,normalizeWorkshop,workshopQueueSlots} from './craftingState.js';
import {RECIPE_CATEGORIES,recipeBook,craftingPlan} from './workshopPlanner.js';
import {formatWait} from './outpostView.js';
import './workshopPlanner.css';
import {workshopFamily,workshopFamilies} from './workshopFamilies.js';
import './workbench.css';
const number=n=>Math.floor(n||0).toLocaleString('en-AU');
const materialIcons={bones:Coins,herbs:Leaf,stones:Mountain,insight:FlaskConical};
const kindIcons={fang:Swords,hide:Shield,relic:Star,tonic:FlaskConical,upgrade:Hammer};

export default function WorkshopRecipeBook({save,now,recipeId,quantity,onRecipe,onQuantity,onQueue,onGoal,onSource,onCollect,focusRecipe=null,children}){
 const detailRef=useRef(null);
 useEffect(()=>{if(focusRecipe&&focusRecipe===recipeId){detailRef.current?.scrollIntoView({block:'start'});detailRef.current?.focus({preventScroll:true});}},[focusRecipe,recipeId]);
 const [family,setFamily]=useState('all');
 const [search,setSearch]=useState(''),[category,setCategory]=useState('all'),[status,setStatus]=useState('all'),[review,setReview]=useState(null);
 const plan=useMemo(()=>craftingPlan(save,recipeId,quantity,now),[save,recipeId,quantity,now]);
 const rows=useMemo(()=>recipeBook(save,{search,category,status},now),[save,search,category,status,now]);
 const all=useMemo(()=>recipeBook(save,{},now),[save,now]);
 const {quote,recipe,gear,stats,materials}=plan,work=normalizeWorkshop(save.workshop),queueSlots=workshopQueueSlots(save);
 const key=craftingReviewKey(quote,work.serial);
 useEffect(()=>setReview(null),[key]);
 // Do not close merely because a balance increased. Confirmation still checks the latest balance.
 const next=all.find(r=>!r.unlocked),families=workshopFamilies(all),visible=rows.filter(row=>family==='all'||workshopFamily(row)===family);
 function selectRecipe(id){onRecipe(id);setReview(null);}
 return <div className="wk-crafting-layout">
  <nav className="wk-family-rail" aria-label="Workshop equipment families"><span className="op-kicker">RECIPE COLLECTIONS</span>{families.map(f=><button type="button" key={f.id} aria-pressed={family===f.id} onClick={()=>setFamily(f.id)}><Hammer size={19}/><span><strong>{f.label}</strong><small>{f.unlocked} / {f.count} unlocked</small></span></button>)}<p>Collections organise recipes. Crafting levels, cleared stages and blueprints still control unlocks.</p></nav>
  <section className="cs-panel wp-book" aria-label="Workshop recipe book">
   <div className="cs-panel-heading"><Hammer size={18}/><h3>Recipe book</h3><span>{all.filter(r=>r.unlocked).length}/{RECIPES.length} unlocked</span></div>
   <div className="wp-tools"><label className="wp-search"><Search size={16}/><input aria-label="Search crafting recipes" placeholder="Find equipment, a relic or tonic…" value={search} onChange={e=>setSearch(e.target.value)}/></label>
    <label><span>Show</span><select aria-label="Recipe availability" value={status} onChange={e=>setStatus(e.target.value)}><option value="all">All unlock levels</option><option value="unlocked">Unlocked</option><option value="ready">Can craft one now</option></select></label></div>
   <div className="wp-categories" aria-label="Recipe categories">{RECIPE_CATEGORIES.map(c=><button type="button" key={c.id} aria-pressed={category===c.id} onClick={()=>setCategory(c.id)}>{c.label}</button>)}</div>
   <div className="wp-result-label" role="status">{visible.length} recipes shown · gear unlocks after its listed campaign stage is cleared</div>
   <div className="wp-recipes">{visible.map(({recipe:r,gear:g,kind,unlocked,craftable})=>{const Icon=kindIcons[kind]||Hammer;return <button type="button" key={r.id} aria-pressed={recipeId===r.id} aria-label={`Select ${r.name}`} onClick={()=>selectRecipe(r.id)} className={recipeId===r.id?'is-selected':''}><span className={'wp-recipe-icon rarity-'+(g?.rarity||'Common').toLowerCase()}><Icon size={20}/></span><span><strong>{r.name}</strong><small>Lv {r.level}{g?' · '+g.rarity:''}</small></span>{!unlocked?<Lock size={14} aria-label="Locked"/>:craftable?<Check size={14} aria-label="Can craft one"/>:null}</button>;})}</div>
   {!visible.length&&<div className="wp-empty"><p>No matching recipes.</p><button type="button" className="op-button" onClick={()=>{setSearch('');setCategory('all');setStatus('all');setFamily('all');}}>Reset recipe filters</button></div>}
   {next&&<div className="wp-next"><Star size={15}/><span>Next locked recipe: <b>{next.recipe.name}</b> · Crafting {next.recipe.level}, {next.gear?'Clear stage ':'Stage '}{next.recipe.stage}</span><button type="button" onClick={()=>{setFamily('all');selectRecipe(next.recipe.id);}}>Preview</button></div>}
  </section>
  <section ref={detailRef} tabIndex={-1} className="cs-panel cs-recipe-detail wp-detail" aria-label="Crafting recipe details">
   <div className="cs-recipe-title"><div><span className="op-kicker">{gear?`${gear.rarity.toUpperCase()} ${RECIPE_CATEGORIES.find(c=>c.id===gear.slot)?.label.toUpperCase()}`:recipe.output==='tonic'?'CONSUMABLE':'CAMP UPGRADE'}</span><h3>{recipe.name}</h3></div><span>Crafting {recipe.level} · {gear?'Clear stage ':'Stage '}{recipe.stage}</span></div><p>{recipeNote(recipe)}</p>
   {gear&&<div className="wp-gear-stats"><span><Swords size={16}/><b>{stats.attack}</b> Attack</span><span><Shield size={16}/><b>{stats.hp}</b> Health</span><small>Level 1 output · no equipment is replaced automatically</small></div>}
   <div className="wp-batch"><label>Batch size<select aria-label="Crafting batch size" value={quantity} onChange={e=>{onQuantity(Number(e.target.value));setReview(null);}}>{CRAFT_QUANTITIES.map(n=><option value={n} key={n}>{n} × items</option>)}</select></label><button type="button" className="op-button" disabled={!plan.largest} onClick={()=>{onQuantity(plan.largest);setReview(null);}}>Largest ready batch{plan.largest?` · ${plan.largest}×`:''}</button></div>
   <section className="wp-materials" aria-label="Materials planner"><div className="wp-materials-title"><h4>Materials planner</h4><span>{plan.materialReady?'Supplies covered':'Build up your supplies'}</span></div>
    <div className="wp-material-head" aria-hidden="true"><span>Material</span><span>Have</span><span>Need</span><span>Short</span></div>
    {materials.map(m=>{const Icon=materialIcons[m.id];return <div className="wp-material" key={m.id}><div className="wp-material-row"><strong><Icon size={15}/>{m.name}</strong><span>{m.validBalance?number(m.held):'Check save'}</span><span>{number(m.needed)}</span><b className={m.missing?'is-short':''}>{m.validBalance?m.missing?number(m.missing):'✓':'—'}</b></div>
     {m.id==='insight'&&m.missing>0&&<p className="wp-pending">Earn Research Insight from fossil discoveries, duplicates, archive milestones and Ancient Hunts. It cannot be idle-gathered.</p>}
     {m.pending>0&&<p className="wp-pending">{number(m.pending)} pending from gathering — not spendable until collected.{m.afterCollection===0&&m.missing>0?' Collection covers this material.':''}</p>}
     {m.missing>0&&m.validBalance&&m.source&&<div className="wp-source"><div><strong>{m.source.activity.name}</strong><small>{number(m.source.cycles)} complete actions · {formatWait(m.source.durationMs)} gathering{m.source.collectionWindows>1?` · ${m.source.collectionWindows} collection windows`:''}</small></div><button type="button" onClick={()=>onSource(m.source.activity)} aria-label={'View '+m.source.activity.name}>View source<ArrowUpRight size={14}/></button></div>}
    </div>;})}
    {materials.some(m=>m.pending>0)&&<button type="button" className="op-button wp-collect" onClick={onCollect}>Collect pending gathering</button>}
    <p className="wp-note"><Info size={13}/>Estimates start from fresh cycles at your best currently unlocked location, including mastery. Uncollected supplies and paused time are excluded. Only one gathering skill runs at once; collect before the away cap, 12 hours at the start and up to 24 hours from campaign stage 6,000. Viewing a source does not switch your gathering team.</p>
   </section>
   <div className="cs-order-preview"><span><Clock3 size={14}/>{formatWait(quote.durationMs)} crafting</span><span><Star size={14}/>{number(quote.xp)} XP on collection</span>{gear&&<span>{plan.freeSlots} gear slots free · {quantity} needed</span>}</div>
   <div className="wp-queue-capacity"><strong>Crafting queue</strong><span>{work.queue.length} / {queueSlots} slots reserved</span><small>{queueSlots<3?"More slots unlock through Crafting progression and the Artisan Workbench.":"Maximum queue capacity unlocked."}</small></div><div className="wp-main-actions"><button type="button" className="op-button" aria-pressed={plan.tracked} onClick={()=>onGoal(plan.tracked?null:recipe.id,quantity)}><Pin size={15}/>{plan.tracked?'Untrack recipe':'Track crafting goal'}</button><button type="button" className="op-button op-button-primary" disabled={!quote.ok} onClick={()=>setReview(key)}><Hammer size={16}/>Review crafting order</button></div>
   {!quote.ok&&<p className="cs-requirement" role="status">{quote.reason}</p>}
   {review===key&&<section className="wp-review" role="group" aria-label="Confirm crafting order"><h4>Ready to craft {quantity} × {recipe.name}?</h4><p>{materials.map(m=>number(m.needed)+' '+m.name).join(' + ')} will be reserved. The complete batch takes {formatWait(quote.durationMs)}. Nothing is spent until you confirm.</p><div><button type="button" className="op-button" onClick={()=>setReview(null)}>Keep planning</button><button type="button" className="op-button op-button-primary" disabled={!quote.ok} onClick={()=>{onQueue(recipe.id,quantity,key);setReview(null);}}>Add to crafting queue<ArrowRight size={15}/></button></div></section>}
   <p className="cs-footnote">Time reductions: {quote.masteryPercent}% mastery, then {quote.facilityPercent}% Artisan Workbench. The reviewed time already includes both. Existing orders keep their original finish time.</p>
   <p className="cs-footnote">Queued batches reserve materials immediately and run sequentially, including while you are offline. Unfinished orders can be cancelled for a full material refund; completed gear remains safely queued if your Armoury fills. Tracking a goal is only a bookmark. Mutant sets and expedition artifacts remain hunt rewards.</p>
  </section>
  <aside className="wk-active-work" aria-label="Active workshop orders"><div className="wk-column-label">IN THE WORKSHOP</div>{children}</aside>
 </div>;
}
