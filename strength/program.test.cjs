const test = require('node:test');
const assert = require('node:assert/strict');
const P = require('./program.js');
const benefits = require('./benefits.js');

test('the benefit guide covers every scheduled movement and preparation or recovery drill',()=>{
  const names=new Set(['Incline pike push-up','Pike push-up','Feet-supported pike']);
  for(const {name} of Object.values(P.skills))names.add(name);
  for(let d=0;d<56;d++){
    if(P.conditioning(d))names.add(P.conditioning(d).name);
    for(const stage of [0,1,2])for(const mods of [{},{fallback:1},{easy:true},{layout:3}]){
      for(const m of P.exercises(d,stage,mods)){
        if(m.items)for(const [name] of m.items)names.add(name);
        else names.add(m.name);
      }
    }
  }
  for(const name of names)assert.ok(benefits.find('',name).length,'Missing benefit for '+name);
  for(const item of benefits.all)assert.ok(item.focus&&item.benefit&&benefits.groups.includes(item.group));
  assert.equal(new Set(benefits.all.map(m=>m.name)).size,benefits.all.length);
});

test('benefit search crosses sections and handles muscles, abbreviations and exercise spelling',()=>{
  for(const [q,name] of [['side delts','Band lateral raise'],['hspu','Wall handstand push-up'],
    ['front lever pullups','Front lever pull-up'],['PPPU','Pseudo planche push-up'],
    ['weighted push up','Weighted deficit push-up'],['chest','Push-up'],['warm-up wrists','Wrist circles + gentle palm rocks']]){
    assert.ok(benefits.find('Recovery',q).some(m=>m.name===name),q);
  }
  assert.equal(benefits.find('','weighted deficit push-up')[0].group,'For later');
  assert.ok(benefits.find('Front lever').every(m=>m.group==='Front lever'));
  assert.deepEqual(benefits.find('Recovery','notanexercise'),[]);
});

test('floor and low bars use separate choices, with a small straight-arm dose on the second day',()=>{
  const a=P.exercises(0),b=P.exercises(3),c=P.exercises(52,2);
  assert.equal(a[1].choice,'Floor');
  assert.equal(b[1].choice,'Low parallettes');
  assert.equal(b[1].sets,1);
  assert.equal(b[2].drill,'lean');
  assert.equal(b[2].sets,1);
  assert.equal(c[2].sets,2);
  assert.equal(P.exercises(3,0,{},{hold:{drill:'balance',variation:'Floor'}})[1].unit,'reps');
  const st=P.fresh();
  st.sessions[17]={stage:1,done:'2027-01-01',entries:{
    hold:{drill:'free',variation:'Floor',values:[8],saved:true},
    straight:{drill:'planche',variation:'Advanced tuck',values:[5,5],saved:true}
  }};
  const next=P.exercises(24,1,P.recommend(st,24));
  assert.equal(next[1].drill,'free');
  assert.equal(next[1].choice,'Floor');
  assert.equal(next[2].drill,'planche');
  assert.equal(next[2].choice,'Advanced tuck');
  const legacy=P.exercises(3,0,{legacy:true});
  assert.equal(legacy[1].sets,2);
  assert.equal(legacy.find(m=>m.id==='hinge').sets,2);
  assert.equal(legacy[2].id,'pike');
});

test('only comparable, full sets can flag a repeated drop, with no carry-over from lighter visits',()=>{
  const st=P.fresh();
  for(const d of [1,8,15]){
    const lever={drill:'steady',variation:'Advanced tuck',values:[10-P.week(d),9],saved:true};
    st.sessions[d]={done:'2027-01-01',stage:0,mods:{},entries:{lever}};
  }
  assert.equal(P.comparisons(st,0).length,0);
  assert.equal(P.comparisons(st,1)[0].dipped,false);
  const row=P.comparisons(st,2)[0];
  assert.equal(row.dipped,true);
  assert.deepEqual(row.samples.map(x=>x.total),[19,18,17]);
  for(const change of [{drill:'raise'},{variation:'Tuck'},{skip:true},{values:[10]},{values:[10,0]}]){
    const copy=structuredClone(st);
    Object.assign(copy.sessions[8].entries.lever,change);
    assert.equal(P.comparisons(copy,2).length,0);
  }
  st.sessions[8].mods.easy=true;
  assert.equal(P.comparisons(st,2).length,0);
});

