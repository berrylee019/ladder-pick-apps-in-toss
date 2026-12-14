import test from "node:test";
import assert from "node:assert/strict";
import {
  REVIEW_SESSION_KEY,
  createTossGrowth,
  sanitizeParams,
} from "../src/analytics/tossGrowth";

/**
 * 성장 도구 래퍼 점검 (간편 사다리 추첨)
 *
 * - 토스 앱 밖·미지원 환경·SDK 오류에서도 예외가 새어 나오지 않는지
 * - 리뷰 요청이 한 세션에 한 번만 나가는지
 * 를 가짜 SDK로 확인해요.
 */

type LogCall = { log_name: string; log_type: string; params: Record<string, unknown> };

function fakeStorage(seed: Record<string, string> = {}) {
  const map = new Map<string, string>(Object.entries(seed));
  return {
    map,
    getItem: (key: string) => (map.has(key) ? (map.get(key) as string) : null),
    setItem: (key: string, value: string) => {
      map.set(key, value);
    },
  };
}

function fakeAnalytics() {
  const calls: LogCall[] = [];
  return {
    calls,
    log: (params: LogCall) => {
      calls.push(params);
      return Promise.resolve();
    },
  };
}

function fakeReview(options: { supported?: boolean | (() => boolean); fail?: boolean } = {}) {
  const calls: number[] = [];
  const supported = options.supported ?? true;
  const request = Object.assign(
    async () => {
      calls.push(Date.now());
      if (options.fail) throw new Error("review bridge failed");
    },
    {
      isSupported: () => {
        if (typeof supported === "function") return supported();
        return supported;
      },
    },
  );
  return { calls, request };
}

const wait = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

test("trackEvent: log_name·log_type·params 를 앱인토스 계약대로 넘겨요", () => {
  const analytics = fakeAnalytics();
  const growth = createTossGrowth({ analytics, review: null, storage: fakeStorage() });

  growth.trackEvent("ladder_result_revealed", { participant_count: 4 });

  assert.deepEqual(analytics.calls, [
    { log_name: "ladder_result_revealed", log_type: "event", params: { participant_count: 4 } },
  ]);
});

test("trackEvent: log_type 을 지정할 수 있고, params 가 없으면 빈 객체를 넘겨요", () => {
  const analytics = fakeAnalytics();
  const growth = createTossGrowth({ analytics, review: null, storage: fakeStorage() });

  growth.trackEvent("ladder_screen", undefined, "screen");
  assert.deepEqual(analytics.calls[0], { log_name: "ladder_screen", log_type: "screen", params: {} });
});

test("trackEvent: string·number·boolean 이 아닌 값은 params 에서 걸러요", () => {
  const cleaned = sanitizeParams({
    ok: "value",
    count: 3,
    flag: true,
  } as never);
  assert.deepEqual(cleaned, { ok: "value", count: 3, flag: true });

  // 런타임에 섞여 들어온 null·객체도 버려요.
  const messy = sanitizeParams({ a: "keep", b: null, c: { x: 1 } } as never);
  assert.deepEqual(messy, { a: "keep" });
});

test("trackEvent: SDK 가 없는 환경에서도 예외 없이 넘어가요", () => {
  const growth = createTossGrowth({ analytics: null, review: null, storage: fakeStorage() });
  assert.doesNotThrow(() => growth.trackEvent("anything", { a: 1 }));

  const partial = createTossGrowth({ analytics: {} as never, review: null, storage: fakeStorage() });
  assert.doesNotThrow(() => partial.trackEvent("anything"));
});

test("trackEvent: SDK 가 던진 예외가 앱으로 새지 않아요", () => {
  const growth = createTossGrowth({
    analytics: {
      log: () => {
        throw new Error("bridge not ready");
      },
    },
    review: null,
    storage: fakeStorage(),
  });
  assert.doesNotThrow(() => growth.trackEvent("ladder_result_revealed"));
});

test("trackEvent: 거부된 Promise 도 조용히 넘어가요", async () => {
  const growth = createTossGrowth({
    analytics: { log: () => Promise.reject(new Error("network")) },
    review: null,
    storage: fakeStorage(),
  });
  growth.trackEvent("ladder_result_revealed");
  await wait(0);
  assert.ok(true);
});

