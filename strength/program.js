'use strict';

// All indices are relative to the user's first workout. Dates stay in local calendar time.
const Plan = (() => {
  const kind = d => ['push','pull','rest','push','rest','pull','rest'][d % 7];
  const training = Array.from({length:56}, (_,d)=>d).filter(d=>kind(d)!=='rest');
  const week = d => Math.floor(d/7);
  const title = d => ({push:'Push + legs',pull:'Pull + front lever',rest:'Rest day'})[kind(d)];
  const iso = dt => [dt.getFullYear(),String(dt.getMonth()+1).padStart(2,'0'),String(dt.getDate()).padStart(2,'0')].join('-');
  const date = s => new Date(s+'T12:00:00');
  function add(s,n){
    const dt=date(s);
    dt.setDate(dt.getDate()+n);
    return iso(dt);
  }
  const delta = (s,t) => Math.round((date(t)-date(s))/86400000);
  function due(st,d){
    if(!st.start) return '';
    const extra=Object.entries(st.gaps).reduce((n,[k,v])=>n+(+k<=d?v:0),0);
    return add(st.start,d+extra);
  }
  const next = st => training.find(d=>!st.sessions[d]?.done) ?? 56;
  function focus(st,today){
    if(!st.start || today<st.start) return 0;
    const pending=next(st);
    if(pending<56 && due(st,pending)<=today) return pending;
    if(today>due(st,55)) return 55;
    return Array.from({length:56},(_,d)=>d).find(d=>due(st,d)===today) ?? Math.min(55,pending);
  }
  function begin(st,d,today){
    if(!st.start || (d===0 && !st.sessions[0])) {
      st.start=today;
      st.gaps={};
    }
    const late=delta(due(st,d),today);
    if(late>0 && d===next(st)) st.gaps[d]=(st.gaps[d]||0)+late;
  }
  const warmHome = [
    ['Brisk march','2 min'],['Shoulder circles','5 each way'],['Wrist circles + gentle palm rocks','5 each way + 8 rocks'],
    ['Side-lying clamshells','10 per side'],['Bodyweight hip hinges','8 reps'],['Floor split squats','4 per leg'],
    ['Scapular push-ups','6 reps'],['Easy pike push-ups','3 reps']
  ];
  const warmPark = [
    ['Brisk walk','2 min'],['Shoulder circles','5 each way'],['Light band rows','8 reps'],['Arm sweeps','5 reps'],
    ['Scapular pulls with straight arms','5 reps'],['Easy assisted pull-ups','2–3 reps'],['Easy lever rehearsal, safe exit','3 sec']
  ];
  const coolHome = [['Easy walk','1–2 min'],['Gentle chest stretch','20 sec / side'],['Half-kneeling hip stretch','20 sec / side'],['Gentle wrist circles','5 each way']];
  const coolPark = [['Easy walk','1–2 min'],['Open and close your hands','10 times'],['Hug yourself and reach forward','20–30 sec'],['Slow breaths','5 breaths']];
  function move(id,name,sets,min,max,rest,tip,options=[],unit='reps'){
    return {id,name,sets,min,max,rest,tip,options,unit};
  }
  // Every drill uses one existing slot. The ranges are starting estimates, not max tests.
  const shapes=['Tuck','Advanced tuck','One leg','Straddle','Full'];
  function drill(name,min,max,unit,rest,effort,tip,options=[],start=''){
    return {name,min,max,unit,rest,effort,tip,options,start};
  }
  const skills={
    steady:drill('Front lever hold',8,10,'sec','3 min','Keep 2–3 good seconds in hand.',
      'Start with a shape you can repeat. Arms straight, hips level with shoulders. Shorten the lever as soon as the hips start to sink.',shapes,'Advanced tuck'),
    long:drill('Front lever hold',5,8,'sec','4 min','Keep about 2 good seconds in hand.',
      'Try a longer shape only if you can keep a horizontal torso and straight elbows for five seconds with room left. Otherwise draw the knees in.',shapes,'One leg'),
    raise:drill('Front lever raise',3,5,'reps','3–4 min','Leave 2 smooth reps.',
      'From an active hang, lift to horizontal with straight arms. Pause briefly, then lower slowly. Tuck tighter if you need momentum.',shapes,'Advanced tuck'),
    press:drill('Front lever press',2,4,'reps','4 min','Leave 2 smooth reps.',
      'From horizontal, lift toward inverted with straight arms and return to level. Only use a familiar range with clearance and a safe return. Choose raises if unsure.',shapes,'Tuck'),
    leverRow:drill('Front lever pull-up',3,6,'reps','3–4 min','Leave 2 full reps.',
      'From a level hold, bend the elbows and pull the bar toward your hips. Lower to straight arms. Shorten the shape if your hips fold. No touch needed.',shapes,'Advanced tuck'),
    touch:drill('Front lever touch',2,4,'sec','4 min','Leave 1–2 clean seconds.',
      'Only after controlled lever pull-ups. Hold the bent-arm top position with light contact near the hips. Count contact time only. If you have to kick or fold, do pulls instead.',shapes,'Tuck'),
    line:drill('Wall handstand',10,15,'sec','90 sec','Easy practice. Finish with at least 5 seconds left.',
      'Chest to the wall, push tall and keep ribs tucked. Use a clear space and a familiar exit. If you cannot come down safely, choose feet down.',['Chest to wall','Feet down'],'Chest to wall'),
    balance:drill('Wall toe pulls',2,4,'reps','90 sec','Easy balance practice. Stay fresh.',
      'From a chest-to-wall handstand, ease your toes off for 1–2 seconds and return softly. One release is one rep. Only if you can exit safely.'),
    lean:drill('Planche lean',8,12,'sec','2–3 min','Keep at least 3 clean seconds in hand.',
      'Feet down. Push the floor away with straight elbows. Lean shoulders slightly past your hands. Mark that distance. Back off before your upper back sinks.',['Floor','Low parallettes'],'Low parallettes'),
    planche:drill('Planche hold',4,6,'sec','3–4 min','Keep about 2 clean seconds in hand.',
      'Only after repeatable, pain-free leans. Use a familiar short shape with a safe way down. Keep elbows straight and shoulder blades spread. Return feet to the ground before form fades.',['Tuck','Advanced tuck','Straddle'],'Tuck'),
    pike:drill('Pike push-up',5,8,'reps','3 min','Leave 2–3 clean reps.',
      'Keep hips high. Lower slightly ahead of your hands and press tall without resting on your head. Use a stable low step. If five reps are too hard, lower your feet or raise your hands.',['Hands elevated','Floor','Feet elevated'],'Feet elevated'),
    wall:drill('Wall handstand push-up',3,5,'reps','4 min','Leave 2 clean reps. No grinding.',
      'Chest to the wall. Start shallow on the floor, keep your head unloaded and exit early. If you cannot do three clean reps, switch to pikes for this set.',['Partial range','Full range'],'Partial range')
  };
  function drillChoices(d){
    if(kind(d)==='pull')return d%7===1?['steady','raise','leverRow']:
      ['long','raise','leverRow',...(week(d)>=2?['press','touch']:[])];
    if(kind(d)==='push')return ['line','balance',...(d%7===3?['lean',...(week(d)>=2?['planche']:[])]:[])];
    return [];
  }
  function practice(d,id,sets,mods,entries){
    const entry=entries[id]||{},choices=['hold','lever'].includes(id)?drillChoices(d):id==='wall'?['wall','pike']:[id];
    const key=choices.find(x=>x===(entry.drill||mods.drill))||choices[0];
    const spec=skills[key], option=entry.variation||mods[id];
    const choice=spec.options.includes(option)?option:spec.start;
    let {name,tip,effort}=spec;
    if(key==='line'&&choice==='Feet down'){
      name='Feet-supported pike';
      tip='Keep feet on the floor and hips high. Press the floor away and keep your head clear.';
    }
    if(key==='pike'&&choice==='Feet elevated')name='Elevated pike push-up';
    if(key==='pike'&&choice==='Hands elevated')name='Incline pike push-up';
    if(key==='pike'&&week(d)<2)effort='Leave about 3 clean reps.';
    if(choice==='One leg')tip+=' Switch the extended leg between sets.';
    if(id==='lever')tip+=' Use a dry fixed bar with clear space and a safe way down.';
    if(id==='wall'&&key==='wall'&&choice==='Full range')tip='Use only your proven depth. Press without kicking or loading your head. Revert to partial range if needed.';
    return {...spec,id,name,tip,effort,sets,choice,drill:key,choices};
  }
  // Compare matching practice days, including the movement and its unit. Ignore future logs.
  function history(st,d,id){
    const sameSlot=['hold','lever','wall','chest','row'].includes(id);
    return training.filter(j=>j<d&&(!sameSlot||j%7===d%7)&&st.sessions[j]?.done&&!st.sessions[j].mods?.easy)
      .reverse().map(j=>st.sessions[j].entries?.[id]).filter(r=>r?.saved&&!r.skip&&r.values.some(Boolean));
  }
  function recommend(st,d){
    const ids=kind(d)==='push'?['hold','pike','wall','chest','squat']:['lever','pull','row'];
    const mods={};
    for(const id of ids){
      const r=history(st,d,id)[0];
      if(!r)continue;
      if(id==='lever'||id==='hold'){
        if(!drillChoices(d).includes(r.drill))continue;
        mods.drill=r.drill;
      }
      if(r.variation&&id!=='wall')mods[id]=r.variation;
      if(id==='wall'&&r.drill==='wall'&&d%7===0&&week(d)>=2&&r.values.every(v=>v>=skills.wall.min)){
        mods.wall=Math.min(r.values.length,stageFor(st,week(d))?3:2);
        mods.wallRange=r.variation;
      }
    }
    return mods;
  }
  // Surface a volume review only after full weeks at the current volume.
  function stageReview(st,d){
    const w=week(d),stage=stageFor(st,w);
    if(stage===2||w<2||d!==next(st)||st.sessions[d]||d%7!==0)return false;
    const from=d-(stage===0?14:7);
    return training.filter(j=>j>=from&&j<d).every(j=>{
      const rec=st.sessions[j];
      if(!rec?.done||rec.mods?.easy||rec.stage!==stage)return false;
      return exercises(j,stage,rec.mods,rec.entries).filter(m=>m.sets&&!['lever','hold','pulldown'].includes(m.id))
        .every(m=>{
          const r=rec.entries[m.id];
          return r?.saved&&!r.skip&&r.values.length===m.sets&&r.values.every(v=>v>=m.min);
        });
    });
  }
  function advice(st,d,m){
    const prev=history(st,d,m.id);
    if(!prev.length||st.sessions[d]?.mods?.easy)return '';
    const same=r=>r.drill===(m.drill||'')&&r.variation===(m.choice||'');
    if(!same(prev[0]))return '';
    if(prev[0].values.some(v=>v<m.min))return 'Last time you missed the low end. Shorten the lever, reduce the load or use more support.';
    if(prev.length<2||!prev.slice(0,2).every(r=>same(r)&&r.clean&&r.values.length===m.sets&&r.values.every(v=>v>=m.max)))return '';
    if(m.drill==='long'&&m.choice==='One leg')return 'Top end twice. Open the tucked knee slightly on the next visit. Keep hips level and switch legs.';
    if(m.drill==='steady'&&m.choice==='Advanced tuck')return 'Top end twice. Keep this day easy. Try a little more length on the second park day.';
    if(m.drill==='line'&&m.choice==='Feet down')return 'Stay here until wall entry and exit feel safe.';
    if(['Straddle','Full'].includes(m.choice)&&m.drill)return 'Repeat clean sets. Keep a steady line and effort margin.';
    const cue={
      line:'Keep this easy or try toe pulls if you have a safe exit.',
      balance:'Stay relaxed and use a little less wall contact.',
      lean:'Try a slightly deeper lean and reset to eight seconds.',
      pike:m.choice==='Feet elevated'?'Check wall press readiness in the Guide.':'Try a slightly harder angle.',
      wall:'Replace one more pike set or increase depth a little. Change one thing.',
      touch:'Keep clean contact before opening the shape slightly.'
    }[m.drill];
    return 'Top end twice. '+(cue||(m.drill?'Try a slightly longer shape if you can keep the form and effort target.':'Try a small increase in tension or difficulty. Restart at the low end.'));
  }
  function exercises(d,stage=0,mods={},entries={}){
    const home=kind(d)==='push', first=d%7===0, light=d%7===1;
    if(kind(d)==='rest')return [];
    if(mods.easy){
      // One lighter visit. Preserve ordinary choices in history and remove high-skill work.
      return exercises(d,stage,{wall:0,fallback:2,pike:'Floor'},entries)
        .filter(m=>m.id!=='hold')
        .map(m=>m.sets?{...m,sets:Math.max(1,m.sets-1),effort:'Easy day. Use more support and leave 3–4 smooth reps.'}:m);
    }
    const main=stage>=1?3:2, second=stage>=2?3:2;
    const warm={id:'warm',name:'Warm-up',time:'7–9 min',
      items:home?warmHome:warmPark.filter((row,i)=>i!==6||!mods.fallback),
      tip:home?'One easy round. Take 15–30 seconds between drills, then 1–2 minutes before training.':'Keep these easy. Use foot support where needed. Rest 2–3 minutes before your first skill or strength set.'};
    const cool={id:'cool',name:'Cool-down',time:home?'3–4 min':'3 min',items:home?coolHome:coolPark,
      tip:'Keep stretches gentle and optional. Stop if anything hurts. Take a few relaxed breaths before you finish.'};
    if(home){
      const wallSets = first && week(d)>=2 ? Math.min(main,mods.wall||0) : 0;
      const presses=[];
      if(wallSets)presses.push(practice(d,'wall',wallSets,{wall:mods.wallRange},entries));
      if(main>wallSets)presses.push(practice(d,'pike',main-wallSets,mods,entries));
      return [warm,practice(d,'hold',2,mods,entries),...presses,
        move('chest','Push-up',second,8,15,'3 min','Keep your shoulders, hips and ankles in line. Raise your hands on a stable surface if needed. '+(week(d)<2?'Use the floor or an incline for the first two weeks.':first?'Once ready, use stable low parallettes for a small, comfortable deficit.':'When ready, place your feet on a low, stable step.'),['Floor','Incline',...(week(d)<2?[]:[first?'Small deficit':'Feet elevated'])]),
        move('squat','Bulgarian split squat',2,8,12,'3 min','Use a stable low rear-foot support and keep your front foot flat. Take 30–60 seconds to switch sides, then 3 minutes after both legs. Log the reps per leg.',['Rear foot elevated','Wall support','Both feet on floor'],'per leg'),
        move('hinge','Band Romanian deadlift',2,10,15,'3 min','Stand on the band, soften your knees and send your hips back. Keep your back neutral and stand tall.'),
        move('raises','Band lateral raise',2,12,20,'90 sec','Stand on a light band. With soft elbows lift out and slightly forward to shoulder height, then lower slowly. Avoid shrugging.'),
        move('abs','Reverse crunch',2,8,15,'90 sec','Lie on your back with knees bent. Curl your hips toward your ribs, then lower slowly. Keep your legs from swinging.'),cool].map(resolve);
    }
    const skill=mods.fallback===2 ? [] : mods.fallback===1 ?
      [move('pulldown','Straight-arm band pulldown',2,10,15,'2 min','Use a secure high anchor with an intact band. Bring straight arms down toward your hips. Otherwise skip this drill.')] :
      [practice(d,'lever',2,mods,entries)];
    return [warm,...skill,
      move('pull','Strict pull-up',main,4,8,'3 min','Avoid swinging. Use foot or band assistance to leave 2–3 clean reps in reserve. After two comfortable sessions at eight reps per set, try a two-second pause at the top.',['Bodyweight','Foot support','Band assisted','Paused']),
      move('row','Horizontal row',second,8,15,'3 min','Pull toward the lower ribs using a secure low bar. Or stand on your band, hinge at your hips and row. Keep the same setup when comparing reps.',['Low bar','Band row']),
      light?move('apart','Band pull-apart',2,12,20,'90 sec','Hold a light band at chest height. Spread your hands with soft elbows, then return slowly.'):
        move('curl','Band curl',2,10,15,'90 sec','Stand on your band. Keep your elbows near your ribs as you curl up and lower with control.'),cool].map(resolve);
    function resolve(m){
      if(m.drill||m.items)return m;
      const choice=entries[m.id]?.variation||mods[m.id];
      return {...m,choice:m.options.includes(choice)?choice:m.options[0]||''};
    }
  }
  const range = m => m.min===m.max ? String(m.min) : m.min+'–'+m.max;
  const dose = m => m.time || m.sets+' × '+range(m)+(m.unit==='sec'?' sec':m.unit==='per leg'?' / leg':'');
  const fresh=()=>({version:1,start:'',gaps:{},stages:{0:0},sessions:{},weeks:{},goal:''});
  function stageFor(st,w){
    for(let i=w;i>=0;i--) if(st.stages[i]!=null) return st.stages[i];
    return 0;
  }
  return {kind,week,title,training,exercises,range,dose,iso,date,add,delta,due,next,focus,begin,fresh,stageFor,skills,drillChoices,history,recommend,advice,stageReview};
})();
if(typeof module!=='undefined') module.exports=Plan;
