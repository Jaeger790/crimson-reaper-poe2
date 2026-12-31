// Four embedded 3 x 3 sheets. Keys are explicit so reordering a menu is safe.
const portraitSheets=PORTRAIT_SHEETS;
const portraitNames=[
 'Witch','Blood Mage','Infernalist','Lich','Sorceress','Stormweaver','Chronomancer','Disciple of Varashta','Warrior',
 'Titan','Warbringer','Smith of Kitava','Monk','Invoker','Acolyte of Chayula','Martial Artist','Ranger','Deadeye',
 'Pathfinder','Mercenary','Witchhunter','Gemling Legionnaire','Tactician','Huntress','Amazon','Ritualist','Spirit Walker',
 'Druid','Shaman','Oracle','Shadow','Assassin','Infiltrator','Duelist','Master-at-Arms','Knight'
];
portraitSheets.forEach((url,i)=>document.documentElement?.style.setProperty('--portrait'+i,'url('+url+')'));
function portraitInfo(prof,path='Base class'){
 const name=path==='Base class'?prof:path;
 const i=portraitNames.indexOf(name);
 if(i<0)throw Error('Missing portrait for '+name);
 const pos=n=>[.5,50,99.5][n]+'%';
 return {name,sheet:Math.floor(i/9),position:pos(i%3)+' '+pos(Math.floor(i/3)%3),size:'306% 306%'}
}
function portrait(prof,path='Base class'){
 const art=portraitInfo(prof,path);
 return '<span class="portrait" aria-hidden="true" style="--sheet:var(--portrait'+art.sheet+');background-position:'+art.position+';background-size:'+art.size+'"></span>'
}
function buildArt(b){return portrait(profession(b),specialization(b))}
function identity(b,title,extra=''){
 return '<div class="identity">'+buildArt(b)+'<div><strong>'+h(title)+'</strong><span>'+h(profession(b))+' · '+h(specialization(b))+'</span>'+(extra?'<small>'+h(extra)+'</small>':'')+'</div></div>'
}
function portraitPicker(id,options,selectId){
 const panel=$(id),select=$(selectId);
 const buttons=options.map(([value,name,prof,path])=>'<button type="button" data-choice="'+h(value)+'">'+portrait(prof,path)+'<span>'+h(name)+'</span></button>');
 panel.innerHTML=buttons.join('');
 const choices=panel.querySelectorAll('button');
 const highlight=()=>choices.forEach(btn=>btn.setAttribute('aria-pressed',String(btn.dataset.choice===select.value)));
 choices.forEach(btn=>btn.onclick=()=>{
  select.value=btn.dataset.choice;select.dispatchEvent(new Event('change',{bubbles:true}))
 });
 select.addEventListener('change',highlight);highlight()
}
function newCharacter(){
 const names=Object.keys(classes);
 dialog('New character','<label>Build name<input id="newName" placeholder="Name this build" maxlength="65"></label><div class="portraitChoices classPicker" id="classPicker" role="group" aria-label="Choose a class"></div><label>Starting point<select id="newBase">'+opts([['empty','Blank Witch · Level 1'],...names.map(k=>['class-'+k,k+' · '+starters[k][0]]),...Object.keys(DATA.options)],'class-Witch')+'</select></label>'+note('Class starters include example equipment and skills. Choose a blank Witch or a saved template from the list for a different starting point.'),btn('Create build','create','plus','red'));
 portraitPicker('classPicker',names.map(k=>['class-'+k,k,k]),'newBase')
}
