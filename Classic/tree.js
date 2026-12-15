const trees={},cell=700;
let tv='normal',selected='',view={x:0,y:0,z:0},treeUI=null,query='',ordered=true;
function geometry(v){
 if(trees[v])return trees[v];
 const ids=Object.keys(N).filter(k=>N[k].a===(v==='asc')&&N[k].t!=='mastery'&&(N[k].ok||baseIds(v).includes(k)));
 let grid=new Map(),set=new Set(ids),edges=[],x1=Infinity,x2=-Infinity,y1=Infinity,y2=-Infinity;
 for(let i of ids){
  let n=N[i],key=Math.floor(n.x/cell)*1000+Math.floor(n.y/cell);
  x1=Math.min(x1,n.x);x2=Math.max(x2,n.x);y1=Math.min(y1,n.y);y2=Math.max(y2,n.y);
  if(!grid.has(key))grid.set(key,[]);grid.get(key).push(i);
  for(let j of n.e)if(set.has(j)&&+j>+i)edges.push([n,N[j]])
 }
 const size=v==='normal'?2304:768,z=(size-40)/Math.max(x2-x1,y2-y1),cx=(x1+x2)/2,cy=(y1+y2)/2;
 let c=document.createElement('canvas');c.width=c.height=size;let ctx=c.getContext('2d');
 ctx.setTransform(z,0,0,z,size/2-cx*z,size/2-cy*z);
 ctx.strokeStyle='#5b4c49';ctx.lineWidth=1.5/z;ctx.beginPath();for(let [a,b] of edges){ctx.moveTo(a.x,a.y);ctx.lineTo(b.x,b.y)}ctx.stroke();
 for(let notable of [false,true]){
 ctx.beginPath();for(let i of ids){const n=N[i];if(big(n)!==notable)continue;const r=(notable?5:2.9)/z;ctx.moveTo(n.x+r,n.y);ctx.arc(n.x,n.y,r,0,Math.PI*2)}
 ctx.fillStyle=notable?'#ab8863':'#786e70';ctx.fill();
 }
 return trees[v]={grid,c,ids,edges,z,cx,cy,size}
}
const big=n=>['notable','keystone','start','free','jewel'].includes(n.t);
function near(geo,x,y,w,h){
 let ids=[];for(let a=Math.floor((x-w)/cell);a<=Math.floor((x+w)/cell);a++)for(let b=Math.floor((y-h)/cell);b<=Math.floor((y+h)/cell);b++){let ar=geo.grid.get(a*1000+b);if(ar)ids.push(...ar)}
 return ids
}
function boxView(ids,w,h,pad){
 let x=ids.map(i=>N[i].x),y=ids.map(i=>N[i].y),l=Math.min(...x),r=Math.max(...x),t=Math.min(...y),b=Math.max(...y);
 return {x:(l+r)/2,y:(t+b)/2,z:clamp(Math.min((w-pad)/Math.max(600,r-l),(h-pad)/Math.max(600,b-t)),.007,.65)}
}
function routeOrder(ids,v){
 let seen=new Set(baseIds(v)),left=new Set(ids),arr=[];
 for(;;){let n=left.size;for(let i of left)if(N[i].e.some(j=>seen.has(j))){left.delete(i);seen.add(i);arr.push(i)}if(left.size===n)return left.size?null:arr}
}
function toPath(id,tree=B.tree[tv],v=tv){
 let known=new Set([...baseIds(v),...tree]);if(known.has(id))return [];
 let path=new Map([[id,null]]),q=[id];for(let i of q)for(let j of N[i].e){
 if(known.has(j)){let out=[];for(let k=i;k;k=path.get(k))out.push(k);return out}
 if(!path.has(j)&&N[j]?.ok&&N[j].a===(v==='asc')){q.push(j);path.set(j,i)}
 }return []
}
function previewNode(id){
 let a=B.tree[tv],is=a.includes(id),path=toPath(id),b=clone(B),next=is?routeOrder(a.filter(i=>i!==id),tv):a.concat(path);
 if(!next||(!is&&!path.length)||!validRoute(next,tv))return null;
 b.tree[tv]=next;b.mode='plan';if(tv==='asc')b.ascended=true;return {b,path,is}
}
function treePanel(){
 return '<div class="treegrid"><div class="map" id="map"><canvas id="canvas" aria-label="Passive tree, drag to move and use the wheel to zoom"></canvas><div class="floatbar">'+btn('Witch','normal','waypoints',tv==='normal'?'toggled':'')+btn('Blood Mage','asc','droplet',tv==='asc'?'toggled':'')+'</div><div class="mapfoot">'+btn('Fit route','fit','scan')+btn('Full tree','all','maximize')+btn('','minus','minus')+btn('','plus','plus')+'<span id="zoom"></span></div><div class="tip" id="tip" hidden></div></div><div class="panel treepanel" id="side"></div></div>'
}
function side(){
 let a=B.tree[tv],v=B.owned[tv],id=selected||a[v]||a[0]||baseIds(tv)[0];selected=id;let n=N[id],p=previewNode(id),basePlan=B.mode==='plan'?A:evaluate({...B,mode:'plan'}),estimate=p?evaluate(p.b):null;
 $('side').innerHTML='<div class="between"><h3>'+a.length+' / '+(tv==='asc'?8:A.budget)+' points</h3>'+btn('Reset','resetTree','rotate-ccw','subtle')+'</div><div class="row">'+btn('All planned','plan','',B.mode==='plan'?'toggled':'')+btn('Acquired only','owned','',B.mode==='owned'?'toggled':'')+'</div><div class="between tiny">Acquired in this route <b>'+v+' of '+a.length+'</b></div><input id="progress" aria-label="Acquired prefix" type="range" min="0" max="'+a.length+'" value="'+v+'"><div class="row">'+btn('Acquire next','acquire','check')+btn('Locate','next','crosshair')+'</div>'+btn('Rank point choices','rankPts','scale','wide')+'<div class="search"><input id="find" placeholder="Find passive, stat or ID" value="'+h(query)+'"></div><div id="hits"></div><div class="nodebox"><span class="eyebrow">'+(a.includes(id)?'Point '+(a.indexOf(id)+1):n.t)+' · '+id+'</span><h3>'+h(n.n)+'</h3>'+n.s.map(s=>'<div>'+h(s)+'</div>').join('')+(n.t==='attribute'&&a.includes(id)?'<select id="attribute">'+opts(['Intelligence','Strength','Dexterity'],B.attrs[id]||'Intelligence')+'</select>':'')+(p?'<div class="tiny">Planned tree impact</div>'+deltaRow(estimate,basePlan,['cycle','life','es'])+btn(p.is?'Refund point':'Allocate '+p.path.length+' point'+(p.path.length>1?'s':''),'take',p.is?'minus':'plus','red wide')+(p.path.length>1?'<details><summary>Connecting path</summary>'+p.path.map(x=>h(N[x].n)).join(' → ')+'</details>':''):'<p class="tiny">'+(baseIds(tv).includes(id)?'Starting node':'Would disconnect the route or exceed the limit.')+'</p>')+'</div><div class="between"><h3>Allocation order</h3>'+btn(ordered?'Notables':'All','filterNodes','','subtle')+'</div><div class="routeList">'+a.map((i,j)=>ordered||big(N[i])?'<button data-locate="'+i+'" class="'+(j<v?'taken ':'')+(i===id?'current':'')+'"><span>'+(j+1)+'</span>'+h(N[i].n)+(N[i].t==='attribute'?' · '+(B.attrs[i]||'Intelligence'):'')+'</button>':'').join('')+'</div><p class="tiny">Green is acquired. Gold is planned. Use the full plan or the acquired prefix for all calculations. Refunding can reorder connections.</p>';
 $('progress').onchange=e=>commit(b=>b.owned[tv]=+e.target.value);
 if($('attribute'))$('attribute').onchange=e=>commit(b=>b.attrs[id]=e.target.value);
 $('find').oninput=e=>{query=e.target.value;searchTree()};searchTree()
}
function searchTree(){
 let q=query.trim().toLowerCase();$('hits').innerHTML=q?geometry(tv).ids.filter(i=>i===q||N[i].n.toLowerCase().includes(q)||N[i].s.join(' ').toLowerCase().includes(q)).sort((a,b)=>Number(B.tree[tv].includes(b))-Number(B.tree[tv].includes(a))).slice(0,40).map(i=>'<button data-locate="'+i+'">'+h(N[i].n)+' · '+i+'</button>').join('')||'No matches':''
}
function mountTree(){
 let canvas=$('canvas'),ctx=canvas.getContext('2d'),map=$('map'),geo=geometry(tv),raf=0,drag=null,w,H,dpr;
 let route=[...baseIds(tv),...B.tree[tv]],planned=new Set(route),owned=new Set([...baseIds(tv),...B.tree[tv].slice(0,B.owned[tv])]),numbers=new Map(B.tree[tv].map((i,k)=>[i,k+1])),links=[];
 for(let i of route)for(let j of N[i].e)if(+j>+i&&planned.has(j))links.push([i,j,owned.has(i)&&owned.has(j)]);
 const sx=n=>(n.x-view.x)*view.z+w/2,sy=n=>(n.y-view.y)*view.z+H/2;
 function draw(){
 raf=0;let z=view.z;ctx.setTransform(dpr,0,0,dpr,0,0);ctx.clearRect(0,0,w,H);
 let overview=z<.133;
 if(overview){
 let s=geo.size*z/geo.z;ctx.drawImage(geo.c,sx({x:geo.cx})-s/2,sy({y:geo.cy})-s/2,s,s)
 }else{
 let ids=near(geo,view.x,view.y,w/2/z+850,H/2/z+850);
 ctx.lineWidth=1.2;ctx.strokeStyle='#504346';ctx.beginPath();
 for(let i of ids){let n=N[i];for(let j of n.e)if(i<j&&N[j]?.ok&&N[j].a===n.a){ctx.moveTo(sx(n),sy(n));ctx.lineTo(sx(N[j]),sy(N[j]))}}
 ctx.stroke();
 for(let i of ids){if(planned.has(i))continue;let n=N[i],x=sx(n),y=sy(n);if(x<-24||y<-24||x>w+24||y>H+24)continue;
 let r=big(n)?clamp(z*36,7,18):clamp(z*21,4,11);ctx.beginPath();ctx.arc(x,y,r,0,7);ctx.fillStyle='#211e24';ctx.fill();ctx.strokeStyle=big(n)?'#b69061':'#74646a';ctx.stroke();
 if(z>.28||big(n)){ctx.fillStyle=big(n)?'#d7b279':'#877a83';ctx.textAlign='center';ctx.textBaseline='middle';ctx.font=(big(n)?13:9)+'px serif';ctx.fillText(n.t==='attribute'?'◆':big(n)?'✧':'•',x,y)}
 }}
 ctx.lineWidth=clamp(z*13,1.5,4);for(let [i,j,ac] of links){ctx.beginPath();ctx.moveTo(sx(N[i]),sy(N[i]));ctx.lineTo(sx(N[j]),sy(N[j]));ctx.strokeStyle=ac?'#60c5af':'#e8b269';ctx.stroke()}
 for(let i of route){let n=N[i],x=sx(n),y=sy(n),r=clamp(z*65,2.1,13)*(big(n)?1.34:1);
 if(x< -30||y< -30||x>w+30||y>H+30)continue;
 ctx.beginPath();ctx.arc(x,y,r,0,7);ctx.fillStyle=owned.has(i)?'#166955':big(n)?'#9a3436':'#68462a';ctx.fill();ctx.lineWidth=big(n)?2:1.1;ctx.strokeStyle=owned.has(i)?'#7de1b9':'#ffda91';ctx.stroke();
 if(r>8){ctx.font='bold '+(r>11?11:8)+'px Inter, sans-serif';ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillStyle='#fff4dc';ctx.fillText(numbers.get(i)||'✦',x,y)}
 }
 if(selected){let n=N[selected];ctx.beginPath();ctx.arc(sx(n),sy(n),clamp(z*90,7,22),0,7);ctx.strokeStyle='#ff7894';ctx.lineWidth=2;ctx.stroke()}
 $('zoom').textContent=Math.round(z*100)+'%'
 }
 function paint(){if(!raf)raf=requestAnimationFrame(draw)}
 function size(){w=map.clientWidth;H=map.clientHeight;dpr=Math.min(devicePixelRatio,1.6);canvas.width=w*dpr;canvas.height=H*dpr;if(!view.z)view=boxView(route,w,H,128);paint()}
 function point(e){const rect=canvas.getBoundingClientRect();return [e.clientX-rect.left,e.clientY-rect.top]}
 function hit(x,y){let z=view.z,best='',dist=Infinity;
 for(let i of near(geo,(x-w/2)/z+view.x,(y-H/2)/z+view.y,22/z,22/z)){
 let n=N[i],sq=(sx(n)-x)**2+(sy(n)-y)**2;
 if(sq<dist&&sq<clamp(z*60,5,20)**2){dist=sq;best=i}
 }return best}
 function zoom(f,x=w/2,y=H/2){let prev=view.z;view.z=clamp(prev*f,.007,1.6);view.x+=(x-w/2)*(1/prev-1/view.z);view.y+=(y-H/2)*(1/prev-1/view.z);$('tip').hidden=true;paint()}
 function focus(i){selected=i;query='';view={x:N[i].x,y:N[i].y,z:Math.max(.31,view.z)};side();$('side').scrollTop=0;paint()}
 canvas.addEventListener('wheel',e=>{e.preventDefault();zoom(Math.exp(-e.deltaY*(e.deltaMode?.035:.0018)),...point(e))},{passive:false});
 canvas.onpointerdown=e=>{canvas.setPointerCapture(e.pointerId);$('tip').hidden=true;drag={x:e.clientX,y:e.clientY,cx:view.x,cy:view.y}};
 canvas.onpointermove=e=>{if(drag){view.x=drag.cx-(e.clientX-drag.x)/view.z;view.y=drag.cy-(e.clientY-drag.y)/view.z;paint();return}
 let [x,y]=point(e),i=hit(x,y),tip=$('tip');tip.hidden=!i;if(!i)return;
 if(tip.dataset.i!==i){tip.dataset.i=i;tip.innerHTML='<strong>'+h(N[i].n)+'</strong> · '+i+'<br>'+N[i].s.map(h).join('<br>')}
 tip.style.left=clamp(x+14,5,Math.max(5,w-tip.offsetWidth-6))+'px';tip.style.top=clamp(y+16,5,Math.max(5,H-tip.offsetHeight-6))+'px'};
 canvas.onpointerleave=()=>{$('tip').hidden=true};canvas.onpointercancel=()=>drag=null;
 canvas.onpointerup=e=>{if(drag&&Math.hypot(e.clientX-drag.x,e.clientY-drag.y)<5){let p=point(e),i=hit(...p);if(i){selected=i;side();paint()}else zoom(1.35,...p)}drag=null};
 canvas.ondblclick=e=>zoom(1.8,...point(e));
 let obs=new ResizeObserver(size);obs.observe(map);size();
 treeUI={draw,focus,zoom,fit:all=>{view=boxView(all?geo.ids:route,w,H,all?88:128);paint()},stop:()=>{obs.disconnect();cancelAnimationFrame(raf)}};
 side()
}
function treeAction(k){
 if(['normal','asc'].includes(k)){tv=k;query=selected='';view.z=0;render()}
 if(k==='rankPts')scorePoints();
 if(k==='fit'||k==='all')treeUI.fit(k==='all');
 if(['minus','plus'].includes(k))treeUI.zoom(k==='plus'?1.4:1/1.4);
 if(k==='take'){let p=previewNode(selected);if(p)commit(b=>{let owned=new Set(b.tree[tv].slice(0,b.owned[tv]));b.tree[tv]=p.b.tree[tv];let idx=b.tree[tv].findIndex(i=>!owned.has(i));b.owned[tv]=idx<0?b.tree[tv].length:idx;if(tv==='asc')b.ascended=true})}
 if(k==='resetTree'&&confirm('Clear this tree in the current build? Undo is available.'))commit(b=>{b.tree[tv]=[];b.owned[tv]=0;selected=''});
 if(k==='filterNodes'){ordered=!ordered;side()}
 if(k==='plan'||k==='owned')commit(b=>b.mode=k);
 if(k==='acquire')commit(b=>{b.owned[tv]=Math.min(b.tree[tv].length,b.owned[tv]+1);selected=b.tree[tv][b.owned[tv]-1]||''});
 if(k==='next')treeUI.focus(B.tree[tv][B.owned[tv]]||baseIds(tv)[0])
}
// Rank legal adjacent allocations or equal-cost substitutions on the current planned tree.
function scorePoints(){
 const which=tv,plan={...B,mode:'plan'},s=evaluate(plan),budget=which==='asc'?8:s.budget,route=plan.tree[which],known=new Set([...baseIds(which),...route]),adj=new Set();
 for(let i of known)for(let j of N[i].e)if(!known.has(j)&&N[j]?.ok&&N[j].a===(which==='asc'))adj.add(j);
 let exchange=route.length>=budget,removals=exchange?route:[null],rows=[];
 if(!budget||route.length>budget){dialog('Point budget',note('Adjust level and quest points, or shorten the plan to fit the budget before ranking.',true));return}
 if(which==='asc'&&!B.ascended){dialog('Ascendancy',note('Enable Blood Mage in Edit character before ranking ascendancy points.',true));return}
 for(let drop of removals){
  let keep=drop?routeOrder(route.filter(i=>i!==drop),which):route;if(!keep)continue;
  for(let id of adj){
   const next=[...keep,id];if(!validRoute(next,which))continue;
   let test={...plan,tree:{...plan.tree,[which]:next}},v=evaluate(test);
   let out={id,drop,next,issues:v.warnings.filter(x=>x.sev===2).map(x=>x.msg)};
   for(let k of ['cycle','rate','pool','life','es','balance','mbal','free'])out[k]=v[k]-s[k];
   rows.push(out)
  }
 }
 let title=exchange?'Rank one-point swaps':'Rank next point';
 dialog(title,note(fmt(rows.length)+' connected options scored on the full plan. '+(exchange?'Each refunds a removable point and spends it on an adjacent passive. ':'Each uses one available point. ')+'Unscored effects and longer paths can change what works best. A copy preserves the original build.')+'<label class="gap">Rank by<select id="sortPts">'+opts(['cycle','rate','pool','life','es','balance','mbal','free'].map(k=>[k,labels[k]]),s.cycle?'cycle':s.rate?'rate':'pool')+'</select></label><label class="row gap"><input type="checkbox" id="legalOnly" checked>Hide candidates with critical warnings</label><div id="scores"></div>');
 function show(){
  let k=$('sortPts').value,seen=new Set(),order=rows.filter(x=>!$('legalOnly').checked||!x.issues.length).sort((a,b)=>b[k]-a[k]||b.pool-a.pool||b.cycle-a.cycle||b.rate-a.rate);
  let list=order.filter(x=>{if(seen.has(x.id))return false;seen.add(x.id);return true}).slice(0,12);
  let line=i=>h(N[i].n)+' · '+i+'<small>'+N[i].s.map(h).join(' • ')+'</small>';
  $('scores').innerHTML='<p>Showing '+list.length+' of '+seen.size+' destinations with the best result for each. Values are changes from your plan.</p>'+list.map((x,i)=>'<div class="panel gap"><h4 class="gold">+ '+line(x.id)+'</h4>'+(x.drop?'<div class="gap">− '+line(x.drop)+'</div>':'')+deltaRow(x,{cycle:0,rate:0,pool:0,life:0,es:0,balance:0,mbal:0,free:0},[...new Set([k,"cycle","rate","pool","balance","mbal"])])+x.issues.map(t=>'<small class="bad">'+h(t)+'</small>').join('')+'<div class="wrap gap">'+btn('Locate','locScore:'+i,'crosshair')+btn('Try in a copy','tryScore:'+i,'copy','red')+'</div></div>').join('');
  list.forEach((x,i)=>{
   $d.querySelector('[data-do="locScore:'+i+'"]').onclick=()=>{$d.close();treeUI.focus(x.id)};
   $d.querySelector('[data-do="tryScore:'+i+'"]').onclick=()=>{
    let b=clone(plan),owned=new Set(route.slice(0,b.owned[which]));b.tree[which]=x.next;let j=x.next.findIndex(id=>!owned.has(id));b.owned[which]=j<0?x.next.length:j;
    b.name=b.name.slice(0,45)+' + '+N[x.id].n;reference='s:'+idx;isolation='Passives';add(b);toast('New plan saved. Compare against the previous build.')
   }
  })
 }
 $('sortPts').onchange=$('legalOnly').onchange=show;show()
}
