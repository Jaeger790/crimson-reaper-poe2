// Keep comparison inputs isolated from the saved character and the fitting room.
function pickupSlot(raw,slot){
 const type=raw.match(/^Item Class:\s*([^\r\n]+)/im)?.[1]||'';
 return screenHtml('slot',type,slot)
}
function pickupBuild(base,k,item){
 const b=clone(base),old=b.gear['Off hand'];
 b.gear[k]=clone(item);
 if(k==='Main hand'&&incompatible(item,old))delete b.gear['Off hand'];
 return b
}
function keepSwap(b,k,item){
 const after=pickupBuild(b,k,item);
 for(const slot of Object.keys(b.gear)){
  const original=b.gear[slot];
  if(!same(original,after.gear[slot])&&!b.stash.some(x=>x.slot===slot&&same(x.item,original)))b.stash.push({slot,item:original});
 }
 b.gear=after.gear
}
function impactSummary(s,c=A,sc=scenario(B),caution=''){
 const [verdict,d,dp,e,ep]=vector(5,core.compare(c.dps,s.dps,c.ehp,s.ehp));
 const changed=c.main?.name!==s.main?.name||!!c.cycle!==!!s.cycle;
 const issues=s.warnings.filter(q=>q.sev===2||q.msg.includes('requires a '));
 const message=changed?'Damage source changed from '+(c.cycle?'Blood rotation':c.main?.name||'none')+' to '+(s.cycle?'Blood rotation':s.main?.name||'none')+'.':issues[0]?.msg||caution;
 function card(icon,label,before,after,delta,percent,sub){
  const digits=Math.abs(delta)<1&&delta?2:0;
  const shown=+(after.toFixed(digits))-(+before.toFixed(digits));
  const pc=percent&&Math.abs(percent)<.1?'<0.1%':fmt(Math.abs(percent),1)+'%';
  return screenHtml('change',Math.sign(delta),ico(icon),h(label),before>0?h(pc):sign(delta,digits),fmt(before,digits),fmt(after,digits),delta?sign(shown,digits):'',h(sub))
 }
 return screenHtml('outcome',verdict,h(message),
 card('swords','Damage',c.dps,s.dps,d,dp,(s.cycle?'Blood rotation':s.main?.name||'No skill')+' · DPS'),
 card('shield-check','Survivability',c.ehp,s.ehp,e,ep,'Effective HP · '+fmt(sc.impact)+' '+sc.kind.toLowerCase()+' hit'))
}
function swapStats(s,c=A){
 return '<details><summary>Stat changes and checks</summary><div class="statgrid stathead"><span>Stat</span><span>Equipped</span><span>Preview</span><span>Change</span></div>'+
 resultRows(c,s,['life','es','physicalMax','elementalMax','chaosMax','fire','ice','light','chaos','armour','evasion','block','balance','mbal','free','move','str','dex','int'])+smallWarn(s)+
 '<small>Effective HP averages repeated hits and avoidance under the chosen conditions. It excludes recovery. Max hit shows what you can take in one blow. Resistances here are uncapped.</small></details>'
}
// Each card is a separate hypothetical replacement on the same build.
// Only an explicit equip or stash action crosses the save boundary.
const gradeNames={'3':['A+','Major upgrade'],'2':['A','Strong upgrade'],'1':['B','Upgrade'],'0':['C','Sidegrade'],'-1':['D','Downgrade'],'-2':['F','Major downgrade']};
const duoKeys=['dps','life','ehp','es','fire','ice','light','chaos','flatFire','atkFire','flameDmg','armour','evasion','block','mana','free','str','dex','int','move','crit','balance','mbal'];
const duoLabels={flatFire:'Fire to spells (avg)',atkFire:'Fire to attacks (avg)',flameDmg:'Fire damage increase',dps:'DPS',life:'Life',ehp:'Effective HP',es:'Energy shield',fire:'Fire res',ice:'Cold res',light:'Lightning res',chaos:'Chaos res',free:'Free spirit',move:'Move speed',crit:'Crit chance',block:'Block',balance:'Life / s',mbal:'Mana / s'};
const resKeys=['fire','ice','light','chaos'];
const unitFor=k=>[...resKeys,'flameDmg','block','move','crit'].includes(k)?'%':'';
const prettySigned=(d,p=0)=>Math.abs(d)<.005?'0':(d>0?'+':'−')+fmt(Math.abs(d),p);
function gearGrade(a,b,kind,weight){
 const pairs=a.perType.flatMap((x,i)=>[x.ehp,b.perType[i].ehp]);
 const [tier,score,damage,defence]=vector(4,core.grade(a.dps,b.dps,...pairs,types.indexOf(kind),weight));
 const [letter,title]=gradeNames[tier];
 return {tier,letter,title,score,damage,defence}
}
function duelStat(k,a,b){
 const av=a[k]??a.a[k],bv=b[k]??b.a[k];
 const precision=['crit','balance','mbal','block','atkFire','flatFire'].includes(k)||Math.abs(av-bv)<1?2:0;
 const from=+av.toFixed(precision),to=+bv.toFixed(precision),d=to-from,unit=unitFor(k);
 const applied=Math.min(75,to)-Math.min(75,from);
 const capped=resKeys.includes(k)&&d!==0&&Math.abs(d-applied)>.0001;
 const over=capped&&!applied;
 return {k,from,to,d,label:duoLabels[k]||labels[k],amount:prettySigned(d,precision)+unit,
  tone:over||Math.abs(d)<.005?'dim':d>0?'good':'bad',
  line:fmt(from,precision)+unit+' → '+fmt(to,precision)+unit+(over?' · capped':capped?' · '+prettySigned(applied,2)+'% effective':'')}
}
function compareOutput(a,b,kind,weight,concerns=[],partial=false,blocked=false){
 const grade=gearGrade(a,b,kind,weight);
 const stats=duoKeys.map(k=>duelStat(k,a,b));
 const active=stats.filter((x,i)=>i<3||Math.abs(x.d)>=.005);
 const mark=blocked?'!':grade.letter;
 const tone=blocked||!grade.tier?'gold':grade.tier>0?'good':'bad';
 let title=blocked?'Check requirements':grade.title;
 const changed=a.main?.name!==b.main?.name||!!a.cycle!==!!b.cycle;
 const primary=x=>x.cycle?'Blood rotation':x.main?.name||'No damage skill';
 if(changed)concerns.unshift('Skill changed from '+primary(a)+' to '+primary(b)+'.');
 const hint=grade.damage*grade.defence<0?' · '+(grade.damage>0?'More damage, less defence':'Less damage, more defence'):'';
 const heading='<div class="gradeBanner '+tone+'"><div class="gradeSeal">'+mark+'</div><div><small>ITEM B VS A'+(partial?' · PARTIAL ESTIMATE':'')+'</small><strong>'+title+'</strong></div><div class="gradeContext">'+h(primary(b))+' · '+h(kind)+' hit'+hint+'<small>Damage '+Math.round(weight*100)+'% &nbsp; · &nbsp; Defence '+Math.round((1-weight)*100)+'%</small></div></div>';
 const rows=active.map(({k,amount,tone,label,line})=>'<div class="deltaCell '+tone+'" data-stat="'+k+'"><div><b>'+amount+'</b> '+label+'</div><small>'+line+'</small></div>').join('');
 const changes='<div class="duelChanges">'+rows+'</div>';
 const warning=concerns.length?'<div class="duelNotice">'+ico('triangle-alert')+'<div>'+concerns.map(h).join('<br>')+'</div></div>':'';
 const detail='<details><summary>How the grade works</summary><p>Both items replace the same slot on this build. The grade weighs projected DPS and effective HP. Half of defence comes from the selected damage type. Each other type counts for one eighth. Life, shield, armour, avoidance and resistances affect effective HP. Healing, temporary effects, utility and unscored lines do not affect the grade.</p><p>Resistance changes show uncapped percentage points. Above 75%, extra resistance gives no credit. Effective HP in the results uses the selected hit.</p><p>For each measure we divide B minus A by their average and multiply by 100. The weighted score is '+prettySigned(grade.score,2)+'. A+ starts at 10, A at 5, B at 0.05. C is within 0.05 of zero, D starts at −0.05 and F at −5.</p></details>';
 return heading+changes+warning+detail+
 '<details><summary>All character stats</summary><div class="tablewrap"><table><thead><tr><th>Stat</th><th>A</th><th>B</th><th>Change</th></tr></thead><tbody>'+
 stats.map(x=>'<tr><td>'+x.label+'</td><td>'+fmt(x.from,2)+unitFor(x.k)+'</td><td>'+fmt(x.to,2)+unitFor(x.k)+'</td><td class="'+x.tone+'">'+x.amount+'</td></tr>').join('')+'</tbody></table></div></details>'
}
function duelRead(text,slot){
 const raw=text.trim();
 if(!raw)throw Error('Paste an item or choose one below.');
 const type=pickupSlot(raw,slot);
 const item=parseGear(raw);
 if(!item.name)item.name=slots[type||slot][1];
 if((item.stats.weaponMin||0)>(item.stats.weaponMax||0))throw Error('Check the weapon damage range.');
 if(Object.values(item.stats).some(n=>!Number.isFinite(n)||Math.abs(n)>99999))throw Error('Check the item values.');
 return {source:'Pasted',type,item,text}
}
function duelItemCard(k){
 const where=k==='A'?'Baseline':'Challenger';
 return screenHtml('itemcard',k,where,btn('Clear','clear'+k,'x','subtle'),k==='A'?'Ctrl+V to replace equipped gear':'Ctrl+V to compare a new item',
 '<select id="sample'+k+'" aria-label="Choose item '+k+'"></select>',btn('Edit','custom'+k,'pencil'))
}
function itemFacts(state,slot){
 const {item,source,error}=state;
 const rarity=item?.raw?.match(/^Rarity:\s*(Rare|Unique|Magic|Normal)\s*$/im)?.[1]?.toLowerCase()||'normal';
 const name=item?.name|| (source==='Equipped'?'Empty slot':error?'Check item text':'Add an item');
 const [title,...base]=name.split(' · ');
 const icon=slots[state.type||slot][0];
 const meta=[source,rarity!=='normal'?rarity:'',base.join(' · ')||state.type||slot].filter(Boolean).join(' · ');
 let head='<div class="itemIdentity"><div class="slotArt">'+ico(icon,31)+'</div><div><strong>'+h(title)+'</strong><small>'+h(meta)+'</small></div></div>';
 if(error)return [rarity,head+'<p class="bad">'+h(error)+'</p>'];
 if(!item)return [rarity,head+'<p>'+(source==='Equipped'?'No item equipped in this slot.':'Paste an item or pick a sample below.')+'</p>'];
 const grant=(item.raw||'').match(/^Grants Skill:\s*Level (\d+) (Bone Blast|Reap|Exsanguinate)\s*$/im);
 const mods=Object.entries(item.stats).filter(([key,n])=>n&&key!=='two');
 const rolls=mods.map(([key,n])=>{
  const s=fields[key],req=/^r(Lvl|Int|Str|Dex)$/.test(key);
  return '<div class="rollLine"><span>'+h(s.replace(/ %$/,''))+'</span><b>'+(req?fmt(n):prettySigned(n,2))+(s.endsWith('%')?'%':'')+'</b></div>'
 }).join('');
 const lines=item.unread||[];
 return [rarity,head+'<div class="duelRolls">'+(grant?'<div class="rollLine granted"><span>'+h(grant[2])+'</span><b>Level '+h(grant[1])+'</b></div>':'')+rolls+'</div>'+
 (lines.length?'<details class="missed"><summary>'+lines.length+' unscored '+(lines.length===1?'line':'lines')+'</summary>'+lines.map(h).join('<br>')+'</details>':'')]
}
function comparePickup(initial='Body armour',pre=null){
 let slot=initial||'Body armour',choices=[];
 const ids=['A','B'],empty=()=>({source:'Empty',text:'',item:null}),equipped=()=>({source:'Equipped',item:clone(B.gear[slot]||null),type:slot,text:''});
 let cards={A:equipped(),B:pre?{source:'Stash',item:clone(pre),type:slot,text:''}:empty()};
 const control=k=>$d.querySelector('[data-do="'+k+'"]');
 dialog('Compare gear',screenHtml('pickup',opts(Object.keys(slots),slot),opts(types,scenario(B).kind),duelItemCard('A'),btn('Swap','duelSwap','arrow-left-right'),duelItemCard('B')),
 btn('Reset','duelReset','rotate-ccw')+btn('Stash B','stashPick','box')+btn('Equip B','wearPick','check','red'));
 const attach=(id,fn)=>control(id).onclick=fn;
 function options(){
  choices=[...B.stash.filter(x=>x.slot===slot||(/^Ring/.test(slot)&&/^Ring/.test(x.slot))).map(x=>['Stash',x.item]),...gearChoices(slot).map(x=>['Example',x]),...(tryouts[slot]||[]).map(([name,stats])=>['Example',exampleItem(name,stats)])];
  for(const k of ids)$('sample'+k).innerHTML=opts([['','Choose an item…'],['equipped','Equipped · '+(B.gear[slot]?.name||'Empty slot')],...choices.map(([src,it],i)=>[i,src+' · '+it.name])],'')
 }
 function sync(k){
  $('paste'+k).value=cards[k].text||'';$('sample'+k).value=cards[k].source==='Equipped'?'equipped':'';
  $('edit'+k).hidden=true
 }
 function setSlot(next){
  const old=slot;slot=next;$('pickSlot').value=slot;options();
  for(const k of ids){
   const card=cards[k];
   if(card.source==='Equipped')cards[k]=equipped();
   else if(card.type&&((/^Ring/.test(slot)&&/^Ring/.test(card.type))||(/^Charm/.test(slot)&&/^Charm/.test(card.type))))card.type=slot;
   else if(!card.type&&card.item&&old!==slot)card.type=old;
   sync(k)
  }
 }
 function renderPair(){
  const result=$('pickResult'),challenger=cards.B;
  const refuse=msg=>{result.innerHTML='<p class="duelPrompt">'+h(msg)+'</p>'};
  control('wearPick').disabled=control('stashPick').disabled=true;
  for(const k of ids){
   const [rarity,html]=itemFacts(cards[k],slot);
   $('frame'+k).dataset.rarity=rarity;
   $('facts'+k).innerHTML=html
  }
  control('duelSwap').disabled=!cards.A.item||!cards.B.item;
  for(const k of ids){
   const card=cards[k];
   if(card.error)return refuse('Fix the text on '+k+' to compare.');
   if(card.type&&card.type!==slot)return refuse('Item '+k+' belongs in '+card.type+'. Choose two items for the same slot.');
   if(!card.item&&card.source!=='Equipped')return refuse('Add item '+k+' to see the stat changes and overall grade.');
   if(card.item&&!Object.keys(card.item.stats).some(f=>!['rLvl','rStr','rInt','rDex','two'].includes(f))&&!/^Grants Skill:\s*Level \d+ (Bone Blast|Reap|Exsanguinate)\s*$/im.test(card.item.raw))return refuse('No supported modifiers on '+k+'. Use Edit to enter the rolls.');
  }
  if(!challenger.item)return refuse('Choose an item for B.');
  try{
   const kind=$('pickKind').value,weight=+$('pickFocus').value;
   const base={...B,scenario:{...scenario(B),kind}};
   const states=ids.map(k=>cards[k].item?validate(pickupBuild(base,slot,cards[k].item)):base);
   const [a,b]=states.map(x=>evaluate(x));
   let concerns=[],partial=false,blocked=false;
   for(const [i,k] of ids.entries()){
    const actual=states[i],s=i?b:a;
    if(incompatible(actual.gear['Main hand'],actual.gear['Off hand'])){concerns.push(k+' is incompatible with the other hand.');blocked=true}
    if(B.gear['Off hand']&&!actual.gear['Off hand'])concerns.push(k+' also removes your off hand.');
    const req=/^(Need |Level |Over-reserved|Allocate a jewel)|requires a |needs a physical weapon/;
    const warning=s.warnings.find(q=>req.test(q.msg))||s.warnings.find(q=>q.sev===2);
    if(warning){concerns.push(k+' · '+warning.msg);partial=true;if(req.test(warning.msg))blocked=true}
    if(cards[k].item?.unread?.length)partial=true;
   }
   if(ids.some(k=>cards[k].item?.unread?.length))concerns.push('Unscored lines are excluded. Expand them on each item to review.');
   if(/flask|Charm/.test(slot)){partial=true;concerns.push('Temporary effects are excluded from this comparison.')}
   if(B.trial&&Object.keys(B.trial).length)concerns.push('Other staged gear is excluded.');
   if(cards.A.source!=='Equipped')concerns.push('Equipping B replaces '+(B.gear[slot]?.name||'the empty slot')+' on your saved build.');
   result.innerHTML=compareOutput(a,b,kind,weight,concerns,partial,blocked);
   control('wearPick').disabled=incompatible(states[1].gear['Main hand'],states[1].gear['Off hand'])||same(B.gear[slot],challenger.item);
   control('stashPick').disabled=false
  }catch(e){refuse(e.message)}
 }
 // An inline editor keeps the opposite item intact, including pasted text.
 function edit(k){
  const wrapper=$('edit'+k),old=cards[k],it=clone(old.item||{name:'',stats:{},raw:'',unread:[],notes:''});
  if(!wrapper.hidden){wrapper.hidden=true;return}
  wrapper.hidden=false;
  const keys=Object.keys(fields).sort((a,b)=>fields[a].localeCompare(fields[b]));
  wrapper.innerHTML='<label>Item name<input id="name'+k+'" maxlength="100" value="'+h(it.name)+'"></label><div class="rollEditor"></div><div class="cardMenu"><select aria-label="Modifier '+k+'">'+opts(keys.map(key=>[key,fields[key]]),'life')+'</select><button type="button">Add stat</button></div><div class="row"><button type="button">Cancel edit</button><button type="button" class="red">Apply to '+k+'</button></div>';
  const list=wrapper.querySelector('.rollEditor'),select=wrapper.querySelector('select');
  const [add,discard,apply]=wrapper.querySelectorAll('button');
  function line(key){
   let existing=list.querySelector('[data-key="'+key+'"]');if(existing){existing.focus();return}
   const label=document.createElement('label');label.innerHTML=h(fields[key])+'<input type="number" step="any" min="-99999" max="99999" data-key="'+key+'" value="'+(it.stats[key]??'')+'" placeholder="0">';list.append(label)
  }
  const keysInItem=Object.keys(it.stats);
  (keysInItem.length?keysInItem:['life','fire','spell']).forEach(line);
  add.onclick=()=>{line(select.value);list.querySelector('[data-key="'+select.value+'"]').focus()};
  discard.onclick=()=>wrapper.hidden=true;
  apply.onclick=()=>{
   const invalid=wrapper.querySelector(':invalid');if(invalid)return invalid.reportValidity();
   it.name=$('name'+k).value.trim()||slots[slot][1];it.stats={};
   for(const el of list.querySelectorAll('input'))if(+el.value)it.stats[el.dataset.key]=+el.value;
   if((it.stats.weaponMin||0)>(it.stats.weaponMax||0))return die('Check the weapon damage range.');
   cards[k]={item:it,source:'Edited',type:old.type||slot,text:''};sync(k);renderPair()
  }
 }
 for(const k of ids){
  const area=$('paste'+k);
  control('clear'+k).setAttribute('aria-label','Clear item '+k);
  control('custom'+k).setAttribute('aria-label','Edit item '+k);
  area.onfocus=()=>{if(area.value)area.select()};
  area.oninput=()=>{
   const text=area.value;
   $('edit'+k).hidden=true;$('sample'+k).value='';
   try{
    const card=text.trim()?duelRead(text,slot):empty();
    if(card.type&&card.type!==slot){
     const other=cards[k==='A'?'B':'A'];
     if(!other.item||other.source==='Equipped'||other.type===card.type)setSlot(card.type)
    }
    cards[k]=card;area.value=text;$('sample'+k).value=''
   }catch(err){cards[k]={...empty(),text,error:err.message}}
   renderPair()
  };
  $('sample'+k).onchange=e=>{
   const val=e.target.value;if(!val)return;
   const opt=choices[val];
   cards[k]=val==='equipped'?equipped():{source:opt[0],item:clone(opt[1]),type:slot,text:''};
   sync(k);renderPair()
  };
  attach('clear'+k,()=>{cards[k]=empty();sync(k);renderPair();area.focus()});
  attach('custom'+k,()=>edit(k))
 }
 $('pickSlot').onchange=e=>{setSlot(e.target.value);renderPair()};
 $('pickKind').onchange=$('pickFocus').onchange=renderPair;
 attach('duelSwap',()=>{[cards.A,cards.B]=[cards.B,cards.A];ids.forEach(sync);renderPair()});
 attach('duelReset',()=>{cards={A:equipped(),B:empty()};ids.forEach(sync);renderPair()});
 attach('stashPick',()=>commit(b=>{if(!b.stash.some(x=>same(x.item,cards.B.item)&&x.slot===slot))b.stash.push({slot,item:clone(cards.B.item)})},'Saved B to stash'));
 attach('wearPick',()=>commit(b=>keepSwap(b,slot,cards.B.item),'Equipped B. Previous gear is in the stash.'));
 options();ids.forEach(sync);renderPair();if(!pre)$('pasteB').focus({preventScroll:true})
}
