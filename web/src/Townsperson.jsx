import React, {useState} from 'react';
import {MessageCircle} from 'lucide-react';
import {biomes} from './game.js';
import {TOWNS, placeArt, townLines, townsReached} from './worldTowns.js';
import {TRUST, WORLD_JOBS, finishJob, keepsakes, townJobs} from './worldQuests.js';
import './worldPlaces.css';
import './worldQuests.css';

const number = value => value.toLocaleString('en-AU');
/** What they say once they trust you. World wrote five lines for the first three towns. */
const trustLines = (region, level) => (WORLD_JOBS[region].standing || []).slice(...[[0, 0], [0, 1], [1, 3], [3, 5]][level]);

function Job({save, region, commit, onSay}) {
  const view = townJobs(save, region), {job} = view, person = TOWNS[region].person;
  function finish(from) {
    const result = commit(previous => finishJob(previous, from, region));
    onSay(result.ok ? result.job.done : result.reason);
  }
  return <div className="wt-job">
    {view.letters.map(({from, job: letter}) => <React.Fragment key={from}>
      <div><h3>{letter.title}</h3><p className="wt-ask">You carry a message from {TOWNS[from].person}. Reward: {number(letter.bones)} Bones{letter.keepsake ? `, ${letter.keepsake}` : ''}</p></div>
      <button type="button" className="op-button op-button-primary" onClick={() => finish(from)}>Hand it over</button>
    </React.Fragment>)}
    {job && view.open && <>
      <div>
        <h3>{job.title}</h3><p>“{job.offer}”</p>
        <p className="wt-ask">{view.text}{view.need > 1 ? ` · ${number(view.have)} / ${number(view.need)}` : ''}. Reward: {number(job.bones)} Bones{job.xp ? ', skill XP' : ''}{job.keepsake ? `, ${job.keepsake}` : ''}</p>
      </div>
      {view.ready && <button type="button" className="op-button op-button-primary" onClick={() => finish(region)}>{job.give ? 'Hand over' : 'Job done'}</button>}
    </>}
    <p className="wt-trust">{job && !view.open && (view.level < job.level
      ? `${person} has more work when you are ${TRUST[job.level].name} here. `
      : job.needs ? `The next job waits until you finish all of ${TOWNS[job.needs[0]].person}’s jobs. ` : '')}
      Trust: {TRUST[view.level].name}{view.nextTrust ? `. ${number(view.wins)} of ${view.nextTrust.wins} battles won here to be ${view.nextTrust.name}` : ''} · {view.done} of {view.total} jobs done</p>
  </div>;
}

/** The person to talk to in each town the player has reached, with their jobs. */
export default function Townsperson({save, region, commit}) {
  const {stage} = save;
  const [picked, setPicked] = useState(null), [line, setLine] = useState(0), [said, setSaid] = useState('');
  const index = picked ?? region, town = TOWNS[index], reached = townsReached(stage), kept = keepsakes(save);
  const lines = [...trustLines(index, townJobs(save, index).level).reverse(), ...townLines(index, stage)];
  return <><section className="wt-person" aria-label="Townsperson">
    <figure><img src={placeArt(index)} alt="" width="160" height="160"/><figcaption>{town.special}</figcaption></figure>
    <div className="wt-copy">
      <h2>{town.person}<small>{town.role}</small></h2>
      <p aria-live="polite">“{said || lines[line % lines.length]}”</p>
    </div>
    <div className="wt-actions">
      {(said || lines.length > 1) && <button type="button" onClick={() => { setSaid(''); setLine(said ? line : line + 1); }}><MessageCircle size={16}/>Talk</button>}
      {reached.length > 1 && <label>Visit<select value={index} onChange={event => { setPicked(Number(event.target.value)); setLine(0); setSaid(''); }}>
        {reached.map(entry => <option key={entry.town} value={entry.index}>{entry.town}, {biomes[entry.index].name}</option>)}
      </select></label>}
    </div>
    <Job save={save} region={index} commit={commit} onSay={setSaid}/>
  </section>
  {kept.length > 0 && <p className="wt-keepsakes"><strong>Keepsakes:</strong> {kept.map(item => `${item.name} from ${item.from}`).join(', ')}</p>}
  </>;
}
