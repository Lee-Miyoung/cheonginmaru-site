// 시공사례/비교 페이지 및 SEO 빌드에서 공용으로 사용하는 엄격한 식별 규칙.
(function(root,factory){
  const api=factory();
  if(typeof module==='object' && module.exports) module.exports=api;
  else root.MaruCaseIdentity=api;
})(typeof window==='object'?window:globalThis,()=>{
  'use strict';
  const raw=v=>String(v??'').trim();
  const plain=v=>raw(v).replace(/&quot;/g,'"').replace(/&#39;|&apos;/g,"'").replace(/&lt;/g,'<').replace(/&gt;/g,'>').replace(/&amp;/g,'&');
  const norm=v=>plain(v).normalize('NFC').toLowerCase().replace(/텍스처/g,'텍스쳐').replace(/\s+/g,'');
  const brand=v=>({'노바마루':'노바','동화마루':'동화','동화자연마루':'동화','구정마루':'구정','한솔마루':'한솔','한솔홈데코':'한솔','성원마루':'성원'}[norm(v)]||norm(v));
  const series=v=>norm(v);
  const model=v=>norm(v);
  const spec=v=>{
    const s=plain(v).replace(/^규격\s*[:：]\s*/,'').replace(/(?<=\d),(?=\d{3}(?:\D|$))/g,'');
    const m=s.match(/^\s*(\d+(?:\.\d+)?)\s*(?:mm)?\s*[×xX*]\s*(\d+(?:\.\d+)?)\s*(?:mm)?\s*[×xX*]\s*(\d+(?:\.\d+)?)\s*(?:mm|t)?\s*$/i);
    return m && m.slice(1).every(x=>Number(x)>0)?m.slice(1).map(Number).join('×'):null;
  };
  const tuple=x=>[brand(x.brand),series(x.series),model(x.model),spec(x.spec)].join('|');
  const getSpec=x=>x&&spec(x.spec);
  const groups=v=>Array.from(plain(v).matchAll(/[（(]([^()（）]+)[)）]/g),m=>({text:m[0],spec:spec(m[1])})).filter(x=>x.spec);
  function fingerprint(row){
    let desc=plain(row.desc);
    const list=groups(desc);
    for(const g of list)desc=desc.replace(g.text,'');
    // 표현상의 공백/따옴표 차이만 정규화. 제목만으로는 연결하지 않음.
    return JSON.stringify([norm(row.category),norm(row.title),norm(desc).replace(/[‘’“”]/g,"'"),list.map(g=>g.spec).sort()]);
  }
  function sheetRow(r){
    return {category:raw(r['카테고리']),title:raw(r['제목(현장명)']||r['제목']),desc:raw(r['설명']),
      image:raw(r['사진파일명']),link:raw(r['블로그 링크']||r['링크']),featured:!!raw(r['대표사례']),
      caseId:raw(r['사례ID']),brand:raw(r['제조사']),series:raw(r['제품군']),model:raw(r['모델']),spec:raw(r['규격'])};
  }
  function catalogOf(lines,inventory){
    return inventory.map(p=>{
      const [brand,series,width,length,,thickness=7.5]=lines[p.line];
      const name=p.line===3?p.name.replace(/^그랜드 /,'').replace(/ 165$/,''):p.name.replace(/1900$/,'');
      return {id:p.id,brand,series,model:name,spec:[width,p.length||length,thickness].join('×'),band:width>=200?200:width>=190?190:165,
        aliases:[name,p.name],inactive:/단종|판매\s*종료/.test(p.tag||'')||p.discontinued===true};
    });
  }
  function identityFromRow(row,catalog){
    const explicit=['brand','series','model','spec'].some(k=>raw(row[k]));
    if(explicit){
      if(!['brand','series','model','spec'].every(k=>raw(row[k]))||!getSpec(row))return {reason:'필수 제품 정보 누락 또는 규격 오류'};
      const identity={brand:row.brand,series:row.series,model:row.model,spec:spec(row.spec)};
      const described=identityFromRow({...row,brand:'',series:'',model:'',spec:''},catalog).identity;
      if(described&&tuple(described)!==tuple(identity))return {reason:'설명과 제품 등록 정보가 서로 다름'};
      return {identity};
    }
    const original=plain(row.desc);
    const dimensions=groups(original);
    let desc=original;for(const g of dimensions)desc=desc.replace(g.text,'');
    // 허용되는 기존 등록 양식: 제조사_제품군 '모델' 시공현장입니다. (규격:폭*길이*두께T)
    // 다중 자재/부분 문자열/오타 추정은 자동 연결하지 않는다.
    const m=desc.trim().match(/^(.+?)['‘“"]([^'’”"]+)['’”"]\s*시공\s*현장입니다\.?\s*$/);
    const prefixes=catalog.filter(p=>{
      const aliases=[p.brand,p.brand+'마루',...(p.brand==='동화'?['동화자연마루']:p.brand==='한솔'?['한솔홈데코']:[])];
      return aliases.some(b=>norm(b+p.series)===norm((m?.[1]||'').replace(/[_\-\s]/g,'')));
    });
    if(!m||dimensions.length!==1||!prefixes.length){
      const quoted=Array.from(original.matchAll(/['‘“"]([^'’”"]+)['’”"]/g),m=>model(m[1]));
      const related=catalog.some(p=>p.aliases.some(a=>quoted.includes(model(a))||(norm(original).includes(norm(p.series))&&norm(original).includes(norm(a)))));
      return {reason:related?'제품 정보 또는 설치 규격 확인 필요':null};
    }
    return {identity:{brand:prefixes[0].brand,series:prefixes[0].series,model:m[2].trim(),spec:dimensions[0].spec}};
  }
  function match(row,catalog,approvedId){
    const extracted=identityFromRow(row,catalog);
    if(!extracted.identity)return {...extracted,candidates:[]};
    const x=extracted.identity;
    const names=catalog.filter(p=>p.aliases.some(a=>model(a)===model(x.model)));
    const exact=names.filter(p=>brand(p.brand)===brand(x.brand)&&series(p.series)===series(x.series)&&spec(p.spec)===spec(x.spec)&&!p.inactive);
    const candidates=names.map(p=>p.id);
    if(exact.length!==1)return {identity:x,reason:exact.length?'동일 규격 제품 중복':'제조사·제품군·모델·규격 불일치 또는 단종',candidates};
    if(names.length>1&&approvedId!==exact[0].id)return {identity:x,reason:'동일 이름의 다른 제품 존재 — 관리자 확인',candidates};
    return {identity:{brand:exact[0].brand,series:exact[0].series,model:exact[0].model,spec:spec(x.spec)},product:exact[0],candidates};
  }
  const imageName=v=>/^[a-z0-9][a-z0-9_.-]*\.(jpg|jpeg|png|webp)$/i.test(raw(v))?raw(v):'';
  function postNumber(href){
    try{const u=new URL(plain(href));if(u.protocol!=='https:'||!['m.blog.naver.com','blog.naver.com'].includes(u.hostname))return '';
      const post=u.pathname.match(/^\/chonginmaru\/(\d+)\/?$/i)?.[1]||(u.searchParams.get('blogId')?.toLowerCase()==='chonginmaru'&&u.searchParams.get('logNo'));
      return /^\d+$/.test(post||'')?post:'';
    }catch{return '';}
  }
  const formatSpec=v=>spec(v)?.split('×').join(' × ')+' mm';
  return {norm,brand,series,model,spec,tuple,fingerprint,sheetRow,catalogOf,identityFromRow,match,imageName,postNumber,formatSpec};
});
