'use strict';
window.MaruQuote=(()=>{
 const $=id=>document.getElementById(id), catalog=new Map(), key='maru-quote-ids-v1';
 const channel='https://pf.kakao.com/_xkcwEn/chat', photos=window.MaruPhotoDisplay;
 const initialLink=new URLSearchParams(location.search).get('quote');
 const node=(tag,text)=>{const n=document.createElement(tag);if(text)n.textContent=text;return n;};
 for(const p of inventory){
  const [brand,series,w,l,,t=7.5]=lines[p.line];
  catalog.set(String(p.id),{id:p.id,brand,series,name:window.maruDisplayName(p.id,p.name.replace(/^그랜드 /,'').replace(/ 165$|1900$/,'')),size:[w,p.length||l,t],floorFormat:'wood',pattern:p.pattern,image:p.room||p.pattern});
 }
 function addTiles(rows){for(const p of rows)catalog.set(String(p.id),{...catalog.get(String(p.id)),...p,name:window.maruDisplayName(p.id,p.name),image:p.image||p.cases?.find(c=>c.src)?.src});}
 addTiles(window.MaruHardwood||[]);
 addTiles((window.MaruTileCatalog||[]).map(p=>({...p,floorFormat:p.dryOnly||p.base==='강화'||p.base==='원목'?undefined:'tile'})));
 addTiles(window.MaruPortfolio?.tiles()||[]);
 function clean(values){return Array.isArray(values)?[...new Set(values.map(String))].filter(id=>catalog.has(id)).slice(0,3):[];}
 let ids=[];try{ids=clean(JSON.parse(sessionStorage.getItem(key)));}catch{}
 const name=p=>[p.brand,p.series,p.name].join(' ');
 const dims=p=>p.size.join(' × ')+' mm'+(p.veneer||p.veneerRange?' · 단판 '+(p.veneer||p.veneerRange)+' mm':'')+(p.availability?' · '+p.availability:'');
 function quoteSpec(p){
  if(p.base!=='원목')return node('span',dims(p));
  const box=node('div'), row=node('span');row.className='hw-spec';
  row.append(node('span',p.size.join('×')));
  if(p.veneer||p.veneerRange){const badge=node('span','단판 '+(p.veneer||p.veneerRange));badge.className='hw-veneer';row.append(badge);}
  box.append(row);box.title='폭×길이×두께 · 단판 (mm)';
  if(p.availability)box.append(node('small',p.availability));return box;
 }
 function set(values){
  ids=clean(values);try{sessionStorage.setItem(key,JSON.stringify(ids));}catch{}
  tray();window.dispatchEvent(new Event('maru-quote-change'));if($('quoteDialog').open&&!editingShared)open(ids);
 }
 function toggle(id){
  id=String(id);
  if(ids.includes(id))set(ids.filter(k=>k!==id));
  else if(ids.length<3)set([...ids,id]);
  else alert('최대 3개까지 담을 수 있습니다. 선택함에서 제품 하나를 빼 주세요.');
 }
 function tray(){
  $('count').textContent=ids.length;
  $('tray').hidden=!ids.length;document.body.classList.toggle('withTray',!!ids.length);
  $('compareLabel').textContent='비교하기 ('+ids.length+'/3)';
  $('picks').replaceChildren(...ids.map(id=>{
   const p=catalog.get(id),b=node('button',p.name+' ×');b.type='button';b.setAttribute('aria-label',name(p)+' 선택 해제');b.onclick=()=>toggle(id);return b;
  }));
 }
 function shareCode(id){
  let hash=2166136261;
  for(const char of String(id))hash=Math.imul(hash^char.charCodeAt(0),16777619);
  return (hash>>>0).toString(36);
 }
 function shareMap(){
  const map=new Map();
  for(const id of catalog.keys()){
   const code=shareCode(id);
   map.set(code,map.has(code)?null:id);
  }
  return map;
 }
 function linkFor(values){
  const url=new URL('./',new URL('/maru-color/',location.origin));const codes=values.map(shareCode),map=shareMap();
  if(codes.every((code,i)=>map.get(code)===String(values[i])))url.searchParams.set('q',codes.join('.'));
  else url.searchParams.set('quote',values.join(','));return url.href;
 }
 const fields=[['estimatePlace','현장 위치'],['estimateArea','공급평형'],['estimateFloor','기존 바닥재'],['estimateRemoval','기존 바닥 철거'],['estimateExpansion','발코니 확장'],['estimateSkirting','걸레받이 시공'],['estimateDate','희망 시공 시기']];
 let active=[],editingShared=false;
 function textFor(values){
  const products=values.map((id,i)=>{
   const p=catalog.get(id);
   return [(i+1)+'. '+p.brand+' '+p.series,p.name,dims(p)].join('\n');
  });
  const site=fields.flatMap(([id,label])=>{const value=$(id).value.trim();return value?[label+'  '+value+(id==='estimateArea'?'평':'')]:[];});
  return ['마루 비교 견적 요청 · '+values.length+'종',...products,site.length?'[현장 정보]\n'+site.join('\n'):'','[선택 제품 사진]\n'+linkFor(values)].filter(Boolean).join('\n\n');
 }
 const layouts=[
  {label:'제품 사진'},
  {label:'아이보리 소파',file:'room-films/ivory.webp'},
  {label:'차콜 소파',file:'room-films/charcoal.webp'},
  {label:'월넛 식탁',file:'room-films/walnut.webp'},
  {label:'그라파이트 주방',file:'room-films/graphite.webp'},
  {label:'오크 아일랜드',file:'room-films/oak.webp'},
  {label:'좌식 티룸',file:'room-films/tea.webp'}
 ];
 function floorPhoto(p){
  return p.pattern?.startsWith('hansol-catalog/') ? p.pattern : window.MaruFilmPatterns?.[p.id] || p.pattern;
 }
 function bindFilms(items,list,controls=$('filmControls'),start=1,initialShade='original',initialWall='cream'){
  controls.replaceChildren();controls.hidden=true;
  if(!items.length||items.length>2||!items.every(floorPhoto))return;
  controls.hidden=false;
  const prev=node('button','‹'),next=node('button','›'),label=node('span'),reset=node('button','제품 사진');
  label.setAttribute('aria-live','polite');
  prev.setAttribute('aria-label','이전 가구 필름');next.setAttribute('aria-label','다음 가구 필름');
  for(const b of [prev,next,reset])b.type='button';
  const palette=node('div');palette.className='film-palette';palette.setAttribute('role','group');palette.setAttribute('aria-label','가구색');
  const scaleNote=node('small','34평형 예시 · 거실 4.8 × 4.0 m 가정 · 이음매는 예상 배치입니다.');
  scaleNote.className='scale-note';
  const modes=node('div');modes.className='room-modes';
  let plan=false;
  const viewButtons=['공간 전경','바닥 배치도','제품 사진'].map((title,i)=>{
   const b=node('button',title);b.type='button';b.onclick=()=>{plan=i===1;draw(i===2?0:index||1);};modes.append(b);return b;
  });
  const scenes=node('div');scenes.className='scene-cards';scenes.setAttribute('aria-label','공간 선택');
  layouts.slice(1).forEach((layout,i)=>{
    const button=node('button'),thumb=node('img');button.type='button';thumb.alt='';
    thumb.src='catalog/storyfloor/'+String([11,6,10,5,1,2][i]).padStart(2,'0')+'-room.webp';
    button.append(thumb,node('span',layout.label));button.onclick=()=>draw(i+1);scenes.append(button);
  });
  controls.append(modes,scenes,palette,scaleNote);
  palette.setAttribute('data-title','가구');let shade=initialShade;
  const shades={original:'기본색',cream:'크림',brown:'브라운',charcoal:'차콜'};
  for(const [value,title] of Object.entries(shades)){
   const b=node('button',title);b.type='button';b.dataset.shade=value;b.title=title;
   b.onclick=()=>{shade=value;draw(index||1);};palette.append(b);
  }
  const wallBox=node('div');wallBox.className='diamant-controls';
  const labelWall=node('label','비슷한 벽지 비교'),select=node('select'),swatch=node('img');swatch.alt='선택한 벽지의 공식 질감 사진';
  window.MaruDiamant.controls(select,initialWall);labelWall.append(select);const source=node('a','공식 자료');source.href='https://www.lxzin.com/styling/style-trend/detail/7239';source.target='_blank';source.rel='noopener';wallBox.append(swatch,labelWall,source);palette.after(wallBox);
  select.onchange=()=>draw(index);let index=0;
  function draw(value){
   index=(value+layouts.length)%layouts.length;
   label.textContent=index?index+' / '+(layouts.length-1)+' · '+layouts[index].label:layouts[0].label;
   const inPlan=plan&&index!==0;list.classList.toggle('in-plan',inPlan);
   viewButtons.forEach((b,i)=>b.setAttribute('aria-pressed',String(i===(index===0?2:inPlan?1:0))));
   scenes.hidden=inPlan||!index;[...scenes.children].forEach((button,i)=>button.setAttribute('aria-pressed',String(i+1===index)));
   wallBox.hidden=index===0||inPlan;swatch.src=window.MaruDiamant.swatch(select.value);source.href=window.MaruDiamant.source(select.value);
   scaleNote.hidden=index===0;reset.hidden=index===0;palette.hidden=index===0||inPlan;
   for(const b of palette.children)b.setAttribute('aria-pressed',String(b.dataset.shade===shade));
   [...list.children].forEach((card,i)=>{
    const stage=card.querySelector('.quote-photo'),img=stage.querySelector('img'),p=items[i];
    stage.querySelectorAll('.film-overlay,.furniture-color,.scale-floor,.scale-error,.diamant-wall').forEach(layer=>layer.remove());
    photos.load(img,index?[floorPhoto(p)]:[...photos.product(p).sources,floorPhoto(p)]);
    stage.classList.toggle('room-film',index!==0);
    img.alt=name(p)+(index?' 바닥 무늬':' 제품 사진');
    if(index){
     const canvas=node('canvas');canvas.className='scale-floor';canvas.setAttribute('role','img');
     canvas.setAttribute('aria-label',name(p)+' · '+dims(p)+' 규격별 이음매 예상 배치');stage.append(canvas);
     const roomIndex=[11,6,10,5,1,2][index-1];
     const lighting=new Image(), pattern=new Image();
     const render=()=>{if(canvas.isConnected&&pattern.naturalWidth)window.MaruFloorScale(canvas,pattern,p.size,
       lighting.complete&&lighting.naturalWidth?lighting:null,/스토리플로어/.test(p.series),index,inPlan,p.floorFormat);};
     lighting.onload=render;
     lighting.src='catalog/storyfloor/'+String(roomIndex).padStart(2,'0')+'-room.webp';
     pattern.onload=render;
     pattern.onerror=()=>{if(canvas.isConnected){
       const message=node('small','패턴 사진을 불러오지 못했습니다.');message.className='scale-error';stage.append(message);
     }};
     pattern.src=floorPhoto(p);
     const layer=node('img');layer.className='film-overlay';layer.alt='';layer.src=layouts[index].file;stage.append(layer);
     const wall=node('canvas');wall.className='diamant-wall';stage.append(wall);
     window.MaruDiamant.apply(wall,layer,index,select.value);
     if(shade!=='original'){
      const colorLayer=layer.cloneNode();colorLayer.className='furniture-color';colorLayer.dataset.layout=index;colorLayer.dataset.shade=shade;stage.append(colorLayer);
     }
    }
   });
  }
  function turn(direction){
   if(plan)return;
   const last=layouts.length-1;
   draw(index===0?(direction>0?1:last):1+(index-1+direction+last)%last);
  }
  prev.onclick=()=>turn(-1);next.onclick=()=>turn(1);reset.onclick=()=>draw(0);
  for(const stage of list.querySelectorAll('.quote-photo')){
   let start;
   stage.onpointerdown=e=>{start=[e.clientX,e.clientY];stage.setPointerCapture(e.pointerId);};
   stage.onpointercancel=()=>{start=null;};
   stage.onpointerup=e=>{if(start){const dx=e.clientX-start[0],dy=e.clientY-start[1];if(Math.abs(dx)>35&&Math.abs(dx)>Math.abs(dy))turn(dx<0?1:-1);}start=null;};
  }
  if(list.id==='quoteItems'&&items.length===2){
   const wipe=node('button','한 화면에서 밀어 비교');wipe.type='button';wipe.className='wipe-launch';
   wipe.onclick=()=>window.openMaruWipe(items,floorPhoto,select.value);controls.prepend(wipe);
   if(items.every(p=>p.size?.slice(0,2).every(v=>Number(v)>0))){
     const room=document.createElement('button');room.type='button';room.textContent='거실·주방에서 밀어 비교';
     room.onclick=()=>{
       const dlg=document.createElement('dialog'),back=document.createElement('button'),frame=document.createElement('iframe');
       dlg.style.cssText='width:min(94vw,850px);max-height:94dvh;padding:8px;border:0;border-radius:12px';back.textContent='보던 화면으로';back.onclick=()=>dlg.close();
       frame.title='선택한 두 마루의 거실·주방 비교';frame.roomProducts=items.map(p=>({name:p.name,series:p.series,size:p.size,format:p.floorFormat,pattern:floorPhoto(p)}));frame.src='selected-room.html';frame.style.cssText='width:100%;height:75dvh;border:0';
       dlg.append(back,frame);document.body.append(dlg);dlg.onclose=()=>{dlg.remove();room.focus({preventScroll:true})};dlg.showModal();
     };controls.prepend(room);
   }
   [...list.children].forEach((card,i)=>{
    const expand=node('button','크게 보기');expand.type='button';expand.className='film-expand';
    expand.setAttribute('aria-label',name(items[i])+' 크게 보기');
    expand.onclick=()=>openFilm(items[i],index,shade,select.value);
    card.querySelector('.removeQuoteItem').before(expand);
   });
  }
  draw(start);
 }
 function appendFilmButton(host,id){
  const product=catalog.get(String(id));
  if(!product||!floorPhoto(product))return;
  const b=node('button','가구색 대보기');b.type='button';b.className='film-launch';
  b.onclick=()=>openFilm(product);
  host.append(b);
 }
 function openFilm(product,start=1,shade='original',wall='cream'){
   const dialog=$('singleFilm'),list=$('singleFilmList'),card=node('article'),stage=node('div'),img=node('img');
   $('singleFilmName').textContent=name(product);
   stage.className='quote-photo';stage.append(img);card.append(stage,quoteSpec(product));list.replaceChildren(card);
   bindFilms([product],list,$('singleFilmControls'),start,shade,wall);
   dialog.showModal();
 }
 $('singleFilmClose').onclick=()=>$('singleFilm').close();
 function open(values=ids,consult=false,shared=false){
  active=clean(values);editingShared=shared;
  const dialog=$('quoteDialog'),list=$('quoteItems'),actions=$('quoteActions'),status=$('quoteStatus'),message=$('quoteMessage');
  $('quoteHeading').textContent='제품 선택 견적 · '+active.length+'종';
  list.replaceChildren();actions.replaceChildren();status.textContent='';
  for(const [i,id] of active.entries()){
   const p=catalog.get(id),card=node('article');
   {const img=node('img'),photo=photos.product(p);img.alt=name(p);const stage=node('div');stage.className='quote-photo';stage.append(img);card.append(stage);photos.load(img,[...photo.sources,floorPhoto(p)],'사진 미등록 또는 원문 확인 필요');if(photo.note)img.title=photo.note;}
   card.append(node('small',(i+1)+'. '+p.brand+' '+p.series),node('strong',p.name),quoteSpec(p));const remove=node('button','선택 해제');remove.type='button';remove.className='removeQuoteItem';
   remove.setAttribute('aria-label',name(p)+' 선택 해제');
   remove.onclick=()=>{if(editingShared)open(active.filter(key=>key!==id),false,true);else set(ids.filter(key=>key!==id));};
   if(p.id==='c-한솔-sb스퀘어-무이네라이트-800-800-75')card.append(node('small','필름은 동일 패턴 600 규격 색상 참고'));
   if(p.id==='c-구정-마뷸러스리브-뮤지엄그레이-393-797-77')card.append(node('small','필름은 동일 색상 8.2 mm 제품 참고'));
   card.append(remove);list.append(card);
  }
  list.classList.toggle('pair',active.length===2);
  bindFilms(active.map(id=>catalog.get(id)),list);
  $('quoteFields').hidden=!active.length;$('quoteSteps').hidden=true;message.hidden=true;
  const chat=node('a','② 카카오톡 채팅 열기');chat.href=channel;chat.target='_blank';chat.rel='noopener noreferrer';chat.className='kakaoQuote';chat.hidden=!!active.length;
  if(active.length){
   message.value=textFor(active);
   const copy=node('button','① 견적 내용 복사하기');copy.type='button';copy.className='estimateCopy';
   let revision=0;
   const reset=()=>{revision++;message.value=textFor(active);message.hidden=true;chat.hidden=true;$('quoteSteps').hidden=true;copy.textContent='① 견적 내용 복사하기';status.textContent='';};
   $('quoteFields').oninput=reset;
   copy.onclick=async()=>{
    if(!$('estimateArea').reportValidity())return;
    const currentRevision=++revision;message.value=textFor(active);message.hidden=false;message.focus();message.select();
    let copied=false;try{copied=document.execCommand('copy');}catch{}
    if(!copied){try{await navigator.clipboard.writeText(message.value);copied=true;}catch{}}
    if(revision!==currentRevision||!copy.isConnected)return;
    message.hidden=copied;
    status.textContent=copied?'복사됐어요. 이제 카카오톡 채팅을 열어 주세요.':'자동 복사가 어려워요. 아래 글을 꾹 눌러 전체 선택 → 복사를 누른 다음 채팅을 열어 주세요.';
    copy.textContent=copied?'다시 복사하기':'복사 다시 시도';$('quoteSteps').hidden=false;chat.hidden=false;
    if(copied)chat.focus();else{message.focus();message.select();}
   };
   actions.append(copy);
  }else{status.textContent='제품에서 ＋ 선택을 누르면 한 번에 세 가지까지 견적을 문의할 수 있어요.';chat.textContent='카카오톡으로 바로 문의하기';}
  actions.append(chat);if(!dialog.open)dialog.showModal();
 }
 $('quoteClose').onclick=()=>$('quoteDialog').close();
 for(const b of document.querySelectorAll('[data-quote-consult]'))b.onclick=()=>open(ids,true);
 window.addEventListener('pageshow',()=>{try{ids=clean(JSON.parse(sessionStorage.getItem(key)));}catch{}tray();window.dispatchEvent(new Event('maru-quote-change'));});
 document.addEventListener('DOMContentLoaded',()=>{tray();if(initialLink)open(initialLink.split(','),false,true);else{const q=new URLSearchParams(location.search).get('q');if(q){const map=shareMap(),ids=q.split('.').map(code=>map.get(code));if(ids.length<=3&&ids.every(Boolean))open(ids,false,true);}}});
 return {get ids(){return ids.slice()},set,toggle,open,tray,addTiles,appendFilmButton};
})();



