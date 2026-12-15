// 시공사례 ID는 사진 파일명과 블로그 글번호에 종속되지 않습니다.
// 연결 목록은 SEO 빌드가 사례 등록 시트와 검수된 이전 기록을 합쳐 생성합니다.
window.MaruCases = (() => {
  'use strict';
  const I=window.MaruCaseIdentity;
  const {patterns={},projects=[]}=window.MaruCaseRegistry||{};
  const byId=new Map(),byCase=new Map(),byCard=new Map(),byKey=new Map();
  const add=(map,key,site)=>{
    if(!key)return;
    if(!map.has(key))map.set(key,new Set());
    map.get(key).add(site);
  };
  const only=set=>set?.size===1?[...set][0]:undefined;
  for(const record of projects){
    const site={...record,src:'/images/portfolio/'+record.image};
    byCase.set(site.caseId,site);
    for(const id of site.ids){
      if(patterns[id]?.active===false)continue;
      if(!byId.has(id))byId.set(id,[]);
      byId.get(id).push(site);
    }
    for(const a of site.anchors||[]){
      add(byKey,a.key,site);
      add(byCard,a.image+'/'+a.post,site);
    }
  }
  function forCard(image,href){
    if(!image||!href||!I)return;
    return only(byCard.get(image.split('/').pop()+'/'+I.postNumber(href)));
  }
  function forItem(item){
    if(!item||!I)return;
    const key=I.fingerprint(item);
    const site=only(byKey.get(key));
    // ID를 입력했다면 기록의 ID와도 일치해야 함. 제목/미디어만으로 추측하지 않음.
    if(!site || (item.caseId&&site.caseId!==item.caseId))return;
    if(['brand','series','model','spec'].some(k=>item[k])){
      const snapshot=site.inputIdentity||site.identity;
      if(!snapshot || I.tuple(snapshot)!==I.tuple(item))return;
    }
    return site;
  }
  function forCase(id){return byCase.get(id);}
  function matchesReference(site,value){
    return site.caseId===value||site.post===value||site.extraPost===value||(site.anchors||[]).some(a=>a.post===value||(a.previousMedia||[]).some(m=>m.post===value));
  }
  function comparisonHref(site,id){
    const p=patterns[id];if(!p||p.active===false||!site.ids.includes(id))return '';
    return '/maru-color/?width='+p.band+'&product='+id+'&from='+encodeURIComponent(site.caseId)+'&case='+encodeURIComponent(site.caseId);
  }
  function portfolioHref(site){return '/?portfolioCase='+encodeURIComponent(site.caseId)+'#portfolio';}
  return {patterns,forCard,forItem,forCase,matchesReference,comparisonHref,portfolioHref,forProduct:id=>byId.get(id)||[]};
})();
