# Cloudtype 배포 (카카오 REST API)
기존 로컬 개발: npm run dev (localhost:5173). 실제 배포는 정적 web 대신 Node.js 서비스가 필요합니다. 기존 서비스는 삭제하지 말고 새 서비스에서 먼저 검증하세요.
- GitHub: K-ComputerKing/ulju-ai-demo, main
- Node.js 22.12 이상 (22 LTS 최신 패치 또는 24 LTS)
- 설치: npm ci --include=dev
- 빌드: npm run build
- 시작: npm start
- 포트: 8080 (PORT=8080)
- 환경변수 VITE_VWORLD_API_KEY: 기존 키 (빌드 단계에 설정)
- KAKAO_REST_API_KEY / KAKAO_CLIENT_SECRET: 실제 키 (서버 환경변수, VITE_ 접두사 금지)
- KAKAO_PUBLIC_ORIGIN: 실제 공개 HTTPS 주소, 경로 없이
- KAKAO_MESSAGE_LINK: 같은 공개 HTTPS 주소
카카오디벨로퍼스 REST API 키의 리다이렉트 URI에 공개 주소 + /api/kakao/callback 추가. 기존 로컬 주소는 유지. 제품 링크 관리 웹 도메인에도 공개 주소 추가. talk_message 동의 설정. 친구 발송은 friends 및 권한/양쪽 동의 필요.
배포 후 공개 주소/api/kakao/status 에서 configured:true 확인. 나에게 보내기부터 테스트. 로그인 완료 후 연결 상태 확인, 수신자 확인 체크, 실제 발송. 로그인 실패 시 표시되는 오류 코드 확인.
세션은 단일 프로세스 메모리에 저장되므로 재시작 시 재로그인. 공개 서비스에서 실제 업무 사용 전 접근 제어, 세션 저장소, 감사 로그와 발송 제한 추가 필요. 실제 카카오 인증과 Cloudtype 배포는 미검증. 모든 메시지와 영상은 시연용으로 표시됩니다.
