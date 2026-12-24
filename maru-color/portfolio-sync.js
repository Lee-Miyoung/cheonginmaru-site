/* 시공사례 공통 연결: 공개 시트와 공개 홈페이지의 기존 사례만 사용. */
window.MaruPortfolio=(()=>{
'use strict';
const sheet='https://docs.google.com/spreadsheets/d/1rt4nMI1JAhLFvk3WWz6IyvlnmUExlbgLj6yGK9Ta0MA';
const csv=sheet+'/gviz/tq?tqx=out:csv&sheet='+encodeURIComponent('시공사례');
const norm=v=>String(v||'').normalize('NFKC').toLowerCase().replace(/텍스처/g,'텍스쳐').replace(/[^가-힣a-z0-9]/g,'');
const decode=v=>String(v||'').replace(/&amp;/g,'&').replace(/&quot;/g,'"').replace(/&lt;/g,'<').replace(/&gt;/g,'>').trim();
const postOf=v=>{try{const u=new URL(decode(v));if(!['blog.naver.com','m.blog.naver.com'].includes(u.hostname)||u.protocol!=='https:')return '';return u.pathname.match(/^\/chonginmaru\/(\d+)\/?$/i)?.[1]||(u.searchParams.get('blogId')?.toLowerCase()==='chonginmaru'&&/^\d+$/.test(u.searchParams.get('logNo')||'')?u.searchParams.get('logNo'):'');}catch{return ''}};
const imageOf=v=>{const f=String(v||'').split('/').pop();return /^[\w.-]+\.(jpe?g|png|webp)$/i.test(f)&&!f.includes('..')?f:''};
function sizes(v){return [...String(v||'').replace(/,/g,'').matchAll(/(\d{2,4})\s*[x×*X]\s*(\d{2,4})\s*[x×*X]\s*(\d+(?:\.\d+)?)\s*(?:t|mm)?/gi)].map(m=>[+m[1],+m[2],+m[3]])}
const sizeText=s=>s.join(' × ')+' mm';
const wood=inventory.map(p=>{const [brand,series,w,l,,t=7.5]=lines[p.line];return {id:p.id,brand,series,name:p.name.replace(/^그랜드 /,'').replace(/ 165$/,'').replace(/1900$/,''),size:[w,p.length||l,t],band:w>=200?200:w>=190?190:165}});
const seriesAliases=s=>[norm(s),norm(s).replace(/(?:165|161|215)$/,'' )];
const tileDefs=[
 ['동화','진 그란데 스퀘어','진그란데스퀘어'],['동화','진 그란데','진그란데'],['동화','강스퀘어','강스퀘어'],
 ['구정','마뷸러스 젠','마뷸러스젠'],['구정','마뷸러스 리브','마뷸러스리브'],['구정','마뷸러스 뮤즈','마뷸러스뮤즈'],['구정','엘','엘'],
 ['한솔','SB스퀘어','sb스퀘어'],['한솔','SB스톤','sb스톤'],['네스트','미네랄마루','미네랄마루'],['마루온','루나스톤','루나스톤'],['노바','테라스 스퀘어','테라스스퀘어'],['노바','테라스','테라스'],['구정','마뷸러스 듀스','마뷸러스듀스'],['이건','Grin 스퀘어','그린스퀘어'],['이건','Grin 스퀘어','grin스퀘어'],['디엔메종','디앤스퀘어','디앤스퀘어'],['디엔메종','디앤스톤','디앤스톤'],['LX','에디톤','에디톤'],['네스트','돌마루 SPC','돌마루']
];
const overrides=window.MaruCaseOverrides||{};
const fallback=[{"category":"초광폭강마루","title":"강원 춘천 석사동 단독주택","desc":"구정마루 _블론테- ‘본오크’ 시공현장입니다. 규격:230*2420*8.7T","image":"portfolio_78.jpg","link":"https://blog.naver.com/chonginmaru/224469876596","model":"본오크"},{"category":"우드형 강마루(합판)/광폭","title":"전북 김제시 공덕면 제말리 단독주택","desc":"노바마루 _플로- ‘멜로우오크’ 시공현장입니다. 규격:190*1900*7.5T","image":"portfolio_77.jpg","link":"https://blog.naver.com/chonginmaru/224463770822","model":"멜로우오크"},{"category":"우드형 강마루(합판)","title":"인천 연수구 송도 웰카운티2단지 32평형","desc":"이건 _그린165_ 마일드오크 시공 현장입니다. 규격:165*1200*10.5T","image":"portfolio_76.jpg","link":"https://blog.naver.com/chonginmaru/224453923259","model":"마일드오크"},{"category":"미네랄마루(타일형)","title":"강원 양양 서면 모듈형 주택","desc":"네스트 - 타일형 미네랄마루 - 아크로 시공 현장입니다. 규격:405*810*8.2T","image":"portfolio_75.jpg","link":"https://blog.naver.com/chonginmaru/224448682390","model":"아크로"},{"category":"미네랄마루(타일형)","title":"서울 서초구 디에이치방배","desc":"네스트 - 타일형 미네랄마루 - 아크로 시공 현장입니다. 규격:405*810*8.2T","image":"portfolio_74.jpg","link":"https://blog.naver.com/chonginmaru/224446334137","model":"아크로"},{"category":"원목마루","title":"전남 화순군 동면 단독주택 2층","desc":"노바 _원목마루_STB_ 카밀로 를 시공한 현장입니다. 규격:150*1,200*9(단판1)T","image":"portfolio_73.jpg","link":"https://blog.naver.com/chonginmaru/224412202078","model":"카밀로"},{"category":"원목마루","title":"전남 화순군 동면 단독주택 1층","desc":"노바 _원목마루_ 아크로K _ 라델리온 를 시공한 현장입니다. 규격:190*1,900*15(단판3)T","image":"portfolio_72.jpg","link":"https://blog.naver.com/chonginmaru/224412202078","model":"라델리온"},{"category":"타일형 강마루(합판)","title":"경기 양평군 단월면 단독주택","desc":"마루온_루나스톤_ 모나코베이지 규격:597*597*7.5T","image":"portfolio_71.jpg","link":"https://blog.naver.com/chonginmaru/224407984310","model":"모나코베이지"},{"category":"우드형 강마루(합판)","title":"인천 검단 미래지향","desc":"노바 _ 블랙라벨_ 나잇포크 시공현장입니다. 규격:165*1200*7.5T","image":"portfolio_70.jpg","link":"https://blog.naver.com/chonginmaru/224400948210","model":"나잇포크"},{"category":"우드형 강마루(합판)","title":"충북 제천 단독주택","desc":"노바 _ 블랙라벨_ 뮤트브라운 시공현장입니다. 규격:165*1200*7.5T","image":"portfolio_69.jpg","link":"https://m.blog.naver.com/chonginmaru/224405271916","model":"뮤트브라운"},{"category":"원목마루","title":"서울 서초구 우면동 단독주택","desc":"수입원목마루 성원 ( Nass )_ 오크브러쉬 를 시공한 현장입니다. 규격:165*1200*12T(단판1.2)","image":"portfolio_68.jpg","link":"https://blog.naver.com/chonginmaru/224395807256","model":"오크브러쉬"},{"category":"우드형 강마루(합판)/광폭","title":"경기 고양시 일산동구 일산위시티자이","desc":"노바마루 _플로 ‘애프터눈오크’ 시공현장입니다. 규격:190*1600*7.5T","image":"portfolio_67.jpg","link":"https://blog.naver.com/chonginmaru/224391730490","model":"애프터눈오크"},{"category":"타일형 강마루(합판)","title":"청주 상당구 방서동 단독주택","desc":"합판 타일형 강마루 정사각 패턴 동화마루 _ 강스퀘어 브리즈펄 시공 완료 건입니다. 규격:597*597*9.5T","image":"portfolio_66.jpg","link":"https://blog.naver.com/chonginmaru/224394339737","model":"브리즈펄"},{"category":"우드형 강마루(합판)/광폭","title":"경기 고양시 일산 위시티 57평형","desc":"노바마루 플로 ‘애프터눈 오크’ 시공현장입니다. 규격:190*1600*7.5T","image":"portfolio_65.jpg","link":"https://blog.naver.com/chonginmaru/224391730490","model":"애프터눈 오크"},{"category":"타일형 강마루(보드)","title":"인천 영종구 운남동 단독주택","desc":"보드 타일(스톤)형 강마루 패턴의 동화 진그란데 스퀘어(정사각) 포틀랜드스틸 시공 완료 건입니다. 규격:805*805*7.5T","image":"portfolio_63.jpg","link":"https://blog.naver.com/chonginmaru/224387797426","model":"포틀랜드스틸"},{"category":"원목마루","title":"경기 시흥시 목감역 호반써밋 39평형","desc":"수입원목마루 성원 ( Nass ) 원목마루 CSN003 산들오크 규격:190*1900*12T(단판2)","image":"portfolio_64.jpg","link":"https://blog.naver.com/chonginmaru/224384150724","model":"산들오크"},{"category":"원목마루","title":"충남 아산시 둔포면 전원주택","desc":"수입원목마루 성원 (nass) 천연마루 CSGW954 애쉬브러쉬 규격:165*1200*10(단판0.6)","image":"portfolio_62.jpg","link":"https://blog.naver.com/chonginmaru/224378295424","model":"애쉬브러쉬"},{"category":"원목마루","title":"충남 아산 단독주택 80평형","desc":"구정 원목마루 노블레스 디 앤티크 헤링본오크 단독주택 시공현장입니다. 규격:90*600*10(단판3T)","image":"portfolio_61.jpg","link":"https://blog.naver.com/chonginmaru/224374442312","model":"헤링본오크"},{"category":"타일(스톤)형 마루 /에디톤","title":"인천 송도 더프라우 52평형","desc":"LX 에디톤 솔티애쉬 시공 현장입니다. 규격: 450*900*5T","image":"portfolio_59.jpg","link":"https://blog.naver.com/chonginmaru/224370159883","model":"솔티애쉬"},{"category":"우드형 강마루(합판)","title":"인천 연수구 송도 더샵그린스퀘어 38평형","desc":"동화 합판 베이스 강마루 강 텍스쳐 165 리네아내추럴 제품 시공 현장입니다. 규격:165*1205*7.5T","image":"portfolio_58.jpg","link":"https://blog.naver.com/chonginmaru/224362748135","model":"리네아내추럴"},{"category":"우드형 강마루(합판)","title":"경남 고성군 영오면 단독주택","desc":"동화 합판 베이스 강마루 강 텍스쳐 143 프렌치시에나 제품 시공 현장입니다. 규격:143*1205*7.5T","image":"portfolio_0110.jpg","link":"https://blog.naver.com/chonginmaru/223985184021","model":"프렌치시에나"},{"category":"우드형 강마루(합판)","title":"경기도 포천시 소흘읍 단독주택","desc":"동화 합판 베이스 강마루 강 텍스쳐 143 멜란지 베이지 제품 시공 현장입니다. 규격:143*1205*7.5T","image":"portfolio_0111.jpg","link":"https://blog.naver.com/chonginmaru/223456301566","model":"멜란지 베이지"},{"category":"우드형 강마루(합판)","title":"충북 진천 전원주택","desc":"동화 합판 베이스 강마루 강 텍스쳐 143 슈프림베이지 제품 시공 현장입니다. 규격:143*1205*7.5T","image":"portfolio_0112.jpg","link":"https://blog.naver.com/chonginmaru/223316328240","model":"슈프림베이지"},{"category":"우드형 강마루(합판)","title":"강원도 춘천시 동내면 단독주택","desc":"동화 합판 베이스 강마루 강 텍스쳐 143 슈프림베이지 제품 시공 현장입니다. 규격:143*1205*7.5T","image":"portfolio_0116.jpg","link":"https://blog.naver.com/chonginmaru/223718755914","model":"슈프림베이지"},{"category":"우드형 강마루(합판)","title":"서울 마포구 서교동 단독주택","desc":"동화 합판 베이스 강마루 강 텍스쳐 143 슈프림옐로우 제품 시공 현장입니다. 규격:143*1205*7.5T","image":"portfolio_0113.jpg","link":"https://blog.naver.com/chonginmaru/223166105109","model":"슈프림옐로우"},{"category":"우드형 강마루(합판)","title":"인천 송도 그린스퀘어 49평","desc":"동화 합판 베이스 강마루 강 텍스쳐 143 프렌치오크 제품 시공 현장입니다. 규격:143*1205*7.5T","image":"portfolio_0114.jpg","link":"https://blog.naver.com/chonginmaru/223829484494","model":"프렌치오크"},{"category":"","title":"경기도 부천시 부천스타팰리움 34평형","desc":"동화 합판 베이스 강마루 강 텍스쳐 143 프렌치오크 제품 시공 현장입니다. 규격:143*1205*7.5T","image":"portfolio_0117.jpg","link":"https://blog.naver.com/chonginmaru/222982334263","model":"프렌치오크"},{"category":"우드형 강마루(합판)","title":"전남 완도군 대야리 단독주택","desc":"동화 합판 베이스 강마루 강 텍스쳐 143 스모크브라운 제품 시공 현장입니다. 규격:143*1205*7.5T","image":"portfolio_0115.jpg","link":"https://blog.naver.com/chonginmaru/223742249154","model":"스모크브라운"},{"category":"우드형 강마루(합판)","title":"인천 연수구 송도 글로벌캠퍼스 푸르지오","desc":"구정 합판 베이스 강마루 그랜드 텍스쳐 165 본오크 제품 시공 현장입니다. 규격:165*1200*7.5T","image":"portfolio_57.jpg","link":"https://blog.naver.com/chonginmaru/224355095311","model":"본오크"},{"category":"데코타일","title":"인천 서해구 청라봄오피스텔 34평형","desc":"오피스텔 가성비 좋은 LX하우시스 라임스톤 시공 규격 450*450*3T","image":"portfolio_53.jpg","link":"https://blog.naver.com/chonginmaru/224350530914","model":"라임스톤"},{"category":"원목마루","title":"천안 독립기념관 제 7관","desc":"수입원목마루 성원 ( Nass )_ 월넛브러쉬 와 헤링본 멀바우브러쉬 를 시공한 현장입니다. 월넛브러쉬 규격:125*1200*10T(단판2) 멀바우 브러쉬 규격:90*600*10T(단판2)","image":"portfolio_52.jpg","link":"https://blog.naver.com/chonginmaru/224347094048","model":"월넛브러쉬"},{"category":"타일형 강마루/벽장재","title":"인천 서해구 루원 제일풍경채 34평 아파트 동화 진 스퀘어 & 시그니월 시공","desc":"동화마루 진 그란데 스퀘어 마루와 시그니월 벽재 모두 슬레이트모티프 패턴으로 일체감 있게 시공한 현장입니다. 규격:805*805*7.5T","image":"portfolio_02.jpg","link":"https://m.blog.naver.com/PostView.naver?blogId=chonginmaru&logNo=224338973797&navType=by","model":"슬레이트모티프"},{"category":"우드형 강마루(합판+보드)","title":"인천 부평구 삼산타운1단지 24평 아파트","desc":"초광폭 복합(보드+합판)강마루 동화 듀오텍스처맥스 브램튼 내추럴 시공 현장입니다. 규격:232*2400*10.5T","image":"portfolio_54.jpg","link":"https://blog.naver.com/chonginmaru/224352109468","model":"브램튼 내추럴"},{"category":"우드형 강마루(합판+보드)","title":"인천 부평구 삼산타운1단지 24평 아파트","desc":"동화마루 듀오텍스쳐맥스 브램튼내추럴 광폭 마루 제품 시공 현장입니다. 규격: 232 × 2,400 × 10.5T","image":"portfolio_03.jpg","link":"https://m.blog.naver.com/PostView.naver?blogId=chonginmaru&logNo=224336288940&navType=by","model":"브램튼내추럴"},{"category":"우드형 강마루/벽장재","title":"여주 단독주택 노바 플로 & 동화 시그니월 시공","desc":"노바마루 플로 시그니처오크 와 동화마루 시그니월 사하라라이트 벽재를 함께 시공한 현장입니다. 규격: 190*1600*7.5T","image":"portfolio_04.jpg","link":"https://m.blog.naver.com/PostView.naver?blogId=chonginmaru&logNo=224329869127&navType=by","model":"시그니처오크"},{"category":"타일형 강마루(합판)","title":"인천 송도 롯데캐슬 캠퍼스 타운 아파트 구정마루 엘 시공","desc":"국내 최대 정사각형 사이즈 마루인 구정마루 엘 젠틀판타지 제품 시공 현장입니다. 규격: 900 × 900 × 8.7T","image":"portfolio_05.jpg","link":"https://m.blog.naver.com/PostView.naver?blogId=chonginmaru&logNo=224330484412&navType=by","model":"젠틀판타지"},{"category":"우드형 강마루(보드)","title":"인천 송도_에듀포레푸르지오","desc":"보드 우드형 강마루 패턴의 한솔마루 sb강 밸리내추럴 마루 시공 완료 건입니다. 규격:165*1,200*7.5T","image":"portfolio_08.jpg","link":"https://m.blog.naver.com/PostView.naver?blogId=chonginmaru&logNo=224293539080&navType=by","model":"밸리내추럴"},{"category":"타일형 강마루(보드)","title":"인천 청라_단독주택","desc":"동화마루 진 그란데 스퀘어 이모션블랑 과 한솔 sb강 포니화이트 를 시공한 현장입니다. 규격:650*650*7.5T","image":"portfolio_11.jpg","link":"https://m.blog.naver.com/PostView.naver?blogId=chonginmaru&logNo=224280151831&navType=by","model":"이모션블랑"},{"category":"우드형 강마루(합판)","title":"인천 송도_웰카운티 3단지","desc":"합판 우드형 강마루 패턴의 노바마루 블랙라벨 솔티 마루 시공 완료 건입니다. 규격:165*1,200*7.5T","image":"portfolio_12.jpg","link":"https://m.blog.naver.com/PostView.naver?blogId=chonginmaru&logNo=224270889444&navType=by","model":"솔티"},{"category":"타일형 강마루(보드)","title":"경기 부천 상동_행복한마을 한양수자인","desc":"보드 타일형 마루 진그란데 스퀘어 이모션블랑 을 시공한 현장입니다 ","image":"portfolio_13.jpg","link":"https://m.blog.naver.com/PostView.naver?blogId=chonginmaru&logNo=224267672921&navType=by","model":"이모션블랑"},{"category":"데코타일","title":"서울 광진구_ PLK중곡센터","desc":"동신 데코타일 DS673, LX데코타일 DET6208을 시공한 현장입니다 ","image":"portfolio_14.jpg","link":"https://m.blog.naver.com/PostView.naver?blogId=chonginmaru&logNo=224264040248&navType=by","model":""},{"category":"우드형 강마루(합판)","title":"김포 운양_전원마을 2단지 33평형","desc":"합판 우드형 강마루 패턴의 노바마루 블랙라벨 헬렌티크 마루 시공 완료 건입니다. 규격:165*1,200*7.5T","image":"portfolio_15.jpg","link":"https://m.blog.naver.com/PostView.naver?blogId=chonginmaru&logNo=224255630395&navType=by","model":"헬렌티크"},{"category":"우드형 강마루","title":"경기 김포 사우동","desc":" 시그니월:1,010*2,460*9T 미네랄월:600*2,440*6T","image":"portfolio_16.jpg","link":"https://m.blog.naver.com/PostView.naver?blogId=chonginmaru&logNo=224254587725&navType=by","model":""},{"category":"벽장재","title":"다온 인테리어","desc":"동화 시그니월 이모션블랑 과 네스트 미네랄월 판도라스톤 이 시공 되었습니다 ","image":"portfolio_17.jpg","link":"https://m.blog.naver.com/chonginmaru/224276544134","model":"이모션블랑"},{"category":"우드형 강마루(합판+보드)","title":"인천 송도_더샵마스터뷰 21단지","desc":"동화마루 듀오텍스쳐맥스 돌체내추럴 광폭 마루 제품 시공 현장입니다. 규격: 232 × 2,400 × 10.5T","image":"portfolio_18.jpg","link":"https://m.blog.naver.com/PostView.naver?blogId=chonginmaru&logNo=224252924960&navType=by","model":"돌체내추럴"},{"category":"타일형 강마루(보드)","title":"인천 학익동_풍림아이원 25평","desc":"보드 직사각 타일형 강마루 패턴의 한솔마루 sb스톤 마테라베이지 마루 시공 완료 건입니다. 규격:600*1,200*7.5T","image":"portfolio_19.jpg","link":"https://m.blog.naver.com/PostView.naver?blogId=chonginmaru&logNo=224243720290&navType=by","model":"마테라베이지"},{"category":"타일형 강마루(합판)","title":"수원 영통_늘푸른벽산아파트","desc":"합판 타일형 강마루 구정마루 마뷸러스리브 스톤그레이 시공한 현장입니다. 규격:393*797*7.7T","image":"portfolio_20.jpg","link":"https://m.blog.naver.com/PostView.naver?blogId=chonginmaru&logNo=224230023226&navType=by","model":"스톤그레이"},{"category":"미네랄마루/벽장재","title":"인천 서구 마전동_검단동아아파트","desc":"네스트 미네랄마루 아크로 와 동화 시그니월 이모션블랑 을 함께 시공한현장입니다. ","image":"portfolio_21.jpg","link":"https://m.blog.naver.com/PostView.naver?blogId=chonginmaru&logNo=224227702987&navType=by","model":"아크로"},{"category":"강화마루","title":"경기 부천_상원초등학교","desc":"동화 강화마루 클릭 오크스트립 ","image":"portfolio_22.jpg","link":"https://m.blog.naver.com/chonginmaru/224221195609","model":"오크스트립"},{"category":"벽장재","title":"인천 강화 단독주택","desc":"네스트 미네랄월 세이지그린 규격:600*2,440*6T","image":"portfolio_23.jpg","link":"https://m.blog.naver.com/chonginmaru/224217518317","model":"세이지그린"},{"category":"타일형 강마루(보드)","title":"경기 화성 장지동_ 단독주택","desc":"보드 타일형 강마루 동화 _ 진그란데스퀘어 사하라라이트 규격 650*1,210*7.5T","image":"portfolio_24.jpg","link":"https://blog.naver.com/chonginmaru/224212691215","model":"사하라라이트"},{"category":"우드형 강마루(합판)","title":"전남 담양_단독주택","desc":"합판 우드형 강마루 노바 블랙라벨_남산오크 규격:165*1200*7.5T","image":"portfolio_25.jpg","link":"https://blog.naver.com/chonginmaru/224203641909","model":""},{"category":"타일형 강마루(합판)","title":"서울 강남_씨티빌","desc":"합판 타일형 강마루 정사각 패턴의 마루 구정마루 _ 마뷸러스젠 젠틀판타지 시공 완료 건입니다. 규격:597*597*8.7T","image":"portfolio_27.jpg","link":"https://blog.naver.com/chonginmaru/224201260781","model":"젠틀판타지"},{"category":"초광폭강마루(합판)","title":"전북 전주 송천동_단독주택","desc":"합판 우드형 광폭 강마루 패턴의 마루 구정마루 _ 블론테 엘리엇오크 시공 완료 건입니다. 규격:230*2,420*8.7T","image":"portfolio_28.jpg","link":"https://blog.naver.com/chonginmaru/224187488662","model":"엘리엇오크"},{"category":"원목마루","title":"경기 용인시 처인구 삼가동 행정타운 두산위브","desc":"단판 1mm 블랙마루 노바 원목마루 STB 캄피오 규격: 150*1,200*9(1)T","image":"portfolio_0107.jpg","link":"https://blog.naver.com/chonginmaru/224045241621","model":"캄피오"},{"category":"원목마루","title":"인천 송도 더샵퍼스트월드","desc":"노바 원목마루 아크로K 오벨리아(구.오리엔테) 를 시공한 현장입니다. 규격:190*1,900*15(단판3)T","image":"portfolio_0106.jpg","link":"https://blog.naver.com/chonginmaru/223951268149","model":"오벨리아(구.오리엔테)"},{"category":"원목마루","title":"경기도 양평군 강하면 성덕리 단독주택","desc":"노바 원목마루M 내추럴오크 헤링본시공 현장입니다. 규격:160*480*10(단판2)T","image":"portfolio_0105.jpg","link":"https://blog.naver.com/chonginmaru/223126859731","model":"내추럴오크"},{"category":"원목마루","title":"강원도 영월군 김삿갓면 주문리","desc":"노바 원목마루 ST-K 제스티 를 시공한 현장입니다. 규격:190*1,900*11(단판1)T","image":"portfolio_0104.jpg","link":"https://blog.naver.com/chonginmaru/224224382461","model":"제스티"},{"category":"원목마루","title":"경기도 평택시 칠원동 단독주택","desc":"수입원목마루 성원 (nass) 천연마루 CSGW954 애쉬브러쉬 규격:165*1200*10(단판0.6)","image":"portfolio_0103.jpg","link":"https://blog.naver.com/chonginmaru/223545164567","model":"애쉬브러쉬"},{"category":"원목마루","title":"경기도 양평군 개군면 공세리 단독주택","desc":"노바 원목마루 ST-K 제스티 를 시공한 현장입니다. 규격:190*1,900*11(단판1)T","image":"portfolio_0102.jpg","link":"https://blog.naver.com/chonginmaru/223732113577","model":"제스티"},{"category":"원목마루","title":"경기도 광주시 곤지암읍 열미길 단독주택","desc":"단판 1mm 블랙마루 노바 원목마루 W 프렌치블랙 규격: 125*900*10(단판2)T","image":"portfolio_0101.jpg","link":"https://blog.naver.com/chonginmaru/223279238355","model":"프렌치블랙"},{"category":"원목마루","title":"경기 용인시 처인구 삼가동 행정타운 두산위브","desc":"단판 1mm 블랙마루 노바 원목마루 STB 캄피오 규격: 150*1,200*9(1)T","image":"portfolio_0100.jpg","link":"https://blog.naver.com/chonginmaru/224047539562","model":"캄피오"},{"category":"원목마루","title":"서울 강남_현대2차","desc":"단판 1mm 블랙마루 노바 원목마루 STB 캄피오 규격: 150*1,200*9(1)T","image":"portfolio_26.jpg","link":"https://blog.naver.com/chonginmaru/224196868532","model":"캄피오"},{"category":"원목마루","title":"일산_단독주택","desc":"수입원목마루 ( Nass )_고재월넛을 시공한 현장입니다. 규격:190*1,900*14(단판4)T","image":"portfolio_31.jpg","link":"https://blog.naver.com/chonginmaru/223903437571","model":""},{"category":"원목마루","title":"서울 송파구_문정래미안","desc":"노바 원목마루 ST-K 다즐링 을 시공한 현장입니다. 규격:190*1,900*11(단판1)T","image":"portfolio_32.jpg","link":"https://blog.naver.com/chonginmaru/223783205231","model":"다즐링"},{"category":"원목마루","title":"경기 과천_단독주택","desc":"노바 원목마루 ST-K 가이아 를 시공한 현장입니다. 규격:190*1,900*11(단판1)T","image":"portfolio_33.jpg","link":"https://blog.naver.com/chonginmaru/223793954962","model":"가이아"},{"category":"원목마루","title":"경기 동두천_단독주택","desc":"노바 원목마루 ST-K 제스티 를 시공한 현장입니다. 규격:190*1,900*11(단판1)T","image":"portfolio_34.jpg","link":"https://blog.naver.com/chonginmaru/223774692846","model":"제스티"},{"category":"원목마루","title":"안동_전통문화콘텐츠박물관","desc":"노바 원목마루M 내추럴오크 한식 시공 현장입니다. 규격:160*480*10(단판2)T","image":"portfolio_35.jpg","link":"https://blog.naver.com/chonginmaru/223661494712","model":"내추럴오크"},{"category":"벽장재_디자인월그란데","title":"서울 개포동_DH퍼스티어아이파크","desc":"동화 디자인월그란데 사하라라이트 시공 현장입니다. 규격: 590 × 1,200 × 9T","image":"portfolio_36.jpg","link":"https://blog.naver.com/chonginmaru/224302798266","model":"사하라라이트"},{"category":"벽장재_디자인월그란데","title":"강원도 평창_단독주택","desc":"동화 디자인월그란데 콰이엇웨이브 시공 현장입니다. 규격: 590 × 1,200 × 9T","image":"portfolio_39.jpg","link":"https://blog.naver.com/chonginmaru/224162927552","model":"콰이엇웨이브"},{"category":"벽장재_디자인월그란데","title":"인천 송도 베르디움더퍼스트 34평형 아트월시공","desc":"동화 디자인월그란데 사하라라이트 시공 현장입니다. 규격: 590 × 1,200 × 9T","image":"portfolio_60.jpg","link":"https://blog.naver.com/chonginmaru/224371127883","model":"사하라라이트"},{"category":"벽장재_시그니월","title":"경기 남양주 다산동_플루리움","desc":"동화마루 시그니월 슬레이트 스틸 대형 벽재 시공 현장입니다. 규격: 1,010 × 2,460 × 9T","image":"portfolio_51.jpg","link":"https://m.blog.naver.com/chonginmaru/224344428575","model":"슬레이트 스틸"},{"category":"벽장재_시그니월","title":"충북 음성_아이파크","desc":"동화 빅슬립 벽장재 시그니월 플로쏘 대형 벽재 시공 현장입니다. 규격: 1,010 × 2,460 × 9T","image":"portfolio_38.jpg","link":"https://blog.naver.com/chonginmaru/224182487157","model":"플로쏘"},{"category":"벽장재_시그니월","title":"인천 원당_칸타빌더스위트","desc":"동화 빅슬립 벽장재 시그니월 슬레이트 모티프 대형 벽재 시공 현장입니다. 규격: 1,010 × 2,460 × 9T","image":"portfolio_06.jpg","link":"https://m.blog.naver.com/PostView.naver?blogId=chonginmaru&logNo=224324855082&navType=by","model":"슬레이트 모티프"},{"category":"벽장재_시그니월","title":"서울 강남구_청담르엘","desc":"동화 빅슬립 벽장재 시그니월 슬레이트모티프 대형 벽재 시공 현장입니다. 규격: 1,010 × 2,460 × 9T","image":"portfolio_37.jpg","link":"https://blog.naver.com/chonginmaru/224215459624","model":"슬레이트모티프"},{"category":"벽장재_시그니월","title":"인천 송도 더샵아크베이","desc":"동화 빅슬립 벽장재 시그니월 몬테화이트 대형 벽재 시공 현장입니다. 규격: 1,010 × 2,460 × 9T","image":"portfolio_0040.jpg","link":"https://blog.naver.com/chonginmaru/223878345838","model":"몬테화이트"},{"category":"벽장재_시그니월","title":"동탄 플라쎄더테라스","desc":"동화 빅슬립 벽장재 시그니월 몬테화이트 대형 벽재 시공 현장입니다. 규격: 1,010 × 2,460 × 9T","image":"portfolio_0041.jpg","link":"https://blog.naver.com/chonginmaru/224020005647","model":"몬테화이트"},{"category":"벽장재_시그니월","title":"천 연수구 더샵송도아크베이","desc":"동화 빅슬립 벽장재 시그니월 몬테화이트 대형 벽재 시공 현장입니다. 규격: 1,010 × 2,460 × 9T","image":"portfolio_0042.jpg","link":"https://blog.naver.com/chonginmaru/223893307627","model":"몬테화이트"},{"category":"벽장재_시그니월","title":"인천 미추홀구 학익동 시티오시엘 3단지","desc":"동화 빅슬립 벽장재 시그니월 몬테화이트 대형 벽재 시공 현장입니다. 규격: 1,010 × 2,460 × 9T","image":"portfolio_0043.jpg","link":"https://blog.naver.com/chonginmaru/223748551866","model":"몬테화이트"},{"category":"벽장재_시그니월","title":"인천 미추홀구 학익동 시티오시엘 3단지","desc":"동화 빅슬립 벽장재 시그니월 몬테화이트 대형 벽재 시공 현장입니다. 규격: 1,010 × 2,460 × 9T","image":"portfolio_0044.jpg","link":"https://blog.naver.com/chonginmaru/223756688670","model":"몬테화이트"},{"category":"벽장재_시그니월","title":"경기 의왕_인덕원퍼스비엘","desc":"동화 빅슬립 벽장재 시그니월 이모션블랑 대형 벽재 시공 현장입니다. 규격: 1,010 × 2,460 × 9T","image":"portfolio_01.jpg","link":"https://m.blog.naver.com/PostView.naver?blogId=chonginmaru&logNo=224344112915&navType=by","model":"이모션블랑"},{"category":"벽장재_시그니월","title":"경기 의왕_인덕원퍼스비엘","desc":"동화 빅슬립 벽장재 시그니월 이모션블랑 대형 벽재 시공 현장입니다. 규격: 1,010 × 2,460 × 9T","image":"portfolio_0045.jpg","link":"https://blog.naver.com/chonginmaru/223782074339","model":"이모션블랑"},{"category":"벽장재_시그니월","title":"송도 더샵아크베이","desc":"동화 빅슬립 벽장재 시그니월 이모션블랑 대형 벽재 시공 현장입니다. 규격: 1,010 × 2,460 × 9T","image":"portfolio_0046.jpg","link":"https://blog.naver.com/chonginmaru/223861442476","model":"이모션블랑"},{"category":"벽장재_시그니월","title":"안양 어반포레","desc":"동화 빅슬립 벽장재 시그니월 이모션블랑 대형 벽재 시공 현장입니다. 규격: 1,010 × 2,460 × 9T","image":"portfolio_0047.jpg","link":"https://blog.naver.com/chonginmaru/223875152303","model":"이모션블랑"},{"category":"벽장재_시그니월","title":"인천 검단 동아아파트","desc":"동화 빅슬립 벽장재 시그니월 이모션블랑 대형 벽재 시공 현장입니다. 규격: 1,010 × 2,460 × 9T","image":"portfolio_0048.jpg","link":"https://blog.naver.com/chonginmaru/224227702987","model":"이모션블랑"},{"category":"벽장재_시그니월","title":"경기도 의왕시 내손동 661 인덕원퍼스비엘","desc":"동화 빅슬립 벽장재 시그니월 이모션블랑 대형 벽재 시공 현장입니다. 규격: 1,010 × 2,460 × 9T","image":"portfolio_0049.jpg","link":"https://blog.naver.com/chonginmaru/224344112915","model":"이모션블랑"},{"category":"벽장재_시그니월","title":"인천 계양제일풍경채","desc":"동화 빅슬립 벽장재 시그니월 이모션블랑 대형 벽재 시공 현장입니다. 규격: 1,010 × 2,460 × 9T","image":"portfolio_0050.jpg","link":"https://blog.naver.com/chonginmaru/224003944219","model":"이모션블랑"},{"category":"벽장재_시그니월","title":"전라남도 곡성군 석곡면 단독주택","desc":"동화 빅슬립 벽장재 시그니월 이모션블랑 대형 벽재 시공 현장입니다. 규격: 1,010 × 2,460 × 9T","image":"portfolio_0051.jpg","link":"https://blog.naver.com/chonginmaru/223999084829","model":"이모션블랑"},{"category":"벽장재_시그니월","title":"송도 더샵아크베이","desc":"동화 빅슬립 벽장재 시그니월 이모션블랑 대형 벽재 시공 현장입니다. 규격: 1,010 × 2,460 × 9T","image":"portfolio_0052.jpg","link":"https://blog.naver.com/chonginmaru/223825263119","model":"이모션블랑"},{"category":"벽장재_시그니월","title":"경기도 의정부 힐스테이트 금오더퍼스트","desc":"동화 빅슬립 벽장재 시그니월 이모션블랑 대형 벽재 시공 현장입니다. 규격: 1,010 × 2,460 × 9T","image":"portfolio_0053.jpg","link":"https://blog.naver.com/chonginmaru/224111426454","model":"이모션블랑"},{"category":"벽장재_시그니월","title":"인천 미추홀구 숭의동 두산위브더제니스센트럴여의","desc":"동화 빅슬립 벽장재 시그니월 이모션블랑 대형 벽재 시공 현장입니다. 규격: 1,010 × 2,460 × 9T","image":"portfolio_0054.jpg","link":"https://blog.naver.com/chonginmaru/223990770928","model":"이모션블랑"},{"category":"벽장재_시그니월","title":"인천 남동구 구월동 힐스테이트3단지","desc":"동화 빅슬립 벽장재 시그니월 이모션블랑 대형 벽재 시공 현장입니다. 규격: 1,010 × 2,460 × 9T","image":"portfolio_0055.jpg","link":"https://blog.naver.com/chonginmaru/223391166993","model":"이모션블랑"},{"category":"벽장재_시그니월","title":"경기도 광명시 광이로95 트리우스광명","desc":"동화 빅슬립 벽장재 시그니월 이모션블랑 대형 벽재 시공 현장입니다. 규격: 1,010 × 2,460 × 9T","image":"portfolio_0056.jpg","link":"https://blog.naver.com/chonginmaru/223807893785","model":"이모션블랑"},{"category":"벽장재_시그니월","title":"고양시 창릉 호반 써밋 아파트","desc":"동화 빅슬립 벽장재 시그니월 이모션블랑 대형 벽재 시공 현장입니다. 규격: 1,010 × 2,460 × 9T","image":"portfolio_0057.jpg","link":"https://blog.naver.com/chonginmaru/224300102601","model":"이모션블랑"},{"category":"우드형 강마루(합판)","title":"고양시 창릉 호반 써밋 아파트","desc":"노바 _ 블랙라벨_포근시리즈 오드페일 시공현장입니다. 규격:165*1200*7.5T","image":"portfolio_40.jpg","link":"https://blog.naver.com/chonginmaru/224300102601?trackingCode=blog_bloghome_searchlist","model":""},{"category":"우드형 강마루(합판)","title":"경기도 용인시 처인구 이동읍 서리 단독주택","desc":"노바 _ 블랙라벨_ 블랑오크 시공현장입니다. 규격:165*1200*7.5T","image":"portfolio_41.jpg","link":"https://blog.naver.com/chonginmaru/223265664393?trackingCode=blog_bloghome_searchlist","model":"블랑오크"},{"category":"우드형 강마루(합판)","title":"충북 충주시 교현동 1층 상가","desc":"노바 _ 블랙라벨_ 블랑오크 시공현장입니다. 규격:165*1200*7.5T","image":"portfolio_42.jpg","link":"https://blog.naver.com/chonginmaru/223390122396?trackingCode=blog_bloghome_searchlist","model":"블랑오크"},{"category":"우드형 강마루(합판)","title":"충남 금산군 추부면 단독주택","desc":"노바 _ 블랙라벨_ 블랑오크 시공현장입니다. 규격:165*1200*7.5T","image":"portfolio_43.jpg","link":"https://blog.naver.com/chonginmaru/224014124566?trackingCode=blog_bloghome_searchlist","model":"블랑오크"},{"category":"우드형 강마루(합판)","title":"충남 아산시 탕정면 매곡리 단독주택","desc":"노바 _ 블랙라벨_ 블랑오크 시공현장입니다. 규격:165*1200*7.5T","image":"portfolio_44.jpg","link":"https://blog.naver.com/chonginmaru/223254831456?trackingCode=blog_bloghome_searchlist","model":"블랑오크"},{"category":"우드형 강마루(합판)","title":"충청북도 영동군 용산면 단독주택","desc":"노바 _ 블랙라벨_ 블랑오크 와 클래시월넛 시공현장입니다. 규격:165*1200*7.5T","image":"portfolio_45.jpg","link":"https://blog.naver.com/chonginmaru/223708519797?trackingCode=blog_bloghome_searchlist","model":"블랑오크"},{"category":"우드형 강마루(합판)","title":"경기 김포시 월곶면 군하리 한옥 독채","desc":"노바 _ 블랙라벨_ 블랑오크 한식시공 현장입니다. 규격:165*1200*7.5T","image":"portfolio_46.jpg","link":"https://blog.naver.com/chonginmaru/224113988561?trackingCode=blog_bloghome_searchlist","model":"블랑오크"},{"category":"우드형 강마루(합판)","title":"전라남도 곡성군 석곡면 단독주택","desc":"노바 _ 블랙라벨_ 블랑오크 시공현장입니다. 규격:165*1200*7.5T","image":"portfolio_47.jpg","link":"https://blog.naver.com/chonginmaru/223999084829?trackingCode=blog_bloghome_searchlist","model":"블랑오크"},{"category":"우드형 강마루(합판)","title":"경기도 과천 단독주택","desc":"노바 _ 블랙라벨_ 벨라오크 시공현장입니다. 규격:165*1200*7.5T","image":"portfolio_48.jpg","link":"https://blog.naver.com/chonginmaru/223810443363?trackingCode=blog_bloghome_searchlist","model":"벨라오크"},{"category":"우드형 강마루(합판)","title":"인천 옹진군 영흥면 내리 단독주택","desc":"노바 _ 블랙라벨_ 벨라오크 시공현장입니다. 규격:165*1200*7.5T","image":"portfolio_49.jpg","link":"https://blog.naver.com/chonginmaru/223233761955?trackingCode=blog_bloghome_searchlist","model":"벨라오크"},{"category":"우드형 강마루(합판)","title":"경기도 화성시 새솔동 단독주택 2,3층","desc":"노바 _ 블랙라벨_ 벨라오크 시공현장입니다. 규격:165*1200*7.5T","image":"portfolio_50.jpg","link":"https://blog.naver.com/chonginmaru/223338490374?trackingCode=blog_bloghome_searchlist","model":"벨라오크"},{"category":"우드형 강마루(합판)","title":"분당 정자동 카페","desc":"노바 _ 블랙라벨_ 클래시월넛 시공현장입니다. 규격:165*1200*7.5T","image":"portfolio_070.jpg","link":"https://blog.naver.com/chonginmaru/223077527904?trackingCode=blog_bloghome_searchlist","model":"클래시월넛"},{"category":"우드형 강마루(합판)","title":"경기 안양시 힐스테이트평촌역더퍼스트","desc":"노바 _ 블랙라벨_ 클래시월넛 시공현장입니다. 규격:165*1200*7.5T","image":"portfolio_071.jpg","link":"https://blog.naver.com/chonginmaru/223533360191?trackingCode=blog_bloghome_searchlist","model":"클래시월넛"},{"category":"우드형 강마루(합판)","title":"인천 송도더샵하버뷰 15단지","desc":"노바 _ 블랙라벨_ 클래시월넛 시공현장입니다. 규격:165*1200*7.5T","image":"portfolio_072.jpg","link":"https://blog.naver.com/chonginmaru/222725210435?trackingCode=blog_bloghome_searchlist","model":"클래시월넛"},{"category":"우드형 강마루(합판)","title":"경기도 군포시 당정동 당정마을엘지아파트","desc":"노바 _ 블랙라벨_ 클래시월넛 시공현장입니다. 규격:165*1200*7.5T","image":"portfolio_073.jpg","link":"https://blog.naver.com/chonginmaru/223458868419?trackingCode=blog_bloghome_searchlist","model":"클래시월넛"},{"category":"돌마루(SPC마루)","title":"인천 중구 운서동 2층 단독주택","desc":"네스트 타일형(스톤형)SPC 돌마루 지음 NFS06 시공현장입니다. 610*305*6T","image":"portfolio_080.jpg","link":"https://blog.naver.com/chonginmaru/223247354482","model":"지음"},{"category":"돌마루(SPC마루)","title":"경기도 부천시 원미구 춘의동 단독주택","desc":"네스트 타일형(스톤형)SPC 돌마루 흰여울 NFS02 시공현장입니다. 610*305*6T","image":"portfolio_081.jpg","link":"https://blog.naver.com/chonginmaru/223790696336","model":"흰여울"},{"category":"돌마루(SPC마루)","title":"경기도 남양주시 호평동 대주파크빌 35평형","desc":"네스트 우드형 SPC 돌마루 해오름 NF24 시공현장입니다. 152*1220*6T","image":"portfolio_082.jpg","link":"https://blog.naver.com/chonginmaru/223329888638","model":"해오름"},{"category":"돌마루(SPC마루)","title":"서울 성동구 천호동 요가학원","desc":"네스트 우드형 SPC 돌마루 해오름 NF24 시공현장입니다. 152*1220*6T","image":"portfolio_083.jpg","link":"https://blog.naver.com/chonginmaru/223696447496","model":"해오름"},{"category":"돌마루(SPC마루)","title":"서울 성동구 천호동 요가학원","desc":"네스트 타일형(스톤형)SPC 돌마루 미틈 NFS01 시공현장입니다. 610*305*6T","image":"portfolio_084.jpg","link":"https://blog.naver.com/chonginmaru/223696447496","model":"미틈"},{"category":"돌마루(SPC마루)","title":"인천 강화군 길상면 단독주택","desc":"네스트 타일형(스톤형)SPC 돌마루 이플 NFS03시공현장입니다. 620*310*6T","image":"portfolio_085.jpg","link":"https://blog.naver.com/chonginmaru/224097994988","model":"이플"},{"category":"돌마루(SPC마루)","title":"화성시 새솔동 송산그린시티 리안비채 테라스하우스","desc":"네스트 타일형(스톤형)SPC 돌마루 이플 NFS03 시공현장입니다. 610*305*6T","image":"portfolio_086.jpg","link":"https://blog.naver.com/chonginmaru/223550375702","model":"이플"},{"category":"돌마루(SPC마루)","title":"강원도 고성군 거진읍 뉴빌리지","desc":"네스트 타일형(스톤형)SPC 돌마루 이플 NFS03시공현장입니다. 620*310*6T","image":"portfolio_087.jpg","link":"https://blog.naver.com/chonginmaru/223727691260","model":"이플"},{"category":"돌마루(SPC마루)","title":"경기도 광주시 유나이티드제약 연수원","desc":"네스트 우드형 SPC 돌마루 큰솔 NF25 시공현장입니다. 152*1220*6T","image":"portfolio_088.jpg","link":"https://blog.naver.com/chonginmaru/223702969363","model":"큰솔"},{"category":"돌마루(SPC마루)","title":"인천 송도 단독주택 3층 난방필름 위에 돌마루시공","desc":"네스트 우드형 SPC 돌마루 해오름 NF24 시공현장입니다. 152*1220*6T","image":"portfolio_089.jpg","link":"https://blog.naver.com/chonginmaru/224119987864","model":"해오름"},{"category":"돌마루(SPC마루)","title":"인천 서구 가좌동 신축빌딩","desc":"네스트 타일형(스톤형)SPC 돌마루 한울 NFS04시공현장입니다. 620*310*6T","image":"portfolio_090.jpg","link":"https://blog.naver.com/chonginmaru/223604281750","model":"한울"},{"category":"돌마루(SPC마루)","title":"강화 단독주택","desc":"네스트 우드형 SPC 돌마루 온가람 NF27 시공현장입니다. 152*1220*6T","image":"portfolio_091.jpg","link":"https://blog.naver.com/chonginmaru/223908697933","model":"온가람"},{"category":"미네랄마루(우드형)","title":"삼성 힐스테이트","desc":"네스트 우드형 미네랄마루 퍼미스 시공 현장입니다. 규격:168*1212*8.2T","image":"portfolio_002.jpg","link":"https://blog.naver.com/chonginmaru/224180049203?trackingCode=blog_bloghome_searchlist","model":"퍼미스"},{"category":"미네랄마루(타일형)","title":"경기 화성 단독주택","desc":"네스트 타일형 미네랄마루 하울라이트 시공 현장입니다. 규격:405*810*8.2T","image":"portfolio_001.jpg","link":"https://blog.naver.com/chonginmaru/224146359040","model":"하울라이트"},{"category":"미네랄마루(타일형)","title":"서울 은평구 수색동 DMC SK뷰","desc":"네스트 타일형 미네랄마루 세일트 시공 현장입니다. 규격:405*810*8.2T","image":"portfolio_003.jpg","link":"https://blog.naver.com/chonginmaru/224118902627?trackingCode=blog_bloghome_searchlist","model":"세일트"},{"category":"미네랄마루(타일형)","title":"인천 송도 힐스테이트레이크 3차","desc":"네스트 타일형 미네랄마루 세일트 시공 현장입니다. 규격:405*810*8.2T","image":"portfolio_004.jpg","link":"https://blog.naver.com/chonginmaru/224106106903?trackingCode=blog_bloghome_searchlist","model":"세일트"},{"category":"미네랄마루(타일형)","title":"인천 영종도 동보노빌리티","desc":"네스트 타일형 미네랄마루 아크로 시공 현장입니다. 규격:405*810*8.2T","image":"portfolio_005.jpg","link":"https://blog.naver.com/chonginmaru/224099466598","model":"아크로"},{"category":"미네랄마루(타일형)","title":"경북 문경시 점천동 문경가톨릭주간보호센터","desc":"네스트 타일형 미네랄마루 멜나이트 시공 현장입니다. 규격:405*810*8.2T","image":"portfolio_006.jpg","link":"https://blog.naver.com/chonginmaru/224039727224?trackingCode=blog_bloghome_searchlist","model":"멜나이트"},{"category":"미네랄마루(타일형)","title":"인천 중구 운서동 2층 단독주택","desc":"네스트 타일형 미네랄마루 문스톤 시공 현장입니다. 규격:405*810*8.2T","image":"portfolio_007.jpg","link":"https://blog.naver.com/chonginmaru/223247354482","model":"문스톤"},{"category":"미네랄마루(타일형)","title":"경기도 부천시 원미구 춘의동 단독주택","desc":"네스트 타일형 미네랄마루 아크로 시공 현장입니다. 규격:405*810*8.2T","image":"portfolio_008.jpg","link":"https://blog.naver.com/chonginmaru/223790696336","model":"아크로"},{"category":"초광폭강마루","title":"서울 중구 신당동 남산타운아파트","desc":"동화마루 듀오텍스쳐맥스 돌체내추럴 시공현장입니다. 규격:232*2400*10.5T","image":"portfolio_010.jpg","link":"https://blog.naver.com/chonginmaru/224008865313?trackingCode=blog_bloghome_searchlist","model":"돌체내추럴"},{"category":"초광폭강마루","title":"인천 서구 청라풍경채","desc":"동화마루 듀오텍스쳐맥스 돌체내추럴 시공현장입니다. 규격:232*2400*10.5T","image":"portfolio_011.jpg","link":"https://blog.naver.com/chonginmaru/223791954121?trackingCode=blog_bloghome_searchlist","model":"돌체내추럴"},{"category":"초광폭강마루","title":"인천 송도 베르디움더퍼스트 호반1차","desc":"동화마루 진테라맥스 내추럴 시공현장입니다. 규격:195*2040*7.5T","image":"portfolio_012.jpg","link":"https://blog.naver.com/chonginmaru/224154515576?trackingCode=blog_bloghome_searchlist","model":"내추럴"},{"category":"초광폭강마루","title":"인천 연수구 송도 더샵 마스터뷰 21단지","desc":"동화마루 _ 듀오텍스쳐맥스 돌체내추럴 시공현장입니다. 규격:232*2400*10.5T","image":"portfolio_013.jpg","link":"https://blog.naver.com/chonginmaru/224252924960?trackingCode=blog_bloghome_searchlist","model":"돌체내추럴"},{"category":"초광폭강마루","title":"하남시 미사강변스타힐스아파트","desc":"초광폭 강마루 구정마루 _블론테 엘리엇오크 시공현장입니다. 규격:230*2420*8.7T","image":"portfolio_014.jpg","link":"https://blog.naver.com/chonginmaru/223867578403","model":"엘리엇오크"},{"category":"초광폭강마루","title":"서울 압구정동 현대7차 82동 51평형","desc":"초광폭 강마루 구정마루 _블론테 본오크 시공현장입니다. 규격:230*2420*8.7T","image":"portfolio_015.jpg","link":"https://blog.naver.com/chonginmaru/223213070444","model":"본오크"},{"category":"초광폭강마루","title":"서울시 성동구 행당 한진타운","desc":"초광폭 강마루 구정마루 _블론테 브라이트오크 시공현장입니다. 규격:230*2420*8.7T","image":"portfolio_016.jpg","link":"https://blog.naver.com/chonginmaru/223570082760","model":"브라이트오크"},{"category":"초광폭강마루","title":"전북 전주시 덕진구 송천동 단독주택","desc":"초광폭 강마루 구정마루 _블론테 엘리엇오크 시공현장입니다. 규격:230*2420*8.7T","image":"portfolio_017.jpg","link":"https://blog.naver.com/chonginmaru/224187488662","model":"엘리엇오크"},{"category":"우드형 강마루(합판)/광폭","title":"경기도 여주시 상동 단독주택","desc":"노바마루 플로 ‘시그니처오크’ 와 벽장재 동화 시그니월 사하라라이트 시공현장입니다. 규격:190*1600*7.5T 규격:1010*2460*9T","image":"portfolio_020.jpg","link":"https://blog.naver.com/chonginmaru/224329869127?trackingCode=blog_bloghome_searchlist","model":"사하라라이트"},{"category":"우드형 강마루(합판)/광폭","title":"용인시 처인구 모현읍 초부리 단독주택","desc":"노바마루 플로 ‘시그니처오크’ 와 네스트 미네랄마루 멜나이트 시공현장입니다. 규격:190*1600*7.5T 규격:405*810*8.2","image":"portfolio_021.jpg","link":"https://blog.naver.com/chonginmaru/223859083310?trackingCode=blog_bloghome_searchlist","model":"멜나이트"},{"category":"우드형 강마루(합판)/광폭","title":"경기도 부천 상동 진달래마을 대우 푸르지오 49평형","desc":"노바마루 _플로 ‘시그니처오크’ 시공현장입니다. 규격:190*1600*7.5T","image":"portfolio_022.jpg","link":"https://blog.naver.com/chonginmaru/223656535333?trackingCode=blog_bloghome_searchlist","model":"시그니처오크"},{"category":"우드형 강마루(합판)/광폭","title":"경기도 광명시 철산푸르지오하늘채","desc":"노바마루 _플로 ‘시그니처오크’ 시공현장입니다. 규격:190*1600*7.5T","image":"portfolio_023.jpg","link":"https://blog.naver.com/chonginmaru/223590524822?trackingCode=blog_bloghome_searchlist","model":"시그니처오크"},{"category":"우드형 강마루(합판)/광폭","title":"경기도 양평군 청운면 단독주택","desc":"노바마루 _플로 ‘시그니처오크’ 시공현장입니다. 규격:190*1600*7.5T","image":"portfolio_024.jpg","link":"https://blog.naver.com/chonginmaru/223505372888?trackingCode=blog_bloghome_searchlist","model":"시그니처오크"},{"category":"우드형 강마루(합판)/광폭","title":"인천 영종도 하늘도시 우미린 아파트","desc":"노바마루 _플로 ‘시그니처오크’ 시공현장입니다. 규격:190*1600*7.5T","image":"portfolio_025.jpg","link":"https://blog.naver.com/chonginmaru/223277139685?trackingCode=blog_bloghome_searchlist","model":"시그니처오크"},{"category":"우드형 강마루(합판)/광폭","title":"청주 흥덕구 송절동 단독주택","desc":"노바마루 _플로 ‘애프터눈오크’ 시공현장입니다. 규격:190*1600*7.5T","image":"portfolio_026.jpg","link":"https://blog.naver.com/chonginmaru/224135134412?trackingCode=blog_bloghome_searchlist","model":"애프터눈오크"},{"category":"우드형 강마루(합판)/광폭","title":"평택 포송읍 석정리 2층단독주택","desc":"노바마루 _플로 ‘애프터눈오크’ 시공현장입니다. 규격:190*1600*7.5T","image":"portfolio_027.jpg","link":"https://blog.naver.com/chonginmaru/223174786802?trackingCode=blog_bloghome_searchlist","model":"애프터눈오크"},{"category":"우드형 강마루(합판)/광폭","title":"서울 종로구 옥인동 다가구주택 5세대","desc":"노바마루 _플로 ‘애프터눈오크’ 시공현장입니다. 규격:190*1600*7.5T","image":"portfolio_028.jpg","link":"https://blog.naver.com/chonginmaru/223055813733?trackingCode=blog_bloghome_searchlist","model":"애프터눈오크"},{"category":"우드형 강마루(합판)/광폭","title":"서울 광진구 아차산로552 광장극동2차","desc":"노바마루 _플로 ‘샬롯그레이’ 시공현장입니다. 규격:190*1600*7.5T","image":"portfolio_029.jpg","link":"https://blog.naver.com/chonginmaru/223682432334","model":"샬롯그레이"},{"category":"우드형 강마루(합판)/광폭","title":"인천 영종도 하늘도시 우미린 아파트 34평형","desc":"노바마루 _플로 ‘멜로우오크’ 시공현장입니다. 규격:190*1600*7.5T","image":"portfolio_030.jpg","link":"https://blog.naver.com/chonginmaru/223277139685","model":"멜로우오크"},{"category":"우드형 강마루(합판)","title":"청주시 청원구 오창읍 단독주택","desc":"구정마루 _그랜드텍스처165 ‘로그브라운’ 시공현장입니다. 규격:165*1200*7.5T","image":"portfolio_0021.jpg","link":"https://blog.naver.com/chonginmaru/224054970281","model":"로그브라운"},{"category":"우드형 강마루(합판)","title":"충남 아산시 송악면 단독주택","desc":"구정마루 _그랜드텍스처165 ‘로그브라운’ 시공현장입니다. 규격:165*1200*7.5T","image":"portfolio_0022.jpg","link":"https://blog.naver.com/chonginmaru/223881990880","model":"로그브라운"},{"category":"우드형 강마루(합판)","title":"인천 연수구 송도 에듀포레푸르지오","desc":"구정마루 _그랜드텍스처165 ‘본오크’ 시공현장입니다. 규격:165*1200*7.5T","image":"portfolio_0023.jpg","link":"https://blog.naver.com/chonginmaru/223193307924","model":"본오크"},{"category":"우드형 강마루(합판)","title":"서울시 성동구 왕십리 센트라스","desc":"구정마루 _그랜드텍스처165 ‘본오크’ 시공현장입니다. 규격:165*1200*7.5T","image":"portfolio_0024.jpg","link":"https://blog.naver.com/chonginmaru/223307409510","model":"본오크"},{"category":"우드형 강마루(합판)","title":"경기도 안양시 평촌동 인덕원 대림2차","desc":"구정마루 _그랜드텍스처165 ‘그랜드 에비뉴’ 시공현장입니다. 규격:165*1200*7.5T","image":"portfolio_0025.jpg","link":"https://blog.naver.com/chonginmaru/223819463442","model":"그랜드 에비뉴"},{"category":"우드형 강마루(합판)","title":"경기도 안양시 만안구 안양동 주공뜨란채","desc":"구정마루 _그랜드텍스처165 ‘브라이트 오크’ 시공현장입니다. 규격:165*1200*7.5T","image":"portfolio_0026.jpg","link":"https://blog.naver.com/chonginmaru/223565992417","model":"브라이트 오크"},{"category":"우드형 강마루(보드)","title":"경기도 안산시 단원구 대부동동 단독주택","desc":"동화 _진테라(보드)_ 허니 시공현장입니다. 규격:161*1205*7.5T","image":"portfolio_060.jpg","link":"https://blog.naver.com/chonginmaru/223724320087","model":"허니"},{"category":"우드형 강마루(보드)","title":"경기도 화성시 장지동 2층 단독주택","desc":"동화 _진테라(보드)_ 바닐라 시공현장입니다. 규격:161*1205*7.5T","image":"portfolio_061.jpg","link":"https://blog.naver.com/chonginmaru/223832315246","model":"바닐라"},{"category":"우드형 강마루(보드)","title":"인천 연수구 송도동 자이하버뷰 1단지","desc":"동화 _진테라(보드)_ 허니 시공현장입니다. 규격:161*1205*7.5T","image":"portfolio_062.jpg","link":"https://blog.naver.com/chonginmaru/223201917411","model":"허니"},{"category":"우드형 강마루(보드)","title":"강원도 철원 동송읍 이길리 단독주택","desc":"동화 _진테라(보드)_ 바닐라 시공현장입니다. 규격:161*1205*7.5T","image":"portfolio_063.jpg","link":"https://blog.naver.com/chonginmaru/223272772751","model":"바닐라"},{"category":"우드형 강마루(보드)","title":"경북 경주시 강동면 안계리 단독주택","desc":"동화 _진테라(보드)_ 허니 시공현장입니다. 규격:161*1205*7.5T","image":"portfolio_064.jpg","link":"https://blog.naver.com/chonginmaru/223218522278","model":"허니"},{"category":"우드형 강마루(보드)","title":"인천 서구 청라동 메이루즈아파트","desc":"동화 _진테라(보드)_ 허니 시공현장입니다. 규격:161*1205*7.5T","image":"portfolio_065.jpg","link":"https://blog.naver.com/chonginmaru/223521944591","model":"허니"},{"category":"우드형 강마루(보드)","title":"인천 서구 청라 한라비발디 39평형","desc":"동화 _진테라(보드)_ 바닐라 시공현장입니다. 규격:161*1205*7.5T","image":"portfolio_066.jpg","link":"https://blog.naver.com/chonginmaru/223124245335","model":"바닐라"},{"category":"우드형 강마루(보드)","title":"경기도 여주시 북내면 단독주택","desc":"동화 _진테라(보드)_ 캐러멜 시공현장입니다. 규격:161*1205*7.5T","image":"portfolio_067.jpg","link":"https://blog.naver.com/chonginmaru/224068815367","model":"캐러멜"},{"category":"우드형 강마루(보드)","title":"여주 점동면 장안리 단독주택","desc":"동화 _진테라(보드)_ 캐러멜 시공현장입니다. 규격:161*1205*7.5T","image":"portfolio_068.jpg","link":"https://blog.naver.com/chonginmaru/223098123572","model":"캐러멜"},{"category":"우드형 강마루(보드)","title":"경북 청도군 이서면 칠곡리 단독주택","desc":"동화 _진테라(보드)_ 허니 시공현장입니다. 규격:161*1205*7.5T","image":"portfolio_069.jpg","link":"https://blog.naver.com/chonginmaru/223154556724","model":"허니"},{"category":"타일형 강마루(합판)","title":"경기 고양시 일산동구_위시티자이4단지","desc":"합판 타일형 강마루 정사각 패턴 구정마루 _ 마뷸러스젠 새틴화이트 시공 완료 건입니다. 규격:597*597*8.7T","image":"portfolio_30.jpg","link":"https://m.blog.naver.com/chonginmaru/223181316903","model":"새틴화이트"},{"category":"타일형 강마루(합판)","title":"인천시 서구 당하동 검단신도시 검단예미지 더시그너스","desc":"합판 타일형 강마루 정사각 패턴 구정마루 _ 마뷸러스젠 새틴화이트 시공 완료 건입니다. 규격:597*597*8.7T","image":"portfolio_0070.jpg","link":"https://blog.naver.com/chonginmaru/223301236744","model":"새틴화이트"},{"category":"타일형 강마루(합판)","title":"경기도 동두천시 지행동 클라우드9","desc":"합판 타일형 강마루 정사각 패턴 구정마루 _ 마뷸러스젠 새틴화이트 시공 완료 건입니다. 규격:597*597*8.7T","image":"portfolio_0071.jpg","link":"https://blog.naver.com/chonginmaru/223426236574","model":"새틴화이트"},{"category":"타일형 강마루(합판)","title":"인천 연수구 청라동 롯데캐슬","desc":"합판 타일형 강마루 정사각 패턴 구정마루 _ 마뷸러스젠 모로칸크림 시공 완료 건입니다. 규격:597*597*8.7T","image":"portfolio_0072.jpg","link":"https://blog.naver.com/chonginmaru/223550350080","model":"모로칸크림"},{"category":"타일형 강마루(합판)","title":"서울 광진구 구의동 현대프라임","desc":"합판 타일형 강마루 정사각 패턴 구정마루 _ 마뷸러스젠 모로칸크림 시공 완료 건입니다. 규격:597*597*8.7T","image":"portfolio_0073.jpg","link":"https://blog.naver.com/chonginmaru/223851031693","model":"모로칸크림"},{"category":"타일형 강마루(합판)","title":"경기 안양시 동안구 비산동 은하수벽산아파트","desc":"합판 타일형 강마루 정사각 패턴 구정마루 _ 마뷸러스젠 모로칸크림 시공 완료 건입니다. 규격:597*597*8.7T","image":"portfolio_0074.jpg","link":"https://blog.naver.com/chonginmaru/223525574828","model":"모로칸크림"},{"category":"타일형 강마루(합판)","title":"전라북도 담양군 담양읍 담빛리 단독주택","desc":"합판 타일형 강마루 정사각 패턴 구정마루 _ 마뷸러스젠 모로칸크림 시공 완료 건입니다. 규격:597*597*8.7T","image":"portfolio_0075.jpg","link":"https://blog.naver.com/chonginmaru/223380449459","model":"모로칸크림"},{"category":"타일형 강마루(합판)","title":"경기도 김포시 고촌읍 신곡리 오룡마을한화아파트","desc":"합판 타일형 강마루 정사각 패턴 구정마루 _ 마뷸러스젠 모로칸크림 시공 완료 건입니다. 규격:597*597*8.7T","image":"portfolio_0076.jpg","link":"https://blog.naver.com/chonginmaru/223689136374","model":"모로칸크림"},{"category":"타일형 강마루(합판)","title":"인천 연수구 더샵송도프라임뷰 (43평형)","desc":"합판 타일형 강마루 정사각 패턴 구정마루 _ 마뷸러스젠 모로칸크림 시공 완료 건입니다. 규격:597*597*8.7T","image":"portfolio_0077.jpg","link":"https://blog.naver.com/chonginmaru/223118775721","model":"모로칸크림"},{"category":"타일형 강마루(합판)","title":"경기도 성남시 분당구 판교원마을5단지","desc":"합판 타일형 강마루 정사각 패턴 구정마루 _ 마뷸러스젠 모로칸크림 시공 완료 건입니다. 규격:597*597*8.7T","image":"portfolio_0078.jpg","link":"https://blog.naver.com/chonginmaru/223142193658","model":"모로칸크림"},{"category":"타일형 강마루(합판)","title":"오산 더샵파크시티","desc":"합판 타일형 강마루 정사각 패턴 구정마루 _ 마뷸러스젠 모로칸크림 시공 완료 건입니다. 규격:597*597*8.7T","image":"portfolio_0079.jpg","link":"https://blog.naver.com/chonginmaru/223312431498","model":"모로칸크림"},{"category":"타일형 강마루(합판)","title":"부천 현대아이파크 51평형","desc":"합판 타일형 강마루 직사각 패턴 구정마루 _ 마뷸러스 뮤즈 젠틀판타지 시공 완료 건입니다. 규격:393*1200*8.7T","image":"portfolio_0080.jpg","link":"https://blog.naver.com/chonginmaru/223403520003","model":"젠틀판타지"},{"category":"타일형 강마루(합판)","title":"인천 서구 청라동 청라 린스트라우스","desc":"합판 타일형 강마루 정사각 패턴 구정마루 _ 마뷸러스젠 젠틀판타지 시공 완료 건입니다. 규격:597*597*8.7T","image":"portfolio_0081.jpg","link":"https://blog.naver.com/chonginmaru/223465796016","model":"젠틀판타지"},{"category":"타일형 강마루(합판)","title":"충청북도 진천군 초평면 용정길 단독주택","desc":"합판 타일형 강마루 정사각 패턴 구정마루 _ 마뷸러스젠 젠틀판타지 시공 완료 건입니다. 규격:597*597*8.7T","image":"portfolio_0082.jpg","link":"https://blog.naver.com/chonginmaru/223264630695","model":"젠틀판타지"},{"category":"타일형 강마루(합판)","title":"서울시 강남구 삼성동 씨티빌 B동","desc":"합판 타일형 강마루 정사각 패턴 구정마루 _ 마뷸러스젠 젠틀판타지 시공 완료 건입니다. 규격:597*597*8.7T","image":"portfolio_0083.jpg","link":"https://blog.naver.com/chonginmaru/223779245777","model":"젠틀판타지"},{"category":"타일형 강마루(합판)","title":"서울 서대문구 상암DMC 센트럴아이파크","desc":"합판 타일형 강마루 정사각 패턴 구정마루 _ 마뷸러스젠 젠틀판타지 시공 완료 건입니다. 규격:597*597*8.7T","image":"portfolio_0084.jpg","link":"https://blog.naver.com/chonginmaru/223387647720","model":"젠틀판타지"},{"category":"타일형 강마루(합판)","title":"서울 강남구 신사동 씨티빌","desc":"합판 타일형 강마루 정사각 패턴 구정마루 _ 마뷸러스젠 젠틀판타지 시공 완료 건입니다. 규격:597*597*8.7T","image":"portfolio_0085.jpg","link":"https://blog.naver.com/chonginmaru/223846174788","model":"젠틀판타지"},{"category":"타일형 강마루(합판)","title":"경기도 화성시 반송동 206 파라곤 타운하우스","desc":"합판 타일형 강마루 정사각 패턴 구정마루 _ 마뷸러스젠 젠틀판타지 시공 완료 건입니다. 규격:597*597*8.7T","image":"portfolio_0086.jpg","link":"https://blog.naver.com/chonginmaru/223356652006","model":"젠틀판타지"},{"category":"타일형 강마루(합판)","title":"논산 단독주택","desc":"합판 타일형 강마루 직사각 패턴 구정마루 _ 마뷸러스 리브 젠틀판타지 시공 완료 건입니다. 규격:393*797*7.7T","image":"portfolio_0087.jpg","link":"https://blog.naver.com/chonginmaru/223719869942","model":"젠틀판타지"},{"category":"타일형 강마루(합판)","title":"서울 은평구 박석고개 아파트","desc":"합판 타일형 강마루 정사각 패턴 구정마루 _ 마뷸러스젠 젠틀판타지 시공 완료 건입니다. 규격:597*597*8.7T","image":"portfolio_0088.jpg","link":"https://blog.naver.com/chonginmaru/223570929876","model":"젠틀판타지"},{"category":"타일형 강마루(합판)","title":"서울 서대문구 남가좌동 상암DMC 센트럴아이파크","desc":"합판 타일형 강마루 정사각 패턴 구정마루 _ 마뷸러스젠 젠틀판타지 시공 완료 건입니다. 규격:597*597*8.7T","image":"portfolio_0089.jpg","link":"https://blog.naver.com/chonginmaru/223368235056","model":"젠틀판타지"},{"category":"타일형 강마루(합판)","title":"인천 연수구 송도 더샵하버뷰 13단지","desc":"합판 타일형 강마루 정사각 패턴 동화마루 _ 강스퀘어 몬테클라우드 시공 완료 건입니다. 규격:597*597*9.5T","image":"portfolio_0100.jpg","link":"https://blog.naver.com/chonginmaru/224075556905","model":"몬테클라우드"},{"category":"타일형 강마루(보드)","title":"인천 계양구 효성동 두산 아파트","desc":"보드 타일(스톤)형 강마루 패턴의 동화 진그란데(직사각) 이모션블랑 마루 시공 완료 건입니다. 규격:325*805*7T","image":"portfolio_040.jpg","link":"https://blog.naver.com/chonginmaru/223206655548?trackingCode=blog_bloghome_searchlist","model":"이모션블랑"},{"category":"타일형 강마루(보드)","title":"천안 동남구 목천읍 단독주택","desc":"보드 타일(스톤)형 강마루 패턴의 동화 진그란데(직사각) 이모션블랑 마루 시공 완료 건입니다. 규격:325*805*7T","image":"portfolio_041.jpg","link":"https://blog.naver.com/chonginmaru/223870812377?trackingCode=blog_bloghome_searchlist","model":"이모션블랑"},{"category":"타일형 강마루(보드)","title":"경기도 양평군 옥천면 아신리 단독주택","desc":"보드 타일(스톤)형 강마루 패턴의 동화 진그란데(직사각) 이모션블랑 마루 시공 완료 건입니다. 규격:325*805*7T","image":"portfolio_042.jpg","link":"https://blog.naver.com/chonginmaru/223147041087?trackingCode=blog_bloghome_searchlist","model":"이모션블랑"},{"category":"타일형 강마루(보드)","title":"경기도 남양주시 별내동 강산타워","desc":"보드 타일(스톤)형 강마루 패턴의 동화 진그란데(직사각) 이모션블랑 마루 시공 완료 건입니다. 규격:325*805*7T","image":"portfolio_043.jpg","link":"https://blog.naver.com/chonginmaru/223190221130?trackingCode=blog_bloghome_searchlist","model":"이모션블랑"},{"category":"타일형 강마루(보드)","title":"인천 서구 마전동 대주피오레아파트 47평형","desc":"보드 타일(스톤)형 강마루 패턴의 동화 진그란데(직사각) 이모션블랑 마루 시공 완료 건입니다. 규격:325*805*7T","image":"portfolio_044.jpg","link":"https://blog.naver.com/chonginmaru/223337109420?trackingCode=blog_bloghome_searchlist","model":"이모션블랑"},{"category":"타일형 강마루(보드)","title":"인천 서구 청라 호반베르디움14블럭","desc":"보드 타일(스톤)형 강마루 패턴의 동화 진그란데(직사각) 이모션블랑 마루 시공 완료 건입니다. 규격:325*805*7T","image":"portfolio_045.jpg","link":"https://blog.naver.com/chonginmaru/223835554254?trackingCode=blog_bloghome_searchlist","model":"이모션블랑"},{"category":"타일형 강마루(보드)","title":"충북 단양 단독주택","desc":"보드 타일(스톤)형 강마루 패턴의 동화 진그란데(직사각) 사하라라이트 마루 시공 완료 건입니다. 규격:325*805*7T","image":"portfolio_046.jpg","link":"https://blog.naver.com/chonginmaru/223485698704","model":"사하라라이트"},{"category":"타일형 강마루(보드)","title":"인천 송도 자이하버뷰2차","desc":"보드 타일(스톤)형 강마루 패턴의 동화 진그란데(직사각) 사하라라이트 마루 시공 완료 건입니다. 규격:325*805*7T","image":"portfolio_047.jpg","link":"https://blog.naver.com/chonginmaru/223803627622","model":"사하라라이트"},{"category":"타일형 강마루(보드)","title":"인천 남동구 구월동 한내들퍼스티지","desc":"보드 타일(스톤)형 강마루 패턴의 동화 진그란데(직사각) 사하라라이트 마루 시공 완료 건입니다. 규격:325*805*7T","image":"portfolio_048.jpg","link":"https://blog.naver.com/chonginmaru/223609026344","model":"사하라라이트"},{"category":"타일형 강마루(보드)","title":"인천 서구 마전동 당하풍림아이원2차","desc":"보드 타일(스톤)형 강마루 패턴의 동화 진그란데(직사각) 사하라라이트 마루 시공 완료 건입니다. 규격:325*805*7T","image":"portfolio_049.jpg","link":"https://blog.naver.com/chonginmaru/223170761482","model":"사하라라이트"},{"category":"타일형 강마루(보드)","title":"동춘동 송도파크자이 거주세대","desc":"보드 타일(스톤)형 강마루 패턴의 동화 진그란데(직사각) 사하라라이트 마루 시공 완료 건입니다. 규격:325*805*7T","image":"portfolio_0200.jpg","link":"https://blog.naver.com/chonginmaru/222969334446","model":"사하라라이트"},{"category":"타일형 강마루(보드)","title":"인천 서구 가정동 루원제일풍경채 29평","desc":"보드 타일(스톤)형 강마루 패턴의 동화 진그란데(직사각) 사하라라이트 마루 시공 완료 건입니다. 규격:325*805*7T","image":"portfolio_0201.jpg","link":"https://blog.naver.com/chonginmaru/222827034066","model":"사하라라이트"},{"category":"타일형 강마루(보드)","title":"김포 한화 꿈에그린 유로메트로 34평형","desc":"보드 타일(스톤)형 강마루 패턴의 동화 진그란데(직사각) 사하라라이트 마루 시공 완료 건입니다. 규격:325*805*7T","image":"portfolio_0202.jpg","link":"https://blog.naver.com/chonginmaru/222664717485","model":"사하라라이트"},{"category":"타일형 강마루(보드)","title":"당산진로아파트 25평형 신혼집","desc":"보드 타일(스톤)형 강마루 패턴의 동화 진그란데(직사각) 사하라라이트 마루 시공 완료 건입니다. 규격:325*805*7T","image":"portfolio_0203.jpg","link":"https://blog.naver.com/chonginmaru/222604193045","model":"사하라라이트"},{"category":"타일형 강마루(보드)","title":"구월동힐스테이트, 롯데캐슬골드 1단지","desc":"보드 타일(스톤)형 강마루 패턴의 동화 진그란데(직사각) 사하라라이트 마루 시공 완료 건입니다. 규격:325*805*7T","image":"portfolio_0204.jpg","link":"https://blog.naver.com/chonginmaru/222401903376","model":"사하라라이트"},{"category":"타일형 강마루(보드)","title":"청라웰카운티1차 34평형","desc":"보드 타일(스톤)형 강마루 패턴의 동화 진그란데(직사각) 사하라라이트 마루 시공 완료 건입니다. 규격:325*805*7T","image":"portfolio_0205.jpg","link":"https://blog.naver.com/chonginmaru/222294091754","model":"사하라라이트"},{"category":"타일형 강마루(보드)","title":"서구 검암서해 그랑블 27평형","desc":"보드 타일(스톤)형 강마루 패턴의 동화 진그란데(직사각) 사하라라이트 마루 시공 완료 건입니다. 규격:325*805*7T","image":"portfolio_0206.jpg","link":"https://blog.naver.com/chonginmaru/222212976232","model":"사하라라이트"},{"category":"타일형 강마루(보드)","title":"송도 캐슬앤해모로 33평형","desc":"보드 타일(스톤)형 강마루 패턴의 동화 진그란데(직사각) 사하라라이트 마루 시공 완료 건입니다. 규격:325*805*7T","image":"portfolio_0207.jpg","link":"https://blog.naver.com/chonginmaru/222242219761","model":"사하라라이트"},{"category":"타일형 강마루(보드)","title":"청라한라비발디 51평형","desc":"보드 타일(스톤)형 강마루 패턴의 동화 진그란데(직사각) 사하라라이트 마루 시공 완료 건입니다. 규격:325*810*7T","image":"portfolio_0208.jpg","link":"https://blog.naver.com/chonginmaru/222119371090","model":"사하라라이트"},{"category":"타일형 강마루(보드)","title":"수원 팔달구 수성로 157번길 75 풍림아파트","desc":"보드 타일(스톤)형 강마루 패턴의 동화 진그란데(직사각) 콰이엇웨이브 마루 시공 완료 건입니다. 규격:325*810*7T","image":"portfolio_0220.jpg","link":"https://blog.naver.com/chonginmaru/223912148381","model":"콰이엇웨이브"},{"category":"타일형 강마루(보드)","title":"부천시 원미구 상동 스카이뷰자이","desc":"보드 타일(스톤)형 강마루 패턴의 동화 진그란데(직사각) 콰이엇웨이브 마루 시공 완료 건입니다. 규격:325*805*7T","image":"portfolio_0221.jpg","link":"https://blog.naver.com/chonginmaru/223693422073","model":"콰이엇웨이브"},{"category":"타일형 강마루(보드)","title":"강진 전원주택","desc":"보드 타일(스톤)형 강마루 패턴의 동화 진그란데(직사각) 콰이엇웨이브 마루 시공 완료 건입니다. 규격:325*810*7T","image":"portfolio_0222.jpg","link":"https://blog.naver.com/chonginmaru/223325436018","model":"콰이엇웨이브"},{"category":"타일형 강마루(보드)","title":"인천 서구 청라 호반 2차","desc":"보드 타일(스톤)형 강마루 패턴의 동화 진그란데(직사각) 콰이엇웨이브 마루 시공 완료 건입니다. 규격:325*810*7T","image":"portfolio_0223.jpg","link":"https://blog.naver.com/chonginmaru/223228859027","model":"콰이엇웨이브"},{"category":"타일형 강마루(보드)","title":"인천 중구 하늘별빛로86 한라비발디 43평형","desc":"보드 타일(스톤)형 강마루 패턴의 동화 진그란데(직사각) 콰이엇웨이브 마루 시공 완료 건입니다. 규격:325*810*7T","image":"portfolio_0224.jpg","link":"https://blog.naver.com/chonginmaru/223014099585","model":"콰이엇웨이브"},{"category":"타일형 강마루(보드)","title":"충북 제천시 두학동 단독주택","desc":"보드 타일(스톤)형 강마루 패턴의 동화 진그란데(직사각) 콰이엇웨이브 마루 시공 완료 건입니다. 규격:325*810*7T","image":"portfolio_0225.jpg","link":"https://blog.naver.com/chonginmaru/223000587645","model":"콰이엇웨이브"},{"category":"타일형 강마루(보드)","title":"인천 남동구 논현동 에코메트로 7단지 34평 확장형","desc":"보드 타일(스톤)형 강마루 패턴의 동화 진그란데(직사각) 코지쉐도우 마루 시공 완료 건입니다. 규격:325*810*7T","image":"portfolio_0230.jpg","link":"https://blog.naver.com/chonginmaru/223121460574","model":"코지쉐도우"},{"category":"타일형 강마루(보드)","title":"경기도 부천시 작동 단독주택","desc":"보드 타일(스톤)형 강마루 패턴의 동화 진그란데(직사각) 플레이그레이 마루 시공 완료 건입니다. 규격:325*810*7T","image":"portfolio_0235.jpg","link":"https://blog.naver.com/chonginmaru/223114813510","model":"플레이그레이"},{"category":"타일형 강마루(보드)","title":"경기도 부천시 원미구 상동 행복한마을 한양수자인 35평형","desc":"보드 타일(스톤)형 강마루 패턴의 동화 진그란데 스퀘어(정사각) 이모션블랑 마루 시공 완료 건입니다. 규격:650*650*7.5T","image":"portfolio_050.jpg","link":"https://blog.naver.com/chonginmaru/224267672921?trackingCode=blog_bloghome_searchlist","model":"이모션블랑"},{"category":"타일형 강마루(보드)","title":"인천 서구 청라동 단독주택","desc":"보드 타일(스톤)형 강마루 패턴의 동화 진그란데 스퀘어(정사각) 이모션블랑 마루 시공 완료 건입니다. 규격:650*650*7.5T","image":"portfolio_051.jpg","link":"https://blog.naver.com/chonginmaru/224280151831?trackingCode=blog_bloghome_searchlist","model":"이모션블랑"},{"category":"타일형 강마루(보드)","title":"인천 송도 자이더스타","desc":"보드 타일(스톤)형 강마루 패턴의 동화 진그란데 스퀘어(직사각) 플로쏘 마루 시공 완료 건입니다. 규격:650*1210*7.5T","image":"portfolio_052.jpg","link":"https://blog.naver.com/chonginmaru/224022614259","model":"플로쏘"},{"category":"타일형 강마루(보드)","title":"전남 담양읍 담빛리 단독주택","desc":"보드 타일(스톤)형 강마루 패턴의 동화 진그란데 스퀘어(직사각) 플로쏘 마루 시공 완료 건입니다. 규격:650*1210*7.5T","image":"portfolio_053.jpg","link":"https://blog.naver.com/chonginmaru/224084229485","model":"플로쏘"},{"category":"타일형 강마루(보드)","title":"서울 서대문구 홍은동 홍은벽산아파트","desc":"보드 타일(스톤)형 강마루 패턴의 동화 진그란데 스퀘어(직사각) 플로쏘 마루 시공 완료 건입니다. 규격:650*1210*7.5T","image":"portfolio_054.jpg","link":"https://blog.naver.com/chonginmaru/223815747448","model":"플로쏘"},{"category":"타일형 강마루(보드)","title":"경기도 시흥시 조남동 목감가온수플 아파트","desc":"보드 타일(스톤)형 정사각 강마루 한솔 _ SB스퀘어 600 ‘마테라베이지’ 규격:600*600*7.5T","image":"portfolio_0001.jpg","link":"https://blog.naver.com/chonginmaru/224370743871","model":"마테라베이지"},{"category":"타일형 강마루(보드)","title":"경기 의왕 대원칸타빌 35평형","desc":"보드 타일(스톤)형 정사각 강마루 한솔 _ SB스퀘어 600 ‘마테라베이지’ 규격:600*600*7.5T","image":"portfolio_56.jpg","link":"https://blog.naver.com/chonginmaru/224361958424","model":"마테라베이지"},{"category":"타일형 강마루(보드)","title":"인천 영종도 운남동 단독주택","desc":"보드 타일(스톤)형 직사각 강마루 한솔 _ SB스톤 마테라베이지 규격:395*795*7.5T","image":"portfolio_55.jpg","link":"https://blog.naver.com/chonginmaru/224357339481","model":"마테라베이지"},{"category":"타일형 강마루(보드)","title":"인천 미추홀구 학익동 풍림아이원 25평","desc":"보드 타일(스톤)형 직사각 강마루 한솔 _ SB스톤 마테라베이지 규격:600*1200*7.5T","image":"portfolio_0002.jpg","link":"https://blog.naver.com/chonginmaru/224243720290","model":"마테라베이지"},{"category":"타일형 강마루(보드)","title":"청주 흥덕구 송절동 단독주택 1층","desc":"보드 타일(스톤)형 정사각 강마루 한솔 _ SB스퀘어 800 ‘마테라베이지’ 규격:800*800*7.5T","image":"portfolio_0003.jpg","link":"https://blog.naver.com/chonginmaru/224131709646","model":"마테라베이지"},{"category":"타일형 강마루(보드)","title":"강화도 길산면 단독주택","desc":"보드 타일(스톤)형 정사각 강마루 한솔 _ SB스퀘어 800 ‘마테라베이지’ 규격:800*800*7.5T","image":"portfolio_0004.jpg","link":"https://blog.naver.com/chonginmaru/224103670214","model":"마테라베이지"},{"category":"타일형 강마루(보드)","title":"충북 영동군 용산면 단독주택","desc":"보드 타일(스톤)형 직사각 강마루 한솔 _ SB스톤 마테라베이지 규격:395*795*7.5T","image":"portfolio_0005.jpg","link":"https://blog.naver.com/chonginmaru/223635307442","model":"마테라베이지"},{"category":"타일형 강마루(보드)","title":"안양 동안구 두산위브 34평형","desc":"보드 타일(스톤)형 직사각 강마루 한솔 _ SB스톤 마테라베이지 규격:390*790*7.5T","image":"portfolio_0006.jpg","link":"https://blog.naver.com/chonginmaru/223580260479","model":"마테라베이지"},{"category":"타일형 강마루(보드)","title":"인천 송도_에듀포레푸르지오 34평형","desc":"보드 타일(스톤)형 직사각 강마루 한솔 _ SB스톤 무이네화이트 규격:395*795*7.5T","image":"portfolio_09.jpg","link":"https://m.blog.naver.com/PostView.naver?blogId=chonginmaru&logNo=224292585028&navType=by","model":"무이네화이트"},{"category":"타일형 강마루(보드)","title":"서울 양천구 신정동 _대우미래사랑","desc":"보드 타일(스톤)형 직사각 강마루 한솔 _ SB스톤 무이네화이트 규격:395*795*7.5T","image":"portfolio_10.jpg","link":"https://m.blog.naver.com/PostView.naver?blogId=chonginmaru&logNo=224287445052&navType=by","model":"무이네화이트"},{"category":"타일형 강마루(보드)","title":"인천 송도_아트윈푸르지오 34평형","desc":"보드 타일(스톤)형 정사각 강마루 한솔 _ SB스퀘어 600 ‘무이네화이트’ 규격:600*600*7.5T","image":"portfolio_07.jpg","link":"https://m.blog.naver.com/PostView.naver?blogId=chonginmaru&logNo=224321017263&navType=by","model":"무이네화이트"},{"category":"타일형 강마루(보드)","title":"전북 정읍시 고부면 장문리 단독주택","desc":"보드 타일(스톤)형 정사각 강마루 한솔 _ SB스퀘어 600 ‘무이네화이트’ 규격:600*600*7.5T","image":"portfolio_0007.jpg","link":"https://blog.naver.com/chonginmaru/224365117562","model":"무이네화이트"},{"category":"타일형 강마루(보드)","title":"인천시 부평구 삼산동 두산위브 아파트","desc":"보드 타일(스톤)형 직사각 강마루 한솔 _ SB스톤 무이네화이트 규격:390*790*7.5T","image":"portfolio_0008.jpg","link":"https://blog.naver.com/chonginmaru/223613061664","model":"무이네화이트"},{"category":"타일형 강마루(보드)","title":"인천 서구 청라동 힐데스하임","desc":"보드 타일(스톤)형 직사각 강마루 한솔 _ SB스톤 무이네화이트 규격:390*790*7.5T","image":"portfolio_0009.jpg","link":"https://blog.naver.com/chonginmaru/223672081140","model":"무이네화이트"},{"category":"타일형 강마루(보드)","title":"신혼집 인테리어 평촌 더샵아이파크 24평형","desc":"보드 타일(스톤)형 직사각 강마루 한솔 _ SB스톤 무이네라이트 규격:390*790*7.5T","image":"portfolio_0010.jpg","link":"https://blog.naver.com/chonginmaru/223977946937","model":"무이네라이트"},{"category":"타일형 강마루(보드)","title":"인천시 부평구 산곡동 현대아파트 3차","desc":"보드 타일(스톤)형 직사각 강마루 한솔 _ SB스톤 무이네화이트 규격:390*790*7.5T","image":"portfolio_0011.jpg","link":"https://blog.naver.com/chonginmaru/223682796335","model":"무이네화이트"},{"category":"타일형 강마루(보드)","title":"서울 양천구 신정동 대우미래사랑","desc":"보드 타일(스톤)형 직사각 강마루 한솔 _ SB스톤 무이네화이트 규격:390*790*7.5T","image":"portfolio_0012.jpg","link":"https://blog.naver.com/chonginmaru/224287445052","model":"무이네화이트"}];
function fromSheet(r){return {category:r['카테고리'],title:r['제목(현장명)']||r['제목'],desc:r['설명'],image:r['사진파일명'],link:r['블로그 링크']||r['링크'],caseId:''}}
function validRow(r){return {...r,title:decode(r.title),desc:decode(r.desc),category:decode(r.category),image:imageOf(r.image),post:postOf(r.link),caseId:String(r.caseId||'').trim(),manual:String(r.manual||'').trim(),brand:decode(r.brand),series:decode(r.series),model:decode(r.model),spec:decode(r.spec),excluded:/^(1|true|yes|제외|예|y)$/i.test(String(r.excluded||'').trim())}}
const makeTile=(brand,series,name,size)=>({id:'t-'+[brand,series,name,...size].map(norm).join('-'),brand,series,name,size});
function tileIdentity(r){
 const d=norm(r.desc), ss=sizes(r.spec||r.desc);
 if(/강화마루/.test(r.category+' '+r.series+' '+r.desc)){
  const dry=(window.MaruTileCatalog||[]).filter(p=>p.base==='강화'&&norm(r.brand||r.desc).includes(norm(p.brand))&&norm(r.series||r.desc).includes(norm(p.series).replace(/^강화마루/,''))&&(norm(r.model||r.desc).includes(norm(p.name))||norm(r.model||r.desc).includes(norm(p.name).replace(/(?:cl|cs|co|ey|st)\d+$/,'')))&&(ss.length===1&&p.size.join()===ss[0].join()||r.post==='224221195609'&&p.brand==='동화'&&p.series==='클릭'&&p.name==='오크 스트립 CL302'));
  if(dry.length===1){const p=dry[0];return makeTile(p.brand,p.series,p.name,p.size);}
 }
 if(!r.manual && !r.excluded && !r.manualTile && !r.brand && !r.series && ss.length===1){
  const [w,l,t]=ss[0];
  const catalog=window.MaruTileCatalog||[];
  const exact=catalog.filter(p=>{
   const [pw,pl,pt]=p.size;
   if(t!==pt||!((pw===w&&pl===l)||(pw===l&&pl===w)))return false;
   if(p.brand==='네스트'&&p.series==='돌마루 SPC'){
    const code=p.name.match(/NFS\s*(\d+)/i);
    const match=r.desc.match(/\bNFS\s*(\d+)\b/i)||r.desc.match(/NFS\s*(\d+)(?!\d)/i);
    const pattern=norm(p.name.split('(')[0]);
    return code&&match&&code[1]===match[1]&&d.includes('네스트')&&d.includes('돌마루')&&d.includes(pattern);
   }
   return r.category.includes('타일형')&&r.category.includes('벽장재')&&
    d.includes(norm(p.brand))&&d.includes(norm(p.series)+'마루')&&
    norm(r.model)===norm(p.name)&&d.includes(norm(p.name));
  });
  if(exact.length===1){const p=exact[0];return makeTile(p.brand,p.series,p.name,p.size);}
 }
 if(ss.length!==1)return;
 if(r.brand&&r.series&&r.model&&r.spec&&(/타일|스톤/.test(r.category)||r.manualTile))return makeTile(r.brand,r.series,r.model,ss[0]);
 if(!/타일|스톤/.test(r.category)||/벽장재|합판\+보드/.test(r.category))return;
 // 공개 제품 마스터에서 제조사·제품군·모델·규격이 모두 일치할 때만 자동 연결.
 const known=(window.MaruTileCatalog||[]).filter(p=>{
  const brand=norm(p.brand).replace(/마루$/,'').replace(/하우시스$/,'');
  const series=norm(p.series), aliases=[series,series.replace(/^마뷸러스/,''),series.replace(/^grin/,'그린')].filter(s=>s.length>=3);
  const model=norm(p.name);
  return p.size.join()===ss[0].join()&&d.includes(brand)&&aliases.some(s=>d.includes(s))&&(r.model?norm(r.model)===model:d.includes(model));
 });
 if(known.length===1){const p=known[0];return makeTile(p.brand,p.series,p.name,p.size);}
 const def=tileDefs.find(([brand,series,alias])=>d.includes(norm(brand))&&d.includes(norm(alias)));if(!def)return;
 let name=r.model||r.desc.match(/[‘“'\"]([^’”'\"]+)[’”'\"]/)?.[1];
 if(!name){
   // 기존 시공사례 설명의 제품군 다음에 나오는 패턴명. 복합 시공은 수동 검수.
   const re=new RegExp(def[2].split('').join('\\s*'),'i');
   const m=r.desc.match(re);if(!m)return;
   name=r.desc.slice(m.index+m[0].length).replace(/^[\s_()·-]*(?:(?:정사각|직사각)\)?\s*)?(?:600|800)?[\s_·-]*/,'').split(/(?:시공|제품|마루\s|규격|[‘’“”])/)[0].trim();
   if(!name)name=r.desc.match(/[‘“'\"]([^’”'\"]+)[’”'\"]/)?.[1];
 }
 if(!name||!/^[가-힣a-zA-Z0-9\s-]{2,30}$/.test(name)||/와\s|과\s|벽재|현장|완료|마루온/.test(name))return;
 return makeTile(def[0],def[1],name,ss[0]);
}
function woodIds(r){
 const spec=sizes(r.spec||r.desc);if(spec.length!==1||/타일|스톤|벽장재|원목/.test(r.category))return [];
 const [w,l,t]=spec[0], d=norm(r.desc);
 const hit=wood.filter(p=>{
  if(p.brand==='네스트'&&p.series==='미네랄마루 우드형'){
   if(w!==168||t!==8.2||![1212,1218].includes(l)||!/우드형|우드컬렉션|미네랄/.test(r.category+' '+r.series+' '+r.desc))return false;
   const brand=norm(r.brand||r.desc),name=norm(r.model||r.desc),series=norm(r.series||r.desc);
   return brand.includes('네스트')&&series.includes('미네랄마루')&&name.includes(norm(p.name));
  }
  if(/미네랄/.test(r.category))return false;
  const sameSize=p.size[0]===w&&p.size[2]===t&&(p.size[1]===l||(p.brand==='노바'&&p.series==='플로'&&[1600,1900].includes(l)&&[1600,1900].includes(p.size[1])));
  if(!sameSize)return false;
  if(r.brand||r.series||r.model&&r.spec) return norm(r.brand)===norm(p.brand)&&seriesAliases(p.series).includes(norm(r.series))&&norm(r.model)===norm(p.name);
  return d.includes(norm(p.brand))&&seriesAliases(p.series).some(s=>d.includes(s))&&d.includes(norm(p.name));
 });
 return hit.length===1?[hit[0].id]:[];
}
const legacy=window.MaruCases, originals=new Map(wood.map(p=>[p.id,legacy.forProduct(p.id).slice()])), legacyCards=legacy.forCard;
for(const p of wood)legacy.patterns[p.id] ||= {band:p.band,series:p.brand+' '+p.series,name:p.name};
const links=new Map(), tiles=new Map(), statuses=[];
let ready=false;
const key=r=>r.caseId?'id:'+r.caseId:r.post?'post:'+r.post:'';
const cardKeys=r=>[r.image+'/'+r.post,'post:'+r.post];
// 블로그 글 번호가 연결의 기준이다. 제목/RSS 조회 실패는 검증된 제품의 삭제 사유가 아니다.
const manualBlog=window.MaruBlogCaseOverrides||{};
const approvals=window.MaruCaseApprovals||{};
const approvalEntries=Object.entries(approvals).filter(([k,e])=>/^\d+(?:\/[\w.-]+\.(?:jpe?g|png|webp))?$/i.test(k)&&Array.isArray(e?.products));
const approvalByProduct=new Map(),approvalKeysByPost=new Map();
for(const [k] of approvalEntries){const post=k.split("/")[0];if(!approvalKeysByPost.has(post))approvalKeysByPost.set(post,[]);approvalKeysByPost.get(post).push(k);}
for(const [k,e] of approvalEntries)for(const item of e.products){const id=String(item?.id||"");if(!approvalByProduct.has(id))approvalByProduct.set(id,[]);approvalByProduct.get(id).push([k,e,item]);}
const blogRecords=Object.fromEntries(Object.entries(window.MaruBlogArchive||{}).map(([post,row])=>[post,{...row}]));
for(const [post,row] of Object.entries(window.MaruBlogFeed||{})){
 const archived=blogRecords[post]||{};
 const prior=archived.product, candidate=row.product;
 const merged={...archived,...Object.fromEntries(Object.entries(row).filter(([,v])=>v!==undefined&&v!==null&&v!==''))};
 // 보관 목록의 검증된 현장명/사진/시공 당시 규격은 RSS 요약보다 우선한다.
 for(const field of ['photo','siteTitle','material','size','sourceSpec','category']){
  if(archived[field])merged[field]=archived[field];
 }
 // A published manual mapping takes precedence over a later RSS-only candidate.
 if(!prior&&Array.isArray(manualBlog[post]?.products)&&manualBlog[post].products.length){
  delete merged.product;
  if(candidate){merged.reviewReason='수동 연결 유지 · RSS 후보 별도 검토';merged.candidateProduct=String(candidate);}
  blogRecords[post]=merged;continue;
 }
 // Full-post review is authoritative; never let an RSS-only candidate bypass a reviewed hold.
 if(archived.bodyReviewStatus){
  for(const field of ['bodyReviewStatus','bodyChecked','bodyReviewedAt','bodyReviewReason','verifiedMaterial','verifiedSpec','verification','method','candidates','existingSiteIds']){
   if(field in archived)merged[field]=archived[field];
  }
  if(!prior){
   delete merged.product;
   if(candidate){
    merged.reviewReason='본문 검토 보류 · RSS 후보는 관리자 확인 필요';
    merged.candidateProduct=String(candidate);
   }
   blogRecords[post]=merged;
   continue;
  }
 }
 if(prior||candidate){
  merged.product=String(prior||candidate);
  delete merged.reason;
  if(prior&&candidate&&String(prior)!==String(candidate)){
   merged.reviewReason='기존 제품과 신규 자동 매칭 불일치 · 기존 연결 유지';
   merged.candidateProduct=String(candidate);
  }else if(prior&&!candidate&&(row.reason||row.title!==archived.title)&&!(archived.bodyChecked&&row.title===archived.title)){
   merged.reviewReason='RSS 재매칭 실패 · 기존 연결 유지';
  }
 }
 blogRecords[post]=merged;
}
function previousSize(p,old){
 const [w,l,t]=old,[width,length,thickness]=p.size;
 if(t!==thickness)return false;
 if(p.brand==='노바'&&p.series==='플로')return w===width&&[1600,1900].includes(l)&&[1600,1900].includes(length);
 return p.brand==='동화'&&norm(p.series)==='진그란데스퀘어'&&w===650&&width===675&&
   ((l===650&&length===675)||([1210,1220].includes(l)&&length===1210));
}
const changedProducts=[...wood,...(window.MaruTileCatalog||[])].filter(p=>p.series==='플로'||norm(p.series)==='진그란데스퀘어');
for(const [post,row] of Object.entries(blogRecords)){
 if(!row.product&&(row.bodyReviewStatus||manualBlog[post]?.products?.length))continue;
 const material=norm(row.material||row.title),specs=sizes(row.size||row.sourceSpec);
 const matches=changedProducts.filter(p=>material.includes(norm(p.brand))&&material.includes(norm(p.series))&&material.includes(norm(p.name))&&specs.some(size=>previousSize(p,size)));
 if(matches.length===1&&(!row.product||String(row.product).startsWith('t-')))row.product=String(matches[0].id);
}
const blogsByProduct=new Map();
for(const entry of Object.entries(blogRecords).sort(([a],[b])=>Number(b)-Number(a))){
 const product=entry[1].product;
 if(!product)continue;
 const id=String(product);
 if(!blogsByProduct.has(id))blogsByProduct.set(id,[]);
 blogsByProduct.get(id).push(entry);
}
// 별도 수동 연결: RSS와 자동 보관 목록은 수정하지 않는다.
const manualByProduct=new Map();
const hardwood=()=>window.MaruHardwood||[];
const originalPosts=new Set([...originals.values()].flat().flatMap(x=>[x.post,x.extraPost]).filter(Boolean).map(String));
function alreadyLinked(post){
 return Boolean(blogRecords[post]?.product)||originalPosts.has(post)||statuses.some(s=>s.post===post&&(s.status==='연결'||s.status==='제외'))||
  hardwood().some(p=>(p.cases||[]).some(c=>String(c.post)===post||String(c.extraPost)===post))||
  Object.keys(overrides).some(k=>k===post||k.startsWith(post+'/'));
}
function catalogProducts(){
 const list=[...wood,...(window.MaruTileCatalog||[]),...hardwood(),...tiles.values()];
 return [...new Map(list.map(p=>[String(p.id),p])).values()];
}
function validBlogPhoto(value){return /^https:\/\/(?:blogthumb\.pstatic\.net|postfiles\.pstatic\.net|blogfiles\.naver\.net)\/[^"<>\s]+$/.test(value||'')?value:'';}
function manualProducts(post){
 if(!/^\d+$/.test(post)||!blogRecords[post]||blogRecords[post].product||statuses.some(s=>s.post===post&&s.status==='제외')||Object.keys(overrides).some(k=>k===post||k.startsWith(post+'/')))return [];
 const entries=manualBlog[post]?.products;
 if(!Array.isArray(entries))return [];
 const known=new Set(catalogProducts().map(p=>String(p.id)));
 return [...new Map(entries.filter(p=>p&&known.has(String(p.id))).map(p=>[String(p.id),{id:String(p.id),size:String(p.size||''),photo:validBlogPhoto(p.photo)}])).values()];
}
for(const [post,entry] of Object.entries(manualBlog)){
 if(!Array.isArray(entry?.products))continue;
 for(const product of entry.products){
  const id=String(product?.id||'');
  if(!manualByProduct.has(id))manualByProduct.set(id,new Set());
  manualByProduct.get(id).add(post);
 }
}
// Approved links are additive. Never replace an existing automatic or manual mapping.
function approvedItems(key){
 const e=approvals[key], [post,image]=key.split('/');
 if(!e||!Array.isArray(e.products)||!/^\d+$/.test(post)||statuses.some(s=>s.post===post&&s.status==='제외'&&(!image||s.image===image))||overrides[post]?.exclude||overrides[key]?.exclude)return [];
 const known=new Map(catalogProducts().map(p=>[String(p.id),p]));
 return [...new Map(e.products.filter(item=>item&&known.has(String(item.id))).map(item=>[String(item.id),{id:String(item.id),size:String(item.size||''),usePhoto:item.usePhoto===true,p:known.get(String(item.id))}])).values()];
}
function approvalPostIds(post){
 const ids=new Set();for(const k of approvalKeysByPost.get(post)||[])for(const a of approvedItems(k))ids.add(a.id);return [...ids];
}
function connectedBlogPosts(){
 return new Set(Object.keys(blogRecords).filter(post=>alreadyLinked(post)||manualProducts(post).length||approvalPostIds(post).length));
}
function linkedProductIds(post){
 const ids=new Set();
 const row=blogRecords[post];if(row?.product)ids.add(String(row.product));
 for(const s of statuses)if(s.post===post&&s.status==='연결'){for(const id of s.ids||[])ids.add(String(id));if(s.tileId){ids.add(String(s.tileId));const t=tiles.get(s.tileId);if(t){const p=(window.MaruTileCatalog||[]).find(p=>p.brand===t.brand&&p.series===t.series&&norm(p.name)===norm(t.name)&&p.size.join()===t.size.join());if(p)ids.add(String(p.id));}}}
 for(const p of wood)if((originals.get(p.id)||[]).some(c=>String(c.post)===post||String(c.extraPost)===post))ids.add(String(p.id));
 for(const p of hardwood())if((p.cases||[]).some(c=>String(c.post)===post||String(c.extraPost)===post))ids.add(String(p.id));
 for(const p of manualProducts(post))ids.add(p.id);
 for(const id of approvalPostIds(post))ids.add(id);
 return [...ids];
}
function approvedCard(image,post){
 const key=post+'/'+image,items=approvedItems(key);
 if(items.length!==1)return;
 const item=items[0],id=item.id,p=item.p,site={post,image,src:item.usePhoto&&imageOf(image)?'/images/portfolio/'+image:'',size:item.size,ids:[]};
 if(wood.some(x=>String(x.id)===id))site.ids=[Number(id)];
 else{site.tileId=id;site.tileShape=hardwood().some(x=>String(x.id)===id)?'hardwood':p.base==='강화'?'dry':'tile';}
 return site;
}
// 네이버 글 번호가 누락 날짜를 포함한 전체 보관 목록의 게시 순서 기준입니다.
const newestPost=(a,b)=>Number(b||0)-Number(a||0);
const latestCase=site=>Math.max(Number(site.post)||0,Number(site.extraPost)||0);
function newestCases(cases){return [...(cases||[])].sort((a,b)=>latestCase(b)-latestCase(a));}
function blogCases(productId, cases){
 const used=new Set(cases.flatMap(site=>[site.post,site.extraPost]).filter(Boolean).map(String));
 const additions=[];
 for(const [post,row] of blogsByProduct.get(String(productId))||[]){
  if(!/^\d+$/.test(post)||String(row.product)!==String(productId)||used.has(post))continue;
  if(Object.keys(overrides).some(k=>k===post||k.startsWith(post+'/')))continue;
  if(statuses.some(s=>s.post===post&&(s.status==='연결'||s.status==='제외')))continue;
  const src=/^https:\/\/(?:blogthumb\.pstatic\.net|postfiles\.pstatic\.net|blogfiles\.naver\.net)\/[^"<>\s]+$/.test(row.photo||'')?row.photo:'';
  additions.push({post,title:row.siteTitle||row.title,src,image:src,size:row.size||row.sourceSpec||''});
 }
 for(const post of [...(manualByProduct.get(String(productId))||[])].sort((a,b)=>Number(b)-Number(a))){
  if(used.has(post)||additions.some(s=>s.post===post)||statuses.some(s=>s.post===post&&s.status==='연결'&&[...(s.ids||[]),s.tileId].map(String).includes(String(productId))))continue;
  const item=manualProducts(post).find(p=>p.id===String(productId));
  if(!item)continue;
  const row=blogRecords[post];
  additions.push({post,title:row.siteTitle||row.title,src:item.photo,image:item.photo,size:item.size,manualBlog:true});
 }
 for(const [key,entry] of approvalByProduct.get(String(productId))||[]){
  const [post,image]=key.split('/');
  if(used.has(post)||additions.some(s=>s.post===post))continue;
  const item=approvedItems(key).find(x=>x.id===String(productId));if(!item)continue;
  if(statuses.some(s=>s.post===post&&s.status==='연결'&&[...(s.ids||[]),s.tileId].map(String).includes(String(productId))))continue;
  const row=blogRecords[post],site=statuses.find(s=>s.post===post&&(!image||s.image===image));
  const src=item.usePhoto&&imageOf(image)?'/images/portfolio/'+image:'';
  additions.push({post,title:site?.title||row?.siteTitle||row?.title||entry.title||'시공사례',src,image:src,size:item.size,manualBlog:true,approvedBlog:true});
 }
 return newestCases(additions);
}
function rebuild(input){
 links.clear();tiles.clear();statuses.length=0;
 const live=input.map(validRow).filter(r=>r.title&&r.image&&r.post);if(!live.length)return;
 const seed=fallback.map(validRow).filter(r=>r.title&&r.image&&r.post);
 const used=new Set();
 const merged=live.map(r=>{let match=seed.find(s=>s.post===r.post&&s.image===r.image);if(!match&&seed.filter(s=>s.post===r.post).length===1&&live.filter(s=>s.post===r.post).length===1)match=seed.find(s=>s.post===r.post);if(!match)return r;used.add(match);if(r.excluded||r.manual||r.brand&&r.series&&r.model&&r.spec)return r;
  const knownModel=match.model||tileIdentity(match)?.name;const sameModel=knownModel&&norm(r.desc).includes(norm(knownModel));
  const sameCategory=norm(r.category)===norm(match.category)||(/타일|스톤/.test(r.category)&&/타일|스톤/.test(match.category));
  if(sameModel&&sameCategory){if(!r.model)r.model=knownModel;const previousTile=tileIdentity(match);const dimensions=sizes(r.spec||r.desc);if(!dimensions.length&&sizes(match.desc).length===1)r.spec=sizeText(sizes(match.desc)[0]);if(previousTile&&(!dimensions.length||dimensions.length===1&&dimensions[0].join()===previousTile.size.join()))return {...r,brand:previousTile.brand,series:previousTile.series,model:previousTile.name,spec:sizeText(previousTile.size)};}
  // 원본 공개 사례는 시트의 설명 형식이 달라 자동 해석이 불가능할 때만 보존한다.
  const prior=tileIdentity(match), current=sizes(r.spec||r.desc);if(!tileIdentity(r)&&prior&&sameCategory&&(!current.length||(current.length===1&&current[0].join()===prior.size.join())))return {...r,brand:prior.brand,series:prior.series,model:prior.name,spec:sizeText(prior.size)};
  return r;});
 const combined=input===fallback?live:[...merged,...seed.filter(s=>!used.has(s)&&!live.some(r=>r.post===s.post&&(r.excluded||r.manual||r.brand&&r.series&&r.model&&r.spec)))];
 const rows=combined.map(r=>{const o=overrides[r.post+'/'+r.image]||overrides[r.post];if(!o||typeof o!=='object')return r;return {...r,manual:String(o.ids||''),brand:decode(o.brand),series:decode(o.series),model:decode(o.model),spec:decode(o.spec),excluded:o.exclude===true,manualTile:o.type==='tile'};});
 // 같은 글에 여러 사진/제품이 있는 경우 사진별로 등록하되 글 단독 연결은 유일할 때만 허용.
 const counts=new Map();for(const r of rows)counts.set(r.post,(counts.get(r.post)||0)+1);
 const removed=new Set();
 for(const r of rows)if(r.excluded||r.manual||r.brand&&r.series&&r.model&&r.spec)removed.add(r.post);
 const buckets=new Map(wood.map(p=>[p.id,(originals.get(p.id)||[]).filter(s=>!removed.has(s.post))]));
 for(const r of rows){
  const tile=tileIdentity(r);
  if(r.excluded){links.set(r.image+'/'+r.post,null);if(counts.get(r.post)===1)links.set('post:'+r.post,null);statuses.push({title:r.title,status:'제외',post:r.post,image:r.image,category:r.category,desc:r.desc});continue;}
  let ids=[], old;
  if(r.manual){ids=r.manual.split(/[,\s]+/).map(Number).filter(id=>wood.some(p=>p.id===id)); if(ids.length!==r.manual.split(/[,\s]+/).length)ids=[];}
  else if(!tile){
   old=legacyCards(r.image,r.link)|| (counts.get(r.post)===1?[...originals.values()].flat().find(s=>s.post===r.post||s.extraPost===r.post):null);
   ids=r.brand&&r.series&&r.model&&r.spec?woodIds(r):old?.ids||woodIds(r);
  }
  const site={...old,ids,title:r.title,image:r.image,src:'/images/portfolio/'+r.image,post:r.post,size:old?.size||sizes(r.spec||r.desc).map(sizeText).join(' / '),caseId:key(r)};
  if(tile&&!r.manual){
   let product=tiles.get(tile.id);if(!product){product={...tile,cases:[]};tiles.set(tile.id,product);}
   if(!product.cases.some(c=>c.post===site.post&&c.image===site.image))product.cases.push(site);
   site.tileId=tile.id;
   site.tileShape=(window.MaruTileCatalog||[]).some(p=>p.base==='강화'&&makeTile(p.brand,p.series,p.name,p.size).id===tile.id)?'dry':'tile';
  }
  for(const id of ids){
   const list=buckets.get(id);if(!list)continue;
   const found=list.find(s=>s.post===site.post||s.extraPost===site.post);
   if(!found)list.push(site);
   else if(found.image!==r.image && found.post===site.post){const n=list.indexOf(found);list[n]={...found,...site,size:found.size||site.size};}
  }
  const connected=ids.length||site.tileId;
  if(connected){links.set(r.image+'/'+r.post,site);if(counts.get(r.post)===1)links.set('post:'+r.post,site);}
  statuses.push({title:r.title,status:connected?'연결':/^벽장재(?:_|$)/.test(r.category)?'벽장재 시공':r.category==='원목마루'?'미연결 · 원목마루':'미연결',post:r.post,image:r.image,category:r.category,desc:r.desc,spec:r.spec,ids,tileId:site.tileId});
 }
 for(const [id,list] of buckets)legacy.setProduct(id,newestCases([...list,...blogCases(id,list).filter(site=>site.src)]));
 ready=true;
}
const lookup=(image,href)=>{const p=postOf(href),k=imageOf(image)+'/'+p;if(links.has(k))return links.get(k);if(links.has('post:'+p))return links.get('post:'+p);const approved=approvedCard(imageOf(image),p);if(approved)return approved;const prior=legacyCards(image,href);
 if(prior)return prior;
 const row=blogRecords[p];
 if(!row||Object.keys(overrides).some(k=>k===p||k.startsWith(p+'/'))||statuses.some(s=>s.post===p&&(s.status==='연결'||s.status==='제외')))return;
 const manual=manualProducts(p);
 if(!row.product&&!manual.length)manual.push(...approvedItems(p).map(x=>({id:x.id,size:x.size})));
 if(!row.product&&manual.length!==1)return;
 const id=String(row.product||manual[0].id), tile=(window.MaruTileCatalog||[]).find(x=>x.id===id), size=row.product?row.size:manual[0].size;
 if(hardwood().some(x=>String(x.id)===id))return {ids:[],post:p,tileId:id,tileShape:'hardwood',size};
 if(tile||id.startsWith('t-'))return {ids:[],post:p,tileId:id,tileShape:tile?.base==='강화'?'dry':'tile',size};
 if(legacy.patterns[id]||wood.some(x=>String(x.id)===id))return {ids:[Number(id)],post:p,size};
};
let request;
function load(){if(!request)request=new Promise(resolve=>{
 if(!window.Papa){resolve(false);return}
 Papa.parse(csv,{download:true,header:true,skipEmptyLines:true,complete:r=>{const rows=r.data.map(fromSheet);if(rows.some(x=>x.title&&x.image&&x.link)){rebuild(rows);resolve(true)}else resolve(false)},error:()=>resolve(false)})
 });return request}
rebuild(fallback);
legacy.forCard=lookup;
function casePosts(cases,productId){
 const posts=new Map();
 for(const site of [...(cases||[]),...blogCases(productId,cases||[])]){
  for(const post of [site.post,site.extraPost]){
   if(/^\d+$/.test(String(post||''))&&!posts.has(post))posts.set(post,site);
  }
 }
 return new Map([...posts].sort(([a],[b])=>newestPost(a,b)));
}
function caseCount(cases,productId){return casePosts(cases,productId).size;}
function sortCases(list,order){
 if(order!=='cases')return list;
 const counts=new Map(list.map(p=>[p,casePosts(p.cases,p.id).size]));
 return list.sort((a,b)=>counts.get(b)-counts.get(a));
}
function previewCase(link,site,post){
 const dialog=document.getElementById('catalogCaseView'),photo=document.getElementById('catalogCasePhoto');
 const originX=window.scrollX,originY=window.scrollY;
 const scrollers=[];
 for(let node=link.parentElement;node;node=node.parentElement)if(node.scrollHeight>node.clientHeight)scrollers.push([node,node.scrollTop]);
 document.getElementById('catalogCaseName').textContent=site.title||'시공사례';
 document.getElementById('catalogCaseMeta').textContent=[site.area,site.size].filter(Boolean).join(' · ');
 document.getElementById('catalogCaseOriginal').href=link.href;
 const urls=[...new Set([site.src,blogRecords[post]?.photo].filter(Boolean))];
 photo.alt=site.title||'시공사례';photo.referrerPolicy='no-referrer';
 const next=()=>{photo.hidden=!urls.length;if(urls.length)photo.src=urls.shift();else photo.removeAttribute('src')};
 photo.onerror=next;next();
 document.getElementById('catalogCaseBack').onclick=()=>dialog.close();
 dialog.addEventListener('close',()=>{
   photo.onerror=null;photo.removeAttribute('src');link.focus({preventScroll:true});
   for(const [node,y] of scrollers)node.scrollTop=y;
   window.scrollTo({left:originX,top:originY,behavior:'instant'});
 },{once:true});
 dialog.showModal();
}
function appendBlogLinks(parent,cases,productId,openProduct){
 const posts=casePosts(cases,productId);
 if(!posts.size){
  if(openProduct){
   const button=document.createElement('button');button.type='button';button.className='patternDetail';
   button.textContent='제품 사진 보기';button.onclick=openProduct;parent.append(button);
  }
  return;
 }
 const label='시공사례 '+posts.size+'건';
 function photo(post,site){
  const cached=site.manualBlog?undefined:window.MaruCaseThumbs?.[post];
  if(Number.isInteger(cached)){
   const thumb=document.createElement('span');
   thumb.className='caseMini caseSprite';
   thumb.style.backgroundPosition=(-56*(cached%12))+'px '+(-40*Math.floor(cached/12))+'px';
   thumb.setAttribute('aria-hidden','true');
   return thumb;
  }
  const img=document.createElement('img');
  img.className='caseMini';img.alt='';img.loading='lazy';img.decoding='async';img.referrerPolicy='no-referrer';
  const sources=[...new Set([site.src,site.manualBlog?'':blogRecords[post]?.photo].filter(Boolean))];
  if(sources.length){
   img.onerror=()=>{if(sources.length)img.src=sources.shift();else img.remove();};
   img.src=sources.shift();
   return img;
  }
  return document.createTextNode('');
 }
 const multiple=posts.size>1;
 const group=document.createElement(multiple?'details':'div');
 group.className='casePanel';
 if(multiple){
  const summary=document.createElement('summary');
  summary.textContent=label;
  group.append(summary);
 }
 for(const [post,site] of posts){
  const a=document.createElement('a');
  a.addEventListener('click',event=>{
   if(event.ctrlKey||event.metaKey||event.shiftKey||event.altKey)return;
   event.preventDefault();previewCase(a,site,post);
  });
  a.className='caseEntry';a.href='https://blog.naver.com/chonginmaru/'+post;
  a.target='_blank';a.rel='noopener noreferrer';
  const copy=document.createElement('span');
  if(!multiple){
   const count=document.createElement('strong');count.textContent=label;copy.append(count);
  }
  const name=document.createElement('span');name.textContent=site.title||'시공 현장';copy.append(name);
  const sourceCategory=blogRecords[post]?.sourceCategory;
  if(typeof sourceCategory==='string'&&sourceCategory.trim()){
   const category=document.createElement('small');category.textContent='블로그 분류 · '+sourceCategory;copy.append(category);
  }
  const installed=site.manualBlog?site.size:site.size||blogRecords[post]?.size;
  if(installed&&(site.approvedBlog||/1600|1,600|650/.test(installed))){
   const spec=document.createElement('small');spec.textContent='시공 당시 · '+installed;copy.append(spec);
  }
  a.append(photo(post,site),copy);group.append(a);
 }
 parent.append(group);
}
return {previousSize,sortCases,blogRecords,blogCases,connectedBlogPosts,catalogProducts,manualProducts,approvedItems,linkedProductIds,newestCases,caseCount,appendBlogLinks,sheet,csv,load,rebuild,fromSheet,lookup,tiles:()=>[...tiles.values()],statuses:()=>statuses.slice(),wood,ready:()=>ready};
})();
