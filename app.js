const screen=document.getElementById('screen'),programs=window.KIKZ_PROGRAMS,cardioPrograms=window.KIKZ_CARDIO_PROGRAMS,stateKey='kikz-training-v2';
let state=JSON.parse(localStorage.getItem(stateKey)||'{"day":1,"done":{},"mode":"no-padel"}');
let currentView='home';
state.activeWorkoutProgram=state.activeWorkoutProgram||'program-01';
state.activeCardioProgram=state.activeCardioProgram||'cardio-01';
state.done=state.done||{}; state.completedDays=state.completedDays||{};
function save(){localStorage.setItem(stateKey,JSON.stringify(state))}
function activeProgram(){return programs.find(p=>p.id===state.activeWorkoutProgram)||programs[0]}
function activeCardioProgram(){return cardioPrograms.find(p=>p.id===state.activeCardioProgram)||cardioPrograms[0]}
function programDays(){return activeProgram().days}
function cardio(){return activeCardioProgram().cardio}
function scopedKey(scope,key){return scope+'::'+key}
function migrateProgramState(){if(state.programStateVersion===2)return;Object.keys(state.done).forEach(k=>{if(/^\d+-[wxm]-\d+$/.test(k))state.done[scopedKey('program-01',k)]=state.done[k];if(/^c-[A-Z]$/.test(k))state.done[scopedKey('cardio-01',k)]=state.done[k]});Object.keys(state.completedDays).forEach(k=>{if(/^\d+$/.test(k))state.completedDays[scopedKey('program-01',k)]=state.completedDays[k]});state.programStateVersion=2;save()}
migrateProgramState()
function haptic(pattern=8){try{if(navigator.vibrate)navigator.vibrate(pattern)}catch(e){}}
function pressFeedback(el){if(!el)return;el.classList.remove('tap-pop');void el.offsetWidth;el.classList.add('tap-pop');setTimeout(()=>el.classList.remove('tap-pop'),180)}
function bindInteractionFeedback(){screen.querySelectorAll('button,a').forEach(el=>el.addEventListener('pointerdown',()=>{pressFeedback(el);haptic(8)},{passive:true}))}
function dayById(id){return programDays().find(d=>d.id===Number(id))}
function dayKeys(d){return [...d.warmup.map((_,i)=>`${d.id}-w-${i}`),...d.workout.map((_,i)=>`${d.id}-x-${i}`),...d.mobility.map((_,i)=>`${d.id}-m-${i}`)]}
function dayProgress(d){const keys=dayKeys(d),done=keys.filter(k=>isDone(k)).length;return {done,total:keys.length,complete:done===keys.length}}
function programProgress(p){const all=p.days.flatMap(d=>dayKeys(d)),done=all.filter(k=>isDone(k)).length;return {done,total:all.length,pct:all.length?Math.round(done/all.length*100):0}}
function nextSession(p){return p.days.find(d=>!dayCompleted(d))||p.days[0]}
function dayCompleted(d){const k=scopedKey(activeProgram().id,d.id);return !!state.completedDays[k]||dayProgress(d).complete}
function color(d){return d.color}
function isDone(key){return!!state.done[scopedKey(activeProgram().id,key)]}
function toggle(key){const k=scopedKey(activeProgram().id,key);state.done[k]=!state.done[k];const d=dayById(state.day);if(d){const dayKey=scopedKey(activeProgram().id,d.id);if(dayProgress(d).complete){state.completedDays[dayKey]=true;haptic([10,35,10])}else{delete state.completedDays[dayKey];haptic(8)}}save();renderDay(state.day)}
function cardioDone(key,programId=activeCardioProgram().id){return!!state.done[scopedKey(programId,key)]}
function sectionTitle(n,label,d,id){return `<div class="section-title" id="${id||''}"><i style="background:${color(d)}">${n}</i>${label}</div>`}
function home(view='workout'){
  currentView='home';
  document.body.classList.add('home-mode');
  screen.innerHTML=`<section class="home-screen home-full">
    <div class="home-hero home-full-hero home-animated">
      <img src="./kikz-home-clean.jpg" alt="KIKZ training" class="home-hero-img home-parallax-img">
      <div class="home-overlay home-parallax-overlay"></div>
      <div class="home-actions home-full-actions home-parallax-actions">
        <button class="home-choice workout-choice home-reveal" id="homeWorkout" aria-label="Open Workout">
          <span class="choice-copy"><strong>WORKOUT</strong></span>
          <span class="choice-arrow">›</span>
        </button>
        <button class="home-choice cardio-choice home-reveal" id="homeCardio" aria-label="Open Cardio">
          <span class="choice-copy"><strong>CARDIO</strong></span>
          <span class="choice-arrow">›</span>
        </button>
        <button class="home-choice diet-choice home-reveal" id="homeDiet" aria-label="Open Diet">
          <span class="choice-copy"><strong>Diet</strong></span>
          <span class="choice-arrow">›</span>
        </button>
      </div>
    </div>
  </section>`;
  const hero=document.querySelector('.home-animated');
  const img=document.querySelector('.home-parallax-img');
  const overlay=document.querySelector('.home-parallax-overlay');
  const actions=document.querySelector('.home-parallax-actions');
  let raf=0,px=0,py=0;
  const move=(x,y)=>{
    if(!hero)return;
    const r=hero.getBoundingClientRect();
    px=Math.max(-1,Math.min(1,(x-r.left-r.width/2)/(r.width/2)));
    py=Math.max(-1,Math.min(1,(y-r.top-r.height/2)/(r.height/2)));
    if(raf)return;
    raf=requestAnimationFrame(()=>{
      if(img)img.style.transform=`scale(1.035) translate3d(${px*-7}px,${py*-5}px,0)`;
      if(overlay)overlay.style.transform=`translate3d(${px*2}px,${py*1.5}px,0)`;
      if(actions)actions.style.transform=`translate3d(${px*2}px,${py*1.5}px,0)`;
      raf=0;
    });
  };
  hero?.addEventListener('pointermove',e=>move(e.clientX,e.clientY),{passive:true});
  hero?.addEventListener('pointerleave',()=>{if(img)img.style.transform='scale(1.035) translate3d(0,0,0)';if(overlay)overlay.style.transform='translate3d(0,0,0)';if(actions)actions.style.transform='translate3d(0,0,0)'},{passive:true});
  const enter=(fn)=>{
    const hero=document.querySelector('.home-animated');
    hero?.classList.add('home-exit');
    setTimeout(fn,180);
  };
  document.getElementById('homeWorkout').onclick=()=>enter(()=>renderWorkoutHome());
  document.getElementById('homeCardio').onclick=()=>enter(()=>renderCardio());
  document.getElementById('homeDiet').onclick=()=>enter(()=>renderDiet());
}
function renderWorkoutHome(){
  currentView='workout'; document.body.classList.remove('home-mode');
  const current=activeProgram();
  screen.innerHTML=`<section>
    <div class="kicker">WORKOUT SYSTEM</div><h1 class="home-title">WORKOUT</h1>
    <div class="program-current-card" style="--program-accent:${current.days[0]?.color||'#111'}">
      <div class="program-card-kicker">CURRENT PROGRAM</div>
      <div class="program-card-title">${current.label} — ${current.name}</div>
      <div class="program-card-desc">${current.description}</div>
      <div class="program-card-meta"><span>${current.days.length} DAYS / WEEK</span><span>ACTIVE</span></div>
      <div class="program-progress"><div class="program-progress-head"><span>PROGRAM PROGRESS</span><strong>${programProgress(current).pct}%</strong></div><div class="program-progress-bar"><span style="width:${programProgress(current).pct}%"></span></div></div>
      <div class="next-session"><div><small>NEXT SESSION</small><strong>DAY ${nextSession(current).id} — ${nextSession(current).name}</strong><span>${nextSession(current).focus}</span></div><button id="nextSessionBtn">START →</button></div>
      <button class="program-open" id="openCurrentProgram">OPEN PROGRAM →</button>
    </div>
    <div class="library-heading">YOUR PROGRAMS</div>
    <div class="program-list">${programs.map(p=>`
      <button class="program-list-card ${p.id===state.activeWorkoutProgram?'active':''}" data-program="${p.id}">
        <div class="program-list-accent" style="background:${p.days[0]?.color||'#111'}"></div>
        <div class="program-list-copy"><div class="program-list-label">${p.label}</div><strong>${p.name}</strong><small>${p.days.length} TRAINING DAYS • ${p.status.toUpperCase()}</small></div>
        <span class="program-list-arrow">›</span>
      </button>`).join('')}</div>
    <button class="reset-link" id="resetProgressLink">Reset all progress</button>
  </section>`;
  document.getElementById('resetProgressLink').onclick=resetProgress;
  document.getElementById('openCurrentProgram').onclick=()=>renderProgram(current.id);
  document.getElementById('nextSessionBtn').onclick=()=>{const n=nextSession(current);state.day=n.id;save();renderDay(n.id)};
  document.querySelectorAll('[data-program]').forEach(b=>b.onclick=()=>renderProgram(b.dataset.program));
  bindInteractionFeedback();
}
function renderProgram(programId){
  const p=programs.find(x=>x.id===programId)||activeProgram(); state.activeWorkoutProgram=p.id; state.day=1; save(); currentView='program';
  document.body.classList.remove('home-mode'); const days=p.days;
  screen.innerHTML=`<button class="back" id="backPrograms">‹ All programs</button><section>
    <div class="kicker">${p.label}</div><h1 class="home-title">${p.name}</h1><p class="home-sub">${p.description}</p>
    <div class="day-grid">${days.map(d=>{const prog=dayProgress(d),done=dayCompleted(d);return `<button class="day-card ${done?'day-completed':''}" data-open="${d.id}"><div class="day-dot" style="background:${color(d)}">DAY ${d.id}</div><div class="day-card-copy"><div class="day-name">${d.name}</div><div class="day-focus">${d.focus}</div><div class="day-progress-row"><span>${done?'✓ DAY COMPLETE':`${prog.done}/${prog.total} complete`}</span><span>${Math.round((prog.done/prog.total)*100)}%</span></div><div class="day-progress"><span style="width:${(prog.done/prog.total)*100}%;background:${color(d)}"></span></div></div><div class="chev">›</div></button>`}).join('')}</div>
    <div id="nextUpMount"></div><div class="program-history-note">Progress is saved separately for each program.</div>
  </section>`;
  document.getElementById('backPrograms').onclick=renderWorkoutHome;
  document.querySelectorAll('[data-open]').forEach(x=>x.onclick=()=>{state.day=Number(x.dataset.open);save();renderDay(state.day)});
  const mount=document.getElementById('nextUpMount'),next=days.find(d=>!dayCompleted(d));
  mount.innerHTML=next?'<div class="next-up-card"><div><span>NEXT UP</span><strong>DAY '+next.id+' — '+next.name+'</strong><small>'+next.focus+'</small></div><button data-open="'+next.id+'">START →</button></div>':'<div class="all-days-complete">✓ ALL '+days.length+' DAYS COMPLETE</div>';
  mount.querySelector('[data-open]')?.addEventListener('click',()=>{state.day=Number(mount.querySelector('[data-open]').dataset.open);save();haptic(12);renderDay(state.day)});
  bindInteractionFeedback();
}function warmupItem(item,d,i){const[name,meta]=item,key=`${d.id}-w-${i}`;return`<div class="item ${isDone(key)?'done':''}" data-toggle="${key}"><button class="check" aria-label="Mark complete" style="${isDone(key)?`background:${color(d)}`:''}">${isDone(key)?'✓':''}</button><div class="item-main"><div class="item-name">${name}</div><div class="item-meta"><span>${meta}</span></div></div></div>`}
function workoutItem(item,d,i){const[name,sets,rir,rest,url]=item,key=`${d.id}-x-${i}`;const secs=restSeconds(rest);return`<div class="item ${isDone(key)?'done':''}" data-toggle="${key}"><button class="check" aria-label="Mark complete" style="${isDone(key)?`background:${color(d)}`:''}">${isDone(key)?'✓':''}</button><div class="item-main"><div class="item-name">${name}</div><div class="item-meta">${sets?`<span>${sets}</span>`:''}${rir?`<span>${rir}</span>`:''}${rest?(secs?`<button class="rest-chip" data-rest="${secs}" aria-label="Start ${rest} rest timer"><svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="13" r="8"/><path d="M12 9.5V13l2.4 1.6M9 3h6"/></svg>${rest}</button>`:`<span>Rest ${rest}</span>`):''}</div></div><a class="play" style="background:${color(d)}" href="${url}" target="_blank" rel="noopener" aria-label="Open video">▶</a></div>`}
function mobilityItem(item,d,i){const[name,meta,url]=item,key=`${d.id}-m-${i}`;return`<div class="item ${isDone(key)?'done':''}" data-toggle="${key}"><button class="check" aria-label="Mark complete" style="${isDone(key)?`background:${color(d)}`:''}">${isDone(key)?'✓':''}</button><div class="item-main"><div class="item-name">${name}</div><div class="item-meta"><span>${meta}</span></div></div><a class="play" style="background:${color(d)}" href="${url}" target="_blank" rel="noopener" aria-label="Open video">▶</a></div>`}
function bindToggles(){document.querySelectorAll('[data-toggle]').forEach(el=>el.addEventListener('click',e=>{const chip=e.target.closest('.rest-chip');if(chip){startRest(Number(chip.dataset.rest));return}if(e.target.closest('a')||e.target.closest('button')){if(e.target.closest('button')){toggle(el.dataset.toggle)}return}toggle(el.dataset.toggle)}))}
function posterLinks(dayId){
  const raw={"1":[["https://www.youtube.com/watch?v=8iPEnn-ltC8",441,642,43,29],["https://www.youtube.com/watch?v=bsx8PIGIuaI",930,642,42,30],["https://www.youtube.com/watch?v=_RlRDWO2jfg",441,877,43,29],["https://www.youtube.com/watch?v=aoHXhJ2x2BQ",930,877,42,29],["https://www.youtube.com/watch?v=SgyUoY0IZ7A&t=477s",441,1095,43,29],["https://www.youtube.com/watch?v=qfc70k40318",930,1095,42,29],["https://www.youtube.com/results?search_query=zone+2+cycling+beginner+technique",933,1198,42,29]],"2":[["https://www.youtube.com/watch?v=4cxt_Tldugw",42,484,29,28],["https://www.youtube.com/watch?v=SE-2Y-3a1pY",375,484,30,28],["https://www.youtube.com/watch?v=bwhl_9jN_3o",690,484,31,28],["https://www.youtube.com/watch?v=ELOCsoDSmrg&t=1s",43,703,32,29],["https://www.youtube.com/watch?v=YyvSfVjQeL0",375,703,31,26],["https://www.youtube.com/watch?v=-qsRtp_PbVM",690,703,31,26],["https://www.youtube.com/results?search_query=lateral+shuffle+change+of+direction+technique",43,983,32,29],["https://www.youtube.com/results?search_query=lateral+bound+stick+landing+technique",375,983,30,29],["https://www.youtube.com/results?search_query=crossover+step+agility+technique",690,983,31,29],["https://www.youtube.com/watch?v=vIDzsqJiAIo",46,1153,31,26],["https://www.youtube.com/results?search_query=adductor+stretch+technique",377,1153,31,26],["https://www.youtube.com/watch?v=yZCfQ6YbAvA",690,1153,31,26]],"3":[["https://www.youtube.com/watch?v=fGm-ef-4PVk&t=215s",37,696,39,28],["https://www.youtube.com/watch?v=oSEYo6f3eWU",372,696,39,28],["https://www.youtube.com/watch?v=Hdc7Mw6BIEE",692,696,41,28],["https://www.youtube.com/watch?v=KJwiu8ttuZ0",37,945,40,28],["https://www.youtube.com/watch?v=SL-2xNfEBog",372,945,39,28],["https://www.youtube.com/watch?v=3FAvFJ0Vtag",692,945,41,29],["https://www.youtube.com/watch?v=OpRMRhr0Ycc&t=193s",37,1179,43,28],["https://www.youtube.com/results?search_query=bike+intervals+20+seconds+hard+70+seconds+easy",527,1177,43,30],["https://www.youtube.com/results?search_query=shoulder+stretch+technique",37,1466,43,32],["https://www.youtube.com/results?search_query=open+book+thoracic+rotation+mobility",386,1466,43,32],["https://www.youtube.com/results?search_query=kneeling+lat+stretch+technique",700,1466,42,30]],"4":[["https://www.youtube.com/results?search_query=box+jump+technique",457,619,40,39],["https://www.youtube.com/results?search_query=lateral+bound+stick+landing+technique",938,619,40,39],["https://www.youtube.com/watch?v=v-mQm_droHg",236,912,37,36],["https://www.youtube.com/watch?v=xDmFkJxPzeM",469,912,36,36],["https://www.youtube.com/watch?v=9RNKFnd8Hbk",699,912,36,36],["https://www.youtube.com/watch?v=UFI-CG4NMU8",943,912,36,36],["https://www.youtube.com/watch?v=1Tq3QdYUuHs&t=2s",950,1164,36,37],["https://www.youtube.com/watch?v=FEewFamWj4E",257,1168,36,37],["https://www.youtube.com/watch?v=PK3Xz3VemYw",526,1169,37,36],["https://www.youtube.com/watch?v=vIDzsqJiAIo",306,1441,37,37],["https://www.youtube.com/results?search_query=adductor+stretch+technique",625,1441,37,37],["https://www.youtube.com/watch?v=yZCfQ6YbAvA",951,1441,38,37]]};
  const MIN=116;
  return (raw[String(dayId)]||[]).map(([url,x,y,w,h])=>{
    const cx=x+w/2,cy=y+h/2;
    const nw=Math.max(w,MIN),nh=Math.max(h,MIN);
    const nx=Math.min(Math.max(0,cx-nw/2),1024-nw),ny=Math.min(Math.max(0,cy-nh/2),1536-nh);
    return `<a class="poster-link" href="${url}" target="_blank" rel="noopener" aria-label="Open exercise video" style="left:${nx/10.24}%;top:${ny/15.36}%;width:${nw/10.24}%;height:${nh/15.36}%;"></a>`;
  }).join('');
}
function m2Poster(d){
  const sheet=(window.KIKZ_ART&&window.KIKZ_ART[d.id])||'';
  let idx=0;
  const tile=(i)=>{const c=i%4,r=Math.floor(i/4);return `<span class="m2art" style="background-image:url('${sheet}');background-position:${(c*100/3).toFixed(2)}% ${(r*100/3).toFixed(2)}%;"></span>`;};
  const warmup=d.warmup.map(x=>{const t=tile(idx++);return `<div class="m2card">${t}<div class="m2card-body"><div class="m2card-name">${x[0]}</div><div class="m2dose">${x[1]||''}</div></div></div>`;}).join('');
  const workout=d.workout.map((x,i)=>{const t=tile(idx++);const vid=x[4]?`<a class="m2play" href="${x[4]}" target="_blank" rel="noopener" aria-label="Video: ${x[0]}">▶</a>`:'';return `<div class="m2card">${t}<b class="m2num">${i+1}</b><div class="m2card-body"><div class="m2card-name">${x[0]}</div><div class="m2chips"><span class="m2chip">${x[1]||''}</span>${x[2]?`<span class="m2chip m2rir">${x[2]}</span>`:''}${x[3]?`<span class="m2chip m2rest">REST ${x[3]}</span>`:''}</div></div>${vid}</div>`;}).join('');
  const mobility=d.mobility.map(x=>{const t=tile(idx++);return `<div class="m2card">${t}<div class="m2card-body"><div class="m2card-name">${x[0]}</div><div class="m2dose">${x[1]||''}</div></div></div>`;}).join('');
  const band=(n,label,meta)=>`<div class="m2band" style="--day:${color(d)}"><i>${n}</i><span class="m2band-label">${label}</span><span class="m2band-meta">${meta}</span></div>`;
  const mins=Math.round(d.workout.length*7+12);
  return `<div class="m2poster" style="--day:${color(d)}">
    <div class="m2head" style="--day:${color(d)}"><div class="m2head-top"><span class="m2day">DAY ${d.id}</span><span class="m2tag">MONTH 02</span></div><h1 class="m2title">${d.name}</h1><div class="m2focus">${d.focus}</div></div>
    ${band(1,'WARM-UP','5–8 MIN')}<div class="m2grid">${warmup}</div>
    ${band(2,'WORKOUT',mins+' MIN')}<div class="m2grid">${workout}</div>
    ${band(3,'MOBILITY','5–7 MIN')}<div class="m2grid m2grid-3">${mobility}</div>
  </div>`;
}

