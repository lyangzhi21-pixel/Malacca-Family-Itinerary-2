'use strict';
const $=id=>document.getElementById(id);
let trip=null,currentDay=0,lastFocus=null;
const safe=t=>String(t??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
function timeValue(label){const s=String(label||'').trim().toLowerCase();if(/^early morning|^morning/.test(s))return 420;if(/^afternoon/.test(s))return 840;if(/^evening/.test(s))return 1080;if(/^night/.test(s))return 1200;const m=s.match(/(\d{1,2})(?::(\d{2}))?\s*(am|pm)?\b/);if(!m)return Infinity;let h=Number(m[1]),min=Number(m[2]||0);if(min>59||h>(m[3]?12:23))return Infinity;if(m[3])h=h%12+(m[3]==='pm'?12:0);return h*60+min;}
function sortedEvents(events){return [...events].sort((a,b)=>timeValue(a[0])-timeValue(b[0]));}
function activate(id){document.querySelectorAll('.section').forEach(el=>{const active=el.id===id;el.classList.toggle('active',active);if(active){el.style.animation='none';void el.offsetWidth;el.style.animation='';}});document.querySelectorAll('.tabs button').forEach(b=>{const active=b.dataset.tab===id;b.classList.toggle('active',active);b.setAttribute('aria-selected',String(active));});}
function safeHref(url){try{const u=new URL(url);return u.protocol==='https:'?u.href:'';}catch{return '';}}
function mapsLink(location){return 'https://www.google.com/maps/search/?api=1&query='+encodeURIComponent(location.address||location.name+', Melaka, Malaysia');}
function linkLocation(id){const l=trip.locations.find(x=>x.id===id);if(!l)return '';const site=safeHref(l.site);return `<span class="inline-location"><a href="${safe(mapsLink(l))}" target="_blank" rel="noopener noreferrer">${safe(l.address||l.name)} ↗</a>${site?`<a class="view-more" href="${safe(site)}" target="_blank" rel="noopener noreferrer">Click to View More ↗</a>`:''}<span class="location-meta">${safe(l.description||'')} ${l.hours?' · Hours: '+safe(l.hours):''}</span></span>`;}
function inlineChoices(ids){if(!ids?.length)return '';return `<div class="choice-list">${ids.map(id=>{const l=trip.locations.find(x=>x.id===id);if(!l)return '';const site=safeHref(l.site);const href=site||mapsLink(l);return `<a href="${safe(href)}" target="_blank" rel="noopener noreferrer">${safe(l.name)} ↗</a>`;}).join('')}</div>`;}
function sheetEventsToTrip(rows){
 const days=['2026-12-14','2026-12-15','2026-12-16','2026-12-17'];
 const allowed=(s)=>{try{const u=new URL(s);return u.protocol==='https:'?u.href:''}catch{return ''}};
 const itinerary=trip.itinerary.map((d,i)=>({...d,events:[]}));
 rows.forEach(r=>{
  const i=days.indexOf(String(r.date||'').trim());if(i<0||!r.title)return;
  const event=[r.time||'',r.title||'',r.subtitle||'',null,[]];
  event.push({address:r.address||'',reference_url:allowed(r.reference_url||''),opening_hours:r.opening_hours||'',backup:r.backup||'',backup_url:allowed(r.backup_url||''),notes:r.notes||''});
  itinerary[i].events.push(event);
 });
 if(itinerary.some(d=>d.events.length))trip.itinerary=itinerary;
}
function extraDetails(e){const x=e[5];if(!x)return '';const address=x.address?`<a href="${safe(mapsLink({address:x.address}))}" target="_blank" rel="noopener noreferrer">${safe(x.address)} ↗</a>`:'';
 const reference=x.reference_url?`<a class="view-more" href="${safe(x.reference_url)}" target="_blank" rel="noopener noreferrer">Click to View More ↗</a>`:'';
 const hours=x.opening_hours?`<span class="location-meta">Hours: ${safe(x.opening_hours)}</span>`:'';
 const backups=x.backup?`<div class="choice-list"><strong>Alternative / Backup:</strong> ${x.backup_url?`<a href="${safe(x.backup_url)}" target="_blank" rel="noopener noreferrer">${safe(x.backup)} ↗</a>`:safe(x.backup)}</div>`:'';
 return `<span class="inline-location">${address}${reference}${hours}</span>${backups}${x.notes?`<p>${safe(x.notes)}</p>`:''}`;
}
async function loadSheet(){
 const status=$('sheet-status');
 try{
  const r=await fetch('/api/itinerary',{cache:'no-store'});
  if(!r.ok)throw Error('Sheet not connected');
  const result=await r.json();
  if(!Array.isArray(result.rows)||!result.rows.length)throw Error('Sheet empty');
  sheetEventsToTrip(result.rows);
  if(status)status.textContent='Live itinerary · Google Sheets';
 }catch(e){if(status)status.textContent='Showing saved itinerary · Google Sheets not connected';console.info('Using embedded itinerary fallback:',e.message)}
}
function renderDay(i){currentDay=i;const d=trip.itinerary[i];document.querySelectorAll('[data-day]').forEach((b,j)=>{b.classList.toggle('active',j===i);b.setAttribute('aria-pressed',String(j===i));});$('daytitle').textContent=d.title;$('daynote').textContent=d.note;const el=$('timeline');el.innerHTML=sortedEvents(d.events).map(e=>`<div class="event"><div class="time">${safe(e[0])}</div><div class="rail"><span class="dot"></span></div><div class="event-content"><h3>${safe(e[1])}</h3>${e[2]?`<p>${safe(e[2])}</p>`:''}${e[3]?linkLocation(e[3]):''}${inlineChoices(e[4])}${extraDetails(e)}</div></div>`).join('');el.classList.remove('fade-in');void el.offsetWidth;el.classList.add('fade-in');}
async function init(){try{const embedded=document.getElementById('trip-data');if(embedded){trip=JSON.parse(embedded.textContent);}else{const r=await fetch('trip-data.json',{cache:'no-store'});if(!r.ok)throw Error('Could not load itinerary');trip=await r.json();}if(!Array.isArray(trip.locations)||!Array.isArray(trip.itinerary))throw Error('Invalid itinerary data');await loadSheet();$('days').innerHTML=trip.itinerary.map((d,i)=>`<button type="button" class="day${i===0?' active':''}" data-day="${i}" aria-pressed="${i===0}"><small>${safe(d.day)}</small><b>${safe(d.date)}</b></button>`).join('');$('days').addEventListener('click',e=>{const b=e.target.closest('[data-day]');if(b)renderDay(Number(b.dataset.day));});renderDay(0);}catch(e){$('timeline').textContent='Unable to load the itinerary. Please refresh the page.';console.error(e);}}
document.addEventListener('DOMContentLoaded',init);

// Count down to departure in Singapore local time (UTC+08:00).
function updateDepartureCountdown(){
  const target=Date.parse('2026-12-14T08:00:00+08:00');
  const remaining=Math.max(0,target-Date.now());
  const el=document.getElementById('countdown-value');
  if(!el)return;
  if(remaining===0){el.textContent='Trip underway!';return;}
  const days=Math.floor(remaining/86400000);
  const hours=Math.floor((remaining%86400000)/3600000);
  const mins=Math.floor((remaining%3600000)/60000);
  el.textContent=`${days}d ${hours}h ${mins}m`;
}
updateDepartureCountdown();
setInterval(updateDepartureCountdown,30000);
