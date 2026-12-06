import React,{useMemo,useState} from 'react';
import {expeditionChronicle,expeditionCard} from './expeditionChronicle.js';

export default function ExpeditionChronicle({save,share=false}){
 const records=useMemo(()=>expeditionChronicle(save),[save]);
 const [selected,setSelected]=useState([]);
 const card=expeditionCard(records,selected);
 return <section className="panel" aria-label="Expedition Chronicle"><h2>Expedition Chronicle</h2>
  <ul>{records.map(record=><li key={record.id}><strong>{record.label}</strong> · {record.text}</li>)}</ul>
  {share&&<fieldset><legend>Choose achievements for your share card</legend>
   {records.map(record=><label key={record.id}><input type="checkbox" checked={selected.includes(record.id)} onChange={event=>{const checked=event.target.checked;setSelected(ids=>checked?[...ids,record.id]:ids.filter(id=>id!==record.id));}}/> {record.label}</label>)}
   {card&&<label>Shareable expedition card<textarea rows={5} readOnly value={card} onFocus={event=>event.target.select()}/></label>}
  </fieldset>}
 </section>;
}
