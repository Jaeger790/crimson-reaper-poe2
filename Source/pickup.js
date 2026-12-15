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
function comparePickup(initial='Body armour',pre=null){
 let slot=initial||'Body armour',item=pre?clone(pre):null,source=pre?'Stash':'',options=[];
 const control=(k)=>$d.querySelector('[data-do="'+k+'"]');
 dialog('Compare gear',screenHtml('pickup',opts(Object.keys(slots),slot),opts(types,scenario(B).kind),btn('Enter stats','enterStats','pencil')),
 btn('Edit rolls','editPick','pencil')+btn('Save to stash','stashPick','box')+btn('Equip pickup','wearPick','check','red'));
 function choices(){
  options=[...B.stash.filter(x=>x.slot===slot||(/^Ring/.test(slot)&&/^Ring/.test(x.slot))).map(x=>['Stash',x.item]),...gearChoices(slot).map(x=>['Example',x]),...(tryouts[slot]||[]).map(([name,stats])=>['Example',exampleItem(name,stats)])];
  $('pickSample').innerHTML=opts([['','Choose from stash or examples'],...options.map(([src,x],i)=>[i,src+' · '+x.name])],'');
  $('pickSample').disabled=!options.length
 }
 const tile=(x,title)=>'<div class="itemTile">'+sealGear()+'<div><small>'+h(title)+'</small><b>'+h(x?.name||(!x?'Empty slot':'New item'))+'</b></div></div>';
 const sealGear=()=>medal(slots[slot][0]);
 function show(err=''){
  for(const k of ['editPick','stashPick','wearPick'])control(k).disabled=!item;
  const old=B.gear[slot],sc={...scenario(B),kind:$('pickKind').value},before={...B,scenario:sc};
  const result=$('pickResult');result.innerHTML='';
  if(!item){result.innerHTML=tile(old,'Equipped · '+slot)+(err?note(err,true):'<p>Paste a pickup, choose an example, or enter the item’s stats.</p>');return}
  const b=pickupBuild(before,slot,item),s=evaluate(b),c=evaluate(before);
  const off=b.gear['Off hand'],main=b.gear['Main hand'];
  const wrong=incompatible(main,off);
  const unread=(item.unread?.length||0)+(old?.unread?.length||0);
  let caution=wrong?'Off hand is incompatible with your weapon.':/flask|Charm/.test(slot)?'Temporary effects are not counted.':unread?'Some rolls are excluded. Check the item lines below.':!Object.keys(item.stats).length?'No permanent modifiers were read. Enter stats manually.':'';
  if(wrong)control('wearPick').disabled=true;
  if(!Object.keys(item.stats).length&&source==='Pickup')control('wearPick').disabled=true;
  result.innerHTML='<div class="impactPair">'+tile(old,'Equipped · '+slot)+tile(item,source+' · '+slot)+'</div>'+
   (B.gear['Off hand']&&!off?note('Also removes '+B.gear['Off hand'].name+' from your off hand.'): '')+
   impactSummary(s,c,sc,caution)+
   (unread?'<details><summary>'+unread+(unread===1?' item line':' item lines')+' to check</summary>'+[old,item].map(x=>x?.unread?.length?'<p>'+h(x.name)+'</p>'+x.unread.map(h).join('<br>'):'').join('')+'</details>':'')+
   (sc.kind!==scenario(B).kind?'<small>This damage type applies only to this comparison.</small>':'')+
   (B.trial&&Object.keys(B.trial).length?'<small>Against equipped gear only. Your staged set stays separate.</small>':'')+
   '<details><summary>Item modifiers</summary><div class="impactPair">'+[old,item].map(x=>x?'<div>'+statPills(x)+'</div>':'<div>Empty</div>').join('')+'</div></details>'+swapStats(s,c)
 }
 function read(){
  const text=$('pickText').value.trim();item=null;source='Pickup';$('pickSample').value='';
  if(!text)return show();
  try{
   const detected=pickupSlot(text,slot);
   if(detected&&slot!==detected){slot=detected;$('pickSlot').value=slot;choices()}
   let next=parseGear(text);if(!next.name)next.name=slots[slot][1];
   if((next.stats.weaponMin||0)>(next.stats.weaponMax||0))throw Error('Maximum weapon damage must be at least the minimum.');
   validate(pickupBuild(B,slot,next));item=next;show()
  }catch(e){show(e.message)}
 }
 $('pickSlot').onchange=e=>{
  let old=slot;slot=e.target.value;choices();
  if(!(/^Ring/.test(slot)&&/^Ring/.test(old)||/^Charm/.test(slot)&&/^Charm/.test(old))&&source!=='Pickup')item=null;
  if(source==='Pickup'&&item){const expected=pickupSlot(item.raw,slot);if(expected&&expected!==slot){item=null;$('pickText').value=''}}
  show()
 };
 $('pickKind').onchange=()=>show();$('pickText').oninput=read;
 $('pickSample').onchange=e=>{const x=options[e.target.value];item=x?clone(x[1]):null;source=x?.[0]||'';$('pickText').value='';show()};
 control('enterStats').onclick=()=>itemEdit(slot,false,{name:'',raw:'',stats:{},notes:'',unread:[]});
 control('editPick').onclick=()=>itemEdit(slot,false,item);
 control('stashPick').onclick=()=>commit(b=>{if(!b.stash.some(x=>same(x.item,item)&&x.slot===slot))b.stash.push({slot,item})},'Saved to stash');
 control('wearPick').onclick=()=>commit(b=>keepSwap(b,slot,item),'Equipped. Previous gear is in the stash.');
 choices();show();if(!pre)$('pickText').focus({preventScroll:true})
}
