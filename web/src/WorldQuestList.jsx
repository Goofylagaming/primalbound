import React, {useMemo, useState} from 'react';
import {ArrowRight, Check, Lock} from 'lucide-react';
import {TOWNS} from './worldTowns.js';
import {SKILLS} from './campSkills.js';
import {WORKS_SKILLS, ITEMS} from './skillWorks.js';
import {gearDefinition} from './equipmentCatalog.js';
import {claimWorldQuest, stepPlace, tapQuestStep, worldQuestRows} from './worldQuests.js';

const number = value => Math.floor(value || 0).toLocaleString('en-AU');
const SKILL_NAMES = Object.fromEntries([...SKILLS, ...WORKS_SKILLS].map(skill => [skill.id, skill.name]));
const itemName = id => id === 'tonic' ? 'Field Tonics' : id === 'shards' ? 'Shards' : ITEMS[id]?.name || gearDefinition(id)?.name || id;

export function questReward({bones, xp, skills, items, title}) {
  return [`${number(bones)} Bones`, `${number(xp)} XP in ${skills.map(id => SKILL_NAMES[id]).join(', ')}`,
    ...Object.entries(items || {}).map(([id, amount]) => `${number(amount)} ${itemName(id)}`), ...(title ? [`Title: ${title}`] : [])].join(' · ');
}

function Step({row, step, index, onTap, onGo}) {
  const place = !step.done && !step.tap && row.status === 'active' ? stepPlace(row.quest.steps[index][0]) : null;
  return <li className={step.done ? 'is-done' : ''}>
    <span className="wq-mark" aria-hidden="true">{step.done && <Check size={15}/>}</span>
    <span className="wq-step">{step.text}{!step.tap && step.need > 1 && <small>{number(step.have)} / {number(step.need)}</small>}{step.done && <span className="wq-sr"> (done)</span>}</span>
    {step.canTap && <button type="button" className="wq-small" onClick={() => onTap(row.quest, index)}>Do it</button>}
    {place && <button type="button" className="wq-small is-quiet" aria-label={`Go: ${step.text}`} onClick={() => onGo(place)}>Go<ArrowRight size={14}/></button>}
  </li>;
}

function Quest({row, onClaim, onTap, onGo}) {
  const {quest} = row;
  return <article className={'wq-quest is-' + row.status}>
    <h3>{quest.name}<small>{quest.giver}</small></h3>
    <p>{quest.text}</p>
    {row.status === 'locked'
      ? <p className="wq-locked"><Lock size={14}/>{row.missing.join('. ')}.</p>
      : row.status !== 'done' && <ol className="wq-steps">{row.steps.map((step, index) => <Step key={index} {...{row, step, index, onTap, onGo}}/>)}</ol>}
    <p className="wq-reward">{questReward(quest.reward)}</p>
    {row.status === 'ready' && <button type="button" className="op-button op-button-primary" onClick={() => onClaim(quest)}>{quest.end.replace(/\.$/, '')}</button>}
  </article>;
}

/** World's side quests for one town. Ready ones come first, then the ones under way. */
export default function WorldQuestList({save, town, commit, onGo}) {
  const [message, setMessage] = useState('');
  const rows = useMemo(() => worldQuestRows(save).filter(row => row.quest.town === town), [save, town]);
  const by = status => rows.filter(row => row.status === status), open = [...by('ready'), ...by('active')], later = by('locked'), done = by('done');
  function claim(quest) {
    const result = commit(previous => claimWorldQuest(previous, quest.id));
    setMessage(result.ok ? `${quest.name} finished. You got ${questReward(quest.reward)}.` : result.reason);
  }
  function tap(quest, index) {
    const result = commit(previous => tapQuestStep(previous, quest.id, index));
    setMessage(result.ok ? `${quest.steps[index][2]}: done.` : result.reason);
  }
  const list = items => <div className="wq-list">{items.map(row => <Quest key={row.quest.id} row={row} onClaim={claim} onTap={tap} onGo={onGo}/>)}</div>;
  return <section aria-label={`${TOWNS[town].town} quests`}>
    <p className="wq-count">{done.length} of {rows.length} finished in {TOWNS[town].town}. Every open quest counts by itself.</p>
    <p className="wq-message" role="status">{message}</p>
    {open.length ? list(open) : <p className="wq-empty">{later.length ? `Nothing open here yet. Next: ${later[0].quest.name}. ${later[0].missing.join('. ')}.` : 'Every quest here is finished.'}</p>}
    {later.length > 0 && <details className="wq-more"><summary>Later quests ({later.length})</summary>{list(later)}</details>}
    {done.length > 0 && <details className="wq-more"><summary>Finished ({done.length})</summary>{list(done)}</details>}
  </section>;
}
