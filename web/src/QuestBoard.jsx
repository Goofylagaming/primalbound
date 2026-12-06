import React,{useMemo,useState} from 'react';
import {Check,Lock,Coins,Zap,Flag,Award} from 'lucide-react';
import {QUEST_CHAINS,QUESTS,BANNERS,questView,claimQuest,equipQuestCosmetic} from './questChains.js';
import {money} from './game.js';
import './questBoard.css';

const number=n=>Math.floor(n||0).toLocaleString('en-AU');
function Reward({quest}){
 const {bones=0,essence=0}=quest.reward;
 return <span className="qb-reward">{bones>0&&<span><Coins size={13}/>{money(bones)} Bones</span>}{essence>0&&<span><Zap size={13}/>{essence} Prime</span>}{quest.title&&<span><Award size={13}/>Title: {quest.title}</span>}{quest.banner&&<span><Flag size={13}/>{BANNERS[quest.banner].name}</span>}</span>;
}
function QuestRow({quest,onClaim}){
 const percent=quest.have/quest.target*100;
 return <li className={'qb-quest is-'+quest.status}><span className="qb-state" aria-hidden="true">{quest.status==='claimed'?<Check size={16}/>:quest.status==='locked'?<Lock size={15}/>:null}</span>
  <div><strong>{quest.name}</strong><p>{quest.text}</p><Reward quest={quest}/>
   <div className="qb-meter" role="progressbar" aria-label={quest.name+' progress'} aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round(percent)}><span style={{width:percent+'%'}}/></div>
   <small>{number(quest.have)} / {number(quest.target)}</small></div>
  {quest.status==='ready'?<button type="button" className="op-button op-button-primary" onClick={()=>onClaim(quest.id)}>Claim</button>:<span className="qb-tag">{quest.status==='claimed'?'Claimed':quest.status==='locked'?'Locked':'In progress'}</span>}
 </li>;
}
export default function QuestBoard({save,onSave}){
 const view=useMemo(()=>questView(save),[save]),[ready,setReady]=useState(false),[message,setMessage]=useState('');
 const byChain=id=>view.rows.filter(q=>q.chain===id);
 const claimed=view.rows.filter(q=>q.claimed).length,waiting=view.rows.filter(q=>q.status==='ready').length;
 function claim(id){
  let result;
  onSave(previous=>{result=claimQuest(previous,id);return result.ok?result.save:previous;});
  setMessage(result?.ok?`Claimed ${result.quest.name}.`:result?.reason||'');
 }
 function equip(kind,value){onSave(previous=>{const result=equipQuestCosmetic(previous,kind,value||null);return result.ok?result.save:previous;});}
 const show=rows=>ready?rows.filter(q=>q.status==='ready'):rows;
 const chains=QUEST_CHAINS.map(c=>({...c,rows:byChain(c.id)}));
 return <div className="quest-board">
  <header className="qb-heading"><div><span className="op-kicker">QUEST CHAINS</span><h2>Chase the next trail.</h2><p>{claimed} of {QUESTS.length} quests claimed · {waiting} ready. Progress comes from what you already do, and claiming pays out once.</p></div>
   <label className="qb-filter"><input type="checkbox" checked={ready} onChange={e=>setReady(e.target.checked)}/> Ready to claim only</label></header>
  <p className="qb-message" role="status">{message}</p>
  <section className="qb-cosmetics" aria-label="Titles and banners"><label>Title<select value={view.title?.id||''} onChange={e=>equip('title',e.target.value)}><option value="">None</option>{view.titles.map(t=><option key={t.id} value={t.id}>{t.name}</option>)}</select></label>
   <label>Banner<select value={view.banner||''} onChange={e=>equip('banner',e.target.value)}><option value="">None</option>{view.banners.map(b=><option key={b} value={b}>{BANNERS[b].name}</option>)}</select></label>
   <p>Titles and banners show on your Outpost. Earn them from landmark quests and by mastering a biome.</p></section>
  {(!ready||show(byChain('landmarks')).length>0)&&<section aria-label="Landmark quests"><h3>Landmark quests</h3><ul className="qb-list">{show(byChain('landmarks')).map(q=><QuestRow key={q.id} quest={q} onClaim={claim}/>)}</ul></section>}
  <section aria-label="Biome quest chains"><h3>Biome chains</h3>
   {chains.map(chain=>{const rows=show(chain.rows),done=chain.rows.filter(q=>q.claimed).length;
    return (!ready||rows.length>0)&&<details key={chain.id} className="qb-chain" open={ready||(done>0&&done<5)}><summary><span>{chain.name}</span><small>{done}/5 claimed</small></summary><ul className="qb-list">{rows.map(q=><QuestRow key={q.id} quest={q} onClaim={claim}/>)}</ul></details>;})}
  </section></div>;
}
