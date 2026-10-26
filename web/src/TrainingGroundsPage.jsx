import React,{useState,lazy,Suspense} from 'react';
import './trainingGrounds.css';
import './dungeonPractice.css';

const CampaignTrainingPage=lazy(()=>import('./CampaignTrainingPage.jsx'));
const DungeonPracticePage=lazy(()=>import('./DungeonPracticePage.jsx'));
export default function TrainingGroundsPage(props){
 const [mode,setMode]=useState(props.initialDungeonId?'dungeons':'campaign');
 return <><div className="tg-mode-switch" role="group" aria-label="Training activity"><button aria-pressed={mode==='campaign'} onClick={()=>setMode('campaign')}>Campaign & Prime Trials</button><button aria-pressed={mode==='dungeons'} onClick={()=>setMode('dungeons')}>Dungeon runs</button></div>{mode==='dungeons'?<Suspense fallback={<p role="status">Preparing dungeon practice...</p>}><DungeonPracticePage {...props}/></Suspense>:<Suspense fallback={<p role="status">Preparing campaign practice...</p>}><CampaignTrainingPage {...props}/></Suspense>}</>;
}
