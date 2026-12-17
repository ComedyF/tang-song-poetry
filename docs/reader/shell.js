'use strict';
const icon=(s,cls='')=>'<svg aria-hidden="true" class="'+cls+'"><use href="#'+s+'"/></svg>';
const all=[...leaves.tang,...leaves.song],indexById=new Map(all.map(a=>[a.id,a])),find=id=>indexById.get(id),esc=v=>String(v).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;');
const n2=n=>String(n).padStart(2,'0');
function readPref(key,fallback){try{return JSON.parse(localStorage.getItem('shijing03.'+key)??'null')??fallback}catch{return fallback}}
function writePref(key,v){try{localStorage.setItem('shijing03.'+key,JSON.stringify(v));return true}catch{return false}}
let toastTimer;
function notifyBrief(s){
 const note=$('#note');clearTimeout(toastTimer);note.textContent=s;note.hidden=false;
 toastTimer=setTimeout(()=>note.hidden=true,2300);
}
let reducedQuery=matchMedia('(prefers-reduced-motion: reduce)'), reduced=readPref('still',reducedQuery.matches),art;
let current='',piece=null,page={tang:0,song:0},reading='',pinned=readPref('keep',[]),recent=readPref('recent',[]),origin=null,drawerFocus=null,passage=0,motion=true;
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
  const back=trackList[key].fallback||'wav';
  for(const ext of back==='mp3'&&navigator.connection?.saveData?[back,'flac']:['flac',back]){
   try{
    const data=await this.load(key,ext);
    delete this.packets[this.uri(key,ext)];
    const buf=await this.ctx.decodeAudioData(data.slice(0));
    if(Math.abs(buf.duration-trackList[key].sec)<.0002&&buf.numberOfChannels===2)return buf;
   }catch(e){/* Older decoders have a second format below. */}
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
  // Reuse the nearest pages without keeping hundreds of decoded stereo buffers in memory.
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
  $$('#playlist .selected,#playlist button[data-score="'+this.key+'"]').forEach(b=>{
   const k=b.dataset.score,act=this.playing&&k===this.key;
   b.classList.toggle('selected',act);
   b.setAttribute('aria-pressed',String(act));
   b.setAttribute('aria-label',(act?'静音':'循环播放')+'《'+trackList[k].title+'》 '+trackList[k].piece+' '+trackList[k].sec+' 秒');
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
  $('#scoreQuery').oninput=e=>drawTunes(e.target.value);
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
   $('#scoreQuery').value='';drawTunes();jumpToTune();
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
function showBook(b){
 cancelOpening();
 if(current||art.speed||piece)return;
 hidePlayer();current=b;document.body.dataset.open=b;renderList();
 $('#diptych').inert=true;$('#scroll').inert=true;
 art.show(b==='tang'?0:1);
 music.play('home');
}
function foldBook(){
 cancelOpening();
 if(!current||art.speed<0)return;
 if(piece){hidePiece(false);if(!current)return}
 $('#scroll').inert=true;art.hide();
}
function goHome(e){
 cancelOpening();
 if(tour.active)return tour.toShelf(e?.currentTarget?.id==='shelf');
 tour.forget();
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
