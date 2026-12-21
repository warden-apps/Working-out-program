'use strict';

// All indices are relative to the user's first workout. Dates stay in local calendar time.
const Plan = (() => {
  const kind = d => ['push','pull','rest','push','rest','pull','rest'][d % 7];
  // Older sessions have different exercises and set counts. Always replay their original layout.
  const layout=4;
  const current=mods=>!mods.legacy&&(mods.layout??layout)>=layout;
  function conditioning(d){
    return d%7===2||d%7===4?{name:'Brisk walk',time:week(d)<2?'15–20 min':'20–30 min',
      tip:'Keep a pace where you can speak in sentences. Count walking you already do. If tired or sore, take the day off.'}:null;
  }
  const training = Array.from({length:56}, (_,d)=>d).filter(d=>kind(d)!=='rest');
  const week = d => Math.floor(d/7);
  // Week numbers here are zero-based. Preview the destination without awarding it.
  const routeFor=d=>d%7===0?Math.floor(week(d)/2):0;
  const stageTarget=w=>w<3?0:w<5?1:2;
  const title=d=>kind(d)==='pull'?'Pull + front lever':kind(d)==='rest'?'Rest day':d%7===3?'Planche + legs':routeFor(d)?'HSPU + legs':'Push + legs';
  const phases=[
    ['Weeks 1–2','Balance & pike strength','Keep a tall line, then practise taking your toes off the wall. Build controlled elevated pike push-ups.'],
    ['Weeks 3–4','Wall handstand push-up','Keep your toes against the wall. Start shallow, lower under control and press tall.'],
    ['Weeks 5–6','Wall HSPU + balance','Use the wall as a backup. Practise holding balance while you bend your elbows slightly and press back up.'],
    ['Weeks 7–8','Freestanding HSPU','From a steady floor handstand, try one small bend and press back to balance. Keep a supported set for strength.']
  ];
  const checks=[
    'Use pikes if you are unsure about the next step. Adjust the height to leave 2–3 clean reps.',
    'Two comfortable weeks, 8 clean feet-elevated pikes per set twice with 2 reps left, a comfortable 20-second wall hold and a safe exit.',
    'Two sessions of 5 smooth wall reps with 2 left, plus controlled toe releases and a safe exit. Start with a smaller bend.',
    'A repeatable 10-second free floor hold and a safe exit. On two visits, do 5 smooth press reps near the wall with the toes floating. Start shallow.'
  ];
  function previewStage(st,d){
    if(st.sessions[d])return st.sessions[d].stage;
    const w=week(d),s=stageFor(st,w);
    if(w<=week(next(st))||Object.keys(st.stages).some(k=>+k>0&&+k<=w))return s;
    return Math.max(s,stageTarget(w));
  }
  function pressMix(d,level,count=1){
    const route=Math.max(0,Math.min(routeFor(d),level));
    return {wall:route?count:0,bridge:route>=2,single:route===3};
  }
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
      'Try a longer shape only if you can keep level hips and straight elbows for five seconds with room left. Otherwise draw the knees in. Take a fifth minute if needed.',shapes,'One leg'),
    raise:drill('Front lever raise',3,5,'reps','3–4 min','Leave 3 smooth reps.',
      'On a fixed bar, start in a still, active hang. Keep your elbows straight. Raise your hips to shoulder height, pause for 1 second and lower slowly. Shorten to tuck if you swing or lose the pause.',shapes,'Advanced tuck'),
    press:drill('Front lever press',2,4,'reps','4 min','Leave 2 smooth reps.',
      'From horizontal, lift toward inverted with straight arms and return to level. Only use a familiar range with clearance and a safe return. Choose raises if unsure.',shapes,'Tuck'),
    leverRow:drill('Front lever pull-up',3,6,'reps','3–4 min','Leave 2–3 full reps.',
      'From a level lever, bend your elbows and pull your lower ribs toward the bar. Return to straight arms with your hips still level. No bar touch needed. Use a tighter tuck before sacrificing range.',shapes,'Advanced tuck'),
    touch:drill('Front lever touch',2,4,'sec','4 min','Leave 1–2 clean seconds.',
      'Only after controlled lever pull-ups. Hold the bent-arm top position with light contact near the hips. Count contact time only. If you have to kick or fold, do pulls instead.',shapes,'Tuck'),
    line:drill('Wall handstand',10,15,'sec','90 sec','Easy practice. Finish with at least 5 seconds left.',
      'Chest to the wall, push tall and keep ribs tucked. Use a clear space and a familiar exit. If you cannot come down safely, choose feet down.',['Floor','Low parallettes','Feet down'],'Floor'),
    balance:drill('Handstand toe pulls',2,4,'reps','90 sec','Easy balance practice. Stay fresh.',
      'From a chest-to-wall handstand, ease your toes off for 1–2 seconds and return softly. One release is one rep. Only if you can exit safely.',['Floor','Low parallettes'],'Floor'),
    free:drill('Freestanding handstand',5,10,'sec','90 sec','Easy practice. Save a controlled exit.',
      'Use only a familiar entry and exit. Make up to two attempts per set. Count the best steady hold. Choose wall toe pulls if you cannot settle.',['Floor','Low parallettes'],'Floor'),
    lean:drill('Planche lean',8,12,'sec','2–3 min','Keep at least 3 clean seconds in hand.',
      'Feet down. Push the floor away with straight elbows. Lean shoulders slightly past your hands. Mark that distance. Back off before your upper back sinks.',['Floor','Low parallettes'],'Low parallettes'),
    planche:drill('Planche hold',4,6,'sec','3–4 min','Keep about 2 clean seconds in hand.',
      'Only after repeatable, pain-free leans. Use a familiar short shape with a safe way down. Keep elbows straight and shoulder blades spread. Return feet to the ground before form fades.',['Tuck','Advanced tuck','Straddle'],'Tuck'),
    pseudo:drill('Pseudo planche push-up',5,8,'reps','3 min','Use a small lean. Leave 2–3 clean reps.',
      'Use low, non-slip parallettes or the floor. Keep toes down and start with shoulders just ahead of hands. Lower with elbows close and keep the lean. Push tall at the top. If you drift back, reduce the lean or use regular push-ups.',['Low parallettes','Floor'],'Low parallettes'),
    pushBase:drill('Regular push-up',8,15,'reps','3 min','Keep 2–3 clean reps in hand.',
      'Keep your body straight and use a comfortable range. Raise your hands on a stable support if needed. This replaces the leaning reps.',['Floor','Incline'],'Floor'),
    rowBase:drill('Regular row',8,15,'reps','3 min','Keep 2–3 clean reps in hand.',
      'Stand on the band, hinge and pull toward the ribs. Or use a stable low bar with feet planted. This replaces the lever pull-ups.',['Band row','Low bar'],'Band row'),
    pike:drill('Pike push-up',5,8,'reps','3 min','Leave 2–3 clean reps.',
      'Hips high. Lower slightly ahead of your hands, then press tall. Keep weight off your head. Use a stable step. If five are too hard, lower your feet or raise your hands.',['Hands elevated','Floor','Feet elevated'],'Feet elevated'),
    wall:drill('Wall handstand push-up',3,5,'reps','4 min','Leave 2 clean reps. No grinding.',
      'Chest toward the wall on the floor. Bend the elbows a little, shift the shoulders slightly forward and press back to a tall line. Keep weight off your head. Use pikes if you cannot control three reps.',['Partial range','Full range'],'Partial range'),
    bridge:drill('Wall HSPU + balance',3,5,'reps','4 min','Use a small range. Leave 2 smooth reps.',
      'Start chest to wall on the floor. Float your toes, bend the elbows slightly and press back to balance. Reset at the top of each rep. Let your toes touch as needed. Keep weight off your head. If you lose control, return to supported reps.',['Partial range'],'Partial range'),
    single:drill('Freestanding handstand push-up',1,1,'reps','4 min','One easy attempt. No grinding or extra tries.',
      'Floor only, with room for a practiced exit. Settle in a free handstand. Bend slightly, shift forward and press back to a still balance. Keep weight off your head. Exit if the line goes. Log 0 for a miss.',['Shallow','Proven depth'],'Shallow')
  };
  function drillChoices(d,id='hold',legacy=false){
    if(kind(d)==='pull'){
      if(legacy)return d%7===1?['steady','raise','leverRow']:['long','raise','leverRow',...(week(d)>=2?['press','touch']:[])];
      if(id==='leverPull')return d%7===5?['leverRow','rowBase']:[];
      return d%7===1?['raise','steady']:['long'];
    }
    if(kind(d)==='push'){
      if(id==='pseudo')return d%7===3?['pseudo','pushBase']:[];
      const support=['line','balance','free'];
      const straight=['lean',...(week(d)>=2?['planche']:[])];
      if(id==='straight')return d%7===3?straight:[];
      return legacy&&d%7===3?[...support,...straight]:support;
    }
    return [];
  }
  function practice(d,id,sets,mods,entries){
    const entry=entries[id]||{};
    const choices=id==='wall'?[...(routeFor(d)>=2?['bridge']:[]),'wall','pike']:
      id==='single'?['single','pike']:['hold','straight','lever','leverPull','pseudo'].includes(id)?
        drillChoices(d,id,kind(d)==='pull'?!current(mods):mods.legacy):[id];
    const balance=d%7===0?(week(d)===0?'line':week(d)<4?'balance':'free'):(week(d)<2?'line':'balance');
    const requested=id==='straight'?mods.straightDrill:id==='wall'?(mods.bridge?'bridge':'wall'):
      id==='hold'?(mods.drill||balance):id==='lever'?mods.drill:id;
    const key=choices.find(x=>x===(entry.drill||requested))||choices[0];
    const spec=skills[key], option=entry.variation||mods[id];
    const start=d%7===3&&id==='hold'&&!mods.legacy?'Low parallettes':
      key==='long'&&current(mods)&&week(d)<2?'Advanced tuck':spec.start;
    const choice=spec.options.includes(option)?option:start;
    let {name,tip,effort}=spec;
    if(id==='lever'&&d%7===1&&key!=='steady')effort='Keep 3 clean reps in reserve after your push day.';
    if(key==='raise'&&current(mods))tip+=' If three controlled reps are out of reach, use the hold option.';
    if(key==='steady'&&week(d)>=2)tip+=' After two clean 10-second visits, try controlled raises.';
    if(key==='long'&&current(mods))tip+=choice==='One leg'?' Try one leg only after two clean visits at 2 × 8 seconds in advanced tuck.':' After two clean visits at the top of the range, lengthen slightly if ready.';
    if(key==='leverRow'&&id==='leverPull')tip+=' Use the row option if you cannot get three smooth reps.';
    if(week(d)<2&&['leverPull','pseudo'].includes(id))effort='Leave about 3 good reps. Keep the range controlled.';
    if(key==='lean'&&week(d)>=2)tip+=' After two clean 12-second visits, move a little farther forward or try a familiar tuck.';
    if(key==='line'&&choice==='Feet down'){
      name='Feet-supported pike';
      tip='Keep feet on the floor and hips high. Press the floor away and keep your head clear.';
    }
    if(id==='hold'&&choice==='Low parallettes'&&['line','free','balance'].includes(key)){
      tip='Only use low, non-slip parallettes with a familiar entry, clear space and a safe exit. Otherwise select Floor. '+tip;
    }
    if(key==='pike'&&choice==='Feet elevated')name='Elevated pike push-up';
    if(key==='pike'&&choice==='Hands elevated')name='Incline pike push-up';
    if(key==='pike'&&week(d)<2)effort='Leave about 3 clean reps.';
    if(choice==='One leg')tip+=sets===1?' Alternate legs each rep. Do equal reps on each side and log the total.':' Set 1 left leg out, set 2 right leg out.';
    if((id==='lever'||id==='leverPull')&&key!=='rowBase')tip+=' Use a dry fixed bar with clear space and a safe way down.';
    if(key==='wall'&&choice==='Full range')tip='Floor only. Use proven depth, stop clear of head contact and press to a tall line. Revert to partial range if needed.';
    if(key==='single'&&choice==='Proven depth')tip='Use only depth you have already controlled on the floor. Finish balanced. Exit early and keep weight off your head.';
    return {...spec,id,name,tip,effort,sets,choice,drill:key,choices};
  }
  // Compare matching practice days, including the movement and its unit. Ignore future logs.
  function history(st,d,id){
    const sameSlot=['hold','straight','lever','leverPull','pseudo','wall','single','chest','row'].includes(id);
    return training.filter(j=>j<d&&(!sameSlot||j%7===d%7)&&st.sessions[j]?.done&&!st.sessions[j].mods?.easy)
      .reverse().map(j=>st.sessions[j].entries?.[id]).filter(r=>r?.saved&&!r.skip&&r.values.some(Boolean));
  }
  // The log can suggest a step. It cannot assess a safe exit or grant a new skill.
  function pressReadiness(st,d){
    const pushes=training.filter(i=>i<d&&kind(i)==='push'&&st.sessions[i]?.done).reverse().map(i=>st.sessions[i]);
    const firsts=training.filter(i=>i<d&&i%7===0&&st.sessions[i]?.done).reverse().map(i=>st.sessions[i]);
    const hit=(r,drill,n,variation)=>r?.saved&&!r.skip&&r.clean&&r.drill===drill&&(!variation||r.variation===variation)&&r.values.length&&r.values.every(v=>v>=n);
    function pair(records,id,drill,n,variation){
      const a=records[0],b=records[1],x=a?.entries?.[id],y=b?.entries?.[id];
      if(a?.mods?.easy||!hit(x,drill,n,variation))return 0;
      // On the free-press day a single balance check replaces two practice holds.
      return !b?.mods?.easy&&hit(y,drill,n,variation)&&x.variation===y.variation&&(id==='hold'||x.values.length===y.values.length)?2:1;
    }
    const pikes=pair(pushes,'pike','pike',8,'Feet elevated');
    const wall=pair(firsts,'wall','wall',5),bridge=pair(firsts,'wall','bridge',5);
    const holds=pair(firsts,'hold','free',10,'Floor');
    const last=firsts[0]?.entries?.wall,attempt=firsts[0]?.entries?.single;
    const missed=!!(attempt?.saved&&!attempt.skip&&attempt.drill==='single'&&attempt.values[0]===0);
    const stable=last?.saved&&!last.skip&&!firsts[0]?.mods?.easy&&last.values.every(v=>v>=3);
    const top=stable&&last.drill==='bridge'?(bridge===2&&holds===2&&!missed?3:2):
      stable&&last.drill==='wall'?(wall===2?2:1):pikes===2?1:0;
    return {pikes,wall,bridge,holds,missed,suggested:Math.min(routeFor(d),top)};
  }
  function recommend(st,d){
    const ids=kind(d)==='push'?['hold','straight','pike','wall','chest','squat','pseudo']:['lever','leverPull','pull','row'];
    const mods={};
    // An unstarted future week can preview the goal. This week's default needs a track record.
    if(d%7===5&&week(d)<=week(next(st)))mods.lever='Advanced tuck';
    for(const id of ids){
      const past=history(st,d,id),r=past[0];
      if(!r)continue;
      const twice=(key,n)=>past.length>=2&&past.slice(0,2).every(x=>x.clean&&x.drill===key&&x.variation===r.variation&&x.values.length===r.values.length&&x.values.every(v=>v>=n));
      if(id==='lever'||id==='leverPull'){
        const key=id==='leverPull'?'leverRow':d%7===1?'raise':'long';
        // Remember the shape per movement. An old hold is not evidence for a dynamic rep.
        if(r.drill!==key){
          if(key==='raise'&&r.drill==='steady'&&(r.variation==='Tuck'||!twice('steady',10)))mods.lever='Tuck';
          if(key==='leverRow'&&r.drill==='rowBase')mods.leverPull='Tuck';
          continue;
        }
        if(id==='lever')mods.drill=key;
        const index=shapes.indexOf(r.variation);
        if(r.values.some(n=>n<skills[key].min)){
          mods[id]=shapes[Math.max(0,index-1)];continue;
        }
        if(key==='long'&&week(d)>=2&&r.variation==='Advanced tuck'&&r.values.length===2&&twice('long',8)
            &&[d-7,d-14].every(j=>st.sessions[j]?.done&&!st.sessions[j].mods?.easy&&st.sessions[j].entries?.lever?.saved&&!st.sessions[j].entries.lever.skip)){
          mods.lever='One leg';continue;
        }
      }
      if(id==='hold'||id==='straight'){
        if(!drillChoices(d,id).includes(r.drill))continue;
        if(id==='straight')mods.straightDrill=r.drill;
        else mods.drill=r.drill;
        if(id==='hold'&&r.variation!=='Feet down'&&(twice('line',15)||
           d===7&&r.clean&&r.drill==='line'&&r.values.length===2&&r.values.every(v=>v>=15)))mods.drill='balance';
      }
      if(r.variation&&id!=='wall')mods[id]=r.variation;
      if(id==='wall'&&['wall','bridge'].includes(r.drill)&&routeFor(d)&&r.values.every(v=>v>=skills.wall.min)){
        mods.wall=Math.min(r.values.length,stageFor(st,week(d))?3:2);
        mods.wallRange=r.variation;
        mods.bridge=r.drill==='bridge';
      }
    }
    return mods;
  }
  function sessionPlan(st,d,level){
    const mods=recommend(st,d);
    if(!routeFor(d))return mods;
    const route=Math.min(level,routeFor(d));
    Object.assign(mods,pressMix(d,route));
    if(route===3)mods.drill='free';
    else if(route===2)mods.drill=mods.drill==='line'?'balance':'free';
    else if(route===1)mods.drill=mods.drill==='free'?'free':'balance';
    else mods.drill=mods.drill||'line';
    if(route>0)mods.hold='Floor';
    if(!route&&mods.drill==='free'&&mods.hold==='Feet down')mods.drill='line';
    return mods;
  }
  function preview(st,d){
    const rec=st.sessions[d];
    if(rec)return exercises(d,rec.stage,rec.mods,rec.entries);
    return exercises(d,previewStage(st,d),sessionPlan(st,d,routeFor(d)));
  }
  // Surface a volume review only after full weeks at the current volume.
  function stageReview(st,d){
    const w=week(d),stage=stageFor(st,w);
    if(stage===2||w<2||d!==next(st)||st.sessions[d]||d%7!==0)return false;
    if(comparisons(st,w-1).some(r=>r.dipped))return false;
    const from=d-(stage===0?14:7);
    return training.filter(j=>j>=from&&j<d).every(j=>{
      const rec=st.sessions[j];
      if(!rec?.done||rec.mods?.easy||rec.stage!==stage)return false;
      return exercises(j,stage,rec.mods,rec.entries).filter(m=>m.sets&&!['lever','hold','straight','pulldown'].includes(m.id))
        .every(m=>{
          const r=rec.entries[m.id];
          return r?.saved&&!r.skip&&r.values.length===m.sets&&r.values.every(v=>v>=m.min);
        });
    });
  }
  // Compare repeated sessions in the same weekly slot. Never combine shapes or units.
  function comparisons(st,w){
    const rows=[];
    for(const j of [0,1,3,5]){
      const d=w*7+j, rec=st.sessions[d];
      if(!rec?.done||rec.mods?.easy)continue;
      const plan=exercises(d,rec.stage,rec.mods,rec.entries);
      for(const m of plan.filter(x=>['hold','straight','lever','leverPull','pseudo','pike','wall','single','pull','chest','row','squat','hinge','raises','apart','curl','abs'].includes(x.id)||x.drill==='lean'||x.drill==='planche')){
        const now=rec.entries[m.id],samples=[];
        if(!now?.saved||now.skip)continue;
        for(let i=d;i>=0&&samples.length<3;i-=7){
          const session=st.sessions[i],r=session?.entries?.[m.id];
          if(!session?.done||session.mods?.easy||!r?.saved||r.skip||r.variation!==now.variation||
             r.drill!==now.drill||r.values.length!==now.values.length||!r.values.every(v=>v>0))break;
          samples.push({d:i,values:r.values,total:r.values.reduce((a,b)=>a+b,0)});
        }
        if(samples.length<2)continue;
        const dipped=samples.length===3&&samples[0].total<samples[1].total&&samples[1].total<samples[2].total;
        rows.push({d,m,samples:samples.reverse(),dipped});
      }
    }
    return rows;
  }
  function advice(st,d,m){
    const prev=history(st,d,m.id);
    if(!prev.length||st.sessions[d]?.mods?.easy)return '';
    const same=r=>r.drill===(m.drill||'')&&r.variation===(m.choice||'');
    if(!same(prev[0]))return '';
    if(prev[0].values.some(v=>v<m.min)&&m.drill==='pseudo')return 'Use a smaller lean this time. Switch to regular push-ups if five reps are still difficult.';
    if(prev[0].values.some(v=>v<m.min))return 'Last time you missed the low end. Shorten the lever, reduce the load or use more support.';
    if(prev.length<2||!prev.slice(0,2).every(r=>same(r)&&r.clean&&r.values.length===m.sets&&r.values.every(v=>v>=m.max)))return '';
    if(m.drill==='long'&&m.choice==='One leg')return 'Top end twice. Open the tucked knee slightly on the next visit. Keep hips level and switch legs.';
    if(m.drill==='steady'&&m.choice==='Advanced tuck')return 'Top end twice. Try smooth raises with three reps in hand or repeat the hold.';
    if(m.drill==='line'&&m.choice==='Feet down')return 'Stay here until wall entry and exit feel safe.';
    if(['Straddle','Full'].includes(m.choice)&&m.drill)return 'Repeat clean sets. Keep a steady line and effort margin.';
    const cue={
      line:'Keep this easy or try toe pulls if you have a safe exit.',
      free:'Keep the entries steady. For the free press, also check the supported press target.',
      balance:'If you have a reliable exit, try a brief free hold on the floor.',
      lean:'Move the shoulders a little farther forward and restart at eight seconds.',
      pseudo:'Move your shoulders slightly farther forward at the same depth. Start again at five reps. Keep your static lean the same this week.',
      pushBase:'Try a small lean only if straight-arm support and regular push-ups feel comfortable.',
      rowBase:'Try tuck lever pull-ups only if you can hold your hips level and straighten your arms on every rep.',
      raise:'Keep the one-second pause. Open the tuck a little only if you can still lower without swinging.',
      leverRow:'Lengthen the lever a little only if you can pull through the same range without losing hip height.',
      planche:'Extend the shape slightly only with straight arms and a safe return.',
      pike:m.choice==='Feet elevated'?'Check the wall press targets on the first push day.':'Try a slightly harder angle.',
      wall:'With a safe exit and easy toe releases, practise a small bend with the feet floating.',
      bridge:'Check that the reps stayed balanced without toe support. Check your free hold and exit too.',
      single:'Repeat the same crisp single. Add a little depth only if you can return to balance.',
      touch:'Keep clean contact before opening the shape slightly.'
    }[m.drill];
    const lift={
      chest:m.choice==='Incline'?'Lower your hand support.':d%7===3?'Keep regular reps steady as your leaning push-ups progress.':week(d)>=2&&m.choice==='Floor'?'Try a small unweighted deficit on low parallettes if comfortable. Keep your feet on the floor.':'Keep the same setup and control each rep.',
      pull:m.choice==='Bodyweight'?'Add a two-second pause at the top.':m.choice==='Paused'?'Keep the pause strict and add a little load only with secure equipment.':'Reduce assistance a little.',
      row:m.choice==='Low bar'?'Move the feet slightly farther out.':'Increase band tension a little.',
      squat:'Reduce support or add a little resistance while keeping the front foot flat.',
      abs:'Lower more slowly without swinging.'
    }[m.id];
    return 'Top end twice. '+(cue||lift||(m.drill?'Try a slightly longer shape if you can keep control.':'Increase band tension a little and restart at the low end.'));
  }
  function exercises(d,stage=0,mods={},entries={}){
    const home=kind(d)==='push', first=d%7===0, light=d%7===1;
    if(kind(d)==='rest')return [];
    if(mods.easy){
      // One lighter visit. Preserve ordinary choices in history and remove high-skill work.
      return exercises(d,stage,{wall:0,fallback:2,pike:'Floor',row:current(mods)?'Band row':'Low bar',legacy:mods.legacy,layout:3},entries)
        .filter(m=>!['hold','straight'].includes(m.id))
        .map(m=>m.sets?{...m,sets:Math.max(1,m.sets-1),effort:'Easy day. Use more support and leave 3–4 smooth reps.'}:m);
    }
    const main=stage>=1?3:2, second=stage>=2?3:2;
    // Use one of the existing horizontal sets, then two when C adds a third set.
    const targeted=current(mods)&&!mods.fallback&&(d%7===3||d%7===5)?second-1:0;
    const route=routeFor(d),combined=mods.single??(route===3&&mods.wall==null);
    const wall=first&&route?Math.min(main-(combined?1:0),mods.wall??1):0;
    const warm={id:'warm',name:'Warm-up',time:'7–9 min',
      items:home?[...warmHome,...(!first&&!mods.easy?[['Gentle feet-down lean','5 sec']]:[]),...(wall?[['Easy wall support, safe exit','5–10 sec']]:[])]:warmPark.filter((row,i)=>i!==6||!mods.fallback),
      tip:home?'One easy round. Take 15–30 seconds between drills, then 1–2 minutes before training. Skip inversion if your exit feels uncertain.':'Keep these easy. Use foot support if needed. '+(mods.fallback?'':'If your hips drop in the rehearsal, tuck tighter before trying reps. ')+'Rest 2–3 minutes before the first set.'};
    const cool={id:'cool',name:'Cool-down',time:home?'3–4 min':'3 min',items:home?coolHome:coolPark,
      tip:'Keep stretches gentle and optional. Stop if anything hurts. Take a few relaxed breaths before you finish.'};
    if(home){
      const single=wall&&combined?1:0,presses=[];
      if(single)presses.push(practice(d,'single',1,{},entries));
      if(wall)presses.push(practice(d,'wall',wall,{wall:mods.wallRange,bridge:mods.bridge??(route>=2&&mods.wall==null)},entries));
      if(main>wall+single)presses.push(practice(d,'pike',main-wall-single,mods,entries));
      const split=!first&&!mods.legacy;
      const hingeSets=mods.legacy||stage===2||(stage===1&&first)?2:1;
      const skillsToday=[practice(d,'hold',split||single?1:2,mods,entries)];
      if(split)skillsToday.push(practice(d,'straight',stage?2:1,mods,entries));
      return [warm,...skillsToday,...presses,
        ...(targeted?[practice(d,'pseudo',targeted,mods,entries)]:[]),
        move('chest','Push-up',second-targeted,8,15,'3 min','Keep your shoulders, hips and ankles in line. Raise your hands on a stable surface if needed. '+(week(d)<2?'Use the floor or an incline for the first two weeks.':first?'Stay on the floor until you can repeat 15 clean reps per set on two visits with two left. Then try a small unweighted deficit on stable low parallettes. Stop for pinching.':'Keep the regular set on the floor after the leaning push-ups.'),['Floor','Incline',...(week(d)<2?[]:[first?'Small deficit':'Feet elevated'])]),
        move('squat','Bulgarian split squat',2,8,12,'3 min','Start on the weaker side. Keep your front foot flat and let the knee track with your toes. Use a stable low support. Rest 30–60 seconds to switch legs, then 3 minutes after both. Log reps per leg.',['Rear foot elevated','Wall support','Both feet on floor'],'per leg'),
        move('hinge','Band Romanian deadlift',hingeSets,10,15,'3 min','Stand on the band, soften your knees and send your hips back. Keep your back neutral and stand tall.'),
        move('raises','Band lateral raise',2,12,20,'90 sec','Stand on a light band. With soft elbows lift out and slightly forward to shoulder height, then lower slowly. Avoid shrugging.'),
        move('abs','Reverse crunch',2,8,15,'90 sec','Lie on your back with knees bent. Curl your hips toward your ribs, then lower slowly. Keep your legs from swinging.'),cool].map(resolve);
    }
    const skill=mods.fallback===2 ? [] : mods.fallback===1 ?
      [move('pulldown','Straight-arm band pulldown',2,10,15,'2 min','Use a secure high anchor with an intact band. Bring straight arms down toward your hips. Otherwise skip this drill.')] :
      [practice(d,'lever',2,mods,entries)];
    return [warm,...skill,...(targeted?[practice(d,'leverPull',targeted,mods,entries)]:[]),
      move('pull','Strict pull-up',main,4,8,'3 min','Avoid swinging. Use foot or band assistance to leave 2–3 clean reps in reserve. After two comfortable sessions at eight reps per set, try a two-second pause at the top.',['Bodyweight','Foot support','Band assisted','Paused']),
      move('row','Horizontal row',second-targeted,8,15,'3 min','Pull toward the lower ribs using a secure low bar. Or stand on your band, hinge at your hips and row. Keep the same setup when comparing reps.',current(mods)?['Band row','Low bar']:['Low bar','Band row']),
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
  return {layout,conditioning,kind,week,title,training,exercises,range,dose,iso,date,add,delta,due,next,focus,begin,fresh,stageFor,skills,drillChoices,history,recommend,advice,stageReview,comparisons,preview,previewStage,routeFor,pressMix,sessionPlan,pressReadiness,phases,checks};
})();
if(typeof module!=='undefined') module.exports=Plan;
