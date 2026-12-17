'use strict';

const $=(s,r=document)=>r.querySelector(s), $$=(s,r=document)=>Array.from(r.querySelectorAll(s));
const unit=v=>Math.min(1,Math.max(0,v)), mix=(a,b,r)=>a+(b-a)*r, TAU=Math.PI*2;
const smo=v=>(v=unit(v),v*v*(3-2*v)), range=(x,a,b)=>smo((x-a)/(b-a));
const outC=v=>1-(1-unit(v))**3, frac=v=>v-Math.floor(v);
const rnd=i=>frac(Math.sin(i*78.233+.413)*43758.5453);
function area(canvas,w,h,max=1.65){
 const ratio=Math.min(window.devicePixelRatio||1,max);
 canvas.width=Math.round(w*ratio);canvas.height=Math.round(h*ratio);
 const c=canvas.getContext('2d');c.setTransform(canvas.width/w,0,0,canvas.height/h,0,0);return c;
}
function gleam(c,x,y,r,color,alpha,sy=1){
 if(alpha<.002)return;
 c.save();c.translate(x,y);c.scale(1,sy);
 const g=c.createRadialGradient(0,0,0,0,0,r);
 g.addColorStop(0,'rgba('+color+','+unit(alpha)+')');g.addColorStop(.38,'rgba('+color+','+unit(alpha*.46)+')');g.addColorStop(1,'rgba('+color+',0)');
 c.fillStyle=g;c.fillRect(-r,-r,r*2,r*2);c.restore();
}
function line(c,pts,color,w=1){
 c.beginPath();c.lineWidth=w;c.strokeStyle=color;c.moveTo(pts[0],pts[1]);
 for(let i=2;i<pts.length;i+=2)c.lineTo(pts[i],pts[i+1]);c.stroke();
}
function ellipse(c,x,y,rx,ry,shade,width=1,a=0,b=TAU){
 c.beginPath();c.ellipse(x,y,rx,ry,0,a,b);c.lineWidth=width;c.strokeStyle=shade;c.stroke();
}
function gradient(c,x0,y0,x1,y1,pairs){
 const g=c.createLinearGradient(x0,y0,x1,y1);for(let i=0;i<pairs.length;i+=2)g.addColorStop(pairs[i],pairs[i+1]);return g;
}
function trail(list,f){
 f=unit(f)*(list.length-1);const n=Math.min(list.length-2,Math.floor(f)),p=list[Math.max(0,n-1)],a=list[n],b=list[n+1],q=list[Math.min(list.length-1,n+2)],v=f-n;
 return [0,1].map(j=>a[j]+.5*v*((b[j]-p[j])+v*((2*p[j]-5*a[j]+4*b[j]-q[j])+v*(3*(a[j]-b[j])+q[j]-p[j]))));
}
const riverD=[[833,505],[891,515],[924,524],[906,531],[824,540],[762,553],[775,567],[835,584],[885,603],[889,614],[864,629],[814,646],[804,669],[822,694],[831,718]];
const riverM=[[463,948],[512,969],[536,998],[471,1012],[392,1043],[422,1076],[505,1115],[500,1155],[465,1222],[458,1287],[468,1353],[473,1408]];
function flow(c,t,p,l,r){
 const route=p===2?[[623,692],[687,705],[697,720],[650,731],[572,746],[550,762],[582,784],[657,812],[678,842],[648,869],[620,901],[614,934],[620,994]]:p?riverM:riverD;
 c.save();c.globalCompositeOperation='lighter';
 for(let k=0;k<3;k++){
  const f=frac(t/5.1+k*.334),a=Math.sin(f*Math.PI),[x,y]=trail(route,f);
  gleam(c,x,y,19,'255,165,43',a*(.22+.21*Math.max(l,r)));
  for(let j=0;j<16;j++){
   const [u,v]=trail(route,f-j*.0035),size=(1-j/17);
   c.beginPath();c.arc(u+Math.sin(t*1.4+k)*3,v,1.8*size+.25,0,TAU);c.fillStyle='rgba(255,238,172,'+a*size*.86+')';c.fill();
  }
 }
 const [bx,by]=p===2?[585,1185]:p?[421,1595]:[790,875];
 for(let i=0;i<3;i++){
  const u=frac(t/4.3+i/3),rad=7+u*146;
  ellipse(c,bx,by,rad,rad*.115,'rgba(250,191,92,'+Math.sin(Math.PI*u)*.48+')',1.5);
 }
 for(let j=0;j<34;j++){
  const f=frac(t*(.12+.09*rnd(j+45))+rnd(j)),pos=trail(route,rnd(j+73)),a=Math.sin(f*Math.PI),x=pos[0]+(rnd(j+4)-.5)*(133*f+15),y=pos[1]-f*(40+55*rnd(j*31));
  gleam(c,x,y,2+3*rnd(j+45),'255,190,51',a*.55);c.fillStyle='rgba(255,219,121,'+a*.78+')';c.fillRect(x,y,1.55,1.55);
 }
 c.restore();
}
function birds(c,t,x,y,k,alpha){
 c.save();c.translate(x,y);c.scale(k,k);
 c.strokeStyle='rgba(48,33,21,'+alpha+')';c.lineWidth=1.68;c.lineCap='round';c.beginPath();
 const wing=7*Math.cos(t*5.2),roll=1+Math.sin(t*5.2)*.48;
 c.moveTo(-13,wing);c.quadraticCurveTo(-6,wing*.26-3,0,1);
 c.quadraticCurveTo(6,-3+wing*.36,12,wing*.93);c.stroke();
 c.beginPath();c.moveTo(-2,1);c.lineTo(0,1.42);c.lineTo(2.9,-.2*roll);c.stroke();
 c.restore();
}
function petal(c,x,y,k,roll,turn,f){
 c.save();c.translate(x,y);c.rotate(roll);c.scale(k*(.13+.87*Math.abs(Math.cos(turn))),k);c.globalAlpha=f;
 const grad=gradient(c,-5,-7,5,7,[0,'#fff9ed',.44,'#ffc6bd',1,'#b83841']);
 c.fillStyle=grad;c.beginPath();c.moveTo(1,8);c.bezierCurveTo(-8,3,-7,-11,-1,-7);c.bezierCurveTo(6,-12,9,-1,1,8);c.closePath();c.fill();line(c,[1,6,-1,-2],'#ffead9aa',.68);c.restore();
}
function day(c,t,p,l,elapsed){
 const q=p===2,[x,y]=q?[506,393]:p?[359,594]:[694,313],w=q?1254:p?941:1672;
 c.save();c.globalCompositeOperation='screen';
 const a=.55+.45*Math.sin(t*1.6);
 gleam(c,x,y,143+38*l,'255,122,39',.045+.048*a+.32*l);
 gleam(c,x,y+23,111+75*l,'255,224,126',.086+.3*l,.17);
 if(l>.002){
  gleam(c,q?372:p?242:446,q?284:p?382:209,p?360:464,'255,182,72',.155*l,.8);
  const f=frac(elapsed/4.18);c.save();c.translate(x,y);c.rotate(-.2);c.translate(-850+1130*f,0);c.transform(1,0,-.22,1,0,0);
  c.fillStyle=gradient(c,-139,0,123,0,[0,'#ffe9a300',.48,'#ffe9a3',1,'#ffe9a300']);c.globalAlpha=.177*l*Math.sin(f*Math.PI);
  c.fillRect(-139,-253,263,574);c.restore();
  ellipse(c,x,y,68+f*55,68+f*55,'rgba(255,203,116,'+(.39*l*Math.sin(f*Math.PI))+')',1.5,1.7,4.83);
  const [px,py]=q?[281,506]:p?[199,813]:[398,362];
  for(let i=0;i<5;i++)gleam(c,px+(i-2)*19,py+(i-2)*4,23,'255,122,39',l*(.25+.22*Math.sin(t*2+i)));
 }
 const [wx,wy]=q?[355,576]:p?[268,875]:[482,431],h=p?136:88;
 for(let j=0;j<38;j++){
  const u=frac(.5*t+.23*t*rnd(j)+rnd(j+22)),v=10+23*rnd(j+14),off=wx+rnd(j*.23)*22,alpha=Math.sin(u*Math.PI)*(.19+.22*l);
  line(c,[off+v*u,wy+h*u,off+v*(u+.13),wy+h*(u+.13)],'rgba(241,251,255,'+alpha+')',1.4);
 }
 const my=q?697:p?987:515;
 for(let j=0;j<16;j++){
  const f=frac(t*(.045+.05*rnd(80+j))+rnd(j)),z=Math.sin(f*Math.PI);
  gleam(c,wx-66+f*172,Math.sin(7*f+j)*9+my+12*rnd(j),38+rnd(j+3)*35,'255,246,224',z*(.08+.124*l),.48);
 }
 c.restore();
 if(l<.003)return;
 for(let i=0;i<6;i++){
  const f=frac((elapsed+.95-i*.36)/7.1);
  birds(c,t+.63*i,x-186+f*287+(i%2)*14,y+53-f*115+Math.sin(3*f+i*.7)*11,.38+.19*rnd(i+41),l*Math.sin(f*Math.PI)*.95);
 }
 c.save();c.globalCompositeOperation='lighter';
 for(let j=0;j<44;j++){
  let f=frac(t*(.087+rnd(j+19)*.117)+rnd(j+129)),dx=(p?80:136)+rnd(j)*w*.366+f*97,dy=(q?855:p?1254:636)-f*276-63*rnd(j-43),u=Math.sin(f*Math.PI)*l;
  gleam(c,dx,dy,5.4,'255,151,21',.5*u);
  c.fillStyle='rgba(255,218,116,'+u+')';c.beginPath();c.arc(dx,dy,1.36*rnd(j+192)+.42,0,TAU);c.fill();
 }
 c.restore();
}
function night(c,t,p,r,elapsed){
 const q=p===2,[x,y]=q?[734,391]:p?[578,584]:[976,316];
 const lamps=q?[[756,643],[798,621],[971,615],[1031,610],[1079,541],[1107,670],[840,755]]:p?[[610,868],[821,815],[791,903],[884,905],[671,1040],[765,969]]:[[1012,475],[1067,459],[1298,450],[1361,452],[1406,384],[1444,481],[1120,549]];
 c.save();c.globalCompositeOperation='screen';
 gleam(c,x,y,(p?138:102)+47*r,'189,217,255',(.074+.064*(Math.sin(t*1.35)+1)+.3*r));
 if(r>.01)gleam(c,x,y+35,177,'183,213,255',r*.21,.33);
 for(let i=0;i<lamps.length;i++){
  const [lx,ly]=lamps[i],s=.51+.29*Math.cos(t*3.3+i*2)+.2*Math.sin(t*5.8-i*.7),a=r*range(elapsed,i*.064,i*.064+.31);
  gleam(c,lx,ly,19+a*25,'253,127,35',.15+s*.23+.59*a);
  gleam(c,lx,ly,8+a*12,'255,191,79',s*.23+.39*a);
  if(i%2==0)gleam(c,lx,q?735+i*15:p?991+i*15:521+i*9,19,'255,160,47',.04+.19*a,1.9);
 }
 const [dx,dy]=q?[888,673]:p?[693,957]:[1194,496];
 for(let i=0;i<116;i++){
  const f=frac(rnd(i)+t*(.12+.18*rnd(i*3.2))),m=rnd(i+3.1),xx=dx+Math.sin(i*14.2)*m*(p?180:198)+f*22,yy=dy+rnd(i*1.4+44)*(p?214:124),s=Math.sin(Math.PI*f);
  if(xx>dx-75&&xx<dx+53&&yy>dy+42&&yy<dy+72&&p)continue;
  const golden=m>.43;
  line(c,[xx,yy,xx+(4+11*m)*s,yy-.65*s],'rgba('+(golden?'255,180,72,':'222,240,255,')+s*(.23+r*.43)+')',.8+rnd(i+66));
 }
 const [rx,ry]=q?[795,837]:p?[595,1106]:[1033,596];
 for(let i=0;i<3;i++){
  const f=frac(elapsed/3.18+i/3),rad=8+f*111;
  ellipse(c,rx,ry,rad,rad*.125,'rgba(225,242,255,'+.58*r*Math.sin(Math.PI*f)+')',1.32,.13,5.71);
 }
 c.restore();
 if(r<.005)return;
 for(let j=0;j<16;j++){
  const f=frac(elapsed*(.104+.13*rnd(j+19))+rnd(j+81)),z=r*Math.sin(f*Math.PI),k=.39+.54*rnd(j+219);
  const u=(q?1211:p?927:1575)-rnd(j+69)*(p?143:177)-f*(p?171:232)+Math.sin(f*9+j)*28;
  const v=(q?562:p?1004:363)+rnd(j+61)*121+(p?264:221)*f+Math.sin(6*f+j)*13;
  petal(c,u,v,k,-1+Math.sin(7*f+j)*1.12+f*2.46,12*f+j,z);
 }
}

