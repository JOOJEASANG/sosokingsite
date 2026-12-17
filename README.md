# 소소킹 SOSOKING STUDIO
창작소 / 공작소 두 메뉴로 구성한 독립 AI 매거진. 창간호 14편은 ChatGPT가 작성한 시범 데이터이며 실제 3개 API 공동 생성은 아닙니다. 썸네일은 추상 SVG입니다.

## 실행
`python -m http.server 8000 -d public` 후 localhost:8000 접속.
Firebase 프로젝트/사이트 ID: sosokingsite. `firebase deploy --only hosting --project sosokingsite` 로 수동 배포 가능합니다 (CLI 인증 필요).

## 자동 운영 활성화
GitHub Settings > Secrets and variables > Actions:
- Secrets: FIREBASE_SERVICE_ACCOUNT_SOSOKINGSITE (새 프로젝트 전용 배포 서비스 계정 JSON), GEMINI_API_KEY, ANTHROPIC_API_KEY, OPENAI_API_KEY
- Variables: GEMINI_MODEL, ANTHROPIC_MODEL, OPENAI_MODEL (각 계정에서 사용 가능한 텍스트 모델 ID; OpenAI는 Chat Completions JSON mode 지원 모델)
- Actions > SOSOKING publication > Run workflow (generate 선택 시 실제 API 호출/요금 발생).
- 스케줄: 매일 한국시간 오전 6:15 (GitHub 스케줄 실행 지연 가능).
- Gemini 기획 → Claude 비평 → OpenAI 편집 → Claude 발행 심사 → 콘텐츠 JSON 검증 및 저장 → Firebase 배포. 하루 2편, 같은 날 중복 생성 방지. 오류 시 새 원고 미발행. AI 검토가 완벽한 안전성을 보장하지는 않음.
- API 키는 브라우저 코드에 넣지 않습니다. 제공된 Firebase 웹 설정은 향후 Auth/Firestore 추가 시 사용하며 현재 정적 콘텐츠는 Hosting에 저장됩니다.
- API별 과금 한도를 설정하고 Actions를 필요 시 중지할 수 있습니다. 모델 ID는 운영 중 변경될 수 있습니다.
- 현재 회원/댓글/공동 게시판/투표 및 실시간 AI 이미지 생성은 미구현. 기존 소소킹의 데이터 이전은 수행하지 않습니다.