test('volume review considers completed sets and recovery without changing the stage',()=>{
  const st=P.fresh();
  for(const d of P.training.filter(j=>j<14)){
    const entries=Object.fromEntries(P.exercises(d).map(m=>[m.id,{values:Array(m.sets||0).fill(m.min),saved:true}]));
    st.sessions[d]={done:'2027-01-01',stage:0,mods:{},entries};
  }
  assert.equal(P.stageReview(st,14),true);
  assert.equal(P.stageFor(st,2),0);
  st.sessions[3].entries.chest.values[0]=0;
  assert.equal(P.stageReview(st,14),false);
  st.sessions[3].entries.chest.values[0]=8;
  st.sessions[12].mods.easy=true;
  assert.equal(P.stageReview(st,14),false);
});

test('any start date has four workouts and three rest days in each of eight weeks', () => {
  for(let weekday=0;weekday<7;weekday++){
    const s=P.fresh(),first=P.add('2028-02-25',weekday);
    assert.equal(P.due(s,0),'');
    P.begin(s,0,first);
    assert.equal(P.training.length,32);
    for(let d=0;d<56;d++){
      assert.equal(P.due(s,d),P.add(first,d));
      assert.equal(P.focus(s,P.due(s,d)),d);
      if(P.kind(d)!=='rest') s.sessions[d]={done:P.due(s,d)};
    }
    assert.equal(P.next(s),56);
  }
});
test('a late workout moves remaining dates and preserves the previous log',()=>{
  const st=P.fresh();
  P.begin(st,0,'2028-02-27');
  st.sessions[0]={done:'2028-02-27'};
  assert.equal(P.focus(st,'2028-03-01'),1);
  P.begin(st,1,'2028-03-01');
  assert.equal(P.due(st,0),'2028-02-27');
  assert.equal(P.due(st,1),'2028-03-01');
  assert.equal(P.due(st,3),'2028-03-03');
});
test('stage volume matches the plan and replacement presses preserve set counts',()=>{
  for(let stage=0;stage<3;stage++){
    const totals=[0,0,0,0];
    for(const day of [0,1,3,5]){
      for(const m of P.exercises(day,stage)){
        if(!m.sets||['hold','straight','lever','pulldown'].includes(m.id))continue;
        const group=m.id==='abs'?3:['squat','hinge'].includes(m.id)?2:P.kind(day)==='push'?0:1;
        totals[group]+=m.sets;
      }
    }
    assert.deepEqual(totals,[12+2*stage,12+2*stage,6+stage,4]);
    for(const wall of [0,1,2,3]){
      const presses=P.exercises(14,stage,{wall}).filter(m=>['wall','pike'].includes(m.id));
      assert.equal(presses.reduce((n,m)=>n+m.sets,0),stage?3:2);
    }
  }
});
test('first session, park variations and rest options',()=>{
  assert.equal(P.exercises(0)[1].max,15);
  assert.equal(P.exercises(1)[1].drill,'raise');
  assert.equal(P.exercises(1)[1].rest,'3–4 min');
  assert.equal(P.exercises(5)[1].rest,'4 min');
  assert.equal(P.exercises(1,0,{fallback:1})[1].id,'pulldown');
  assert.equal(P.exercises(1,0,{fallback:2})[1].id,'pull');
  assert.equal(P.exercises(1).at(-2).id,'apart');
  assert.equal(P.exercises(5).at(-2).id,'curl');
  assert.deepEqual(P.exercises(2),[]);
});

