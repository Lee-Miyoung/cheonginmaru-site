'use strict';
// Test offline source identity, local assets, and missing-case policy.
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm'),crypto=require('node:crypto');
const dir=path.join(__dirname,'../maru-color'),context=vm.createContext({window:{},URL,console});
for(const file of ['tile-catalog','tile-photo-cache','product-photo-sources','photo-display'])vm.runInContext(fs.readFileSync(path.join(dir,file+'.js'),'utf8'),context);
const w=context.window,products=w.MaruTileCatalog,photos=w.MaruPhotoDisplay,sources=w.MaruProductPhotoSources;
for(const [id,source] of Object.entries(sources)){
 assert.ok(products.some(p=>p.id===id),'unknown product '+id);
 const buffer=fs.readFileSync(path.join(dir,source.src));
 assert.equal(buffer[0],0xff);assert.equal(buffer[1],0xd8);
 assert.equal(crypto.createHash('sha256').update(buffer).digest('hex'),source.sha256,id+' source hash');
 assert.ok(source.label&&source.source);
 if(source.source.startsWith('/catalogs/'))assert.ok(fs.existsSync(path.join(dir,'..',source.source.split('#')[0])),'source PDF exists');
}
for(const p of products.filter(p=>!p.image)){
 assert.ok(photos.product(p).sources[0],p.id+' missing a verified photo');
 assert.ok(sources[p.id].label);
}
const approved={post:'1',src:'',manualBlog:true},allowed={post:'2',src:'/images/portfolio/photo.jpg'};
assert.equal(photos.caseIndex({cases:[approved,allowed]}),1);
assert.equal(photos.caseIndex({cases:[approved]}),0);
assert.equal(approved.src,'');
assert.equal(photos.imageSources(approved.src).filter(Boolean).length,0);
// Simulate the browser's error callback: cached source -> original -> explicit no-photo message.
let nextSibling=null;
context.document={createElement:()=>({className:'',textContent:'',classList:{contains:c=>c==='photoMissing'},remove(){nextSibling=null;}})};
const img={parentNode:{},get nextElementSibling(){return nextSibling;},removeAttribute(k){delete this[k];},after(n){nextSibling=n;}};
photos.load(img,['','cached.webp','original.jpg']);
assert.equal(img.src,'cached.webp');assert.equal(img.referrerPolicy,'no-referrer');
img.onerror();assert.equal(img.src,'original.jpg');
img.onerror();assert.equal(img.src,undefined);assert.equal(img.hidden,true);assert.equal(nextSibling.className,'photoMissing');
photos.load(img,['local.jpg']);assert.equal(img.src,'local.jpg');assert.equal(img.hidden,false);assert.equal(nextSibling,null);
photos.load(img,[''],'원문 링크만 제공');assert.equal(img.src,undefined);assert.equal(nextSibling.textContent,'원문 링크만 제공');
console.log('PASS: '+Object.keys(sources).length+' verified manufacturer photo sources, all previously blank catalog entries, fallback behavior, approved link-only cases retained.');
