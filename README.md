# 사다리 게임 (앱인토스 미니앱)

순수 클라이언트 앱입니다. 서버·저장 없이 이 기기에서만 사다리를 만들고, 결과는 사다리를 타며 하나씩 공개돼요.
React 19 + Vite 6 + `@apps-in-toss/web-framework` 3.13.

## 개발 · 검증

```bash
npm install
npm run dev        # vite dev (앱인토스 SDK는 devtools 목이 흉내 냅니다)
npm run typecheck  # tsc --noEmit
npm test           # node:test (사다리 로직 4개 + 광고 설정/게이트/사전 안내 조건 8개)
npm run build      # vite build && ait build  →  ladder-pick-tool.ait 생성
npm run deploy     # ait deploy (콘솔 업로드)
```

## 앱인토스 등록 정보

- 설정 파일: `apps-in-toss.config.ts`
  - `appName: 'ladder-pick-tool'` — **앱인토스 콘솔에 등록한 appName과 글자 하나까지 같아야 합니다.** 다르면 콘솔 값으로 고쳐 주세요.
  - `webBundleDir: 'dist'` (Vite 빌드 산출물 폴더)
  - 내비게이션 바: 뒤로가기·제목 사용, 홈 버튼 없음, 라이트 테마
  - 웹뷰: 바운스·당겨서 새로고침 끔(한 화면 게임)
- 브랜드명·아이콘·검수 문구는 콘솔에서 관리합니다. 등록 문구는 "친구·동료와 점심/커피/당번을 정하는 도구"로 쓰고, '내기·돈·복불복 사행' 표현은 피하세요.
- 하단 Safe Area는 `SafeArea.get()` / `SafeArea.subscribe()`로 읽어 앱 셸 하단 여백에 적용하고, 일반 브라우저(값을 못 읽는 환경)에서는 20px로 대체합니다.

## 인앱 광고

| 지점 | 방식 | 파일 |
| --- | --- | --- |
| 화면 맨 아래(Safe Area 위) | 리스트형 배너 100% × 102px | `src/components/AdBanner.tsx` |
| 한 판의 결과가 모두 공개된 직후(한 판당 1회, 3분 쿨다운) | 전면형 | `src/ads/useFullScreenAd.ts`, `src/pages/Play.tsx` |

### 전면 광고 사전 안내 (심사 대응)

전면 광고는 **한 판의 결과가 모두 공개되는 순간**(‘모두 공개’ 버튼 또는 마지막 이름 공개)에 한 번 나옵니다.
심사에서 "유저가 예상하기 어려운 시점에 광고가 노출된다"는 사유로 반려되지 않도록, 광고가 나오는 화면에 미리 알리는 문구를 둡니다.

- **참여자 버튼 영역 바로 위** 안내 줄(`.adnotice`, `.chipsarea`): `광고 안내` 배지 + "마지막 참여자를 선택하거나 ‘모두 공개’를 누르면 짧은 광고가 표시될 수 있어요."
  (참여자 이름 버튼 바로 위에 붙여, 이름을 누르기 전에 화면에서 먼저 읽히게 합니다.)
- **미공개 참여자가 딱 1명만 남은 상태의 그 버튼**에 이름 아래 배지(`.chip-ad` + `.adsub`): `광고 안내`
  (그 버튼을 누르면 한 판이 끝나 전면 광고가 바로 이어질 수 있는 유일한 버튼입니다. 조건은 `src/ads/interstitialNotice.ts`의 `interstitialNoticeIndex()`로 계산하고 `test/ads.test.ts`에서 검증합니다.)
- ‘모두 공개’ 버튼 라벨 아래 배지(`.sub-stack` + `.adsub`): `광고 안내`

광고 지점이나 문구를 바꿔 문구가 실제 노출 지점과 어긋나게 되면, 안내 문구도 같이 맞춰 주세요.

### 광고 그룹 ID

기본값은 콘솔에서 발급받은 실제(live) 광고 그룹 ID입니다. (`src/config/ads.ts`)

| 지면 | 광고 그룹 이름 | ID |
| --- | --- | --- |
| 배너(리스트형) | 사다리_배너 | `ait.v2.live.b1432c21e9dd450a` |
| 전면형 | 사다리_전면형 | `ait.v2.live.ad097af8b38540e9` |

다른 광고 그룹으로 바꿔야 하면 둘 중 하나만 하면 됩니다.

1. `.env.example`을 `.env.local`로 복사해 값을 채우고 다시 빌드
   ```bash
   VITE_TOSS_BANNER_AD_GROUP_ID=ait.v2.live....
   VITE_TOSS_INTERSTITIAL_AD_GROUP_ID=ait.v2.live....
   ```
2. 또는 `src/config/ads.ts`의 기본값 문자열을 바꾸려는 ID로 교체

실제 ID는 토스 앱 안에서만 동작합니다(일반 브라우저·devtools 목에서는 광고가 붙지 않음).
광고가 없거나 실패하면(미지원·초기화 실패·재고 부족 1003·제한된 지면 1005·네트워크 오류) 배너 영역은
빈 박스 없이 숨겨지고, 전면 광고는 조용히 건너뛰어 게임 동작을 막지 않습니다.