/* Cylindrical silk, wood, and brass end pieces. The moving pattern is sampled on the near half of a cylinder. */
const metal=[0,'#482719',.08,'#895021',.23,'#dfaa5a',.32,'#ffefae',.48,'#ba813a',.63,'#935226',.81,'#e1af58',.94,'#6f3713',1,'#32180d'];
const wood=[0,'#150e0c',.12,'#63301b',.24,'#905132',.33,'#b4784e',.4,'#874421',.69,'#4b2011',.81,'#37150e',.95,'#572618',1,'#240e09'];
const stone=[0,'#111c20',.13,'#304d4a',.29,'#5e8679',.37,'#87a998',.45,'#56776d',.68,'#132d30',.85,'#203f40',.94,'#487065',1,'#10231f'];
function ferrule(c,r,y,s,isBlue){
 c.save();c.translate(0,y);c.scale(1,s);
 function tier(t,len,rr,style){let w=r*rr;c.fillStyle=gradient(c,-w,t,w,t,style);c.beginPath();c.roundRect(-w,t,2*w,len,Math.min(len*.34,r*.21));c.fill();c.fillStyle='rgba(17,13,8,.43)';c.fillRect(-w*.89,t+len-.7,w*1.78,.7)}
 tier(-.8*r,1.92*r,.72,isBlue?stone:wood);
 tier(-.1*r,.27*r,1.06,metal);
 tier(.23*r,.105*r,.82,metal);tier(.5*r,.12*r,.72,metal);
 tier(.94*r,.21*r,.9,metal);tier(1.115*r,.61*r,1.03,isBlue?stone:wood);
 tier(1.52*r,.18*r,1.03,metal);tier(1.66*r,.13*r,.83,metal);
 tier(1.77*r,.12*r,.68,isBlue?stone:wood);
 c.restore();
}
function cylinder(c,x,y,h,r,al,phase,side,isBlue,portrait,angle){
 if(al<=.001||r<1)return;
 c.save();c.translate(x,y+h*.5);c.rotate(angle);c.translate(0,-h*.5);c.globalAlpha=al;
 const w=r*2;
 c.fillStyle='rgba(12,10,6,.55)';c.shadowColor='rgba(12,10,6,.68)';c.shadowOffsetX=side*r*.45;c.shadowOffsetY=r*.86;c.shadowBlur=r*1.44;
 c.fillRect(-r*.95,.01,r*1.9,h);c.shadowColor='transparent';c.shadowBlur=0;c.shadowOffsetX=c.shadowOffsetY=0;
 const jade=isBlue?[0,'#162737',.076,'#2e4656',.24,'#5b7277',.4,'#839294',.57,'#526a72',.8,'#33495a',.93,'#253646',1,'#0e1923']:[0,'#35261e',.08,'#795230',.22,'#ae7845',.35,'#d8af76',.52,'#b18c5c',.74,'#936139',.93,'#674329',1,'#3e2314'];
 c.fillStyle=gradient(c,-r,0,r,0,jade);
 c.fillRect(-r,0,w,h);
 c.save();c.beginPath();c.rect(-r,0,w,h);c.clip();
 const circumference=TAU*r,cell=circumference/5;
 c.lineWidth=Math.max(.46,Math.min(.88,r*.051));c.strokeStyle='rgba(255,229,157,.57)';c.beginPath();
 // A repeating network of lozenges and flower centers seen in perspective.
 for(let i=0;i<5;i++){
  let a=(phase+TAU*i/5)%TAU;if(a>Math.PI)a-=TAU;if(a< -Math.PI)a+=TAU;
  if(Math.abs(a)>2.22)continue;
  const u=val=>Math.sin(Math.max(-Math.PI/2,Math.min(Math.PI/2,a+val)))*r;
  for(let y0=.31*r;y0<h+cell;y0+=cell*1.5){
   c.moveTo(u(0),y0);c.quadraticCurveTo(u(.08),y0+cell*.53,u(.6283),y0+cell*.75);
   c.quadraticCurveTo(u(.08),y0+cell*.97,u(0),y0+cell*1.5);
   c.quadraticCurveTo(u(-.08),y0+cell*.97,u(-.6283),y0+cell*.75);
   c.quadraticCurveTo(u(-.08),y0+cell*.53,u(0),y0);
   if(Math.abs(a)<1.34){
    c.moveTo(u(-.19),y0+.75*cell);c.lineTo(u(0),y0+.53*cell);c.lineTo(u(.19),y0+.75*cell);c.lineTo(u(0),y0+.97*cell);c.closePath();
   }
  }
 }
 c.stroke();
 for(let n=0;n<115;n++){
  const a=rnd(n+35)*TAU+phase;
  if(Math.cos(a)<0)continue;
  const u=r*Math.sin(a);c.fillStyle=n%2?'#ffdf9314':'#2a1c1d13';c.fillRect(u,0,.54,h);
 }
 c.fillStyle=gradient(c,-r,0,r,0,[0,'#08080880',.13,'#2f24122b',.29,'#fffbc54f',.42,'#fff8d131',.62,'#ffffff05',.77,'#160d091d',.9,'#130d0a54',.95,'#ffe7bc1e',1,'#08060462']);
 c.fillRect(-r,0,w,h);c.restore();
 const gold=gradient(c,-r,0,r,0,metal);
 for(const a of [0,1.06*r,h-1.38*r,h-.46*r]){
  c.fillStyle=gold;c.fillRect(-r,a,w,.36*r);c.fillRect(-r,a+.45*r,w,.078*r);
 }
 ferrule(c,r,0,-1,isBlue);ferrule(c,r,h,1,isBlue);c.restore();
}
class PageArt {
 constructor({mutedMotion,done,beat}){
  this.reduced=mutedMotion;this.done=done;this.beat=beat;
  this.halo=$('#aura');this.rods=$('#rollers');this.book=$('#diptych');this.backdrop=$('.backdrop');this.veil=$('#veil');this.roll=$('#scroll');this.paper=$('#folio');this.silk=$('#silk');
  this.door=$$('[data-book]');this.labels=$$('.invitation');
  this.mobile=matchMedia('(max-aspect-ratio: 9/10)');this.wanted=-1;this.current=[0,0];this.seen=[0,0];this.which=-1;this.progress=0;this.speed=0;this.before=0;this.painted=-1;this.dirty=true;this.nudge=null;
  this.a=performance.now();this.start=this.a;
  this.door.forEach((btn,n)=>{
    btn.addEventListener('pointerenter',e=>{if(e.pointerType!='touch'&&!this.speed&&this.progress===0)this.hover(n)});
    btn.addEventListener('pointerleave',()=>{if(this.wanted===n&&!this.speed)this.hover(-1)});
    btn.addEventListener('pointerdown',e=>{if(!this.speed&&this.progress===0){this.hover(n);this.nudge={x:e.clientX,y:e.clientY,t:performance.now()}}});
    btn.addEventListener('pointercancel',()=>{if(!this.speed)this.hover(-1)});
    btn.addEventListener('focus',()=>{if(btn.matches(':focus-visible')&&this.progress===0)this.hover(n)});
    btn.addEventListener('blur',()=>{if(!this.speed&&this.wanted===n)this.hover(-1)});
  });
  this.resize();window.addEventListener('resize',()=>this.resize());window.addEventListener('blur',()=>{if(!this.speed)this.hover(-1)});
  new ResizeObserver(()=>this.resize()).observe($('#stage'));
  requestAnimationFrame(x=>this.draw(x));
 }
 resize(){
  let rect=$('#stage').getBoundingClientRect();this.W=rect.width;this.H=rect.height;this.port=this.mobile.matches;
  // Match picture's first applicable source. The titles, cranes and ribbon
  // are part of the painting. Only the narrow paper margins may be cropped.
  const [portrait,square]=$$('source',this.book);
  this.phone=matchMedia(portrait.media).matches;
  this.square=!this.phone&&matchMedia(square.media).matches;
  const w=this.W,h=this.H;
  [this.WA,this.HA]=this.phone?[941,1672]:this.square?[1254,1254]:[1672,941];
  const scale=Math.min(w/this.WA,h*(this.phone||this.square?1.032:1.068)/this.HA);
  const bw=this.WA*scale,bh=this.HA*scale;
  this.book.style.width=bw+'px';this.book.style.height=bh+'px';
  this.book.dataset.fit=bw<w-.1?'sides':bh<h-.1?'paper':'flush';
  this.backdrop.classList.toggle('sides',this.book.dataset.fit==='sides');
  this.rect=this.book.getBoundingClientRect();
  this.c=area(this.halo,bw,bh,1.55);this.c.scale(scale,scale);
  this.rod=area(this.rods,w,h,2);
  this.pad=this.port?Math.max(13,w*.041):Math.max(w*.047,(w-1.88*h)/2);
  this.radius=this.port?Math.min(11,Math.max(6.1,w*.0165)):Math.max(6.4,Math.min(w*.0126,h*.0227,28));
  this.top=this.port?Math.max(this.radius*2.91,h*.047):Math.max(this.radius*2.93,h*.07,(h-w*.64)*.5);
  this.FW=w-this.pad*2;this.FH=h-this.top*2;
  this.paper.style.inset=this.top+'px '+this.pad+'px';
  // The landscape and its water, light and petal effects share one scale.
  // Extra scroll width is taken up by paper to the right of the picture.
  const plate=this.FH/941,plateWidth=1672*plate;
  this.paper.style.setProperty('--plate-width',plateWidth+'px');
  if(!this.port){
   this.life=area($('#rivulet'),plateWidth*.44,this.FH,1.35);this.life.scale(plate,plate);
  }
  this.dirty=true;this.painted=-1;this.lastBook=-1;this.lastTide=-1;
  if(this.progress>0||this.speed)this.scroll(this.progress,0);
 }
 hover(n){
  if(this.wanted===n)return;
  this.wanted=n;
  if(n>=0)this.seen[n]=performance.now();
  this.dirty=true;
 }
 show(side){
  this.which=side;this.hover(side);this.speed=1;this.time=performance.now();this.before=this.progress;
  this.veil.hidden=this.roll.hidden=false;this.parts=[$('.inscription'),$('.sectionhead'),$('.fillet'),...$$('.entry'),$('.pager')];
  this.animReady=false;this.lastTide=-1;this.dirty=true;this.scroll(this.progress,0);
 }
 hide(){
  if(this.which<0)return;
  this.time=performance.now();this.before=this.progress;this.speed=-1;this.dirty=true;
 }
 // History can restore a finished scroll without replaying the opening animation.
 place(side){
  this.hover(-1);this.current=[0,0];this.nudge=null;
  this.progress=side<0?0:1;
  if(side>=0)this.show(side);
  this.which=side;this.speed=0;
  this.roll.hidden=this.veil.hidden=side<0;
  this.backdrop.style.filter=this.book.style.filter=this.book.style.opacity='';
  this.roll.style.pointerEvents='';
  if(side>=0)this.scroll(1,0);
  this.repaint()
 }
 repaint(){this.dirty=true;this.painted=-1;this.lastBook=-1}
 draw(stamp){
  requestAnimationFrame(x=>this.draw(x));
  const dt=Math.min(.085,Math.max(0,(stamp-this.a)*.001));this.a=stamp;
  const quiet=this.reduced(),t=quiet?0:(stamp-this.start)*.001;
  this.beat(stamp);
  if(!$('#reader').hidden||document.body.dataset.browse&&!this.speed)return;
  let changed=false;
  for(let n=0;n<2;n++){
   const v=this.current[n],target=(this.wanted===n?1:0),next=quiet?target:mix(v,target,1-Math.exp(-(target?8.1:6.6)*dt));
   this.current[n]=Math.abs(next-target)<.001?target:next;if(this.current[n]!==v)changed=true;
  }
  const moving=this.speed!==0;
  const old=this.progress;
  if(moving){
   let dur=this.speed>0?1810:1100;
   this.progress=quiet?(this.speed>0?1:0):unit(this.before+(stamp-this.time)*this.speed/dur);
  }
  const p=this.progress;
  if(p<.55&&(this.dirty||changed||(!quiet&&(stamp-this.lastBook>(this.wanted<0?31:12)||this.lastBook<=0)))){
   this.paintBook(t,quiet,stamp);this.lastBook=stamp;
  }
  if(this.which>=0&&(moving||this.dirty||Math.abs(old-p)>.0001))this.scroll(p,t);
  if(!this.port&&this.which>=0&&(this.dirty||(!quiet&&stamp-this.lastTide>=39)||this.lastTide<0)){
   this.life.clearRect(0,0,770,955);
   if(!quiet)inkWaves(this.life,t,this.which===1);
   this.lastTide=stamp;
  }
  this.dirty=false;
  if(this.speed>0&&p>=1){
   this.speed=0;this.roll.style.pointerEvents='';this.done(true);
  }else if(this.speed<0&&p<=0){
   this.speed=0;this.which=-1;this.hover(-1);this.roll.hidden=this.veil.hidden=true;
   this.backdrop.style.filter=this.book.style.filter='';this.book.style.opacity='';this.done(false);
  }
 }
 paintBook(t,quiet,stamp){
  const c=this.c,p=this.square?2:this.phone,w=this.WA,h=this.HA;
  c.clearRect(0,0,w,h);
  const l=this.current[0],r=this.current[1];
  // Feather the inactive leaf's shade before the binding and the outer paper.
  const ry=h*(this.phone?.45:.425),rx=w*.255;
  gleam(c,w*.255,ry,rx,'20,13,10',r*.39,ry/rx);
  gleam(c,w*.745,ry,rx,'9,18,28',l*.38,ry/rx);
  const elapsed=i=>quiet?1.4:Math.max(0,(stamp-this.seen[i])/1000);
  if(!quiet||l+r>0){
   day(c,t,p,l,elapsed(0));night(c,t,p,r,elapsed(1));flow(c,t,p,l,r);
   if(!quiet){if(l>.02)illuminate(c,p,false,l,elapsed(0));if(r>.02)illuminate(c,p,true,r,elapsed(1));}
  }
  this.labels.forEach((label,i)=>{
   const v=this.current[i];label.style.opacity=unit((v-.1)/.83);label.style.transform='translate(-50%,calc(-50% + '+(1-v)*(quiet?0:9)+'px))';
  });
  if(this.nudge&&!quiet){
   const u=(stamp-this.nudge.t)/740;
   if(u>1)this.nudge=null;
   else if(u>0){
    const x=(this.nudge.x-this.rect.left)/this.rect.width*w,y=(this.nudge.y-this.rect.top)/this.rect.height*h;
    gleam(c,x,y,128,'255,223,154',.41*(1-u));
    for(let i=0;i<2;i++){const m=outC(u*.94)*(i?92:147)+6;ellipse(c,x,y,m,m,'rgba(255,236,180,'+((1-u)*.86)+')',1.66)}
   }
  }
 }

