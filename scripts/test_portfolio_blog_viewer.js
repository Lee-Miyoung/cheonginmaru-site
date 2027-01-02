/* Regression: actual homepage lightbox handler opens only our own Naver post,
   and closing the reader never closes or rerenders the underlying case view. */
const fs=require('fs'),vm=require('vm'),assert=require('assert/strict'),path=require('path');
const html=fs.readFileSync(path.join(__dirname,'..','index.html'),'utf8');
const start=html.indexOf('  (function initPortfolioLightbox(){');
const end=html.indexOf('  // ---------- FAQ',start);
assert.ok(start>=0&&end>start);
const parser=html.split('\n').find(s=>s.includes('const casePostId=value=>'));
assert.ok(parser);
class Element {
 constructor(){this.handlers={};this.style={};this.attrs={};this.open=false;this.focused=0;this.classes=new Set();this.classList={contains:c=>this.classes.has(c),add:c=>this.classes.add(c),remove:c=>this.classes.delete(c)};this.href='';}
 addEventListener(type,fn){(this.handlers[type]??=[]).push(fn);}
 emit(type,event={}){for(const cb of this.handlers[type]||[])cb(event);}
 showModal(){this.open=true;}
 close(){this.open=false;this.emit('close');}
 removeAttribute(k){delete this[k];}
 focus(o){this.focused++;assert.equal(o.preventScroll,true);}
}
const ids=['lightboxOverlay','lightboxImg','lightboxTitle','lightboxDesc','lightboxSpec','lightboxLink','lightboxClose','portfolioGrid','portfolioBlogViewer','portfolioBlogFrame','portfolioBlogBack','portfolioBlogExternal'];
const els=Object.fromEntries(ids.map(x=>[x,new Element()]));
const doc=new Element();doc.body={style:{overflow:'hidden'}};doc.getElementById=id=>els[id];
const ctx=vm.createContext({document:doc,URL,location:{href:'https://cheonginmaru.com/#portfolio'}});
vm.runInContext(parser+'\n'+html.slice(start,end),ctx);
const a=els.lightboxLink,viewer=els.portfolioBlogViewer,frame=els.portfolioBlogFrame,back=els.portfolioBlogBack,external=els.portfolioBlogExternal,overlay=els.lightboxOverlay;
overlay.classList.add('open');
function click(overrides={}){const e={button:0,defaultPrevented:false,preventDefault(){this.defaultPrevented=true},...overrides};a.emit('click',e);return e.defaultPrevented;}
a.href='https://blog.naver.com/chonginmaru/224178557119';
assert.equal(click({ctrlKey:true}),false);assert.equal(viewer.open,false);
assert.equal(click(),true);assert.equal(viewer.open,true);
assert.equal(frame.src,'https://m.blog.naver.com/chonginmaru/224178557119');assert.equal(external.href,a.href);assert.ok(back.focused);
doc.emit('keydown',{key:'Escape'});assert.ok(overlay.classList.contains('open'));
back.emit('click');assert.equal(viewer.open,false);assert.equal(frame.src,undefined);
assert.ok(overlay.classList.contains('open'));assert.equal(doc.body.style.overflow,'hidden');assert.ok(a.focused);
a.href='https://m.blog.naver.com/PostView.naver?blogId=chonginmaru&logNo=224174095329';
assert.equal(click(),true);assert.equal(frame.src,'https://m.blog.naver.com/chonginmaru/224174095329');viewer.close();
for(const url of ['https://blog.naver.com/other/224178557119','https://blog.naver.com.evil.test/chonginmaru/224178557119','https://example.com/','https://blog.naver.com/chonginmaru/']){
 a.href=url;assert.equal(click(),false);assert.equal(viewer.open,false);
}
a.href='https://blog.naver.com/chonginmaru/224178557119';viewer.showModal=undefined;assert.equal(click(),false);
assert.match(html,/<dialog id="portfolioBlogViewer"/);
assert.match(html,/<a id="portfolioBlogExternal"[^>]*target="_blank"[^>]*rel="noopener noreferrer"/);
assert.match(html,/<iframe id="portfolioBlogFrame"[^>]*sandbox="[^"]*"/);
console.log('PASS: original Naver link, correct post, exact lightbox state, back and fallback preserved.');
