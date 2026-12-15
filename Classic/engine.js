const clamp=(x,min,max)=>Math.max(min,Math.min(max,x)), clone=x=>structuredClone(x),num=x=>Number.isFinite(+x)?+x:0;
const fmt=(v,p=0)=>Number(v).toLocaleString('en-US',{maximumFractionDigits:p}),pct=x=>1+x/100;
const allStats={...fields,recent:1,long:1,rs:1,full:1,unique:1,recoup:1,precoup:1,pin:1,pinned:1,addGlobe:1,range:1,double:1,vig:1,costSpell:1,conv:1,intPct:1,strPct:1,dexPct:1,coldPen:1,frozen:1,elem:1,coldGain:1,chaosDmg:1,curse:1,regenPct:1,remEff:1,area:1,proj:1,eff:1};
const textMods={
 'spell damage':'spell','damage':'spell','physical damage':'phys','cast speed':'speed','skill speed':'speed','maximum energy shield':'pctES','maximum life':'pctLife','maximum mana':'pctMana','mana regeneration rate':'manaReg','critical spell damage bonus':'bonus','critical damage bonus':'bonus','critical damage bonus for spells':'bonus','critical hit chance for spells':'crit','spell critical hit chance':'crit','critical hit chance':'crit','cold damage':'cold','elemental damage':'elem','chaos damage':'chaosDmg','amount of life leeched':'amt','movement speed':'move','life cost of skills':'cost','mana cost of skills':'manaCost','reservation efficiency':'resEff','spirit reservation efficiency':'resEff','intelligence':'intPct','strength':'strPct','dexterity':'dexPct','critical damage bonus against unique enemies':'unique','projectile damage':'proj','area damage':'area','spell area damage':'area','curse magnitudes':'curse','mana cost efficiency':'eff','spell damage with spells that cost life':'costSpell','cast speed when on full life':'full',"spell damage if you've dealt a critical hit recently":'recent',"cast speed if you've dealt a critical hit recently":'rs',"damage if you've dealt a critical hit in the past 8 seconds":'long','damage with hits against pinned enemies':'pin','damage with hits against frozen enemies':'frozen'};
