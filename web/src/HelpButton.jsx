import React, {useState} from 'react';
import {CircleHelp} from 'lucide-react';
import {pageTitle} from './outpostNavigation.js';
import {helpFor} from './screenHelp.js';
import ScreenHelp from './ScreenHelp.jsx';

/** "What is this?" beside the name of every screen that has help. */
export default function HelpButton({page, onNavigate}) {
  const [open, setOpen] = useState(null);
  if (!helpFor(page)) return null;
  return <><button type="button" className="sh-open" aria-haspopup="dialog" aria-label={'What is this? About ' + pageTitle(page)} onClick={() => setOpen(page)}><CircleHelp size={17}/><span>What is this?</span></button>
    {open === page && <ScreenHelp page={page} onClose={() => setOpen(null)} onNavigate={onNavigate}/>}</>;
}
