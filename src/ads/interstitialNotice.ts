/**
 * 전면 광고가 "다음 조작에서 곧바로 이어지는지"를 판단하는 순수 로직이에요. (SDK를 몰라요)
 *
 * 이 앱에서 전면 광고는 한 판의 결과가 모두 공개된 직후(`Play`의 `finished`)에 한 번 나가요.
 * 그래서 미공개 참여자가 딱 1명만 남아 있으면, 그 이름 버튼을 누르는 순간 한 판이 끝나
 * 전면 광고가 바로 열릴 수 있어요. 그 버튼에는 누르기 전에 '광고 안내' 배지를 붙여요.
 *
 * (광고는 3분 쿨다운·지면 제한(1005)·미지원 환경에서 건너뛸 수 있으므로,
 *  안내 문구는 "표시될 수 있어요"로 두고 배지도 '나올 수 있는 상태'를 기준으로 보여 줘요.)
 */

/** 아직 결과가 공개되지 않은 참여자의 인덱스 목록 */
export function pendingIndexes(revealed: boolean[]): number[] {
  const pending: number[] = [];
  revealed.forEach((shown, i) => {
    if (!shown) pending.push(i);
  });
  return pending;
}

/** 미공개 참여자가 1명만 남아, 그 이름을 누르면 한 판이 끝나는 상태인지 */
export function willShowInterstitialOnNextReveal(revealed: boolean[]): boolean {
  return revealed.length > 0 && pendingIndexes(revealed).length === 1;
}

/** '광고 안내' 배지를 붙일 참여자 버튼의 인덱스. 붙일 버튼이 없으면 null */
export function interstitialNoticeIndex(revealed: boolean[], running: number | null): number | null {
  if (running !== null) return null;
  if (!willShowInterstitialOnNextReveal(revealed)) return null;
  return pendingIndexes(revealed)[0];
}
