import React, {useState} from 'react';
import {ArrowRight, ExternalLink, Lock} from 'lucide-react';
import {OUTPOST_NAV, pageTitle} from './outpostNavigation.js';
import {QUICK_START, WORDS, helpFor} from './screenHelp.js';
import {HelpLines} from './ScreenHelp.jsx';
import {hideSteps, stepsHidden, storyStorage} from './storyMarker.js';

const GUIDE = 'https://primalboundgame.com/web/wiki/';

export default function HelpPage({gate, onNavigate}) {
  const [hidden, setHidden] = useState(() => stepsHidden(storyStorage()));
  const toggle = () => {
    hideSteps(storyStorage(), !hidden);
    setHidden(stepsHidden(storyStorage()));
    window.dispatchEvent(new Event('pb-steps'));
  };
  return <div className="hp-page">
    <header><h1>Help</h1><p>What everything does, in plain words. You can also press “What is this?” at the top of any screen.</p></header>

    <section aria-labelledby="hp-start">
      <h2 id="hp-start">How to play</h2>
      <ol className="hp-start">{QUICK_START.map(([title, text, page]) => {
        const lock = gate?.(page);
        return <li key={page}><div><strong>{title}</strong><p>{text}</p></div>
          {lock ? <span className="hp-lock"><Lock size={14}/>{lock.short}</span> : <button type="button" aria-label={'Go to ' + pageTitle(page)} onClick={() => onNavigate(page)}>Go<ArrowRight size={15}/></button>}</li>;
      })}</ol>
      <p>That’s the whole loop. Everything else is extra, so you can leave it until you’re curious or stuck.</p>
      <label className="hp-toggle"><input type="checkbox" checked={!hidden} onChange={toggle}/><span>Show the card that says what to do next</span></label>
    </section>

    <section aria-labelledby="hp-screens">
      <h2 id="hp-screens">What each screen does</h2>
      {OUTPOST_NAV.map(group => <div key={group.id} className="hp-group">
        <h3>{group.label}</h3>
        {group.items.filter(([id]) => helpFor(id)).map(([id, label]) => {
          const help = helpFor(id), lock = gate?.(id);
          return <details key={id}>
            <summary><strong>{label}</strong><span>{help.what}</span></summary>
            <HelpLines help={help}/>
            {lock ? <p className="hp-lock"><Lock size={14}/>{lock.message}</p> : <button type="button" onClick={() => onNavigate(id)}>Go to {label}<ArrowRight size={15}/></button>}
          </details>;
        })}
      </div>)}
    </section>

    <section aria-labelledby="hp-words">
      <h2 id="hp-words">Words you’ll see a lot</h2>
      <dl className="hp-words">{WORDS.map(([word, meaning]) => <div key={word}><dt>{word}</dt><dd>{meaning}</dd></div>)}</dl>
    </section>

    <section aria-labelledby="hp-guide">
      <h2 id="hp-guide">Want the details?</h2>
      <p>The player guide has costs, drop chances and numbers. It was written before the new look and story, so some names and places in it have changed.</p>
      <a href={GUIDE} target="_blank" rel="noopener noreferrer">Open the player guide<ExternalLink size={15}/></a>
    </section>
  </div>;
}