function renderDay(id){
  currentView='day';
  document.body.classList.remove('home-mode');
  const d=dayById(id);state.day=d.id;save();
  const p=dayProgress(d),completed=dayCompleted(d),pct=Math.round((p.done/p.total)*100),poster=activeProgram().id==='program-01'?posterLinks(d.id):'';
  screen.innerHTML=`<button class="back" id="back">‹ All days</button>
  <section class="hero">
    ${d.image?`${LANG==='ar'?`<div class="m1ar-head" style="--day:${color(d)}"><span class="m2day">DAY ${d.id}</span><h1 class="m2title">${d.name}</h1><div class="m2focus">${d.focus}</div></div>`:''}<div class="hero-media poster-wrap"><img src="${d.image}" alt="Day ${d.id} ${d.name}">${poster}</div>`:`${m2Poster(d)}`}
    <div class="hero-body">
      ${d.image?`<div class="kicker">DAY ${d.id}</div><h1>${d.name}</h1><p class="focus">${d.focus}</p>`:``}
      <div class="day-detail-progress"><div class="day-progress-row"><span>${completed?'✓ DAY COMPLETE':`${p.done}/${p.total} complete`}</span><span>${pct}%</span></div><div class="day-progress"><span style="width:${pct}%;background:${color(d)}"></span></div></div>
      <button class="primary" id="start" style="background:${color(d)}">${completed?'VIEW WORKOUT':'START / CONTINUE'}</button>
    </div>
  </section>
  <nav class="section-nav" aria-label="Jump to section">
    <button data-jump="warmup">WARM-UP</button><button data-jump="workout">WORKOUT</button><button data-jump="mobility">MOBILITY</button>
  </nav>
  ${sectionTitle(1,'WARM-UP',d,'warmup')}<div class="list">${d.warmup.map((x,i)=>warmupItem(x,d,i)).join('')}</div>
  ${sectionTitle(2,'WORKOUT',d,'workout')}<div class="list">${d.workout.map((x,i)=>workoutItem(x,d,i)).join('')}</div>
  <div class="progression"><strong>Progression:</strong> Hit the top of the rep range on all sets with good form → increase load next session.</div>
  ${sectionTitle(3,'MOBILITY',d,'mobility')}<div class="list">${d.mobility.map((x,i)=>mobilityItem(x,d,i)).join('')}
  <div class="day-complete-wrap"><button class="day-complete ${completed?'completed':''}" id="completeDay">${completed?'✓ DAY COMPLETE': 'MARK DAY COMPLETE'}</button>${d.id<programDays().length?'<button class="next-day" id="nextDay">NEXT DAY →</button>':''}</div>
  </div>`;
  document.getElementById('back').onclick=renderWorkoutHome;
  document.getElementById('start').onclick=()=>document.getElementById('workout')?.scrollIntoView({behavior:'smooth',block:'start'});
  document.querySelectorAll('[data-jump]').forEach(b=>b.onclick=()=>document.getElementById(b.dataset.jump)?.scrollIntoView({behavior:'smooth',block:'start'}));
  document.getElementById('completeDay').onclick=()=>{
    state.completedDays=state.completedDays||{};const dayKey=scopedKey(activeProgram().id,d.id);dayKeys(d).forEach(k=>{state.done[scopedKey(activeProgram().id,k)]=true});state.completedDays[dayKey]=true;save();haptic([10,35,10]);renderDay(d.id);
  };
  document.getElementById('nextDay')?.addEventListener('click',()=>{state.day=Math.min(programDays().length,d.id+1);save();haptic(12);renderDay(state.day)});
  bindToggles();
  bindInteractionFeedback();
}
function renderCardio(){
  currentView='cardio'; document.body.classList.remove('home-mode'); const current=activeCardioProgram();
  screen.innerHTML=`<section><div class="kicker">CONDITIONING SYSTEM</div><h1 class="home-title cardio-title">CARDIO</h1>
    <div class="program-current-card cardio-program-card" style="--program-accent:${current.cardio[0]?.color||'#111'}">
      <div class="program-card-kicker">CURRENT PROGRAM</div><div class="program-card-title">${current.label} — ${current.name}</div><div class="program-card-desc">${current.description}</div>
      <div class="program-card-meta"><span>${current.cardio.length} OPTIONS</span><span>ACTIVE</span></div>
      <div class="program-progress"><div class="program-progress-head"><span>PROGRAM PROGRESS</span><strong>${Math.round(current.cardio.filter(x=>cardioDone('c-'+x.id,current.id)).length/current.cardio.length*100)}%</strong></div><div class="program-progress-bar"><span style="width:${Math.round(current.cardio.filter(x=>cardioDone('c-'+x.id,current.id)).length/current.cardio.length*100)}%"></span></div></div>
      <button class="program-open" id="openCurrentCardio">OPEN PROGRAM →</button>
    </div><div class="library-heading">YOUR PROGRAMS</div><div class="program-list">${cardioPrograms.map(p=>`
      <button class="program-list-card ${p.id===state.activeCardioProgram?'active':''}" data-cardio-program="${p.id}"><div class="program-list-accent" style="background:${p.cardio[0]?.color||'#111'}"></div>
      <div class="program-list-copy"><div class="program-list-label">${p.label}</div><strong>${p.name}</strong><small>${p.cardio.length} OPTIONS • ${p.status.toUpperCase()}</small></div><span class="program-list-arrow">›</span></button>`).join('')}</div>
    <div class="library-note">New cardio programs can be added here later without changing this layout.</div></section>`;
  document.getElementById('openCurrentCardio').onclick=()=>renderCardioProgram(current.id);
  document.querySelectorAll('[data-cardio-program]').forEach(x=>x.onclick=()=>renderCardioProgram(x.dataset.cardioProgram)); bindInteractionFeedback();
}
function renderCardioProgram(programId){
  const p=cardioPrograms.find(x=>x.id===programId)||activeCardioProgram(); state.activeCardioProgram=p.id; save(); currentView='cardio-program'; document.body.classList.remove('home-mode');
  screen.innerHTML=`<button class="back" id="backCardioPrograms">‹ All programs</button><section><div class="kicker">${p.label}</div><h1 class="home-title cardio-title">${p.name}</h1><p class="home-sub">${p.description}</p>
    <div class="padel-switch"><div><strong>PADEL / HARD SESSION TODAY?</strong><div class="small-muted">If yes, skip Intervals and use Recovery or nothing.</div></div><div class="switch-row"><button class="mode-btn ${state.mode==='padel'?'active':''}" data-mode="padel">YES</button><button class="mode-btn ${state.mode==='no-padel'?'active':''}" data-mode="no-padel">NO</button></div></div>
    <div class="cardio-list">${p.cardio.map(c=>`<article class="cardio-card ${state.mode==='padel'&&c.id==='C'?'dimmed':''}"><div class="cardio-head"><div class="cardio-dot" style="background:${c.color}">${c.id}</div><div><div class="day-name">${c.name}</div><div class="cardio-duration">${c.duration}</div></div></div><div class="cardio-intensity">${c.intensity}</div><div class="cardio-details">${c.details.map(x=>`<div>• ${x}</div>`).join('')}</div><div class="cardio-when"><strong>WHEN:</strong> ${c.when}</div><div class="cardio-actions"><button class="cardio-done ${cardioDone('c-'+c.id,p.id)?'done-btn':''}" data-cardio="${c.id}">${cardioDone('c-'+c.id,p.id)?'✓ DONE':'MARK DONE'}</button><a class="play" style="background:${c.color}" href="${c.url}" target="_blank" rel="noopener" aria-label="Open video">▶</a></div></article>`).join('')}</div></section>`;
  document.getElementById('backCardioPrograms').onclick=renderCardio;
  document.querySelectorAll('[data-mode]').forEach(x=>x.onclick=()=>{state.mode=x.dataset.mode;save();renderCardioProgram(p.id)});
  document.querySelectorAll('[data-cardio]').forEach(x=>x.onclick=()=>{const k=scopedKey(p.id,'c-'+x.dataset.cardio);state.done[k]=!state.done[k];save();haptic(12);renderCardioProgram(p.id)}); bindInteractionFeedback();
}
/* REST TIMER ------------------------------------------------------------- */
function restSeconds(text){
  if(!text)return 0;
  const m=String(text).toLowerCase().match(/(\d+)(?:\s*[–-]\s*\d+)?\s*(min|sec)/);
  if(!m)return 0;
  return m[2]==='min'?Number(m[1])*60:Number(m[1]);
}
let restCtx=null,restTick=null,restHide=null;
function restAudio(){
  try{
    if(!restCtx){const AC=window.AudioContext||window.webkitAudioContext;if(!AC)return null;restCtx=new AC()}
    if(restCtx.state==='suspended')restCtx.resume();
    return restCtx;
  }catch(e){return null}
}
function restBeep(count){
  const ctx=restAudio();if(!ctx)return;
  try{
    for(let i=0;i<count;i++){
      const t=ctx.currentTime+i*0.34;
      const osc=ctx.createOscillator(),gain=ctx.createGain();
      osc.type='sine';osc.frequency.value=i%2?880:1046;
      gain.gain.setValueAtTime(0.0001,t);
      gain.gain.exponentialRampToValueAtTime(0.28,t+0.02);
      gain.gain.exponentialRampToValueAtTime(0.0001,t+0.26);
      osc.connect(gain).connect(ctx.destination);osc.start(t);osc.stop(t+0.3);
    }
  }catch(e){}
}
function fmtRest(s){const m=Math.floor(s/60),r=Math.floor(s%60);return m+':'+String(r).padStart(2,'0')}
function restBarEl(){
  let bar=document.getElementById('restBar');
  if(bar)return bar;
  bar=document.createElement('div');
  bar.id='restBar';bar.className='rest-bar';bar.setAttribute('role','status');bar.setAttribute('aria-live','polite');
  bar.innerHTML='<div class="rest-bar-copy"><span class="rest-bar-kicker">REST</span><strong class="rest-bar-time">0:00</strong></div><div class="rest-bar-track"><span></span></div><button class="rest-bar-stop" type="button">STOP</button>';
  document.body.appendChild(bar);
  bar.querySelector('.rest-bar-stop').addEventListener('click',stopRest);
  bar.addEventListener('click',e=>{if(e.target.closest('.rest-bar-stop'))return;stopRest()});
  return bar;
}
function stopRest(){
  clearInterval(restTick);clearTimeout(restHide);restTick=null;
  const bar=document.getElementById('restBar');
  if(bar){bar.classList.remove('show','done');bar.classList.remove('show');}
}
function startRest(seconds){
  if(!seconds)return;
  const bar=restBarEl();
  clearInterval(restTick);clearTimeout(restHide);
  bar.classList.remove('done');
  bar.classList.add('show');
  let left=Math.round(seconds),total=Math.round(seconds);
  const timeEl=bar.querySelector('.rest-bar-time'),track=bar.querySelector('.rest-bar-track span');
  const paint=()=>{timeEl.textContent=fmtRest(Math.max(0,left));track.style.width=(100*Math.max(0,left)/total)+'%'};
  paint();haptic(10);
  if(restCtx===null){const ctx=restAudio();if(ctx&&ctx.state==='suspended')ctx.resume();}
  clearInterval(restTick);
  restTick=setInterval(()=>{
    left-=1;paint();
    if(left<=0){
      clearInterval(restTick);restTick=null;
      bar.classList.add('done');
      bar.querySelector('.rest-bar-kicker').textContent='REST DONE';
      timeEl.textContent='0:00';track.style.width='0%';
      haptic([20,60,20,60,20]);restBeep(3);
      restHide=setTimeout(()=>{bar.classList.remove('show','done');bar.querySelector('.rest-bar-kicker').textContent='REST';},6000);
    }
  },1000);
}


