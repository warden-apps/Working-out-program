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
    ['Scapular pulls with straight arms','5 reps'],['Easy assisted pull-ups','2–3 reps'],['Easy tuck with a safe exit','3 sec']
  ];
  const coolHome = [['Easy walk','1–2 min'],['Gentle chest stretch','20 sec / side'],['Half-kneeling hip stretch','20 sec / side'],['Gentle wrist circles','5 each way']];
  const coolPark = [['Easy walk','1–2 min'],['Open and close your hands','10 times'],['Hug yourself and reach forward','20–30 sec'],['Slow breaths','5 breaths']];
  function move(id,name,sets,min,max,rest,tip,options=[],unit='reps'){
    return {id,name,sets,min,max,rest,tip,options,unit};
  }
  function exercises(d,stage=0,mods={}){
    const home=kind(d)==='push', first=d%7===0, light=d%7===1;
    if(kind(d)==='rest')return [];
    const main=stage>=1?3:2, second=stage>=2?3:2;
    const warm={id:'warm',name:'Warm-up',time:'7–9 min',
      items:home?warmHome:warmPark.filter((row,i)=>i!==6||!mods.fallback),
      tip:home?'One easy round. Take 15–30 seconds between drills as needed, then 1–2 minutes before the holds.':'Keep these easy. Use foot support where needed. Rest 2–3 minutes before your first working hold.'};
    const cool={id:'cool',name:'Cool-down',time:home?'3–4 min':'3 min',items:home?coolHome:coolPark,
      tip:'Keep stretches gentle and optional. Stop if anything hurts. Take a few relaxed breaths before you finish.'};
    if(home){
      const wallSets = first && week(d)>=2 ? Math.min(main,mods.wall||0) : 0;
      const presses=[];
      if(wallSets) presses.push(move('wall','Partial wall push-up',wallSets,3,5,'4 min','Chest to the wall. Control a small range, keep weight off your head and exit early. Switch back to pikes if three clean reps are too hard.'));
      if(main>wallSets) presses.push(move('pike','Pike push-up',main-wallSets,5,8,'3 min','Keep hips high. Lower your head slightly ahead of your hands, then press tall. Raise your hands on a stable step if five reps feel hard.',['Floor','Hands elevated','Feet elevated']));
      return [warm,
        move('hold','Pike hold',2,10,d===0?10:20,'2 min','Hold the top of a pike with your feet down. Push tall through your shoulders. Only use a wall handstand once you can enter and exit safely.',d===0?['Feet down']:['Feet down','Chest to wall'],'sec'),
        ...presses,
        move('chest','Push-up',second,8,15,'3 min','Keep your shoulders, hips and ankles in line. Raise your hands on a stable surface if needed. '+(week(d)<2?'Use the floor or an incline for the first two weeks.':first?'Once ready, use stable low parallettes for a small, comfortable deficit.':'When ready, place your feet on a low, stable step.'),['Floor','Incline',...(week(d)<2?[]:[first?'Small deficit':'Feet elevated'])]),
        move('squat','Bulgarian split squat',2,8,12,'3 min','Use a stable low rear-foot support and keep your front foot flat. Take 30–60 seconds to switch sides, then 3 minutes after both legs. Log the reps per leg.',['Rear foot elevated','Wall support','Both feet on floor'],'per leg'),
        move('hinge','Band Romanian deadlift',2,10,15,'3 min','Stand on the band, soften your knees and send your hips back. Keep your back neutral and stand tall.'),
        move('raises','Band lateral raise',2,12,20,'90 sec','Stand on a light band. With soft elbows lift out and slightly forward to shoulder height, then lower slowly. Avoid shrugging.'),
        move('abs','Reverse crunch',2,8,15,'90 sec','Lie on your back with knees bent. Curl your hips toward your ribs, then lower slowly. Keep your legs from swinging.'),cool];
    }
    const skill=mods.fallback===2 ? [] : mods.fallback===1 ?
      [move('pulldown','Straight-arm band pulldown',2,10,15,'2 min','Use a secure high anchor with an intact band. Bring straight arms down toward your hips. Otherwise skip this drill.')] :
      [move('lever','Tuck front lever',2,light?8:5,light?10:8,light?'3 min':'4 min','Start compact, with straight arms and level hips. Stop before your hips drop. '+(light?'Use an easier tuck today. Skip this if your shoulders feel heavy.':'Open your tuck only when you can hold a clean line.')+' Rest 3 minutes before pull-ups.',['Tuck','Open tuck'],'sec')];
    return [warm,...skill,
      move('pull','Strict pull-up',main,4,8,'3 min','Avoid swinging. Use foot or band assistance to leave 2–3 clean reps in reserve. After two comfortable sessions at eight reps per set, try a two-second pause at the top.',['Bodyweight','Foot support','Band assisted','Paused']),
      move('row','Horizontal row',second,8,15,'3 min','Pull toward the lower ribs using a secure low bar. Or stand on your band, hinge at your hips and row. Keep the same setup when comparing reps.',['Low bar','Band row']),
      light?move('apart','Band pull-apart',2,12,20,'90 sec','Hold a light band at chest height. Spread your hands with soft elbows, then return slowly.'):
        move('curl','Band curl',2,10,15,'90 sec','Stand on your band. Keep your elbows near your ribs as you curl up and lower with control.'),cool];
  }
  const range = m => m.min===m.max ? String(m.min) : m.min+'–'+m.max;
  const dose = m => m.time || m.sets+' × '+range(m)+(m.unit==='sec'?' sec':m.unit==='per leg'?' / leg':'');
  const fresh=()=>({version:1,start:'',gaps:{},stages:{0:0},sessions:{},weeks:{},goal:''});
  function stageFor(st,w){
    for(let i=w;i>=0;i--) if(st.stages[i]!=null) return st.stages[i];
    return 0;
  }
  return {kind,week,title,training,exercises,range,dose,iso,date,add,delta,due,next,focus,begin,fresh,stageFor};
})();
if(typeof module!=='undefined') module.exports=Plan;
