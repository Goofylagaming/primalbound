import React, {useEffect, useLayoutEffect, useMemo, useReducer, useRef, useState} from 'react';
import {ArrowRight, BookOpen, LockOpen, Swords, X} from 'lucide-react';
import {art, campaignPosition} from './game.js';
import {CHAPTERS, SPEAKERS, dueScenes, sceneOpens, turns} from './worldStory.js';
import {storyArt} from './storyFoes.js';
import {boatScene, sailsNow} from './seaChart.js';
import {placeArt} from './worldTowns.js';
import {storyLock} from './placeOpenings.js';
import {guideStep, joinNames, lostHere} from './storyGuide.js';
import {nextStep} from './nextStep.js';
import {GUEST, islandKnown, markFollowed, markIsland, markNote, markStory, noteSeen, stepsHidden, storyFollowed, storySeen, storyStorage} from './storyMarker.js';
import './worldStory.css';
import './storyGuide.css';
import './worldPlaces.css';

/** The conversation, one block for each turn. Narration has no speaker. */
export function StoryLines({lines}) {
  return turns(lines).map(({who, words}, index) => {
    const speaker = SPEAKERS[who];
    if (!speaker) return <div key={index} className="ws-narration">{words.map(line => <p key={line}>{line}</p>)}</div>;
    return <div key={index} className={'ws-turn' + (speaker.art ? '' : ' is-plain')} style={{'--speaker': speaker.color}}>
      {speaker.art && <img src={storyArt(speaker.art)} alt="" width="256" height="256"/>}
      <div><strong>{who}<small>{speaker.role}</small></strong>{words.map(line => <p key={line}>{line}</p>)}</div>
    </div>;
  });
}

export function StoryScene({scene, stage = scene.clear + 1, remaining = 0, onDone, onSkip, onAction, onFight}) {
  const dialog = useRef(null);
  useEffect(() => { const node = dialog.current; if (node && !node.open) node.showModal(); }, []);
  const opens = sceneOpens(scene);
  return <dialog ref={dialog} className="os-scene" aria-labelledby="os-title" onCancel={event => { event.preventDefault(); onSkip(); }}>
    <div className={'os-picture' + (scene.foe ? ' has-foe' : '')} style={{backgroundImage: `linear-gradient(transparent 20%, #22170f), url("${art.biome[scene.biome]}")`}}>
      {scene.foe && <img src={storyArt(scene.foe)} alt=""/>}
      <div><small>Chapter {scene.chapter}: {CHAPTERS[scene.chapter - 1]}</small><h2 id="os-title">{scene.title}</h2></div>
    </div>
    <div className="os-copy">
      <StoryLines lines={scene.lines}/>
      {opens.length > 0 && <p className="os-opens"><LockOpen size={17}/><strong>{joinNames(opens)} {opens.length > 1 ? 'are' : 'is'} now open.</strong></p>}
      {scene.tip && <p className="os-tip">{scene.tip}</p>}
      {scene.ends && <p className="os-ends">{scene.ends}</p>}
    </div>
    <div className="os-actions">
      {remaining > 0
        ? <><button type="button" className="is-main" autoFocus onClick={onDone}>Next<ArrowRight size={17}/></button><button type="button" onClick={onSkip}>Skip {remaining} more</button></>
        : <>{scene.action
          ? <button type="button" className="is-main" autoFocus onClick={() => onAction(scene.action)}>{scene.action.label}<ArrowRight size={17}/></button>
          : <button type="button" className="is-main" autoFocus onClick={() => onFight(stage)}><Swords size={17}/>{scene.fight && stage === scene.clear + 1 ? scene.fight : `Fight stage ${stage}`}</button>}
          <button type="button" onClick={onDone}>Not yet</button></>}
    </div>
  </dialog>;
}

/** A short crossing to the next tier. The tier is already open; this only marks the moment. */
export function BoatScene({tier, onDone}) {
  const dialog = useRef(null), scene = boatScene(tier);
  useEffect(() => { const node = dialog.current; if (node && !node.open) node.showModal(); }, []);
  return <dialog ref={dialog} className="os-scene" aria-labelledby="boat-title" onCancel={event => { event.preventDefault(); onDone(); }}>
    <div className="os-picture is-sea"><img src={placeArt('boat')} alt=""/><div><small>The island of Tier {scene.number}</small><h2 id="boat-title">{scene.title}</h2></div></div>
    <div className="os-copy"><StoryLines lines={scene.lines}/></div>
    <div className="os-actions"><button type="button" className="is-main" autoFocus onClick={onDone}>Step ashore<ArrowRight size={17}/></button></div>
  </dialog>;
}

