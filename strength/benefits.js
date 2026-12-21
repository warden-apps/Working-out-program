'use strict';

// Each entry gives the exercise name, training focus, purpose and optional search terms.
// These explanations stay independent of the workout prescription and saved logs.
const ExerciseBenefits = (() => {
  const groups = {
    'Front lever': [
      ['Front lever raise','Lats · core','Builds the straight-arm strength to lift your body from a hang to horizontal. The pause checks that you can stop there without swinging.','fl raise raises back advanced tuck'],
      ['Front lever pull-up','Lats · upper back · biceps','Trains you to pull toward the bar while keeping your hips level. That is the part a regular vertical pull-up leaves out.','fl pull up fl row front lever row advanced tuck arms'],
      ['Front lever hold · Strength','Lats · core','Builds the strength to stay horizontal with straight elbows. Extending one leg increases the load on your shoulders.','fl hold one leg advanced tuck straddle full back straight arm'],
      ['Front lever hold · Control','Body position','A shorter lever gives you time to feel your hips drifting down and correct your line. Useful when a clean raise is still too hard.','fl hold tuck advanced tuck lats core straight arm']
    ],
    'Planche': [
      ['Planche lean','Front delts · serratus','Builds straight-arm support as you shift weight from your feet onto your hands. A floor mark makes small changes in lean easy to track.','shoulders scapula protraction parallettes'],
      ['Pseudo planche push-up','Front delts · chest · triceps','Builds pressing strength while your shoulders stay ahead of your hands. It trains you to keep the forward lean as your elbows bend and straighten.','pppu pseudo planche lean push up shoulders arms parallettes'],
      ['Planche hold','Shoulders · serratus · core','Trains the feet-off-floor balance and straight-arm support of a planche. A tucked shape lets you practise the position with less leverage.','tuck advanced tuck straddle front delts scapula']
    ],
    'Handstand': [
      ['Wall handstand','Shoulder support · body line','Gives you time to stack hips over shoulders and push tall while the wall helps with balance.','chest to wall handstand floor low parallettes hspu'],
      ['Handstand toe pulls','Hand pressure · balance','Teaches you to release the wall and make small corrections before your feet drift too far.','toe release handstand balance hspu floor low parallettes'],
      ['Freestanding handstand','Balance · coordination','Trains you to settle over your hands and correct small wobbles. This is the starting and finishing position of a free press.','floor low parallettes hspu'],
      ['Feet-supported pike','Shoulder support','Lets you practise pushing tall through straight arms with your feet down before putting more weight on your hands.','pike hold feet down hspu'],
      ['Incline pike push-up','Shoulders · triceps','Raising your hands reduces the load so you can practise a controlled descent and a strong finish.','hands elevated pike push up hspu'],
      ['Pike push-up','Shoulders · triceps','Builds overhead pressing strength with your feet on the floor. You can practise the head path without having to balance upside down.','floor pike hspu front delts'],
      ['Elevated pike push-up','Shoulders · triceps','Raising your feet shifts more weight onto your hands and makes the press more vertical. This prepares you for wall reps.','feet elevated pike push up hspu front delts'],
      ['Wall handstand push-up','Shoulders · triceps','Builds strength through the lowering and pressing phases while the wall steadies you. Partial reps let you work within the depth you control.','wall hspu partial range full range'],
      ['Wall HSPU + balance','Pressing · balance','Teaches you to keep your balance as the elbows bend, then find a tall finish. The wall is close enough to catch your toes.','wall handstand push up floating toes'],
      ['Freestanding handstand push-up','Balance · pressing','Combines balance, lowering and pressing in one unsupported rep. Even a shallow rep lets you practise returning to a steady handstand.','free hspu shallow proven depth shoulders triceps']
    ],
    'Upper body': [
      ['Push-up','Chest · triceps · front delts','Builds chest and arm strength alongside your skill work. Start on the floor. Raising your hands makes the press easier.','regular push up floor incline push up shoulders arms'],
      ['Small deficit push-up','Chest · triceps','Trains the bottom of the press through a little more range. Use low, stable parallettes and keep your feet on the floor. Start unweighted.','small deficit parallette push up'],
      ['Feet-elevated push-up','Chest · front delts','Raising your feet shifts more weight toward your hands, making regular push-ups harder without extra plates.','feet elevated shoulders'],
      ['Strict pull-up','Lats · biceps · grip','Builds vertical pulling strength and back size. Assistance lets you keep the full range. A pause makes the top position more demanding.','paused pull up foot support band assisted arms'],
      ['Horizontal row','Upper back · lats · biceps','Trains you to draw your shoulder blades together and pull your elbows back. You can keep working the back even when lever form starts to fade.','regular row band row low bar inverted row rear delts'],
      ['Straight-arm band pulldown','Lats · shoulders','Practises drawing your upper arms toward your sides with straight elbows. This gives you a lighter way to train the pulling action of a lever.','front lever band pull down back'],
      ['Band lateral raise','Side delts','Targets the part of the shoulder that lifts the arm out to the side. Developing it can add width to your shoulders.','shoulders lateral deltoid side deltoid physique'],
      ['Band pull-apart','Rear delts · upper back','Adds direct work for the backs of the shoulders and trains you to move your shoulder blades together under light tension.','shoulders posterior deltoid band pull apart'],
      ['Band curl','Biceps · elbow flexors','Adds direct arm work after pull-ups and rows without another demanding set hanging from the bar.','bicep curls arms']
    ],
    'Legs & core': [
      ['Bulgarian split squat','Quads · glutes','Builds single-leg strength with limited equipment. Wall support lets you focus on pushing through the front leg when balance gets in the way.','quadriceps glute legs rear foot elevated wall support both feet on floor'],
      ['Band Romanian deadlift','Hamstrings · glutes','Trains you to drive the hips forward against resistance. It complements the knee-bending work in split squats.','rdl hinge posterior chain legs'],
      ['Reverse crunch','Abs · pelvic control','Trains your abs to curl the pelvis toward the ribs. That control helps you keep your lower back from arching in a handstand.','abdominals core hollow body']
    ],
    'Warm-up': [
      ['Brisk march','General warm-up','Gradually raises your heart rate before the home session and gets your legs moving.','marching cardio'],
      ['Shoulder circles','Shoulder motion','Takes the shoulders through an easy range so you can check how they feel before pressing or hanging.','mobility'],
      ['Wrist circles + gentle palm rocks','Wrists · hand support','Introduces pressure through the palms gradually before handstands and leans.','palm rock wrist mobility'],
      ['Side-lying clamshells','Outer hips · glutes','Works the muscles that rotate your thigh outward before single-leg work.','clam shell clamshell hip rotation'],
      ['Bodyweight hip hinges','Hips · hamstrings','Rehearses moving the hips back while keeping the torso steady before band deadlifts.','rdl glutes'],
      ['Floor split squats','Quads · balance','Helps you find your stance and check knee tracking before elevating the rear foot.','legs glutes'],
      ['Scapular push-ups','Serratus · shoulder blades','Practises pushing the floor away with straight elbows. You use that shoulder-blade action in planche leans.','scapula protraction planche'],
      ['Easy pike push-ups','Shoulders · triceps','Rehearses the path of your press and lets you check the load before working sets.','hspu'],
      ['Gentle feet-down lean','Wrists · shoulders','Introduces a little forward pressure so you can find a comfortable starting point for planche work.','planche lean'],
      ['Easy wall support, safe exit','Handstand control','Lets you rehearse the entry, tall support and way down before pressing upside down.','hspu shoulders'],
      ['Brisk walk','General warm-up','Raises your heart rate gradually on the way into a park session.','cardio walking'],
      ['Light band rows','Upper back · elbows','Rehearses pulling the elbows back against light resistance before the harder bar work.','shoulder blades'],
      ['Arm sweeps','Shoulders · chest','Moves the upper arms through an easy range before you reach overhead for the bar.','mobility'],
      ['Scapular pulls with straight arms','Shoulder blades · grip','Teaches you to move from a relaxed hang into active support without bending your elbows.','scapula scapular pull up'],
      ['Easy assisted pull-ups','Lats · biceps','Lets you check grip and pulling range with support before moving your full body weight.','back arms'],
      ['Easy lever rehearsal, safe exit','Body line · control','Checks whether you can level your hips and return smoothly. It helps you pick a manageable lever shape for the day.','front lever tuck']
    ],
    'Recovery': [
      ['Brisk walk · Conditioning','Aerobic fitness','Builds endurance at a pace where you can still talk. It gives you movement on an optional recovery day without more pressing or pulling.','walking cardio rest day'],
      ['Easy walk','Cool-down','Lets your breathing and heart rate settle gradually after a home session.','cool down'],
      ['Gentle chest stretch','Chest · flexibility','Gives your chest a gentle stretch after pressing. Use a comfortable range.','cool down pecs'],
      ['Half-kneeling hip stretch','Hip flexors','Stretches the front of the hip on the kneeling side after split squats and hinges.','cool down legs'],
      ['Gentle wrist circles','Wrists','Moves the wrists through an unloaded range after supporting your weight on your hands.','cool down mobility'],
      ['Open and close your hands','Hands · forearms','Lets you move your fingers freely after sustained gripping on the bar.','cool down grip'],
      ['Hug yourself and reach forward','Upper back · shoulders','Gently spreads the shoulder blades after rows and pull-ups.','cool down stretch'],
      ['Slow breaths','Breathing','Gives you a quiet moment to let breathing settle and notice how you feel after training.','cool down']
    ],
    'For later': [
      ['Weighted deficit push-up','Chest · triceps · shoulders','External load makes each rep heavier, while handles allow extra depth. Build each separately before combining them. No added weight is needed in this block.','weighted push up deep push up parallettes vest'],
      ['Front lever press','Straight-arm strength','Trains the part of the arc from horizontal toward inverted. It extends the range you practise in a raise.','fl press lats back'],
      ['Front lever touch','Top-end pulling strength','Trains the bent-arm position close to the bar after you can pull there with level hips.','fl touch back biceps'],
      ['One-arm front lever','Back · trunk control','Adds a strong demand to resist twisting while supporting your weight from one arm.','core lats'],
      ['Maltese','Wide-arm support','Trains shoulder control with the arms spread wide in a demanding straight-arm hold.','rings shoulders'],
      ['Press to handstand','Hip compression · balance','Trains you to lift your legs over your hands with straight elbows and no kick.','flexibility core'],
      ['90-degree push-up','Shoulders · triceps · balance','Links a horizontal bent-arm position with a handstand, requiring control through a large change in body angle.','90 degree handstand push up 90 hspu']
    ]
  };
  const normalize=s=>s.toLowerCase().replace(/[^a-z0-9]+/g,' ').trim().replace(/\b(push|pull) ?ups?\b/g,'$1up');
  const all=Object.entries(groups).flatMap(([group,rows])=>rows.map(([name,focus,benefit,terms=''])=>({
    group,name,focus,benefit,search:normalize([name,group,focus,terms].join(' '))
  })));
  function find(group,query=''){
    const key=normalize(query);
    if(!key)return all.filter(item=>item.group===group);
    const words=key.split(' ');
    const rank=item=>normalize(item.name)===key?0:normalize(item.name).includes(key)?1:2;
    return all.filter(item=>words.every(word=>item.search.includes(word))).sort((a,b)=>rank(a)-rank(b));
  }
  return {groups:Object.keys(groups),all,find};
})();
if(typeof module!=='undefined')module.exports=ExerciseBenefits;
