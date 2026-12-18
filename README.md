# RUSHDOWN · 러시다운

[게임 실행](https://sosokingsite.web.app/) · [자동 검사와 배포](../../actions)

세 곳의 경기장에서 여섯 선수가 싸우는 만화풍 브라우저 격투 게임입니다. 캐릭터별 전략과 판정은 [선수 및 팀전 기획서](docs/FIGHTERS.md)에 정리했습니다.

## 경기장 선택

시작 화면에서 경기장 사진을 누르거나 G를 누르세요. 사진을 고르고 **선택 완료**를 누르면 연습과 대전에 적용됩니다. 장소 선택창에서 방향키 또는 숫자 1, 2, 3으로도 고를 수 있습니다.

| 서울 루프탑 | 단풍 도장 | 부산 부두 |
| --- | --- | --- |
| ![달빛 아래 서울 야경](public/assets/seoul.webp) | ![단풍으로 물든 산속 도장](public/assets/maple.webp) | ![해 질 무렵의 항구](public/assets/harbor.webp) |
| 넓은 옥상에서 거리를 벌리고 링 아웃을 노립니다. | 링 아웃이 없습니다. 벽에 튕긴 상대에게 S로 추가타를 넣습니다. | 발판이 좁아 중앙 선점과 잡기가 중요합니다. |

공중 연속기는 가까이에서 **E → S → D** 순서로 입력합니다. 단풍 도장에서는 연습 모드의 **기술 시범 → 벽 반동 추가타**에서 벽 앞에 선 상대에게 S까지 한 번 더 넣는 4타를 볼 수 있습니다. 연습 중에는 일시 정지 메뉴에서 경기장이나 선수를 바꿀 수 있습니다.

## 처음 해 볼 때

1. 메인 화면에서 1대1, 2대2, 3대3과 상대 CPU 난이도를 선택합니다. 블루팀과 레드팀의 초상화가 있는 줄을 눌러 선수나 팀 편성을 바꿉니다. 바꿀 자리를 고른 다음 초상화를 누르고 선택 완료를 누릅니다.
2. 연습 모드에서는 각 팀의 첫 번째 선수만 나옵니다. 기술 시범에서 추천 연속기나 필살기를 고르면 느린 속도로 볼 수 있습니다. 한서윤은 D D D로 세 번 차고, 오강호는 가까이에서 S S D로 상대를 뒤로 넘깁니다. 리오는 S S D로 어퍼컷, 나린은 S S D로 무릎 공격을 넣습니다.
3. 실전은 블루팀의 노란 1P 선수를 직접 조작합니다. 동료와 레드팀은 CPU가 맡습니다. 팀전에서는 모든 선수가 동시에 싸웁니다. 탈락하면 자동으로 살아남은 팀원에게 넘어갑니다.
4. 상대의 체력을 다 깎으세요. 서울 루프탑과 부산 부두에서는 링 밖으로 밀어내도 됩니다. 60초 안에 상대 팀이 전부 탈락하면 승리합니다. 시간 종료 시 살아남은 팀원의 체력 합계를 비교합니다. 동점은 같은 라운드를 다시 치릅니다. 먼저 두 라운드를 이기면 경기가 끝납니다.

| 입력 | 동작 |
| --- | --- |
| 방향키 | 8방향 이동. 가까운 적을 자동으로 바라봅니다. |
| 같은 방향 두 번 | 짧은 대시. 공격과 막기로 이어갈 수 있습니다. |
| E / E S D | 띄우기 / 공중 연속기 |
| A / 방향키 + A | 회피. 맞기 직전에 누르면 자동 반격합니다. |
| W 누르기 | 정면 막기. 타격 직전에 누르면 방어 소모 없이 상대를 밀어냅니다. 유도의 잡기는 회피하세요. |
| S / D | 선수별 기본기와 연속기. 유도의 D는 잡기, 복싱의 D는 훅입니다. |
| Space | RUSH 100%일 때 필살기 |
| Q | 팀전에서 다음 팀원 조작 |
| Esc | 일시 정지, 재시작, 조작법, 메뉴로 복귀 |
| R / T / V | 연습에서 위치 초기화 / 상대 행동 전환 / 기술 시범 |
| M / F | 소리 / 전체 화면 전환 |
| Enter / P / H / C / G | 메인 메뉴에서 대전 / 연습 / 조작법 / 선수 선택 / 경기장 선택 |

터치 화면에서는 왼쪽 원형 패드와 오른쪽 버튼을 함께 씁니다. 팀원 교대 버튼은 경기 시간 아래에 있습니다. 여섯 선수를 한눈에 보려면 가로 화면을 추천합니다.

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
| public/src/rig.js, piece.js, martial.js | 입체 모델과 관절, 기술 동작과 역운동학 |
| public/src/toon.js, motion.js | 외곽선, 명암, 프레임 사이의 자세 보간 |
| public/src/records.js | 개인 성적 집계, 저장 자료 검증 |
| public/src/venues.js, venue-picker.js | 경기장 규칙과 선택 화면 |
| public/src/stage.js, decks.js, scenery.js | 발판과 바닥 무늬, 난간 및 주변 환경 |
| public/src/view.js | 카메라, 이펙트, 미니맵, WebGL 2 렌더링 |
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

캐릭터와 세 경기장의 발판, 난간 및 움직이는 효과는 이 프로젝트에서 코드로 구성했습니다. 타이틀 일러스트, 여섯 초상화와 세 경기장의 배경 그림은 이 게임을 위해 이미지 생성 도구로 제작했습니다. 소리와 음악은 Web Audio로 합성합니다.

- Three.js r172, MIT · [라이선스](public/vendor/three.LICENSE.txt)
- Pretendard ExtraBold 한글 서브셋, SIL OFL 1.1 · [라이선스](public/assets/arena.LICENSE.txt)
- Barlow Condensed ExtraBold Italic, SIL OFL 1.1 · [라이선스](public/assets/barlow.LICENSE.txt)
- Archivo Black, SIL OFL 1.1 · [라이선스](public/assets/archivo.LICENSE.txt)
