const fs=require('node:fs'),assert=require('node:assert/strict');
process.chdir(__dirname);
const out=fs.readFileSync('../dist/index.html','utf8').split('<script>')[1].split('</script>')[0];
const el={};const document={getElementById:id=>el[id]??={value:'',querySelector:()=>({}),querySelectorAll:()=>[],close(){},showModal(){}},addEventListener(){}};const localStorage={setItem(){},getItem(){return null}};const window={scrollTo(){}};
eval(out+`
for (const b of [fresh(),...Object.keys(classes).map(classBuild),...Object.keys(classes).map(starterBuild)]){
 B=validate(b);A=evaluate(B);profiles=[B];
 for (let view of [overview,armoury,equipment,gemsPage,passivesPage,comparePage,guidePage,buildsPage,battlePage]){
  let src=view();assert(!src.includes('NaN'),view.name)
 }
 mountCompare();settings();settings(true);customEditor()
}

B=validate(fresh('Blood surge'));A=evaluate(B);
const original=JSON.stringify(B);
const raw=['Item Class: Amulets','Rarity: Rare','Ash Locket','Gold Amulet','--------','+3 to Level of all Spell Skills','58% increased Spell Damage','+20 to maximum Life'].join(String.fromCharCode(10));
assert.equal(pickupSlot(raw,'Boots'),'Amulet');
assert.equal(pickupSlot('Item Class: Rings','Ring II'),'Ring II');
assert.equal(pickupSlot('Item Class: Body Armours','Amulet'),'Body armour');
assert.equal(pickupSlot('Item Class: Foci','Belt'),'Off hand');
const incoming=parseGear(raw),trial=pickupBuild(B,'Amulet',incoming);
assert.equal(incoming.stats.levels,3);
assert.equal(incoming.stats.life,20);
assert.equal(incoming.stats.spell,58);
assert.equal(JSON.stringify(B),original);
assert.equal(trial.gear.Amulet.name,'Ash Locket · Gold Amulet');
const staff=exampleItem('Reaping Staff',{spell:10,two:1});
let testSwap=clone(B);keepSwap(testSwap,'Main hand',staff);
assert(!testSwap.gear['Off hand']);assert(testSwap.stash.some(x=>x.slot==='Off hand'));
assert(!incompatible(exampleItem('Bow',{}),exampleItem('Quiver',{})));
assert(incompatible(staff,exampleItem('Quiver',{})));
for(const [dps,ehp,result] of [[1,1,'Upgrade'],[-1,0,'Downgrade'],[-1,1,'Trade-off'],[0,0,'No change']]){
 const rendered=impactSummary({...A,dps:A.dps+dps,ehp:A.ehp+ehp});
 assert(rendered.includes(result)&&!rendered.includes('NaN'));
}
assert(!impactSummary(A,{...A,dps:0}).includes('Infinity'));
assert(impactSummary(A,A,scenario(B),'<img src=x>').includes('&lt;img'));
const symbols=new Set();
for(const [id,n]of Object.entries(N))if(n.ok){
 const k=symbolOf(id);symbols.add(k);assert(ICONS[seals[k][1]],id);
}
assert(symbols.size>40);
for(let i of B.tree.normal.slice(0,20)){
 const path=toPath(i,[],'normal');assert(path.length&&path.at(-1)===i);assert(validRoute(path,'normal'));
}
const attr=B.tree.normal.find(i=>N[i].t==='attribute');
if(attr)for(const [k,v]of [['Intelligence',4],['Strength',2],['Dexterity',3]]){B.attrs[attr]=k;assert.equal(symbolOf(attr),v)}
console.log('Gear, path, attribute, and symbol checks passed.',symbols.size,'active symbol families');
console.log('Source assembly and view render checks passed.');
`);
