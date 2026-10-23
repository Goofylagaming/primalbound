/** Publish concise player-facing notes tied to this exact successful Vite build. */
import fs from 'node:fs';
import {createHash} from 'node:crypto';
import {execFileSync} from 'node:child_process';
const notes=JSON.parse(fs.readFileSync('update-notes.json','utf8'));
if(typeof notes.title!=='string'||!notes.title.trim()||notes.title.length>120||!Array.isArray(notes.notes)||notes.notes.length<1||notes.notes.some(n=>typeof n!=='string'||!n.trim()||n.length>160))throw new Error('Update notes need a title and one or more concise bullets.');
const version=execFileSync('git',['rev-parse','HEAD'],{encoding:'utf8'}).trim();
if(!/^[a-f0-9]{40}$/.test(version))throw new Error('Missing build commit.');
// Render starts with shallow history; restore it before dating the notes or checking freshness.
if(execFileSync('git',['rev-parse','--is-shallow-repository'],{encoding:'utf8'}).trim()==='true')execFileSync('git',['fetch','--unshallow','--quiet','origin','ai/primalbound-independent-web'],{stdio:'pipe'});
const notes_commit=execFileSync('git',['log','-1','--format=%H','--','update-notes.json'],{encoding:'utf8'}).trim();
if(!/^[a-f0-9]{40}$/.test(notes_commit))throw new Error('Commit the update notes before building.');
const gameplayChanges=execFileSync('git',['diff','--name-only',notes_commit,version,'--','src','public','index.html'],{encoding:'utf8'}).trim();
if(gameplayChanges)throw new Error('Update update-notes.json to describe the gameplay changes in this release.');
const manifest_sha256=createHash('sha256').update(fs.readFileSync('dist/build-manifest.json')).digest('hex');
fs.writeFileSync('dist/release-info.json',JSON.stringify({version,notes_commit,title:notes.title,notes:notes.notes,manifest_sha256})+'\n');
console.log('Player update notes attached to build',version);