Object.assign(textMods,{'attack damage':'attack','attack speed':'atkSpeed','critical hit chance for attacks':'atkCrit','global critical hit chance':'globalCrit','fire damage':'fireDmg','lightning damage':'lightDmg','damage':'globalDmg','global armour':'pctArm','global evasion rating':'pctEva'});
const singles={'maximum life':'life','maximum mana':'mana','maximum energy shield':'es','strength':'str','dexterity':'dex','intelligence':'int','spirit':'spirit','fire resistance':'fire','cold resistance':'ice','lightning resistance':'light','chaos resistance':'chaos'};
function interpret(orig,item=false){
 const s=orig.toLowerCase().replace(/\s*\((?:implicit|enchant|rune|crafted|desecrated|augmented)\)/g,'').replace(/\s+/g,' ').trim();let m;
 if((m=s.match(/^([+-]?[\d.]+)% (increased|reduced) (.+)$/))&&Object.hasOwn(textMods,m[3])){
 let k=textMods[m[3]];
 if(item&&m[3]==='critical hit chance')return null;
 return {[k]:+m[1]*(m[2]==='reduced'?-1:1)}
 }
 if((m=s.match(/^([+-]?[\d.]+)%? to (.+)$/))){
 const v=+m[1],t=m[2];
 if(Object.hasOwn(singles,t))return {[singles[t]]:v};
 if(t==='all attributes')return {str:v,int:v,dex:v};
 if(t==='all elemental resistances')return {fire:v,ice:v,light:v};
 if(t.includes(' and ')){const pair=t.replace(/ resistances$/,'').split(' and ').map(x=>singles[x]||singles[x+' resistance']);if(pair.every(x=>typeof x==='string'))return Object.fromEntries(pair.map(x=>[x,v]))}
 if(/^level of (?:all )?(?:physical |cold )?(?:spell )?(?:skills|gems)$/.test(t))return {[t.includes('physical')?'physicalLv':t.includes('cold')?'coldLv':t.includes('gems')?'gemLv':'levels']:v}
 }
 if((m=s.match(/^gain (\d+)% of damage as extra physical damage( against pinned enemies)?$/)))return {[m[2]?'pinned':'gain']:+m[1]};
 if((m=s.match(/^gain (\d+)% of physical damage as extra chaos damage$/)))return {extra:+m[1]};
 if((m=s.match(/^gain (\d+)% of elemental damage as extra cold damage$/)))return {coldGain:+m[1]};
 if((m=s.match(/^adds (\d+) to (\d+) physical damage to spells$/)))return {flat:(+m[1]+ +m[2])/2};
 if((m=s.match(/^regenerate ([\d.]+) life per second$/)))return {regen:+m[1]};
 if((m=s.match(/^regenerate ([\d.]+)% of maximum life per second( if you have collected a remnant recently)?$/)))return {[m[2]?'vig':'regenPct']:+m[1]};
 if((m=s.match(/^([\d.]+)% of (physical )?damage taken recouped as life$/)))return {[m[2]?'precoup':'recoup']:+m[1]};
 for(let [re,k] of [[/^(\d+)% of spell damage leeched as life$/,'leech'],[/^(\d+)% of spell mana cost converted to life cost$/,'conv'],[/^damage penetrates (\d+)% cold resistance$/,'coldPen'],[/^(\d+)% chance to create an additional remnant$/,'addGlobe'],[/^remnants can be collected from (\d+)% further away$/,'range'],[/^remnants you create have (\d+)% increased effect$/,'remEff'],[/^(\d+)% chance for remnants you create to grant their effects twice$/,'double']])if((m=s.match(re)))return {[k]:+m[1]};
 return null
}
function sumInto(a,v){for(let [k,x] of Object.entries(v||{}))if(Object.hasOwn(allStats,k))a[k]=(a[k]||0)+num(x)}
const damageNames=['Physical','Cold','Fire','Lightning','Chaos'], stems=['Phys','Cold','Fire','Light','Chaos'];
function parseGear(text,slot=''){
 const weapon=slot==='Main hand' || /^(?:Item Class: .*(?:Bows|Maces|Axes|Swords|Quarterstaves|Staves|Spears|Daggers)|Attacks per Second:)/im.test(text);
 const weaponStats=/^Attacks per Second:/im.test(text);
 const lines=text.split(/\r?\n/).map(s=>s.trim()).filter(Boolean),data={name:'',stats:{},raw:text,notes:'',unread:[]};
 let r=lines.findIndex(x=>/^Rarity:/i.test(x)),end=lines.findIndex(x=>/^-{3,}/.test(x)),consumed=0;
 if(r>=0&&end>r)data.name=lines.slice(r+1,end).join(' · ').slice(0,100);
 for(let i=0;i<lines.length;i++){
 let s=lines[i],m;
 if(/^Item Class: (Two Hand|Staves|Quarterstaves|Bows|Crossbows)/i.test(s))data.stats.two=1;
 if((m=s.match(/^(Physical|Cold|Fire|Lightning|Chaos) Damage:\s*([\d,]+)\s*[-–]\s*([\d,]+)/i))&&weapon){
 data.stats['w'+stems[damageNames.findIndex(n=>n.toLowerCase()===m[1].toLowerCase())]]=(num(m[2].replaceAll(',',''))+num(m[3].replaceAll(',','')))/2;consumed++;continue}
 if((m=s.match(/^(Attacks per Second|Critical Hit Chance):\s*([\d.]+)/i))&&weapon){data.stats[/^Attacks/i.test(s)?'wSpeed':'wCrit']=num(m[2]);consumed++;continue}
 if((m=s.match(/^Adds (\d+) to (\d+) (Physical|Cold|Fire|Lightning|Chaos) Damage to (Attacks|Spells)(?: \(implicit\))?$/i))){
 const i=damageNames.findIndex(n=>n.toLowerCase()===m[3].toLowerCase()),k=/attacks/i.test(m[4])?'atk'+stems[i]:i?'flat'+stems[i]:'flat';
 if(weaponStats&&k.startsWith('atk')){data.unread.push('Review weapon damage header • '+s.slice(0,280));continue}
 sumInto(data.stats,{[k]:(+m[1]+ +m[2])/2});consumed++;continue}
 if(weaponStats&&/^[\d.]+% increased (attack speed|physical damage|critical hit chance)(?:$| \()/i.test(s)){data.unread.push('Local roll • check weapon header • '+s.slice(0,290));continue}
 if((m=s.match(/^Gain (\d+)% of Damage as Extra Cold Damage$/i))){sumInto(data.stats,{gainCold:+m[1]});consumed++;continue}
 if(/^(?:Requires?|Requirements?)\b/i.test(s)||/^Level\s+\d+/i.test(s)||/^\d+ (Str|Int|Dex)/i.test(s)){
  for(let r of s.matchAll(/\b(Level|Str(?:ength)?|Dex(?:terity)?|Int(?:elligence)?):?\s+(\d+)|(\d+)\s+(Str(?:ength)?|Int(?:elligence)?|Dex(?:terity)?)\b/gi)){
   let k={lev:'rLvl',str:'rStr',int:'rInt',dex:'rDex'}[(r[1]||r[4]).slice(0,3).toLowerCase()]; data.stats[k]=+(r[2]||r[3])
  }continue
 }
 if((end>0&&i<end)||/^(---|Item Class:|Item Level:|Rarity:|Quality:|Requirements:|Sockets:|Corrupted$|Unidentified$|Note:|Stack Size:)/i.test(s))continue;
 if((m=s.match(/^(Energy Shield|Evasion Rating|Armour|Block Chance|Spirit|Level|Str|Dex|Int|Strength|Dexterity|Intelligence):\s*\+?([\d,]+)/i))){
 let k={'energy shield':'es','evasion rating':'evasion',armour:'armour','block chance':'block',spirit:'spirit',level:'rLvl',str:'rStr',dex:'rDex',int:'rInt',strength:'rStr',dexterity:'rDex',intelligence:'rInt'}[m[1].toLowerCase()];data.stats[k]=+m[2].replaceAll(',','');consumed++;continue}
 if(/^Requirements:/i.test(lines[i-1]||'')||/^(?:Level )?\d+ (?:Str|Dex|Int)/i.test(s)){
 let req=[...s.matchAll(/(?:Level (\d+)|(\d+) (Str|Int|Dex))/g)];if(req.length){for(let [,lv,v,k]of req)data.stats[lv?'rLvl':'r'+k]=+(lv||v);continue}}
 if(data.stats.spirit&&/^\+?\d+ to Spirit/i.test(s)){data.unread.push('Check whether Spirit is included in the header • '+s.slice(0,300));continue}
 if(data.stats.es&&/^(?:\+?\d+ to maximum energy shield|\d+% increased (?:maximum )?energy shield)/i.test(s)){data.unread.push('Local ES included in header • '+s.slice(0,300));continue}
 let v=interpret(s,true);if(v&&Object.keys(v).every(k=>Object.hasOwn(fields,k))){sumInto(data.stats,v);consumed++}else data.unread.push(s.slice(0,300))
 }
 if(!consumed&&!data.name)throw Error('No recognized item or modifiers. Paste English in-game item text or enter stats manually.');
 return data
}
const cache={};
function effect(id){
 if(!cache[id]){let mods={},other=[];for(let s of N[id].s){let v=interpret(s);if(v)sumInto(mods,v);else if(N[id].t!=='attribute'&&!s.startsWith('Grants Skill:'))other.push(s)}
 cache[id]={mods,other}}
 return cache[id]
}
const baseIds=v=>v==='asc'?[DATA.ascRoot,DATA.free]:[DATA.root];
function validRoute(a,v){
 if(!Array.isArray(a)||a.length>(v==='asc'?8:123))return false;
 let seen=new Set(baseIds(v));
 for(let i of a){let n=N[i];if(typeof i!=='string'||!n?.ok||n.a!==(v==='asc')||seen.has(i)||!n.e.some(j=>seen.has(j)))return false;seen.add(i)}return true
}
function active(b,v){return v==='asc'&&!b.ascended?[]:b.mode==='owned'?b.tree[v].slice(0,b.owned[v]):b.tree[v]}
function evaluate(b,enc=b.enc){
 if(b.sheet)return sheetScore(b,enc);
 let a=Object.fromEntries(Object.keys(allStats).map(x=>[x,0])),normal=active(b,'normal'),asc=active(b,'asc'),ids=[...normal,...asc],has=x=>ids.includes(x),other=[],warnings=[],req={int:0,str:0,dex:0,lvl:1},need={int:0,str:0,dex:0},g={},reserve=0,base=b.base;
 const warn=(msg,tab='Overview',sev=1)=>warnings.push({msg,tab,sev});
 const equipped=Object.entries(b.gear),socket=normal.some(i=>N[i].t==='jewel');
 for(let [slot,item]of equipped){
 if(slot==='Jewel'&&!socket){warn('Allocate a jewel socket to count the equipped jewel.','Passives',2);continue}
 if(/Charm|flask/.test(slot))continue;
 sumInto(a,item.stats);
 for(let [k,id]of Object.entries({int:'rInt',str:'rStr',dex:'rDex',lvl:'rLvl'}))req[k]=Math.max(req[k],num(item.stats[id]));
 if(item.unread?.length)warn(slot+' has '+item.unread.length+' item lines to review.','Equipment')
 }
 for(let i of ids){
 if(N[i].t==='attribute')a[({Strength:'str',Dexterity:'dex',Intelligence:'int'})[b.attrs[i]]||'int']+=5;
 else {let ef=effect(i);sumInto(a,ef.mods);if(ef.other.length)other.push([i,ef.other])}
 }
 let str=Math.floor((7+base.str+a.str)*pct(a.strPct)),dex=Math.floor((7+base.dex+a.dex)*pct(a.dexPct)),int=Math.floor((15+base.int+a.int)*pct(a.intPct));
 let life=Math.max(1,Math.floor((28+12*(base.lvl-1)+str*2+a.life+base.life+(has('31223')?num(b.gear['Body armour']?.stats.es):0))*pct(a.pctLife)));
 let mana=Math.max(0,Math.floor((34+4*(base.lvl-1)+int*2+a.mana+base.mana)*pct(a.pctMana))),es=Math.max(0,Math.floor(a.es*pct(a.pctES))),spirit=base.spirit+a.spirit;
 let res=[a.fire,a.ice,a.light,a.chaos].map((x,i)=>x-(i===3?0:base.penalty));
 const weapon=b.gear['Main hand'],weaponText=[weapon?.name,weapon?.raw].join(' ');
 if(twoHands(weapon)&&b.gear['Off hand'])warn('A two-handed weapon requires an empty off hand. The preview still includes both items.','Equipment',2);
 let activeNames=b.gems.filter(x=>x.on).map(x=>x.name),hasGem=n=>activeNames.includes(n),uniqueBuff=new Set();
 let extras=0;
 for(let x of b.gems){
 let n=x.name,[type,icon,time,crit,sp]=skills[n],p=x.links,link=s=>p.includes(s),isPhys=type==='Physical'||n===VU||n===BR,isSpell=time>0||['Convalescence','Arctic Armour','Blink'].includes(n);
 let granted=[EX,LR,BR,'Reap','Bone Blast'].includes(n),bon=(isSpell?a.levels+(granted?0:a.gemLv):0)+(isPhys&&isSpell?a.physicalLv:0)+(type==='Cold'?a.coldLv:0)+(link('Physical Mastery')||link('Cold Mastery')?1:0);
 let rows=L[n],lv=clamp(Math.floor(x.level+bon),rows[0][0],40),row=rows[lv-rows[0][0]],native=rows[x.level-rows[0][0]];
 let rq={lvl:native[1]||1,int:[LR,BR].includes(n)?0:n==='Time of Need'?native[3]:native[2],str:n==='Time of Need'?native[2]:0,dex:['Ghost Dance','Lingering Illusion'].includes(n)?native[3]:0};
 let costFactor=p.reduce((v,s)=>v*supports[s][1],1),reserved=Math.ceil((sp+p.reduce((v,s)=>v+supports[s][2],0))/Math.max(.01,pct(a.resEff+(n==='Blasphemy'?x.q*.5:0)))-1e-8);
 let z=g[n]={...x,lv,row,rq,type,icon,time,crit,reserved,costFactor,hit:0,rate:0,lifeCost:0,manaCost:0,speed:0,available:true};
 if(!x.on)continue;
 if((n===EX&&!has('26282')&&!/offering wand|grants skill:.*exsanguinate/i.test(weaponText))||(n===BR&&!has('52703'))||(n===LR&&!b.ascended)||(n==='Reap'&&!/reaping staff|grants skill:.*reap/i.test(weaponText))||(n==='Bone Blast'&&!/bone wand|grants skill:.*bone blast/i.test(weaponText))){
 z.available=false;warn(n+' needs '+({[EX]:'Blood Barbs or an Offering Wand',[BR]:'Sanguine Tides',[LR]:'Sanguimancy',Reap:'a Reaping Staff','Bone Blast':'a Bone Wand'})[n]+'. Excluded from totals.','Gems',2);continue}
 for(let k of Object.keys(req))req[k]=Math.max(req[k],rq[k]);
 for(let s of p){need[supports[s][0]]+=5;if(supports[s][2]){if(uniqueBuff.has(s))warn(s+' is counted once for its effect. Verify stacking.','Gems');uniqueBuff.add(s)}}
 reserve+=reserved;
 if(lv!==x.level+bon)warn(n+' level was limited to the available data.','Gems');
 if(['Archmage','Cast on Critical','Grim Feast','Mana Remnants','Ghost Dance','Lingering Illusion'].includes(n))extras++;
 }
 const on=n=>g[n]?.on&&g[n].available;
 if(on('Blasphemy')&&!on(VU))warn('Enable Vulnerability to supply the curse for Blasphemy.','Gems',2);
 if(on('Blink')&&on('Lingering Illusion'))warn('Blink replaces the dodge roll needed by Lingering Illusion.','Gems',2);
 if(extras)warn('Some optional Spirit effects are reservation-only. Review their gem notes.','Gems');
 let curse=on(VU)?g[VU]:null,weak=on('Blasphemy')?1-g.Blasphemy.row[3]/100:1,reduction=curse?curse.row[6]*weak*pct(a.curse+curse.q*.5):0,arm=Math.max(0,enc.arm-reduction);
 if(curse&&curse.row[7])warn('Vulnerability is limited to enemy level '+curse.row[7]+' or below.','Gems');
 for(let z of Object.values(g)){
 if(!z.on||!z.available||!z.time)continue;
 const n=z.name,p=s=>z.links.includes(s),cold=z.type==='Cold',area=n!==BO&&n!==EX&&n!=='Frostbolt',bonestorm=n===BO;
 let chance=clamp((has('26383')?15:z.crit)*pct(a.crit+a.globalCrit)/100,0,1),mult=2+(a.bonus+a.unique*enc.boss)/100;
 z.chance=chance*100;
 let r=1-(1-chance)**(4*enc.rolls),l=1-(1-chance)**(8*enc.rolls);
 const speed=recent=>Math.max(.01,pct(a.speed+(p('Rapid Casting II')?20:p('Rapid Casting I')?15:0)+a.full*enc.full/100+a.rs*recent)*(p('Considered Casting')?.85:1)*(bonestorm?pct(z.q/2):1));
 let v=speed(0)*(1-r)+speed(1)*r;z.speed=v;z.seconds=z.time/v;
 const baseCost=[EX,'Reap','Bone Blast'].includes(n)?0:z.row[3],ch=bonestorm?v:1;
 z.manaCost=z.mana??Math.max(0,baseCost*(1-a.conv/100)*pct(a.manaCost)/Math.max(.01,pct(a.eff))*z.costFactor*ch);
 z.lifeCost=z.life??Math.max(0,(n===EX?.05*life:baseCost*((b.ascended?1:0)+a.conv/100))*z.costFactor*pct(a.cost)*ch);
 if(n===VU){if(on('Blasphemy'))z.lifeCost=z.manaCost=0;continue}
 const [min,max]=z.row.find(Array.isArray),raw=(min+max*(p('Heft')?1.3:1))/2,bonus=p('Brutality II')?30:p('Brutality I')?25:0,pure=p('Pure Brutality'),more=p('Considered Casting')?1.35:1,aoe=p('Concentrated Area')&&area?1.3:1;
 for(let [recent,long,w]of [[0,0,1-l],[0,1,l-r],[1,1,r]])for(let [pinned,prob]of [[0,1-enc.pin/100],[1,enc.pin/100]])for(let [cm,pc]of [[1,1-chance],[mult,chance]]){
 let inc=a.spell+a.globalDmg+(z.lifeCost>0?a.costSpell:0)+recent*a.recent+long*a.long+a.pin*pinned+(area?a.area:0)+(bonestorm||n==='Frostbolt'?a.proj:0);
 const sources=[(cold?0:raw)+a.flat,(cold?raw:0)+a.flatCold,a.flatFire,a.flatLight,a.flatChaos],total=sources.reduce((t,x)=>t+x,0);
 let physical=(sources[0]+total*(a.gain+bonus+pinned*a.pinned)/100)*pct(inc+a.phys)*more*aoe*cm*(pure?1.3:1);
 let mitigation=has('15287')&&pinned?0:Math.min(.9,arm/(arm+10*Math.max(.01,physical)));
 let chaos=pure?0:(sources[4]+sources[0]*a.extra/100)*pct(inc+a.chaosDmg)*more*aoe*cm*(1-enc.chaos/100);
 const coldBase=pure?0:(sources[1]+(sources[1]+sources[2]+sources[3])*a.coldGain/100+total*(a.gainCold+(p('Cold Attunement')?25:0))/100)*(bonus?.5:1);
 let coldHit=coldBase*pct(inc+a.cold+a.elem)*cm*more*aoe*(1-Math.min(enc.cold,Math.max(0,enc.cold-a.coldPen))/100);
 if(coldBase){let frozen=enc.freeze/100,coldRes=has('4959')?0:Math.min(enc.cold,Math.max(0,enc.cold-a.coldPen));
 coldHit=coldHit*(1-frozen)+frozen*coldBase*pct(inc+a.cold+a.elem+a.frozen)*cm*more*aoe*(1-coldRes/100)*pct(z.q*(n===ICE?1:0))}
 let otherEle=pure?0:(bonus?.5:1)*(p('Cold Attunement')?.5:1)*cm*more*aoe*(1-(enc.elements??40)/100);
 const parts=[physical*(1-mitigation),coldHit,sources[2]*pct(inc+a.elem+a.fireDmg)*otherEle,sources[3]*pct(inc+a.elem+a.lightDmg)*otherEle,chaos];
 z.parts??=parts.map(()=>0);
 parts.forEach((v,i)=>z.parts[i]+=Math.max(0,v)*w*prob*pc);
 let amt=parts.reduce((t,v)=>t+Math.max(0,v),0)*w*prob*pc;
 z.hit+=amt;z.rate+=amt/(n==='Frost Bomb'?Math.max(6,z.time/speed(recent)):z.time/speed(recent))
 }
 }
 let main=g[b.main]?.on?g[b.main]:Object.values(g).find(z=>z.rate>0),e=g[EX],bo=g[BO],cycle=0,drain=0,mdrain=0,duration=0,consume=0;
 if(e?.hit&&bo?.hit&&(!b.direct)){
 let volley=bo.hit*enc.steps*enc.hit/100;consume=Math.min(2*e.hit,volley);
 duration=e.seconds+bo.seconds*enc.steps+enc.delay;cycle=(e.hit+volley+consume)/duration;
 drain=(e.lifeCost+bo.lifeCost*bo.seconds*enc.steps)/duration;mdrain=(e.manaCost+bo.manaCost*bo.seconds*enc.steps)/duration;
 }else if(main?.hit){let per=main.name===BO?1:main.rate/main.hit;drain=main.lifeCost*per;mdrain=main.manaCost*per}
 if(curse&&!on('Blasphemy')){let d=curse.row[4]*(curse.links.includes('Prolonged Duration I')?1.3:1);drain+=curse.lifeCost/d;mdrain+=curse.manaCost/d}
 drain*=enc.cast/100;mdrain*=enc.cast/100;
 let single=cycle?e.hit:main?.hit||0,leech=Math.min(40000,single)*a.leech/100*pct(a.amt)*(1-enc.leech/100)*enc.up/100,globe=on(LR)?g[LR].row[2]*pct(a.double)*pct(a.remEff)*enc.pickup:0;
 let regen=a.regen+life*(a.regenPct+(uniqueBuff.has('Vitality I')?1:0)+(on(LR)?a.vig*enc.vig/100:0))/100;
 if(on('Time of Need')){let t=g['Time of Need'];regen+=t.row[5]/t.row[4]}
 let balance=regen+leech+globe-drain,mbal=base.baseReg*pct(a.manaReg+(uniqueBuff.has('Clarity I')?30:0))-mdrain;
 let budget=Math.min(123,base.lvl-1+base.quest);
 if(normal.length>budget)warn('Over the regular point budget by '+(normal.length-budget)+'. Set progress or adjust bonus points.','Passives',2);
 if(base.lvl<req.lvl)warn('Level '+req.lvl+' required for this equipment or skill set.','Gems',2);
 for(let [k,v] of Object.entries({str,int,dex}))if(v<Math.max(req[k],need[k]))warn('Need '+(Math.max(req[k],need[k])-v)+' more '+fields[k]+'. Check equipment and support costs.','Equipment',2);
 if(reserve>spirit)warn('Over-reserved by '+(reserve-spirit)+' Spirit. Disable a buff or free a support.','Gems',2);
 if(!main?.hit)warn('Add or enable a damage skill.','Gems',2);
 if(balance<0)warn('Life falls by about '+fmt(-balance)+'/s before incoming hits. Try Efficiency or lower the life cost.','Gems',2);
 if(mbal<0)warn('Mana falls by about '+fmt(-mbal)+'/s. Try Clarity, better regen or slower channels.','Gems',2);
 let low=res.slice(0,3).map((x,i)=>x<75?['Fire','Cold','Lightning'][i]+' '+fmt(75-x)+'%':'').filter(Boolean);
 if(low.length)warn('Below 75% elemental resistance by '+low.join(' · ')+'.','Equipment');
 if(res[3]<30)warn('Improve chaos resistance. ES absorbs extra chaos damage.','Equipment');
 if(a.move<20)warn('Look for movement speed on boots to improve casting windows.','Equipment');
 
 if(on(LR)&&enc.pickup>pct(a.addGlobe)/3+.001)warn('Pickup rate exceeds a single target’s expected supply. Check adds.','Compare');
 if(!has('23416')&&b.ascended)warn('Vitality Siphon is missing. Watch life costs.','Passives');
 if(equipped.filter(([s])=>s.startsWith('Charm')).length>base.charm)warn('More charms than available belt slots.','Equipment',2);
 warnings.sort((x,y)=>y.sev-x.sev);
 return {projected:(cycle||main?.rate||0)*enc.cast/100,a,life,mana,es,pool:life+es,spirit,reserve,free:spirit-reserve,res,str,int,dex,g,main,cycle,duration,consume,hit:main?.hit||0,rate:main?.rate||0,balance,mbal,drain,mdrain,regen,globe,leech,budget,points:normal.length,asc:asc.length,arm,other,warnings,req,need,crit:main?.chance||0,bonus:a.bonus+a.unique*enc.boss,speed:a.speed,fire:res[0],ice:res[1],light:res[2],chaos:res[3],move:a.move,armour:a.armour*pct(a.pctArm),evasion:a.evasion*pct(a.pctEva),block:a.block}
}
