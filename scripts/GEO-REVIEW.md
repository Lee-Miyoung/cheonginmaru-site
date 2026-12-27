# 청인마루 GEO/AEO 검수본 (운영 미배포)

기준 main: befcdaf4c2143d59381c5afe7d34dce2a1e5a889 (2026-12-27).
- 운영 robots.txt: 모든 검색 에이전트 허용. 학습 허용 정책은 현 설정을 그대로 보존. 검색용 OAI-SearchBot / PerplexityBot / Googlebot과 모델 학습용 GPTBot / Google-Extended는 별도 정책임.
- 기존 홈페이지에 업체 구조화 데이터, 정적 구글 시트 시공카드 존재. 기존 SEO workflow는 index.html만 커밋하며 sitemap의 날짜 수정은 커밋 범위 밖임.
- 기존 sitemap은 두 URL. 신규 정적 페이지 8개를 추가하여 10개 URL로 구성.
- 검색 결과에 노출된 case-admin.html에 noindex,nofollow 추가. noindex는 접근 통제나 인증이 아님. 검색엔진 재수집 필요. 거래처/직원 페이지도 별도 인증·색인 검수 권장.
- 블로그 archive 944개, feed 40개, 관리자 승인 93개 (서로 중복 가능). 명시적인 인천 현장 + 관리자 승인 또는 본문 확인 및 제품 연결이 된 게시물 61개만 분류. 사진은 기존 사진선별 규칙을 변경하지 않고 원문 링크로 제공; 주소·동호수·개인정보·단가·토큰 미복제. 전체 물량이나 전체 시공실적과 동일하지 않음.
- 홈 페이지의 기존 디자인/스크립트 유지, CTA 1개와 구조화 데이터 ID 1개 추가. 지역 페이지는 별도 스타일과 정적 HTML로 제공.
- 외부 정보 확인: 공개 검색에서 당근의 09:00–18:00와 공식 전시장 10:00–17:00 불일치; 송도스토리 주소/전화 일치, 114는 건축자재판매 및 별도 대리점 표기가 있어 확인 필요, 사람인 업종 분류 확인 필요; 지도 조회에서 Flooring contractor와 영업시간/전화 확인. 네이버 플레이스/오늘의집 관리자 설정 직접 수정하지 않음.
- 검색에서 상단 노출 보장 없음. OpenAI 공식 봇 문서 https://developers.openai.com/api/docs/bots, Google https://developers.google.com/search/docs/fundamentals/ai-optimization-guide, Perplexity https://docs.perplexity.ai/docs/resources/perplexity-crawlers

## 검수 및 적용
1. python3 -m unittest discover -s scripts -p test_geo.py (4개 테스트)
2. python3 scripts/build-geo.py (동일 데이터 재생성 시 내용/lastmod 변화 없음)
3. GitHub 검수 브랜치의 변경 파일 확인, 모바일 실제 화면은 브라우저 실행 환경 제약으로 추가 검수 필요.
4. 승인 전 main 병합 금지. 병합 후 하루 1회(10:17 KST) GitHub Actions가 public archive/feed/approval만 읽고 cases 및 sitemap 변경만 커밋, 강제 푸시 없음. 기존 RSS 동기화/시트 SEO/사진 선별 자동화 수정하지 않음.
5. 관리자 승인 또는 새 글의 본문 검증이 마련되면 다음 실행에 반영. 인천 사례 기준 미달/기존 지역 페이지 증거 부족이면 중단하고 기존 파일 보존.
6. 운영 배포 이후 Search Console/네이버 서치어드바이저에 sitemap 갱신 요청, 사업자 플랫폼의 영업시간/업종/홈페이지 링크 통일. AI 응답에서 비브랜드 질문(인천 마루 시공업체, 송도 마루 비교, 청라 강마루 시공 등) 인용 여부와 유입 및 상담 수를 월 단위로 측정.
