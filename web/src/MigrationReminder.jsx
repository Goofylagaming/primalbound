import React from "react";

/** Shown only to new guests on the old website path, so it stays out of the start-up bundle. */
export default function MigrationReminder({onOpenImport,onDismiss}){
 return <div className="migration-banner">
  <div><strong>Old website save?</strong><p>Export it from the old site, then import it under Legacy. It does not transfer on its own.</p>
  <div className="migration-actions"><a href="https://primalbound-web-preview.onrender.com/" target="_blank" rel="noopener noreferrer">OPEN OLD GAME ↗</a><button onClick={onOpenImport}>GO TO SAVE IMPORT</button></div></div>
  <button aria-label="Dismiss save migration reminder" className="migration-dismiss" onClick={onDismiss}>✕</button>
 </div>;
}
