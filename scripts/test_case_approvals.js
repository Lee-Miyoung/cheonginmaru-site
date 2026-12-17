/* Run: node scripts/test_case_approvals.js [live-cases.json] */
const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict'),path=require('node:path');
const root=path.join(__dirname,'../maru-color'),read=f=>fs.readFileSync(path.join(root,f+'.js'),'utf8');
const fixtures={
 '223550375702/portfolio_086.jpg':{title:'TEST ONLY',products:[{id:'c-네스트-돌마루spc-이플nfs03-310-620-6',size:'305 × 610 × 6 mm',usePhoto:false}]},
 '223790696336/portfolio_081.jpg':{title:'TEST ONLY',products:[{id:'c-네스트-돌마루spc-흰여울nfs02-310-620-6',size:'305 × 610 × 6 mm',usePhoto:true}]},
 '222798228271':{title:'TEST ONLY',products:[{id:'c-동화-진그란데-코지그레이-325-805-7',size:'325 × 800 × 7 mm'}]},
 '999999999999/portfolio_test.jpg':{title:'TEST ONLY',products:[{id:'unknown'}]}
};
function run(approved){
 const c=vm.createContext({window:{},URL,console});
 for(const f of ['products','tile-catalog','cases','case-overrides','blog-archive','blog-feed','hardwood','blog-case-overrides','case-approvals'])vm.runInContext(read(f),c);
 const w=c.window;if(approved)Object.assign(w.MaruCaseApprovals,fixtures);
 vm.runInContext(read('portfolio-sync'),c);const p=w.MaruPortfolio;
 if(process.argv[2])p.rebuild(JSON.parse(fs.readFileSync(process.argv[2])).map(p.fromSheet));
 return p;
}
const before=run(false),after=run(true);
const pairs=p=>new Set(p.catalogProducts().flatMap(x=>p.blogCases(x.id,[]).map(s=>String(x.id)+'/'+s.post)));
const a=pairs(before),b=pairs(after);
for(const v of a)assert.ok(b.has(v),'lost existing blog link '+v);
for(const v of before.connectedBlogPosts())assert.ok(after.connectedBlogPosts().has(v),'lost existing post '+v);
for(const [k,e] of Object.entries(fixtures)){
 const [post,image]=k.split('/'),item=e.products[0],id=item.id;
 if(id==='unknown'){assert.equal(after.approvedItems(k).length,0);continue;}
 assert.ok(after.approvedItems(k).some(x=>x.id===id));assert.ok(after.linkedProductIds(post).includes(id));
 assert.equal(after.blogCases(id,[]).filter(s=>s.post===post).length,1);
 if(image){
   const linked=after.lookup(image,'https://blog.naver.com/chonginmaru/'+post);
   assert.equal(linked?.tileId,id);
 }
}
assert.ok(after.linkedProductIds('223790696336').includes('c-네스트-미네랄마루-아크로-400-800-82'),'existing other material must remain');
const p=after,site=p.blogCases(fixtures['222798228271'].products[0].id,[]).find(s=>s.post==='222798228271');
assert.ok(site.manualBlog);assert.equal(site.src,'');assert.equal(site.size,'325 × 800 × 7 mm');
assert.deepEqual(Array.from(after.newestCases([{post:'222000000000'},{post:'224000000000'},{post:'221000000000',extraPost:'225000000000'}]),x=>x.post),['221000000000','224000000000','222000000000']);
for(const product of after.catalogProducts()){const cases=after.blogCases(product.id,[]);assert.ok(cases.every((c,i)=>!i||Number(cases[i-1].post)>=Number(c.post)),'case ordering '+product.id);}
console.log('PASS: additive approval, existing product/post pairs retained, specific photo mappings, unknown ID rejected');
