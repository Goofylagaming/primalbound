import fs from "node:fs";

import path from "node:path";

import {fileURLToPath} from "node:url";

function esc(v){return String(v).replace(/&/g,"&amp;").replace(/</g,"&lt;").replace(/>/g,"&gt;").replace(/"/g,"&quot;").replace(/'/g,"&#39;");}

function plain(v){return String(v).replace(/\[([^\]]+)\]\([^)]+\)/g,"$1").replace(/[`*_~]/g,"").trim();}

function slug(v){return plain(v).normalize("NFKD").replace(/[\u0300-\u036f]/g,"").toLowerCase().replace(/&/g,"and").replace(/[^a-z0-9]+/g,"-").replace(/^-|-$/g,"")||"section";}

function mdInline(v){
 const tokens=[];const save=v=>{tokens.push(v);return "WIKITOKEN"+(tokens.length-1)+"END";};let x=esc(v);
 x=x.replace(/`([^`]+)`/g,(_,v)=>save("<code>"+v+"</code>"));
 x=x.replace(/\[([^\]]+)\]\((https?:\/\/[^)\s]+|\/[^)\s]+|#[^)\s]+)\)/g,(_,name,url)=>save('<a href="'+esc(url.replace(/&amp;/g,"&"))+'">'+name+"</a>"));
 x=x.replace(/\*\*([^*]+)\*\*/g,"<strong>$1</strong>").replace(/(?<!\*)\*([^*]+)\*(?!\*)/g,"<em>$1</em>").replace(/~~([^~]+)~~/g,"<s>$1</s>");
 return x.replace(/WIKITOKEN(\d+)END/g,(_,idx)=>tokens[Number(idx)]||"");
}

function renderMd(md){
 const lines=String(md).replace(/\r\n/g,"\n").replace(/<mention url="([^"]+)"\s*\/>/g,"[Development history]($1)").split("\n");
 let out=[],sections=[],unique=new Map(),p=[],lists=[],sectionOpen=false,inCode=false,code=[],language="";
 const idOf=v=>{const s=slug(v),n=(unique.get(s)||0)+1;unique.set(s,n);return s+(n>1?"-"+n:"");};
 const para=()=>{if(p.length){out.push("<p>"+mdInline(p.join(" "))+"</p>");p=[];}};
 const closeLists=()=>{while(lists.length){const r=lists.pop();out.push("</li></"+r.tag+">");}};
 const flush=()=>{para();closeLists();};
 const cells=s=>s.trim().replace(/^\|/,"").replace(/\|$/,"").split("|").map(x=>x.trim());
 const tableSep=s=>/^\s*\|?\s*:?-{3,}:?\s*(?:\|\s*:?-{3,}:?\s*)+\|?\s*$/.test(s);
 const ensureOverview=()=>{if(!sectionOpen){out.push('<section class="wiki-topic" id="overview"><h2>Overview</h2>');sections.push({id:"overview",title:"Overview",number:0});sectionOpen=true;}};
 for(let i=0;i<lines.length;i++){
  const line=lines[i];let m;
  if(inCode){if(/^\s*```/.test(line)){ensureOverview();out.push('<pre><code class="language-'+esc(language)+'">'+esc(code.join("\n"))+"</code></pre>");inCode=false;code=[];}else code.push(line);continue;}
  if((m=line.match(/^\s*```([\w-]*)\s*$/))){flush();inCode=true;language=m[1]||"text";continue;}
  if(!line.trim()){flush();continue;}
  if((m=line.match(/^(#{1,4})\s+(.+?)\s*#*\s*$/))){
   flush();const level=m[1].length,title=m[2];const isMain=level<=2&&(/^\d{1,2}\.\s+/.test(plain(title))||/^Newer Web Preview features:/i.test(plain(title)));
   if(level===1&&!isMain&&sections.length===0)continue;
   if(isMain){if(sectionOpen)out.push("</section>");const id=idOf(title);sections.push({id,title:plain(title),number:Number((plain(title).match(/^(\d+)\./)||[])[1])||0});out.push('<section class="wiki-topic" id="'+id+'"><h2>'+mdInline(title)+' <a class="heading-anchor" href="#'+id+'" aria-label="Copy section link">#</a></h2>');sectionOpen=true;}
   else{ensureOverview();const levelTag=level<=1?2:level===2?3:4,id=idOf(title);out.push('<h'+levelTag+' id="'+id+'">'+mdInline(title)+' <a class="heading-anchor" href="#'+id+'" aria-label="Link to heading">#</a></h'+levelTag+">");}
   continue;
  }
  if(/^\s*(?:---+|\*\*\*+)\s*$/.test(line)){flush();ensureOverview();out.push("<hr>");continue;}
  if(line.trim().startsWith("|")&&i+1<lines.length&&tableSep(lines[i+1])){
   flush();ensureOverview();const heads=cells(line);i++;const rows=[];while(i+1<lines.length&&lines[i+1].trim().startsWith("|"))rows.push(cells(lines[++i]));
   const h="<div class=\"table-wrap\"><table><thead><tr>"+heads.map(x=>"<th>"+mdInline(x)+"</th>").join("")+"</tr></thead><tbody>"+rows.map(row=>"<tr>"+heads.map((_,col)=>"<td>"+mdInline(row[col]||"")+"</td>").join("")+"</tr>").join("")+"</tbody></table></div>";out.push(h);continue;
  }
  if((m=line.match(/^\s*>\s?(.*)$/))){flush();ensureOverview();const q=[m[1]];while(i+1<lines.length&&(m=lines[i+1].match(/^\s*>\s?(.*)$/)))q.push(m[1]),i++;out.push("<blockquote><p>"+mdInline(q.join(" "))+"</p></blockquote>");continue;}
  if((m=line.match(/^(\s*)([-*]|\d+\.)\s+(.+)$/))){
   ensureOverview();para();const indent=m[1].replace(/\t/g,"    ").length,tag=/^\d/.test(m[2])?"ol":"ul";
   while(lists.length&&indent<lists[lists.length-1].indent){const f=lists.pop();out.push("</li></"+f.tag+">");}
   if(!lists.length||indent>lists[lists.length-1].indent){out.push("<"+tag+">");lists.push({indent,tag});}
   else if(lists[lists.length-1].tag!==tag){const f=lists.pop();out.push("</li></"+f.tag+">");out.push("<"+tag+">");lists.push({indent,tag});}
   else out.push("</li>");
   out.push("<li>"+mdInline(m[3]));continue;
  }
  if(lists.length)closeLists();
  ensureOverview();p.push(line.trim());
 }
 flush();if(inCode)out.push("<pre><code>"+esc(code.join("\n"))+"</code></pre>");if(sectionOpen)out.push("</section>");
 return {html:out.join("\n"),sections};
}

function group(mode,section){
 const n=section.number;if(!n)return section.title.startsWith("Newer")?"Recent updates":"Overview";
 if(mode==="web")return n<=9?"Getting started":n<=17?"Dinosaurs & combat":n<=28?"Crafting & resources":n<=36?"Rewards & endgame":"Saves & help";
 return n<=4?"Getting started":n<=7?"Explorer & companions":n<=13?"Survival & progression":n<=18?"World systems":"Saves & support";
}

function sidebarLinks(mode,sections){
 const by=new Map();for(const item of sections){const label=group(mode,item);if(!by.has(label))by.set(label,[]);by.get(label).push(item);}
 return [...by].map(([label,items])=>'<details class="nav-group" open><summary>'+esc(label)+'</summary>'+items.map(x=>'<a data-wiki-nav href="#'+x.id+'">'+esc(x.title)+'</a>').join("")+"</details>").join("\n");
}

function globalHeader(mode){
 const link=(to,label,active)=>'<a href="'+to+'"'+(active?' aria-current="page"':'')+'>'+label+"</a>";
 return '<a class="skip-link" href="#main-content">Skip to content</a><header class="site-header"><a class="brand" href="/"><span class="brand-mark" aria-hidden="true">◆</span><span>PRIMALBOUND</span></a><nav class="header-nav" aria-label="Site">'+link("/web/","Web",false)+link("/world/","World",false)+link("/web/wiki/","Web Wiki",mode==="web")+link("/world/wiki/","World Wiki",mode==="world")+'</nav>'+(mode==="web"||mode==="world"?'<button class="menu-btn" data-menu-toggle aria-controls="wiki-sidebar" aria-expanded="false">☰ Chapters</button>':"")+"</header>";
}

function globalFooter(){return '<footer class="footer"><div class="footer-inner"><span>Primalbound · Hollow Valley Studios</span><span><a href="/web/wiki/">Web guide</a> · <a href="/world/wiki/">World guide</a> · Progress and saves remain separate</span></div></footer>';}

function layout({title,description,mode,body}){
 const wiki=mode==="web"||mode==="world",kind=mode==="home"?"":wiki?"../../":"../";
 const canonical=mode==="web"?"/web/wiki/":mode==="world"?"/world/wiki/":mode==="web-landing"?"/web/":mode==="world-landing"?"/world/":"/";
 return '<!doctype html>\n<html lang="en-AU"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><meta name="theme-color" content="#0c1110"><meta name="description" content="'+esc(description)+'"><meta property="og:title" content="'+esc(title)+'"><title>'+esc(title)+' | Primalbound</title><link rel="canonical" href="https://primalboundgame.com'+canonical+'"><link rel="stylesheet" href="'+kind+'assets/wiki.css"></head><body>'+globalHeader(mode)+body+globalFooter()+(wiki?'<script src="../../assets/wiki.js" defer></script>':"")+"</body></html>\n";
}

function buildWiki(mode,markdown){
 const web=mode==="web",rendered=renderMd(markdown),title=web?"Primalbound Web — Player Wiki":"Primalbound World — Player Wiki";
 const verified=web
  ? markdown.match(/Latest verified Web Preview:\s*(W\d+(?:\.\d+)?)/)?.[1]
  : markdown.match(/published Primalbound World\/Desktop (M\d+(?:\.\d+)?)/i)?.[1];
 if(!verified)throw Error("Cannot identify the verified "+mode+" player-guide version");
 const version=web?"Preview "+verified:"Windows Playtest "+verified,headline=web?"The complete guide to your dinosaur expedition RPG.": "The complete guide to your 3D dinosaur adventure.";
 const subtitle=web?"Find campaign tips, gear, breeding, mutations, crafting, account recovery and every major Web system.":"Learn explorer controls, companion summoning, combat, missions, homesteads and local save recovery.";
 const worldDownload=web?null:markdown.match(/\[Download the M\d+(?:\.\d+)? Windows playtest\]\((https:\/\/github\.com\/Goofylagaming\/primalbound-downloads\/releases\/tag\/[^)]+)\)/)?.[1];
 if(!web&&!worldDownload)throw Error("Missing verified World Windows release link in the player guide");
 const destination=web?"https://primalboundgame.com/web/":worldDownload,cta=web?"Play Primalbound Web":"Download World";
 const warning=web?"This guide documents the verified Web Preview through "+verified+". The game you open may have a different release, and saves do not transfer automatically to World.":verified+" is a Windows development playtest. World saves are local; Web accounts and cloud progress do not transfer automatically.";
 const aside='<aside class="wiki-sidebar" id="wiki-sidebar"><p class="sidebar-title">'+(web?"WEB":"WORLD")+' • HANDBOOK</p><div class="search-wrap"><label for="wiki-search">Search this guide</label><input class="search-input" id="wiki-search" type="search" autocomplete="off" placeholder="Search all sections…" aria-controls="search-results"><p class="shortcut">Press / or Ctrl+K to search</p></div><nav aria-label="Guide chapters">'+sidebarLinks(mode,rendered.sections)+'</nav></aside><button class="sidebar-scrim" type="button" data-sidebar-scrim aria-label="Close chapters" aria-hidden="true"></button>';
 const main='<main class="wiki-main" id="main-content"><div class="crumbs"><a href="/">Home</a><span>›</span><a href="/'+mode+'/">'+(web?"Web":"World")+'</a><span>›</span>Wiki</div><div class="hero"><p class="eyebrow">Player Wiki</p><h1>'+esc(headline)+'</h1><span class="version-chip">'+esc(version)+'</span><p>'+esc(subtitle)+'</p><div class="hero-actions"><a class="btn" href="'+destination+'">'+cta+'</a><a class="btn secondary" href="/'+(web?"world":"web")+'/wiki/">Open '+(web?"World":"Web")+' Wiki</a></div><p class="notice">'+esc(warning)+'</p></div><div class="search-results" id="search-results" role="region" aria-label="Search results" aria-live="polite" hidden></div><article class="wiki-article">'+rendered.html+'</article><p class="wiki-end"><a href="#main-content">Back to top ↑</a></p></main>';
 return {html:layout({title,description:subtitle,mode,body:'<div class="wiki-shell">'+aside+main+"</div>"}),sections:rendered.sections};
}

function landing(mode){
 const home=mode==="home",web=mode==="web-landing",title=home?"Explore Primalbound":web?"Primalbound Web":"Primalbound World";
 const card=(eyebrow,title,description,first,firstName,second,secondName)=>'<section class="portal-card"><p class="card-label">'+eyebrow+'</p><h2>'+title+'</h2><p>'+description+'</p><div class="card-buttons"><a class="btn" href="'+first+'">'+firstName+'</a><a class="btn secondary" href="'+second+'">'+secondName+"</a></div></section>";
 const worldDownload="https://github.com/Goofylagaming/primalbound-downloads/releases/tag/m36-5-build-40506051466",webPlay="https://primalbound-game.floot.app";
 const cards=home?card("Browser Expedition","Web RPG","Lead a pack of dinosaurs through stages, bosses, mutations, crafting and breeding. Web accounts and saves stay independent.","/web/wiki/","Web Player Wiki",webPlay,"Play Web")+card("3D Windows RPG","World / Desktop","Explore as a human character with companion dinosaurs, live combat, settlements and physical expedition routes.","/world/wiki/","World Player Wiki",worldDownload,"Download World"):web?card("Player handbook","Web Wiki","Campaign, dinosaurs, equipment, crafting, biomes, endgame and save recovery.","/web/wiki/","Read Web Wiki",webPlay,"Play Browser Game")+card("Other Primalbound game","World / Desktop","World is a separate 3D Windows game with independent save progress.","/world/wiki/","Read World Wiki","/world/","World Overview"):card("Player handbook","World Wiki","Movement controls, companions, crafting, combat, missions, exploration, breeding and local saves.","/world/wiki/","Read World Wiki",worldDownload,"Download World")+card("Other Primalbound game","Web","Web is a browser RPG with a different combat flow and independent account saves.","/web/wiki/","Read Web Wiki","/web/","Web Overview");
 return layout({title,description:"Official Primalbound player guides for Web and the Windows World playtest.",mode,body:'<main class="portal" id="main-content"><p class="eyebrow">PRIMALBOUND PLAYER HUB</p><h1>'+title+'</h1><p class="portal-intro">'+(home?"Two distinct ways to play. Choose your version for complete instructions, current release links and help.":"Find the complete player wiki or open the currently available game.")+'</p><div class="portal-grid">'+cards+'</div><p class="crumb-back">'+(home?"Game modes use separate accounts, worlds and save progress.":'<a href="/">← Back to the Primalbound homepage</a>')+"</p></main>"});
}

function buildAll(webMd,worldMd,css,js){
 const w=buildWiki("web",webMd),d=buildWiki("world",worldMd);
 return {files:{"index.html":landing("home"),"web/index.html":landing("web-landing"),"world/index.html":landing("world-landing"),"web/wiki/index.html":w.html,"world/wiki/index.html":d.html,"assets/wiki.css":css,"assets/wiki.js":js},counts:{web:w.sections.length,world:d.sections.length},webIds:w.sections.map(x=>x.id),worldIds:d.sections.map(x=>x.id)};
}

const repoRoot=path.resolve(path.dirname(fileURLToPath(import.meta.url)),"../..");

const read=p=>fs.readFileSync(path.join(repoRoot,p),"utf8");

const site=buildAll(read("docs/PRIMALBOUND_WEB_COMPLETE_PLAYER_GUIDE.md"),read("docs/PRIMALBOUND_WORLD_DESKTOP_COMPLETE_PLAYER_GUIDE.md"),read("site/src/wiki.css"),read("site/src/wiki.js"));

if(site.counts.web<44||site.counts.world!==23)throw new Error("Unexpected chapter counts "+JSON.stringify(site.counts));

const out=path.join(repoRoot,"site","dist"),check=process.argv.includes("--check"),stale=[];

for(const [rel,contents] of Object.entries(site.files)){const target=path.join(out,rel);if(check){if(!fs.existsSync(target)||fs.readFileSync(target,"utf8")!==contents)stale.push(rel);}else{fs.mkdirSync(path.dirname(target),{recursive:true});fs.writeFileSync(target,contents,"utf8");}}

if(stale.length){console.error("Outdated wiki output:",stale.join(", "));process.exitCode=1;}else console.log((check?"Verified":"Generated")+" Web "+site.counts.web+" topics / World "+site.counts.world+" topics.");

