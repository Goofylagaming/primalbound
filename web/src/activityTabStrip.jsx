import React from 'react';
import './activityTabStrip.css';

/** Shared pressed-tab row. The selected id is view state, not a save field. */
export default function ActivityTabStrip({label, tabs, value, onChange}) {
  return <nav className="pb-tab-strip" aria-label={label}>{tabs.map(tab => <button type="button" key={tab.id} aria-pressed={value === tab.id} onClick={() => onChange(tab.id)}>{tab.label}</button>)}</nav>;
}
