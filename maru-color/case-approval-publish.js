'use strict';
(()=>{
 const KEY='maru-case-approval-draft-v1',RECEIPT='maru-case-approval-receipts-v1',API='https://api.github.com/repos/Lee-Miyoung/cheonginmaru-site/contents/maru-color/case-approvals.js';
 const g=id=>document.getElementById(id),status=g('publishStatus');
 const validKey=k=>/^\d+(?:\/[\w.-]+\.(?:jpe?g|png|webp))?$/i.test(k);
 const validId=id=>typeof id==='string'&&id.length>0&&id.length<=180&&!/[<>\x00-\x1F]/.test(id);
 const clean=v=>typeof v==='string'?v.slice(0,240):'';
 function cleanDraft(input){
  const result={};
  for(const [key,entry] of Object.entries(input||{})){
   if(!validKey(key)||!Array.isArray(entry?.products))continue;
   const products=[...new Map(entry.products.filter(p=>p&&validId(p.id)).map(p=>[p.id,{id:p.id,productName:clean(p.productName),size:clean(p.size),source:clean(p.source),note:clean(p.note),usePhoto:key.includes('/')&&p.usePhoto===true}])).values()];
   if(products.length)result[key]={title:clean(entry.title),products};
  }
  return result;
 }
 function decodeString(b64){return new TextDecoder().decode(Uint8Array.from(atob(b64.replace(/\s/g,'')),c=>c.charCodeAt(0)));}
 function encodeString(s){const bytes=new TextEncoder().encode(s);let a='';for(let i=0;i<bytes.length;i+=8192)a+=String.fromCharCode(...bytes.subarray(i,i+8192));return btoa(a);}
 function parse(s){
  const m=s.match(/^(?:\s*\/\*[\s\S]*?\*\/\s*)?\s*window\.MaruCaseApprovals\s*=\s*([\s\S]*?)\s*;\s*$/);
  if(!m)throw Error('최신 연결 파일 형식이 예상과 다릅니다. 저장을 중단합니다.');
  const data=JSON.parse(m[1]);if(!data||typeof data!=='object'||Array.isArray(data))throw Error('최신 연결 데이터가 손상되어 저장을 중단합니다.');
  for(const [k,v] of Object.entries(data))if(!validKey(k)||!Array.isArray(v?.products)||v.products.some(p=>!p||!validId(p.id)))throw Error('기존 연결 구조가 예상과 달라 저장을 중단합니다.');
  return data;
 }
 function merge(base,draft){
  const result=JSON.parse(JSON.stringify(base));let added=0;
  for(const [key,entry] of Object.entries(draft)){
   const old=result[key]||{title:entry.title,products:[]},ids=new Set(old.products.map(p=>p.id));
   const append=entry.products.filter(p=>!ids.has(p.id));added+=append.length;
   result[key]={...old,products:[...old.products,...append]};
  }
  // Assert every previous entry is unchanged and in the same order.
  for(const [k,v] of Object.entries(base))if(JSON.stringify(result[k].products.slice(0,v.products.length))!==JSON.stringify(v.products))throw Error('기존 연결 보호 검증 실패');
  return {added,result,content:'/* 관리자 승인 연결 · 자동 동기화에서 변경하지 않습니다. */\nwindow.MaruCaseApprovals = '+JSON.stringify(result,null,2)+';\n'};
 }
 function read(){try{return cleanDraft(JSON.parse(localStorage.getItem(KEY)||'{}'));}catch{return {};}}
 let draft=read(),working=false;
 const n=Object.keys(draft).length,pairs=Object.values(draft).reduce((n,e)=>n+e.products.length,0);
 g('publishSummary').textContent='승인 대기 '+n+'건 · 제품 연결 '+pairs+'개';
 for(const [key,entry] of Object.entries(draft)){const el=document.createElement('p');el.textContent=entry.title+' · '+entry.products.map(p=>(p.productName||p.id)+(p.size?' ('+p.size+')':'')).join(', ');g('publishList').append(el);}
 g('publishCommit').disabled=!n;g('publishCopy').disabled=!n;
 const headers=token=>({'Accept':'application/vnd.github+json','X-GitHub-Api-Version':'2022-11-28',...(token?{'Authorization':'Bearer '+token}:{})});
 async function latest(token){
  const res=await fetch(API+'?ref=main',{headers:headers(token),cache:'no-store',credentials:'omit',referrerPolicy:'no-referrer'});
  if(!res.ok)throw Error(res.status===401||res.status===403?'GitHub 저장소 권한을 확인하세요. 토큰에 해당 저장소 Contents 읽기·쓰기 권한이 필요합니다.':'최신 연결 파일 조회 실패 (HTTP '+res.status+')');
  const v=await res.json();if(v.encoding!=='base64'||typeof v.sha!=='string')throw Error('파일 내용 또는 버전을 검증하지 못했습니다.');
  return {sha:v.sha,data:parse(decodeString(v.content))};
 }
 function lock(on){working=on;g('publishCommit').disabled=on||!Object.keys(draft).length;g('publishCopy').disabled=on||!Object.keys(draft).length;}
 function clearApplied(){
  try{const confirmed=JSON.parse(localStorage.getItem(RECEIPT)||'{}');for(const [key,entry] of Object.entries(draft))confirmed[key]=[...new Set([...(confirmed[key]||[]),...entry.products.map(p=>p.id)])];localStorage.setItem(RECEIPT,JSON.stringify(confirmed));}catch{}
  try{const current=JSON.parse(localStorage.getItem(KEY)||'{}');for(const [k,e] of Object.entries(draft)){const d=current[k];if(!d?.products)continue;const ids=new Set(e.products.map(p=>p.id));d.products=d.products.filter(p=>!ids.has(p.id));if(!d.products.length)delete current[k];}localStorage.setItem(KEY,JSON.stringify(current));}catch{}
  draft={};g('publishSummary').textContent='승인 대기 0건 · 저장 완료';g('publishList').replaceChildren();
 }
 g('publishCommit').onclick=async()=>{
  if(working||!Object.keys(draft).length)return;
  let token=g('publishToken').value.trim();if(!token){status.textContent='GitHub 저장소 전용 토큰을 입력하세요.';return;}
  if(!token.startsWith('github_pat_')){status.textContent='해당 저장소에만 권한을 가진 fine-grained 토큰을 입력하세요. 다른 종류의 토큰은 사용하지 않습니다.';return;}
  g('publishToken').value='';lock(true);status.textContent='최신 연결 파일 확인 중…';
  try{
   const current=await latest(token),out=merge(current.data,draft);
   if(!out.added){clearApplied();status.textContent='모든 승인 연결이 이미 저장되어 있습니다.';return;}
   status.textContent='기존 연결 유지 확인 · 승인 제품 '+out.added+'개 저장 중…';
   const res=await fetch(API,{method:'PUT',headers:{...headers(token),'Content-Type':'application/json'},credentials:'omit',referrerPolicy:'no-referrer',body:JSON.stringify({message:'Approve '+out.added+' construction case product links',content:encodeString(out.content),sha:current.sha,branch:'main'})});
   if(!res.ok)throw Error(res.status===409||res.status===422?'다른 저장이 발생했거나 저장소 제한이 있습니다. 기존 파일은 덮어쓰지 않았습니다. 최신 파일로 다시 시도하세요.':res.status===401||res.status===403?'GitHub 저장 권한이 없습니다. 저장소 및 Contents 권한을 확인하세요.':'GitHub 저장 응답 오류 (HTTP '+res.status+')');
   const v=await res.json();
   const verified=await latest(token);for(const [key,entry] of Object.entries(draft)){const saved=new Set((verified.data[key]?.products||[]).map(p=>p.id));if(entry.products.some(p=>!saved.has(p.id)))throw Error('저장 후 검증이 완료되지 않았습니다. 승인 대기는 보존합니다.');}
   clearApplied();status.textContent='GitHub 저장 완료 · 기존 연결 유지 확인. GitHub Pages 배포가 완료되면 공개 홈페이지에 반영됩니다.';
   if(typeof v.commit?.sha==='string'&&/^[a-f0-9]{40}$/.test(v.commit.sha)){const a=g('publishCommitLink');a.href='https://github.com/Lee-Miyoung/cheonginmaru-site/commit/'+v.commit.sha;a.hidden=false;}
  }catch(e){status.textContent=e?.message||'저장하지 못했습니다. 승인 대기 목록을 유지합니다.';}
  finally{token='';lock(false);}
 };
 g('publishCopy').onclick=async()=>{
  if(working)return;lock(true);status.textContent='최신 공개 연결 파일 확인 중…';
  try{const current=await latest(''),out=merge(current.data,draft);await navigator.clipboard.writeText(out.content);status.textContent='복사 완료. GitHub 편집 화면에 전체 붙여넣고 Commit changes를 누르세요. 복사 이후 다른 관리자가 변경했다면 다시 불러오세요.';}
  catch(e){status.textContent=e?.message||'최신 파일을 복사하지 못했습니다.';}finally{lock(false);}
 };
})();
