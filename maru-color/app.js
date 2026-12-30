'use strict';
if(!['tile','dry','hardwood'].includes(new URLSearchParams(location.search).get('shape'))){
const groups=['전체','화이트','그레이','베이지','내추럴','브라운','블랙'];
const bands={
  all:{title:'전체 폭',scenes:[711,33030,30305,1271]},
  '115':{title:'115mm 이하',scenes:[81101,81102,81116]},
  '165':{title:'161~168mm',scenes:[711,5017,2119,11091,10742,1187]},
  '190':{title:'190mm대',scenes:[33030,1276,36004,33034,36002,1277]},
  '200':{title:'200mm 이상',scenes:[30305,1271,2323,2127,2324,30304]}
};
const bandOf=i=>lines[i][2]<=115?'115':lines[i][2]>=200?'200':lines[i][2]>=190?'190':'165';
const initialWidth=new URLSearchParams(location.search).get('width');
let band=Object.keys(bands).includes(initialWidth)?initialWidth:'all';
const byWidth=()=>band==='200'||band==='all';
const baseNames={composite:'복합(합판+보드)',unknown:'베이스 미확인',ply:'합판',board:'보드',mineral:'미네랄 코어'};
const lineBase=i=>lines[i][0]==='성원'&&lines[i][1]==='오르보'?'ply':['SB강 95','뉴트로'].includes(lines[i][1])?'board':lines[i][1].startsWith('듀오 ')?'composite':lines[i][1].startsWith('스토리플로어 ')?'board':lines[i][0]==='네스트'&&lines[i][1]==='미네랄마루 우드형'?'mineral':bandOf(i)==='200'?(i===12?'ply':'unknown'):[2,4,7,8].includes(i)?'board':'ply';
const opposite=base=>base==='ply'?'board':'ply';
const baseTitle=b=>['mineral','composite','unknown'].includes(b)?baseNames[b]:baseNames[b]+' 베이스';
const baseBadge=(base,long=false)=>'<span class="baseBadge '+base+'">'+(long?baseTitle(base):baseNames[base])+'</span>';
const badge=(i,long=false)=>byWidth()?'<span class="baseBadge width">'+lines[i][2]+'mm</span>':baseBadge(lineBase(i),long);
const category=p=>byWidth()?p.width+'mm':baseTitle(p.base);
const mixed=items=>byWidth()||items.some(p=>['mineral','composite','unknown'].includes(p.base))?items.length>=2:items.some(p=>p.base==='ply') && items.some(p=>p.base==='board');
const missingBase=items=>!byWidth() && items.length && !items.some(p=>['mineral','composite','unknown'].includes(p.base)) && !mixed(items)?opposite(items[0].base):null;
const num=n=>n.toLocaleString('en-US');
const photoName=(p,key)=>key==='pattern'?'패턴 사진':p.kind==='패턴'?'패턴 전체':p.kind==='원장'?'패턴 전체':'공간 사진';
const allProducts=inventory.map(p=>{
  const [brand,series,width,standard,,thickness=7.5]=lines[p.line];
  const length=p.length||standard;
  const label=brand+' '+series;
  const spec=width+' × '+num(length)+' × '+thickness+' mm';
  const dimensions=width+'<i>×</i>'+length+'<i>×</i>'+thickness;
  const short=p.line===3?p.name.replace(/^그랜드 /,'').replace(/ 165$/,''):p.name.replace(/1900$/,'');
  const tone=p.tone || groups[p.group]+' 계열';
  return {...p,name:window.maruDisplayName(p.id,p.name),originalGroup:p.group,originalTone:p.tone,cases:[...(window.MaruCases?.forProduct(p.id)||[]),...(p.legacyCases||[])].filter((site,index,all)=>all.findIndex(other=>other.post===site.post)===index),width,length,base:lineBase(p.line),brand,series,label,short:window.maruDisplayName(p.id,short),spec,dimensions,tone,mini:k=>/^https:\/\//.test(p[k])?p[k]:p[k].replace('images/','thumb/').replace(/\.[^.]+$/,'.webp')};
});
let products=[],activeSeries=[],colors=[],scenes=[],sceneIndex=0;
const saved=new Map();
const norm=v=>v.toLowerCase().replace(/텍스처/g,'텍스쳐').replace(/[^가-힣a-z0-9]/g,'');
const match=(p,v)=>v.trim().split(/\s+/).every(term=>norm([p.label,p.series.startsWith('스토리플로어')?'스킨플로어 스킨마루':'',p.label.replace('진 ',''),p.name,p.english||'',p.code,p.tag,p.tone,groups[p.group],category(p),p.spec,p.line===2?'SB마루강':''].join(' ')).includes(norm(term)));
let activeLines=[],pending=[],base='all';
const find = id=>products.find(p=>p.id===id);
const $ = id=>document.getElementById(id);
const icons={
  book:'<path d="M12 6Q7 3 2 5v14q5-2 10 1 5-3 10-1V5q-5-2-10 1v14"/>',
  compare:'<rect x="2.5" y="4" width="7.5" height="16" rx="1.7"/><rect x="14" y="4" width="7.5" height="16" rx="1.7"/>',
  room:'<rect x="3" y="3" width="18" height="18" rx="3"/><circle cx="8.5" cy="8.5" r="1.6"/><path d="m4 18 5-5 3 2 5-6 4 5"/>',
  grain:'<rect x="3" y="3" width="18" height="18" rx="2"/><path d="M9 3v18m6-18v18M3 11h6m0 4h6m0-7h6"/>',
  expand:'<path d="M8.5 3H3v5.5M15.5 3H21v5.5M3 15.5V21h5.5M21 15.5V21h-5.5"/>',
  left:'<path d="m15 5-7 7 7 7"/>',right:'<path d="m9 5 7 7-7 7"/>',
  close:'<path d="m5 5 14 14M19 5 5 19"/>',plus:'<path d="M5 12h14m-7-7v14"/>',
  minus:'<path d="M5 12h14"/>',check:'<path d="m4 12 5 5L20 6"/>',
  reset:'<path d="M4 4v6h6M4 10a8.5 8.5 0 1 1 .8 6"/>',
  edit:'<path d="M4 7h6m4 0h6M4 17h10m4 0h2"/><circle cx="12" cy="7" r="2"/><circle cx="16" cy="17" r="2"/>',
  down:'<path d="m6 9 6 6 6-6"/>',
  search:'<circle cx="10" cy="10" r="6.8"/><path d="m15 15 6 6"/>'
};
function icon(id){
  return '<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round">'+icons[id]+'</svg>';
}
document.querySelectorAll('[data-icon]').forEach(n=>n.outerHTML=icon(n.dataset.icon));
const colorKeys=['all','white','gray','beige','natural','brown','black'];
let color=Math.max(0,colorKeys.indexOf(new URLSearchParams(location.search).get('color'))), mode='room', compareMode='room', selected=[], draft=[];
let requestedColor=color;
const params=new URLSearchParams(location.search);
const caseNav=window.MaruCaseNavigation;
const caseOriginId=caseNav?.active?Number(caseNav.target):0;
let followCaseColor=!!caseOriginId;
let casesOnly=params.get('cases')==='1' && !!window.MaruCases;
const featuredCase=new Map();
const photos=window.MaruPhotoDisplay;
const caseFor=p=>p.cases.find(c=>c.post===featuredCase.get(p.id)?.post&&c.src===featuredCase.get(p.id)?.src)||p.cases[photos.caseIndex(p)];
$('caseFilter').hidden=!window.MaruCases;
$('woodOrder').onchange=renderGallery;
$('caseFilter').onclick=()=>{casesOnly=!casesOnly;updateAddress();renderGallery();};
$('woodBase').onchange=renderGallery;
const basePass=p=>(base==='all'||p.brand===base)&&(!$('woodBase').value||p.base===$('woodBase').value);
$('bases').onclick=e=>{
  const button=e.target.closest('[data-base]');if(!button)return;
  base=button.dataset.base;renderGallery();
};
const layers=[];
function show(d) {
  if(d.open) return;
  layers.push(d);
  document.documentElement.classList.add('locked');
  d.showModal();
  d.scrollTop=0;
}
for(const d of document.querySelectorAll('dialog')){
  const closeButton=d.querySelector('[data-close]');
  if(!closeButton)continue;
  closeButton.onclick=()=>d.close();
  d.addEventListener('close',()=>{
    const i=layers.indexOf(d);if(i>=0) layers.splice(i,1);
    if(!layers.length) document.documentElement.classList.remove('locked');
    hideNotice();
  });
  let outside=false;
  function off(e){const r=d.getBoundingClientRect();return e.clientX<r.left || e.clientX>r.right || e.clientY<r.top || e.clientY>r.bottom;}
  d.onpointerdown=e=>outside=off(e);
  d.addEventListener('click',e=>{if(outside && e.target===d && off(e)) d.close();outside=false;});
}
let timeout;
function hideNotice(){clearTimeout(timeout);$('toast').hidden=true;}
function notice(text){
  hideNotice();
  const host=layers.at(-1)||document.body;
  host.append($('toast'));$('toast').textContent=text;$('toast').hidden=false;
  timeout=setTimeout(hideNotice,2600);
}
function shift(n){
  sceneIndex=(sceneIndex+n+scenes.length)%scenes.length;
  const s=scenes[sceneIndex], p=find(s.id);
  $('scene').src=s.src;$('scene').alt=p.name+' 공간 사진';$('heroName').textContent=p.label+' · '+p.short;
  $('scene').dataset.code=p.code;
}
$('prev').onclick=()=>shift(-1);$('next').onclick=()=>shift(1);
$('heroOpen').onclick=()=>{
  const s=scenes[sceneIndex];openPhoto(find(s.id),s.src,scenes.map(s=>find(s.id)));
};
let startSwipe;
document.querySelector('.hero').addEventListener('touchstart',e=>{
  startSwipe=e.touches.length===1?[e.touches[0].clientX,e.touches[0].clientY]:null;
},{passive:true});
document.querySelector('.hero').addEventListener('touchend',e=>{
  if(!startSwipe)return;
  const dx=e.changedTouches[0].clientX-startSwipe[0],dy=e.changedTouches[0].clientY-startSwipe[1];
  if(Math.abs(dx)>55 && Math.abs(dx)>2*Math.abs(dy)) shift(dx>0?-1:1);startSwipe=null;
},{passive:true});
function modeControls(node,handler){
  node.innerHTML='<button data-mode="room">'+icon('room')+'공간 사진</button><button data-mode="pattern">'+icon('grain')+'패턴 사진</button>';
  node.onclick=e=>{const b=e.target.closest('button');if(b)handler(b.dataset.mode);};
}
function setMode(node,v){
  for(const b of node.children)b.setAttribute('aria-pressed',b.dataset.mode===v);
}
const lineName=i=>lines[i].slice(0,2).join(' ');
const lineCount=i=>allProducts.filter(p=>p.line===i).length;
$('refList').innerHTML=lines.map((l,i)=>'<a href="'+l[4]+'" target="_blank" rel="noopener noreferrer"><b>'+lineName(i)+'</b><span>'+lineCount(i)+'종</span></a>').join('')+
  '<a href="https://www.nova-design.co.kr/ko/nova/catalogue/list.php" target="_blank" rel="noopener noreferrer">노바 통합 카탈로그<span>2026</span></a><a href="https://www.greendongwha.com/product/dwelling" target="_blank" rel="noopener noreferrer">동화자연마루 제품 페이지<span>주거용</span></a>';
$('sources').onclick=()=>show($('references'));
function setLineTitle(){
  $('lineTitle').textContent=activeLines.length?(activeLines.length===1?lineName(activeLines[0]):activeLines.length+'개 제품군'):'전체 제품군';
}
function markLines(){
  [...$('lineButtons').children].forEach((b,i)=>b.setAttribute('aria-pressed',pending.includes(activeSeries[i])));
  const all=pending.length===activeSeries.length;
  $('allLines').textContent=all?'전체 해제':'전체 선택';
  $('applyLines').disabled=!pending.length;
  $('applyLines').textContent=all?'전체 보기':pending.length+'개 제품군 보기';
}
$('chooseSeries').onclick=()=>{
  pending=activeLines.slice();
  $('lineButtons').replaceChildren(...activeSeries.map(i=>{
    const b=document.createElement('button');
    b.innerHTML='<i>'+icon('check')+'</i><span>'+lineName(i)+'</span>'+badge(i)+'<small>'+lineCount(i)+'종</small>';
    b.onclick=()=>{pending=pending.includes(i)?pending.filter(j=>j!==i):pending.concat(i);markLines();};
    return b;
  }));
  markLines();show($('lineSelect'));
};
$('allLines').onclick=()=>{pending=pending.length===activeSeries.length?[]:activeSeries.slice();markLines();};
$('applyLines').onclick=()=>{
  activeLines=pending.length===activeSeries.length?[]:pending.slice();$('lineSelect').close();
  setLineTitle();renderGallery();
};
$('query').oninput=()=>renderGallery();
$('clearFilters').onclick=$('empty').querySelector('button').onclick=()=>{
  $('woodBase').value='';casesOnly=false;chooseBand('all');setColor(0);base='all';activeLines=[];$('lineTitle').textContent='전체 제품군';$('query').value='';makeFilters();renderGallery();
};
function setColor(value){
  followCaseColor=false;requestedColor=0;color=value;updateAddress();
}
function makeFilters(){
  $('filters').innerHTML=colors.map(i=>{
    const g=groups[i], preferred=band==='165'&&find([0,5024,11091,712,714,715,710][i]);
    const sample=preferred?.group===i?preferred:products.find(p=>p.group===i)||allProducts.find(p=>p.group===i);
    return '<button aria-pressed="'+(color===i)+'" data-color="'+i+'">'+(i&&sample?'<img alt="" src="'+sample.mini('pattern')+'">':'')+g+(i?'':'<span id="total"></span>')+'</button>';
  }).join('');
  $('filters').onclick=e=>{
    const b=e.target.closest('button');if(!b)return;
    setColor(Number(b.dataset.color));
    for(const el of $('filters').children)el.setAttribute('aria-pressed',el===b);
    renderGallery();
  };
}
function labelButton(b,p){
  const on=selected.includes(p);
  b.setAttribute('aria-pressed',on);
  b.setAttribute('aria-label',(byWidth()?p.series+' ':'')+p.name+(on?' 선택 해제':' 선택'));
  b.innerHTML=icon(on?'check':'plus')+(on?'선택 해제':'선택');
}
function appendCaseButton(parent,p,openProduct){
  window.MaruPortfolio.appendBlogLinks(parent,p.cases,p.id,openProduct);
  if(!p.legacyCases?.length)return;
  for(const link of parent.querySelectorAll('.caseEntry')){
    const post=new URL(link.href).pathname.split('/').pop();
    const site=p.legacyCases.find(item=>item.post===post);
    if(!site)continue;
    link.href='https://m.blog.naver.com/chonginmaru/'+post;
    const button=document.createElement('button');
    button.type='button';button.className='patternDetail';
    button.textContent='시공 사진 보기';
    button.setAttribute('aria-label',site.title+' 시공 사진 보기');
    button.onclick=()=>openCase(p,p.cases.find(item=>item.post===post)||site);
    link.after(button);
  }
}
function woodProductFocus(){
  const origin=caseOriginId&&allProducts.find(p=>p.id===caseOriginId);
  if(!origin||!caseNav?.active)return;
  const groupId=bandOf(origin.line), same=allProducts.filter(p=>bandOf(p.line)===groupId&&(origin.group?p.group===origin.group:true)&&p.id!==origin.id);
  // Existing product color classification is the source of truth. Prefer exact width and the existing similar list.
  const similar=new Set(origin.similar||[]);
  same.sort((p,q)=>Number(q.width===origin.width)-Number(p.width===origin.width)||Number(similar.has(q.id))-Number(similar.has(p.id)));
  const toData=p=>({id:p.id,brand:p.brand,series:p.series,name:p.short,type:p.base==='mineral'?'우드형 미네랄마루':'우드형 강마루',group:bands[bandOf(p.line)].title,spec:p.spec,base:baseTitle(p.base),color:p.group?groups[p.group]+' 계열':'색상 미확인',swatch:['','#eee8db','#a6a49f','#d6bfa1','#c7a77d','#8a6041','#44413e'][p.group]||'',sources:[p.pattern?p.mini('pattern'):'',p.pattern,p.room].filter(Boolean)});
  const broad=origin.group?allProducts.filter(p=>p.id!==origin.id&&bandOf(p.line)!==groupId&&p.group===origin.group).sort((p,q)=>Math.abs(p.width-origin.width)-Math.abs(q.width-origin.width)):[];
  const list=[origin,...same,...broad],chosen=caseNav.pick(origin,[...same,...broad]);
  if(same.length&&chosen.length&&!chosen.some(p=>bandOf(p.line)===groupId))chosen[chosen.length-1]=same[0];
  caseNav.product(toData(origin),chosen.map(p=>({...toData(p),matchLabel:bandOf(p.line)===groupId?'같은 폭 구간':'다른 폭 · 같은 색상'})),{
    caption:origin.group?'같은 색상 계열의 마루':'같은 폭 구간의 마루',
    open:id=>{const p=list.find(item=>String(item.id)===String(id));if(p)openPhoto(p,p[mode]||p.pattern,list);},
    more:()=>{if(band!==groupId)chooseBand(groupId);$('woodBase').value='';casesOnly=false;base='all';activeLines=[];$('query').value='';setLineTitle();followCaseColor=true;color=origin.group||0;requestedColor=color;updateAddress();makeFilters();renderGallery();$('woodViewSummary').scrollIntoView({block:'start',behavior:'smooth'});}
  });
}
function renderGallery(){
  const matching=products.filter(p=>(!activeLines.length||activeLines.includes(p.line)) && match(p,$('query').value));
  const installed=matching.filter(p=>window.MaruPortfolio.caseCount(p.cases,p.id)>0);
  $('caseFilter').setAttribute('aria-pressed',casesOnly);
  $('caseCount').textContent=installed.filter(p=>basePass(p)&&(!color||p.group===color)).length+'종';
  const subset=casesOnly?installed:matching;
  const byColor=subset.filter(p=>!color||p.group===color);
  for(const btn of $('bases').children){
    const key=btn.dataset.base;
    btn.setAttribute('aria-pressed',key===base);
    if(key!=='all')btn.querySelector('span').textContent=byColor.filter(p=>p.brand===key&&(!$('woodBase').value||p.base===$('woodBase').value)).length;
  }
  const list=window.MaruPortfolio.sortCases(byColor.filter(basePass),$('woodOrder').value);
  if(caseOriginId){const i=list.findIndex(p=>p.id===caseOriginId);if(i>0)list.unshift(...list.splice(i,1));}
  setMode($('modes'),mode);
  $('total').textContent=subset.filter(basePass).length;
  $('result').textContent='총 '+list.length+'종';
  $('clearFilters').hidden=!($('woodBase').value||casesOnly||base!=='all'||color||activeLines.length||$('query').value);
  $('empty').hidden=!!list.length;
  caseNav?.view('woodViewSummary','우드형 마루',[bands[band].title,color?groups[color]+' 계열':'전체 색상',base!=='all'?base:'',$('woodBase').value?baseTitle($('woodBase').value):'']);
  woodProductFocus();
  $('gallery').replaceChildren(...list.map((p,i)=>{
    const item=document.createElement('article');
    item.dataset.id=p.id;item.dataset.base=p.base;
    if(p.id===caseOriginId)item.classList.add('case-origin-product');
    const src=mode==='room' && p.id===711?p.extras[0]:p[mode];
    const alt=(byWidth()?p.series+' ':'')+p.name+' '+photoName(p,mode);
    const tag='<span class="photoLabels">'+baseBadge(p.base)+'<span class="baseBadge width">'+p.width+'mm</span></span>';
    item.innerHTML='<button class="picture" aria-label="'+alt+' 확대" aria-haspopup="dialog"><img '+(i>3?'loading="lazy"':'loading="eager" fetchpriority="auto"')+' decoding="async" src="'+(src===p[mode]?p.mini(mode):src)+'" alt="'+alt+'">'+tag+'<span class="magnify">'+icon('expand')+'</span></button>'+
      '<div class="details"><button class="caption" aria-label="'+category(p)+' '+p.label+' '+p.name+' 상세 보기"><span>'+p.label+'</span><b>'+p.short+'</b>'+ '<small>'+p.spec+'</small></button><button class="pickButton"></button></div>';
    if(p.id===caseOriginId){const badge=document.createElement('small');badge.className='case-origin-tag';badge.textContent='시공 제품';item.querySelector('.caption').append(badge);}
    const preview=item.querySelector('.picture img');
    const hansolRoom=mode==='room' && p.brand==='한솔' && p.series.startsWith('SB강');
    photos.load(preview,hansolRoom?[src,p.pattern]:[preview.getAttribute('src'),src,p.pattern]);
    item.querySelector('.picture').onclick=item.querySelector('.caption').onclick=()=>openPhoto(p,src,list);
    item.querySelector('.pickButton').onclick=()=>toggle(p);
    appendCaseButton(item,p,()=>openPhoto(p,src,list));
    return item;
  }));
  updateSelection();
}
function changeSet(arr,p){
  if(arr.includes(p)) arr.splice(arr.indexOf(p),1);
  else if(arr.length===2 && !mixed([...arr,p])){
    notice('합판·보드 또는 미네랄 코어 제품을 함께 골라 주세요.');return false;
  }
  else if(arr.length<3) arr.push(p);
  else {notice('최대 3개까지 비교할 수 있습니다. 선택한 패턴을 하나 빼 주세요.');return false;}
  return true;
}
function toggle(p){window.MaruQuote.toggle(p.id);}
window.addEventListener('maru-quote-change',updateSelection);
function updateSelection(){
  selected=window.MaruQuote.ids.map(id=>allProducts.find(p=>String(p.id)===id)).filter(Boolean);
  document.querySelectorAll('article[data-id]').forEach(item=>{
    const p=find(Number(item.dataset.id));
    item.classList.toggle('selected',selected.includes(p));labelButton(item.querySelector('.pickButton'),p);
  });
  if($('viewer').open)labelButton($('detailAdd'),current);
  window.MaruQuote.tray();
}
$('reset').onclick=()=>window.MaruQuote.set([]);
function openPicker(initial){
  draft=Array.isArray(initial)?initial.slice():selected.slice();
  $('pickQuery').value='';$('pickColor').value='0';
  renderPicker();show($('picker'));$('pickList').scrollTop=0;
}
function renderPicker(){
  const anchor=draft[0],q=$('pickQuery').value,c=Number($('pickColor').value);
  const need=missingBase(draft);
  $('pickerTitle').textContent=need ? (band==='165'?'다른 소재 선택':baseNames[need]+' 베이스 선택'):'비교할 패턴 선택';
  const list=products.filter(p=>(!need||p.base===need||['mineral','composite','unknown'].includes(p.base)) && (!c||p.group===c) && match(p,q) && !draft.includes(p));
  const similar=anchor?anchor.similar.map(find).filter(p=>(byWidth()?p.line!==anchor.line:p.base!==anchor.base) && list.includes(p)):[];
  const rest=list.filter(p=>!similar.includes(p));
  const opts=$('options');opts.replaceChildren();
  function section(title,items,sub){
    if(!items.length)return;
    const h=document.createElement('h3');h.textContent=title;opts.append(h);
    if(sub){const s=document.createElement('p');s.textContent=sub;opts.append(s);}
    for(const p of items){
      const b=document.createElement('button');b.dataset.id=p.id;
      b.setAttribute('aria-pressed',draft.includes(p));b.dataset.base=p.base;
      b.setAttribute('aria-label',category(p)+' '+p.label+' '+p.name+(draft.includes(p)?' 선택 해제':' 선택'));
      b.innerHTML='<img loading="lazy" alt="" src="'+p.mini('pattern')+'"><span><small>'+category(p)+' · '+p.label+'</small>'+p.short+(band!=='165'||['mineral','composite','unknown'].includes(p.base)?'<small>'+p.spec+'</small>':'')+'</span><i>'+icon('check')+'</i>';
      b.onclick=()=>{
        if(!changeSet(draft,p))return;
        if(missingBase(draft))$('pickQuery').value='';
        renderPicker();$('pickList').scrollTop=0;
        $('pickQuery').blur();
      };opts.append(b);
    }
  }
  section('선택한 패턴',draft);
  if(anchor)section(anchor.short+' · 비슷한 색',similar,byWidth()?'제조사 패턴 사진에서 색이 비슷한 다른 제품군입니다.':'공식 패턴 사진에서 색이 비슷한 '+baseNames[opposite(anchor.base)]+' 베이스 제품입니다.');
  section(c||q?'검색 결과':(similar.length?'다른 패턴':'전체 패턴'),rest);
  $('emptyPick').hidden=!!list.length;
  $('pickerDone').disabled=!mixed(draft);
  $('pickerDone').textContent='비교하기 ('+draft.length+'/3)';
}
$('pickQuery').oninput=$('pickColor').onchange=()=>{renderPicker();$('pickList').scrollTop=0;};
$('pickerReset').onclick=()=>{draft=[];$('pickQuery').value='';$('pickColor').value='0';renderPicker();$('pickList').scrollTop=0;};
$('pickerDone').onclick=()=>{
  if(!mixed(draft))return;
  const other=window.MaruQuote.ids.filter(id=>!allProducts.some(p=>String(p.id)===id));
  if(other.length+draft.length>3){notice('선택함에는 최대 3개까지 담을 수 있습니다.');return;}
  window.MaruQuote.set([...other,...draft.map(p=>p.id)]);$('picker').close();if(other.length)window.MaruQuote.open();else openCompare();
};
$('editSet').onclick=()=>openPicker();
$('openTray').onclick=()=>window.MaruQuote.open();
$('compareNow').onclick=()=>selected.length===window.MaruQuote.ids.length&&mixed(selected)&&(band==='all'||selected.every(p=>bandOf(p.line)===band))?openCompare():window.MaruQuote.open();
$('related').onclick=()=>{
  const p=current;
  if(selected.length>=3 && !selected.includes(p)){notice('선택함에서 패턴을 하나 빼 주세요.');return;}
  if(window.MaruQuote.ids.length!==selected.length){if(!window.MaruQuote.ids.includes(String(p.id)))toggle(p);window.MaruQuote.open();return;}
  const next=[p,...selected.filter(v=>v!==p)];
  if(next.length===3 && !mixed(next)){notice('합판과 보드를 함께 비교할 수 있도록 선택한 패턴을 하나 빼 주세요.');return;}
  openPicker(next);
};
// Scale each image from its unmodified source. The comparison uses one shared transform.
function zoomButtons(node,apply){
  node.innerHTML='<button aria-label="축소">'+icon('minus')+'</button><button aria-label="배율 초기화" title="배율 초기화">100%</button><button aria-label="확대">'+icon('plus')+'</button>';
  const [down,reset,up]=node.children;
  down.onclick=()=>apply(-.5);up.onclick=()=>apply(.5);reset.onclick=()=>apply(0);
  return scale=>{down.disabled=scale<=1;up.disabled=scale>=4;reset.textContent=Math.round(scale*100)+'%';};
}
const clamp=(x,min,max)=>Math.max(min,Math.min(max,x));
let shared=1;
const syncDisplay=zoomButtons($('syncZoom'),inc=>{
  shared=inc?clamp(shared+inc,1,4):1;
  syncDisplay(shared);
  $('columns').style.setProperty('--zoom',shared);
});
// Public comparison URLs are built from the catalog, never from a partner or referring URL.
function comparisonQuery(){
  const q=new URLSearchParams({width:band,compare:selected.map(p=>p.id).join('-')});
  if(compareMode==='pattern')q.set('view','pattern');
  if(compareMode==='sites'&&selected.every(p=>caseFor(p))){
    q.set('view','sites');
    q.set('posts',selected.map(p=>caseFor(p).post).join('-'));
  }
  return q;
}
function sharedSelection(){
  const raw=params.get('compare');
  if(!raw||!/^[1-9]\d{0,8}(?:-[1-9]\d{0,8}){1,2}$/.test(raw))return;
  const items=raw.split('-').map(n=>allProducts.find(p=>p.id===Number(n)));
  if(items.includes(undefined)||new Set(items).size!==items.length)return;
  if(initialWidth==='all')return {items,width:'all'};
  const width=bandOf(items[0].line);
  if(items.some(p=>bandOf(p.line)!==width)||(initialWidth&&initialWidth!==width))return;
  if(items.length<2||width!=='200'&&!items.some(p=>['mineral','composite','unknown'].includes(p.base))&&new Set(items.map(p=>p.base)).size!==2)return;
  return {items,width};
}
function shareData(){
  const url=new URL('https://cheonginmaru.com/maru-color/');
  url.search=comparisonQuery().toString();
  const title='청인마루 · 마루 색상 '+selected.length+'종 비교';
  const text=selected.map(p=>p.label+' '+p.short).join(' / ');
  return {title,text,url:url.href};
}
function offerCopy(data,kakao){
  $('shareText').value=kakao?[data.title,data.text,data.url].join('\n'):data.url;
  $('shareInstructions').textContent=kakao?'아래 내용을 복사해 카카오톡 대화방에 붙여넣으세요.':'아래 주소를 복사해 보내면 같은 제품을 나란히 볼 수 있습니다.';
  $('copyMessage').textContent=kakao?'제품명과 링크 복사':'링크 복사';
  $('shareResult').textContent='';
  show($('shareDialog'));
}
async function copyText(text){
  try{
    await navigator.clipboard.writeText(text);
    return true;
  }catch{return false}
}
$('shareText').onclick=e=>e.currentTarget.select();
$('copyMessage').onclick=async()=>{
  const field=$('shareText');
  field.focus();field.select();field.setSelectionRange(0,field.value.length);
  const ok=await copyText(field.value);
  $('shareResult').textContent=ok?'복사했습니다. 대화방에 붙여넣으세요.':'선택한 내용을 길게 눌러 복사하거나 Ctrl+C를 눌러 주세요.';
};
$('copyCompare').onclick=async()=>{
  const data=shareData();
  const copied=await copyText(data.url);
  if(!$('comparison').open)return;
  if(copied)notice('비교 링크를 복사했습니다.');
  else offerCopy(data,false);
};
$('shareCompare').onclick=async()=>{
  const data=shareData();
  if(typeof navigator.share==='function'){
    try{
      await navigator.share(data);
      return;
    }catch(e){
      if(e.name==='AbortError')return;
    }
  }
  if($('comparison').open)offerCopy(data,true);
};
$('comparison').addEventListener('close',updateAddress);

function openCompare(view){
  if(!mixed(selected))return openPicker();
  if(!$('comparison').open) compareMode=['pattern','sites'].includes(view)?view:mode;
  drawComparison();show($('comparison'));updateAddress();
}
// Keep the matching manufacturer thumbnail visible while the original decodes.
function comparisonImage(target,p,kind){
  const thumb=target.querySelector('img');
  const full=new Image();
  photos.load(thumb,[p.mini(kind),p[kind]]);
  if(p.mini(kind)===p[kind])return;
  full.alt=thumb.alt;full.referrerPolicy='no-referrer';
  full.decoding='async';
  const upgrade=()=>{if(thumb.parentElement===target && full.naturalWidth){if(thumb.nextElementSibling?.classList.contains('photoMissing'))thumb.nextElementSibling.remove();thumb.replaceWith(full);}};
  full.onload=()=>{
    if(full.decode)full.decode().then(upgrade,upgrade);
    else upgrade();
  };
  full.src=p[kind];
}
function drawComparison(){
  const canShowCases=selected.every(p=>p.cases.length);
  $('caseMode').hidden=!canShowCases;
  if(!canShowCases && compareMode==='sites')compareMode='room';
  if($('comparison').open)updateAddress();
  const onSite=compareMode==='sites';
  setMode($('compareModes'),compareMode);
  shared=1;syncDisplay(1);
  $('columns').style.setProperty('--zoom',1);
  $('columns').style.setProperty('--n',selected.length);
  $('compareNote').textContent=[...new Set(selected.map(p=>p.note?p.short+' · '+p.note:'').filter(Boolean))].join(' ');
  $('compareNote').hidden=!$('compareNote').textContent;
  const ordered=selected.slice().sort((a,b)=>Number(a.base==='board')-Number(b.base==='board'));
  $('columns').replaceChildren(...ordered.map(p=>{
    const item=document.createElement('section');
    item.dataset.base=p.base;item.dataset.id=p.id;
    const site=onSite?caseFor(p):null;
    const alt=compareMode==='pattern'?'room':'pattern';
    const title=site?'시공사례 · '+site.title.replaceAll('&','&amp;').replaceAll('"','&quot;').replaceAll('<','&lt;'):photoName(p,compareMode);
    item.innerHTML='<div class="colName">'+badge(p.line,true)+'<span class="series">'+p.label+'</span><h3>'+p.short+'</h3></div>'+
      '<button class="comparePhoto" aria-label="'+(byWidth()?p.series+' ':'')+p.name+' '+title+' 크게 보기"><img alt="'+p.name+' '+title+'"><span class="magnify">'+icon('expand')+'</span></button>'+
      '<button class="strip" aria-label="'+p.name+' '+photoName(p,alt)+' 확대"><img alt="" ></button><b>'+p.tone+'</b><p class="dimensions">'+p.dimensions+'</p><small class="compareTag">'+baseNames[p.base]+' · '+p.width+'mm'+'</small>';
    const tag=item.querySelector('.compareTag');
    if(site){
      photos.load(item.querySelector('.comparePhoto img'),photos.imageSources(site.src,'large'),'시공 사진은 블로그 원문에서 확인해 주세요.');
      tag.classList.add('projectCaption');
      tag.textContent=[site.title,site.area,site.size||(p.line===6?'시공 규격은 원문 참고':'')].filter(Boolean).join(' · ');
      if(p.line===6)item.querySelector('.dimensions').insertAdjacentText('afterbegin','상품 규격 ');
    }else comparisonImage(item.querySelector('.comparePhoto'),p,compareMode);
    appendCaseButton(tag,p,true);
    comparisonImage(item.querySelector('.strip'),p,alt);
    item.querySelector('.comparePhoto').onclick=()=>site?openCase(p,site):openPhoto(p,p[compareMode],ordered);
    item.querySelector('.strip').onclick=()=>openPhoto(p,p[alt],ordered);
    return item;
  }));
}
modeControls($('compareModes'),kind=>{compareMode=kind;drawComparison();});
$('compareModes').insertAdjacentHTML('beforeend','<button id="caseMode" data-mode="sites" hidden>시공사례</button>');
modeControls($('modes'),kind=>{mode=kind;renderGallery();});
let current, photoList=[], family='room', scale=1, tx=0, ty=0;
const stage=$('pan'), big=$('big');
const pointers=new Map();
let drag, lastTap, tapPoint;
const zoomDisplay=zoomButtons($('detailZoom'),step=>adjust(step?scale+step:1));
function moveImage(){
  const maxX=Math.max(0,(big.offsetWidth*scale-stage.clientWidth)/2);
  const maxY=Math.max(0,(big.offsetHeight*scale-stage.clientHeight)/2);
  tx=clamp(tx,-maxX,maxX);ty=clamp(ty,-maxY,maxY);
  big.style.transform='translate('+tx+'px,'+ty+'px) scale('+scale+')';
  zoomDisplay(scale);stage.classList.toggle('zoomed',scale>1);
}
function adjust(next,x=0,y=0){
  const prev=scale;scale=clamp(next,1,4);
  tx=x-(x-tx)*scale/prev;ty=y-(y-ty)*scale/prev;
  moveImage();
}
// 시공사례는 제조사 사진과 분리하고, 같은 확대·이동 조작을 사용합니다.
let activeCase=null;
let caseReturn=null;
function openCase(p,site){
  if($('viewer').open&&!activeCase){
    const product=current, list=photoList, image=big.getAttribute('src'), y=$('viewer').scrollTop;
    caseReturn=()=>{openPhoto(product,image,list);$('viewer').scrollTop=y;};
  }
  current=p;activeCase=site;
  featuredCase.set(p.id,site);
  const thumb=document.querySelector('article[data-id="'+p.id+'"] .caseButton img');
  if(thumb)photos.load(thumb,[site.src],'원문 링크');
  const pos=p.cases.indexOf(site);
  $('viewer').classList.add('onSite');
  $('detailName').textContent=p.short;
  $('detailCode').textContent=p.label+' · 청인마루 시공사례';
  $('detailAdd').hidden=$('comparison').open;
  labelButton($('detailAdd'),p);
  $('detailAdd').onclick=()=>toggle(p);
  $('caseTitle').textContent=site.title;
  $('caseIndex').textContent=(pos+1)+' / '+p.cases.length;
  $('caseNote').textContent=[site.area,site.size].filter(Boolean).join(' · ');
  $('casePosts').replaceChildren(...[site.post,site.extraPost].filter(Boolean).map((post,i)=>{
    const link=document.createElement('a');
    link.href=(p.legacyCases?.some(c=>c.post===post)?'https://m.blog.naver.com':'https://blog.naver.com')+'/chonginmaru/'+post;
    link.textContent=i?'다른 시공 글 ↗':'블로그 전체 사진 ↗';
    link.target='_blank';link.rel='noopener noreferrer';
    return link;
  }));
  $('showOfficial').onclick=()=>openPhoto(p,p.room,photoList.includes(p)?photoList:[p]);
  $('back').hidden=$('forward').hidden=p.cases.length===1;
  $('back').setAttribute('aria-label','이전 시공사례');
  $('forward').setAttribute('aria-label','다음 시공사례');
  show($('viewer'));chooseImage(site.src);
  big.alt=p.label+' '+p.short+' · '+site.title+' 시공사례';
  $('viewer').scrollTop=0;
}
$('viewer').querySelector('[data-close]').onclick=()=>{
  if(activeCase&&caseReturn){const restore=caseReturn;caseReturn=null;restore();}
  else $('viewer').close();
};
$('viewer').addEventListener('close',()=>{
  caseReturn=null;activeCase=null;
  if($('comparison').open && compareMode==='sites')drawComparison();
  const url=new URL(location.href);
  if(url.searchParams.has('product')&&!caseNav?.active){
    url.searchParams.delete('product');url.searchParams.delete('case');url.searchParams.delete('from');
    history.replaceState(history.state,'',url);
  }
});
function showTone(p){
  const tone=p.group===p.originalGroup?[p.tone]:['청인마루 분류 · '+p.tone,p.originalTone?'색감 설명 · '+p.originalTone:''];
  $('tone').textContent=[...tone,p.english,p.code].filter(Boolean).join(' · ');
}
function openPhoto(p,src,list){
  activeCase=null;
  $('viewer').classList.remove('onSite');
  $('viewer').scrollTop=0;
  $('back').setAttribute('aria-label','이전 패턴');
  $('forward').setAttribute('aria-label','다음 패턴');
  $('detailCases').replaceChildren();
  appendCaseButton($('detailCases'),p);
  const caseList=$('detailCases').querySelector('details');
  if(caseList)caseList.open=true;
  $('roomGuide').replaceChildren();
  window.MaruGuide.recommendation($('roomGuide'),colorKeys[p.group],p.name);
  window.MaruQuote.appendFilmButton($('roomGuide'),p.id);
  current=p;photoList=list;
  $('detailName').textContent=p.line===6?p.short:p.name;$('detailCode').textContent=p.label+' · '+category(p);
  showTone(p);$('detailText').textContent=p.spec;
  $('specNote').hidden=!p.note;$('specNote').textContent=p.note||'';
  $('related').hidden=$('comparison').open;
  $('related').textContent=byWidth()||['mineral','composite','unknown'].includes(p.base)?'비슷한 색 비교':baseNames[opposite(p.base)]+' 색 찾기';
  $('official').href=p.url;
  $('detailAdd').hidden=$('comparison').open;
  labelButton($('detailAdd'),p);
  $('detailAdd').onclick=()=>toggle(p);
  $('back').hidden=$('forward').hidden=list.length<2;
  const files=[p.room,p.pattern,...p.extras];
  $('variants').replaceChildren(...files.map((f,i)=>{
    const el=document.createElement('button');
    const kind=[photoName(p,'room'),'패턴 사진',p.line===13?'제품 샘플':'카탈로그 사진 1','카탈로그 사진 2'][i];
    el.innerHTML='<img src="'+f+'" alt="'+kind+'">';
    el.title=kind;
    el.onclick=()=>chooseImage(f);
    return el;
  }));
  show($('viewer'));chooseImage(src);
}
function chooseImage(src){
  const p=current;
  scale=1;tx=ty=0;pointers.clear();drag=null;lastTap=0;
  family=src===p.pattern?'pattern':'room';
  big.alt=p.name+' '+(p.line===13 && p.extras.includes(src)?'제품 샘플':photoName(p,family));
  big.style.width="auto";
  photos.load(big,photos.imageSources(src,'large'),activeCase?'시공 사진은 블로그 원문에서 확인해 주세요.':'제품 사진을 불러올 수 없습니다. 공식 제품 정보를 확인해 주세요.');
  if(big.complete&&big.naturalWidth)fitPhoto();
  [...$('variants').children].forEach(b=>b.setAttribute('aria-pressed',b.firstChild.getAttribute('src')===src));
  moveImage();
}
function cycle(direction){
  if(activeCase){
    const list=current.cases;
    if(list.length>1)openCase(current,list[(list.indexOf(activeCase)+direction+list.length)%list.length]);
    return;
  }
  if(photoList.length<2)return;
  const p=photoList[(photoList.indexOf(current)+direction+photoList.length)%photoList.length];
  openPhoto(p,p[family],photoList);
}
$('back').onclick=()=>cycle(-1);$('forward').onclick=()=>cycle(1);
function fitPhoto(){
  if(big.naturalWidth && big.naturalHeight && stage.clientWidth){
    const ratio=big.naturalWidth/big.naturalHeight;
    big.style.width=Math.min(stage.clientWidth,stage.clientHeight*ratio)+'px';
  }
  moveImage();
}
big.addEventListener('load',fitPhoto);
function point(e){
  const r=stage.getBoundingClientRect();
  return {x:e.clientX-r.left-r.width/2,y:e.clientY-r.top-r.height/2};
}
function gesture(){
  const [a,b]=pointers.values();
  if(!a) return null;
  return {x:b?(a.x+b.x)/2:a.x,y:b?(a.y+b.y)/2:a.y,dist:b?Math.max(1,Math.hypot(a.x-b.x,a.y-b.y)):0};
}
stage.onpointerdown=e=>{
  if(e.button!==0 || pointers.size>=2)return;
  stage.setPointerCapture(e.pointerId);
  pointers.set(e.pointerId,point(e));drag=gesture();
  tapPoint=pointers.size===1?{...drag,at:performance.now()}:null;
};
stage.onpointermove=e=>{
  if(!pointers.has(e.pointerId))return;
  pointers.set(e.pointerId,point(e));
  const g=gesture();
  if(g.dist && drag.dist)adjust(scale*g.dist/drag.dist,drag.x,drag.y);
  tx+=g.x-drag.x;ty+=g.y-drag.y;drag=g;moveImage();
};
stage.onpointerup=e=>{
  if(!pointers.has(e.pointerId))return;
  pointers.delete(e.pointerId);drag=gesture();
  if(tapPoint){
    const now=performance.now(),p=point(e);
    const dx=p.x-tapPoint.x,dy=p.y-tapPoint.y;
    if(Math.hypot(dx,dy)<9 && now-tapPoint.at<370){
      if(lastTap && now-lastTap<350){adjust(scale>1?1:2.5,p.x,p.y);lastTap=0;}
      else lastTap=now;
    }else if(scale===1 && Math.abs(dx)>55 && Math.abs(dx)>2*Math.abs(dy))cycle(dx>0?-1:1);
    tapPoint=null;
  }
};
stage.onpointercancel=e=>{pointers.delete(e.pointerId);drag=gesture();tapPoint=null;};
stage.addEventListener('wheel',e=>{
  if(e.ctrlKey)return;
  e.preventDefault();
  const p=point(e);adjust(scale+(e.deltaY<0?.25:-.25),p.x,p.y);
},{passive:false});
window.addEventListener('resize',()=>{if($('viewer').open)fitPhoto();});
document.addEventListener('keydown',e=>{
  if(!$('viewer').open)return;
  if(e.key==='ArrowLeft')cycle(-1);
  if(e.key==='ArrowRight')cycle(1);
  if(e.key==='+' || e.key==='=') adjust(scale+.5);
  if(e.key==='-')adjust(scale-.5);
  if(e.key==='0')adjust(1);
});
function updateAddress(){
  const url=new URL(location.href);
  for(const name of ['compare','view','posts'])url.searchParams.delete(name);
  if(casesOnly)url.searchParams.set('cases','1');else url.searchParams.delete('cases');
  if(band==='all')url.searchParams.delete('width');else url.searchParams.set('width',band);
  if(color)url.searchParams.set('color',colorKeys[color]);else url.searchParams.delete('color');
  if($('comparison').open)url.search=comparisonQuery().toString();
  // Keep navigation back to the portfolio in the current browser, never in shared comparison links.
  if(caseNav?.active){
    url.searchParams.set('entry','case');
    if(caseNav.target)url.searchParams.set('product',caseNav.target);
    if(params.has('from'))url.searchParams.set('from',params.get('from'));
  }else if(params.has('returnFrom'))url.searchParams.set('returnFrom',params.get('returnFrom'));
  if(url.href!==location.href)history.replaceState(history.state,'',url);
}
// 관리자가 저장한 순서와 제품별 색상 분류를 적용합니다. 새로 추가된 제품은 원래 순서로 뒤에 이어집니다.
const layoutUrl='https://cheongin-color-order.dappercider3.chatgpt.site/api/order';
const cacheKey='cm-maru-order-v1';
function validatedOrders(data){
  if(!data?.bands||typeof data.bands!=='object')throw new Error('Invalid order');
  const out={};
  for(const key of Object.keys(bands)){
    const row=data.bands[key];
    if(!row)continue;
    const valid=(a,n)=>Array.isArray(a)&&a.length<=n&&a.every(i=>Number.isSafeInteger(i)&&i>0);
    if(!valid(row.ids,700)||!valid(row.groups,6)||!Number.isSafeInteger(row.rev))throw new Error('Invalid row');
    const assignments={};
    for(const id of row.ids){
      const g=row.assignments?.[id];
      if(Number.isInteger(g)&&g>0&&g<groups.length)assignments[id]=g;
    }
    out[key]={ids:row.ids,groups:row.groups,rev:row.rev,assignments};
  }
  return out;
}
let orders={};
try{orders=validatedOrders(JSON.parse(localStorage.getItem(cacheKey)));}catch{}
function sortProducts(){
  const rank=new Map(orders[band]?.ids.map((id,i)=>[id,i]));
  products=allProducts.filter(p=>activeSeries.includes(p.line));
  for(const p of products){
    p.group=orders[bandOf(p.line)]?.assignments[p.id]??p.originalGroup;
    p.tone=p.group===p.originalGroup?(p.originalTone||groups[p.group]+' 계열'):groups[p.group]+' 계열';
  }
  products.sort((a,b)=>(rank.get(a.id)??Infinity)-(rank.get(b.id)??Infinity));
  const defaults=groups.map((_,i)=>i).filter(i=>i&&products.some(p=>p.group===i));
  colors=[0,...new Set([...(orders[band]?.groups||[]).filter(g=>defaults.includes(g)),...defaults])];
}
function pickColors(){
  $('filters').style.setProperty('--colors',colors.length);
  const previous=$('pickColor').value;
  $('pickColor').innerHTML=colors.map(i=>'<option value="'+i+'">'+(i?groups[i]:'전체 색상')+'</option>').join('');
  if(colors.includes(Number(previous)))$('pickColor').value=previous||'0';
}
let refreshing=false;
async function loadOrder(){
  if(refreshing)return;
  refreshing=true;
  const ac=new AbortController(),timer=setTimeout(()=>ac.abort(),10000);
  try{
    const response=await fetch(layoutUrl,{signal:ac.signal,credentials:'omit',cache:'no-store',referrerPolicy:'no-referrer'});
    if(!response.ok)return;
    const next=validatedOrders(await response.json());
    for(const key in orders)if((next[key]?.rev||0)<orders[key].rev)next[key]=orders[key];
    const changed=band==='all'?JSON.stringify(orders)!==JSON.stringify(next):JSON.stringify(orders[band])!==JSON.stringify(next[band]);
    orders=next;
    try{localStorage.setItem(cacheKey,JSON.stringify({bands:orders}));}catch{}
    if(changed){
      sortProducts();
      if(followCaseColor){const p=find(caseOriginId);if(p){color=p.group||0;caseNav.describe(p.label+' · '+p.short+' · '+bands[band].title+' · '+groups[color]+' 계열');}}
      else if(requestedColor&&colors.includes(requestedColor))color=requestedColor;
      if(color&&!colors.includes(color))colors.push(color);
      updateAddress();makeFilters();pickColors();renderGallery();
      if($('viewer').open&&current&&!activeCase)showTone(current);
      if($('comparison').open)for(const col of $('columns').children){
        const item=find(Number(col.dataset.id));if(item)col.querySelector('b').textContent=item.tone;
      }
      if($('picker').open)renderPicker();
    }
    requestedColor=0;
  }catch{/* 최근에 저장된 순서 또는 기본 목록을 유지합니다. */}
  finally{clearTimeout(timer);refreshing=false;}
}
function chooseBand(next,initial=false){
  if(!initial){
    if(next===band)return;
    followCaseColor=false;
    requestedColor=0;
    saved.set(band,{selected,color,activeLines,base,query:$('query').value});
  }
  band=next;
  $('manageColors').search='?width='+band;
  const config=bands[band];
  document.body.dataset.width=band;
  activeSeries=lines.map((_,i)=>i).filter(i=>band==='all'||bandOf(i)===band);
  sortProducts();
  if(initial&&followCaseColor){const p=find(caseOriginId);if(p){color=p.group||0;caseNav.describe(p.label+' · '+p.short+' · '+bands[band].title+' · '+groups[color]+' 계열');}else{followCaseColor=false;caseNav.describe('시공 제품의 색상 정보를 찾지 못해 해당 폭의 전체 제품을 표시합니다.');}}
  const brands=[...new Set(products.map(p=>p.brand))];
  if(!initial){
    const state=saved.get(band);
    selected=state?.selected||[];
    activeLines=state?.activeLines||[];
    base=state?.base||'all';

    $('query').value=state?.query||'';
  }
  if(color&&!colors.includes(color))colors.push(color);
  updateAddress();
  for(const b of $('widths').children)b.setAttribute('aria-pressed',b.dataset.width===band);
  const range=(field,format)=>{const v=products.map(p=>p[field]);return format(Math.min(...v))+'~'+format(Math.max(...v))+'mm';};
  $('widthRange').textContent=range('width',String);
  $('lengthRange').textContent=range('length',num);
  $('brandNames').textContent=brands.join(' · ');
  $('lineCount').textContent=activeSeries.length+'개 제품군  '+products.length+'종';
  $('comparisonTitle').textContent=byWidth()||band==='165'?'마루 색상 비교':'합판 · 보드 비교';
  $('pickerHint').textContent=byWidth()?'폭 200mm 이상에서 비교할 패턴을 2~3개 골라 주세요.':band==='165'?'합판·보드 또는 미네랄 코어 제품을 2~3개 비교하세요.':'합판과 보드에서 하나씩 골라 주세요. 한 가지 더 추가할 수 있습니다.';
  $('bases').setAttribute('aria-label',byWidth()?'제조사':'마루 베이스');
  $('bases').setAttribute('aria-label','제조사');
  $('bases').innerHTML='<button data-base="all">전체 제조사</button>'+brands.map(key=>'<button data-base="'+key+'">'+key+' <span></span></button>').join('');
  pickColors();
  $('photoNote').textContent=band==='200'?'성원 오르보는 공간 사진 대신 제조사 패턴 전체와 나뭇결 확대 사진을 보여 드립니다. ':band==='190'?'공간 사진이 없는 제품에는 제조사의 패턴 사진을 표시합니다. ':band==='165'?'네스트 우드형은 제조사의 공식 패턴 전체 사진을 표시합니다. ':'';
  sceneIndex=0;
  scenes=config.scenes.map(id=>({id,src:id===711?find(id).extras[1]:find(id).room}));
  shift(0);
  setLineTitle();makeFilters();renderGallery();
}
$('widths').onclick=e=>{
  const button=e.target.closest('[data-width]');if(button && button.parentNode===$('widths'))chooseBand(button.dataset.width);
};
const sharedSet=sharedSelection();
const linkedProduct=!sharedSet&&allProducts.find(p=>p.id===Number(params.get('product')));
if(linkedProduct){
  band=bandOf(linkedProduct.line);
  const origin=linkedProduct.cases.find(s=>s.post===params.get('from'));
  if(origin)featuredCase.set(linkedProduct.id,origin);
  if(!caseNav?.active)selected=[linkedProduct];
  color=requestedColor=0;
  casesOnly=false;
}
if(sharedSet){
  followCaseColor=false;
  band=sharedSet.width;
  selected=sharedSet.items;window.MaruQuote.set(selected.map(p=>p.id));
  color=requestedColor=0;casesOnly=false;
  if(params.get('view')==='sites'){
    const posts=(params.get('posts')||'').split('-');
    selected.forEach((p,i)=>{
      const site=p.cases.find(s=>s.post===posts[i]);
      if(site)featuredCase.set(p.id,site);
    });
  }
}
const guide=window.MaruGuide;
guide.configure(()=>({color:colorKeys[color],band,base,woodMaterial:$('woodBase').value,activeLines,mode,casesOnly,query:$('query').value,order:$('woodOrder').value}));
const prior=guide.previous;
$('woodBase').value=prior?.woodMaterial||(params.get('base')==='composite'?'composite':'');
for(const b of $('widths').querySelectorAll('button small'))b.textContent=allProducts.filter(p=>bandOf(p.line)===b.parentElement.dataset.width).length+'종';
if(prior){
  base=prior.base;activeLines=prior.activeLines;mode=prior.mode;casesOnly=prior.casesOnly;
  $('query').value=prior.query;$('woodOrder').value=prior.order;
}
chooseBand(band,true);
guide.restore();
if(sharedSet){
  if(caseNav?.active){const origin=allProducts.find(p=>p.id===caseOriginId);caseNav.describe(origin?origin.label+' · '+origin.short+' · 비교 선택 제품':'시공사례에서 연결된 비교 제품');}
  openCompare(params.get('view')||'room');
}else if(linkedProduct&&!caseNav?.active){
  const p=linkedProduct;
  const site=p.cases.find(s=>s.post===params.get('case')||s.extraPost===params.get('case'));
  if(site)openCase(p,site);
  else openPhoto(p,p.room,[p]);
}else if(params.has('compare')){
  notice('이 조합을 열 수 없습니다. 비교할 제품을 다시 선택해 주세요.');
}else if(caseNav?.active&&!linkedProduct){
  caseNav.describe('시공 제품을 찾지 못해 해당 폭의 제품 목록을 표시합니다.');
}

window.maruParserReady.then(()=>window.MaruPortfolio?.load()).then(changed=>{if(changed){renderGallery();if($('comparison').open)drawComparison();}});
loadOrder();
document.addEventListener('visibilitychange',()=>{if(!document.hidden)loadOrder()});
window.addEventListener('pageshow',e=>{if(e.persisted)loadOrder()});

}


