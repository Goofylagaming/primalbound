import {commitGuestImportTransaction} from "./saveReplacement.js";
export async function commitArchivedImport(storage,saveKey,restored,source){

 if(!storage)throw new Error("Browser storage is unavailable.");

 const serialized=JSON.stringify(restored);
 const beforeKey=saveKey+"-backup-before-import";
 const current=storage.getItem(saveKey)??null,previous=storage.getItem(beforeKey)??null;
 const hash=async raw=>Array.from(new Uint8Array(await crypto.subtle.digest("SHA-256",new TextEncoder().encode(raw))),b=>b.toString(16).padStart(2,"0")).join("");
 const receiptKey=saveKey+"-import-receipt-"+await hash(source.identity);
 if((storage.getItem(saveKey)??null)!==current||(storage.getItem(beforeKey)??null)!==previous)throw new Error("Save changed during import. Review the current progress and try again.");
 const existing=storage.getItem(receiptKey);
 if(existing!==null){
  const receipt=JSON.parse(existing);
  if(current===serialized&&receipt.target===serialized)return beforeKey;
  throw new Error("This save was already imported. Your current progress and original recovery copies were kept.");
 }
 const archives=[];
 for(const raw of [source.raw,current,previous])if(raw!==null){
  const key=saveKey+"-import-archive-"+await hash(raw);
  const saved=storage.getItem(key);
  if(saved!==null&&saved!==raw)throw new Error("An import recovery archive could not be verified.");
  if(saved===null)storage.setItem(key,raw);
  if(storage.getItem(key)!==raw)throw new Error("Browser storage did not confirm an import recovery archive. No progress was replaced.");
  archives.push(key);
 }
 // Hashing yields to autosaves/other tabs: recheck all mutable copies before writing.
 if((storage.getItem(saveKey)??null)!==current||(storage.getItem(beforeKey)??null)!==previous||storage.getItem(receiptKey)!==null)throw new Error("Save changed during import. Review the current progress and try again.");
 const receipt=JSON.stringify({target:serialized,archives});
 try{
  storage.setItem(receiptKey,receipt);
  if(storage.getItem(receiptKey)!==receipt)throw new Error("Browser storage did not confirm the import receipt.");
  return commitGuestImportTransaction(storage,saveKey,restored);
 }catch(error){
  // Keep verified archives even after failure. A stale receipt fails safely on retry.
  try{storage.removeItem(receiptKey);}catch{}
  throw error;
 }
}
