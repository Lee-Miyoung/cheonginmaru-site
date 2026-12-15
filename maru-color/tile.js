'use strict';
(()=>{const $=id=>document.getElementById(id), source=window.MaruPortfolio;
const isTile=new URLSearchParams(location.search).get('shape')==='tile';if($('tilePanel')){ $('tilePanel').hidden=!isTile;$('main').hidden=isTile;if(isTile){$('woodForm').removeAttribute('aria-current');$('tileForm').setAttribute('aria-current','page');}else{$('woodForm').setAttribute('aria-current','page');$('tileForm').removeAttribute('aria-current');}$('openTray').hidden=isTile;$('sources').hidden=isTile;$('tray').hidden=isTile;if(!isTile)return; }
let products=[], selected=new Set(), target=new URLSearchParams(location.search).get('product');
const el=(tag,txt,cls)=>{const n=document.createElement(tag);if(txt)n.textContent=txt;if(cls)n.className=cls;return n;};
const size=p=>p.size.slice(0,2).join(' × ')+' mm';
const spec=p=>p.size.join(' × ')+' mm';
const shape=p=>p.size[0]===p.size[1]?'square':'rect';
function opts(id,values,title){const node=$(id),old=node.value;node.replaceChildren(new Option(title,''),...values.map(v=>new Option(v,v)));if(values.includes(old))node.value=old;}
function present(){products=source.tiles().sort((a,b)=>a.size[0]-b.size[0]||a.size[1]-b.size[1]||a.brand.localeCompare(b.brand,'ko'));selected=new Set([...selected].filter(id=>products.some(p=>p.id===id)));opts('tileSize',[...new Set(products.map(size))],'전체 규격');opts('tileBrand',[...new Set(products.map(p=>p.brand))],'전체 제조사');render();if(target){const p=products.find(p=>p.id===target);if(p){target=null;$('tileSize').value=size(p);render();show([p]);}}}
function render(){
 const form=$('shape').value, dimension=$('tileSize').value, brand=$('tileBrand').value, q=$('tileQuery').value.replace(/\s/g,'').toLowerCase();
 const list=products.filter(p=>(!form||shape(p)===form)&&(!dimension||size(p)===dimension)&&(!brand||p.brand===brand)&&[p.brand,p.series,p.name,spec(p)].join('').replace(/\s/g,'').toLowerCase().includes(q));
 $('tileCount').textContent='총 '+list.length+'개 패턴 · 규격 조합';$('compareTile').textContent='비교하기 ('+selected.size+'/3)';$('compareTile').disabled=selected.size<2;
 $('tileList').replaceChildren(...list.map(p=>{
 const card=el('article','','tile-card'),photo=el('button','','tile-picture'),img=el('img');photo.type='button';img.src=p.cases[0].src;img.alt=p.name+' 실제 시공 사진';img.loading='lazy';photo.append(img);photo.onclick=()=>show([p]);photo.setAttribute('aria-label',p.name+' 시공 사진 보기');
 const info=el('div','','tile-info'),button=el('button',selected.has(p.id)?'선택 해제':'비교에 추가');button.type='button';button.setAttribute('aria-pressed',selected.has(p.id));button.onclick=()=>{if(selected.has(p.id))selected.delete(p.id);else if(selected.size<3)selected.add(p.id);else{$('tileStatus').textContent='최대 3개까지만 비교할 수 있습니다.';return;}render();};
 info.append(el('small',p.brand+' · '+p.series),el('h2',p.name),el('span',spec(p)),el('small','실제 시공사례 '+p.cases.length+'건'),button);card.append(photo,info);return card;
 }));if(!list.length)$('tileList').append(el('p','조건에 맞는 시공사례가 없습니다.'));
}
function show(items){
 $('tileDialogTitle').textContent=items.length>1?'타일형 마루 시공 사진 비교':items[0].name+' 시공사례';
 const grid=el('div','','tile-comparison');
 for(const p of items){const article=el('article'),title=el('h3',p.brand+' '+p.series+' · '+p.name);article.append(title,el('p',spec(p)));
 const image=el('img'),caption=el('p'),link=el('a','블로그 시공사례 보기'),picker=el('select');picker.setAttribute('aria-label','시공사례 선택');p.cases.forEach((c,i)=>picker.append(new Option(c.title,i)));link.target='_blank';link.rel='noopener noreferrer';
 const display=()=>{const c=p.cases[Number(picker.value)||0];image.src=c.src;image.alt=p.name+' '+c.title;caption.textContent=c.title;link.href='https://blog.naver.com/chonginmaru/'+c.post;};picker.onchange=display;display();article.append(image,picker,caption,link);grid.append(article);}
 $('tileDialogBody').replaceChildren(grid);if(!$('tileDialog').open)$('tileDialog').showModal();
}
['shape','tileSize','tileBrand','tileQuery'].forEach(id=>$(id).addEventListener(id==='tileQuery'?'input':'change',render));
$('clearTile').onclick=()=>{selected.clear();['shape','tileSize','tileBrand','tileQuery'].forEach(id=>$(id).value='');render()};
$('compareTile').onclick=()=>show(products.filter(p=>selected.has(p.id)));$('closeTile').onclick=()=>$('tileDialog').close();
present();source.load().then(ok=>{present();$('tileStatus').textContent=ok?'최신 시공사례 반영 완료':'홈페이지에 공개된 기존 시공사례를 표시 중입니다.';});
})();