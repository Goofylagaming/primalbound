# W83 — Live-event controls

Status: private ChatGPT comparison candidate, based on W82.3. This document is the W83 design and acceptance contract. A candidate build does not publish a schedule or start enrollment.

## 1. Summary

W83 gives an explicitly authorised operator a complete flow to draft, preview, publish and audit the existing 28-day Season Zero schedule. Players receive the published schedule and a clear enrollment status, while administrators review all dates in Australia/Brisbane time. Dates become permanently immutable when the published opening time is reached; emergency controls pause new enrollment while preserving existing participation, expeditions and earned claims. The implementation extends the current single-season framework and existing durable account storage.

## 2. Scope boundaries

### In scope

- A capability-gated **Player account → Event controls** screen, available only to an explicitly configured event administrator.
- A private draft, a server-validated review, an accurate player-facing schedule preview and explicit confirmation before publication.
- Brisbane date entry and review, alongside canonical UTC values in the server contract. The end is always exactly 28 days after the start.
- Publishing, replacing or cancelling a future schedule before its opening; discarding an unpublished draft; restoring an eligible earlier published snapshot before opening.
- A durable revision, authenticated actor, reason and audit record for each successful change. Stale edits and ambiguous network retries have defined behavior.
- A permanent opening/closing boundary, an emergency pause for new enrollment, safe resume within the original window and restart/recovery procedures.
- PostgreSQL and the existing SQLite compatibility path, with the existing database/backup protection retained.
- Regression coverage for existing saves, activity evidence and reward claims, including the separation of Web and World save spaces.

### Out of scope

- A second season, repeating schedules, arbitrary durations, season resets, moving an opened season, reopening a closed season or any migration to a multi-season model.
- New reward definitions, reward rebalancing, replacing seasonal reward records or claim behavior (W84), and catch-up mechanics (W85).
- A new server-authoritative gameplay or anti-cheat system, a new save format, administrative inventory editing or retroactive removal of earned progress.
- Changes to the completed 172-creature artwork catalog.
- Desktop packaging, controller support, Steam integration or Steam publication.
- Automatically merging Web and World saves or publishing a comparison candidate to production.

## 3. Data model / contracts

### Extend one schedule; do not introduce a season collection

Retain the existing season identity and validation: `version: 1`, `id: "season-zero"`, canonical UTC start/end timestamps and a duration of **2,419,200,000 milliseconds**. There is no `nextSeason`, recurrence rule or season creation endpoint. User-entered starts are interpreted in `Australia/Brisbane`; the server stores and compares instants. The UI computes the fixed end, and the server independently verifies it.

The candidate uses two small records in the existing backed-up database:

| Record | Fields and purpose |
| --- | --- |
| `pb_event_control`, singleton `id=1` | A versioned payload containing `managed`, monotonic `revision`, `createdAt`, `bootstrapSeason`, `published`, `draft`, `enrollmentPaused`, `lockedAt` and `closedAt`. |
| `published` | `null` or the existing Season Zero configuration. Only this field supplies the public schedule. |
| `draft` | `null` or `{season, reason, updatedAt, updatedBy}`. It is private and cannot change player eligibility. |
| `bootstrapSeason` | The original imported environment configuration, retained to detect conflicting legacy configuration on later startup. It is never a fallback for managed deployments. |
| `lockedAt` / `closedAt` | Initially `null`; once observed, respectively retain the original start/end. They cannot be cleared or moved. |
| `pb_event_audit` | Append-only rows keyed by revision, with a unique request ID, actor, action, reason, server time, payload fingerprint, and before/after control snapshots. These rows also serve as durable idempotency receipts; a separate receipt table is unnecessary. |

The database transaction serialises operations on the singleton. It validates `expectedRevision` against the locked row, rechecks current server time **after obtaining the lock**, updates the record, appends its audit/receipt and commits together. If validation or the transaction fails, the change has no partial result. Successful configuration changes and recorded automatic opening/closing observations advance the same revision. A preview advances nothing. Startup checks that an existing control record matches its latest audit/receipt; retained audit history prevents a missing control row from being re-created as an unmanaged installation.

The revision belongs to the complete control record, including its draft and enrollment pause. This prevents an administrator from publishing a preview that became stale after another administrator changed a draft or paused enrollment. The UI must refresh and require another review on a conflict; it must not silently overwrite or rebase the original confirmation.

