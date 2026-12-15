// Symbols encode the effect. The outer profile encodes rank, and the
// surrounding route + numbered tab encode allocation independently.
const seals=[
 ['Start','crown','#ffd483'],['Jewel socket','gem','#efb7ff'],
 ['Strength','chevrons-up','#ff8077'],['Dexterity','feather','#83efad'],['Intelligence','brain-circuit','#8fbaff'],['Attribute','diamond','#f6db9e'],
 ['Life','heart','#ff8294'],['Mana','droplet','#819eff'],['Energy shield','shield-half','#76dcff'],['Armour','shirt','#efc9a4'],['Evasion','wind','#a4edb4'],['Block','shield','#ffe5a0'],['Resistance','shield-check','#a1e6de'],
 ['Critical hit','crosshair','#ff9d67'],['Accuracy','target','#e7c692'],['Projectile','arrow-up-right','#ffbb73'],['Movement','footprints','#83e6c5'],['Speed','gauge','#77e8d4'],
 ['Chaos','skull','#c4f991'],['Minion','ghost','#cd9afa'],['Bleeding','droplets','#ff758a'],['Recovery','heart-pulse','#fa94a6'],['Flask or charm','flask-round','#65dfbb'],['Curse','eye','#e49bfa'],['Totem','award','#ffbd75'],['Trap or grenade','sun','#efa576'],['Ailment','flower-2','#aed46f'],['Stun or pin','lock','#eeaf91'],['Spirit','sparkles','#a3ffe9'],
 ['Cold','snowflake','#86d6ff'],['Fire','flame','#ff8257'],['Lightning','zap','#ffe676'],['Elemental','orbit','#ceafff'],['Physical','sword','#ffa680'],['Spell','wand','#cf9aff'],['Area','focus','#ffb972'],['Attack','swords','#f78a7b'],['Duration','hourglass','#c4b2fc'],['Charge','circle-dot','#f5e98b'],['Damage','activity','#ff9984'],['Rage','flame-kindling','#ff8364'],['Shapeshift','moon','#a9db89'],['Skill','star','#c1a9fd'],['Special','shapes','#ebd1a2'],['Remnant','droplets','#ffb7bc'],['Impale','arrows-up-from-line','#f4ad84'],['Combo','layers','#f5ae87'],['Corpse','skull','#b4d5bf'],['Chain or fork','split','#ffe392'],['Warcry','wind','#ebaf8b']
];
const glyphs=new Map(),plates=new Map(),lineArt=new Map();
let graphReady=false,markType=-1;
function writeIds(data){
 const p=core.buffer(data.length);
 new Uint32Array(core.memory.buffer,p,data.length).set(data)
}
function initGraph(){
 if(!graphReady){
 for(let [i,n] of Object.entries(N))if(n.ok&&n.t!=='start'&&n.t!=='mastery'){
  writeIds(n.e.filter(j=>N[j]?.a===n.a));core.connect(+i)
 }
 graphReady=true
 }
}
function graphOrder(ids,v,b,reconnect){
 initGraph();
 const start=baseIds(v,b);
 writeIds([...start,...ids]);
 const size=core.order(start.length,reconnect);
 if(!reconnect)return size===ids.length;
 return size<0?null:Array.from(new Uint32Array(core.memory.buffer,core.route(),size),String)
}
function graphPath(id,known){
 initGraph();writeIds(known);const n=core.trace(+id),ptr=core.route();
 return Array.from(new Uint32Array(core.memory.buffer,ptr,n),String)
}
function symbolOf(i){
 const n=N[i];
 if(n.t==='start')return 0;
 if(n.t==='jewel')return 1;
 if(n.t==='attribute')return ({Strength:2,Dexterity:3,Intelligence:4})[B.attrs[i]]??(B.tree.normal.includes(i)?4:5);
 if(!glyphs.has(i)){
  let name=n.n.toLowerCase(),s=name+' '+n.s.join(' ').toLowerCase();
  writeIds(Array.from(s,c=>c.codePointAt(0)));glyphs.set(i,core.glyph(name.length))
 }
 return glyphs.get(i)
}
function accentOf(i){
 const n=N[i],k=symbolOf(i);
 if(n.t==='attribute'||n.t==='start'||n.t==='jewel')return -1;
 const words=(n.n+' '+n.s.join(' ')).toLowerCase();
 for(const [pattern,v] of [[/spell/,34],[/minion/,19],[/cast speed|attack speed/,17],[/critical/,13],[/evasion/,10],[/energy shield/,8],[/armour/,9],[/cold/,29],[/lightning/,31],[/fire/,30],[/life/,6],[/mana/,7],[/physical/,33],[/chaos/,18],[/projectile/,15],[/attack/,36],[/duration/,37],[/recovery|regen/,21],[/chance/,14],[/penetrat/,45],[/damage/,39]])if(v!==k&&pattern.test(words))return v;
 return -1
}
function nodeType(i){
 const k=accentOf(i);return seals[symbolOf(i)][0]+(k>=0?' + '+seals[k][0]:'')
}
function matchesGlyph(i,k){return symbolOf(i)===k||accentOf(i)===k}
function sealBadge(k){
 let [name,icon,c]=seals[k];
 return '<i class="sigil" style="--hue:'+c+'" title="'+h(name)+'">'+ico(icon)+'</i>'
}
function nodeLabel(i){return N[i].t==='attribute'?(symbolOf(i)===5?'Choose an attribute':seals[symbolOf(i)][0]+' +5'):N[i].n}
function iconPath(name){
 if(lineArt.has(name))return lineArt.get(name);
 let p=new Path2D();
 for(let tag of ICONS[name].match(/<(path|circle|rect|line)\b[^>]*>/g)||[]){
  let a=Object.fromEntries(Array.from(tag.matchAll(/(\w+)="([^"]+)"/g),v=>[v[1],v[2]]));
  if(a.d)p.addPath(new Path2D(a.d));
  else if(a.r){p.moveTo(+a.cx+ +a.r,+a.cy);p.arc(+a.cx,+a.cy,+a.r,0,Math.PI*2)}
  else if(a.width)p.rect(+a.x,+a.y,+a.width,+a.height);
  else{p.moveTo(+a.x1,+a.y1);p.lineTo(+a.x2,+a.y2)}
 }
 lineArt.set(name,p);return p
}
function rankOf(n){return n.t==='keystone'||n.t==='start'?2:big(n)||n.t==='attribute'?1:0}
function makeSeal(i){
 const n=N[i],k=symbolOf(i),[name,icon,c]=seals[k],rank=rankOf(n);
 const key=i+'_'+k;
 if(plates.has(key))return plates.get(key);
 const el=document.createElement('canvas');el.width=el.height=160;
 const g=el.getContext('2d');g.translate(80,80);
 let seed=(+i+3)*193;
 const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
 const sides=n.t==='attribute'?4:n.t==='jewel'?6:rank===2?8:rank?12:0;
 function frame(r){
  const p=new Path2D();
  if(sides){
   for(let j=0;j<sides;j++){let t=j*Math.PI*2/sides;p.lineTo(Math.sin(t)*r,-Math.cos(t)*r)}
   p.closePath()
  }else p.arc(0,0,r,0,Math.PI*2);
  return p
 }
 const metal=g.createLinearGradient(-28,-66,30,65);
 (rank?['#74421f','#ffefbd','#c18a49','#674024','#ffe4a6','#965d31']:['#342f3b','#dccabc','#7d716c','#50413d','#c4ae96','#655144']).forEach((s,i)=>metal.addColorStop(i/5,s));
 g.shadowBlur=10;g.shadowColor='#000';g.fillStyle=metal;g.fill(frame(68));g.shadowBlur=0;
 g.strokeStyle='#160f17';g.lineWidth=3;g.stroke(frame(64));g.stroke(frame(56));
 const face=g.createRadialGradient(-12,-22,0,0,0,58);
 face.addColorStop(0,c+'85');face.addColorStop(.7,c+'30');face.addColorStop(1,'#060512');
 g.fillStyle='#100e1b';g.fill(frame(55));g.fillStyle=face;g.fill(frame(55));
 g.save();g.clip(frame(54));
 for(let j=0;j<24;j++){
  const a=rand()*6.28,b=a+rand()*.8;
  g.beginPath();g.moveTo(Math.cos(a)*59,Math.sin(a)*59);g.lineTo(Math.cos(b)*59,Math.sin(b)*59);g.lineTo(rand()*36-18,rand()*36-18);
  g.fillStyle=rand()<.5?'#00000028':c+'19';g.fill()
 }
 for(let j=0;j<420;j++){g.fillStyle=rand()<.5?'#fff2':'#0003';g.fillRect(rand()*114-57,rand()*114-57,1.6,1.6)}
 g.restore();
 g.save();
 if(rank&&n.t!=='attribute'){
  for(let j=0;j<(rank===2?8:4);j++){
   g.rotate(Math.PI/(rank===2?4:2));g.beginPath();g.moveTo(-10,-61);g.lineTo(0,-78);g.lineTo(10,-61);g.lineTo(0,-54);g.closePath();g.fillStyle=metal;g.fill();g.lineWidth=1;g.stroke();g.fillStyle=c;g.fillRect(-2,-66,4,6)
  }
 }
 g.restore();
 const scale=n.t==='attribute'?2.7:3.25;
 g.scale(scale,scale);g.translate(-12,-12);
 g.lineCap='round';g.lineJoin='round';g.shadowBlur=6;g.shadowColor='#000';g.strokeStyle='#08060e';g.lineWidth=3.3;g.stroke(iconPath(icon));
 g.shadowColor=c;g.shadowBlur=5;g.strokeStyle=c;g.lineWidth=2;g.stroke(iconPath(icon));g.strokeStyle='#fff9';g.lineWidth=.65;g.stroke(iconPath(icon));
 const second=accentOf(i);
 if(second>=0){
  const [,sub,col]=seals[second];
  g.setTransform(1,0,0,1,80,80);g.shadowBlur=0;g.translate(46,-44);
  g.beginPath();g.arc(0,0,24,0,Math.PI*2);g.fillStyle='#100c18';g.fill();g.lineWidth=2;g.strokeStyle=col;g.stroke();
  g.scale(1.55,1.55);g.translate(-12,-12);g.lineWidth=2.5;g.stroke(iconPath(sub))
 }
 if(plates.size>=440)plates.delete(plates.keys().next().value);
 plates.set(key,el);return el
}
function legend(){
 const available=new Set(geometry(tv).ids.flatMap(i=>[symbolOf(i),accentOf(i)]));
 dialog('Passive symbols','<p>Circle · minor &nbsp; ◆ · attribute &nbsp; ⬡ · socket &nbsp; ✦ · notable &nbsp; ✴ · keystone</p><p>Gold paths are planned. Green paths are acquired. Numbers show allocation order.</p><div class="sealgrid">'+seals.map(([label],k)=>available.has(k)?'<button data-do="mark:'+k+'" class="'+(k===markType?'toggled':'')+'">'+sealBadge(k)+h(label)+'</button>':'').join('')+'</div>',btn('Show all','mark:-1','eye'))
}
