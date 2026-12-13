import { interstitialNoticeIndex } from "../ads/interstitialNotice";

type ParticipantChipsProps = {
  names: string[];
  revealed: boolean[];
  running: number | null;
  onPick: (i: number) => void;
};

/**
 * 참여자 이름 버튼 영역이에요.
 *
 * - 버튼 바로 위에 `광고 안내` 줄을 붙여, 이름을 누르기 전에 광고 노출 가능성을 읽게 해요.
 * - 미공개 참여자가 딱 1명만 남아 그 버튼을 누르면 전면 광고가 바로 이어질 수 있는 상태에서는
 *   그 버튼에만 이름 아래 작은 `광고 안내` 배지를 붙여요. (다른 참여자를 고르는 동안에는 깔끔하게 유지)
 */
export function ParticipantChips({ names, revealed, running, onPick }: ParticipantChipsProps) {
  const adNoticeOnIndex = interstitialNoticeIndex(revealed, running);
  return (
    <div className="chipsarea">
      <p className="adnotice" role="note">
        <span className="adbadge">광고 안내</span>
        <span>마지막 참여자를 선택하거나 ‘모두 공개’를 누르면 짧은 광고가 표시될 수 있어요.</span>
      </p>
      <div className="chips">
        {names.map((nm, i) => {
          const adNext = adNoticeOnIndex === i;
          return (
            <button
              key={nm + "-" + i}
              className={"chip" + (revealed[i] ? " done" : "") + (adNext ? " chip-ad" : "")}
              disabled={revealed[i] || running !== null}
              aria-label={adNext ? `${nm} 결과 공개 (누르면 짧은 광고가 표시될 수 있어요)` : undefined}
              onClick={() => onPick(i)}
            >
              <span className="chip-name">{nm}</span>
              {adNext && <span className="adsub">광고 안내</span>}
            </button>
          );
        })}
      </div>
    </div>
  );
}
