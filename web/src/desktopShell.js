/**
 * W86 desktop-shell contract for Primalbound Web.
 *
 * The browser game does not import this module. Browser play stays on the
 * published Vite build. A future Windows menu can read the same contract
 * without embedding a second copy of the game or calling the World updater.
 */

import {SAVE_FORMAT_VERSION} from "./saveVersion.js";

export const BROWSER_PLAY_URL = "https://primalboundgame.com/web/";
export const SHELL_HOST = "pb-u01-webview2";
export const REJECTED_HOSTS = Object.freeze(["electron", "tauri"]);
export const EXPECTED_SAVE_FORMAT = SAVE_FORMAT_VERSION;
export const WEBVIEW_PROFILE = "%LOCALAPPDATA%\\HollowValleyStudios\\PrimalboundWebView2";
export const LEGACY_PREVIEW_ORIGIN = "https://primalbound-cloud-preview.onrender.com/";

/** Hosts the existing PB-U01 WebView2 menu already allows. */
export const TRUSTED_HOSTS = Object.freeze([
 "primalboundgame.com",
 "www.primalboundgame.com",
 "primalbound-cloud-preview.onrender.com",
 "steamcommunity.com",
 "login.steampowered.com",
]);

export const ACCEPTANCE_VIEWPORTS = Object.freeze([
 Object.freeze({name:"desktop", width:1280, height:720}),
 Object.freeze({name:"mobile", width:390, height:844}),
 Object.freeze({name:"narrow", width:320, height:640}),
]);

const REFUSED_ACTIONS = Object.freeze({
 "check-world-updates":"The existing World updater stays in charge of World updates.",
 "steam-login":"Steam sign-in is outside this Web shell.",
 "merge-saves":"Web progress and World adventure saves stay separate.",
 "bump-save-format":"This shell does not change the save format.",
});

/** Match the PB-U01 SafeHttpsHost checks: https only, no userinfo, port or spaces. */
export function safeHttpsHost(uri){
 const url=String(uri??"").toLowerCase();
 if(url.length<=8||!url.startsWith("https://"))return "";
 const end=url.slice(8).search(/[/?#]/);
 const host=end===-1?url.slice(8):url.slice(8,8+end);
 if(!host||/[@: \\]/.test(host))return "";
 return host;
}

export function isTrustedWebUrl(uri){
 if(uri==="about:blank")return true;
 return TRUSTED_HOSTS.includes(safeHttpsHost(uri));
}

export function webLauncherEntry(){
 return {
  action:"play-web",
  host:SHELL_HOST,
  navigate:BROWSER_PLAY_URL,
  openInBrowser:BROWSER_PLAY_URL,
  profile:WEBVIEW_PROFILE,
  document:"index.html",
  sameBuild:true,
  returnToMenuPreservesSession:true,
  nativeBridge:false,
  updater:false,
  steam:false,
  worldProcess:false,
  worldArguments:null,
 };
}

export function refuseShellAction(action){
 const reason=REFUSED_ACTIONS[action];
 if(!reason)return null;
 return {refused:true, action, reason};
}

export function acceptanceSurfaces(){
 return ACCEPTANCE_VIEWPORTS.map(viewport=>({
  ...viewport,
  href:BROWSER_PLAY_URL,
  document:"index.html",
  separateStylesheet:false,
 }));
}

export function desktopShellPlan(){
 const entry=webLauncherEntry();
 return {
  milestone:"W86",
  status:"private-draft",
  platform:"windows-first",
  host:SHELL_HOST,
  rejectedHosts:[...REJECTED_HOSTS],
  browserPlayUrl:BROWSER_PLAY_URL,
  shellEntryUrl:entry.navigate,
  sameBuild:true,
  embeddedGameAssets:false,
  copiedAssetCount:0,
  saveFormatVersion:EXPECTED_SAVE_FORMAT,
  saveFormatBumped:false,
  worldSaveAccess:false,
  updaterInvoked:false,
  steamIntegrated:false,
  profileDir:WEBVIEW_PROFILE,
  legacyPreviewOrigin:LEGACY_PREVIEW_ORIGIN,
  viewports:acceptanceSurfaces(),
  launcher:entry,
 };
}
