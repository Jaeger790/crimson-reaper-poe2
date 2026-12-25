// Class roots use the six regular starts included in the original export.
const classes={
 Witch:['54447',7,7,15,'Spell','Physical','4739'],Sorceress:['54447',7,7,15,'Spell','Cold','4739'],
 Warrior:['47175',15,7,7,'Melee','Physical','3936'],Ranger:['50459',7,15,7,'Projectile','Lightning','56651'],
 Shadow:['44683',7,11,11,'Spell','Chaos','52980'],Monk:['44683',7,11,11,'Melee','Cold','10364'],Huntress:['50459',7,15,7,'Projectile','Physical','56651'],
 Mercenary:['50986',11,11,7,'Projectile','Fire','59915'],Duelist:['50986',11,11,7,'Melee','Physical','59779'],
 Druid:['61525',11,7,11,'Spell','Fire','50084']
};
const profession=b=>b.profession||'Witch';
const types=['Physical','Fire','Cold','Lightning','Chaos'];
const skillKinds=['Melee','Projectile','Spell','Area spell','Projectile spell'];
const customSpec={
 min:['Minimum damage',400,0,1000000],max:['Maximum damage',800,0,1000000],scale:['Base effectiveness %',100,0,5000],
 time:['Seconds per use',.9,.01,60],crit:['Base crit %',8,0,100],accuracy:['Hit chance %',100,0,100],
 hits:['Hits per use',1,.01,100],mana:['Mana per use',16,0,100000],life:['Life per use',0,0,100000],
 inc:['Other increased %',0,-100,5000],speed:['Other speed %',0,-100,5000],pen:['Penetration %',0,0,100],
 extra:['Additional DPS',0,0,100000000]
};
const defenseSpec={impact:['Incoming hit',2000,1,10000000],accuracyIn:['Enemy accuracy',500,1,100000],attackRate:['Hits attempted / s',1.5,.01,100],hp:['Target life',250000,1,1000000000],lightningRes:['Target lightning res %',40,-100,100],fireRes:['Target fire res %',40,-100,100]};
const scenario=b=>({...defaults(defenseSpec),kind:'Physical',avoidable:true,...b.scenario});
function technique(b){
 const [,,,,kind,type]=classes[profession(b)];
 return {kind,type,name:type+' '+kind.toLowerCase(),...defaults(customSpec),links:Array.from({length:5},()=>({name:'',more:0,speed:0,cost:100})),...b.tech}
}
function classBuild(prof){
 let b=fresh();b.profession=prof;b.ascended=false;b.gems=[];b.tree={normal:[classes[prof][6]],asc:[]};
 b.tech=technique(b);let isSpell=b.tech.kind.includes('pell');
 b.name=prof+' · '+b.tech.type;b.notes='Illustrative starting loadout. Use Custom skill for your own base values. The regular tree uses the shared class start from the saved atlas. Only Blood Mage has a dedicated ascendancy tree.';
 if(!isSpell){
 let ranged=b.tech.kind==='Projectile';
 b.gear['Main hand']={name:ranged?'Training bow':'Practice mace',stats:{attack:80,attackSpeed:15,weapon:125},notes:'',raw:'',unread:[]};
 b.gear['Off hand']={name:ranged?'Quiver':'Tower shield',stats:ranged?{projectile:35}:{block:30,armour:1200},notes:'',raw:'',unread:[]};
 b.gear['Body armour']={name:ranged?'Leather jacket':'Plate',stats:{[ranged?'evasion':'armour']:2500,life:155,fire:38,chaos:24},notes:'',raw:'',unread:[]};
 }
 return b
}
function checkCombat(b,number,str){
 check(typeof profession(b)==='string'&&Object.hasOwn(classes,profession(b)),'Unknown class.');
 check(profession(b)==='Witch'||(!b.ascended&&!b.tree.asc.length),'Only the Witch can use the Blood Mage tree.');
 const valid=(obj,spec)=>Object.entries(spec).every(([k,[,,lo,hi]])=>number(obj[k],lo,hi));
 if(b.tech!==undefined){let m=b.tech;check(m&&str(m.name,70)&&skillKinds.includes(m.kind)&&types.includes(m.type)&&valid(m,customSpec)&&m.max>=m.min&&Array.isArray(m.links)&&m.links.length===5&&m.links.every(x=>str(x.name,60)&&number(x.more,-100,2000)&&number(x.speed,-100,2000)&&number(x.cost,0,1000)),'Check the custom skill, damage range and supports.')}
 if(b.path!==undefined)check(!b.ascended&&b.path&&pathsByClass[profession(b)].includes(b.path.name)&&b.path.name!=='Blood Mage'&&Array.isArray(b.path.entries)&&b.path.entries.length<=8&&b.path.entries.every(v=>str(v.label,90)&&str(v.key)&&Object.hasOwn(fields,v.key)&&number(v.value)),'Invalid ascendancy modifiers.');
 if(b.rotation!==undefined)check(typeof b.rotation==='boolean');
 if(b.fightLength!==undefined)check(number(b.fightLength,1,120));
 if(b.scenario!==undefined)check(b.scenario&&valid(b.scenario,defenseSpec)&&types.includes(b.scenario.kind)&&typeof b.scenario.avoidable==='boolean','Invalid encounter.')
}
function techniqueResult(b,a,arm,enc){
 let m=b.tech,spell=m.kind.includes('pell'),projectile=m.kind.startsWith('Projectile'),t=types.indexOf(m.type),sc=scenario(b);
 const more=m.links.reduce((p,v)=>p*pct(v.more),1),speed=m.links.reduce((p,v)=>p*pct(v.speed),1),cost=m.links.reduce((p,v)=>p*v.cost/100,1);
 const base=((m.min+m.max)/2+(spell?(t===0?a.flat:0):a.weapon+((a.weaponMin||0)+(a.weaponMax||0))/2))*m.scale/100;
 const inc=a.globalDamage+(spell?a.spell:a.attack)+(projectile?a.proj+a.projectile:0)+(m.kind==='Melee'?a.melee:0)+(m.kind==='Area spell'?a.area:0)+[a.phys,a.flameDmg+a.elem,a.cold+a.elem,a.lightDmg+a.elem,a.chaosDmg][t]+m.inc;
 const chance=clamp(m.crit*pct((spell?a.crit:a.attackCrit)+a.globalCrit),0,100);
 const resist=[0,sc.fireRes,enc.cold,sc.lightningRes,enc.chaos][t];
 const [raw,hit,uses,rate]=vector(4,core.custom(base,inc,more*(spell?a.moreSpellFactor:1),t===0,arm,resist,m.pen+(t===2?a.coldPen:0),chance,2+(a.bonus+(spell?a.spellBonus:0)+a.unique*enc.boss)/100,
  pct((spell?a.speed:a.attackSpeed)+a.skillSpeed+m.speed)*speed,m.time,m.hits,m.accuracy,m.extra));
 return {name:m.name,hit,chance,rate,uses,seconds:uses?1/uses:0,lifeCost:m.life*cost,manaCost:m.mana*cost,inc,raw,spell}
}
function defence(b,a,life,es,res){
 const sc=scenario(b),idx=types.indexOf(sc.kind);
 const values=vector(31,core.defence(life,es,a.armour,a.armourP,a.evasion,a.evP,a.block,a.blockP,sc.avoidable,sc.accuracyIn,sc.impact,...res,sc.attackRate,idx));
 const [armour,evasion,block,evade,avoid,exposure]=values;
 const perType=types.map((type,i)=>{
  const [limit,taken,ehp,cap,p]=values.slice(6+i*5);
  return {type,limit,taken,ehp,avoid,cap,p}
 });
 const test=perType[idx];
 return {perType,test,armour,evasion,block,evade,physicalMax:perType[0].limit,elementalMax:Math.min(...perType.slice(1,4).map(x=>x.limit)),chaosMax:perType[4].limit,ehp:test.ehp,taken:test.taken,exposure}
}
function inputGrid(spec,values){
 return '<div class="form gap">'+Object.entries(spec).map(([k,[label,,min,max]])=>'<label>'+h(label)+'<input type="number" step="any" required min="'+min+'" max="'+max+'" id="v_'+k+'" value="'+values[k]+'"></label>').join('')+'</div>'
}
function readGrid(spec){return Object.fromEntries(Object.keys(spec).map(k=>[k,+$('v_'+k).value]))}
function customEditor(){
 let t=technique(B);
 dialog('Custom primary skill','<p>Use base values before gear and other modifiers. For an attack, include the average weapon range here or enter the added damage on your weapon. Choose one damage type after conversion.</p><div class="supportgrid"><label>Name<input id="tname" maxlength="70" value="'+h(t.name)+'"></label><label>Scaling<select id="tkind">'+opts(skillKinds,t.kind)+'</select></label><label>Damage<select id="ttype">'+opts(types,t.type)+'</select></label></div><div id="techStats" class="gap"></div>'+inputGrid(customSpec,t)+'<h3>Support modifiers</h3><p>Each socket multiplies damage, speed and costs independently. Use negative values for less damage or speed. Leave costs at 100 for no change.</p>'+t.links.map((x,i)=>'<div class="form gap"><label>Support '+(i+1)+'<input maxlength="60" id="tn'+i+'" value="'+h(x.name)+'"></label>'+['more','speed','cost'].map((k,j)=>'<label>'+['More damage %','More speed %','Cost factor %'][j]+'<input type="number" required min="'+(j===2?0:-100)+'" max="'+(j===2?1000:2000)+'" step="any" id="t'+k+i+'" value="'+x[k]+'"></label>').join('')+'</div>').join('')+note('Enter final base costs for the skill, including any Blood Mage life cost. Additional DPS is fixed before uptime. Skill levels, quality, extra damage, ailments, triggers and conditional effects require manual inputs here. Native buffs and curses remain active.'),btn('Set primary','setTech','check','red'));
 const read=()=>({name:$('tname').value.trim()||'Custom skill',kind:$('tkind').value,type:$('ttype').value,...readGrid(customSpec),links:t.links.map((x,i)=>({name:$('tn'+i).value,more:+$('tmore'+i).value,speed:+$('tspeed'+i).value,cost:+$('tcost'+i).value}))});
 const preview=()=>{let tech=read(),s=evaluate({...B,tech});$('techStats').innerHTML=tech.max<tech.min?note('Maximum must equal or exceed minimum.',true):row('Projected DPS',fmt(s.dps))+deltaRow(s,A,['dps','hit','balance','mbal'])};
 $d.querySelectorAll('input,select').forEach(e=>e.oninput=preview);preview();
 $d.querySelector('[data-do="setTech"]').onclick=()=>{if($d.querySelector(':invalid'))return $d.querySelector(':invalid').reportValidity();commit(b=>b.tech=read())}
}
function heroMotion(){return '<span class="embers" aria-hidden="true">'+Array.from({length:30},(_,i)=>'<i style="left:'+((i*41)%100)+'%;animation-delay:-'+(i*.7)+'s;animation-duration:'+(4+i%6)+'s"></i>').join('')+'</span>'}
function battlePage(){
 let s=scenario(B);
 return title('Combat','Test your character against a single target. Adjust incoming hits to see which defences matter most.',btn('Replay fight','replay','activity','red')+btn('Encounter','encounter','sliders-horizontal')+btn('Custom skill','custom','gem'))+
 '<div id="battle" aria-live="polite"></div>'+block('Test conditions','sliders-horizontal','<div class="duo"><label>Incoming damage type<select id="damageKind">'+opts(types,s.kind)+'</select></label><label class="row"><input type="checkbox" id="avoidable" '+(s.avoidable?'checked':'')+'>Allow evasion and block</label></div>'+inputGrid(defenseSpec,s)+'<div class="wrap gap">'+btn('Save scenario','scenario','check','red')+btn('Reset preview','tab:Combat','rotate-ccw')+'</div><small class="gap">Preview updates as you type. Save to apply these conditions to gear, build comparisons and exports.</small>')+
 '<details class="panel gap"><summary>How to read this simulation</summary><p>Projected DPS multiplies the boss cycle or selected single-skill rate by casting uptime. Time to kill assumes unlimited sustain and steady damage. Resource warnings matter. Effective hit pool averages avoidance over repeated identical hits. It excludes healing and recharge. A maximum hit is the lethal threshold at full life and shield before avoidance. Chaos consumes two shield per point.</p><p>Physical reduction = armour ÷ (armour + 10 × damage), capped at 90%. Resistances cap at 75%. Evasion uses 0.95 × evasion ÷ (evasion + 4 × accuracy). Block caps at 50%. Toggle both off for unavoidable hits. Other defence layers, conditional effects and game rounding are excluded.</p>'+link('https://gamerscalc.com/poe2/ehp/formula/','Defence model')+'</details>'
}
function mountBattle(){
 function read(){return {kind:$('damageKind').value,avoidable:$('avoidable').checked,...readGrid(defenseSpec)}}
 $('page').querySelector('[data-do="replay"]').onclick=()=>{let bad=$('page').querySelector(':invalid');if(bad)return bad.reportValidity();openReplay(read())};
 function simulate(){
 if($('page').querySelector(':invalid')){$('battle').innerHTML=note('Check test conditions before running the preview.',true);return}
 let sc=read(),s=evaluate({...B,scenario:sc}),t=s.test,ttk=s.dps?sc.hp/s.dps:Infinity;
 $('battle').innerHTML='<div class="metrics">'+metric('swords','Projected DPS',fmt(s.dps),s.cycle?'Blood rotation':s.main?.name||'No active skill','#ebbf83')+metric('crosshair','Time to kill',s.dps?fmt(ttk,2)+' s':'—',fmt(sc.hp)+' target life','#df6e78')+metric('shield','Effective hit pool',fmt(s.ehp),sc.kind+' · '+fmt(t.avoid*100,1)+'% avoided','#90cdec')+metric('heart','Incoming DPS',fmt(s.exposure),fmt(t.taken)+' per landed hit','#84cbb4')+'</div>'+
 note(t.taken>=t.p?'Lethal hit if it lands.':'You survive one landed hit from full resources.',t.taken>=t.p)+'<details class="panel mb"><summary>Hit limits and defences</summary><div class="split mb">'+block('Hit thresholds','shield','<div class="tablewrap"><table><tr><th>Type</th><th>Max hit</th><th>Taken</th><th>Effective HP</th></tr>'+s.perType.map(x=>'<tr class="'+(x.type===sc.kind?'gold':'')+'"><td>'+x.type+'</td><td>'+fmt(x.limit)+'</td><td class="'+(x.taken>=x.p?'bad':'good')+'">'+fmt(x.taken)+'</td><td>'+fmt(x.ehp)+'</td></tr>').join('')+'</table></div>')+
 block('Impact preview','activity',row('Armour · Evasion',fmt(s.armour)+' · '+fmt(s.evasion))+row('Damage reduction',fmt((1-t.cap)*100,1)+'%')+row('Pool after one landed hit',fmt(Math.max(0,t.p-t.taken)))+'<div class="bar"><i style="--c:var(--green);width:'+clamp(100*(1-t.taken/t.p),0,100)+'%"></i></div>'+row('Life net before hits',sign(s.balance)+'/s')+row('Mana net',sign(s.mbal)+'/s')+note(t.taken>=t.p?'Lethal hit if it lands.':'You survive one landed hit from full resources.',t.taken>=t.p))+'</div></details>'+smallWarn(s)
 }
 $('page').querySelectorAll('input,select').forEach(x=>x.oninput=simulate);
 $('page').querySelector('[data-do="scenario"]').onclick=()=>{let bad=$('page').querySelector(':invalid');if(bad)return bad.reportValidity();commit(b=>b.scenario=read(),'Simulation settings saved')};simulate()
}
