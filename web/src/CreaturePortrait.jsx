import React,{memo,useEffect,useState} from "react";
import {art,species} from "./game.js";
const fallback={rex:"🦖",tri:"🦕",stego:"🦕",deino:"🐊",ptera:"🪽",anky:"🦕",giga:"🦖"};
const groupFallback={"Oceans":"🐋","Fliers":"🦅","Mammals":"🐾","Ancient Wildlife":"🦂","Deepwilds":"👾","Mythic Beasts":"🐉","Dinosaurs":"🦖"};
const portraitGlyph=id=>fallback[id]||groupFallback[species.find(x=>x.id===id)?.group]||"🦖";
function CreaturePortrait({id,name,prime=false,className=""}){const [failed,setFailed]=useState(false);useEffect(()=>setFailed(false),[id]);return <div className={"portrait "+className}>{art.creature[id]&&!failed?<img loading="lazy" decoding="async" src={art.creature[id]} alt={name} onError={()=>setFailed(true)}/>:<span className="silhouette">{portraitGlyph(id)}</span>}{prime&&<span className="prime-ribbon">✦ PRIME</span>}</div>}
export default memo(CreaturePortrait);
