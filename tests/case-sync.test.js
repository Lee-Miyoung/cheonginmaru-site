const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const path=require('node:path');
const I=require('../maru-color/case-identity');
const {syncCases}=require('../scripts/sync-cases');
const read=p=>fs.readFileSync(path.join(__dirname,'..',p),'utf8');
const base=vm.createContext({window:{},URL});
vm.runInContext(read('tests/fixtures/case-registry-20261215.js'),base);
const registry=JSON.parse(JSON.stringify(base.window.MaruCaseRegistry));
const catalog=JSON.parse(read('tests/fixtures/catalog-20261215.json'));
const row=(fields={})=>({caseId:'test-case-01',category:'우드형 강마루(합판)/광폭',title:'[가상] 송도 테스트 시공',desc:"노바마루_플로- '멜로우오크' 시공현장입니다. (규격:190*1900*7.5T)",image:'test-only.jpg',link:'https://blog.naver.com/chonginmaru/999999999001',brand:'노바',series:'플로',model:'멜로우오크',spec:'190×1900×7.5',...fields});
const previous=()=>JSON.parse(JSON.stringify(registry));
const browser=r=>{const ctx=vm.createContext({window:{MaruCaseRegistry:r,MaruCaseIdentity:I},URL});vm.runInContext(read('maru-color/cases.js'),ctx);return ctx.window.MaruCases;};

