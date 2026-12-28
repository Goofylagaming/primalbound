import React, {Suspense, lazy, useState} from 'react';
import {ArrowRight, Compass, Crown, Lock, PawPrint, Swords, X} from 'lucide-react';
import {money, speciesForDino} from './game.js';
import {storyFoe} from './storyFoes.js';
import {missionSummary} from './missionState.js';
import {outpostReadiness} from './outpostReadiness.js';
import Portrait from './CreaturePortrait.jsx';
import FoePortrait from './FoePortrait.jsx';
import TrailMapScene from './TrailMapScene.jsx';
import {battleStrength} from './battleStrength.js';
import {MAP_HEIGHT, MAP_WIDTH, trailMapView} from './trailMap.js';
import townArt from './assets/world/hub_town_home.webp';
import sanctuaryArt from './assets/world/hub_pack.webp';
import {placeArt} from './worldTowns.js';
import './trailMap.css';
import './worldPlaces.css';

const SeaChart = lazy(() => import('./SeaChart.jsx'));

const at = (x, y) => ({left: `${x / MAP_WIDTH * 100}%`, top: `${y / MAP_HEIGHT * 100}%`});

function Place({place, x, y, ready, art, onOpen}) {
  const body = <><img src={art} alt=""/><span className="tm-plate"><strong>{place.name}</strong>{place.note && <small><Lock size={11}/>{place.note}</small>}</span></>;
  if (!place.open) return <div className={'tm-place is-locked tm-' + place.id} style={at(x, y)}>{body}</div>;
  return <button type="button" className={'tm-place tm-' + place.id} style={at(x, y)} onClick={onOpen}
    aria-label={place.name + (ready ? `, ${ready} ready` : '')}>{body}{ready > 0 && <b className="tm-ready" aria-hidden="true">{ready > 9 ? '9+' : ready}</b>}</button>;
}

export default function TrailMapPage({gate, save, now, party, preparing, onFight, onNavigate, onExplore}) {
  const [chart, setChart] = useState(false), [about, setAbout] = useState(false);
  const view = trailMapView(save, gate), {region, encounter, next} = view;
  const foe = storyFoe(encounter);
  const readiness = outpostReadiness(save, now);
  const here = view.stages[Math.min(region.cleared, view.stages.length - 1)];
  // Hang the pack marker under the trail wherever a place label sits just above it.
  const step = here.number - region.first, below = step < 4 || (step > 18 && step < 31) || step > 43;
  const leader = party[0], leaderSpecies = leader && speciesForDino(leader);
  const strength = battleStrength(party, encounter, save);
  return <div className="tm-page">
    <header className="tm-heading">
      <div><h1>{view.tierName}</h1><h2>{region.biome.name}</h2></div>
      <p><strong>{region.cleared} / {view.stages.length}</strong><span>stages cleared</span></p>
    </header>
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
          <Place place={view.outpost} x={73} y={view.outpost.open ? 284 : 270} ready={readiness.rewards} art={townArt} onOpen={() => onNavigate('outpost')}/>
          <Place place={view.sanctuary} x={176} y={188} ready={missionSummary(save, now).ready.length} art={sanctuaryArt} onOpen={() => onNavigate('roster')}/>
          <Place place={{id: 'special', name: view.town.special, open: true}} x={84} y={112} art={placeArt(region.index)} onOpen={() => setAbout(!about)}/>
          <Place place={{id: 'chart', name: 'Sea chart', open: true}} x={300} y={326} art={placeArt('boat')} onOpen={() => setChart(true)}/>
          {about && <div className="tm-about" role="status"><p><strong>{view.town.special}</strong>{view.town.about}</p><button type="button" aria-label="Close" onClick={() => setAbout(false)}><X size={18}/></button></div>}
          {next && <div className={'tm-next' + (next.open ? '' : ' is-locked')}><small>{view.nextIsland ? 'Next island' : 'Next region'}</small><strong>{next.name}</strong><span><Lock size={11}/>{next.note}</span></div>}
        </div>
      </div>
      <section className="tm-fight" aria-label="Next fight">
        <div className="tm-foe"><FoePortrait foe={foe}/></div>
        <div className="tm-fight-copy">
          <small>{view.complete ? 'Every stage cleared' : `Stage ${money(view.stage)}`}{encounter.boss && !view.complete && <em><Crown size={12}/>{encounter.milestone.label}</em>}</small>
          <strong>{foe.enemy}</strong>
          {strength && <span>Your strength {money(strength.pack)} · Enemy {money(strength.enemy)}</span>}
        </div>
        {view.complete
          ? <button type="button" className="tm-fight-button" onClick={() => onNavigate('world')}><Compass size={19}/>Revisit the trail<ArrowRight size={18}/></button>
          : <button type="button" className="tm-fight-button" disabled={preparing} onClick={() => onFight(view.stage)}><Swords size={19}/>{preparing ? 'Preparing…' : `Fight stage ${money(view.stage)}`}</button>}
      </section>
    </div>
    {chart && <Suspense fallback={null}><SeaChart stage={save.stage} onClose={() => setChart(false)} onExplore={tier => { setChart(false); onExplore(tier); }}/></Suspense>}
  </div>;
}
