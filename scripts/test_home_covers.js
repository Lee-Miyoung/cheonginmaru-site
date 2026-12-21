/* Homepage-only covers: verify live data safely even after administrators edit or hide covers. */
const fs=require('fs'),vm=require('vm'),assert=require('assert/strict'),path=require('path');
const root=path.resolve(__dirname,'..'), read=p=>fs.readFileSync(path.join(root,p),'utf8');
const window={},context=vm.createContext({window,URL,location:{href:'https://cheonginmaru.com/'},console});
for(const f of ['products','cases','case-overrides','tile-catalog','blog-archive','blog-feed','hardwood','blog-case-overrides','case-approvals','portfolio-sync','home-cover-candidates','home-cover-overrides','home-cover'])vm.runInContext(read('maru-color/'+f+'.js'),context);
const index=read('index.html'),fn=index.slice(index.indexOf('  function withBlogCases('),index.indexOf('  let portfolioItems = withBlogCases'));
vm.runInContext(fn,context);
const serial=x=>JSON.parse(JSON.stringify(x));
const rows=window.MaruPortfolio.blogRecords, candidates=window.MaruHomeCoverCandidates, overrides=window.MaruHomeCoverOverrides;
const cover=window.MaruHomeCover, postOf=x=>x.link.split('/').pop();
const sample=Object.keys(candidates).find(p=>rows[p])||Object.keys(rows)[0];
const existing=[{category:'기존',title:'기존 시트 사진',desc:'test',image:'portfolio_1.jpg',link:'https://blog.naver.com/chonginmaru/'+sample}];
const call=()=>serial(context.withBlogCases(existing));
const after=call();
window.MaruHomeCover=undefined;const before=call();window.MaruHomeCover=cover;
const ids=items=>items.map(x=>x.link);
const expected=before.filter(x=>x.image||!cover.resolve(postOf(x),rows[postOf(x)]).hidden);
assert.deepEqual(ids(after),ids(expected),'only explicitly hidden automatic cards may be omitted');
const escape=v=>String(v||'').replace(/[&<>"']/g,ch=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[ch]));
for(const original of expected){
 const newRow=after.find(x=>x.link===original.link);
 assert.equal(newRow.title,original.title);assert.equal(newRow.desc,original.desc);assert.equal(newRow.category,original.category);
 if(original.image){assert.deepEqual(newRow,original);continue;}
 const chosen=cover.resolve(postOf(original),rows[postOf(original)]).photo;
 assert.equal(newRow.blogPhoto,chosen?escape(chosen):original.blogPhoto);
 assert.equal(newRow.hasHomeCover,!!chosen);
 if(chosen){
  assert.equal(newRow.originalBlogPhoto,original.blogPhoto,'product lookup keeps the original photo key');
  const old=window.MaruCases.forCard(original.blogPhoto,original.link);
  const preserved=window.MaruCases.forCard(newRow.originalBlogPhoto,newRow.link);
  assert.deepEqual(serial(preserved||null),serial(old||null));
 }
}
for(const [post,a] of Object.entries(candidates)){
 assert.match(post,/^\d{8,16}$/);
 assert.ok(Array.isArray(a.photos)&&a.photos.every(p=>cover.safe(p)),'unsafe body candidate: '+post);
 if(a.selected)assert.ok(cover.safe(a.selected)&&a.photos.includes(a.selected),'selected cover must be valid body candidate: '+post);
}
assert.equal(cover.safe('https://postfiles.pstatic.net.evil.test/a.jpg'),'');
assert.equal(cover.safe('javascript:alert(1)'),'');
// Synthetic data tests do not depend on or mutate any live administrator entry.
const fixture='9999999999999999',one='https://postfiles.pstatic.net/test/one.jpg',two='https://postfiles.pstatic.net/test/two.jpg';
assert.ok(!rows[fixture]&&!candidates[fixture]&&!overrides[fixture]&&!window.MaruCaseApprovals[fixture]);
candidates[fixture]={selected:one,photos:[one,two]};
assert.equal(cover.resolve(fixture,{}).photo,one);
overrides[fixture]={photo:two,hidden:false};
assert.equal(cover.resolve(fixture,{}).photo,two);
overrides[fixture]={hidden:true};
assert.equal(cover.resolve(fixture,{}).hidden,true);
delete overrides[fixture];
window.MaruCaseApprovals[fixture]={products:[{id:'x',usePhoto:true}]};
assert.equal(cover.resolve(fixture,{}).photo,'');
delete window.MaruCaseApprovals[fixture];
delete candidates[fixture];
console.log('PASS: '+expected.length+' cards retained ('+(before.length-expected.length)+' explicitly hidden); '+after.filter(x=>x.hasHomeCover).length+' independent cover substitutions; original links and sheet/manual/approval priority verified.');
