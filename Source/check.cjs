const fs=require('node:fs'),assert=require('node:assert/strict');
process.chdir(__dirname);
const DATA=JSON.parse(fs.readFileSync('atlas.json','utf8'));
const routes=Object.fromEntries(fs.readdirSync('../Routes').map(n=>[n.replace('Exsanguinate_DPS_','Exsanguinate ').replaceAll('_',' ').slice(0,-5),JSON.parse(fs.readFileSync('../Routes/'+n))]));
const code=['runtime','catalog','combat','expansion','encounter','engine','sigils','tree','armoury'].map(x=>fs.readFileSync(x+'.js','utf8')).join('\n').replace('RUST_BINARY',fs.readFileSync('rust/engine.wasm').toString('base64')).replace('GEM_DATA',fs.readFileSync('gemdb.json','utf8')).replace('ROUTES_FROM_FILES',JSON.stringify(routes));
eval(code+'\n'+fs.readFileSync('init.js','utf8').split('function loadData')[0]+`
let count=0;
for(const k of Object.keys(DATA.options)){
 const b=validate(fresh(k)),v=evaluate(b);
 console.log(k, v.points, Math.round(v.cycle), v.free);
 if(k==='Boss')assert.equal(Math.round(v.cycle),54822);
 if(k==='Endgame')assert.equal(Math.round(v.cycle),45612);
 b.mode='owned';
 for(let i=0;i<=b.tree.normal.length;i++){
  b.owned.normal=i;
  const s=evaluate(b);
  assert(Number.isFinite(s.cycle+s.pool+s.rate+s.balance+s.mbal));
  count++;
 }
}
assert.equal(count,1398+4*124);
for(let n of Object.keys(skills)){let b=fresh('Endgame',true);b.gems=[gem(n,skills[n][6])];let s=evaluate(validate(b));assert(Number.isFinite(s.rate+s.free+s.balance))}
console.log('Checks passed for '+count+' regular passive prefixes.');
`);
eval(code+'\n'+fs.readFileSync('init.js','utf8').split('function loadData')[0]+`
for(const prof of Object.keys(classes)){
 let b=validate(classBuild(prof)),s=evaluate(b);
 assert(s.dps>0&&s.ehp>0);
 b.tech.links[0].more=50;b.enc.arm=0;
 let boosted=evaluate(b);b.tech.links[0].more=0;
 assert(Math.abs(boosted.dps/evaluate(b).dps-1.5)<1e-8);
 b.gear.Helmet.stats.life+=500;
 assert(evaluate(b).physicalMax>s.physicalMax);
 assert.throws(()=>validate({...b,tech:{...b.tech,min:-1}}));
 console.log(prof, s.dps.toFixed(1),s.ehp.toFixed(1))
}
let b=fresh('Endgame',true);
let d=defence(b,{armour:10000,armourP:0,evasion:0,evP:0,block:0},500,0,[75,75,75,0]);
assert.equal(d.physicalMax,1000);assert.equal(d.elementalMax,2000);assert.equal(d.chaosMax,500);
for (const f of fs.readdirSync('../Profiles'))validate(JSON.parse(fs.readFileSync('../Profiles/'+f,'utf8')).build);
console.log('Defence, skill scaling, class and profile tests passed')
`);
eval(code+'\n'+fs.readFileSync('init.js','utf8').split('function loadData')[0]+`
const pristine=JSON.stringify(fresh());
for(const name in classes){
 let b=validate(starterBuild(name)),s=evaluate(b);
 console.log(name,s.main?.name,Math.round(s.dps),s.warnings.filter(x=>x.sev>1).map(x=>x.msg));
 assert(s.dps>0&&s.ehp>0);
 assert(!s.warnings.some(x=>/Need [0-9]/.test(x.msg)));
 for(let t of pathsByClass[name]){
   if(t==='Blood Mage') continue;
   let draft=clone(b);draft.path={name:t,entries:[{key:'life',label:'test',value:100}]};
   assert.equal(evaluate(validate(draft)).life-s.life,100);
 }
}
assert.equal(pristine,JSON.stringify(fresh()),'A template changed another template');
const base=starterBuild('Ranger');
base.enc.arm=0;base.enc.cast=100;
base.scenario={...scenario(base),lightningRes:0};
base.tree.normal=[];base.gear={'Main hand':{name:'Bow',stats:{weaponMin:100,weaponMax:100,baseCrit:0,aps:2,hitChance:100},raw:'',unread:[],notes:''}};
base.gems[0].links=[];
assert.equal(evaluate(base).dps,500);
base.scenario.lightningRes=50;
assert(Math.abs(evaluate(base).dps-300)<.0001);
base.gear['Main hand'].stats.hitChance=0;assert.equal(evaluate(base).dps,0);
let b=fresh();b.rotation=false;
let s=evaluate(b);assert.equal(s.cycle,0);assert.equal(Math.round(s.dps),13233);
const blade=parseGear('Rarity: Rare\\nSample\\nSword\\n--------\\nPhysical Damage: 111-287 (augmented)\\nAttacks per Second: 1.51\\nCritical Hit Chance: 7.25%\\n--------\\n120% increased Physical Damage');
assert.equal(blade.stats.weaponMax,287);assert.equal(blade.stats.aps,1.51);assert.equal(blade.stats.baseCrit,7.25);assert(!blade.stats.phys);
const fight={hp:1e6,hit:1000,kind:0,interval:1,window:30,rotation:false};
const a={life:1000,es:1000,mana:50,armour:10000,res:[75,0,0,0],balance:0,mbal:0};
assert.equal(exchange(b,a,fight).t,4);
assert.equal(exchange(b,a,{...fight,kind:1}).t,8);
assert.equal(exchange(b,a,{...fight,kind:4}).trace[1].h,500);
assert.equal(exchange(b,a,{...fight,kind:4}).t,2);
assert.equal(exchange(b,{...a,mbal:-40},fight).t,1.25);
for(let name in extended){
 const c=starterBuild(isAttack(name)?'Ranger':'Sorceress');
 c.gems=[gem(name,skills[name][6])];c.main=name;
 for(let row of L[name].filter(r=>r[0]<=20)){
   c.gems[0].level=row[0];let x=evaluate(validate(c));
   assert(x.dps>0&&Number.isFinite(x.dps),name+' level '+row[0])
 }
}
console.log('Native builds, ascendancy edits, weapon parsing, conversion, replay and extended skill tests passed.');
`);
eval(code+'\n'+fs.readFileSync('init.js','utf8').split('function loadData')[0]+`
const legacy=fresh('Blood surge');
legacy.direct=true;legacy.enc.elements=30;
legacy.trial={Helmet:exampleItem('Sample',{life:15,pctArm:20,flatFire:25}),Belt:null};
const b=upgradeVI(legacy),v=applyTrial(b,true);
assert.equal(b.rotation,false);assert.equal(b.scenario.lightningRes,30);
assert.equal(b.trial.Helmet.stats.armourP,20);
assert.equal(v.stash.length,2);assert.equal(v.gear.Belt,undefined);
assert.equal(b.gear.Belt.name,'Heavy Belt');
assert.equal(legacy.trial.Helmet.stats.pctArm,20);
assert(!v.trial);validate(v);assert(evaluate(v).dps>0);
assert.throws(()=>upgradeVI({...legacy,sheet:{}}));
assert.throws(()=>validate({...v,trial:{Unknown:null}}));
console.log('Staging, stash, VI migration and invalid import tests passed');
`);
