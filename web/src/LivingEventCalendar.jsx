import React from 'react';
import {livingEventCalendar} from './livingEvents.js';

const dateFormat=new Intl.DateTimeFormat('en-AU',{
 timeZone:'Australia/Brisbane',weekday:'short',day:'numeric',month:'short',
 hour:'2-digit',minute:'2-digit',hourCycle:'h23',
});

export default function LivingEventCalendar({now}){
 return <section className="panel" aria-labelledby="living-event-calendar">
  <h2 id="living-event-calendar">Event Calendar</h2>
  <p>Weekend events run from Saturday 00:00 to Monday 00:00 AEST.</p>
  <ul>{livingEventCalendar(now).map(event=><li key={event.id}>
   <strong>{event.name}</strong> · {event.state==='active'?'Active':'Upcoming'}<br/>
   <time dateTime={new Date(event.startsAt).toISOString()}>{dateFormat.format(event.startsAt)}</time>
   {' – '}
   <time dateTime={new Date(event.endsAt).toISOString()}>{dateFormat.format(event.endsAt)}</time> AEST
  </li>)}</ul>
 </section>;
}
