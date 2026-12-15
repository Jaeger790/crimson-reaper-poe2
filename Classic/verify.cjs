const fs=require('node:fs'),assert=require('node:assert/strict');
process.chdir(__dirname);
const DATA=JSON.parse(fs.readFileSync('atlas.json','utf8')),ICONS=JSON.parse(fs.readFileSync('assets/icons.json','utf8'));
const docMock={getElementById:()=>null};
const code=['catalog','engine','sheet','tree','app','edit','compare','armoury','init'].map(x=>fs.readFileSync(x+'.js','utf8')).join('\n').split("$('file').onchange")[0];
const document=docMock;
eval(code+'\n'+function tests(){
 const approx=(x,y)=>assert(Math.abs(x-y)<1e-6,x+' vs '+y);
 let base=validate(fresh('Blood surge'));
 let a=evaluate(base);assert.equal(Math.round(a.projected),15185);assert.equal(a.cycle,0);
 let names=['Body armour','Main hand'];
 base.trial=Object.fromEntries(names.map(k=>[k,exampleItem(...tryouts[k][0])]));
 let trial=applyTrial(base,true);assert.equal(trial.stash.length,2);
 assert.equal(Math.round(evaluate(trial).projected),19116);assert.equal(evaluate(trial).fire,45);
 assert.equal(base.gear['Body armour'].name,'Woven Robe');assert.equal(base.stash.length,0);
 let data=JSON.parse(JSON.stringify({format:version,build:base}));assert.deepEqual(loadData(data),base);
 data.build.trial.Helmet={stats:{life:100}};assert.throws(()=>loadData(data));
 let f=fresh('Endgame',true);f.base.lvl=100;f.gems=[gem('Frostbolt')];f.main='Frostbolt';Object.assign(f.enc,{arm:0,cold:0,cast:100});
 let cold=evaluate(f);approx(cold.hit,180*1.12);
 f.gems[0].links=['Brutality II'];let mixed=evaluate(validate(f));
 approx(mixed.main.parts[0],54*1.12);approx(mixed.main.parts[1],90*1.12);
 f.gems=[gem('Bone Cage',['Cold Attunement'])];f.main='Bone Cage';
 let m=evaluate(validate(f));approx(m.main.parts[1],.25*m.main.parts[0]);
 let weapon=parseGear('Item Class: Bows\nRarity: Rare\nTest\nLongbow\n--------\nPhysical Damage: 120-280 (augmented)\nAttacks per Second: 1.50 (augmented)\nCritical Hit Chance: 8.00%\n--------\nRequires: Level 51, 102 Dex\n--------\n90% increased Physical Damage\n20% increased Attack Speed','Main hand');
 assert.deepEqual(weapon.stats,{two:1,wPhys:200,wSpeed:1.5,wCrit:8,rLvl:51,rDex:102});
 let chest=parseGear('Item Class: Body Armours\nRarity: Rare\nEtched Guard\nRobe\n--------\nEnergy Shield: 541 (augmented)\nArmour: 1,100\n--------\n+90 to maximum Life\n+82 to maximum Energy Shield\n40% increased Energy Shield\n+35% to Fire and Cold Resistances\nSomething strange');
 assert.deepEqual(chest.stats,{armour:1100,es:541,life:90,fire:35,ice:35});assert.equal(chest.unread.length,3);
 let b=newSheet('attack');b.gear['Main hand']=weapon;b.enc.arm=0;b.enc.cast=50;
 approx(evaluate(validate(b)).projected,200*2*(1+.08*1.5*1.3)*1.5*1.2*.5);
 assert(evaluate(b).warnings.some(x=>x.msg.includes('42 more Dexterity')));
 let s=newSheet('spell');s.enc.elements=10;
 approx(evaluate(validate(s)).projected,300*2*.9*(1+.08*1.5*1.3)*1.5*1.2*.7);
 const previous=JSON.parse(JSON.stringify({format:'crimson-reaper-5',build:fresh('Endgame')}));delete previous.build.enc.elements;
 assert.equal(loadData(previous).enc.elements,40);
 profiles=[base,b,s];
 for(let v of [...profiles,...Object.keys(DATA.options).map(k=>fresh(k))]){
 B=validate(v);A=evaluate(B);
 for(let k of slotOrder){
 focusSlot=k;let html=armoury();assert(!/NaN|Infinity|undefined/.test(html),v.name+' '+k);
 for(let o of offers)assert(Number.isFinite(o.s.projected+o.s.pool+o.s.balance+o.s.mbal));
 }
 for(let fn of [overview,buildsPage,comparePage,equipment,...(B.sheet?[]:[gemsPage,guidePage])])assert(!/NaN|Infinity/.test(fn()));
 }
 console.log('Checked sample swaps, separate profiles, body and weapon parsing, cold/physical splits, manual attacks, manual spells, all core slots and profile pages.');
}.toString().replace(/^function tests\(\)\{/,'').replace(/\}$/,''));
