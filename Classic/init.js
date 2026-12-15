function check(t,msg='Invalid character file.'){if(!t)throw Error(msg)}
function validate(o){
 if(o?.enc&&o.enc.elements===undefined)o.enc.elements=40;
 check(!o?.enc||['steps','boss','cast'].every(k=>Number.isInteger(o.enc[k])),'Invalid encounter value.');
 const str=(s,n=100)=>typeof s==='string'&&s.length<=n,number=(x,min=-99999,max=99999)=>typeof x==='number'&&Number.isFinite(x)&&x>=min&&x<=max;
 check(o&&str(o.name,300)&&str(o.notes,5000)&&['plan','owned'].includes(o.mode)&&typeof o.ascended==='boolean'&&str(o.main)&&Object.hasOwn(skills,o.main));
 for(let [k,spec]of [['base',cfg],['enc',target]])for(let [t,[label,v,l,u]]of Object.entries(spec))check(number(o[k]?.[t],l,u),'Invalid '+label);
 check(o.attrs&&!Array.isArray(o.attrs)&&typeof o.attrs==='object'&&Object.entries(o.attrs).every(([i,v])=>N[i]?.t==='attribute'&&['Intelligence','Strength','Dexterity'].includes(v)),'Invalid attribute choice.');
 for(let v of ['normal','asc']){check(validRoute(o.tree?.[v],v),'Disconnected, duplicate or invalid '+v+' route.');check(Number.isInteger(o.owned?.[v])&&number(o.owned[v],0,o.tree[v].length),'Invalid progress amount.')}
 const item=(k,x)=>{check(str(k)&&Object.hasOwn(slots,k)&&x&&str(x.name)&&str(x.raw,30000)&&str(x.notes,3000)&&Array.isArray(x.unread)&&x.unread.every(s=>str(s,400))&&x.stats&&typeof x.stats==='object'&&!Array.isArray(x.stats)&&Object.entries(x.stats).every(([k,v])=>Object.hasOwn(fields,k)&&number(v)),'Invalid equipment entry.')};
 check(o.direct===undefined||typeof o.direct==='boolean');
 if(o.sheet!==undefined){
 const s=o.sheet;
 check(s&&['attack','spell'].includes(s.type)&&str(s.hero,55)&&str(s.skill,55)&&Object.keys(inputs).every(k=>number(s[k],sheetMin(k),sheetMax(k))),'Invalid manual character.');
 }
 if(o.trial!==undefined){
 check(o.trial&&typeof o.trial==='object'&&!Array.isArray(o.trial));
 for(const [k,t]of Object.entries(o.trial)){check(Object.hasOwn(slots,k));if(t!==null)item(k,t)}
 }
 check(o.gear&&typeof o.gear==='object'&&!Array.isArray(o.gear)&&Array.isArray(o.stash));for(let [k,x] of Object.entries(o.gear))item(k,x);for(let v of o.stash)item(v.slot,v.item);
 check(Array.isArray(o.gems)&&new Set(o.gems.map(x=>x.name)).size===o.gems.length,'Duplicate or missing gem list.');
 for(let x of o.gems){
 check(str(x.name)&&Object.hasOwn(skills,x.name)&&Number.isInteger(x.level)&&number(x.level,L[x.name][0][0],20)&&number(x.q,0,20)&&str(x.notes,2000)&&typeof x.on==='boolean'&&[x.life,x.mana].every(v=>v===null||number(v,0,1000000)),'Invalid gem level, quality, or cost.');
 check(Array.isArray(x.links)&&x.links.length<=5&&x.links.every(s=>str(s)&&Object.hasOwn(supports,s)&&allowed(x.name,s))&&new Set(x.links.map(family)).size===x.links.length,'Unsupported or conflicting links.');
 }
 return o
}
function loadData(data){
 if(data?.format===version||data?.format==='crimson-reaper-5')return validate(data.build);
 if(data?.format==='crimson-reaper-atlas-1'||data?.plans?.normal){
 check(!B.sheet,'Choose a Witch profile before importing a Witch passive route.');let o=clone(B);o.tree={normal:data.plans.normal.map(String),asc:(data.plans.asc||[]).map(String)};o.attrs=data.attrs||{};o.owned={normal:data.owned?.normal||0,asc:data.owned?.asc||0};o.ascended=true;o.mode='plan';o.name='Imported route · '+B.name.slice(0,55);return validate(o)
 }
 throw Error('Choose a Crimson Reaper V or VI character or Atlas route JSON. Path of Building codes and live accounts are not supported.')
}
function filename(s){return s.trim().replace(/[^A-Za-z0-9_-]+/g,'_').slice(0,60)||'Blood_Mage'}
function download(route=false){
 const data=route?{format:'crimson-reaper-atlas-1',plans:B.tree,attrs:B.attrs,owned:B.owned}:{format:version,patch:'1.0',build:validate(B)};
 let a=document.createElement('a');a.href=URL.createObjectURL(new Blob([JSON.stringify(data,null,2)],{type:'application/json'}));a.download=filename(B.name)+(route?'_Atlas':'_VI')+'.json';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),2000);$d.close()
}
$('file').onchange=async e=>{
 let f=e.target.files[0];e.target.value='';if(!f)return;
 try{check(f.size<4000000,'Choose a JSON file smaller than 4 MB.');let data=JSON.parse((await f.text()).replace(/^\uFEFF/,'')),b=loadData(data);if(profiles.some(x=>x.name===b.name))b.name=b.name.slice(0,58)+' · copy';add(b);toast(data.build?'Character imported as a new profile.':'Route imported into a copy of the current loadout.')}
 catch(err){dialog('Import failed',note(err.message,true)+'<p>Your current character is unchanged.</p>')}
};
function act(action){
 const [k,arg]=action.split(':');
 switch(k){
 case 'tab':goto(arg);break;
 case 'guide':guide=arg;goto('Guides');break;
 case 'close':$d.close();break;
 case 'settings':settings();break;
 case 'encounter':settings(true);break;
 case 'effects':dialog('Passive coverage',note('Listed lines have no direct contribution to the main arithmetic or are handled as a utility. Verify complex mechanics in the client.')+A.other.map(([i,lines])=>'<div class="line"><b>'+h(N[i].n)+' · '+i+'</b><small>'+lines.map(h).join('<br>')+'</small></div>').join(''));break;
 case 'model':guide='Model';goto('Guides');break;
 case 'fullMode':commit(b=>b.mode='plan');break;
 case 'duplicate':case 'copy':{let b=clone(profiles[arg===undefined?idx:+arg]);b.name=b.name.slice(0,55)+' · copy';add(b);toast('Editing a separate copy.');break}
 case 'new':dialog('New character','<label>Build name<input id="newName" placeholder="Name this build" maxlength="65"></label><label class="gap">Starting point<select id="newBase">'+opts([['empty','Blank Witch · Level 1'],['attack','Any class · Manual attack'],['spell','Any class · Manual spell'],...Object.keys(DATA.options)],'Blood surge')+'</select></label>'+note('Presets include example equipment and linked gems. Manual profiles support any class using your own base stats and skill values. The interactive tree and gem library are Witch features.'),btn('Create build','create','plus','red'));break;
 case 'create':{let t=$('newBase').value,b=['attack','spell'].includes(t)?newSheet(t):fresh(t==='empty'?'Endgame':t,t==='empty');b.name=$('newName').value.trim()||b.name;add(b);if(b.sheet)sheetEdit();break}
 case 'preset':add(fresh(arg));break;
 case 'open':switchTo(+arg);break;
 case 'remove':if(profiles.length===1)return toast('Keep at least one build.');if(confirm('Delete '+profiles[arg].name+' from this browser?')){profiles.splice(+arg,1);switchTo(idx>+arg?idx-1:Math.min(idx,profiles.length-1));goto('Builds')}break;
 case 'undo':if(undo.length){B=undo.pop();save();selected='';render();toast('Change undone.')}break;
 case 'export':dialog('Export character','<p>Full character JSON includes equipped gear, staged swaps, stash, character settings and the encounter. Import it in Crimson Reaper VI on another device.</p>'+btn('Download full character','fullExport','download','red wide')+'<div class="hr"></div><p>Share the offline app with another player. The HTML contains the sample profiles only. Send a character JSON separately to share your build.</p><a class="button wide" download="Crimson_Reaper_VI.html" href="'+h(location.protocol==='file:'?location.href:'./index.html')+'">Download offline app</a>'+(B.sheet?'':'<div class="hr"></div><p>For previous Crimson Reaper planners, save only the passive tree, attribute choices and progress.</p>'+btn('Download Atlas route','routeExport','waypoints','wide')));break;
 case 'fullExport':download();break;
 case 'routeExport':download(true);break;
 case 'import':$('file').click();break;
 case 'item':itemEdit(arg);break;
 case 'paste':itemEdit(arg,true);break;
 case 'stash':itemEdit(B.stash[arg].slot,false,B.stash[arg].item);break;
 case 'discard':commit(b=>b.stash.splice(+arg,1),'Removed from stash. Undo to restore.');break;
 case 'unequip':commit(b=>{b.stash.push({slot:arg,item:b.gear[arg]});delete b.gear[arg]},'Moved to stash');break;
 case 'clearGear':if(confirm('Move all equipped items into this build’s stash?'))commit(b=>{for(let [slot,item]of Object.entries(b.gear))b.stash.push({slot,item});b.gear={}});break;
 case 'gemtab':gtab=arg;render();break;
 case 'gem':gemEdit(arg);break;
 case 'addGem':pickGem();break;
 case 'toggleGem':commit(b=>{let x=b.gems.find(t=>t.name===arg);x.on=!x.on});break;
 case 'removeGem':commit(b=>b.gems=b.gems.filter(t=>t.name!==arg),'Gem removed. Undo to restore.');break;
 case 'main':commit(b=>{b.main=arg;b.direct=true});break;
 case 'spirit':spiritPreview(+arg);break;
 case 'isolate':isolation=arg;render();break;
 case 'fork':{let b=candidate();b.name=b.name.slice(0,56)+' · copy';add(b);break}
 default:if(tab==='Passives')treeAction(k);else labAction(k,arg)
 }
}
document.addEventListener('click',ev=>{
 let e=ev.target.closest('[data-do],[data-locate]');if(!e||e.disabled||e.onclick)return;
 try{if(e.dataset.locate)treeUI.focus(e.dataset.locate);else act(e.dataset.do)}catch(err){console.error(err);die(err.message)}
});
try{
 let db=JSON.parse(localStorage.getItem(key));if(db){let list=db.profiles.map(validate);check(list[db.idx]);idx=db.idx;profiles=list;B=list[idx]}
}catch{canSave=false}
if(canSave)save();render();
