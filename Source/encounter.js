// Deterministic single-target exchange. Keep incoming hits discrete to preserve
// the effects of armour, shield overflow, regeneration caps and lethal blows.
function exchange(build, stats, scenario) {
  const {life,es,mana,armour,res}=stats;
  const {hp,hit,kind,interval,window,rotation}=scenario;
  const v=stats.main,bo=stats.g?.[BO],ex=stats.g?.[EX];
  const actions=v?.name===BO?1:v?.rate>0?Math.min(100,v.uses||(v.hit>0?v.rate/v.hit:1)):0;
  const diff=key=>stats.cycle&&v?.rate>0?(ex[key]+bo[key]*bo.seconds*build.enc.steps)/stats.duration-v[key]*actions:0;
  const [outcome,t,landed,lifePerSec,manaPerSec,step,period,cycle,n]=vector(9,core.fight(life,es,mana,armour,res[kind-1]||0,hp,hit,kind,interval,window,rotation,
   stats.duration||0,stats.cycle||0,v?.rate||0,v?.uses||0,v?.hit||0,build.enc.cast/100,stats.balance,stats.mbal,diff('lifeCost'),diff('manaCost')));
  const states=['Ready','Life drained','Out of mana','Hit taken','Hit dealt','Time limit','Defeated','Target down'];
  const data=new Float64Array(core.memory.buffer,core.frames(),n),trace=[];
  for(let i=0;i<n;i+=10)trace.push({t:data[i],h:data[i+1],e:data[i+2],m:data[i+3],enemy:data[i+4],event:states[data[i+5]],hits:data[i+6],casts:data[i+7],loss:data[i+8],impact:data[i+9]});
  return {result:states[outcome],t,trace,landed,lifePerSec,manaPerSec,step,period,useCycle:!!cycle};
}

