import { ReactNode, useState } from "react";

/** 금액·숫자 입력: 숫자만 받고 천 단위 쉼표를 보여 준다 */
export function MoneyField(p: { label: string; value: string; onChange: (v: string) => void; hint?: string; unit?: string; placeholder?: string }) {
  const shown = p.value ? Number(p.value).toLocaleString("ko-KR") : "";
  return (
    <label className="field">
      <span className="label">{p.label}</span>
      <span className="inputwrap">
        <input
          inputMode="numeric"
          autoComplete="off"
          value={shown}
          placeholder={p.placeholder ?? "0"}
          onChange={(e) => p.onChange(e.target.value.replace(/[^0-9]/g, "").slice(0, 12))}
        />
        <span className="unit">{p.unit ?? "원"}</span>
      </span>
      {p.hint && <span className="hint">{p.hint}</span>}
    </label>
  );
}

export function NumberField(p: { label: string; value: string; onChange: (v: string) => void; unit: string; hint?: string; placeholder?: string }) {
  return (
    <label className="field">
      <span className="label">{p.label}</span>
      <span className="inputwrap">
        <input
          inputMode="decimal"
          autoComplete="off"
          value={p.value}
          placeholder={p.placeholder ?? "0"}
          onChange={(e) => p.onChange(e.target.value.replace(/[^0-9.]/g, "").slice(0, 6))}
        />
        <span className="unit">{p.unit}</span>
      </span>
      {p.hint && <span className="hint">{p.hint}</span>}
    </label>
  );
}

export function DateField(p: { label: string; value: string; onChange: (v: string) => void; hint?: string }) {
  return (
    <label className="field">
      <span className="label">{p.label}</span>
      <span className="inputwrap">
        <input type="date" value={p.value} min="1990-01-01" max="2100-12-31" onChange={(e) => p.onChange(e.target.value)} />
      </span>
      {p.hint && <span className="hint">{p.hint}</span>}
    </label>
  );
}

export function Check(p: { label: string; checked: boolean; onChange: (v: boolean) => void; sub?: string }) {
  return (
    <label className="check">
      <input type="checkbox" checked={p.checked} onChange={(e) => p.onChange(e.target.checked)} />
      <span>
        <b>{p.label}</b>
        {p.sub && <em>{p.sub}</em>}
      </span>
    </label>
  );
}

export function Page(p: { title: string; desc?: string; children: ReactNode }) {
  return (
    <main className="page">
      <h1>{p.title}</h1>
      {p.desc && <p className="desc">{p.desc}</p>}
      {p.children}
    </main>
  );
}

export function Result(p: { title: string; amount?: string; lines: string[]; warn?: string[]; notes?: string[] }) {
  return (
    <section className="result" aria-live="polite">
      <div className="rtitle">{p.title}</div>
      {p.amount && <div className="amount">{p.amount}</div>}
      {p.warn?.map((w) => (
        <div className="warn" key={w}>{w}</div>
      ))}
      <ul>
        {p.lines.map((l) => (
          <li key={l}>{l}</li>
        ))}
      </ul>
      {p.notes && (
        <div className="notes">
          {p.notes.map((n) => (
            <p key={n}>{n}</p>
          ))}
        </div>
      )}
    </section>
  );
}

export function ErrorBox({ message }: { message: string }) {
  return <div className="error" role="alert">{message}</div>;
}

export function Footer({ asOf, basis }: { asOf: string; basis: string }) {
  return (
    <footer className="foot">
      <p>적용 기준일 {asOf} · {basis}</p>
      <p>참고용 계산이며 법률·세무 자문이 아닙니다. 실제 적용은 관련 기관·전문가에게 확인하세요.</p>
    </footer>
  );
}

export function useStored(key: string, initial: string): [string, (v: string) => void] {
  const [v, setV] = useState(() => {
    try { return window.localStorage.getItem(key) ?? initial; } catch { return initial; }
  });
  return [v, (x: string) => {
    setV(x);
    try { window.localStorage.setItem(key, x); } catch { /* 저장 불가 환경은 무시 */ }
  }];
}