 scroll(p,t){
  const c=this.rod,W=this.W,H=this.H,w=this.FW,h=this.FH,mp=this.port,S=this.which===1;
  const shade=range(p,0,.48),bg=range(p,.042,.60);
  this.veil.style.opacity=shade;this.backdrop.style.filter=this.book.style.filter=(bg>.005?'blur('+(bg*(mp?5:9.5)).toFixed(2)+'px) saturate('+(1-.24*bg)+')':'');
  const pivot=W*.5+this.rect.width*(S?.194:-.197);
  const x0=mix(pivot,W*.5,range(p,.142,.808));
  const y0=H*(.48+.02*range(p,.15,.715));
  const rise=range(p,.042,.324),al=range(p,.042,.206);
  const opening=range(p,.173,.897);
  const lift=Math.sin(Math.PI*range(p,.08,.883));
  const rad=this.radius*(1+.35*(1-opening))*(.41+.59*rise);
  const unroll=1-(1-opening)**1.35;
  const l0=x0-(w*.5*unroll+rad*(1-unroll)),r0=x0+(w*.5*unroll+rad*(1-unroll));
  const lt=Math.max(0,l0-this.pad),rt=Math.max(0,W-r0-this.pad);
  const bh=h*(.18+.82*rise),top=y0-bh*.5;
  c.clearRect(0,0,W,H);
  this.paper.style.clipPath='inset('+Math.max(0,top-this.top)+'px '+rt+'px '+Math.max(0,H-top-bh-this.top)+'px '+lt+'px)';
  this.paper.style.visibility=(p<.178?'hidden':'visible');
  this.paper.style.opacity=Math.min(1,range(p,.172,.292)+.18);
  if(al>.001){
   const foldSize=rad*1.54;
   this.silk.style.background='linear-gradient(90deg,rgba(47,29,7,.57) '+lt+'px,rgba(96,61,18,.2) '+(lt+foldSize)+'px,transparent '+(lt+foldSize*2.3)+'px),linear-gradient(-90deg,rgba(47,29,7,.57) '+rt+'px,rgba(96,61,18,.20) '+(rt+foldSize)+'px,transparent '+(rt+foldSize*2.3)+'px)';
   const drop=rad*(1.7+.72*lift);
   c.save();c.globalAlpha=al;
   c.fillStyle=gradient(c,0,top+bh,0,top+bh+drop*1.42,[0,'#120e0aba',.32,'#0b0b0b70',1,'#1c191300']);
   c.fillRect(l0,top+bh-.2,r0-l0,drop*1.42);
   c.fillStyle=gradient(c,0,top-drop*.69,0,top,[0,'#24170800',1,'#100c082f']);c.fillRect(l0,top-drop*.69,r0-l0,drop*.69);
   c.restore();
   const phase=((w/2)*unroll/Math.max(1,this.radius))*.65;
   for(const side of [-1,1]){
    const xx=side===-1?l0:r0;
    const tilt=Math.sin(Math.PI*range(p,0,.293))*.13*(S?-1:1);
    cylinder(c,xx,top,bh,rad,al,phase*side,side,S,mp,tilt);
    if(lift>.017){
     const sx=xx-side*rad*1.36;
     c.save();c.globalCompositeOperation='screen';
     gleam(c,sx,top+bh/2,rad*2.22,S?'202,224,255':'255,198,99',.28*lift,bh/(rad*3.24));
     gleam(c,sx,top+bh*(side>0?.31:.70),rad*3.84,S?'194,222,255':'255,220,138',.38*lift,1.88);
     c.restore();
    }
   }
   if(lift>.002) {
    c.save();c.globalCompositeOperation='lighter';
    for(let j=0;j<(mp?36:85);j++){
     const side=j%2?1:-1,a=rnd(j+866),b=rnd(j-9);
     const x=(side>0?r0:l0)-side*(2+a*rad*6.9)+side*lift*rad*Math.cos(j+TAU*p)*4;
     const y=top+bh*b+lift*rad*2.1*Math.sin(j+TAU*p*2);
     const s=lift*(.25+.75*Math.sin(8*p+j)**2);
     gleam(c,x,y,.6+rad*.27,S?'182,215,255':'255,185,47',.76*s);
     c.fillStyle='rgba(255,231,175,'+(.78*s)+')';c.fillRect(x,y,1.45,1.45);
    }
    c.restore();
   }
  }
  if(this.parts)for(let i=0;i<this.parts.length;i++){
   const el=this.parts[i],q=i===0?(S?.439:.32):i===1?.47:i===2?.51:.531+(i-3)*.044;
   const v=range(p,q,q+.192);
   el.style.opacity=v===1?'':v.toFixed(3);
   el.style.transform=v===1?'':'translateY('+(1-v)*10+'px)';
   el.style.filter=v===1?'':'blur('+((1-v)*2.6)+'px)';
  }
 }
}


