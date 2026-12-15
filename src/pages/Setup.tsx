import { useState } from "react";
import { MAX_N, MIN_N, parseInputs } from "../ladder/logic";
import { ErrorBox, Page } from "../ui/parts";
import { HomeScreenShareCard } from "../components/HomeScreenShareCard";

const PRESETS: [string, string, string][] = [
  ["커피 내기(음료)", "민수, 지영, 철수, 수진", "커피 사기"],
  ["점심 메뉴", "A, B, C", "김치찌개, 돈까스, 국밥"],
  ["청소 당번", "민수, 지영, 철수, 수진", "설거지, 청소기, 쓰레기"],
];

export function Setup({ onStart, init }: { onStart: (names: string[], outcomes: string[]) => void; init: [string, string] }) {
  const [names, setNames] = useState(init[0]);
  const [outs, setOuts] = useState(init[1]);
  const [err, setErr] = useState("");
  const go = () => {
    const p = parseInputs(names, outs);
    if ("error" in p) return setErr(p.error);
    setErr(""); onStart(p.names, p.outcomes);
  };
  return (
    <Page title="간편 사다리 추첨" desc="점심·커피·당번을 공정하게 정해 보세요. 결과는 사다리를 타며 하나씩 공개돼요.">
      <div className="tip">
        {PRESETS.map(([l, a, b]) => <button key={l} onClick={() => { setNames(a); setOuts(b); setErr(""); }}>{l}</button>)}
      </div>
      <label className="field">
        <span className="label">참가자 ({MIN_N}~{MAX_N}명, 쉼표로 구분)</span>
        <textarea className="t" rows={2} value={names} onChange={(e) => setNames(e.target.value)} placeholder="민수, 지영, 철수" />
      </label>
      <label className="field">
        <span className="label">결과 칸 (비워두면 꽝 1개, 남는 칸은 통과)</span>
        <textarea className="t" rows={2} value={outs} onChange={(e) => setOuts(e.target.value)} placeholder="꽝, 커피 사기" />
        <span className="hint">참가자 수 이하로 입력해요. 돈이 걸린 내기는 입력할 수 없어요.</span>
      </label>
      {err && <ErrorBox message={err} />}
      <button className="cta" onClick={go}>사다리 만들기</button>
      <footer className="foot"><p>사다리는 이 기기에서 무작위로 만들어지며 입력한 이름·결과는 저장되거나 전송되지 않아요.</p></footer>

      {/* 홈 화면 추가·공유 안내: 설정한 뒤 내려가다 만나는 맨 아래 카드예요. (자동 팝업 아님) */}
      <HomeScreenShareCard />
    </Page>
  );
}
