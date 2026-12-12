import test from "node:test";
import assert from "node:assert/strict";
import {
  AD_ERROR_LIMITED_PLACEMENT,
  AD_ERROR_NO_FILL,
  AD_GROUP_IDS,
  BANNER_SLOT_HEIGHT,
  INTERSTITIAL_COOLDOWN_MS,
  readAdErrorCode,
} from "../src/config/ads";
import { createInterstitialGate, shouldBlockInterstitial } from "../src/ads/interstitialGate";

test("광고 그룹 ID: 환경변수가 없으면 콘솔에서 발급한 실제(live) 광고 그룹 ID를 써요", () => {
  // 이 테스트는 VITE_TOSS_* 환경변수가 없는 상태(로컬·CI 기본)를 기준으로 해요.
  if (process.env.VITE_TOSS_BANNER_AD_GROUP_ID || process.env.VITE_TOSS_INTERSTITIAL_AD_GROUP_ID) return;
  // 사다리_배너 / 사다리_전면형 (앱인토스 콘솔 > 광고 > 광고 그룹)
  assert.equal(AD_GROUP_IDS.banner, "ait.v2.live.b1432c21e9dd450a");
  assert.equal(AD_GROUP_IDS.interstitial, "ait.v2.live.ad097af8b38540e9");
});

test("광고 그룹 ID는 실제(live) ID 형식을 따라요", () => {
  assert.match(AD_GROUP_IDS.banner, /^ait\.v2\.live\.[0-9a-f]{16}$/);
  assert.match(AD_GROUP_IDS.interstitial, /^ait\.v2\.live\.[0-9a-f]{16}$/);
});

test("광고 규격: 배너 높이 102px, 전면 쿨다운 3분", () => {
  assert.equal(BANNER_SLOT_HEIGHT, 102);
  assert.equal(INTERSTITIAL_COOLDOWN_MS, 3 * 60 * 1000);
});

test("광고 에러 코드 추출", () => {
  assert.equal(readAdErrorCode({ code: AD_ERROR_NO_FILL }), AD_ERROR_NO_FILL);
  assert.equal(readAdErrorCode({ code: "1003" }), undefined);
  assert.equal(readAdErrorCode(new Error("boom")), undefined);
  assert.equal(readAdErrorCode(null), undefined);
});

test("전면 게이트: 3분 쿨다운 안에서는 다시 시도하지 않아요", () => {
  const gate = createInterstitialGate(INTERSTITIAL_COOLDOWN_MS);
  const t0 = 1_000_000;
  assert.equal(gate.canAttempt(t0), true);
  gate.markAttempt(t0);
  assert.equal(gate.canAttempt(t0 + 1000), false);
  assert.equal(gate.canAttempt(t0 + INTERSTITIAL_COOLDOWN_MS - 1), false);
  assert.equal(gate.canAttempt(t0 + INTERSTITIAL_COOLDOWN_MS), true);
  gate.markAttempt(t0 + INTERSTITIAL_COOLDOWN_MS);
  assert.equal(gate.canAttempt(t0 + INTERSTITIAL_COOLDOWN_MS + 1000), false);
});

test("전면 게이트: 1005(제한된 지면)를 받으면 그 세션에서는 시도하지 않아요", () => {
  assert.equal(shouldBlockInterstitial({ code: AD_ERROR_LIMITED_PLACEMENT }), true);
  assert.equal(shouldBlockInterstitial({ code: AD_ERROR_NO_FILL }), false);
  assert.equal(shouldBlockInterstitial(new Error("network")), false);

  const gate = createInterstitialGate(0);
  assert.equal(gate.canAttempt(0), true);
  gate.block();
  assert.equal(gate.isBlocked(), true);
  assert.equal(gate.canAttempt(10 ** 9), false);
});
