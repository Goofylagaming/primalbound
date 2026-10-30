import {createHash} from 'node:crypto';
const digest=(value,algorithm='sha256')=>createHash(algorithm).update(value).digest('hex');
/** Trust the reviewed content fingerprint, not a historical module-count guess. */
export function reviewedWebManifest(raw,notes){
 if(!/^[a-f0-9]{64}$/.test(notes.gameplay_manifest_sha256||'')||digest(raw)!==notes.gameplay_manifest_sha256)throw Error('Published manifest does not match reviewed gameplay assets.');
 const manifest=JSON.parse(raw),entries=Object.values(manifest),paths=[...new Set(entries.flatMap(e=>[e.file,...(e.css||[])]))];
 if(!paths.length||paths.some(p=>typeof p!=='string'||!/^assets\/[A-Za-z0-9_.-]+\.(js|css)$/.test(p)))throw Error('Unexpected asset manifest.');
 return {manifest,entries,paths};
}
export function reviewedWebRelease(info,notes){
 const identity={title:notes.title,notes:notes.notes};
 if(!/^[a-f0-9]{40}$/.test(info.version||'')||info.manifest_sha256!==notes.gameplay_manifest_sha256||info.notes_commit!==digest(JSON.stringify(identity),'sha1')||JSON.stringify({title:info.title,notes:info.notes})!==JSON.stringify(identity))throw Error('Published notes and reviewed release do not match.');
 return info.version;
}
