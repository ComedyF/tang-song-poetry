'use strict';
// Keep the printed sequence separate from stable URLs of the original 51 readings.
const gatherings={tang:[],song:[]};
const chapterName=a=>'卷'+'〇一二三四五六七八'[a.vol];
const headingsIn={tang:[],song:[]};
for(const [book,rows] of Object.entries(leaves)){
 const isTang=book==='tang',folios=gatherings[book],heads=headingsIn[book];
 for(let i=0;i<rows.length;){
  const a=rows[i];
  let end=i+1;
  while(end<rows.length&&(isTang?rows[end].vol===a.vol&&rows[end].form===a.form:rows[end].author===a.author))end++;
  heads.push({id:a.id,label:(isTang?chapterName(a)+'　'+a.form:a.author)+'　'+(end-i)+(isTang?' 首':' 阕')});
  i=end;
 }
 for(let i=0;i<rows.length;){
  // Keep sections together. The sole yuefu in volume six follows its final regulated verse.
  let end=i+1;
  while(end<rows.length&&(!isTang||rows[end].vol===rows[i].vol&&(rows[end].form===rows[i].form||rows[i].vol===6)))end++;
  while(i<end){
   const n=end-i,size=n<=6?n:n<10?Math.ceil(n/2):6;
   const group=rows.slice(i,i+size);
   for(const a of group)a.folio=folios.length;
   folios.push(group);i+=size
  }
 }
}
function loadCatalogue(){
 const saved=readPref('catalog613',null),before=readPref('catalog',null);
 for(const book of Object.keys(gatherings)){
  const p=saved?.[book];
  if(Number.isInteger(p)&&gatherings[book][p]){page[book]=p;continue}
  if(!Number.isInteger(before?.[book])){page[book]=0;continue}
  const n=before[book]*6+1;
  const old=book==='tang'?'t'+n:'s'+(n>12?n+50:n);
  page[book]=find(old)?.folio??0
 }
}
loadCatalogue();
const waiting=new Map();
async function loadReading(a){
 if(lore[a.id])return;
 const pack=a.pack;
 if(!waiting.has(pack)){
  const get=async()=>{
   const ctrl=new AbortController(),timer=setTimeout(()=>ctrl.abort(),17000);
   try{
    const r=await fetch('reader/pages/'+pack+'.json',{signal:ctrl.signal});
    if(!r.ok)throw Error('Could not open section');
    const group=await r.json();
    if(!group[a.id]?.lines?.length)throw Error('Incomplete section');
    Object.assign(lore,group)
   }finally{clearTimeout(timer)}
  };
  waiting.set(pack,get().finally(()=>waiting.delete(pack)));
 }
 return waiting.get(pack)
}
let opening=0,pendingPiece='',prefetchTimer;
function cancelOpening(){
 opening++;pendingPiece='';
 if(document.body.hasAttribute('data-pending')){
  document.body.removeAttribute('data-pending');
  $('#note').hidden=true
 }
}
document.addEventListener('click',e=>{if(pendingPiece&&e.target.closest('button,a,select,input'))cancelOpening()},{capture:true});
function warmSection(rows){
 clearTimeout(prefetchTimer);
 if(navigator.connection?.saveData)return;
 prefetchTimer=setTimeout(()=>{
  if(piece||!current)return;
  for(const a of rows)if(!lore[a.id]&&!waiting.has(a.pack))loadReading(a).catch(()=>{})
 },160)
}
async function openReading(a,opt){
 const seq=++opening;
 pendingPiece=a.id;
 if(!opt.silent&&!music.hardOff){try{music.init()}catch{}}
 const artPreview=new Image();artPreview.src='paint/'+a.id+'.webp';
 const timer=setTimeout(()=>{
  if(opening!==seq)return;
  document.body.dataset.pending=a.id;
  notifyBrief('正在展开《'+a.title+'》…')
 },310);
 try{
  try{await loadReading(a)}catch(e){if(opening===seq)await loadReading(a)}
  if(opening!==seq||art.speed)return;
 }catch(e){
  if(opening===seq){
   cancelOpening();notifyBrief('这一页没有载入成功，请再点一次或刷新页面。')
  }
  return
 }finally{
  clearTimeout(timer);
  if(opening===seq)cancelOpening()
 }
 return goPiece(a.id,opt)
}
function phraseList(a){
 const n=a.cuts.length;
 return n===1?['上阕','下阕','全词']:n?[...'一二三四'.slice(0,n+1)].map(c=>c+'叠').concat('全词'):[]
}
function whichPart(i){let p=0;for(const cut of piece.cuts)if(i>=cut)p++;return p}
function fullVerse(){return !piece.cuts.length||passage===piece.cuts.length+1}
function partAt(i){return fullVerse()||whichPart(i)===passage}
function partHead(){return passage>0&&!fullVerse()?piece.cuts[passage-1]:0}
function setFolio(book,index){page[book]=index;writePref('catalog613',page)}
function renderList(flip=false,arrived=''){
 const T=current==='tang',folios=gatherings[current],p=page[current],rows=folios[p],a0=rows[0],a1=rows.at(-1);
 const heading=T?chapterName(a0):'词人',caption=T?(a0.form===a1.form?a0.form:'七律与乐府'):(a0.author===a1.author?a0.author:'第 '+a0.n+'–'+a1.n+' 阕');
 setFolio(current,p);
 $('#scroll').className=current;$('#which').textContent=bookTitle(current);
 $('.compiler span').textContent=(T?'蘅塘退士':'朱祖谋')+' 编';
 $('#chapter').textContent=heading;$('#genre').textContent=caption;
 const select=$('#jumpSection'),instruction=T?'按卷次跳转':'按词人跳转';
 select.setAttribute('aria-label',instruction+'，当前'+heading+caption);
 select.title=instruction;
 if(select.dataset.book!==current){
  select.dataset.book=current;
  select.innerHTML='<option disabled value="">'+instruction+'</option>'+headingsIn[current].map(o=>'<option value="'+o.id+'">'+esc(o.label)+'</option>').join('');
  select.onchange=()=>{
   const hit=find(select.value);if(!hit||art.speed||piece||!current)return;
   page[current]=hit.folio;renderList(true,hit.id);
   $('#entries [data-poem="'+hit.id+'"]')?.focus({preventScroll:true})
  }
 }
 select.value='';
 $('#scroll').setAttribute('aria-label',bookTitle(current)+' · '+heading+' '+caption+'目录');
 const list=$('#entries');list.classList.remove('paging');
 list.innerHTML=rows.map(a=>{
  const long=a.title.length>=8,dual=!T||a.homonym;
  const shape=long?' wideTitle'+(a.title.length>15?' veryLong':''):dual?' pair':'';
  const detail=(a.id===arrived?' arrived':'')+shape;
  return '<button class="entry'+detail+'" aria-label="'+esc(a.title+'，'+a.author+'，'+a.first+'，有配乐')+'" data-poem="'+a.id+'" title="'+esc(a.title+' · '+a.first+'　'+a.author)+'"><span class="order">'+String(a.n).padStart(3,'0')+'</span><b>'+esc(a.title)+(a.score?icon('music'):'')+'</b><span class="first">'+esc(a.first)+'</span><span class="author">'+a.author+'</span>'+icon('arrow')+'</button>'
 }).join('');
 if(flip&&!reduced){void list.offsetWidth;list.classList.add('paging')}
 $('#featured').innerHTML=icon('music')+(T?'<button data-poem="t9">春晓</button><i></i><button data-poem="t21">江雪</button>':'<button data-poem="s63">水调歌头</button>');
 $('#earlier').disabled=p===0;$('#later').disabled=p===folios.length-1;
 $('#number').innerHTML=n2(p+1)+'<i>/</i>'+n2(folios.length);
 $('#number').setAttribute('aria-label','目录第 '+(p+1)+' 页，共 '+folios.length+' 页');
 if(!piece)warmSection(rows)
}
function flipPage(dir){
 if(!current||art.speed||piece)return;
 const p=page[current]+dir;
 if(!gatherings[current][p])return;
 cancelOpening();page[current]=p;renderList(true)
}
// The printed text keeps its variants. Folding is confined to search and the reading assistant.
const plainLetters=Array.from(letterPairs[1]),commonLetters=new Map(Array.from(letterPairs[0],(s,i)=>[s,plainLetters[i]]));
function foldTerm(s){return Array.from(String(s).toLowerCase().replace(/[^\p{L}\p{N}]/gu,''),x=>commonLetters.get(x)||x).join('').replace(/彷佛/g,'仿佛').replace(/射复/g,'射覆')}
function pageName(a){return a.title+((a.book==='song'||a.homonym)?' · '+a.first:'')}
const searchCache=new Map();
function searchFields(a){
 if(searchCache.has(a.id))return searchCache.get(a.id);
 const alt=a.alias.split(/\s+/).filter(Boolean),subtitles=[a.first,a.proem,...alt].filter(Boolean);
 // Readers commonly combine a tune and subtitle, e.g. 念奴娇·赤壁怀古, with the writer’s name at either end.
 const f=[a.title,a.author,a.first,a.poem,a.proem,a.form,bookTitle(a.book),...alt,...(penNames[a.author]||'').split(' '),...subtitles.map(t=>a.title+t)].filter(Boolean).map(foldTerm);
 const fields={author:foldTerm(a.author),verse:foldTerm(a.poem),menu:foldTerm(pageName(a)+a.author),full:f.join('|'),pairs:[a.author,...(penNames[a.author]||'').split(' ').filter(Boolean)].map(foldTerm)};
 searchCache.set(a.id,fields);
 return fields
}
function matchPage(a,k){
 const f=searchFields(a);
 if(f.full.includes(k)||f.menu.includes(k))return true;
 return f.pairs.some(n=>k.startsWith(n)&&f.full.includes(k.slice(n.length))||k.endsWith(n)&&f.full.includes(k.slice(0,-n.length)))
}
function foundQuote(a,k){
 if(!k)return '';
 const f=searchFields(a);
 if(f.menu.includes(k))return '';
 const q=f.pairs.reduce((q,n)=>q.startsWith(n)?q.slice(n.length):q.endsWith(n)?q.slice(0,-n.length):q,k);
 if(!q)return '';
 for(const row of a.poem.split(/\n+/))if(foldTerm(row).includes(q))return row;
 if(f.verse.includes(q)){
  const at=f.verse.indexOf(q),lines=a.poem.split(/\n+/);let n=0;
  for(let i=0;i<lines.length;i++){
   n+=foldTerm(lines[i]).length;
   if(n>at)return lines.slice(i,i+2).join('')
  }
 }
 const alt=a.alias.split(/\s+/).find(t=>foldTerm(t).includes(q));
 return alt&&!foldTerm(a.poem).includes(foldTerm(alt))?'又见「'+alt+'」':''
}
function linkTo(a,k){
 const line=typeof k==='string'?foundQuote(a,k):'';
 return '<button class="pick'+(line?' hasQuote':'')+'" data-poem="'+a.id+'"><b>'+esc(pageName(a))+'</b><span>'+a.author+'</span>'+icon('arrow')+(line?'<small>'+esc(line)+'</small>':'')+'</button>'
}
function lookup(text){
 const v=foldTerm(text),bits=text.trim().split(/\s+/).map(foldTerm).filter(Boolean);
 const choices=v?all.filter(a=>matchPage(a,v)||bits.length>1&&bits.every(k=>matchPage(a,k))):['t21','t9','s63'].map(find);
 $('#results').innerHTML=(v?'<h3>找到 '+choices.length+' 篇</h3>':'<h3>配乐选读</h3>')+(choices.map(a=>linkTo(a,v)).join('')||'<p>试试只输入作者、题名或诗句中的几个字。</p>')
}
function drawTunes(query=''){
 const v=foldTerm(query),list=$('#playlist');
 const ordered=['home',...all.map(songOf)].filter(k=>{
  const t=trackList[k],a=find(t.id);
  return !v||foldTerm(t.title+t.piece).includes(v)||a&&matchPage(a,v)
 });
 list.innerHTML=ordered.map(s=>{
  const t=trackList[s],a=find(t.id),active=music.playing&&music.key===s;
  const label=a?pageName(a):t.piece,subtitle=(a?a.author+'　':'')+label;
  return '<div class="cueLine"><button data-score="'+s+'"'+(active?' class="selected"':'')+' aria-pressed="'+active+'" aria-label="'+esc((active?'静音':'循环播放')+'《'+t.title+'》 '+subtitle+' '+t.sec+' 秒')+'">'+icon(active?'pause':'play')+'<b>'+esc(t.title)+'</b><span>'+esc(label)+(a?'<em>'+a.author+'</em>':'')+'</span><small>'+t.sec+' 秒</small></button><button data-scene="'+s+'" aria-label="前往'+esc(subtitle)+'" title="前往'+esc(subtitle)+'">'+icon('arrow')+'</button></div>'
 }).join('')||'<p>没有找到这支曲子。</p>';
 list.scrollTop=0
}
function jumpToTune(){
 const panel=$('#playlist'),row=$('#playlist [data-score="'+music.key+'"]')?.parentElement;
 if(!row)return;
 panel.scrollTop=0;
 panel.scrollTop=Math.max(0,row.getBoundingClientRect().top-panel.getBoundingClientRect().top-(panel.clientHeight-row.clientHeight)/2)
}
