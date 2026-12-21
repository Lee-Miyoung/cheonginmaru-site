/* Home-cover tests: preserve all cards, source IDs and confirmed/manual overrides. */
const fs=require('fs'),vm=require('vm'),assert=require('assert/strict'),path=require('path');
const root=path.resolve(__dirname,'..'), read=p=>fs.readFileSync(path.join(root,p),'utf8');
const window={},context=vm.createContext({window,URL,location:{href:'https://cheonginmaru.com/'},console});
for(const f of ['products','cases','case-overrides','tile-catalog','blog-archive','blog-feed','hardwood','blog-case-overrides','case-approvals','portfolio-sync','home-cover-candidates','home-cover-overrides','home-cover'])vm.runInContext(read('maru-color/'+f+'.js'),context);
const index=read('index.html'),fn=index.slice(index.indexOf('  function withBlogCases('),index.indexOf('  let portfolioItems = withBlogCases'));
vm.runInContext(fn,context);
const serial=x=>JSON.parse(JSON.stringify(x));
const row=window.MaruPortfolio.blogRecords, candidates=window.MaruHomeCoverCandidates;
const existing=[{category:'기존',title:'기존 시트 사진',desc:'test',image:'portfolio_1.jpg',link:'https://blog.naver.com/chonginmaru/224511181270'}];
const call=()=>serial(context.withBlogCases(existing));
const after=call(), cover=window.MaruHomeCover;
window.MaruHomeCover=undefined;const before=call();window.MaruHomeCover=cover;
const ids=items=>items.map(x=>x.link);
assert.deepEqual(ids(after),ids(before));
for(const original of before){
 const newRow=after.find(x=>x.link===original.link);
 assert.equal(newRow.title,original.title);assert.equal(newRow.desc,original.desc);assert.equal(newRow.category,original.category);
 if(original.image)assert.deepEqual(newRow,original);
 if(newRow.hasHomeCover){
  assert.equal(newRow.originalBlogPhoto,original.blogPhoto);
  assert.equal(newRow.blogPhoto,candidates[newRow.link.split('/').pop()].selected.replace(/&/g,'&amp;'));
  const old=window.MaruCases.forCard(original.blogPhoto,original.link);
  const preserved=window.MaruCases.forCard(newRow.originalBlogPhoto,newRow.link);
  assert.deepEqual(serial(preserved||null),serial(old||null));
 }
}
const post='224525027015',a=candidates[post];
assert.ok(cover.resolve(post,row[post]).photo===a.selected);
assert.equal(cover.safe('https://postfiles.pstatic.net.evil.test/a.jpg'),'');
assert.equal(cover.safe('javascript:alert(1)'),'');
window.MaruHomeCoverOverrides[post]={photo:a.photos[1],hidden:false};
assert.equal(cover.resolve(post,row[post]).photo,a.photos[1]);
window.MaruHomeCoverOverrides[post]={hidden:true};
assert.equal(cover.resolve(post,row[post]).hidden,true);
assert.ok(!call().some(x=>x.link.endsWith(post)));
delete window.MaruHomeCoverOverrides[post];
window.MaruCaseApprovals[post]={products:[{id:'x',usePhoto:true}]};
assert.equal(cover.resolve(post,row[post]).photo,'');
delete window.MaruCaseApprovals[post];
console.log('PASS: '+before.length+' cards retained; '+after.filter(x=>x.hasHomeCover).length+' cover substitutions with original source preserved; sheet, override, approval, hidden and URL safety verified.');
