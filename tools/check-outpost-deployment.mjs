/** Read-only public HTTP smoke check. Never signs in or reads/writes player saves. */
const addresses = [
 'https://primalbound-web-preview.onrender.com/',
 'https://primalbound-cloud-preview.onrender.com/',
 'https://hollowvalleyisle.com/primalbound/'
];
const delay = ms => new Promise(resolve => setTimeout(resolve, ms));
async function getText(url) {
 const response = await fetch(url, {signal: AbortSignal.timeout(15000), headers: {'Cache-Control':'no-cache'}});
 if (!response.ok) throw new Error(`HTTP ${response.status} for ${new URL(url).pathname}`);
 return response.text();
}
async function check(address) {
 const html = await getText(address);
 const script = html.match(/<script\b[^>]*src=["']([^"']+\.js)["']/i)?.[1];
 const css = html.match(/<link\b[^>]*href=["']([^"']+\.css)["']/i)?.[1];
 if (!script || !css) throw new Error('Build assets missing from HTML');
 const [js, styles] = await Promise.all([getText(new URL(script,address)),getText(new URL(css,address))]);
 const scriptsReady=['The wilds are calling.','outpost-content','Build a stronger outpost.','Field Tonic','LOCKED · PROTECTED','TOTAL SKILL LEVEL'].every(marker=>js.includes(marker));
 const stylesReady=['.op-sidebar','.camp-skills','.cs-workspace','.gear-lock-toggle'].every(marker=>styles.includes(marker));
 if (!scriptsReady || !stylesReady) throw new Error('Skills, crafting or gear-lock assets are not deployed yet');
 return {address,script,css,skills:true,crafting:true,gearLocks:true};
}
const remaining = new Set(addresses);
const errors = new Map();
for (let attempt=1; attempt<=24 && remaining.size; attempt++) {
 await Promise.all([...remaining].map(async address => {
  try { console.log('SKILLS RELEASE VERIFIED', JSON.stringify(await check(address)));remaining.delete(address);errors.delete(address); }
  catch(error) {errors.set(address,error.message);console.log(`Waiting for deployment (${attempt}/24): ${address} — ${error.message}`);}
 }));
 if (remaining.size && attempt<24) await delay(15000);
}
if (remaining.size) throw new Error('Skills deployment not verified: '+JSON.stringify(Object.fromEntries(errors)));
for (const address of [addresses[1],addresses[2]]) {
 const response = await fetch(new URL('api/capabilities',address),{signal:AbortSignal.timeout(15000)});
 if (!response.ok) throw new Error('Public account capability endpoint returned HTTP '+response.status);
 const result = await response.json();
 if(result.accounts!==true||result.cloudSaves!==true)throw new Error('Previously enabled account/save capabilities are unavailable at '+address);
 console.log('ACCOUNT CAPABILITIES', JSON.stringify({address,accounts:true,cloudSaves:true}));
}
console.log('All three deployed Skills releases and public account capability endpoints verified. No authenticated save was accessed.');
