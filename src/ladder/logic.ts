// 사다리 생성: 브라우저 crypto 난수로 가로줄과 결과 배치를 정한다(서버·저장 없음).
export const MIN_N = 2;
export const MAX_N = 8;
export const MAX_NAME = 8;
export const MAX_OUT = 10;
// 금액·내기 표현 차단(앱 정책: 돈이 걸린 내기 불가)
export const MONEY_RE = /판돈|배팅|베팅|내기돈|현금|입금|송금|계좌|도박|\d[\d,]*\s*(?:원|만\s?원|천\s?원|달러|엔)|[0-9]\s*만(?!\w)|\$/;
export const MONEY_MSG = "돈이 걸린 내기나 금액은 입력할 수 없어요. 점심·커피·당번처럼 역할이나 벌칙을 정하는 용도로 써 주세요.";

export type RandInt = (maxExclusive: number) => number;

export const cryptoInt: RandInt = (m) => {
  // 편향 없는 정수 추출(거절 샘플링)
  const lim = Math.floor(0x100000000 / m) * m;
  const buf = new Uint32Array(1);
  for (;;) {
    crypto.getRandomValues(buf);
    if (buf[0] < lim) return buf[0] % m;
  }
};

export function splitItems(text: string): string[] {
  const s = text.trim();
  if (!s) return [];
  const parts = /[,，、/\n;]/.test(s) ? s.split(/[,，、/\n;]+/) : s.split(/\s+/);
  return parts.map((p) => p.trim()).filter(Boolean);
}

export type Parsed = { names: string[]; outcomes: string[] } | { error: string };

export function parseInputs(namesText: string, outText: string): Parsed {
  const names = splitItems(namesText);
  if (names.length < MIN_N || names.length > MAX_N) return { error: `참가자는 ${MIN_N}~${MAX_N}명으로 쉼표로 구분해 입력해 주세요. 예: 민수, 지영, 철수` };
  if (names.some((x) => [...x].length > MAX_NAME)) return { error: `이름은 한 명당 ${MAX_NAME}자 이내로 입력해 주세요.` };
  if (new Set(names).size !== names.length) return { error: "같은 이름이 두 번 들어 있어요. 구분해 입력해 주세요(예: 철수A, 철수B)." };
  let outs = splitItems(outText);
  if (outs.some((x) => [...x].length > MAX_OUT)) return { error: `결과 문구는 한 칸당 ${MAX_OUT}자 이내로 입력해 주세요.` };
  if ([...names, ...outs].some((x) => MONEY_RE.test(x))) return { error: MONEY_MSG };
  if (outs.length > names.length) return { error: `결과 칸(${outs.length}개)이 참가자 수(${names.length}명)보다 많아요.` };
  if (outs.length === 0) outs = ["꽝"];
  const filler = outs.find((x) => x.includes("통과") || x.includes("PASS")) ?? "통과";
  while (outs.length < names.length) outs.push(filler);
  return { names, outcomes: outs };
}

export type Ladder = {
  names: string[];
  rungs: number[][];      // 행마다 가로줄이 놓인 위치 j (j열과 j+1열 사이)
  end: number[];          // 참가자 i가 도착하는 열
  slots: string[];        // 열별 결과 문구
};

export function shuffle<T>(arr: T[], rand: RandInt = cryptoInt): T[] {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = rand(i + 1);
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

export function buildLadder(names: string[], outcomes: string[], rand: RandInt = cryptoInt): Ladder {
  const n = names.length;
  const rows = Math.max(8, n * 2 + 2);
  const rungs: number[][] = [];
  for (let r = 0; r < rows; r++) {
    let row: number[] = [];
    for (let tries = 0; tries < 6; tries++) {
      row = [];
      let j = 0;
      while (j < n - 1) {
        if (rand(2) === 0) { row.push(j); j += 2; } else j += 1;
      }
      const prev = rungs[r - 1];
      if (!(prev && prev.length === row.length && prev.every((v, i) => v === row[i]))) break;
    }
    rungs.push(row);
  }
  const end = names.map((_, i) => trace(rungs, i).end);
  const slots = shuffle(outcomes, rand);
  return { names, rungs, end, slots };
}

export function trace(rungs: number[][], start: number): { cols: number[]; end: number } {
  let pos = start;
  const cols = [pos];
  for (const row of rungs) {
    if (row.includes(pos)) pos += 1;
    else if (row.includes(pos - 1)) pos -= 1;
    cols.push(pos);
  }
  return { cols, end: pos };
}
