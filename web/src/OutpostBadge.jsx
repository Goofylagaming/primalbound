import React from 'react';
import {questView,BANNERS} from './questChains.js';
import './questBoard.css';

/** Shows the title and banner chosen on the Quest Board. Renders nothing until one is earned. */
export default function OutpostBadge({save}){
 const {title,banner}=questView(save);
 if(!title&&!banner)return null;
 return <p className="ob-badge" style={banner?{'--ob-color':BANNERS[banner].color}:undefined}><strong>{title?.name||'Expedition leader'}</strong>{banner&&<span>{BANNERS[banner].name}</span>}</p>;
}
