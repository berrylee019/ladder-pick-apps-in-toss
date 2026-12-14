import { useEffect, useRef, useState } from "react";
import { Ladder } from "../ladder/logic";
import { LadderCanvas } from "./LadderCanvas";
import { ParticipantChips } from "../components/ParticipantChips";
import { Page } from "../ui/parts";
import { scheduleReviewOnce, trackEvent } from "../analytics/tossGrowth";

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

  // 미공개 참여자가 딱 1명만 남으면 그 버튼을 누르는 순간 한 판이 끝나 전면 광고가 바로 이어질 수 있어요.
  // 그 버튼에만 '광고 안내' 배지를 보여 주는 일은 ParticipantChips가 interstitialNoticeIndex()로 판단해요.

  // 전면형 광고는 "한 판이 끝나 결과를 확인하는 시점"에만, 한 판당 한 번 불러요.
  // 광고를 부르는 일이 게임 상태 변경을 막지 않도록 effect에서 알림만 던져요.(fire-and-forget)
  const announcedRef = useRef(false);
  useEffect(() => {
    if (!finished || announcedRef.current) return;
    announcedRef.current = true;
    // 핵심 지표: 한 판이 끝나 결과가 모두 공개된 것만 남겨요. (참여자 이름은 보내지 않아요)
    trackEvent("ladder_result_revealed", { participant_count: n });
    // 리뷰 요청은 전면 광고가 뜨는 이 순간을 피해 잠깐 뒤에, 세션에 한 번만 시도해요.
    scheduleReviewOnce("ladder_result_revealed");
    onRoundComplete?.();
  }, [finished, onRoundComplete, n]);

  return (
    <Page title="이름을 눌러 사다리를 타세요" desc="한 명씩 눌러 결과를 공개하거나 모두 한 번에 공개할 수 있어요.">
      {/* 참여자 버튼 영역: 광고 안내를 버튼 바로 위에 붙여, 이름을 누르기 전에 광고 노출 가능성을 읽게 해요. */}
      <ParticipantChips names={ladder.names} revealed={revealed} running={running} onPick={start} />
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