function openReplay(preview=scenario(B)){
 const build={...B,scenario:preview,rotation:true},projection=evaluate(build);
 const motion=matchMedia('(prefers-reduced-motion: reduce)').matches;
 const types=['Physical','Fire','Cold','Lightning','Chaos'];
 const last={kind:types.indexOf(preview.kind),hp:preview.hp,hit:preview.impact,interval:+(1/preview.attackRate).toFixed(6),window:B.fightLength??20,rotation:B.rotation!==false};
 const controls=[['hp','Target life',200000,1,1e9],['hit','Raw enemy hit',1400,1,1e7],['interval','Seconds per hit',1.5,.01,100],['window','Fight length (s)',20,1,120]];
 dialog('Encounter replay',
 '<div id="arena"><div class="matchup"><span>'+h(B.name)+'</span><span>Target</span></div>'+
 '<div id="orbits"><svg viewBox="0 0 600 150" role="img" aria-label="Damage exchanged over time">'+
 '<defs><radialGradient id="orbGlow"><stop stop-color="#ffedd9"/><stop offset=".28" stop-color="#ff757a"/><stop offset="1" stop-color="#c9224f" stop-opacity="0"/></radialGradient><radialGradient id="coldGlow"><stop stop-color="#ffeacf"/><stop offset=".3" stop-color="#a2dcff"/><stop offset="1" stop-color="#467ddd" stop-opacity="0"/></radialGradient></defs>'+
 '<path d="M80 75H520" stroke="#6e5257" stroke-dasharray="2 7"/>'+
 [82,518].map((x,i)=>'<g transform="translate('+x+' 75)"><circle r="64" fill="url(#'+(i?'orbGlow':'coldGlow')+')" opacity=".6"/><circle r="52" fill="#100e19" stroke="#8b7056" stroke-width="1"/><circle id="hp'+i+'" r="47" fill="none" stroke="'+(i?'#e2b16e':'#f26878')+'" stroke-width="6" transform="rotate(-90)" pathLength="100"/><circle id="burst'+i+'" r="62" stroke="#ffcc99" fill="none" opacity="0"/><path d="'+(i?'M0 -32L22 -8L16 15L0 32L-16 15L-22 -8Z M-22 -8L0 4L22 -8 M0 -32V32':'M0 -30L24 -19V0Q23 17 0 31Q-23 17 -24 0V-19Z M0 -15L9 0L0 15L-9 0Z')+'" stroke="#f3c998" fill="'+(i?'#702e32':'#213e59')+'" stroke-width="2"/></g>').join('')+
 '<circle id="wardRing" r="56" cx="82" cy="75" stroke="#89c9ff" stroke-width="5" pathLength="100" transform="rotate(-90 82 75)" fill="none"/>'+
 [0,1].map(i=>'<g id="bolt'+i+'"><circle r="30" fill="url(#'+(i?'orbGlow':'coldGlow')+')"/><circle r="4" fill="#fff9e7"/></g>').join('')+
 '</svg><strong id="phase"></strong></div><div class="between" id="battleTotals"></div><input type="range" min="0" max="1000" value="0" id="scrub" aria-label="Replay position"><div class="between gap"><div class="wrap"><button id="playTime" class="red">Play</button><button id="resetTime">Restart</button></div><b id="elapsed"></b></div></div>'+
 '<div class="form gap"><label>Attack pattern<select id="pattern">'+opts([['direct',A.main?.name||'No attack'],...(projection.cycle&&projection.duration?[['pair','Exsanguinate + Bonestorm']]:[])],last.rotation?'pair':'direct')+'</select></label><label>Incoming damage<select id="hitKind">'+opts(types.map((n,i)=>[i,n]),last.kind||0)+'</select></label>'+
 controls.map(([key,title,value,min,max])=>'<label>'+title+'<input id="battle_'+key+'" type="number" min="'+min+'" max="'+max+'" step="any" value="'+(Number.isFinite(last[key])?last[key]:value)+'"></label>').join('')+'</div><div id="prediction" class="gap"></div>'+
 '<details><summary>How this estimate works</summary><p>Starts with full life, energy shield and mana. Every incoming hit lands. The target attacks first on a tie. Armour is evaluated for each physical hit, resistance is capped at 75%, and chaos consumes twice the shield. No evasion, block, shield recharge, flasks, recoup or manual dodges.</p><p>Each finished action deals its average hit or one complete paired rotation. The encounter’s cast duty spreads actions over time. Costs and recovery are averaged continuously using your build’s recovery assumptions. The projection ends if life or mana runs out. A real fight can vary with crits, movement, delayed hits and access to recovery.</p></details>',
 btn('Save scenario','keepScenario','check','red'));
 let sim,scenario,elapsed=0,frame=0,stamp=0,playing=false;
 function pause(){playing=false;cancelAnimationFrame(frame);if($('playTime'))$('playTime').textContent='Play'}
 $d.addEventListener('close',pause,{once:true});
 function draw(){
   let i=0,hi=sim.trace.length;while(i+1<hi){const mid=(i+hi)>>1;if(sim.trace[mid].t<=elapsed+1e-7)i=mid;else hi=mid}
   const p=sim.trace[i],dt=elapsed-p.t,hp=clamp(p.h+dt*sim.lifePerSec,0,A.life),mp=clamp(p.m+dt*sim.manaPerSec,0,A.mana);
   for(let [id,pct] of [['hp0',hp/A.life],['wardRing',A.es?p.e/A.es:0],['hp1',p.enemy/scenario.hp]])$(id).setAttribute('stroke-dasharray',(100*pct)+' 100');
   for(let j=0;j<2;j++){
     const period=j?scenario.interval:sim.period,travel=Math.min(.42,period*.88),until=(j?p.hits+1:p.casts+1)*period-elapsed;
     const u=clamp(1-until/travel,0,1),x=j?518-436*u:82+436*u;
     $('bolt'+j).setAttribute('transform','translate('+x+' '+(75+(j?28:-28)*Math.sin(u*Math.PI))+')');
     $('bolt'+j).setAttribute('opacity',motion||u===0||elapsed>=sim.t?0:1);
     let since=elapsed-(j?p.hits:p.casts)*period;
     $('burst'+(1-j)).setAttribute('opacity',motion||!(j?p.hits:p.casts)?0:clamp(1-since/.23,0,1));
   }
   $('phase').textContent=elapsed>=sim.t?sim.result:elapsed===0?'Ready':fmt(scenario.hp-p.enemy)+' dealt';
   $('battleTotals').innerHTML='<div><b>'+fmt(hp)+' life</b><small>'+fmt(p.e)+' ES · '+fmt(mp)+' mana</small></div><div><b>'+fmt(p.enemy)+' life</b><small>'+p.casts+' actions completed</small></div>';
   $('scrub').value=1000*elapsed/(sim.t||1);$('elapsed').textContent=fmt(elapsed,2)+' / '+fmt(sim.t,2)+' s';
 }
 function tick(now){
   if(!playing||!$d.open||!$('phase'))return;
   elapsed=clamp(elapsed+(now-stamp)/1000,0,sim.t);stamp=now;draw();
   if(elapsed>=sim.t)pause();else frame=requestAnimationFrame(tick);
 }
 function refresh(){
   pause();const valid=controls.every(([k])=>$('battle_'+k).value!==''&&$('battle_'+k).checkValidity());
   $('playTime').disabled=$d.querySelector('[data-do="keepScenario"]').disabled=$('scrub').disabled=$('resetTime').disabled=!valid;
   if(!valid){$('prediction').innerHTML=note('Enter a value within the limits for each highlighted field.',true);return}
   scenario={kind:+$('hitKind').value,rotation:$('pattern').value==='pair',...Object.fromEntries(controls.map(([k])=>[k,+$('battle_'+k).value]))};
   let v=evaluate({...build,rotation:scenario.rotation});sim=exchange(B,v,scenario);elapsed=0;draw();
   const end=sim.trace.at(-1);
   $('prediction').innerHTML=block(sim.result+' · '+fmt(sim.t,2)+' s','activity',row('Damage dealt',fmt(scenario.hp-end.enemy))+row('Damage per incoming hit',fmt(sim.landed,1))+row('Hits taken',end.hits)+row('Casting uptime',B.enc.cast+'%')+row('Life / mana net per second',sign(sim.lifePerSec)+' / '+sign(sim.manaPerSec)));
 }
 $d.querySelectorAll('.form input,.form select').forEach(x=>x.oninput=refresh);
 $('scrub').oninput=e=>{pause();elapsed=sim.t*(+e.target.value)/1000;draw()};
 $('resetTime').onclick=()=>{pause();elapsed=0;draw()};
 $('playTime').onclick=()=>{if(playing)return pause();if(elapsed>=sim.t)elapsed=0;playing=true;stamp=performance.now();$('playTime').textContent='Pause';frame=requestAnimationFrame(tick)};
 $d.querySelector('[data-do="keepScenario"]').onclick=()=>{pause();commit(b=>{b.scenario={...preview,kind:types[scenario.kind],hp:scenario.hp,impact:scenario.hit,attackRate:1/scenario.interval};b.fightLength=scenario.window;b.rotation=scenario.rotation},'Encounter saved with this build.')};
 refresh();
}