function renderDiet(){
  currentView='diet'; document.body.classList.remove('home-mode');
  const D=window.KIKZ_DIET;
  let secNo=0;
  const sec=(n,label)=>`<div class="section-title diet-sec"><i style="background:#2f7d4f">${++secNo}</i>${label}</div>`;
  screen.innerHTML=`<section class="diet">
    <div class="kicker diet-kicker">NUTRITION SYSTEM</div>
    <h1 class="home-title diet-title">Diet</h1>
    <p class="home-sub diet-sub">${D.sub}</p>
    <div class="diet-hero"><div class="diet-goal"><strong>FAT LOSS</strong><span>${D.rate}</span></div></div>
    ${D.stats&&D.stats.length?sec(1,'YOUR INBODY NUMBERS')+`<div class="diet-card"><div class="diet-stats">${D.stats.map(x=>`<div class="diet-stat"><span>${x.k}</span><strong>${x.v}</strong></div>`).join('')}</div></div>`:''}
    ${sec(2,'DAILY TARGET')}
    <div class="diet-card"><div class="diet-targets">${D.targets.map(t=>`<div class="diet-target"><div><strong>${t.k}</strong><span>${t.v}</span></div><small>${t.note}</small></div>`).join('')}</div></div>
    ${sec(3,'A FULL DAY OF EGYPTIAN FOOD')}
    <div class="diet-card"><div class="diet-meals">${D.meals.map(m=>`<div class="diet-meal"><div class="diet-meal-head"><strong>${m.name}</strong><span>${m.time}</span></div><div class="diet-opts">${m.options.map((o,oi)=>`<div class="diet-opt"><div class="diet-opt-head"><b class="diet-opt-num">${oi+1}</b><strong>${o.t}</strong><span>${o.kcal}</span></div><ul>${o.items.map(i=>`<li>${i}</li>`).join('')}</ul>${o.recipe?`<details class="diet-recipe"><summary>Recipe</summary><div class="diet-recipe-body"><div class="diet-recipe-label">Ingredients</div><ul>${o.recipe.ing.map(x=>`<li>${x}</li>`).join('')}</ul><div class="diet-recipe-label">Method</div><ol>${o.recipe.steps.map(x=>`<li>${x}</li>`).join('')}</ol></div></details>`:''}</div>`).join('')}</div></div>`).join('')}</div>
      <div class="diet-total">3 options per meal, same calories. Pick one.</div></div>
    ${sec(4,'EASY SWAPS')}
    <div class="diet-card"><div class="diet-swaps">${D.swaps.map(x=>`<div class="diet-swap"><span>${x.from}</span><b>→</b><strong>${x.to}</strong></div>`).join('')}</div></div>
    ${sec(5,'FIXED RULES')}
    <div class="diet-card"><ul class="diet-rules">${D.rules.map(r=>`<li>${r}</li>`).join('')}</ul></div>
    <div class="diet-note">${D.notes.map(n=>`<p>${n}</p>`).join('')}</div>
  </section>`;
  syncHomeBtn();
  bindInteractionFeedback();
}