/** One card for the next step. On the map the Fight button itself is marked, so the card has no second one. */
export function NextStep({step, page, busy, onGo, onDone, onSkip}) {
  const here = step.kind !== 'fight' && page === step.page, onMap = step.kind === 'fight' && page === 'overview';
  return <aside className="sg" data-next={step.kind === 'fight' ? 'fight' : step.page} aria-label={step.kind === 'tip' || onSkip ? 'What to do next' : 'Next step in the story'}>
    <i aria-hidden="true"/>
    <p><small>{onSkip ? 'What to do next' : 'Next in the story'}</small><strong>{here ? step.label.replace(/^Go to (.)/, (all, first) => first.toUpperCase()) : step.label}</strong><span>{here ? step.todo : step.why}</span></p>
    {here ? !onSkip && <button type="button" onClick={onDone}>Done</button> : !onMap && <button type="button" disabled={busy} onClick={onGo}>{step.kind === 'fight' ? 'Fight' : 'Go'}<ArrowRight size={16}/></button>}
    {onSkip && step.kind === 'tip' && <button type="button" className="sg-skip" aria-label="Not now" onClick={onSkip}><span>Not now</span><X size={18}/></button>}
  </aside>;
}

const NIBBLE = 410;
export default function WorldStory({save, now = Date.now(), tab, page = tab, packPower = 0, onGuide = () => {}, owner, quiet, combat, onGate, onHold, onFight, onNavigate}) {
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
  const tier = campaignPosition(stage).tierIndex, known = islandKnown(storage, id), sailing = sailsNow(known, stage);
  useEffect(() => { if (known !== tier && !sailing) markIsland(storage, id, tier); }, [known, tier, sailing, id]);
  // The boat never stops an automatic run. It waits until the battle screen closes.
  const holding = due.length > 0 && Boolean(combat?.ended && combat.autoNext);
  useEffect(() => { if (holding) onHold(); }, [holding]);
  // A defeat on the current stage points at the Sanctuary until the pack is stronger.
  const loss = useRef(null);
  if (lostHere(combat, stage)) loss.current = {id, stage, power: packPower};
  const lost = loss.current?.id === id && loss.current.stage === stage && packPower <= loss.current.power;
  const comps = seen === 2 && save.dinos?.find(dino => dino.id === 'comps');
  const story = started && !due.length ? guideStep({seen, followed: storyFollowed(storage, id), stage, lost, waiting: !comps || (!comps.owned && save.bones >= NIBBLE)}) : null;
  // Older campaigns, and any that has finished the story, get a step worked out from the save.
  const [skips, setSkips] = useState({stage: 0, ids: []});
  const skipped = skips.stage === stage ? skips.ids : [];
  const minute = Math.floor(now / 60000), hidden = stepsHidden(storage);
  const tip = useMemo(() => {
    if (story || due.length || hidden || combat) return null;
    try { return nextStep(save, minute * 60000, {lost, skipped}); } catch { return null; }
  }, [save, minute, lost, skips, stage, hidden, Boolean(story), due.length, Boolean(combat)]);
  const step = hidden ? null : story || tip;
  const follow = () => { if (step.kind === 'place') markFollowed(storage, id, seen); else loss.current = null; refresh(); };
  const target = step?.page || null;
  useEffect(() => { onGuide(target); }, [target, onGuide]);
  useEffect(() => { window.addEventListener('pb-steps', refresh); return () => window.removeEventListener('pb-steps', refresh); }, []);
  // Looking at a new place and leaving again counts as done.
  const visited = useRef(null);
  useEffect(() => {
    if (step?.kind === 'place' && page === step.page) visited.current = {id, seen};
    else if (visited.current) { const visit = visited.current; visited.current = null; if (visit.id === id && visit.seen === seen && step?.kind === 'place') follow(); }
  });
  const finish = count => { markStory(storage, id, count); refresh(); };
  const scene = due[0];
  if (scene && !combat && !quiet) return <StoryScene key={scene.index} scene={scene} stage={stage} remaining={due.length - 1}
    onDone={() => finish(scene.index + 1)} onSkip={() => finish(due.at(-1).index + 1)}
    onAction={action => { finish(scene.index + 1); onNavigate(action.tab); }} onFight={number => { finish(scene.index + 1); onFight(number); }}/>;
  if (sailing && !combat && !quiet) return <BoatScene key={tier} tier={tier} onDone={() => { markIsland(storage, id, tier); refresh(); }}/>;
  const card = step && <NextStep step={step} page={page} busy={quiet || Boolean(combat)} onDone={follow} onGo={() => step.kind === 'fight' ? onFight(stage) : onNavigate(step.tab)}
    onSkip={story ? undefined : () => setSkips({stage, ids: [...skipped, step.id]})}/>;
  if (started || stage < 2 || tab !== 'overview' || noteSeen(storage)) return card || null;
  const close = () => { markNote(storage); refresh(); };
  return <>{card}<aside className="os-note" aria-label="New story">
    <BookOpen size={20}/><p><strong>New story: {CHAPTERS[0]}.</strong> Read the first {CHAPTERS.length} chapters from Primalbound World, up to the stage you’ve reached. Everything stays open for you.</p>
    <div><button type="button" onClick={() => { close(); onNavigate('story'); }}>Read the story</button><button type="button" onClick={close}>Dismiss</button></div>
  </aside></>;
}
