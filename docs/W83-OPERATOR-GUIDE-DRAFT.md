# W83 operator guide — comparison candidate

This guide describes the W83 candidate. It is not a notice that W83 or a seasonal pilot is live.

## Before enabling event controls

Use a verified W83 server and matching Web client. Update every server instance to a managed-state-aware W83 build before enabling administration; an older W82 process cannot read the new durable schedule authority. Preserve the current database and confirm that the existing backup protections and restore procedure are healthy. Identify existing Primalbound accounts that should control events. Community moderation does not grant event scheduling permission.

Configure `PRIMALBOUND_EVENT_ADMIN_ENABLED=true` and explicitly set `PRIMALBOUND_EVENT_ADMINS` (account IDs) or `PRIMALBOUND_EVENT_ADMIN_USERNAMES`. No account is automatically created. Enabling management imports the existing configured Season Zero exactly once; with no configured season, the game stays unscheduled. Do not invent a pilot start as part of deployment.

Once activated, the database is the schedule authority, including if event administration is disabled later. Clear an obsolete legacy season environment value rather than trying to use it to overwrite a managed schedule. A conflicting nonempty legacy value causes startup to fail safely.

## Draft, review and publish

1. Sign in as an authorised event administrator. Open **Player account → Event controls**.
2. Check the current publication and revision. Enter the proposed start in **Brisbane time**; the fixed 28-day end is calculated for you.
3. Give a useful audit reason, choose **Review draft**, then confirm **Save draft**. Saving a draft does not publish it.
4. Choose **Review publication** for the saved draft and check its player preview, including Brisbane start/end and current enrollment status. Confirm **Publish schedule** only when the proposed schedule is correct.
5. Check the successful receipt, current publication and audit entry. The published start must still be at least five minutes beyond server time at confirmation.

If another operator changes the configuration, refresh and review again. The interface must not silently overwrite their change. If the response is uncertain because the connection was lost, use **Retry same change**; the server recognises the original request and prevents duplication.

## Before opening

You can save and publish a corrected schedule, cancel the future publication or restore a still-valid published snapshot from history. Each action requires review, confirmation and a reason. Restoring a snapshot changes only the future event configuration and clears the pending draft; it does not restore or rewind player saves.

The opening boundary is strict. **At the published start time, dates become permanently immutable**, even if no participants are displayed. Do not promise to move the dates after that point.

## Emergency after opening

1. Choose **Review enrollment pause** and confirm **Pause enrollment**, explaining the incident in the reason.
2. Verify the pause in current state, audit history and the player calendar. Retain the original dates.
3. Repair the application or infrastructure without resetting saves or replacing the database. Existing enrolled participants, eligible in-flight expeditions and earned claims retain their normal rules.
4. Verify the repaired service and representative progress/claims. Resume enrollment only if the service is healthy and the original end has not passed. Otherwise leave enrollment paused until normal close-out.

There is no destructive cancel after opening. A pause does not extend the season, revoke claims, reset progression or create compensation rewards. Those are outside W83.

## Restart, rollback and recovery

A restart reads the same durable configuration, pause state, audit and action receipts. It does not create a new season. A backward clock after opening or closing protects the calendar and leaves admin state inspectable. Investigate the server clock; never clear a retained boundary to bypass protection.

For an application rollback after management is enabled, deploy a verified **managed-state-aware W83 build** against the current database. W82 is not a supported rollback target after activation because it does not understand the durable event authority. Do not restore an old database merely to roll back application code.

For disaster recovery, use a verified coherent backup and establish the latest committed locked schedule and existing player records before allowing enrollment again. If that cannot be established, keep enrollment unavailable while investigating. Do not infer that an unscheduled older backup proves that a newer season never opened. An infrastructure recovery plan must acknowledge the actual backup recovery point; W83 cannot recover records that were never backed up.

## Player-facing explanation

Season Zero runs for one fixed 28-day window. A temporary pause may stop new enrollment, but existing participants keep their progress and eligible expeditions and earned claims keep their existing rules. The season's original dates stay in place. Primalbound Web and Primalbound World continue using separate save spaces.
