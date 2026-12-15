'use strict';
const icon=(s,cls='')=>'<svg aria-hidden="true" class="'+cls+'"><use href="#'+s+'"/></svg>';
const find=id=>all.find(a=>a.id===id),all=[...leaves.tang,...leaves.song],esc=v=>String(v).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;');
const n2=n=>String(n).padStart(2,'0');
function readPref(key,fallback){try{return JSON.parse(localStorage.getItem('shijing03.'+key)??'null')??fallback}catch{return fallback}}
function writePref(key,v){try{localStorage.setItem('shijing03.'+key,JSON.stringify(v));return true}catch{return false}}
let toastTimer;
function notifyBrief(s){
 const note=$('#note');clearTimeout(toastTimer);note.textContent=s;note.hidden=false;
 toastTimer=setTimeout(()=>note.hidden=true,2300);
}
let reducedQuery=matchMedia('(prefers-reduced-motion: reduce)'), reduced=readPref('still',reducedQuery.matches),art;
let current='',piece=null,page=readPref('catalog',{tang:0,song:0}),reading='',pinned=readPref('keep',[]),recent=readPref('recent',[]),origin=null,drawerFocus=null,passage=0,motion=true;
const trackList={
 home:{title:'开卷',piece:'双书与目录',sec:12},
 snow:{title:'寒汀',piece:'江雪',id:'t21',sec:16},
 spring:{title:'花信',piece:'春晓',id:'t9',sec:14},
 moon:{title:'共月',piece:'水调歌头',id:'s63',sec:18},
 ...suite
};
// Movie-backed poems keep their original film identifiers. Other works use their catalogue id.
const songOf=a=>a.score||a.id;
const music={
 hardOff:readPref('silent',false),playing:false,ctx:null,master:null,key:'home',node:null,token:0,decoded:{},started:0,offset:0,level:readPref('gain',72),
 uri(key,ext='flac'){return 'sound/'+key+'.'+ext},
 packets:{},
 load(key,ext='flac'){
  const u=this.uri(key,ext);
  if(!this.packets[u]){
   this.packets[u]=fetch(u,{cache:'default'}).then(r=>{if(!r.ok)throw new Error('audio');return r.arrayBuffer()}).catch(e=>{delete this.packets[u];throw e});
  }
  return this.packets[u];
 },
 async getAudio(key){
  for(const ext of ['flac','wav']){
   try{
    const data=await this.load(key,ext);
    delete this.packets[this.uri(key,ext)];
    const buf=await this.ctx.decodeAudioData(data.slice(0));
    if(Math.abs(buf.duration-trackList[key].sec)<.0002&&buf.numberOfChannels===2)return buf;
   }catch(e){if(ext==='wav')throw e}
  }
  throw new Error('Invalid score');
 },
 init(){
  if(!this.ctx){
   const AC=window.AudioContext||window.webkitAudioContext;
   try{this.ctx=new AC({latencyHint:'playback',sampleRate:48000})}catch{this.ctx=new AC()}
   this.master=this.ctx.createGain();
   this.scope=this.ctx.createAnalyser();
   this.scope.fftSize=2048;this.scope.smoothingTimeConstant=.73;
   this.scope.minDecibels=-72;this.scope.maxDecibels=-20;
   this.levels=new Uint8Array(this.scope.frequencyBinCount);
   this.master.connect(this.scope);
   this.master.gain.value=(this.level/100)**1.4;this.master.connect(this.ctx.destination);
  }
  if(this.ctx.state!=='running')this.ctx.resume().catch(()=>{});
 },
 seconds(){
  if(!this.ctx||!this.node)return this.offset%trackList[this.key].sec;
  return Math.max(0,(this.ctx.currentTime-this.started)+this.offset)%trackList[this.key].sec;
 },
 decode(key){
  // Reuse the nearest pages without keeping fifty decoded stereo buffers in memory.
  const saved=this.decoded[key];
  delete this.decoded[key];
  const pending=saved||this.getAudio(key).catch(e=>{
   if(this.decoded[key]===pending)delete this.decoded[key];
   throw e;
  });
  this.decoded[key]=pending;
  const keys=Object.keys(this.decoded);
  if(keys.length>4)delete this.decoded[keys[0]];
  return pending;
 },
 fade(length=.24){
  const old=this.node;if(!old)return;
  const when=this.ctx.currentTime;const v=old.vol.gain;
  v.cancelScheduledValues(when);v.setValueAtTime(v.value,when);
  v.linearRampToValueAtTime(0,when+length);
  old.src.stop(when+length+.015);this.node=null;
 },
 async play(key=this.key,opt={}){
  if(!trackList[key])return;
  if(opt.manual){this.hardOff=false;writePref('silent',false);if(!this.level)this.volume(68)}
  const retry=key===this.key&&this.playing;
  if(this.hardOff){
   if(key!==this.key){this.offset=0;this.key=key}
   this.show();return;
  }
  let seq=this.token;
  try{
   this.init();if(retry){this.show();return}
   seq=++this.token;
   const changed=this.key!==key;
   if(changed){this.offset=0;this.fade(.40)}
   this.key=key;this.playing=true;this.show();
   const buf=await this.decode(key);if(seq!==this.token||!this.playing)return;
   const ctx=this.ctx,src=ctx.createBufferSource(),vol=ctx.createGain();
   src.buffer=buf;src.loop=true;src.loopStart=0;src.loopEnd=buf.duration;
   src.connect(vol);vol.connect(this.master);
   src.onended=()=>{src.disconnect();vol.disconnect()};
   this.started=ctx.currentTime+.018;
   vol.gain.setValueAtTime(0,this.started);
   vol.gain.linearRampToValueAtTime(1,this.started+(changed?.32:.10));
   const film=$('#film');
   if(piece?.score===key&&film.readyState>=2&&!film.paused)this.offset=film.currentTime%buf.duration;
   src.start(this.started,this.offset);this.node={src,vol};
  }catch(e){if(seq!==this.token)return;this.playing=false;this.show();notifyBrief('配乐暂时无法载入，请再点一次试听。')}
 },
 silence(){
  this.hardOff=true;writePref('silent',true);this.playing=false;this.token++;
  this.offset=this.seconds();this.fade(.15);this.show();
 },
 toggle(){if(this.playing)this.silence();else this.play(this.key,{manual:true})},
 volume(v){
  this.level=Math.max(0,Math.min(100,Number(v)));
  writePref('gain',this.level);$('#gain').value=this.level;$('#levelValue').textContent=this.level+'%';
  if(this.master)this.master.gain.setTargetAtTime((this.level/100)**1.4,this.ctx.currentTime,.04);
 },
 show(){
  const sound=$('#listen');sound.setAttribute('aria-pressed',String(this.playing));
  sound.title=(this.playing?'静音':'开启配乐')+' · '+trackList[this.key].title;
  sound.setAttribute('aria-label',sound.title);
  $('#cue span').textContent=trackList[this.key].title;
  $('#cue').setAttribute('aria-label','配乐曲目 · '+trackList[this.key].title);
  $$('#playlist button[data-score]').forEach(b=>{
   const k=b.dataset.score,act=this.playing&&k===this.key;
   b.classList.toggle('selected',act);
   b.setAttribute('aria-pressed',String(act));
   b.setAttribute('aria-label',(act?'静音':'循环播放')+'《'+trackList[k].title+'》 '+trackList[k].sec+' 秒');
   $('use',b).setAttribute('href','#'+(act?'pause':'play'));
  });
 },
 ticker(stamp){
  if(!this.playing||!this.node||this.previous+32>stamp)return;
  this.previous=stamp;
  const seq=beats[this.key];
  let f;
  if(seq)f=seq[Math.floor(this.seconds()*30)%seq.length];
  else{
   this.scope.getByteFrequencyData(this.levels);
   const bands=[60,135,245,410,715,3200].map(v=>Math.round(v*this.scope.fftSize/this.ctx.sampleRate));
   f=bands.slice(0,-1).map((lo,j)=>{
    let peak=0;
    for(let k=lo;k<bands[j+1];k++)peak=Math.max(peak,this.levels[k]);
    return peak/2.55;
   });
  }
  this.bars.forEach((b,i)=>b.style.transform='scaleY('+(reduced?[.31,.59,.88,.5,.3][i]:(.133+.83*f[i]/100))+')');
 },
 prepare(){
  this.bars=$$('.eq b');this.previous=0;
  $('#playlist').innerHTML=Object.entries(trackList).map(([s,t])=>'<div class="cueLine"><button data-score="'+s+'">'+icon('play')+'<b>'+t.title+'</b><span>'+t.piece+'</span><small>'+t.sec+' 秒</small></button><button data-scene="'+s+'" aria-label="前往'+t.piece+'" title="前往'+t.piece+'">'+icon('arrow')+'</button></div>').join('');
  $('#playlist').addEventListener('click',e=>{
   const b=e.target.closest('button');if(!b)return;
   if(b.hasAttribute('data-score')){
    const k=b.dataset.score;if(this.key===k&&this.playing)this.silence();else this.play(k,{manual:true});
   }else{
    const k=b.dataset.scene;hidePlayer();this.play(k,{manual:true});
    if(k==='home')goHome();else goPiece(trackList[k].id);
   }
  });
  $('#listen').onclick=()=>this.toggle();
  $('#cue').onclick=()=>{if($('#player').hidden){$('#player').hidden=false;$('#cue').setAttribute('aria-expanded','true');art?.hover(-1);
   const row=$('#playlist [data-score="'+this.key+'"]').parentElement,panel=$('#playlist');
   panel.scrollTop=Math.max(0,row.offsetTop-(panel.clientHeight-row.clientHeight)/2);
   $('#player').scrollTop=0;}else hidePlayer()};
  $('#hideCue').onclick=()=>{hidePlayer();$('#cue').focus({preventScroll:true})};
  this.volume(this.level);$('#gain').oninput=e=>this.volume(e.target.value);this.show();
  document.addEventListener('pointerdown',e=>{if(!e.target.closest('#player,#cue,#listen'))hidePlayer()},{capture:true});
  document.addEventListener('visibilitychange',()=>{
   if(!this.ctx||!this.playing)return;
   if(document.hidden)this.ctx.suspend().catch(()=>{});else this.ctx.resume().catch(()=>{});
  });
 }
};
function hidePlayer(){$('#player').hidden=true;$('#cue').setAttribute('aria-expanded','false')}
function bookTitle(b){return b==='tang'?'唐诗三百首':'宋词三百首'}
function renderList(flip=false){
 const T=current==='tang',arr=leaves[current],p=page[current],max=Math.ceil(arr.length/6);
 writePref('catalog',page);$('#scroll').className=current;$('#which').textContent=bookTitle(current);
 $('.compiler span').textContent=(T?'蘅塘退士':'朱祖谋')+' 编';
 $('#chapter').textContent=T?'卷七':'选读';
 $('#genre').textContent=T?'五言绝句':p<2?'卷首诸家':'苏轼词';
 $('#scroll').setAttribute('aria-label',$('#which').textContent+' · '+$('#genre').textContent+'目录');
 const list=$('#entries');list.classList.remove('paging');
 list.innerHTML=arr.slice(6*p,p*6+6).map(a=>
  '<button class="entry" aria-label="'+a.title+'，'+a.author+'，'+a.first+'，有配乐'+'" data-poem="'+a.id+'"><span class="order">'+n2(a.n)+'</span><b>'+a.title+(a.score?icon('music'):'')+'</b><span class="first">'+a.first+'</span><span class="author">'+a.author+'</span>'+icon('arrow')+'</button>').join('');
 if(flip&&!reduced){void list.offsetWidth;list.classList.add('paging')}
 $('#featured').innerHTML=icon('music')+(T?'<button data-poem="t9">春晓</button><i></i><button data-poem="t21">江雪</button>':'<button data-poem="s63">水调歌头</button>');
 $('#earlier').disabled=p===0;$('#later').disabled=p===max-1;
 $('#number').innerHTML=n2(p+1)+'<i>/</i>'+n2(max);
 $('#number').setAttribute('aria-label','选读第 '+(p+1)+' 页，共 '+max+' 页');
}
function flipPage(dir){
 if(!current||art.speed||piece)return;
 const p=page[current]+dir;
 if(p<0||p>=Math.ceil(leaves[current].length/6))return;
 page[current]=p;renderList(true);
}
function showBook(b){
 if(current||art.speed||piece)return;
 hidePlayer();current=b;document.body.dataset.open=b;renderList();
 $('#diptych').inert=true;$('#scroll').inert=true;
 art.show(b==='tang'?0:1);
 music.play('home');
}
function foldBook(){
 if(!current||art.speed<0)return;
 if(piece){hidePiece(false);if(!current)return}
 $('#scroll').inert=true;art.hide();
}
function goHome(){
 hidePlayer();hideDrawer(false);
 if(piece)hidePiece(false);
 if(current)foldBook();else if(music.playing)music.play('home');
}
function rollComplete(isOpen){
 if(isOpen){
  $('#scroll').inert=false;
  if(!piece&&$('#drawer').hidden&&$('#player').hidden)$('#closebook').focus({preventScroll:true});
 }else{
  const b=current;current='';delete document.body.dataset.open;$('#diptych').inert=false;
  if(!piece&&$('#drawer').hidden&&$('#player').hidden&&b)$('[data-book="'+b+'"]').focus({preventScroll:true});
 }
}
function playFilm(allow){
 const vid=$('#film');
 if(!allow||!piece?.score||!motion){vid.pause();return}
 const ok=vid.play();if(ok)ok.catch(()=>{if(piece?.score&&vid.paused&&vid.error)updateMotion(false)});
}
function updateMotion(allow){
 motion=allow;document.body.classList.toggle('motion-paused',!allow);const m=$('#moving');
 m.innerHTML=icon(allow?'pause':'play');m.setAttribute('aria-label',allow?'暂停画面':'播放画面');m.title=m.getAttribute('aria-label');
 playFilm(allow);
}
function updateMark(){
 const kept=pinned.includes(piece.id);$('#keep').setAttribute('aria-pressed',String(kept));$('#keep').setAttribute('aria-label',kept?'取消收藏':'收藏本篇');$('#keep').title=kept?'取消收藏':'收藏本篇';
}
function nextLeaf(dir){
 if(!piece)return;const arr=leaves[piece.book],i=arr.indexOf(piece);if(arr[i+dir])goPiece(arr[i+dir].id);
}
function linkTo(a){return '<button class="pick" data-poem="'+a.id+'"><b>'+a.title+(a.book==='song'?' · '+a.first:'')+'</b><span>'+a.author+'</span>'+icon('arrow')+'</button>'}
function lookup(text){
 const v=text.replace(/[\s，。？！、“”《》·,.?！!]/g,'').toLowerCase();
 const choices=v?all.filter(a=>[a.title,a.author,a.first,a.alias,a.poem,a.proem,a.author==='苏轼'?'苏东坡':''].join('').replace(/[\s，。？！、“”《》·,.?！!]/g,'').includes(v)):['t21','t9','s63'].map(find);
 $('#results').innerHTML=(v?'<h3>节选中找到 '+choices.length+' 篇</h3>':'<h3>配乐选读</h3>')+(choices.map(linkTo).join('')||'<p>试试别的作者或诗句。</p>');
}
