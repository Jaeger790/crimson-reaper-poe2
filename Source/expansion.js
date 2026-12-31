// PoE2DB level effects for direct hits, 13 Dec 2026. Rows are
// [level, required level, Int, mana, damage range or base %, Str, Dex, optional finisher %].
const extended=GEM_DATA;
const styleData={
 'Dagger Stab':['Dagger','melee','Basic strike with one dagger.'],
 'Sword Slash':['Sword','melee','Initial slash only. Excludes secondary stance effects.'],
 Spark:['Lightning','projectile','One spark connects per cast. Extra projectiles and cold infusion are excluded.'],
 Arc:['Lightning','projectile','Initial arc only. No lightning infusion or return chains.'],
 Fireball:['Fire','projectile','One projectile hit, excluding extra firebolts and overlapping explosions.'],
 Firestorm:['Fire','area','One bolt per cast. Additional impacts, storms and infusions are excluded.'],
 'Ember Fusillade':['Fire','area','One ember per cast, without release delay or infusion.'],
 Frostbolt:['Cold','projectile','One projectile hit. Terrain explosions are separate.'],
 Comet:['Cold','area','One direct cold impact. Excludes infusion and echo.'],
 'Frost Wall':['Cold','area','One crystal hit per use, with a three-second sustained cooldown.'],
 'Essence Drain':['Chaos','projectile','Projectile hit only. Decay and the non-stacking debuff require separate estimates.'],
 'Ball Lightning':['Lightning','projectile','One connecting bolt per cast. Extra pulses and infusion are excluded.'],
 'Eye of Winter':['Cold','projectile','Single shard only. No additional shards or critical weakness.'],
 'Lightning Warp':['Lightning','area','One explosion, assuming a valid target every time.'],
 'Lightning Arrow':['Bow','ranged','Initial arrow only. Excludes beams.','Lightning',.8],
 'Ice Shot':['Bow','ranged','Initial arrow only. Excludes secondary cone.','Cold',.8],
 'Gas Arrow':['Bow','ranged','Arrow only, excluding the gas cloud, poison and detonation.'],
 'Tornado Shot':['Bow','ranged','Impact only. No copied projectiles or tornado damage over time.'],
 Boneshatter:['Mace','melee','Initial strike only, excluding stun shockwaves.'],
 Earthquake:['Mace','melee','Immediate impact only, excluding delayed aftershocks.'],
 'Rolling Slam':['Mace','melee','First slam only. Use Custom skill for a combined sequence.'],
 'Mace Strike':['Mace','melee','Single basic attack.'],
 'Ice Strike':['Quarterstaff','melee','Average of three strikes, including a slower final strike. No quality scaling.','Cold',.8],
 'Quarterstaff Strike':['Quarterstaff','melee','Single basic attack.'],
 'Falling Thunder':['Quarterstaff','melee','Melee hit without power charges or secondary projectiles.','Lightning',.6],
 'Tempest Flurry':['Quarterstaff','melee','Normal strike only. Combo, triple strike and final strike excluded.','Lightning',.6],
 'Whirling Slash':['Spear','melee','Melee strike only, excluding the whirlwind.'],
 'Spear Stab':['Spear','melee','Single basic attack.'],
 'Crossbow Shot':['Crossbow','ranged','One bolt. Enter effective attacks per second including reloads.']
};
const isAttack=n=>!!extended[n]&&!extended[n].cast;
Object.assign(fields,{flatCold:'Added spell cold',flatFire:'Added spell fire',flatLight:'Added spell lightning',flatChaos:'Added spell chaos',atkCold:'Added attack cold',atkFire:'Added attack fire',atkLight:'Added attack lightning',atkChaos:'Added attack chaos',gainCold:'Extra cold %',two:'Two handed (1 = yes)',aps:'Weapon attacks / s',baseCrit:'Weapon base crit %',weaponMin:'Weapon physical min',weaponMax:'Weapon physical max',hitChance:'Attack hit chance %',atkLv:'Attack skill levels',flameLv:'Fire spell levels',shockLv:'Lightning spell levels',voidLv:'Chaos spell levels',blockP:'Increased block %',firePen:'Fire penetration %',lightPen:'Lightning penetration %',coldPen:'Cold penetration %',elementalAttack:'Elemental attack damage %'});
Object.assign(supports,{'Rapid Attacks II':['dex',1,0,'25% increased attack speed.'],...Object.fromEntries(['Lightning','Fire','Chaos'].map(k=>[k+' Mastery',['int',1,0,'Raise the matching skill level by one.']]))});
for(let [n,r] of Object.entries(extended)){
  let [element,kind,desc]=styleData[n],attack=isAttack(n);
  L[n]=r.rows;
  skills[n]=[attack?'Attack':element,attack?'swords':({Fire:'flame',Cold:'snowflake',Lightning:'zap',Chaos:'ghost'})[element],r.cast||1,r.cc,0,(attack?element+' attack. Enter the final physical damage range, base crit and speed on your main hand. ':'')+desc,attack?['Rapid Attacks II',...(r.rows[0][3]?['Efficiency II']:[])]:['Rapid Casting II',element+' Mastery','Considered Casting']];
}
function extraSkillDamage(z,b,a,enc,arm,sc){
 const n=z.name, [element,kind,,converted,portion=0]=styleData[n],src=extended[n],link=k=>z.links.includes(k);
 const attack=isAttack(n), area=kind==='area',melee=kind==='melee',projectile=kind==='ranged'||kind==='projectile';
 const crit=attack?(a.baseCrit||0):(active(b,'asc').includes('26383')?15:z.crit);
 const p=clamp(crit*pct(attack?a.attackCrit+a.globalCrit:a.crit)/100,0,1);
 const inc=attack?a.globalDamage+a.attack+(melee?a.melee:0):a.spell+(z.lifeCost?a.costSpell:0);
 const speed=attack?(a.aps||0)*src.as/100*pct(a.attackSpeed+a.skillSpeed+(link('Rapid Attacks II')?25:0)):
   pct(a.speed+(link('Rapid Casting II')?20:link('Rapid Casting I')?15:0)+a.full*enc.full/100+a.rs*(1-(1-p)**(4*enc.rolls)))*(link('Considered Casting')?.85:1)/src.cast;
 const more=(attack?1:a.moreSpellFactor)*(link('Considered Casting')?1.35:1)*(area&&link('Concentrated Area')?1.3:1);
 const mult=Math.max(0,2+(a.bonus+(attack?0:a.spellBonus)+a.unique*enc.boss)/100);
 const weight=inc+(projectile?a.proj+a.projectile:0)+(area?a.area:0)+(attack?0:a.recent*(1-(1-p)**(4*enc.rolls)))+a.long*(1-(1-p)**(8*enc.rolls));
 const base=attack?Math.max(0,(a.weaponMin+a.weaponMax)/2+a.weapon)*z.row[4]/100:(z.row[4][0]+z.row[4][1])/2;
 let phys=attack?base*(1-portion):a.flat,other=attack?base*portion:base,t=converted||element;
 const flat=i=>a[(attack?'atk':'flat')+stems[i]]*(attack?z.row[4]/100:1);
 const sources=[phys,flat(1),flat(2),flat(3),flat(4)];
 if(other)sources[damageNames.indexOf(t)]+=other;
 const sum=sources.reduce((a,b)=>a+b,0);
 sources[0]+=sum*a.gain/100;
 sources[1]+=sum*a.gainCold/100+(sources[1]+sources[2]+sources[3])*a.coldGain/100;
 sources[4]+=phys*a.extra/100;
 const incs=[a.phys,a.cold,a.flameDmg,a.lightDmg,a.chaosDmg],res=[0,enc.cold,sc.fireRes,sc.lightningRes,enc.chaos],pen=[0,a.coldPen,a.firePen,a.lightPen,0];
 z.parts=sources.map((v,i)=>{
   const ele=i>0&&i<4?a.elem+(attack?a.elementalAttack:0):0;
   const raw=Math.max(0,v*pct(weight+incs[i]+ele)*more);
   const dmg=val=>core.weighted(val,i===0,arm,res[i],pen[i],p,mult);
   return n==='Ice Strike'?(dmg(raw)*2+dmg(raw*z.row[7]/z.row[4]))/3:dmg(raw)
 });
 z.hit=z.parts.reduce((sum,x)=>sum+x,0);z.chance=p*100;
 let uses=clamp(speed,0,n==='Frost Wall'?1/3:100);
 if(n==='Ice Strike')uses*=.75;
 z.uses=uses;z.seconds=uses?1/uses:0;
 z.rate=z.hit*uses*(attack?clamp(b.gear['Main hand']?.stats.hitChance??100,0,100)/100:1);
}
const starters={Warrior:['Boneshatter','Mace'],Monk:['Ice Strike','Quarterstaff'],Huntress:['Whirling Slash','Spear'],Ranger:['Lightning Arrow','Bow'],Mercenary:['Crossbow Shot','Crossbow'],Duelist:['Sword Slash','Sword'],Druid:['Fireball'],Shadow:['Dagger Stab','Dagger'],Sorceress:['Spark'],Witch:['Unearth']};
function starterBuild(name){
 let b=classBuild(name),[skill,weapon]=starters[name];delete b.tech;
 b.gems=[gem(skill,weapon?skills[skill][6].slice(0,2):['Efficiency II','Rapid Casting II'])];if(!weapon)b.base.baseReg=55;b.main=skill;b.name=name+' · '+skill;
 b.notes='Example gear and one starting point. Check requirements, then allocate passives or paste equipment. The atlas models the Blood Mage ascendancy and shared regular starts.';
 if(weapon){
   b.gear['Main hand']={name:'Practice '+weapon,stats:{weaponMin:180,weaponMax:335,aps:1.48,baseCrit:7,hitChance:94},notes:'Illustrative physical weapon',raw:'',unread:[]};
   if(['Quarterstaff','Crossbow'].includes(weapon))delete b.gear['Off hand'];
   if(weapon==='Spear')b.gear['Off hand']={name:'Buckler',stats:{block:24,evasion:350},raw:'',notes:'',unread:[]};
 }else b.gear['Main hand']={name:'Carved Wand',stats:{spell:88,speed:16,crit:33,levels:2},raw:'',notes:'',unread:[]};
 const rq=L[skill].find(x=>x[0]===20);
 b.base.dex=Math.max(0,(rq[6]||0)-classes[name][2]-15);
 b.base.int=Math.max(0,(rq[2]||0)-classes[name][3]-25);
 b.base.str=Math.max(0,(rq[5]||0)-classes[name][1]-96);
 b.notes+=' Additional attributes in Edit character cover the example gem requirements.';
 return b;
}

