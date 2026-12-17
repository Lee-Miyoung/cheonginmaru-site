/* Tests the private-token publishing workflow with mocked GitHub only. No real credentials or network. */
const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict'),path=require('node:path');
const original={'223550375702/portfolio_086.jpg':{title:'기존 연결',products:[{id:'old',size:'100 × 100 × 7 mm',note:'keep'}]}};
const added={'223550375702/portfolio_086.jpg':{title:'다른 제목',products:[{id:'new',size:'305 × 610 × 6 mm',productName:'TEST',source:'TEST',usePhoto:false}]},'222798228271':{title:'새 연결',products:[{id:'new2',size:''}]}};
const store=new Map([['maru-case-approval-draft-v1',JSON.stringify(added)]]);
const elements=new Map();function get(id){if(!elements.has(id))elements.set(id,{textContent:'',value:'',append(){},replaceChildren(){},hidden:true});return elements.get(id)}
const doc={getElementById:get,createElement(){return {textContent:''}}};
let remote=JSON.parse(JSON.stringify(original)),sha='a'.repeat(40),puts=0;
const mock=async(url,opts)=>{
 assert.ok(url.startsWith('https://api.github.com/repos/Lee-Miyoung/cheonginmaru-site/contents/maru-color/case-approvals.js'));
 if(opts.method==='PUT'){
  puts++;assert.equal(opts.headers.Authorization,'Bearer github_pat_TEST_ONLY');const b=JSON.parse(opts.body);
  assert.equal(b.sha,sha);const str=Buffer.from(b.content,'base64').toString('utf8');
  remote=JSON.parse(str.match(/window\.MaruCaseApprovals = ([\s\S]*);/)[1]);sha='b'.repeat(40);
  assert.deepEqual(remote['223550375702/portfolio_086.jpg'].products[0],original['223550375702/portfolio_086.jpg'].products[0]);
  return {ok:true,json:async()=>({commit:{sha}})};
 }
 return {ok:true,json:async()=>({encoding:'base64',sha,content:Buffer.from('window.MaruCaseApprovals = '+JSON.stringify(remote)+';').toString('base64')})};
};
const context=vm.createContext({document:doc,localStorage:{getItem:k=>store.get(k)||null,setItem:(k,v)=>store.set(k,v)},fetch:mock,atob,btoa,TextEncoder,TextDecoder,navigator:{clipboard:{writeText:async()=>{}}}});
vm.runInContext(fs.readFileSync(path.join(__dirname,'../maru-color/case-approval-publish.js'),'utf8'),context);
(async()=>{
 get('publishToken').value='github_pat_TEST_ONLY';await get('publishCommit').onclick();assert.equal(puts,1);
 assert.equal(get('publishToken').value,'');assert.equal(JSON.parse(store.get('maru-case-approval-draft-v1'))['222798228271'],undefined);
 assert.ok(JSON.parse(store.get('maru-case-approval-receipts-v1'))['222798228271'].includes('new2'));
 assert.ok(get('publishStatus').textContent.includes('GitHub 저장 완료'));
 assert.equal(remote['223550375702/portfolio_086.jpg'].products.length,2);
 assert.equal(JSON.stringify([...store]).includes('github_pat_TEST_ONLY'),false);
 console.log('PASS: fetch latest, merge without overwriting, version-checked commit, verify saved, clear draft, no saved token');
})().catch(e=>{console.error(e);process.exitCode=1;});
