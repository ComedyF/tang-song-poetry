'use strict';
function timeline(){
 const w=work(),personal=author().times;
 if(['s63','s71'].includes(piece.id))return w.times;
 return w.times.concat(personal)
}
function edges(){
 const w=work(),p=author(),n=[w.tie];
 if(piece.id==='s63')return n.concat([['苏轼','父子','苏洵','《宋史·苏轼传》开篇记其父苏洵外出游学，程夫人在家教孩子读书。苏辙后来也在文章里追忆兄弟共读。']]);
 if(piece.id==='t21')return n.concat([['柳宗元','写下《小石潭记》','吴武陵','《小石潭记》文末列出同游者，吴武陵排在第一位。此处据游记展示朋友，诗里独钓的人没有姓名。'].map((x,i)=>i===1?'一同游览':x)]);
 if(piece.id==='t9')return n.concat([['孟浩然','与诗中人','旅人和听者','《宿建德江》写停舟的旅人，《春晓》写初醒听鸟的人。两篇都出自孟浩然，叙述者的感觉可以互相对照。']]);
 if(w.tie[2]===p.tie[2]&&w.tie[1]!==p.tie[1]&&w.tie[3]!==p.tie[3])n.push(p.tie);
 else if(!w.tie.slice(0,3).includes(p.tie[2])&&!w.tie.slice(0,3).includes(p.tie[0])||w.tie[0]===p.tie[0]&&w.tie[2]!==p.tie[2])n.push(p.tie);
 else if(!(w.tie[0]===p.tie[2]&&w.tie[2]===p.tie[0])&&w.tie[2]!==p.tie[2]&&w.tie[2]!==p.tie[0])n.push(p.tie);
 if(n.length===1)n.push([piece.author,'选本署名',piece.title,'本次选本将《'+shortName(piece)+'》收录在'+piece.author+'名下。'+p.bio]);
 return n
}
function edgeGraph(){
 const ties=edges();if(!ties[tieNo])tieNo=0;
 const ev=ties[tieNo];
 const node=(s,k)=>'<button class="biSeal'+(s.length>5?' smallSeal':s.length>3?' midSeal':'')+'" data-showperson="'+k+'" aria-label="查看'+esc(s)+'的资料"><i>'+esc(s)+'</i></button>';
 return '<div class="scrollPainting"><div class="mount"></div><div class="graphWrap"><div class="nodePair">'+node(ev[0],0)+'<button class="relation" data-showperson="2" title="关系依据"><i></i><span>'+ev[1]+'</span><i></i></button>'+node(ev[2],1)+'</div>'+
 '<div class="pathRows">'+ties.map(([left,r,right],i)=>'<button data-tie="'+i+'" aria-pressed="'+(i===tieNo)+'">'+left+'<i>─</i>'+right+'</button>').join('')+'</div></div></div>'
}
function temporal(){
 const times=timeline();
 return '<div class="chronicle"><ol>'+times.map(([type,loc,h,s,y],i)=>{
  const label=type==='生平线索'&&h===y?s:h;
  return '<li><button data-place="'+i+'" aria-pressed="'+(i===eventNo)+'"><time>'+y+'</time><i></i><span><b>'+esc(label)+'</b><small>'+type+(loc==='?'?'':' · '+loc)+'</small></span></button></li>'
 }).join('')+'</ol></div>'
}
function timeDetail(){
 const t=timeline(),x=t[eventNo],a=piece,w=work(),b=author(),p=places[x[1]];
 let h=mode==='people'?edges()[tieNo]:null;
 const keys=mode==='people'&&tieNo===1?piece.id==='t21'?['tan']:b.refs:mode!=='people'&&x[0]==='生平线索'?b.refs:w.refs;
 const k=a.id==='s63'&&(mode==='people'&&tieNo===0||mode!=='people')?
   mode==='people'?['ss339','z1']:eventNo===0?['zhong','ss338']:eventNo===1?['z1']:['z2']:keys;
 return '<div class="pinsBody" aria-live="polite">'+
   '<div class="smcaps">'+(h?'关系依据':x[0]+'　／　'+x[4])+'</div>'+
   '<h3>'+(h?esc(h[0]+'与'+h[2]):x[0]==='生平线索'&&x[1]!=='?'?x[1]:esc(x[2]))+'</h3>'+
   (h?'':p?'<div class="geoTag">'+icon('pin','small')+x[1]+'　·　'+p[2]+'</div>':'<div class="geoTag">'+(x[0]==='生平线索'?'此条未标具体地点':'原作未给出确切地点')+'</div>')+
   '<p>'+(h?h[3]:x[3])+'</p>'+
   (!h&&x[0]==='生平线索'&&x[4]===x[2]?'<small>这是作者或传本的背景，作品作年另计。</small>':'')+
   '<div class="inlineRefs">'+refs(k.slice(0,2))+'</div>'+
   '<div class="atlasNext"><button data-view="verse">'+icon('codex','small')+'读《'+a.title+'》</button><button data-atlas="'+(mode==='people'?'map':mode==='map'?'year':'people')+'">'+(mode==='people'?'看地图':mode==='map'?'看年表':'看人物')+icon('go','small')+'</button></div></div>'
}
function timeBar(){
 const times=timeline();
 const long=times.length>4;
 const space=t=>[...t].reduce((sum,x)=>sum+(/[0-9 ]/.test(x)?.72:1.09),1.05).toFixed(2);
 return '<div class="whenRow'+(long?' wide':'')+'">'+times.map((e,i)=>'<button style="flex-basis:'+space(e[4])+'em;flex-shrink:0" data-place="'+i+'" aria-pressed="'+(i===eventNo)+'" aria-label="'+e[4]+(e[1]==='?'?'':'，'+e[1])+'"><i></i><span>'+e[4]+'</span></button>').join('')+'</div>'
}
function renderAtlas(){
 const w=work(),a=piece,t=timeline();
 if(!t[eventNo])eventNo=0;
 const special=a.id==='s63';
 let h=special?'两次中秋':a.id==='s71'?'十年生死':a.title;
 let sub=special?'苏轼　·　水调歌头':a.author+'　·　'+(isSong()?a.first:chapterName(a)+' · '+a.form);
 const g=$('#atlas');g.dataset.show=mode;
 g.innerHTML='<div class="atlasFrame"><div class="atlasTitle"><div><div>'+sub+'</div><h2>'+h+'<i class="stamp">时空</i></h2></div>'+
 '<div class="explorers">'+Object.entries(labels).map(([id,n])=>'<button aria-pressed="'+(mode===id)+'" data-atlas="'+id+'">'+icon(id==='people'?'nodes':id==='map'?'pin':'sunDial','small')+n+'</button>').join('')+'</div></div>'+
 '<div class="atlasArea"><div class="atlasStage">'+(mode==='people'?edgeGraph():mode==='year'?temporal():
 '<div id="geoStage" aria-label="地点相对位置示意"><canvas aria-hidden="true"></canvas><div id="targets"></div><div class="compass">北<i></i></div><small id="keyMap"></small></div>')+'</div>'+
 '<div id="pins">'+timeDetail()+'</div></div>'+
 (mode!=='people'?timeBar():'<div class="connections"><button data-panel="bio">'+icon('nodes')+piece.author+'的生平与相关篇目 '+icon('go','small')+'</button><button data-panel="source">资料出处 '+icon('arrow','small')+'</button></div>')+'</div>';
 if(mode==='map')plotMap();
 if(mode==='people')wirePortraits();else scrollActive()
}
function wirePortraits(){
 $$('[data-showperson]').forEach(b=>b.onclick=()=>{
  const i=Number(b.dataset.showperson),edge=edges()[tieNo],n=edge[i===1?2:0];
  if(i!==2&&n===piece.author){panel('bio');return}
  if(i!==2&&persons[n]){aboutPerson(n);return}
  const cont=$('#pins');
  cont.scrollIntoView({block:'nearest',behavior:reduced?'instant':'smooth'});
  if(!reduced)cont.animate([{backgroundColor:'#f9e4bd'},{backgroundColor:'#f9f3e700'}],{duration:980})
 })
}
function scrollActive(){
 const rail=$('.whenRow'),pin=$('.whenRow [aria-pressed=true]');
 if(rail&&pin){
  const a=rail.getBoundingClientRect(),b=pin.getBoundingClientRect();
  rail.scrollLeft+=b.x+b.width/2-a.x-a.width/2
 }
 const list=$('.chronicle');
 if(list)bringIntoView(list,$('.chronicle [aria-pressed=true]'),true)
}
function chooseTie(i){
 if(!piece||view!=='atlas')return;
 tieNo=i;$('#pins').innerHTML=timeDetail();
 $('.atlasStage').innerHTML=edgeGraph();wirePortraits();
 stash();route()
}
function chooseTime(i){
 const t=timeline();
 if(view!=='atlas'||!t[i])return;
 eventNo=i;$('#pins').innerHTML=timeDetail();$('#pins').scrollTop=0;
 $$('#atlas button[data-place]').forEach(b=>b.setAttribute('aria-pressed',String(Number(b.dataset.place)===i)));
 if(mode==='map')plotMap();
 scrollActive();stash();route()
}
function aboutPerson(name=piece.author){
 if(!$('#drawer').hidden)hideDrawer(false);hidePlayer();
 drawerFocus=document.activeElement;$('#drawer').hidden=false;$('#top').inert=true;$('#stage').inert=true;
 $('#drawer').dataset.kind='bio';$('#sheetTitle').textContent=name+' · 生平';
 const a=persons[name],works=all.filter(w=>w.author===name);
 $('#inner').innerHTML=(piece&&piece.author===name?editionNotice(piece):'')+'<p>'+a.bio+'</p><h3>生平线索</h3>'+a.times.map(([k,l,h,s,t])=>'<p><b>'+t+(l==='?'?'':' · '+l)+'</b><br>'+s+'</p>').join('')+refs(a.refs)+'<h3>本书收录 · '+works.length+' 篇</h3>'+works.map(linkTo).join('');
 $('#sheet').scrollTop=0;$('#dismiss').focus({preventScroll:true})
}

