/* Run: node scripts/test_blog_manual.js [live-cases.json] */
const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm'),path=require('node:path');
const root=path.join(__dirname,'../maru-color'),read=f=>fs.readFileSync(path.join(root,f+'.js'),'utf8');
const run=(manual,synthetic=false)=>{
 const c=vm.createContext({window:{},URL,console});
 for(const f of ['products','tile-catalog','cases','case-overrides','blog-archive','blog-feed','hardwood'])vm.runInContext(read(f),c);
 const w=c.window;if(manual)vm.runInContext(read('blog-case-overrides'),c);
 if(synthetic){
  const post='999999991234',excluded='999999991235',prior='999999991236';
  Object.assign(w.MaruBlogArchive,{[post]:{title:'수동 검토'},[excluded]:{title:'시공 제외'},[prior]:{title:'기존',product:'1187'}});
  Object.assign(w.MaruBlogFeed,{[post]:{title:'RSS 변경',product:'1187'}});
  w.MaruBlogCaseOverrides[post]={products:[{id:'1186'},{id:'1189'},{id:'unknown'}]};
  w.MaruBlogCaseOverrides[excluded]={products:[{id:'1186'}]};w.MaruCaseOverrides[excluded]={exclude:true};
  w.MaruBlogCaseOverrides[prior]={products:[{id:'1186'}]};
 }
 vm.runInContext(read('portfolio-sync'),c);
 const p=w.MaruPortfolio;if(process.argv[2])p.rebuild(JSON.parse(fs.readFileSync(process.argv[2])).map(p.fromSheet));
 return {p,w};
};
const before=run(false),after=run(true),{p,w}=after;
const pairs=({p,w})=>new Set(p.catalogProducts().flatMap(product=>p.blogCases(product.id,[]).map(site=>String(product.id)+'/'+site.post)));
const a=pairs(before),b=pairs(after);
for(const pair of a)assert.ok(b.has(pair),'lost '+pair);
for(const post of before.p.connectedBlogPosts())assert.ok(p.connectedBlogPosts().has(post),'lost post '+post);
let count=0, added=0;
for(const [post,entry] of Object.entries(w.MaruBlogCaseOverrides)){
 assert.ok(!before.p.connectedBlogPosts().has(post),'previously connected '+post);
 assert.ok(p.connectedBlogPosts().has(post));
 for(const item of entry.products){
  const cases=p.blogCases(item.id,[]).filter(s=>s.post===post);
  assert.equal(cases.length,1);assert.equal(cases[0].src,'');assert.equal(cases[0].manualBlog,true);assert.equal(cases[0].size,item.size);
  assert.equal(p.blogCases(item.id,[{post}]).filter(s=>s.post===post).length,0);added++;
 }
 count++;
}
const syn=run(true,true).p;assert.equal(syn.blogRecords['999999991234'].product,undefined);assert.equal(syn.manualProducts('999999991234').length,2);assert.equal(syn.manualProducts('999999991235').length,0);assert.equal(syn.manualProducts('999999991236').length,0);
const connected=p.connectedBlogPosts();
console.log(JSON.stringify({total:Object.keys(p.blogRecords).length,oldConnectedOrExcluded:before.p.connectedBlogPosts().size,newConnectedOrExcluded:p.connectedBlogPosts().size,remaining:Object.keys(p.blogRecords).length-p.connectedBlogPosts().size,additionalPosts:count,additionalPairs:added,oldBlogPairs:a.size,newBlogPairs:b.size,groups:Object.entries(Object.fromEntries([...new Set(Object.values(p.blogRecords).map(r=>r.bodyReviewStatus||'본문 미검토'))].map(k=>[k,Object.entries(p.blogRecords).filter(([post,r])=>!connected.has(post)&&(r.bodyReviewStatus||'본문 미검토')===k).length]))).filter(([,n])=>n)}));
