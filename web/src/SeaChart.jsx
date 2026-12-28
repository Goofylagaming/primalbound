import React, {useEffect, useRef, useState} from 'react';
import {ArrowRight, Lock, X} from 'lucide-react';
import {money} from './game.js';
import {CHART_HEIGHT, CHART_WIDTH, chartRoute, seaChartView} from './seaChart.js';
import {placeArt} from './worldTowns.js';
import './worldPlaces.css';

const LAND = ['M-34 6C-40-10-22-22-4-20S36-16 36 2 14 20-4 18-30 20-34 6Z', 'M-30 8C-38-6-26-20-10-16S8-26 22-18 40 2 28 12 6 14-6 20-26 18-30 8Z', 'M-36 2C-32-18-12-14 2-22S34-12 34 4 20 14 8 18-40 20-36 2Z'];
export default function SeaChart({stage, onClose, onExplore}) {
  const dialog = useRef(null), islands = seaChartView(stage);
  const [picked, setPicked] = useState(() => islands.findIndex(island => island.here));
  useEffect(() => { const node = dialog.current; if (node && !node.open) node.showModal(); }, []);
  const island = islands[picked], here = islands.find(entry => entry.here);
  return <dialog ref={dialog} className="sea" aria-labelledby="sea-title" onCancel={event => { event.preventDefault(); onClose(); }}>
    <header><h2 id="sea-title">Sea chart</h2><button type="button" onClick={onClose} aria-label="Close the sea chart"><X size={20}/></button></header>
    <div className="sea-map">
      <svg viewBox={`0 0 ${CHART_WIDTH} ${CHART_HEIGHT}`} aria-hidden="true">
        <rect width={CHART_WIDTH} height={CHART_HEIGHT} className="sea-water"/>
        <path className="sea-waves" d="M20 40q8-7 16 0t16 0M230 34q8-7 16 0t16 0M118 116q8-7 16 0t16 0M20 300q8-7 16 0t16 0M120 306q8-7 16 0t16 0M236 392q8-7 16 0t16 0M116 212q8-7 16 0t16 0M320 246q8-7 16 0t16 0"/>
        <path d={chartRoute(islands)} className="sea-route"/>
        {islands.map(entry => <g key={entry.number} transform={`translate(${entry.x} ${entry.y})`} className={'sea-island' + (entry.open ? '' : ' is-ahead')}>
          <path d={LAND[entry.index % 3]} className="sea-shore"/><path d={LAND[entry.index % 3]} transform="scale(.82)" className="sea-land"/>
        </g>)}
      </svg>
      {islands.map(entry => <button type="button" key={entry.number} className={'sea-spot' + (entry.open ? '' : ' is-ahead')} aria-pressed={entry.index === picked}
        aria-label={`Tier ${entry.number}, ${entry.name}. ${entry.here ? 'You are here.' : entry.open ? 'Open.' : 'Not reached yet.'}`} onClick={() => setPicked(entry.index)}
        style={{left: `${entry.x / CHART_WIDTH * 100}%`, top: `${entry.y / CHART_HEIGHT * 100}%`}}>{entry.open ? entry.number : <Lock size={13}/>}</button>)}
      <img className="sea-boat" src={placeArt('boat')} alt="" style={{left: `${(here.x + 34) / CHART_WIDTH * 100}%`, top: `${(here.y + 8) / CHART_HEIGHT * 100}%`}}/>
    </div>
    <div className="sea-detail" aria-live="polite">
      <p><small>Tier {island.number}</small><strong>{island.name}</strong>
        <span>{island.open ? `${money(island.cleared)} of 1,000 stages cleared` : `Clear stage ${money(island.first - 1)} to sail here.`}</span></p>
      {island.open && <button type="button" onClick={() => onExplore(island.index)}>Explore<ArrowRight size={17}/></button>}
    </div>
  </dialog>;
}
