import { useEffect, useState } from "react";
import { SafeArea } from "@apps-in-toss/web-framework";
import { Ladder, buildLadder } from "./ladder/logic";
import { Setup } from "./pages/Setup";
import { Play } from "./pages/Play";
import { AdBanner } from "./components/AdBanner";
import { useFullScreenAd } from "./ads/useFullScreenAd";
import { AD_GROUP_IDS } from "./config/ads";

// 해시 라우팅: 토스 뒤로가기(history.back)가 '게임 화면 → 설정 화면 → 앱 종료' 순으로 동작한다.
const isPlay = () => window.location.hash === "#/play";

/** Safe Area 값을 못 읽는 환경(일반 브라우저)에서 쓸 기본 하단 여백 */
const BASE_BOTTOM_INSET = 20;

export function App() {
  const [play, setPlay] = useState(isPlay());
  const [game, setGame] = useState<{ names: string[]; outcomes: string[]; ladder: Ladder } | null>(null);
  const [init, setInit] = useState<[string, string]>(["", ""]);
  const [bottomInset, setBottomInset] = useState(BASE_BOTTOM_INSET);

  // 전면형 광고: 한 판이 끝나 결과가 모두 공개된 뒤에만 조용히 노출해요.
  // (앱 시작 직후·게임 도중에는 부르지 않고, 3분 쿨다운은 훅 안에서 지켜요.)
  const { show: showRoundEndAd } = useFullScreenAd({ adGroupId: AD_GROUP_IDS.interstitial });

  useEffect(() => {
    const on = () => { setPlay(isPlay()); window.scrollTo(0, 0); };
    window.addEventListener("hashchange", on);
    return () => window.removeEventListener("hashchange", on);
  }, []);

  // 앱인토스 SDK 3.x SafeArea 하단 여백 적용 (일반 브라우저 fallback 포함)
  useEffect(() => {
    let unsubscribe: (() => void) | undefined;
    try {
      const current = SafeArea.get();
      if (current && typeof current.bottom === "number" && Number.isFinite(current.bottom)) {
        setBottomInset(Math.max(BASE_BOTTOM_INSET, current.bottom));
      }
      if (typeof SafeArea.subscribe === "function") {
        unsubscribe = SafeArea.subscribe({
          onEvent: (insets) => {
            if (insets && typeof insets.bottom === "number" && Number.isFinite(insets.bottom)) {
              setBottomInset(Math.max(BASE_BOTTOM_INSET, insets.bottom));
            }
          },
        });
      }
    } catch {
      setBottomInset(BASE_BOTTOM_INSET);
    }
    return () => {
      if (typeof unsubscribe === "function") unsubscribe();
    };
  }, []);

  const start = (names: string[], outcomes: string[]) => {
    setGame({ names, outcomes, ladder: buildLadder(names, outcomes) });
    setInit([names.join(", "), outcomes.join(", ")]);
    window.location.hash = "#/play";
  };

  const screen =
    play && game ? (
      <Play
        key={JSON.stringify(game.ladder.rungs) + game.ladder.slots.join()}
        ladder={game.ladder}
        onReshuffle={() => setGame({ ...game, ladder: buildLadder(game.names, game.outcomes) })}
        onRoundComplete={showRoundEndAd}
        onBack={() => window.history.back()}
      />
    ) : (
      <Setup onStart={start} init={init} />
    );

  return (
    // 하단 Safe Area 여백을 앱 셸에 주고, 배너는 그 위(콘텐츠 맨 아래)에 둬요.
    <div className="app-shell" style={{ paddingBottom: bottomInset }}>
      {screen}
      <AdBanner />
    </div>
  );
}
