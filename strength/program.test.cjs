const test = require('node:test');
const assert = require('node:assert/strict');
const P = require('./program.js');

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
        if(!m.sets||m.unit==='sec')continue;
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
  assert.equal(P.exercises(1)[1].rest,'3 min');
  assert.equal(P.exercises(5)[1].rest,'4 min');
  assert.equal(P.exercises(1,0,{fallback:1})[1].id,'pulldown');
  assert.equal(P.exercises(1,0,{fallback:2})[1].id,'pull');
  assert.equal(P.exercises(1).at(-2).id,'apart');
  assert.equal(P.exercises(5).at(-2).id,'curl');
  assert.deepEqual(P.exercises(2),[]);
});

test('week eight previews start at the reported level and allow skill changes',()=>{
  const skill=d=>P.exercises(d)[1];
  for(const d of [0,49]){
    assert.equal(skill(d).name,'Wall handstand');
    assert.equal(P.dose(skill(d)),'2 × 10–15 sec');
    assert.equal(P.exercises(d)[2].choice,'Feet elevated');
  }
  assert.equal(skill(1).choice,'Advanced tuck');
  assert.equal(P.dose(skill(1)),'2 × 8–10 sec');
  for(const d of [5,54]){
    assert.equal(skill(d).choice,'One leg');
    assert.equal(P.dose(skill(d)),'2 × 5–8 sec');
  }
  assert.ok(!skill(5).choices.includes('touch'));
  assert.ok(skill(54).choices.includes('press'));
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
      assert.equal(m.sets,d%7===3?1:2);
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
      assert.ok(small.every(m=>!['wall','hold','straight','lever','pulldown'].includes(m.id)));
      for(const m of small.filter(m=>m.sets)){
        const base=P.exercises(d,stage).find(x=>x.id===m.id);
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
