const test = require('node:test');
const assert = require('node:assert/strict');
const P = require('./program.js');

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
    assert.deepEqual(totals,[12+2*stage,12+2*stage,8,4]);
    for(const wall of [0,1,2,3]){
      const presses=P.exercises(14,stage,{wall}).filter(m=>['wall','pike'].includes(m.id));
      assert.equal(presses.reduce((n,m)=>n+m.sets,0),stage?3:2);
    }
  }
});
test('first session, park variations and rest options',()=>{
  assert.equal(P.exercises(0)[1].max,10);
  assert.equal(P.exercises(1)[1].rest,'3 min');
  assert.equal(P.exercises(5)[1].rest,'4 min');
  assert.equal(P.exercises(1,0,{fallback:1})[1].id,'pulldown');
  assert.equal(P.exercises(1,0,{fallback:2})[1].id,'pull');
  assert.equal(P.exercises(1).at(-2).id,'apart');
  assert.equal(P.exercises(5).at(-2).id,'curl');
  assert.deepEqual(P.exercises(2),[]);
});
