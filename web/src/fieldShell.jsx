import React, {useEffect, useRef, useState} from 'react';
import {Backpack, Pin, X} from 'lucide-react';
import OfflineActivityReport from './OfflineActivityReport.jsx';
import {gatheringPreview} from './campSkills.js';
import {formatWait} from './outpostNavigation.js';
import {journeyView} from './journey.js';
import {gainLines} from './gainLines.js';
import {previousVisitEndedAt, visitStartedAt} from './browserVisit.js';
import {shouldWelcomeBack} from './welcomeBack.js';
import './fieldShell.css';

const HIDDEN_KEY = 'primalbound-gathering-banner';

function bannerHidden() {
  try { return sessionStorage.getItem(HIDDEN_KEY) === 'hidden'; } catch { return false; }
}

/** Each bar belongs to one hub: gathering to Town & Home, the pinned goal to Quests. Messages and Welcome back work everywhere. */
export default function FieldShell({gate, hub, save, now, notices: seededNotices = [], onCollect, onCollectAway, onNavigate, onNotify = () => {}, forceWelcome = false, forceHidden = false}) {
  const [heard, setHeard] = useState([]);
  useEffect(() => {
    const onNotice = event => {
      const text = String(event.detail ?? '');
      const id = `${Date.now()}-${Math.random()}`;
      setHeard(list => [...list.slice(-5), {id, text}]);
      window.setTimeout(() => setHeard(list => list.filter(item => item.id !== id)), 4200);
    };
    window.addEventListener('pb-notice', onNotice);
    return () => window.removeEventListener('pb-notice', onNotice);
  }, []);
  const notices = [...seededNotices, ...heard];
  const [hidden, setHidden] = useState(() => forceHidden || bannerHidden());
  const [welcome, setWelcome] = useState(() => forceWelcome || shouldWelcomeBack(previousVisitEndedAt, visitStartedAt));
  const gather = gatheringPreview(save, now);
  const focus = journeyView(save).focus;
  const pinned = Boolean(focus?.pinned);
  function hideBanner() {
    try { sessionStorage.setItem(HIDDEN_KEY, 'hidden'); } catch { /* The banner can still hide for this render. */ }
    setHidden(true);
  }
  function showBanner() {
    try { sessionStorage.removeItem(HIDDEN_KEY); } catch { /* Showing the banner does not need storage. */ }
    setHidden(false);
  }
  function notify(line) {
    onNotify(line);
    if (typeof window !== 'undefined') window.dispatchEvent(new CustomEvent('pb-notice', {detail: line}));
  }
  function announceGathering() {
    const preview = gatheringPreview(save, Date.now());
    for (const line of gainLines(preview.reward)) notify(line);
    if (preview.xp > 0) notify(`+${Math.floor(preview.xp).toLocaleString('en-AU')} skill XP`);
  }
  function collectGathering() {
    announceGathering();
    onCollect();
  }
  function collectAway(action) {
    if (action === 'collect') announceGathering();
    return onCollectAway(action);
  }
  return <>
    {(hub === 'town' || hub === 'quests') && <div className="pb-field-hud">
      {hub !== 'town' || gate?.('camp') ? null : hidden ? <div className="pb-activity-banner is-hidden"><button type="button" onClick={showBanner}>Show gathering</button><span>The worker is still on {gather.activity.name}. Finished cycles stay ready.</span></div> : <section className="pb-activity-banner" aria-label="Current gathering">
        <div className="pb-activity-copy">
          <span className="pb-activity-kicker">Gathering now</span>
          <strong>{gather.activity.name}</strong>
          <small>{gather.capReached ? 'Storage cap reached' : `${formatWait(gather.nextMs)} until the next cycle`}</small>
        </div>
        <div className="pb-activity-meter" role="progressbar" aria-label={`${gather.activity.name} progress`} aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round(gather.cyclePercent)}><span style={{width: `${Math.max(0, Math.min(100, gather.cyclePercent))}%`}}/></div>
        <div className="pb-activity-actions">
          <button type="button" className="op-button op-button-primary" disabled={!gather.cycles} onClick={collectGathering}><Backpack size={15}/>Collect</button>
          <button type="button" onClick={hideBanner} title="Hides this bar for the visit. The worker stays on this plot, and finished cycles stay ready to collect.">Stop</button>
        </div>
      </section>}
      {hub === 'quests' && !gate?.('journal') && <section className="pb-goal-strip" aria-label="Tracked Journey goal">
        {pinned ? <>
          <Pin size={15}/>
          <div><span>Pinned goal</span><strong>{focus.name}</strong></div>
          <div className="pb-goal-meter" role="progressbar" aria-label={`${focus.name} progress`} aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round(focus.percent)}><span style={{width: `${Math.max(0, Math.min(100, focus.percent))}%`}}/></div>
          <button type="button" onClick={() => onNavigate('journal')}>{focus.ready ? 'Reward ready' : 'Open Journey'}</button>
        </> : <>
          <Pin size={15}/>
          <div><span>Journey</span><strong>No goal is pinned</strong></div>
          <button type="button" onClick={() => onNavigate('journal')}>Pin a goal</button>
        </>}
      </section>}
    </div>}
    <div className="pb-gains" aria-live="polite" role="status">{notices.map(notice => <p key={notice.id} className={notice.text.startsWith('+') ? 'is-gain' : ''}>{notice.text}</p>)}</div>
    {welcome && <WelcomeBack save={save} now={now} gathering={gather} onClose={() => setWelcome(false)} onCollect={collectAway}/>}
  </>;
}

function WelcomeBack({save, now, gathering, onClose, onCollect}) {
  const closeRef = useRef(null);
  useEffect(() => {
    closeRef.current?.focus();
    const onKey = event => { if (event.key === 'Escape') onClose(); };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);
  return <div className="pb-welcome-layer">
    <button type="button" className="pb-welcome-backdrop" aria-label="Close welcome back" onClick={onClose}/>
    <section className="pb-welcome" role="dialog" aria-modal="true" aria-labelledby="pb-welcome-title">
      <button type="button" ref={closeRef} className="pb-welcome-close" aria-label="Close welcome back" onClick={onClose}><X size={18}/></button>
      <h2 id="pb-welcome-title">Welcome back</h2>
      <OfflineActivityReport save={save} now={now} gathering={gathering} onCollect={onCollect}/>
    </section>
  </div>;
}
