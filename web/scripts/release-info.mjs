/** Publish concise player-facing notes tied to this exact successful Vite build. */
import fs from 'node:fs';
import {createHash} from 'node:crypto';
import {execFileSync} from 'node:child_process';
const notes=JSON.parse(fs.readFileSync('update-notes.json','utf8'));
if(typeof notes.title!=='string'||!notes.title.trim()||notes.title.length>120||!Array.isArray(notes.notes)||notes.notes.length<1||notes.notes.some(n=>typeof n!=='string'||!n.trim()||n.length>160))throw new Error('Update notes need a title and one or more concise bullets.');
const version=execFileSync('git',['rev-parse','HEAD'],{encoding:'utf8'}).trim();
if(!/^[a-f0-9]{40}$/.test(version))throw new Error('Missing build commit.');
// Content identity works with Render's history-free checkout and avoids maintenance-only pings.
const notes_commit=createHash('sha1').update(JSON.stringify({title:notes.title,notes:notes.notes})).digest('hex');
const manifest_sha256=createHash('sha256').update(fs.readFileSync('dist/build-manifest.json')).digest('hex');
if(process.argv.includes('--stamp')){
  notes.gameplay_manifest_sha256=manifest_sha256;
  fs.writeFileSync('update-notes.json',JSON.stringify(notes,null,2)+'\n');
  console.log('Reviewed patch notes attached to the current built gameplay assets. Commit update-notes.json before release.');
  process.exit(0);
}
if(notes.gameplay_manifest_sha256!==manifest_sha256)throw new Error('Gameplay assets changed. Update the actual patch notes, run node scripts/release-info.mjs --stamp after building, and commit update-notes.json before release.');
fs.writeFileSync('dist/release-info.json',JSON.stringify({version,notes_commit,title:notes.title,notes:notes.notes,manifest_sha256})+'\n');
console.log('Player update notes attached to build',version);


