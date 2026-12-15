'use strict';
(()=>{
 const $=id=>document.getElementById(id),cat=window.MaruTileCatalog||[],existing=window.MaruTileVisibility?.hiddenSeries||[];
 const key=(b,s)=>b+'|'+s;
 const groups=new Map();
 for(const p of cat){const k=key(p.brand,p.series);if(!groups.has(k))groups.set(k,{brand:p.brand,series:p.series,count:0});groups.get(k).count++;}
 const staged=new Map(existing.filter(a=>Array.isArray(a)&&a.length===2).map(a=>[key(...a),a]));
 const initial=JSON.stringify([...staged.keys()].sort());
 function refresh(){ $('visibilityCode').value='window.MaruTileVisibility = '+JSON.stringify({hiddenSeries:[...staged.values()]},null,2)+';\n';const changed=initial!==JSON.stringify([...staged.keys()].sort());$('visibilityStatus').textContent=(changed?'변경 내용 준비 완료 · GitHub 저장 전에는 고객 화면에 반영되지 않습니다.':'현재 배포 설정')+' · 숨김 '+staged.size+'개 제품군';}
 for(const g of [...groups.values()].sort((a,b)=>(a.brand+' '+a.series).localeCompare(b.brand+' '+b.series,'ko'))){const tr=document.createElement('tr'),td=document.createElement('td'),num=document.createElement('td'),control=document.createElement('td'),label=document.createElement('label'),box=document.createElement('input'),status=document.createElement('span'),k=key(g.brand,g.series);td.textContent=g.brand+' · '+g.series;num.textContent=g.count+'종';box.type='checkbox';box.style.width='auto';box.style.minHeight='0';box.checked=!staged.has(k);box.setAttribute('aria-label',g.brand+' '+g.series+' 고객 화면 공개');status.textContent=box.checked?' 공개':' 숨김';box.onchange=()=>{if(box.checked)staged.delete(k);else staged.set(k,[g.brand,g.series]);status.textContent=box.checked?' 공개':' 숨김';refresh();};label.append(box,status);control.append(label);tr.append(td,num,control);$('visibilityList').append(tr);}
 $('copyVisibility').onclick=async()=>{try{await navigator.clipboard.writeText($('visibilityCode').value);$('visibilityStatus').textContent='설정 복사 완료. GitHub 관리자 저장에서 붙여넣고 커밋하세요.';}catch{$('visibilityCode').select();$('visibilityStatus').textContent='선택된 설정을 복사하세요.';}};refresh();
})();