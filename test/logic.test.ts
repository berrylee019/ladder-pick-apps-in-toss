import test from "node:test";
import assert from "node:assert/strict";
import { buildLadder, parseInputs, trace, cryptoInt } from "../src/ladder/logic";

test("도착 열은 항상 순열(두 사람이 같은 칸에 도착하지 않음)", () => {
  for (let n = 2; n <= 8; n++) for (let k = 0; k < 300; k++) {
    const names = Array.from({ length: n }, (_, i) => "p" + i);
    const l = buildLadder(names, names.map((_, i) => "o" + i));
    assert.deepEqual([...l.end].sort((a, b) => a - b), names.map((_, i) => i));
    l.rungs.forEach((row) => row.forEach((j, i) => { if (i > 0) assert.ok(j - row[i - 1] >= 2); }));
  }
});
test("경로 끝 = end, 위치 범위 유지", () => {
  const l = buildLadder(["a", "b", "c", "d"], ["1", "2", "3", "4"]);
  l.names.forEach((_, i) => { const t = trace(l.rungs, i); assert.equal(t.end, l.end[i]); t.cols.forEach((c) => assert.ok(c >= 0 && c < 4)); });
});
test("결과 배치가 고르다(2명, 1만 회)", () => {
  let c = 0; const N = 10000;
  for (let k = 0; k < N; k++) { const l = buildLadder(["a", "b"], ["꽝", "통과"]); if (l.slots[l.end[0]] === "꽝") c++; }
  assert.ok(Math.abs(c / N - 0.5) < 0.03, String(c / N));
});
test("입력 검증", () => {
  assert.ok("error" in parseInputs("a", ""));
  assert.ok("error" in parseInputs("a,a", ""));
  assert.ok("error" in parseInputs("a,b", "5000원"));
  assert.ok("error" in parseInputs("a,b,c", "꽝,꽝,꽝,꽝"));
  const r = parseInputs("민수, 지영, 철수", "꽝, 커피 사기");
  assert.ok(!("error" in r)); if (!("error" in r)) assert.deepEqual(r.outcomes, ["꽝", "커피 사기", "통과"]);
  assert.ok(cryptoInt(5) < 5);
});
