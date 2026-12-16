'use strict';
let actIndex=0,actRevealed=false,stageOrigin=null,actCoda=false,stageOffset=0;
const darkening=()=>!$('#theatre').hidden;
function actSound(){
 const b=$('#musicInAct');
 b.innerHTML=icon(music.playing?'music':'silence');
 b.setAttribute('aria-pressed',music.playing?'true':'false');
 b.title=b.ariaLabel=music.playing?'静音':'开启配乐'
}
function beginPlay(which=0){
 if(!piece)return;
 if(!$('#drawer').hidden)hideDrawer(false);
 hidePlayer();stageOrigin=document.activeElement;stageOffset=localView().scrollTop;stash();
 const stage=$('#theatre');stage.hidden=false;
 $('#top').inert=$('#stage').inert=true;
 document.body.classList.add('onstage');
 stage.dataset.id=piece.id;stage.dataset.scene=work().theme;
 $('#nameOfAct').innerHTML=icon('stageGate')+'<span>'+piece.title+' · 入戏</span>';
 $('#exitAct span').textContent='回到'+(view==='verse'&&isSong()?'原词':views[view]);
 actIndex=which;actRevealed=false;actCoda=false;
 actSound();fillAct();$('#exitAct').focus({preventScroll:true})
}
function endPlay(focus=true){
 const btn=stageOrigin;
 $('#theatre').hidden=true;document.body.classList.remove('onstage');$('#top').inert=$('#stage').inert=false;
 if(piece){localView().scrollTop=stageOffset;scrolls[view]=stageOffset} if(focus)btn?.isConnected&&btn.focus({preventScroll:true});
 stageOrigin=null
}
function fillAct(){
 const w=work(),a=w.act,n=actIndex,s=piece.id==='s63',timing=s?['酒席将散，桌上露出两只青瓷盏。','门闩轻响。廊下的脚步停了，又渐渐走远。','东方微白。有人来收灯，他把灯挪到桌子正中。']:piece.id==='t21'?['天色未明，江上刚落下第一阵雪。','蓑衣覆上薄雪，水面有一圈涟漪。','远岸模糊，船仍停在江心。']:piece.id==='t9'?['窗纸渐亮，屋里的人还没睁眼。','窗外雨已经停了。','一只手探到帘边。']:null;
 const [scene,script]=a[2+n],lines=script.split('/'),pause=n===1&&!actRevealed;
 const original=s?'但愿人长久，千里共婵娟。':w.lines.slice(isSong()?-1:-2).map(x=>x[0]).join('');
 const text=$('#actText');$('#theatre').dataset.step=n;
 if(!actCoda){
  text.innerHTML='<div class="playCopy"><div class="actOrdinal">第'+'一二三'[n]+'幕 <i>·</i> '+esc(scene)+'</div><div class="actVoice">'+esc(a[1])+'的独白 <small>文学演绎</small></div>'+
  (timing?'<div class="direction">'+timing[n]+'</div>':'')+
  '<div class="utterance">'+lines.map((x,i)=>{
   let isTail=(i===lines.length-1);
   if(isTail&&pause)return '<button id="pauseHere" class="unveil">'+(s?'听见门外的脚步':'再停一刻')+icon('go')+'</button>';
   return '<p '+(n===1&&isTail?'id="doorway"':'')+' class="'+(isTail?'tail':'')+'" style="--beat:'+i+'">'+esc(x)+'</p>'
  }).join('')+'</div></div>';
 }else{
  text.innerHTML='<div class="playCopy coda"><div class="actOrdinal">《'+piece.title+'》</div><div class="actVoice">'+piece.author+' · 原'+(isSong()?'词':'诗')+'</div><p class="originalLine">'+original+'</p>'+
  '<div class="audienceNote">独白与场景为文学演绎。'+(s?'兄弟儿时一同读书见苏辙自述，桌上多出的酒盏是本篇想象。':'本篇故事中的史料可在「故事」内核对。')+'</div>'+
  '<button id="afterAct">'+(s?'看看兄弟后来何时重逢':'走进这篇的时空')+icon('arrow','small')+'</button></div>';
  $('#afterAct').onclick=()=>{endPlay(false);if(s)eventNo=1;atlasTab('year')}
 }
 text.scrollTop=0;
 if($('#pauseHere'))$('#pauseHere').onclick=()=>nextBeat(true);
 $('#marks').innerHTML=[0,1,2].map((i)=>'<button data-act="'+i+'" aria-label="第'+'一二三'[i]+'幕：'+a[i+2][0]+'" aria-pressed="'+(n===i)+'"><i></i></button>').join('')+'<span>'+n2(n+1)+' / 03</span>';
 $$('#marks button').forEach(b=>b.onclick=()=>{actCoda=false;actIndex=Number(b.dataset.act);actRevealed=false;fillAct();$('#nextBeat').focus({preventScroll:true})});
 $('#backBeat').disabled=n===0&&!actCoda;
 $('#backBeat span').textContent=actCoda?'再读第三幕':'上一幕';
 $('#nextBeat').innerHTML=(actCoda?'回到'+(view==='verse'&&isSong()?'原词':views[view]):pause?'继续':n===2?'读原句':'下一幕')+' '+icon('go');
}
function nextBeat(){
 if(actCoda){endPlay();return}
 if(actIndex===1&&!actRevealed){
  actRevealed=true;
  const b=$('#pauseHere');
  b.outerHTML='<p class="tail reveal" id="doorway">'+esc(work().act[3][1].split('/').at(-1))+'</p>';
  $('#nextBeat').innerHTML='下一幕 '+icon('go');$('#nextBeat').focus({preventScroll:true});
  bringIntoView($('#actText'),$('#doorway'));return
 }
 if(actIndex===2)actCoda=true;else actIndex++;
 actRevealed=false;fillAct()
}
function prevBeat(){
 if(actCoda)actCoda=false;else actIndex=Math.max(0,actIndex-1);
 actRevealed=false;fillAct()
}
function hideDrawer(focus=true){
 const hidden=$('#drawer').hidden;$('#drawer').hidden=true;
 if(!darkening())$('#top').inert=$('#stage').inert=false;
 if(!hidden&&focus&&drawerFocus?.isConnected)drawerFocus.focus({preventScroll:true});
 drawerFocus=null
}
function libraryCard(a){
 const d=db[a.id],w=lore[a.id],line=d&&(w?.lines[d.mark]?.[0]||a.poem.split(/\n+/)[d.mark]),part=d&&phraseList(a)[d.passage];
 return '<button class="pick shelfItem" data-resume data-poem="'+a.id+'"><b>'+esc(shortName(a))+'</b><span>'+a.author+'</span>'+icon('arrow')+
 '<small>'+((d?views[d.view]:'原文')||'原文')+(part?' · '+part:'')+(line?'　'+esc(line):'')+'</small></button>'
}
function study(){
 stash();
 const group=(rows,empty='')=>rows.map(find).filter(Boolean).map(libraryCard).join('')||'<p>'+empty+'</p>';
 const progress=['tang','song'].map(book=>{
  const count=leaves[book].filter(a=>db[a.id]||recent.includes(a.id)),n=count.length,total=leaves[book].length;
  return '<div class="extent"><label>'+bookTitle(book)+'</label><span>已读 '+n+' / '+total+'</span><i><b style="width:'+(n/total*100)+'%"></b></i></div>'
 }).join('');
 return '<small>阅读位置与收藏仅保存在本机浏览器</small>'+progress+
 (recent.length?'<h3>接着读</h3>'+group(recent.slice(0,1)):'')+
 '<h3>收藏 · '+pinned.length+'</h3>'+group(pinned,'点诗词页的书签，可将这一篇收入书房。')+
 '<h3>最近读过</h3>'+group(recent,'还没有阅读记录。')
}
const uncertain={
 s1023:'选本署晏殊。笺中另记冯延巳、欧阳修两种署名。',
 s1036:'选本署欧阳修，此词作者另有异说。',
 s1053:'笺本题王安国。也有传本署其兄王安石。',
 s1060:'笺本署晏几道。另有词籍署王观。',
 s1091:'此词排在秦观名下。原笺指出《草堂诗余》未署作者，作者存疑。',
 s1098:'笺本署赵令畤。此词也有归刘弇的说法。',
 s1153:'依原书列于汪藻名下。另有署苏过的传本。',
 s1156:'选本署李邴。另有署晁冲之的传本。',
 s1164:'编次在李甲名下。原笺认为应从《花庵词选》署李重元。',
 s1174:'选本题岳飞。这阕词的归属有争论。',
 s1268:'选本题黄公绍，另有词籍作无名氏。',
 t1313:'选本署杜秋娘。杜牧《杜秋娘诗》写她唱过《金缕衣》。此曲作者另有争议。'
};
function editionNotice(a){
 return uncertain[a.id]?'<p class="noteAbout">＊'+uncertain[a.id]+'</p>':''
}
function sourcePanel(){
 const a=piece,w=work(),is=isSong(),tune=trackList[songOf(a)];
 const origin=is?'朱祖谋（朱孝臧）编《宋词三百首》，据神州国光社本《宋词三百首笺》正编。':'蘅塘退士编《唐诗三百首》，据清光绪十一年重刻《唐诗三百首补注》八卷本。';
 const summary=is?'依选本作者次序，从赵佶《宴山亭》读到李清照《浣溪沙》，正编共 300 阕。卷后附录不计入。':'卷首目次题“共三百一十首”。卷六七言律诗标 50 首，从《黄鹤楼》至《贫女》按正文逐首计为 53 首。依书中次序逐首收录，组诗分列，全书实收 313 首。';
 const location=(is?'正编':chapterName(a)+' · '+a.form)+'　／　第 '+a.n+(is?' 阕':' 首');
 const links=is?['pgS3-3','pgS3-429']:['pgT51-10','pgT49-33','pgT49-61'];
 const key=w.refs[0];
 return '<h3>'+esc(pageName(a))+'　'+a.author+'</h3><div class="sourceNo">'+location+'</div>'+editionNotice(a)+
 '<p>'+origin+'</p>'+citeLink(key)+
 '<small>链接定位到题名所在影页。长篇可往后翻。若浏览器从封面打开，请输入上方的 PDF 页码。</small>'+
 (a.id==='s1292'?'<p>“雕弓射柳”的“射”字影印欠清，参照通行文本补读。</p>':'')+
 '<h3>文字与配乐</h3><p>原作以简体字、现代标点分段，题序和异文参校其他传本。点击诗句可看译注。赏析是一家之读，“入戏”是文学演绎。</p>'+
 '<p>《'+esc(tune.title)+'》每轮 '+tune.sec+' 秒。依本篇意境编曲，取法传统乐器与音程，为当代新作。</p>'+
 '<h3>本篇资料</h3>'+refs([...new Set([...w.refs,...author().refs])].filter(k=>k!==key))+
 '<details class="edition"><summary>选本与计数说明</summary><p>'+summary+'</p>'+refs(links)+
 '<p>篇序与题名按影印本整理。原作文字还参考'+(is?'<a href="https://zh.wikisource.org/w/index.php?title=宋詞三百首&amp;oldid=12827569" target="_blank" rel="noopener noreferrer">维基文库《宋词三百首》</a>':'<a href="https://github.com/chinese-poetry/chinese-poetry" target="_blank" rel="noopener noreferrer">chinese-poetry 数字文本</a>')+'。检索兼收部分异文。</p><a class="cite" href="credits/sources.txt" target="_blank" rel="noopener noreferrer">录文、插图与配乐来源'+icon('arrow','small')+'</a></details>'
}
function panel(name){
 if(art?.speed)return;
 if(name==='play'){beginPlay();return}
 if(name==='bio'){aboutPerson();return}
 if(['person','map','year'].includes(name)){hidePlayer();hideDrawer(false);atlasTab(name==='person'?'people':name);return}
 if(!piece&&!['search','study'].includes(name))return;
 hidePlayer();if($('#drawer').hidden)drawerFocus=document.activeElement;
 $('#drawer').hidden=false;$('#top').inert=true;$('#stage').inert=true;art.hover(-1);
 $('#sheet').scrollTop=0;$('#drawer').dataset.kind=name;
 const titles={search:'寻诗',study:'我的书房',source:'选本与出处',prelude:'题序',ask:'问诗'};
 $('#sheetTitle').innerHTML=(name==='ask'?icon('star'):'')+titles[name];
 const inner=$('#inner');
 if(name==='search'){
  inner.innerHTML='<input type="search" id="query" placeholder="篇名、作者或半句诗" autocomplete="off" aria-label="查找两部选本中的作品"><div id="results" aria-live="polite"></div><small>唐诗 313 首 · 宋词 300 阕</small>';lookup('');
  $('#query').oninput=e=>lookup(e.target.value);$('#query').focus({preventScroll:true});return
 }
 if(name==='study')inner.innerHTML=study();
 if(name==='source')inner.innerHTML=sourcePanel();
 if(name==='prelude')inner.innerHTML='<h3>'+piece.title+' · '+piece.author+'</h3><p>'+esc(piece.proem)+'</p>'+(piece.id==='s66'?'<small>小序见《宋词三百首笺》。下方另附一份传本供参看。</small>'+citeLink('dongxian'):'')+'<button class="inText" data-panel="source">选本与出处 '+icon('arrow','small')+'</button>';
 if(name==='ask'){ask();return}
 $('#dismiss').focus({preventScroll:true})
}

