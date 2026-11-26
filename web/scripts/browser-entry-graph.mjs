/** Files reachable from the browser HTML entry. Used to prove the desktop adapter stays out. */
import fs from 'node:fs';
import path from 'node:path';

const SPEC=/['"](\.[^'"]+\.(?:js|jsx|mjs))['"]/g;

function resolveSpec(fromFile,spec){
 const base=path.resolve(path.dirname(fromFile),spec);
 return fs.existsSync(base)&&fs.statSync(base).isFile()?base:null;
}

export function browserEntryGraph(webRoot){
 const htmlPath=path.join(webRoot,'index.html');
 const html=fs.readFileSync(htmlPath,'utf8');
 const entry=html.match(/<script type="module" src="([^"]+)"/);
 if(!entry)throw new Error('The browser page has no module entry.');
 const start=path.resolve(webRoot,entry[1].replace(/^\//,''));
 const files=new Set();
 const pending=[start];
 while(pending.length){
  const file=pending.pop();
  if(files.has(file)||!file.startsWith(path.resolve(webRoot)+path.sep)||!fs.existsSync(file))continue;
  if(!/\.(js|jsx|mjs)$/.test(file))continue;
  files.add(file);
  const text=fs.readFileSync(file,'utf8');
  for(const match of text.matchAll(SPEC)){
   const resolved=resolveSpec(file,match[1]);
   if(resolved)pending.push(resolved);
  }
 }
 return [...files].map(file=>path.relative(webRoot,file).split(path.sep).join('/')).sort();
}
