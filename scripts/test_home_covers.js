/* Homepage-only covers: verify live data safely even after administrators edit or hide covers. */
const fs=require('fs'),vm=require('vm'),assert=require('assert/strict'),path=require('path');
const root=path.resolve(__dirname,'..'), read=p=>fs.readFileSync(path.join(root,p),'utf8');
const window={},context=vm.createContext({window,URL,location:{href:'https://cheonginmaru.com/'},console});
for(const f of ['products','cases','case-overrides','tile-catalog','blog-archive','blog-feed','hardwood','blog-case-overrides','case-approvals','portfolio-sync','home-cover-candidates','home-cover-overrides','home-cover'])vm.runInContext(read('maru-color/'+f+'.js'),context);
const index=read('index.html');
// Load the complete homepage case helper block, not only withBlogCases.
// Category helpers are part of the real renderer and must be tested unchanged.
const blockStart=index.indexOf('  function isOrvoCase(');
const blockEnd=index.indexOf('  let portfolioItems = withBlogCases');
assert.ok(blockStart>=0&&blockEnd>blockStart,'homepage case helper block not found');
const fn=index.slice(blockStart,blockEnd);
for(const name of ['isOrvoCase','isHansolUltraCase','blogCaseCategory','withBlogCases']){
 assert.ok(fn.includes('function '+name+'('),'missing homepage case helper: '+name);
}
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
 const resolved=cover.resolve(postOf(original),rows[postOf(original)]);
 const allowOriginal=resolved.allowOriginal===true||Object.prototype.hasOwnProperty.call(window.MaruBlogArchive,postOf(original));
 const display=chosen?escape(chosen):allowOriginal?original.originalBlogPhoto:'';
 assert.equal(newRow.blogPhoto,display);
 assert.equal(newRow.hasHomeCover,!!chosen);
 assert.equal(newRow.needsHomeCover,!display&&!allowOriginal);
 assert.equal(newRow.originalBlogPhoto,original.originalBlogPhoto,'product lookup keeps original photo even when pending');
 const old=window.MaruCases.forCard(original.originalBlogPhoto,original.link);
 const preserved=window.MaruCases.forCard(newRow.originalBlogPhoto,newRow.link);
 assert.deepEqual(serial(preserved||null),serial(old||null));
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
const raw='https://blogthumb.pstatic.net/test/banner.png';
const fixtureLink='https://blog.naver.com/chonginmaru/'+fixture;
rows[fixture]={category:'마루 시공',title:'신규 시공글',photo:raw,product:'42602'};
const fixtureCard=()=>call().find(x=>x.link===fixtureLink);
assert.equal(fixtureCard().blogPhoto,'','new RSS card never displays raw blog thumbnail');
assert.equal(fixtureCard().originalBlogPhoto,raw,'raw photo remains lookup key');
assert.equal(fixtureCard().needsHomeCover,true);
candidates[fixture]={selected:'',photos:[one,two],status:'review'};
assert.equal(fixtureCard().blogPhoto,'','unreviewed candidate is not a photo selection');
candidates[fixture]={selected:one,photos:[one,two]};
assert.equal(cover.resolve(fixture,{}).photo,one);
assert.equal(fixtureCard().blogPhoto,one);
assert.equal(fixtureCard().needsHomeCover,false);
overrides[fixture]={photo:two,hidden:false};
assert.equal(cover.resolve(fixture,{}).photo,two);
overrides[fixture]={hidden:true};
assert.equal(cover.resolve(fixture,{}).hidden,true);
delete overrides[fixture];
window.MaruCaseApprovals[fixture]={products:[{id:'x',usePhoto:true}]};
assert.equal(cover.resolve(fixture,{}).photo,'');
assert.equal(fixtureCard().blogPhoto,raw,'explicit administrator photo priority retained');
delete window.MaruCaseApprovals[fixture];
delete candidates[fixture];
delete rows[fixture];
// An unavailable selected cover must never reload the raw thumbnail.
const handler=index.slice(index.indexOf('  window.onPortfolioThumbError = function'),index.indexOf('  function goToPortfolioPage'));
vm.runInContext(handler,context);
const label={hidden:true,textContent:''},thumb={style:{},querySelector:()=>label};
let retried=false;
const img={classList:{contains:()=>true},style:{},closest:()=>thumb,set src(v){retried=true;}};
window.onPortfolioThumbError(img,'#fff');
assert.equal(retried,false);assert.equal(img.style.display,'none');assert.equal(label.hidden,false);
// Make sure the lookup key is emitted even for placeholder-only cards.
assert.ok(index.includes('Object.prototype.hasOwnProperty.call(i,"originalBlogPhoto")'));
assert.ok(index.includes('i.needsHomeCover||i.hasHomeCover'));
console.log('PASS: '+expected.length+' cards retained ('+(before.length-expected.length)+' explicitly hidden); '+after.filter(x=>x.hasHomeCover).length+' independent cover substitutions; original links and sheet/manual/approval priority verified.');