const pathsByClass={
 Witch:['Blood Mage','Infernalist','Lich'],Sorceress:['Stormweaver','Chronomancer','Disciple of Varashta'],
 Warrior:['Titan','Warbringer','Smith of Kitava'],Monk:['Invoker','Acolyte of Chayula','Martial Artist'],
 Ranger:['Deadeye','Pathfinder'],Mercenary:['Witchhunter','Gemling Legionnaire','Tactician'],
 Huntress:['Amazon','Ritualist','Spirit Walker'],Druid:['Shaman','Oracle'],
 Shadow:['Assassin','Infiltrator'],Duelist:['Master-at-Arms','Knight']
};
const specialization=b=>b.ascended?'Blood Mage':b.path?.name||'Base class';
function ascendancyPanel(){
 const options=['Base class',...pathsByClass[profession(B)]];
 let initial=specialization(B),draft=clone(B.path?.entries||[]),current=initial;
 const list=Object.keys(fields).filter(k=>!['weaponMin','weaponMax','baseCrit','aps','hitChance','rLvl','rStr','rDex','rInt'].includes(k));
 dialog('Ascendancy planner','<label>'+profession(B)+' specialization<select id="specialize">'+opts(options,initial)+'</select></label><div class="portraitChoices" id="pathPicker" role="group" aria-label="Ascendancy portraits"></div><div id="ascPreview" class="gap"></div><div id="ascForm"></div>',btn('Apply ascendancy','setPath','check','red'));
 function read(){
  draft=[...$d.querySelectorAll('.ascRow')].map(node=>({label:node.querySelector('input').value,key:node.querySelector('select').value,value:+node.querySelector('[type=number]').value}));
 }
 function update(b){
  b.ascended=current==='Blood Mage';delete b.path;
  if(!b.ascended&&current!=='Base class')b.path={name:current,entries:draft};
 }
 function preview(){
  if(current!=='Base class'&&current!=='Blood Mage')read();
  let b=clone(B);update(b);
  $('ascPreview').innerHTML=deltaRow(evaluate(b),A,['dps','life','ehp','balance'])
 }
 function redraw(){
  const manual=current!=='Base class'&&current!=='Blood Mage';
  $('ascForm').innerHTML=manual?note('Manual modifiers only. Add each allocated point by name and enter its main stat. Enter zero for an unmodeled effect. The builder does not enforce connections or apply unique mechanics for this specialization.')+
  '<div class="between gap"><b>'+draft.length+' / 8 points</b><button id="addAsc" '+(draft.length>=8?'disabled':'')+'>Add point</button></div>'+
  draft.map((v,i)=>'<div class="ascRow gap"><label>Point '+(i+1)+'<input maxlength="90" value="'+h(v.label)+'" placeholder="Passive name"></label><label>Modifier<select>'+opts(list.map(k=>[k,fields[k]]),v.key)+'</select></label><label>Amount<input type="number" min="-99999" max="99999" step="any" value="'+v.value+'" required></label><button aria-label="Remove point '+(i+1)+'" class="icon">'+ico('x')+'</button></div>').join('')+link('https://poe2db.tw/us/'+current.replaceAll(' ','_'),'Check ascendancy effects'):
  note(current==='Blood Mage'?'The Blood Mage tree in Passives supplies the allocated effects. Previously planned points are retained.':'No ascendancy effects apply.');
  if(manual){
    $('addAsc').onclick=()=>{draft.push({label:'',key:'life',value:0});redraw()};
    $d.querySelectorAll('.ascRow button').forEach((e,i)=>e.onclick=()=>{draft.splice(i,1);redraw()});
    $d.querySelectorAll('.ascRow input,.ascRow select').forEach(e=>e.oninput=preview)
  }
  preview();
 }
 portraitPicker('pathPicker',options.map(k=>[k,k==='Base class'?profession(B):k,profession(B),k]),'specialize');
 $('specialize').onchange=e=>{current=e.target.value;draft=current===initial?clone(B.path?.entries||[]):[];redraw()};
 $d.querySelector('[data-do="setPath"]').onclick=()=>{let el=$d.querySelector(':invalid');if(el)return el.reportValidity();commit(update,'Ascendancy updated')};redraw()
}
function gearChoices(slot){
 const raw={
 'Main hand':[['Ember wand',{spell:96,crit:42,speed:22,levels:2}],['Offering Wand',{physicalLv:3,spell:70,speed:16}],...['Bow','Mace','Sword','Dagger','Quarterstaff','Crossbow','Spear'].map((t,i)=>['Trial '+t,{weaponMin:115+i*6,weaponMax:350+i*9,aps:1.7-i*.06,baseCrit:7,hitChance:93}])],
 'Off hand':[['Tower shield',{block:32,armour:1400,life:125}],['Crystal focus',{es:258,spell:62,speed:16}],['Quiver',{projectile:48,attackSpeed:13,dex:32}]],
 'Body armour':[['Reinforced plate',{life:155,armour:2860,fire:42}],['Silk robe',{es:706,life:96,int:38}],['Scout jacket',{evasion:2480,life:138,move:5}]],
 'Amulet':[['Spell pendant',{levels:2,spell:38,speed:15}],['Amber pendant',{str:40,life:100,chaos:26}]],
 'Belt':[['Heavy belt',{str:55,life:130,chaos:25}],['Plated belt',{armour:425,fire:35,light:35,ice:35}]],
 'Jewel':[['Spell jewel',{spell:18,crit:15}],['Attack jewel',{attack:20,attackSpeed:6}]]
 };
 const base=slots[slot][1];
 const choices=raw[slot]||(/^Ring/.test(slot)?[['Casting ring',{speed:14,manaReg:35,life:70}],['Prismatic ring',{ice:33,fire:30,light:30,life:84}]]:/Helmet|Boots|Gloves/.test(slot)?[['Warded '+base,{es:175,life:85,ice:32,...(slot==='Boots'?{move:30}:{})}],['Armoured '+base,{life:116,armour:520,fire:29,chaos:22}]]:[]);
 return choices.map(([name,stats])=>({name,stats,notes:'Illustrative stat package. Verify possible rolls in game.',raw:'',unread:[]}))
}
function upgradeVI(original){
 const b=clone(original);
 check(!b.sheet,'This is a VI manual damage sheet. Go to Builds and open the VI manual planner to import it.');
 const keys={atkSpeed:'attackSpeed',atkCrit:'attackCrit',wSpeed:'aps',wCrit:'baseCrit',wPhys:'weapon',atkPhys:'weapon',wLight:'atkLight',wFire:'atkFire',wCold:'atkCold',wChaos:'atkChaos',globalDmg:'globalDamage',pctArm:'armourP',pctEva:'evP',fireDmg:'flameDmg'};
 const remap=item=>{
   if(!item)return;
   for(const [old,k] of Object.entries(keys))if(Object.hasOwn(item.stats,old)){
     check(Number.isFinite(item.stats[old]));item.stats[k]=(item.stats[k]||0)+item.stats[old];delete item.stats[old];
   }
 };
 for(let item of [...Object.values(b.gear),...Object.values(b.trial||{}),...b.stash.map(x=>x.item)])remap(item);
 if(b.direct!==undefined)b.rotation=!b.direct;
 if(b.enc.elements!==undefined)b.scenario={...scenario(b),fireRes:b.enc.elements,lightningRes:b.enc.elements};
 return validate(b)
}