function setupEdgeSwipe(){
  let startX=0,startY=0,tracking=false,claimed=false;
  const reset=()=>{
    screen.style.transition='transform 220ms cubic-bezier(.22,.8,.25,1)';
    screen.style.transform='translate3d(0,0,0)';
    setTimeout(()=>{screen.style.transition='';},230);
  };
  // Capture the gesture from the document so it also works when the swipe
  // starts over a card or near the lower-left corner.
  document.addEventListener('touchstart',e=>{
    if(!e.touches.length||currentView==='home')return;
    const t=e.touches[0];
    tracking=t.clientX<=72;claimed=false;
    if(tracking){startX=t.clientX;startY=t.clientY;screen.style.transition='';}
  },{passive:true});
  document.addEventListener('touchmove',e=>{
    if(!tracking||!e.touches.length)return;
    const t=e.touches[0],dx=t.clientX-startX,dy=t.clientY-startY;
    if(dx>8&&Math.abs(dy)<Math.max(48,dx*.85)){
      claimed=true;
      if(e.cancelable)e.preventDefault();
      screen.style.transform=`translate3d(${Math.min(dx*.28,48)}px,0,0)`;
    }else if(Math.abs(dy)>Math.abs(dx)*1.15){
      tracking=false;
      reset();
    }
  },{passive:false});
  document.addEventListener('touchend',e=>{
    if(!tracking||!e.changedTouches.length)return;
    const t=e.changedTouches[0],dx=t.clientX-startX,dy=Math.abs(t.clientY-startY);
    tracking=false;
    if(claimed&&dx>48&&dy<115){
      screen.style.transition='transform 170ms cubic-bezier(.2,.75,.25,1)';
      screen.style.transform='translate3d(42px,0,0)';
      setTimeout(()=>{
        screen.style.transition='';
        screen.style.transform='translate3d(0,0,0)';
        haptic(10);
        if(currentView==='day'||currentView==='program')renderWorkoutHome();
        else if(currentView==='cardio-program')home();
        else if(currentView==='workout'||currentView==='cardio')home();
      },145);
    }else reset();
  },{passive:true});
  document.addEventListener('touchcancel',()=>{tracking=false;reset();},{passive:true});
}
function setNav(active){
  document.querySelectorAll('.bottom-nav button').forEach(b=>b.classList.toggle('active',
    (active==='cardio'&&b.id==='cardioNav') || (active!=='cardio'&&b.id==='workoutNav')
  ));
}
const homeButton=document.getElementById('homeBtn');
homeButton.type='button';
homeButton.classList.add('home-btn--2');
function syncHomeBtn(){
  const atHome=document.body.classList.contains('home-mode');
  homeButton.classList.toggle('is-home',atHome);
  homeButton.setAttribute('aria-label',atHome?'You are on the home screen':'Go to home screen');
  homeButton.disabled=atHome;
}
homeButton.addEventListener('click',e=>{e.preventDefault();e.stopPropagation();if(document.body.classList.contains('home-mode'))return;home();});

