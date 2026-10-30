# W41.10 — Collection navigation and narrow layouts

Parent: verified W41.9, e31536583fbd4399c9ea695204a29206027fe863. Keep this work in the private combined W41 release batch. No save, balance, timer, reward or schema changes; schema 29 remains current.

## Findings and implementation

The Hatchery used journal-focus-target, but its scroll margin was defined only in the optional Expedition Journal stylesheet. A fresh Hatchery family record could therefore focus behind the sticky Outpost header. The header now measures its own height and supplies a clearance variable on its shell before passive focus effects run. ResizeObserver tracks changes; a window-resize fallback and 145px CSS fallback remain available. Cleanup disconnects the observer/listener and removes the owned variable. The always-loaded Outpost stylesheet applies the measured margin (header height plus 16px) to journal focus targets and companion profiles, independently of optional Journal CSS.

Family records have an accessible name. Close/Escape clears the record and uses the existing nursery focus mechanism to return to that offspring's exact View Lineage button. Founder records reached from a Sanctuary profile have no offspring trigger, so return to the focusable Hatchery heading. Escape also closes a companion profile through its existing close/return-focus path. These key handlers stop the handled Escape from bubbling into unrelated actions.

A real 24-W name exposed three overflow defects at width320: the Hatchery child card scrolled 428px inside 275px, the profile 579/275 and Sanctuary card 385/275 (collection386/277). Scoped wrapping/min-width rules now keep child, lineage, profile and collection text within their cards; Close controls do not shrink away. Names and IDs are not truncated or modified.

## Browser evidence

Existing naturally earned localhost guest; no fixture injection or import. Family records were opened directly from Outpost before visiting the Journal. Desktop viewport1280 had page width1265, header bottom123.8px, record top140.01px and gap16.21px. Mobile390 had page375, record scroll/client346/346 and gap16.11px. Mobile320 had page305, lineage275/275 and gap16.01px. The measured margin updated with the header's resized height.

Escape removed the family record and restored its own View Lineage trigger. A founder family reached through Ragnar's Sanctuary profile showed the offspring and closed to hatchery-title. Companion-profile Escape closed the panel and returned to the same View companion record button. Three saved pair cards stacked in one column at390 and320; every card's scroll width matched its client width (344 and274 respectively). Reverse-order selection still chose raptor/rex and focused Parent A.

Using the normal rename UI, River Guardian was temporarily named 24 W characters to verify real long-name layouts. Final results at320: child275/275, family275/275, profile275/275, Sanctuary card275/275 and collection277/277. The name was restored to River Guardian through the UI. Bones11924/Herbs5, one offspring, zero eggs, all three plans and the original party remained. The browser reported no console errors; final exact-build metadata is recorded separately. Screenshot: .release-evidence/w41-10-lineage-mobile.jpg. Browser control briefly failed after the checks; resetting its tool session recovered the same existing tab without changing the save, then allowed final capture and cleanup. Browser sizing was reset and only the owned test tab closed.

This is browser/layout work, so no implementation-mirroring style tests were added. Run the inherited complete gameplay/cloud suites, normal build/notes fingerprint and exact-commit CI before calling this candidate verified. Startup budget in the reviewed assets is 448197 bytes raw /147713 gzip, CSS122527, 61 lazy chunks. Source review includes the observer lifecycle, Escape paths (including the unavailable-profile fallback), CSS ownership and unchanged state handlers.

The completed checks cover the listed desktop/mobile widths and supported name length, not every device, browser or accessibility setting. Public hosting, HerbyBot, desktop and Notion were not modified. Keep existing publication verification and daily/six-hour cadence. Existing prepared endgame evidence still supports the 200% total Growth cap; this navigation change adds no new power progression.
