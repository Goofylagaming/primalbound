import React,{memo,useEffect,useState} from "react";
import {art,species} from "./game.js";
import {creatureArtworkSources} from "./creatureArtwork.js";
import SpeciesArtwork from "./SpeciesArtwork.jsx";
const fallback={rex:"🦖",tri:"🦕",stego:"🦕",deino:"🐊",ptera:"🪽",anky:"🦕",giga:"🦖"};
const groupFallback={"Oceans":"🐋","Fliers":"🦅","Mammals":"🐾","Ancient Wildlife":"🦂","Deepwilds":"👾","Mythic Beasts":"🐉","Dinosaurs":"🦖"};
const portraitGlyph=id=>fallback[id]||groupFallback[species.find(x=>x.id===id)?.group]||"🦖";
function CreaturePortrait({id,name,prime=false,className=""}){const [failed,setFailed]=useState(false);useEffect(()=>setFailed(false),[id]);return <div className={"portrait "+className}>{creatureArtworkSources(id,art)&&!failed?<SpeciesArtwork id={id} name={name} onError={()=>setFailed(true)}/>:<span className="silhouette">{portraitGlyph(id)}</span>}{prime&&<span className="prime-ribbon">✦ PRIME</span>}</div>}
export default memo(CreaturePortrait);
