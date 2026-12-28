import React, {useState} from 'react';
import {MessageCircle} from 'lucide-react';
import {biomes} from './game.js';
import {TOWNS, placeArt, townLines, townsReached} from './worldTowns.js';
import './worldPlaces.css';

/** The person to talk to in each town the player has reached. */
export default function Townsperson({stage, region}) {
  const [picked, setPicked] = useState(null), [line, setLine] = useState(0);
  const index = picked ?? region, town = TOWNS[index], lines = townLines(index, stage), reached = townsReached(stage);
  return <section className="wt-person" aria-label="Townsperson">
    <figure><img src={placeArt(index)} alt="" width="160" height="160"/><figcaption>{town.special}</figcaption></figure>
    <div className="wt-copy">
      <h2>{town.person}<small>{town.role}</small></h2>
      <p aria-live="polite">“{lines[line % lines.length]}”</p>
    </div>
    <div className="wt-actions">
      {lines.length > 1 && <button type="button" onClick={() => setLine(line + 1)}><MessageCircle size={16}/>Talk</button>}
      {reached.length > 1 && <label>Visit<select value={index} onChange={event => { setPicked(Number(event.target.value)); setLine(0); }}>
        {reached.map(entry => <option key={entry.town} value={entry.index}>{entry.town}, {biomes[entry.index].name}</option>)}
      </select></label>}
    </div>
  </section>;
}
