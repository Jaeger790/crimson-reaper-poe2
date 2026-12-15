function statPills(item){
 return '<div class="pills">'+(Object.entries(item.stats).filter(([k,x])=>x).map(([k,x])=>'<span class="pill">'+h(fields[k])+' '+sign(x,2)+'</span>').join('')||'<small>No permanent modifiers</small>')+'</div>'
}
function equipment(){
 return title('Equipment','Edit a slot or paste an English item copied with Ctrl+C. Compare the change before equipping.',btn('Compare gear','pickup','scale','red')+btn('Gear guide','guide:Gear','book-open')+btn('Clear gear','clearGear','rotate-ccw'))+
 '<div class="between wrap mb">'+minis()+tag(B.stash.length+' stored items')+'</div><div class="cards">'+Object.entries(slots).map(([k,[icon,base]])=>{
 let it=B.gear[k];return '<div class="panel slot"><div class="row">'+medal(icon,it?'#ddb87c':'#817b7b')+'<div class="grow"><small>'+h(k)+'</small><h4 class="itemname">'+h(it?.name||'Empty · '+base)+'</h4></div></div><div class="grow">'+(it?statPills(it)+(it.unread?.length?'<small class="gap gold">'+it.unread.length+' lines to check</small>':''):'<p class="tiny">'+h(slots[k][2].split('.')[0])+'.</p>')+'</div><div class="wrap">'+btn(it?'Edit / swap':'Equip','item:'+k,it?'arrow-left-right':'plus')+btn('Compare','pickup:'+k,'scale','subtle')+(it?btn('','unequip:'+k,'x','subtle'):'')+'</div></div>'
 }).join('')+'</div>'+section('Item stash')+(B.stash.length?'<div class="cards">'+B.stash.map(({slot,item},i)=>block(item.name,slots[slot][0],'<small class="mb">'+h(slot)+'</small>'+statPills(item)+'<div class="row gap">'+btn('Compare & equip','stash:'+i,'scale')+btn('','discard:'+i,'trash-2','subtle')+'</div>')).join('')+'</div>':note('Store an alternative inside a slot editor. Unequipped items also go here. Stash items travel with full JSON exports.'))
}
function smallWarn(s){return s.warnings.filter(x=>x.sev===2).map(x=>'<div class="tiny bad">'+h(x.msg)+'</div>').join('')}
function itemEdit(slot,paste=false,pre=null,trial=false){
 const original=B.gear[slot],blank=()=>({name:'',stats:{},raw:'',unread:[],notes:''}),core=[...(slot==='Main hand'?['weaponMin','weaponMax','aps','baseCrit','hitChance','attack','attackSpeed']:[]),'life','es','spell','speed','crit','bonus','physicalLv','levels','fire','ice','light','chaos','str','int','dex','spirit'];let item=clone(pre||original||blank());
 let choices=gearChoices(slot);let groups=[core,Object.keys(fields).filter(k=>!core.includes(k))];
 function viewItem(showPaste=false){
 let inputs=ar=>'<div class="form">'+ar.map(k=>'<label>'+h(fields[k])+'<input type="number" step="any" min="-99999" max="99999" class="mod" data-k="'+k+'" placeholder="0" value="'+(item.stats[k]??'')+'"></label>').join('')+'</div>';
 dialog(slot+' · Compare equipment','<div class="tiny">'+h(slot==='Main hand'&&isAttack(B.main)?'Use the final local physical damage range, speed and crit shown on the weapon. Enter hit chance from your character sheet. Avoid counting local increases twice.':slots[slot][2])+'</div><div class="wrap gap">'+btn('New item','blankItem','plus')+btn('Restore equipped','restoreItem','rotate-ccw')+'</div>'+(choices.length?'<label class="gap">Try sample gear<select id="samples">'+opts([['','Preview an example'],...choices.map((it,i)=>{let b=pickupBuild(B,slot,it);let v=evaluate(b);return [i,it.name+' · '+sign(v.dps-A.dps,0)+' DPS · '+sign(v.ehp-A.ehp,0)+' EHP']})],'')+'</select></label>':'')+'<details id="pasteBox" '+(showPaste?'open':'')+'><summary>Paste from game</summary><textarea id="pasteText" rows="5" maxlength="30000" placeholder="Hover the item in game, press Ctrl+C, then paste here.">'+h(item.raw)+'</textarea><button class="gap" id="readItem">Read item text</button><div id="readError" class="bad"></div></details>'+
 (item.unread.length?'<details open><summary>'+item.unread.length+' lines outside the automatic calculation</summary><div class="tiny">'+item.unread.map(h).join('<br>')+'</div></details>':'')+
 '<label class="gap">Item name<input id="itemName" maxlength="100" value="'+h(item.name)+'" placeholder="'+h(slots[slot][1])+'"></label>'+
 '<div class="gap" id="itemPreview"></div><h3>Permanent stats</h3>'+(slot.includes('flask')||slot.startsWith('Charm')?note('This utility slot records notes and stats for comparison. It contributes no permanent modifiers.'):note('Use final item ES, armour and evasion. Enter global increases separately. Check parsed lines for local stats and conditional or unsupported modifiers.'))+inputs(groups[0])+'<details '+(groups[1].some(k=>item.stats[k])?'open':'')+'><summary>Other modifiers and requirements</summary>'+inputs(groups[1])+'</details><label class="gap">Notes and special effects<textarea id="itemNotes" maxlength="3000">'+h(item.notes)+'</textarea></label>',btn('Save to stash','keepItem','box')+btn(trial?'Try on':'Equip','equipItem','check','red'));
 let read=()=>{item.name=$('itemName').value.trim();item.notes=$('itemNotes').value;item.stats={};for(let e of $d.querySelectorAll('.mod'))if(+e.value)item.stats[e.dataset.k]=clamp(+e.value,-99999,99999)};
 function preview(){
 read();let b=pickupBuild(trial?applyTrial(B):B,slot,item);let s=evaluate(b);
 $('itemPreview').innerHTML='<small>Against '+h(original?.name||'empty slot')+'</small>'+impactSummary(s,A,scenario(B),item.unread.length?'Review excluded modifiers.':'')+swapStats(s)
 }
 $d.querySelectorAll('.mod,#itemName').forEach(e=>e.oninput=preview);preview();
 if($('samples'))$('samples').onchange=e=>{if(e.target.value!==''){item=clone(choices[+e.target.value]);viewItem()}};
 $('readItem').onclick=()=>{try{item=parseGear($('pasteText').value);viewItem()}catch(err){$('readError').textContent=err.message}};
 if(showPaste)$('pasteText').focus();
 const action=(k,fn)=>$d.querySelector('[data-do="'+k+'"]').onclick=fn;
 action('blankItem',()=>{item=blank();viewItem(true)});action('restoreItem',()=>{item=clone(original||blank());viewItem()});
 function offer(equip){read();if(!item.name)item.name=slots[slot][1];
 if((item.stats.weaponMin||0)>(item.stats.weaponMax||0))return die('Enter a maximum at least as high as the minimum.');
 if($d.querySelector('.mod:invalid'))return die('Review numeric bounds.');
 if(trial&&equip)return stage(slot,item);commit(b=>{if(equip)keepSwap(b,slot,item);else b.stash.push({slot,item})},equip?'Item equipped':'Saved to stash')}
 action('keepItem',()=>offer(false));action('equipItem',()=>offer(true))
 }
 viewItem(paste)
}
function gemsPage(){
 let ar=B.gems.filter(x=>gtab==='All'||(gtab==='Skills'?!['Spirit','Granted'].includes(skills[x.name][0]):skills[x.name][0]===gtab));
 return title('Skills & Spirit','Build socket groups, adjust levels and inspect each support’s cost.',btn('Custom skill','custom','swords')+btn('Gem guide','guide:Skills','book-open')+btn('Add gem','addGem','plus','red'))+
 (B.tech?block('Custom primary','star',row(B.tech.name,fmt(A.dps)+' DPS')+btn('Edit skill','custom','pencil')+btn('Use native gems','native','gem')):'')+'<div class="panel between wrap mb"><div><h3>'+A.reserve+' / '+A.spirit+' Spirit reserved</h3><div class="bar"><i style="width:'+clamp(A.reserve/Math.max(A.spirit,1)*100,0,100)+'%;--c:'+(A.free<0?'var(--red)':'var(--green)')+'"></i></div><small>Support requirements · '+A.need.str+' Str / '+A.need.dex+' Dex / '+A.need.int+' Int</small></div>'+minis()+btn('Spirit guide','guide:Spirit','flame')+'</div>'+smallWarn(A)+
 '<div class="tabs gap">'+['All','Skills','Spirit','Granted'].map(k=>btn(k,'gemtab:'+k,'',k===gtab?'toggled':'')).join('')+'</div>'+
 '<div class="cards">'+ar.map(x=>{let n=x.name,z=A.g[n];return '<div class="panel slot '+(x.on?'':'off')+'"><div class="row">'+medal(z.icon,gemColor(n))+'<div class="grow"><h4>'+h(n)+'</h4><small>'+z.type+' · Level '+z.level+(z.lv!==z.level?' → '+z.lv:'')+' · '+z.q+'% quality</small></div>'+btn(x.on?'On':'Off','toggleGem:'+n,'',x.on?'toggled':'')+'</div>'+
 '<div class="grow">'+(n===B.main&&!B.tech?tag('Primary'):'')+(z.hit?row('Average hit',fmt(z.hit))+row('Direct rate / s',fmt(z.rate)):z.reserved?row('Reserved Spirit',z.reserved):row('Source',z.type))+
 (z.time?row(n===BO?'Life / mana per sec':'Life / mana per use',fmt(z.lifeCost)+' / '+fmt(z.manaCost)):'')+'<div class="pills gap">'+(x.links.map(s=>'<span class="pill">'+h(s)+'</span>').join('')||'<small>No linked supports</small>')+'</div></div>'+
 '<div class="row">'+btn('Edit links','gem:'+n,'gem')+(z.hit&&(B.main!==n||B.tech)?btn('Primary','main:'+n,'star','subtle'):'')+btn('','removeGem:'+n,'trash-2','subtle')+'</div></div>'}).join('')+'</div>'+(ar.length?'':note('No gems here yet. Add a skill, a Spirit buff, or an ascendancy grant.'))
}
function pickGem(){
 let body='<label class="mb">Find a skill<input id="gemFind" placeholder="Search by name or damage type"></label>'+['Attack','Physical','Cold','Lightning','Fire','Chaos','Curse','Spirit','Granted'].map(t=>'<h3>'+t+'</h3><div class="supportgrid">'+Object.entries(skills).filter(([n,s])=>s[0]===t).map(([n,s])=>'<button class="support statbox" data-do="gem:'+h(n)+'">'+medal(s[1],gemColor(n))+'<div><b>'+h(n)+'</b><small>'+(A.g[n]?'Edit equipped':s[4]?s[4]+' Spirit':'From level '+Math.max(1,L[n][0][1]))+'</small></div></button>').join('')+'</div>').join('');
 dialog('Choose a gem',body);
 $('gemFind').oninput=e=>{const q=e.target.value.toLowerCase().trim();for(const group of $d.querySelectorAll('.supportgrid')){let count=0;for(const item of group.children){let name=item.querySelector('b').textContent;let visible=[name,skills[name][0],...(styleData[name]||[])].join(' ').toLowerCase().includes(q);item.style.display=visible?'':'none';if(visible)count++}group.previousElementSibling.hidden=!count;group.hidden=!count}}
}
function gemEdit(n){
 let i=B.gems.findIndex(x=>x.name===n),data=skills[n],x=i<0?gem(n,[],L[n].filter(r=>r[0]<=20&&r[1]<=B.base.lvl).at(-1)?.[0]||L[n][0][0]):clone(B.gems[i]);
 let valid=Object.keys(supports).filter(s=>allowed(n,s)),rec=data[6].filter(s=>valid.includes(s));
 let options=valid.map(s=>{
 let [att,cost,sp,desc]=supports[s];return '<label class="support statbox"><input type="checkbox" class="supportLink" value="'+h(s)+'" '+(x.links.includes(s)?'checked':'')+'><div><b>'+h(s)+'</b><small>'+h(desc)+'</small><small class="gold">+5 '+att.toUpperCase()+' · '+(sp?'+'+sp+' Spirit':Math.round(cost*100)+'% cost')+'</small></div></label>'}).join('');
 dialog(n,'<p>'+h(data[5])+'</p><div class="form"><label>Base gem level<select id="lv">'+opts(L[n].filter(r=>r[0]<=20).map(r=>r[0]),x.level)+'</select></label><label>Quality %<input type="number" id="quality" min="0" max="20" value="'+x.q+'"></label><label class="row"><input type="checkbox" id="enabled" '+(x.on?'checked':'')+'>Enabled</label></div><div id="gemPreview" class="gap"></div>'+
 (valid.length?'<div class="between gap"><h3>Support sockets</h3><small id="linksN"></small></div><div class="tiny">Suggested order · '+rec.map(h).join(' → ')+'</div><div class="wrap gap mb">'+btn('Start with first two','starter','plus')+btn('Clear links','unlink','x','subtle')+'</div><div class="supportgrid">'+options+'</div>':'')+
 (data[2]?'<details><summary>Override final resource costs</summary><p class="tiny">Use displayed '+(n===BO?'costs per channel second':'per-cast costs')+'. Leave blank for estimates. Overrides stay fixed when supports change.</p><div class="form"><label>Life<input type="number" id="lc" min="0" value="'+(x.life??'')+'"></label><label>Mana<input type="number" id="mc" min="0" value="'+(x.mana??'')+'"></label></div></details>':'')+
 '<label class="gap">Notes / unlisted supports<textarea id="gemNotes" maxlength="2000">'+h(x.notes)+'</textarea></label>'+link('https://poe2db.tw/us/'+n.replaceAll(' ','_'),'Level data & compatibility'),btn('Apply gem','applyGem','check','red'));
 const boxes=[...$d.querySelectorAll('.supportLink')],read=()=>{x.level=+$('lv').value;x.on=$('enabled').checked;x.q=clamp(num($('quality').value),0,20);x.notes=$('gemNotes').value;x.links=boxes.filter(e=>e.checked).map(e=>e.value);x.life=$('lc')&&$('lc').value!==''?Math.max(0,+$('lc').value):null;x.mana=$('mc')&&$('mc').value!==''?Math.max(0,+$('mc').value):null};
 const setGem=b=>{if(i<0)b.gems.push(x);else b.gems[i]=x;if(x.on&&(!b.gems.some(q=>q.name===b.main&&q.on)||!skills[b.main]?.[2])&&data[2]&&n!==VU)b.main=n};
 function update(){
 read();let b=clone(B);setGem(b);let s=evaluate(b),v=s.g[n];for(let el of boxes)el.disabled=!el.checked&&(x.links.length>=5||x.links.some(k=>family(k)===family(el.value)));
 if($('linksN'))$('linksN').textContent=x.links.length+' / 5';
 $('gemPreview').innerHTML='<div class="tiny mb">Effective level '+v.lv+' · Requires level '+v.rq.lvl+' · '+v.rq.str+' Str / '+v.rq.dex+' Dex / '+v.rq.int+' Int</div><div class="statbox mb">'+(v.hit?'Hit '+fmt(v.hit)+' · Direct rate '+fmt(v.rate)+'/s · Crit '+fmt(v.chance,2)+'%<br>':'')+(v.time?'Life '+fmt(v.lifeCost,1)+' · Mana '+fmt(v.manaCost,1)+(n===BO?' per second':' per use'):'Reserves '+v.reserved+' Spirit')+(n===VU?' · Armour after curse '+fmt(s.arm)+' · Delay '+(x.links.includes('Focused Curse')?.75:1.5)+'s':'')+(n===BR?' · Storage cap '+fmt(v.row[2]):'')+(n===LR?' · '+fmt(v.row[2])+' life per pickup':'')+'</div>'+deltaRow(s,A,['dps','cycle','rate','balance','mbal','free'])+smallWarn(s)
 }
 $d.querySelectorAll('input, select').forEach(e=>e.oninput=update);
 if(valid.length){$d.querySelector('[data-do="starter"]').onclick=()=>{boxes.forEach(e=>e.checked=rec.slice(0,2).includes(e.value));update()};$d.querySelector('[data-do="unlink"]').onclick=()=>{boxes.forEach(e=>e.checked=false);update()}}
 $d.querySelector('[data-do="applyGem"]').onclick=()=>{read();if(x.links.length>5||x.links.length!==new Set(x.links.map(family)).size)return die('Only one support per family and five total.');gtab='All';commit(setGem,'Gem updated')};update()
}
