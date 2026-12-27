import React,{memo,useEffect,useState} from "react";
import {art,species} from "./game.js";
import {creatureArtworkSources} from "./creatureArtwork.js";
import SpeciesArtwork from "./SpeciesArtwork.jsx";
import {worldPortrait} from "./worldPortraits.js";
const fallback={rex:"🦖",tri:"🦕",stego:"🦕",deino:"🐊",ptera:"🪽",anky:"🦕",giga:"🦖"};
const groupFallback={"Oceans":"🐋","Fliers":"🦅","Mammals":"🐾","Ancient Wildlife":"🦂","Deepwilds":"👾","Mythic Beasts":"🐉","Dinosaurs":"🦖"};
const portraitGlyph=id=>fallback[id]||groupFallback[species.find(x=>x.id===id)?.group]||"🦖";
function CreaturePortrait({id,name,prime=false,className="",cutout=false}){const [failed,setFailed]=useState(false),[painted,setPainted]=useState(true),painting=!cutout&&painted&&worldPortrait(id);useEffect(()=>{setFailed(false);setPainted(true);},[id]);return <div className={"portrait "+(painting?"is-world ":"")+className}>{painting?<img src={painting} alt={name} loading="lazy" onError={()=>setPainted(false)}/>:creatureArtworkSources(id,art)&&!failed?<SpeciesArtwork id={id} name={name} onError={()=>setFailed(true)}/>:<span className="silhouette">{portraitGlyph(id)}</span>}{prime&&<span className="prime-ribbon">✦ PRIME</span>}</div>}
export default memo(CreaturePortrait);
