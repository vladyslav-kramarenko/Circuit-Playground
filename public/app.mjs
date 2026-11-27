import {PARTS,COLS,ROWS,LESSONS,makePart,canPlace,validBoard,simulate,contacts,point} from './engine.mjs';
const $=id=>document.getElementById(id);
const NS='http://www.w3.org/2000/svg';
const labels={
 ru:{eyebrow:'СЕМЕЙНАЯ ЛАБОРАТОРИЯ',headline:'Изобретайте вместе',subhead:'Собери схему на экране, а затем — на настоящей плате.',share:'＋ Играть вместе',lab:'Лаборатория',lessons:'Эксперименты',collection:'Мои детали',parts:'Детали',partsHint:'Выбери деталь, затем точку на плате.',board:'Монтажная плата',boardHint:'Кликни деталь для выбора. Кликни свободную точку для перемещения.',rotate:'↻ Повернуть',layer:'Слой',toggle:'Вкл / выкл',remove:'Удалить',undo:'Отменить',clear:'Очистить',safety:'⚠ Собирай настоящие схемы только с выключенным питанием и проверяй их со взрослым. Не соединяй полюса батареи напрямую.',disclaimer:'Независимый учебный проект. Не связан с Elenco.',status:{'no-power':'Нет батареи',open:'Цепь разомкнута',active:'Работает!',short:'Короткое замыкание!',reverse:'Проверь полярность'},error:'Не помещается: проверь границы, слой и количество деталей.',choose:'Выбери эксперимент',free:'Свободная лаборатория',freeText:'Собери цепь из батареи, соединителя, переключателя и нагрузки. Включи переключатель и проверь результат.',tryLesson:'Начать эксперимент',step:'Шаг',prev:'Назад',next:'Далее',check:'Включи переключатель или нажми кнопку и проверь результат.',done:'Эксперимент получился!',kit:'Мой набор',kitText:'Набор Beginner: инвентарь по фотографии. Дополнительные наборы появятся в будущих версиях.',remaining:'Осталось',placed:'Установи',room:'Комната',copy:'Скопировать ссылку',leave:'Выйти',connecting:'Подключение…',online:'На связи',offline:'Нет связи — обнови страницу для подключения',conflict:'Доска изменилась у другого участника. Загружена актуальная версия.',confirm:'Очистить доску?',lessonConfirm:'Заменить текущую доску экспериментом?',hold:'Нажми и удерживай',roomCopied:'Ссылка скопирована',roomHint:'Любой, у кого есть эта ссылка, может изменять доску. Не публикуй её.',stepNames:['Положи соединитель','Добавь батарейный блок','Добавь нагрузку','Добавь переключатель']},
 en:{eyebrow:'FAMILY ELECTRONICS LAB',headline:'Invent together',subhead:'Build a circuit on screen, then build it on your real board.',share:'＋ Play together',lab:'Lab',lessons:'Experiments',collection:'My parts',parts:'Parts',partsHint:'Choose a part, then tap a peg.',board:'Base grid',boardHint:'Select a part, then tap an empty peg to move it.',rotate:'↻ Rotate',layer:'Layer',toggle:'On / off',remove:'Remove',undo:'Undo',clear:'Clear',safety:'⚠ Build real circuits with power off and have an adult check them. Never connect battery terminals directly.',disclaimer:'Independent learning project. Not affiliated with Elenco.',status:{'no-power':'No battery',open:'Open circuit',active:'Working!',short:'Short circuit!',reverse:'Check polarity'},error:'Cannot place: check bounds, layer, and inventory.',choose:'Choose an experiment',free:'Free laboratory',freeText:'Build a circuit with a battery, connector, switch and load. Turn on the switch and see what happens.',tryLesson:'Start experiment',step:'Step',prev:'Back',next:'Next',check:'Turn on the switch or press the button to test.',done:'Experiment successful!',kit:'My kit',kitText:'Beginner kit: inventory based on the photograph. More sets will be supported in future versions.',remaining:'Left',placed:'Place',room:'Room',copy:'Copy link',leave:'Leave',connecting:'Connecting…',online:'Connected',offline:'Disconnected — reload to reconnect',conflict:'Another participant changed the board. Latest version loaded.',confirm:'Clear the board?',lessonConfirm:'Replace this board with the experiment?',hold:'Press and hold',roomCopied:'Link copied',roomHint:'Anyone with this link can edit the board. Keep it private.',stepNames:['Place the connector','Add the battery pack','Add the load','Add the switch']}
};
function read(k,fallback){try{return JSON.parse(localStorage.getItem(k))??fallback}catch{return fallback}}
function save(k,v){try{localStorage.setItem(k,JSON.stringify(v))}catch{}}
let language=read('cp-language','ru');if(!labels[language])language='ru';
let parts=read('cp-board',[]);if(!validBoard(parts))parts=[];
let selected=null,choice=null,rotation=0,layer=1,tab='lab',lesson=null,step=0,history=[],feedback='',room='',socket=null,revision=0,ready=false,pending=false,roomState='',seed=null;
let held=null;
const t=()=>labels[language], name=type=>language==='ru'?PARTS[type].ru:PARTS[type].name;
const uid=()=>crypto.randomUUID().replaceAll('-','');
const el=(tag,attrs={},parent)=>{const n=document.createElementNS(NS,tag);for(const [k,v] of Object.entries(attrs))n.setAttribute(k,String(v));if(parent)parent.append(n);return n};
const txt=(parent,x,y,s,attrs={})=>{const n=el('text',{x,y,'font-size':14,'font-weight':750,'text-anchor':'middle',fill:'#fff',...attrs},parent);n.textContent=s;return n};
const rect=(p,x,y,w,h,fill,rx=9,stroke='none')=>el('rect',{x,y,width:w,height:h,rx,fill,stroke,'stroke-width':2},p);
const circle=(p,cx,cy,r,fill,stroke='none')=>el('circle',{cx,cy,r,fill,stroke,'stroke-width':2},p);
const line=(p,x1,y1,x2,y2,stroke,width=3)=>el('line',{x1,y1,x2,y2,stroke,'stroke-width':width,'stroke-linecap':'round'},p);
const cx=x=>70+x*90, cy=y=>70+y*90;
function button(text,handler,cls=''){const b=document.createElement('button');b.textContent=text;b.className=cls;b.onclick=handler;return b}
function para(text,cls=''){const p=document.createElement('p');p.textContent=text;p.className=cls;return p}
function heading(text){const h=document.createElement('h2');h.textContent=text;return h}
function isEditable(){return !room||(ready&&!pending)}
function publish(next,{record=true}={}){
 if(!isEditable()||!validBoard(next))return false;
 if(record){history.push(parts.map(p=>({...p})));if(history.length>40)history.shift()}
 parts=next;feedback='';
 if(room){pending=true;try{socket.send(JSON.stringify({type:'board',parts,revision}))}catch{pending=false;ready=false;roomState='offline'}}
 else save('cp-board',parts);
 render();return true;
}
function updatePart(p){if(!canPlace(parts,p)){feedback=t().error;render();return}publish(parts.map(q=>q.id===p.id?p:q))}
function place(x,y){
 if(!isEditable())return;
 if(choice){const p=makePart(uid(),choice,x,y,rotation,layer);if(!canPlace(parts,p)){feedback=t().error;render();return}
  selected=p.id;choice=null;publish([...parts,p]);return;}
 if(selected){const p=parts.find(q=>q.id===selected);if(p)updatePart({...p,x,y});}
}
function pick(p){selected=p.id;choice=null;rotation=p.r;layer=p.l;feedback='';render()}
function drawPart(svg,p,result,ghost=false){
 const g=el('g',{transform:'translate('+cx(p.x)+' '+cy(p.y)+') rotate('+(p.r*90)+')',opacity:ghost?.26:1},svg);
 const color=PARTS[p.type].color;
 if(!ghost){g.style.cursor='pointer';g.setAttribute('tabindex','0');g.setAttribute('role','button');g.setAttribute('aria-label',name(p.type)+' '+p.id);g.addEventListener('click',e=>{e.stopPropagation();if(choice){const pt=svg.createSVGPoint();pt.x=e.clientX;pt.y=e.clientY;const q=pt.matrixTransform(svg.getScreenCTM().inverse());place(Math.round((q.x-70)/90),Math.round((q.y-70)/90));}else pick(p)});g.addEventListener('keydown',e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();pick(p)}})}
 if(p.id===selected&&!ghost)rect(g,-23,p.type==='B3B'?-204:-25,226,p.type==='B3B'?229:50,'#f7d98b',14,'#e8a629');
 rect(g,-18,-18,216,36,color,18,'#384d63');
 if(p.type==='3'){line(g,0,0,180,0,'#dce9ff',5);txt(g,90,25,'3',{fill:'#2457b3','font-size':12})}
 if(p.type==='B3B'){
  rect(g,-19,-199,218,180,'#9bacc0',12,'#61758c');
  for(let i=0;i<3;i++){const y=-190+56*i;rect(g,-6,y,192,45,'#e3e9ef',7,'#8294a8');rect(g,i===1?169:-6,y,16,45,'#cf5346',4);txt(g,90,y+28,'AA',{fill:'#45586a','font-size':17})}
  txt(g,90,-3,'B3B · 4.5 V',{'font-size':12});txt(g,0,-26,'+',{fill:'#c53d30','font-size':22});txt(g,180,-26,'−',{fill:'#233e59','font-size':22});
 }
 if(p.type==='S1'||p.type==='S2'){
  rect(g,57,-13,66,26,'#123f39',5);
  if(p.type==='S1'){rect(g,p.on?96:59,-11,24,22,'#f0f4f6',4);txt(g,90,32,p.on?'ON':'OFF',{fill:'#17674d','font-size':12})}
  else{circle(g,90,0,15,p.on?'#efb34a':'#253640','#cbd4db');txt(g,90,32,'PRESS',{fill:'#17674d','font-size':12})}
  txt(g,32,5,p.type,{'font-size':12});
 }
 if(p.type==='D10'){
  const state=result.active[p.id], glow=state==='red'?'#ff5143':state==='yellow'?'#ffe34e':null;
  if(glow){circle(g,90,0,37,glow+'35');circle(g,90,0,25,glow+'80')}
  circle(g,90,0,14,glow||'#ad8140','#9f6d29');txt(g,30,5,'Y',{fill:'#6d4811'});txt(g,150,5,'R',{fill:'#6d4811'});txt(g,90,35,'D10',{fill:'#87571b','font-size':12});txt(g,0,-25,'+',{fill:'#b5482d'});txt(g,180,-25,'+',{fill:'#b5482d'});
 }
 if(p.type==='M7'){
  const running=result.active[p.id]==='motor';circle(g,90,0,27,'#778ca1','#536b82');
  const fan=el('g',{class:running?'fan-spinning':''},g);
  for(const a of [0,180]){const blade=el('g',{transform:'rotate('+a+' 90 0)'},fan);el('ellipse',{cx:90,cy:-43,rx:16,ry:42,fill:running?'#78cbe5':'#c9dbe3',stroke:'#829dac','stroke-width':2},blade)}
  circle(g,90,0,13,'#eef2f6','#8397a9');if(running)circle(g,90,0,6,'#ffdd58');
  txt(g,35,6,'M7',{'font-size':12});txt(g,0,-26,'+',{fill:'#b5482d'});
 }
 for(const [i] of (p.type==='3'?[0,1,2]:[0,2]).map(i=>[i])){circle(g,i*90,0,13,'#d6dce3','#52667c');circle(g,i*90,0,6,'#f8fafc','#a0acb9')}
 if(!ghost)txt(g,178,27,'L'+p.l,{fill:'#51677b','font-size':11});
}
function renderBoard(){
 const svg=$('board');svg.replaceChildren();
 const result=simulate(parts);
 rect(svg,24,24,632,452,'#d9e5ee',16,'#aebfce');
 for(let x=0;x<COLS;x++)txt(svg,cx(x),43,String(x+1),{fill:'#697f93','font-size':13});
 for(let y=0;y<ROWS;y++)txt(svg,43,cy(y)+5,'ABCDE'[y],{fill:'#697f93','font-size':13});
 for(let y=0;y<ROWS;y++)for(let x=0;x<COLS;x++){
  const g=el('g',{tabindex:0,role:'button','aria-label':'ABCDE'[y]+(x+1)},svg);g.style.cursor='pointer';
  rect(g,cx(x)-24,cy(y)-24,48,48,'transparent',8);
  circle(g,cx(x),cy(y),9,'#c1d0dc','#9bafbf');circle(g,cx(x),cy(y),3,'#eaf1f7');
  g.onclick=()=>place(x,y);g.onkeydown=e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();place(x,y)}};
 }
 for(const p of [...parts].sort((a,b)=>a.l-b.l))drawPart(svg,p,result);
 $('status').textContent=t().status[result.status];$('status').className='status '+result.status;
 $('feedback').textContent=feedback||(result.status==='short'?t().safety:'');
}
function renderPalette(){
 const box=$('parts');box.replaceChildren();
 for(const [type,meta] of Object.entries(PARTS)){
  const left=meta.count-parts.filter(p=>p.type===type).length;
  const b=button('',()=>{choice=type;selected=null;rotation=0;layer=1;feedback='';render()},'part-choice'+(choice===type?' selected':''));
  b.disabled=left===0||!isEditable();
  const icon=document.createElement('span');icon.className='part-symbol';icon.style.background=meta.color;icon.textContent=type;
  const label=document.createElement('span');label.className='part-name';label.textContent=name(type);
  const count=document.createElement('span');count.className='count';count.textContent=left+'/'+meta.count;
  b.append(icon,label,count);box.append(b);
 }
}
function startLesson(l){if(parts.length&&!confirm(t().lessonConfirm))return;lesson=l;step=1;tab='lessons';selected=null;choice=null;publish(l.parts.slice(0,1));}
function changeStep(n){if(!lesson)return;step=n;selected=null;choice=null;publish(lesson.parts.slice(0,n).map(p=>({...p})))}
function renderSide(){
 const box=$('lesson-panel');box.replaceChildren();
 if(tab==='collection'){box.append(heading(t().kit),para(t().kitText,'muted'));for(const [type,meta] of Object.entries(PARTS))box.append(para(type+' · '+name(type)+' × '+meta.count));return}
 if(tab==='lab'){box.append(heading(t().free),para(t().freeText,'muted'),button(t().tryLesson,()=>{tab='lessons';render()},'primary'));return}
 box.append(heading(t().choose));
 for(const l of LESSONS){const b=button(language==='ru'?l.ru:l.name,()=>startLesson(l),'lesson-card'+(lesson?.id===l.id?' lesson-active':''));b.disabled=!isEditable();box.append(b)}
 if(!lesson)return;
 const detail=document.createElement('div');detail.className='lesson-details';
 detail.append(para(t().step+' '+step+' / '+lesson.parts.length,'tag'));
 const progress=document.createElement('div');progress.className='progress';const fill=document.createElement('span');fill.style.width=step/lesson.parts.length*100+'%';progress.append(fill);detail.append(progress);
 detail.append(para(t().stepNames[step-1]||t().check,'step-title'),para(name(lesson.parts[step-1].type)));
 const controls=document.createElement('div');controls.className='steps';const back=button(t().prev,()=>changeStep(step-1));back.disabled=step<=1||!isEditable();const next=button(t().next,()=>changeStep(step+1),'primary');next.disabled=step>=lesson.parts.length||!isEditable();controls.append(back,next);detail.append(controls);
 if(step===lesson.parts.length){detail.append(para(simulate(parts).active.load===lesson.expected?t().done:t().check,'step-title'),para(language==='ru'?lesson.conceptRu:lesson.concept,'muted'))}
 box.append(detail);
}
function renderRoom(){
 const b=$('room-info');b.hidden=!room;b.replaceChildren();if(!room)return;
 b.append(para(t().room+' · '+t()[roomState||'connecting'],'step-title'),para(t().roomHint,'muted'));
 const share=button(t().copy,async()=>{try{await navigator.clipboard.writeText(location.href);share.textContent=t().roomCopied}catch{const i=document.createElement('input');i.value=location.href;i.readOnly=true;b.append(i);i.select()}});
 b.append(share,button(t().leave,()=>{socket?.close();location.hash='';location.reload()}));
}
function render(){
 document.documentElement.lang=language;
 for(const [id,k] of Object.entries({eyebrow:'eyebrow',headline:'headline',subhead:'subhead',share:'share','parts-title':'parts','parts-hint':'partsHint','board-title':'board','board-hint':'boardHint',rotate:'rotate',toggle:'toggle',remove:'remove',undo:'undo',clear:'clear',safety:'safety',disclaimer:'disclaimer'}))$(id).textContent=t()[k];
 $('lang').textContent=language==='ru'?'EN':'RU';
 for(const b of $('tabs').querySelectorAll('button')){b.textContent=t()[b.dataset.tab];b.className=b.dataset.tab===tab?'selected':''}
 const p=parts.find(p=>p.id===selected);
 $('layer').textContent=t().layer+' '+(p?.l??layer);
 $('rotate').disabled=!isEditable()||(!p&&!choice);$('layer').disabled=$('rotate').disabled;
 $('remove').disabled=!p||!isEditable();$('toggle').disabled=!p||!['S1','S2'].includes(p.type)||!isEditable();
 if(p?.type==='S2')$('toggle').textContent=t().hold;
 $('undo').disabled=!history.length||!isEditable()||!!room;$('clear').disabled=!parts.length||!isEditable();$('share').disabled=!!room;
 renderPalette();renderBoard();renderSide();renderRoom();
}
function connect(code,initial=null){
 room=code;seed=initial;ready=false;pending=false;roomState='connecting';render();
 socket=new WebSocket((location.protocol==='https:'?'wss://':'ws://')+location.host+'/api/room/'+code);
 socket.onmessage=e=>{
  let d;try{d=JSON.parse(e.data)}catch{return}
  if(d.type!=='state'||!validBoard(d.parts)||!Number.isInteger(d.revision))return;
  revision=d.revision;parts=d.parts;pending=false;ready=true;roomState='online';selected=parts.some(p=>p.id===selected)?selected:null;
  if(d.conflict){feedback=t().conflict;lesson=null;step=0;}
  if(seed&&revision===0){const initial=seed;seed=null;if(initial.length){publish(initial,{record:false});return}}
  seed=null;
  if(held){const p=parts.find(p=>p.id===held.id);if(p&&p.on!==held.on){updatePart({...p,on:held.on});return}if(!held.on)held=null;}
  render();
 };
 socket.onclose=socket.onerror=()=>{ready=false;pending=false;roomState='offline';render()};
}
$('lang').onclick=()=>{language=language==='ru'?'en':'ru';save('cp-language',language);render()};
$('tabs').onclick=e=>{const v=e.target.dataset.tab;if(v){tab=v;render()}};
$('rotate').onclick=()=>{const p=parts.find(p=>p.id===selected);if(p)updatePart({...p,r:(p.r+1)%4});else{rotation=(rotation+1)%4;feedback='↻ '+rotation*90+'°';render()}};
$('layer').onclick=()=>{const p=parts.find(p=>p.id===selected);if(p)updatePart({...p,l:p.l%3+1});else{layer=layer%3+1;render()}};
$('remove').onclick=()=>{const id=selected;selected=null;publish(parts.filter(p=>p.id!==id))};
$('undo').onclick=()=>{if(history.length){const prev=history.pop();selected=null;publish(prev,{record:false})}};
$('clear').onclick=()=>{if(confirm(t().confirm)){selected=null;choice=null;lesson=null;step=0;publish([])}};
$('toggle').onclick=()=>{const p=parts.find(p=>p.id===selected);if(p?.type==='S1')updatePart({...p,on:!p.on})};
function press(){const p=parts.find(p=>p.id===selected);if(p?.type==='S2'&&isEditable()){held={id:p.id,on:true};updatePart({...p,on:true})}}
function release(){if(!held)return;held.on=false;const p=parts.find(p=>p.id===held.id);if(p&&isEditable()){updatePart({...p,on:false});if(!room)held=null}}
$('toggle').onpointerdown=e=>{if(parts.find(p=>p.id===selected)?.type==='S2'){e.preventDefault();$('toggle').setPointerCapture(e.pointerId);press()}};
window.addEventListener('pointerup',release);window.addEventListener('pointercancel',release);window.addEventListener('blur',release);
$('toggle').onkeydown=e=>{if((e.key===' '||e.key==='Enter')&&!e.repeat&&parts.find(p=>p.id===selected)?.type==='S2'){e.preventDefault();press()}};
$('toggle').onkeyup=e=>{if(e.key===' '||e.key==='Enter')release()};
$('share').onclick=()=>{const code=uid();location.hash='room='+code;connect(code,parts)};
const match=location.hash.match(/^#room=([a-f0-9]{32})$/);
if(match)connect(match[1]);else render();
