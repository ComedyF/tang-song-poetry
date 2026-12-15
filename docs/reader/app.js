'use strict';
const views={verse:'原文',notes:'译注',comment:'赏析',story:'故事',atlas:'时空'};
const labels={people:'人物',map:'地图',year:'年表'};
const work=()=>lore[piece.id],author=()=>persons[piece.author],period=()=>piece.book==='tang'?'唐':'宋',isSong=()=>piece.book==='song';
const db=readPref('bookmarks',{}),stateFor=id=>db[id]??{};
const shortName=a=>a.title+(a.book==='song'?' · '+a.first:'');
let view='verse',mark=-1,scrolls={},mode='people',eventNo=0,tieNo=0,tabBefore='verse',resumeL=null,tracker=null,frame=0,sourcePlace='',inVisit=false;
function localView(){return $('#'+({verse:'paper',atlas:'atlas'}[view]||'detail'))}
function stash(refresh=true){
 if(!piece||inVisit||darkening())return;
 if(refresh)scrolls[view]=localView().scrollTop;
 db[piece.id]={view,mark,passage,scrolls,mode,eventNo,tieNo,tabBefore};
 writePref('bookmarks',db)
}
function route(push=false){
 const u=new URL(location.href);
 for(let key of ['poem','view','line','at','act','ask','part'])u.searchParams.delete(key);
 if(piece){
  u.searchParams.set('poem',piece.id);
  if(view!=='verse')u.searchParams.set('view',view);
  if(mark>=0)u.searchParams.set('line',mark+1);
  if(view==='atlas')u.searchParams.set('at',mode);
  if(isSong())u.searchParams.set('part',passage);
 }
 const state={sj:1,id:piece?.id||'',view,mark,passage,mode,eventNo,tieNo,tabBefore,scrolls,cat:current};
 try{history[push?'pushState':'replaceState'](state,'',u)}catch{}
}
function capture(){
 clearTimeout(tracker);if(!piece||inVisit||darkening())return;
 scrolls[view]=localView().scrollTop;
 tracker=setTimeout(()=>{stash();route()},230)
}
function colorStage(){
 const v=work().theme;
 document.body.dataset.reading=v;
 $('#reader').dataset.work=piece.id;
 $('#reader').dataset.form=piece.book;
 $('#reader').style.setProperty('--picture','url("../paint/'+piece.id+'.webp")');
 $('meta[name=theme-color]').content=getComputedStyle(document.body).getPropertyValue('--wash').trim()||'#f7efe1';
}
function updateTrail(){
 const prior=resumeL&&find(resumeL);
 const label=view==='atlas'?(sourcePlace==='shelf'?(current?'回到目录':'回到书架'):'回到'+views[tabBefore]):prior?'返回对读':bookTitle(piece.book);
 $('#return span').textContent=label;
 $('#return b').textContent=view==='atlas'?piece.title:prior?prior.title:isSong()?piece.n>0&&piece.author==='苏轼'?(piece.id==='s63'?'中秋':'苏轼词'):'卷首诸家':'五言绝句';
 $('#return').setAttribute('aria-label',view==='atlas'?label:prior?'返回对读《'+prior.title+'》':'返回'+label+'目录');
 $('#stage').setAttribute('aria-label',piece.author+'《'+piece.title+'》');
 $('#paper').setAttribute('aria-label',piece.title+'原文');
 $('#moving').hidden=view!=='verse';
 const active=view==='atlas'?({people:'person',map:'map',year:'year'}[mode]):'shelf';
 $$('#top nav button').forEach(b=>{if(b.id===active||b.dataset.panel===active)b.setAttribute('aria-current','page');else b.removeAttribute('aria-current')});
}
function partList(){
 return ['上阕','下阕','全词'].map((s,i)=>'<button aria-pressed="'+(i===passage)+'" data-passage="'+i+'">'+s+'</button>').join('')
}
function gate(title='入戏'){
 return '<button class="perform" data-panel="play">'+icon('stageGate')+'<b>'+title+'</b>'+icon('go')+'</button>'
}
function renderVerse(){
 const a=piece,w=work();
 $('#poemtitle').textContent=a.title;
 $('#period').textContent=isSong()?'宋词':'唐诗';
 $('#creator').textContent=period()+' · '+a.author;
 $('#parts').hidden=!isSong();
 $('#parts').innerHTML=isSong()?partList():'';
 $('#foreword').hidden=!a.proem;
 const pre=a.proem?(a.id==='s66'?'小序 · 参看另本':a.proem.length>17?'小序':a.proem):'';
 $('#foreword').innerHTML=a.proem?'<button data-panel="prelude">'+'<span>'+esc(pre)+'</span>'+icon('down','small')+'</button>':'';
 if(a.proem&&isSong()&&passage===2){
  $('#foreword').innerHTML='<details '+(a.id!=='s66'?'open':'')+'><summary>'+(a.id==='s66'?'小序 · 另本':'题序')+'</summary><p>'+esc(a.proem)+'</p></details>'
 }
 const lines=w.lines.map(([t],i)=>{
  if(isSong()&&passage!==2&&(passage===1?i<w.half:i>=w.half))return '';
  let soft=esc(t);
  if(t.length>11)soft=t.split(/(?<=[，！？。])/u).filter(Boolean).map(x=>'<span class="phrase">'+esc(x)+'</span>').join('<wbr>');
  return '<button class="line'+(mark===i?' chosen':'')+(i===w.half&&passage===2?' break':'')+'" data-line="'+i+'" aria-label="'+esc(t)+' 查看本句译注" title="查看本句译注"><span>'+soft+'</span></button>'
 }).join('');
 $('#verse').innerHTML=lines;
 $('#paper').className=isSong()?'long':'';
 $('#paper').classList.toggle('complete',passage===2&&isSong());
 $('#leafSource').textContent='选本与出处';
 $('#quickAct').title=$('#leafActions .perform').title='入戏 · '+w.act[0]+'，三幕独白';
 $('#leafActions .perform').setAttribute('aria-label','入戏 · '+w.act[0]+'，三幕独白');
}
function writeVerse(i,allowReturn=false){
 if(i<0||i>=work().lines.length)return;
 mark=i;syncHalf();
 if(allowReturn){navigate('verse',{jump:true});return}
 scrolls.verse=$('#paper').scrollTop;
 $$('#verse .line').forEach(b=>b.classList.toggle('chosen',Number(b.dataset.line)===i));
 navigate('notes',{jump:true});
}
function syncHalf(){if(isSong()&&mark>=0&&passage!==2)passage=mark>=work().half?1:0}
function switchHalf(one){
 if(!piece||!isSong())return;
 passage=one;if(mark>=0&&passage!==2&&(mark<work().half)!==(passage===0))mark=-1;
 scrolls.verse=0;delete scrolls.notes;renderVerse();$('#paper').scrollTop=0;
 stash();route();$('#parts [data-passage="'+one+'"]')?.focus({preventScroll:true})
}
function bringIntoView(container,child,center=false){
 if(!child||!container)return;
 const a=container.getBoundingClientRect(),b=child.getBoundingClientRect();
 const safe=Math.min(a.height*.1,26);
 if((b.top<a.top+safe||b.bottom>a.bottom-safe)&&b.height<a.height-2*safe)
  container.scrollTop+=b.top-a.top-(center?(a.height-b.height)/2:safe);
 else if(b.height>=a.height-2*safe)container.scrollTop+=b.top-a.top-safe
}
function citeLink(key){
 let item=citations[key];if(!item)return '';
 return '<a class="cite" href="'+item[1]+'" target="_blank" rel="noopener noreferrer">'+esc(item[0])+icon('arrow','small')+'</a>'
}
function refs(keys){return '<div class="citations">'+[...new Set(keys)].map(citeLink).join('')+'</div>'}
function engraved(title){return '<div class="rubric"><i></i>'+title+'<i></i></div>'}
function spotlight(){
 const w=work(),i=mark<0?w.spot:mark;
 return '<button class="pull" data-toverse="'+i+'">'+esc(w.lines[i][0])+icon('arrow','small')+'</button>'
}
function related(other){
 const a=find(other);
 return '<div class="further"><span>对读</span><button data-across="'+other+'">'+esc(shortName(a))+' <small>'+a.author+'</small>'+icon('go')+'</button></div>'
}
function passageLink(){
 return '<div class="retake"><button data-restore="verse">'+icon('back','small')+'回到原文</button><button data-panel="source">选本与出处 '+icon('arrow','small')+'</button></div>'
}
function renderNotes(){
 const w=work(),sing=isSong();
 let parts=w.lines.map(([s,t,n],i)=>{
  const second=i===w.half;
  const point=n.indexOf('：');
  return (sing&&(i===0||second)?engraved(i===0?'上阕':'下阕'):'')+
  '<section id="gloss'+i+'" class="gloss'+(i===mark?' current':'')+'" data-row="'+i+'"><button class="lemma" data-toverse="'+i+'" title="回到这一句原文">'+esc(s)+icon('arrow','small')+'</button><p>'+t+'</p><div class="word"><b>'+n.slice(0,point)+'</b>'+n.slice(point+1)+'</div><div class="glossAction"><button data-askline="'+i+'">'+icon('star','small')+'问这一句</button>'+
  '<button data-toverse="'+i+'">回原文 '+icon('go','small')+'</button></div></section>'
 }).join('');
 return '<div class="hanging"><h2>逐句译注</h2>'+(sing?'<div><button data-gloss="0">上阕</button><button data-gloss="'+w.half+'">下阕</button></div>':'')+'</div>'+parts+'<div class="endlinks"><button data-view="comment">继续读赏析 '+icon('go')+'</button></div>'
}
function detailBody(){
 const w=work(),a=piece,b=author();
 let content='';
 if(view==='notes')content=renderNotes();
 if(view==='comment'){
  content='<h2>'+w.read[0]+'</h2>'+spotlight()+'<p>'+w.read[1]+'</p><p>'+w.read[2]+'</p>'+related(w.other)+'<div class="endlinks"><button data-view="story">读背后的故事 '+icon('go')+'</button></div>';
 }
 if(view==='story'){
  content='<h2>'+w.story[0]+'</h2><p>'+w.story[1]+'</p><p>'+w.story[2]+'</p>'+
  '<div class="theatreLine">'+gate('入戏 · '+w.act[0])+'<small>三幕独白　文学演绎</small></div>'+
  '<div class="biog"><button class="subsec" data-atlas="people">'+a.author+' '+icon('nodes')+'</button><p>'+b.bio+'</p><button class="inText" data-atlas="map">在地图与年表中看这篇'+icon('go','small')+'</button></div>'+
  '<h3>资料与对读</h3>'+refs(w.refs.concat(b.refs))
 }
 $('#detail').innerHTML='<div class="prose">'+passageLink()+'<div class="biblio">'+a.author+'　/　'+esc(shortName(a))+'</div>'+content+'</div>'
}
function navigate(tab,opt={}){
 if(!piece||!views[tab])return;
 hidePlayer();clearTimeout(tracker);
 if(!opt.load){scrolls[view]=localView().scrollTop;stash(false)}
 if(view==='atlas'&&tab!=='atlas'&&!opt.load)tabBefore='verse';
 if(tab==='atlas'&&view!=='atlas'&&!opt.load){tabBefore=view;sourcePlace=''}
 const old=view;view=tab;
 if(opt.mode)mode=opt.mode;
 if(!labels[mode])mode='people';
 const w=work();
 if(view==='notes'&&isSong()&&passage===1&&mark<0&&scrolls.notes==null)opt.start=w.half;
 inVisit=true;
 document.body.dataset.view=tab;
 $('#reader').dataset.view=tab;
 $('#paper').hidden=tab!=='verse';$('#detail').hidden=tab==='verse'||tab==='atlas';$('#atlas').hidden=tab!=='atlas';
 $$('#readingNav [data-view]').forEach(b=>{if(tab===b.dataset.view)b.setAttribute('aria-current','page');else b.removeAttribute('aria-current')});
 if(tab==='verse'){syncHalf();renderVerse()}
 else if(tab==='atlas')renderAtlas();
 else detailBody();
 updateTrail();const area=localView();
 area.scrollTop=opt.reset?0:scrolls[tab]||0;
 if(tab==='verse'&&mark>=0)bringIntoView(area,$('#verse .chosen'),true);
 if(tab==='notes'&&(opt.jump||opt.start!=null||scrolls[tab]===undefined)){
  let idx=opt.start??mark;
  if(idx>=0){const target=$('#gloss'+idx);if(target){
    area.scrollTop=0;
    if(opt.start!=null){const head=target.previousElementSibling||target;area.scrollTop=head.getBoundingClientRect().top-area.getBoundingClientRect().top-10}
    else bringIntoView(area,target,true)
   }}
 }
 if(tab==='atlas'&&(opt.reset||old!==tab))area.scrollTop=scrolls.atlas||0;
 if(!reduced&&tab!=='verse'&&tab!=='atlas')area.animate([{opacity:.1,transform:'translateY(7px)'},{opacity:1,transform:'none'}],{duration:360,easing:'ease-out'});
 if(tab==='atlas')playFilm(false);else playFilm(motion);
 document.title=piece.title+' · '+piece.author+' · '+views[view]+' | 诗境';
 inVisit=false;
 if(!opt.nosave){stash();route(!!opt.push)}
 if(!opt.load){
  let focus=opt.focus||'#readingNav [aria-current]';
  if(tab==='notes'&&opt.jump)focus='#gloss'+mark+' .lemma';
  if(tab==='verse'&&mark>=0&&opt.jump)focus='#verse .chosen';
  $(focus)?.focus({preventScroll:true})
 }
}
function atlasTab(which){
 if(!piece){
  let q=(recent||[]).map(find).find(Boolean)||find('s63');
  goPiece(q.id,{view:'atlas',mode:which,fromHome:true});
 }else{scrolls.atlas=0;navigate('atlas',{mode:which,reset:true})}
}

