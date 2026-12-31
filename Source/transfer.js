// Exports are snapshots. Selecting a saved build for export never activates it.
const collectionFormat='crimson-reaper-collection-1';
const maxTransferBytes=32*1024*1024;
function characterFile(b,route=false){
 validate(b);
 return route?{format:'crimson-reaper-atlas-1',profession:profession(b),ascended:b.ascended,path:b.path,plans:b.tree,attrs:b.attrs,owned:b.owned}
             :{format:version,patch:'1.0',build:b}
}
function collectionFile(){
 return {format:collectionFormat,active:idx,builds:profiles.map(validate)}
}
function collectionCopies(data,existing){
 check(data?.format===collectionFormat&&Array.isArray(data.builds)&&data.builds.length>0&&Number.isInteger(data.active)&&data.active>=0&&data.active<data.builds.length,'Invalid build collection.');
 const names=new Set(existing.map(b=>b.name)),suffix=new Map();
 // Finish validating and evaluating every record before changing the library.
 return data.builds.map(src=>{
  const b=validate(clone(src));evaluate(b);
  const base=b.name.slice(0,265);
  if(names.has(b.name)){
   let n=suffix.get(base)||1;
   do{b.name=base+(n===1?' · copy':' · copy '+n);n++}while(names.has(b.name));
   suffix.set(base,n)
  }
  names.add(b.name);return b
 })
}
function restoreCollection(data){
 const imported=collectionCopies(data,profiles),active=profiles.length+data.active;
 profiles=profiles.concat(imported);switchTo(active);
 toast(imported.length+' builds added. '+(canSave?'Your previous builds are unchanged.':'Storage full. Export before closing.'))
}
function saveFile(contents,name,type){
 const blob=new Blob([contents],{type});
 if(type==='application/json')check(blob.size<=maxTransferBytes,'Backup exceeds 32 MB. Export smaller sets as individual builds.');
 const a=document.createElement('a'),url=URL.createObjectURL(blob);
 a.href=url;a.download=name;document.body.append(a);
 try{a.click()}finally{a.remove();setTimeout(()=>URL.revokeObjectURL(url),30000)}
 $d.close()
}
function exportFile(kind,index=idx){
 const b=profiles[index];check(b,'Choose a saved build.');
 const name=filename(b.name);
 if(kind==='summary')return saveFile(buildSheet(b),name+'_Summary.html','text/html;charset=utf-8');
 const data=kind==='all'?collectionFile():characterFile(b,kind==='route');
 const file=kind==='all'?'Crimson_Reaper_All_Builds':name+(kind==='route'?'_Atlas':'_Build');
 saveFile(JSON.stringify(data,null,2),file+'.json','application/json')
}
function exportPanel(i=idx){
 const b=profiles[i],s=evaluate(b);
 const option=(kind,icon,label,desc)=>'<button type="button" class="transferChoice" data-do="save'+kind+':'+i+'">'+ico(icon,22)+'<span><strong>'+h(label)+'</strong><small>'+h(desc)+'</small></span></button>';
 dialog('Export build',identity(b,b.name,'Level '+b.base.lvl+' · '+fmt(s.dps)+' DPS')+
 '<div class="transferList">'+
 option('Build','download','Download build · JSON','Reopen in Crimson Reaper with gear, stash, notes, gems, passives and settings.')+
 option('Summary','eye','Share build sheet · HTML','A printable portrait, stats, equipment and skills. Omits notes, stash and raw item text.')+
 option('Route','waypoints','Passive route · JSON','Tree, attributes, specialization and progress only.')+
 option('All','boxes','Back up all builds · JSON','Save all '+profiles.length+(profiles.length===1?' build':' builds')+' in this browser, including notes and stashes. Import adds copies.')+
 '</div>'+(typeof location==='undefined'||location.protocol==='file:'?'':'<a class="offlineLink" download="Crimson_Reaper_VIII.html" href="./index.html">Download offline builder</a>'))
}
// A portable, script-free summary. Only visible character details are embedded.
function buildSheet(b){
 const s=evaluate(validate(b)),kind=scenario(b).kind,art=portraitInfo(profession(b),specialization(b));
 const metric=(label,value)=>'<div><dt>'+h(label)+'</dt><dd>'+h(value)+'</dd></div>';
 const entry=(label,value)=>'<li><span>'+h(label)+'</span><b>'+h(value)+'</b></li>';
 const gear=Object.entries(b.gear).map(([slot,item])=>entry(slot,item.name)).join('');
 const skillsList=(b.tech?entry('Custom skill',b.tech.name):'')+b.gems.filter(x=>x.on).map(x=>entry(x.name+' · Lv '+x.level,x.links.join(' · ')||'No supports')).join('');
 const main=s.cycle?'Blood rotation':s.main?.name||'No active skill';
 const special=specialization(b);
 return '<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>'+h(b.name)+' · Crimson Reaper</title><style>'+
 '*{box-sizing:border-box}body{max-width:880px;margin:auto;padding:4vw 22px;background:#101015;color:#f4ebe2;font:16px/1.55 system-ui;overflow-wrap:anywhere}header{display:flex;align-items:center;gap:22px}header i{display:block;width:min(30%,166px);aspect-ratio:1;flex:none;border-radius:50%;border:2px solid #b78d61;background:url('+portraitSheets[art.sheet]+') '+art.position+' / '+art.size+' no-repeat}h1,h2{font-family:Georgia,serif;line-height:1.13}h1{font-size:clamp(24px,5vw,44px);margin:6px 0}h2{color:#e5bd85;margin:28px 0 8px}p,dt,span{color:#bcb5b4}p{margin:5px 0}dl{display:grid;grid-template-columns:repeat(auto-fit,minmax(125px,1fr));gap:12px;padding:18px 0;border-block:1px solid #45383b}dd{font-size:22px;margin:0;font-weight:600}ul{padding:0;margin:0}li{display:flex;gap:12px;justify-content:space-between;border-bottom:1px solid #30292d;padding:6px 0;break-inside:avoid}li b{text-align:right}footer{margin-top:25px;font-size:14px}header i{print-color-adjust:exact;-webkit-print-color-adjust:exact}@media print{body{padding:0;font-size:12px;background:white}body,span,dt,h2,p{color:#18181d}header i{width:98px}li{padding:2px 0}h2{break-after:avoid}}'+
 '</style><header><i></i><div><p>CRIMSON REAPER · LEVEL '+b.base.lvl+'</p><h1>'+h(b.name)+'</h1>'+h(profession(b))+' · '+h(special)+'<p>'+h(main)+' · '+s.points+' passives · '+s.asc+' ascendancy points</p></div></header>'+
 '<dl>'+metric('Projected DPS',fmt(s.dps))+metric(kind+' EHP',fmt(s.ehp))+metric('Life',fmt(s.life))+metric('Energy shield',fmt(s.es))+metric('Mana',fmt(s.mana))+'</dl>'+
 '<p>'+h(b.mode==='owned'?'Acquired points':'Planned points')+' · '+fmt(b.enc.cast)+'% active · '+fmt(scenario(b).impact)+' incoming '+h(kind.toLowerCase())+' hit</p>'+
 '<h2>Active skills</h2><ul>'+(skillsList||'<li>No active skills</li>')+'</ul><h2>Equipped gear</h2><ul>'+(gear||'<li>No gear equipped</li>')+'</ul>'+
 '<h2>Resistances</h2><ul>'+['Fire','Cold','Lightning','Chaos'].map((n,i)=>entry(n,fmt(Math.min(75,s.res[i]))+'%')).join('')+'</ul>'+
 '<footer>Planning estimates · '+(s.warnings.some(x=>x.sev===2)?'Check requirements and resources in the builder. ':'')+'Use the build JSON to reopen this character in Crimson Reaper.</footer></html>'
}
