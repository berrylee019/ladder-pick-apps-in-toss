import { useEffect, useState } from "react";
import { Ladder, buildLadder } from "./ladder/logic";
import { Setup } from "./pages/Setup";
import { Play } from "./pages/Play";

// 해시 라우팅: 토스 뒤로가기(history.back)가 '게임 화면 → 설정 화면 → 앱 종료' 순으로 동작한다.
const isPlay = () => window.location.hash === "#/play";

export function App() {
  const [play, setPlay] = useState(isPlay());
  const [game, setGame] = useState<{ names: string[]; outcomes: string[]; ladder: Ladder } | null>(null);
  const [init, setInit] = useState<[string, string]>(["", ""]);
  useEffect(() => {
    const on = () => { setPlay(isPlay()); window.scrollTo(0, 0); };
    window.addEventListener("hashchange", on);
    return () => window.removeEventListener("hashchange", on);
  }, []);
  const start = (names: string[], outcomes: string[]) => {
    setGame({ names, outcomes, ladder: buildLadder(names, outcomes) });
    setInit([names.join(", "), outcomes.join(", ")]);
    window.location.hash = "#/play";
  };
  if (play && game) return <Play key={JSON.stringify(game.ladder.rungs) + game.ladder.slots.join()} ladder={game.ladder}
    onReshuffle={() => setGame({ ...game, ladder: buildLadder(game.names, game.outcomes) })} onBack={() => window.history.back()} />;
  return <Setup onStart={start} init={init} />;
}
