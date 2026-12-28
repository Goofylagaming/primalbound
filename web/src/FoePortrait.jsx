import React from 'react';
import Portrait from './CreaturePortrait.jsx';
import {encounterArtworkId} from './creatureArtwork.js';
import {storyArt} from './storyFoes.js';

/** An enemy's card picture. Story guardians have a painting of their own. */
export default function FoePortrait({foe, prime}) {
  if (foe.portrait) return <div className="portrait is-world"><img src={storyArt(foe.portrait)} alt={foe.enemy} draggable="false"/></div>;
  return <Portrait id={encounterArtworkId(foe)} name={foe.enemy} prime={prime}/>;
}
