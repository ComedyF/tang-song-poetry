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
  if(opt.manual){recital.pause();recital.held=null;this.hardOff=false;writePref('silent',false);if(!this.level)this.volume(68)}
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

// Each reading already contains this poem's score. Pause the loop without
// changing the reader's saved music setting, even if decoding is still pending.
// Only completed readings have a button. No request is needed to discover availability.
const voicedPoems=new Set((
 't1001 t1002 t1004 t1005 t1006 t1009 t1012 t1015 t1016 t1018 t1021 t1022 t1026 t1027 ' +
 't1028 t1030 t1033 t1035 t1036 t1037 t1039 t1040 t1041 t1042 t1044 t1047 t1050 t1060 ' +
 't1065 t1070 t1076 t1084 t1085 t1087 t1089 t1090 t1091 t1092 t1093 t1094 t1095 t1096 ' +
 't1097 t1098 t1099 t1101 t1102 t1103 t1104 t1107 t1109 t1110 t1111 t1112 t1113 t1114 ' +
 't1115 t1116 t1117 t1118 t1119 t1120 t1121 t1122 t1123 t1124 t1125 t1126 t1127 t1128 ' +
 't1129 t1130 t1131 t1132 t1134 t1135 t1136 t1137 t1138 t1139 t1140 t1141 t1142 t1143 ' +
 't1146 t1147 t1148 t1149 t1150 t1151 t1152 t1153 t1154 t1155 t1156 t1157 t1158 t1159 ' +
 't1160 t1161 t1162 t1163 t1164 t1165 t1166 t1167 t1168 t1169 t1170 t1171 t1172 t1174 ' +
 't1175 t1176 t1177 t1178 t1179 t1183 t1185 t1186 t1187 t1188 t1189 t1190 t1191 t1192 ' +
 't1194 t1196 t1197 t1198 t1199 t1200 t1201 t1202 t1204 t1205 t1206 t1207 t1209 t1211 ' +
 't1213 t1216 t1 t2 t3 t4 t5 t6 t7 t8 t9 t10 t11 t12 ' +
 't13 t14 t15 t16 t17 t18 t19 t20 t21 t22 t23 t24 t25 t26 ' +
 't27 t28 t29 t1246 t1247 t1248 t1249 t1250 t1251 t1252 t1253 t1254 t1255 t1256 ' +
 't1257 t1258 t1259 t1260 t1261 t1263 t1264 t1265 t1266 t1267 t1268 t1269 t1270 t1271 ' +
 't1272 t1273 t1274 t1275 t1276 t1277 t1278 t1279 t1280 t1281 t1282 t1283 t1285 t1286 ' +
 't1287 t1288 t1289 t1290 t1291 t1292 t1293 t1294 t1295 t1296 t1297 t1298 t1299 t1300 ' +
 't1301 t1302 t1303 t1304 t1305 t1306 t1307 t1308 t1309 t1311 t1312 t1313 s2 s1003 ' +
 's3 s5 s6 s7 s9 s10 s1012 s11 s12 s1015 s1016 s1017 s1018 s1019 ' +
 's1020 s1023 s1024 s1025 s1026 s1028 s1029 s1030 s1031 s1032 s1033 s1034 s1035 s1036 ' +
 's1040 s1044 s1047 s1048 s1051 s1052 s1054 s1056 s1057 s1058 s1059 s1060 s1061 s1062 ' +
 's1063 s1064 s1065 s1067 s1068 s1069 s1070 s63 s67 s68 s69 s70 s1082 s1084 ' +
 's1090 s1094 s1096 s1097 s1098 s1101 s1102 s1105 s1106 s1107 s1108 s1113 s1117 s1122 ' +
 's1124 s1125 s1126 s1129 s1135 s1136 s1137 s1138 s1139 s1141 s1142 s1143 s1145 s1152 ' +
 's1153 s1156 s1157 s1160 s1161 s1163 s1164 s1170 s1173 s1176 s1180 s1184 s1185 s1188 ' +
 's1190 s1191 s1197 s1199 s1200 s1201 s1202 s1203 s1204 s1208 s1210 s1211 s1215 s1217 ' +
 's1218 s1219 s1220 s1228 s1230 s1231 s1233 s1236 s1239 s1241 s1246 s1247 s1248 s1255 ' +
 's1256 s1262 s1263 s1265 s1268 s1281 s1288 s1289 s1294 s1296 s1297 s1300'
).split(' '));
const recital={
 audio:null,held:null,active:false,attempt:0,
 show(state){
  const button=$('#recite');
  const [label,iconName,description]={
   ready:['朗诵','voiceWave','播放本篇 AI 朗诵'],
   loading:['载入','voiceWave','正在载入朗诵，点击暂停'],
   playing:['暂停','pause','暂停朗诵'],
   paused:['继续','play','继续朗诵']
  }[state];
  button.dataset.state=state;
  if(state==='ready')button.style.removeProperty('--heard');
  button.title=description;
  button.setAttribute('aria-label',description);
  $('use',button).setAttribute('href','#'+iconName);
  $('span',button).textContent=label;
 },
 hold(){
  if(!music.playing)return;
  this.held=music.key;
  music.offset=music.seconds();
  music.playing=false;music.token++;
  music.fade(.055);music.show()
 },
 restore(){
  const k=this.held;this.held=null;
  if(k&&piece&&!music.hardOff&&!music.playing&&k===music.key)music.play(k)
 },
 clear(){
  const audio=this.audio,wasOn=!!this.held;
  this.audio=null;this.active=false;this.held=null;this.attempt++;
  if(audio){
   audio.pause();audio.removeAttribute('src');audio.load();
   this.show('ready')
  }
  return wasOn
 },
 pause(){
  if(!this.active)return;
  this.attempt++;this.active=false;
  this.audio.pause();this.show('paused')
 },
 make(){
  const audio=new Audio();
  const current=()=>this.audio===audio;
  audio.preload='none';
  audio.onplaying=()=>{if(current()&&this.active&&!audio.paused)this.show('playing')};
  audio.onwaiting=()=>{if(current()&&this.active&&!audio.paused)this.show('loading')};
  let lastTime=0;
  audio.ontimeupdate=()=>{
   if(!current()||!Number.isFinite(audio.duration)||!audio.duration||audio.ended)return;
   const at=audio.currentTime,button=$('#recite');
   // In WebKit the clock can run before 'playing' after a replay or seek.
   if(this.active&&!audio.paused&&!audio.seeking&&at>lastTime&&button.dataset.state==='loading')this.show('playing');
   button.style.setProperty('--heard',String(at/audio.duration));lastTime=at
  };
  audio.onpause=()=>{if(current()&&audio.paused&&!audio.ended&&this.active)this.pause()};
  audio.onended=()=>{
   if(!current()||!audio.ended)return;
   this.active=false;this.attempt++;this.show('ready');this.restore()
  };
  audio.onerror=()=>this.fail(audio);
  this.audio=audio;
  audio.src='recitations/'+piece.id+'.mp3';
  return audio
 },
 fail(audio){
  if(this.audio!==audio)return;
  this.restore();this.clear();
  notifyBrief('未能播放朗诵，请再点一次「朗诵」重试。')
 },
 async toggle(){
  if(!piece||!voicedPoems.has(piece.id))return;
  if(this.active)return this.pause();
  if(!music.level){notifyBrief('音量为零，请在配乐菜单调高音量后再播放朗诵。');return}
  this.hold();
  const seq=++this.attempt;
  this.active=true;this.show('loading');
  try{
   const audio=this.audio||this.make();
   audio.volume=(music.level/100)**1.4;
   await audio.play()
  }catch(e){if(this.attempt===seq)this.fail(this.audio)}
 },
 prepare(){
  $('#recite').onclick=()=>this.toggle();
  $('#gain').addEventListener('input',e=>{
   if(this.audio)this.audio.volume=(Number(e.target.value)/100)**1.4
  });
  document.addEventListener('visibilitychange',()=>{if(document.hidden)this.pause()});
  window.addEventListener('pagehide',()=>this.pause())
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
