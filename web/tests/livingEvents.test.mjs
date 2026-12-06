import test from 'node:test';
import assert from 'node:assert/strict';
import {livingEventCalendar} from '../src/livingEvents.js';

test('weekend boundaries use fixed AEST and the end is exclusive',()=>{
 const starts=Date.parse('2026-11-06T14:00:00Z');
 const ends=Date.parse('2026-11-08T14:00:00Z');
 const before=livingEventCalendar(starts-1)[0];
 assert.equal(before.state,'upcoming');
 const active=livingEventCalendar(starts)[0];
 assert.equal(active.id,before.id);
 assert.equal(active.endsAt,ends);
 assert.equal(livingEventCalendar(ends-1)[0].state,'active');
 assert.equal(livingEventCalendar(ends)[0].name,'Species Spotlight');
 assert.equal(livingEventCalendar(ends)[0].state,'upcoming');
});