test('week eight includes balance, a free HSPU attempt, supported reps and strength',()=>{
  const skill=d=>P.exercises(d)[1], st=P.fresh();
  assert.equal(skill(0).name,'Wall handstand');
  assert.equal(P.dose(skill(0)),'2 × 10–15 sec');
  assert.equal(P.exercises(0)[2].choice,'Feet elevated');
  const day50=P.preview(st,49);
  assert.deepEqual(day50.slice(1,5).map(m=>[m.drill,P.dose(m)]),[
    ['free','1 × 5–10 sec'],['single','1 × 1'],['bridge','1 × 3–5'],['pike','1 × 5–8']
  ]);
  assert.equal(day50[2].rest,'4 min');
  assert.equal(day50[3].rest,'4 min');
  assert.equal(skill(1).choice,'Advanced tuck');
  assert.equal(P.dose(skill(1)),'2 × 3–5');
  for(const d of [5,54]){
    assert.equal(skill(d).choice,d===5?'Advanced tuck':'One leg');
    assert.equal(P.dose(skill(d)),'2 × 5–8 sec');
  }
  assert.deepEqual(skill(5).choices,['long']);
  assert.deepEqual(P.exercises(54)[2].choices,['leverRow','rowBase']);
  assert.ok(P.exercises(54,0,{layout:3})[1].choices.includes('press'));
  assert.ok(P.exercises(52)[2].choices.includes('planche'));
  assert.equal(P.exercises(49,2,{wall:1})[2].name,'Wall handstand push-up');
});
test('every selectable skill has a dose, technique and effort, and never stacks on the same slot',()=>{
  for(const d of P.training){
    const id=P.kind(d)==='push'?'hold':'lever';
    for(const drill of P.drillChoices(d)){
      const plan=P.exercises(d,2,{},{[id]:{drill}});
      const m=plan[1];
      assert.equal(m.drill,drill);
      assert.equal(plan.filter(m=>m.id===id).length,1);
      assert.ok(m.min>0&&m.min<=m.max&&m.rest&&m.effort&&m.tip);
      assert.equal(m.sets,d%7===3||P.routeFor(d)===3?1:2);
      assert.equal(m.unit,['raise','press','leverRow','balance'].includes(drill)?'reps':'sec');
    }
  }
});
test('matching logs keep shape and drill, compare identical efforts only, and separate park days',()=>{
  const st=P.fresh();
  const record=(d,drill,variation,values,clean=true)=>st.sessions[d]={done:'2027-01-01',entries:{lever:{drill,variation,values,clean,saved:true,skip:false}}};
  record(1,'raise','Advanced tuck',[5,5]);
  record(5,'long','One leg',[6,6]);
  record(8,'raise','Advanced tuck',[5,5],false);
  const m=P.exercises(15,0,P.recommend(st,15))[1];
  assert.equal(m.drill,'raise');
  assert.equal(m.choice,'Advanced tuck');
  assert.equal(P.advice(st,15,m),'');
  st.sessions[8].entries.lever.clean=true;
  assert.match(P.advice(st,15,m),/Top end twice/);
  record(15,'raise','One leg',[5,5]);
  assert.equal(P.advice(st,22,m),'');
  record(22,'raise','Advanced tuck',[2,2]);
  assert.match(P.advice(st,29,m),/missed/);
  assert.equal(P.recommend(st,54).drill,'long');
  st.sessions[22].entries.lever.skip=true;
  assert.equal(P.recommend(st,29).lever,'One leg');
});
test('a lighter session removes the skill, reduces sets and leaves prior recommendation intact',()=>{
  for(const d of [0,1,3,5,49,54]){
    for(const stage of [0,1,2]){
      const small=P.exercises(d,stage,{easy:true,wall:1});
      assert.ok(small.every(m=>!['single','wall','hold','straight','lever','pulldown','pseudo','leverPull'].includes(m.id)));
      for(const m of small.filter(m=>m.sets)){
        const base=P.exercises(d,stage,{wall:0,layout:3}).find(x=>x.id===m.id);
        assert.equal(m.sets,Math.max(1,base.sets-1));
      }
    }
  }
  const st=P.fresh();
  st.sessions[0]={done:'2027-01-01',mods:{easy:true},entries:{pike:{variation:'Floor',saved:true,values:[5]}}};
  assert.equal(P.recommend(st,3).pike,undefined);
});
test('wall volume carries forward only on the first push day, and a pike fallback stays a pike',()=>{
  const st=P.fresh();
  st.sessions[14]={done:'2027-01-01',entries:{wall:{saved:true,drill:'wall',values:[3],variation:'Partial range'}}};
  assert.equal(P.recommend(st,21).wall,1);
  assert.equal(P.recommend(st,24).wall,undefined);
  const entries={wall:{drill:'pike',variation:'Floor'}};
  const m=P.exercises(21,1,{wall:1},entries)[2];
  assert.equal(m.drill,'pike');
  assert.equal(m.min,5);
});

