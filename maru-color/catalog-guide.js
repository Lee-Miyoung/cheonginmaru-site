'use strict';
window.MaruGuide=(()=>{
  const params=new URLSearchParams(location.search);
  const shape=params.get('shape')||'wood';
  const labels={white:'화이트',beige:'베이지',gray:'그레이',black:'블랙',natural:'내추럴',brown:'브라운'};
  const common=['white','beige','gray','black'];
  const key=(type,color)=>'maru-browse-v1:'+type+':'+color;
  const read=k=>{try{return JSON.parse(sessionStorage.getItem(k));}catch{return null;}};
  const write=(k,v)=>{try{sessionStorage.setItem(k,JSON.stringify(v));}catch{}};
  const colorKey=c=>c==='dark'?'black':c;
  const incoming=params.get('color')||'all';
  const previous=params.get('browse')==='1'?read(key(shape,incoming)):null;
  let snapshot;
  let pressedLink=null, pressedY=0;
  document.addEventListener('pointerdown',event=>{
    pressedLink=event.target.closest('.maru-form-tabs a,a[data-cross-color]');
    if(pressedLink)pressedY=window.scrollY;
  },true);
  function configure(getState){snapshot=getState;}
  function transfer(link,targetColor){
    const url=new URL(link.href);
    const dest=url.searchParams.get('shape')||'wood';
    if(dest===shape||!snapshot)return;
    const state=snapshot();
    write(key(shape,colorKey(state.color)),{...state,y:pressedLink===link?pressedY:window.scrollY});
    pressedLink=null;
    const c=colorKey(targetColor||state.color);
    const supported=dest==='tile'?common.includes(c):c in labels;
    const next=supported?c:'all';
    const saved=read(key(dest,next));
    url.searchParams.set('browse','1');
    if(next!=='all')url.searchParams.set('color',next);else url.searchParams.delete('color');
    if(dest==='wood'&&saved?.band)url.searchParams.set('width',saved.band);
    if(dest!=='wood'&&saved?.band)url.searchParams.set('band',saved.band);
    link.href=url.href;
  }
  document.addEventListener('click',e=>{
    const link=e.target.closest('.maru-form-tabs a,a[data-cross-color]');
    if(link&&!e.ctrlKey&&!e.metaKey&&!e.altKey&&!e.shiftKey)transfer(link,link.dataset.crossColor);
  },true);
  function restore(){
    if(params.get('browse')!=='1')return;
    requestAnimationFrame(()=>requestAnimationFrame(()=>{
      if(previous)window.scrollTo({top:previous.y,behavior:'instant'});
      else document.querySelector(shape==='wood'?'#filters':'#tileColors')?.scrollIntoView({block:'start',behavior:'instant'});
    }));
  }
  const advice={
    white:'화이트 벽과 밝은 패브릭 소파를 둔 거실에 어울려요.',
    beige:'크림색 주방과 오크 식탁을 함께 놓은 다이닝 공간에 어울려요.',
    gray:'회색 소파와 무광 금속 조명을 둔 차분한 거실에 어울려요.',
    natural:'린넨 커튼과 밝은 원목 가구를 둔 침실에 어울려요.',
    brown:'아이보리 벽과 짙은 가구가 만나는 거실·주방에 어울려요.',
    black:'밝은 벽과 가구로 바닥의 대비를 살린 서재에 어울려요.'
  };
  function recommendation(host,color,name){
    const c=colorKey(color);
    const text=document.createElement('p');text.className='room-advice';
    text.textContent=name==='앤내추럴'?'아이보리 벽과 짙은 주방 가구 사이를 브라운 나뭇결로 잇고 싶은 집에 어울려요.':advice[c]||(shape==='tile'?'큰 면의 패턴을 살릴 수 있는 거실·다이닝 공간에 추천해요.':'바닥 무늬가 잘 드러나는 간결한 가구 배치에 추천해요.');
    host.append(text);
    if(!['wood','tile'].includes(shape))return;
    const other=shape==='wood'?'타일형':'우드형';
    const cross=document.createElement('a');cross.className='cross-floor';
    cross.href=document.querySelector(shape==='wood'?'#tileForm':'#woodForm').href;
    cross.dataset.crossColor=c;
    cross.textContent=(common.includes(c)?'같은 '+labels[c]+'의 ':'')+other+' 보기 →';
    host.append(cross);
  }
  return {configure,previous,restore,recommendation};
})();
