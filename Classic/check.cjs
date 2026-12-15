const fs=require('node:fs'),assert=require('node:assert/strict');
process.chdir(__dirname);
const DATA=JSON.parse(fs.readFileSync('atlas.json','utf8'));
const code=['catalog','engine','sheet','tree'].map(x=>fs.readFileSync(x+'.js','utf8')).join('\n');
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
assert(count>=1398);
for(let n of Object.keys(skills)){let b=fresh('Endgame',true);b.gems=[gem(n,skills[n][6])];let s=evaluate(validate(b));assert(Number.isFinite(s.rate+s.free+s.balance))}
console.log('Checks passed for '+count+' regular passive prefixes.');
`);
