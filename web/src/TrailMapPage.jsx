import React from 'react';
import {ArrowRight, Compass, Crown, Hammer, Lock, PawPrint, Swords} from 'lucide-react';
import {money, speciesForDino} from './game.js';
import {encounterArtworkId} from './creatureArtwork.js';
import {missionSummary} from './missionState.js';
import {outpostReadiness} from './outpostReadiness.js';
import Portrait from './CreaturePortrait.jsx';
import TrailMapScene from './TrailMapScene.jsx';
import {MAP_HEIGHT, MAP_WIDTH, trailMapView} from './trailMap.js';
import {nextRepair} from './outpostStory.js';
import './trailMap.css';

const at = (x, y) => ({left: `${x / MAP_WIDTH * 100}%`, top: `${y / MAP_HEIGHT * 100}%`});

function OutpostArt() {
  return <svg viewBox="0 0 64 44" aria-hidden="true"><ellipse cx="32" cy="40" rx="29" ry="4" fill="#0005"/><path d="M8 39 24 13 40 39Z" fill="#cdb27d"/><path d="M24 13 40 39H30Z" fill="#9c7d4d"/><path d="M19 39 24 25 28 39Z" fill="#3a2a1c"/><path d="M36 39V23H57V39Z" fill="#6d4c30"/><path d="M33 24 46 12 60 24Z" fill="#a4573a"/><path d="M43 39V29H50V39Z" fill="#f0c56a"/><path d="M24 13V3" stroke="#e8dcb8" strokeWidth="1.6"/><path d="M24 3 34 6 24 9Z" fill="#d9774a"/></svg>;
}
function SanctuaryArt() {
  return <svg viewBox="0 0 64 44" aria-hidden="true"><ellipse cx="32" cy="38" rx="30" ry="6" fill="#0004"/><ellipse cx="32" cy="34" rx="28" ry="8" fill="#8fa75c"/><path d="M4 34V24M12 39V28M22 41V31M42 41V31M52 39V28M60 34V24M4 28 12 32 22 35H42L52 32 60 28" stroke="#d8bf8b" strokeWidth="2.4" fill="none"/><path d="M15 31C17 24 26 21 34 23 40 23 41 14 43 9 45 5 51 6 52 9L46 11C46 19 45 27 38 30L37 34H34L33 31H25L24 34H21L20 30Z" fill="#e6dcb4"/></svg>;
}
function Place({place, x, y, ready, Art, onOpen}) {
  const body = <><Art/><span className="tm-plate"><strong>{place.name}</strong>{place.note && <small><Lock size={11}/>{place.note}</small>}</span></>;
  if (!place.open) return <div className={'tm-place is-locked tm-' + place.id} style={at(x, y)}>{body}</div>;
  return <button type="button" className={'tm-place tm-' + place.id} style={at(x, y)} onClick={onOpen}
    aria-label={place.name + (ready ? `, ${ready} ready` : '')}>{body}{ready > 0 && <b className="tm-ready" aria-hidden="true">{ready > 9 ? '9+' : ready}</b>}</button>;
}

export default function TrailMapPage({gate, save, now, party, packPower, preparing, onFight, onNavigate}) {
  const view = trailMapView(save, gate), {region, encounter, next} = view, repair = gate && nextRepair(save.stage);
  const readiness = outpostReadiness(save, now);
  const here = view.stages[Math.min(region.cleared, view.stages.length - 1)];
  // Hang the pack marker under the trail wherever a place label sits just above it.
  const step = here.number - region.first, below = step < 4 || (step > 18 && step < 31) || step > 43;
  const leader = party[0], leaderSpecies = leader && speciesForDino(leader);
  return <div className="tm-page">
    <header className="tm-heading">
      <div><h1>Trail map</h1><h2>{region.biome.name}</h2></div>
      <p><strong>{region.cleared} / {view.stages.length}</strong><span>stages cleared</span></p>
    </header>
    {repair && <p className="tm-repair"><Hammer size={16}/><span>{repair.repair}: clear stage {repair.clear} to open {repair.opens.join(', ')}.</span></p>}
    <div className="tm-board">
      <div className="tm-map">
        <div className="tm-frame">
          <TrailMapScene regionId={region.biome.id}/>
          <svg className="tm-stages" viewBox={`0 0 ${MAP_WIDTH} ${MAP_HEIGHT}`} role="img" aria-label={`${region.biome.name}, stages ${money(region.first)} to ${money(region.last)}. ${region.cleared} cleared.`}>
            {view.stages.map(stage => <g key={stage.number} className={`tm-stage is-${stage.state}${stage.landmark ? ' is-landmark' : ''}`}>
              <circle cx={stage.x} cy={stage.y} r={stage.landmark ? 9.5 : 4}/>
              {stage.landmark && <text x={stage.x} y={stage.y + 3} style={{fontSize: stage.number > 9999 ? 5.4 : stage.number > 999 ? 6.6 : 8}}>{stage.number}</text>}
            </g>)}
          </svg>
          <div className={'tm-here' + (below ? ' is-below' : '')} style={at(here.x, here.y)} aria-hidden="true"><i/><span>{leader ? <Portrait id={leader.speciesId || leader.id} name={leaderSpecies?.species || 'Dinosaur'}/> : <PawPrint size={20}/>}</span></div>
          <Place place={view.outpost} x={66} y={292} ready={readiness.rewards} Art={OutpostArt} onOpen={() => onNavigate('outpost')}/>
          <Place place={view.sanctuary} x={208} y={186} ready={missionSummary(save, now).ready.length} Art={SanctuaryArt} onOpen={() => onNavigate('roster')}/>
          {next && <div className={'tm-next' + (next.open ? '' : ' is-locked')} style={at(272, 34)}><small>Next region</small><strong>{next.name}</strong><span><Lock size={11}/>{next.note}</span></div>}
        </div>
      </div>
      <section className="tm-fight" aria-label="Next fight">
        <div className="tm-foe"><Portrait id={encounterArtworkId(encounter)} name={encounter.enemy}/></div>
        <div className="tm-fight-copy">
          <small>{view.complete ? 'Every stage cleared' : `Stage ${money(view.stage)}`}{encounter.boss && !view.complete && <em><Crown size={12}/>{encounter.milestone.label}</em>}</small>
          <strong>{encounter.enemy}</strong>
          <span>Your pack {money(packPower)} · Enemy {money(encounter.power)}</span>
        </div>
        {view.complete
          ? <button type="button" className="tm-fight-button" onClick={() => onNavigate('world')}><Compass size={19}/>Revisit the trail<ArrowRight size={18}/></button>
          : <button type="button" className="tm-fight-button" disabled={preparing} onClick={() => onFight(view.stage)}><Swords size={19}/>{preparing ? 'Preparing…' : `Fight stage ${money(view.stage)}`}</button>}
      </section>
    </div>
  </div>;
}
