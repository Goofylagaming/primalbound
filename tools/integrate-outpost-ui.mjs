/** One-time, hash-guarded integration; never reads credentials or save data. */
import fs from 'node:fs';
import {createHash} from 'node:crypto';
const hash=s=>createHash('sha1').update('blob '+Buffer.byteLength(s)+'\0').update(s).digest('hex');
function edit(path,before,after,transform){
 const source=fs.readFileSync(path,'utf8');
 if(hash(source)===after){console.log(path+' already integrated');return;}
 if(hash(source)!==before)throw Error(path+' changed since review; refusing to overwrite.');
 const result=transform(source);
 if(hash(result)!==after)throw Error(path+' output differs from tested source.');
 fs.writeFileSync(path,result);console.log(path+' matches tested SHA '+after);
}
function once(s,oldText,newText){
 if(s.split(oldText).length!==2)throw Error('Integration anchor is missing or duplicated.');
 return s.replace(oldText,newText);
}
edit('web/src/App.jsx','57fac754687fabd9c15df2ae6e402ed2e9ce4ea0','4a5061ea933e17d815a41d7dd62a3422535313ae',s=>{
 s=once(s,'import AccountPanel,{AccountButton} from "./AccountPanel.jsx";','import AccountPanel from "./AccountPanel.jsx";\nimport {OutpostSidebar,OutpostHeader,OutpostOverview} from "./OutpostUI.jsx";');
 const start=s.indexOf('const menu='),end=s.indexOf('export default function App()',start);
 if(start<0||end<start)throw Error('Menu boundary missing');
 s=s.slice(0,start)+s.slice(end);
 s=once(s,'const [tab,setTab]=useState("world");','const [tab,setTab]=useState("overview");');
 s=once(s,'useEffect,useMemo,useRef,useState','useCallback,useEffect,useMemo,useRef,useState');
 s=once(s,'const [menuOpen,setMenuOpen]=useState(false);','const [menuOpen,setMenuOpen]=useState(false);\n const closeMenu=useCallback(()=>setMenuOpen(false),[]);');
 s=once(s,'function changeTab(key){setTab(key);setMenuOpen(false);}','function changeTab(key){setTab(key);setMenuOpen(false);window.scrollTo({top:0,behavior:"instant"});}');
 const a=s.indexOf(' return <div className="shell">'),b=s.indexOf('   {typeof window',a);
 if(a<0||b<a)throw Error('Shell boundary missing');
 s=s.slice(0,a)+` return <div className="shell outpost-shell">
  <a className="op-skip" href="#outpost-content">Skip to game content</a>
  <OutpostSidebar tab={tab} save={save} now={tick} open={menuOpen} onClose={closeMenu} onNavigate={changeTab}/>
  <main className="main" id="outpost-content" tabIndex={-1}>
   <OutpostHeader tab={tab} save={save} now={tick} cloud={cloud} open={menuOpen} onMenu={()=>setMenuOpen(v=>!v)} onNavigate={changeTab}/>
   {tab==="overview"&&<OutpostOverview save={save} now={tick} cloud={cloud} party={party} packPower={packPower} onNavigate={changeTab} onContinue={()=>{chooseStage(Math.min(encounters.length,save.stage));changeTab("world");}} onCollect={claimIdle} onRecover={recoverEnergy} onClaimMission={claimMission}/>}
`+s.slice(b);
 s=once(s,'  </div>\n   {combat&&','  </main>\n   {combat&&');
 s=once(s,'Idle progression in this prototype is calculated locally; server-verified progression will come with cloud accounts.','Idle rewards are calculated on this device. Cloud accounts sync saves; they do not verify reward calculations.');
 s=once(s,'This protects progress until cloud accounts are implemented.','Keep a personal backup alongside your local or cloud save.');
 return s;
});
edit('web/src/main.jsx','611f9cd86f393ac636f756dbce55cdce77ec3cdb','bccb5fadc59b7f6f027a63c8dc4dd55295700025',s=>once(s,'import "./styles.css";','import "./styles.css";\nimport "./outpostUI.css";'));
