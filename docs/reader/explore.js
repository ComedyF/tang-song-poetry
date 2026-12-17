'use strict';
// The three tabs in the site navigation have no current work. The poem's own
// 时空 section lives in atlas.js and is entered only from within the reader.
const tour=(()=>{
 const root=$('#explore'),titles={people:'唐宋人物',map:'诗词地图',year:'唐宋年表'};
 const names={people:'author',map:'place'},books={tang:'唐诗',song:'宋词'};
 const filters=['book','q','sort','era','kind'];
 const portion=48;
 let extraEvents=[],tailWatcher=null;
 const attr=v=>esc(v??'').replace(/"/g,'&quot;').replace(/'/g,'&#39;');
 const byBook=(book,tang,song)=>book==='tang'?tang:song;
 const measure=a=>byBook(a.book,'首','阕');
 const byName=new Map(),placesByName=new Map();
 const indexed=[],people=[],points=[],knownYears=[],undated=[];
 const surname=new Intl.Collator('zh-Hans-CN-u-co-pinyin');
 const clean=v=>String(v??'').trim().slice(0,56);
 const lower=v=>foldTerm(String(v||''));
 const regionNames={tang:'唐',song:'宋'};
 // Set the whole name in Song type when a rare glyph is absent from the calligraphy font.
 const calligraphy=name=>/[亶佺偓厔叡牥畤疁盩眘翃荎鄜镃驩]/.test(name)?' class="typeName"':'';
 let state=null,origin=null,data=null,request=null,world=null,saveTimer,serial=0;
 for(const book of Object.keys(books)){
  let tile=0;
  for(const a of leaves[book]){
   if(!byName.has(a.author)){
    const person={name:a.author,works:[],book,index:people.length,tile:tile++,profile:persons[a.author]};
    person.names=lower(a.author+' '+(penNames[a.author]||''));
    byName.set(a.author,person);people.push(person)
   }
   byName.get(a.author).works.push(a)
  }
 }
 function cleanURL(){
  const u=new URL(location.href);
  for(const key of ['explore','author','place',...filters])u.searchParams.delete(key);
  return u
 }
 function highlight(which){
  for(const b of $$('#top nav button')){
   if((b.dataset.browse||b.id)===which)b.setAttribute('aria-current','page');
   else b.removeAttribute('aria-current')
  }
 }
 function blank(tab){
  return {tab,book:'',q:'',sort:'',era:'',kind:'',pick:'',bio:'',top:0,dock:0,focus:'',camera:null,drilled:false,shown:portion,expanded:[]}
 }
 function readIndex(){
  if(data)return Promise.resolve();
  if(request)return request;
  const cancel=new AbortController(),limit=setTimeout(()=>cancel.abort(),15000);
  request=fetch('reader/explore.json',{signal:cancel.signal})
   .then(res=>{if(!res.ok)throw Error('missing index');return res.json()})
   .then(src=>{
    if(!all.every(a=>src.records?.[a.id]?.[0]?.length&&src.sample?.[a.author]))throw Error('incomplete index');
    makeIndex(src);data=src
   }).finally(()=>{clearTimeout(limit);request=null});
  return request
 }
 function makeIndex(src){
  const hubs=new Map();
  function append(person,a,rows,refs){
   for(const [kind,place,heading,description,when]of rows){
    const year=Number(when.match(/[0-9]{3,4}/)?.[0])||0;
    const entry={person,a,kind,place,heading,description,when,year,refs,no:indexed.length,book:person.book};
    entry.search=[when,place!=='?'?place:'',places[place]?.[2],heading,description,a?.title,a?.first].filter(Boolean).map(lower).join('|');
    indexed.push(entry);
    (year?knownYears:undated).push(entry);
    if(places[place]){
     if(!hubs.has(place)){
      const [lng,lat,modern,approx]=places[place];
      hubs.set(place,{name:place,lng,lat,modern,approx,search:lower(place)+'|'+lower(modern),entries:[]})
     }
     hubs.get(place).entries.push(entry)
    }
   }
  }
  for(const person of people){
   const {name,profile}=person;
   [person.art,person.quote]=src.sample[name];
   person.search=[person.names,lower(profile.bio),lower(person.quote),...person.works.map(a=>lower(a.title))].join('|');
   person.ties=new Map();
   append(person,null,profile.times,profile.refs);
   for(const a of person.works){
    const [rows,refs,tie]=src.records[a.id];
    append(person,a,rows,refs);
    if(tie&&!person.ties.has(tie[0]))person.ties.set(tie[0],{tie,a})
   }
  }
  for(const hub of hubs.values()){
   hub.index=points.length;
   points.push(hub);placesByName.set(hub.name,hub)
  }
  // Only order months or seasons when explicitly given. Keep all wording intact.
  const season=s=>/元日/.test(s)?1:/正月初二/.test(s)?2:/正月初七/.test(s)?3:
   /元夕|正月/.test(s)?4:/二月|春/.test(s)?5:/五月|夏/.test(s)?6:/六月/.test(s)?7:
   /中秋|秋/.test(s)?8:/十月|冬/.test(s)?9:/年后|年以后/.test(s)?10:0;
  knownYears.sort((a,b)=>a.year-b.year||season(a.when)-season(b.when)||a.no-b.no)
 }
 function snapshot(){
  return {...state,top:root.scrollTop,dock:$('#placeList',root)?.scrollTop||0,camera:world?.camera()||state.camera,
   expanded:$$('details[open][id]',root).map(el=>el.id)}
 }
 function stamp(push=false,saved=null){
  clearTimeout(saveTimer);
  if(!state)return;
  const u=cleanURL();
  for(const k of ['poem','line','view','act','part','ask','at'])u.searchParams.delete(k);
  u.searchParams.set('explore',state.tab);
  for(const key of filters)if(state[key])u.searchParams.set(key,state[key]);
  if(state.pick&&names[state.tab])u.searchParams.set(names[state.tab],state.pick);
  try{history[push?'pushState':'replaceState']({sj:1,explore:saved||snapshot()},'',u)}catch{}
 }
 function soon(){clearTimeout(saveTimer);saveTimer=setTimeout(()=>stamp(),180)}
 root.addEventListener('scroll',soon,{passive:true});
 root.addEventListener('toggle',soon,true);
 function detach(){
  ++serial;clearTimeout(saveTimer);dropTail();
  world?.destroy();world=null;state=null;
  root.hidden=true;root.replaceChildren();delete document.body.dataset.browse;
  $('#diptych').inert=!!current;$('#scroll').inert=!current;
  $('#stage').setAttribute('aria-label','诗境书架');
  document.title='诗境 · 唐诗三百首与宋词三百首';
  highlight('shelf');art.repaint()
 }
 function resetBook(cat,folio){
  const book=Object.hasOwn(gatherings,cat)?cat:'';
  current=book;
  if(book){
   if(Number.isInteger(folio)&&gatherings[book][folio])page[book]=folio;
   document.body.dataset.open=book;renderList()
  }else delete document.body.dataset.open;
  $('#diptych').inert=!!book;$('#scroll').inert=!book;
  art.place(book?(book==='tang'?0:1):-1)
 }
 function toShelf(restore=true,pop=null){
  const source=pop||state;
  cancelOpening();hidePlayer();hideDrawer(false);
  detach();origin=null;
  resetBook(restore?source.cat:'',source.folio);
  if(!pop)route(true);
  (current?$('#closebook'):$('#shelf')).focus({preventScroll:true})
 }
 function enter(next,{pop=false,replace=false}={}){
  const seq=++serial;
  dropTail();clearTimeout(saveTimer);cancelOpening();
  hidePlayer();hideDrawer(false);
  if(!pop){
   if(state)stamp();
   else{if(piece)stash();route()}
  }
  const source=state||origin||{cat:current,folio:page[current]};
  if(piece)hidePiece(false,false,true);
  origin=null;
  if(current||art.speed)resetBook('',0);
  state={cat:source.cat,folio:source.folio,...next};
  if(state.pick&&!(state.tab==='people'?byName.has(state.pick):state.tab==='map'&&Object.hasOwn(places,state.pick)))state.pick='';
  document.body.dataset.browse=state.tab;
  $('#stage').setAttribute('aria-label',titles[state.tab]);
  $('#diptych').inert=$('#scroll').inert=true;
  root.hidden=false;
  root.setAttribute('aria-label',titles[state.tab]);
  highlight(state.tab);
  art.hover(-1);
  world?.destroy();world=null;
  root.replaceChildren();root.scrollTop=0;
  document.title=(state.pick?state.pick+' · ':'')+titles[state.tab]+' | 诗境';
  stamp(!pop&&!replace,{...state});
  const ready=()=>{
   if(seq!==serial||!state)return;
   root.removeAttribute('aria-busy');
   paint();
   for(const id of state.expanded||[]){const t=document.getElementById(id);if(t&&root.contains(t)&&t.matches('details'))t.open=true}
   restoreScroll(seq)
  };
  if(data){ready();return}
  root.setAttribute('aria-busy','true');
  root.innerHTML=banner()+'<div class="lookupWait" role="status">正在展开'+titles[state.tab]+'…</div>';
  readIndex().then(ready).catch(err=>{
   if(seq!==serial)return;
   root.removeAttribute('aria-busy');
   root.innerHTML='<div class="lookupWait" role="status">资料暂未载入。<button data-retry>重新载入</button></div>';
   console.warn('Index unavailable',err)
  })
 }
 function restoreScroll(seq){
  const restore=()=>{
   if(!state||seq!==serial)return;
   root.scrollTop=state.top;
   const list=$('#placeList',root);if(list)list.scrollTop=state.dock;
   const target=state.focus&&document.getElementById(state.focus);
   (target&&root.contains(target)?target:root).focus({preventScroll:true})
  };
  restore();
  const start=root.scrollTop;
  document.fonts.ready.then(()=>{
   if(seq===serial&&root.scrollTop===start&&document.activeElement===root)restore()
  })
 }
 function open(tab){
  if(!Object.hasOwn(titles,tab))return;
  enter(blank(tab),{replace:state?.tab===tab&&!state.pick})
 }
 function load(params){
  const tab=params.get('explore'),next=blank(tab);
  const saved=history.state?.explore;
  if(saved?.tab===tab)Object.assign(next,saved);
  const pick=names[tab]?clean(params.get(names[tab])):'';
  next.pick=pick;next.q=clean(params.get('q'));
  next.book=['tang','song'].includes(params.get('book'))?params.get('book'):'';
  if(tab==='people')next.sort=['catalog','name'].includes(params.get('sort'))?params.get('sort'):'';
  if(tab==='year'){
   next.era=Object.hasOwn(eras,params.get('era'))?params.get('era'):'';
   next.kind=['lives','works'].includes(params.get('kind'))?params.get('kind'):''
  }
  enter(next,{pop:true})
 }
 function pop(r){
  if(r?.sj&&r.explore&&Object.hasOwn(titles,r.explore.tab)){
   enter(r.explore,{pop:true});return true
  }
  if(!state)return false;
  if(r?.sj&&r.id)return false;
  toShelf(true,r||{});return true
 }
 function onRead(a,opt,previous){
  if(state){
   if(!opt.pop){stamp();origin={...snapshot(),steps:1}}
   detach()
  }
  if(opt.pop||opt.direct)origin=opt.originIndex||null;
  else if(previous&&origin&&previous.id!==a.id)origin={...origin,steps:origin.steps+1}
 }
 function backFromReading(){
  if(origin?.steps&&history.state?.originIndex&&origin.steps<history.length){history.go(-origin.steps);return}
  if(origin)enter(origin,{replace:true})
 }
 function clearSelection(){
  if(state.drilled&&history.length>1){history.back();return}
  enter({...state,pick:'',drilled:false,focus:'',dock:0,top:0,camera:null},{replace:true})
 }
 function escape(){
  if(state.pick)clearSelection();
  else if(state.q){updateFilter('q','');$('#browseQuery').value='';focusSearch()}
  else toShelf()
 }
 function focusSearch(){const box=$('#browseQuery',root);if(box){box.focus();box.select()}else panel('search')}
 for(const button of $$('[data-browse]')){
  const warm=()=>{if(!navigator.connection?.saveData)readIndex().catch(()=>{})};
  button.addEventListener('pointerenter',warm);
  button.addEventListener('focus',warm)
 }

 function banner(){
  const tab=state.tab;
  const count=book=>people.filter(p=>p.book===book).length;
  const caption=tab==='people'?'唐诗 '+count('tang')+' 家　·　宋词 '+count('song')+' 家':tab==='year'?'循着生平与篇目，读两朝往事':'按古今地名，寻诗中山河';
  return '<div class="vistaHead"><div class="vistaCopy"><h1>'+titles[tab]+'<i class="stamp">'+(tab==='people'?'名录':tab==='map'?'舆图':'纪事')+'</i></h1><p>'+caption+'</p></div></div>'
 }
 function tabs(key,options,caption){
  return '<div class="indexChoices" role="group" aria-label="'+caption+'">'+Object.entries(options).map(([id,label])=>
   '<button data-filter="'+key+'" data-choice="'+id+'" aria-pressed="'+(state[key]===id)+'">'+label+'</button>').join('')+'</div>'
 }
 function choice(key,options,caption){
  return '<label class="orderBy"><select aria-label="'+caption+'" data-field="'+key+'">'+Object.entries(options).map(([id,label])=>'<option value="'+id+'"'+(state[key]===id?' selected':'')+'>'+label+'</option>').join('')+'</select>'+icon('down','small')+'</label>'
 }
 function search(placeholder){
  return '<label class="indexSearch">'+icon('magnify')+'<input id="browseQuery" type="search" value="'+attr(state.q)+'" autocomplete="off" maxlength="56" aria-label="'+placeholder+'" placeholder="'+placeholder+'"><button data-clear aria-label="清空搜索"'+(!state.q?' hidden':'')+'>'+icon('x')+'</button></label>'
 }
 function caption(str){return '<div class="listCount" role="status">'+str+'</div>'}
 function empty(title){
  return '<div class="emptyIndex" role="status"><p>'+title+'</p><button data-reset>清除筛选 '+icon('again','small')+'</button></div>'
 }
 function authorLink(p,key){
  return '<button class="textLink" id="'+key+'" data-author="'+p.index+'">'+esc(p.name)+icon('arrow','small')+'</button>'
 }
 function placeLink(name,key){
  const h=placesByName.get(name);
  return h?'<button class="textLink" id="'+key+'" data-locale="'+h.index+'">'+icon('pin','small')+esc(name)+'</button>':''
 }
 function readLink(a,key,caption=''){
  const text=caption||'读《'+pageName(a)+'》';
  return '<button class="textLink readStory" id="'+key+'" data-poem="'+a.id+'">'+esc(text)+icon('arrow','small')+'</button>'
 }
 function vignette(p){
  return '<span class="artDisc '+p.book+'" aria-hidden="true" style="--tx:'+(p.tile%8)*100/7+'%;--ty:'+Math.floor(p.tile/8)*100/(p.book==='tang'?9:10)+'%"></span>'
 }
 function authorList(){
  const term=lower(state.q);
  const hasName=term&&people.some(p=>p.names.includes(term));
  const hits=people.filter(p=>(!state.book||p.book===state.book)&&(!term||(hasName?p.names:p.search).includes(term)));
  if(!hits.length)return empty('没有找到相符的作者。可以试试姓名、字或号。');
  if(state.sort==='name')hits.sort((a,b)=>surname.compare(a.name,b.name));
  else if(state.sort!=='catalog')hits.sort((a,b)=>b.works.length-a.works.length||a.index-b.index);
  return (term?caption('找到 '+hits.length+' 个署名'):'')+
   '<ul class="poets">'+hits.map(p=>'<li><button id="person-'+p.index+'" data-author="'+p.index+'" class="poet" title="'+attr(p.quote)+'　《'+attr(pageName(find(p.art)))+'》">'+
   vignette(p)+'<span class="personLabel"><span class="nameLine"><b'+calligraphy(p.name)+'>'+esc(p.name)+'</b><i class="dynasty '+p.book+'">'+regionNames[p.book]+'</i><small>'+p.works.length+' '+measure(p.works[0])+'</small>'+icon('arrow','small')+'</span>'+
   '<span class="sample">'+esc(p.quote)+'</span></span></button></li>').join('')+'</ul>'+
   '<div class="indexAfter">署名依选本，含无名氏。圆图取自作品配画。<button data-top>回到页首 '+icon('up','small')+'</button></div>'
 }
 function profile(p){
  const {profile:b,works}=p;
  const [left,label,right,description]=b.tie;
  const unit=measure(works[0]),link=byName.get(right);
  const links=[...p.ties.values()].filter(t=>t.tie[0]!==right);
  return '<div class="personHero"><button class="toIndex" data-list>'+icon('prev','small')+'人物名录</button>'+
   '<div class="bioLead">'+vignette(p)+'<div><h1'+calligraphy(p.name)+'>'+esc(p.name)+'<i class="dynasty '+p.book+'">'+regionNames[p.book]+'</i></h1><p>'+esc(b.bio)+'</p></div></div></div>'+
   '<div class="bioBar">'+tabs('bio',{'':'入选作品 '+works.length+' '+unit,life:'生平与关系'},'人物资料')+'</div>'+
   '<div class="writerBody'+(state.bio==='life'?' isLife':'')+'"><div class="personHistory"><div class="columnTitle"><h2>生平线索</h2><button data-cross="year" data-for="'+p.index+'">看年表 '+icon('go','small')+'</button></div>'+
   '<ol class="personalDates">'+b.times.map(([,place,,s,when],i)=>'<li><div><time>'+esc(when)+'</time>'+placeLink(place,'life-'+i)+'</div><p>'+esc(s)+'</p></li>').join('')+'</ol>'+
   '<div class="relations"><h2>人物与作品</h2><div class="primaryTie"><b>'+esc(left)+'</b><span>'+esc(label)+'</span>'+(link?authorLink(link,'tie-principal'):'<b>'+esc(right)+'</b>')+'</div><p>'+esc(description)+'</p>'+
   (links.length?'<div class="otherTies">'+links.map(({tie:[name,caption,why],a},j)=>'<details id="tie-'+j+'"><summary>'+esc(name)+'<span>'+esc(caption)+'</span>'+icon('down','small')+'</summary><p>'+esc(why)+'</p><div>'+authorLink(byName.get(name),'tie-person-'+j)+readLink(a,'tie-work-'+j)+'</div></details>').join('')+'</div>':'')+
   '</div><div class="bioSources"><h3>资料出处</h3>'+refs(b.refs)+'</div></div>'+
   '<div class="writerPoems"><div class="columnTitle"><h2>入选作品</h2><span>'+bookTitle(p.book)+' · '+works.length+' '+unit+'</span></div><ul>'+works.map(a=>'<li><button class="workRow" data-poem="'+a.id+'" id="work-'+a.id+'"><span class="bookOrder">'+String(a.n).padStart(3,'0')+'</span><span class="workName"><b>'+esc(a.title)+'</b><span>'+esc(a.first)+'</span></span>'+icon('arrow','small')+'</button></li>').join('')+'</ul></div></div>'
 }
 const eras={'':'全部纪年',tang:'唐代',north:'北宋',south:'南宋',yuan:'元初',other:'其他线索'};
 const eraOf=e=>!e.year?'other':e.year<=907?'tang':e.year<=1127?'north':e.year<1280?'south':'yuan';
 function timeEntry(e){
  const {a,person:p,no,when,heading,description,place,refs:source}=e;
  const headingText=a?heading:description;
  const suffix=e.year?when.replace(/\s+/g,'').replace(/^(约?)([0-9]{3,4})(?![0-9年])/,'$1$2年').replace(/·/g,' · '):when;
  return '<li class="eraItem"><time>'+esc(suffix)+'</time><i class="bead"></i><div class="eraStory">'+
   '<div class="eraNames">'+authorLink(p,'lifeName-'+no)+placeLink(place,'lifePlace-'+no)+'<small>'+esc(e.kind)+'</small></div>'+
   '<h3>'+esc(headingText)+'</h3>'+(a?'<p>'+esc(description)+'</p>':'')+
   '<div class="recordFoot">'+(a?readLink(a,'event-'+no):'')+
   '<details id="source-'+no+'"><summary>出处 '+icon('down','small')+'</summary>'+refs(source.slice(0,2))+'</details></div></div></li>'
 }
 // Search the entire chronology, but build the long, undated list in batches.
 function dropTail(){tailWatcher?.disconnect();tailWatcher=null;extraEvents=[]}
 function continueTime(byHand=false){
  const list=$('.unplaced',root),next=$('[data-more-events]',root);
  if(!list||!next||!extraEvents.length)return;
  const first=state.shown;
  const rows=extraEvents.slice(first,first+portion);
  list.insertAdjacentHTML('beforeend',rows.map(timeEntry).join(''));
  state.shown+=rows.length;
  if(byHand)list.children[first]?.querySelector('button')?.focus({preventScroll:true});
  if(state.shown>=extraEvents.length){dropTail();next.remove()}
  else next.textContent=moreText();
  soon()
 }
 function moreText(){
  return '继续展开　'+state.shown+' / '+extraEvents.length
 }
 function watchTail(){
  const next=$('[data-more-events]',root);
  if(!next||!window.IntersectionObserver)return;
  tailWatcher=new IntersectionObserver(entries=>{
   if(next.isConnected&&entries.some(e=>e.isIntersecting))continueTime()
  },{root,rootMargin:'350px 0px'});
  tailWatcher.observe(next)
 }
 function timeList(){
  dropTail();
  const k=lower(state.q),chapter=state.era;
  const match=e=>(!state.kind||Boolean(e.a)===(state.kind==='works'))&&
    (!k||e.person.names.includes(k)||e.search.includes(k)||String(e.year||'')===k);
  const exact=knownYears.filter(e=>(!chapter||chapter===eraOf(e))&&match(e));
  const loose=(chapter==='other'||(!chapter&&k))?undated.filter(match):[];
  if(!exact.length&&!loose.length)return empty('没有相符的时间线索。试试其他作者、地名或年份。');
  const total=exact.length+loose.length;
  const count=caption('共 '+total+' 条'+(exact.length?'　·　含生平与史事，未必是作年':'　·　未列具体公元年份'));
  const dated=exact.length?'<ol class="dates">'+exact.map(timeEntry).join('')+'</ol>':'';
  extraEvents=loose;
  const expand=loose.length>state.shown?'<button class="textLink loadEvents" data-more-events>'+moreText()+'</button>':'';
  const more=loose.length?'<h2 class="eraIntro">其他线索<span>按选本作者顺序排列</span></h2><ol class="dates unplaced">'+loose.slice(0,state.shown).map(timeEntry).join('')+'</ol>'+expand:'';
  return count+dated+more+'<div class="indexAfter"><button data-top>回到页首 '+icon('up','small')+'</button></div>'
 }
 function common(){
  const peopleTab=state.tab==='people';
  return banner()+'<div class="indexBar">'+
   (peopleTab?tabs('book',{'':'全部',tang:'唐诗',song:'宋词'},'筛选选本'):tabs('era',eras,'时间范围'))+
   '<div class="browseFields">'+
   search(peopleTab?'搜姓名、字或号':'搜年份、人物、地名或篇名')+
   (peopleTab?choice('sort',{'':'按收录篇数',catalog:'按选本顺序',name:'按姓氏音序'},'人物排序'):
    choice('kind',{'':'全部类型',lives:'人物生平',works:'篇目线索'},'年表类型'))+
   '</div></div><div class="browseBody" id="matched">'+(peopleTab?authorList():timeList())+'</div>'
 }

 function hubs(){
  const k=lower(state.q),result=[];
  for(const h of points){
   const nameMatch=!k||h.search.includes(k);
   const entries=h.entries.filter(e=>(!state.book||e.book===state.book)&&
    (nameMatch||e.person.names.includes(k)||e.a&&(lower(e.a.title).includes(k)||lower(e.a.first).includes(k))));
   if(!entries.length)continue;
   result.push({...h,entries,exact:k&&(lower(h.name)===k||lower(h.modern)===k)?1:0})
  }
  return result.sort((a,b)=>b.exact-a.exact||b.entries.length-a.entries.length||surname.compare(a.name,b.name))
 }
 function locationItem(e){
  const {person:p,a,kind,no,when,heading,description}=e;
  const title=a?pageName(a):p.name;
  return '<li class="located"><div class="placeKind">'+esc(kind)+'　·　'+esc(when)+'</div>'+
   '<button class="locatedLink" id="map-entry-'+no+'" '+(a?'data-poem="'+a.id+'"':'data-author="'+p.index+'"')+'><b>'+esc(title)+'</b>'+(a?'<span>'+p.name+'</span>':'')+icon('arrow','small')+'</button>'+
   '<p>'+esc(a?description:description||heading)+'</p></li>'
 }
 function locationDetails(h){
  const lives=h.entries.filter(e=>!e.a),readings=h.entries.filter(e=>e.a);
  const group=(name,items)=>items.length?'<h3>'+name+'<small>'+items.length+'</small></h3><ul>'+items.map(locationItem).join('')+'</ul>':'';
  return '<button class="toIndex" data-list>'+icon('prev','small')+'地名一览</button>'+
   '<div class="placeHead"><h2'+calligraphy(h.name)+'>'+esc(h.name)+'</h2><span>'+esc(h.modern)+(h.approx?' · 范围示意':'')+'</span></div>'+
   (state.q||state.book?'<button data-all-place="'+h.index+'" class="textLink allAtPlace">查看此地全部线索 '+icon('go','small')+'</button>':'')+
   '<div class="localEntries">'+group('相关篇目',readings)+group('人物生平',lives)+'</div>'
 }
 function hubList(rows){
  const pick=rows.find(h=>h.name===state.pick);
  if(pick)return locationDetails(pick);
  if(!rows.length)return empty('没有找到相关地点。可以试试古今地名或作者。');
  return caption(rows.length+' 处地名　·　按相关线索数量排列')+
   '<ul class="cityIndex">'+rows.map(p=>'<li><button id="site-'+p.index+'" data-locale="'+p.index+'">'+icon('pin','small')+'<b>'+esc(p.name)+'</b><span>'+esc(p.modern)+'</span><small>'+p.entries.length+' 条</small>'+icon('next','small')+'</button></li>').join('')+'</ul>'
 }
 function geography(){
  return '<div class="mapLayout"><div class="worldView"><div id="worldChart" role="region" tabindex="0" aria-label="唐宋诗词地点分布图，可用方向键移动，加减键缩放">'+
   '<canvas aria-hidden="true"></canvas><div class="chartLabels"></div></div>'+
   '<div class="chartName"><h1>'+titles.map+'</h1><p>今地示意　·　虚圈为大致范围</p><button class="mapRetry" data-base-retry hidden>底图未载入，点此重试</button></div>'+
   '<div class="north" aria-hidden="true">北<i></i></div>'+
   '<div class="chartZoom"><button data-zoom="1" aria-label="放大地图" title="放大">+</button><button data-zoom="-1" aria-label="缩小地图" title="缩小">−</button><button data-zoom="0" aria-label="回到全图" title="回到全图">'+icon('again')+'</button></div>'+
   '<div class="chartCredit">自然地理示意　<a target="_blank" rel="noopener noreferrer" href="https://www.naturalearthdata.com/">Natural Earth</a></div></div>'+
   '<div class="placePanel"><div class="placeBar">'+tabs('book',{'':'全部',tang:'唐诗',song:'宋词'},'筛选选本')+search('搜古今地名、作者或篇名')+
   '</div><div id="placeList" tabindex="0" aria-label="地名与相关人物篇目"></div></div></div>'
 }
 function refreshMap(restore=false){
  const rows=hubs(),list=$('#placeList');
  if(state.pick&&!rows.some(h=>h.name===state.pick)){
   state.pick='';root.classList.remove('detailOpen');document.title=titles.map+' | 诗境';stamp()
  }
  list.innerHTML=hubList(rows);list.scrollTop=restore?state.dock:0;
  world.update(rows,state.pick,restore?state.camera:null)
 }
 function paint(){
  world?.destroy();world=null;
  root.className=state.tab+(state.pick?' detailOpen':'');
  root.scrollTop=0;
  if(state.tab==='map'){
   root.innerHTML=geography();
   world=new PoetryMap($('#worldChart'),selectPlace,soon);
   $('#placeList').addEventListener('scroll',soon,{passive:true});
   refreshMap(true)
  }else if(state.tab==='people'&&state.pick)root.innerHTML=profile(byName.get(state.pick));
  else root.innerHTML=common();
  if(state.tab==='year')watchTail();
  if(!reduced)root.animate([{opacity:.72},{opacity:1}],{duration:260,easing:'ease-out'})
 }
 function updateFilter(key,value,focus=''){
  if(!state||!data)return;
  if(key==='q'&&state.q===value)return;
  state[key]=value;state.top=0;state.dock=0;state.focus=focus;state.pick='';state.drilled=false;state.camera=null;
  state.expanded=[];state.shown=portion;
  document.title=titles[state.tab]+' | 诗境';
  root.classList.remove('detailOpen');
  const last=$('.indexBar',root);
  if(last)root.scrollTop=Math.min(root.scrollTop,last.offsetTop);
  for(const b of $$('[data-filter]',root))b.setAttribute('aria-pressed',String(b.dataset.choice===state[b.dataset.filter]));
  if(key==='q')$('[data-clear]',root).hidden=!value;
  if(world)refreshMap();
  else $('#matched').innerHTML=state.tab==='people'?authorList():timeList();
  if(state.tab==='year')watchTail();
  stamp()
 }
 function selectAuthor(i){
  const p=people[i];if(!p)return;
  const fromList=state.tab==='people'&&!state.pick;
  const prior=state.tab==='people'?state:blank('people');
  enter({...prior,pick:p.name,top:0,bio:'',focus:'',drilled:fromList,expanded:[]})
 }
 function selectPlace(i){
  const hub=points[i];if(!hub)return;
  if(state.tab!=='map'){
   enter({...blank('map'),pick:hub.name});return
  }
  if(hub.name===state.pick){world.recenter(hub);return}
  const drill=!state.pick;
  if(drill)stamp();
  state.pick=hub.name;state.focus='';state.camera=null;state.dock=0;
  state.drilled=state.drilled||drill;
  document.title=hub.name+' · '+titles.map+' | 诗境';
  root.classList.add('detailOpen');
  refreshMap();
  $('#placeList').focus({preventScroll:true});
  stamp(drill)
 }
 root.addEventListener('click',event=>{
  const b=event.target.closest('button');
  if(!b||!state)return;
  const d=b.dataset;
  if(b.id)state.focus=b.id;
  if(d.retry!==undefined)enter(state,{replace:true});
  else if(d.author!==undefined)selectAuthor(+d.author);
  else if(d.locale!==undefined)selectPlace(+d.locale);
  else if(d.zoom!==undefined)world.zoom(+d.zoom);
  else if(d.baseRetry!==undefined)world.loadBase();
  else if(d.allPlace!==undefined)enter({...blank('map'),pick:points[+d.allPlace].name},{replace:true});
  else if(d.cross==='year')enter({...blank('year'),q:people[+d.for].name});
  else if(d.filter==='bio'){
   state.bio=d.choice;$('.writerBody').classList.toggle('isLife',d.choice==='life');
   for(const opt of $$('[data-filter=bio]'))opt.setAttribute('aria-pressed',String(opt===b));
   root.scrollTop=Math.min($('.personHero').offsetHeight,root.scrollTop);stamp()
  }
  else if(d.moreEvents!==undefined)continueTime(true);
  else if(d.filter)updateFilter(d.filter,d.choice);
  else if(d.top!==undefined)root.scrollTo({top:0,behavior:reduced?'instant':'smooth'});
  else if(d.list!==undefined)clearSelection();
  else if(d.reset!==undefined)enter(blank(state.tab),{replace:true});
  else if(d.clear!==undefined){$('#browseQuery').value='';updateFilter('q','');focusSearch()}
 });
 root.addEventListener('input',e=>{if(!e.isComposing&&e.target.id==='browseQuery')updateFilter('q',e.target.value)});
 root.addEventListener('compositionend',e=>{if(e.target.id==='browseQuery')updateFilter('q',e.target.value)});
 root.addEventListener('change',e=>{if(e.target.dataset.field)updateFilter(e.target.dataset.field,e.target.value)});
 root.addEventListener('pointerover',e=>{if(world&&!e.target.closest('#worldChart')){const row=e.target.closest('.cityIndex button');world.hover(row?+row.dataset.locale:null)}});
 root.addEventListener('pointerleave',()=>world?.hover(null));
 root.addEventListener('focusin',e=>{if(world)world.hover(e.target.matches('.cityIndex button')?+e.target.dataset.locale:null)});
 window.addEventListener('pagehide',()=>{if(state)stamp()});
 return {open,load,pop,toShelf,escape,highlight,cleanURL,onRead,backFromReading,focusSearch,
  get active(){return !!state},get parent(){return origin},forget(){origin=null}}
})();
