const exampleItem=(name,stats)=>({name,stats,raw:'',notes:'Illustrative rolls for testing. Verify availability in game.',unread:[]});
const tryouts={
 'Main hand':[['Sanguine Wand',{spell:95,physicalLv:3,crit:46,speed:12}],['Winter Wand',{cold:95,coldLv:3,speed:29,crit:55}],['Offering Wand',{spell:105,levels:2,speed:22}]],
 'Off hand':[['Ivory Focus',{es:282,spell:69,speed:16}],['Gilded Shield',{armour:632,block:26,life:112,fire:40}],['Crystal Focus',{es:182,levels:1,crit:52}]],
 Helmet:[['Velvet Hood',{es:321,int:30,ice:41,life:89}],['Great Helm',{armour:565,life:160,str:34,chaos:25}],['Woven Hood',{evasion:435,es:125,light:38,fire:35}]],
 'Body armour':[['Occult Raiment',{es:420,spell:42,life:105,ice:32}],['Astral Robe',{es:750,life:102,fire:39,chaos:27}],['Iron Cuirass',{armour:1920,life:184,str:35,fire:37,light:41}]],
 Gloves:[['Silk Gloves',{es:172,life:112,ice:39,light:40}],['Ember Mitts',{es:95,crit:30,life:107,fire:36}],['Scale Gauntlets',{armour:264,evasion:214,life:139,str:30}]],
 Boots:[['Velvet Slippers',{es:165,move:35,life:96,light:37}],['Trail Boots',{evasion:355,life:110,ice:39,move:30}],['Iron Greaves',{armour:360,life:132,chaos:30,move:25}]],
 Amulet:[['Bloodstone Amulet',{levels:2,spell:38,bonus:28,life:80}],['Moon Amulet',{spirit:43,life:126,int:31,speed:16}],['Solar Amulet',{str:39,dex:26,int:23,crit:51,ice:35}]],
 Belt:[['Leather Belt',{life:166,str:36,ice:40,light:41}],['Chain Belt',{life:111,chaos:33,fire:45,manaReg:43}],['Fine Belt',{life:124,str:35,dex:33,light:43}]],
 'Ring I':[['Opal Ring',{life:86,speed:17,manaReg:38,ice:36}],['Amethyst Ring',{life:104,chaos:30,light:41,fire:40}],['Coral Ring',{life:127,str:32,dex:26,light:40}]],
 Jewel:[['Ruby',{phys:14,bonus:13}],['Sapphire',{speed:5,crit:15}],['Emerald',{move:2,pctES:15}]]
};
tryouts['Ring II']=tryouts['Ring I'];
const atkItems={'Main hand':[['Longbow',{wPhys:256,wSpeed:1.42,wCrit:8,two:1}],['Storm Bow',{wPhys:120,wLight:145,wSpeed:1.6,wCrit:6,two:1}],['War Hammer',{wPhys:282,wSpeed:1.12,wCrit:9}]],'Off hand':[['Barbed Quiver',{atkPhys:18,atkSpeed:15,atkCrit:20}],['Ice Quiver',{atkCold:28,atkCrit:32}],['Tower Shield',{armour:534,block:26,life:105}]],Amulet:[['Stone Amulet',{attack:32,bonus:28,life:80}]],'Ring I':[['Iron Ring',{atkPhys:15,atkLight:16,life:88}]],Gloves:[['Hide Gloves',{atkSpeed:15,atkCold:21,life:104}]],'Body armour':[['Hunter Coat',{evasion:1470,life:123,atkSpeed:10}]]};
atkItems['Ring II']=atkItems['Ring I'];
let focusSlot='Body armour',offers=[],orderBy='source';
const slotOrder=['Main hand','Helmet','Body armour','Gloves','Boots','Off hand','Amulet','Ring I','Ring II','Belt'];
const same=(a,b)=>JSON.stringify(a??null)===JSON.stringify(b??null);
const isQuiver=i=>/quiver/i.test(i?.name||'');
function put(b,k,it){if(it)b.gear[k]=clone(it);else delete b.gear[k]}
function applyTrial(b,keep=false){
 let copy=clone(b);
 for(let [slot,it] of Object.entries(b.trial||{})){
 let old=copy.gear[slot];
 if(keep&&old&&!same(it,old)&&!copy.stash.some(o=>o.slot===slot&&same(o.item,old)))copy.stash.push({slot,item:old});
 put(copy,slot,it)
 }
 delete copy.trial;return copy
}
function stage(k,it){
 commit(b=>{
 b.trial??={};
 const set=(slot,item)=>{if(same(item,b.gear[slot]))delete b.trial[slot];else b.trial[slot]=item?clone(item):null};
 set(k,it);
 if(k==='Main hand'){
 const off=applyTrial(b).gear['Off hand'];
 if(twoHands(it)&&!isQuiver(off))set('Off hand',null)
 }
 },k+' preview updated.')
}
function slotButton(k,c){
 const it=c.gear[k],dirty=!same(it,B.gear[k]),on=k===focusSlot;
 return '<button class="socket '+(on?'selected ':'')+(dirty?'changed':'')+'" aria-pressed="'+on+'" data-do="socket:'+k+'" title="'+h(it?.name||k)+'">'+medal(slots[k][0])+'<span><small>'+h(k)+(dirty?' ◆':'')+'</small><b>'+h(it?.name||'Empty')+'</b></span></button>'
}
function difference(v,b,precision=0){let d=v-b;return '<span class="'+scaleColor('rate',d)+'">'+(Math.abs(d)<.005?'—':sign(d,precision)+(b>0?' ('+sign(100*d/b,1)+'%)':''))+'</span>'}
function resultRows(c,s,keys){
 return keys.map(k=>{
 const prec=['balance','mbal','block','uses'].includes(k)?1:k==='crit'?2:0,d=s[k]-c[k];
 return '<div class="statgrid"><span>'+h(labels[k])+'</span><span>'+fmt(c[k],prec)+'</span><b>'+fmt(s[k],prec)+'</b><span class="'+scaleColor(k,d)+'">'+(Math.abs(d)<.005?'—':sign(d,prec))+'</span></div>'
 }).join('')
}
function damageDetail(){
 let c=applyTrial(B),s=evaluate(c);
 let z=s.main?.hit?s.main:null;
 let info=z?'<h3>'+h(z.name)+'</h3><p>Expected damage for one landed hit, including critical strikes and enemy mitigation.</p>'+damageNames.map((k,i)=>row(k,fmt(z.parts?.[i]||0,2))).join('')+
 row('Average hit',fmt(s.hit,2))+row('Critical chance',fmt(s.crit,2)+'%')+row('Direct hit DPS',fmt(s.rate,2)):'<p>No active damaging skill.</p>';
 if(z&&!c.sheet)info+=row('Effective skill level',z.lv)+row('Cast time',fmt(z.seconds,3)+' s')+row('Life cost'+(z.name===BO?' / s':''),fmt(z.lifeCost,1))+row('Mana cost'+(z.name===BO?' / s':''),fmt(z.manaCost,1));
 if(c.sheet&&z)info+=row('Uses per second',fmt(z.uses,3))+row('Hit chance',fmt(c.sheet.accuracy,1)+'%')+row('Hits per use',fmt(c.sheet.overlap,2))+note('Direct DPS = average hit × uses per second × chance to hit × hits per use. The model uses your pre-gear values and equipment. Check all unrecognized lines and local weapon rolls.');
 if(z?.name===BO&&!s.cycle)info+=note('Direct Bonestorm counts one landed projectile per channel step without release time. Use the combined rotation to include release and misses.');
 if(s.cycle)info+='<h3 class="gap">Two-spell rotation</h3>'+row('Exsanguinate',fmt(s.g[EX].hit))+row('Landed volley',fmt(s.g[BO].hit*c.enc.steps*c.enc.hit/100))+row('Corrupted Blood consumed',fmt(s.consume))+row('Seconds per cycle',fmt(s.duration,3))+row('Rotation DPS',fmt(s.cycle));
 info+=row('Active time',c.enc.cast+'%')+row('Projected DPS',fmt(s.projected,2))+note('Projected DPS = '+(s.cycle?'rotation':'direct hit')+' DPS × active time. This assumes uninterrupted resources during active windows. No extra damage for chain overlap, minions, ailments, triggers or unspent Corrupted Blood. Enemy armour uses an average-hit approximation per critical state.')+
 '<h3 class="gap">Checks</h3>'+s.warnings.map(q=>note(q.msg,q.sev===2)).join('')+
 Object.entries(c.gear).filter(([k,it])=>it.unread.length).map(([k,it])=>'<details><summary>'+h(k)+'</summary>'+it.unread.map(h).join('<br>')+'</details>').join('')+
 (s.other.length?note(s.other.length+' passives have unscored effects. Review them in Overview.'):'');
 dialog('Projection details',info)
}
function loadOffers(c){
 let k=focusSlot,accept=slot=>slot===k||slot.startsWith('Ring ')&&k.startsWith('Ring ');
 let pool=[],seen=new Set();
 function push(it,src){let id=JSON.stringify(it);if(seen.has(id))return;seen.add(id);
 let temp={...c,gear:{...c.gear}};put(temp,k,it);
 if(k==='Main hand'&&twoHands(it)&&!isQuiver(temp.gear['Off hand']))delete temp.gear['Off hand'];
 let s=evaluate(temp);pool.push({it,src,s,active:same(it,c.gear[k])})}
 push(B.gear[k]||null,'Equipped');
 if(!same(B.gear[k],c.gear[k]))push(c.gear[k]||null,'Preview');
 for(let {slot,item}of B.stash)if(accept(slot))push(item,'Stash');
 for(let x of profiles)if(x!==B&&x.gear[k])push(x.gear[k],x.name);
 const extras=B.sheet?.type==='attack'?atkItems[k]||[]:[],normal=B.sheet?.type==='attack'&&['Main hand','Off hand'].includes(k)?[]:tryouts[k]||[];
 for(let [name,stats]of [...extras,...normal])push(exampleItem(name,stats),'Example');
 if(orderBy!=='source')pool.sort((a,b)=>b.s[orderBy]-a.s[orderBy]);
 return pool
}
function itemOption({it,src,s,active},i){
 let differences=['life','es','armour','evasion'].filter(k=>s[k]!==A[k]);
 return '<article class="option '+(active?'selected':'')+'"><div class="between"><small class="origin">'+h(src)+'</small>'+(active?ico('check'):'')+'</div><h4>'+h(it?.name||'Empty slot')+'</h4>'+
 '<div class="rolls">'+(it?Object.entries(it.stats).filter(([k,v])=>v).map(([k,v])=>'<span>'+h(fields[k])+' <b>'+sign(v,2)+'</b></span>').join(''):'')+'</div>'+
 '<div class="impact"><b>'+fmt(s.projected)+' DPS</b> '+difference(s.projected,A.projected)+'<small>'+(differences.length?differences.map(k=>sign(s[k]-A[k],0)+' '+({life:'life',es:'ES',armour:'armour',evasion:'evasion'})[k]).join(' · '):'No change to base defenses')+'</small>'+(s.warnings.some(x=>x.sev===2)?'<small class="bad">Check requirements or costs</small>':'')+'</div><div class="row">'+btn(active?'In preview':'Try on','tryOption:'+i,active?'check':'',active?'wide toggled':'wide')+(it?btn('','modify:'+i,'pencil'):'')+'</div></article>'
}
function armoury(){
 const c=applyTrial(B),s=evaluate(c),count=Object.keys(B.trial||{}).length,k=focusSlot;
 offers=loadOffers(c);
 const mode=B.sheet?'<button class="wide" data-do="sheet">'+ico('pencil')+h(B.sheet.skill)+' · Edit hit model</button>':
 '<select aria-label="DPS skill" id="damageSkill">'+opts([...(A.g[EX]?.hit&&A.g[BO]?.hit?[['cycle','Exsanguinate + Bonestorm']]:[]),...Object.values(A.g).filter(z=>z.rate).map(z=>[z.name,z.name+' · direct']),...(!A.rate?[['empty','Add a damaging skill in Gems']]:[])],A.cycle?'cycle':A.main?.name)+'</select>';
 const warn=s.warnings,high=warn.some(x=>x.sev===2),lost=A.main?.name!==s.main?.name||!!A.cycle!==!!s.cycle;
 const chk=lost?'Damage source changed. Review skill requirements.':high?warn.find(x=>x.sev===2).msg:warn[0]?.msg||'Modeled requirements met.';
 return '<div class="labtop between"><div><div class="eyebrow">'+h(B.sheet?B.sheet.hero:B.ascended?'Witch  ·  Blood Mage':'Witch')+' &nbsp; / &nbsp; Level '+B.base.lvl+'</div><h1>'+h(B.name)+'</h1></div><div class="wrap">'+btn('Edit character','settings','pencil')+btn('Encounter','encounter','sliders-horizontal')+'</div></div>'+
 '<div class="lab"><div class="closet"><div class="canvasGear"><div class="rack">'+slotOrder.slice(0,5).map(k=>slotButton(k,c)).join('')+'</div><div class="rack">'+slotOrder.slice(5).map(k=>slotButton(k,c)).join('')+'</div></div>'+
 '<div class="fitBar between"><div class="row">'+ico('layers')+'<span>'+(count?count+' staged '+(count===1?'change':'changes'):'Select a slot to try gear')+'</span></div><div class="wrap">'+(count?btn('Reset','resetTrial','rotate-ccw','subtle')+btn('Equip set','equipSet','check')+btn('Save as build','saveSet','copy','red'):btn('All equipment','tab:Equipment','boxes'))+'</div></div></div>'+
 '<section class="results"><div class="between"><h3>'+ico('activity')+' Projected DPS</h3>'+btn('Details','breakdown','info','subtle')+'</div>'+
 '<div class="total" aria-live="polite">'+fmt(s.projected)+' '+(count?difference(s.projected,A.projected):'<span class="dim">Single target</span>')+'</div>'+mode+
 '<div class="duty"><label for="activePct">Active time</label><input type="range" min="0" max="100" value="'+B.enc.cast+'" id="activePct"><b id="dutyValue">'+B.enc.cast+'%</b></div>'+
 '<div class="statgrid stathead"><span>Stat</span><span>Equipped</span><span>Preview</span><span>Change</span></div>'+
 resultRows(A,s,['projected','hit','crit','life','es','armour','evasion','free'])+
 '<details><summary>Resistances & resources</summary>'+resultRows(A,s,['fire','ice','light','chaos','balance','mbal','mana','str','dex','int','move','block'])+'<small>Resistances shown before caps. Net recovery excludes incoming damage.</small></details>'+
 '<button class="hint '+(high||lost?'bad':warn.length?'gold':'good')+'" data-do="breakdown">'+ico(warn.length||lost?'triangle-alert':'circle-check')+'<span>'+h(chk)+'</span></button></section></div>'+
 '<div class="bench between"><div><h2>'+h(k)+'</h2><small>Each option includes your other staged items. Changes compare with equipped gear.</small></div><div class="wrap"><select id="rankItems" aria-label="Sort items">'+opts([['source','By source'],['projected','Highest DPS'],['pool','Most life + ES'],['armour','Most armour'],['evasion','Most evasion']],orderBy)+'</select>'+btn('Remove','emptySlot','minus','subtle')+btn('Custom item','makeItem','plus')+btn('Paste item','trialPaste','clipboard-paste','red')+'</div></div>'+
 '<div class="options">'+offers.map(itemOption).join('')+'</div><p class="tiny gap">Example items use hypothetical rolls. Verify affixes, sockets and special effects in game. Use Equipment for jewels, charms, flasks and stash management. Only equipped items affect other pages.</p>'
}
function mountArmoury(){
 $('rankItems').onchange=e=>{orderBy=e.target.value;render()};
 if($('damageSkill'))$('damageSkill').onchange=e=>{const n=e.target.value;commit(b=>{b.direct=n!=='cycle';b.main=b.direct?n:EX})};
 const el=$('activePct');
 el.oninput=()=>{$('dutyValue').textContent=el.value+'%';const c=applyTrial(B);c.enc.cast=Number(el.value);document.querySelector('.total').textContent=fmt(evaluate(c).projected)+' DPS'};
 el.onchange=()=>{commit(b=>b.enc.cast=+el.value);$('activePct').focus({preventScroll:true})}
}
function labAction(k,arg){
 switch(k){
 case 'socket':focusSlot=arg;render();if(innerWidth<=850)document.querySelector('.bench').scrollIntoView({block:'start'});break;
 case 'tryOption':stage(focusSlot,offers[arg].it);document.querySelector('.results').scrollIntoView({block:'nearest'});break;
 case 'emptySlot':stage(focusSlot,null);break;
 case 'modify':itemEdit(focusSlot,false,offers[arg].it,true);break;
 case 'makeItem':case 'trialPaste':itemEdit(focusSlot,k==='trialPaste',{name:'',stats:{},notes:'',unread:[],raw:''},true);break;
 case 'resetTrial':commit(b=>delete b.trial,'Preview cleared');break;
 case 'equipSet':commit(b=>{let c=applyTrial(b,true);delete b.trial;Object.assign(b,c)},'Equipped set. Previous items are in the stash.');break;
 case 'saveSet':dialog('Save preview as a build','<label>New build name<input id="copyName" maxlength="65" value="'+h(B.name.slice(0,50)+' · Alternate')+'"></label>'+note('Creates a separate character with the preview equipped. Your original stays unchanged.'),btn('Save build','confirmSet','copy','red'));break;
 case 'confirmSet':{let c=applyTrial(B,true);c.name=$('copyName').value.trim()||'Alternate';add(c);toast('New build saved.');break}
 case 'breakdown':damageDetail();break;
 case 'sheet':sheetEdit();break;
 }
}
