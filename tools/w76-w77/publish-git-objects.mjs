// Publish only verified Git objects. The connected owner tool controls the ref update.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {execFileSync} from 'node:child_process';
import {createHash} from 'node:crypto';
const repo='Goofylagaming/primalbound',ref='refs/heads/feature/web-w76-w77-profiles-packs';
assert.equal(process.env.GITHUB_REPOSITORY,repo);assert.equal(process.env.GITHUB_REF,ref);
assert.ok(process.env.GH_TOKEN);
const git=(...args)=>execFileSync('git',args,{encoding:'utf8'});
const head=git('rev-parse','HEAD').trim(),parent=git('rev-parse','HEAD^').trim(),tree=git('rev-parse','HEAD^{tree}').trim();
assert.equal(parent,process.env.GITHUB_SHA);assert.equal(git('diff','--name-only').trim(),'');
async function post(kind,value){
 assert.ok(['blobs','trees','commits'].includes(kind));
 const r=await fetch(`https://api.github.com/repos/${repo}/git/${kind}`,{method:'POST',headers:{Authorization:'Bearer '+process.env.GH_TOKEN,Accept:'application/vnd.github+json','Content-Type':'application/json','X-GitHub-Api-Version':'2022-11-28'},body:JSON.stringify(value),signal:AbortSignal.timeout(90000)});
 if(!r.ok)throw Error(`Git object ${kind}: ${r.status} ${(await r.text()).slice(0,400)}`);
 return r.json();
}
const changes=git('diff','--name-status','--no-renames','HEAD^','HEAD').trim().split('\n').filter(Boolean);
const entries=[];
for(const line of changes){
 const [status,path]=line.split('\t');assert.ok(['A','M','D'].includes(status));
 assert.ok(/^(web\/|server\/|docs\/|tools\/w76-w77\/|\.github\/workflows\/)/.test(path)&&!path.includes('..')&&!path.includes('node_modules'));
 if(status==='D'){entries.push({path,mode:'100644',type:'blob',sha:null});continue;}
 const data=fs.readFileSync(path),expected=git('rev-parse',`HEAD:${path}`).trim();
 const digest=createHash('sha1').update(`blob ${data.length}\0`).update(data).digest('hex');assert.equal(digest,expected);
 const blob=await post('blobs',{content:data.toString('base64'),encoding:'base64'});assert.equal(blob.sha,expected);
 entries.push({path,mode:'100644',type:'blob',sha:blob.sha});
}
const t=await post('trees',{base_tree:git('rev-parse','HEAD^'+'^{tree}').trim(),tree:entries});assert.equal(t.sha,tree);
const raw=git('cat-file','-p','HEAD'),boundary=raw.indexOf('\n\n');assert.ok(boundary>0);
const headers=raw.slice(0,boundary).split('\n'),message=raw.slice(boundary+2);
function identity(key){const value=headers.find(s=>s.startsWith(key+' '));const match=value.match(/^[a-z]+ (.*) <([^>]+)> (\d+) (\+0000)$/);assert.ok(match,'UTC commit identity required');return {name:match[1],email:match[2],date:new Date(Number(match[3])*1000).toISOString()};}
const c=await post('commits',{tree,message,parents:[parent],author:identity('author'),committer:identity('committer')});assert.equal(c.sha,head,'Published object must be the exact tested commit');
fs.writeFileSync('evidence/git-object-receipt.json',JSON.stringify({head,parent,tree,files:entries.length,refUpdated:false},null,2));
console.log(`Verified Git object ${head} stored; branch ref intentionally unchanged.`);