const BUILD='v57';
const BUILD_KEY='kikz-build';
function paintBuildTag(){const el=document.getElementById('buildTag');if(el){el.textContent=BUILD;el.setAttribute('title','Build '+BUILD);}}
paintBuildTag();
function buildToast(msg){
  let t=document.getElementById('buildToast');
  if(!t){t=document.createElement('div');t.id='buildToast';t.className='build-toast';document.body.appendChild(t);}
  t.textContent=msg;requestAnimationFrame(()=>t.classList.add('show'));
  clearTimeout(buildToast._t);
  buildToast._t=setTimeout(()=>{t.classList.remove('show');},3400);
}
function announceBuild(){
  try{
    const prev=localStorage.getItem(BUILD_KEY);localStorage.setItem(BUILD_KEY,BUILD);
    if(prev&&prev!==BUILD)buildToast('Updated to '+BUILD);
    else if(!prev)buildToast('Version '+BUILD);
  }catch(e){}
}
async function updateAndReload(){
  const button=document.getElementById('reloadBtn');
  if(button){button.disabled=true;button.setAttribute('aria-busy','true');button.textContent='…';}
  buildToast('Checking for the latest version...');
  let cleared=false;
  try{
    if('serviceWorker' in navigator){
      const regs=await navigator.serviceWorker.getRegistrations();
      for(const reg of regs){try{await reg.update();}catch(e){} try{await reg.unregister();cleared=true;}catch(e){}}
    }
  }catch(e){}
  try{
    if(window.caches){const keys=await caches.keys();await Promise.all(keys.map(k=>caches.delete(k)));if(keys.length)cleared=true;}
  }catch(e){}
  try{
    const bust=['./index.html','./app.js?v=52','./styles.css?v=52','./data.js?v=52','./manifest.webmanifest?v=52','./m2art1.js','./m2art2.js'];
    await Promise.all(bust.map(u=>fetch(u,{cache:'reload'}).catch(()=>null)));
  }catch(e){}
  const url=new URL(location.href);
  url.searchParams.set('build',BUILD.replace('v',''));
  url.searchParams.set('t',Date.now().toString(36));
  location.replace(url.toString());
}
document.getElementById('reloadBtn').onclick=updateAndReload;
function resetProgress(){
  if(confirm('Reset all workout and cardio checkmarks?')){
    state={day:1,done:{},mode:state.mode,completedDays:{},activeWorkoutProgram:state.activeWorkoutProgram,activeCardioProgram:state.activeCardioProgram,programStateVersion:2};save();renderWorkoutHome();
  }
}
setupEdgeSwipe();
const __origHome=home;
home=function(v){__origHome(v);syncHomeBtn()};
const __origRenderWorkoutHome=renderWorkoutHome;
renderWorkoutHome=function(){__origRenderWorkoutHome();syncHomeBtn()};
const __origRenderProgram=renderProgram;
renderProgram=function(id){__origRenderProgram(id);syncHomeBtn()};
const __origRenderDay=renderDay;
renderDay=function(id){__origRenderDay(id);syncHomeBtn()};
const __origRenderCardio=renderCardio;
renderCardio=function(){__origRenderCardio();syncHomeBtn()};
const __origRenderCardioProgram=renderCardioProgram;
renderCardioProgram=function(id){__origRenderCardioProgram(id);syncHomeBtn()};
home();
announceBuild();
if('serviceWorker'in navigator){
  const checkSW=()=>navigator.serviceWorker.register('sw.js').then(reg=>reg.update().catch(()=>{})).catch(()=>{});
  checkSW();
  document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='visible')checkSW();});
  window.addEventListener('online',checkSW);
  let swReloading=false;
  navigator.serviceWorker.addEventListener('controllerchange',()=>{
    if(swReloading)return;
    try{if(sessionStorage.getItem('kikz-sw-reload')==='1'){sessionStorage.removeItem('kikz-sw-reload');return;}}catch(e){}
    swReloading=true;
    try{sessionStorage.setItem('kikz-sw-reload','1');}catch(e){}
    location.reload();
  });
}

