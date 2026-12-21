'use strict';
(() => {
const P=Plan, KEY='ascent.training.v1', root=document.querySelector('#app'), sheet=document.querySelector('#sheet');
const $=sel=>document.querySelector(sel);
const esc=s=>String(s??'').replace(/[&<>"']/g,ch=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[ch]));
const icon=(id,size=20)=>`<svg aria-hidden="true" width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round">${GLYPHS[id]||''}</svg>`;
const button=(id,label,attrs='',cls='')=>`<button type="button" class="${cls}" data-act="${id}" ${attrs}>${label}</button>`;
const ib=(act,id,label,attrs='')=>button(act,icon(id),`aria-label="${esc(label)}" title="${esc(label)}" ${attrs}`,'iconbtn');
const today=()=>P.iso(new Date()), due=d=>P.due(st,d);
const fmt=(s,opts={month:'short',day:'numeric'})=>s?P.date(s).toLocaleDateString('en-US',opts):'';
const locationFor=d=>P.kind(d)==='push'?'Home':'Park';
const longDate=s=>fmt(s,{weekday:'long',month:'short',day:'numeric'});
const weekday=s=>fmt(s,{weekday:'short'});
const dateRange=(a,b)=>fmt(due(a))+' – '+fmt(due(b));
const badge=(s,t='blue')=>`<span class="badge ${t}">${s}</span>`;
const weekOf=d=>P.week(d), stage=d=>st.sessions[d]?.stage??P.stageFor(st,weekOf(d));
const stageName=i=>['Stage A','Stage B','Stage C'][i];
const movements=d=>P.preview(st,d);
const goalStage=d=>P.previewStage(st,d)!==stage(d);
const shownStage=d=>stageName(P.previewStage(st,d))+(goalStage(d)?' target':'');
const pressIds=['single','wall','pike'];
const isPress=m=>pressIds.includes(m.id);
const workoutTitle=d=>{
  const rec=st.sessions[d];
  if(rec?.mods.easy&&P.kind(d)==='push')return 'Push + legs';
  if(rec?.mods.fallback===2&&P.kind(d)==='pull')return 'Pull day';
  if(rec?.mods.fallback===1&&P.kind(d)==='pull')return 'Pull + band';
  if(rec&&P.routeFor(d)&&!rec.mods.wall)return 'Push + legs';
  return P.title(d);
};
const pressName=k=>['Pike push-ups','Wall handstand push-up','Wall HSPU + balance','Freestanding HSPU'][k];
const nameFor=m=>m.drill==='steady'?'Hold · control':m.drill==='long'?'Hold · strength':P.skills[m.drill]?.name||m.name;
const cue=(m,d)=>m.effort||'Leave about '+reserve(d)+' clean reps.';
const setup=(m,d)=>{
  if(m.id==='hold'&&m.choice==='Low parallettes')return 'Low bars if safe · floor option';
  if(m.id==='straight'&&m.drill==='lean'&&weekOf(d)>=2)return m.choice+' · measure lean';
  if(m.id==='lever'&&m.drill==='long'&&m.choice==='One leg')return 'One leg · switch sides';
  if(m.drill==='raise')return m.choice+' · 1 sec pause';
  if(m.drill==='pseudo')return m.choice+' · small lean';
  if(m.id==='leverPull'||m.id==='pseudo'||m.id==='row')return m.choice;
  if(m.id==='lever'||m.id==='hold'||m.id==='straight')return m.choice;
  if(m.drill==='single')return 'One controlled rep · floor';
  if(m.drill==='bridge')return 'Bend and press with toes floating';
  if(m.drill==='wall')return m.choice+' · floor';
  if(m.id==='pike'&&P.routeFor(d))return 'Strength work';
  if(m.id==='chest')return m.choice==='Floor'?'Regular · floor':m.choice==='Small deficit'?'Low parallettes · unweighted':m.choice;
  if(m.id==='pull'&&m.choice!=='Bodyweight')return m.choice;
  return '';
};
const reserve=d=>weekOf(d)<2?3:2;
const complete=d=>!!st.sessions[d]?.done;
const latestWeight=()=>Object.keys(st.weeks).map(Number).sort((a,b)=>b-a).map(k=>st.weeks[k].weight).find(Boolean);
let view='Workout', pick=null, shownWeek=0, active=-1, step=0, running=false, writable=true;
const habits=[['meals','Days with planned portions'],['protein','Days at protein target'],['sleep','Nights with 7+ hours']];
let st=P.fresh(), activeDay=today();
try {
  const saved=localStorage.getItem(KEY);
  if(saved) st=parseBackup(saved);
} catch {writable=false}
function save(){
  if(!writable)return;
  try{localStorage.setItem(KEY,JSON.stringify(st))}
  catch{writable=false;notify('Storage unavailable. Export your progress before leaving.')}
}
function notify(msg){
  const el=$('#notice');
  el.textContent=msg;
  el.classList.add('show');
  clearTimeout(notify.handle);
  notify.handle=setTimeout(()=>el.classList.remove('show'),3300);
}
function dialog(title,content){
  sheet.innerHTML=`<div class="dialog-head"><h2 id="sheet-title">${title}</h2>${ib('close','X','Close')}</div><div class="dialog-content">${content}</div>`;
  if(!sheet.open)sheet.showModal();
  sheet.scrollTop=0;
}
function detail(title,text,more='',key='',expanded=false){
  return `<details ${expanded?'open':''} class="detail"><summary>${key?icon(key):''}<span>${title}</span>${icon('ChevronDown',18)}</summary><div class="detail-body">${text?'<'+'p>'+text+'</p>':''}${more}</div></details>`;
}
function storageWarning(){
  return writable?'':'<p class="alert">Local saving is unavailable. Export a backup before closing this page.</p>';
}
function navigation(){
  const tabs=[['Workout','Dumbbell'],['Plan','CalendarDays'],['Progress','ChartNoAxesColumn'],['Guide','BookOpen']];
  return `<header><div class="wrap header-inner">
    ${button('today','<img src="./mark.svg" alt="" width="35" height="35">Ascent','aria-label="Ascent home"','brand')}
    <nav aria-label="Main">${tabs.map(([tab,g])=>button('tab',icon(g,19)+tab,`data-tab="${tab}" ${view===tab?'aria-current="page"':''}`,'nav-item')).join('')}</nav>
    <div class="header-end">${ib('settings','Settings','Settings')}</div></div></header>`;
}
function render(scroll=false){
  document.title=(running?'Workout':view)+' · Ascent';
  document.body.classList.toggle('running',running);
  const body=running?sessionScreen():({Workout:workout,Plan:calendar,Progress:progress,Guide:guide}[view])();
  root.innerHTML=`${running?'':navigation()}<main class="wrap ${running?'focus':''}">${storageWarning()}${body}</main>`;
  if(scroll)window.scrollTo({top:0,behavior:'instant'});
}
function tab(name,day=null){
  running=false;view=name;pick=day;shownWeek=weekOf(day??P.focus(st,today()));render(true);
}
function dayType(d){
  const k=P.kind(d);
  return k==='rest'?'Rest':k==='pull'?'Pull + front lever':d%7===3?'Planche + legs':P.routeFor(d)?'HSPU + legs':'Push + legs';
}
function exerciseIcon(id){
  const glyph={warm:'Flame',cool:'Wind',hold:'Zap',straight:'Zap',wall:'Dumbbell',single:'Dumbbell',lever:'Zap',leverPull:'Zap',pseudo:'Zap',pulldown:'Zap'};
  if(glyph[id])return icon(glyph[id],23);
  const drawings={
    pike:'M1 19h3l7-12 7 7 2 5h3M18 14l-1 5h2M2 21h20|20,11',
    chest:'M1 19l2-2 13-6 3 2v6h3M16 12l-2 7h2M2 21h20|21,9',
    squat:'M2 16h5v5m-4-5 6-1 4-4V6m0 5 6 2-1 8h3M13 7l4 2 2-3|13,3',
    hinge:'M2 21h20M8 20l2-6-2-4 9-4m0 0 1 11-8 4m-2 0H5|20,4',
    raises:'M8 21l4-9 4 9M12 12V7M2 9l4-2h12l4 2M3 12l2 6m16-6-2 6|12,3.5',
    abs:'M1 21h22M5 17l5 1 7-3-4-7-6 1M8 18l9 1|3,15',
    pull:'M2 3h20M5 3 3 9l6 2h6l6-2-2-6M11 12l1 5-3 5m3-5 3 5|12,7',
    row:'M12 2h10M2 21l13-10 1-8m-3 10 6-10M2 21h20|19,9',
    apart:'M12 7v7l-4 7m4-7 4 7M2 8h20M2 11h20|12,3',
    curl:'M12 7v7l-4 7m4-7 4 7M9 8l-3 5-3-5m12 0 3 5 3-5|12,3'
  };
  const [d,c]=drawings[id].split('|');
  const [x,y]=c.split(',');
  return `<svg aria-hidden="true" width="27" height="27" viewBox="0 0 24 24" stroke="currentColor" stroke-width="1.85" stroke-linecap="round" stroke-linejoin="round" fill="none"><path d="${d}"/><circle cx="${x}" cy="${y}" r="2" fill="currentColor" stroke="none"/></svg>`;
}
function tile(m){
  return `<span class="tile ${m.id==='warm'?'amber':m.id==='cool'?'teal':m.drill&&!isPress(m)?'purple':'blue'}">${exerciseIcon(m.id)}</span>`;
}
function drills(m){
  return `<div class="drills">${m.items.map(([n,t])=>`<div><span>${n}</span><strong>${t}</strong></div>`).join('')}</div>`;
}
function resultText(m,r,brief=false){
  if(!r?.saved||r.skip)return 'Skipped';
  if(m.items)return 'Done';
  if(m.drill==='single')return r.values[0]===1?'1 rep':'Missed';
  const unit=brief&&m.unit!=='sec'?'':m.unit;
  return r.values.join(' / ')+(unit?' '+unit:'');
}
function list(d){
  const rec=st.sessions[d];
  const rows=movements(d).map(m=>{
    const r=rec?.entries[m.id];
    const actual=r?.saved?resultText(m,r,true):'';
    const sub=setup(m,d), nextCue=!rec&&m.sets?P.advice(st,d,m):'';
    const focus=['single','wall','bridge'].includes(m.drill);
    const moving=['raise','leverRow','pseudo'].includes(m.drill);
    return `<details class="move ${moving?'focus-dynamic':focus?'focus-press':''}"><summary>${tile(m)}<span class="name">${m.name}${['hold','straight','lever'].includes(m.id)?badge(m.id==='hold'?'Balance':'Skill','purple'):''}${sub?`<small class="setup">${esc(sub)}</small>`:''}${actual?`<small>${esc(actual)}</small>`:''}</span>
    <span class="dose">${m.drill==='single'?'1 attempt':P.dose(m)}</span><span class="break-time">${m.rest||'—'}</span>${icon('ChevronDown',17)}</summary>
    <div class="move-body">${m.items?drills(m):`<p class="effort">${cue(m,d)}</p>`}<p>${m.tip}</p>${focus&&!rec?'<p><strong>Before choosing this step</strong><br>'+P.checks[{single:3,bridge:2,wall:1}[m.drill]]+'</p>':''}${m.choice&&!sub?`<p>Setup · ${esc(m.choice)}</p>`:''}${nextCue?`<p class="effort">${nextCue}</p>`:''}
    ${m.drill==='single'&&!rec?'<p class="muted">If balance feels uncertain, choose a supported press or pikes at the start.</p>':moving&&!rec?`<p class="muted">This is the planned exercise. If form slips, use ${m.drill==='raise'?'the control hold':m.drill==='pseudo'?'regular push-ups':'regular rows'} for these sets.</p>`:m.choices?.length>1&&!rec?`<p class="muted">Use the exercise above. Change the drill only when needed.</p>${drillMenu(m.choices,m.sets)}`:''}</div></details>`;
  }).join('');
  return `<div class="panel move-list"><div class="columns"><span>Exercise</span><span>Sets × reps</span><span>Rest</span></div>${rows}</div>`;
}
function rail(w,d){
  const days=Array.from({length:7},(_,j)=>w*7+j);
  return `<div class="panel week-panel">
    <div class="between"><h3>Week ${w+1} <small>of 8</small></h3><div class="arrows">${ib('week','ChevronLeft','Previous week',`data-w="${w-1}" ${w===0?'disabled':''}`)}${ib('week','ChevronRight','Next week',`data-w="${w+1}" ${w===7?'disabled':''}`)}</div></div>
    <div class="days">${days.map(day=>{
      const s=due(day),current=day===d;
      return button('preview',`<span class="date">${s?weekday(s)+' '+P.date(s).getDate():'Day '+(day+1)}</span><i class="dot ${P.kind(day)}"></i><span>${dayType(day)}</span>${complete(day)?icon('CircleCheck',17):current?icon('ChevronRight',16):s===today()?badge('Today'):''}`,`data-d="${day}" ${current?'aria-current="date"':''}`,'day'+(complete(day)?' logged':''));
    }).join('')}</div>${button('plan','View full plan'+icon('ArrowRight',16),'','link full-link')}</div>`;
}
function hero(d){
  const rest=P.kind(d)==='rest',n=P.next(st),s=due(d),rec=st.sessions[d],planned=s&&s>today(),late=s&&s<today()&&n===d,first=!st.start;
  const loc=P.kind(d)==='push'?icon('House',18):icon('Trees',19);
  const meta=rest?[icon('Leaf',19)+'Easy recovery']: [loc+locationFor(d),icon('Clock3',17)+(st.sessions[d]?.mods.easy?'Lighter day':P.kind(d)==='push'?'45–65 min':'35–50 min'),icon('Layers',18)+shownStage(d)];
  const action=(id,txt,a='')=>button(id,txt+icon('ArrowRight',19),a,'primary lime');
  let buttons='';
  if(complete(d))buttons=action('review','View session',`data-d="${d}"`);
  else if(n===56)buttons=action('progress','View progress');
  else if(d!==n)buttons=action('preview',first?'Back to Day 1':'View next workout',`data-d="${n}"`);
  else if(first||d===0&&planned)buttons=action('start',first?'Start Day 1':'Start today','data-d="0"');
  else if(planned)buttons=d===P.focus(st,today())?action('schedule','Change date'):action('today','Back to today');
  else buttons=action('start',rec?'Resume workout':late?'Do this today':'Start workout',`data-d="${d}"`);
  if(d===0 && !st.sessions[0])buttons+=button('schedule',icon('CalendarDays',17)+(first?'Pick a date':'Change date'),'','hero-date');
  else if(st.start&&d!==P.focus(st,today()))buttons+=button('today','Today','','hero-date');
  const mark=complete(d)?'Completed':late?'Up next':s===today()?'Today':s?longDate(s):'Week '+(weekOf(d)+1);
  return `<section class="hero ${rest?'easy':''}"><div class="hero-copy">
    <div class="eyebrow"><span>${mark}</span><b></b>Day ${d+1}${s===today()?' · '+fmt(s):''}</div>
    <h1 class="${P.kind(d)==='pull'||d%7===3?'wide':''}">${workoutTitle(d)}</h1>
    <div class="meta">${meta.map(v=>`<span>${v}</span>`).join('')}</div>
    <div class="hero-actions">${buttons}</div></div></section>`;
}
function pressSummary(d,route,preview){
  const mods=P.sessionPlan(st,d,route);
  return P.exercises(d,preview?P.previewStage(st,d):stage(d),mods).filter(isPress).map(m=>{
    const short={pike:'Pike',wall:'Wall',bridge:'Wall + balance',single:'Free'}[m.drill];
    return m.drill==='single'?'1 free try':short+' '+P.dose(m);
  }).join(' · ');
}
function routePanel(d){
  const level=P.routeFor(d);
  if(!level||st.sessions[d])return '';
  return `<div class="route-panel">${icon('Zap',18)}<div><strong>${P.phases[level][1]} · if ready</strong><span>${level===3?'Use wall reps or pikes if the free rep is uncertain.':level===2?'Let the wall catch your toes. Switch to supported presses if you lose balance.':'Use pikes if you cannot control a shallow wall rep.'}</span></div>
    ${button('press-info','Check steps',`data-d="${d}"`,'link')}</div>`;
}
function weeklyFocus(w){
  const four=[0,1,3,5].map(i=>{
    const d=7*w+i, all=movements(d),ids=i===0?['single','wall','pike']:i===1?['lever','pulldown','pull']:i===3?['pseudo','pike']:['leverPull','lever','pulldown','pull'];
    const m=ids.map(id=>all.find(x=>x.id===id)).find(Boolean);
    const title=m.drill==='single'?'Freestanding HSPU':m.drill==='wall'?'Wall HSPU':m.name;
    const dose=m.drill==='single'?'1 attempt':P.dose(m)+(m.unit==='reps'?' reps':'');
    const state=complete(d)?'Logged':st.sessions[d]?'In progress':i===0&&P.routeFor(d)?'If ready':goalStage(d)?'Target':'';
    return button('preview',`<span>Day ${d+1} · ${locationFor(d)} ${icon('ChevronRight',16)}</span>
      <strong>${esc(title)}</strong><small>${dose} · ${m.rest}</small>${state?`<em>${state}</em>`:''}`,`data-d="${d}"`,'focus-day '+P.kind(d));
  }).join('');
  return `<section class="panel weekly-focus">${weekNav(w)}<div class="focus-grid">${four}</div>
    <p>Tap any exercise for the full session. Each card shows one main exercise and its rest time.</p></section>`;
}
function dayBadge(d){
  if(complete(d))return icon('Check',15);
  const k=P.kind(d),moves=movements(d);
  if(k!=='rest'&&!st.sessions[d]?.mods?.easy){
    const tag=P.routeFor(d)&&moves.some(x=>x.id==='wall')?'HSPU':
      moves.some(x=>x.drill==='pseudo')?'PPPU':moves.some(x=>x.drill==='raise')?'Raise':moves.some(x=>x.drill==='leverRow')?'FL pull':'';
    if(tag)return `<b class="path-tag ${k}">${tag}</b>`;
  }
  return `<i class="dot ${k}"></i>`;
}
function trainingCue(d){
  if(P.kind(d)==='rest')return 'Aim for 7–9 hours of sleep. Keep your usual protein intake.';
  if(st.sessions[d]?.mods.easy)return 'Keep 3–4 clean reps in reserve on the lighter sets.';
  const moves=movements(d);
  if(moves.some(m=>m.drill==='raise'))return 'Lift with straight arms, pause level and lower smoothly. Shorten the shape if you need a swing.';
  if(moves.some(m=>m.drill==='leverRow'))return 'Hold first with straight arms. Then bend your elbows for the lever pull-ups. Keep your hips level, even if you need a shorter shape.';
  if(moves.some(m=>m.drill==='pseudo'))return 'Use a smaller lean for the moving reps than for the hold. Keep the pike presses crisp. If fatigued, replace the leaning push-ups with regular ones.';
  if(P.kind(d)==='pull')return 'Keep your hips level and leave '+reserve(d)+' good reps on rows and pull-ups.';
  return P.routeFor(d)&&moves.some(m=>m.id==='wall')?'Control the press and return to balance. Keep weight off your head.':'Keep balance practice easy enough to press well. Leave '+reserve(d)+' good reps on strength sets.';
}
function recovery(d){
  const c=P.conditioning(d);
  return `<div class="panel recovery">${icon('Moon',30)}<h3>Rest from strength training</h3>
    ${c?`<p>Optional conditioning</p><p><strong>${c.name} · ${c.time}</strong></p><p>${c.tip}</p>`:'<p>Full rest day. Eat normally, sleep well and leave strength work for the next workout.</p>'}`;
}
function roadmap(){
  return `<section class="panel roadmap"><div class="between"><h3>Handstand push-up path</h3><span>First push day</span></div>
    <div class="path-grid">${P.phases.map(([label,title],i)=>button('preview',`<span>${label}</span><strong>${title}</strong>${icon('ChevronRight',15)}`,`data-d="${14*i}"`,'phase')).join('')}</div>
    <p>Tap a phase to preview it. Move up when you meet its checks.</p></section>`;
}
function nextStep(d){
  if(st.sessions[d]||d!==P.next(st))return '';
  if(P.stageReview(st,d)){
    return `<div class="review-tip">${icon('Layers',18)}<span><strong>Review your sets</strong>You reached the minimums. If you recovered well, increase sets while keeping the same variations.</span>${button('stage','Review '+stageName(stage(d)+1),`data-d="${d}"`,'link')}</div>`;
  }
  const move=movements(d).find(m=>m.sets&&P.advice(st,d,m));
  return move?`<div class="review-tip">${icon('Zap',18)}<span><strong>${move.name}</strong>${P.advice(st,d,move)}</span></div>`:'';
}
function workout(){
  const d=pick??P.focus(st,today()),w=weekOf(d),rest=P.kind(d)==='rest',n=P.next(st);
  const info=!st.start?'Your schedule starts when you tap Start Day 1.':complete(d)?'Saved on this device.':d===n&&due(d)<today()?'Starting today moves the remaining sessions forward, keeping your rest days.':d===0&&due(0)>today()?'Your first day is scheduled for '+longDate(due(0))+'.':d!==n&&!rest?'Preview for '+longDate(due(d))+'.':'';
  return `${hero(d)}
    <div class="layout"><section><div class="section-head"><h2>${rest?'Recovery':complete(d)?'Workout log':st.sessions[d]?'In progress':st.start&&d===n&&due(d)<=today()?'Your workout':'Workout preview'}</h2>
    ${!rest?button('stage',shownStage(d)+icon('ChevronDown',16),`data-d="${d}"`,'chip'):''}</div>
    ${rest?`${recovery(d)}
    ${n===56?'':button('preview',P.title(n)+icon('ArrowRight',17),`data-d="${n}"`,'link')}</div>`:routePanel(d)+nextStep(d)+list(d)}</section>
    <aside><div class="section-head"><h2>This week</h2>${st.start?'<span class="muted">'+dateRange(shownWeek*7,shownWeek*7+6)+'</span>':''}</div>
    ${rail(shownWeek,d)}
    <div class="panel tip"><div class="label">${icon('Zap',17)} ${rest?'Recovery':'Training cue'}</div><p>${trainingCue(d)}</p></div></aside></div>
    ${info?`<p class="footnote">${info}</p>`:''}`;
}
// Plan and progress
function heading(label,h,sub,actions=''){
  return `<div class="heading"><div><div class="over">${label}</div><h1>${h}</h1><p>${sub}</p></div>${actions}</div>`;
}
function calendar(){
  const current=P.focus(st,today());
  return heading('8 weeks · 32 workouts','Training plan',st.start?dateRange(0,55)+' · Tap any day to view it.':'Start any day. Dates appear when you choose a start.',button('schedule',icon('CalendarDays',17)+(st.start?'Schedule':'Pick a date'),'','secondary'))+
    `${weeklyFocus(shownWeek)}${roadmap()}<div class="panel calendar"><div class="legend">${['push','pull','rest'].map((k,i)=>`<span><i class="dot ${k}"></i>${['Push + legs','Pull + front lever','Rest'][i]}</span>`).join('')}</div>
    <div class="weekgrid headrow"><span></span>${Array.from({length:7},(_,i)=>`<span>${st.start&&!Object.keys(st.gaps).length?weekday(due(i)):'Day '+(i+1)}</span>`).join('')}</div>
    ${Array.from({length:8},(_,w)=>`<div class="weekgrid"><strong>W${w+1}</strong>${Array.from({length:7},(_,i)=>{
      const d=w*7+i;
      return button('preview',`<span>${st.start&&Object.keys(st.gaps).length?weekday(due(d))+" ":""}${st.start?fmt(due(d)):'Day '+(d+1)}</span>${dayBadge(d)}`,`data-d="${d}" aria-label="Day ${d+1} ${fmt(due(d))} ${dayType(d)}" ${current===d?'aria-current="date"':''}`,P.kind(d));
    }).join('')}</div>`).join('')}</div>
    <div class="panel below">${detail('Stages A, B and C','',stageGuide(),'Layers')}${detail('What if I miss a session?','Your next workout waits for you. Use Do this today to move it and the remaining dates forward together. Rest days stay in the same order. No doubles needed.','','CalendarDays')}</div>`;
}
function weekNav(w){
  return `<div class="between"><h2>Week ${w+1} <small>of 8</small></h2><div class="arrows">${ib('week','ChevronLeft','Previous week',`data-w="${w-1}" ${!w?'disabled':''}`)}${ib('week','ChevronRight','Next week',`data-w="${w+1}" ${w===7?'disabled':''}`)}</div></div>`;
}

function checkProgress(w){
  const rows=P.comparisons(st,w);
  if(!rows.length)return '';
  const issue=rows.some(r=>r.dipped);
  const explain='Same weekday, drill, variation and set count. Compare only when effort, range and resistance also match. Each number is one set.';
  const items=rows.map(({d,m,samples,dipped})=>`<div class="comparison">
    <strong>${m.name} ${dipped?mark('Down twice','stop'):''}</strong>
    <small>${[esc(m.choice),m.unit==='per leg'?'reps per leg':m.unit].filter(Boolean).join(' · ')}</small>
    <div>${samples.map(s=>`<span>Day ${s.d+1}<b>${s.values.join(' / ')}</b></span>`).join('')}</div></div>`).join('');
  return `<section class="panel compare">${detail('Compare sets · Week '+(w+1),explain,
    (issue?`<p>${mark('Two drops in a row','stop')} can have many causes. Check sleep, food and technique. Hold difficulty steady and reduce skill work if your main lifts are slipping.</p>`:'')+items,'Activity',issue)}</section>`;
}
function progress(){
  const done=P.training.filter(complete).reverse(),w=shownWeek,row=st.weeks[w]||{};
  const weight=latestWeight();
  const hits=done.filter(d=>weekOf(d)===w).length;
  return heading('Training log','Progress','Your records are saved in this browser.',button('export',icon('Download',18)+'Backup','','secondary'))+
    `<div class="stats">
    <div class="panel metric"><span>Workouts</span><strong>${done.length} <small>/ 32</small></strong><progress max="32" value="${done.length}" aria-label="Completed workouts"></progress></div>
    <div class="panel metric"><span>Latest average</span><strong>${weight||'—'} <small>kg</small></strong></div>
    <div class="panel metric"><span>Weight goal</span><strong>${st.goal||'—'} <small>kg</small></strong></div></div>
    <div class="split"><div class="panel block">
    ${weekNav(w)}<p>${st.start?dateRange(w*7,w*7+6)+' · ':''}${hits} of 4 workouts · ${hits*25}%</p>
    <form id="checkin">
    <div class="formpair"><label>Avg. weight (kg)<input name="weight" placeholder="Optional" type="number" min="1" max="500" step="0.01" inputmode="decimal" value="${row.weight||''}"></label><label>Goal (kg)<input name="goal" placeholder="Optional" type="number" min="1" max="500" step="0.01" inputmode="decimal" value="${st.goal||''}"></label></div>
    ${habits.map(([field,label])=>`<label class="habit">${label}<select name="${field}"><option value="">—</option>${Array.from({length:8},(_,i)=>`<option value="${i}" ${row[field]===i?'selected':''}>${i}/7 · ${Math.round(i/7*100)}%</option>`).join('')}</select></label>`).join('')}
    <button class="primary fill" type="submit">Save check-in ${icon('Check',18)}</button></form></div>
    <div>${checkProgress(w)}<div class="panel block"><h2>Workout history</h2>
    ${done.length?done.map(d=>button('review',`<i class="dot ${P.kind(d)}"></i><span>${workoutTitle(d)}<small>Day ${d+1} · ${longDate(st.sessions[d].done)}${st.sessions[d].mods.easy?' · Lighter day':''}</small></span>${icon('ChevronRight',17)}`,`data-d="${d}"`,'history')).join(''):`<div class="empty">${icon('NotebookPen',30)}<p>Your first finished workout will appear here.</p>${button('today','Go to workout '+icon('ArrowRight',16),'','link')}</div>`}
    </div>
    <div class="panel block below"><h3>Weekly averages</h3>
    ${Object.keys(st.weeks).length?Object.keys(st.weeks).reverse().map(k=>button('week',`Week ${+k+1} <span>${st.weeks[k].weight?st.weeks[k].weight+' kg':'Check-in'}${icon('ChevronRight',16)}</span>`,`data-w="${k}"`,'week-link')).join(''):'<p>Average a few morning weights each week. Compare trends over 2–3 weeks.</p>'}</div></div></div>`;
}
const para=arr=>arr.map(([a,b])=>`<p><strong>${a}</strong> ${b}</p>`).join('');
const mark=(s,c='')=>`<mark class="${c}">${s}</mark>`;
function stageGuide(){
 return para([['A · First two weeks or longer.',mark('12 push · 12 pull · 6 legs')+' weekly sets. On the second push day, split two sets between leaning and regular push-ups. Split the second pull day’s rows between lever pull-ups and regular rows. One hip hinge set per home session.'],
 ['B · After two comfortable weeks at A.',mark('14 push · 14 pull · 7 legs')+' weekly sets. Add one set to overhead presses and strict pull-ups, plus a second hinge set on the first push day.'],
 ['C · After a comfortable week at B.',mark('16 push · 16 pull · 8 legs')+' weekly sets. Add one chest and one row set per visit. That gives two pseudo planche push-up sets and two lever pull-up sets per week. Both home days have two hinge sets. Count the free attempt as one press slot for planning. It gives less muscle work than a full set. Core and other skill practice are separate.'],
 ['Targets in Plan.','The preview shows A in weeks 1–3, B in weeks 4–5 and C in weeks 6–8. Tap the stage button to change actual volume. You choose when you recover well enough.'],
 ['One change at a time.','Keep the same drill when adding sets. If performance drops twice, step down for a week or use Train lighter during warm-up.']]);
}
function drillMenu(keys,sets=2,expand=false){
 return `<div class="drill-menu">${keys.map((k,i)=>{
   const m=P.skills[k], n=expand?({pike:'1–3',wall:'1',bridge:'1',single:'1',line:'1–2',balance:'1–2',free:'1–2',lean:'1–2',pseudo:'1–2',leverRow:'1–2',planche:'1–2'}[k]||sets):sets;
   return `<details ${expand&&i===0?'open':''}><summary><span>${nameFor({drill:k})}<small>${mark(k==='single'?'1 attempt':P.dose({...m,sets:n})+(m.unit==='reps'?' reps':''))} ${mark('Rest '+m.rest,'go')}</small></span>${icon('ChevronDown',16)}</summary>
    <p><b>${m.effort}</b> ${m.tip}</p></details>`;
 }).join('')}</div>`;
}
let topic='hand';
function skillPanel(){
 const data={
   lever:['Front lever',['raise','long','leverRow','steady'],
     `First park day · ${mark('straight-arm raises')}. Second park day · ${mark('holds')} then ${mark('lever pull-ups','go')}. Keep the regular pull-ups and rows shown in each session.`,
     [['Raise.','Lift from a still hang to level and pause. Aim for advanced tuck. Use a tighter tuck if you need momentum. Keep three clean reps in reserve after the first push day.'],
      ['Hold.','Start with advanced tuck if comfortable. After two clean visits at 2 × 8 seconds with a little time to spare, try one leg from week 3. Switch the extended leg between the two sets.'],
      ['Pull-up.','Keep your body horizontal as you bend the elbows. Use a tighter tuck than the hold if needed. One set at A and B, two at C. This takes the place of some regular rows.'],
      ['If form slips.','Shorten the shape first. Use the control hold instead of raises or regular rows instead of lever pull-ups. '+mark('Stop for joint pain.','stop')+' Leave presses to inverted and touch attempts for a later block.']]],
   hand:['Handstand',['pike','wall','bridge','single','line','balance','free'],
     `Practise ${mark('balance')} while fresh, then ${mark('press','go')}. On the first push day, each harder press replaces a pike set. Keep the second day for pikes and planche.`,
     [['Weeks 1–2.','Start with the wall line, then release your toes briefly. Use elevated pikes for reps. If five feel too hard, lower your feet.'],
      ['Weeks 3–4 · Wall press.',P.checks[1]],
      ['Weeks 5–6 · Balance through the press.',P.checks[2]],
      ['Weeks 7–8 · Free single.',P.checks[3]],
      ['Floor & bars.','Press on the floor. Use fingertip pressure for small corrections. On the second home day, use low, stable parallettes for balance only if entry and exit are familiar. Choose the floor if unsure.'],
      ['Building depth.','After two clean free singles on separate days, practise a slightly deeper bend near the wall. Use that depth free only once you can press back to balance there. Repeat this step across blocks. Keep the rest of the session steady.'],
      ['If a rep breaks down.','Return to the last controlled step. No forced negatives or repeated misses. '+mark('Keep weight off your head.','stop')]]],
   planche:['Planche',['lean','pseudo','planche'],
     `On the ${mark('second push day')}, practise one easy handstand set, then leans. Do your pikes before ${mark('pseudo planche push-ups','go')} so your overhead work stays strong.`,
     [['Control the load.','You can start leans before mastering the handstand push-up. Moving your shoulders farther past the hands makes the lean harder. For the lean, keep feet down and shoulder blades spread. Use a floor mark to repeat the lean.'],
      ['Moving reps.','Start with shoulders just ahead of your hands. Keep the same lean going down and up. Do one set at A and B, two at C, then one regular push-up set. Use ordinary push-ups if you cannot maintain the lean.'],
      ['When to progress.','After two clean sessions at 12 seconds with effort to spare, lean slightly farther. Increase the lean on holds or push-ups separately. From week 3, try a familiar short hold only if leans are pain-free and pressing stays strong.'],
      ['Stop early.','During a straight-arm lean or hold, bending elbows or sinking shoulders mean the load is too high. '+mark('Put your feet down.','stop')+' Choose easy practice or skip the slot.']]]
 };
 const [,keys,intro,notes]=data[topic];
 return `<div class="topic-tabs" role="group" aria-label="Skill guide">${Object.entries(data).map(([k,[label]])=>button('topic',label,`data-topic="${k}" aria-pressed="${topic===k}"`)).join('')}</div>
 <div class="topic-body"><p>${intro}</p>${drillMenu(keys,2,true)}</div>
 ${detail('How to choose & progress','',para(notes),'Layers')}`;
}
let benefitGroup=ExerciseBenefits.groups[0];
function benefitResults(query=''){
  const searching=!!query.trim(),rows=ExerciseBenefits.find(benefitGroup,query);
  if(!rows.length)return '<p class="benefit-note">No matches. Try “pull-up”, “HSPU” or “shoulders”.</p>';
  const note=!searching&&benefitGroup==='For later'?'These skills are outside the current eight weeks. No extra sets are planned.':
    !searching&&benefitGroup==='Recovery'?'The walk is optional conditioning. The other movements help you wind down after training.':'';
  return (note?`<p class="benefit-note">${note}</p>`:'')+`<div class="benefit-grid">${rows.map(m=>`<article>
    ${searching?`<small>${esc(m.group)}</small>`:''}<h3>${esc(m.name)}</h3>
    <mark class="go">${esc(m.focus)}</mark><p>${esc(m.benefit)}</p></article>`).join('')}</div>`;
}
function benefitPanel(){
  return `<section class="panel benefit-book" aria-labelledby="benefit-title">
    <div class="benefit-head"><h2 id="benefit-title">${icon('Target',23)} Exercise benefits</h2>
      <div class="benefit-search">${icon('Search',18)}
        <input id="benefit-query" type="search" maxlength="90" aria-label="Search exercises, muscles or skills" placeholder="Find an exercise, muscle or skill" autocomplete="off" spellcheck="false">
        ${button('benefit-clear',icon('X',16),'aria-label="Clear search" hidden','iconbtn')}</div>
      ${button('benefit-toggle',icon('ChevronDown',19),'aria-controls="benefit-body" aria-expanded="true" aria-label="Collapse exercise benefits"','iconbtn')}
    </div>
    <div id="benefit-body">
      <div class="benefit-groups" role="group" aria-label="Exercise groups">${ExerciseBenefits.groups.map((g,i)=>button('benefit-group',esc(g),`data-i="${i}" aria-pressed="${g===benefitGroup}" aria-controls="benefit-results"`)).join('')}</div>
      <div id="benefit-results" aria-live="polite">${benefitResults()}</div>
    </div>
  </section>`;
}
function showBenefits(query=''){
  const searching=!!query.trim();
  document.querySelectorAll('.benefit-groups button').forEach(b=>b.setAttribute('aria-pressed',String(!searching&&ExerciseBenefits.groups[+b.dataset.i]===benefitGroup)));
  $('[data-act="benefit-clear"]').hidden=!query;
  $('#benefit-results').innerHTML=benefitResults(query);
}
function guide(){
 const weight=latestWeight();
 const protein=weight?'Your current range is '+mark(Math.round(weight*1.6)+'–'+Math.round(weight*2)+' g/day','go')+'.':'Log a weekly weight in Progress for your daily range.';
 const sources=[['Resistance training · ACSM','41843416'],['Isometric & dynamic strength','40817007'],['Exercise selection','35438660'],['Exercise order','32077380'],['Training with bands','30815258'],['Push-ups & muscle growth','29541130'],['Resistance training with cardio','34757594'],['Rest intervals for strength','28933024'],['Reps in reserve','38393985'],['Isometric training','30580468'],['Handstand mechanics','41473027'],['Floor and parallel bars','28700510'],['Split squat mechanics','36542838'],['Pull-up muscle activity','21068680'],['Shoulder training','39593452'],['Fatigue after failure','28965198'],['Drop sets & muscle growth','37523092'],['Feedback in strength training','37410360'],['Press to handstand mechanics','34260617'],['Strength skills on rings','34071632'],['Tendon adaptation · lower-limb evidence','35657492'],['Gymnastics & upper limbs','27886834'],['Protein & resistance training','28698222'],['Daily protein · ISSN','28642676'],['Energy surplus','37914977']].map(([l,id])=>[l,'https://pubmed.ncbi.nlm.nih.gov/'+id+'/']);
  sources.unshift(['Front lever · Cali Move','https://blog.calimove.com/2026/09/15/front-lever-progression/'],['Front lever pull-ups','https://calisthenics.com/exercise/front-lever-pull-up/'],['Pseudo planche push-ups','https://calisthenics.com/exercise/pseudo-planche-push-up/'],['Walking intensity · CDC','https://www.cdc.gov/physicalactivity/basics/measuring/index.html']);
  sources.push(['Raise the feet or hands · load','https://pubmed.ncbi.nlm.nih.gov/21873902/'],['Weighted push-ups · muscle activity','https://pubmed.ncbi.nlm.nih.gov/31508485/'],['Shoulder blade control','https://pubmed.ncbi.nlm.nih.gov/32831190/'],['Band pull-aparts','https://pubmed.ncbi.nlm.nih.gov/35391860/'],['Warm-up & cool-down · AHA','https://www.heart.org/en/healthy-living/exercise-and-physical-activity/fitness-basics/warm-up-cool-down']);
 sources.unshift(['Balance at the wall · GMB','https://gmb.io/freestanding-handstand/'],['Strict handstand push-ups · CrossFit','https://www.crossfit.com/essentials/hspu-and-you-master-the-movement'],['Creatine · NIH','https://ods.od.nih.gov/factsheets/ExerciseAndAthleticPerformance-HealthProfessional/']);
 sources.push(['Planche mechanics · simulation','https://pmc.ncbi.nlm.nih.gov/articles/PMC10376746/'],['Handstand entries · Handstand Factory','https://handstandfactory.com/kick-up/'],['Handstand push-up · FitnessFAQs','https://www.fitnessfaqs.com/handstand-pro'],['Front lever variations · Daniel Hristov','https://danielhristov.com/front-lever/advanced-program'],['Planche progression · GMB','https://gmb.io/planche/'],['Handstand push-up · GMB','https://gmb.io/handstand-push-up/'],['Sleep · NHLBI','https://www.nhlbi.nih.gov/health/sleep/how-much-sleep']);
 return heading('Your field guide','Training & recovery','Find what each exercise trains, then check technique, effort and recovery.')+benefitPanel()+`<div class="split guides"><div>
 <h2>Skill practice</h2><section class="panel" id="skill-panel">${skillPanel()}</section>
 <h2>Build muscle</h2><div class="panel">
 ${detail('Make each set count','',para([
 ['Compare like with like.','Film one set from the side if useful. Watch hip height, elbow position and range. Record the same setup each week. '+mark('Progress → Compare sets')+' appears after two matching weeks.'],
 ['Protect your main lifts.','If your presses, pull-ups or rows decline for two comparable visits, keep the load steady. Try one fewer skill set and review sleep and food. One off day is normal.'],
 ['Save energy.','A weekly maximum, a drop set and a long combo all cost effort. None is required here. Use your normal sets to judge progress.']]),'Zap')}
 ${detail('Where to put your effort','',para([
 ['Shoulders & chest.','Overhead presses work your front delts and triceps. Push-ups train the chest. Keep lateral raises for your side delts. Keep practice brief enough to press well.'],
 ['Back & arms.','Strict pull-ups and full rows train your lats, upper back and elbow flexors. Pull-aparts add rear shoulder work. Curls target your biceps.'],
 ['Legs.','Split squats train quads and glutes. Hip hinges train glutes and hamstrings. Together they take '+mark('20% of main sets')+' on regular days across the week. Use a stronger band when ready.']]),'Dumbbell')}
 ${detail('When to change stage','',stageGuide(),'Layers')}
 ${detail('Advanced skills for later','These are separate goals. They add no sets to this block.',para([
 ['One-arm front lever.','First build a repeatable two-arm hold. A one-arm attempt adds a new challenge to keep your torso from rotating. Keep your standard pull-ups and rows.'],
 ['Planche & Maltese.','A wider arm position changes the shoulder demand. Use your usual lean distance as your comparison. Skip wide-arm maximum holds this block.'],
 ['Press to handstand.','This straight-arm skill uses hip compression and balance. Track handstand push-ups by clean reps and depth. A 90-degree push-up is a separate bent-arm skill. You can practise leans without it.'],
 ['What the studies tell us.','Research on rings and handstands helps explain the movements. It cannot supply an exact recovery time or a deadline for your first full hold.']]),'Layers')}
 ${detail('Which push-up to use','',para([
  ['Start on the floor.','Use '+mark('regular push-ups')+' for the chest work on both home days. Keep the scheduled pseudo planche push-ups separate.'],
  ['First home day.','After two weeks, if you reached 15 smooth floor reps on every set on two visits with at least two left, try a '+mark('small unweighted deficit','go')+' on stable low parallettes. Keep feet on the floor. Start with a little extra depth and return to floor reps if you lose control.'],
  ['Second home day.','Keep regular reps after the leaning push-ups. Your shoulders already get plenty of work from leans and pikes.'],
  ['Added weight.','Save the weighted deep version for later. Raising your feet above your hands increases the load. Change only one thing at a time. Stop for shoulder pain or pinching.']]),'Activity')}
 </div></div>
 <div><h2>Effort & recovery</h2><div class="panel">
 ${detail('How hard to train','',para([
 ['Strength sets.','Leave '+mark('3 clean reps')+' in weeks 1–2, then about '+mark('2 reps')+'. Use the separate effort cue for skills.'],
 ['Rest.','Take the listed rest between sets and before the next exercise. If you cannot repeat clean reps, take '+mark('1–2 extra minutes','go')+' or make it easier.'],
 ['Progress.','Build one rep or second at a time. Hit the top on every set with room left '+mark('twice','go')+' at the same setup, then add a little difficulty. The optional clean-sets check tracks this. When you increase sets, keep the difficulty steady.'],
 ['Back off.','If you miss the minimum, shorten the lever or use more support. '+mark('Stop for joint pain','stop')+', pinching or tingling. Get persistent pain or swelling assessed.']]),'Zap',true)}
 ${detail('Muscles, joints & tendons','',para([
 ['The same joints get used twice.','Your shoulders and elbows work on both push and pull days. Keep the first park session lighter after pushing. If a warm-up feels unusually heavy but painless, choose '+mark('Train lighter','go')+'.'],
 ['Lever length matters.','Opening the tuck increases the turning force at your shoulders. The lats and teres major help resist it. The triceps extend the elbows. A lever pull-up adds elbow flexion.'],
 ['Handstand and planche.','Wrists and shoulders help control balance. A forward lean loads the front of the shoulder. HSPUs add elbow extension and shoulder pressing. A good balance day alone cannot tell you how much tendon load you can tolerate.'],
 ['Check the next session.','Only increase one of leverage, load, sets or depth at a time. Hold steady if your usual warm-up or first sets are getting worse. '+mark('Never push through joint pain.','stop')]]),'Activity')}
 ${detail('Warm-up & stretches','',para([['Clamshells.','Lie on your side, knees bent, feet touching. Lift the top knee without rolling back.'],['Shoulder blades.','Keep elbows straight. Sink your chest slightly then press the floor away for scapular push-ups. Draw your shoulders down for scapular pulls.'],['After training.','Stretch gently if comfortable. Turn away from a door frame for chest, half-kneel and tuck your pelvis for hip flexors, and reach forward for upper back.']]),'Wind')}
 ${detail('Sleep & rest days','Aim for '+mark('7–9 hours','go')+' of sleep. On rest days 3 and 5 each week, take an optional brisk walk you can talk through. Start with 15–20 minutes. Take day 7 off and keep your usual meals.','','BedDouble')}
 </div>
 <h2>Food & nutrition</h2><div class="panel">
 ${detail('Eating for muscle','',para([['Protein.','Aim for '+mark('1.6–2 g/kg daily')+', including rest days. '+protein+' Divide it across meals and a snack. Whey can fill a gap.'],['Meals.','Try eggs, natto and rice for breakfast, chicken and onigiri for lunch, yogurt and fruit as a snack, and salmon, vegetables and rice for dinner. Adjust portions to your needs.'],['Hydration.','Bring water and drink to thirst, especially in the heat.']]),'Utensils',true)}
 ${detail('Adjusting portions','For gradual gain, watch your usual meals and weight for two weeks. If weight stays flat, try '+mark('150 extra kcal/day')+', such as about 100 g cooked rice.',para([['Every 2–3 weeks.','Compare weekly averages of 3–4 morning weights and check your reps. A starting pace is about '+mark('0.25% per week','go')+'.'],['Example at 60 kg.','Keep portions steady at 0.1–0.2 kg per week. Consistently below that, add around 100 kcal per day. Consistently above, trim around 100 kcal from the extra. Weight changes include water and fat as well as muscle.']]),'Scale')}
 ${detail('Optional supplements','For healthy adults using creatine monohydrate, '+mark('3–5 g daily')+' is a common maintenance dose. Check serving sizes. Ask a pharmacist about dosing or interactions if unsure.','','Info')}
 ${detail('Evidence & coaching sources','Studies inform the training principles. The exact skill doses and readiness checks are coaching estimates. Athlete examples illustrate exercises.',`<ul class="refs">${sources.map(([l,url])=>`<li><a href="${url}" target="_blank" rel="noopener noreferrer">${l} ↗</a></li>`).join('')}</ul>`,'BookOpen')}
 </div></div></div>`;
}
// Workout mode
function blank(m){
  return {saved:false,skip:false,values:Array(m.sets||0).fill(m.drill==='single'?0:m.min),variation:m.choice||'',drill:m.drill||'',clean:false};
}
function draft(m){
  const e=st.sessions[active].entries;
  return e[m.id]??(e[m.id]=blank(m));
}
function previous(m){
  const r=P.history(st,active,m.id).find(x=>x.drill===(m.drill||''));
  if(!r)return '';
  const hint=P.advice(st,active,m);
  return `<p class="previous">Last time · ${esc(r.variation)} ${r.values.join(' / ')} ${m.unit}</p>${hint?`<p class="effort">${hint}</p>`:''}`;
}
function pressOptions(d,preview=false){
  const max=P.routeFor(d),log=P.pressReadiness(st,d);
  const rows=Array.from({length:max+1},(_,i)=>max-i).map(k=>{
    const marker=k===log.suggested&&k>0?'Recent sets':k===max?'Target':k===0?'Fallback':'';
    const head=`<span class="route-name">${pressName(k)}${marker?badge(marker,k===max?'blue':'neutral'):''}</span>`;
    const body=head+`<small>${P.checks[k]}</small><strong>${pressSummary(d,k,preview)}</strong>`;
    return preview?`<div class="route-choice">${body}</div>`:button('choose-press',body,`data-d="${d}" data-level="${k}"`,'route-choice');
  }).join('');
  return `<p>${preview?'These options use the set count shown in this preview. Your actual stage applies when you start.':'Tap a step you can control today to begin the warm-up.'} Use a safe exit. Count clean reps only.</p>
    ${log.missed?'<p class="effort">Last time the free rep broke down. Start with wall support today. Rebuild the balanced press before trying again.</p>':''}
    <div class="route-choices">${rows}</div>
    <p class="fine">Recent sets are a guide. Check your balance, pain-free range and exit before choosing a step.</p>`;
}
function workoutOptions(d){
  if(st.sessions[d])return '';
  if(P.routeFor(d))return pressOptions(d);
  if(P.kind(d)==='pull'){
    const plan=d%7===1?'Front lever raises':'Holds + front lever pull-ups';
    return `<label>Park session<select id="option-lever"><option value="0">${plan}</option><option value="1">Band pulldowns instead</option><option value="2">Skip lever work</option></select></label><p>Your session is ready. Use a dry fixed bar, clear space and a safe exit. If your shoulders are tired, skip lever work. Pulldowns need a secure high anchor.</p>`;
  }
  return '';
}
function startSession(d,mods={}){
  if(d!==P.next(st))return;
  if(d!==0&&due(d)>today())return;
  P.begin(st,d,today());
  if(!st.sessions[d]){
    const setup={...P.recommend(st,d),...mods};
    const plan=P.exercises(d,stage(d),setup);
    // Snapshot every starting choice so edits to previous sessions never rewrite this one.
    st.sessions[d]={stage:stage(d),entries:Object.fromEntries(plan.map(m=>[m.id,blank(m)])),mods:{...mods,layout:P.layout},done:'',notes:''};
  }
  active=d;running=true;pick=d;shownWeek=weekOf(d);view='Workout';
  step=movements(d).findIndex(m=>!st.sessions[d].entries[m.id]?.saved);
  if(step===-1)step=movements(d).length;
  save();render(true);
}
function finish(){
  const rec=st.sessions[active];
  if(!rec.done){P.begin(st,active,today());rec.done=today()}
  save();tab('Workout',active);review(active,true);
}
function feedbackText(d){
  const rec=st.sessions[d];
  const lines=movements(d).filter(m=>m.sets).map(m=>{
    const r=rec.entries[m.id],done=r?.saved&&!r.skip;
    const setup=done&&r.variation?' ('+r.variation+')':'';
    return m.name+setup+' · '+resultText(m,r)+(done?' — ___':'');
  });
  return ['Day '+(d+1)+' · '+workoutTitle(d)+' · '+stageName(rec.stage)+(rec.mods.easy?' · Lighter day':''),
    ...lines,'Joint discomfort — ___','Next morning — ___'].join('\n');
}
async function copyFeedback(){
  const field=$('#feedback-text'),status=$('#feedback-status');
  try{
    await navigator.clipboard.writeText(field.value);
    status.textContent='Copied. Paste it into chat and fill in the blanks.';
  }catch{
    field.hidden=false;
    field.focus();field.select();
    status.textContent='Select and copy the text above, then paste it into chat.';
  }
}
function review(d,justFinished=false){
  const rec=st.sessions[d];
  if(!rec?.done)return;
  dialog(justFinished?'Workout saved':workoutTitle(d),`<p class="muted">Day ${d+1} · ${longDate(rec.done)} · ${stageName(rec.stage)}${rec.mods.easy?' · Lighter day':''}</p>
    <div class="drills">${movements(d).map(m=>{
      const r=rec.entries[m.id];
      return `<div><span>${m.name}${r?.variation?'<small>'+esc(r.variation)+'</small>':''}</span><strong>${resultText(m,r)}</strong></div>`;
    }).join('')}</div>
    ${rec.notes?`<p class="notes">${esc(rec.notes)}</p>`:''}
    ${justFinished?`<p>${P.next(st)<56?'Next workout · '+P.title(P.next(st))+' on '+longDate(due(P.next(st)))+'.':'All 32 sessions logged. See your progress to review the block.'}</p>`:''}
    <details class="feedback"><summary>${icon('ClipboardList',18)} Workout feedback ${icon('ChevronDown',16)}</summary>
      <p>Paste this into chat and add how the last set felt on each line. Use easy, about right or hard, or estimate clean reps or seconds left.</p>
      <textarea id="feedback-text" aria-label="Workout feedback template" readonly>${esc(feedbackText(d))}</textarea>
      ${button('copy-feedback','Copy for feedback','','secondary fill')}
      <small id="feedback-status" role="status">Only the text above is copied. Nothing is sent.</small>
    </details>
    <div class="row-actions">${button('edit-session','Edit log',`data-d="${d}"`,'secondary')}${button('close','Done','','primary')}</div>`);
}
function sessionScreen(){
  const rec=st.sessions[active],moves=movements(active),m=moves[step];
  const back=`<div class="run-head">${button('leave',icon('ArrowLeft',18)+'Workout','','link')}<span>Day ${active+1} · ${workoutTitle(active)}</span></div>
    <div class="track" aria-label="Step ${Math.min(step+1,moves.length)} of ${moves.length}">${moves.map((x,i)=>`<i class="${i<step?'filled':i===step?'current':''}"></i>`).join('')}</div>`;
  if(!m){
    const worked=moves.some(x=>x.sets&&rec.entries[x.id]?.saved&&!rec.entries[x.id].skip&&rec.entries[x.id].values.some(Boolean));
    return back+`<section class="panel session"><div class="over">Review</div><h1>How did it go?</h1>
      <p>Tap an exercise to adjust it before saving.</p>
      <div class="summary">${moves.map((x,i)=>{
        const r=rec.entries[x.id];
        return button('step',`<span>${x.name}</span><strong>${resultText(x,r)}</strong>${icon('Pencil',15)}`,`data-i="${i}"`,'summary-row');
      }).join('')}</div>
      <label>Notes (optional)<textarea maxlength="500" id="memo" placeholder="Band, step height, how it felt…">${esc(rec.notes)}</textarea></label>
      ${worked?'':'<p>Log at least one working set to finish. You can also leave and resume later.</p>'}
      ${button('finish',rec.done?'Save changes':'Finish workout '+icon('Check'),worked?'':'disabled','primary fill')}</section>`;
  }
  const r=draft(m);
  return back+`<section class="panel session"><div class="between"><div class="over">Step ${step+1} of ${moves.length}</div>${tile(m)}</div>
  <h1>${m.name}</h1>
  <div class="prescription">${badge(m.drill==='single'?'1 attempt':P.dose(m))}${m.rest?badge('Rest '+m.rest,'neutral'):''}</div>
  ${m.choices?.length>1?`<label class="habit">${isPress(m)?'Press':'Exercise'}<select id="drill">${m.choices.map(k=>`<option value="${k}" ${k===m.drill?'selected':''}>${nameFor({drill:k})}</option>`).join('')}</select></label>`:''}
  ${m.items?drills(m):`<p class="effort">${cue(m,active)}</p>`}<p class="note">${m.tip}</p>
  ${m.id==='warm'&&!rec.done&&!rec.mods.easy&&!Object.values(rec.entries).some(x=>x.saved)?`<div class="check-load">
   <h3>How did the warm-up feel?</h3>
   <p>As usual? Tap <strong>Done</strong>. If everything feels heavy but painless, take a lighter day.</p>
   <div>${button('light','Train lighter','','secondary')}${button('pause','Joint pain? Stop','','link')}</div>
  </div>`:''}
  ${!m.items?`${previous(m)}
  ${m.options.length>1?`<label class="habit">${m.id==='lever'||m.drill==='leverRow'?'Shape':m.id==='hold'?'Surface':'Variation'}<select id="variation">${m.options.map(o=>`<option ${m.choice===o?'selected':''}>${o}</option>`).join('')}</select></label>`:''}
  <div class="actual"><h3>Log your ${m.unit==='sec'?'holds':'sets'}</h3><span>${m.unit==='sec'?'Seconds':m.unit==='per leg'?'Reps per leg':'Reps'}</span></div>
  ${r.values.map((v,i)=>`<div class="counter"><b>Set ${i+1}</b>${ib('minus','Minus','Decrease set '+(i+1),`data-i="${i}"`)}
  <input data-set="${i}" aria-label="Set ${i+1} ${m.unit}" inputmode="numeric" type="number" min="0" max="${m.drill==='single'?1:999}" value="${v}">
  ${ib('plus','Plus','Increase set '+(i+1),`data-i="${i}"`)}</div>`).join('')}
  <label class="quality"><input id="quality" type="checkbox" ${r.clean?'checked':''}>${m.drill==='bridge'?'All reps controlled with toes clear of the wall':m.drill==='single'?'Balanced return with a safe exit':'Clean sets with the suggested effort'}</label>
  <small class="hint">${m.drill==='single'?'Log 1 for a balanced rep or 0 for a miss. Tap Skip if you did not try.':'Log what you did. Use 0 to skip a set. The check is optional.'}</small>`:''}
  <div class="run-actions">${step>0?ib('prev','ArrowLeft','Previous exercise'):''}
    ${button('save-step',(m.items?'Done':'Save sets')+' '+icon('ArrowRight',19),'','primary')}
  </div>
  <div class="between lower"><small>${moves[step+1]?'Next · '+moves[step+1].name:'Next · Review workout'}</small>${button('skip','Skip','','quiet')}</div></section>`;
}
function easierSession(){
  const rec=st.sessions[active];
  if(!rec||rec.done||step!==0||Object.values(rec.entries).some(x=>x.saved))return;
  rec.mods={easy:true,wall:0,fallback:2,layout:P.layout};rec.entries={};
  rec.entries=Object.fromEntries(movements(active).map(m=>[m.id,blank(m)]));
  saveStep(false);
}
function saveStep(skip){
  const moves=movements(active),m=moves[step],r=draft(m);
  if(!skip&&!m.items){
    const inputs=Array.from(root.querySelectorAll('[data-set]'));
    for(const el of inputs){
      if(el.value===''||!el.validity.valid){notify('Enter a whole number from 0 to '+el.max+'.');el.focus();return}
    }
    r.values=inputs.map(el=>Number(el.value));
    if(!r.values.some(Boolean)){
      r.clean=false;
      if(m.drill!=='single')skip=true;
    }
  }
  if(skip)r.clean=false;
  r.skip=skip;r.saved=true;step++;save();render(true);
}
// Controls
function schedule(){
  const n=P.next(st), locked=!!st.sessions[0],editable=locked?n:0;
  const earliest=locked?P.add(due(n),-(st.gaps[n]||0)):today();
  const from=earliest<today()?today():earliest;
  const closed=locked&&(n===56||!!st.sessions[n]);
  dialog('Schedule',`<p>${st.start?'Your block runs from '+dateRange(0,55)+'.':'Start today in one tap, or choose another day. Your eight weeks will follow that date.'}</p>
  ${closed?(n===56?'<p>All sessions complete. Start another block in Settings.</p>':'<p>Finish the workout in progress before adjusting future dates.</p>'):`<form id="schedule">
    <label>${locked?'Next workout':'Day 1'}<input type="date" name="start" min="${from}" max="2100-01-01" required value="${due(editable)&&due(editable)>=today()?due(editable):today()}"></label>
    <p>${locked?'Only upcoming dates move. Your completed workouts stay in place.':'The first workout is Push + legs at home. Progress stays on this device.'}</p>
    <button type="submit" class="primary fill">Save date</button></form>`}
    ${!locked&&st.start?button('unschedule','Decide later','','quiet fill'):''}`);
}
function settings(){
  dialog('Settings',`<p>Progress is saved in this browser on this device. Export a backup before clearing site data or switching devices.</p>
    ${[['schedule','CalendarDays','Schedule'],['export','Download','Export backup'],['import','Upload','Restore backup'],['reset','RotateCcw','Start a new block']].map(([act,g,name])=>button(act,icon(g)+name+icon('ChevronRight',17),'','setting')).join('')}
    <h3>At the park</h3><p>Open the app online once before going offline. Use your browser’s Add to Home Screen option to install it. On iPhone, install first and log from the home screen.</p>`);
}
function stages(d){
  const w=weekOf(d);
  const max=w<2?0:w===2||P.stageFor(st,w-1)===0?1:2;
  dialog('Training stage',`<p>Current plan · ${stageName(P.stageFor(st,w))}. Set the volume for week ${w+1} and the following weeks. Started workouts keep their original sets.</p>
  <div class="choices">${[0,1,2].map(i=>button('change-stage',stageName(i),`data-stage="${i}" data-w="${w}" ${i>max?'disabled':''} aria-pressed="${P.stageFor(st,w)===i}"`,'chip')).join('')}</div>${stageGuide()}`);
}
function optionsDialog(d,body){
  if(P.routeFor(d)){dialog('Choose your press',body);return}
  dialog('Workout options',`<form id="options" data-d="${d}">${body}<button class="primary fill">Begin warm-up ${icon('ArrowRight',18)}</button></form>`);
}
function download(){
  const a=document.createElement('a');
  a.href=URL.createObjectURL(new Blob([JSON.stringify(st)],{type:'application/json'}));
  a.download='ascent-'+today()+'.json';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),2000);
}
function parseBackup(raw){
  const src=JSON.parse(raw),clean=P.fresh();
  function requireValue(ok){if(!ok)throw Error('Invalid Ascent backup')}
  const int=(v,max)=>Number.isInteger(v)&&v>=0&&v<=max;
  const dayStr=s=>typeof s==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(s)&&P.iso(P.date(s))===s;
  const kg=v=>v===''||typeof v==='number'&&v>=1&&v<=500;
  requireValue(src.version===1&&(src.start===''||dayStr(src.start))&&kg(src.goal));
  clean.start=src.start;clean.goal=src.goal;
  for(const [k,v] of Object.entries(src.gaps)){
    requireValue(P.training.includes(+k)&&int(v,50000)&&String(+k)===k);
    clean.gaps[k]=v;
  }
  for(const [w,s] of Object.entries(src.stages)){
    requireValue(int(+w,7)&&int(s,2));clean.stages[+w]=s;
  }
  for(const [w,v] of Object.entries(src.weeks)){
    requireValue(int(+w,7)&&kg(v.weight));
    const entry={weight:v.weight};
    for(const [k] of habits){requireValue(v[k]===''||int(v[k],7));entry[k]=v[k]}
    clean.weeks[+w]=entry;
  }
  for(const [key,rec] of Object.entries(src.sessions)){
    const d=+key;
    requireValue(clean.start&&P.training.includes(d)&&int(rec.stage,2)&&(rec.done===''||dayStr(rec.done))&&typeof rec.notes==='string');
    const wall=rec.mods?.wall??0,fallback=rec.mods?.fallback??0;
    requireValue(int(wall,3)&&int(fallback,2));
    const layout=[2,3,P.layout].includes(rec.mods?.layout)?rec.mods.layout:1;
    const bridge=layout>=3&&rec.mods?.bridge===true,single=layout>=3&&rec.mods?.single===true;
    requireValue((!bridge||P.routeFor(d)>=2)&&(!single||P.routeFor(d)===3&&wall>0));
    const entries={},mods={wall,fallback,easy:rec.mods?.easy===true,layout,legacy:layout===1,bridge,single};
    for(const m of P.exercises(d,rec.stage,mods)){
      const x=rec.entries[m.id];
      if(!x){requireValue(!rec.done);continue}
      requireValue(Array.isArray(x.values)&&x.values.length===(m.sets||0)&&x.values.every(v=>int(v,999)));
      const drill=m.choices?.includes(x.drill)?x.drill:m.drill||'';
      if(drill==='single')requireValue(x.values.every(v=>v<=1));
      const opts=P.skills[drill]?.options||m.options||[];
      const choice=m.id==='lever'&&x.variation==='Open tuck'?'Advanced tuck':
        m.id==='hold'&&x.variation==='Chest to wall'?'Floor':x.variation;
      const variation=opts.includes(choice)?choice:(P.skills[drill]?.start||m.choice||'');
      entries[m.id]={values:x.values,skip:!!x.skip,saved:!!x.saved,variation,drill,clean:x.clean===true};
    }
    clean.sessions[d]={entries,stage:rec.stage,mods,done:rec.done,notes:rec.notes.slice(0,500)};
  }
  return clean;
}
let restored=null;
$('#import-file').onchange=async e=>{
  const file=e.target.files[0];e.target.value='';
  if(!file)return;
  try{
    if(file.size>1500000)throw Error();
    restored=parseBackup(await file.text());
    dialog('Restore backup?',`<p>This backup contains ${Object.keys(restored.sessions).length} workout records. Restoring replaces the current log on this device.</p>${button('restore','Restore this backup','','primary fill')}${button('close','Cancel','','quiet fill')}`);
  }catch{dialog('Cannot restore','<p>Choose a valid Ascent JSON backup. Your current data is unchanged.</p>')}
};
function updateCounter(i,value){
  if(!Number.isInteger(value)||value<0||value>(movements(active)[step]?.drill==='single'?1:999))return;
  draft(movements(active)[step]).values[i]=value;save();
}
document.addEventListener('input',e=>{
  const t=e.target;
  if(t.id==='benefit-query'){showBenefits(t.value);return}
  if(t.id==='memo'){st.sessions[active].notes=t.value;save()}
  if(t.matches('[data-set]')&&t.value!=='')updateCounter(+t.dataset.set,+t.value);
  if(t.id==='quality'){draft(movements(active)[step]).clean=t.checked;save()}
  if(t.id==='variation'||t.id==='drill'){
    const m=movements(active)[step], r=draft(m);
    if(t.id==='drill'&&m.choices.includes(t.value)){
      const key=t.value;
      if(r.saved||r.values.some(v=>v!==(m.drill==='single'?0:m.min))){
        dialog('Change drill?',`<p>Your numbers for this step will reset to the new target. Other exercises stay as logged.</p>${button('switch', 'Change drill',`data-key="${key}"`,'primary fill')}${button('close','Cancel','','quiet fill')}`);
        t.value=m.drill;return;
      }
      changeDrill(key);
    }else if(t.id==='variation'&&m.options.includes(t.value)){
      r.variation=t.value;r.clean=false;save();render();
      $('#variation')?.focus({preventScroll:true});
    }
  }
});
function changeDrill(key){
  const m=movements(active)[step];
  if(!m.choices?.includes(key))return;
  const r=draft(m);
  r.drill=key;r.variation=m.id==='hold'&&P.skills[key].options.includes(m.choice)?m.choice:P.skills[key].start;
  const next=movements(active)[step];
  Object.assign(r,blank(next));
  save();render();$('#drill')?.focus({preventScroll:true});
}
document.addEventListener('submit',e=>{
  e.preventDefault();
  const form=e.target,data=new FormData(form),w=shownWeek;
  if(form.id==='checkin'){
    const row={weight:data.get('weight')===''?'':Number(data.get('weight'))};
    st.goal=data.get('goal')===''?'':Number(data.get('goal'));
    for(const [k] of habits)row[k]=data.get(k)===''?'':Number(data.get(k));
    st.weeks[w]=row;save();render();notify('Week '+(w+1)+' saved');
  }
  if(form.id==='schedule'){
    const s=data.get('start'),n=P.next(st);
    if(!st.sessions[0]){st.start=s;st.gaps={}}
    else if(n<56){st.gaps[n]=Math.max(0,(st.gaps[n]||0)+P.delta(due(n),s))}
    save();sheet.close();tab('Workout');notify('Schedule saved');
  }
  if(form.id==='options'){
    const mods={wall:0,fallback:Number($('#option-lever')?.value||0)};
    sheet.close();startSession(+form.dataset.d,mods);
  }
});
document.addEventListener('click',e=>{
  const b=e.target.closest('[data-act]');
  if(!b)return;
  const ds=b.dataset,act=ds.act,d=+ds.d;
  switch(act){
    case 'tab':tab(ds.tab);break;
    case 'switch':sheet.close();changeDrill(ds.key);break;
    case 'light':
      dialog('Lighter workout',`<p>For today, skip skill work and wall presses. Drop one set per exercise down to a minimum of one, use an easier variation and leave 3–4 clean reps. Your next regular session keeps its original targets.</p>${button('go-light','Start lighter workout','','primary fill')}${button('close','Back','','quiet fill')}`);break;
    case 'go-light':sheet.close();easierSession();break;
    case 'pause':
      dialog('Pause this session',`<p>Stop the painful movement. Avoid testing it again today. Get persistent or recurring pain, swelling or weakness assessed by a qualified clinician.</p><p>The workout stays open for another day. Resume with a comfortable warm-up when ready.</p>${button('stop-here','Leave workout','','primary fill')}${button('close','Back','','quiet fill')}`);break;
    case 'stop-here':sheet.close();tab('Workout');break;
    case 'benefit-toggle':{
      const panel=$('#benefit-body');
      panel.hidden=!panel.hidden;
      $('.benefit-search').hidden=panel.hidden;
      b.setAttribute('aria-expanded',String(!panel.hidden));
      b.setAttribute('aria-label',(panel.hidden?'Expand':'Collapse')+' exercise benefits');break;
    }
    case 'benefit-clear':
      $('#benefit-query').value='';showBenefits();$('#benefit-query').focus();break;
    case 'benefit-group':
      benefitGroup=ExerciseBenefits.groups[+ds.i];
      $('#benefit-query').value='';showBenefits();break;
    case 'topic':
      topic=ds.topic;$('#skill-panel').innerHTML=skillPanel();
      $('#skill-panel [aria-pressed="true"]').focus({preventScroll:true});break;
    case 'today':case 'leave':tab('Workout');break;
    case 'preview':tab('Workout',d);break;
    case 'plan':tab('Plan');break;
    case 'progress':tab('Progress');break;
    case 'week':shownWeek=+ds.w;render();break;
    case 'settings':settings();break;
    case 'schedule':schedule();break;
    case 'unschedule':st.start='';save();sheet.close();tab('Workout');break;
    case 'stage':stages(d);break;
    case 'change-stage':
      for(const w of Object.keys(st.stages))if(+w>+ds.w)delete st.stages[w];
      st.stages[ds.w]=+ds.stage;save();sheet.close();render();notify(stageName(+ds.stage)+' saved for unstarted workouts');break;
    case 'press-info':dialog('Press options',pressOptions(d,true));break;
    case 'choose-press':{
      const level=+ds.level;
      if(!Number.isInteger(level)||level<0||level>P.routeFor(d))break;
      sheet.close();startSession(d,P.sessionPlan(st,d,level));break;
    }
    case 'start':{
      const opts=workoutOptions(d);
      if(opts)optionsDialog(d,opts);else startSession(d);
      break;
    }
    case 'plus':case 'minus':{
      const input=$('[data-set="'+ds.i+'"]');
      input.value=Math.min(+input.max,Math.max(0,+input.value+(act==='plus'?1:-1)));updateCounter(+ds.i,+input.value);break;
    }
    case 'save-step':case 'skip':saveStep(act==='skip');break;
    case 'prev':step=Math.max(0,step-1);render(true);break;
    case 'finish':finish();break;
    case 'review':review(d);break;
    case 'copy-feedback':copyFeedback();break;
    case 'edit-session':sheet.close();active=d;step=movements(d).length;running=true;render(true);break;
    case 'step':step=+ds.i;render(true);break;
    case 'close':sheet.close();break;
    case 'export':download();break;
    case 'import':$('#import-file').click();break;
    case 'restore':if(restored){st=restored;restored=null;save();sheet.close();tab('Workout');notify('Backup restored')}break;
    case 'reset':dialog('Start a new block?',`<p>Your current schedule and all entries on this device will be cleared. Save a backup first if you want to keep them.</p>${button('export','Export backup','','secondary fill')}${button('erase','Clear log and start over','','primary danger fill')}${button('close','Cancel','','quiet fill')}`);break;
    case 'erase':st=P.fresh();writable=true;save();sheet.close();tab('Workout');break;
  }
});
window.addEventListener('pageshow',checkDay);
document.addEventListener('visibilitychange',()=>{if(!document.hidden)checkDay()});
function checkDay(){
  if(!running&&!sheet.open&&activeDay!==today()&&view==='Workout'){activeDay=today();tab('Workout')}
}
shownWeek=weekOf(P.focus(st,today()));
render();
if('serviceWorker' in navigator&&location.protocol!=='file:')navigator.serviceWorker.register('./sw.js').catch(()=>notify('Offline access unavailable. Your log still works here.'));
})();