### Activation and backwards compatibility

Before management is enabled, the deployment retains its existing version-1 calendar payload and season rules. Enabling event administration imports the currently configured Season Zero once, or remains unscheduled if no season is configured. An already opened or closed imported schedule is immediately locked, preserving its dates. Database-backed readers check the durable authority on every request so another server instance cannot activate management behind an outdated local cache; if that row cannot be read, calendar eligibility fails closed even when the last observed mode was unmanaged. An unmanaged row that can be read still permits the legacy calendar during backup protection; managed eligibility requires healthy durable storage and backup protection.

After activation, the durable control record remains the schedule authority even if administration is disabled. Disabling the screen must not resurrect an older environment date. A conflicting nonempty legacy configuration fails startup with an operator error; clearing that setting is permitted. Unavailable or invalid managed storage fails closed for new calendar eligibility, without issuing a substitute schedule or rewriting saved progress. Every serving process must be updated to a managed-state-aware W83 build before activation; a still-running W82 instance cannot participate in this authority contract.

### Administration API

The server mounts the following routes under `/api/event-admin/` (including the existing `/web` prefix where used):

| Route | Contract |
| --- | --- |
| `GET status` | Returns enabled/authorised capability and the cookie-derived account identity. It reveals no administrator roster. |
| `GET state` | Returns the published schedule, draft, revision, server time, retained boundaries, current lifecycle, allowed actions and newest audit page. |
| `GET audit?beforeRevision=N` | Returns bounded, descending audit pages with an exclusive cursor. |
| `POST preview` | Validates the proposed action at `expectedRevision` and returns its effect without saving or publishing it. |
| `POST action` | Requires the same reviewed terms, `expectedRevision`, a UUID `requestId`, and a 5–240 character reason. Revalidates before atomically committing. |

Supported actions are `saveDraft`, `discardDraft`, `publishDraft`, `cancelSchedule`, `rollback`, `pauseEnrollment` and `resumeEnrollment`. Publication takes the saved draft; the request cannot substitute different dates during confirmation. Rollback selects an audited published snapshot, clears the pending draft and restores the snapshot's enrollment-pause setting. It never rolls back player records.

Both draft save and publication require a start at least **five minutes beyond the current server time**. This is a W83 scheduling guard, not an additional enrollment window. Retrying a successful action with the same account, request ID and normalised payload returns its original receipt without another audit entry. Reusing that ID for different terms or another actor is rejected. The response distinguishes the original receipt's applied revision from the current control state, which may have advanced since the action.

### Player contract

Managed deployments issue a version-2 calendar containing the existing `now`, `slot` and `season` plus:

```json
{"control":{"revision":4,"enrollmentOpen":true,"enrollmentPaused":false}}
```

The published season retains the same identity and dates. Its enrollment gate is true only within the original `[startsAt, endsAt)` window, when not paused and when storage/clock protections permit it. A client must validate the response and fetch a current calendar when confirming enrollment. Its display clock may close an issued window, but may not independently open enrollment from a stale response.

Player and admin previews share schedule/status rendering. Draft preview is explicitly private; current publication and proposed publication are visibly distinct. The preview shows the complete schedule the player UI will render and labels when the enrollment status changes. It cannot guarantee future clock-dependent wording remains identical to wording shown today.

No player-save fields or reward-record formats are added. Existing enrolled dispatches, activity evidence, extraction and earned claims use their existing protections. The pause applies to new enrollment, not to an already earned entitlement.

## 4. Permission & audit model

Event administration is an explicit server-side grant, independent of a community moderator role. The operator enables `PRIMALBOUND_EVENT_ADMIN_ENABLED` and configures existing account IDs or usernames through `PRIMALBOUND_EVENT_ADMINS` / `PRIMALBOUND_EVENT_ADMIN_USERNAMES`. Resolution must match real existing accounts; configuration cannot create an account or grant access based on a browser-supplied name. An empty or invalid enabled administrator configuration fails startup.

Every private operation uses the existing authenticated, HTTP-only cookie session. Other than capability discovery, requests also pin `X-Primalbound-Account` to the session account. Mutations and previews require accepted same-origin `Origin`, JSON content type and `X-Primalbound-Event-Admin: 1`. The server authorises each call, including receipt replay; UI visibility is only a convenience. Switching or expiring accounts invalidates pending UI reviews and stale responses.

