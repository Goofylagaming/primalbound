import React, {useEffect, useRef} from 'react';
import {X} from 'lucide-react';
import {helpFor} from './screenHelp.js';
import {pageTitle} from './outpostNavigation.js';
import './screenHelp.css';

/** What a screen is, what to do first and when it matters. */
export function HelpLines({help}) {
  return <dl className="sh-lines">
    <dt>What it is</dt><dd>{help.what}</dd>
    <dt>Do this first</dt><dd>{help.first}</dd>
    <dt>When to use it</dt><dd>{help.when}</dd>
  </dl>;
}

export default function ScreenHelp({page, onClose, onNavigate}) {
  const dialog = useRef(null), help = helpFor(page);
  useEffect(() => { const node = dialog.current; if (node && !node.open) node.showModal(); }, []);
  if (!help) return null;
  return <dialog ref={dialog} className="sh-dialog" aria-labelledby="sh-title" onClose={onClose}
    onClick={event => { if (event.target === dialog.current) dialog.current.close(); }}>
    <div className="sh-body">
      <header><h2 id="sh-title">{pageTitle(page)}</h2><button type="button" className="sh-close" aria-label="Close" onClick={() => dialog.current.close()}><X size={20}/></button></header>
      <HelpLines help={help}/>
      <div className="sh-actions">
        <button type="button" className="is-main" autoFocus onClick={() => dialog.current.close()}>Got it</button>
        <button type="button" onClick={() => { onClose(); onNavigate('help'); }}>Help for every screen</button>
      </div>
    </div>
  </dialog>;
}
