'use strict';
// This build fetches only public product-image URLs already in the checked-in catalog.
// It never accesses the portfolio spreadsheet or writes to any outside service.
const fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto'),vm=require('node:vm'),sharp=require('sharp');
const root=path.resolve(__dirname,'..'), folder=path.join(root,'maru-color','photo-cache'), manifest=path.join(root,'maru-color','tile-photo-cache.js');
fs.mkdirSync(folder,{recursive:true});
const ctx={window:{}};vm.runInNewContext(fs.readFileSync(path.join(root,'maru-color','tile-catalog.js'),'utf8'),ctx);
const allow=new Set(['dwe-on-greendongwha.s3.ap-northeast-2.amazonaws.com','www.hansolhomedeco.co.kr','www.hansolhomedeco.com','www.nova-design.co.kr','r2-kujung.kujungmaru.com','www.nestshop.co.kr','eagonmaru.kr','cdn.imweb.me','m2img.lxzin.com']);
const urls=[...new Set(ctx.window.MaruTileCatalog.map(p=>p.image).filter(Boolean))].filter(u=>{try{const x=new URL(u);return x.protocol==='https:'&&allow.has(x.hostname);}catch{return false;}});
const results={}, variants={preview:[180,75],card:[620,80],large:[1440,88]};
async function processImage(url){
 const key=crypto.createHash('sha256').update(url).digest('hex').slice(0,20), names=Object.fromEntries(Object.keys(variants).map(v=>[v,key+'-'+v+'.webp']));
 if(Object.values(names).every(n=>fs.existsSync(path.join(folder,n)))){results[url]=Object.fromEntries(Object.entries(names).map(([v,n])=>[v,'/maru-color/photo-cache/'+n]));return;}
 let buffer;
 try{
 const response=await fetch(url,{signal:AbortSignal.timeout(16000),redirect:'error',headers:{accept:'image/*'}});
 if(!response.ok)throw new Error('HTTP '+response.status);
 const size=Number(response.headers.get('content-length')||0);if(size>24000000)throw new Error('large image');
 const chunks=[];let total=0;for await(const c of response.body){total+=c.length;if(total>24000000)throw new Error('large image');chunks.push(c);}
 buffer=Buffer.concat(chunks);await sharp(buffer,{limitInputPixels:65000000}).metadata();
 for(const [v,[width,quality]] of Object.entries(variants)){
  const dest=path.join(folder,names[v]);if(!fs.existsSync(dest))await sharp(buffer,{limitInputPixels:65000000}).rotate().resize({width,height:width,fit:'inside',withoutEnlargement:true}).webp({quality}).toFile(dest);
 }
 results[url]=Object.fromEntries(Object.entries(names).map(([v,n])=>[v,'/maru-color/photo-cache/'+n]));
 }catch(e){console.log('Skipped:',new URL(url).hostname,key,e.message);}
}
async function main(){
 let index=0;await Promise.all(Array.from({length:8},async()=>{while(index<urls.length){const i=index++;await processImage(urls[i]);}}));
 const data=Object.fromEntries(Object.entries(results).sort(([a],[b])=>a.localeCompare(b)));
 const js='/* Generated from public product photos only. */\nwindow.MaruPhotoCache='+JSON.stringify(data)+';\n';
 fs.writeFileSync(manifest,js);console.log('Cached '+Object.keys(data).length+'/'+urls.length+' unique public photos.');
}
main().catch(e=>{console.error(e);process.exitCode=1;});
