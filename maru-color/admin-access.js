/* Public Pages UI gate; remote publish operations still require GitHub repository write authorization. No password/token is copied or stored here. */
(()=>{
'use strict';
const root=document.documentElement,links=()=>document.querySelectorAll('[data-cm-admin-link]'),isAdminPage=root.hasAttribute('data-cm-admin-page');
const allowed='85cad96b9222d4148b2f0342a0e43d1346981aa7f7b3b1e590e56a548dee171e';
const ttl=7*24*60*60*1000;
let serial=0,unsubscribe;
function present(ok,message){
 for(const a of links())a.hidden=!ok;
 if(isAdminPage){
  root.toggleAttribute('data-cm-admin-locked',!ok);
  const status=document.getElementById('cmAdminStatus');if(status)status.textContent=message||'관리자 계정으로 로그인해 주세요.';
 }
}
async function allowedUser(user){
 if(!user||user.isAnonymous||!user.email)return false;
 const token=await user.getIdTokenResult();const email=String(token.claims.email||'').trim().toLowerCase();
 const authTime=Date.parse(token.authTime);
 if(!email||email!==user.email.trim().toLowerCase()||!Number.isFinite(authTime)||Date.now()-authTime>=ttl)return false;
 const hash=await crypto.subtle.digest('SHA-256',new TextEncoder().encode(email));
 return Array.from(new Uint8Array(hash),b=>b.toString(16).padStart(2,'0')).join('')===allowed;
}
const sdk=url=>new Promise((resolve,reject)=>{const tag=document.createElement('script');tag.src=url;tag.onload=resolve;tag.onerror=reject;document.head.append(tag);});
async function init(){
 try{
  if(!window.firebase?.initializeApp)await sdk('https://www.gstatic.com/firebasejs/10.13.0/firebase-app-compat.js');
  if(!window.firebase?.auth)await sdk('https://www.gstatic.com/firebasejs/10.13.0/firebase-auth-compat.js');
  if(!firebase.apps.length)firebase.initializeApp({
  apiKey: "AIzaSyCHdMgp2clJ0y3L1GR-WubpAYKEVYvLcLA",
  authDomain: "maru-quote-history.firebaseapp.com",
  databaseURL: "https://maru-quote-history-default-rtdb.firebaseio.com",
  projectId: "maru-quote-history",
  storageBucket: "maru-quote-history.firebasestorage.app",
  messagingSenderId: "936179721364",
  appId: "1:936179721364:web:cbf9e9bb6c71970d400081"
});
  const auth=firebase.auth();
  const verify=async user=>{const turn=++serial;present(false,'관리자 로그인 확인 중…');try{const ok=await allowedUser(user);if(turn===serial)present(ok,user?'홈페이지 관리자 계정만 접근할 수 있습니다.':'기존 견적 시스템에서 관리자 계정으로 로그인해 주세요.');}catch{if(turn===serial)present(false,'로그인 확인에 실패했습니다. 다시 확인해 주세요.');}};
  unsubscribe=auth.onIdTokenChanged(verify,()=>present(false,'로그인 확인에 실패했습니다.'));
  window.addEventListener('pageshow',e=>{if(e.persisted)verify(auth.currentUser);});
 }catch{present(false,'관리자 로그인 확인에 실패했습니다. 다시 시도해 주세요.');}
}
present(false,'관리자 로그인 확인 중…');
if(isAdminPage)init();else if(document.readyState==='complete')init();else window.addEventListener('load',init,{once:true});
})();
