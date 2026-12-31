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
{
 const lines=(...x)=>x.join(String.fromCharCode(10));
 const testWand=lines('Item Class: Wands','Rarity: Rare','Dawn Splinter','Ash Wand','--------',
   'Requires: Level 26','--------','Grants Skill: Level 7 Bone Blast','--------',
   '{ Prefix Modifier (Tier: 2) }','32(30-35)% more Spell Damage','+14(13-17) to Intelligence',
   '18(16-20)% increased Critical Spell Damage Bonus','17% of Spell Mana Cost Converted to Life Cost','Unknown special effect');
 const parsed=duelRead(testWand,'Helmet');
 assert.equal(parsed.type,'Main hand');
 assert.deepEqual(parsed.item.stats,{rLvl:26,moreSpell:32,int:14,spellBonus:18,conv:17});
 assert.deepEqual(parsed.item.unread,['Unknown special effect']);
 assert.throws(()=>duelRead(lines(testWand,testWand),'Helmet'),/one item/);
 assert.throws(()=>duelRead('not an item','Gloves'),/recognized/);
 const build=validate(fresh('Blood surge')), beforeDuel=JSON.stringify(build);
 const robe=(...mods)=>duelRead(lines('Item Class: Body Armours','Rarity: Rare','Solstice','Silk Robe','--------',...mods),'Main hand');
 const project=card=>evaluate(validate(pickupBuild(build,card.type,card.item)));
 const left=project(robe('+300 to maximum Life','20% increased Spell Damage'));
 const right=project(robe('+40% to Fire Resistance','45% increased Spell Damage'));
 assert.equal(duelStat('life',left,right).amount,'−300');
 assert.equal(duelStat('fire',left,right).amount,'+40%');
 assert(duelStat('fire',{fire:80},{fire:85}).line.includes('capped'));
 assert(duelStat('fire',{fire:60},{fire:85}).line.includes('+15% effective'));
 assert.equal(duelStat('flatFire',left,project(robe('Adds 30 to 50 Fire Damage to Spells'))).amount,'+40');
 assert(right.dps>left.dps);
 assert.equal(gearGrade(left,left,'Physical',.5).letter,'C');
 assert.equal(gearGrade(right,left,'Fire',.5).score,-gearGrade(left,right,'Fire',.5).score);
 const rendered=compareOutput(left,right,'Physical',.5,['<em>'],true);
 assert(rendered.includes('−300')&&rendered.includes('+40%')&&rendered.includes('PARTIAL ESTIMATE')&&rendered.includes('&lt;em&gt;')&&!/undefined|NaN/.test(rendered));
 assert(compareOutput(left,right,'Physical',.5,[],false,true).includes('Check requirements'));
 assert.equal(JSON.stringify(build),beforeDuel);
 console.log('Gear comparison parser, deltas, grade and isolation checks passed.');
}
{
 const round=x=>JSON.parse(JSON.stringify(x));
 const seen=new Set();
 const builds=[];
 for(const prof of Object.keys(classes)){
  for(const path of ['Base class',...pathsByClass[prof]]){
   const b=starterBuild(prof);b.name=prof+' · '+path;
   if(path==='Blood Mage')b.ascended=true;
   else if(path!=='Base class')b.path={name:path,entries:[{label:'Example',key:'life',value:8}]};
   const a=portraitInfo(prof,path);
   assert(portraitSheets[a.sheet].startsWith('data:image/webp;base64,'));
   assert.equal(a.name,path==='Base class'?prof:path);
   seen.add(a.sheet+' '+a.position);
   const copy=loadData(round(characterFile(b)));
   assert.deepEqual(copy,round(b));
   assert.equal(evaluate(copy).dps,evaluate(b).dps);
   assert.equal(buildArt(copy),buildArt(b));
   builds.push(b);
  }
 }
 assert.equal(seen.size,36);
 assert.equal(seen.size,portraitNames.length);
 assert.equal(new Set(portraitSheets).size,4);
 const original=validate(fresh('Blood surge'));
 original.notes='omit_notes';original.name='Moon <img onerror> & frost';
 original.gear['Main hand'].raw='omit_raw';
 original.trial={Gloves:null};
 original.stash=[{slot:'Helmet',item:{name:'omit_item',raw:'',notes:'',stats:{life:25},unread:[]}}];
 profiles=[original,...builds];idx=5;B=profiles[idx];A=evaluate(B);
 const snapshot=round(profiles);
 const outputs=[];
 const prevSave=saveFile;
 try{
   saveFile=(contents,name,type)=>outputs.push({contents,name,type});
   act('saveBuild:0');act('saveRoute:0');act('saveSummary:0');act('saveAll');act('saveAll:2');
 }finally{saveFile=prevSave}
 assert.equal(outputs.length,5);
 assert.deepEqual(loadData(JSON.parse(outputs[0].contents)),round(original));
 assert.deepEqual(JSON.parse(outputs[1].contents).plans,original.tree);
 assert(outputs[2].contents.includes('&lt;img onerror&gt; &amp; frost'));
 assert(!/omit_notes|omit_item|omit_raw|<script/i.test(outputs[2].contents));
 assert(outputs[2].contents.includes('data:image/webp;base64,'));
 const backup=JSON.parse(outputs[3].contents);
 assert.equal(outputs[3].contents,outputs[4].contents);
 assert.equal(backup.active,idx);
 assert.deepEqual(collectionCopies(backup,[]),snapshot);
 const copies=collectionCopies(backup,profiles);
 assert.equal(new Set([...profiles,...copies].map(b=>b.name)).size,2*profiles.length);
 const bad=round(backup);bad.builds.at(-1).tree.normal.push('invalid');
 assert.throws(()=>restoreCollection(bad));
 assert.throws(()=>restoreCollection({...backup,active:-1}));
 assert.deepEqual(round(profiles),snapshot);
 assert.equal(B,profiles[5]);
 assert.equal(idx,5);
 console.log('36 unique portraits, single exports, bulk backup, duplicate names, privacy and invalid restore checks passed.');
}
console.log('Source assembly and view render checks passed.');
`);
