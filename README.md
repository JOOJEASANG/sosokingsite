# RUSHDOWN · 러시다운

[게임 실행](https://sosokingsite.web.app/) · [자동 검사와 배포](../../actions)

서울의 야간 옥상에서 볼트와 레이즈가 맞붙는 브라우저용 3D 격투 게임입니다. 플레이어가 파란색 볼트를 조작합니다. 상대는 난이도 3단계의 CPU입니다. 60초 동안 상대의 체력을 소진시키거나 경기장 밖으로 밀어내면 한 라운드를 가져갑니다. 시간이 끝나면 남은 체력으로 판정합니다. 동점은 같은 라운드를 다시 치릅니다. 먼저 두 라운드를 이기면 경기가 끝납니다.

## 처음 해 볼 때

1. 연습 모드에서 **S → S → D**를 빠르게 눌러 보세요. 두 번 치고 발차기로 밀어냅니다. **S → D → D**는 상대를 띄우고 마무리합니다.
2. **R**로 시작 위치로 돌아옵니다. ‘상대 행동’을 발차기로 바꾸면 회피를 연습할 수 있습니다. 발이 닿기 직전에 **A**를 누르면 자동 반격합니다.
3. 연습에서는 필살기 게이지가 항상 채워집니다. **Space**로 돌진해 보세요. 실전에서는 공격을 주고받아 게이지를 채웁니다.

| 입력 | 동작 |
| --- | --- |
| 방향키 | 8방향 이동. 공격할 때 자동으로 상대를 바라봅니다. |
| A / 방향키 + A | 뒤로 피하기 / 지정한 방향으로 피하기 |
| S / D | 주먹 / 발차기 |
| Space | RUSH 100%일 때 필살기 |
| Esc | 일시 정지, 재시작, 메뉴로 복귀 |
| R / T | 연습에서 위치 초기화 / 상대 행동 전환 |
| M / F | 소리 / 전체 화면 전환 |
| Enter / P / H | 메인 메뉴에서 대전 / 연습 / 조작법 |

터치 화면에서는 왼쪽 원형 패드와 오른쪽 버튼을 함께 씁니다. 전적과 난이도 및 음향 설정은 해당 브라우저의 localStorage에만 저장됩니다. 실제 사람 간 온라인 대전과 계정 동기화는 지원하지 않습니다.

## 개발 및 검증

Node.js 22 이상에서 아래 명령으로 실행합니다. 브라우저에서 [로컬 게임](http://127.0.0.1:8080)을 엽니다. ES 모듈을 사용하므로 HTML 파일을 직접 여는 대신 웹 서버로 실행합니다.

```sh
npm test
npm start
```

런타임에 필요한 라이브러리, 그림, 서체가 모두 public에 들어 있습니다. 기본 실행과 테스트에는 별도 패키지 설치가 필요 없습니다. Three.js를 갱신할 때만 package.json의 버전을 수정하고 npm install 및 npm run vendor로 모듈 두 개와 라이선스를 갱신한 다음 다시 테스트합니다.

| 파일 | 담당 기능 |
| --- | --- |
| public/src/combat.js | 초당 60회 독립 시뮬레이션, 입력 대기열, 기술별 판정 및 CPU |
| public/src/rig.js | 입체 모델과 관절, 동작별 역운동학 |
| public/src/stage.js, view.js | 옥상, 카메라, 이펙트, 미니맵, WebGL 2 렌더링 |
| public/src/software.js | WebGL 2를 쓸 수 없을 때 같은 입체 모델을 그리는 Canvas 렌더러 |
| public/src/main.js, sound.js | 화면 및 입력, 기록 저장, Web Audio 음향 |
| tests | 판정, 콤보, 승패, 모델 좌표, 배포 파일 검사 |

## 배포와 이전

현재 기본 프로젝트는 `.firebaserc`의 `projects.default`에서 한 번만 설정합니다. `firebase.json`은 기본 Hosting 사이트에 `public` 디렉터리를 배포합니다. PR에서는 검사만 실행하며 main에 푸시하면 검사 성공 후 GitHub Actions가 배포합니다. 배포 후에는 기본 주소의 HTML과 주요 스크립트, 스타일 파일이 해당 커밋의 파일과 일치하는지 자동으로 대조합니다. AI 콘텐츠 발행 예약, 외부 AI API 호출, 계정이나 클라우드 데이터베이스 연동은 없습니다.

새 프로젝트로 이동할 때는 다음 순서로 진행합니다.

1. 새 GitHub 저장소와 새 Firebase 프로젝트를 만들고 Firebase Hosting을 활성화합니다. 기존 저장소의 현재 main 소스를 복사합니다. 이전 커밋 기록까지 필요한 경우 main 브랜치를 새 원격 저장소에 푸시할 수 있습니다.
2. **새 저장소에서만** `.firebaserc`의 `projects.default`를 새 프로젝트 ID로 변경합니다. README 시작 부분의 링크도 새 사이트 주소로 바꿉니다. 게임 소스에는 프로젝트 ID가 들어 있지 않습니다.
3. 새 프로젝트의 Hosting 배포 권한을 갖는 서비스 계정 정보를 새 저장소의 Actions Secret `FIREBASE_SERVICE_ACCOUNT`로 설정합니다. 기존 저장소는 `FIREBASE_SERVICE_ACCOUNT_SOSOKINGSITE`도 지원합니다. 인증 파일은 저장소에 커밋하지 않습니다.
4. 첫 배포 후 새 주소에서 연습 모드와 일반 대전을 확인한 다음 기존 호스팅의 유지 여부를 결정합니다. 사이트 주소가 달라지면 브라우저에 저장된 전적도 별도로 관리됩니다.

[Firebase CLI 프로젝트 관리](https://firebase.google.com/docs/cli/#project_aliases) · [Firebase Hosting과 GitHub Actions](https://firebase.google.com/docs/hosting/github-integration)

## 사용 자료

캐릭터와 옥상 경기장은 이 프로젝트에서 코드로 구성했습니다. 타이틀 일러스트와 서울 야경은 이 게임을 위해 이미지 생성 도구로 제작했습니다. 소리와 음악은 Web Audio로 합성합니다.

- Three.js r172, MIT · [라이선스](public/vendor/three.LICENSE.txt)
- Pretendard ExtraBold 한글 서브셋, SIL OFL 1.1 · [라이선스](public/assets/arena.LICENSE.txt)
- Barlow Condensed ExtraBold Italic, SIL OFL 1.1 · [라이선스](public/assets/barlow.LICENSE.txt)
- Archivo Black, SIL OFL 1.1 · [라이선스](public/assets/archivo.LICENSE.txt)
