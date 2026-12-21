(()=>{
'use strict';
const $=id=>document.getElementById(id),candidates=window.MaruHomeCoverCandidates||{},base=window.MaruHomeCoverOverrides||{};
const API='https://api.github.com/repos/Lee-Miyoung/cheonginmaru-site/contents/maru-color/home-cover-overrides.js';
const keys=Object.keys(candidates).filter(p=>/^\d{8,16}$/.test(p)).sort((a,b)=>Number(b)-Number(a));
const safe=window.MaruHomeCover.safe;
let post='',photo='',reset=false,busy=false;
const el=(tag,text)=>{const n=document.createElement(tag);n.textContent=text;return n;};
function renderList(){
 const q=$('query').value.trim().toLowerCase(),list=keys.filter(p=>(p+' '+(candidates[p].title||'')).toLowerCase().includes(q));
 $('post').replaceChildren(...list.map(p=>{const n=el('option',candidates[p].title+' · '+p);n.value=p;return n;}));
 $('summary').textContent=list.length+'개 사례';$('post').disabled=!list.length;
 if(list.includes(post))$('post').value=post;load();
}
function load(){
 post=$('post').value;reset=false;$('details').hidden=!post;$('status').textContent='';if(!post)return;
 const a=candidates[post],m=base[post]||{};
 photo=safe(m.photo)||safe(a.selected)||'';$('hidden').checked=m.hidden===true;
 $('site').textContent=a.title||post;$('original').href='https://blog.naver.com/chonginmaru/'+post;
 $('reason').textContent=a.reason||'본문 사진을 직접 골라 주세요.';draw();
}
function draw(){
 const a=candidates[post],urls=[...new Set([...(a.photos||[]),base[post]?.photo].filter(safe))];
 $('photos').replaceChildren(...urls.map((url,i)=>{
  const b=el('button','');b.type='button';b.setAttribute('aria-pressed',String(photo===url));b.disabled=busy;
  const im=document.createElement('img');im.src=url;im.alt='본문 사진 '+(i+1);im.loading='lazy';im.referrerPolicy='no-referrer';
  b.append(im,el('span',(i+1)+'번'+(url===a.selected?' · 자동 추천':'')+(url===base[post]?.photo?' · 수동 저장':'')));
  b.onclick=()=>{photo=url;reset=false;draw();};return b;
 }));
 $('save').disabled=busy||(!photo&&!$('hidden').checked&&!reset);
}
$('post').onchange=load;$('query').oninput=renderList;
$('hidden').onchange=()=>{reset=false;draw();};
$('auto').onclick=()=>{reset=true;photo=safe(candidates[post].selected)||'';$('hidden').checked=false;draw();$('status').textContent='자동 추천으로 되돌리려면 배포하세요.';};
const decode=s=>new TextDecoder().decode(Uint8Array.from(atob(s.replace(/\s/g,'')),c=>c.charCodeAt(0)));
const encode=s=>{const b=new TextEncoder().encode(s);let str='';for(let i=0;i<b.length;i+=8192)str+=String.fromCharCode(...b.subarray(i,i+8192));return btoa(str);};
function parse(s){
 const m=s.match(/^\s*\/\*[^]*?\*\/\s*window\.MaruHomeCoverOverrides\s*=\s*(\{[^]*\})\s*;\s*$/);
 if(!m)throw Error('수동 설정 파일 형식 오류');const a=JSON.parse(m[1]);if(!a||Array.isArray(a)||typeof a!=='object')throw Error('설정 파일 형식 오류');return a;
}
function headers(token){return {Accept:'application/vnd.github+json',Authorization:'Bearer '+token,'X-GitHub-Api-Version':'2022-11-28'};}
async function latest(token){const r=await fetch(API+'?ref=main',{headers:headers(token),cache:'no-store',credentials:'omit',referrerPolicy:'no-referrer'});if(!r.ok)throw Error('최신 설정 읽기 실패 ('+r.status+')');const x=await r.json();return {sha:x.sha,data:parse(decode(x.content))};}
function lock(on){busy=on;for(const id of ['query','post','hidden','auto','token'])$(id).disabled=on;draw();}
$('save').onclick=async()=>{
 if(busy||!post)return;let token=$('token').value.trim();$('token').value='';
 if(!token.startsWith('github_pat_')){$('status').textContent='저장소 전용 fine-grained 토큰을 입력하세요.';return;}
 const key=post,choice=reset?null:{...(photo?{photo}:{}),hidden:$('hidden').checked};
 lock(true);$('status').textContent='최신 설정 확인 중…';
 try{
  const now=await latest(token);
  if(JSON.stringify(now.data[key]||null)!==JSON.stringify(base[key]||null))throw Error('다른 관리자가 변경했습니다. 새로고침 후 다시 선택하세요.');
  if(choice)now.data[key]=choice;else delete now.data[key];
  const content='/* Manual homepage cover settings. Never edited by the photo automation. */\nwindow.MaruHomeCoverOverrides = '+JSON.stringify(now.data,null,2)+';\n';
  const r=await fetch(API,{method:'PUT',headers:{...headers(token),'Content-Type':'application/json'},credentials:'omit',referrerPolicy:'no-referrer',body:JSON.stringify({message:'Update homepage cover '+key,content:encode(content),sha:now.sha,branch:'main'})});
  if(!r.ok)throw Error('저장 실패 ('+r.status+'). 기존 설정은 유지됩니다.');
  const verified=await latest(token);
  if(JSON.stringify(verified.data[key]||null)!==JSON.stringify(choice))throw Error('저장 후 확인 실패. 최신 파일을 확인하세요.');
  if(choice)base[key]=choice;else delete base[key];
  reset=false;$('status').textContent='저장 완료. 홈페이지 배포가 완료되면 반영됩니다.';
 }catch(e){$('status').textContent=e.message;}finally{token='';lock(false);}
};
renderList();
})();
