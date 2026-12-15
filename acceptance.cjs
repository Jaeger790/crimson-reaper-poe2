const fs = require('fs'),assert = require('node:assert/strict'),vm = require('vm'),path = require('path');
const dir=process.argv[2]||'dist';
const html=fs.readFileSync(path.join(dir,'index.html'),'utf8');
const scripts=[...html.matchAll(/<script([^>]*)>([\s\S]*?)<\/script>/gi)].filter(m=>!m[1].includes('application/json')).map(m=>m[1].includes('src=')?fs.readFileSync(path.join(dir,m[1].match(/src=["']([^"']+)/)[1]),'utf8'):m[2]);
const el=()=>({style:{setProperty(){}},dataset:{},querySelector:el,querySelectorAll:()=>[],addEventListener(){},classList:{add(){},toggle(){},remove(){}}});
let elements={};const document={querySelector:el,querySelectorAll:()=>[],getElementById:id=>elements[id]??=el(),addEventListener(){},documentElement:el(),body:el(),createElement:el};
const ctx=vm.createContext({atob,TextEncoder,TextDecoder,assert,structuredClone,console,document,localStorage:{getItem:()=>null,setItem(){}},setTimeout(){},clearTimeout(){},matchMedia:()=>({matches:true,addEventListener(){}}),addEventListener(){},requestAnimationFrame:()=>1,cancelAnimationFrame(){},performance,readFiles:process.argv.slice(3).map(x=>JSON.parse(fs.readFileSync(x,'utf8')))});
ctx.window=ctx;ctx.innerWidth=1400;
for(let js of scripts)vm.runInContext(js,ctx,{filename:'built-bundle.js'});
vm.runInContext(`{
let count=0,tests=0;
function sanity(b){
 const result=evaluate(validate(b)), next=evaluate(validate(JSON.parse(JSON.stringify(b))));
 for(let k of ['rate','cycle','pool','es','life','balance','mbal','free','reserve','arm','crit','hit']){
   assert(Number.isFinite(result[k]),b.name+' '+k);
   assert.equal(result[k],next[k]);
 }
 assert(result.life>=1&&result.es>=0&&result.rate>=0&&result.cycle>=0);
 tests++;
 return result
}
for(const sample of readFiles){
 const b=loadData(sample),v=sanity(b);console.log(b.name,'imported',v.points,v.asc,Math.round(v.rate),Math.round(v.cycle));
 assert.deepEqual(b.tree.normal.map(String).join(','),(sample.plans||sample.build.tree).normal.join(','));
}
for(const k in DATA.options){
 let b=fresh(k);sanity(b);
 b.mode='owned';
 for(let i=0;i<=b.tree.normal.length;i++){b.owned.normal=i;sanity(b);count++}
 for(let i=0;i<=b.tree.asc.length;i++){b.owned.asc=i;sanity(b)}
}
for(let name in skills){
 const b=fresh(); b.gems=[gem(name,[],20)];b.main=name;
 sanity(b);b.gems[0].level=L[name][0][0];sanity(b);
 b.gems[0].on=false;let v=sanity(b);assert.equal(v.rate,0,name)
}
let b=fresh(), a0=sanity(b);assert(a0.rate>0);
b.gems=b.gems.filter(x=>x.name!==BO);
let a=sanity(b);assert(a.rate>0);
let base=a.rate; b.gear['Main hand'].stats.spell+=100;
assert(sanity(b).rate>base,'Spell power swap must improve direct damage');
b.gear['Body armour'].stats.life+=200;assert(sanity(b).life>a.life);
b.gems.find(g=>g.name===EX).links=[];assert(sanity(b).rate<base,'Removing supports');
for(const test of [o=>o.tree.normal.push(o.tree.normal[0]),o=>o.tree.normal=['1'],o=>o.gems[0].links=['Heft','Heft'],o=>o.gear['Main hand'].stats.life=NaN,o=>o.enc.arm=-1]){let d=clone(b);test(d);assert.throws(()=>validate(d))}
let item=parseGear(['Item Class: Body Armours','Rarity: Rare','Dusk Mantle','Silk Robe','--------','Energy Shield: 1,004 (augmented)','--------','Requires: Level 65, 112 Int','--------','+100 to maximum Energy Shield','+88 to maximum Life','+32% to Cold and Fire Resistances','Unrecognized modifier'].join('\\n'));
assert.equal(item.stats.es,1004);assert.equal(item.stats.life,88);assert.equal(item.stats.ice,32);assert.equal(item.stats.fire,32);assert.equal(item.stats.rInt,112);assert(item.unread.length);
console.log({count,tests,skills:Object.keys(skills).length,supports:Object.keys(supports).length,items:Object.keys(slots).length});
}`,ctx,{filename:'release-tests.cjs'});