function startPlate(){
 const a=piece,w=work(),vid=$('#film');
 vid.onloadedmetadata=null;vid.pause();vid.hidden=!a.score;$('#sky').hidden=!!a.score;motion=!reduced;
 $('#reader').className=w.theme;
 colorStage();
 if(a.score){
  vid.muted=vid.defaultMuted=vid.loop=vid.playsInline=true;vid.preload='auto';
  const s=a.score;
  vid.poster='paint/'+a.id+'.webp';
  vid.src=(s==='moon'?'film/':'reader/')+s+'.mp4';
  vid.onloadedmetadata=()=>{if(piece?.score===s&&music.key===s&&music.playing)vid.currentTime=music.seconds();if(!motion)vid.currentTime=.04};
  vid.load()
 }else if(vid.hasAttribute('src')){vid.removeAttribute('src');vid.removeAttribute('poster');vid.load()}
 updateMotion(!reduced);
}
function goPiece(id,opt={}){
 const a=find(id);if(!a||art.speed)return;
 clearTimeout(tracker);
 const prev=piece;
 if(prev){stash();if(!opt.pop)route()}
 if(!piece)origin=document.activeElement;
 hidePlayer();hideDrawer(false);if(!$('#theatre').hidden)endPlay(false);
 if(!opt.across)resumeL=null;
 if(opt.across&&prev)resumeL=prev.id;
 sourcePlace=opt.fromHome?'shelf':'';
 piece=a;const T=a.book==='tang',w=work();
 const back=opt.resume?stateFor(id):opt;
 view=views[back.view]?back.view:'verse';
 passage=(!T&&[0,1,2].includes(back.passage))?back.passage:a.id==='s63'?1:0;
 mark=Number.isInteger(back.mark)&&w.lines[back.mark]?back.mark:-1;syncHalf();
 scrolls={...(back.scrolls||{})};mode=labels[back.mode]?back.mode:'people';
 eventNo=Number.isInteger(back.eventNo)?back.eventNo:(a.id==='s71'?2:0);tieNo=back.tieNo===1?1:0;
 tabBefore=views[back.tabBefore]&&back.tabBefore!=='atlas'?back.tabBefore:'verse';
 const leaf=$('#reader');leaf.dataset.view=view;leaf.hidden=false;
 const ep=Math.floor(leaves[a.book].indexOf(a)/6);
 page[a.book]=ep;writePref('catalog',page);
 if(current&&current!==a.book){current=a.book;document.body.dataset.open=current;art.which=T?0:1;art.repaint()}
 if(current)renderList();
 $('#scroll').hidden=true;$('#scroll').inert=true;$('#diptych').inert=true;
 startPlate();updateMark();
 $('#previousPoem').disabled=a===leaves[a.book][0];
 $('#nextPoem').disabled=a===leaves[a.book].at(-1);
 recent=[a.id,...recent.filter(k=>k!==a.id)].slice(0,22);writePref('recent',recent);
 if(opt.silent){music.key=songOf(a);music.offset=0;music.show()}
 else music.play(songOf(a));
 navigate(view,{load:true,push:!opt.pop&&!opt.direct&&(!prev||prev.id!==id),jump:mark>=0&&!opt.resume&&view==='notes'});
 if(!reduced&&prev&&prev.id!==a.id)leaf.animate([{opacity:.58},{opacity:1}],{duration:480});
 $('#return').focus({preventScroll:true});
 if(opt.act)beginPlay(opt.act-1);else if(opt.ask)panel('ask')
}
function nextJumpBack(){
 if(view==='atlas'&&sourcePlace==='shelf'){hidePiece(true);return}
 if(view==='atlas'){navigate(tabBefore);return}
 if(view!=='verse'){navigate('verse',{jump:mark>=0});return}
 if(resumeL){let id=resumeL;resumeL=null;goPiece(id,{resume:true});return}
 hidePiece(true,true)
}
function hidePiece(focus=true,forceBook=false,pop=false){
 if(!piece)return;
 const a=piece;
 clearTimeout(tracker);stash();
 hidePlayer();hideDrawer(false);if(!$('#theatre').hidden)endPlay(false);
 $('#film').pause();$('#film').onloadedmetadata=null;piece=null;
 $('#reader').hidden=true;$('#scroll').hidden=!current;$('#scroll').inert=false;$('#diptych').inert=!!current;
 delete document.body.dataset.reading;delete document.body.dataset.view;
 document.body.classList.remove('motion-paused');
 document.title='诗境 · 唐诗三百首与宋词三百首';
 $('meta[name=theme-color]').content='#f7efe1';
 $('#stage').setAttribute('aria-label','诗境书架');
 $$('#top nav button').forEach(b=>b.id==='shelf'?b.setAttribute('aria-current','page'):b.removeAttribute('aria-current'));
 if(!pop)route();
 if(current){renderList();art.parts=[$('.inscription'),$('.sectionhead'),$('.fillet'),...$$('.entry'),$('.pager')]}
 if(!current&&forceBook){showBook(a.book);return}
 if(music.playing||music.hardOff)music.play('home');else {music.key='home';music.show()}
 art.repaint();
 if(focus){const target=current?$('#entries [data-poem="'+a.id+'"]')||$('#closebook'):$('[data-book="'+a.book+'"]');target.focus({preventScroll:true})}
}
function updatePrefMotion(reduce){
 reduced=reduce;$('#still').checked=reduced;document.body.classList.toggle('still',reduced);
 if(piece){updateMotion(!reduced);if(view==='atlas')playFilm(false)}
 art?.repaint()
}
function toggleKeep(){
 if(!piece)return;const is=pinned.includes(piece.id);
 pinned=is?pinned.filter(i=>i!==piece.id):[piece.id,...pinned];
 const stored=writePref('keep',pinned);updateMark();
 notifyBrief((is?'已取消收藏':'已收入我的书房')+(stored?'':'，仅本次有效'))
}
function getDeep(){
 const q=new URL(location.href).searchParams;
 const id=q.get('poem');if(!find(id))return;
 let view=q.get('view')||'verse',mode=q.get('at')||'people';
 if(labels[view]){mode=view;view='atlas'}
 goPiece(id,{view,mode,mark:Number(q.get('line'))-1,passage:q.has('part')?Number(q.get('part')):null,direct:true,silent:true,act:Math.min(3,Math.max(0,Number(q.get('act'))||0)),ask:q.has('ask')})
}
function eventClick(e){
 const b=e.target.closest('button');if(!b||b.disabled)return;
 const d=b.dataset;
 if(d.poem)return goPiece(d.poem,{resume:d.resume!==undefined});
 if(d.panel)return panel(d.panel);
 if(!piece)return;
 if(d.across)return goPiece(d.across,{across:true});
 if(d.material!==undefined)return openEdition();
 if(d.passage!==undefined)return switchHalf(Number(d.passage));
 if(d.line!==undefined)return writeVerse(Number(d.line));
 if(d.toverse!==undefined){hideDrawer(false);return writeVerse(Number(d.toverse),true)}
 if(d.askline!==undefined){mark=Number(d.askline);syncHalf();$$('.gloss').forEach(el=>el.classList.toggle('current',Number(el.dataset.row)===mark));stash();route();return panel('ask')}
 if(d.gloss!==undefined){$('#detail').scrollTop+=($('#gloss'+d.gloss).getBoundingClientRect().top-$('#detail').getBoundingClientRect().top)-14;return}
 if(d.backcomp!==undefined){const prev=resumeL;resumeL=null;return goPiece(prev,{resume:true})}
 if(d.atlas)return atlasTab(d.atlas);
 if(d.place!==undefined)return chooseTime(Number(d.place));
 if(d.tie!==undefined)return chooseTie(Number(d.tie));
 if(d.view||d.restore){const t=d.view||d.restore;if(t==='notes'&&view==='verse'&&mark<0)delete scrolls.notes;return navigate(t,{jump:mark>=0&&['notes','verse'].includes(t),reset:!d.restore&&t!==view&&t!=='verse'&&t!=='notes'})}
}
function escKey(){
 if(!$('#drawer').hidden)hideDrawer();else if(!$('#theatre').hidden)endPlay();
 else if(!$('#player').hidden){hidePlayer();$('#cue').focus({preventScroll:true})}
 else if(piece)nextJumpBack();
 else if(current)foldBook()
}
function keys(e){
 if(e.key==='Escape'){e.preventDefault();escKey();return}
 const modal=!$('#drawer').hidden?$('#sheet'):!$('#theatre').hidden?$('#theatre'):!$('#player').hidden?$('#player'):null;
 if(modal){
  if(e.key==='Tab'){
   const list=$$('button:enabled,a[href],input,summary,[tabindex="0"]',modal).filter(el=>el.getClientRects().length);
   const first=list[0],last=list.at(-1),active=document.activeElement;
   if(!modal.contains(active)||active===last&&!e.shiftKey){e.preventDefault();first?.focus()}
   else if(active===first&&e.shiftKey){e.preventDefault();last?.focus()}
  }
  if(modal.id==='theatre'&&!e.repeat&&(e.key==='ArrowRight'||e.key==='ArrowLeft')){
   e.preventDefault();$(e.key==='ArrowRight'?'#nextBeat':'#backBeat').click()
  }
  return
 }
 if(e.ctrlKey||e.metaKey||e.altKey||e.shiftKey||e.repeat||art.speed||e.target.matches('textarea,input,select'))return;
 if(e.key==='ArrowLeft'||e.key==='ArrowRight'){
  const d=e.key==='ArrowLeft'?-1:1;e.preventDefault();
  if(piece&&view==='atlas'){const end=timeline().length-1;chooseTime(Math.max(0,Math.min(end,eventNo+d)))}
  else if(piece)nextLeaf(d);else if(current)flipPage(d);else $$('[data-book]')[d===1?1:0].focus()
 }
 if(e.key==='/'){e.preventDefault();panel('search')}
}
function wire(){
 music.prepare();updatePrefMotion(reduced);
 $('#still').onchange=e=>{writePref('still',e.target.checked);updatePrefMotion(e.target.checked)};
 reducedQuery.addEventListener?.('change',e=>{if(readPref('still',null)===null)updatePrefMotion(e.matches)});
 art=new PageArt({mutedMotion:()=>reduced,done:rollComplete,beat:t=>music.ticker(t)});
 $$('[data-book]').forEach(b=>b.onclick=()=>showBook(b.dataset.book));
 $$('[data-home]').forEach(b=>b.onclick=goHome);
 $('#closebook').onclick=foldBook;$('#earlier').onclick=()=>flipPage(-1);$('#later').onclick=()=>flipPage(1);
 if('IntersectionObserver' in window){
  const pinnedEntry=new IntersectionObserver(items=>{
   const last=items.at(-1);
   $('#quickAct').hidden=last.intersectionRatio>.96;
  },{root:$('#paper'),threshold:[0,.96,.98,1]});
  pinnedEntry.observe($('#leafActions .perform'));
 }
 $('#moving').onclick=()=>updateMotion(!motion);
 $('#previousPoem').onclick=()=>nextLeaf(-1);$('#nextPoem').onclick=()=>nextLeaf(1);
 $('#film').onerror=()=>{if(!piece?.score)return;$('#film').hidden=true;$('#sky').hidden=false;$('#moving').hidden=true};
 $('#return').onclick=()=>{if(view==='atlas')nextJumpBack();else if(resumeL){const id=resumeL;resumeL=null;goPiece(id,{resume:true})}else hidePiece(true,true)};
 $('#leafSource').onclick=()=>panel('source');$('#keep').onclick=toggleKeep;
 $('#outside').onclick=$('#dismiss').onclick=()=>hideDrawer();
 $('#nextBeat').onclick=nextBeat;$('#backBeat').onclick=prevBeat;$('#exitAct').onclick=()=>endPlay();
 $('#musicInAct').onclick=()=>{music.toggle();actSound()};
 $('#inner').addEventListener('click',drawerClick);
 $$('#paper,#detail,#atlas').forEach(el=>el.addEventListener('scroll',()=>{if(piece&&localView()===el)capture()},{passive:true}));
 document.addEventListener('click',eventClick);document.addEventListener('keydown',keys);
 window.addEventListener('pagehide',()=>stash());
 window.addEventListener('popstate',e=>{
  const r=e.state;hideDrawer(false);if(!$('#theatre').hidden)endPlay(false);
  if(r?.sj&&r.id){goPiece(r.id,{...r,pop:true});return}
  if(piece)hidePiece(true,false,true);else getDeep()
 });
 window.addEventListener('resize',()=>{if(piece&&view==='atlas'&&mode==='map'){clearTimeout(window.plateSize);window.plateSize=setTimeout(()=>{if($('#geoStage'))plotMap()},125)}});
 let contact=null;
 $('#scroll').addEventListener('touchstart',e=>{const a=e.touches[0];contact=e.touches.length===1?[a.clientX,a.clientY]:null},{passive:true});
 $('#scroll').addEventListener('touchend',e=>{if(!contact||!e.changedTouches.length)return;const a=e.changedTouches[0],dx=a.clientX-contact[0],dy=a.clientY-contact[1];if(Math.abs(dx)>56&&Math.abs(dx)>Math.abs(dy)*1.4)flipPage(dx<0?1:-1);contact=null},{passive:true});
 const plates=['tang','song'].map(n=>{let img=new Image();img.src='art/'+n+'.webp';return img});
 const ready=[...plates,$('#book')].map(p=>p.decode().catch(()=>{}));
 Promise.all([...ready,document.fonts.ready]).then(()=>{document.body.classList.add('ready');art.resize();if(!music.hardOff&&!piece)music.load('home').catch(()=>{})});
 routeInit();poemLights()
}
function routeInit(){if(new URL(location.href).searchParams.has('poem'))getDeep();else route()}

