import { useEffect, useRef, useState } from "react";
import { Ladder } from "../ladder/logic";
import { LadderCanvas } from "./LadderCanvas";
import { Page } from "../ui/parts";

type PlayProps = {
  ladder: Ladder;
  onReshuffle: () => void;
  onBack: () => void;
  /** 한 판의 결과가 모두 공개된 직후 한 번 불려요. (전면형 광고 노출 지점) */
  onRoundComplete?: () => void;
};

export function Play({ ladder, onReshuffle, onBack, onRoundComplete }: PlayProps) {
  const n = ladder.names.length;
  const [revealed, setRevealed] = useState<boolean[]>(() => Array(n).fill(false));
  const [running, setRunning] = useState<number | null>(null);
  const [queue, setQueue] = useState<number[]>([]);

  const start = (i: number) => { if (running === null && !revealed[i]) setRunning(i); };
  const done = (i: number) => {
    setRevealed((r) => r.map((v, k) => (k === i ? true : v)));
    const [next, ...rest] = queue;
    setQueue(rest);
    setRunning(next ?? null);
  };
  const all = () => {
    const todo = ladder.names.map((_, i) => i).filter((i) => !revealed[i] && i !== running);
    if (running === null && todo.length) { setRunning(todo[0]); setQueue(todo.slice(1)); } else setQueue(todo);
  };
  const reshuffle = () => { setRevealed(Array(n).fill(false)); setRunning(null); setQueue([]); onReshuffle(); };
  const finished = revealed.every(Boolean);

  // 전면형 광고는 "한 판이 끝나 결과를 확인하는 시점"에만, 한 판당 한 번 불러요.
  // 광고를 부르는 일이 게임 상태 변경을 막지 않도록 effect에서 알림만 던져요.(fire-and-forget)
  const announcedRef = useRef(false);
  useEffect(() => {
    if (!finished || announcedRef.current) return;
    announcedRef.current = true;
    onRoundComplete?.();
  }, [finished, onRoundComplete]);

  return (
    <Page title="이름을 눌러 사다리를 타세요" desc="한 명씩 눌러 결과를 공개하거나 모두 한 번에 공개할 수 있어요.">
      {/* 전면 광고 사전 안내: 광고가 나오는 시점(한 판의 결과가 모두 공개될 때)을 조작 전에 미리 알려요. */}
      <p className="adnotice" role="note">
        <span className="adbadge">광고 안내</span>
        <span>‘모두 공개’를 누르거나 마지막 이름의 결과를 공개하면 짧은 광고가 표시될 수 있어요.</span>
      </p>
      <div className="chips">
        {ladder.names.map((nm, i) => (
          <button key={nm} className={"chip" + (revealed[i] ? " done" : "")} disabled={revealed[i] || running !== null} onClick={() => start(i)}>{nm}</button>
        ))}
      </div>
      <div className="ladderbox"><LadderCanvas ladder={ladder} revealed={revealed} running={running} onDone={done} /></div>
      <div className="row2">
        {/* 결과를 한 번에 다 공개하는 버튼에도 광고 안내를 붙여, 누르기 직전에 알 수 있게 해요. */}
        <button className="sub sub-stack" onClick={all} disabled={finished}>
          <span>모두 공개</span>
          <em className="adsub">광고 안내</em>
        </button>
        <button className="sub" onClick={reshuffle}>사다리 다시 만들기</button>
        <button className="sub" onClick={onBack}>처음으로</button>
      </div>
      {revealed.some(Boolean) && (
        <ul className="reslist" aria-live="polite">
          {ladder.names.map((nm, i) => revealed[i] && <li key={nm}><span>{nm}</span><b>{ladder.slots[ladder.end[i]]}</b></li>)}
        </ul>
      )}
      <footer className="foot"><p>사다리와 결과 배치는 매번 무작위로 정해져요. 재미로 정하는 용도로만 사용해 주세요.</p></footer>
    </Page>
  );
}
