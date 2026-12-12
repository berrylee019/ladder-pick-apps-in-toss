import { defineConfig } from "@apps-in-toss/web-framework/config";

/**
 * 앱인토스 SDK 3.x 설정 파일 (granite.config.ts를 대체해요)
 *
 * - appName은 앱인토스 콘솔에 등록한 값과 글자 하나까지 같아야 해요.
 *   콘솔의 appName이 'ladder-pick-tool'이 아니면 이 값을 콘솔 값으로 고쳐 주세요.
 * - 브랜드명·아이콘은 콘솔에서 관리해요.
 * - webBundleDir는 Vite 빌드 결과물 폴더(dist)예요.
 */
export default defineConfig({
  appName: "ladder-pick-tool",
  webBundleDir: "dist",
  // 사다리 화면은 한 화면짜리 게임이라 당겨서 새로고침·바운스는 꺼요.
  webView: {
    bounces: false,
    pullToRefreshEnabled: false,
    overScrollMode: "content",
  },
  // 앱인토스 기본 내비게이션 바: 설정 화면의 제목과 뒤로가기를 그대로 써요.
  navigationBar: {
    withBackButton: true,
    withHomeButton: false,
    withTitle: true,
    transparentBackground: false,
    theme: "light",
  },
  permissions: [],
});