Inputs have exact schemas, bounded bodies, bounded reasons and rate limits. Responses are not cached. No request can supply a trusted actor, bypass revision validation or change a different season. Status codes distinguish invalid input, missing authentication, forbidden access, stale/locked terms, throttling and protected/unavailable storage.

Every successful action records the server-derived account ID and username snapshot, server timestamp, reason, action, resulting revision and before/after configuration in the same transaction. Automatic initialization and observed opening/closing have a system actor. The admin view shows Brisbane timestamps and readable actions, with older entries paginated. No password, session cookie or authentication token is copied into the audit record.

Application controls expose no edit/delete-audit endpoint. This is an application audit trail, not a claim of cryptographic tamper-proof storage against a database owner. Existing database access and backup controls remain necessary. Failed/unauthorised actions produce no control mutation or fabricated successful audit entry; routine security diagnostics should avoid credential logging.

## 5. Lifecycle & state machine

The player-facing lifecycle remains **unscheduled → scheduled → active → closed**. The operator's draft/review/publication workflow sits alongside it. A draft is not a second live season, and paused enrollment is a flag on the original published schedule, not a replacement lifecycle.

```mermaid
stateDiagram-v2
    [*] --> Unscheduled
    Unscheduled --> Draft: Save private draft
    Draft --> Published: Review and publish
    Draft --> Unscheduled: Discard unpublished draft
    Published --> Published: Correct or restore before opening
    Published --> Unscheduled: Cancel before opening
    Published --> Active: Opening time; persist permanent lock
    Active --> Closed: Original end time
    Published --> ScheduledPaused: Pause enrollment
    ScheduledPaused --> Published: Resume before opening
    ScheduledPaused --> ActivePaused: Opening time; persist permanent lock
    Active --> ActivePaused: Emergency pause
    ActivePaused --> Active: Resume before original end
    ActivePaused --> Closed: Original end time
```

The diagram shows the first draft. While a future schedule is already published, its replacement draft is independent and leaves that publication unchanged until another reviewed publish. A paused future schedule can also be corrected or cancelled before opening under the same revision rules.

**Dates become immutable at the published `startsAt`, when enrollment first becomes possible, even if no participant has yet been counted.** This conservative boundary avoids relying on an administrator's assertion that nobody has enrolled. The server retains `lockedAt=startsAt` before issuing an active managed calendar. It retains `closedAt=endsAt` once closing is observed. Neither a restart, a pause, a disabled admin flag nor a backward clock can unlock those boundaries.

| Action | Before opening | After opening, before end | After end |
| --- | --- | --- | --- |
| Save/publish replacement draft | Allowed with fresh revision and five-minute lead | Rejected | Rejected |
| Cancel schedule | Allowed; clear future publication/draft | Rejected; offer pause | Rejected |
| Restore earlier published snapshot | Allowed only to unscheduled or still-future snapshot | Rejected | Rejected |
| Pause new enrollment | Allowed | Allowed | No further enrollment exists to pause |
| Resume new enrollment | Allowed within original dates | Allowed while clock/storage are healthy | Rejected; cannot reopen |
| Finish eligible activity / claim earned rewards | Existing rules | Existing rules, including while paused | Existing close-out rules |

### Emergency procedure after opening

1. An authorised administrator reviews **Pause new enrollment**, gives an incident reason and confirms against the latest revision. The UI explains that existing participation and original dates remain intact.
2. Verify the persisted pause receipt and public enrollment status. If the response was lost, retry the same request ID or inspect state/audit; do not send an unrelated replacement action blindly.
3. Diagnose and repair the application or infrastructure while preserving the current database and player records. Existing eligible expeditions may finish; saved earned claims remain claimable under existing rules.
4. Verify the repaired service, original locked timeline, pause status, audit history, a representative in-flight activity and earned claim. Resume only if healthy and before the original end. Otherwise leave enrollment paused and allow normal close-out.

W83 does not offer a destructive post-enrollment cancel or a progress reset. If the pilot must stop admitting participants permanently, leave enrollment paused through the original end. Extending dates, adding replacement rewards or creating a replacement season requires a separate, explicitly scoped change.

## 6. Edge cases & failure modes

