'use strict';
(()=>{
const $=id=>document.getElementById(id), source=window.MaruPortfolio, fullCatalog=window.MaruTileCatalog||[];
const hiddenSeries=Array.isArray(window.MaruTileVisibility?.hiddenSeries)?window.MaruTileVisibility.hiddenSeries:[];
const visibilityKey=(b,s)=>String(b||'').normalize('NFKC').replace(/\s/g,'').toLowerCase()+'|'+String(s||'').normalize('NFKC').replace(/\s/g,'').toLowerCase();
const hiddenKeys=new Set(hiddenSeries.filter(x=>Array.isArray(x)&&x.length===2).map(x=>visibilityKey(...x)));
const hiddenProduct=p=>hiddenKeys.has(visibilityKey(p.brand,p.series));
const params=new URLSearchParams(location.search), isDry=params.get('shape')==='dry', isTile=params.get('shape')==='tile', isHard=params.get('shape')==='hardwood', isCatalog=isDry||isTile||isHard;
const isStoneClick=p=>p.brand==='네스트'&&p.base==='SPC';
const catalog=isHard?window.MaruHardwood:fullCatalog.filter(p=>!hiddenProduct(p)&&(isDry?(isStoneClick(p)||p.base==='강화'&&['동화','한솔'].includes(p.brand)):!p.dryOnly));
if(!$('tilePanel'))return;
$('tilePanel').hidden=!isCatalog;$('main').hidden=isCatalog;
for(const id of ['woodForm','tileForm','dryForm','hardForm'])$(id).removeAttribute('aria-current');
$(isHard?'hardForm':isDry?'dryForm':isTile?'tileForm':'woodForm').setAttribute('aria-current','page');
$('openTray').hidden=false;$('sources').hidden=isCatalog;
if(!isCatalog)return;
if(isTile&&params.get('base')==='composite')$('tileBase').value='복합';
$('veneerFilter').hidden=!isHard;
{
 const colorsPanel=document.createElement('section');
 colorsPanel.className='hw-colors';
 const title=document.createElement('h2');title.textContent='색상으로 보기';
 colorsPanel.append(title,$('tileColors'));$('tileBands').before(colorsPanel);
 const details=document.createElement('details'),summary=document.createElement('summary');
 summary.textContent='세부 규격 보기';details.className='hw-size-details';
 $('tileSizes').before(details);details.append(summary,$('tileSizes'));
}

$('tileHeroTitle').textContent=isHard?'원목마루 색상 비교':isDry?'건식시공 · 강화/SPC 돌마루':'타일형 마루 색상 비교';
$('tileHeroDesc').textContent=isHard?'폭×길이×두께 · 단판 (mm)':isDry?'접착제 없이 결합하는 건식시공':'정사각 · 직사각 · 석재 패턴';
$('tileHeroBrands').textContent=isHard?'노바 · 성원 NASS · 구정':isDry?'동화자연마루 · 한솔홈데코 · 네스트':'다양한 제조사 · 합판 및 보드 베이스';
$('tileBaseLabel').hidden=isDry||isHard;
const quote=window.MaruQuote;
$('openTray').onclick=()=>quote.open();
$('compareNow').onclick=()=>compareSelection();
$('reset').onclick=()=>quote.set([]);
window.addEventListener('maru-quote-change',()=>updateSelection());
const norm=v=>String(v||'').normalize('NFKC').toLowerCase().replace(/[^가-힣a-z0-9]/g,'');
const bn=b=>norm(b).replace(/자연마루|홈데코|마루$|하우시스$/,'');
const sn=s=>norm(s).replace(/^마뷸러스/,'').replace(/^grin/,'그린');
const dimensions=p=>p.size.slice(0,2).join(' × ');
const spec=p=>p.size.join(' × ')+' mm'+(p.veneer?' · 단판 '+p.veneer+' mm':'')+(p.availability?' · '+p.availability:'');
const baseLabel=p=>({복합:'복합(합판+보드)',원목:'원목마루',합판:'합판 베이스',보드:'보드 베이스',강화:'강화마루',미네랄:'미네랄 코어',NSC:'내추럴 스톤 코어(NSC)',SPC:'SPC 베이스'}[p.base]||'베이스 미확인')+(p.baseInferred?' (제품군 기준)':'');
const baseTag=p=>el('span',baseLabel(p),'tile-base-label '+(p.base==='합판'?'tile-base-ply':p.base==='보드'?'tile-base-board':'tile-base-other'));
const widthBand=w=>w<150?100:w<=165?150:w>=220?220:w>=180&&w<=190?190:w;
const widthLabel=w=>({100:'150 mm 미만',150:'150~165 mm',190:'180~190 mm',220:'220 mm 이상'}[w]||w+' mm');
const groups=isHard?[...new Set(catalog.map(p=>widthBand(p.size[0])))].sort((a,b)=>a-b).map(w=>['hw'+w,'폭 '+widthLabel(w),p=>widthBand(p.size[0])===w]):isDry?[
 ['spc310','310 × 620 mm',isStoneClick],['dry89','89 × 801 mm',p=>p.size[0]===89],['dry100','100 × 800 mm',p=>p.size[0]===100],['dry163','163 × 1207 mm',p=>p.size[0]===163],['dry190','190 × 1200 mm',p=>p.size[0]===190],['dry325','325 × 800 mm',p=>p.size[0]===325],['dry390','390 × 1200 mm',p=>p.size[0]===390],['other','기타 규격',()=>true]
]:[
 ['sq600','600각',p=>p.size[0]===p.size[1]&&p.size[0]>=590&&p.size[0]<=610],
 ['sq650','650~675각',p=>p.size[0]===p.size[1]&&p.size[0]>=650&&p.size[0]<=675],
 ['sq800','정사각 800 이상',p=>p.size[0]===p.size[1]&&p.size[0]>=800],
 ['rect300400','300~405mm 직사각',p=>p.size[0]<=420&&p.size[1]<1000&&p.size[0]!==p.size[1]],
 ['wide','450mm급 직사각',p=>p.size[0]>420&&p.size[0]<500&&p.size[1]<1000&&p.size[0]!==p.size[1]],
 ['rectlong','390×1200 장형 직사각',p=>p.size[0]!==p.size[1]&&p.size[0]<500&&p.size[1]>=1000],
 ['long','대형 직사각',p=>p.size[0]!==p.size[1]&&p.size[0]>=500],
 ['other','기타 규격',()=>true]
];
const group=p=>groups.find(g=>g[2](p))[0];
const colors=[['all','전체',''],['white','화이트·아이보리','#f5f0e7'],['beige','베이지·크림','#d5bfa2'],['gray','그레이·그레이지','#aaa49f'],...(isDry||isHard?[['natural','내추럴·오크','#c7a77d'],['brown','브라운','#8a6041']]:[]),['dark','차콜·블랙','#4a4644'],['other','색상 미확인','']];
function tone(p){const reviewed=window.MaruColorReview?.[norm(p.brand)+'|'+norm(p.colorOriginalName||p.name)];if(reviewed)return reviewed[0];if(p.tone)return p.tone;const n=norm(p.name);return /블랙|차콜|다크|black|charcoal|dark/.test(n)?'dark':/화이트|아이보리|white|ivory|밀크|블랑|스노우|흰여울|카라라/.test(n)?'white':/그레이|그레이지|gray|grey|실버|스틸|steel|애쉬|스모크|쉐도우|그리지오/.test(n)?'gray':/베이지|크림|beige|cream|샌드|크레마|브륄레|듄/.test(n)?'beige':'other';}
const colorLabel=p=>colors.find(c=>c[0]===tone(p))?.[1]||'색상 미확인';
const toneOrder=p=>colors.findIndex(c=>c[0]===tone(p));
if(isTile&&params.get('band')==='sq900')params.set('band','sq800');
if(isHard&&/^hw\d+$/.test(params.get('band')||''))params.set('band','hw'+widthBand(Number(params.get('band').slice(2))));
const caseNav=window.MaruCaseNavigation;
let caseOriginId=null;
let current=[], historical=[], selected=new Set(quote.ids), mode='product', band=groups.some(g=>g[0]===params.get('band'))?params.get('band'):'all', exact='', color='all', target=params.get('product');
const guide=window.MaruGuide;
const wanted=params.get('color')==='black'?'dark':params.get('color');
if(colors.some(c=>c[0]===wanted))color=wanted;
const fields=['tileQuery','tileOrder','tileBase','tileBrand','tileSeries','tileVeneer'];
guide.configure(()=>({color,band,exact,mode,fields:Object.fromEntries(fields.map(id=>[id,$(id).value]))}));
const prior=guide.previous;
if(prior){exact=prior.exact;mode=prior.mode;}
const photos=window.MaruPhotoDisplay, photoCache=window.MaruPhotoCache||{}, cards=new Map();let bandsRendered='';
const el=(tag,txt,cls)=>{const n=document.createElement(tag);if(txt)n.textContent=txt;if(cls)n.className=cls;return n;};
const button=(label,fn,pressed)=>{const b=el('button',label);b.type='button';if(pressed!==undefined)b.setAttribute('aria-pressed',String(pressed));b.onclick=fn;return b;};
const opts=(id,values,title)=>{const node=$(id),old=node.value;node.replaceChildren(new Option(title,''),...values.map(v=>new Option(v,v)));if(values.includes(old))node.value=old;};
const sorted=a=>a.sort((x,y)=>x.size[0]-y.size[0]||x.size[1]-y.size[1]||x.brand.localeCompare(y.brand,'ko')||x.series.localeCompare(y.series,'ko'));
const pool=()=>mode==='product'?current:[...current.filter(p=>p.cases.length),...historical];
const groupPool=()=>band==='all'?pool():pool().filter(p=>group(p)===band);
function sync(){
 current=catalog.map(p=>({...p,cases:[...(p.cases||[])],oldIds:[]}));
 historical=[];
 for(const old of isHard?[]:source.tiles()){
  if(hiddenProduct(old))continue;
  const dryMatch=fullCatalog.some(p=>p.base==='강화'&&bn(p.brand)===bn(old.brand)&&sn(p.series)===sn(old.series));
  if(isDry&&!dryMatch&&!catalog.some(p=>isStoneClick(p)&&bn(p.brand)===bn(old.brand)&&sn(p.series)===sn(old.series))||!isDry&&dryMatch&&fullCatalog.some(p=>p.dryOnly&&bn(p.brand)===bn(old.brand)&&sn(p.series)===sn(old.series)))continue;
  const hit=current.filter(p=>bn(p.brand)===bn(old.brand)&&sn(p.series)===sn(old.series)&&norm(p.name)===norm(old.name)&&(p.size.join()===old.size.join()||source.previousSize(p,old.size)));
  if(hit.length===1){hit[0].oldIds.push(old.id);for(const c of old.cases)if(!hit[0].cases.some(q=>q.post===c.post&&q.image===c.image))hit[0].cases.push(c);}
  else {const bases=[...new Set(current.filter(p=>bn(p.brand)===bn(old.brand)&&sn(p.series)===sn(old.series)).map(p=>p.base).filter(Boolean))];historical.push({...old,historical:true,oldIds:[old.id],image:'',url:'',base:bases.length===1?bases[0]:'',baseInferred:bases.length===1});}
 }
 for(const p of [...current,...historical])p.cases=source.newestCases([...p.cases,...source.blogCases(p.id,p.cases)]);
 for(const p of [...current,...historical]){p.colorOriginalName=p.name;p.name=window.maruDisplayName(p.id,p.name);}
 quote.addTiles(historical);
 sorted(current);sorted(historical);
 if(target){
  const p=[...current,...historical].find(p=>String(p.id)===target||p.oldIds.some(id=>String(id)===target));
  if(p){
   target=null;mode=p.historical?'case':'product';band=group(p);$('tileBrand').value='';$('tileSeries').value='';$('tileQuery').value='';
   if(caseNav?.active){caseOriginId=p.id;exact='';const actual=tone(p);color=colors.some(c=>c[0]===actual)&&actual!=='other'?actual:'all';caseNav.describe(p.brand+' '+p.series+' · '+p.name+' · '+(groups.find(g=>g[0]===band)?.[1]||dimensions(p)+' mm')+' · '+(color==='all'?'색상 미확인 · 전체 색상':colorLabel(p)));render();return;}
   exact=dimensions(p);color='all';render();show([p],params.get('view')==='product'?'product':p.cases.length?'case':'product');return;
  }
  if(caseNav?.active)caseNav.describe('시공 제품을 찾지 못해 해당 마루 유형의 전체 목록을 표시합니다.');
 }
 render();
}
function setBand(b){$('tileVeneer').value='';band=b;exact='';$('tileBase').value='';$('tileBrand').value='';$('tileSeries').value='';render();}
function tileProductFocus(){
 const origin=caseOriginId!==null&&[...current,...historical].find(p=>p.id===caseOriginId);
 if(!origin||!caseNav?.active)return;
 const originGroup=group(origin),actual=tone(origin),known=colors.some(c=>c[0]===actual&&c[0]!=='other'&&c[0]!=='all');
 const same=current.filter(p=>p.id!==origin.id&&group(p)===originGroup&&(!known||tone(p)===actual));
 same.sort((p,q)=>Number(dimensions(q)===dimensions(origin))-Number(dimensions(p)===dimensions(origin))||Number(q.base===origin.base)-Number(p.base===origin.base));
 const kind=p=>isHard?'원목마루':p.base==='SPC'?'SPC 돌마루':p.base==='강화'?(p.size[0]>=300?'스톤형 강화마루':'우드형 강화마루'):p.base==='미네랄'||p.base==='NSC'?'타일형 미네랄마루':['합판','보드','복합'].includes(p.base)?'타일형 강마루':'타일형 마루';
 const data=p=>({id:p.id,brand:p.brand,series:p.series,name:p.name,type:kind(p),group:groups.find(g=>g[0]===group(p))?.[1]||dimensions(p)+' mm',spec:p.size.join(' × ')+' mm'+(p.veneer?' · 단판 '+p.veneer+' mm':''),base:baseLabel(p),color:tone(p)==='other'?'색상 미확인':colorLabel(p),swatch:colors.find(c=>c[0]===tone(p))?.[2]||'',sources:p.historical?photos.imageSources(p.cases[photos.caseIndex(p)]?.src,'card'):photos.product(p,'card').sources});
 const distance=p=>Math.abs(p.size[0]-origin.size[0])+Math.abs(p.size[1]-origin.size[1]);
 const broad=known?current.filter(p=>p.id!==origin.id&&group(p)!==originGroup&&tone(p)===actual&&(isHard||isDry&&kind(p)===kind(origin)||!isHard&&!isDry&&(p.size[0]===p.size[1])===(origin.size[0]===origin.size[1]))).sort((p,q)=>distance(p)-distance(q)):[];
 const list=[origin,...same,...broad],chosen=caseNav.pick(origin,[...same,...broad]);
 if(same.length&&chosen.length&&!chosen.some(p=>group(p)===originGroup))chosen[chosen.length-1]=same[0];
 caseNav.product(data(origin),chosen.map(p=>({...data(p),matchLabel:(group(p)===originGroup?'같은 규격군':'다른 규격 · 같은 색상')+(p.base!==origin.base?' · 다른 소재':'')})),{
   caption:known?'같은 색상 계열의 마루':'같은 규격군의 마루',
   open:id=>{const p=list.find(x=>String(x.id)===String(id));if(p)show([p],p.historical?'case':'product');},
   more:()=>{mode=origin.historical?'case':'product';band=originGroup;exact='';color=known?actual:'all';['tileVeneer','tileBase','tileBrand','tileSeries','tileQuery'].forEach(id=>$(id).value='');render();$('tileViewSummary').scrollIntoView({block:'start',behavior:'smooth'});}
 });
}
function render(){
 const all=pool();if(!(band==='all')&&!all.some(p=>group(p)===band))band=isHard?'all':groups.find(g=>all.some(p=>group(p)===g[0]))?.[0]||'sq600';
 const visibleGroups=groups.filter(g=>all.some(p=>group(p)===g[0]));
 const sections=isHard?[['원목마루 폭',()=>true]]:isDry?[['네스트 SPC 돌마루',g=>g[0]==='spc310'],['우드형 강화마루',g=>['dry89','dry100','dry163','dry190'].includes(g[0])],['스톤형 강화마루',g=>['dry325','dry390'].includes(g[0])],['기타 규격',g=>g[0]==='other']]:[['정사각 마루',g=>g[0].startsWith('sq')],['직사각 마루',g=>!g[0].startsWith('sq')&&g[0]!=='other'],['기타 규격',g=>g[0]==='other']];
 const bandSignature=mode+'|'+visibleGroups.map(g=>g[0]+':'+all.filter(p=>group(p)===g[0]).length).join('|');
 if(bandSignature!==bandsRendered){bandsRendered=bandSignature;$('tileBands').replaceChildren(...sections.map(([label,predicate])=>{const subset=visibleGroups.filter(predicate);if(!subset.length)return null;const row=el('section','','tile-band-section'),heading=el('h2',label,'tile-band-heading'),grid=el('div','','tile-band-grid');if(label===sections.find(([,test])=>visibleGroups.some(test))?.[0]){const every=button(isHard?'전체 폭':'전체 규격',()=>setBand('all'),band==='all');every.dataset.band='all';grid.append(every);}grid.append(...subset.map(([id,name])=>{const n=all.filter(p=>group(p)===id),b=button(name,()=>setBand(id),band===id);b.dataset.band=id;b.setAttribute('aria-label',label+' '+name);if(isHard)return b;const strip=el('span','','tile-band-preview');const samples=n.filter(p=>photos.product(p).sources.some(Boolean)).sort((a,b)=>Number(!!photos.sourceFor(b)||!!photoCache[b.image])-Number(!!photos.sourceFor(a)||!!photoCache[a.image])).slice(0,3);for(const p of samples){const img=el('img');img.alt='';img.loading='lazy';img.decoding='async';img.fetchPriority='low';img.referrerPolicy='no-referrer';strip.append(img);photos.load(img,photos.product(p,'preview').sources,'');}if(samples.length)b.prepend(strip);b.append(el('small',n.length+'종'));return b;}));row.append(heading,grid);return row;}).filter(Boolean));}
 $('tileBands').querySelectorAll('button[data-band]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.band===band)));
 const grouped=groupPool(), dims=[...new Set(grouped.map(dimensions))];if(!dims.includes(exact))exact='';
 $('tileSizes').replaceChildren(button('전체 규격',()=>{exact='';render()},exact===''),...dims.map(d=>button(d+' mm',()=>{exact=d;render()},exact===d)));
 const sized=grouped.filter(p=>!exact||dimensions(p)===exact);
 opts('tileBrand',[...new Set(sized.map(p=>p.brand))],'전체 제조사');
 const base=$('tileBase').value,brand=$('tileBrand').value,brands=sized.filter(p=>(!brand||p.brand===brand)&&(!base||p.base===base));
 opts('tileSeries',[...new Set(brands.map(p=>p.series))],'전체 제품군');
 const series=$('tileSeries').value,q=norm($('tileQuery').value);
 const candidates=brands.filter(p=>(!series||p.series===series)&&norm([p.brand,p.series,p.name,spec(p)].join('')).includes(q));
 const veneerLabel=p=>p.veneer?p.veneer+' mm':p.veneerRange?'모델별 확인 ('+p.veneerRange+' mm)':'';
 if(isHard)opts('tileVeneer',[...new Set(candidates.map(veneerLabel).filter(Boolean))].sort((a,b)=>a.localeCompare(b,'ko',{numeric:true})),'전체 단판');
 const veneer=$('tileVeneer').value;
 const matching=isHard&&veneer?candidates.filter(p=>veneerLabel(p)===veneer):candidates;
 $('tileColors').replaceChildren(...colors.map(([id,label,swatch])=>{const b=button(id==='all'?'전체 색상':label,()=>{color=id;render()},color===id);if(swatch){const dot=el('i','','tile-color-dot');dot.style.background=swatch;dot.setAttribute('aria-hidden','true');b.prepend(dot);}const count=matching.filter(p=>id==='all'||tone(p)===id).length;b.append(el('small',String(count),'tile-color-count'));return b;}));
 $('tileModes').querySelectorAll('button').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.mode===mode)));
 const list=matching.filter(p=>color==='all'||tone(p)===color).sort((a,b)=>toneOrder(a)-toneOrder(b));
 source.sortCases(list,$('tileOrder').value);
 if(caseOriginId!==null){const i=list.findIndex(p=>p.id===caseOriginId);if(i>0)list.unshift(...list.splice(i,1));}
 $('tileCount').textContent=list.length+'개 '+(mode==='product'?'제품 패턴':'시공 패턴');
 caseNav?.view('tileViewSummary',isHard?'원목마루':isDry?'건식시공 마루':'타일형 마루',[exact?exact+' mm':band==='all'?(isHard?'전체 폭':'전체 규격'):groups.find(g=>g[0]===band)?.[1],color==='all'?'전체 색상':colors.find(c=>c[0]===color)?.[1],brand,base]);
 tileProductFocus();
 updateSelection();
 const nodes=list.map((p,i)=>{const key=mode+'|'+p.id+'|'+p.cases.map(c=>c.post+':'+c.image).join(',');let node=cards.get(key);if(!node){node=card(p,i);cards.set(key,node);}const origin=p.id===caseOriginId;node.classList.toggle('case-origin-product',origin);if(origin&&!node.querySelector('.case-origin-tag')){const label=el('small','시공 제품','case-origin-tag');node.querySelector('.tile-info,.hw-body')?.prepend(label);}return node;});
 const host=$('tileList');if(nodes.length!==host.children.length||nodes.some((n,i)=>host.children[i]!==n))host.replaceChildren(...nodes);
 updateSelection();
 if(!list.length)$('tileList').append(el('p','선택한 조건에 해당하는 제품이 없습니다.'));
}
function updateSelection(){
 selected=new Set(quote.ids);quote.tray();
 $('compareTile').textContent='비교하기 ('+selected.size+'/3)';$('compareTile').disabled=!selected.size;
 for(const node of cards.values()){const b=node.querySelector('[data-pick]');if(!b)continue;const on=selected.has(b.dataset.pick);b.textContent=on?'선택 해제':'＋ 선택';b.setAttribute('aria-pressed',String(on));}
}
// Official manufacturer references for the current Hansol laminate patterns.
const hansolLaminateRefs={
 "c-한솔-강화마루스톤-몬테카라라-390-1200-8": [
  5,
  null
 ],
 "c-한솔-강화마루스톤-밀스톤-390-1200-8": [
  6,
  "10420"
 ],
 "dry-한솔-우드100-글렌오크-100-800-8": [
  8,
  "10429"
 ],
 "dry-한솔-우드100-파우더화이트-100-800-8": [
  7,
  "00765"
 ],
 "dry-한솔-우드100-브릭오크-100-800-8": [
  10,
  "00764"
 ],
 "dry-한솔-우드100-오트밀오크-100-800-8": [
  9,
  null
 ],
 "dry-한솔-우드190-겐트멀바우-190-1200-8": [
  26,
  "10422"
 ],
 "dry-한솔-우드190-하버그레이-190-1200-8": [
  18,
  null
 ],
 "dry-한솔-우드190-모튼엘름-190-1200-8": [
  19,
  "10423"
 ],
 "dry-한솔-우드190-스프링오크2-190-1200-8": [
  24,
  null
 ],
 "dry-한솔-우드190-스탠다드오크2-190-1200-8": [
  23,
  "10425"
 ],
 "dry-한솔-우드190-프로방스오크[1702]-190-1200-8": [
  20,
  "00761"
 ],
 "dry-한솔-우드190-멜로우오크[1705]-190-1200-8": [
  21,
  "00759"
 ],
 "dry-한솔-우드190-에스프레소월넛[1707]-190-1200-8": [
  27,
  "00758"
 ],
 "dry-한솔-우드190-윈터그레이오크[1706]-190-1200-8": [
  25,
  "00754"
 ],
 "dry-한솔-우드190-화이트파인3[1701]-190-1200-8": [
  17,
  "00756"
 ],
 "dry-한솔-우드190-스프렌더오크[1709]-190-1200-8": [
  22,
  "00753"
 ],
 "dry-한솔-우드190-코지화이트[1335]-190-1200-8": [
  16,
  "00752"
 ]
};
function hansolReference(p){
 const ref=hansolLaminateRefs[p.id];if(!ref||p.brand!=='한솔'||p.base!=='강화')return null;
 const [page,id]=ref;
 const host=['00765','00764','00759','10429'].includes(id)?'www.hansolhomedeco.co.kr':'www.hansolhomedeco.com';
 const detail=id?'https://'+host+'/extension/deco/product/index.do?proMode=view&prdId=PRD'+id.padStart(17,'0'):p.url;
 return {detail,detailLabel:id?'제조사 제품 상세':'제조사 제품군',catalog:'https://www.hansolhomedeco.com/download/catalogue_ReveLock.pdf#page='+page};
}
function appendHansolReference(host,p){
 const r=hansolReference(p);if(!r)return;
 const row=el('div','','hansol-laminate-links');
 if(r.detail)row.append(link(r.detailLabel,r.detail));
 row.append(link('카탈로그 원문',r.catalog));host.append(row);
}
function photo(p,kind,chosen,detail=false,index=99){
 const box=el('div','','tile-photo-frame'),isCase=kind==='case';
 const src=isCase?p.cases[chosen??photos.caseIndex(p)]?.src:p.image;
 const product=photos.product(p,detail?'large':'card');
 const sources=isCase?photos.imageSources(src,detail?'large':'card'):product.sources;
 const img=el('img');img.alt=p.name+(isCase?' 실제 시공 사진':' 제품 사진');
 img.loading=detail||index<4?'eager':'lazy';img.decoding='async';img.fetchPriority=detail?'high':index<4?'auto':'low';
 box.append(img);
 if(!isCase&&product.note){box.classList.add('catalog-pattern');if(photos.sourceFor(p)?.kind==='room')box.classList.add('catalog-room');if(detail)box.append(el('small',product.note,'catalog-photo-note'));}
 photos.load(img,sources,isCase?(p.cases.length?'블로그에서 시공 사진 확인':'연결된 시공사례가 없습니다.'):sources.some(Boolean)?'제품 사진을 불러올 수 없습니다. 제조사 자료를 확인해 주세요.':'등록된 제품 사진이 없습니다.');
 return box;
}
function productSpec(p){
 if(!isHard)return el('span',spec(p));
 const row=el('span','','hw-spec');
 row.append(el('span',p.size.join('×')));
 if(p.veneer||p.veneerRange)row.append(el('span','단판 '+(p.veneer||p.veneerRange),'hw-veneer'));
 row.title='폭×길이×전체 두께 (mm)'+(p.veneerRange?' · 제품군 단판 3 또는 4 mm, 개별 확인':'');
 return row;
}
const nassColorNames={
 'LT WHITE':'LT 화이트','LT GRAY':'LT 그레이','LT OAK':'LT 오크','LT SMOKE':'LT 스모크',
 'OAK BRUSH':'오크 브러쉬','ASH WHITE':'애쉬 화이트','WARM WHITE':'웜 화이트','SMOKE BROWN':'스모크 브라운',
 'SILVER BIRCH':'실버 버치','DESERT PALM':'데저트 팜','TEAK BRUSH':'티크 브러쉬','WALNUT BRUSH':'월넛 브러쉬'
};
function photoBase(p){
 const labels=el('span','','photoLabels'),key=({합판:'ply',보드:'board',복합:'composite',미네랄:'mineral',강화:'laminate',원목:'hardwood',SPC:'spc',NSC:'mineral'})[p.base]||'unknown';
 const text=({합판:'합판',보드:'보드',SPC:'SPC 돌마루'})[p.base]||baseLabel(p);
 const badge=el('span',text,'baseBadge '+key);badge.title=baseLabel(p);labels.append(badge);if(Number(p.size?.[0])>0)labels.append(el('span',p.size[0]+'mm','baseBadge width'));return labels;
}
function hardwoodCard(p,index){
 const article=el('article','','tile-card hw-card');
 const photoButton=button('',()=>show([p],mode));
 photoButton.className='tile-picture';photoButton.setAttribute('aria-label',p.name+' 상세 보기');
 if(mode==='product'&&p.brand==='성원'&&p.image?.includes('imweb.me'))photoButton.classList.add('hw-sample');
 photoButton.append(photo(p,mode,undefined,false,index),photoBase(p));
 const body=el('div','','hw-body');
 const parts=p.brand==='성원'&&p.name.match(/^([A-Z]+[0-9]*-[A-Z0-9]+)\s+(?:PREMIUM\s+)?(.+)$/);
 const title=parts?(nassColorNames[parts[2]]||parts[2]):p.name;
 body.append(el('small',p.brand+' · '+p.series),el('h2',title),productSpec(p));
 if(p.availability)body.append(el('small',p.availability,'hw-stock'));
 const add=button('선택',()=>quote.toggle(p.id),selected.has(p.id));
 add.className='hw-pick';add.dataset.pick=p.id;
 add.setAttribute('aria-label',title+' 견적 제품 선택');
 article.append(photoButton,body,add);
 source.appendBlogLinks(article,p.cases,p.id);
 return article;
}
function card(p,index){if(isHard)return hardwoodCard(p,index);const article=el('article','','tile-card'),pic=button('',()=>show([p],mode));pic.className='tile-picture';pic.setAttribute('aria-label',p.name+' 상세 사진 보기');pic.append(photo(p,mode,undefined,false,index),photoBase(p));const info=el('div','','tile-info');info.append(el('small',p.brand+' · '+p.series+(p.brand==='네스트'&&p.series==='미네랄마루'?' 스톤형':p.brand==='LX하우시스'&&p.series==='에디톤'?' 스톤':'')),el('h2',p.name),productSpec(p));if(isHard&&p.availability)info.append(el('small',p.availability));
 if(p.historical)info.append(el('small','시공 당시 규격'));
 const foot=el('div','','tile-card-actions');const add=button(selected.has(p.id)?'선택 해제':'선택',()=>{quote.toggle(p.id);},selected.has(p.id));add.dataset.pick=p.id;foot.append(add);
 if(p.referenceSize)info.append(el('small',p.referenceSize+' 참고 사진'));
 if(mode==='product')appendHansolReference(info,p);
 info.append(foot);source.appendBlogLinks(info,p.cases,p.id,()=>show([p],'product'));article.append(pic,info);return article;}
