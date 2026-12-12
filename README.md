# 당근 Biz Cold-Call Intel
정적 PWA. 샘플(가상) 데이터 + 공공 상가(상권)정보 CSV + 수동 조사 입력만 사용합니다. 모든 데이터는 이 기기 브라우저(IndexedDB/localStorage)에만 저장됩니다.
## GitHub Pages 배포
1. 새 저장소를 만들고 이 폴더의 모든 파일(.nojekyll 포함)을 루트에 푸시
2. Settings → Pages → Branch: main / (root) 저장
3. 1~2분 뒤 https://<계정>.github.io/<저장소>/ 접속
4. 모바일 브라우저 메뉴에서 "홈 화면에 추가"
5. 코드를 고친 뒤에는 sw.js의 CACHE_NAME 숫자를 올려 캐시를 갱신