| Case | Required outcome |
| --- | --- |
| Two admins review revision N | The first successful write commits N+1. The second receives a conflict, retains its proposed terms for review and cannot overwrite automatically. |
| A confirmation waits on the DB lock across the start | Recheck server time after acquiring the lock. Reject any cancel/date correction that is now too late. |
| Timeout after successful publication | Same request ID returns the original receipt and current state. It neither publishes twice nor adds a duplicate audit entry. |
| Same request ID, changed dates/reason/actor | Reject; the original transaction remains the only result. |
| Crash before commit | Transaction rolls back configuration and audit together. Retry safely. |
| Crash after commit but before response | Read/replay recovers the committed schedule and receipt. |
| Restart at/after opening | Read the durable schedule, record the permanent opening boundary before active public eligibility, and retain the same season identity and dates. No background timer is required for correctness. |
| Server clock moves backward after opening/closing | Retain the boundary and fail closed for public calendar eligibility. Admin state remains inspectable with clock-protection status. It must not turn closed into active or make dates editable. |
| Client clock is wrong | Use server `now` for eligibility and an explicit Brisbane formatter for display. At a start/end boundary, require a fresh response rather than using local time to open enrollment. |
| A player reviews enrollment just before a pause | Confirmation fetches the latest calendar and refuses enrollment when it sees the pause. A response already issued/in flight cannot be retrospectively revoked; W83 makes no new anti-cheat claim. |
| Admin asks to cancel after enrollment could begin | Reject the cancellation; present the pause procedure. Do not remove enrollment, in-flight work, balances or claims. |
| Draft becomes too near/past start before confirm | Reject and require a new valid draft/review. Never silently adjust dates. |
| Invalid duration/identity, extra fields or stale revision | Reject without changing publication, audit or player data. |
| DB unavailable or existing backup protection active | Fail closed for managed calendar/admin changes; issue no fallback schedule. Retain existing local progress/claim behavior rather than resetting saves. |
| Feature flag disabled after a schedule was managed | Hide/disable administration; continue using the durable published schedule. |
| Existing activity completes while paused or after restart | Apply the original activity/eligibility evidence and existing claim rules. Do not recalculate entitlement from the pause flag. |

### Recovery boundaries

Restart recovery uses the same durable database. Configuration, audit and request receipts are committed together; enrollment, in-flight evidence and earned claims retain their existing persistence and transition protections. Tests compare those player records before and after W83 actions and restart.

For an application rollback, use a **managed-state-aware W83 build** with the current database. Rolling back to W82 after management is activated is unsafe because that application does not understand the new durable authority. Do not restore an older database just to undo application code.

A disaster restore must use a verified, coherent backup of control, audit, receipts and existing player data and establish the latest committed locked schedule before enrollment is re-enabled. If the latest state cannot be established, keep the service protected and investigate; do not invent dates or erase progress to make startup succeed. W83 cannot promise zero data loss beyond the recovery guarantees of the existing backup system. A retention/restore rehearsal is part of operational readiness, not a new backup product in this milestone.

## 7. Completion / acceptance tests

W83 is done only when the following checks pass on the same candidate source. Existing Web, server, save/evidence/claim and artwork gates remain required; their thresholds must not be weakened to accommodate this feature.

