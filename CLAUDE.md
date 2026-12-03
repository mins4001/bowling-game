# 볼링 게임 — 인수인계

- 만든 날: 2026-12-03
- 소개: 「핀 크래시(Pin Crash)」 3D 볼링 게임에 맞드라이브 캐릭터를 넣은 버전. 투구 스타일 4종(클래식·크랭커·투핸드·덤리스). 아대볼러는 2026-12-03 대표님 지시로 제거.
- 저장소: https://github.com/mins4001/bowling-game (공개, main). 플레이 주소(깃허브 페이지, main 루트): https://mins4001.github.io/bowling-game/ → `game/`으로 이동. 푸시하면 1~2분 뒤 반영.
- 원본: (원본은 대표님이 준 zip: `/home/osea/osea/uploads/2026-12-03/1796225798284-pincrash-netlify.zip`, Netlify 정적 배포용)

## 지금 상태 (2026-12-03)
- `game/` = 캐릭터 버전 결과물(정적 파일 그대로 배포 가능). 원본은 1인칭, 지금은 3인칭(볼러 오른쪽 어깨 너머, 왼손이면 반대편).
- 단일 파일 게임: `game/index.html` 안에 CSS·HTML·JS 모듈이 다 있음(three.js 0.160 + Rapier 물리, CDN).
- **수정 방식: 원본 index.html에 `tools/patch.py`로 패치**를 다시 입히는 구조. 캐릭터 코드 본체는 `tools/bowler.js`.
  - 다시 만들기: 원본을 풀어 둔 뒤 `python3 -I tools/patch.py <원본 index.html> game/index.html tools/bowler.js`
  - 패치는 원본 문자열을 정확히 1번씩 찾아 바꿈. 원본이 바뀌면 어느 줄이 안 맞는지 에러로 알려줌.
- 자세 사진(3시점): `tools/pc_studio.js` — 스타일마다 가로 8자세 × 세로 정면·오른쪽 옆·뒤, 흰 배경. `STS=twohand KEYS=top V=front,side,back,q D=150 OV='{json}'`(자세 값 시험 덮어쓰기, `BOWLER.poses`), 결과에 왼손-공 거리·공 높이/위치 출력. 테스트 사본은 `/tmp/pc_rebuild.sh`.
- 화면 검증: `tools/shot.js`(puppeteer-core + 시스템 Chrome, 소프트웨어 GL). `game/`을 `python3 -m http.server 8765`로 띄우고 `node shot.js out.png s_swing.js` (ST=스타일). puppeteer-core는 /tmp/pcshot에 설치했었음.

