import React from "react";
import {art} from "./game.js";
import {creatureArtworkSources} from "./creatureArtwork.js";

export default function SpeciesArtwork({id,name,alt=true,className="",loading="lazy",decoding,draggable,onError}){
 const sources=creatureArtworkSources(id,art);
 if(!sources)return null;
 if(sources.length===1)return <img className={className} src={sources[0]} alt={alt?name:""} loading={loading} decoding={decoding} draggable={draggable} onError={onError}/>;
 return <span className="pb-species-art pb-species-art--hybrid" role={alt?"img":undefined} aria-label={alt?name:undefined} aria-hidden={alt?undefined:"true"}>
  {sources.map((src,index)=><img key={index} src={src} alt="" loading={loading} decoding={decoding} draggable={draggable} onError={onError}/>)}
 </span>;
}
