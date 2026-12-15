'use strict';const $$=id=>document.getElementById(id),source=window.MaruPortfolio;
function row(values){const tr=document.createElement('tr');for(const v of values){const td=document.createElement('td');td.textContent=v;tr.append(td)}return tr;}
const compact=v=>String(v).replace(/\s/g,'').toLowerCase();
function wood(){const q=compact($$('adminQuery').value);$$('adminList').replaceChildren(...source.wood.filter(p=>compact([p.brand,p.series,p.name,p.id].join('')).includes(q)).map(p=>row([p.id,p.brand+' '+p.series+' · '+p.name,p.size.join(' × ')])));}
function cases(){const q=compact($$('caseQuery').value),list=source.statuses();$$('caseList').replaceChildren(...list.filter(s=>compact(s.title).includes(q)&&(!$$('unlinked').checked||s.status.startsWith('미연결'))).map(s=>{
 const tr=row([s.title,s.status]);
 if(/^\d+$/.test(s.post)){
  const a=document.createElement('a');
  a.href='https://blog.naver.com/chonginmaru/'+s.post;
  a.textContent=s.title;
  a.target='_blank';a.rel='noopener noreferrer';
  tr.cells[0].replaceChildren(a);
 }
 return tr;
}));}
$$('adminQuery').oninput=wood;$$('caseQuery').oninput=cases;$$('unlinked').onchange=cases;wood();cases();source.load().then(ok=>{$$('adminStatus').textContent=(ok?'최신 시트 기준':'기존 홈페이지 공개 기록 기준')+' · 연결 '+source.statuses().filter(s=>s.status==='연결').length+'건';cases()});
const changes=JSON.parse(JSON.stringify(window.MaruCaseOverrides||{}));const editIds=$$('editIds'),editBrand=$$('editBrand'),editSeries=$$('editSeries'),editModel=$$('editModel'),editSpec=$$('editSpec');let editing=[];const overrideKey=s=>source.statuses().filter(x=>x.post===s.post).length===1?s.post:s.post+'/'+s.image;
function refreshCode(){ $$('overrideCode').value='window.MaruCaseOverrides = '+JSON.stringify(changes,null,2)+';\n';}
function editOptions(){const q=compact($$('editQuery').value),old=$$('editCase').value;editing=source.statuses().filter(s=>s.post&&s.image&&compact(s.title).includes(q));$$('editCase').replaceChildren(...editing.map(s=>new Option(s.title+' · '+s.status,overrideKey(s))));if(editing.some(s=>overrideKey(s)===old))$$('editCase').value=old;showEdit();}
function showEdit(){const k=$$('editCase').value,o=changes[k]||{};$$('editType').value=o.exclude?'exclude':o.type||'auto';editIds.value=o.ids||'';editBrand.value=o.brand||'';editSeries.value=o.series||'';editModel.value=o.model||'';editSpec.value=o.spec||'';}
$$('editQuery').oninput=editOptions;$$('editCase').onchange=showEdit;
$$('stageOverride').onclick=()=>{const key=$$('editCase').value,type=$$('editType').value;if(!key)return;let o;
if(type==='wood'){const ids=editIds.value.trim().split(/[,\s]+/).map(Number);if(!ids.length||ids.some(id=>!source.wood.some(p=>p.id===id))){$$('editStatus').textContent='유효한 제품 ID를 입력하세요.';return;}o={type,ids:ids.join(',')};}
if(type==='tile'){const [brand,series,model,spec]=[editBrand,editSeries,editModel,editSpec].map(n=>n.value.trim());if(!brand||!series||!model||!/^\d{2,4}\s*[×x*X]\s*\d{2,4}\s*[×x*X]\s*\d+(?:\.\d+)?\s*(?:mm|T)?$/i.test(spec)){$$('editStatus').textContent='제조사, 제품군, 모델, 폭×길이×두께를 정확히 입력하세요.';return;}o={type,brand,series,model,spec};}
if(type==='exclude')o={exclude:true};if(o)changes[key]=o;else delete changes[key];refreshCode();$$('editStatus').textContent='변경 내용 준비 완료. GitHub에 저장하면 공개 페이지에 반영됩니다.';};
$$('copyOverride').onclick=async()=>{try{await navigator.clipboard.writeText($$('overrideCode').value);$$('editStatus').textContent='복사 완료. GitHub 관리자 저장에서 붙여넣으세요.';}catch{$$('overrideCode').select();$$('editStatus').textContent='선택된 내용을 복사하세요.';}};
refreshCode();editOptions();source.load().then(editOptions);
