import React from 'react';
/** Shows observed progress only. No timer, reward or action is started here. */
export default function ActionDial({value,label,Icon}){
 const percent=Math.max(0,Math.min(100,Number.isFinite(value)?value:0));
 return <div className="wk-action-dial" role="progressbar" aria-label={label} aria-valuenow={Math.round(percent)} aria-valuemin={0} aria-valuemax={100} style={{'--wk-progress':percent+'%'}}><span><Icon size={56}/><small>{Math.floor(percent)}%</small></span></div>;
}