function link(label,url){const a=el('a',label);a.href=url;a.target='_blank';a.rel='noopener noreferrer';return a;}
function show(items,kind='product'){
 let active=kind;
 function draw(){
 $('tileDialogTitle').textContent=items.length>1?(isHard?'원목마루 색상 비교':isDry?'건식시공 · 강화/SPC 돌마루':'타일형 마루 색상 비교'):items[0].name+' · '+items[0].series;
 const tabs=el('div','','tile-dialog-modes');tabs.append(button('제품 사진',()=>{active='product';draw()},active==='product'));if(items.some(p=>p.cases.length))tabs.append(button('시공사례',()=>{active='case';draw()},active==='case'));
 if(items.length>1){const consult=button('카카오채널 견적',()=>quote.open(undefined,true));consult.className='kakaoQuote';tabs.append(consult);}
 const grid=el('div','','tile-comparison');
 for(const p of items){const a=el('article'),title=el('h3',p.brand+' '+p.series+' · '+p.name);a.append(title,productSpec(p),baseTag(p),el('small',colorLabel(p),'tile-tone-label'));const stage=el('div');stage.append(photo(p,active,undefined,true));a.append(stage);
 if(active==='product'){
   guide.recommendation(a,tone(p),p.name);
   quote.appendFilmButton(a,p.id);
   source.appendBlogLinks(a,p.cases,p.id);
   const details=a.querySelector('details.casePanel');if(details)details.open=true;
   if(p.specNote)a.append(el('p',p.specNote));if(p.veneerRange)a.append(el('p','제품군 단판 3 또는 4 mm · 모델별 확인'));if(p.photoNote==='제조사 공통 패턴 사진')a.append(el('p','공통 패턴 사진'));if(p.referenceSize)a.append(el('p','동일 색상 · '+p.referenceSize+' 참고 사진 (선택 규격과 다름)'));if(hansolReference(p))appendHansolReference(a,p);else if(p.url)a.append(link('제품 자료',p.url));else if(isStoneClick(p))a.append(link('네스트 공식 돌마루 목록','https://www.nestshop.co.kr/product/list.html?cate_no=77'));if(photos.sourceFor(p)?.source)a.append(link('사진 출처',photos.sourceFor(p).source));if(p.historical)a.append(el('p','시공 당시 규격이며 현재 제품 목록에 없습니다.'));}
 else if(p.cases.length){const select=el('select'),caption=el('p'),post=link('블로그 시공사례 보기','https://blog.naver.com/chonginmaru/');select.setAttribute('aria-label',p.name+' 시공사례 선택');p.cases.forEach((c,i)=>select.append(new Option(c.title+(c.src?'':' (원문 링크)'),i)));select.value=String(photos.caseIndex(p));const change=()=>{const i=Number(select.value)||0,c=p.cases[i];stage.replaceChildren(photo(p,'case',i,true));caption.textContent=c.title+(c.size?' · '+c.size:'')+(isDry&&!c.size?' · 시공 당시 규격 미기재':'');post.href='https://blog.naver.com/chonginmaru/'+c.post;};change();select.onchange=change;a.append(select,caption,post);}
 grid.append(a);}
 $('tileDialogBody').replaceChildren(tabs,grid);}
 draw();if(!$('tileDialog').open)$('tileDialog').showModal();
}
$('tileOrder').onchange=render;
$('tileModes').querySelectorAll('button').forEach(b=>b.onclick=()=>{mode=b.dataset.mode;exact='';$('tileBrand').value='';$('tileSeries').value='';render()});
['tileBase','tileBrand','tileSeries','tileQuery','tileVeneer'].forEach(id=>$(id).addEventListener(id==='tileQuery'?'input':'change',render));
$('clearTile').onclick=()=>{band='all';$('tileVeneer').value='';$('tileBase').value='';exact='';color='all';['tileBrand','tileSeries','tileQuery'].forEach(id=>$(id).value='');render()};
function compareSelection(){
 const items=quote.ids.map(id=>[...current,...historical].find(p=>p.id===id)).filter(Boolean);
 if(items.length>=2&&items.length===quote.ids.length)show(items,mode);else quote.open();
}
$('compareTile').onclick=compareSelection;
$('closeTile').onclick=()=>$('tileDialog').close();
$('tileRefs').onclick=()=>{const body=el('div','','tile-reference-list');for(const b of [...new Set(catalog.map(p=>p.brand))]){const items=catalog.filter(p=>p.brand===b&&p.url);if(!items.length)continue;const heading=el('h3',b);body.append(heading);for(const s of [...new Set(items.map(p=>p.series))]){const a=items.find(p=>p.series===s);body.append(link(s+' 공식 제품 자료',a.seriesUrl||a.url));}}$('tileDialogTitle').textContent='제조사 제품 자료';$('tileDialogBody').replaceChildren(body);$('tileDialog').showModal();};
const heroSlides=isHard?[{"src": "nova/room-255.webp", "name": "노바 아크로K · 세렌티아", "link": "https://www.nova-design.co.kr/ko/nova/product/list.php?cate=0&sr_id=30"}, {"src": "nova/room-266.webp", "name": "노바 ST-B · 엘리아", "link": "https://www.nova-design.co.kr/ko/nova/product/list.php?cate=0&sr_id=18"}, {"src": "nova/room-254.webp", "name": "노바 아크로K · 오벨리아", "link": "https://www.nova-design.co.kr/ko/nova/product/list.php?cate=0&sr_id=30"}, {"src": "nova/room-268.webp", "name": "노바 ST-B · 제라닉", "link": "https://www.nova-design.co.kr/ko/nova/product/list.php?cate=0&sr_id=18"}]:isDry?[
 {src:'/images/portfolio/portfolio_22.jpg',name:'동화 클릭 · 오크 스트립',link:'https://blog.naver.com/chonginmaru/224221195609'},
 ...catalog.filter(p=>p.brand==='동화'&&p.base==='강화'&&p.series==='강화마루 스톤').map(p=>({src:p.image,name:p.brand+' '+p.series+' · '+p.name+' · 제조사 사진',link:p.url}))
]:[
 {src:'/images/portfolio/portfolio_66.jpg',name:'동화 강 스퀘어 · 브리즈펄',link:'https://blog.naver.com/chonginmaru/224394339737'},
 {src:'/images/portfolio/portfolio_0003.jpg',name:'한솔 SB스퀘어 800 · 마테라베이지',link:'https://blog.naver.com/chonginmaru/224131709646'},
 {src:'/images/portfolio/portfolio_05.jpg',name:'구정 마뷸러스 엘 · 젠틀판타지',link:'https://blog.naver.com/chonginmaru/224330484412'},
 {src:'/images/portfolio/portfolio_55.jpg',name:'한솔 SB스톤 · 마테라베이지',link:'https://blog.naver.com/chonginmaru/224357339481'}
];
let heroIndex=0;const paintHero=()=>{const slide=heroSlides[heroIndex];$('tileHeroImage').src=slide.src;$('tileHeroImage').alt=slide.name;$('tileHeroName').textContent=slide.name;};
$('tileHeroImage').onerror=()=>{if(heroIndex<heroSlides.length-1){heroIndex++;paintHero();}};
$('tileHeroNext').onclick=()=>{heroIndex=(heroIndex+1)%heroSlides.length;paintHero();};$('tileHeroPrev').onclick=()=>{heroIndex=(heroIndex+heroSlides.length-1)%heroSlides.length;paintHero();};
$('tileHeroOpen').onclick=()=>{const s=heroSlides[heroIndex],img=el('img');img.src=s.src;img.alt=s.name;img.className='tile-hero-detail';$('tileDialogTitle').textContent=s.name;$('tileDialogBody').replaceChildren(img,link('사진 원문 보기',s.link));$('tileDialog').showModal();};paintHero();
sync();
if(prior?.fields){for(const id of fields){$(id).value=prior.fields[id]||'';if(id==='tileBrand')render();}render();}
guide.restore();
window.maruParserReady.then(()=>source.load()).then(ok=>{if(ok)sync();}).catch(()=>{});
})();


