# 카카오톡 REST API 실발송 — 로컬 발표용 패치

이 ZIP의 파일을 이전 전체화면 버전 프로젝트 루트에 덮어씁니다. `node_modules`, 기존 `.env.local`, 위성영상은 유지하세요. 신규 패키지는 없습니다. `npm run dev`로만 동작하며 `npm run build`로 만든 정적 사이트나 preview에서는 동작하지 않습니다. 서버는 localhost:5173으로 제한합니다.

## 카카오디벨로퍼스 설정
1. https://developers.kakao.com/ 에서 앱 생성 또는 기존 앱 선택.
2. 앱 > 플랫폼 키 > REST API 키와 클라이언트 시크릿 확인. 시크릿 활성화 상태 유지.
3. 카카오 로그인 활성화. 해당 REST API 키의 리다이렉트 URI에 `http://localhost:5173/api/kakao/callback` 등록.
4. 카카오 로그인 > 동의항목 > 카카오톡 메시지 전송 (`talk_message`)을 이용 중 동의로 설정.
5. 앱 > 제품 링크 관리 > 웹 도메인에 메시지 링크 도메인 등록. 로컬 테스트 링크는 `http://localhost:5173` (카카오 콘솔에서 등록 가능한 경우). 휴대전화에서도 접속 가능한 링크를 쓰려면 본인이 관리하는 등록된 HTTPS 웹 도메인을 사용하세요.
6. 친구 발송 테스트의 경우 앱 멤버로 두 계정을 등록. 카카오 친구 관계, 양쪽 모두 동일 앱 연결 및 `friends`, `talk_message` 동의 필요. 친구목록 동의항목을 이용 중 동의로 설정. 운영 사용은 카카오 추가 기능 신청 및 심사 승인 필요.

## .env.local (기존 파일 맨 아래에 추가, 기존 VITE_VWORLD_API_KEY 유지)
```
KAKAO_REST_API_KEY=본인의_REST_API_키
KAKAO_CLIENT_SECRET=본인의_클라이언트_시크릿
KAKAO_MESSAGE_LINK=http://localhost:5173
```
메시지 링크를 변경하면 콘솔에 그 도메인도 등록해야 합니다. 위 값은 예시입니다. REST 키/시크릿/토큰을 채팅에 붙이지 마세요. VITE_ 접두사 사용 금지. .env.local 공유 금지.

## 실행
1. 기존 터미널에서 Ctrl+C로 중지, `npm run dev` 실행. 반드시 http://localhost:5173 사용.
2. 대표 후보 클릭 → 담당자에게 전송 → 나에게 보내기 → 카카오 로그인 (새 탭).
3. 동의 후 새 탭을 닫고 연결 상태 확인 → 수신 대상 및 내용 확인 체크 → 카카오톡 실제 발송. 휴대폰 나와의 채팅 확인.
4. 친구 테스트: 담당자 모드에서 다시 로그인(양쪽 동의항목) → 연결 상태 확인 → 친구 조회 → 수신자 선택 → 확인 체크 → 실제 발송. 수신자가 나오지 않으면 공식 튜토리얼의 앱 멤버 테스트 조건 확인.
5. 전송 오류가 나면 먼저 카카오톡에서 수신 여부를 확인한 뒤 재시도하세요. 응답이 유실될 수 있습니다.

## 구조와 제한
- Vite 개발 서버의 로컬 미들웨어가 OAuth 인가 코드 교환, 세션, 친구 조회, 실제 POST 전송 처리. HTTP-only SameSite=Lax 쿠키, OAuth state 검증, POST Origin 검사, 서버 측 후보 데이터 고정 및 중복 전송 제한.
- 토큰은 서버 메모리만 사용. 서버 재시작 또는 토큰/세션 만료 시 재로그인. 리프레시 토큰 저장/자동 갱신 미구현. 연결 해제는 로컬 세션 해제이며 카카오 앱 연결 끊기가 아님.
- 수신자 친구 목록 첫 페이지(최대 100명)만 표시. 전화번호 임의 발송/단체 채팅방/알림톡 아님. 기본 텍스트 200자 이내, 가상 분석임을 메시지에 명시.
- 실제 서비스 운영용 아님. 배포하려면 HTTPS, 별도 백엔드, 운영 인증/권한, 감사로그 및 보안 검토 필요. 메시지 링크는 로컬호스트일 경우 휴대전화에서 해당 PC로 연결되지 않음. 이미지 첨부/실제 보고서 링크 미구현.

## 공식 문서
https://developers.kakao.com/docs/ko/kakaotalk-message/rest-api
https://developers.kakao.com/docs/ko/tutorial/message
https://developers.kakao.com/docs/ko/kakaologin/rest-api
https://developers.kakao.com/docs/ko/message-template/default
