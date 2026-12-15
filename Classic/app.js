const $=id=>document.getElementById(id),h=x=>String(x??'').replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;').replaceAll("'",'&#39;');
const ico=(k,size=0)=>'<svg class="ico" viewBox="0 0 24 24" aria-hidden="true" '+(size?'style="width:'+size+'px;height:'+size+'px"':'')+'>'+(ICONS[k]||ICONS.gem)+'</svg>';
function btn(label,act,icon='',cls=''){return '<button type="button" data-do="'+h(act)+'" class="'+cls+(!label?' icon':'')+'" title="'+h(label||act.replace(/:.*/,'').replaceAll('_',' '))+'" aria-label="'+h(label||act)+'">'+(icon?ico(icon):'')+(label?'<span class="btntext">'+h(label)+'</span>':'')+'</button>'}
function opts(arr,value){return arr.map(x=>{let [k,l]=Array.isArray(x)?x:[x,x];return '<option value="'+h(k)+'" '+(String(k)===String(value)?'selected':'')+'>'+h(l)+'</option>'}).join('')}
const medal=(icon,c='var(--gold)')=>'<div class="medal" style="--c:'+c+'">'+ico(icon)+'</div>',gemColor=n=>({Cold:'#8abce7',Curse:'#cea0e8',Spirit:'#75c5c9',Granted:'#e4b270'})[skills[n][0]]||'#ef7176';
const tabIcons={Armoury:'shirt',Overview:'layout-dashboard',Equipment:'shield',Gems:'gem',Passives:'waypoints',Compare:'git-compare-arrows',Guides:'book-open',Builds:'boxes'};
const $d=$('dialog'),version='crimson-reaper-6',key='reaper.v6.profiles';
let B=fresh('Blood surge'),A,tab='Armoury',profiles=[B],idx=0,undo=[],timer,canSave=true,reference='p:Boss',draft=null,gtab='All',guide='Gear',swap=false;
const labels={projected:'DPS',cycle:'Boss cycle / s',hit:'Average hit',rate:'Primary / s',life:'Life',es:'Energy shield',mana:'Mana',free:'Free Spirit',pool:'Life + ES',reserve:'Reserved Spirit',points:'Points',asc:'Ascendancy',balance:'Life net / s',mbal:'Mana net / s',crit:'Crit chance %',bonus:'Crit bonus %',speed:'Increased speed %',move:'Movement %',fire:'Fire res %',ice:'Cold res %',light:'Lightning res %',chaos:'Chaos res %',str:'Strength',dex:'Dexterity',int:'Intelligence',armour:'Armour',evasion:'Evasion',block:'Block %',drain:'Life spent / s',mdrain:'Mana spent / s',leech:'Life leech / s',globe:'Remnant life / s',regen:'Regen + healing / s'};
const sign=(x,p=1)=>(x>0?'+':'')+fmt(x,p),scaleColor=(k,v)=>Math.abs(v)<.05?'dim':(v>0)!==['drain','mdrain','reserve'].includes(k)?'good':'bad';
function deltaRow(a,b,keys=['cycle','pool','balance','free']){return '<div class="preview">'+keys.map(k=>'<div><small>'+labels[k]+'</small><strong class="'+scaleColor(k,a[k]-b[k])+'">'+sign(a[k]-b[k])+'</strong></div>').join('')+'</div>'}
const title=(x,sub='',right='')=>'<div class="between headline"><div><h1>'+h(x)+'</h1><p>'+h(sub)+'</p></div><div class="wrap">'+right+'</div></div>';
const block=(t,i,body,action='',cls='')=>'<section class="panel '+cls+'"><div class="between cardTitle"><h3>'+ico(i)+h(t)+'</h3>'+action+'</div>'+body+'</section>';
const row=(n,v)=>'<div class="between statrow"><span>'+h(n)+'</span><b>'+h(v)+'</b></div>';
const tag=(t,cls='')=>'<span class="tag '+cls+'">'+h(t)+'</span>';
const metric=(i,t,n,b,c)=>'<div class="metric" style="--t:'+c+'"><div class="row">'+ico(i)+h(t)+'</div><strong>'+h(n)+'</strong><small>'+h(b)+'</small></div>';
const note=(s,w=false)=>'<div class="note'+(w?' warn':'')+'">'+h(s)+'</div>';
const section=(s,act='')=>'<div class="sectionTitle"><h2>'+h(s)+'</h2>'+act+'</div>';
const link=(url,name)=>'<a target="_blank" rel="noopener noreferrer" href="'+h(url)+'">'+h(name)+' ↗</a>';
function toast(s){clearTimeout(timer);$('toast').textContent=s;$('toast').hidden=false;timer=setTimeout(()=>$('toast').hidden=true,3900)}
function dialog(title,body,controls=''){
 $d.innerHTML='<div class="dialogTop"><h2>'+h(title)+'</h2>'+btn('','close','x','subtle')+'</div><div class="dialogBody">'+body+'<div id="error" class="bad"></div></div>'+(controls?'<div class="dialogFoot">'+btn('Cancel','close')+controls+'</div>':'');if(!$d.open)$d.showModal();$d.scrollTop=0
}
function die(s){if($d.open&&$('error')){$('error').textContent=s;$('error').scrollIntoView({block:'center'})}else toast(s)}
function save(){
 profiles[idx]=B;
 try{localStorage.setItem(key,JSON.stringify({idx,profiles}));canSave=true}catch{canSave=false}
}
function commit(fn,msg=''){
 let b=clone(B);fn(b);try{validate(b)}catch(e){return die(e.message)}undo.push(B);if(undo.length>40)undo.shift();B=b;save();$d.close();render();if(msg)toast(msg)
}
function switchTo(i){
 idx=i;B=profiles[i];undo=[];selected=query='';view.z=0;tv='normal';save();$d.close();goto('Armoury')
}
function add(b){let base=b.name.slice(0,270),n=2;while(profiles.some(v=>v.name===b.name))b.name=base+' ('+(n++)+')';profiles.push(validate(b));switchTo(profiles.length-1)}
function goto(t){if(!Object.hasOwn(tabIcons,t))return;tab=t;window.scrollTo(0,0);render()}
function render(){
 if(treeUI){treeUI.stop();treeUI=null}
 A=evaluate(B);
 $('nav').innerHTML=Object.entries(tabIcons).filter(([t])=>!B.sheet||!['Passives','Gems','Guides'].includes(t)).map(([t,i])=>btn(t,'tab:'+t,i,tab===t?'chosen':'')).join('');
 $('leftfoot').innerHTML=btn('New build','new','plus')+'<div class="status '+(canSave?'':'fail')+'"><i></i>'+(canSave?'Saved on this device':'Export to keep edits')+'</div><div class="tiny" style="padding:0 12px">PoE 2 · 1.0 snapshot</div>';
 $('head').innerHTML='<div class="row"><div class="headerLabel">'+h(tab)+'</div><div class="currentName"><select aria-label="Active build" id="current">'+opts(profiles.map((x,i)=>[i,x.name]),idx)+'</select></div>'+btn('','duplicate','copy','subtle')+'</div><div class="row">'+btn('','undo','undo-2','subtle')+btn('Import','import','upload')+btn('Export','export','download','red')+'</div>';
 $('head').querySelector('[data-do="undo"]').disabled=!undo.length;$('current').onchange=e=>switchTo(+e.target.value);
 $('page').innerHTML=(!canSave?note('Storage unavailable. Export a file before leaving.',true):'')+(tab!=='Armoury'&&Object.keys(B.trial||{}).length?'<div class="between mb"><small>Showing equipped gear. Preview changes are in the Armoury.</small>'+btn('Review preview','tab:Armoury','shirt')+'</div>':'')+(B.mode==='owned'?'<div class="between mb">'+tag('Acquired only · '+A.points+' + '+A.asc,'bad')+btn('Score full plan','fullMode','eye')+'</div>':'')+({Armoury:armoury,Overview:overview,Equipment:equipment,Gems:gemsPage,Passives:passivesPage,Compare:comparePage,Guides:guidePage,Builds:buildsPage})[tab]();
 const panel=document.querySelector('.canvasGear,.hero');if(panel)panel.prepend($('art').content.cloneNode(true));
 if(tab==='Armoury')mountArmoury();if(tab==='Passives')mountTree();if(tab==='Compare')mountCompare()
}
function minis(){return '<div class="minis">'+[['projected','DPS'],['life','Life'],['es','ES'],['free','Free Spirit']].map(([k,l])=>'<span>'+l+' <b>'+fmt(A[k])+'</b></span>').join('')+'</div>'}
function passivesPage(){return '<div class="between headline"><h1>Passive tree</h1>'+minis()+'</div>'+treePanel()}
function dots(x){return '<div class="linkdots">'+Array.from({length:5},(_,i)=>{let s=x.links[i];return s?'<i class="dot filled" title="'+h(s)+'" style="--c:'+({str:'#fb7378',int:'#85bbfc',dex:'#89d398'})[supports[s][0]]+'"></i>':'<i class="dot"></i>'}).join('')+'</div>'}
function skillLine(x){
 let z=A.g[x.name];return '<div class="line between listCard" data-do="gem:'+h(x.name)+'">'+
 '<div class="row">'+medal(z.icon,gemColor(x.name))+'<div><h4>'+h(x.name)+'</h4><small>Level '+z.lv+' · '+(z.hit?fmt(z.hit)+' avg. hit':z.reserved?z.reserved+' Spirit':z.type)+'</small></div></div><div class="row">'+dots(x)+btn('','gem:'+x.name,'chevron-right','iconbtn')+'</div></div>'
}
function assessment(){
 let items=A.warnings.slice();
 if(!items.length)items.push({msg:'Gem levels, attributes and Spirit fit the current setup.',tab:'Gems',sev:0});
 if(A.res.slice(0,3).every(v=>v>=75))items.push({msg:'All three elemental resistances reach 75%.',tab:'Equipment',sev:0});
 if(A.balance>=0&&A.mbal>=0)items.push({msg:'Estimated recovery covers casting costs before incoming damage.',tab:'Compare',sev:0});
 if(A.other.length)items.push({msg:'Review '+A.other.length+' passives with secondary or unscored effects.',tab:'effects',sev:-1});
 return items.map(x=>'<div class="check"><span class="'+(x.sev>1?'bad':x.sev?'gold':'good')+'">'+ico(x.sev>0?'triangle-alert':x.sev?'info':'circle-check')+'</span><button class="evalLink" data-do="'+(x.tab==='effects'?'effects':'tab:'+x.tab)+'"><span>'+h(x.msg)+'</span>'+ico('chevron-right')+'</button></div>').join('')
}
function resists(){return A.res.map((v,i)=>'<div class="gap"><div class="between"><span>'+['Fire','Cold','Lightning','Chaos'][i]+'</span><b>'+fmt(Math.min(75,v))+'% <span class="tiny">('+fmt(v)+'%)</span></b></div><div class="bar"><i style="width:'+clamp(v/75*100,0,100)+'%;--c:'+['#e27154','#81bce8','#dfbc67','#ac7cce'][i]+'"></i></div></div>').join('')}
function overview(){
 if(B.sheet)return title(B.name,B.sheet.hero+' · Level '+B.base.lvl+' · Manual hit profile',btn('Edit character','settings','pencil')+btn('Edit hit model','sheet','sliders-horizontal','red'))+minis()+'<div class="split gap">'+block(B.sheet.skill,'activity',row('Average hit',fmt(A.hit))+row('Uses / second',fmt(A.main.uses,2))+row('Direct DPS',fmt(A.rate))+row('Active time',B.enc.cast+'%')+row('Projected DPS',fmt(A.projected))+btn('Adjust encounter','encounter','target'))+block('Defenses','shield',resists()+row('Armour',fmt(A.armour))+row('Evasion',fmt(A.evasion)))+'</div>'+note('The manual model uses your own skill, attribute and passive totals. Unlisted special effects, conditional damage, triggers, skill level modifiers and damage over time are excluded.')+A.warnings.map(x=>note(x.msg,x.sev===2)).join('');
 let n=A.warnings.length;return '<section class="hero"><div><div class="eyebrow">'+ico('droplet')+' Witch &nbsp; ◆ &nbsp; '+(B.ascended?'Blood Mage':'Unascended')+'</div><h1>'+h(B.name)+'</h1><p>Level '+B.base.lvl+' &nbsp; · &nbsp; '+A.points+' passives &nbsp; · &nbsp; '+A.asc+'/8 ascendancy</p><div class="row">'+btn('Edit character','settings','pencil','red')+btn('Compare','tab:Compare','git-compare-arrows','ghost')+'</div></div></section>'+
 '<div class="metrics">'+metric('swords','Projected DPS',fmt(A.projected),A.cycle?'Exsanguinate + Bonestorm':A.main?.name||'No damage skill','#d4a971')+metric('heart','Maximum life',fmt(A.life),sign(A.balance,0)+' life/s after costs','#ee6575')+metric('shield','Energy shield',fmt(A.es),fmt(A.pool)+' combined pool','#85b7e5')+metric('flame','Spirit available',fmt(A.free)+' / '+A.spirit,A.reserve+' reserved','#75ccb6')+'</div>'+
 '<div class="split">'+block('Active skills','gem',B.gems.filter(x=>x.on).slice(0,5).map(skillLine).join('')||'<p>Add a skill to get started.</p>',btn('Manage','tab:Gems','chevron-right','subtle'))+
 block('Build assessment','activity',assessment()+'<div class="divider"></div>'+row('Regular points',A.points+' / '+A.budget)+row('Strength · Dexterity · Intelligence',[A.str,A.dex,A.int].join('  ·  '))+row('Mana after casting',sign(A.mbal,1)+'/s')+btn('Adjust encounter','encounter','sliders-horizontal','subtle'),tag(n?n+' to review':'Checks passed',n?'bad':'good'))+'</div>'+
 '<div class="triple gap">'+block('Resistances','shield-check',resists()+'<small class="gap">Capped values with uncapped totals in parentheses.</small>')+
 block('Offence','crosshair',row('Main skill',A.main?.name||'None')+row('Average hit',fmt(A.hit))+row('Critical chance',fmt(A.crit,2)+'%')+row('Critical bonus increase',fmt(A.bonus)+'%')+row('Armour after curse',fmt(A.arm))+row('Channel & release cycle',fmt(A.duration,2)+' s')+btn('Show calculations','model','info','subtle'))+
 block('Survival','heart-pulse',row('Life cost / s',fmt(A.drain))+row('Life leech / s',fmt(A.leech))+row('Remnants / s',fmt(A.globe))+row('Mana',fmt(A.mana))+row('Movement speed','+'+A.move+'%')+row('Physical recoup',A.a.recoup+A.a.precoup+'%')+btn('Recovery guide','guide:Spirit','book-open','subtle'))+'</div>'+
 (B.notes?note(B.notes):'')+'<p class="tiny gap">Planning estimates for the chosen encounter. Sample builds use illustrative equipment. '+(A.warnings.some(x=>x.sev===2)?'Resolve requirement warnings before relying on these numbers. ':'')+'Use Edit character to match your sheet and Export for a portable backup.</p>'
}
function buildsPage(){return title('Your builds','Saved in this browser. Export JSON before moving or replacing the app.',btn('Import','import','upload')+btn('New build','new','plus','red'))+'<div class="cards">'+profiles.map((x,i)=>{let s=evaluate(x);return block(x.name,'droplet','<p>Level '+x.base.lvl+' · '+s.points+' points · '+x.gems.length+' skills</p>'+row('Projected DPS',fmt(s.projected))+row('Life + ES',fmt(s.pool))+'<div class="wrap gap">'+btn('Open','open:'+i,'arrow-up-right')+btn('Copy','copy:'+i,'copy')+btn('','remove:'+i,'trash-2','subtle')+'</div>',i===idx?tag('Active'):'')}).join('')+'</div>'+section('Create from a template')+'<div class="cards">'+Object.keys(DATA.options).map(k=>block(k,'waypoints','<p>'+h(presetNotes[k])+'</p>'+btn('Create copy','preset:'+k,'plus'))).join('')+'</div>'}
const presetNotes={'Blood surge':'Direct Exsanguinate, five supports and the endgame damage route. Bonestorm is off.','Blood rush':'Direct Exsanguinate with Chain II for clearing packs. Bonestorm is off.',Boss:'Five supports on both main spells. Longer casts, higher hits. Compare against Endgame with your own gear.',Mapping:'Five supports with Chain II for coverage. Additional chains are excluded from the single-target model.',Endgame:'123 points. Physical boss damage and clear with higher resource costs.',LowerLife:'Three swaps for less pressure on life.',Balanced:'Avoid Sacrificial Blood and Overzealous.',Guard:'Delay life loss with Grasping Wounds.',Wand:'Offering Wand, Grasping Wounds and Crimson Power.',Jewel:'Socket near Remnant Attraction. Equip your own jewel.',Extend:'Keep the saved physical 93 and add 30.',Original:'93 points from the first audited physical route.',Frost:'93-point cold comparison with Ice Nova selected.','Atlas 3':'93-point historical route from the original Atlas.'};
function settings(enc=false){
 let obj=enc?target:cfg,v=enc?B.enc:B.base;
 if(B.sheet)obj=Object.fromEntries(Object.entries(obj).filter(([k])=>enc?['arm','cold','chaos','elements','cast'].includes(k):!['quest','charm'].includes(k)));
 dialog(enc?'Encounter assumptions':'Edit character',(enc?'': '<label>Build name<input id="rename" maxlength="65" value="'+h(B.name)+'"></label><label '+(B.sheet?'style="display:none"':'')+' class="row gap"><input type="checkbox" id="ascended" '+(B.ascended?'checked':'')+'> Blood Mage ascended · free Sanguimancy</label>')+'<div class="form gap">'+Object.entries(obj).map(([k,[n,x,l,u]])=>'<label>'+(B.sheet&&!enc&&['int','dex','str'].includes(k)?n.replace('Additional','Base'):n)+'<input type="number" step="any" min="'+l+'" max="'+u+'" id="set_'+k+'" value="'+v[k]+'"></label>').join('')+'</div>'+(enc?note(B.sheet?'Enter the target’s effective armour and resistances. Active time sets the share of the fight spent attacking or casting.':'Use pre-curse armour. Set resistance after exposure. The model assumes full curse uptime. Enter actual pickup rate including extra spawns. Leech uptime is independent of casting time.'):note(B.sheet?'Enter pre-gear attributes and campaign bonuses. Life and mana adjustments add to your manual hit profile. Character level affects equipment requirements.':'Enter campaign rewards once. Life and mana adjustments add flat values before percentage modifiers. Use base mana regeneration before increased regeneration. Elemental penalty is subtracted from each elemental resistance.')+'<label>Character notes<textarea id="notes" rows="3" maxlength="5000">'+h(B.notes)+'</textarea></label>'),btn('Apply changes','applySettings','','red'));
 $('dialog').querySelector('[data-do="applySettings"]').onclick=()=>{let out={...v};for(let [k,[n,x,l,u]] of Object.entries(obj)){let el=$('set_'+k);if(!el.value||!el.checkValidity()||(!['rolls','delay','pickup','baseReg'].includes(k)&&!Number.isInteger(+el.value)))return die('Check '+n+' ('+l+'–'+u+').');out[k]=+el.value}
 commit(b=>{if(enc)b.enc=out;else{b.base=out;b.name=$('rename').value.trim()||'Blood Mage';b.notes=$('notes').value;b.ascended=$('ascended').checked}})}
}
