export function gameApiPath(pathname,path){
 const base=['/web','/primalbound'].find(prefix=>pathname===prefix||pathname.startsWith(prefix+'/'))||'';
 return base+path;
}
