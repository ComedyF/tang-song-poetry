'use strict';
const views={verse:'原文',notes:'译注',comment:'赏析',story:'故事',atlas:'时空'};
const labels={people:'人物',map:'地图',year:'年表'};
const work=()=>lore[piece.id],author=()=>persons[piece.author],period=()=>piece.book==='tang'?'唐':'宋',isSong=()=>piece.book==='song';
const db=readPref('bookmarks',{}),stateFor=id=>db[id]??{};
const shortName=pageName;
let view='verse',mark=-1,scrolls={},mode='people',eventNo=0,tieNo=0,tabBefore='verse',resumeL=null,tracker=null,frame=0,inVisit=false;
function localView(){return $('#'+({verse:'paper',atlas:'atlas'}[view]||'detail'))}
function stash(refresh=true){
 if(!piece||inVisit||darkening())return;
 if(refresh)scrolls[view]=localView().scrollTop;
 db[piece.id]={view,mark,passage,scrolls,mode,eventNo,tieNo,tabBefore};
 writePref('bookmarks',db)
}
function route(push=false){
 if(tour.active)return;
 const u=tour.cleanURL();
 for(let key of ['poem','view','line','at','act','ask','part'])u.searchParams.delete(key);
 if(piece){
  u.searchParams.set('poem',piece.id);
  if(view!=='verse')u.searchParams.set('view',view);
  if(mark>=0)u.searchParams.set('line',mark+1);
  if(view==='atlas')u.searchParams.set('at',mode);
  if(isSong())u.searchParams.set('part',passage);
 }
 const state={sj:1,id:piece?.id||'',view,mark,passage,mode,eventNo,tieNo,tabBefore,scrolls,cat:current,folio:page[current],originIndex:tour.parent};
 try{history[push?'pushState':'replaceState'](state,'',u)}catch{}
}
function capture(){
 clearTimeout(tracker);if(!piece||inVisit||darkening())return;
 scrolls[view]=localView().scrollTop;
 tracker=setTimeout(()=>{stash();route()},230)
}
function colorStage(){
 const v=work().theme,stage=$('#reader'),[x,y,wide]=work().framing||[];
 stage.style.setProperty('--wide-y',wide==null?'':wide+'%');
 if(x){
  stage.style.setProperty('--art-x',x+'%');
  stage.style.setProperty('--art-y',y+'%');
  stage.style.setProperty('--fy',Math.max(24,Math.min(73,50+(y-43)*1.28))+'%')
 }else for(const prop of ['--art-x','--art-y','--fy'])stage.style.removeProperty(prop);
 document.body.dataset.reading=v;
 $('#reader').dataset.work=piece.id;
 $('#reader').dataset.form=piece.book;
 $('#reader').dataset.edition=piece.pack?'full':'original';
 $('#reader').dataset.scene=work().scene||'';
 $('#reader').dataset.name=piece.title.length>12?'long':piece.title.length>7?'medium':piece.title.length>5?'six':'short';
 $('#reader').style.setProperty('--picture','url("../paint/'+piece.id+'.webp")');
 $('meta[name=theme-color]').content=getComputedStyle(document.body).getPropertyValue('--wash').trim()||'#f7efe1';
}
function updateTrail(){
 const prior=resumeL&&find(resumeL);
 const label=view==='atlas'?'回到'+views[tabBefore]:prior?'返回对读':tour.parent?'返回'+labels[tour.parent.tab]:bookTitle(piece.book);
 $('#return span').textContent=label;
 $('#return b').textContent=view==='atlas'?piece.title:prior?prior.title:tour.parent?(tour.parent.pick||piece.author):isSong()?(piece.id==='s63'?'中秋':piece.author+'词'):piece.form;
 $('#return').setAttribute('aria-label',view==='atlas'?label:prior?'返回对读《'+prior.title+'》':tour.parent?label:'返回'+label+'目录');
 $('#stage').setAttribute('aria-label',piece.author+'《'+piece.title+'》');
 $('#paper').setAttribute('aria-label',piece.title+'原文');
 $('#moving').hidden=view!=='verse';
 tour.highlight('shelf');
}
function partList(){
 return phraseList(piece).map((s,i)=>'<button aria-pressed="'+(i===passage)+'" data-passage="'+i+'">'+s+'</button>').join('')
}
function gate(title='入戏'){
 return '<button class="perform" data-panel="play">'+icon('stageGate')+'<b>'+title+'</b>'+icon('go')+'</button>'
}
function renderVerse(){
 const a=piece,w=work();
 $('#poemtitle').textContent=a.title;
 $('#period').textContent=isSong()?'宋词':'唐诗';
 $('#creator').textContent=period()+' · '+a.author+(uncertain[a.id]?'＊':'');
 $('#creator').title=uncertain[a.id]||'查看人物与关系';

 $('#parts').hidden=!a.cuts.length;
 $('#byline').classList.toggle('many',a.cuts.length>1);
 $('#parts').innerHTML=isSong()?partList():'';
 $('#foreword').hidden=!a.proem;
 const pre=a.proem?(a.proem.length>17?'小序':a.proem):'';
 $('#foreword').innerHTML=a.proem?'<button data-panel="prelude">'+'<span>'+esc(pre)+'</span>'+icon('down','small')+'</button>':'';
 if(a.proem&&isSong()&&a.cuts.length&&fullVerse()){
  $('#foreword').innerHTML='<details open><summary>题序</summary><p>'+esc(a.proem)+'</p></details>'
 }
 const lines=w.lines.map(([t],i)=>{
  if(!partAt(i))return '';
  let soft=esc(t);
  if(t.length>11||a.pack&&!isSong())soft=t.split(/(?<=[，！？。；：])/u).filter(Boolean).map(x=>'<span class="phrase">'+esc(x)+'</span>').join('<wbr>');
  return '<button class="line'+(mark===i?' chosen':'')+(a.cuts.includes(i)&&fullVerse()?' break':'')+'" data-line="'+i+'" aria-label="'+esc(t)+' 查看本句译注" title="查看本句译注"><span>'+soft+'</span></button>'
 }).join('');
 $('#verse').innerHTML=lines;
 $('#paper').className=isSong()?'long':a.pack?(w.lines.length<=2?'couplets':'long metered'):'';
 $('#paper').classList.toggle('roomy',!isSong()&&!!a.pack&&w.lines.length>=5);
 $('#paper').classList.toggle('even',!isSong()&&!!a.pack&&w.lines.every(([t])=>/^[^，。！？]{5,7}[，。！？][^，。！？]{5,7}[，。！？]$/u.test(t)));
 $('#paper').classList.toggle('complete',!!a.cuts.length&&fullVerse());
 $('#leafSource').textContent='选本与出处';
 frameText();
 $('#quickAct').title=$('#leafActions .perform').title='入戏 · '+w.act[0]+'，三幕独白';
 $('#leafActions .perform').setAttribute('aria-label','入戏 · '+w.act[0]+'，三幕独白');
}
// Navigation can change the page twice before the intersection callback runs.
function markEntrance(){
 if(!piece||view!=='verse'||darkening())return;
 const rect=$('#leafActions .perform').getBoundingClientRect(),frame=$('#paper').getBoundingClientRect();
 const overlap=Math.max(0,Math.min(frame.bottom,rect.bottom)-Math.max(frame.top,rect.top));
 $('#quickAct').hidden=rect.height>0&&overlap>rect.height*.96
}
function frameText(){
 markEntrance();
 const reader=$('#reader');
 if(!piece?.pack||view!=='verse')return;
 const paper=$('#paper'),top=$('#headline').getBoundingClientRect().top-paper.getBoundingClientRect().top+paper.scrollTop;
 reader.style.setProperty('--breath',Math.max(0,Math.round(top)-13)+'px')
}
function writeVerse(i,allowReturn=false){
 if(i<0||i>=work().lines.length)return;
 mark=i;syncHalf();
 if(allowReturn){navigate('verse',{jump:true});return}
 scrolls.verse=$('#paper').scrollTop;
 $$('#verse .line').forEach(b=>b.classList.toggle('chosen',Number(b.dataset.line)===i));
 navigate('notes',{jump:true});
}
function syncHalf(){if(mark>=0&&!fullVerse())passage=whichPart(mark)}
function switchHalf(one){
 if(!piece||!phraseList(piece)[one])return;
 passage=one;if(mark>=0&&!partAt(mark))mark=-1;
 scrolls.verse=0;delete scrolls.notes;renderVerse();$('#paper').scrollTop=0;markEntrance();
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
function editionPage(key){
 const match=/^pg([ST][0-9]+)-([0-9]+)$/.exec(key);
 if(!match||!facsimiles[match[1]])return;
 const [name,path]=facsimiles[match[1]];
 return [name+' · 影印第 '+match[2]+' 页',path+match[2]]
}
function citeLink(key){
 const item=citations[key]||editionPage(key);if(!item)return '';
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
 const w=work(),partsList=phraseList(piece).slice(0,-1),starts=piece.cuts.length?[0,...piece.cuts]:[];
 let parts=w.lines.map(([s,t,n],i)=>{
  const section=starts.indexOf(i);
  const point=n.indexOf('：');
  return (section>=0?engraved(partsList[section]):'')+
  '<section id="gloss'+i+'" class="gloss'+(i===mark?' current':'')+'" data-row="'+i+'"><button class="lemma" data-toverse="'+i+'" title="回到这一句原文">'+esc(s)+icon('arrow','small')+'</button><p>'+t+'</p><div class="word"><b>'+n.slice(0,point)+'</b>'+n.slice(point+1)+'</div><div class="glossAction"><button data-askline="'+i+'">'+icon('star','small')+'问这一句</button>'+
  '<button data-toverse="'+i+'">回原文 '+icon('go','small')+'</button></div></section>'
 }).join('');
 const jumps=starts.map((idx,j)=>'<button data-gloss="'+idx+'">'+partsList[j]+'</button>').join('');
 return '<div class="hanging'+(starts.length>2?' many':'')+'"><h2>逐句译注</h2>'+(jumps?'<div>'+jumps+'</div>':'')+'</div>'+parts+'<div class="endlinks"><button data-view="comment">继续读赏析 '+icon('go')+'</button></div>'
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
 if(tab==='atlas'&&view!=='atlas'&&!opt.load)tabBefore=view;
 const old=view;view=tab;
 if(opt.mode)mode=opt.mode;
 if(!labels[mode])mode='people';
 const w=work();
 if(view==='notes'&&partHead()>0&&mark<0&&scrolls.notes==null)opt.start=partHead();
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
 if(tab==='verse')markEntrance();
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
 // Only links within the reading page can change the current work's 时空 view.
 if(!piece||!Object.hasOwn(labels,which))return;
 scrolls.atlas=0;navigate('atlas',{mode:which,reset:true})
}

function startPlate(){
 const a=piece,w=work(),vid=$('#film');
 vid.onloadedmetadata=null;vid.pause();vid.hidden=!a.score;$('#sky').hidden=!!a.score;motion=!reduced;
 $('#reader').className=a.pack&&w.theme==='moon'?'twilight':w.theme;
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
 cancelOpening();
 if(!lore[id])return openReading(a,opt);
 recital.clear();
 clearTimeout(tracker);
 const prev=piece;
 if(prev){stash();if(!opt.pop)route()}
 if(!piece)origin=document.activeElement;
 hidePlayer();hideDrawer(false);if(!$('#theatre').hidden)endPlay(false);
 if(!opt.across)resumeL=null;
 if(opt.across&&prev)resumeL=prev.id;
 tour.onRead(a,opt,prev);
 piece=a;
 $('#recite').hidden=!voicedPoems.has(id);
 const T=a.book==='tang',w=work();
 const back=opt.resume?stateFor(id):opt;
 view=Object.hasOwn(views,back.view)?back.view:'verse';
 passage=Number.isInteger(back.passage)&&phraseList(a)[back.passage]?back.passage:a.id==='s63'?1:0;
 mark=Number.isInteger(back.mark)&&w.lines[back.mark]?back.mark:-1;syncHalf();
 scrolls={...(back.scrolls||{})};mode=Object.hasOwn(labels,back.mode)?back.mode:'people';
 eventNo=Number.isInteger(back.eventNo)?back.eventNo:(a.id==='s71'?2:0);tieNo=back.tieNo===1?1:0;
 tabBefore=views[back.tabBefore]&&back.tabBefore!=='atlas'?back.tabBefore:'verse';
 const leaf=$('#reader');leaf.dataset.view=view;leaf.hidden=false;
 setFolio(a.book,a.folio);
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
 if(view==='atlas'){navigate(tabBefore);return}
 if(view!=='verse'){navigate('verse',{jump:mark>=0});return}
 if(resumeL){let id=resumeL;resumeL=null;goPiece(id,{resume:true});return}
 if(tour.parent)return tour.backFromReading();
 hidePiece(true,true)
}
function hidePiece(focus=true,forceBook=false,pop=false){
 cancelOpening();if(!piece)return;
 const restartScore=recital.clear();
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
 tour.highlight('shelf');tour.forget();
 if(!pop)route();
 if(current){renderList();art.parts=[$('.inscription'),$('.sectionhead'),$('.fillet'),...$$('.entry'),$('.pager')]}
 if(!current&&forceBook){showBook(a.book);return}
 if(restartScore||music.playing||music.hardOff)music.play('home');else {music.key='home';music.show()}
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
 return goPiece(id,{view,mode,originIndex:history.state?.id===id?history.state.originIndex:null,mark:Number(q.get('line'))-1,passage:q.has('part')?Number(q.get('part')):null,direct:true,silent:true,act:Math.min(3,Math.max(0,Math.trunc(Number(q.get('act')))||0)),ask:q.has('ask')})
}
function eventClick(e){
 const b=e.target.closest('button');if(!b||b.disabled)return;
 const d=b.dataset;
 if(d.browse)return tour.open(d.browse);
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
 cancelOpening();
 if(!$('#drawer').hidden)hideDrawer();else if(!$('#theatre').hidden)endPlay();
 else if(!$('#player').hidden){hidePlayer();$('#cue').focus({preventScroll:true})}
 else if(tour.active)tour.escape();
 else if(piece)nextJumpBack();
 else if(current)foldBook()
}
function keys(e){
 if(tour.active&&e.isComposing)return;
 if(e.target.id==='jumpSection'&&e.key!=='Escape')return;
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
 if(tour.active){if(e.key==='/'){e.preventDefault();tour.focusSearch()}return}
 if(e.key==='ArrowLeft'||e.key==='ArrowRight'){
  const d=e.key==='ArrowLeft'?-1:1;e.preventDefault();
  if(piece&&view==='atlas'){if(mode==='people')chooseTie(Math.max(0,Math.min(edges().length-1,tieNo+d)));else chooseTime(Math.max(0,Math.min(timeline().length-1,eventNo+d)))}
  else if(piece)nextLeaf(d);else if(current)flipPage(d);else $$('[data-book]')[d===1?1:0].focus()
 }
 if(e.key==='/'){e.preventDefault();panel('search')}
}
function wire(){
 music.prepare();recital.prepare();updatePrefMotion(reduced);
 if('ResizeObserver' in window){
  const fit=new ResizeObserver(()=>frameText());
  for(const el of $$('#paper,#verse,#headline,#byline,#foreword'))fit.observe(el)
 }
 $('#still').onchange=e=>{writePref('still',e.target.checked);updatePrefMotion(e.target.checked)};
 reducedQuery.addEventListener?.('change',e=>{if(readPref('still',null)===null)updatePrefMotion(e.matches)});
 art=new PageArt({mutedMotion:()=>reduced,done:rollComplete,beat:t=>music.ticker(t)});
 $$('[data-book]').forEach(b=>b.onclick=()=>showBook(b.dataset.book));
 $$('[data-home]').forEach(b=>b.onclick=goHome);
 $('#closebook').onclick=foldBook;$('#earlier').onclick=()=>flipPage(-1);$('#later').onclick=()=>flipPage(1);
 if('IntersectionObserver' in window){
  const pinnedEntry=new IntersectionObserver(markEntrance,{root:$('#paper'),threshold:[0,.96,.98,1]});
  pinnedEntry.observe($('#leafActions .perform'));
 }
 $('#moving').onclick=()=>updateMotion(!motion);
 $('#previousPoem').onclick=()=>nextLeaf(-1);$('#nextPoem').onclick=()=>nextLeaf(1);
 $('#film').onerror=()=>{if(!piece?.score)return;$('#film').hidden=true;$('#sky').hidden=false;$('#moving').hidden=true};
 $('#return').onclick=()=>{if(view==='atlas')nextJumpBack();else if(resumeL){const id=resumeL;resumeL=null;goPiece(id,{resume:true})}else if(tour.parent)tour.backFromReading();else hidePiece(true,true)};
 $('#leafSource').onclick=()=>panel('source');$('#keep').onclick=toggleKeep;
 $('#outside').onclick=$('#dismiss').onclick=()=>hideDrawer();
 $('#nextBeat').onclick=nextBeat;$('#backBeat').onclick=prevBeat;$('#exitAct').onclick=()=>endPlay();
 $('#musicInAct').onclick=()=>{music.toggle();actSound()};
 $('#inner').addEventListener('click',drawerClick);
 $$('#paper,#detail,#atlas').forEach(el=>el.addEventListener('scroll',()=>{if(piece&&localView()===el)capture()},{passive:true}));
 document.addEventListener('click',eventClick);document.addEventListener('keydown',keys);
 window.addEventListener('pagehide',()=>stash());
 window.addEventListener('popstate',e=>{
  cancelOpening();const r=e.state;hideDrawer(false);if(!$('#theatre').hidden)endPlay(false);
  if(tour.pop(r))return;
  if(r?.sj&&r.id){goPiece(r.id,{...r,pop:true});return}
  if(piece)hidePiece(true,false,true);else getDeep()
 });
 window.addEventListener('resize',()=>{if(piece&&view==='atlas'&&mode==='map'){clearTimeout(window.plateSize);window.plateSize=setTimeout(()=>{if($('#geoStage'))plotMap()},125)}});
 let contact=null;
 $('#scroll').addEventListener('touchstart',e=>{const a=e.touches[0];contact=e.touches.length===1?[a.clientX,a.clientY]:null},{passive:true});
 $('#scroll').addEventListener('touchend',e=>{if(!contact||!e.changedTouches.length)return;const a=e.changedTouches[0],dx=a.clientX-contact[0],dy=a.clientY-contact[1];if(Math.abs(dx)>56&&Math.abs(dx)>Math.abs(dy)*1.4)flipPage(dx<0?1:-1);contact=null},{passive:true});
 const plates=['tang','song'].map(n=>{let img=new Image();img.src='art/'+n+'.webp';return img});
 const direct=routeInit();
 const ready=[...plates,$('#book')].map(p=>p.decode().catch(()=>{}));
 Promise.all([...ready,document.fonts.ready,direct]).then(()=>{document.body.classList.add('ready');art.resize();if(!music.hardOff&&!piece&&!navigator.connection?.saveData)music.load('home').catch(()=>{})});
 poemLights()
}
function routeInit(){
 const params=new URL(location.href).searchParams;
 if(find(params.get('poem')))return getDeep();
 if(Object.hasOwn(labels,params.get('explore')))return tour.load(params);
 route()
}

// Very slow washes behind the moving foreground. Seed and breathing pace follow the current piece.
function paintAtmosphere(ctx,scene,t,seed,w,h,portrait){
 const reach=portrait?.58:.7,top=portrait?.20:.38;
 ctx.save();ctx.globalCompositeOperation='screen';
 if(['haze','mistRain','frost','glow','water','sand','moon','pond'].includes(scene)){
  let gold=scene==='glow'||scene==='sand';
  const c=gold?'255,180,99':scene==='moon'?'156,202,255':'223,238,249';
  for(let i=0;i<5;i++){
   const k=seed+i*4,f=frac(rnd(k)+t*(.008+rnd(k+3)*.009)),y=top+.045*Math.sin(.35*t+k)+rnd(k+45)*.28;
   gleam(ctx,(f*1.48-.18)*w,h*y,w*(.16+.25*rnd(k+56)),c,(scene==='haze'?.155:.105)*Math.sin(Math.PI*f),.05+.16*rnd(i+k))
  }
 }
 if(scene==='lamps'||scene==='moon'||scene==='sun'||scene==='glow'){
  const r=scene==='lamps',blue=scene==='moon',x=w*(reach+(rnd(seed)-.5)*.16),y=h*(top-.1+rnd(seed+1)*.16);
  const pulse=r?.08+.041*Math.sin(t*3.6+seed)+.019*Math.sin(t*9):.11+.052*Math.sin(.50*t+seed);
  gleam(ctx,x,y,Math.min(w,h)*.52,blue?'177,213,255':'255,188,102',pulse,.86)
 }
 ctx.restore()
}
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
 const movingScenes={云:'haze',兰:'petals',关:'sand',塞:'sand',山:'haze',帆:'water',星:'stars',春:'petals',晨:'sun',暮:'glow',月:'moon',松:'bamboo',林:'bamboo',柳:'catkins',梅:'plum',殿:'glow',水:'water',江:'water',沙:'sand',涛:'water',溪:'water',潮:'water',灯:'lamps',烛:'lamps',燕:'catkins',秋:'autumn',竹:'bamboo',舟:'water',船:'water',花:'petals',草:'haze',荷:'pond',菊:'autumn',酒:'glow',钟:'haze',雁:'haze',雨:'rain',雪:'snow',雾:'haze',霜:'frost',露:'frost',风:'gust'};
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
  let scene=scenes[piece.id]||movingScenes[work().scene]||'sun';
  if(scene==='rain'&&piece.pack&&!/骤|急|狂|暴|大雨|夜雨|雷/.test(piece.poem))scene='mistRain';
  if(act)scene=piece.pack?scene:'sun';
  else if(piece.id==='t4'&&portrait)scene='drizzle';
  const seed=(piece.book==='song'?313:251)+parseInt(piece.id.slice(1),10)*.17;
  const fine=scene==='drizzle'||scene==='mistRain',rain=scene==='rain'||fine;
  const leaf=scene==='bamboo'||scene==='autumn'||scene==='red';
  const flower=scene==='petals'||scene==='plum',floss=scene==='catkins',snow=scene==='snow'||scene==='frost';
  const kitchen=scene==='stove'||scene==='kitchen';
  const tiny=scene==='stars',wave=scene==='water'||scene==='pond';
  if(kitchen&&view==='verse')hearth(scene==='stove',s,portrait);
  const n=act?10:scene==='frost'?33:scene==='sand'?61:scene==='gust'?24:scene==='lamps'?25:scene==='haze'?19:rain?(fine?112:92):snow?57:floss?31:flower?16:leaf?14:kitchen?7:wave?37:24;
  const wind=.62*Math.sin(.73*s+seed)+.28*Math.sin(.94*s+.85);
  if(piece.pack&&!act)paintAtmosphere(ctx,scene,s,seed,W,H,portrait);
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
    if(scene==='drizzle'&&piece.id!=='t4'&&i%9===0)petal(ctx,x,y,.44*k,u*7+i,3*u+i,ease*.76);
   }else if(snow||floss){
    const f=floss?.64:scene==='frost'?.49:.9;
    ctx.save();ctx.translate(x,y+(floss?Math.sin(6*u+i+s)*16:0));
    ctx.globalAlpha=(.36+.59*r)*ease*f;
    if(floss){ctx.rotate(s+i);gleam(ctx,0,0,7*k,'255,255,239',.72);line(ctx,[-3*k,-1.4*k,0,1,3*k,-2*k],'#fff9e6',.86)}
    ctx.fillStyle=floss?'#fffaeb':'#f6fbff';ctx.beginPath();ctx.arc(0,0,(floss?1.31:scene==='frost'?1.12:2.72)*k,0,TAU);ctx.fill();
    ctx.restore()
   }else if(flower){
    petal(ctx,x,y,(scene==='plum'?.57:.75)*k,Math.sin(8*u+i)*1.13+u*4.5,13*u+i,ease*(.48+.43*v))
   }else if(leaf){
    ctx.save();ctx.translate(x,y);ctx.rotate(s*(.47+.3*v)+i+Math.sin(i+u*7));
    const slim=scene==='bamboo';
    ctx.scale((slim?6:5)*k,(slim?1.42:3.1)*k*(.15+.85*Math.abs(Math.cos(12*u+i))));
    ctx.globalAlpha=(.45+.43*c)*ease;
    ctx.fillStyle=slim?(c>.43?'#c9bd61':'#72804b'):scene==='red'?(c>.56?'#d64b2a':'#a63228'):(c>.49?'#e9a445':'#da843c');
    ctx.beginPath();ctx.moveTo(-1,.29);ctx.quadraticCurveTo(-.15,-1.61,1,0);ctx.quadraticCurveTo(.43,.97,-1,.29);ctx.fill();
    ctx.restore()
   }else if(scene==='sand'||scene==='gust'){
    const side=piece.n%2===0?u:1-u;
    const sx=W*side,sy=H*(.04+.86*r+.024*Math.sin(s+c*7)+.12*u);
    const colour=scene==='sand'?'239,186,104':'233,230,208';
    gleam(ctx,sx,sy,8*k,colour,.21*ease,.24);
    line(ctx,[sx-4*k,sy-k*.5,sx+5*k,sy+.4*k],'rgba('+colour+','+.54*ease*v+')',.56+k*.37);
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
    const color=(tiny||scene==='moon'||scene==='haze')?'222,238,255':scene==='lamps'?'255,171,83':'255,218,137';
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