function poemLights(){
 const can=$('#dust');
 const upright=matchMedia('(max-aspect-ratio:9/10),(max-width:640px) and (min-height:550px)');
 let ctx=can.getContext('2d'),W=0,H=0,dpi=0,prev=0,life=0;
 // Keep the atmosphere of each painting independent of the paper colour.
 const scenes={
  t1:'sun',t2:'bamboo',t3:'sun',t4:'sun',t5:'snow',t6:'petals',t7:'snow',t8:'water',
  t10:'moon',t11:'sun',t12:'water',t13:'sun',t14:'bamboo',t15:'bamboo',t16:'sun',
  t17:'bamboo',t18:'sun',t19:'kitchen',t20:'moon',t22:'red',t23:'stove',t24:'sun',
  t25:'autumn',t26:'bamboo',t27:'sun',t28:'petals',t29:'stars',
  s1:'drizzle',s2:'catkins',s3:'autumn',s4:'autumn',s5:'petals',s6:'sun',s7:'sun',
  s8:'catkins',s9:'petals',s10:'moon',s11:'petals',s12:'petals',s64:'catkins',
  s65:'water',s66:'stars',s67:'moon',s68:'catkins',s69:'water',s70:'rain',s71:'moon',s72:'red'
 };
 function hearth(stove,s,portrait){
  // The hearth and tea cups are painted at different coordinates in the two scrolls.
  const ratio=portrait?618/1254:1254/618, sw=Math.max(W,H*ratio),sh=sw/ratio;
  const x=f=>sw*f-(sw-W)*(portrait?.5:stove?.75:.69);
  const y=f=>sh*f-(sh-H)*(portrait?.11:stove?.68:.22);
  ctx.save();ctx.globalCompositeOperation='screen';
  if(stove||portrait){
   const sx=x(portrait?(stove?.861:.899):.9),sy=y(portrait?(stove?.235:.201):.703);
   const ember=.19+.035*Math.sin(s*4.3)+.041*Math.cos(s*8)+.027*Math.cos(s*17.3);
   gleam(ctx,sx,sy,sw*(portrait?.145:.063),'255,89,10',ember,.72);
   gleam(ctx,sx,sy,sw*(portrait?.037:.022),'255,180,65',ember+.07,.61)
  }
  const cupx=portrait?(stove?.62:.57):stove?.62:.66,cupy=portrait?(stove?.236:.339):stove?.653:.343;
  const reach=sh*(portrait?.099:.28);
  for(let i=0;i<16;i++){
   const u=frac(i*.618+s*(.21+.051*rnd(i))),k=.6+.54*rnd(i*3);
   const xx=x(cupx)+reach*(.06*Math.sin(2*s+u*9+k)+u*.114*Math.sin(6*u-s*1.25+i*.29));
   const yy=y(cupy)-reach*u;
   gleam(ctx,xx,yy,(.04+u*.083)*reach*k,'255,232,194',.09*Math.sin(Math.PI*u),1.6)
  }
  if(stove){
   const limit=portrait?.511:.48,floor=portrait?.205:.558;
   for(let i=0;i<55;i++){
    const u=frac(rnd(i*7)+s*(.136+rnd(i)*.21)),f=rnd(i*93+.235),r=.53+1.52*rnd(i*1.3);
    const xx=x(.034+f*(limit-.085)+.021*Math.sin(s+i)),yy=y(u*floor);
    ctx.globalAlpha=(.25+.49*rnd(i*11))*Math.sin(Math.PI*u);
    ctx.fillStyle='#e3f1ff';ctx.beginPath();ctx.arc(xx,yy,r,0,TAU);ctx.fill()
   }
  }
  ctx.restore()
 }
 function tick(s){
  const act=!$('#theatre').hidden;
  if(!piece||view==='atlas'||!motion||document.hidden||piece.score&&!act){
   if(W){can.width=1;can.height=1;W=0}return
  }
  const width=can.clientWidth,height=can.clientHeight,scale=Math.min(window.devicePixelRatio||1,1.5);
  if(width<1||height<1)return;
  if(W!==width||H!==height||scale!==dpi){
   W=width;H=height;dpi=scale;ctx=area(can,W,H,1.5)
  }
  ctx.clearRect(0,0,W,H);
  const portrait=upright.matches;
  const scene=act?'sun':(piece.id==='t4'&&portrait?'drizzle':scenes[piece.id]);
  const seed=(piece.book==='song'?313:251)+parseInt(piece.id.slice(1),10)*.17;
  const rain=scene==='rain'||scene==='drizzle',fine=scene==='drizzle';
  const leaf=scene==='bamboo'||scene==='autumn'||scene==='red';
  const flower=scene==='petals',floss=scene==='catkins',snow=scene==='snow';
  const kitchen=scene==='stove'||scene==='kitchen';
  const tiny=scene==='stars',wave=scene==='water';
  if(kitchen&&view==='verse')hearth(scene==='stove',s,portrait);
  const n=act?10:rain?(fine?112:92):snow?57:floss?31:flower?16:leaf?14:kitchen?7:wave?37:24;
  const wind=.62*Math.sin(.73*s+seed)+.28*Math.sin(.94*s+.85);
  for(let i=0;i<n;i++){
   const r=rnd(i+seed),c=rnd(i*7.1+34+seed),v=rnd(i*73.2+.23+seed);
   const speed=rain?(fine?.354:.62):snow?.071:floss?.038:leaf||flower?.057:.023;
   const u=frac(c+s*speed*(.71+v*.69)),ease=Math.sin(u*Math.PI);
   const fly=leaf||floss||snow||flower;
   const ax=rain?-(fine?.065:.19)*u:fly?.041*Math.sin(s*(.61+r*.29)+v*9)+wind*.031:.017*Math.sin(s*.36+v*8);
   const x=W*((portrait?-.06:.17)+(portrait?1.12:.91)*frac(r+ax)),y=H*u;
   const k=(portrait?.79:1)*(.37+.67*v);
   if(rain){
    const len=(fine?9:17)*(.63+v),dx=len*(fine?.12:.366);
    const a=(.085+.37*r)*ease;
    line(ctx,[x,y,x-dx,y+len],'rgba(255,252,221,'+a+')',.55+.69*v);
    if(fine&&piece.id!=='t4'&&i%9===0)petal(ctx,x,y,.44*k,u*7+i,3*u+i,ease*.76);
   }else if(snow||floss){
    const f=floss?.64:.9;
    ctx.save();ctx.translate(x,y+(floss?Math.sin(6*u+i+s)*16:0));
    ctx.globalAlpha=(.36+.59*r)*ease*f;
    if(floss){ctx.rotate(s+i);gleam(ctx,0,0,7*k,'255,255,239',.72);line(ctx,[-3*k,-1.4*k,0,1,3*k,-2*k],'#fff9e6',.86)}
    ctx.fillStyle=floss?'#fffaeb':'#f6fbff';ctx.beginPath();ctx.arc(0,0,(floss?1.31:2.72)*k,0,TAU);ctx.fill();
    ctx.restore()
   }else if(flower){
    petal(ctx,x,y,.75*k,Math.sin(8*u+i)*1.13+u*4.5,13*u+i,ease*(.48+.43*v))
   }else if(leaf){
    ctx.save();ctx.translate(x,y);ctx.rotate(s*(.47+.3*v)+i+Math.sin(i+u*7));
    const slim=scene==='bamboo';
    ctx.scale((slim?6:5)*k,(slim?1.42:3.1)*k*(.15+.85*Math.abs(Math.cos(12*u+i))));
    ctx.globalAlpha=(.45+.43*c)*ease;
    ctx.fillStyle=slim?(c>.43?'#c9bd61':'#72804b'):scene==='red'?(c>.56?'#d64b2a':'#a63228'):(c>.49?'#e9a445':'#da843c');
    ctx.beginPath();ctx.moveTo(-1,.29);ctx.quadraticCurveTo(-.15,-1.61,1,0);ctx.quadraticCurveTo(.43,.97,-1,.29);ctx.fill();
    ctx.restore()
   }else if(wave){
    const fall=.5+.5*Math.sin(i*4.2+s*(.8+v*1.3)),ym=H*(portrait?.265+.42*c:.59+.25*c);
    const xm=W*(portrait?.11+.68*r:.38+.57*r)+Math.sin(.77*s+i)*5;
    const a=.38*fall**3*(1-Math.abs(c-.5));
    gleam(ctx,xm,ym,12*k,'255,241,194',a,.13);
    line(ctx,[xm-4*k,ym,xm+4*k,ym],'rgba(255,251,228,'+a+')',.83);
   }else{
    const cx=tiny?W*r:x,cy=tiny?H*c*(portrait?.126:.28):H-y;
    const v1=(.5+Math.sin(s*(1.1+v)+i*45)*.48);
    const bright=(tiny?.84:.4)*(tiny?1:ease)*v1;
    const color=(tiny||scene==='moon')?'222,238,255':'255,218,137';
    gleam(ctx,cx,cy,(tiny?3.5:8)*k,color,bright);
    ctx.fillStyle='rgba('+color+','+unit(bright*(tiny?1.1:1.65))+')';
    ctx.beginPath();ctx.arc(cx,cy,(tiny?1.18:1.72)*k,0,TAU);ctx.fill()
   }
  }
 }
 function draw(t){
  requestAnimationFrame(draw);if(t-prev<39)return;
  if(motion&&!document.hidden)life+=Math.min(t-prev,85)/1000;
  prev=t;tick(life)
 }
 requestAnimationFrame(draw)
}

document.addEventListener("keydown",()=>document.body.classList.add("keys"),{capture:true});document.addEventListener("pointerdown",()=>document.body.classList.remove("keys"),{capture:true});
wire()
