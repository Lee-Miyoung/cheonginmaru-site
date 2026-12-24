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
 addTiles((window.MaruTileCatalog||[]).map(p=>({...p,floorFormat:p.base==='원목'||(p.base==='강화'&&!p.series.includes('스톤'))?'wood':'tile'})));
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
 function floorPhoto(p){return p.pattern?.startsWith('hansol-catalog/')?p.pattern:window.MaruFilmPatterns?.[p.id]||p.pattern}
 const roomStates=new Map();
 const lastFinishes={};
 let openRoom=null,lastRoomVisit=null;
 window.addEventListener('popstate',()=>{
   if(openRoom){
     if(history.state?.cmRoom!==lastRoomVisit.entry)openRoom.close();
   }else if(lastRoomVisit&&history.state?.cmRoom===lastRoomVisit.entry&&lastRoomVisit.origin.isConnected){
     showRoom(lastRoomVisit.items,lastRoomVisit.origin,lastRoomVisit.entry);
   }
 });
 function showRoom(items,origin,existingEntry){
   if(openRoom)return;
   const roomKey=JSON.stringify(items.map(p=>String(p.id)));
   const dlg=node('dialog'),back=node('button','← 보던 화면으로'),frame=node('iframe');
   dlg.className='selected-room-dialog';dlg.setAttribute('aria-label','공간예시');
   back.type='button';back.setAttribute('aria-label','보던 화면으로');back.autofocus=true;
   frame.title='아파트 공간 마감 비교';
   frame.roomProducts=items.map(p=>({id:String(p.id),name:p.name,series:p.series,size:p.size.slice(),format:p.floorFormat||(p.base==='원목'||p.base==='강화'?'wood':'tile'),pattern:floorPhoto(p)}));
   frame.roomState={...(roomStates.get(roomKey)||lastFinishes)};
   frame.src='selected-room.html?v=room-20261224b';
   const positions=[];
   for(let el=origin.parentElement;el;el=el.parentElement){
     if(el.scrollHeight>el.clientHeight||el.scrollWidth>el.clientWidth)positions.push([el,el.scrollLeft,el.scrollTop]);
   }
   const returnX=window.scrollX,returnY=window.scrollY;
   // Keep one room entry in browser history so the system Back gesture also returns to the open catalog.
   const entry=existingEntry||Date.now()+'-'+Math.random();
   let traversing=false;
   const goBack=()=>{
     if(traversing)return;
     if(history.state?.cmRoom===entry){traversing=true;history.back();}
     else dlg.close();
   };
   back.onclick=goBack;
   dlg.addEventListener('cancel',event=>{event.preventDefault();goBack();});
   dlg.addEventListener('close',()=>{
     const state=frame.roomState||{};
     roomStates.set(roomKey,{...state});
     for(const key of ['scene','wall','sofa','kitchen'])if(state[key]!==undefined)lastFinishes[key]=state[key];
     openRoom=null;dlg.remove();
     if(origin.isConnected)origin.focus({preventScroll:true});
     for(const [el,left,top] of positions)if(el.isConnected)el.scrollTo({left,top,behavior:'instant'});
     window.scrollTo({left:returnX,top:returnY,behavior:'instant'});
   });
   dlg.append(back,frame);document.body.append(dlg);dlg.showModal();openRoom=dlg;
   lastRoomVisit={entry,items,origin};
   if(!existingEntry)try{history.pushState({...history.state,cmRoom:entry},'');}catch{}
 }
 function bindFilms(items,list){
   const controls=$('filmControls');controls.replaceChildren();controls.hidden=!items.length||items.length>2||!items.every(floorPhoto);
   if(controls.hidden)return;
   const b=node('button','공간예시');b.type='button';b.onclick=()=>showRoom(items,b);controls.append(b);
 }
 function appendFilmButton(host,id){
   const p=catalog.get(String(id));if(!p||!floorPhoto(p))return;
   const b=node('button','공간예시');b.type='button';b.className='film-launch';b.onclick=()=>showRoom([p],b);host.append(b);
 }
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



