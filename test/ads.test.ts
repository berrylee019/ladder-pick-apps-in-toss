import test from "node:test";
import assert from "node:assert/strict";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import {
  AD_ERROR_LIMITED_PLACEMENT,
  AD_ERROR_NO_FILL,
  AD_GROUP_IDS,
  BANNER_SLOT_HEIGHT,
  INTERSTITIAL_COOLDOWN_MS,
  readAdErrorCode,
} from "../src/config/ads";
import { createInterstitialGate, shouldBlockInterstitial } from "../src/ads/interstitialGate";
import { interstitialNoticeIndex, willShowInterstitialOnNextReveal } from "../src/ads/interstitialNotice";
import { ParticipantChips } from "../src/components/ParticipantChips";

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

// ── 참여자 버튼 '광고 안내' 배지 조건 (Play.tsx) ────────────────────────────────
test("미공개 참여자가 1명만 남으면 그 버튼을 누를 때 전면 광고가 이어질 수 있어요", () => {
  assert.equal(willShowInterstitialOnNextReveal([false, false, false]), false);
  assert.equal(willShowInterstitialOnNextReveal([true, false, false]), false);
  assert.equal(willShowInterstitialOnNextReveal([true, true, false]), true);
  assert.equal(willShowInterstitialOnNextReveal([true, true, true]), false);
  // 참여자가 1명뿐인 판은 처음부터 마지막 1명 상태예요.
  assert.equal(willShowInterstitialOnNextReveal([false]), true);
});

test("'광고 안내' 배지는 마지막 1명 버튼에만 붙고, 사다리를 타는 동안에는 붙지 않아요", () => {
  assert.equal(interstitialNoticeIndex([false, false, false], null), null);
  assert.equal(interstitialNoticeIndex([true, true, false], null), 2);
  assert.equal(interstitialNoticeIndex([false, true, true], null), 0);
  // 결과가 모두 공개된 뒤에는 붙일 버튼이 없어요.
  assert.equal(interstitialNoticeIndex([true, true, true], null), null);
  // 애니메이션이 도는 동안(running !== null)에는 배지를 바꾸지 않아요.
  assert.equal(interstitialNoticeIndex([true, true, false], 2), null);
});

test("참여자 버튼 UI: 안내 줄은 버튼 바로 위에, 안내 배지는 마지막 1명 버튼에만 붙어요", () => {
  const names = ["민수", "지영", "철수"];
  const html = (revealed: boolean[], running: number | null = null) =>
    renderToStaticMarkup(createElement(ParticipantChips, { names, revealed, running, onPick: () => {} }));

  // 아직 아무 결과도 공개하지 않은 상태: 안내 줄은 있고, 버튼 배지는 없어요.
  const first = html([false, false, false]);
  assert.match(first, /class="chipsarea"/);
  assert.ok(first.indexOf("adnotice") >= 0 && first.indexOf("adnotice") < first.indexOf('class="chips"'));
  assert.match(first, /마지막 참여자를 선택하거나 ‘모두 공개’를 누르면 짧은 광고가 표시될 수 있어요\./);
  assert.equal((first.match(/chip-ad/g) ?? []).length, 0);
  assert.equal((first.match(/광고 안내/g) ?? []).length, 1); // 버튼 위 안내 줄 배지 하나뿐

  // 미공개 1명(마지막 '철수')만 남은 상태: 그 버튼에만 배지 + 스크린리더용 안내가 붙어요.
  const last = html([true, true, false]);
  assert.equal((last.match(/chip-ad/g) ?? []).length, 1);
  assert.match(last, /class="chip chip-ad"/);
  assert.match(last, /aria-label="철수 결과 공개 \(누르면 짧은 광고가 표시될 수 있어요\)"/);
  assert.equal((last.match(/광고 안내/g) ?? []).length, 2); // 안내 줄 배지 + 마지막 버튼 배지
});
