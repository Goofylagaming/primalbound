import test from 'node:test';
import assert from 'node:assert/strict';
import {mountedGamePath,assertStagingDatabase} from '../route-base.mjs';
test('web mount routes assets and API, preserves wiki and canonical slash',()=>{
 assert.deepEqual(mountedGamePath('/web','/web'),{redirect:'/web/'});
 assert.deepEqual(mountedGamePath('/web/api/cloud-save','/web'),{path:'/api/cloud-save'});
 assert.deepEqual(mountedGamePath('/web/assets/game.js','/web'),{path:'/assets/game.js'});
 assert.deepEqual(mountedGamePath('/web/wiki/','/web'),{redirect:'https://primalboundgame.com/web/wiki/'});
 assert.deepEqual(mountedGamePath('/web/wiki/','/web',true),{redirect:'https://primalbound-site-staging.onrender.com/web/wiki/'});
 assert.deepEqual(mountedGamePath('/website','/web'),{missing:true});
 assert.deepEqual(mountedGamePath('/api/auth/me'),{path:'/api/auth/me'});
});
test('staging refuses any existing game database',()=>{
 assert.doesNotThrow(()=>assertStagingDatabase('postgres://test:test@dpg-dbfd9d29lscs739mijg0-a/primalbound_web_route_staging_db'));
 assert.throws(()=>assertStagingDatabase('postgres://test:test@production/primalbound_web_route_staging_db'));
 assert.throws(()=>assertStagingDatabase('postgres://test:test@dpg-dbfd9d29lscs739mijg0-a.evil.example/primalbound_web_route_staging_db'));
 assert.doesNotThrow(()=>assertStagingDatabase('postgres://test:test@dpg-dbfd9d29lscs739mijg0-a.oregon-postgres.render.com/primalbound_web_route_staging_db'));
 assert.throws(()=>assertStagingDatabase('postgres://test:test@dpg-dbfd9d29lscs739mijg0-a/production'));
});
