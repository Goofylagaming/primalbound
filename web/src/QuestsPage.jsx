import React, {useState} from 'react';
import ActivityTabStrip from './activityTabStrip.jsx';
import QuestBoard from './QuestBoard.jsx';
import WorldQuestList from './WorldQuestList.jsx';
import {TOWNS} from './worldTowns.js';
import {worldQuestRows} from './worldQuests.js';
import './worldQuests.css';

/** World's side quests by town, with the region chains and landmark quests beside them. */
export default function QuestsPage({save, commit, onGo}) {
  const rows = worldQuestRows(save), ready = town => rows.filter(row => row.quest.town === town && row.status === 'ready').length;
  const [view, setView] = useState(() => {
    const reached = save.stage > 100 ? 2 : save.stage > 50 ? 1 : 0;
    return String([0, 1, 2].find(ready) ?? [0, 1, 2].find(town => rows.some(row => row.quest.town === town && row.status === 'active')) ?? reached);
  });
  const tabs = [0, 1, 2].map(town => ({id: String(town), label: TOWNS[town].town + (ready(town) ? ` · ${ready(town)} ready` : '')}));
  return <div className="wq-page">
    <div className="op-page-heading"><div><span className="op-kicker">QUESTS</span><h1>Quest Board</h1><p>Help the people you meet. Nothing runs out of time.</p></div></div>
    <ActivityTabStrip label="Quest groups" tabs={[...tabs, {id: 'chains', label: 'Region chains'}]} value={view} onChange={setView}/>
    {view === 'chains'
      ? <QuestBoard save={save} onSave={change => commit(previous => ({ok: true, save: change(previous)}))}/>
      : <WorldQuestList key={view} save={save} town={Number(view)} commit={commit} onGo={onGo}/>}
  </div>;
}