test('the 56 unstarted previews evolve and preserve all 32 sessions with both strength and recovery',()=>{
  const st=P.fresh();
  const snapshot=JSON.stringify(st);
  for(let d=0;d<56;d++){
    const day=P.preview(st,d),j=d%7;
    if([2,4,6].includes(j)){assert.deepEqual(day,[]);continue}
    assert.equal(day.at(0).id,'warm');
    assert.equal(day.at(-1).id,'cool');
    assert.equal(new Set(day.map(m=>m.id)).size,day.length);
    for(const m of day.filter(x=>x.sets))assert.ok(m.rest&&m.tip&&m.min>0&&m.max>=m.min&&m.sets>=1);
    if(j===0){
      const goal=['pike','wall','bridge','single'][Math.floor(d/14)];
      assert.equal(day[2].drill,goal);
      assert.equal(day[1].unit,d===7||d===14||d===21?'reps':'sec');
    }else if(j===3){
      assert.ok(day.find(m=>m.id==='straight'));
      assert.equal(day.find(m=>m.id==='pseudo').name,'Pseudo planche push-up');
      assert.ok(!day.some(m=>['single','wall'].includes(m.id)));
    }else{
      assert.equal(day[1].choice,j===1||P.week(d)<2?'Advanced tuck':'One leg');
      assert.equal(day[1].drill,j===1?'raise':'long');
      assert.deepEqual(day.slice(2,-1).map(m=>m.id),j===1?['pull','row','apart']:['leverPull','pull','row','curl']);
    }
  }
  assert.equal(JSON.stringify(st),snapshot);
  assert.equal(P.previewStage(st,49),2);
  assert.equal(P.stageFor(st,7),0);
});
test('press choices redistribute existing sets across every stage without adding volume',()=>{
  const st=P.fresh();
  for(const d of P.training.filter(day=>day%7===0)){
    for(let level=0;level<=P.routeFor(d);level++)for(let stage=0;stage<=2;stage++){
      const mods=P.sessionPlan(st,d,level);
      const plan=P.exercises(d,stage,mods);
      const pressing=plan.filter(m=>['wall','pike','single'].includes(m.id));
      assert.equal(pressing.reduce((n,m)=>n+m.sets,0),stage?3:2);
      assert.equal(pressing[0].drill,['pike','wall','bridge','single'][level]);
      assert.equal(pressing.some(m=>m.id==='single'),level===3);
      const counts={push:0,pull:0,legs:0,core:0};
      for(const j of [d,d+1,d+3,d+5])for(const m of j===d?plan:P.exercises(j,stage)){
        if(!m.sets||['hold','lever','straight'].includes(m.id))continue;
        counts[m.id==='abs'?'core':['squat','hinge'].includes(m.id)?'legs':P.kind(j)]+=m.sets;
      }
      assert.deepEqual(counts,{push:12+2*stage,pull:12+2*stage,legs:6+stage,core:4});
    }
  }
});
test('two real clean visits at matched depth are needed for the logged suggestion',()=>{
  const st=P.fresh();
  const entry=(drill,n,variation)=>({drill,saved:true,clean:true,skip:false,variation,values:[n,n]});
  const session=entries=>({done:'2027-01-01',entries,stage:0,mods:{}});
  st.sessions[7]=session({pike:entry('pike',8,'Feet elevated')});
  assert.equal(P.pressReadiness(st,14).suggested,0);
  st.sessions[10]=session({pike:entry('pike',8,'Feet elevated')});
  assert.equal(P.pressReadiness(st,14).suggested,1);
  st.sessions[10].entries.pike.clean=false;
  assert.equal(P.pressReadiness(st,14).suggested,0);
  for(const day of [14,21])st.sessions[day]=session({wall:entry('wall',5,'Partial range')});
  assert.equal(P.pressReadiness(st,28).suggested,2);
  st.sessions[21].entries.wall.variation='Full range';
  assert.equal(P.pressReadiness(st,28).suggested,1);
  for(const day of [28,35])st.sessions[day]=session({wall:entry('bridge',5,'Partial range'),hold:entry('free',10,'Floor')});
  assert.equal(P.pressReadiness(st,42).suggested,3);
  st.sessions[35].entries.hold.skip=true;
  assert.equal(P.pressReadiness(st,42).suggested,2);
  st.sessions[35].mods.easy=true;
  assert.equal(P.pressReadiness(st,42).suggested,0);
});
test('the change to one balance check preserves readiness, while a missed single suggests support',()=>{
  const st=P.fresh();
  const entry=(drill,variation,values)=>({drill,variation,values,clean:true,saved:true,skip:false});
  for(const d of [35,42])st.sessions[d]={done:'2027-01-01',entries:{
    hold:entry('free','Floor',d===35?[10,10]:[10]),wall:entry('bridge','Partial range',[5])
  }};
  assert.equal(P.pressReadiness(st,49).suggested,3);
  st.sessions[42].entries.single=entry('single','Shallow',[0]);
  assert.equal(P.pressReadiness(st,49).missed,true);
  assert.equal(P.pressReadiness(st,49).suggested,2);
  st.sessions[42].entries.single.skip=true;
  assert.equal(P.pressReadiness(st,49).missed,false);
  st.sessions[42].entries.hold.variation='Low parallettes';
  assert.equal(P.pressReadiness(st,49).suggested,2);
});
test('early line work must be comfortable to suggest toe pulls on the second floor visit',()=>{
  const st=P.fresh();
  const hold={drill:'line',variation:'Floor',values:[15,15],saved:true,clean:false};
  st.sessions[0]={done:'2027-01-01',entries:{hold}};
  assert.equal(P.preview(st,7)[1].drill,'line');
  hold.clean=true;
  assert.equal(P.preview(st,7)[1].drill,'balance');
  hold.variation='Feet down';
  assert.equal(P.preview(st,7)[1].drill,'line');
});
test('an old control hold cannot hide the raise and a missed one-leg hold shortens only that hold',()=>{
  const st=P.fresh();
  const save=(d,drill,variation,values)=>st.sessions[d]={done:'2027-02-01',entries:{
    lever:{saved:true,skip:false,clean:true,drill,variation,values}
  }};
  save(1,'steady','Advanced tuck',[10,10]);
  assert.equal(P.preview(st,8)[1].drill,'raise');
  assert.equal(P.preview(st,8)[1].choice,'Tuck');
  save(8,'steady','Advanced tuck',[10,10]);
  save(12,'long','One leg',[6,4]);
  const a=P.preview(st,15)[1], b=P.preview(st,19)[1];
  assert.deepEqual([a.drill,a.choice,P.dose(a)],['raise','Advanced tuck','2 × 3–5']);
  assert.deepEqual([b.drill,b.choice,P.dose(b)],['long','Advanced tuck','2 × 5–8 sec']);
  st.sessions[8].entries.lever.clean=false;
  assert.equal(P.preview(st,15)[1].choice,'Tuck');
});
test('planned movements use the available equipment, with no extra sets at any stage',()=>{
  for(let stage=0;stage<=2;stage++)for(let w=0;w<8;w++){
    for(const k of [1,3,5]){
      const d=w*7+k,day=P.exercises(d,stage),before=P.exercises(d,stage,{layout:3});
      const sets=p=>p.reduce((s,x)=>s+(x.sets||0),0);
      assert.equal(sets(day),sets(before));
      assert.ok(day.every(m=>m.id&&(!m.sets||m.rest&&m.tip)));
      assert.equal(day.filter(m=>m.drill==={1:'raise',3:'pseudo',5:'leverRow'}[k]).length,1);
      const target=day.find(m=>m.drill==={1:'raise',3:'pseudo',5:'leverRow'}[k]);
      assert.equal(target.sets,k===1||stage===2?2:1);
      assert.equal(target.unit,'reps');
      if(k===3){
        assert.equal(day.find(m=>m.id==='chest').sets,1);
        assert.ok(day.findIndex(m=>m.id==='pike')<day.indexOf(target));
        assert.equal(target.choice,'Low parallettes');
      }else{
        assert.equal(day.find(m=>m.id==='row').choice,'Band row');
        if(k===5){
          assert.equal(day[1].drill,'long');
          assert.equal(day.find(m=>m.id==='row').sets,1);
        }
      }
    }
  }
});
test('using a band instead or skipping the lever always restores the regular rows',()=>{
  for(const stage of [0,1,2])for(const fallback of [1,2]){
    const plan=P.exercises(54,stage,{fallback});
    assert.ok(!plan.some(m=>['lever','leverPull'].includes(m.id)));
    assert.equal(plan.find(m=>m.id==='row').sets,stage===2?3:2);
    assert.equal(plan.some(m=>m.id==='pulldown'),fallback===1);
    assert.ok(!plan[0].items.some(x=>x[0].includes('lever')));
  }
  for(const [d,id,drill] of [[3,'pseudo','pushBase'],[5,'leverPull','rowBase']]){
    const m=P.exercises(d,0,{},{[id]:{drill}}).find(m=>m.id===id);
    assert.deepEqual([m.drill,m.sets,m.min,m.max,m.rest],[drill,1,8,15,'3 min']);
  }
});
test('two complete recent holds progress independently of the moving reps',()=>{
  const st=P.fresh();
  for(const d of [5,12])st.sessions[d]={stage:0,done:'2027-01-01',mods:{layout:4},entries:{
    lever:{drill:'long',variation:'Advanced tuck',values:[8,8],clean:true,saved:true},
    leverPull:{drill:'leverRow',variation:'Advanced tuck',values:[2],clean:false,saved:true}
  }};
  assert.equal(P.preview(st,19)[1].choice,'One leg');
  assert.equal(P.preview(st,19)[2].choice,'Tuck');
  st.sessions[12].entries.lever.clean=false;
  assert.equal(P.preview(st,19)[1].choice,'Advanced tuck');
  st.sessions[12].entries.lever.clean=true;
  st.sessions[12].entries.lever.skip=true;
  assert.equal(P.preview(st,19)[1].choice,'Advanced tuck');
  st.sessions[12].mods.easy=true;
  assert.equal(P.preview(st,19)[1].choice,'Advanced tuck');
  const noSkill=P.fresh();
  for(const d of P.training.filter(x=>x<19))noSkill.sessions[d]={done:'2027-01-01',mods:{fallback:2},entries:{}};
  assert.equal(P.preview(noSkill,19)[1].choice,'Advanced tuck');
});
test('the old plans stay reproducible, including saved drills that moved out of the main plan',()=>{
  for(const layout of [1,2,3]){
    const mods={layout,legacy:layout===1,wall:0};
    const old=P.exercises(54,2,mods,{lever:{drill:'touch',variation:'Tuck'}});
    assert.equal(old[1].drill,'touch');
    assert.equal(old.find(m=>m.id==='row').sets,3);
    assert.equal(P.exercises(52,2,mods).find(m=>m.id==='chest').sets,3);
    assert.equal(P.exercises(1,0,mods)[1].drill,'steady');
    for(const d of [1,3,5,52,54])assert.ok(!P.exercises(d,2,mods).some(m=>['leverPull','pseudo'].includes(m.id)));
  }
});
test('optional conditioning leaves all 24 rest days unscheduled and every seventh day free',()=>{
  for(let d=0;d<56;d++){
    const walk=P.conditioning(d);
    assert.equal(!!walk,[2,4].includes(d%7));
    if(walk){
      assert.deepEqual(P.exercises(d),[]);
      assert.equal(walk.time,d<14?'15–20 min':'20–30 min');
    }
  }
});
test('old pike-only sessions and their two wall holds keep their original set counts',()=>{
  const st=P.fresh();
  st.sessions[49]={done:'2027-01-01',stage:0,mods:{layout:2,wall:0},entries:{
    hold:{drill:'line',variation:'Floor',values:[15,15]},pike:{drill:'pike',variation:'Feet elevated',values:[7,6]}
  }};
  const plan=P.preview(st,49);
  assert.equal(plan[1].drill,'line');
  assert.equal(plan[1].sets,2);
  assert.equal(plan[2].drill,'pike');
  assert.equal(plan[2].sets,2);
  assert.ok(!plan.some(m=>m.id==='single'||m.id==='wall'));
});
