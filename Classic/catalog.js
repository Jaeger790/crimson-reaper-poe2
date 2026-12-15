const N=DATA.nodes,L=DATA.levels,EX='Exsanguinate',BO='Bonestorm',VU='Vulnerability',LR='Life Remnants',BR='Blood Reservoir',ICE='Ice Nova';
const slots={
 'Main hand':['wand','Wand','Compare +physical spell levels first, then spell damage, cast speed and spell crit. An Offering Wand can supply Exsanguinate. Verify the granted level and sockets. Reap requires a Reaping Staff and an empty off hand.'],
 'Off hand':['shield-half','Focus','Prioritize a high energy shield focus with spell levels, damage and cast speed. Try a shield for survivability. Its block is listed separately from your hit pool.'],
 'Helmet':['crown','Circlet','Energy shield, maximum life, Intelligence and missing resistances. Keep enough Intelligence if you refund attribute nodes.'],
 'Body armour':['shirt','Robe','Buy the largest item energy shield you can afford after capping resistances. Crimson Power adds the chest’s displayed energy shield as life. Enter the final local ES only once.'],
 'Gloves':['hand','Gloves','Life and resistances first, then energy shield and spell critical chance if available. Local attack crit does not apply.'],
 'Boots':['footprints','Boots','Movement speed first. Aim for 25–30% as a practical mapping target. Add life, energy shield and resistance.'],
 'Amulet':['gem','Amulet','Spell levels and damage, then attributes and Spirit. Dangerous Blossom adds 10% extra physical damage. Instill with Liquid Paranoia, Liquid Envy and Concentrated Liquid Isolation after checking the preview.'],
 'Belt':['orbit','Belt','Use life, Strength, chaos resistance and charm slots to fill gaps. Consider flask sustain when learning bosses.'],
 'Ring I':['circle-dot','Ring','Fill elemental resistance gaps, life and attributes. Then test cast speed or mana recovery.'],
 'Ring II':['circle-dot','Ring','Use this flex slot to keep support requirements and resistance caps after a weapon swap.'],
 'Life flask':['flask-round','Life flask','Look for enough recovery to survive a missed volley. Save charges for movement and downtime. Temporary flask effects are excluded.'],
 'Mana flask':['flask-round','Mana flask','Test several channels between pickups. Add efficiency if flask charges are your only way to continue casting.'],
 'Charm I':['sparkles','Charm','Cover freeze or stun first. Conditional effects are not summed into permanent stats.'],
 'Charm II':['sparkles','Charm','Choose a second ailment defense when your belt has room.'],
 'Charm III':['sparkles','Charm','Target an encounter-specific threat. Check that your belt allows a third charm.'],
 'Jewel':['diamond','Jewel','Requires an allocated jewel socket. The socket beside Remnant Attraction is 36130. Prioritize critical damage, spell damage and energy shield.']
};
const fields={life:'Maximum life',mana:'Maximum mana',es:'Energy shield',armour:'Armour',evasion:'Evasion',spirit:'Spirit',str:'Strength',dex:'Dexterity',int:'Intelligence',fire:'Fire res %',ice:'Cold res %',light:'Lightning res %',chaos:'Chaos res %',move:'Movement %',block:'Block %',spell:'Spell damage %',phys:'Physical damage %',cold:'Cold damage %',speed:'Cast speed %',crit:'Increased spell crit %',bonus:'Critical damage bonus %',levels:'All spell skill levels',gemLv:'Spell gem levels only',physicalLv:'Physical spell levels',coldLv:'Cold spell levels',gain:'Extra physical %',extra:'Physical as chaos %',flat:'Average added spell physical',regen:'Flat life per second',manaReg:'Mana regen %',pctES:'Global ES %',pctLife:'Global life %',pctMana:'Global mana %',resEff:'Reservation efficiency %',cost:'Life cost %',manaCost:'Mana cost %',leech:'Spell leech %',amt:'Leech amount %',rLvl:'Required level',rStr:'Required Str',rDex:'Required Dex',rInt:'Required Int'};
Object.assign(fields,{attack:'Attack damage %',atkSpeed:'Attack speed %',atkCrit:'Increased attack crit %',wSpeed:'Weapon attacks / s',wCrit:'Weapon crit chance %',wPhys:'Weapon avg physical',wCold:'Weapon avg cold',wFire:'Weapon avg fire',wLight:'Weapon avg lightning',wChaos:'Weapon avg chaos',atkPhys:'Added attack physical',atkCold:'Added attack cold',atkFire:'Added attack fire',atkLight:'Added attack lightning',atkChaos:'Added attack chaos',elem:'Elemental damage %',fireDmg:'Fire damage %',lightDmg:'Lightning damage %',chaosDmg:'Chaos damage %',globalDmg:'All damage %',globalCrit:'Global crit chance % increase',flatCold:'Added spell cold',flatFire:'Added spell fire',flatLight:'Added spell lightning',flatChaos:'Added spell chaos',pctArm:'Global armour %',pctEva:'Global evasion %',gainCold:'Extra cold %',two:'Two-handed (1 = yes)'});
const examples={
 'Main hand':['Carved Wand',{spell:88,speed:16,crit:33,physicalLv:2}],
 'Off hand':['Runed Focus',{es:196,spell:50,bonus:22,gemLv:1}],
 'Helmet':['Silk Circlet',{es:230,life:95,int:25,ice:36,light:29}],
 'Body armour':['Woven Robe',{es:545,life:124,fire:38,chaos:24}],
 'Gloves':['Embroidered Gloves',{es:114,life:89,light:39,fire:29,str:24}],
 'Boots':['Silk Slippers',{move:30,es:98,life:86,ice:39,chaos:29}],
 'Amulet':['Gold Amulet',{spell:37,str:36,dex:15,life:82,light:32}],
 'Belt':['Heavy Belt',{str:36,life:135,fire:36,ice:34,chaos:29}],
 'Ring I':['Ruby Ring',{life:79,fire:40,light:38,chaos:19,manaReg:32}],
 'Ring II':['Sapphire Ring',{life:85,ice:33,mana:105,chaos:21,manaReg:42}],
 'Life flask':['Life flask',{}],'Mana flask':['Mana flask',{}],'Charm I':['Freeze charm',{}]
};
// [category, icon, cast seconds, base crit, reservation, guide, recommended links]
const skills={
 [EX]:['Physical','droplets',1,15,0,'Your clearing spell and boss opener. Learn it from Blood Barbs or an Offering Wand. Each initial hit adds twice its damage as Corrupted Blood. Another cast cannot spend it. Quality improves target coverage.',['Brutality II','Rapid Casting II','Heft','Efficiency II','Chain II']],
 [BO]:['Physical','swords',.12,15,0,'Tier 5 at level 14. Channel into safe windows, release to spend Corrupted Blood, then move. The projectile model excludes overlapping explosions and attack-only Impales. Quality can speed the channel.',['Brutality II','Physical Mastery','Rapid Casting II','Considered Casting','Efficiency II']],
 [VU]:['Curse','eye',.7,0,0,'Tier 7 at level 22. Cast before a boss window. Check its enemy level cap at low levels. Focused Curse shortens the delay. Socket into Blasphemy only if you can stay close.',['Focused Curse','Efficiency II','Magnified Area I','Prolonged Duration I']],
 'Bone Cage':['Physical','crown',1,15,0,'Tier 3 at level 6. Use when surrounded. Pins on contact, so test the Pin slider in encounter settings. Quality helps Pin and coverage.',['Magnified Area I','Efficiency I','Brutality I']],
 'Bone Blast':['Physical','skull',.75,14,0,'Granted by a Bone Wand. Move during the delayed strike. Replace it when Bonestorm is ready.',['Brutality I','Rapid Casting I']],
 'Unearth':['Physical','ghost',.95,15,0,'Tier 1. Aim across corpses to raise temporary constructs. Only the initial spell hit is scored.',['Brutality I','Magnified Area I']],
 'Reap':['Physical','moon',1.2,14,0,'Granted by a Reaping Staff. A slower sweeping finisher. Test the loss of your focus. Culling and Critical Weakness are excluded.',['Brutality II','Heft','Considered Casting']],
 'Frostbolt':['Cold','snowflake',.8,12,0,'Level 14. Piercing cold projectile. Estimate counts the projectile hit only, excluding the explosion and secondary casts.',['Cold Attunement','Rapid Casting II','Cold Mastery']],
 [ICE]:['Cold','snowflake',1,12,0,'Tier 1. Use for radial control on a cold setup. Cold damage and penetration apply here. No automatic credit for freezing.',['Cold Mastery','Rapid Casting II','Magnified Area I']],
 'Frost Bomb':['Cold','sparkles',.8,13,0,'Tier 1. Place under a stationary target to apply exposure. Six-second cooldown. Set cold resistance after exposure in the encounter.',['Cold Mastery','Magnified Area I']],
 [LR]:['Granted','heart-pulse',0,0,0,'Sanguimancy grants this persistent skill. Pick up globs for life overflow. One per three seconds from a single target at most before additional spawns. No base Spirit cost.',['Vitality I','Clarity I']],
 [BR]:['Granted','flask-round',0,0,0,'Sanguine Tides stores blood from actual leech recovery and remnant pickups. Release within three metres when safe. Ordinary spell scaling does not multiply its damage.',['Prolonged Duration I']],
 'Convalescence':['Spirit','shield-check',0,0,30,'First choice at 30 Spirit. Tier 4, level 10. Activate after a hit to start ES recharge and protect it briefly. Use before you are surrounded. Keep active on both sets.',['Clarity I','Vitality I']],
 'Arctic Armour':['Spirit','snowflake',0,0,30,'Tier 4. Add at 60 Spirit if melee attackers are a problem. Its reactive cold bursts can chill attackers. It does not give flat physical mitigation.',['Clarity I','Vitality I']],
 'Time of Need':['Spirit','sun',0,0,30,'Tier 8. Periodic healing and curse or elemental ailment cleanse. Use a lower level if short on Strength. It cannot replace instant recovery.',['Clarity I','Vitality I']],
 'Blink':['Spirit','wind',0,0,60,'Tier 8. Replaces dodge roll. Pair with Convalescence at 90 Spirit. Keep active on both sets and practice the cooldown.',['Clarity I']],
 'Blasphemy':['Spirit','eye',0,0,60,'Tier 8. This setup links one Vulnerability as an aura. Reserve 60 Spirit, accept lower magnitude and stay in range. Prefer manual curse for distant bosses.',['Clarity I']],
 'Ghost Dance':['Spirit','ghost',0,0,30,'Tier 4. Only worth considering with substantial evasion and enough Dexterity. Shrouds grant temporary ES recovery.',['Clarity I']],
 'Mana Remnants':['Spirit','droplet',0,0,30,'Tier 4. Requires elemental ailments on enemies to generate mana pickups. Pure physical spells alone will not sustain this.',['Clarity I']],
 'Lingering Illusion':['Spirit','moon',0,0,30,'Tier 8. Dodge rolls leave a decoy. Collect a Power Charge after its destruction for larger Bonestorm explosions. Avoid pairing with Blink.',[]],
 'Grim Feast':['Spirit','skull',0,0,30,'In 1.0 this stores minion life for resurrection. Skip it on the self-cast Blood Mage.',[]],
 'Archmage':['Spirit','zap',0,0,100,'Experimental. Extra lightning and additional mana cost for non-channelled spells. Bonestorm is excluded. Only reservation is scored here.',[]],
 'Cast on Critical':['Spirit','sparkles',0,0,100,'Meta skill. Record the triggered setup in Notes. Trigger energy and secondary casts are not modeled. Budget its reservation first.',[]]
};
// name: [attribute, cost factor, additional Spirit, description]
const supports={
 'Cold Attunement':['int',1,0,'Gain 25% as extra cold damage. Halves fire and lightning damage. Pure Brutality suppresses the cold hit.'],
 'Brutality I':['str',1.2,0,'Gain 25% extra physical. Halves elemental damage.'],
 'Brutality II':['str',1.2,0,'Gain 30% extra physical. Halves elemental damage. Works with chaos.'],
 'Pure Brutality':['str',1.2,0,'30% more physical. Removes elemental and chaos damage.'],
 'Rapid Casting I':['int',1,0,'15% increased cast speed.'],
 'Rapid Casting II':['int',1,0,'20% increased cast speed. Check channel costs.'],
 'Efficiency I':['str',.7,0,'30% less cost. Use when sustain interrupts casting.'],
 'Efficiency II':['str',.6,0,'40% less cost. Check the actual percentage life cost in game.'],
 'Heft':['str',1.2,0,'30% more maximum physical hit damage. The minimum is unchanged.'],
 'Physical Mastery':['int',1,0,'+1 to supported physical skill level.'],
 'Cold Mastery':['int',1,0,'+1 to supported cold skill level.'],
 'Considered Casting':['int',1.15,0,'35% more damage, 15% less cast speed. Strong if releases stay safe.'],
 'Chain II':['dex',1,0,'Two more chains. Hits after chaining deal 50% less damage. For pack spread only.'],
 'Concentrated Area':['int',1,0,'30% more area damage, 50% less area. Does not boost the Bonestorm projectile itself.'],
 'Magnified Area I':['int',1.3,0,'35% increased area. Useful for Bone Cage and curses.'],
 'Mobility':['dex',1,0,'Reduces the movement penalty while casting by 25%.'],
 'Focused Curse':['int',1.2,0,'50% less curse delay.'],
 'Prolonged Duration I':['str',1.2,0,'30% more duration. Does not directly boost hits.'],
 'Vitality I':['str',1,20,'Reserve 20 additional Spirit for 1% life regeneration per second.'],
 'Clarity I':['int',1,10,'Reserve 10 additional Spirit for 30% increased mana regeneration.']
};
function family(x){return x.replace(/^Pure /,'').replace(/ I+$/,'').replace(/^(Cold|Physical) Mastery$/,'Mastery')}
function allowed(n,s){
 let type=skills[n][0];if(supports[s][2])return ['Spirit','Granted'].includes(type)&&!['Grim Feast','Cast on Critical','Archmage','Lingering Illusion'].includes(n);
 if(n===BR)return s==='Prolonged Duration I';
 if(['Spirit','Granted'].includes(type))return false;
 if(s==='Focused Curse')return n===VU;
 if(s==='Prolonged Duration I')return ![EX,BO].includes(n);
 if(s==='Chain II')return n===EX;
 if(s==='Cold Mastery')return type==='Cold';
 if(s==='Physical Mastery')return type==='Physical'||n===VU;
 if(s.includes('Area'))return n!==EX&&(s!=='Concentrated Area'||n!==VU);
 if(s==='Cold Attunement'||/^Brutality /.test(s))return type==='Physical'||type==='Cold';
 if(s==='Heft'||s==='Pure Brutality')return type==='Physical';
 if(s==='Considered Casting')return type!=='Curse';
 if(s==='Mobility')return n!==BO;
 return true
}
const cfg={
 lvl:['Character level',100,1,100],quest:['Bonus passive points',24,0,40],spirit:['Base Spirit',100,0,1000],penalty:['Elemental penalty %',60,0,200],life:['Life adjustment',0,-5000,50000],mana:['Mana adjustment',0,-5000,50000],baseReg:['Base mana regen / s',35,0,5000],str:['Additional Strength',0,0,500],dex:['Additional Dexterity',0,0,500],int:['Additional Intelligence',0,0,500],charm:['Charm slots',1,1,3]
};
const target={elements:['Fire and lightning resistance %',40,-100,100],arm:['Armour before curse',22000,0,200000],cold:['Cold resistance %',40,-100,100],chaos:['Chaos resistance %',25,-100,100],pin:['Pinned uptime %',5,0,100],freeze:['Frozen uptime %',0,0,100],full:['Full life uptime %',25,0,100],rolls:['Critical rolls / s',1.5,0,20],steps:['Channel steps',10,3,20],hit:['Projectiles landed %',80,0,100],delay:['Release delay (s)',.35,0,5],leech:['Leech resistance %',70,0,100],up:['Leech uptime %',70,0,100],pickup:['Remnants collected / s',.2,0,20],vig:['Recent pickup uptime %',60,0,100],cast:['Active time %',70,0,100],boss:['Unique target (1 or 0)',1,0,1]};
for(let title of ['Boss','Mapping']){
 const opt=structuredClone(DATA.options.Endgame);
 opt.plans.normal=["4739","18845","1755","41965","51184","22314","51968","51335","29502","36302","22290","48821","5501","32404","15618","57710","40783","63009","37593","63739","53975","33254","55104","19125","8616","46819","3472","56640","10398","13909","62679","40985","4456","34058","59376","1543","14096","44293","46358","30979","8631","32660","24483","19240","4847","6294","52429","58930","14934","44733","1433","48530","39130","14294","26682","59256","36286","41130","31238","48552","44495","50104","32745","40276","60241","58183","21245","61179","57178","23382","17505","28774","10295","39037","11672","48030","41372","6715","116","62436","3215","47177","8569","49046","4203","59603","62159","57110","46034","50574","19426","15443","30555","53960","49220","4157","34168","14725","34233","41029","25557","4059","18744","60324","1506","42339","60974","44223","20024","55088","10382","22152","15304","16466","41645","6490","14082","8831","517","9642","14666","2254","58362"];
 DATA.options[title]=opt
}
const defaults=o=>Object.fromEntries(Object.entries(o).map(([k,v])=>[k,v[1]]));
const gem=(name,links=[],level=20)=>({name,level,q:0,links,on:true,life:null,mana:null,notes:''});
function fresh(key='Endgame',empty=false){
 const old=DATA.options[key],gear={};
 if(!empty)for(const [slot,[name,stats]] of Object.entries(examples))gear[slot]={name,stats,notes:'',raw:'',unread:[]};
 if(key==='Wand')gear['Main hand'].name='Offering Wand';
 const b={name:empty?'New Blood Mage':key==='Endgame'?'Crimson Reaper':key+' · Reaper',notes:'',base:defaults(cfg),enc:defaults(target),gear,stash:[],gems:empty?[]:[gem(EX,['Brutality II','Rapid Casting II','Heft','Efficiency II']),gem(BO,['Brutality II','Rapid Casting II','Physical Mastery','Efficiency II']),gem(VU,['Focused Curse','Efficiency II']),gem('Bone Cage',['Magnified Area I','Efficiency I']),gem(LR),gem(BR),gem('Convalescence',['Clarity I']),gem('Arctic Armour'),gem('Time of Need',[],12)],tree:empty?{normal:[],asc:[]} :structuredClone(old.plans),attrs:{},owned:{normal:0,asc:0},mode:'plan',ascended:!empty,main:EX};
 if(empty)Object.assign(b.base,{lvl:1,quest:0,spirit:0,penalty:0,baseReg:2});
 if(['Boss','Mapping'].includes(key)){
  b.gems[0].links.push(key==='Boss'?'Considered Casting':'Chain II');
  b.gems[1].links.push('Considered Casting');
  b.notes=(key==='Boss'?'Use both fifth sockets for Considered Casting when you have time to channel.':'Use Chain II for pack coverage and Considered Casting on Bonestorm for rares.')+' Swap 47307 for 22290 only with reliable recent critical hits. Check the required sockets and granted skill levels in game. Compare with Endgame for a four-support option.'
 }
 if(['Blood surge','Blood rush'].includes(key)){
 b.name=key==='Blood surge'?'Crimson Reaper':key+' · Reaper';
 b.gems[1].on=false;b.gems[0].links.push(key==='Blood surge'?'Considered Casting':'Chain II');
 b.notes='Exsanguinate direct hits with sample equipment. Enable Bonestorm in Gems to compare the two-spell rotation.'
 }
 if(key==='Frost'){b.direct=true;b.gems.push(gem(ICE,['Cold Mastery','Rapid Casting II']));b.main=ICE}
 return b
}
