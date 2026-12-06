"""Fail-closed release handoff and shared public-release cadence."""
from datetime import datetime, timedelta, timezone
import hashlib
import re

BRISBANE = timezone(timedelta(hours=10))


def timestamp(value):
    date = datetime.fromisoformat(value.replace('Z', '+00:00'))
    if date.tzinfo is None:
        raise ValueError('Release timestamps must include a timezone')
    return date


def desktop_candidate(plan):
    if plan.get('schema') != 1:
        raise ValueError('Unsupported release plan')
    timestamp(plan['last_public_release_at'])
    candidate = plan.get('desktop')
    if candidate is None:
        return None
    if candidate.get('status') != 'ready':
        return None
    if (not re.fullmatch(r'\d+(?:-\d+)?', str(candidate.get('milestone', '')))
            or type(candidate.get('run_id')) is not int or candidate['run_id'] <= 0
            or not re.fullmatch(r'[a-f0-9]{40}', str(candidate.get('commit', '')))
            or not re.fullmatch(r'[a-f0-9]{64}', str(candidate.get('notes_sha256', '')))
            or not str(candidate.get('handoff', '')).strip()
            or not str(candidate.get('batch_summary', '')).strip()):
        raise ValueError('A complete exact-build release handoff is required')
    timestamp(candidate['not_before'])
    return candidate


def cadence_reason(plan, candidate, releases, now=None):
    now = now or datetime.now(timezone.utc)
    if now < timestamp(candidate['not_before']):
        return 'The approved release window has not started.'
    previous = [timestamp(plan['last_public_release_at'])]
    for release in releases:
        if not release.get('draft') and not release.get('prerelease'):
            # Missing publication time must not silently bypass the interval.
            previous.append(timestamp(release['published_at']))
    latest = max(previous)
    if latest > now:
        raise ValueError('Last public release time is in the future')
    if now - latest < timedelta(hours=6):
        return 'At least six hours are required between routine public releases.'
    if latest.astimezone(BRISBANE).date() == now.astimezone(BRISBANE).date():
        return 'A routine public release already occurred today in Brisbane.'
    return None


def verify_handoff(candidate, run, number, notes):
    if (run['id'] != candidate['run_id'] or run['head_sha'] != candidate['commit']
            or number != candidate['milestone']
            or hashlib.sha256(notes.encode('utf-8')).hexdigest() != candidate['notes_sha256']):
        raise ValueError('Verified build or patch notes differ from the approved handoff')
