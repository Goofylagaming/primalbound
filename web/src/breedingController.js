/** Optional tools read the latest state after loading, then commit synchronously. */
export async function requestReviewedBreeding({showMessage,loadApi=()=>import('./breedingReviews.js'),...options}){
 try{const api=await loadApi(),result=api.reviewedBreedingAction(options);showMessage(result.ok?'Egg created! Visit the Hatchery when incubation finishes.':result.reason);return result;}
 catch{return {ok:false,reason:'Unable to load breeding tools. Your pair was not confirmed.'};}
}
