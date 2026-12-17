'use strict';
// Physical features from Natural Earth, drawn locally. A place is a literary
// reference or a biographical event, not necessarily where a text was written.
class PoetryMap {
 static load(){
  if(!this.base){
   this.base=fetch('reader/terrain.json').then(r=>{
    if(!r.ok)throw Error('terrain unavailable');
    return r.json()
   }).then(({bounds,land,rivers})=>{
    const coast=new Path2D(),streams=Array.from({length:3},()=>new Path2D());
    function trace(path,coords){
     path.moveTo(coords[0][0],-coords[0][1]);
     for(let i=1;i<coords.length;i++)path.lineTo(coords[i][0],-coords[i][1])
    }
    for(const loop of land){trace(coast,loop);coast.closePath()}
    for(const [rank,line]of rivers)trace(streams[rank<4?0:rank===4?1:2],line);
    return {bounds,coast,streams}
   }).catch(()=>{this.base=null;return null})
  }
  return this.base
 }
 constructor(host,select,save){
  this.host=host;this.select=select;this.save=save;
  this.canvas=$('canvas',host);this.ctx=this.canvas.getContext('2d',{alpha:false});
  this.box=$('.chartLabels',host);
  this.markers=new Map();this.contacts=new Map();this.visible=[];this.rows=[];
  this.xRatio=Math.cos(33*Math.PI/180);
  this.over=null;this.center=this.home();
  this.scope=new AbortController();
  const on=(key,fn,opt)=>host.addEventListener(key,fn.bind(this),{...opt,signal:this.scope.signal});
  on('wheel',this.wheel,{passive:false});
  on('keydown',this.key);
  on('pointerdown',this.down);
  on('pointermove',this.move);
  on('pointerup',this.up);
  on('pointercancel',this.cancel);
  on('pointerleave',()=>this.hover(null));
  on('dblclick',e=>{if(!e.target.closest('button'))this.zoom(1,this.xy(e))});
  this.resize();
  this.sizeWatch=new ResizeObserver(()=>this.resize());
  this.sizeWatch.observe(host);
  this.sizeWatch.observe($('.chartName',host.parentElement));
  this.loadBase();
  this.relief=new Image();
  this.relief.onload=()=>{this.shaded=true;this.request()};
  this.relief.src='art/relief.webp'
 }
 loadBase(){
  const retry=$('.mapRetry',this.host.parentElement);
  retry.hidden=true;
  PoetryMap.load().then(base=>{
   if(this.gone)return;
   retry.hidden=!!base;this.geo=base;
   this.request()
  })
 }
 home(){return {lng:106.15,lat:32.85,z:1}}
 camera(){return {...(this.destination||this.center)}}
 resize(){
  if(this.gone)return;
  this.width=this.host.clientWidth;
  this.height=this.host.clientHeight;
  const w=this.width,h=this.height;
  this.tiny=w<540||h<395;
  this.dpr=Math.min(2,window.devicePixelRatio||1,Math.sqrt(6000000/Math.max(1,w*h)));
  this.fontSize=Math.max(13,Math.min(19,Math.round(Math.min(w,h)*.023)));
  const canvas=this.canvas;
  const wc=Math.round(w*this.dpr),hc=Math.round(h*this.dpr);
  if(canvas.width!==wc||canvas.height!==hc){canvas.width=wc;canvas.height=hc}
  this.host.style.setProperty('--caption',this.fontSize+'px');
  const pad=this.tiny?13:Math.min(45,w*.034);
  this.unit=Math.max(1,Math.min((w-pad*2)/(37.2*this.xRatio),(h-pad*2)/28.5));
  const bounds=this.host.getBoundingClientRect();
  this.keepOut=$$('.chartName,.north,.chartZoom,.chartCredit',this.host.parentElement).map(el=>{
   const r=el.getBoundingClientRect();
   return [r.left-bounds.left-6,r.top-bounds.top-5,r.right-bounds.left+6,r.bottom-bounds.top+5]
  });
  // Reserve room for the title above the westernmost point (轮台).
  const top=this.keepOut[0][3]+11;
  this.unit=Math.max(1,Math.min(this.unit,(h-top-17)/(43.91-18.7)));
  this.offset=Math.min(h*.12,Math.max(0,top+(43.91-32.85)*this.unit-h*.5));
  this.request()
 }
 update(rows,selected,restore){
  this.rows=rows;this.selected=selected;this.over=null;
  const target=this.rows.find(h=>h.name===selected);
  if(restore)this.travel(restore,true);
  else if(target)this.recenter(target);
  else if(rows.length===1||rows[0]?.exact)this.recenter(rows[0]);
  else{
   let view=this.home();
   if(rows.length>1&&rows.length<=32){
    const x=rows.map(h=>h.lng),y=rows.map(h=>h.lat);
    const east=Math.max(...x),west=Math.min(...x),south=Math.min(...y),north=Math.max(...y);
    const z=Math.min(5,this.width*.68/((east-west)*this.xRatio*this.unit),this.height*.67/((north-south)*this.unit));
    if(z>1)view={lng:(east+west)*.5,lat:(south+north)*.5,z}
   }
   this.travel(view,!this.painted)
  }
 }
 limit({lat,lng,z}){
  return {lng:Math.min(126,Math.max(86,lng)),lat:Math.min(49,Math.max(17,lat)),z:Math.min(48,Math.max(.82,z))}
 }
 recenter(h){
  this.travel({lng:h.lng,lat:h.lat,z:Math.max(this.camera().z,this.tiny?4.3:3.1)},!this.painted)
 }
 hover(index){if(this.over!==index){this.over=index;this.request()}}
 xy(e){
  const r=this.host.getBoundingClientRect();
  return {x:e.clientX-r.left,y:e.clientY-r.top}
 }
 near({x,y},r){
  let closest=null,min=r;
  for(const p of this.visible){
   const d=Math.hypot(p.x-x,p.y-y);
   if(d<min){min=d;closest=p.h.index}
  }
  return closest
 }
 down(e){
  if(e.button!==0||e.target.closest('button'))return;
  if(this.contacts.size>1)return;
  this.host.setPointerCapture(e.pointerId);
  this.contacts.set(e.pointerId,this.xy(e));
  this.moved=this.contacts.size===2;
  this.stop();this.start=this.xy(e);this.host.classList.add('dragging')
 }
 move(e){
  const xy=this.xy(e);
  if(!this.contacts.has(e.pointerId)){
   if(this.contacts.size||e.pointerType==='touch')return;
   if(e.target.closest('button'))return;
   const i=this.near(xy,11);
   this.host.classList.toggle('hit',i!==null);
   this.hover(this.markers.has(i)?null:i);
   return
  }
  const before=this.contacts.get(e.pointerId);
  if(!this.moved&&Math.hypot(this.start.x-xy.x,this.start.y-xy.y)<4)return;
  this.moved=true;this.hover(null);
  if(this.contacts.size===2){
   const other=Array.from(this.contacts.values()).find(p=>p!==before);
   const dist=q=>Math.max(8,Math.hypot(q.x-other.x,q.y-other.y));
   this.scale(dist(xy)/dist(before),{x:(other.x+before.x)/2,y:(other.y+before.y)/2},true);
   this.pan((xy.x-before.x)*.5,(xy.y-before.y)*.5)
  }else this.pan(xy.x-before.x,xy.y-before.y);
  this.contacts.set(e.pointerId,xy)
 }
 cancel(e){
  this.moved=true;this.contacts.delete(e.pointerId);
  if(!this.contacts.size)this.host.classList.remove('dragging')
 }
 up(e){
  if(!this.contacts.has(e.pointerId))return;
  const tap=!this.moved;
  this.cancel(e);
  if(!tap)return;
  const i=this.near(this.xy(e),e.pointerType==='touch'?16:11);
  if(i!==null)this.select(i)
 }
 pan(dx,dy){
  const {lng,lat,z}=this.center,ds=this.unit*z;
  this.travel({lng:lng-dx/(ds*this.xRatio),lat:lat+dy/ds,z},true)
 }
 scale(factor,point,instant=false){
  const {lng,lat,z}=this.camera();
  const next=this.limit({lng,lat,z:z*factor});
  if(point){
   const d=(1/z-1/next.z)/this.unit;
   next.lng+=(point.x-this.width*.5)*d/this.xRatio;
   next.lat-=(point.y-this.height*.5)*d
  }
  this.travel(next,instant)
 }
 zoom(dir,point){
  if(!dir)this.travel(this.home());
  else this.scale(dir>0?1.65:1/1.65,point)
 }
 wheel(e){
  if(!e.deltaY||e.ctrlKey)return;
  e.preventDefault();
  const delta=e.deltaY*(e.deltaMode?18:1);
  this.scale(Math.exp(-Math.min(200,Math.max(-200,delta))*.0025),this.xy(e),true)
 }
 key(e){
  if(e.ctrlKey||e.altKey||e.metaKey)return;
  const dx=({ArrowLeft:1,ArrowRight:-1})[e.key],dy=({ArrowUp:1,ArrowDown:-1})[e.key];
  if(dx||dy)this.pan((dx||0)*this.width*.15,(dy||0)*this.height*.15);
  else if(e.key==='+'||e.key==='=')this.zoom(1);
  else if(e.key==='-')this.zoom(-1);
  else if(e.key==='0'||e.key==='Home')this.zoom(0);
  else return;
  e.preventDefault();e.stopPropagation()
 }
 stop(){this.destination=null}
 travel(end,instant=false){
  const dest=this.limit(end);
  this.stop();this.save();
  if(instant||reduced||!this.painted||
      Object.keys(dest).every(k=>Math.abs(dest[k]-this.center[k])<.0001)){
   this.center=dest
  }else{
   this.departure=this.center;this.destination=dest;
   this.startTime=performance.now()
  }
  this.request()
 }
 request(){
  if(this.gone||this.pending)return;
  this.pending=requestAnimationFrame(now=>{
   this.pending=0;
   if(this.destination){
    const t=Math.max(0,Math.min(1,(now-this.startTime)/490)),f=t*t*(3-2*t);
    const a=this.departure,b=this.destination;
    this.center={lng:a.lng+(b.lng-a.lng)*f,lat:a.lat+(b.lat-a.lat)*f,z:Math.exp(Math.log(a.z)*(1-f)+Math.log(b.z)*f)};
    if(t===1){this.center=b;this.stop()}else this.request()
   }
   if(this.width&&this.height)this.render()
  })
 }
 destroy(){
  this.gone=true;this.scope.abort();
  this.sizeWatch.disconnect();
  cancelAnimationFrame(this.pending);
  this.relief.onload=null;this.contacts.clear();this.markers.clear()
 }