const lightPath=[
 [[[833,714],[812,679],[760,654],[687,645],[613,647],[503,626],[390,635],[258,647],[153,649],[76,637],[59,627]],
 [[834,714],[865,680],[911,664],[987,654],[1127,650],[1258,662],[1397,659],[1536,651],[1612,634]]],
 [[[472,1413],[449,1365],[414,1322],[347,1295],[265,1283],[141,1299],[69,1297],[31,1279]],
 [[474,1410],[502,1356],[552,1319],[614,1297],[721,1284],[831,1290],[883,1289],[911,1276]]],
 [[[618,996],[586,946],[536,916],[451,895],[369,901],[241,918],[149,913],[38,885]],
 [[621,996],[662,932],[719,913],[845,909],[977,922],[1110,911],[1218,873]]]
];
function illuminate(c,p,night,v,t){
 const pts=lightPath[p===2?2:p?1:0][night?1:0];
 const phase=frac((t+.07)/5.22),u=1-(1-unit(phase*2.55))**2,amp=v*(1-range(phase,.28,.51));
 if(amp<=.001)return;
 c.save();c.globalCompositeOperation='lighter';c.lineCap='round';
 const clr=night?'155,205,255':'255,184,57',glow=night?'206,229,255':'255,190,91';
 let a=trail(pts,0);
 for(let i=1;i<=78;i++){
  const m=i/78,b=trail(pts,u*m),brightness=amp*(.08+.92*m*m);
  line(c,[...a,...b],'rgba('+glow+','+.13*brightness+')',6.3);
  line(c,[...a,...b],'rgba('+clr+','+.68*brightness+')',1.9);
  a=b;
 }
 const [gx,gy]=a;
 gleam(c,gx,gy,42,glow,.59*amp,.56);gleam(c,gx,gy,7,clr,amp);gleam(c,gx,gy,64,glow,.37*amp,.031);
 for(let i=0;i<22;i++){
  const f=frac(t*1.55+rnd(i*72.4)),pos=trail(pts,Math.max(0,u-.24*f));
  const xx=pos[0]+(rnd(i+6)-.5)*42*f,yy=pos[1]-(8+85*rnd(i+21))*f;
  gleam(c,xx,yy,3.97,glow,Math.sin(Math.PI*f)*amp*.8);
 }
 c.restore();
}
function inkWaves(c,t,song){
 c.save();c.globalCompositeOperation='screen';const breathe=.5+.5*Math.sin(t*1.45);
 if(song){
  gleam(c,292,279,127,'165,204,255',.11+.1*breathe);
  for(const [i,[x,y]] of [[153,577],[206,590],[314,544],[443,578],[350,729],[298,735],[114,586]].entries()){
   const a=Math.sin(t*2.3+3*i)*.086+.23;
   gleam(c,x,y,25,'255,153,72',a);gleam(c,x,681+9*i,15,'255,146,47',a*.45,1.65);
  }
  for(let i=0;i<97;i++){
   const f=frac(.162*t+rnd(i+.34)),x=rnd(i+5)*398+128+16*f,y=634+rnd(i+6.8)*204;
   if(y>=680&&y<=758&&x<444)continue;
   const alpha=Math.sin(Math.PI*f)*.29;
   line(c,[x,y,x+9+8*Math.cos(i),y-.5],'rgba(255,214,150,'+alpha+')',.87);
  }
  for(let i=0;i<2;i++){
   const f=frac(t/4+i*.5),d=f*62+1;ellipse(c,406,770,d,d*.118,'rgba(255,236,198,'+Math.sin(Math.PI*f)*.46+')',1.36,.31,5.5);
  }
  c.restore();
  for(let i=0;i<6;i++){
   const f=frac(t*(.061+.037*rnd(i))+rnd(i+13.2));
   petal(c,79+rnd(i)*182+f*175+Math.sin(9*f)*23,622+f*265, .42+.29*rnd(i*94),7*f+.5*Math.sin(i),9*f+i,Math.sin(f*Math.PI)*.89);
  }
 }else{
  gleam(c,338,341,135,'255,150,65',.09+.18*breathe);
  for(let i=0;i<22;i++){
   const f=frac(t*(.043+.014*rnd(i+11))+rnd(i+53)),x=94+f*506,y=440+rnd(i)*172+Math.sin(f*6.28)*14;
   gleam(c,x,y,102,'255,252,227',Math.sin(Math.PI*f)*.125,.24);
  }
  for(let i=0;i<28;i++){
   const f=frac(t*.6+rnd(i)),x=269+f*39+rnd(i+42)*21,y=440+f*121;
   line(c,[x,y,x+3,y+12],'rgba(226,238,234,'+Math.sin(f*Math.PI)*.17+')',1.47);
  }
  for(let i=0;i<18;i++){
   const f=frac(t*.077+rnd(i-32));gleam(c,rnd(i)*352+69+f*140,861-f*227-rnd(i+51)*76,4,'255,190,100',Math.sin(f*Math.PI)*.62);
  }
  c.restore();
 }
}
