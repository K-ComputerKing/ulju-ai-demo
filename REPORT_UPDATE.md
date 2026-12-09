# 항공영상 기본 지도 및 PDF 점검보고서

기준: ULJU AI 대화형 홈페이지 + 서비스명·카카오톡 채팅 패치 적용본.
- VITE_VWORLD_API_KEY가 설정된 경우 시작 화면 및 새 대화에서 항공영상을 기본 선택. 키가 없으면 일반지도 선택. 기존 지도 전환 버튼 유지.
- 채팅에서 `삼남읍 점검보고서 작성`, `온양읍 점검보고서 작성` 또는 선택 후보의 `점검보고서 작성`을 요청하면 PDF 미리보기 화면을 즉시 표시.
- 전체화면 영상 비교와 상세정보의 AI 요약/점검관리에서도 PDF 열기 가능.
- 대표 사례 A/B 각각 A4 1쪽 PDF와 동일 내용을 담은 인쇄용 HTML을 제공. PDF 새 탭 및 다운로드를 지원하며 인쇄 버튼은 브라우저 인쇄 대화상자를 요청. 정확한 PDF 원본 출력은 PDF 새 탭에서 브라우저 PDF 뷰어의 인쇄 기능 사용. PDF 미리보기를 지원하지 않는 브라우저에서는 새 탭/다운로드 이용.
- PDF는 기존 시연용 데이터의 정적 문서로 실제 분석이나 동적 행정정보 생성 기능이 아님. 일반 후보 28개는 기존 간단 조회 유지. 카카오톡 연동 및 기존 영상 기능은 유지.
- Node.js 서버에 PDF MIME 타입과 바이트 범위 요청 지원 추가.

기존 프로젝트 루트에 덮어쓴 후 `npm run dev`로 확인. 기존 이미지 6장 필요. 새 패키지 설치 없음. 이후 `git add src/App.jsx src/FullscreenComparison.jsx src/InspectionReport.jsx src/InspectionReport.css server/start.mjs public/demo-reports REPORT_UPDATE.md`, 커밋, 푸시, Cloudtype 재배포.

검증: 수정 JSX ESLint 및 서버 구문 검사 통과, 실제 PDF A4 1쪽씩 생성 및 렌더링 확인. Chromium 환경의 접근 차단으로 실제 앱 화면 및 인쇄 대화상자 구동 테스트는 완료하지 못함.
