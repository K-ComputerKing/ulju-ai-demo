# 울주AI · 분리 배포 안내

저장소 최상위에 package.json과 analysis 폴더가 있습니다. 기존 운영 main을 보존하려면 change-detection 브랜치에서 먼저 검증하세요. 두 서비스가 같은 코드를 보도록 브랜치를 지정합니다. 운영 중인 웹은 검증 후 반영하세요.

## 1. Python 서비스 ulju-ai-analysis

저장소 K-ComputerKing/ulju-ai-demo, 서브 디렉토리 analysis, Python 3.12, 포트 8000. 템플릿이 다른 저장소에 연결되어 있으면 먼저 확인하세요.

설치 명령
```
python -m pip install -r requirements.txt
```
시작 명령
```
python -m uvicorn main:app --host 0.0.0.0 --port 8000 --workers 1
```
환경변수 ANALYSIS_TOKEN에 임의의 64자리 16진수 문자열을 설정하세요. 생성 예시
```
python -c "import secrets; print(secrets.token_hex(32))"
```
배포 후 분석 서비스 주소에 /health 를 붙여 status가 ok, configured가 true인지 확인합니다. 도메인을 열지 않는 경우 서비스에 접근 가능한 내부 환경에서 확인하세요.

## 2. Node.js 웹

저장소 최상위, 서브 디렉토리 공란. 기존 웹 설정과 KAKAO_PUBLIC_ORIGIN 등 기존 변수 유지. 새 테스트 웹이면 해당 웹의 HTTPS 주소를 KAKAO_PUBLIC_ORIGIN으로 지정합니다. Node 24에서 npm ci --include=dev, npm run build, npm start 순서로 실행합니다. Port와 PORT를 일치시킵니다. 기본값은 8080입니다. npm run dev는 Python 중계 경로를 제공하지 않습니다.

웹 서버에만 다음 환경변수를 추가합니다.
- ANALYSIS_URL은 웹 서버에서 접근 가능한 분석 서비스 기본 주소입니다. 외부 연결은 HTTPS를 쓰고 경로나 /detect를 넣지 마세요.
- ANALYSIS_TOKEN은 Python과 동일한 값입니다.
- ANALYSIS_PASSWORD는 위 생성 명령을 다시 실행해 얻은 별개의 값입니다. 웹 화면에서 분석 담당자가 입력합니다.

세 변수에 VITE_ 접두사를 붙이지 말고 Git에 올리지 마세요. 키와 비밀번호는 ZIP에 없습니다. 접근을 제한한 테스트 환경에 사용하고 공개 업무 서비스 전에는 사용자별 인증, 요청 제한과 접근 기록 정책을 마련하세요.

## 3. 동작 확인

변화 탐지 → 삼남읍 모의 영상 → Python 서버에서 분석 체크 → 분석 비밀번호 입력 → 변화 탐지 실행. PNG와 CSV를 확인합니다. 체크 해제 시 기존 브라우저 처리로 돌아갑니다.

분석 요청은 웹 POST /api/analysis/detect → Python POST /detect 순서로 전달됩니다. 2~8장, 한 장당 최대 400만 화소, 요청 전체 최대 24 MiB, 동시 분석 한 건입니다. 요청 처리 중 임시 파일이 생성될 수 있습니다. 장기 보관 기능은 없습니다. 413은 요청 크기, 429는 처리 중, 502는 분석 서버 연결, 503은 환경변수를 확인하세요.

같은 범위와 해상도로 정렬된 RGB 사진을 준비하세요. 실제 전송 전 모의 영상으로 검증하세요. 현재 버전은 픽셀 비교용입니다. 브이월드 과거 영상 수집, 자동 정합, GPT 분류, 지적도 매칭은 포함하지 않습니다.
