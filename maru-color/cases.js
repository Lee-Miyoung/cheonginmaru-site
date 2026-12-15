// 청인마루 공개 시공사례와 비교 제품의 연결 목록. 제품 ID, 원본 사진, 블로그 글 번호를 함께 검수합니다.
// 이름만 같은 다른 제품이나 폭은 자동으로 연결하지 않습니다.
window.MaruCases = (() => {
  'use strict';
  const patterns = {
    5020:{"band":165,"series":"동화 진 테라 161","name":"허니"},
    5021:{"band":165,"series":"동화 진 테라 161","name":"바닐라"},
    5022:{"band":165,"series":"동화 진 테라 161","name":"캐러멜"},
    2123:{"band":165,"series":"구정 그랜드 텍스쳐 165","name":"브라이트 오크"},
    2117:{"band":165,"series":"구정 그랜드 텍스쳐 165","name":"애비뉴"},
    2124:{"band":165,"series":"구정 그랜드 텍스쳐 165","name":"본 오크"},
    2162:{"band":165,"series":"구정 그랜드 텍스쳐 165","name":"로그 브라운"},
    1201:{"band":190,"series":"노바 플로","name":"샬롯그레이"},
    1144:{"band":190,"series":"노바 플로","name":"멜로우오크"},
    1143:{"band":190,"series":"노바 플로","name":"애프터눈오크"},
    1145:{"band":190,"series":"노바 플로","name":"시그니처오크"},
    2174:{"band":200,"series":"구정 블론테","name":"엘리엇 오크"},
    2128:{"band":200,"series":"구정 블론테","name":"브라이트 오크"},
    2127:{"band":200,"series":"구정 블론테","name":"본 오크"},
    30302:{"band":200,"series":"동화 듀오 텍스쳐 맥스","name":"돌체 내추럴"},
    30306:{"band":200,"series":"동화 듀오 텍스쳐 맥스","name":"브램튼 내추럴"},
    36003:{"band":190,"series":"동화 진 테라 맥스","name":"내추럴"},
    1193:{"band":165,"series":"노바 블랙라벨","name":"클래시월넛"},
    1182:{"band":165,"series":"노바 블랙라벨","name":"벨라오크"},
    1187:{"band":165,"series":"노바 블랙라벨","name":"블랑오크"},
    1248:{"band":165,"series":"노바 블랙라벨","name":"오드페일"},
    1190:{"band":165,"series":"노바 블랙라벨","name":"남산오크"},
    1186:{"band":165,"series":"노바 블랙라벨","name":"미스틱그레이"},
    1189:{"band":165,"series":"노바 블랙라벨","name":"헬렌티크"},
    1176:{"band":165,"series":"노바 블랙라벨","name":"솔티"},
    1194:{"band":165,"series":"노바 블랙라벨","name":"뮤트브라운"},
    1251:{"band":165,"series":"노바 블랙라벨","name":"나잇포그"},
    10533:{"band":165,"series":"한솔 SB강 165","name":"밸리내추럴"},
    713:{"band":165,"series":"동화 강 텍스쳐","name":"리네아 내추럴"}
  };
  const projects = [
    {"ids":[5020],"title":"경기도 안산시 단원구 대부동동 단독주택","image":"portfolio_060.jpg","post":"223724320087"},
    {"ids":[5020],"title":"인천 연수구 송도동 자이하버뷰 1단지","image":"portfolio_062.jpg","post":"223201917411","size":"길이 표기 차이 · 블로그 1,215mm / 홈페이지 1,205mm"},
    {"ids":[5020],"title":"인천 서구 청라동 메이루즈아파트","image":"portfolio_065.jpg","post":"223521944591","size":"길이 표기 차이 · 블로그 1,215mm / 홈페이지 1,205mm"},
    {"ids":[5020],"title":"경북 경주시 강동면 안계리 단독주택","image":"portfolio_064.jpg","post":"223218522278","size":"길이 표기 차이 · 블로그 1,215mm / 홈페이지 1,205mm"},
    {"ids":[5020],"title":"경북 청도군 이서면 칠곡리 단독주택","image":"portfolio_069.jpg","post":"223154556724","size":"길이 표기 차이 · 블로그 1,215mm / 홈페이지 1,205mm"},
    {"ids":[5021],"title":"경기도 화성시 장지동 2층 단독주택","image":"portfolio_061.jpg","post":"223832315246"},
    {"ids":[5021],"title":"강원도 철원 동송읍 이길리 단독주택","image":"portfolio_063.jpg","post":"223272772751","size":"길이 표기 차이 · 블로그 1,215mm / 홈페이지 1,205mm"},
    {"ids":[5021],"title":"인천 서구 청라 한라비발디 39평형","image":"portfolio_066.jpg","post":"223124245335","size":"길이 표기 차이 · 블로그 1,215mm / 홈페이지 1,205mm"},
    {"ids":[5022],"title":"여주 점동면 장안리 단독주택","image":"portfolio_068.jpg","post":"223098123572","size":"길이 표기 차이 · 블로그 1,215mm / 홈페이지 1,205mm"},
    {"ids":[5022],"title":"경기도 여주시 북내면 단독주택","image":"portfolio_067.jpg","post":"224068815367","size":"길이 표기 차이 · 블로그 1,215mm / 홈페이지 1,205mm"},
    {"ids":[2123],"title":"경기도 안양시 만안구 안양동 주공뜨란채","image":"portfolio_0026.jpg","post":"223565992417"},
    {"ids":[2117],"title":"경기도 안양시 평촌동 인덕원 대림2차","image":"portfolio_0025.jpg","post":"223819463442"},
    {"ids":[2124],"title":"인천 연수구 송도 글로벌캠퍼스 푸르지오","image":"portfolio_57.jpg","post":"224355095311"},
    {"ids":[2124],"title":"서울시 성동구 왕십리 센트라스","image":"portfolio_0024.jpg","post":"223307409510"},
    {"ids":[2162],"title":"청주시 청원구 오창읍 단독주택","image":"portfolio_0021.jpg","post":"224054970281"},
    {"ids":[2162],"title":"충남 아산시 송악면 단독주택","image":"portfolio_0022.jpg","post":"223881990880"},
    {"ids":[1201],"title":"서울 광진구 광장극동2차","image":"portfolio_029.jpg","post":"223682432334"},
    {"ids":[1144],"title":"전북 김제시 공덕면 제말리 단독주택","image":"portfolio_77.jpg","post":"224463770822","size":"시공 길이 1,900mm · 현장 폭 미확인","installedSpec":"시공 길이 1,900mm"},
    {"ids":[1143],"title":"경기 고양시 일산 위시티 57평형","image":"portfolio_65.jpg","post":"224391730490","extraImage":"portfolio_67.jpg"},
    {"ids":[1143],"title":"평택 포송읍 석정리 2층단독주택","image":"portfolio_027.jpg","post":"223174786802","area":"1층 바닥에 시공"},
    {"ids":[1143],"title":"서울 종로구 옥인동 다가구주택 5세대","image":"portfolio_028.jpg","post":"223055813733"},
    {"ids":[1143],"title":"청주 흥덕구 송절동 단독주택","image":"portfolio_026.jpg","post":"224135134412"},
    {"ids":[1145],"title":"경기도 여주시 상동 단독주택","image":"portfolio_020.jpg","post":"224329869127","extraImage":"portfolio_04.jpg","size":"시공 길이 1,600mm · 비교 제품 1,900mm"},
    {"ids":[1145],"title":"경기도 양평군 청운면 단독주택","image":"portfolio_024.jpg","post":"223505372888","size":"시공 길이 1,600mm · 비교 제품 1,900mm"},
    {"ids":[1145],"title":"경기도 부천 상동 진달래마을 대우 푸르지오 49평형","image":"portfolio_022.jpg","post":"223656535333","size":"시공 길이 1,600mm · 비교 제품 1,900mm"},
    {"ids":[1145],"title":"인천 영종도 하늘도시 우미린 아파트","image":"portfolio_025.jpg","post":"223277139685","size":"시공 길이 1,600mm · 비교 제품 1,900mm"},
    {"ids":[1145],"title":"경기도 광명시 철산푸르지오하늘채","image":"portfolio_023.jpg","post":"223590524822","size":"시공 길이 1,600mm · 비교 제품 1,900mm"},
    {"ids":[1145],"title":"용인시 처인구 모현읍 초부리 단독주택","image":"portfolio_021.jpg","post":"223859083310","area":"지상층 방에 시공","size":"시공 길이 1,600mm · 비교 제품 1,900mm"},
    {"ids":[2174],"title":"전북 전주 송천동 단독주택","image":"portfolio_28.jpg","post":"224187488662","extraImage":"portfolio_017.jpg"},
    {"ids":[2174],"title":"하남시 미사강변스타힐스아파트","image":"portfolio_014.jpg","post":"223867578403"},
    {"ids":[2128],"title":"서울시 성동구 행당 한진타운","image":"portfolio_016.jpg","post":"223570082760"},
    {"ids":[2127],"title":"강원 춘천 석사동 단독주택","image":"portfolio_78.jpg","post":"224469876596"},
    {"ids":[2127],"title":"서울 압구정동 현대7차 51평형","image":"portfolio_015.jpg","post":"223213070444"},
    {"ids":[30302],"title":"인천 연수구 송도 더샵 마스터뷰 21단지","image":"portfolio_013.jpg","post":"224252924960","extraImage":"portfolio_18.jpg"},
    {"ids":[30302],"title":"인천 서구 청라풍경채","image":"portfolio_011.jpg","post":"223791954121"},
    {"ids":[30302],"title":"서울 중구 신당동 남산타운아파트","image":"portfolio_010.jpg","post":"224008865313"},
    {"ids":[30306],"title":"인천 부평구 삼산타운1단지 24평 아파트","image":"portfolio_54.jpg","post":"224352109468","extraImage":"portfolio_03.jpg","extraPost":"224336288940"},
    {"ids":[36003],"title":"인천 송도 베르디움더퍼스트 호반1차","image":"portfolio_012.jpg","post":"224154515576"},
    {"ids":[1193],"title":"경기 안양시 힐스테이트평촌역더퍼스트","image":"portfolio_071.jpg","post":"223533360191"},
    {"ids":[1193],"title":"분당 정자동 카페","image":"portfolio_070.jpg","post":"223077527904"},
    {"ids":[1193],"title":"경기도 군포시 당정동 당정마을엘지아파트","image":"portfolio_073.jpg","post":"223458868419"},
    {"ids":[1193],"title":"인천 송도더샵하버뷰 15단지","image":"portfolio_072.jpg","post":"222725210435","area":"안방에 클래시월넛 시공"},
    {"ids":[1182],"title":"경기도 화성시 새솔동 단독주택 2,3층","image":"portfolio_50.jpg","post":"223338490374"},
    {"ids":[1182],"title":"인천 옹진군 영흥면 내리 단독주택","image":"portfolio_49.jpg","post":"223233761955"},
    {"ids":[1182],"title":"경기도 과천 단독주택","image":"portfolio_48.jpg","post":"223810443363"},
    {"ids":[1187],"title":"충남 금산군 추부면 단독주택","image":"portfolio_43.jpg","post":"224014124566"},
    {"ids":[1187],"title":"경기도 용인시 처인구 이동읍 서리 단독주택","image":"portfolio_41.jpg","post":"223265664393"},
    {"ids":[1187],"title":"경기 김포시 월곶면 군하리 한옥 독채","image":"portfolio_46.jpg","post":"224113988561","area":"한식 시공"},
    {"ids":[1187],"title":"충북 충주시 교현동 1층 상가","image":"portfolio_42.jpg","post":"223390122396"},
    {"ids":[1187],"title":"전라남도 곡성군 석곡면 단독주택","image":"portfolio_47.jpg","post":"223999084829"},
    {"ids":[1187],"title":"충남 아산시 탕정면 매곡리 단독주택","image":"portfolio_44.jpg","post":"223254831456","area":"다락방에 블랑오크 시공"},
    {"ids":[1248],"title":"고양시 창릉 호반 써밋 아파트","image":"portfolio_40.jpg","post":"224300102601"},
    {"ids":[1190],"title":"전남 담양 단독주택","image":"portfolio_25.jpg","post":"224203641909"},
    {"ids":[1186],"title":"경기 김포 사우동","image":"portfolio_16.jpg","post":"224254587725"},
    {"ids":[1189],"title":"김포 운양 전원마을 2단지 33평형","image":"portfolio_15.jpg","post":"224255630395"},
    {"ids":[1176],"title":"인천 송도 웰카운티 3단지","image":"portfolio_12.jpg","post":"224270889444"},
    {"ids":[1194],"title":"충북 제천 단독주택","image":"portfolio_69.jpg","post":"224405271916"},
    {"ids":[1251],"title":"인천 검단 미래지향","image":"portfolio_70.jpg","post":"224400948210"},
    {"ids":[10533],"title":"인천 송도 에듀포레푸르지오","image":"portfolio_08.jpg","post":"224293539080","size":"길이 표기 차이 · 블로그 1,205mm / 홈페이지 1,200mm"},
    {"ids":[713],"title":"인천 연수구 송도 더샵그린스퀘어 38평형","image":"portfolio_58.jpg","post":"224362748135"},
    {"ids":[1193,1187],"title":"충청북도 영동군 용산면 단독주택","image":"portfolio_45.jpg","post":"223708519797","area":"바닥은 블랑오크, 단상은 클래시월넛"}
  ];
  const byId = new Map(), byCard = new Map();
  for (const site of projects) {
    site.src = '/images/portfolio/' + site.image;
    for (const id of site.ids) {
      if (!byId.has(id)) byId.set(id, []);
      byId.get(id).push(site);
    }
    byCard.set(site.image + '/' + site.post, site);
    if (site.extraImage) byCard.set(site.extraImage + '/' + (site.extraPost || site.post), site);
  }
  function forCard(image, href) {
    if (!image || !href) return;
    try {
      const u = new URL(href);
      if (!['m.blog.naver.com','blog.naver.com'].includes(u.hostname)) return;
      const post = u.pathname.match(/^\/chonginmaru\/(\d+)\/?$/i)?.[1] ||
        (u.searchParams.get('blogId')?.toLowerCase() === 'chonginmaru' && u.searchParams.get('logNo'));
      return byCard.get(image.split('/').pop() + '/' + post);
    } catch { return; }
  }
  return {forCard, patterns, forProduct:id=>{if(!byId.has(id))byId.set(id,[]);return byId.get(id);},setProduct:(id,items)=>{if(!byId.has(id))byId.set(id,[]);byId.get(id).splice(0,Infinity,...items);}};
})();
