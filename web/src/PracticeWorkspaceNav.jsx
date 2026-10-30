import React from 'react';
import './trainingWorkspace.css';
export default function PracticeWorkspaceNav({value,onChange,ready}){
 return <nav className="practice-workspaces" aria-label="Practice workspaces">{[['setup','Setup & packs'],['report','Practice report'],['replay','Sample replay']].map(([id,label])=><button type="button" className="tg-button" key={id} aria-pressed={value===id} disabled={id!=='setup'&&!ready} onClick={()=>onChange(id)}>{label}</button>)}</nav>;
}
