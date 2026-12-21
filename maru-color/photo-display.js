'use strict';
window.MaruPhotoDisplay=(()=>{
 const sourceFor=p=>window.MaruProductPhotoSources?.[String(p.id)];
 const cache=(src,kind='card')=>window.MaruPhotoCache?.[src]?.[kind];
 const caseIndex=p=>{const i=(p.cases||[]).findIndex(c=>typeof c.src==='string'&&c.src.trim());return Math.max(0,i);};
 const product=(p,kind='card')=>{
  const local=sourceFor(p),src=p.image;
  return {sources:[local?.src,cache(src,kind),src],note:local?.label||'',source:local?.source};
 };
 const imageSources=(src,kind='card')=>[cache(src,kind),src];
 // Never assign an empty src, never replace another product or a link-only case with a different photo.
 function load(img,sources,message='사진을 불러올 수 없습니다. 원문을 확인해 주세요.'){
  const paths=[...new Set(sources.filter(src=>typeof src==='string'&&src.trim()))];
  const old=img.nextElementSibling;
  if(old?.classList.contains('photoMissing'))old.remove();
  img.referrerPolicy='no-referrer';img.hidden=false;
  let index=0;
  const next=()=>{
   if(index<paths.length){img.src=paths[index++];return;}
   img.onerror=null;img.onload=null;img.removeAttribute('src');img.hidden=true;
   if(!img.parentNode)return;
   const placeholder=document.createElement('span');placeholder.className='photoMissing';placeholder.textContent=message;
   img.after(placeholder);
  };
  img.onerror=next;
  next();
 }
 return {sourceFor,caseIndex,product,imageSources,load};
})();
