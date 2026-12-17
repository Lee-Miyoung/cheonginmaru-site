'use strict';
document.addEventListener('DOMContentLoaded',()=>{
 const get=id=>document.getElementById(id),source=window.MaruPortfolio,base=window.MaruCaseApprovals||{},candidateMap=window.MaruCaseApprovalCandidates||{};
 const DRAFT_KEY='maru-case-approval-draft-v1',RECEIPT_KEY='maru-case-approval-receipts-v1',list=get('approvalList'),editor=get('approvalEditor');
 let draft={},receipts={},mode='sheet',page=0,busy=true,current=null,items=[],products=new Map(),notice='';
 const norm=v=>String(v||'').normalize('NFKC').toLowerCase().replace(/[^가-힣a-z0-9]/g,'');
 const label=p=>[p.brand,p.series,p.name].filter(Boolean).join(' · ');
 const dimension=p=>Array.isArray(p.size)?p.size.join(' × ')+' mm':String(p.size||'');
 const text=(tag,value,cls)=>{const el=document.createElement(tag);el.textContent=value||'';if(cls)el.className=cls;return el;};
 const btn=(value,handler,cls='')=>{const b=text('button',value,cls);b.type='button';b.onclick=handler;b.disabled=busy;return b;};
 const blogLink=post=>{const a=text('a','블로그 본문');a.href='https://blog.naver.com/chonginmaru/'+post;a.target='_blank';a.rel='noopener noreferrer';return a;};
 function readDraft(){try{receipts=JSON.parse(localStorage.getItem(RECEIPT_KEY)||'{}')||{};if(typeof receipts!=='object'||Array.isArray(receipts))receipts={};}catch{receipts={};}try{draft=JSON.parse(localStorage.getItem(DRAFT_KEY)||'{}')||{};if(typeof draft!=='object'||Array.isArray(draft))draft={};}catch{draft={};}}
 function persist(){try{localStorage.setItem(DRAFT_KEY,JSON.stringify(draft));return true;}catch{notice='브라우저 임시 저장을 사용할 수 없습니다. 이 화면을 닫기 전 GitHub 저장용 복사를 이용하세요.';return false;}}
 function validKey(key){return /^\d+(?:\/[\w.-]+\.(?:jpe?g|png|webp))?$/i.test(key);}
 function effective(key){return source.approvedItems(key).map(x=>x.id);}
 function dynamicSheetCandidates(row){
  if(!row.image||!row.description)return [];
  const n=norm(row.description),hits=[];
  const normalized=v=>norm(v).replace(/텍스처/g,'텍스쳐').replace(/내츄럴/g,'내추럴');
  const d=normalized(row.description);
  for(const p of products.values()){
   const b=normalized(p.brand).replace(/마루$|하우시스$/,'');
   const series=normalized(p.series),s=series.replace(/(165|161|215)$/,'');
   let name=normalized(p.name),models=[name,name.replace(/(?:ey|co|cl|cs|st)\d+$/,''),name.replace(/nfs\d+$/,'')].filter(x=>x.length>=3);
   if(b.length<2||s.length<2||!d.includes(b)||!d.includes(s)||!models.some(x=>d.includes(x)))continue;
   hits.push({p,series:s,model:models.find(x=>d.includes(x))});
  }
  const found=hits.filter(a=>!hits.some(b=>a.p.brand===b.p.brand&&((a.series!==b.series&&b.series.includes(a.series))||(a.series===b.series&&a.model!==b.model&&b.model.includes(a.model)))));
  if(found.length>8)return [];
  const match=String(row.description).replace(/,/g,'').match(/(\d{2,4})\s*[x×*X]\s*(\d{2,4})\s*[x×*X]\s*(\d+(?:\.\d+)?)/);
  const size=match?match.slice(1).map(Number):null;
  return found.map(({p})=>{
   const spec=Array.isArray(p.size)?p.size:[],same=size&&size[2]===spec[2]&&((size[0]===spec[0]&&size[1]===spec[1])||(size[0]===spec[1]&&size[1]===spec[0]));
   return {id:String(p.id),size:size?size.join(' × ')+' mm':'',reason:same?'정확한 규격':size?'규격 불일치 · 구규격/다른 제품 확인 필요':'시공 당시 규격 미확인',evidence:'최신 시트 제품 설명 대조'};
  });
 }
 function candidates(row){
  const entries=(candidateMap[row.key]||[]).filter(c=>!row.image||!c.matchText||c.matchText===norm(row.description));
  const liveEntries=row.image?dynamicSheetCandidates(row):[];
  // An individual sheet picture never receives a candidate solely from a different product in the blog.
  const sourceEntries=row.image?[...entries,...liveEntries]:[...entries,...(row.record?.candidates||[]).concat(row.record?.candidateProduct?[row.record.candidateProduct]:[]).map(id=>({id,reason:'본문 후보 · 규격/제품 확인 필요',size:row.record.verifiedSpec||'',evidence:'본문 검토 기록'}))];
  const out=new Map();
  for(const c of sourceEntries){const id=String(c.id);if(!products.has(id)||out.has(id))continue;out.set(id,{...c,id});}
  // Prefer a current catalog product over a synthetic old ID for identical brand/series/name/size.
  const vals=[...out.values()];return vals.filter(c=>!c.id.startsWith('t-')||!vals.some(x=>!x.id.startsWith('t-')&&sameProduct(products.get(c.id),products.get(x.id))));
 }
 function sameProduct(a,b){return a&&b&&norm(a.brand)===norm(b.brand)&&norm(a.series).replace(/^마뷸러스/,'')===norm(b.series).replace(/^마뷸러스/,'')&&norm(a.name)===norm(b.name)&&dimension(a)===dimension(b);}
 const exact=c=>/정확한 규격|동일 규격|동일 모델/.test(c.reason||'');
 function rebuild(){
  products=new Map(source.catalogProducts().map(p=>[String(p.id),p]));
  const sheet=source.statuses().filter(s=>s.post&&s.image).map(s=>({key:s.post+'/'+s.image,post:s.post,image:s.image,title:s.title,category:s.category,description:s.desc||'',status:s.status,record:source.blogRecords[s.post],ids:[...(s.ids||[]).map(String),...(s.tileId?[String(s.tileId)]:[])]})).filter(s=>validKey(s.key));
  const known=source.connectedBlogPosts();
  const blogs=Object.entries(source.blogRecords).filter(([p])=>/^\d+$/.test(p)&&!known.has(p)).map(([post,r])=>({key:post,post,image:'',title:r.siteTitle||r.title||post,category:r.category,description:[r.verifiedMaterial||r.material,r.verifiedSpec||r.size,r.bodyReviewReason||r.reason].filter(Boolean).join(' · '),status:r.bodyReviewStatus||'본문 검토 필요',record:r,ids:[]}));
  items=[...sheet,...blogs];
  readDraft();for(const key of Object.keys(draft)){
   if(!validKey(key)||!Array.isArray(draft[key]?.products)){delete draft[key];continue;}
   const published=new Set([...effective(key),...(receipts[key]||[])]);
   draft[key].products=draft[key].products.filter(p=>products.has(String(p.id))&&!published.has(String(p.id)));
   if(!draft[key].products.length)delete draft[key];
  }
  persist();draw();
 }
 function rowState(r){
  const accepted=effective(r.key),pending=draft[r.key]?.products||[],saved=(receipts[r.key]||[]).filter(id=>!accepted.includes(id));
  return {accepted,pending,saved,linked:r.status==='연결'||accepted.length>0||saved.length>0,excluded:r.status==='제외'||r.status==='벽장재 시공'};
 }
 function collect(){
  const q=norm(get('approvalQuery').value),f=get('approvalFilter').value;
  let rows=items.filter(r=>{
   const s=rowState(r);
   if(mode==='pending')return Boolean(s.pending.length);
   if(mode==='done')return Boolean(s.accepted.length||s.saved.length);
   if(mode==='sheet'&&(!r.image||s.linked||s.excluded))return false;
   if(mode==='blog'&&(r.image||s.linked||s.excluded))return false;
   if(mode==='all'&&!r.image)return false;
   return true;
  });
  if(mode==='done')for(const [key,e] of Object.entries(base))if(!rows.some(r=>r.key===key)&&effective(key).length){const [post,image]=key.split('/');rows.push({key,post,image,title:e.title||post,description:'관리자 승인 연결',status:'승인 완료',ids:[]});}
  if(mode==='pending')for(const [key,e] of Object.entries(draft))if(!rows.some(r=>r.key===key)){const [post,image]=key.split('/');rows.push({key,post,image,title:e.title||post,description:'승인 대기 · 제품 검토 완료',status:'승인 대기',ids:[]});}
  return rows.map(r=>({...r,cs:candidates(r)})).filter(r=>{
   if(q&&!norm([r.title,r.description,r.category,r.post,...r.cs.map(c=>label(products.get(c.id)))].join(' ')).includes(q))return false;
   if(f==='candidate'&&!r.cs.length)return false;
   if(f==='exact'&&!r.cs.some(exact))return false;
   if(f==='check'&&!r.cs.some(c=>!exact(c)))return false;
   if(f==='none'&&r.cs.length)return false;
   return true;
  }).sort((a,b)=>(mode==='pending'||mode==='done'||mode==='all'?0:(b.cs.length?1:0)-(a.cs.length?1:0))||Number(b.post)-Number(a.post));
 }
 function stage(r,item){
  if(busy||!validKey(r.key)||!products.has(String(item.id))||r.status==='제외'||r.status==='벽장재 시공')return;
  const published=[...effective(r.key),...(receipts[r.key]||[])];
  if(published.includes(String(item.id))){notice='이미 승인되어 공개된 연결입니다.';draw();return;}
  item.productName=label(products.get(String(item.id)));
  const entry=draft[r.key]||{title:r.title,products:[]};
  entry.products=entry.products.filter(p=>String(p.id)!==String(item.id));entry.products.push(item);draft[r.key]=entry;
  notice='승인 목록에 추가했습니다. 하단의 승인한 연결 배포로 적용하세요.';persist();draw();
 }
 function chooseCandidate(r,c){
  const p=products.get(c.id);
  if(!exact(c)&&!confirm('시공 당시 규격: '+(c.size||'미확인')+'\n등록 제품: '+label(p)+' '+dimension(p)+'\n'+c.reason+'\n동일 제품임을 확인하셨습니까?'))return;
  stage(r,{id:c.id,size:c.size||'',source:c.evidence,note:c.reason,usePhoto:false});
 }
 function revoke(key,id){const d=draft[key];if(!d)return;d.products=d.products.filter(p=>String(p.id)!==String(id));if(!d.products.length)delete draft[key];persist();draw();}
 function draw(){
  const all=collect(),size=20;page=Math.min(page,Math.max(0,Math.ceil(all.length/size)-1));
  const sheetPending=items.filter(r=>r.image&&!rowState(r).linked&&!rowState(r).excluded),blogs=items.filter(r=>!r.image&&!rowState(r).linked&&!rowState(r).excluded);
  const candidateCount=mode==='sheet'?sheetPending.filter(r=>candidates(r).length).length:mode==='blog'?blogs.filter(r=>candidates(r).length).length:all.filter(r=>r.cs.length).length;
  const total=mode==='sheet'?sheetPending.length:mode==='blog'?blogs.length:mode==='pending'?Object.keys(draft).length:mode==='done'?all.length:items.filter(r=>r.image).length;
  get('approvalSummary').textContent=(busy?'최신 사례 확인 중 · ':'')+'전체 '+total+'건 · 제품 후보 '+candidateCount+'건 · 검색 결과 '+all.length+'건';
  for(const b of document.querySelectorAll('[data-approval-tab]'))b.setAttribute('aria-pressed',String(b.dataset.approvalTab===mode));
  const frag=document.createDocumentFragment();
  for(const r of all.slice(page*size,(page+1)*size)){
   const state=rowState(r),row=text('article','','approval-row'),left=text('div'),right=text('div');
   left.append(text('h3',r.title),text('p',r.description||'시공 제품 확인 정보 없음'),blogLink(r.post));
   if(r.image){
    const a=text('a',' · 현장 사진 보기');a.href='/images/portfolio/'+encodeURIComponent(r.image);a.target='_blank';a.rel='noopener noreferrer';left.append(a);
   }
   const linked=source.linkedProductIds(r.post);
   if(state.linked||state.excluded)left.append(text('div',state.excluded?r.status:state.saved.length?'GitHub 저장 완료 · 배포 대기':state.accepted.length?'승인 연결 완료':'연결','approval-state'));
   else left.append(text('div',state.pending.length?'승인 대기':r.image&&linked.length?'블로그 연결 있음 · 이 사진은 미연결':'미연결','approval-state warn'));
   if(state.pending.length){
    for(const item of state.pending){const box=text('div','','approval-option');box.append(text('strong','승인 대기 · '+label(products.get(String(item.id)))),text('p',item.size||'당시 규격 미기재'),btn('승인 취소',()=>revoke(r.key,item.id),'approval-secondary'));right.append(box);}
   }
   if(state.saved.length){for(const id of state.saved){const p=products.get(id);if(p)right.append(text('p','GitHub 저장 완료 · '+label(p)));}}
   if(state.accepted.length){for(const id of state.accepted){const p=products.get(id);if(p)right.append(text('p','승인 연결 · '+label(p)+' · '+dimension(p)));}}
   if(state.linked||state.excluded){
    if(r.ids.length)right.append(text('p','기존 연결: '+r.ids.map(id=>products.has(id)?label(products.get(id)):id).join(', ')));
   }else{
    const used=new Set([...state.pending.map(x=>String(x.id)),...state.accepted]);
    for(const c of r.cs.filter(x=>!used.has(x.id))){
     const p=products.get(c.id),box=text('div','','approval-option');
     box.append(text('strong',label(p)),text('p','등록 규격 '+dimension(p)+(c.size?' · 시공 당시 '+c.size:' · 시공 당시 규격 미확인')),text('p',(c.evidence||'')+' · '+(c.reason||'검토 필요'),exact(c)?'approval-exact':'approval-reason'));
     if(linked.includes(c.id))box.append(text('p','이 제품의 블로그는 이미 연결됨 · 사진 행 승인 가능'));
     box.append(btn(exact(c)?'후보 승인':'확인 후 승인',()=>chooseCandidate(r,c),'approval-primary'));right.append(box);
    }
    if(!r.cs.length)right.append(text('p','현재 비교 상품에서 확실한 후보를 찾지 못했습니다. 원문을 확인한 뒤 제품을 직접 지정하세요.'));
    right.append(btn('제품 직접 선택',()=>open(r),'approval-secondary'));
   }
   row.append(left,right);frag.append(row);
  }
  list.replaceChildren(frag);if(!all.length)list.append(text('p','해당 사례가 없습니다.'));
  const pages=Math.ceil(all.length/size),pg=get('approvalPagination');pg.replaceChildren();
  if(pages>1){const prev=btn('이전',()=>{page--;draw();}),next=btn('다음',()=>{page++;draw();});prev.disabled=page===0;next.disabled=page>=pages-1;pg.append(prev,text('span',(page+1)+' / '+pages+' 페이지'),next);}
  const n=Object.keys(draft).length,pairs=Object.values(draft).reduce((sum,e)=>sum+e.products.length,0);
  get('approvalQueueCount').textContent='승인 대기 '+n+'건 · 제품 연결 '+pairs+'개';
  get('approvalSaveStatus').textContent=notice||'승인한 연결만 저장합니다. 기존 연결은 삭제하지 않습니다.';
  get('approvalPublish').disabled=busy||!n;get('approvalCopy').disabled=busy||!n;
 }
 function open(r){
  current=r;get('approvalEditTitle').textContent=r.title+' · 제품 직접 선택';get('approvalEditEvidence').textContent=r.description;
  get('approvalProductQuery').value='';get('approvalActualSize').value='';get('approvalNote').value='';get('approvalUsePhoto').checked=false;
  get('approvalPhotoLabel').hidden=!r.image;get('approvalEditorStatus').textContent='';options();editor.hidden=false;editor.scrollIntoView({behavior:'smooth',block:'center'});
 }
 function options(){
  const q=norm(get('approvalProductQuery').value);
  const found=[...products.values()].filter(p=>!q||norm(label(p)+dimension(p)+p.id).includes(q)).sort((a,b)=>label(a).localeCompare(label(b),'ko'));
  get('approvalProductSelect').replaceChildren(new Option('제품을 선택하세요',''),...found.map(p=>new Option(label(p)+' · '+dimension(p),String(p.id))));
 }
 get('approvalProductQuery').oninput=options;
 get('approvalManual').onclick=()=>{const id=get('approvalProductSelect').value;if(!current||!products.has(id)){get('approvalEditorStatus').textContent='제품을 선택하세요.';return;}
  stage(current,{id,size:get('approvalActualSize').value.trim(),source:'관리자 직접 확인',note:get('approvalNote').value.trim(),usePhoto:Boolean(current.image&&get('approvalUsePhoto').checked)});editor.hidden=true;current=null;
 };
 get('approvalCancel').onclick=()=>{editor.hidden=true;current=null;};
 for(const b of document.querySelectorAll('[data-approval-tab]'))b.onclick=()=>{mode=b.dataset.approvalTab;page=0;get('approvalFilter').value='';get('approvalQuery').value='';draw();};
 get('approvalQuery').oninput=()=>{page=0;draw();};get('approvalFilter').onchange=()=>{page=0;draw();};
 get('approvalPublish').onclick=()=>{if(!persist())return;window.open('case-approval-publish.html','_blank','noopener');};
 get('approvalCopy').onclick=()=>{if(!persist())return;window.open('case-approval-publish.html#copy','_blank','noopener');};
 window.addEventListener('focus',()=>{readDraft();draw();});
 source.load().then(ok=>{busy=false;if(!ok)notice='공개 시트 접속 실패 · 기존 홈페이지 기록 기준입니다.';rebuild();});
});
