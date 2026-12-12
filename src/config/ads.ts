/**
 * 앱인토스 인앱 광고 설정 (광고 그룹 ID를 관리하는 단일 지점)
 *
 * - 기본값은 앱인토스 콘솔 > 광고에서 발급받은 실제(live) 광고 그룹 ID예요.
 *   배너(리스트형) `사다리_배너`   → ait.v2.live.b1432c21e9dd450a
 *   전면형        `사다리_전면형` → ait.v2.live.ad097af8b38540e9
 * - 다른 광고 그룹으로 바꿔야 하면 아래 두 방법 중 하나만 하면 돼요.
 *   1) `.env.local` 같은 파일에 VITE_TOSS_BANNER_AD_GROUP_ID / VITE_TOSS_INTERSTITIAL_AD_GROUP_ID를 넣고 다시 빌드
 *   2) 이 파일의 기본값 문자열을 바꾸려는 ID로 교체
 * - 테스트용 ID(ait-ad-test-…)는 이 앱에서 쓰지 않아요. 실제 ID로만 확인·배포해 주세요.
 *   실제 ID는 토스 앱 안에서만 동작해요. (일반 브라우저·devtools 목에서는 광고가 붙지 않아요)
 */

type AdEnv = Record<string, string | undefined>;

function readEnv(): AdEnv {
  // Vite가 빌드할 때 import.meta.env를 주입해요. 노드 테스트 환경처럼 없을 때는 빈 값으로 다뤄요.
  try {
    return (import.meta as ImportMeta & { env?: AdEnv }).env ?? {};
  } catch {
    return {};
  }
}

function readValue(value: unknown): string | undefined {
  return typeof value === "string" && value.trim().length > 0 ? value.trim() : undefined;
}

const env = readEnv();

export const AD_GROUP_IDS = {
  /** 리스트형 배너 광고 그룹 ID (콘솔: 사다리_배너) */
  banner: readValue(env.VITE_TOSS_BANNER_AD_GROUP_ID) ?? "ait.v2.live.b1432c21e9dd450a",
  /** 전면형 광고 그룹 ID (콘솔: 사다리_전면형) */
  interstitial: readValue(env.VITE_TOSS_INTERSTITIAL_AD_GROUP_ID) ?? "ait.v2.live.ad097af8b38540e9",
} as const;

/** 전면 광고를 다시 노출하기까지의 최소 간격 (같은 사람에게 너무 자주 보여 주지 않도록 3분) */
export const INTERSTITIAL_COOLDOWN_MS = 3 * 60 * 1000;

/** 배너를 붙인 뒤 이 시간 동안 아무 이벤트도 오지 않으면 빈 영역을 숨겨요. */
export const BANNER_RENDER_TIMEOUT_MS = 10 * 1000;

/** 앱인토스 광고 에러 코드: 광고 재고 부족 (일시적) */
export const AD_ERROR_NO_FILL = 1003;

/** 앱인토스 광고 에러 코드: 광고가 제한된 지면 (운영 정책상 송출 불가 → 광고 영역을 숨기고 재시도하지 않음) */
export const AD_ERROR_LIMITED_PLACEMENT = 1005;

/** 배너 컨테이너 표준 높이 (앱인토스 가이드: 고정형 102px) */
export const BANNER_SLOT_HEIGHT = 102;

/** SDK가 던진 에러에서 앱인토스 광고 에러 코드만 뽑아요. 없으면 undefined */
export function readAdErrorCode(error: unknown): number | undefined {
  if (error && typeof error === "object" && "code" in error) {
    const code = (error as { code?: unknown }).code;
    if (typeof code === "number") return code;
  }
  return undefined;
}
