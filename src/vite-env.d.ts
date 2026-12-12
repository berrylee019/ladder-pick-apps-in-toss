/// <reference types="vite/client" />

interface ImportMetaEnv {
  /** 앱인토스 콘솔에서 발급받은 리스트형 배너 광고 그룹 ID (없으면 src/config/ads.ts의 실제 ID) */
  readonly VITE_TOSS_BANNER_AD_GROUP_ID?: string;
  /** 앱인토스 콘솔에서 발급받은 전면형 광고 그룹 ID (없으면 src/config/ads.ts의 실제 ID) */
  readonly VITE_TOSS_INTERSTITIAL_AD_GROUP_ID?: string;
}

interface ImportMeta {
  readonly env: ImportMetaEnv;
}
