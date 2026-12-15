// 읽기 전용 시공사례 시트 → 영구 ID/당시 설치정보/양방향 색상 비교 연결.
// 이 모듈은 네트워크/파일 쓰기를 하지 않는다. SEO 빌드에서 한 번만 호출한다.
'use strict';
const crypto=require('node:crypto');
const I=require('../maru-color/case-identity');
const clone=x=>JSON.parse(JSON.stringify(x));
const hash=x=>crypto.createHash('sha256').update(x).digest('hex').slice(0,24);
const validId=id=>/^[a-zA-Z0-9][a-zA-Z0-9_-]{0,79}$/.test(id);
const pattern=p=>({band:p.band,series:p.brand+' '+p.series,name:p.model});
const registryText=r=>'// 자동 생성: 시공사례 고정 ID와 당시 시공 정보.\nwindow.MaruCaseRegistry = '+JSON.stringify(r,null,2)+';\n';
function syncCases(previous,rows,catalog,approvals={},imageExists=()=>true){
  const next=clone(previous), reviews=[];
  const current=new Map(catalog.map(p=>[p.id,p]));
  const ids=new Map(next.projects.map(p=>[p.caseId,p]));
  const keys=new Map(),media=new Map(),used=new Set();
  const index=(map,key,ref)=>{if(key){if(!map.has(key))map.set(key,[]);map.get(key).push(ref);}};
  for(const site of next.projects)for(const a of site.anchors){
    index(keys,a.key,{site,a});index(media,a.image+'/'+a.post,{site,a});
  }
  const counts=new Map(),idCounts=new Map();
  for(const row of rows){
    const key=I.fingerprint(row);counts.set(key,(counts.get(key)||0)+1);
    if(row.caseId)idCounts.set(row.caseId,(idCounts.get(row.caseId)||0)+1);
  }
  function review(row,reason,candidates=[],caseId=''){
    reviews.push({caseId:caseId||row.caseId||'case-'+hash(I.fingerprint(row)),title:row.title,reason,candidates,
      source:{brand:row.brand||'',series:row.series||'',model:row.model||'',spec:row.spec||'',image:row.image||'',post:I.postNumber(row.link),description:row.desc}});
  }
  // 기존 연결 ID는 카탈로그에서 삭제되거나 재사용된 경우에도 원래의 기록을 보존한다.
  for(const [id,p] of Object.entries(next.patterns)){
    const item=current.get(+id);
    const snapshots=next.projects.flatMap(s=>s.snapshots||[]).filter(s=>s.id===+id);
    const same=item&&!item.inactive&&snapshots.every(s=>I.brand(s.brand)===I.brand(item.brand)&&I.series(s.series)===I.series(item.series)&&item.aliases.some(a=>I.model(a)===I.model(s.model)));
    if(!same)p.active=false;else delete p.active;
  }
  for(const row of rows){
    const key=I.fingerprint(row), image=I.imageName(row.image),post=I.postNumber(row.link);
    const exactAnchors=keys.get(key)||[];
    const mediaAnchors=media.get(image+'/'+post)||[];
    const known=row.caseId&&ids.get(row.caseId);
    const relevant=known||exactAnchors.length||mediaAnchors.length||I.identityFromRow(row,catalog).reason||I.identityFromRow(row,catalog).identity;
    if(!relevant)continue;
    if(row.caseId&&(!validId(row.caseId)||idCounts.get(row.caseId)>1)){review(row,'사례ID 형식 오류 또는 중복');continue;}
    if(counts.get(key)>1||exactAnchors.length>1){review(row,'동일 현장/설명 중복 — 고유 사례ID 및 원문 확인');continue;}
    const existing=exactAnchors[0];
    if(existing){
      const {site,a}=existing;
      if(row.caseId&&row.caseId!==site.caseId){review(row,'기존 사례ID와 다름',site.ids,site.caseId);continue;}
      // 새 구조 필드가 있는 경우 기존 검수된 당시 제품을 변경하지 않는다.
      if(['brand','series','model','spec'].some(k=>row[k])){
        const x=I.identityFromRow(row,catalog).identity;
        const snapshot=site.snapshots.find(s=>x&&I.brand(s.brand)===I.brand(x.brand)&&I.series(s.series)===I.series(x.series)&&(I.model(s.model)===I.model(x.model)||I.model(site.inputIdentity?.model)===I.model(x.model)));
        const expected=site.identity?.spec||I.spec(snapshot?.installedSpec);
        if(!snapshot||!expected||I.spec(x.spec)!==expected){review(row,'기존 시공 정보 변경/미확인 — 기존 연결과 규격 보존',site.ids,site.caseId);continue;}
      }
      if(!image||!post||!imageExists(image)){review(row,'사진 또는 블로그 링크 미확인 — 기존 연결 유지',site.ids,site.caseId);continue;}
      const other=mediaAnchors.some(r=>r.site.caseId!==site.caseId||r.a.slot!==a.slot);
      if(other){review(row,'다른 사례의 사진/글 연결과 충돌',site.ids,site.caseId);continue;}
      if(used.has(site.caseId+'/'+a.slot)){review(row,'사례 사진 슬롯 중복',site.ids,site.caseId);continue;}
      used.add(site.caseId+'/'+a.slot);
      // 과거 사진/글 번호는 별도 기록에 보존하고 현재 표시 정보만 갱신.
      if(a.image!==image||a.post!==post){
        a.previousMedia??=[];
        a.previousMedia.push({image:a.image,post:a.post});
        a.image=image;a.post=post;
        if(a.slot===0){const originalPost=site.post;site.image=image;site.post=post;if(site.extraImage&&!site.extraPost&&originalPost!==post)site.extraPost=originalPost;}
        else{site.extraImage=image;if(post!==site.post)site.extraPost=post;else delete site.extraPost;}
      }
      continue;
    }
    if(known||mediaAnchors.length){review(row,'기존 사례의 제목/설명/규격 변경 — 기존 기록 유지',(known||mediaAnchors[0].site).ids,(known||mediaAnchors[0].site).caseId);continue;}
    const caseId=row.caseId||'case-'+hash(key);
    if(ids.has(caseId)){review(row,'고정 사례ID 충돌',[],caseId);continue;}
    const result=I.match(row,catalog,approvals[caseId]);
    if(!result.product){if(result.reason)review(row,result.reason,result.candidates,caseId);continue;}
    if(!image||!post||!imageExists(image)){review(row,'사진 또는 청인마루 블로그 링크 미확인',result.candidates,caseId);continue;}
    const p=result.product;
    if(next.patterns[p.id]?.active===false){review(row,'기존 제품 ID가 다른 제품으로 변경됨',result.candidates,caseId);continue;}
    next.patterns[p.id]??=pattern(p);
    const site={caseId,ids:[p.id],title:row.title,image,post,identity:result.identity,
      ...(row.brand?{inputIdentity:{brand:row.brand,series:row.series,model:row.model,spec:result.identity.spec}}:{}),
      size:'시공 규격 '+I.formatSpec(result.identity.spec),installedSpec:result.identity.spec,
      anchors:[{slot:0,key,image,post,title:row.title,sourceDescription:row.desc}],
      snapshots:[{id:p.id,brand:p.brand,series:p.series,model:p.model,installedSpec:result.identity.spec,catalogSpec:p.spec}]};
    next.projects.push(site);ids.set(caseId,site);
  }
  // 규격이 바뀐 후에도 기존 시공 치수는 그대로 둔다. 현재 규격의 별도 안내만 변경.
  for(const site of next.projects){
    const notes=(site.snapshots||[]).flatMap(s=>{
      const p=current.get(s.id);
      if(next.patterns[s.id]?.active===false)return [s.model+' · 비교 제품 단종/변경 (시공 기록 보존)'];
      if(p&&I.spec(s.catalogSpec)!==I.spec(p.spec))return [s.model+' · 현재 비교 규격 '+I.formatSpec(p.spec)+' (시공 당시 정보 유지)'];
      return [];
    });
    if(notes.length)site.catalogNote=notes.join(' / ');else delete site.catalogNote;
  }
  return {registry:next,reviews};
}
module.exports={syncCases,registryText};
