import React,{Component,Suspense} from 'react';
// Keep loading/recovery styling in the initial bundle, even if the activity download fails.
import './activityLoading.css';
export function ActivityLoading({label}){
 return <section className="activity-loading" role="status" aria-busy="true"><span className="op-kicker">PRIMALBOUND OUTPOST</span><h2>Opening {label}…</h2><p>Loading this activity. Your current pack and save stay in place.</p><div className="activity-loading-bars" aria-hidden="true"><span/><span/><span/></div></section>;
}
export default class ActivityBoundary extends Component{
 state={failed:false};
 static getDerivedStateFromError(){return {failed:true};}
 render(){
  if(this.state.failed)return <section className="activity-error" role="alert"><span className="op-kicker">ACTIVITY UNAVAILABLE</span><h2>This screen could not be opened.</h2><p>The connection may have interrupted a download, or the game may have updated. Return to your game, or export your current progress before refreshing. This recovery screen does not clear your save.</p><div className="activity-error-actions"><button type="button" onClick={this.props.onHome}>{this.props.homeLabel||'Return to Outpost'}</button><button type="button" onClick={this.props.onExport}>Export current save</button></div></section>;
  return <Suspense fallback={<ActivityLoading label={this.props.label}/>}>{this.props.children}</Suspense>;
 }
}
