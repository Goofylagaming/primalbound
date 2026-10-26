export function mountedGamePath(pathname,base=''){
 if(!base)return {path:pathname};
 if(base!=='/web')throw Error('Unsupported game mount');
 if(pathname==='/'||pathname===base)return {redirect:base+'/'};
 if(pathname===base+'/wiki'||pathname.startsWith(base+'/wiki/'))return {redirect:'https://primalboundgame.com'+pathname};
 if(!pathname.startsWith(base+'/'))return {missing:true};
 return {path:pathname.slice(base.length)};
}
export function assertStagingDatabase(url){
 const parsed=new URL(url);
 if(parsed.pathname!=='/primalbound_web_route_staging_db'||!parsed.hostname.startsWith('dpg-dbfd9d29lscs739mijg0-a'))throw Error('Staging must use its isolated test database');
}
