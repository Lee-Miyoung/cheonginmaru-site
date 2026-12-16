'use strict';
window.MaruQuote=(()=>{
 const $=id=>document.getElementById(id), catalog=new Map(), key='maru-quote-ids-v1';
 const channel='https://pf.kakao.com/_xkcwEn/chat';
 const initialLink=new URLSearchParams(location.search).get('quote');
 const node=(tag,text)=>{const n=document.createElement(tag);if(text)n.textContent=text;return n;};
 for(const p of inventory){
  const [brand,series,w,l,,t=7.5]=lines[p.line];
  catalog.set(String(p.id),{brand,series,name:p.name.replace(/^그랜드 /,'').replace(/ 165$|1900$/,''),size:[w,p.length||l,t],image:p.room||p.pattern});
 }
 function addTiles(rows){for(const p of rows)catalog.set(String(p.id),{...p,image:p.image||p.cases?.[0]?.src});}
 addTiles(window.MaruTileCatalog||[]);
 addTiles(window.MaruPortfolio?.tiles()||[]);
 function clean(values){return Array.isArray(values)?[...new Set(values.map(String))].filter(id=>catalog.has(id)).slice(0,3):[];}
 let ids=[];try{ids=clean(JSON.parse(sessionStorage.getItem(key)));}catch{}
 const name=p=>[p.brand,p.series,p.name].join(' ');
 const dims=p=>p.size.join(' × ')+' mm';
 function set(values){
  ids=clean(values);try{sessionStorage.setItem(key,JSON.stringify(ids));}catch{}
  tray();window.dispatchEvent(new Event('maru-quote-change'));
 }
 function toggle(id){
  id=String(id);
  if(ids.includes(id))set(ids.filter(k=>k!==id));
  else if(ids.length<3)set([...ids,id]);
  else alert('최대 3개까지 담을 수 있습니다. 비교함에서 제품 하나를 빼 주세요.');
 }
 function tray(){
  $('count').textContent=ids.length;
  $('tray').hidden=!ids.length;document.body.classList.toggle('withTray',!!ids.length);
  $('compareLabel').textContent='비교하기 ('+ids.length+'/3)';
  $('picks').replaceChildren(...ids.map(id=>{
   const p=catalog.get(id),b=node('button',p.name+' ×');b.type='button';b.setAttribute('aria-label',name(p)+' 선택 해제');b.onclick=()=>toggle(id);return b;
  }));
 }
 function linkFor(values){
  const url=new URL('./',new URL('/maru-color/',location.origin));url.searchParams.set('quote',values.join(','));return url.href;
 }
 function open(values=ids,consult=false){
  values=clean(values);
  const dialog=$('quoteDialog'),list=$('quoteItems'),actions=$('quoteActions'),status=$('quoteStatus');
  list.replaceChildren();actions.replaceChildren();status.textContent='';
  for(const id of values){
   const p=catalog.get(id),card=node('article');
   if(p.image){const img=node('img');img.src=p.image;img.alt=name(p);img.referrerPolicy='no-referrer';card.append(img);}
   card.append(node('small',p.brand+' '+p.series),node('strong',p.name),node('span',dims(p)));list.append(card);
  }
  const message=$('quoteMessage');message.hidden=!consult||!values.length;
  message.value=values.length?['마루 비교 견적을 문의합니다.',...values.map((id,i)=>{const p=catalog.get(id);return (i+1)+'. '+name(p)+' · '+dims(p);}), '제품 사진과 비교표',linkFor(values)].join('\n'):'';
  const chat=node('a',values.length?'견적 복사 · 카카오채널 열기':'카카오채널 열기');
  chat.href=channel;chat.target='_blank';chat.rel='noopener noreferrer';chat.className='kakaoQuote';
  function copy(){
   message.hidden=false;message.focus();message.select();
   let copied=false;try{copied=document.execCommand('copy');}catch{}
   if(copied){status.textContent='복사했습니다. 채팅창에 붙여넣고 전송해 주세요.';return;}
   status.textContent='아래 견적 내용을 길게 눌러 복사한 뒤 채팅창에 붙여넣어 주세요.';
   navigator.clipboard?.writeText(message.value).then(()=>{status.textContent='복사했습니다. 채팅창에 붙여넣고 전송해 주세요.';}).catch(()=>{});
  }
  if(values.length){chat.addEventListener('click',copy);status.textContent='채팅창에 견적 내용을 붙여넣으면 제품 사진을 볼 수 있는 비교표도 함께 전달됩니다.';}
  else status.textContent='제품의 ＋ 비교를 눌러 최대 3개를 담아 주세요.';
  actions.append(chat);if(!dialog.open)dialog.showModal();
 }
 $('quoteClose').onclick=()=>$('quoteDialog').close();
 for(const b of document.querySelectorAll('[data-quote-consult]'))b.onclick=()=>open(ids,true);
 window.addEventListener('pageshow',()=>{try{ids=clean(JSON.parse(sessionStorage.getItem(key)));}catch{}tray();window.dispatchEvent(new Event('maru-quote-change'));});
 document.addEventListener('DOMContentLoaded',()=>{tray();if(initialLink)open(initialLink.split(','));});
 return {get ids(){return ids.slice()},set,toggle,open,tray,addTiles};
})();
