import {setTimeout as delay} from 'node:timers/promises';
import {decodeSave} from '../../src/saveEncoding.js';

/** Format 37 stores behaviour and gear as indexes. Checks need the live crew and equipment. */
export function decodeStoredSave(raw){
 return raw==null?raw:decodeSave(raw);
}

export async function readStoredSave(page,key){
 return decodeStoredSave(await page.evaluate(storageKey=>JSON.parse(localStorage.getItem(storageKey)),key));
}

export async function waitForStoredSave(page,key,check,timeoutMs=15000){
 const start=Date.now();
 while(Date.now()-start<timeoutMs){
  if(check(await readStoredSave(page,key)))return;
  await delay(50);
 }
 throw Error('The stored save did not reach the expected state.');
}
