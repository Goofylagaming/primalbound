/** Browser-safe platform selection. This module does not import the desktop adapter. */
import {isolate} from './isolate.js';
import {createWebAdapter} from './webAdapter.js';

function requestedPlatform(options){
 if(options.platform==='web'||options.platform==='steam')return options.platform;
 const value=options.env?.VITE_PRIMALBOUND_PLATFORM??import.meta.env?.VITE_PRIMALBOUND_PLATFORM;
 return value==='steam'?'steam':'web';
}

export async function createPlatform(options={}){
 if(requestedPlatform(options)!=='steam'||typeof options.loadAdapter!=='function')return isolate(createWebAdapter());
 try{
  const created=await options.loadAdapter();
  if(!created||created.id!=='steam')return isolate(createWebAdapter());
  return isolate(created);
 }catch{return isolate(createWebAdapter());}
}
