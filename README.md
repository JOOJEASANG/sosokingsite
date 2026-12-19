# RUSHDOWN · 러시다운

[게임 실행](https://sosokingsite.web.app/) · [자동 검사와 배포](../../actions)

세 곳의 경기장에서 한서윤(태권도)과 오강호(유도)가 싸우는 2D 만화풍 1대1 격투 게임입니다. 기존 3D 캐릭터와 관절 인형 실험은 종료하고, 두 선수의 셀 애니메이션을 한 동작씩 제작합니다. 이전 소스와 팀전 기획은 Git 기록에 유지됩니다.

## 셀 애니메이션 개발

[개발 기록](docs/CEL-ANIMATION.md)

기본 주소에서 2D 일러스트 대전을 실행할 수 있습니다. 두 선수의 기존 원화 12개 자세를 바탕으로 첫 전용 기술인 한서윤의 기본 발차기(D)를 8개의 연속 원화로 연결했습니다. 원화의 지지 발을 같은 위치에 정렬하고 기존 60Hz 판정의 준비·타격·복귀 구간에 맞춰 재생합니다. 다른 동작과 오강호는 아직 이전 원화 키 포즈를 사용합니다. WebGL과 Canvas 모두 동일한 일러스트 셀만 그립니다. 3D 캐릭터 모델 생성 및 대체 렌더링은 제거했습니다.

## 경기장 선택

시작 화면에서 경기장 사진을 누르거나 G를 누르세요. 사진을 고르고 **선택 완료**를 누르면 연습과 대전에 적용됩니다. 장소 선택창에서 방향키 또는 숫자 1, 2, 3으로도 고를 수 있습니다.

| 서울 루프탑 | 단풍 도장 | 부산 부두 |
| --- | --- | --- |
| ![달빛 아래 서울 야경](public/assets/seoul.webp) | ![단풍으로 물든 산속 도장](public/assets/maple.webp) | ![해 질 무렵의 항구](public/assets/harbor.webp) |
| 넓은 옥상에서 거리를 벌리고 링 아웃을 노립니다. | 링 아웃이 없습니다. 벽에 튕긴 상대에게 S로 추가타를 넣습니다. | 발판이 좁아 중앙 선점과 잡기가 중요합니다. |

공중 연속기는 가까이에서 **E → S → D** 순서로 입력합니다. 단풍 도장에서는 연습 모드의 **기술 시범 → 벽 반동 추가타**에서 벽 앞에 선 상대에게 S까지 한 번 더 넣는 4타를 볼 수 있습니다. 연습 중에는 일시 정지 메뉴에서 경기장이나 선수를 바꿀 수 있습니다.

## 처음 해 볼 때

1. 한서윤과 오강호 중 조작할 선수를 선택하고 CPU 난이도와 경기장을 정합니다.
2. 연습 모드에서 D로 한서윤의 기본 발차기, S로 지르기, W로 막기를 시험합니다.
3. 실전에서 선택한 선수를 직접 조작합니다. 상대방은 CPU입니다.
4. 상대의 체력을 다 깎거나 링 밖으로 밀어내 승리하세요. 시간 종료 시 남은 체력으로 판정합니다.

| 입력 | 동작 |
| --- | --- |
| 방향키 | 8방향 이동. 가까운 적을 자동으로 바라봅니다. |
| 같은 방향 두 번 | 짧은 대시. 공격과 막기로 이어갈 수 있습니다. |
| E / E S D | 띄우기 / 공중 연속기 |
| A / 방향키 + A | 회피. 맞기 직전에 누르면 자동 반격합니다. |
| W 누르기 | 정면 막기. 타격 직전에 누르면 방어 소모 없이 상대를 밀어냅니다. 유도의 잡기는 회피하세요. |
| S / D | 선수별 기본기와 연속기. 한서윤의 D는 발차기, 오강호의 D는 잡기입니다. |
| Space | RUSH 100%일 때 필살기 |
| Esc | 일시 정지, 재시작, 조작법, 메뉴로 복귀 |
| R / T / V | 연습에서 위치 초기화 / 상대 행동 전환 / 기술 시범 |
| M / F | 소리 / 전체 화면 전환 |
| Enter / P / H / C / G | 메인 메뉴에서 대전 / 연습 / 조작법 / 선수 선택 / 경기장 선택 |

터치 화면에서는 왼쪽 원형 패드와 오른쪽 버튼을 함께 씁니다. 화면을 더 넓게 보려면 가로 화면을 추천합니다.

## 개인 기록

메인 화면 하단에서 개인 기록을 열면 승률, 최다 연승, 공격 피해, 정확한 막기, 방식·선수·경기장별 성적, 최근 10경기가 보입니다. 한 경기에서 여러 선수를 조작하면 선수별 승패에는 각각 기록됩니다. 연습과 중도 종료는 제외합니다. 기존 경기 기록은 서울 루프탑으로 이어집니다. 전적과 팀 편성, 경기장 및 설정은 해당 브라우저의 localStorage에 저장됩니다. 실제 사람 간 온라인 대전과 계정 간 동기화는 지원하지 않습니다.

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
| public/src/roster.js, selection.js | 선수와 기술표, 팀 편성, 조작 안내 |
| public/src/illustration.js, motion.js | 2D 셀 선택, 프레임 사이의 위치 보간 |
| public/src/records.js | 개인 성적 집계, 저장 자료 검증 |
| public/src/venues.js, venue-picker.js | 경기장 규칙과 선택 화면 |
| public/src/stage.js, decks.js, scenery.js | 발판과 바닥 무늬, 난간 및 주변 환경 |
| public/src/view.js | 카메라, 이펙트, 미니맵, WebGL 2 렌더링 |
| public/src/software.js | WebGL 2를 쓸 수 없을 때 경기장과 그림자를 그리는 Canvas 렌더러 |
| public/src/main.js, sound.js | 화면 및 입력, 기록 저장, Web Audio 음향 |
| tests | 판정, 콤보, 승패, 원화 셀 선택, 배포 파일 검사 |

## 배포와 이전

현재 기본 프로젝트는 `.firebaserc`의 `projects.default`에서 한 번만 설정합니다. `firebase.json`은 기본 Hosting 사이트에 `public` 디렉터리를 배포합니다. PR에서는 검사만 실행하며 main에 푸시하면 검사 성공 후 GitHub Actions가 배포합니다. 배포 후에는 기본 주소의 HTML과 주요 스크립트, 스타일 파일이 해당 커밋의 파일과 일치하는지 자동으로 대조합니다. AI 콘텐츠 발행 예약, 외부 AI API 호출, 계정이나 클라우드 데이터베이스 연동은 없습니다.

새 프로젝트로 이동할 때는 다음 순서로 진행합니다.

1. 새 GitHub 저장소와 새 Firebase 프로젝트를 만들고 Firebase Hosting을 활성화합니다. 기존 저장소의 현재 main 소스를 복사합니다. 이전 커밋 기록까지 필요한 경우 main 브랜치를 새 원격 저장소에 푸시할 수 있습니다.
2. **새 저장소에서만** `.firebaserc`의 `projects.default`를 새 프로젝트 ID로 변경합니다. README 시작 부분의 링크도 새 사이트 주소로 바꿉니다. 게임 소스에는 프로젝트 ID가 들어 있지 않습니다.
3. 새 프로젝트의 Hosting 배포 권한을 갖는 서비스 계정 정보를 새 저장소의 Actions Secret `FIREBASE_SERVICE_ACCOUNT`로 설정합니다. 기존 저장소는 `FIREBASE_SERVICE_ACCOUNT_SOSOKINGSITE`도 지원합니다. 인증 파일은 저장소에 커밋하지 않습니다.
4. 첫 배포 후 새 주소에서 연습 모드와 일반 대전을 확인한 다음 기존 호스팅의 유지 여부를 결정합니다. 사이트 주소가 달라지면 브라우저에 저장된 전적도 별도로 관리됩니다.

[Firebase CLI 프로젝트 관리](https://firebase.google.com/docs/cli/#project_aliases) · [Firebase Hosting과 GitHub Actions](https://firebase.google.com/docs/hosting/github-integration)

## 사용 자료

세 경기장의 발판, 난간 및 움직이는 효과는 이 프로젝트에서 코드로 구성했습니다. 타이틀·캐릭터 일러스트와 세 경기장의 배경 그림은 이 게임을 위해 이미지 생성 도구로 제작했습니다. 소리와 음악은 Web Audio로 합성합니다.

- Three.js r172, MIT · [라이선스](public/vendor/three.LICENSE.txt)
- Pretendard ExtraBold 한글 서브셋, SIL OFL 1.1 · [라이선스](public/assets/arena.LICENSE.txt)
- Barlow Condensed ExtraBold Italic, SIL OFL 1.1 · [라이선스](public/assets/barlow.LICENSE.txt)
- Archivo Black, SIL OFL 1.1 · [라이선스](public/assets/archivo.LICENSE.txt)