function plotMap(){
 const host=$('#geoStage');if(!host||!piece||view!=='atlas')return;
 const canvas=$('canvas',host),ctx=canvas.getContext('2d'),W=host.clientWidth,H=host.clientHeight;
 if(!W||!H)return;
 const ratio=Math.min(devicePixelRatio||1,2);
 canvas.width=W*ratio;canvas.height=H*ratio;ctx.scale(ratio,ratio);
 const t=timeline(),ids=[],pts=[],seen=[];
 for(let i=0;i<t.length;i++){
  const k=t[i][1],point=places[k];
  if(!point)continue;
  const prev=seen.indexOf(k);
  if(prev>=0){if(eventNo===i)ids[prev]=i;continue}
  seen.push(k);ids.push(i);pts.push(point)
 }
 $('#keyMap').innerHTML=(places[t[eventNo][1]]?'今地示意　·　虚圈为大致范围':'本项无确切地点　·　仅标有据的地点')+'　<a title="自然地理数据来源" target="_blank" rel="noopener noreferrer" href="https://www.naturalearthdata.com/">底图</a>';
 if(!pts.length){$('#targets').innerHTML='<div class="noPoint">地点未详</div>';return}
 const X=pts.map(p=>p[0]),Y=pts.map(p=>p[1]),x0=Math.min(...X),x1=Math.max(...X),y0=Math.min(...Y),y1=Math.max(...Y);
 const ox=(x0+x1)/2,oy=(y0+y1)/2,stretch=Math.cos(oy*Math.PI/180);
 const scale=Math.max(.1,Math.min((W-Math.min(133,W*.34))/(Math.max(x1-x0,3.95)*stretch),(H-Math.min(133,H*.44))/Math.max(y1-y0,2.9)));
 const xx=x=>W*.50+(x-ox)*scale*stretch,yy=y=>H*.46+(oy-y)*scale;
 function trace(pts){
  ctx.beginPath();ctx.moveTo(xx(pts[0][0]),yy(pts[0][1]));
  for(let i=1;i<pts.length;i++){const p=pts[i];ctx.lineTo(xx(p[0]),yy(p[1]))}
 }
 const sea=ctx.createLinearGradient(0,0,W,H);sea.addColorStop(0,'#afc9c2');sea.addColorStop(1,'#c8d9cf');
 ctx.fillStyle=sea;ctx.fillRect(0,0,W,H);
 const earth=ctx.createLinearGradient(0,0,W,H);earth.addColorStop(0,'#f0e6ca');earth.addColorStop(.5,'#ecdfbd');earth.addColorStop(1,'#e1dcc1');
 ctx.strokeStyle='#6a90844a';ctx.fillStyle=earth;
 for(let l of shores){trace(l);ctx.closePath();ctx.fill();ctx.lineWidth=1;ctx.stroke()}
 for(let [n,line] of waters){trace(line);ctx.strokeStyle=n<=3?'#679993ad':'#69948b85';ctx.lineWidth=n<=3?2.1:1;ctx.stroke()}
 ctx.save();ctx.globalAlpha=.23;ctx.strokeStyle='#9b9064';ctx.lineWidth=.48;
 for(let x=85;x<134;x+=scale<23?5:2){let a=xx(x);ctx.beginPath();ctx.moveTo(a,0);ctx.lineTo(a,H);ctx.stroke()}
 for(let y=15;y<=55;y+=scale<23?5:2){let a=yy(y);ctx.beginPath();ctx.moveTo(0,a);ctx.lineTo(W,a);ctx.stroke()}
 ctx.restore();
 const marked=pts.map((p,i)=>({x:xx(p[0]),y:yy(p[1]),id:ids[i],n:t[ids[i]][1],area:p[3]}));
 if(piece.id==='s63'||piece.id==='s71'){
  ctx.setLineDash([3,6]);ctx.strokeStyle='#a6402faa';ctx.lineWidth=1.4;
  ctx.beginPath();marked.forEach(({x,y},i)=>{if(i===0)ctx.moveTo(x,y);else ctx.quadraticCurveTo((marked[i-1].x+x)/2,(marked[i-1].y+y)/2-10,x,y)});ctx.stroke();ctx.setLineDash([]);
  $('#keyMap').innerHTML='今地示意　·　虚线表示事件关联　<a target="_blank" href="https://www.naturalearthdata.com/" rel="noopener noreferrer">底图</a>'
 }
 const labels=[],target=$('#targets');
 // Size the names in their actual font. Adjacent historic names can even share a coordinate.
 target.innerHTML=marked.map(p=>'<button class="marker" aria-pressed="'+(p.id===eventNo)+'" data-place="'+p.id+'" style="left:'+p.x+'px;top:'+p.y+'px;--dx:0px;--dy:0px"><i></i><span>'+p.n+'</span></button>').join('');
 const key=$('#keyMap'),bottom=H-(key.offsetHeight+parseFloat(getComputedStyle(key).bottom)+5);
 for(const [i,p] of marked.entries()){
  const el=target.children[i],b=el.lastElementChild.getBoundingClientRect();
  p.w=Math.ceil(b.width)+1;p.h=Math.ceil(b.height)+1;p.el=el;
 }
 for(const p of [...marked].sort((a,b)=>Number(b.id===eventNo)-Number(a.id===eventNo)||b.w-a.w)){
  if(p.area){
   ctx.beginPath();ctx.ellipse(p.x,p.y,p.n==='南国'?45:31,18,p.n==='汉江'?.5:-.2,0,Math.PI*2);
   ctx.fillStyle='#b7693c1a';ctx.fill();ctx.strokeStyle='#99543088';ctx.lineWidth=1;ctx.setLineDash([3,3]);ctx.stroke();ctx.setLineDash([])
  }
  const {w,h}=p,left=w/2+6,right=W-w/2-6,top=h/2+5,low=bottom-h/2;
  let dx=0,dy=0,best=Infinity;
  const gapX=w/2+13,gapY=Math.max(26,h/2+11);
  function consider(x,y,rank){
   x=Math.min(right,Math.max(left,x));y=Math.min(low,Math.max(top,y));
   let fee=rank+Math.hypot(x-p.x,y-p.y)*.12;
   if(fee>best)return;
   if(x-w/2<36&&y-h/2<65)fee+=66;
   for(const b of labels){
    const wx=(b.w+w)/2+4-Math.abs(b.x-x),hy=(b.h+h)/2+3-Math.abs(b.y-y);
    if(wx>0&&hy>0)fee+=1000+wx*hy;
   }
   for(const m of marked)if(Math.abs(m.x-x)<w/2+9&&Math.abs(m.y-y)<h/2+9)fee+=95;
   if(fee<best){best=fee;dx=x-p.x;dy=y-p.y}
  }
  [[0,gapY],[0,-gapY],[gapX,-3],[-gapX,-3],[gapX,-gapY],[-gapX,-gapY],[gapX,gapY],[-gapX,gapY]].forEach(([sx,sy],i)=>consider(p.x+sx,p.y+sy,i));
  if(best>22){
   for(let y=top;y<low+9;y+=8)for(let x=left;x<right+9;x+=8)consider(x,y,9)
  }
  labels.push({x:p.x+dx,y:p.y+dy,w,h});p.dx=dx;p.dy=dy;
  if(Math.hypot(dx,dy)>29){
   ctx.beginPath();ctx.moveTo(p.x,p.y);ctx.lineTo(p.x+dx,p.y+dy);ctx.strokeStyle='#9c4f2ea1';ctx.lineWidth=.85;ctx.stroke()
  }
 }
 for(const p of marked){
  p.el.style.setProperty('--dx',p.dx+'px');p.el.style.setProperty('--dy',p.dy+'px')
 }
}
