import fs from 'node:fs';
import path from 'node:path';

/** Keep only code files as manifest entries. HerbyBot and the live-site check
 * accept JS and CSS there. Pictures stay in each chunk's `assets` list, and their
 * hashed names are inside the code, so a changed picture still changes the manifest. */
export function codeOnlyManifest(manifest){
 return Object.fromEntries(Object.entries(manifest).filter(([,entry])=>/\.(js|css)$/.test(entry.file)));
}

export function codeOnlyManifestPlugin(name='build-manifest.json'){
 return {name:'code-only-manifest',apply:'build',writeBundle(options){
  const file=path.join(options.dir,name);
  fs.writeFileSync(file,JSON.stringify(codeOnlyManifest(JSON.parse(fs.readFileSync(file,'utf8'))),null,2));
 }};
}