test("trackEvent: log_name 이 비면 SDK 를 부르지 않아요", () => {
  const analytics = fakeAnalytics();
  const growth = createTossGrowth({ analytics, review: null, storage: fakeStorage() });
  growth.trackEvent("");
  assert.equal(analytics.calls.length, 0);
});

test("triggerReviewOnce: 지원되면 한 번 요청하고 세션에 표시해요", async () => {
  const review = fakeReview({ supported: true });
  const storage = fakeStorage();
  const growth = createTossGrowth({ analytics: null, review, storage });

  assert.equal(await growth.triggerReviewOnce("ladder_result_revealed"), true);
  assert.equal(review.calls.length, 1);
  assert.equal(storage.map.get(REVIEW_SESSION_KEY), "ladder_result_revealed");
});

test("triggerReviewOnce: 같은 세션에서 두 번 요청하지 않아요", async () => {
  const review = fakeReview({ supported: true });
  const growth = createTossGrowth({ analytics: null, review, storage: fakeStorage() });

  await growth.triggerReviewOnce("ladder_result_revealed");
  await growth.triggerReviewOnce("ladder_result_revealed");
  await growth.triggerReviewOnce("ladder_reshuffle");

  assert.equal(review.calls.length, 1);
  assert.equal(growth.hasRequestedReview(), true);
});

test("triggerReviewOnce: 새 인스턴스(화면 재진입)라도 같은 세션이면 요청하지 않아요", async () => {
  const review = fakeReview({ supported: true });
  const storage = fakeStorage();

  await createTossGrowth({ analytics: null, review, storage }).triggerReviewOnce("ladder_result_revealed");
  const again = await createTossGrowth({ analytics: null, review, storage }).triggerReviewOnce(
    "ladder_result_revealed",
  );

  assert.equal(again, false);
  assert.equal(review.calls.length, 1);
});

test("triggerReviewOnce: 저장소가 없어도 한 인스턴스에서 한 번만 요청해요", async () => {
  const review = fakeReview({ supported: true });
  const growth = createTossGrowth({ analytics: null, review, storage: null });

  await growth.triggerReviewOnce("ladder_result_revealed");
  await growth.triggerReviewOnce("ladder_result_revealed");

  assert.equal(review.calls.length, 1);
});

test("triggerReviewOnce: 미지원(isSupported=false)이면 부르지 않고 세션 표시도 남기지 않아요", async () => {
  const review = fakeReview({ supported: false });
  const storage = fakeStorage();
  const growth = createTossGrowth({ analytics: null, review, storage });

  assert.equal(await growth.triggerReviewOnce("ladder_result_revealed"), false);
  assert.equal(review.calls.length, 0);
  assert.equal(storage.map.has(REVIEW_SESSION_KEY), false);
});

test("triggerReviewOnce: isSupported 가 던져도 조용히 건너뛰어요", async () => {
  const review = fakeReview({
    supported: () => {
      throw new Error("window is not defined");
    },
  });
  const growth = createTossGrowth({ analytics: null, review, storage: fakeStorage() });

  assert.equal(await growth.triggerReviewOnce("ladder_result_revealed"), false);
  assert.equal(review.calls.length, 0);
});

test("triggerReviewOnce: Review.request 실패도 밖으로 던지지 않아요", async () => {
  const review = fakeReview({ supported: true, fail: true });
  const growth = createTossGrowth({ analytics: null, review, storage: fakeStorage() });

  assert.equal(await growth.triggerReviewOnce("ladder_result_revealed"), false);
  assert.equal(review.calls.length, 1);
});

test("triggerReviewOnce: Review 자체가 없으면 요청하지 않아요", async () => {
  const growth = createTossGrowth({ analytics: null, review: null, storage: fakeStorage() });
  assert.equal(await growth.triggerReviewOnce("ladder_result_revealed"), false);
});

test("scheduleReviewOnce: 잠깐 뒤에 한 번만 요청해요", async () => {
  const review = fakeReview({ supported: true });
  const growth = createTossGrowth({ analytics: null, review, storage: fakeStorage() });

  growth.scheduleReviewOnce("ladder_result_revealed", 20);
  growth.scheduleReviewOnce("ladder_result_revealed", 20);
  assert.equal(review.calls.length, 0);

  await wait(80);
  assert.equal(review.calls.length, 1);
});