/* ---------- language layer ---------- */
let LANG=(()=>{try{return localStorage.getItem('kikz-lang')==='ar'?'ar':'en'}catch(e){return 'en'}})();
const AR_UI=(window.KIKZ_LANG&&window.KIKZ_LANG.ui&&window.KIKZ_LANG.ui.ar)||{};
const AR_TERMS=(window.KIKZ_LANG&&window.KIKZ_LANG.terms)||{};
/* v56: composed-string dictionary (kept in app.js so a single file carries the fix) */
Object.assign(KIKZ_LANG.ui.ar, {
  "ACTIVE": "الحالي", "NEW": "جديد", "DONE": "مكتمل", "COMPLETE": "مكتمل",
  "MONTH 01": "الشهر الأول", "MONTH 02": "الشهر التاني",
  "PADEL / HARD SESSION TODAY?": "بادل / جلسة شدة النهارده؟",
  "If yes, skip Intervals and use Recovery or nothing.": "لو أيوه، سيب الإنترفالز واستخدم الريكفري أو مفيش.",
  "YES": "أيوه", "NO": "لأ", "START": "ابدأ", "OPEN PROGRAM": "افتح البرنامج",
  "All days": "كل الأيام", "NEXT UP": "الجاي", "UP NEXT": "الجاي", "TODAY": "النهارده",
  "RECOVERY": "ريكفري", "Recovery": "ريكفري", "Intervals": "إنترفالز",
  "MONTH 01 — PADEL PERFORMANCE": "الشهر الأول — بادل بيرفورمانس",
  "MONTH 02 — PADEL PERFORMANCE": "الشهر التاني — بادل بيرفورمانس",
  "MONTH 01 - PADEL PERFORMANCE": "الشهر الأول — بادل بيرفورمانس",
  "MONTH 02 - PADEL PERFORMANCE": "الشهر التاني — بادل بيرفورمانس"
});
function arTerm(s){
  if(!s)return s;
  if(AR_UI[s])return AR_UI[s];
  if(AR_TERMS[s])return AR_TERMS[s];
  let out=s;
  out=out.replace(/\bRIR\b/,AR_UI['RIR']||'RIR').replace(/\bREST\b/,AR_UI['REST']||'REST');
  out=out.replace(/\bMIN\b/,AR_UI['MIN']||'MIN').replace(/\bEXERCISES\b/,AR_UI['EXERCISES']||'EXERCISES');
  out=out.replace(/\bVIDEOS\b/,AR_UI['VIDEOS']||'VIDEOS').replace(/\bcomplete\b/,AR_UI['complete']||'complete');
  out=out.replace(/\bDAY\b/,AR_UI['DAY']||'DAY');
  const rest=out.match(/^REST\s+(.+)$/);
  if(rest){const r1=rest[1];const dur=AR_TERMS[r1]||(r1.match(/^(\d+)\s*s$/)||[])[1]&&((r1.match(/^(\d+)\s*s$/)||[])[1].replace(/[0-9]/g,d=>'٠١٢٣٤٥٦٧٨٩'[+d])+' ث')||r1;return (AR_UI['REST']||'REST')+' '+dur;}
  const min=out.match(/^(\d+)\s*MIN$/);
  if(min){return min[1]+' '+(AR_UI['MIN']||'MIN');}
  const arNum=n=>String(n).replace(/[0-9]/g,d=>'٠١٢٣٤٥٦٧٨٩'[+d]);
  const mDays=out.match(/^(\d+)\s*DAYS\s*\/\s*WEEK$/);
  if(mDays){return arNum(mDays[1])+' أيام / أسبوع';}
  const mTd=out.match(/^(\d+)\s*TRAINING DAYS\s*[•·]\s*(.+)$/);
  if(mTd){const st=AR_UI[mTd[2]]||AR_TERMS[mTd[2]]||mTd[2];return arNum(mTd[1])+' أيام تمرين • '+st;}
  const mMonth=out.match(/^MONTH\s*(\d+)\s*[—–-]\s*(.+)$/);
  if(mMonth){const t=AR_TERMS[mMonth[2]]||AR_UI[mMonth[2]]||mMonth[2];return 'الشهر '+arNum(mMonth[1])+' — '+t;}
  const mDay=out.match(/^(يوم)\s*(\d+)\s*[—–-]\s*(.+)$/);
  if(mDay){const t=AR_UI[mDay[3]]||AR_TERMS[mDay[3]]||mDay[3];return mDay[1]+' '+arNum(mDay[2])+' — '+t;}
  if(out.indexOf(' — ')>0){const parts=out.split(' — ');const tr=parts.map(p=>AR_UI[p]||AR_TERMS[p]||p);if(tr.join(' — ')!==out)return tr.join(' — ');}
  const mArrow=out.match(/^(.*?)\s*([→←›‹])$/);
  if(mArrow){const inner=AR_UI[mArrow[1]]||AR_TERMS[mArrow[1]];if(inner){return inner+' '+mArrow[2];}}
  const mLead=out.match(/^([→←›‹])\s*(.+)$/);
  if(mLead){const inner=AR_UI[mLead[2]]||AR_TERMS[mLead[2]];if(inner){return mLead[1]+' '+inner;}}
  const mSecs=out.match(/^(\d+)\s*s$/);
  if(mSecs){return arNum(mSecs[1])+' ث';}
  return out;
}
function localizeTextNode(n){
  if(LANG!=='ar')return;
  const raw=n.nodeValue,key=raw.trim(); if(!key)return;
  const hit=arTerm(key);
  if(hit&&hit!==key)n.nodeValue=raw.replace(key,hit);
}
function localizeAttrs(el){
  if(LANG!=='ar'||!el.getAttribute)return;
  ['aria-label','title','placeholder','alt'].forEach(a=>{
    const v=el.getAttribute(a); if(!v)return;
    const hit=arTerm(v); if(hit&&hit!==v)el.setAttribute(a,hit);
  });
}
function localizeTree(root){
  if(LANG!=='ar'||!root)return;
  if(root.nodeType===3){localizeTextNode(root);return;}
  if(root.nodeType!==1)return;
  localizeAttrs(root);
  const w=document.createTreeWalker(root,NodeFilter.SHOW_TEXT|NodeFilter.SHOW_ELEMENT);
  let n; while((n=w.nextNode())){ if(n.nodeType===3)localizeTextNode(n); else localizeAttrs(n); }
}
function applyLang(){
  document.documentElement.lang=LANG==='ar'?'ar':'en';
  document.documentElement.dir=LANG==='ar'?'rtl':'ltr';
  const b=document.getElementById('langBtn');
  if(b){b.textContent=LANG==='ar'?'EN':'\u0639';b.setAttribute('aria-label',LANG==='ar'?'Switch to English':'\u0627\u0644\u062a\u0628\u062f\u064a\u0644 \u0644\u0644\u0639\u0631\u0628\u064a\u0629');}
  try{localStorage.setItem('kikz-lang',LANG);}catch(e){}
}
function rerenderCurrent(){
  try{
    if(currentView==='diet')renderDiet();
    else if(currentView==='day')renderDay(state.day);
    else if(currentView==='program')renderProgram(state.activeWorkoutProgram);
    else if(currentView==='cardio')renderCardio();
    else if(currentView==='cardio-program')renderCardioProgram(state.activeCardioProgram);
    else if(currentView==='home')home();
    else renderWorkoutHome();
  }catch(e){home();}
  localizeTree(screen);
}
document.getElementById('langBtn')?.addEventListener('click',()=>{
  LANG=LANG==='ar'?'en':'ar';
  applyLang();
  rerenderCurrent();
  localizeTree(screen);
});
new MutationObserver(muts=>{
  if(LANG!=='ar')return;
  muts.forEach(m=>m.addedNodes.forEach(n=>localizeTree(n)));
}).observe(screen,{childList:true,subtree:true});
applyLang();
localizeTree(screen);
