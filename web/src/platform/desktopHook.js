/** W86 shell entry. The browser bundle must not import this file.
 * The shell calls createDesktopPlatform(bridge) after its own window exists.
 * Pass a bridge the shell owns. Do not pass an App ID. */
import {createPlatform} from './index.js';
import {createSteamAdapter} from './steamAdapter.js';

export function createDesktopPlatform(bridge){
 return createPlatform({platform:'steam',loadAdapter:()=>Promise.resolve(createSteamAdapter({bridge}))});
}
