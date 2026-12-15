const trees={},cell=700;
let tv='normal',selected='',view={x:0,y:0,z:0},treeUI=null,query='',ordered=true;
function geometry(v){
 const keyTree=v+profession(B);if(trees[keyTree])return trees[keyTree];
 const ids=Object.keys(N).filter(k=>N[k].a===(v==='asc')&&N[k].t!=='mastery'&&(N[k].ok&&N[k].t!=='start'||baseIds(v).includes(k)));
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
 for(let i of ids){const n=N[i],r=(big(n)?5.4:3)/z;ctx.beginPath();ctx.arc(n.x,n.y,r,0,Math.PI*2);ctx.fillStyle=seals[symbolOf(i)][2];ctx.fill()}
 return trees[keyTree]={grid,c,ids,edges,z,cx,cy,size}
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
 return graphOrder(ids,v,B,true)
}
function toPath(id,tree=B.tree[tv],v=tv){
 return graphPath(id,[...baseIds(v),...tree])
}
function previewNode(id){
 let a=B.tree[tv],is=a.includes(id),path=toPath(id),b=clone(B),next=is?routeOrder(a.filter(i=>i!==id),tv):a.concat(path);
 if(!next||(!is&&!path.length)||!validRoute(next,tv))return null;
 b.tree[tv]=next;b.mode='plan';if(tv==='asc'){b.ascended=true;delete b.path};return {b,path,is}
}
function treePanel(){
 return screenHtml('tree',
 btn(profession(B),'normal','waypoints',tv==='normal'?'toggled':'')+(profession(B)==='Witch'?btn('Blood Mage','asc','droplet',tv==='asc'?'toggled':''):''),
 btn('Symbols','legend','shapes')+(markType>=0?btn(seals[markType][0],'mark:-1','x','toggled'):''),
 btn('Fit route','fit','scan')+btn('Full tree','all','maximize')+btn('','minus','minus')+btn('','plus','plus')+btn('','centre','crosshair'))
}
function side(){
 let a=B.tree[tv],v=B.owned[tv],id=selected||a[v]||a[0]||baseIds(tv)[0];selected=id;let n=N[id],p=previewNode(id),basePlan=B.mode==='plan'?A:evaluate({...B,mode:'plan'}),estimate=p?evaluate(p.b):null;
 $('side').innerHTML='<div class="between"><h3>'+a.length+' / '+(tv==='asc'?8:A.budget)+' points</h3>'+btn('Reset','resetTree','rotate-ccw','subtle')+'</div><div class="row">'+btn('All planned','plan','',B.mode==='plan'?'toggled':'')+btn('Acquired only','owned','',B.mode==='owned'?'toggled':'')+'</div><div class="between tiny">Acquired points <b>'+v+' of '+a.length+'</b></div><input id="progress" aria-label="Acquired prefix" type="range" min="0" max="'+a.length+'" value="'+v+'"><div class="row">'+btn('Acquire next','acquire','check')+btn('Locate','next','crosshair')+'</div>'+btn('Rank point choices','rankPts','scale','wide')+'<div class="search"><input id="find" aria-label="Find passive, stat or ID" placeholder="Find passive, stat or ID" value="'+h(query)+'"></div><div id="hits"></div><div class="nodebox"><div class="nodeHeading">'+sealBadge(symbolOf(id))+'<div><small>'+h(nodeType(id))+' · '+n.t+(a.includes(id)?' · #'+(a.indexOf(id)+1):'')+'</small><h3>'+h(nodeLabel(id))+'</h3></div></div>'+n.s.map(s=>'<div>'+h(s)+'</div>').join('')+(n.t==='attribute'&&a.includes(id)?'<select id="attribute">'+opts(['Intelligence','Strength','Dexterity'],B.attrs[id]||'Intelligence')+'</select>':'')+(p?'<div class="tiny">Planned tree impact</div>'+deltaRow(estimate,basePlan,['dps','ehp'])+btn(p.is?'Refund point':'Allocate '+p.path.length+' point'+(p.path.length>1?'s':''),'take',p.is?'minus':'plus','red wide')+(p.path.length>1?'<details><summary>Connecting path</summary>'+p.path.map(x=>h(N[x].n)).join(' → ')+'</details>':''):'<p class="tiny">'+(baseIds(tv).includes(id)?'Starting node':a.includes(id)?'Refund dependent points first.':a.length>=(tv==='asc'?8:123)?'Refund a point to make room.':'No connected path within the point limit.')+'</p>')+'</div><div class="between"><h3>Allocation order</h3>'+btn(ordered?'Notables':'All','filterNodes','','subtle')+'</div><div class="routeList">'+a.map((i,j)=>ordered||big(N[i])?'<button data-locate="'+i+'" class="'+(j<v?'taken ':'')+(i===id?'current':'')+'"><span>'+(j+1)+'</span>'+sealBadge(symbolOf(i))+h(nodeLabel(i))+'</button>':'').join('')+'</div><p class="tiny">Green is acquired. Gold is planned. Use the full plan or the acquired prefix for all calculations. Refunding can reorder connections.</p>';
 $('progress').onchange=e=>commit(b=>b.owned[tv]=+e.target.value);
 if($('attribute'))$('attribute').onchange=e=>commit(b=>b.attrs[id]=e.target.value);
 $('find').oninput=e=>{query=e.target.value;searchTree()};searchTree()
}
function searchTree(){
 let q=query.trim().toLowerCase(),filter=markType>=0;
 $('hits').innerHTML=q||filter?geometry(tv).ids.filter(i=>(!filter||matchesGlyph(i,markType))&&(!q||i===q||[N[i].n,...N[i].s,nodeLabel(i),seals[symbolOf(i)][0]].join(' ').toLowerCase().includes(q))).sort((a,b)=>Number(B.tree[tv].includes(b))-Number(B.tree[tv].includes(a))).slice(0,60).map(i=>'<button data-locate="'+i+'">'+sealBadge(symbolOf(i))+h(nodeLabel(i))+' · '+i+'</button>').join('')||'No matches':''
}
function mountTree(){
 let canvas=$('canvas'),ctx=canvas.getContext('2d'),map=$('map'),geo=geometry(tv),raf=0,drag=null,w,H,dpr;
 let route=[...baseIds(tv),...B.tree[tv]],planned=new Set(route),owned=new Set([...baseIds(tv),...B.tree[tv].slice(0,B.owned[tv])]),numbers=new Map(B.tree[tv].map((i,k)=>[i,k+1])),links=[];
 for(let i of route)for(let j of N[i].e)if(+j>+i&&planned.has(j))links.push([i,j,owned.has(i)&&owned.has(j)]);
 const sx=n=>(n.x-view.x)*view.z+w/2,sy=n=>(n.y-view.y)*view.z+H/2;
 let hover='',anim=0,last=0;
 const reduce=matchMedia('(prefers-reduced-motion: reduce)');
 const overlay=document.createElement('canvas');overlay.className='fx';overlay.setAttribute('aria-hidden','true');map.insertBefore(overlay,canvas.nextSibling);
 const fx=overlay.getContext('2d');
 function line(g,a,b){g.moveTo(sx(a),sy(a));g.lineTo(sx(b),sy(b))}
 function visible(x,y){return x>-70&&x<w+70&&y>-70&&y<H+70}
 function animate(now){
  anim=0;
  if(!reduce.matches)anim=requestAnimationFrame(animate);
  if(now-last<40&&!reduce.matches)return;last=now;
  const t=reduce.matches?0:now*.001;
  fx.setTransform(dpr,0,0,dpr,0,0);fx.clearRect(0,0,w,H);
  if(view.z>=.18&&!reduce.matches){
   for(let [i,j,ac] of links){
    let a=N[i],b=N[j];if(!visible(sx(a),sy(a))&&!visible(sx(b),sy(b)))continue;
    if((numbers.get(i)||0)>(numbers.get(j)||0))[a,b]=[b,a];
    let f=(t*.53+(+i%11)*.09)%1;
    if(f<.31||f>.69)continue;
    const x=sx(a)*(1-f)+sx(b)*f,y=sy(a)*(1-f)+sy(b)*f;
    let grad=fx.createRadialGradient(x,y,0,x,y,9);grad.addColorStop(0,'#fffbe8');grad.addColorStop(.32,ac?'#64ffcb99':'#ffbc4eaa');grad.addColorStop(1,'transparent');
    fx.fillStyle=grad;fx.fillRect(x-9,y-9,18,18)
   }
  }
  for(let i of [selected,hover]){
   if(!i)continue;
   let n=N[i],x=sx(n),y=sy(n),r=Math.max(8,core.radius(view.z,rankOf(n))+4);
   if(!visible(x,y))continue;
   fx.save();fx.translate(x,y);fx.rotate(t*.32);fx.strokeStyle=i===selected?'#fff0c2':'#b9ccff';fx.lineWidth=1.65;
   fx.shadowColor=i===selected?'#ffb44f':'#669aff';fx.shadowBlur=6;
   for(let k=0;k<4;k++){fx.rotate(Math.PI/2);fx.beginPath();fx.arc(0,0,r,.19,1.37);fx.stroke();fx.fillStyle=fx.strokeStyle;fx.fillRect(-2,-r-2,4,4)}
   fx.restore()
  }
 }
 function draw(){
  raf=0;let z=view.z;ctx.setTransform(dpr,0,0,dpr,0,0);ctx.clearRect(0,0,w,H);
  const overview=z<.14,ids=overview?geo.ids:near(geo,view.x,view.y,w/2/z+850,H/2/z+850);
  if(overview){
   const s=geo.size*z/geo.z;ctx.globalAlpha=markType<0?.84:.27;ctx.drawImage(geo.c,sx({x:geo.cx})-s/2,sy({y:geo.cy})-s/2,s,s);ctx.globalAlpha=1
  }else{
   ctx.beginPath();
   for(let i of ids){let n=N[i];for(let j of n.e)if(+i<+j&&N[j]?.ok&&N[j].t!=='start'&&N[j].a===n.a)line(ctx,n,N[j])}
   ctx.strokeStyle='#0b0809';ctx.lineWidth=5;ctx.stroke();ctx.lineWidth=2;ctx.strokeStyle='#776153';ctx.stroke();ctx.lineWidth=.75;ctx.strokeStyle='#caa97688';ctx.stroke()
  }
  for(let [i,j,ac] of links){
   ctx.beginPath();line(ctx,N[i],N[j]);ctx.strokeStyle=ac?'#43cea3':'#f7b457';ctx.shadowBlur=9;ctx.shadowColor=ctx.strokeStyle;ctx.lineWidth=clamp(z*10,1.5,5);ctx.stroke();ctx.shadowBlur=0;
   ctx.lineWidth=1;ctx.strokeStyle=ac?'#acffe2':'#fff0ae';ctx.stroke()
  }
  for(let i of (overview&&markType<0?route:ids)){
   const n=N[i],x=sx(n),y=sy(n);if(!visible(x,y))continue;
   const k=symbolOf(i),match=markType>=0&&matchesGlyph(i,markType),allocated=planned.has(i),ac=owned.has(i),col=ac?'#73f1c6':'#ffca76';
   if(overview&&!match&&!allocated)continue;
   let r=core.radius(z,rankOf(n));
   if(!match&&markType>=0&&!allocated)ctx.globalAlpha=.24;
   if(r<8){
    ctx.beginPath();ctx.arc(x,y,match?Math.max(r,4):r,0,7);ctx.fillStyle=match?seals[k][2]:allocated?col:seals[k][2];ctx.fill()
   }else{
    if(allocated||match){
     ctx.beginPath();ctx.arc(x,y,r*.94,0,7);ctx.strokeStyle=match?'#ffffff':col;ctx.lineWidth=2.7;
     ctx.shadowColor=ctx.strokeStyle;ctx.shadowBlur=10;ctx.stroke();ctx.shadowBlur=0
    }
    ctx.drawImage(makeSeal(i),x-r,y-r,r*2,r*2);
    if(allocated&&numbers.has(i)&&r>=13){
     let text=numbers.get(i),tx=x+r*.72,ty=y+r*.68;
     ctx.font='bold 10px Inter, sans-serif';ctx.textAlign='center';ctx.textBaseline='middle';
     let tw=Math.ceil(ctx.measureText(text).width/2)+4;
     ctx.beginPath();ctx.roundRect(tx-tw,ty-8,tw*2,16,6);ctx.fillStyle=ac?'#113c34':'#452d19';ctx.fill();ctx.lineWidth=1;ctx.strokeStyle=col;ctx.stroke();ctx.fillStyle='#fff8e9';ctx.fillText(text,tx,ty)
    }
   }
   ctx.globalAlpha=1
  }
  if(!anim)animate(performance.now());
  $('zoom').textContent=Math.round(z*100)+'%'
 }
 function paint(){if(!raf)raf=requestAnimationFrame(draw)}
 function size(){w=map.clientWidth;H=map.clientHeight;dpr=Math.min(devicePixelRatio,1.6);overlay.width=canvas.width=w*dpr;overlay.height=canvas.height=H*dpr;if(!view.z){
  const path=B.tree[tv],first=selected||path[B.owned[tv]]||path[0]||baseIds(tv)[0];
  const anchor=N[first],next=N[path[3]]||anchor;
  if(tv==='asc')view=boxView(geo.ids,w,H,118);
  else if(!selected&&!B.owned[tv]&&path.length>3){
   const z=Math.min(.42,(H-162)/(Math.abs(next.y-anchor.y)+1),(w-110)/(Math.abs(next.x-anchor.x)+1));
   view={x:(anchor.x+next.x)/2,y:(anchor.y+next.y)/2,z:clamp(z,.22,.42)}
  }else view={x:anchor.x,y:anchor.y,z:w>550?.46:.38}
 }paint()}
 function point(e){const rect=canvas.getBoundingClientRect();return [e.clientX-rect.left,e.clientY-rect.top]}
 function hit(x,y){let z=view.z,best='',dist=Infinity;
 for(let i of near(geo,(x-w/2)/z+view.x,(y-H/2)/z+view.y,62/z,62/z)){
 let n=N[i],sq=(sx(n)-x)**2+(sy(n)-y)**2;
 if(sq<dist&&sq<Math.max(7,core.radius(z,rankOf(n)))**2){dist=sq;best=i}
 }return best}
 function zoom(f,x=w/2,y=H/2){let prev=view.z;view.z=clamp(prev*f,.007,1.6);view.x+=(x-w/2)*(1/prev-1/view.z);view.y+=(y-H/2)*(1/prev-1/view.z);$('tip').hidden=true;paint()}
 function focus(i){selected=i;query='';view={x:N[i].x,y:N[i].y,z:Math.max(.52,view.z)};side();$('side').scrollTop=0;paint()}
 canvas.addEventListener('wheel',e=>{e.preventDefault();zoom(Math.exp(-e.deltaY*(e.deltaMode?.035:.0018)),...point(e))},{passive:false});
 canvas.onpointerdown=e=>{canvas.setPointerCapture(e.pointerId);$('tip').hidden=true;drag={x:e.clientX,y:e.clientY,cx:view.x,cy:view.y}};
 canvas.onpointermove=e=>{if(drag){view.x=drag.cx-(e.clientX-drag.x)/view.z;view.y=drag.cy-(e.clientY-drag.y)/view.z;paint();return}
 let [x,y]=point(e),i=hit(x,y),tip=$('tip');tip.hidden=!i;if(hover!==i){hover=i;canvas.style.cursor=i?'pointer':'';paint()}if(!i)return;
 if(tip.dataset.i!==i){tip.dataset.i=i;tip.innerHTML='<div class="nodeHeading">'+sealBadge(symbolOf(i))+'<div><strong>'+h(nodeLabel(i))+'</strong><small>'+nodeType(i)+' · '+N[i].t+' · '+i+'</small></div></div>'+N[i].s.map(h).join('<br>')}
 tip.style.left=clamp(x+14,5,Math.max(5,w-tip.offsetWidth-6))+'px';tip.style.top=clamp(y+16,5,Math.max(5,H-tip.offsetHeight-6))+'px'};
 canvas.onpointerleave=()=>{hover='';$('tip').hidden=true;paint()};canvas.onpointercancel=()=>drag=null;
 canvas.onpointerup=e=>{if(drag&&Math.hypot(e.clientX-drag.x,e.clientY-drag.y)<5){let p=point(e),i=hit(...p);if(i){if(view.z<.29){focus(i)}else{selected=i;side();$('side').scrollTop=0;paint()}}else zoom(1.35,...p)}drag=null};
 canvas.ondblclick=e=>zoom(1.8,...point(e));
 let obs=new ResizeObserver(size);obs.observe(map);size();
 treeUI={draw,focus,zoom,fit:all=>{view=boxView(all?geo.ids:route,w,H,all?88:128);paint()},stop:()=>{obs.disconnect();cancelAnimationFrame(raf);cancelAnimationFrame(anim)}};
 side()
}
function treeAction(k,arg){
 if(k==='legend')legend();
 if(k==='mark'){markType=+arg;query='';$d.close();render();if(markType>=0){
 const hits=geometry(tv).ids.filter(i=>matchesGlyph(i,markType));
 const score=i=>(B.tree[tv].includes(i)?0:3000)+Math.hypot(N[i].x-view.x,N[i].y-view.y);
 if(hits.length)treeUI.focus(hits.sort((a,b)=>score(a)-score(b))[0])
 }}
 if(k==='centre')treeUI.focus(selected);

 if(['normal','asc'].includes(k)){tv=k;query=selected='';markType=-1;view.z=0;render()}
 if(k==='rankPts')scorePoints();
 if(k==='fit'||k==='all')treeUI.fit(k==='all');
 if(['minus','plus'].includes(k))treeUI.zoom(k==='plus'?1.4:1/1.4);
 if(k==='take'){let p=previewNode(selected);if(p)commit(b=>{let owned=new Set(b.tree[tv].slice(0,b.owned[tv]));b.tree[tv]=p.b.tree[tv];let idx=b.tree[tv].findIndex(i=>!owned.has(i));b.owned[tv]=idx<0?b.tree[tv].length:idx;if(tv==='asc'){b.ascended=true;delete b.path}})}
 if(k==='resetTree'&&confirm('Clear this tree in the current build? Undo is available.'))commit(b=>{b.tree[tv]=[];b.owned[tv]=0;selected=''});
 if(k==='filterNodes'){ordered=!ordered;side()}
 if(k==='plan'||k==='owned')commit(b=>b.mode=k);
 if(k==='acquire')commit(b=>{b.owned[tv]=Math.min(b.tree[tv].length,b.owned[tv]+1);selected=b.tree[tv][b.owned[tv]-1]||''});
 if(k==='next')treeUI.focus(B.tree[tv][B.owned[tv]]||baseIds(tv)[0])
}
// Rank legal adjacent allocations or equal-cost substitutions on the current planned tree.
function scorePoints(){
 const which=tv,plan={...B,mode:'plan'},s=evaluate(plan),budget=which==='asc'?8:s.budget,route=plan.tree[which],known=new Set([...baseIds(which),...route]),adj=new Set();
 for(let i of known)for(let j of N[i].e)if(!known.has(j)&&N[j]?.ok&&N[j].t!=='start'&&N[j].a===(which==='asc'))adj.add(j);
 let exchange=route.length>=budget,removals=exchange?route:[null],rows=[];
 if(!budget||route.length>budget){dialog('Point budget',note('Adjust level and quest points, or shorten the plan to fit the budget before ranking.',true));return}
 if(which==='asc'&&!B.ascended){dialog('Ascendancy',note('Enable Blood Mage in Edit character before ranking ascendancy points.',true));return}
 for(let drop of removals){
  let keep=drop?routeOrder(route.filter(i=>i!==drop),which):route;if(!keep)continue;
  for(let id of adj){
   const next=[...keep,id];if(!validRoute(next,which))continue;
   let test={...plan,tree:{...plan.tree,[which]:next}},v=evaluate(test);
   let out={id,drop,next,issues:v.warnings.filter(x=>x.sev===2).map(x=>x.msg)};
   for(let k of ['dps','ehp','cycle','rate','pool','life','es','balance','mbal','free'])out[k]=v[k]-s[k];
   rows.push(out)
  }
 }
 let title=exchange?'Rank one-point swaps':'Rank next point';
 dialog(title,note(fmt(rows.length)+' connected options scored on the full plan. '+(exchange?'Each refunds a removable point and spends it on an adjacent passive. ':'Each uses one available point. ')+'Unscored effects and longer paths can change what works best. A copy preserves the original build.')+'<label class="gap">Rank by<select id="sortPts">'+opts(['dps','ehp','cycle','rate','pool','life','es','balance','mbal','free'].map(k=>[k,labels[k]]),s.dps?'dps':'ehp')+'</select></label><label class="row gap"><input type="checkbox" id="legalOnly" checked>Hide candidates with critical warnings</label><div id="scores"></div>');
 function show(){
  let k=$('sortPts').value,seen=new Set(),order=rows.filter(x=>!$('legalOnly').checked||!x.issues.length).sort((a,b)=>b[k]-a[k]||b.pool-a.pool||b.cycle-a.cycle||b.rate-a.rate);
  let list=order.filter(x=>{if(seen.has(x.id))return false;seen.add(x.id);return true}).slice(0,12);
  let line=i=>h(N[i].n)+' · '+i+'<small>'+N[i].s.map(h).join(' • ')+'</small>';
  $('scores').innerHTML='<p>Showing '+list.length+' of '+seen.size+' destinations with the best result for each. Values are changes from your plan.</p>'+list.map((x,i)=>'<div class="panel gap"><h4 class="gold">+ '+line(x.id)+'</h4>'+(x.drop?'<div class="gap">− '+line(x.drop)+'</div>':'')+deltaRow(x,{dps:0,ehp:0,cycle:0,rate:0,pool:0,life:0,es:0,balance:0,mbal:0,free:0},[...new Set([k,"cycle","rate","pool","balance","mbal"])])+x.issues.map(t=>'<small class="bad">'+h(t)+'</small>').join('')+'<div class="wrap gap">'+btn('Locate','locScore:'+i,'crosshair')+btn('Try in a copy','tryScore:'+i,'copy','red')+'</div></div>').join('');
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
