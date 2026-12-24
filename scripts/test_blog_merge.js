/* Run: node scripts/test_blog_merge.js */
const assert=require('node:assert/strict'), fs=require('node:fs'), vm=require('node:vm'), path=require('node:path');
const root=path.join(__dirname,'../maru-color');
const context=vm.createContext({window:{},URL,console});
for(const file of ['products','tile-catalog','cases','case-overrides','blog-archive','blog-feed']){
 vm.runInContext(fs.readFileSync(path.join(root,file+'.js'),'utf8'),context,{filename:file+'.js'});
}
const w=context.window;
const [a,b]=vm.runInContext('inventory.slice(0,2).map(p=>String(p.id))',context);
const baseArchive=structuredClone(w.MaruBlogArchive);
const baseFeed=structuredClone(w.MaruBlogFeed);
const keys=Array.from({length:7},(_,i)=>String(999999990000+i));
const [changed, conflict, unlinked, rssOnly, excluded, hold, verified]=keys;
Object.assign(w.MaruBlogArchive,{
 [changed]:{title:'이전 제목',product:a,photo:'https://blogthumb.pstatic.net/photo.jpg',size:'165 × 1200 × 7.5 mm',category:'마루 시공',sourceCategory:'이전 블로그 분류'},
 [conflict]:{title:'기존 글',product:a,siteTitle:'기존 현장'},
 [unlinked]:{title:'동일 제목',photo:'https://blogthumb.pstatic.net/photo.jpg'},
 [excluded]:{title:'수동 제외 글',product:a},
 [hold]:{title:'본문 보류',bodyReviewStatus:'검토 필요 · 규격 불일치',bodyChecked:true},
 [verified]:{title:'본문 확인',product:a,bodyReviewStatus:'본문 확인 · 제품 연결',bodyChecked:true}
});
Object.assign(w.MaruBlogFeed,{
 [changed]:{title:'수정된 제목',reason:'확인 필요',sourceCategory:'중·광폭 140-165mm'},
 [conflict]:{title:'다른 제품으로 매칭',product:b,siteTitle:'새 현장'},
 [unlinked]:{title:'동일 제목',product:b},
 [rssOnly]:{title:'신규 글',product:a},
 [excluded]:{title:'수동 제외 글 수정',product:a},
 [hold]:{title:'본문 보류',product:b},
 [verified]:{title:'본문 확인',reason:'RSS 확인 필요'}
});
w.MaruCaseOverrides[excluded]={exclude:true};
vm.runInContext(fs.readFileSync(path.join(root,'portfolio-sync.js'),'utf8'),context,{filename:'portfolio-sync.js'});
const p=w.MaruPortfolio, r=p.blogRecords;
assert.equal(r[changed].product,a);
assert.equal(r[changed].title,'수정된 제목');
assert.equal(r[changed].sourceCategory,'중·광폭 140-165mm');
assert.equal(r[changed].category,'마루 시공');
assert.equal(r[changed].photo,'https://blogthumb.pstatic.net/photo.jpg');
assert.equal(r[changed].size,'165 × 1200 × 7.5 mm');
assert.ok(r[changed].reviewReason);
assert.equal(r[conflict].product,a);
assert.equal(r[conflict].candidateProduct,b);
assert.equal(r[conflict].siteTitle,'기존 현장');
assert.equal(r[unlinked].product,b);
assert.equal(r[rssOnly].product,a);
assert.equal(r[hold].product,undefined);
assert.equal(r[hold].candidateProduct,b);
assert.equal(r[verified].product,a);
assert.equal(r[verified].reviewReason,undefined);
assert.ok(!p.blogCases(a,[]).some(c=>c.post===excluded));
assert.equal(p.blogCases(a,[]).filter(c=>c.post===changed).length,1);
assert.equal(p.blogCases(a,[{post:changed}]).filter(c=>c.post===changed).length,0);
assert.equal(w.MaruBlogArchive[changed].title,'이전 제목');
for(const post of new Set([...Object.keys(baseArchive),...Object.keys(baseFeed)])){
 assert.ok(r[post],`missing post ${post}`);
 const previous=baseArchive[post]?.product||baseFeed[post]?.product;
 // The existing documented size migration may resolve an old synthetic tile ID to a catalog ID.
 if(previous&&!String(previous).startsWith('t-'))assert.equal(String(r[post].product),String(previous),`changed product ${post}`);
}
console.log('PASS: merge, review, deduplication, exclusion and all existing blog records');
