import test from 'node:test';
import assert from 'node:assert/strict';
import {gameApiPath} from '../src/gameLocation.js';
test('API calls follow the game mount without matching unrelated paths',()=>{
 for(const base of ['/web','/primalbound'])for(const page of [base,base+'/',base+'/battle'])assert.equal(gameApiPath(page,'/api/auth/me'),base+'/api/auth/me');
 for(const page of ['/','/website','/primalbound-other'])assert.equal(gameApiPath(page,'/api/auth/me'),'/api/auth/me');
});
