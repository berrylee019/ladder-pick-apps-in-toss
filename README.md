# 사다리 게임 (앱인토스 미니앱)
순수 클라이언트 앱(서버·저장 없음). React + Vite. 생활 법정 계산기 때와 같은 순서로 진행하세요.

1. 이 폴더에서 `npm install`, `npm test`(4개 통과), `npm run dev`로 확인
2. `npm install @apps-in-toss/web-framework` 후 `npx ait init` → 생성된 설정 파일의 appName을 콘솔에 등록한 값과 동일하게, webBundleDir은 `dist`
3. `npm run build` → 번들 업로드 → 토스 앱에서 테스트 → 검수 요청
4. 콘솔 등록 문구는 "친구·동료와 점심/커피/당번을 정하는 도구"로 쓰고, '내기·돈·복불복 사행' 표현은 피하세요.