## 캐릭터·스타일 구조
- 캐릭터 모델: 맞드라이브 테섭 「선수」 `assets/p3d/stick.glb`와 같은 파일(md5 동일)을 `game/bowler.glb`로 둠(849KB, 뼈 41개). 배포 때 index.html 옆에 꼭 같이 올려야 함. 못 불러오면 도형 캐릭터로 대체.
- 모습(2026-12-03 대표님 선택 「선수 + 맞드라이브 3D 머리·헤어·색 칠하기」): 맞드라이브 `p3d-parts.js`(v1130a, 카툰 덩어리 머리)를 **그대로 복사**해 `game/p3d-parts.js`로 둠 → 배포 때 같이 올려야 함. 못 불러오면 트리포 원래 모습(보라 옷).
  - `bowler.js`의 `mdLook`·`mdBody`가 맞드라이브 `p3d-stick.js`의 prepBody·partsSet을 옮긴 것: 툰 명암, 텍스처 보라·주황·흰 칸을 유니폼 색으로 다시 칠하기, 모델 머리 정점을 숨기고 Head 뼈에 3D 머리(얼굴)·헤어(hair:std)·헤어밴드.
  - 유니폼: 맞드라이브 기본 t8(888TTC KOREA) 색 `KIT`(상의 #0d0d0f, 소매 #141416, 테두리 #f2f2f2, 반바지 #3a3f52). 가슴·등 로고는 아직 없음.
  - 모델 머리 정점 숨기기(`HM.hide`)는 새 머리(mkParts·parts.set)가 성공한 뒤에만 실행. 실패하면 새 머리를 버리고 원래 머리 유지(2026-12-03 도윤 지적 반영, 부품 없음·생성 예외 둘 다 확인).
  - three 0.160엔 `getComponent`가 없어 mdLook 첫머리에서 보충(BufferAttribute·InterleavedBufferAttribute).
  - 맞드라이브 쪽 파일이 바뀌면 다시 복사해야 함(자동 연동 아님).
- 구조: 보이지 않는 관절 뼈대(`j.*`, 치수는 모델 관절에서 잼, 키 66인치)로 자세 계산 → `retarget()`이 볼러 기준 좌표에서 모델 뼈(Waist·NeckTwist01·팔·다리)로 회전을 옮김. 모델 A자 팔은 `setFromUnitVectors`로 보정. 왼손은 root.scale.x=-1.
- 자세: 4스텝 키프레임 `address→push→down→top`(손가락을 당기는 양) `→drive→release`(미는 양) `→follow→finish`(던진 뒤). 팔 각도 `sh`(앞뒤)·`ab`(벌림)는 **몸(골반) 기준 = 바닥 기준**. `armQ()`가 몸 기준 방향을 상체 회전만큼 되돌려 어깨에 넣으므로, 상체를 숙이거나 어깨를 열어도(twist) 스윙 면은 레인과 나란히 남음(2026-12-03 뼈대 재작성 — 전에는 twist가 팔까지 돌려 투핸드 공이 몸 왼쪽으로 넘어갔음). 어깨 열기는 80° 안팎까지(100° 넘으면 공이 왼쪽으로 넘어감). 모티브: 클래식=Walter Ray Williams Jr.·Norm Duke, 크랭커=Pete Weber·Robert Smith, 투핸드=Jason Belmonte·Kyle Troup, 덤리스=특정 선수 없음.
- 파울 선: 레인 y=0(화면 z=0). 매 프레임 양발 끝(`j.toeR/L`)에서 `SHOE_TIP`(2.3인치, 모델 신발이 뼈대 발끝보다 2.05인치 앞)을 뺀 실제 신발 앞끝이 z<1인치면 몸을 뒤로 물림(`FOUL_GAP`). 던진 뒤 슬라이드는 2인치. 스킨 메시 꼭짓점으로 잰 결과(2026-12-03, 4스타일×양손) 신발 앞끝은 항상 선 뒤 1.24인치 이상. 측정 스크립트 `tools/pc_shoe.js`.
- 투핸드 왼손: 백스윙 동안 왼손 목표를 공 중심에서 왼어깨 쪽·위로 BALL_R+2인치에 두고, 근사 IK 오차를 4번 반복 보정. IK는 팔꿈치 방향 힌트(`ELH`: 아래·바깥·앞)로 팔이 몸통을 뚫지 않고 **가슴 앞을 지나** 공을 덮게 함(대표님 지시 「왼손이 앞쪽으로 와서 뒤로 올라가야」). 측정상 왼손목-공 중심 6.2~6.3인치(공 표면에 닿음)로 탑까지 유지, 오른손·왼손 모드 모두 확인(2026-12-03). 측정 `HAND=-1 node shot_r.js out.png tools/pc_lh.js`.
- 상대 스타일 정규화: `normSt()` — 값이 왔는데 지원 안 하면(adae 등) 클래식, 필드가 없으면(구버전) 마지막 값. 점검 `tools/pc_adae.js`(테스트 사본에 `window.__setSpec` 필요, /tmp/pc_rebuild.sh가 넣어 줌).
- 점검 장치: `BOWLER.debug({st, swing, hand})` / `debug({st, thrown: 초, hand})`로 자세 고정, `BOWLER.state`. `hand`(-1=왼손)는 조준·투구 후 둘 다 적용(2026-12-03 도윤 지적 전에는 조준 단계가 `settings.hand`만 읽었음). 자세 사진 스크립트는 /tmp/pc_gal.js(테스트 사본에 `window.__g` 추가 필요).
- 결과 반응: 스트라이크/스페어=뒤돌아 만세, 7핀 이상·스페어 일부=주먹, 그 외=머리 감싸기.
- 스타일 효과(`STYLES`): RPM 배수·축 가감·속도 배수·흔들림 배수. 플라스틱 공은 스타일 무관 직구.
  | 스타일 | RPM | 축 | 속도 | 흔들림 |
  |---|---|---|---|---|
  | 클래식 | ×0.86 | -6° | ×1.00 | ×0.75 |
  | 크랭커 | ×1.25 | +4° | ×1.05 | ×1.2 |
  | 투핸드 | ×1.40 | +10° | ×1.02 | ×1.15 |
  | 덤리스 | ×1.32 | +8° | ×0.96 | ×1.3 |
- 예전에 아대볼러(`adae`)로 저장된 설정·구버전 상대가 보낸 `adae`는 클래식으로 처리됨.
- UI: 하단 칩 「스타일」→ 고르기 시트. `settings.style`에 저장. 회전 패널 숫자는 스타일 적용 값.
- 온라인: 던진 기록에 `style`을 실어 보냄(구버전 상대는 무시). 빌드 번호 261203.1200.
- 관전(2026-12-03 도윤 검토 반영): 조준 메시지 `aim`에 `st`(스타일)·`hd`(손잡이)·`ph`(스윙 단계)를 추가. 관전 중 캐릭터는 상대 스타일·손잡이·스윙으로 움직이고, 투구·리플레이는 `params.hand`로 방향과 릴리스 위치를 계산. 카메라 옆자리도 `BOWLER.hand`(지금 보이는 볼러) 기준. 구버전·AI 상대처럼 `ph`가 없으면 `sw`만으로 백스윙 표시, 스타일은 마지막으로 받은 값(없으면 클래식).
- 상대 초기화(2026-12-03 도윤 재검토 반영): `BOWLER.resetOpp()`가 `B.oppSt`·`B.oppHand`·관전 스윙을 비움. 호출 위치는 `joinMatch` 시작, `netLeaveMatch`, `playTourMatch`. 토너먼트 AI 조준(`showAim`)의 `specAim`에 `hd: sh.p.hand` 전달.
- 아직 안 한 것: 구버전·신버전 혼합 실접속 검증, 저사양 실기기 성능 측정.

## 규칙
- 맞드라이브 저장소·DB·배포와 섞지 않는다. (캐릭터 모양만 맞드라이브 디자인을 참고)
- 배포·DB 권한은 대표님이 정해 주실 때까지 없다.
