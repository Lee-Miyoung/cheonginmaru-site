'use strict';
// Checks the product source files without changing selections or administrator settings.
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const {createHash}=require('node:crypto');
const root=path.resolve(__dirname,'..'),dir=path.join(root,'maru-color');
const sharp=require('sharp');
const ctx=vm.createContext({window:{},URL,console});
for(const f of ['products','narrow','duo-catalog','tile-catalog','hardwood','tile-photo-cache','product-photo-sources','photo-display']){
 vm.runInContext(fs.readFileSync(path.join(dir,f+'.js'),'utf8'),ctx,{filename:f});
}
const w=ctx.window, inventory=vm.runInContext('inventory',ctx), rows=[], issues=[], remote=new Map(), local=new Map();
const clean=s=>typeof s==='string'&&s.trim();
function add(id,kind,sources){
 const valid=[...new Set(sources.filter(clean))];
 if(!valid.length){issues.push({id,kind,reason:'no registered photo'});return;}
 rows.push({id,kind,sources:valid});
 for(const s of valid){
  let url;try{url=new URL(s,'https://cheonginmaru.com/maru-color/');}catch{continue;}
  if(url.origin==='https://cheonginmaru.com'){
   const dest=path.resolve(root,'.'+decodeURIComponent(url.pathname));
   if(!dest.startsWith(root+path.sep))continue;
   if(!local.has(dest))local.set(dest,[]);
   local.get(dest).push({id,kind,url:s});
  }else if(url.protocol==='https:'){
   if(!remote.has(url.href))remote.set(url.href,[]);
   remote.get(url.href).push({id,kind});
  }
 }
}
for(const p of inventory){
 add(String(p.id),'wood pattern',[p.pattern,p.room]);
}
for(const p of [...w.MaruTileCatalog,...w.MaruHardwood]){
 add(String(p.id),'catalog photo',w.MaruPhotoDisplay.product(p).sources);
}
async function run(){
 let missing=0;
 for(const [dest,refs] of local){
  try {
   const st=fs.statSync(dest);if(!st.isFile()||!st.size)throw new Error('Missing or empty file');
   // Decode metadata for every registered local product image; no network.
   await sharp(dest,{limitInputPixels:65000000}).metadata();
  }catch(e){missing++;issues.push({reason:'local image missing or unreadable',references:refs,file:path.relative(root,dest)});}
 }
 // Bound external requests. Rotate deterministic groups each day; never label unsampled URLs verified.
 const urls=[...remote.keys()].sort(), day=Math.floor(Date.now()/86400000), limit=20;
 const selected=urls.length?Array.from({length:Math.min(limit,urls.length)},(_,i)=>urls[(day*limit+i)%urls.length]):[];
 // Only known public HTTP(S) image URLs from the registered product data. No arbitrary crawling.
 let externalOK=0;
 for(let i=0;i<selected.length;i+=3){
  await Promise.all(selected.slice(i,i+3).map(async url=>{
   try{
    const r=await fetch(url,{signal:AbortSignal.timeout(18000),redirect:'follow',headers:{accept:'image/*'}});
    if(!r.ok)throw new Error('HTTP '+r.status);
    let size=0;const chunks=[];
    for await(const chunk of r.body){size+=chunk.length;if(size>24000000)throw new Error('image too large');chunks.push(chunk);}
    const meta=await sharp(Buffer.concat(chunks),{limitInputPixels:65000000}).metadata();
    if(!meta.width||!meta.height)throw new Error('image decode failed');
    externalOK++;
   }catch(e){issues.push({reason:'remote image unverified (may have local fallback)',url,references:remote.get(url),detail:String(e.message)});}
  }));
 }
 const report={productsChecked:rows.length,localImages:local.size,localUnreadable:missing,externalRegistered:remote.size,externalSampled:selected.length,externalOK,issues};
 fs.writeFileSync(path.join(root,'photo-audit.json'),JSON.stringify(report,null,2)+'\n');
 console.log(JSON.stringify({...report,issues:issues.slice(0,20)},null,2));
 if(issues.length)process.exitCode=1;
}
run().catch(e=>{console.error(e);process.exitCode=1;});
