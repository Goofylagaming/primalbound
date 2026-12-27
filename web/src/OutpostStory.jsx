import React, {useEffect, useLayoutEffect, useReducer, useRef} from 'react';
import {ArrowRight, BookOpen, Hammer} from 'lucide-react';
import {art, species} from './game.js';
import Portrait from './CreaturePortrait.jsx';
import {CHAPTERS, SCENES, dueScenes, sceneOpens} from './outpostStory.js';
import {storyLock} from './placeOpenings.js';
import {GUEST, markNote, markStory, noteSeen, storySeen, storyStorage} from './storyMarker.js';
import './outpostStory.css';

const list = names => names.length < 2 ? names.join('') : names.slice(0, -1).join(', ') + ' and ' + names.at(-1);

export function JournalPage({page}) {
  return <blockquote className="os-page"><cite>Day {page.day}</cite><p>{page.text}</p></blockquote>;
}

export function StoryScene({scene, remaining = 0, onDone, onSkip, onAction}) {
  const dialog = useRef(null);
  useEffect(() => { const node = dialog.current; if (node && !node.open) node.showModal(); }, []);
  const opens = sceneOpens(scene);
  return <dialog ref={dialog} className="os-scene" aria-labelledby="os-title" onCancel={event => { event.preventDefault(); onSkip(); }}>
    <div className="os-picture" style={{backgroundImage: `linear-gradient(transparent 45%, #22170f), url("${art.biome[scene.biome]}")`}}>
      {scene.cast.map(id => <Portrait cutout key={id} id={id} name={species.find(entry => entry.id === id)?.species || 'Dinosaur'}/>)}
    </div>
    <div className="os-copy">
      <small>Chapter {scene.chapter}: {CHAPTERS[scene.chapter - 1]}</small>
      <h2 id="os-title">{scene.title}</h2>
      {scene.text.map(line => <p key={line}>{line}</p>)}
      {scene.page && <JournalPage page={scene.page}/>}
      {scene.repair && <p className="os-repair"><Hammer size={17}/><span>{scene.repair}: repaired. <strong>{list(opens)} {opens.length > 1 ? 'are' : 'is'} now open.</strong></span></p>}
      {scene.tip && <p className="os-tip">{scene.tip}</p>}
    </div>
    <div className="os-actions">
      {remaining > 0
        ? <><button type="button" className="is-main" autoFocus onClick={onDone}>Next<ArrowRight size={17}/></button><button type="button" onClick={onSkip}>Skip {remaining} more</button></>
        : <><button type="button" className="is-main" autoFocus onClick={() => onAction(scene.action)}>{scene.action.label}<ArrowRight size={17}/></button><button type="button" onClick={onDone}>{scene.later || 'Keep exploring'}</button></>}
    </div>
  </dialog>;
}

export default function OutpostStory({save, tab, owner, quiet, combat, onGate, onHold, onFight, onNavigate}) {
  const [, refresh] = useReducer(count => count + 1, 0);
  const storage = storyStorage(), id = owner || GUEST, {stage} = save;
  const seen = storySeen(storage, id), started = seen !== null;
  const due = started ? dueScenes(seen, stage) : [];
  const last = useRef({id, stage});
  useLayoutEffect(() => {
    // A reset campaign begins the story again. Moving to another campaign does not.
    const before = last.current;
    last.current = {id, stage};
    if (before.id === id && before.stage > 1 && stage === 1 && !save.wins) { markStory(storage, id); refresh(); }
  }, [id, stage, save.wins]);
  useLayoutEffect(() => { onGate(() => started ? key => storyLock(key, stage) : null); }, [started, stage, onGate]);
  const holding = due.length > 0 && Boolean(combat?.ended && combat.autoNext);
  useEffect(() => { if (holding) onHold(); }, [holding]);
  const finish = count => { markStory(storage, id, count); refresh(); };
  const scene = due[0];
  if (scene && !combat && !quiet) return <StoryScene key={scene.index} scene={scene} remaining={due.length - 1}
    onDone={() => finish(scene.index + 1)} onSkip={() => finish(due.at(-1).index + 1)}
    onAction={action => { finish(scene.index + 1); if (action.fight) onFight(action.fight); else onNavigate(action.tab); }}/>;
  if (started || stage < 2 || tab !== 'overview' || noteSeen(storage)) return null;
  const close = () => { markNote(storage); refresh(); };
  return <aside className="os-note" aria-label="New story">
    <BookOpen size={20}/><p><strong>New story: The Lost Outpost.</strong> New games now rebuild the outpost one place at a time. Everything stays open for you, and you can read the ranger’s journal for the stages you’ve cleared.</p>
    <div><button type="button" onClick={() => { close(); onNavigate('ranger'); }}>Read the journal</button><button type="button" onClick={close}>Dismiss</button></div>
  </aside>;
}