 // Coordinates in this canvas are geographic. Lettering and hit radii are
 // always measured in CSS pixels so they remain legible when zooming.
 landscape(c,w,h,x0,y0,sx,sy){
  const land=c.createLinearGradient(0,0,w*.92,h*.88);
  land.addColorStop(0,'#fbedd2');land.addColorStop(.47,'#f5deb3');land.addColorStop(1,'#ffefcc');
  c.fillStyle=land;c.fillRect(0,0,w,h);
  const geo=this.geo;
  if(geo){
   const [l,b,r,t]=geo.bounds;
   const sea=c.createLinearGradient(0,0,w*.84,h);
   sea.addColorStop(0,'#91b0a1');sea.addColorStop(.62,'#6c9890');sea.addColorStop(1,'#376f71');
   c.save();c.translate(x0,y0);c.scale(sx,sy);
   c.fillStyle=sea;c.fillRect(l,-t,r-l,t-b);
   c.lineJoin=c.lineCap='round';
   for(const [size,colour]of [[14,'#e9d59c32'],[7,'#f9e6b666'],[3,'#f9e3a3c2']]){
    c.strokeStyle=colour;c.lineWidth=size/sy;c.stroke(geo.coast)
   }
   c.fillStyle='#f9eac9';c.fill(geo.coast);
   c.save();c.clip(geo.coast);
   c.fillStyle=land;c.fillRect(l,-t,r-l,t-b);
   if(this.shaded){
    c.globalCompositeOperation='multiply';c.globalAlpha=.63;
    c.drawImage(this.relief,l,-t,r-l,t-b);
    c.globalCompositeOperation='source-over';c.globalAlpha=1
   }
   const ink=this.tiny?.8:1;
   for(let i=2;i>=0;i--){
    if(i===2&&sy<12)continue;
    c.strokeStyle=['#397777bb','#477f7b87','#517f7859'][i];
    c.lineWidth=Math.min(1.7,Math.pow(sy/21,.17))*ink*[1.34,.99,.77][i]/sy;c.stroke(geo.streams[i])
   }
   c.restore();
   c.strokeStyle='#93632caa';c.lineWidth=.95/sy;c.stroke(geo.coast);c.restore()
  }
  const gap=sy>180?1:sy>44?2:sy>15?5:10;
  c.lineWidth=.65;c.strokeStyle='#67431d20';c.beginPath();
  for(let x=x0%(sx*gap);x<w;x+=sx*gap){c.moveTo(x,0);c.lineTo(x,h)}
  for(let y=y0%(sy*gap);y<h;y+=sy*gap){c.moveTo(0,y);c.lineTo(w,y)}
  c.stroke();
  const light=c.createRadialGradient(0,0,8,0,0,Math.max(185,Math.min(455,w*.43)));
  light.addColorStop(0,'#fff2d5f9');light.addColorStop(.48,'#fff2d598');light.addColorStop(1,'#ffebbb00');
  c.fillStyle=light;c.fillRect(0,0,w,h);
  if(geo){
   // Fade out at the edge of the sheet on especially wide or tall screens.
   const [l,b,r,t]=geo.bounds;
   for(const [x,y,dx,dy]of [[x0+sx*l,0,66,0],[x0+sx*r,0,-66,0],[0,y0-sy*t,0,66],[0,y0-sy*b,0,-66]]){
    if((dx>0&&x<-66)||(dx<0&&x>w+66)||(dy>0&&y<-66)||(dy<0&&y>h+66))continue;
    const fade=c.createLinearGradient(x,y,x+dx,y+dy);
    fade.addColorStop(0,'#f5e4c4');fade.addColorStop(1,'#f5e4c400');
    c.fillStyle=fade;c.fillRect(0,0,w,h)
   }
  }
 }
 render(){
  const {width:w,height:h,ctx:c,center:{lng,lat,z}}=this;
  const sy=this.unit*z,sx=sy*this.xRatio,x0=w*.5-lng*sx,y0=h*.5+lat*sy+this.offset*Math.max(0,Math.min(1,2-z));
  c.setTransform(this.dpr,0,0,this.dpr,0,0);
  this.landscape(c,w,h,x0,y0,sx,sy);
  const spots=[];
  for(const hub of this.rows){
   const x=x0+hub.lng*sx,y=y0-hub.lat*sy;
   if(x<0||x>w||y<0||y>h||this.keepOut.some(([l,t,r,b])=>x>l-2&&x<r+2&&y>t-2&&y<b+2))continue;
   const selected=hub.name===this.selected,hot=hub.index===this.over;
   const size=Math.min(this.tiny?4.2:6.4,(this.tiny?1.8:2.3)+Math.log2(hub.entries.length)*.8);
   spots.push({x,y,h:hub,selected,hot,r:selected?8:hot?7:size})
  }
  spots.sort((a,b)=>b.selected-a.selected||b.hot-a.hot||
   Number(b.h.name==='轮台'||b.h.name==='玉门关')-Number(a.h.name==='轮台'||a.h.name==='玉门关'));
  const keep=[];
  for(const point of spots){
   if(!point.hot&&!point.selected&&keep.some(p=>Math.hypot(p.x-point.x,p.y-point.y)<p.r+point.r+1.4))continue;
   keep.push(point)
  }
  this.visible=keep;
  for(let i=keep.length-1;i>=0;i--)this.dot(c,keep[i]);
  this.letter(keep);this.painted=true
 }
 dot(c,{x,y,h,r,hot,selected}){
  const highlight=selected||hot,strong=h.entries.length>=6||highlight;
  const ring=size=>{c.beginPath();c.arc(x,y,size,0,Math.PI*2)};
  const color=highlight?'#ad2819':strong?'#9b3821':'#305856';
  if(highlight){
   ring(r+9);c.fillStyle='#b9231426';c.fill();
   c.strokeStyle='#ae271a98';c.lineWidth=1.1;c.stroke()
  }
  if(h.approx){
   c.strokeStyle=color;c.lineWidth=1;
   c.setLineDash([2,2]);ring(r+2.6);c.stroke();c.setLineDash([])
  }
  ring(r);c.fillStyle=color;c.fill();
  c.strokeStyle='#fff4d3';c.lineWidth=highlight?2:1;c.stroke();
  if(r>4.8){ring(r*.33);c.fillStyle='#ffde8f';c.fill()}
 }
 letter(keep){
  const {width:w,height:h,fontSize:fs}=this;
  const pad=this.tiny?3:6,declared=[...this.keepOut];
  const fits=(a,b,s=pad)=>a[2]+s<b[0]||a[3]+s<b[1]||a[0]>b[2]+s||a[1]>b[3]+s;
  const anchors=keep.map(p=>[p.x-p.r-1,p.y-p.r-1,p.x+p.r+1,p.y+p.r+1]);
  const limit=Math.min(36,Math.max(7,Math.round(w*h/(fs*fs*(this.tiny?98:154)))));
  const used=new Set();
  for(let j=0;j<keep.length&&used.size<limit;j++){
   const {x,y,h:hub,r,hot,selected}=keep[j];
   const key=hub.index,major=hot||selected,n=hub.name.length;
   const ww=Math.ceil(n*fs*1.06+(this.tiny?10:15)),hh=Math.ceil(fs*(this.tiny?1.67:1.88));
   const g=r+(major?9:5);
   let best=null,loss=Infinity;
   const align=[[x-ww/2,y-g-hh],[x+g,y-hh/2],[x-g-ww,y-hh/2],[x-ww/2,y+g],
    [x+g*.72,y-hh-g*.72],[x+g*.72,y+g*.72],[x-ww-g*.72,y-hh-g*.72],[x-ww-g*.72,y+g*.72]];
   for(let k=0;k<align.length;k++){
    const l=Math.round(align[k][0]),t=Math.round(align[k][1]),rect=[l,t,l+ww,t+hh];
    if(l<3||t<3||l+ww>w-3||t+hh>h-3||declared.some(d=>!fits(d,rect,pad+2)))continue;
    let cost=0;
    for(let m=0;m<anchors.length;m++){
     if(m!==j&&!fits(anchors[m],rect,1))cost+=m<j||m<6?13:1
    }
    if(cost<loss){best=rect;loss=cost}
    if(!cost)break
   }
   if(!best||(!major&&hub.entries.length<7&&loss>3))continue;
   declared.push(best);
   used.add(key);
   let node=this.markers.get(key);
   if(!node){
    node=document.createElement('button');node.dataset.locale=key;
    node.textContent=hub.name;this.markers.set(key,node);this.box.append(node)
   }
   node.setAttribute('aria-label',hub.name+'，'+hub.modern+'，'+hub.entries.length+'条线索');
   node.setAttribute('aria-pressed',String(selected));
   node.classList.toggle('emphasis',hot||hub.entries.length>=6);
   node.style.width=ww+'px';node.style.height=hh+'px';
   node.style.transform='translate('+best[0]+'px,'+best[1]+'px)'
  }
  for(const [key,node]of this.markers){
   if(used.has(key))continue;
   node.remove();this.markers.delete(key)
  }
 }
}
