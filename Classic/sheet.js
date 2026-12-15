// A portable direct-hit profile for classes outside the Witch atlas.
const twoHands=it=>!!(it?.stats.two||/\b(?:staff|quarterstaff|staves|two hand(?:ed)?|bow|crossbow)\b/i.test(it?.name||''));
const sheetGroups=[
 ['Character before equipment',{hp:['Life before % (includes base Strength)',1000],mp:['Mana before % (includes base Int)',500],shield:['Energy shield before %',0],armour:['Armour before %',0],eva:['Evasion before %',0],hpPct:['Life increase %',0],esPct:['Shield increase %',0],armPct:['Armour increase %',0],evaPct:['Evasion increase %',0],fire:['Fire res before penalty %',0],ice:['Cold res before penalty %',0],light:['Lightning res before penalty %',0],chaos:['Chaos res %',0]}],
 ['Skill before equipment',{basePhys:['Average physical',0],baseCold:['Average cold',0],baseFire:['Average fire',0],baseLight:['Average lightning',0],baseChaos:['Average chaos',0],aps:['Base uses / s',1.5],baseCrit:['Base crit %',8],accuracy:['Chance to hit %',100],effect:['Weapon & added effectiveness %',100],overlap:['Hits per use',1],manaUse:['Mana per use',0],lifeUse:['Life per use',0],heal:['Life regen / s',0]}],
 ['Passives, ascendancy and supports',{inc:['Increased damage %',100],phys:['Increased physical %',0],cold:['Increased cold %',0],fireDmg:['Increased fire %',0],lightDmg:['Increased lightning %',0],chaosDmg:['Increased chaos %',0],speed:['Increased speed %',20],crit:['Increased crit chance %',50],bonus:['Increased crit bonus %',30],more:['Combined more damage %',0],speedMore:['Combined more speed %',0],reserve:['Spirit reserved',0]}]
];
const inputs=Object.assign({},...sheetGroups.map(g=>g[1]));
const sheetDefaults=()=>defaults(inputs);
function newSheet(type){
 const b=fresh('Endgame',true),attack=type==='attack';
 Object.assign(b.base,{lvl:80,str:60,int:60,dex:60,baseReg:25,spirit:100,penalty:60});
 b.sheet={...sheetDefaults(),type,hero:attack?'Ranger':'Sorceress',skill:attack?'Bow attack':'Fire spell'};
 if(attack)b.gear['Main hand']=exampleItem('Training Bow',{wPhys:220,wSpeed:1.5,wCrit:7,two:1});
 else b.sheet.baseFire=300;
 b.name=attack?'Attack example':'Spell example';
 return b
}
function sheetScore(b,enc){
 const x=b.sheet,attack=x.type==='attack',a=Object.fromEntries(Object.keys(allStats).map(k=>[k,0])),warnings=[],req={rStr:0,rDex:0,rInt:0,rLvl:1};
 const warn=(msg,sev=1)=>warnings.push({msg,sev,tab:'Equipment'});
 for(let [slot,it]of Object.entries(b.gear)){
 if(/Charm|flask/.test(slot))continue;
 sumInto(a,it.stats);
 for(let k in req)req[k]=Math.max(req[k],num(it.stats[k]));
 if(it.unread.length)warn(slot+' has '+it.unread.length+' lines to review.')
 }
 let str=b.base.str+a.str,int=b.base.int+a.int,dex=b.base.dex+a.dex;
 for(const [k,v,t]of [['rLvl',b.base.lvl,'levels'],['rStr',str,'Strength'],['rInt',int,'Intelligence'],['rDex',dex,'Dexterity']])if(v<req[k])warn('Need '+(req[k]-v)+' more '+t+'.',2);
 if(twoHands(b.gear['Main hand'])&&b.gear['Off hand']&&!/quiver/i.test(b.gear['Off hand'].name))warn('Check off-hand compatibility with a two-handed item.',2);
 if(a.levels||a.gemLv||a.physicalLv||a.coldLv)warn('Manual skill damage excludes skill levels. Adjust the base values separately.');
 const life=Math.max(1,Math.floor((x.hp+b.base.life+2*a.str+a.life)*pct(x.hpPct+a.pctLife))),mana=Math.max(0,Math.floor((x.mp+b.base.mana+2*a.int+a.mana)*pct(a.pctMana))),es=Math.max(0,Math.floor((x.shield+a.es)*pct(x.esPct+a.pctES))),spirit=b.base.spirit+a.spirit;
 const res=['fire','ice','light','chaos'].map((k,i)=>a[k]+x[k]-(i===3?0:b.base.penalty));
 if(res.slice(0,3).some(v=>v<75))warn('Below 75% elemental resistance. Check the comparison.');
 if(x.reserve>spirit)warn('Missing '+(x.reserve-spirit)+' Spirit.',2);
 const w=b.gear['Main hand']?.stats||{};
 const crit=clamp((attack?w.wCrit??x.baseCrit:x.baseCrit)*pct(x.crit+a.globalCrit+(attack?a.atkCrit:a.crit)),0,100),bonus=x.bonus+a.bonus;
 const speed=x.speed+(attack?a.atkSpeed:a.speed),uses=Math.max(0,(attack?w.wSpeed??x.aps:x.aps)*pct(speed)*pct(x.speedMore));
 const inc=x.inc+a.globalDmg+(attack?a.attack:a.spell);
 const raw=stems.map((k,i)=>Math.max(0,x['base'+k]+x.effect/100*(attack?num(w['w'+k])+a['atk'+k]:a[i?'flat'+k:'flat'])));
 const total=raw.reduce((t,v)=>t+v,0);
 raw[4]+=raw[0]*a.extra/100;raw[0]+=total*a.gain/100;raw[1]+=total*a.gainCold/100;
 const parts=['phys','cold','fireDmg','lightDmg','chaosDmg'].map((k,i)=>{
 let v=Math.max(0,raw[i]*pct(inc+a[k]+x[k]+(i>0&&i<4?a.elem:0))*pct(x.more));
 const damage=hit=>hit*(1-(i?[0,enc.cold,enc.elements,enc.elements,enc.chaos][i]/100:Math.min(.9,enc.arm/(enc.arm+10*Math.max(.01,hit)))));
 return damage(v)*(1-crit/100)+damage(v*Math.max(1,2+bonus/100))*crit/100
 });
 const hit=parts.reduce((t,v)=>t+v,0),rate=hit*uses*x.accuracy/100*x.overlap;
 const drain=x.lifeUse*uses*enc.cast/100*pct(a.cost),mdrain=x.manaUse*uses*enc.cast/100*pct(a.manaCost),regen=x.heal+a.regen,balance=regen-drain,mbal=b.base.baseReg*pct(a.manaReg)-mdrain;
 if(mbal<0||balance<0)warn('Costs exceed regeneration. The projection assumes continued use.',2);
 if(!rate)warn('No damage. Check weapon values, hit chance and skill inputs.',2);
 const main={hit,rate,parts,name:x.skill,chance:crit,uses};
 return {a,main,hit,rate,crit,speed,bonus,projected:rate*enc.cast/100,life,mana,es,pool:life+es,armour:(a.armour+x.armour)*pct(a.pctArm+x.armPct),evasion:(a.evasion+x.eva)*pct(a.pctEva+x.evaPct),block:a.block,move:a.move,res,fire:res[0],ice:res[1],light:res[2],chaos:res[3],spirit,free:spirit-x.reserve,reserve:x.reserve,str,dex,int,drain,mdrain,regen,balance,mbal,warnings,other:[],points:0,asc:0,budget:0,cycle:0,duration:0,consume:0,globe:0,leech:0,g:{},arm:enc.arm}
}
function sheetEdit(){
 const x=B.sheet;
 dialog('Character & hit model','<div class="form"><label>Class and ascendancy<input id="shHero" maxlength="55" value="'+h(x.hero)+'"></label><label>Skill name<input id="shSkill" maxlength="55" value="'+h(x.skill)+'"></label><label>Damage source<select id="shType">'+opts([['attack','Attack'],['spell','Spell']],x.type)+'</select></label></div>'+
 note('Use pre-gear values, excluding gear and enemy modifiers. Enter one average base hit per damage type. Attacks add the main-hand weapon header and use its speed and crit when present. For a weapon-only attack leave base damage at zero.')+
 sheetGroups.map(([name,group])=>'<h3 class="gap mb">'+name+'</h3><div class="form">'+Object.entries(group).map(([k,[label]])=>'<label>'+label+'<input type="number" required step="any" min="'+sheetMin(k)+'" max="'+sheetMax(k)+'" id="sh_'+k+'" value="'+x[k]+'"></label>').join('')+'</div>').join('')+
 note('Use Edit character for base attributes, Spirit and penalties. Hit chance is a manual estimate. Combine more multipliers multiplicatively. This mode omits skill level scaling, conversions, ailments, triggers, cooldowns and class-specific rules.'),btn('Apply model','setSheet','check','red'));
 $d.querySelector('[data-do=setSheet]').onclick=()=>{
 let y={type:$('shType').value,skill:$('shSkill').value.trim()||'Custom hit',hero:$('shHero').value.trim()||'Custom'};
 for(let k in inputs){let e=$('sh_'+k);if(!e.reportValidity())return;y[k]=+e.value}
 commit(b=>b.sheet=y)}
}
function sheetMin(k){return /^(hp|mp|shield|armour|eva|base.*|aps|accuracy|effect|overlap|manaUse|lifeUse|heal|reserve)$/.test(k)?0:-100}
function sheetMax(k){return ['accuracy','baseCrit','overlap','aps'].includes(k)?100:1000000}