test('기존 61건/29패턴/66개 사진 연결, 원본 정보 그대로',()=>{
  const r=previous(),api=browser(r);
  assert.equal(r.projects.length,61);assert.equal(Object.keys(r.patterns).length,29);
  assert.equal(r.projects.flatMap(s=>s.anchors).length,66);
  for(const s of r.projects){for(const a of s.anchors){assert.equal(api.forCard(a.image,'https://blog.naver.com/chonginmaru/'+a.post).caseId,s.caseId);assert.ok(a.sourceDescription); const [category,title]=JSON.parse(a.key);assert.equal(api.forItem({category,title,desc:a.sourceDescription})?.caseId,s.caseId);}
    for(const id of s.ids)assert.ok(api.forProduct(id).some(x=>x.caseId===s.caseId));}
  assert.ok(r.projects.find(s=>s.caseId==='legacy-018').size.includes('현장 폭 미확인'));
  const result=syncCases(previous(),[],catalog);assert.deepEqual(result.registry,registry);
});
test('정확히 일치하는 등록 한 건으로 두 방향 링크',()=>{
  const r=row(),{registry:out,reviews}=syncCases(previous(),[r],catalog);
  assert.equal(reviews.length,0);assert.equal(out.projects.length,62);
  const a=browser(out),site=a.forItem(r);assert.equal(site.caseId,'test-case-01');
  assert.ok(a.forProduct(1144).includes(site));
  assert.equal(a.comparisonHref(site,1144),'/maru-color/?width=190&product=1144&from=test-case-01&case=test-case-01');
  assert.equal(a.portfolioHref(site),'/?portfolioCase=test-case-01#portfolio');
  assert.equal(site.identity.spec,'190×1900×7.5');
  assert.deepEqual(JSON.parse(JSON.stringify(out.projects.slice(0,61))),registry.projects);
});
test('기존 설명 양식만으로 정확히 일치할 때 자동 연결',()=>{
  const r=row({caseId:'',brand:'',series:'',model:'',spec:''});
  const x=syncCases(previous(),[r],catalog);assert.equal(x.registry.projects.length,62);assert.equal(x.reviews.length,0);
  const a=browser(x.registry);assert.ok(a.forItem(r));assert.equal(a.forItem(r).ids[0],1144);
});
test('구형 플로 1600 / 폭 누락 / 잘못된 제조사 → 검수, 기존 정보 유지',()=>{
  for(const r of [row({spec:'190×1600×7.5'}),row({spec:'1900×7.5'}),row({brand:'구정'}),row({series:'트라베'})]){
    const x=syncCases(previous(),[r],catalog);assert.equal(x.registry.projects.length,61);assert.equal(x.reviews.length,1);
  }
  assert.ok(registry.projects.filter(s=>s.ids.includes(1145)).every(s=>s.size.includes('1,600mm')));
});
test('동일 본오크 다른 제품은 관리자 검수; 정확 일치 승인만 연결',()=>{
  const r=row({brand:'구정',series:'블론테',model:'본오크',spec:'230×2420×8.7',desc:'가상 시공 (규격:230*2420*8.7T)'});
  const x=syncCases(previous(),[r],catalog);assert.match(x.reviews[0].reason,/동일 이름/);assert.equal(x.registry.projects.length,61);
  assert.equal(syncCases(previous(),[r],catalog,{'test-case-01':2124}).registry.projects.length,61);
  assert.equal(syncCases(previous(),[r],catalog,{'test-case-01':2127}).registry.projects.at(-1).ids[0],2127);
});
test('사진과 블로그 글번호 동시 변경에도 동일 기존 김제 사례 유지',()=>{
  const old=registry.projects.find(s=>s.ids.includes(1144)),a=old.anchors[0];
  const [category,title]=JSON.parse(a.key);
  const r={...row(),caseId:old.caseId,brand:'',series:'',model:'',spec:'',category,title,desc:a.sourceDescription,image:'renamed-test.jpg',link:'https://blog.naver.com/chonginmaru/999999999002'};
  const x=syncCases(previous(),[r],catalog);assert.equal(x.reviews.length,0);assert.equal(x.registry.projects.length,61);
  const b=browser(x.registry),site=b.forItem(r);assert.equal(site.caseId,old.caseId);assert.equal(site.image,'renamed-test.jpg');
  assert.equal(site.post,'999999999002');assert.equal(site.size,old.size);assert.ok(b.matchesReference(site,old.post));
});
test('신규 사례의 제품 규격 변경 및 단종 뒤 시공 정보 유지',()=>{
  const r=row(),out=syncCases(previous(),[r],catalog).registry;
  const changed=catalog.map(p=>p.id===1144?{...p,spec:'190×2000×7.5'}:p);
  const x=syncCases(out,[r],changed);const site=x.registry.projects.at(-1);assert.equal(site.installedSpec,'190×1900×7.5');assert.match(site.catalogNote,/2000/);
  const discontinued=syncCases(out,[r],catalog.filter(p=>p.id!==1144));
  assert.equal(discontinued.registry.projects.at(-1).installedSpec,'190×1900×7.5');
  assert.equal(browser(discontinued.registry).forProduct(1144).length,0);
  assert.equal(browser(discontinued.registry).comparisonHref(discontinued.registry.projects.at(-1),1144),'');
});
test('중복 ID와 동일 사례 중복 자동 연결 차단',()=>{
  assert.equal(syncCases(previous(),[row(),row({title:'다른 현장'})],catalog).registry.projects.length,61);
  assert.equal(syncCases(previous(),[row(),row({caseId:'test-case-02'})],catalog).registry.projects.length,61);
});
test('동일 미디어 다른 제품, 미확인 사진, 다른 블로그는 차단',()=>{
  const old=registry.projects[0];
  for(const r of [row({image:old.image,link:'https://blog.naver.com/chonginmaru/'+old.post}),row({image:'../test.jpg'}),row({link:'https://blog.naver.com/other/123'})]){
    const x=syncCases(previous(),[r],catalog);assert.equal(x.reviews.length,1);assert.equal(x.registry.projects.length,61);
  }
});
test('재실행 중복 없음; 등록 직후 스냅숏 보존',()=>{
  const r=row();const out=syncCases(previous(),[r],catalog).registry;
  const x=syncCases(out,[r],catalog);assert.equal(x.reviews.length,0);assert.deepEqual(x.registry,out);
  const altered=syncCases(out,[row({spec:'190×1600×7.5'})],catalog);assert.equal(altered.reviews.length,1);
  assert.equal(altered.registry.projects.at(-1).installedSpec,'190×1900×7.5');
});

test('실제 사진 파일 부재 및 제품 설명 상충을 검수 대상으로 분류',()=>{
  const missing=syncCases(previous(),[row()],catalog,{},()=>false);
  assert.equal(missing.registry.projects.length,61);assert.match(missing.reviews[0].reason,/사진/);
  const contradictory=syncCases(previous(),[row({spec:'190×1600×7.5'})],catalog);
  assert.equal(contradictory.registry.projects.length,61);assert.match(contradictory.reviews[0].reason,/설명과/);
});