| ID | Concrete proof |
| --- | --- |
| A1 | A guest, ordinary signed-in player and community moderator without the explicit event grant cannot read private configuration/history or mutate any action, even with fabricated UI fields. Control revision and player records remain unchanged. |
| A2 | Wrong/missing account pin, wrong/missing origin, wrong intent header and non-JSON requests are rejected. Session expiry or account switching invalidates pending confirmation. |
| A3 | Save a future draft. Public calendar and published schedule are byte-equivalent in meaning to the prior publication; only draft/audit revision changes. Preview alone changes neither database nor audit. |
| A4 | Review a Brisbane start and fixed 28-day end, including a UTC date rollover. Publish and compare the real player schedule to the preview. No client timezone changes the stored instants. |
| A5 | Invalid season ID, duration, date syntax, unknown fields, past start and insufficient lead are rejected without partial changes. A saved draft that ages out is rejected at publication. |
| A6 | Two real admin sessions confirm the same revision concurrently: exactly one succeeds, one conflicts and only one successful action is audited. Retry the winner with the same ID: no duplicate change. |
| A7 | Cancel/correct/restore a valid future schedule. Verify one audited revision and correct public calendar. Attempt each at and after the opening boundary: all date-changing actions fail. |
| A8 | Restart before opening, across opening and after close. Configuration, pause, audit/receipts and locked dates survive. Inject a unit-test clock reversal after each retained boundary; no unlock/reopen occurs. |
| A9 | Review enrollment, pause with another admin session, then confirm enrollment. The updated client refuses new enrollment. Existing enrolled participants can still dispatch qualifying activities and complete previously started work. |
| A10 | Save representative enrollment, in-flight activity, evidence and earned-claim records. Pause, restart, recover from the same durable store and compare records. Claims remain valid and cannot be paid twice. Offline-earned legitimate progress is not rejected solely because enrollment is paused. |
| A11 | Failure before transaction commit leaves both config/audit unchanged; failure after commit is recovered by replay. Storage/backup protection and malformed persisted state issue no fallback managed schedule. A missing control row with retained audit, or a managed record missing its matching audit/receipt, stops startup even when the admin feature is disabled. |
| A12 | First activation imports a configured future/active/closed season correctly. Restarting with administration disabled retains managed authority. Conflicting environment dates fail instead of overriding it. |
| A13 | Desktop/mobile keyboard-capable admin UI provides private draft/current publication distinction, explicit review/confirm, Brisbane times, stale-conflict recovery and readable actor/time history. Ordinary accounts have no admin entry. |
| A14 | Run the retained W82 seasonal, normal full Web/server, SQLite and Stone & Wild native gates plus the new W83 isolated PostgreSQL/native acceptance. Web and World save separation, existing claims/evidence and all 172 portraits remain intact. |

Use isolated test databases and accounts; do not start a real pilot or manufacture production enrollment for acceptance. Production server routes and real session validation must be exercised in integration tests. Pure clock tests inject a constructor dependency; there is no production clock-control or authentication-bypass endpoint.

## 8. Ordered implementation tasks

1. **Pin the contracts and invariants.** Confirm the existing season parser, save/claim boundaries and activation configuration; record the single-season, five-minute lead and immutable-opening decisions.
2. **Add durable control/audit storage.** Create the singleton, append-only receipts, transactional row locking, revision checks, bootstrap authority and equivalent SQLite behavior.
3. **Implement the protected server service.** Add explicit role resolution, authenticated routes, strict envelopes, preview, idempotent actions, opening/closing observation, emergency pause and clock/storage protection.
4. **Wire the public calendar safely.** Add the managed version-2 enrollment gate, current-calendar confirmation and paused-status messaging while retaining existing activity/claim rules and legacy unmanaged compatibility.
5. **Build the admin screen.** Add capability-gated lazy navigation, Brisbane input, shared player preview, review/confirm, conflict/retry handling, incident reason and audit history.
6. **Prove the dangerous cases.** Run isolated real-session/concurrent PostgreSQL and SQLite checks, restart/replay/clock tests and native desktop/mobile player/admin scenarios, then retain the full existing regression gates.
7. **Prepare the operator handover.** Review candidate patch notes, the exact-source verification report and the activation/pause/recovery runbook. Keep the ChatGPT comparison candidate separate until a production release is deliberately selected.

## 9. Risks & open questions

- **Operator identity and activation:** which existing accounts receive the event grant, and when should management be enabled? This is deployment configuration, not a reason to delay building or testing the feature. Default remains disabled and no pilot date is invented.
- **Older clients and in-flight enrollment:** managed version-2 calendars require an updated compatible client. The release must verify stale-client failure/refresh behavior, while recognising that a previously issued confirmation cannot be retroactively withdrawn without a separate server-authoritative participation migration.
- **Backup/restore evidence:** the operator must be able to establish the latest locked configuration after a disaster. Existing backup age, retention and successful restore rehearsal determine the actual recovery guarantee; an older backup alone cannot prove that no newer enrollment or claim existed.
- **Clock and incident handling:** a materially incorrect server clock can close access early or trigger protection. Reliable server time and an identified operator for investigating clock/storage protection are required. Administrative controls must never offer a shortcut that clears a lock or rewinds the season.

No open W84 reward, W85 catch-up, desktop or Steam decision is required to complete W83.