const conversations={};
const customAnswers={
 s63:[
  [/子由|弟弟|苏辙|兄弟|重逢|见面|再见|团聚|相聚|后来|什么时候见|亲人/,'史料','子由是苏轼的弟弟苏辙。1076 年中秋，苏轼在密州怀念弟弟。1077 年二月，兄弟在澶、濮之间重逢，同往徐州。苏辙说，“相从来徐，留百余日。”这年中秋他们在徐州一起赏月。',['z1','z2','ss339'],'year'],
  [/空席|两盏|多的|灯|门外|杯子|酒盏|脚步|独白|台词/,'史实与演绎','苏辙在序里说儿时和哥哥一起读书，这件事有文字可核。两个人挪灯、留下酒盏、一起望向门口的动作，是《空席》为这份牵挂写的戏。',['z1'],'story'],
  [/婵娟|千里共|人长久/,'句意','“婵娟”原可指美好的姿态，这里借指明月。只愿彼此长久安好，相隔千里，仍能在同一晚共享月光。',['zhong'],'notes',10],
  [/阴晴|圆缺|月相|为什么.*月.*圆|月亮.*(圆|变)/,'观察与赏析','月亮绕地球运行，我们看见它受太阳照亮部分的比例随之改变，这就有了月相。词里“别时圆”是离人的感受，月相不会随离别改变。',['nasa','zhong'],'comment'],
  [/不胜寒|琼楼|高处/,'句意','想象中月宫虽美，太高也会冷。“又恐”接在“我欲”后面，向往与犹疑几乎同时发生。这里可以读出他依恋人间的一面。',['zhong'],'notes',4],
  [/无眠|睡不着/,'句意','月光绕楼、低过窗户，最后照在未眠的人身上。“无眠”把整夜的思念留给了一个具体的人，也容得下远方所有难以入眠的人。',['zhong'],'notes',6]
 ],
 t21:[
  [/绝|灭|脚印|踪|没.*鸟|没有鸟/,'句意','“绝”写天空中不见飞鸟，“灭”写地面上不见行人的足迹。从天到地，能看出生命活动的痕迹都被抹去了。作品没有说鸟都死了。',[],'notes',1],
  [/蓑|斗笠/,'字词','蓑衣是用草等编成的雨衣，笠是斗笠，蓑读 suō。“蓑笠翁”写出老人身上的穿戴，没有交代姓名。',[],'notes',2],
  [/渔|钓|蓑笠翁|作者自己|自况|孤舟|老翁/,'赏析','独钓的老人可以读作在孤独中坚持自我的形象。永州贬谪有传记可查，但诗里没有给老人姓名，也没说钓到了什么。把渔翁理解为柳宗元的自况，是一种读法。',['jt160'],'comment'],
  [/永州|哪条江|哪一条|贬|为什么写/,'生平背景','据《旧唐书》，柳宗元在 805 年被贬到永州，815 年移任柳州。《江雪》常放在永州时期理解。诗的具体写作年份、江面位置尚不能从诗句中确定。',['jt160','tan'],'map'],
  [/千万|数字|孤独|千山|万径|孤和独|藏头/,'赏析','四句开头依次是千、万、孤、独。先把背景写得无边无际，再把目光集中到一个人。四字连读很有意味，但不能据此断定作者有意设计了藏头。',[],'comment']
 ],
 t9:[
  [/花落|落花|多少.*花|窗外|看见|看到/,'赏析','诗人先听到今天的鸟声，接着想起昨夜的风雨。“知多少”停在猜想中，诗里没写他已经数过落花。画面里的落花是意境演绎。',[],'notes',3],
  [/鸟|黄莺|燕子|啼/,'字词','“啼鸟”是鸣叫的鸟。“处处”说鸟声来自四周，诗里没有足以判断品种的信息。可以对读《春怨》，那一首直接点名黄莺。',[],'notes',1],
  [/晚上|昨夜|夜来|时间|顺序/,'赏析','“夜来”指昨夜。写作顺序先从清晨的鸟声回到昨夜的风雨，再想到眼下庭院里的花。三个时间层次由声音连起来。',[],'notes',2]
 ],
 t1:[
  [/鹿柴|读音|怎么读|拼音/,'字词','这里的“鹿柴”读 lù zhài。“柴”是围起的栅栏。王维和裴迪都把它写进了《辋川集》。',['wangchuan','pei'],'story'],
  [/返影|返景|日光|夕阳|异文/,'版本','这一卷展示“返影”，《辋川集》的另一传本作“返景”。这里说低斜的日光照回深林，落到青苔上。',['wangchuan'],'notes',2],
  [/空山|人语|人声|静|有人|为什么.*空/,'赏析','“不见”说眼睛没有看见，“但闻”说耳朵听见了声音。人影被山林隔住，那几句短短的人语反而让人留意到周围多么安静。',['wangchuan'],'comment']
 ]
};
function canon(s){return foldTerm(s)}
function glossAnswer(i){
 const [s,t,n]=work().lines[i];
 return ['句意',t+' '+n,work().refs.slice(0,1),'notes',i,s]
}
function answer(q,i){
 const w=work(),k=canon(q),id=piece.id,main=w.qa;
 if(k===canon(main[0]))return [id==='s63'||id==='t27'?'史料':'本篇解读',main[1],(id==='s63'?['z1','z2','ss339']:w.refs.slice(0,3)),id==='s63'?'year':'story'];
 if(k==='这句是什么意思'||k==='解释这一句'||k==='翻译这句')return glossAnswer(i);
 if(k==='这篇怎么赏析'||k==='这一篇写了什么')return ['赏析',w.read[1]+w.read[2],[],'comment'];
 if(k==='说说背后的故事')return ['背景与对读',w.story[1],w.refs.slice(0,3),'story'];
 if(uncertain[id]&&/作者|署名|谁写|谁作|真伪|争议|真的是/.test(k))return ['选本署名',uncertain[id],w.refs.slice(0,2),'source'];
 if(/原文|全文|背诵|整首/.test(k)&&!/背景|含义|意思|译|赏析|故事/.test(k))return ['原作',piece.poem.replace(/\n+/g,''),w.refs.slice(0,1),'verse'];
 if(/戏里的|入戏|独白|台词|剧本/.test(k)&&id!=='s63')return ['文学演绎','《'+w.act[0]+'》从'+w.act[1]+'的视角想象这一刻。三幕中的独白和行动是文学创作，不能当作当事人的原话。'+w.story[1],w.refs.slice(0,2),'story'];
 const specific=customAnswers[id]?.find(([rx])=>rx.test(k));
 if(specific&&!/哪年出生|怎么死|几岁|多少岁|遗产|母亲是谁|父亲是谁/.test(k))return specific.slice(1);
 if(/写作地点|地点|哪个地方|哪里写|在哪(里|儿)|什么地方|地名|哪一年|什么时候写|哪年写|写于|创作时间|写作时间|写于何时|作于|什么时间/.test(k)){
  const e=w.times[0];
  return ['时间与地点',e[4]+'。'+e[3]+(e[0]==='写作地'?'':' 本篇地点与作年以能核实的范围为限。'),w.refs.slice(0,3),'map']
 }
 if(/什么关系|他们是谁|人物关系|人物有谁|写给谁|寄给谁/.test(k)||k.includes(canon(w.tie[2]))&&/是谁|什么意思|指谁|何人/.test(k))return ['人物线索',w.tie[3],w.refs.slice(0,3),'people'];
 if(/作者是谁|谁写的|作者简介|诗人介绍|词人介绍|作者生平|谁创作|作者经历/.test(k)||k===canon(piece.author)||k===canon(piece.author)+'是谁')return ['作者',piece.author+'，'+author().bio,author().refs,'people'];
 if(/注释|译文|翻译|什么意思|说的什么|含义|意思|字义|解释|怎么理解/.test(k)&&/这句|这一句|这段|上面这|怎么翻译|解释一下|解释下/.test(k))return glossAnswer(i);
 const lineMatch=w.lines.map(([s,t,n],j)=>[j,s,n.split('：')[0],canon(s)]).sort((a,b)=>b[3].length-a[3].length).find(([j,s,term,f])=>
  k.includes(f)||k.length>=2&&f.includes(k)||term.length>=2&&k.includes(canon(term))||
  term.length===1&&(k===term||k.startsWith(term+'字')||k.startsWith(term+'是什么'))||
  (k.length>=3&&[...f].some((v,y)=>y<=f.length-3&&k.includes(f.slice(y,y+3)))));
 if(lineMatch)return glossAnswer(lineMatch[0]);
 const subject=k.replace(/请问|怎么理解|怎么讲|指的是|是什么意思|是什么|什么意思|意思|含义|为何|为什么|怎么|如何|叫做|指什么|这里的|这句话|请解释|解释一下|解释|这句|这首诗|是指|是哪|指谁|是谁|吗|呢|的|了/g,'');
 if(subject&&subject.length<=12){
  const needle=w.lines.findIndex(([s,t,n])=>canon(n.split('：')[0])===subject||subject.length>1&&canon(s).includes(subject));
  if(needle>=0)return glossAnswer(needle);
 }
 if(/创作背景|缘起|背后|典故|故事|历史背景|来历|为什么要写|写作背景/.test(k))return ['背景与对读',w.story[1]+w.story[2],w.refs.slice(0,3),'story'];
 if(/感情|情感|心情|意境|赏析|写了什么|中心思想|表达了|想表达|如何理解这(首|篇)|艺术|怎么赏/.test(k))return ['赏析',w.read[1]+w.read[2],[],'comment'];
 if(/参考|依据|出处|来源|史料|查证|证据|真的吗|原典/.test(k)){
  const prev=conversations[id]?.at(-1)?.a;
  const refs=prev?.[2]?.length?prev[2]:w.refs.slice(0,3);
  return ['查证',prev?.[0]==='赏析'?'前面的赏析是一种读法，可回原文逐句核对。':'本篇的文字依据和延伸阅读在下方。独白带有虚构，请先看作品原文、题序或史料。',refs,'source']
 }
 const prob=canon(main[0]).replace(/为什么|怎么|什么|这个|这里|他们|是不是|还是|可以|为什么会|的|谁|吗|了/g,'');
 if(k.length>=3&&[...prob].filter((v,j)=>j<prob.length-1&&k.includes(prob.slice(j,j+2))).length>=2)return ['本篇解读',main[1],w.refs.slice(0,2),'story'];
 if(subject.length>=2&&!/多大|几岁|出生|真实|哪年|怎么死|谁写|哪里人|几个人/.test(k)){
  const sources=[[w.story.slice(1).join(''),'掌故','story'],[w.read.slice(1).join(''),'赏析','comment'],[w.tie[3],'人物线索','people'],[author().bio,'生平','people'],[w.times[0][3],'时间与地点','map']];
  const hit=sources.find(row=>canon(row[0]).includes(subject));
  if(hit)return [hit[1],hit[0],hit[1]==='生平'?author().refs:w.refs.slice(0,2),hit[2]]
 }
 return ['资料有限','本篇资料中还找不到可靠的答案。可以点原句查译注，或查看本篇所据的文本。',[],'source']
}
function drawerClick(e){
 const b=e.target.closest('button');if(!b||!piece)return;
 if(b.dataset.question!==undefined)return askTurn(b.textContent.trim());
 if(b.dataset.jump){
  let to=b.dataset.jump,idx=b.dataset.idx;
  if(to==='source'){panel('source');return}
  hideDrawer(false);
  if(labels[to]){if(piece.id==='s63'&&to==='year')eventNo=1;atlasTab(to);return}
  if(idx!==undefined&&idx!==''&&work().lines[Number(idx)]){mark=Number(idx);syncHalf()}
  navigate(to,{jump:to==='notes'||to==='verse',reset:to!=='verse'})
 }
}
function askLine(){
 const w=work();if(mark>=0)return mark;
 return partAt(w.spot)?w.spot:partHead();
}
function askOptions(){
 const w=work(),id=piece.id,i=askLine(),stack=conversations[id]||[];
 const more=stack.length>0;
 const picks=[w.qa[0],mark>=0?'这句是什么意思？':'解释这一句',piece.id==='s63'?'那两只酒盏是真的吗？':'说说背后的故事',piece.id==='s63'?'婵娟是什么意思？':'这篇怎么赏析？','人物是什么关系？','作者是谁？','创作地点在哪里？'];
 if(more&&id==='s63')picks.push('他们后来在哪儿重逢？','为什么月亮有圆缺？');
 if(more)picks.push('有什么史料依据？');
 return '<div class="promptList"><small>'+(more?'接着问':'可以这样问')+'</small>'+picks.filter(x=>!stack.some(y=>canon(x)===canon(y.q))).slice(0,more?2:3).map(v=>'<button data-question>'+esc(v)+icon('arrow','small')+'</button>').join('')+'</div>'
}
function ask(){
 const w=work(),i=askLine(),id=piece.id;
 $('#inner').innerHTML='<div class="qaMeta"><b>'+piece.author+' · '+piece.title+'</b><label><select id="askSelect" aria-label="选择要问的诗句">'+w.lines.map(([s],j)=>'<option value="'+j+'" '+(i===j?'selected':'')+'>'+esc(s)+'</option>').join('')+'</select>'+icon('down','small')+'</label><small>本机检索本篇译注与史料，未接入在线 AI</small></div><div id="conversation"><div id="turns" aria-live="polite"></div><div id="examples"></div></div><form id="askBox"><input id="askText" type="text" placeholder="说说你想问的…" aria-label="关于本篇的提问" maxlength="160" autocomplete="off" required><button aria-label="发送问题" type="submit">'+icon('up')+'</button></form>';
 $('#askSelect').onchange=e=>{mark=Number(e.target.value);syncHalf();if(view==='verse'){const y=$('#paper').scrollTop;renderVerse();$('#paper').scrollTop=y;bringIntoView($('#paper'),$('#verse .chosen'),true)}else if(view==='notes'){detailBody();bringIntoView($('#detail'),$('#gloss'+mark),true)}stash();route();$('#examples').innerHTML=askOptions()};
 $('#askBox').onsubmit=e=>{e.preventDefault();askTurn($('#askText').value)};
 if(!conversations[id])conversations[id]=[];
 showTurns();$('#dismiss').focus({preventScroll:true})
}
function showTurns(){
 const history=conversations[piece.id],w=work();
 $('#turns').innerHTML=history.map(({q,a,line})=>{
  const [kind,body,refsList,jump,idx,quote]=a;
  const title=labels[jump]?'查看'+labels[jump]:jump==='source'?'查看原典与出处':'查看'+views[jump];
  return '<article class="exchange"><small>'+esc(line)+'</small><h3>'+esc(q)+'</h3><div class="responseKind">'+kind+'</div><p>'+esc(body)+'</p>'+
  (quote?'<blockquote>'+quote+'</blockquote>':'')+refs(refsList)+'<button data-jump="'+jump+'" data-idx="'+(idx??'')+'" class="inText">'+title+icon('go','small')+'</button></article>'
 }).join('');
 $('#examples').innerHTML=askOptions();
 $('#askText').placeholder=history.length?'继续追问…':'说说你想问的…';
 const sc=$('#conversation'),latest=$('#turns article:last-child');
 if(latest)sc.scrollTop+=latest.getBoundingClientRect().top-sc.getBoundingClientRect().top;
}
function askTurn(s){
 s=s.trim();if(!s)return;
 const i=askLine(),w=work(),history=conversations[piece.id],a=answer(s,i);
 history.push({q:s,a,line:w.lines[i][0]});if(history.length>12)history.shift();
 $('#askText').value='';showTurns()
}
