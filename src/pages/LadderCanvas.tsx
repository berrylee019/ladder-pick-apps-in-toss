import { useEffect, useRef } from "react";
import { Ladder, trace } from "../ladder/logic";

const COLORS = ["#3182f6", "#f04452", "#00b493", "#f59f00", "#7048e8", "#e8590c", "#0b7285", "#c2255c"];
const TOP = 34, BOT = 40;

type Props = { ladder: Ladder; revealed: boolean[]; running: number | null; onDone: (i: number) => void };

export function LadderCanvas({ ladder, revealed, running, onDone }: Props) {
  const ref = useRef<HTMLCanvasElement>(null);
  const raf = useRef(0);
  const n = ladder.names.length;
  const H = 360;

  useEffect(() => {
    const cv = ref.current!;
    const W = cv.parentElement!.clientWidth;
    const dpr = Math.min(window.devicePixelRatio || 1, 3);
    cv.width = W * dpr; cv.height = H * dpr; cv.style.height = H + "px";
    const ctx = cv.getContext("2d")!;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    const padX = 28, colW = n > 1 ? (W - padX * 2) / (n - 1) : 0;
    const X = (c: number) => padX + c * colW;
    const rows = ladder.rungs.length, rowH = (H - TOP - BOT) / rows;
    const Y = (r: number) => TOP + (r + 0.5) * rowH;
    const pathPts = (i: number) => {
      const cols = trace(ladder.rungs, i).cols;
      const pts: [number, number][] = [[X(cols[0]), TOP]];
      for (let r = 0; r < rows; r++) {
        pts.push([X(cols[r]), Y(r)]);
        if (cols[r + 1] !== cols[r]) pts.push([X(cols[r + 1]), Y(r)]);
      }
      pts.push([X(cols[rows]), H - BOT]);
      return pts;
    };
    const label = (t: string, x: number, y: number, color: string, bold = true) => {
      ctx.fillStyle = color; ctx.font = `${bold ? 600 : 500} ${n > 5 ? 12 : 14}px -apple-system, "Apple SD Gothic Neo", "Noto Sans KR", sans-serif`;
      ctx.textAlign = "center"; ctx.textBaseline = "middle";
      const max = Math.max(colW * 0.95, 52);
      let s = t; while (ctx.measureText(s).width > max && s.length > 1) s = s.slice(0, -1);
      ctx.fillText(s === t ? s : s + "…", x, y);
    };
    const drawBase = () => {
      ctx.clearRect(0, 0, W, H);
      ctx.lineCap = "round"; ctx.lineJoin = "round";
      ctx.strokeStyle = "#c5cbd3"; ctx.lineWidth = 3;
      for (let c = 0; c < n; c++) { ctx.beginPath(); ctx.moveTo(X(c), TOP); ctx.lineTo(X(c), H - BOT); ctx.stroke(); }
      ladder.rungs.forEach((row, r) => row.forEach((j) => { ctx.beginPath(); ctx.moveTo(X(j), Y(r)); ctx.lineTo(X(j + 1), Y(r)); ctx.stroke(); }));
      ladder.names.forEach((nm, i) => label(nm, X(i), 14, revealed[i] ? COLORS[i % 8] : "#191f28"));
      for (let c = 0; c < n; c++) {
        const owner = ladder.end.findIndex((e, i) => e === c && revealed[i]);
        label(owner >= 0 ? ladder.slots[c] : "?", X(c), H - 16, owner >= 0 ? COLORS[owner % 8] : "#8b95a1");
      }
    };
    const stroke = (pts: [number, number][], upto: number, color: string) => {
      ctx.strokeStyle = color; ctx.lineWidth = 5; ctx.beginPath(); ctx.moveTo(pts[0][0], pts[0][1]);
      let left = upto, last = pts[0];
      for (let k = 1; k < pts.length && left > 0; k++) {
        const d = Math.hypot(pts[k][0] - last[0], pts[k][1] - last[1]);
        if (d <= left) { ctx.lineTo(pts[k][0], pts[k][1]); left -= d; last = pts[k]; }
        else { const t = left / d; last = [last[0] + (pts[k][0] - last[0]) * t, last[1] + (pts[k][1] - last[1]) * t]; ctx.lineTo(last[0], last[1]); left = 0; }
      }
      ctx.stroke();
      return last;
    };
    const drawDone = () => revealed.forEach((v, i) => { if (v && running !== i) stroke(pathPts(i), 1e9, COLORS[i % 8] + "99"); });

    cancelAnimationFrame(raf.current);
    drawBase(); drawDone();
    if (running === null) return;
    const pts = pathPts(running);
    const total = pts.slice(1).reduce((s, p, k) => s + Math.hypot(p[0] - pts[k][0], p[1] - pts[k][1]), 0);
    const reduce = window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
    const dur = reduce ? 1 : Math.min(3600, 1400 + rows * 120);
    const t0 = performance.now();
    const step = (now: number) => {
      const p = Math.min(1, (now - t0) / dur), e = p < .5 ? 2 * p * p : 1 - Math.pow(-2 * p + 2, 2) / 2;
      drawBase(); drawDone();
      const head = stroke(pts, total * e, COLORS[running % 8]);
      ctx.fillStyle = COLORS[running % 8]; ctx.beginPath(); ctx.arc(head[0], head[1], 8, 0, 7); ctx.fill();
      if (p < 1) raf.current = requestAnimationFrame(step); else onDone(running);
    };
    raf.current = requestAnimationFrame(step);
    return () => cancelAnimationFrame(raf.current);
  }, [ladder, revealed, running]);

  return <canvas ref={ref} role="img" aria-label={`사다리 ${n}명`} />;
}
