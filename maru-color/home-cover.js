/* Homepage-only cover choices. Never changes product links or approved photos. */
window.MaruHomeCover=(()=>{
  const safe=url=>{
    if(typeof url!=='string'||/[\s"'<>\\]/.test(url))return '';
    try{const u=new URL(url);return u.protocol==='https:'&&['postfiles.pstatic.net','blogfiles.naver.net'].includes(u.hostname)&&!u.username&&!u.password&&!u.port?url:'';}catch{return '';}
  };
  const candidates=window.MaruHomeCoverCandidates||{}, overrides=window.MaruHomeCoverOverrides||{};
  function resolve(post,row){
    const approved=(window.MaruCaseApprovals||{}), manual=(window.MaruBlogCaseOverrides||{});
    const hasConfirmedPhoto=Object.entries(approved).some(([key,v])=>(key===post||key.startsWith(post+'/'))&&v?.products?.some(p=>p.usePhoto===true||p.photo))||
      manual[post]?.products?.some(p=>p.usePhoto===true||p.photo);
    // Do not replace a confirmed product photo with a post-level generic cover.
    if(hasConfirmedPhoto)return {photo:'',hidden:false,allowOriginal:true};
    const m=overrides[post];
    if(m?.hidden===true)return {photo:'',hidden:true};
    if(safe(m?.photo))return {photo:m.photo,hidden:false};
    const a=candidates[post];
    const photo=safe(a?.selected);
    return {photo:photo&&Array.isArray(a?.photos)&&a.photos.includes(photo)?photo:'',hidden:false};
  }
  return {safe,resolve};
})();
