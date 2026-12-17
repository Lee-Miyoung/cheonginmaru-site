'use strict';
document.addEventListener('DOMContentLoaded',()=>{
 const by=id=>document.getElementById(id),source=window.MaruPortfolio;
 const list=by('blogReview'),filter=by('blogReviewFilter'),query=by('blogReviewQuery'),editor=by('blogEditor'),
       choose=by('blogProductSelect'),search=by('blogProductQuery'),spec=by('blogProductSize'),photo=by('blogProductPhoto');
 const base=JSON.stringify(window.MaruBlogCaseOverrides||{}),published=JSON.parse(base);
 const key='maru-blog-review-draft-v1';let pending={},editing='',selected=[],eligible=new Set(),busy=true;
 const norm=v=>String(v||'').normalize('NFKC').toLowerCase().replace(/\s/g,'');
 const label=p=>[p.brand,p.series,p.name,Array.isArray(p.size)?p.size.join(' × '):p.size].filter(Boolean).join(' · ');
 const catalog=()=>source.catalogProducts(),productLabel=id=>{const p=catalog().find(p=>String(p.id)===String(id));return p?label(p):String(id);};
 const link=post=>'https://blog.naver.com/chonginmaru/'+post;
 const textOf=r=>[r.verifiedMaterial||r.material,r.verifiedSpec||r.size,r.bodyReviewReason||r.reason,r.reviewReason,r.candidates?.length&&'본문 후보: '+r.candidates.map(productLabel).join(', ')].filter(Boolean).join(' · ');
 const button=(label,fn)=>{const b=document.createElement('button');b.type='button';b.textContent=label;b.onclick=fn;return b;};
 function saveDraft(){try{localStorage.setItem(key,JSON.stringify({base,pending}));}catch{}}
 try{const saved=JSON.parse(localStorage.getItem(key)||'null');if(saved?.base===base&&saved.pending&&typeof saved.pending==='object')pending=saved.pending;else if(saved?.pending&&Object.keys(saved.pending).length)by('blogDraftStatus').textContent='공개 연결 데이터가 갱신되어 이전 임시 변경 사항은 불러오지 않았습니다. 다시 확인해 주세요.';}catch{}
 function refreshDraft(){
  const merged={...published};for(const [post,entry] of Object.entries(pending))if(eligible.has(post))merged[post]=entry;
  by('blogOverrideCode').value='window.MaruBlogCaseOverrides = '+JSON.stringify(merged,null,2)+';\n';
  const items=Object.entries(pending).filter(([p])=>eligible.has(p));
  by('blogDraftStatus').textContent=(busy?'최신 연결 확인 중 · ':'')+'저장 대기 '+items.length+'건 · 기존 데이터 '+Object.keys(published).length+'건 유지';
  by('blogCopy').disabled=busy||!items.length;
  const fragment=document.createDocumentFragment();
  for(const [post,entry] of items){
   const row=document.createElement('p');row.textContent=(source.blogRecords[post].siteTitle||source.blogRecords[post].title)+' · '+entry.products.map(p=>productLabel(p.id)).join(', ')+' ';
   row.append(button('수정',()=>open(post)),button('취소',()=>{delete pending[post];saveDraft();draw();}));fragment.append(row);
  }
  by('blogDraftList').replaceChildren(fragment);
 }
 function draw(){
  const known=source.connectedBlogPosts(),all=Object.entries(source.blogRecords).filter(([p])=>/^\d+$/.test(p));
  eligible=new Set(all.filter(([p])=>!known.has(p)).map(([p])=>p));
  const checked=all.filter(([,r])=>r.bodyChecked===true).length;
  by('blogReviewSummary').textContent='전체 '+all.length+'건 · 기존 연결·제외 '+(all.length-eligible.size)+'건 · 미연결 '+eligible.size+'건 · 본문 텍스트 확인 '+checked+'건'+(busy?' · 최신 시공사례 확인 중':'');
  const groups=new Map();
  for(const [post,r] of all.sort(([a],[b])=>Number(b)-Number(a))){
   if(!eligible.has(post))continue;
   const status=r.bodyReviewStatus||'본문 미검토 · RSS 확인 필요';
   if(!groups.has(status))groups.set(status,[]);
   groups.get(status).push([post,r]);
  }
  const rank=s=>s.startsWith('검토 필요')?0:s==='본문 확인 불가'?1:s.includes('비교 목록 미등록')?2:s.startsWith('비교 대상 외')?4:3;
  const ordered=[...groups].sort(([a],[b])=>rank(a)-rank(b)||a.localeCompare(b,'ko'));
  const old=filter.value;filter.replaceChildren(new Option('미연결 전체',''),...ordered.map(([s,items])=>new Option(s+' ('+items.length+'건)',s)));
  if(ordered.some(([s])=>s===old))filter.value=old;
  const q=norm(query.value),fragment=document.createDocumentFragment();
  for(const [status,items] of ordered){
   if(filter.value&&status!==filter.value)continue;
   const rows=items.filter(([post,r])=>!q||norm([post,r.title,r.siteTitle,r.verifiedMaterial,r.verifiedSpec,r.material,r.size,r.bodyReviewReason,r.reviewReason].filter(Boolean).join(' ')).includes(q));
   if(!rows.length)continue;
   const group=document.createElement('details'),heading=document.createElement('summary'),ul=document.createElement('ul');
   heading.textContent=status+' · '+rows.length+'건';group.append(heading,ul);group.open=Boolean(q||filter.value);
   for(const [post,r] of rows){
    const li=document.createElement('li'),a=document.createElement('a');a.href=link(post);a.target='_blank';a.rel='noopener noreferrer';a.textContent=r.siteTitle||r.title;
    const detail=document.createElement('p');detail.style.margin='4px 0 8px';detail.textContent=textOf(r);
    const b=button(pending[post]?'저장 대기 · 수정':'제품 연결',()=>open(post));b.disabled=busy;
    li.append(a,detail,b);li.style.marginBottom='12px';ul.append(li);
   }
   fragment.append(group);
  }
  list.replaceChildren(fragment);if(!list.childNodes.length)list.textContent='해당 미연결 글이 없습니다.';
  refreshDraft();
 }
 function options(){
  const q=norm(search.value),old=choose.value;
  const products=catalog().filter(p=>!q||norm(label(p)+' '+p.id).includes(q)).sort((a,b)=>label(a).localeCompare(label(b),'ko'));
  choose.replaceChildren(new Option('제품을 선택하세요',''),...products.map(p=>new Option(label(p),String(p.id))));
  if(products.some(p=>String(p.id)===old))choose.value=old;
 }
 function renderSelected(){
  const fragment=document.createDocumentFragment();for(const [i,p] of selected.entries()){
   const row=document.createElement('p');row.textContent=productLabel(p.id)+(p.size?' · 당시 '+p.size:'')+(p.photo?' · 확인 사진 있음':' · 블로그 링크만')+' ';
   row.append(button('삭제',()=>{selected.splice(i,1);renderSelected();}));fragment.append(row);
  }
  by('blogSelectedProducts').replaceChildren(fragment);
 }
 function open(post){
  if(busy||!eligible.has(post))return;
  editing=post;const r=source.blogRecords[post];
  by('blogEditTitle').textContent=r.siteTitle||r.title;by('blogEditDetails').textContent=textOf(r);by('blogEditOriginal').href=link(post);
  selected=(pending[post]?.products||[]).map(p=>({...p}));
  by('blogEditNote').value=pending[post]?.note||'';search.value='';spec.value='';photo.value='';options();renderSelected();
  by('blogEditStatus').textContent='';editor.hidden=false;editor.scrollIntoView({behavior:'smooth',block:'start'});
 }
 by('blogAddProduct').onclick=()=>{
  const id=choose.value,src=photo.value.trim();
  if(!id||!catalog().some(p=>String(p.id)===id)){by('blogEditStatus').textContent='제품을 선택하세요.';return;}
  if(src&&!/^https:\/\/(?:blogthumb\.pstatic\.net|postfiles\.pstatic\.net|blogfiles\.naver\.net)\/[^"<>\s]+$/.test(src)){by('blogEditStatus').textContent='네이버 블로그의 확인된 제품 사진 주소를 입력하거나 비워두세요.';return;}
  const item={id,size:spec.value.trim(),...(src?{photo:src}:{})};
  selected=selected.filter(p=>p.id!==id);selected.push(item);renderSelected();spec.value='';photo.value='';by('blogEditStatus').textContent='';
 };
 by('blogStage').onclick=()=>{
  if(busy||!eligible.has(editing)||!selected.length){by('blogEditStatus').textContent='미연결 글과 제품을 선택하세요.';return;}
  pending[editing]={products:selected.map(p=>({...p})),source:'관리자 확인',note:by('blogEditNote').value.trim()};
  saveDraft();editor.hidden=true;editing='';draw();by('blogDraftStatus').scrollIntoView({behavior:'smooth',block:'center'});
 };
 by('blogCancel').onclick=()=>{editing='';editor.hidden=true;};
 by('blogReset').onclick=()=>{if(!confirm('저장 대기 중인 변경만 취소할까요? 공개 연결은 유지됩니다.'))return;pending={};saveDraft();draw();};
 by('blogCopy').onclick=async()=>{try{await navigator.clipboard.writeText(by('blogOverrideCode').value);by('blogDraftStatus').textContent='복사 완료 · GitHub에서 Commit changes를 눌러야 배포됩니다.';}catch{by('blogOverrideCode').select();by('blogDraftStatus').textContent='선택된 내용을 직접 복사하세요.';}};
 search.oninput=options;filter.onchange=draw;query.oninput=draw;draw();source.load().then(()=>{busy=false;draw();});
});
